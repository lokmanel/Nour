/* ==========================================================================
   La journée en tranches : un repas, un temps d'éveil, une couche, un dodo.
   Ce fichier fait trois choses :
   1. prevues(jour)  : la journée type de son âge, posée sur l'horloge ;
   2. reelles(...)   : ce que vous avez noté, découpé en tranches ;
   3. journeeEnTranches(jour) : les deux côte à côte.
   ========================================================================== */
import * as store from './store.js';
import { profil, suivi, jourActuel } from './commun.js';
import { age, deCle, debutJournee, finJournee, MIN, HEURE } from './age.js';
import { etapeDe } from './contenu.js';

const MEME_REPAS = 75 * MIN; // un complément dans l'heure qui suit reste dans la même tranche

export const etapeDuJour = (k) => etapeDe(age(profil().naissance, deCle(k)).mois);
const quantites = (e) => (e.lait.ml.match(/\d+/g) || []).map(Number);

/* --- 1. Ce qui est prévu --------------------------------------------------- */
const versHeures = (t) => { const [h, m] = t.split(':').map(Number); return h + m / 60; };
export const planPerso = (e) => store.reglage(`plan-${e.de}`, null);

/** Le plan d'une étape, sous la même forme qu'il soit d'origine ou adapté par les parents. */
export function planDe(e) {
  const perso = planPerso(e), ml = quantites(e);
  if (!perso) return e.plan.map(([nom, de, a, quoi, eveil, dodo, mot]) => ({ nom, de, a, quoi, eveil, dodo, mot, ml }));
  return perso.map((t) => {
    const h = versHeures(t.h), d = e.plan.find(([nom]) => nom === t.nom);
    return { nom: t.nom, de: h - 0.5, a: h + 0.5, quoi: t.quoi || 'bib', ml: t.ml ? [t.ml, t.ml] : ml, eveil: t.eveil ? [Math.max(5, t.eveil - 15), t.eveil + 15] : null, dodo: t.dodo ? [Math.max(10, t.dodo - 30), t.dodo + 30] : null, mot: d?.[6] || '' };
  });
}
export function prevues(k) {
  const { debut } = profil(), a = debutJournee(k, debut), b = finJournee(k, debut);
  const minuit = +new Date(deCle(k).setHours(0, 0, 0, 0));
  return planDe(etapeDuJour(k)).map((p) => {
    const large = ((p.a - p.de + 24) % 24) * HEURE; // une plage peut passer minuit
    let de = minuit + p.de * HEURE;
    while (de + large / 2 < a) de += 24 * HEURE;
    while (de + large / 2 >= b) de -= 24 * HEURE;
    return { ...p, de, a: de + large, milieu: de + large / 2 };
  }).sort((x, y) => x.milieu - y.milieu);
}

/** Chaque place garde son moment de la journée ; une tranche ajoutée prend le milieu entre ses voisines. */
export function placer(moments) {
  const connus = moments.filter((x) => x !== null).sort((a, b) => a - b); let n = 0;
  const l = moments.map((x) => (x === null ? null : connus[n++]));
  return l.map((x, i) => {
    if (x !== null) return x;
    let a = i, b = i; while (a >= 0 && l[a] === null) a--; while (b < l.length && l[b] === null) b++;
    const de = a < 0 ? 0 : l[a], vers = b === l.length ? 1439 : l[b];
    return Math.round(de + ((vers - de) * (i - a)) / (b - a));
  });
}

