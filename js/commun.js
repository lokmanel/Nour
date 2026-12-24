/* Données dérivées et petits outils partagés par les écrans. */
import * as store from './store.js';
import { age, journee, debutJournee, finJournee, hm, duree, decaleCle, MIN, HEURE } from './age.js';
import { etapeDe } from './contenu.js';

export const h = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const nb = (n) => Number(n).toLocaleString('fr-FR');
export const s = (n, mot, plur = mot + 's') => `${nb(n)} ${n > 1 ? plur : mot}`;

export const profil = () => {
  const p = store.reglage('profil', {});
  return { nom: p.nom || '', naissance: p.naissance, debut: store.reglage('debut', 7) };
};
export const sonNom = () => profil().nom || 'Notre petite fée';
export const ageActuel = () => age(profil().naissance);
export const etape = () => etapeDe(ageActuel().mois);
export const LOOK = { peau: 'peche', cheveux: 'rose', coiffure: 'longs' };
export const look = (e = etape()) => ({ ...LOOK, ...store.reglage('look', {}), ailes: e.ailes, tenue: e.tenue, voile: e.voile });
export const jourActuel = () => journee(Date.now(), profil().debut);
export const reperesLait = () => store.reglage('reperes', null) || etape().lait.jour;

/* --- Types d'événements --------------------------------------------------- */
export const TYPES = {
  bib: { nom: 'Biberon', ton: 'rose', fee: 'lactea', dire: (e) => `${e.ml} ml` },
  dodo: { nom: 'Dodo', ton: 'violet', fee: 'selene', dire: (e) => (e.fin ? `${duree(e.fin - e.t)}, jusqu’à ${hm(e.fin)}` : 'en cours') },
  couche: { nom: 'Couche', ton: 'lagon', fee: 'ondine', dire: (e) => [e.pipi && 'pipi', e.selles && 'selles'].filter(Boolean).join(' et ') || 'change' },
  repas: { nom: 'Repas', ton: 'soleil', fee: 'lactea', des: 4, dire: (e) => [e.quoi, e.combien, e.reaction && 'réaction à surveiller'].filter(Boolean).join(', ') },
  ventre: { nom: 'Sur le ventre', ton: 'soleil', fee: 'solea', jusqua: 9, dire: (e) => `${e.min} min` },
  bain: { nom: 'Bain', ton: 'lagon', fee: 'ondine', dire: () => '' },
  vitd: { nom: 'Vitamine D', ton: 'soleil', fee: 'florine', dire: () => 'donnée' },
  med: { nom: 'Médicament', ton: 'vert', fee: 'florine', dire: (e) => [e.nom, e.dose].filter(Boolean).join(', ') },
  temp: { nom: 'Température', ton: 'vert', fee: 'florine', dire: (e) => `${String(e.c.toFixed(1)).replace('.', ',')} °C` },
  poids: { nom: 'Poids et taille', ton: 'vert', fee: 'florine', dire: (e) => [e.kg && `${String(e.kg).replace('.', ',')} kg`, e.cm && `${String(e.cm).replace('.', ',')} cm`].filter(Boolean).join(', ') },
  note: { nom: 'Petit mot', ton: 'soleil', fee: 'solea', dire: () => '' },
};
export const typesVisibles = () => { const m = ageActuel().mois; return Object.keys(TYPES).filter((k) => (TYPES[k].des ?? 0) <= m && m < (TYPES[k].jusqua ?? 999)); };

/* --- Où en est-on ? ------------------------------------------------------- */
export function suivi(maintenant = Date.now()) {
  const bibs = store.evenements('bib').filter((e) => e.t <= maintenant + 5 * MIN);
  const dernier = bibs[bibs.length - 1];
  const r = { dernier };
  if (dernier) {
    const ecarts = [];
    for (let i = bibs.length - 1; i > 0 && ecarts.length < 10 && maintenant - bibs[i].t < 5 * 24 * HEURE; i--) {
      const d = (bibs[i].t - bibs[i - 1].t) / MIN;
      if (d >= 90 && d <= 480) ecarts.push(d);
    }
    const [mini, maxi] = etape().lait.entre;
    if (ecarts.length >= 4) {
      ecarts.sort((a, b) => a - b);
      const med = Math.max(mini - 60, Math.min(maxi + 60, ecarts[ecarts.length >> 1]));
      r.prochain = { de: dernier.t + (med - 20) * MIN, a: dernier.t + (med + 20) * MIN, source: 'vous' };
    } else r.prochain = { de: dernier.t + mini * MIN, a: dernier.t + maxi * MIN, source: 'age' };
  }
  const dodos = store.evenements('dodo');
  const d = dodos[dodos.length - 1];
  if (d && !d.fin && maintenant - d.t < 16 * HEURE) r.dort = d;
  else {
    if (d?.fin && maintenant - d.t < 16 * HEURE) { // réveil noté par erreur : son dernier dodo peut reprendre
      r.fini = d;
      r.encore = !store.toutes((e) => (e.k === 'bib' || e.k === 'repas') && e.t > d.fin - MIN).length; // tant qu'elle n'a rien mangé depuis
    }
    const reveil = Math.max(0, ...dodos.filter((x) => x.fin && x.fin <= maintenant + MIN).map((x) => x.fin));
    if (reveil && maintenant - reveil < 12 * HEURE) r.eveil = reveil;
  }
  return r;
}

