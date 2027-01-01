/* ==========================================================================
   Les notifications : sa fenêtre de sommeil, sa fenêtre d'éveil. Rien d'autre.

   Un site ne peut pas se réveiller tout seul quand il est fermé. C'est donc un mini-service à nous (dossier service/, hébergé
   gratuitement chez Cloudflare) qui garde le prochain message et l'envoie à l'heure dite. Dès qu'un parent note un réveil ou un dodo :
   1. prochain() calcule la prochaine fenêtre (il n'y en a toujours qu'une) ;
   2. programmer() remplace le message en attente par celui-là, ou le retire ;
   3. à l'heure dite, chaque téléphone abonné le reçoit et sw.js l'affiche.

   Le message part chiffré (AES-256-GCM), avec une clé qui ne vit que dans le carnet. Le nom de la boîte en vient aussi.
   L'adresse du service est dans le carnet : un parent la colle une fois, l'autre téléphone la reçoit tout seul.
   ========================================================================== */
import * as store from './store.js';
import { etape, jourActuel, sonNom } from './commun.js';
import { hm, duree, MIN, HEURE } from './age.js';
import { prevues } from './tranches.js';
import { enCours, habituel } from './reel.js';

/** L'adresse du mini-service, ou '' tant qu'il n'est pas branché. */
export const service = () => store.reglage('avis-service', '');
const NUIT = [23, 7]; // de 23 h à 7 h, on laisse dormir, sauf demande

/* --- Les réglages, communs aux deux téléphones ----------------------------------- */
export const reglages = () => ({ avant: 10, fenetre: 0, nuit: 0, ...store.reglage('avis', {}) });
export const regler = (x) => store.regler('avis', { ...reglages(), ...x });

/* --- La prochaine fenêtre --------------------------------------------------------- */
const a5 = (t) => Math.round(t / (5 * MIN)) * 5 * MIN;
const milieu = ([a, b]) => (a + b) / 2;
/** Combien de temps elle reste éveillée, puis endormie, dans cette tranche. En minutes. */
export function durees(cle) {
  const e = etape(), p = prevues(jourActuel()).find((x) => x.cle === cle), { fenetre } = reglages();
  // Son rythme à elle, sans jamais s'éloigner de ce qui est tenable à son âge.
  const eveil = fenetre || Math.min(e.eveil[1] + 30, Math.max(e.eveil[0], habituel(cle, 'eveil') ?? milieu(p?.eveil || e.eveil)));
  return { eveil, dodo: habituel(cle, 'dodo') ?? (p?.dodo ? milieu(p.dodo) : undefined), connu: habituel(cle, 'dodo') !== undefined };
}
const laNuit = (t) => { const h = new Date(t).getHours(); return h >= NUIT[0] || h < NUIT[1]; };

/** { quoi: 'sommeil' | 'eveil', vers, a, titre, texte, tu } : la fenêtre s'ouvre à `vers`, on prévient à `a`. `tu` : pourquoi on ne dira rien. */
export function prochain(maintenant = Date.now()) {
  const c = enCours(); if (!c) return null;
  const d = durees(c.cle), { avant, nuit } = reglages(), dort = c.encours === 'dodo', dure = dort ? d.dodo : d.eveil;
  if (!dure) return null;
  const vers = a5(c.depuis + dure * MIN), tot = Math.max(vers - avant * MIN, c.depuis + 5 * MIN);
  const a = tot < maintenant - 2 * MIN && vers > maintenant + 2 * MIN ? vers : tot; // noté trop tard pour prévenir en avance : on prévient à l'heure
  const dans = Math.round((vers - a) / MIN), nom = sonNom();
  const quand = dans >= 3 ? ` dans ${duree(dans * MIN)}` : '';
  const m = dort
    ? { quoi: 'eveil', titre: `Fenêtre d’éveil${quand}`, texte: `${nom} dort depuis ${hm(c.depuis)}. ${d.connu ? 'D’habitude, elle' : 'À son âge, elle'} se réveille vers ${hm(vers)}.` }
    : { quoi: 'sommeil', titre: `Fenêtre de sommeil${quand}`, texte: `${nom} est éveillée depuis ${hm(c.depuis)}. ${dans >= 3 ? 'On la prépare pour un dodo' : 'C’est le moment du dodo,'} vers ${hm(vers)}.` };
  return { ...m, vers, a, depuis: c.depuis, tu: a < maintenant - 3 * MIN ? 'passe' : !nuit && laNuit(a) ? 'nuit' : '' };
}

/* --- Chiffrer ---------------------------------------------------------------------- */
const enc = new TextEncoder();
const b64 = (o) => btoa(String.fromCharCode(...new Uint8Array(o))), deB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const hex = (o) => [...new Uint8Array(o)].map((x) => x.toString(16).padStart(2, '0')).join('');
/** La clé existe dès qu'un des deux parents a activé les notifications. */
const clePartagee = (creer) => store.reglage('avis-cle') || (creer ? store.regler('avis-cle', b64(crypto.getRandomValues(new Uint8Array(32)))).v : null);
const sujet = async (cle, quoi = '') => `fee-${hex(await crypto.subtle.digest('SHA-256', enc.encode(`petite-fee/avis/${quoi}/${cle}`))).slice(0, 40)}`;
export async function chiffrer(cle, objet) {
  const k = await crypto.subtle.importKey('raw', deB64(cle), 'AES-GCM', false, ['encrypt']), iv = crypto.getRandomValues(new Uint8Array(12));
  const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, enc.encode(JSON.stringify(objet)))), t = new Uint8Array(12 + c.length);
  t.set(iv); t.set(c, 12); return b64(t);
}

