/* ==========================================================================
   Un seul carnet pour deux téléphones, sans compte à créer.

   Le secret du carnet (32 octets tirés au hasard) ne vit que sur vos téléphones
   et dans le lien d'invitation. Il sert à trois choses : chiffrer les notes
   (AES-256-GCM), les signer, et masquer leur nom.
   Les notes chiffrées sont déposées sur plusieurs relais publics et gratuits
   (protocole Nostr, données d'application NIP-78). Un relais ne voit que du
   charabia. S'il oublie ou s'arrête, les autres prennent le relais, et chaque
   téléphone garde de toute façon le carnet entier.

   Chaque téléphone écrit ses propres pages : deux parents qui notent en même
   temps ne peuvent pas s'écraser. À la lecture, on fusionne (voir store.js).
   ========================================================================== */
import * as store from './store.js';
import { schnorr } from './tiers/secp256k1.js';

export const RELAIS = ['wss://nos.lol', 'wss://relay.primal.net', 'wss://nostr.mom', 'wss://offchain.pub'];
const GENRE = 30078;
const PART = 44000; // taille d'un envoi, sous la limite de tous les relais
const JOUR = 86400;
const secondes = () => Math.floor(Date.now() / 1000);

let conf = null; // { code, sk, pk, aes, mac }
let appareil = '';
let memoire = {}; // par relais : { vu, complet, recu: { fichier: date } }
let publies = {}; // fichier -> date de notre dernier envoi
let relais = [];
let lus = new Map(); // révision déjà déchiffrée -> promesse des fiches
let morceaux = new Map();
let caches = new Map(); // fichier -> événements prêts à partir
let envoiEnCours = null;
let minuterie = 0, reprise = 0;
let ouvertLe = 0;
const ecouteurs = new Set();

export const statut = { mode: 'seul', le: 0, message: '' };
export const surStatut = (fn) => { ecouteurs.add(fn); return () => ecouteurs.delete(fn); };
function dire(mode, force) {
  if (mode === 'ok') statut.le = Date.now();
  statut.message = mode === 'horsligne' ? 'Hors ligne : tout est gardé ici et partira au retour du réseau.' : '';
  if (statut.mode === mode && !force) return;
  statut.mode = mode;
  ecouteurs.forEach((fn) => fn(statut));
}
function majStatut(force) {
  if (!conf) return dire('seul', force);
  if (!relais.some((r) => r.pret)) return dire(Date.now() - ouvertLe < 6000 ? 'envoi' : 'horsligne', force);
  dire(store.aEnvoyer.size ? 'envoi' : 'ok', force);
}

/* --- Le secret --------------------------------------------------------------- */
const enc = new TextEncoder(), dec = new TextDecoder();
const hex = (o) => [...new Uint8Array(o)].map((x) => x.toString(16).padStart(2, '0')).join('');
const b64 = (o) => { let s = ''; for (let i = 0; i < o.length; i += 8192) s += String.fromCharCode(...o.subarray(i, i + 8192)); return btoa(s); };
const deB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const nouveauCode = () => `FEE-${b64(crypto.getRandomValues(new Uint8Array(32))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`;

export function lireCode(texte) { const m = /FEE-([A-Za-z0-9_-]{43})(?![A-Za-z0-9_-])/.exec(texte || ''); return m ? m[0] : null; }
export const codeActuel = () => conf?.code || null;
export const estConnecte = () => !!conf;
export const lienInvitation = () => conf && `${location.origin}${location.pathname}#rejoindre=${conf.code}`;

async function clesDe(code) {
  const secret = deB64(`${code.slice(4).replace(/-/g, '+').replace(/_/g, '/')}=`);
  const racine = await crypto.subtle.importKey('raw', secret, 'HKDF', false, ['deriveBits']);
  const tirer = (info) => crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(), info: enc.encode(info) }, racine, 256);
  const sk = new Uint8Array(await tirer('petite-fee/signature'));
  return {
    code, sk, pk: hex(schnorr.getPublicKey(sk)),
    aes: await crypto.subtle.importKey('raw', await tirer('petite-fee/carnet'), 'AES-GCM', false, ['encrypt', 'decrypt']),
    mac: await crypto.subtle.importKey('raw', await tirer('petite-fee/noms'), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']),
  };
}

