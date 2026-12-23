/* ==========================================================================
   Synchro entre les deux téléphones, via un dépôt GitHub PRIVÉ.
   - On demande toutes les quelques secondes « du nouveau ? » : la réponse
     « non » (304) est gratuite pour le quota GitHub.
   - On écrit un petit fichier par jour. Si l'autre a écrit en même temps,
     GitHub refuse (409), on fusionne et on recommence : rien ne se perd.
   La clé d'accès ne quitte pas les téléphones et n'ouvre que ce dépôt.
   ========================================================================== */
import * as store from './store.js';

const API = 'https://api.github.com';
const CLE = 'pf-sync';
export const DEPOT = 'petite-fee-carnet';

let conf = null;
let etag = '';
let shas = {};
let enCours = null;
let minuterie = 0;
let echecs = 0;
let derniereActivite = Date.now();
const ecouteurs = new Set();

export const statut = { mode: 'seul', le: 0, message: '' };
export const surStatut = (fn) => ecouteurs.add(fn);
function dire(mode, message = '') {
  if (mode === 'ok') statut.le = Date.now();
  if (statut.mode === mode && statut.message === message) return;
  statut.mode = mode; statut.message = message;
  ecouteurs.forEach((fn) => fn(statut));
}

/* --- Encodages ------------------------------------------------------------ */
const versB64 = (texte) => { const o = new TextEncoder().encode(texte); let s = ''; for (let i = 0; i < o.length; i += 8192) s += String.fromCharCode(...o.subarray(i, i + 8192)); return btoa(s); };
const deB64 = (b) => new TextDecoder().decode(Uint8Array.from(atob(b.replace(/\s/g, '')), (c) => c.charCodeAt(0)));

export const codeInvitation = () => conf && 'FEE-' + versB64(JSON.stringify([conf.o, conf.r, conf.t])).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const lienInvitation = () => conf && `${location.origin}${location.pathname}#rejoindre=${codeInvitation()}`;
export function lireCode(texte) {
  const m = /FEE-([A-Za-z0-9_-]{20,})/.exec(texte || '');
  if (!m) return null;
  try {
    const [o, r, t] = JSON.parse(deB64(m[1].replace(/-/g, '+').replace(/_/g, '/')));
    return o && r && t ? { o, r, t } : null;
  } catch { return null; }
}

/* --- Appels ---------------------------------------------------------------- */
class Souci extends Error { constructor(statutHttp, message) { super(message); this.http = statutHttp; } }

