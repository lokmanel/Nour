/* ==========================================================================
   Le carnet : une collection de fiches { id, u (modifiée le), par, x (supprimée), ... }
   Règle de fusion entre les deux téléphones : pour une même fiche, la plus
   récente gagne. Rien n'est jamais vraiment effacé (x: 1), donc une suppression
   se propage aussi.
   ========================================================================== */
import { cle } from './age.js';

const fiches = new Map();
const ecouteurs = new Set();
let base = null;

/** Fichier de rangement d'une fiche. L'id porte la date de création : une fiche ne change jamais de fichier. */
export function fichierDe(id) {
  const m = /^[ec]-(\d{4})(\d{2})(\d{2})-/.exec(id);
  return m ? `jours/${m[1]}-${m[2]}-${m[3]}.json` : id === 'photo' ? 'photo.json' : 'famille.json';
}
export const aEnvoyer = new Set();
const versions = new Map();
export const version = (fichier) => versions.get(fichier) || 0;

export const moi = () => { try { return localStorage.getItem('pf-moi') || ''; } catch { return ''; } };
export const devenir = (nom) => { try { localStorage.setItem('pf-moi', nom); } catch { /* */ } };

/* --- Mémoire du téléphone (IndexedDB, avec repli en mémoire vive) --------- */
const ouvrir = () => new Promise((ok) => {
  try {
    const r = indexedDB.open('petite-fee', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('fiches', { keyPath: 'id' }); r.result.createObjectStore('etat'); };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ok(null);
  } catch { ok(null); }
});
const lire = (magasin, methode, ...a) => new Promise((ok) => {
  if (!base) return ok(undefined);
  const r = base.transaction(magasin).objectStore(magasin)[methode](...a);
  r.onsuccess = () => ok(r.result); r.onerror = () => ok(undefined);
});
function ecrire(magasin, fn) {
  if (!base) return Promise.resolve();
  return new Promise((ok) => { const t = base.transaction(magasin, 'readwrite'); fn(t.objectStore(magasin)); t.oncomplete = ok; t.onerror = ok; t.onabort = ok; });
}
export const etat = {
  lire: (k) => lire('etat', 'get', k),
  ecrire: (k, val) => ecrire('etat', (m) => m.put(val, k)),
};

export async function ouvrirCarnet() {
  base = await ouvrir();
  for (const f of (await lire('fiches', 'getAll')) || []) fiches.set(f.id, f);
  for (const f of (await etat.lire('aEnvoyer')) || []) aEnvoyer.add(f);
  try { navigator.storage?.persist?.(); } catch { /* facultatif */ }
}

const garderFile = () => etat.ecrire('aEnvoyer', [...aEnvoyer]);
export function marquerEnvoye(fichier) { aEnvoyer.delete(fichier); garderFile(); }
export function marquerAEnvoyer(fichier) { aEnvoyer.add(fichier); garderFile(); }

/* --- Lecture -------------------------------------------------------------- */
export const lireFiche = (id) => { const f = fiches.get(id); return f && !f.x ? f : undefined; };
export const toutes = (filtre) => { const r = []; for (const f of fiches.values()) if (!f.x && filtre(f)) r.push(f); return r; };
export const evenements = (type) => toutes((f) => f.id.startsWith('e-') && Number.isFinite(f.t) && (type ? f.k === type : f.k)).sort((a, b) => a.t - b.t);
export const duFichier = (fichier) => [...fiches.values()].filter((f) => fichierDe(f.id) === fichier).sort((a, b) => (a.id < b.id ? -1 : 1));
export const toutLeCarnet = () => [...fiches.values()];
export const tousFichiers = () => new Set([...fiches.keys()].map(fichierDe));
/** La date de la dernière écriture connue ici : de deux téléphones, le plus à jour est celui qui a la plus grande. */
export const fraicheur = () => { let m = 0; for (const f of fiches.values()) if (f.u > m) m = f.u; return m; };
export const reglage = (id, defaut) => { const f = lireFiche(id); return f ? f.v : defaut; };

/* --- Écriture ------------------------------------------------------------- */
export const sur = (fn) => { ecouteurs.add(fn); return () => ecouteurs.delete(fn); };
const prevenir = (info) => ecouteurs.forEach((fn) => fn(info));

export const nouvelId = () => `e-${cle(new Date()).replace(/-/g, '')}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export function poser(id, donnees, { remplace = true } = {}) {
  const avant = fiches.get(id);
  const f = { ...(remplace ? {} : avant), ...donnees, id, par: donnees.par || (remplace ? undefined : avant?.par) || moi(), u: Math.max(Date.now(), (avant?.u || 0) + 1) };
  for (const k of Object.keys(f)) if (f[k] === undefined || f[k] === '' || f[k] === null) delete f[k];
  fiches.set(id, f);
  versions.set(fichierDe(id), version(fichierDe(id)) + 1);
  aEnvoyer.add(fichierDe(id)); garderFile();
  ecrire('fiches', (m) => m.put(f));
  prevenir({ local: true, fiches: [f] });
  return f;
}
export const regler = (id, val) => poser(id, { v: val });
export function supprimer(id) { const f = fiches.get(id); if (f) poser(id, { k: f.k, t: f.t, x: 1, par: f.par }); return f; }
export function restaurer(f) { const { u, x, ...reste } = f; return poser(f.id, reste); }

const plusRecente = (a, b) => a.u !== b.u ? a.u > b.u : JSON.stringify(a) > JSON.stringify(b);

/** Fusionne des fiches venues de l'autre téléphone. Rend { changees, enAvance } ;
    enAvance = ce téléphone a des fiches que le fichier distant n'a pas encore. */
export function fusionner(fichier, distantes) {
  const changees = [];
  const vues = new Map();
  for (const f of distantes) {
    if (!f || typeof f.id !== 'string' || typeof f.u !== 'number') continue;
    vues.set(f.id, f);
    const ici = fiches.get(f.id);
    if (!ici || plusRecente(f, ici)) { fiches.set(f.id, f); changees.push(f); }
  }
  let enAvance = false;
  for (const f of duFichier(fichier)) { const d = vues.get(f.id); if (!d || (d !== f && plusRecente(f, d))) { enAvance = true; break; } }
  if (changees.length) {
    ecrire('fiches', (m) => changees.forEach((f) => m.put(f)));
    prevenir({ local: false, fiches: changees });
  }
  return { changees, enAvance };
}

/** La sauvegarde n'emporte ni la clé du partage, ni celle des notifications, ni les adresses privées des agendas. */
export const exporter = () => JSON.stringify({ app: 'petite-fee', le: new Date().toISOString(), fiches: [...fiches.values()].filter((f) => !/^(agenda-(cle|lien-)|avis-(cle|service)$)/.test(f.id)) }, null, 1);
export function importer(texte) {
  const d = JSON.parse(texte);
  if (d.app !== 'petite-fee' || !Array.isArray(d.fiches)) throw new Error('Ce fichier ne vient pas de l’app.');
  const parFichier = new Map();
  for (const f of d.fiches) { const n = fichierDe(String(f.id)); parFichier.set(n, [...(parFichier.get(n) || []), f]); }
  let n = 0;
  for (const [fichier, liste] of parFichier) { n += fusionner(fichier, liste).changees.length; marquerAEnvoyer(fichier); }
  return n;
}