/* --- Emballer et déballer ------------------------------------------------------ */
async function evenement(nom, contenu, date) {
  const etiquette = hex(await crypto.subtle.sign('HMAC', conf.mac, enc.encode(nom))).slice(0, 40);
  const e = { pubkey: conf.pk, created_at: date, kind: GENRE, tags: [['d', etiquette]], content: contenu };
  const id = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(JSON.stringify([0, e.pubkey, e.created_at, e.kind, e.tags, e.content]))));
  return { ...e, id: hex(id), sig: hex(await schnorr.signAsync(id, conf.sk)) };
}
async function emballer(fichier, date) {
  const clair = enc.encode(JSON.stringify({ v: 1, f: fichier, fiches: store.duFichier(fichier) }));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const chiffre = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, conf.aes, clair));
  const tout = new Uint8Array(12 + chiffre.length); tout.set(iv); tout.set(chiffre, 12);
  const texte = b64(tout), rev = hex(crypto.getRandomValues(new Uint8Array(8))), n = Math.ceil(texte.length / PART);
  return Promise.all(Array.from({ length: n }, (_, i) => evenement(`${fichier}|${appareil}|${i}`, `${rev}.${i}.${n}.${texte.slice(i * PART, (i + 1) * PART)}`, date)));
}
/** Rend les fiches d'un envoi une fois tous ses morceaux arrivés, sinon null. */
function deballer(ev) {
  const m = /^([0-9a-f]{16})\.(\d{1,3})\.(\d{1,3})\.([A-Za-z0-9+/=]+)$/.exec(ev.content || '');
  if (!m) return null;
  const [, rev, i, n, bout] = m;
  if (lus.has(rev)) return lus.get(rev);
  const g = morceaux.get(rev) || {}; g[i] = bout; morceaux.set(rev, g);
  if (Object.keys(g).length < +n) return null;
  morceaux.delete(rev);
  const c = conf;
  const p = (async () => {
    try {
      const o = deB64(Array.from({ length: +n }, (_, x) => g[x]).join(''));
      const d = JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: o.subarray(0, 12) }, c.aes, o.subarray(12))));
      if (c !== conf || !Array.isArray(d.fiches)) return [];
      const fiches = d.fiches.filter((f) => f && typeof f.id === 'string' && store.fichierDe(f.id) === d.f);
      store.fusionner(d.f, fiches);
      return fiches;
    } catch { return []; } // pas écrit avec notre clé : on ignore
  })();
  lus.set(rev, p);
  return p;
}

/* --- Un relais ------------------------------------------------------------------- */
const memo = (r) => (memoire[r.url] ||= { vu: 0, complet: 0, recu: {} });
const garder = () => store.etat.ecrire('relais', { memoire, publies });

function brancher(r) {
  clearTimeout(r.rappel); clearTimeout(r.limite);
  if (!conf || r.arret) return;
  r.ws?.close?.(); r.pret = false;
  let ws;
  try { ws = new WebSocket(r.url); } catch { return debrancher(r); }
  r.ws = ws;
  r.limite = setTimeout(() => debrancher(r), 9000);
  ws.onopen = () => { if (r.ws === ws) demander(r); };
  ws.onmessage = (m) => { if (r.ws === ws) recevoir(r, m.data); };
  ws.onclose = ws.onerror = () => { if (r.ws === ws) debrancher(r); };
}
function debrancher(r) {
  clearTimeout(r.limite); clearTimeout(r.rappel);
  const ws = r.ws; r.ws = null; r.pret = false;
  try { ws?.close(); } catch { /* déjà fermé */ }
  for (const f of r.attente.values()) f(false); r.attente.clear();
  majStatut();
  if (!conf || r.arret) return;
  r.essais++;
  if (!document.hidden) r.rappel = setTimeout(() => brancher(r), Math.min(60000, 1000 * 2 ** r.essais) * (0.8 + Math.random() * 0.4));
}
const filtre = (plus) => ({ kinds: [GENRE], authors: [conf.pk], ...plus });