/* --- Programmer -------------------------------------------------------------------- */
let minuterie = 0, enRoute = null;
/** Un envoi « simple » (du texte, sans en-tête) : il part même si on ferme l'app juste après. */
async function demander(quoi, d, garde) {
  const r = await fetch(`${service()}/${quoi}`, d ? { method: 'POST', body: JSON.stringify(d), keepalive: garde } : undefined);
  if (!r.ok) throw new Error(`service ${r.status}`);
  return r.json();
}
async function mettre() {
  const cle = clePartagee(); if (!cle || !service()) return;
  const p = prochain(), muet = !p || p.tu, m = muet ? null : { quoi: p.quoi, titre: p.titre, texte: p.texte };
  // nom : cette fenêtre-là, et pas une autre. Le service ne la fait sonner qu'une fois, même si les deux téléphones la demandent.
  const d = { boite: await sujet(cle), v: store.fraicheur(), ...(muet ? {} : { quand: p.a, nom: await sujet(cle, `${p.quoi}/${p.depuis}`) }) };
  const quoi = JSON.stringify([service(), d.boite, d.quand, d.nom, m]); if (await store.etat.lire('avis-mis') === quoi) return;
  await demander('fenetre', muet ? d : { ...d, message: await chiffrer(cle, m) }, true);
  await store.etat.ecrire('avis-mis', quoi);
}
/** Une seule mise à jour à la fois, et toujours une dernière avec les notes les plus récentes. */
export function programmer(delai = 250) {
  clearTimeout(minuterie); if (!service()) return;
  minuterie = setTimeout(async () => {
    while (enRoute) await enRoute;
    enRoute = mettre().catch(() => programmer(30000)).finally(() => { enRoute = null; }); // pas de réseau : on réessaie tant que l'app est ouverte
  }, delai);
}

/* --- Ce téléphone ------------------------------------------------------------------- */
const local = (v) => { try { if (v === undefined) return localStorage.getItem('pf-avis') || ''; localStorage.setItem('pf-avis', v); } catch { /* */ } return v || ''; };
export const installee = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
/** 'brancher' (pas encore de service), 'oui', 'non', 'a-voir' (jamais demandé), 'refuse' (bloquées dans le téléphone), 'installer' (iPhone : il faut l'app, pas Safari), 'impossible'. */
export function etatIci() {
  if (!service()) return 'brancher';
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return /iPhone|iPad/.test(navigator.userAgent) && !installee() ? 'installer' : 'impossible';
  if (Notification.permission === 'denied') return 'refuse';
  return local() === 'oui' && Notification.permission === 'granted' ? 'oui' : local() === 'non' ? 'non' : 'a-voir';
}
export const pasIci = () => local('non');

const deB64url = (s) => deB64(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (s.length % 4)) % 4));
async function abonner() {
  const cle = clePartagee(true), { cle: k } = await demander('cle'), reg = await navigator.serviceWorker.ready;
  let a = await reg.pushManager.getSubscription();
  if (a?.options?.applicationServerKey && b64(a.options.applicationServerKey) !== b64(deB64url(k))) { await a.unsubscribe(); a = null; } // un autre service
  a ||= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: deB64url(k) });
  const { endpoint, keys } = a.toJSON();
  await demander('abonner', { boite: await sujet(cle), endpoint, auth: keys.auth, p256dh: keys.p256dh });
  await store.etat.ecrire('avis-abonne', { le: Date.now(), pour: cle + service() });
}
/** Brancher le service : on vérifie qu'il répond avant de le garder pour les deux téléphones. */
export async function brancher(adresse) {
  const h = /^(?:https:\/\/)?([a-z0-9.-]+\.workers\.dev)\/?$/i.exec(adresse.trim())?.[1]; if (!h) return 'forme';
  const u = `https://${h.toLowerCase()}`;
  try { const r = await fetch(`${u}/cle`), { cle } = await r.json(); if (!/^B[\w-]{86}$/.test(cle)) return 'muet'; } catch { return 'muet'; }
  store.regler('avis-service', u); return '';
}

/** À appeler depuis un toucher : le téléphone demande alors la permission. */
export async function activer() {
  if ((await Notification.requestPermission()) !== 'granted') return false;
  await abonner(); local('oui'); await store.etat.ecrire('avis-mis', ''); programmer(0); return true;
}
export async function arreter() {
  local('non');
  const a = await (await navigator.serviceWorker.ready).pushManager.getSubscription(); if (!a) return;
  const cle = clePartagee(); if (cle) await demander('retirer', { boite: await sujet(cle), endpoint: a.endpoint }).catch(() => {});
  await a.unsubscribe();
}
/** Le même chemin que les vraies notifications, jusqu'à ce téléphone seulement. */
export async function essayer() {
  const cle = clePartagee(), a = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
  await demander('essai', { boite: await sujet(cle), endpoint: a.endpoint, message: await chiffrer(cle, { quoi: 'essai', titre: 'Ça marche', texte: 'Petite Fée vous préviendra ici pour ses fenêtres de sommeil et d’éveil.' }) });
}

/** Au démarrage et à chaque retour : un téléphone peut perdre son abonnement (mise à jour, réinstallation), on le renouvelle chaque jour. */
export async function veiller() {
  if (etatIci() === 'oui') { const x = await store.etat.lire('avis-abonne'); if (x?.pour !== store.reglage('avis-cle') + service() || Date.now() - x.le > 20 * HEURE) await abonner().catch(() => {}); }
  programmer();
}