async function appel(chemin, { methode = 'GET', corps, entetes = {}, c = conf } = {}) {
  const rep = await fetch(API + chemin, {
    method: methode, cache: 'no-store',
    headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${c.t}`, ...(corps ? { 'Content-Type': 'application/json' } : {}), ...entetes },
    body: corps ? JSON.stringify(corps) : undefined,
  });
  if (rep.status === 304) return { statut: 304 };
  const json = await rep.json().catch(() => null);
  if (!rep.ok) { const e = new Souci(rep.status, json?.message || `Erreur ${rep.status}`); e.reste = rep.headers.get('x-ratelimit-remaining'); e.retour = rep.headers.get('x-ratelimit-reset'); throw e; }
  return { statut: rep.status, json, etag: rep.headers.get('etag') };
}
const depot = () => `/repos/${encodeURIComponent(conf.o)}/${encodeURIComponent(conf.r)}`;

/* --- Recevoir --------------------------------------------------------------- */
async function recevoir() {
  let tete;
  try { tete = await appel(`${depot()}/commits?per_page=1`, { entetes: etag ? { 'If-None-Match': etag } : {} }); }
  catch (e) {
    if (e.http === 409) { for (const f of store.tousFichiers()) if (!shas[f]) store.marquerAEnvoyer(f); return; } // dépôt encore vide
    throw e;
  }
  if (tete.statut === 304) return;
  const arbre = await appel(`${depot()}/git/trees/${tete.json[0].commit.tree.sha}?recursive=1`);
  const distants = new Map(arbre.json.tree.filter((n) => n.type === 'blob' && /^(famille|photo|jours\/\d{4}-\d\d-\d\d)\.json$/.test(n.path)).map((n) => [n.path, n.sha]));
  for (const [chemin, sha] of distants) {
    if (shas[chemin] === sha) continue;
    const blob = await appel(`${depot()}/git/blobs/${sha}`);
    let contenu = [];
    try { contenu = JSON.parse(deB64(blob.json.content)).fiches || []; } catch { /* fichier abîmé : on le réécrira */ }
    const { enAvance } = store.fusionner(chemin, contenu);
    if (enAvance) store.marquerAEnvoyer(chemin);
    shas[chemin] = sha;
  }
  for (const f of store.tousFichiers()) if (!distants.has(f)) { delete shas[f]; store.marquerAEnvoyer(f); }
  etag = tete.etag || '';
  await store.etat.ecrire('shas', shas);
}

/* --- Envoyer ---------------------------------------------------------------- */
async function envoyer() {
  for (const fichier of [...store.aEnvoyer]) {
    for (let essai = 0; ; essai++) {
      const fiches = store.duFichier(fichier);
      if (!fiches.length) { store.marquerEnvoye(fichier); break; }
      const v = store.version(fichier);
      const texte = `{"v":1,"fiches":[\n${fiches.map((f) => JSON.stringify(f)).join(',\n')}\n]}\n`;
      try {
        const r = await appel(`${depot()}/contents/${fichier}`, { methode: 'PUT', corps: { message: `Carnet : ${fichier.replace('.json', '').replace('jours/', '')}`, content: versB64(texte), ...(shas[fichier] ? { sha: shas[fichier] } : {}) } });
        shas[fichier] = r.json.content.sha;
        await store.etat.ecrire('shas', shas);
        // Sort de la file seulement une fois reçu par GitHub, et si rien n'a bougé pendant l'envoi.
        if (store.version(fichier) === v) store.marquerEnvoye(fichier);
        break;
      } catch (e) {
        const conflit = e.http === 409 || e.http === 422;
        if (!conflit || essai >= 6) throw e;
        await new Promise((ok) => setTimeout(ok, 150 + Math.random() * 350 * (essai + 1)));
        etag = '';
        await recevoir();
      }
    }
  }
}

/* --- Boucle ----------------------------------------------------------------- */
export function synchroniser() {
  if (!conf) return Promise.resolve();
  if (enCours) return enCours;
  enCours = (async () => {
    try {
      if (store.aEnvoyer.size) dire('envoi');
      await recevoir();
      if (store.aEnvoyer.size) { dire('envoi'); await envoyer(); }
      echecs = 0;
      dire('ok');
    } catch (e) {
      echecs++;
      if (e.http === 401) dire('cle', 'La clé GitHub ne marche plus. Refaites la connexion dans Réglages.');
      else if (e.http === 404) dire('cle', 'Le dépôt privé est introuvable avec cette clé.');
      else if (e.http === 403 && e.reste !== '0') dire('cle', 'La clé GitHub n’a pas le droit d’écrire. Il faut « Contents : Read and write ».');
      else if (e.http) dire('attente', 'GitHub est occupé, on réessaie tout seul.');
      else dire('horsligne', 'Hors ligne : tout est gardé ici et partira au retour du réseau.');
    } finally { enCours = null; planifier(); }
  })();
  return enCours;
}

function planifier(delai) {
  clearTimeout(minuterie);
  if (!conf || document.hidden) return;
  const calme = Date.now() - derniereActivite > 120000;
  const d = delai ?? (echecs ? Math.min(60000, 3000 * 2 ** echecs) : calme ? 12000 : 4000);
  minuterie = setTimeout(synchroniser, d);
}

export const estConnecte = () => !!conf;
export const depotConnecte = () => conf && `${conf.o}/${conf.r}`;

export async function demarrer() {
  try { conf = JSON.parse(localStorage.getItem(CLE) || 'null'); } catch { conf = null; }
  shas = (await store.etat.lire('shas')) || {};
  store.sur(({ local }) => { derniereActivite = Date.now(); if (local && conf) planifier(500); });
  const revenir = () => { derniereActivite = Date.now(); if (document.hidden) clearTimeout(minuterie); else synchroniser(); };
  document.addEventListener('visibilitychange', revenir);
  window.addEventListener('online', revenir);
  window.addEventListener('pageshow', (e) => { if (e.persisted) revenir(); });
  document.addEventListener('pointerdown', () => { derniereActivite = Date.now(); }, { passive: true });
  if (conf) { dire('envoi'); synchroniser(); }
}

/** Vérifie la clé et le dépôt avant d'enregistrer quoi que ce soit. */
export async function connecter({ o, r = DEPOT, t }) {
  const c = { o, r, t: (t || '').trim() };
  if (!c.t) throw new Error('Collez la clé GitHub.');
  if (!c.o) {
    try { c.o = (await appel('/user', { c })).json.login; }
    catch (e) { throw new Error(e.http === 401 ? 'GitHub ne reconnaît pas cette clé. Vérifiez qu’elle est copiée en entier.' : 'Impossible de joindre GitHub. Vérifiez la connexion.'); }
  }
  let d;
  try { d = (await appel(`/repos/${encodeURIComponent(c.o)}/${encodeURIComponent(c.r)}`, { c })).json; }
  catch (e) {
    if (e.http === 401) throw new Error('GitHub ne reconnaît pas cette clé. Vérifiez qu’elle est copiée en entier.');
    if (e.http === 404 || e.http === 403) throw new Error(`Cette clé n’ouvre pas le dépôt « ${c.r} ». Il faut le créer, puis le choisir dans « Only select repositories ».`);
    throw new Error('Impossible de joindre GitHub. Vérifiez la connexion.');
  }
  if (d.private === false) throw new Error(`Le dépôt « ${c.r} » est public : tout le monde pourrait lire le carnet. Passez-le en privé d’abord.`);
  conf = c; etag = ''; shas = {}; echecs = 0;
  localStorage.setItem(CLE, JSON.stringify(c));
  await store.etat.ecrire('shas', shas);
  await synchroniser();
  if (statut.mode === 'cle') { const m = statut.message; deconnecter(); throw new Error(m); }
}
export function deconnecter() { conf = null; etag = ''; shas = {}; clearTimeout(minuterie); localStorage.removeItem(CLE); store.etat.ecrire('shas', {}); dire('seul'); }