/** Demande ce qu'on a manqué, puis reste à l'écoute. Une fois par semaine, on relit tout pour réparer les oublis du relais. */
function demander(r) {
  const m = memo(r), complet = !m.complet || secondes() - m.complet > 7 * JOUR;
  r.vus = complet ? new Map() : null; r.ids = new Set(); r.travaux = []; r.vieux = Infinity; r.nouveaux = 0;
  r.ws.send(JSON.stringify(['REQ', 'carnet', filtre({ since: complet ? 0 : Math.max(0, m.vu - 2 * JOUR), limit: 500 })]));
  clearTimeout(r.limite); r.limite = setTimeout(() => debrancher(r), 9000);
}
async function recevoir(r, texte) {
  let m; try { m = JSON.parse(texte); } catch { return; }
  const [type, a, b, c] = m;
  if (type === 'EVENT' && a !== 'sonde' && b?.pubkey === conf.pk && b.kind === GENRE) {
    if (r.ids && !r.ids.has(b.id)) { r.ids.add(b.id); r.nouveaux++; r.vieux = Math.min(r.vieux, b.created_at); }
    const p = deballer(b), vus = r.vus;
    if (p) { const q = p.then((l) => { if (vus) l.forEach((f) => vus.set(f.id, Math.max(f.u, vus.get(f.id) || 0))); }); r.travaux?.push(q); }
  } else if (type === 'EOSE') {
    clearTimeout(r.limite);
    if (a === 'sonde') { r.ws?.send('["CLOSE","sonde"]'); return; }
    if (a === 'suite') r.ws?.send('["CLOSE","suite"]');
    if (r.vus && r.nouveaux) { // le relais limite ses réponses : on tourne les pages jusqu'à la dernière
      r.nouveaux = 0; r.ws.send(JSON.stringify(['REQ', 'suite', filtre({ until: r.vieux, limit: 500 })]));
      r.limite = setTimeout(() => debrancher(r), 9000); return;
    }
    if (!r.ids) return;
    const ws = r.ws; await Promise.all(r.travaux); if (r.ws !== ws || !conf) return;
    const mm = memo(r); mm.vu = secondes();
    if (r.vus) { mm.complet = secondes(); comparer(r); }
    r.ids = null; r.vus = null; r.travaux = null; r.pret = true; r.essais = 0;
    garder(); majStatut(true); envoyer(); rattraper(r);
  } else if (type === 'CLOSED' && a !== 'sonde') debrancher(r);
  else if (type === 'OK') r.attente.get(a)?.(b || /^(duplicate|replaced)/.test(c || ''));
}
/** Tout ce que ce téléphone sait et que le relais n'a pas repart : par `rattraper` si c'est un envoi qu'il n'a jamais reçu, sinon à neuf. */
function comparer(r) {
  const { recu } = memo(r);
  for (const f of store.toutLeCarnet()) {
    if ((r.vus.get(f.id) || 0) >= f.u) continue;
    const fichier = store.fichierDe(f.id);
    if (!publies[fichier] || (recu[fichier] || 0) >= publies[fichier]) store.marquerAEnvoyer(fichier);
  }
}