/* --- Bilan d'une journée --------------------------------------------------- */
export function bilan(k, maintenant = Date.now()) {
  const { debut } = profil();
  const a = debutJournee(k, debut), b = finJournee(k, debut);
  const tous = store.evenements();
  const liste = tous.filter((e) => TYPES[e.k] && e.t >= a && e.t < b);
  const bibs = liste.filter((e) => e.k === 'bib');
  const couches = liste.filter((e) => e.k === 'couche');
  // Un dodo laissé ouvert s'arrête au suivant ; deux dodos qui se chevauchent n'en font qu'un.
  const brut = tous.filter((e) => e.k === 'dodo');
  const dodos = [];
  brut.forEach((e, i) => {
    const fin = e.fin || (brut[i + 1] ? brut[i + 1].t : maintenant - e.t < 16 * HEURE ? maintenant : e.t);
    const de = Math.max(a, e.t), vers = Math.min(b, fin), avant = dodos[dodos.length - 1];
    if (vers <= de) return;
    if (avant && de < avant.vers) avant.vers = Math.max(avant.vers, vers); else dodos.push({ de, vers });
  });
  return {
    k, a, b, liste, bibs, dodos,
    ml: bibs.reduce((n, e) => n + (e.ml || 0), 0),
    dodo: dodos.reduce((n, e) => n + e.vers - e.de, 0),
    pluslong: Math.max(0, ...dodos.map((e) => e.vers - e.de)),
    pipi: couches.filter((e) => e.pipi).length, selles: couches.filter((e) => e.selles).length, couches: couches.length,
  };
}
export const derniersJours = (n, fin = jourActuel()) => Array.from({ length: n }, (_, i) => decaleCle(fin, i - n + 1));

/* --- Ce que dit le carnet --------------------------------------------------- */
const moy = (t) => t.reduce((a, b) => a + b, 0) / t.length;
export function observations() {
  const auj = jourActuel();
  const pleins = derniersJours(15, auj).slice(0, 14).map((k) => bilan(k)).filter((b) => b.bibs.length >= 3);
  const r = [];
  const sem = pleins.filter((b) => b.k > decaleCle(auj, -8));
  const avant = pleins.filter((b) => b.k <= decaleCle(auj, -8));
  if (sem.length >= 3) {
    const m = moy(sem.map((b) => b.ml));
    let t = `En moyenne ${nb(Math.round(m / 10) * 10)} ml par jour, en ${nb(Math.round(moy(sem.map((b) => b.bibs.length)) * 10) / 10)} biberons.`;
    if (avant.length >= 3) { const d = Math.round((m - moy(avant.map((b) => b.ml))) / 10) * 10; if (Math.abs(d) >= 30) t += ` C’est ${nb(Math.abs(d))} ml ${d > 0 ? 'de plus' : 'de moins'} que la semaine d’avant.`; }
    r.push(t);
  }
  const { debut } = profil();
  const nuits = pleins.map((b) => {
    const minuit = b.a + (24 - debut) * HEURE;
    const soir = b.bibs.filter((e) => e.t >= minuit - 6 * HEURE && e.t < minuit + HEURE).pop();
    return soir && { tard: soir.t >= minuit - HEURE, reveils: b.bibs.filter((e) => e.t >= minuit + HEURE).length };
  }).filter(Boolean);
  const tard = nuits.filter((n) => n.tard), tot = nuits.filter((n) => !n.tard);
  if (tard.length >= 2 && tot.length >= 2) {
    const a = moy(tard.map((n) => n.reveils)), b = moy(tot.map((n) => n.reveils));
    if (Math.abs(a - b) >= 0.4) r.push(`Dernier biberon après 23 h : ${s(Math.round(a), 'biberon')} dans la nuit. Avant 23 h : ${nb(Math.round(b))}. C’est une moyenne sur ${nuits.length} nuits.`);
  }
  const longs = sem.map((b) => b.pluslong).filter(Boolean);
  if (longs.length >= 3) r.push(`Son plus long sommeil de la semaine : ${duree(Math.max(...longs))}.`);
  return r;
}