/* --- 2. Ce qui s'est passé --------------------------------------------------- */
const rang = (p) => (p.marque ? 0 : p.repas ? 1 : 2);
export function reelles(deb, fin, maintenant = Date.now(), eveilMax = 90) {
  const tous = store.evenements().filter((e) => e.t >= deb && e.t < fin);
  const brut = tous.filter((e) => e.k === 'dodo');
  // Les noms donnés par les parents. `pour` : le repas nommé. `plus` : une tranche qu'ils ont créée eux-mêmes.
  const noms = new Map(), creees = [];
  for (const m of tous) if (m.k === 'tranche') { if (m.pour && store.lireFiche(m.pour)) noms.set(m.pour, m); else if (m.plus) creees.push(m); }
  const pts = [
    ...creees.map((m) => ({ t: m.t, marque: m })),
    ...tous.filter((e) => e.k === 'bib' || e.k === 'repas').map((e) => ({ t: e.t, repas: e })),
    ...brut.map((e, i) => {
      const encours = !e.fin && !brut[i + 1] && maintenant - e.t < 16 * HEURE;
      return { t: e.t, dodo: { e, de: e.t, vers: e.fin || (encours ? Math.max(e.t, maintenant) : brut[i + 1]?.t ?? e.t), encours } };
    }),
  ].sort((x, y) => x.t - y.t || rang(x) - rang(y));

  const r = []; let c = null;
  const limite = (eveilMax + 60) * MIN; // au-delà, on ne devine plus l'heure du réveil
  const ouvre = (debut) => { c = { debut, repas: [], dodos: [], couches: [], autres: [] }; r.push(c); };
  for (const p of pts) {
    if (p.dodo) { if (!c) ouvre(p.t); c.dodos.push(p.dodo); continue; }
    const d = c?.dodos[c.dodos.length - 1], avant = c?.repas[c.repas.length - 1];
    const marque = p.marque || noms.get(p.repas.id);
    if (!c) ouvre(p.t);
    else if (d && p.t < d.vers) { // nourrie en dormant : le dodo se partage entre les deux tranches
      const reste = { ...d, de: p.t, suite: true };
      d.vers = p.t; d.encours = false; ouvre(p.t); c.dodos.push(reste);
    } else if (d) ouvre(p.t - d.vers <= limite ? d.vers : p.t);
    else if (marque?.plus || (avant ? p.t - avant.t >= MEME_REPAS : p.t - c.debut > limite)) ouvre(p.t);
    c.marque ||= marque;
    if (p.repas) c.repas.push(p.repas);
  }
  // Réveillée et pas encore nourrie : la tranche suivante a déjà commencé.
  const d = c?.dodos[c.dodos.length - 1];
  if (d && !d.encours && maintenant < fin && maintenant >= d.vers - 2 * MIN && maintenant - d.vers < 12 * HEURE) { ouvre(d.vers); c.attente = true; }

  for (const e of tous) {
    if (['dodo', 'bib', 'repas', 'tranche'].includes(e.k)) continue;
    let i = r.length - 1;
    while (i > 0 && e.t < r[i].debut) i--;
    if (r[i]) (e.k === 'couche' ? r[i].couches : r[i].autres).push(e);
  }
  r.forEach((t, i) => {
    const suivante = r[i + 1], precedente = r[i - 1], d0 = t.dodos[0];
    t.plus = !!t.marque?.plus;
    t.coupee = !!suivante?.marque?.plus;
    // Un biberon en plus au milieu d'un éveil ne remet pas l'éveil à zéro.
    t.depuis = t.plus && precedente && !precedente.dodos.length ? precedente.depuis : t.debut;
    t.fin = suivante ? suivante.debut : Math.min(maintenant, fin);
    t.derniere = !suivante;
    t.ref = t.repas[0]?.t ?? (t.attente ? maintenant : t.marque ? t.marque.t : t.debut);
    t.ml = t.repas.reduce((n, e) => n + (e.ml || 0), 0);
    t.dodo = t.dodos.reduce((n, x) => n + x.vers - x.de, 0);
    t.dort = t.dodos.some((x) => x.encours);
    if (d0) t.eveil = d0.suite ? 0 : Math.max(0, d0.de - t.debut);
    else if (t.derniere && maintenant - t.debut < 9 * HEURE) { t.eveil = Math.max(0, maintenant - t.debut); t.eveilEnCours = true; }
    else if (suivante) t.eveilSansDodo = suivante.debut - t.debut;
  });
  return r;
}

/* --- 3. Côte à côte ------------------------------------------------------------ */
/** Associe chaque tranche réelle à la tranche prévue la plus proche, sans jamais croiser. */
export function associer(reel, plan) {
  const SEUL = 100, n = reel.length, m = plan.length;
  const ecart = (i, j) => Math.abs(reel[i].ref - plan[j].milieu) / MIN;
  const c = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
    if (!i || !j) { c[i][j] = (i + j) * SEUL; continue; }
    c[i][j] = Math.min(c[i - 1][j] + SEUL, c[i][j - 1] + SEUL, c[i - 1][j - 1] + ecart(i - 1, j - 1));
  }
  const paires = [];
  for (let i = n, j = m; i || j;) {
    if (i && j && c[i][j] === c[i - 1][j - 1] + ecart(i - 1, j - 1)) paires.push([reel[--i], plan[--j]]);
    else if (i && c[i][j] === c[i - 1][j] + SEUL) paires.push([reel[--i], null]);
    else paires.push([null, plan[--j]]);
  }
  return paires.reverse();
}