/* --- Envoyer ------------------------------------------------------------------------ */
function deposer(r, ev) {
  return new Promise((ok) => {
    if (!r.pret || r.ws?.readyState !== 1) return ok(false);
    const fin = (v) => { clearTimeout(t); r.attente.delete(ev.id); ok(!!v); }, t = setTimeout(() => fin(false), 8000);
    r.attente.set(ev.id, fin); r.ws.send(JSON.stringify(['EVENT', ev]));
  });
}
async function deposerFichier(r, fichier, evs, date) {
  const oks = await Promise.all(evs.map((e) => deposer(r, e)));
  if (oks.every(Boolean) && (memo(r).recu[fichier] || 0) < date) { memo(r).recu[fichier] = date; garder(); return true; }
  return oks.every(Boolean);
}
async function publier(fichier) {
  if (!store.duFichier(fichier).length) { store.marquerEnvoye(fichier); return true; }
  const v = store.version(fichier), date = Math.max(secondes(), (publies[fichier] || 0) + 1);
  const evs = await emballer(fichier, date);
  publies[fichier] = date; caches.set(fichier, evs); garder();
  const prets = relais.filter((r) => r.pret); if (!prets.length) return false;
  // Sort de la file dès qu'un relais l'a bien reçu, et si rien n'a bougé pendant l'envoi. Les autres suivent.
  const recu = await new Promise((ok) => { let reste = prets.length; prets.forEach((r) => deposerFichier(r, fichier, evs, date).then((x) => { reste--; if (x) ok(true); else if (!reste) ok(false); })); });
  if (recu && store.version(fichier) === v) store.marquerEnvoye(fichier);
  return recu;
}
function envoyer() {
  if (envoiEnCours || !conf) return envoiEnCours || Promise.resolve();
  const tour = async () => {
    let echec = false;
    while (conf && store.aEnvoyer.size && relais.some((r) => r.pret) && !echec) {
      majStatut();
      const lot = [...store.aEnvoyer].slice(0, 6);
      echec = (await Promise.all(lot.map(publier))).every((x) => !x);
    }
    return echec;
  };
  // Le verrou s'ouvre toujours, même s'il n'y avait rien à envoyer ou si un envoi a planté.
  envoiEnCours = Promise.resolve().then(tour).catch(() => true).then((echec) => {
    envoiEnCours = null; majStatut();
    if (conf && store.aEnvoyer.size && relais.some((r) => r.pret)) return planifier(echec ? 5000 : 200);
    // Un relais arrivé pendant l'envoi l'a peut-être manqué : on repasse, une fois les réponses rentrées.
    clearTimeout(reprise); reprise = setTimeout(() => relais.filter((r) => r.pret).forEach(rattraper), 2500);
  });
  return envoiEnCours;
}
function planifier(d) { clearTimeout(minuterie); minuterie = setTimeout(envoyer, d); }
/** Un relais revient après une absence : on lui redonne ce qu'il a manqué de nous. */
async function rattraper(r) {
  for (const [fichier, date] of Object.entries(publies)) {
    if (!r.pret || !conf) return;
    if ((memo(r).recu[fichier] || 0) >= date || store.aEnvoyer.has(fichier) || r.refus[fichier] > 2) continue;
    let evs = caches.get(fichier);
    if (!evs) { evs = await emballer(fichier, date); caches.set(fichier, evs); }
    if (!(await deposerFichier(r, fichier, evs, date))) r.refus[fichier] = (r.refus[fichier] || 0) + 1; // il n'en veut pas : on n'insiste pas
  }
}

/* --- Vie de la connexion ----------------------------------------------------------------- */
function allumer() {
  ouvertLe = Date.now();
  relais = RELAIS.map((url) => ({ url, ws: null, pret: false, essais: 0, attente: new Map(), refus: {} }));
  majStatut(); relais.forEach(brancher);
  setTimeout(majStatut, 6100);
}
function eteindre() { relais.forEach((r) => { r.arret = true; debrancher(r); }); relais = []; lus = new Map(); morceaux = new Map(); caches = new Map(); }

export function synchroniser(neuf) {
  if (!conf) return;
  ouvertLe = Date.now();
  for (const r of relais) { if (neuf !== true && r.ws?.readyState === 1 && r.pret) demander(r); else { r.essais = 0; brancher(r); } }
}
let demarre = false, cacheLe = 0;
export async function demarrer() {
  if (!demarre) {
    demarre = true;
    store.sur(({ local }) => { if (local && conf) { majStatut(); planifier(350); } });
    document.addEventListener('visibilitychange', () => { if (document.hidden) cacheLe = Date.now(); else synchroniser(Date.now() - cacheLe > 20000); });
    addEventListener('online', () => synchroniser(true));
    addEventListener('offline', () => relais.forEach((r) => debrancher(r)));
    addEventListener('pageshow', (e) => { if (e.persisted) synchroniser(true); });
    // Un fil coupé ne prévient pas toujours : on sonde de temps en temps.
    setInterval(() => { if (document.hidden || !conf) return; for (const r of relais) if (r.pret && r.ws?.readyState === 1) { r.ws.send(JSON.stringify(['REQ', 'sonde', filtre({ limit: 1 })])); clearTimeout(r.limite); r.limite = setTimeout(() => debrancher(r), 9000); } }, 30000);
  }
  appareil = (await store.etat.lire('appareil')) || hex(crypto.getRandomValues(new Uint8Array(5)));
  store.etat.ecrire('appareil', appareil);
  let code = null; try { code = lireCode(localStorage.getItem('pf-lien')); } catch { /* */ }
  code ||= lireCode(await store.etat.lire('lien'));
  if (!code || conf) return;
  const e = await store.etat.lire('relais'), cles = await clesDe(code);
  if (conf) return; // un lien vient d'être ouvert entre-temps
  memoire = e?.memoire || {}; publies = e?.publies || {}; conf = cles; allumer();
}
async function retenir(code) {
  eteindre();
  memoire = {}; publies = {}; conf = await clesDe(code);
  try { localStorage.setItem('pf-lien', code); } catch { /* */ }
  store.etat.ecrire('lien', code); garder();
  allumer();
}
const attendre = (vrai, ms) => new Promise((ok) => {
  const fin = (v) => { clearInterval(i); clearTimeout(t); ok(v); };
  const i = setInterval(() => { if (vrai()) fin(true); }, 120), t = setTimeout(() => fin(false), ms);
});
/** Ce téléphone se présente : l'autre voit qu'il a rejoint le carnet. */
export const sePresenter = () => { if (conf && store.moi() && store.lireFiche(`tel-${appareil}`)?.nom !== store.moi()) store.poser(`tel-${appareil}`, { nom: store.moi() }); };
export const telephones = () => store.toutes((f) => f.id.startsWith('tel-') && f.nom);
export const accompagne = () => !!conf && telephones().some((f) => f.id !== `tel-${appareil}`);

/** Crée le carnet partagé. Rien à saisir. */
export async function creer() {
  if (!conf) { await retenir(nouveauCode()); store.tousFichiers().forEach(store.marquerAEnvoyer); }
  sePresenter();
  if (!(await attendre(() => statut.mode === 'ok', 20000))) throw new Error('Pas de réseau pour l’instant. Réessayez dans un moment.');
}
/** Rejoint un carnet existant avec le code du lien. */
export async function connecter(code) {
  if (conf?.code !== code) await retenir(code);
  const arrive = await attendre(() => store.reglage('profil') && statut.mode !== 'horsligne' && relais.some((r) => r.pret), 15000);
  if (!arrive) {
    const joint = relais.some((r) => r.pret);
    deconnecter();
    throw new Error(joint ? 'Ce carnet est encore vide. Demandez à l’autre d’ouvrir l’app, puis réessayez.' : 'Pas de réseau pour l’instant. Réessayez dans un moment.');
  }
  sePresenter();
}
export function deconnecter() {
  conf = null; eteindre(); clearTimeout(minuterie); clearTimeout(reprise); memoire = {}; publies = {};
  try { localStorage.removeItem('pf-lien'); } catch { /* */ }
  store.etat.ecrire('lien', ''); garder(); majStatut();
}