const compare = (v, de, a, marge) => (v < de - marge ? v - de : v > a + marge ? v - a : 0);
function ecarts(r, p) {
  if (!r || !p) return {};
  const o = {};
  if (r.ml && p.ml?.length && !r.repas.some((e) => e.k === 'repas')) o.repas = compare(r.ml, p.ml[0], p.ml[1], 10);
  if (p.eveil && r.eveil !== undefined && !r.dodos[0]?.suite) { const x = compare(r.eveil, p.eveil[0] * MIN, p.eveil[1] * MIN, 10 * MIN); if (!r.eveilEnCours || x > 0) o.eveil = x; }
  if (p.dodo && r.dodo) { const x = compare(r.dodo, p.dodo[0] * MIN, p.dodo[1] * MIN, 15 * MIN); if (!r.dort || x > 0) o.dodo = x; }
  if (r.couches.length) o.couche = 0;
  return o;
}

export function journeeEnTranches(k, maintenant = Date.now()) {
  const { debut } = profil(), a = debutJournee(k, debut), b = finJournee(k, debut);
  const auj = k === jourActuel(), plan = prevues(k), eveilMax = etapeDuJour(k).eveil[1];
  const reel = reelles(a - 18 * HEURE, b + 12 * HEURE, maintenant, eveilMax);
  if (auj && reel.length) { // la tranche qui attend son biberon se range à l'heure où on l'attend
    const x = reel[reel.length - 1], q = suivi(maintenant).prochain;
    if (x.attente && q) x.ref = Math.min(b - 1, Math.max(maintenant, (q.de + q.a) / 2));
  }
  const duJour = reel.filter((r) => r.ref >= a && r.ref < b);
  const vive = auj && duJour.length && duJour[duJour.length - 1].derniere && (duJour[duJour.length - 1].attente || maintenant - duJour[duJour.length - 1].ref < 14 * HEURE) ? duJour[duJour.length - 1] : null;
  // Une tranche créée par les parents ne prend la place d'aucune tranche prévue : elle se glisse à son heure.
  const paires = associer(duJour.filter((r) => !r.plus), plan);
  for (const r of duJour.filter((x) => x.plus)) {
    let i = paires.findLastIndex(([x]) => x && x.ref <= r.ref) + 1;
    while (i < paires.length && !paires[i][0] && paires[i][1].milieu < r.ref) i++;
    paires.splice(i, 0, [r, null]);
  }
  const lignes = paires.map(([r, p]) => {
    const etat = r ? (r === vive ? 'cours' : 'passe') : !auj || p.a + 45 * MIN < maintenant || (vive && p.milieu < vive.ref) ? 'vide' : 'avenir';
    return { id: p ? `p${plan.indexOf(p)}` : r.marque ? `m${r.marque.id}` : `r${r.debut}`, reel: r, prevu: p, etat, ecarts: ecarts(r, p), nom: r?.marque?.nom || p?.nom || 'En plus' };
  });
  // Une journée pas encore commencée à la première note : tout ce qui précède n'est pas « manqué ».
  if (auj && !duJour.length) lignes.forEach((l) => { if (l.etat === 'vide') l.etat = 'avant'; });
  else if (duJour.length) { const i = lignes.findIndex((l) => l.reel); if (!reel.some((r) => r.ref < a)) lignes.slice(0, i).forEach((l) => { l.etat = 'avant'; }); }
  const cours = lignes.find((l) => l.etat === 'cours') || null;
  return { k, a, b, auj, plan, lignes, cours, suivante: lignes.find((l) => l.etat === 'avenir') || null, reel: duJour };
}

/* --- Mots courts --------------------------------------------------------------- */
const serre = (m) => `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}`;
export const court = (m) => { m = Math.round(m); return m < 60 ? `${m} min` : m % 60 ? serre(m) : `${m / 60} h`; };
export function plage([a, b]) {
  if (a === b) return court(a);
  if (b < 100) return `${a}–${b} min`;
  return a % 60 || b % 60 ? `${a < 60 ? court(a) : serre(a)}–${serre(b)}` : `${a / 60}–${b / 60} h`;
}
