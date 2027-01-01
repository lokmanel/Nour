/* ==========================================================================
   Le réel : ses éveils et ses dodos tels que vous les avez notés.
   1. vecues(k)    : les tranches notées d'une journée, avec leurs moments d'éveil et de dodo ;
   2. vecu(k)      : la même chose, de 7 h à 7 h, pour la poser dans l'agenda à côté du prévu ;
   3. evolution()  : 7 jours de suite, pour une tranche ou pour toute la journée, et ce qui a changé depuis les 7 d'avant.

   Un dodo oublié n'est jamais deviné : la tranche est « floue », et elle ne compte dans aucune moyenne.
   ========================================================================== */
import * as store from './store.js';
import { profil, jourActuel, derniersJours, bilan } from './commun.js';
import { journeeEnTranches, prevues } from './tranches.js';
import { deCle, decaleCle, debutJournee, finJournee, MIN, HEURE } from './age.js';

const FLOU = 5 * HEURE; // sans dodo noté, on ne colorie pas plus loin
const PLEINE = 22.5 * 60; // une journée compte dans la moyenne quand presque tout est noté

/* Relire une journée coûte quelques millisecondes : on garde le résultat jusqu'à la prochaine note ou la prochaine minute. */
const lues = new Map(); let minute = 0;
store.sur(() => lues.clear());
function garde(cle, fn) {
  const m = Math.floor(Date.now() / MIN); if (m !== minute) { lues.clear(); minute = m; }
  if (!lues.has(cle)) lues.set(cle, fn()); return lues.get(cle);
}

/** [{ id, k, nom, cle, eveil, dodo, encours, bouts: [{ sorte: 'eveil' | 'dodo' | 'flou', de, a }] }]. Durées en minutes, heures en millisecondes. */
export const vecues = (k) => garde(k, () => (k > jourActuel() ? [] : journeeEnTranches(k).lignes.filter((l) => l.reel).map((l) => {
  const r = l.reel, bouts = [], met = (sorte, de, a) => { if (a > de) bouts.push({ sorte, de, a }); };
  let t = r.reveil;
  for (const d of r.dodos) { met('eveil', t, d.de); met('dodo', Math.max(t, d.de), d.vers); t = Math.max(t, d.vers); }
  const suivi = r.apres || r.eveilEnCours || (!r.dodos.length && r.coupee); // son éveil va jusqu'à la tranche d'après, ou jusqu'à maintenant
  if (suivi) met('eveil', t, r.fin); else if (!r.dodos.length) met('flou', t, Math.min(r.fin, t + FLOU));
  return {
    id: l.id, k, nom: l.nom, cle: l.prevu?.cle, bouts, encours: r.dort ? 'dodo' : r.eveilEnCours ? 'eveil' : '', depuis: r.dort ? r.dodos.at(-1).de : r.depuis,
    eveil: r.eveil !== undefined ? r.eveil / MIN : suivi ? r.eveilSansDodo / MIN : undefined, dodo: r.dodos.length ? r.dodo / MIN : undefined,
  };
})));

/** Ce qui s'est passé de 7 h à 7 h. Les heures sont en minutes depuis minuit, comme dans l'agenda. `suite` : commencée avant 7 h. */
export const vecu = (k) => garde(`j${k}`, () => {
  const { debut } = profil(), a = debutJournee(k, debut), b = finJournee(k, debut), zero = +new Date(deCle(k).setHours(0, 0, 0, 0));
  return [-1, 0, 1].flatMap((n) => vecues(decaleCle(k, n))).map((t) => ({
    ...t, suite: t.bouts[0]?.de < a,
    bouts: t.bouts.filter((x) => x.a > a && x.de < b).map((x) => ({ sorte: x.sorte, de: (Math.max(x.de, a) - zero) / MIN, a: (Math.min(x.a, b) - zero) / MIN })),
  })).filter((t) => t.bouts.length);
});

/** Où en est-elle : sa tranche en cours, éveillée ou endormie, et depuis quand. */
export const enCours = () => { const auj = jourActuel(); return [auj, decaleCle(auj, -1)].map((k) => vecues(k).find((t) => t.encours)).find(Boolean) || null; };
/** La durée habituelle (médiane) de son éveil ou de son dodo dans une tranche, sur ses 7 derniers jours. Rien en dessous de 2 jours notés. */
export function habituel(cle, q) {
  const v = derniersJours(8, jourActuel()).map((k) => vecues(k).find((t) => t.cle === cle)).filter((t) => t && !t.encours && t[q] >= 5).map((t) => t[q]).sort((a, b) => a - b), n = v.length;
  return n < 2 ? undefined : n % 2 ? v[(n - 1) / 2] : (v[n / 2 - 1] + v[n / 2]) / 2;
}

/** Les tranches au choix : ses moments du jour. Deux « Nuit » deviennent « Nuit 1 » et « Nuit 2 ». */
export function aSuivre() {
  const plan = prevues(jourActuel()), vus = {};
  return plan.map((p) => { const n = (vus[p.nom] = (vus[p.nom] || 0) + 1); return { cle: p.cle, nom: plan.filter((x) => x.nom === p.nom).length > 1 ? `${p.nom} ${n}` : p.nom }; });
}

function jourDe(k, cle) {
  if (cle) { const t = vecues(k).find((x) => x.cle === cle); return { k, eveil: t?.eveil, dodo: t?.dodo, encours: t?.encours || '', compte: { eveil: t?.encours !== 'eveil', dodo: !t?.encours } }; }
  const l = vecu(k); if (!l.length) return { k, encours: '', compte: {} };
  const somme = (q) => l.flatMap((t) => t.bouts).filter((x) => x.sorte === q).reduce((n, x) => n + x.a - x.de, 0), eveil = somme('eveil'), dodo = bilan(k).dodo / MIN;
  const auj = k === jourActuel(), plein = !auj && !somme('flou') && eveil + dodo >= PLEINE;
  return { k, eveil, dodo, encours: auj ? 'jour' : '', partiel: !auj && !plein, compte: { eveil: plein, dodo: plein } };
}
const moyenne = (l, q) => { const v = l.filter((x) => x.compte[q] && x[q] !== undefined).map((x) => x[q]); return { n: v.length, m: v.length ? v.reduce((a, b) => a + b, 0) / v.length : undefined }; };

/** { jours: [{ k, eveil, dodo, encours, partiel }], eveil: { m, ecart }, dodo: { m, ecart } }. `ecart` : en minutes, par rapport aux 7 jours d'avant. */
export function evolution(fin, cle = '') {
  const jours = derniersJours(7, fin).map((k) => jourDe(k, cle)), avant = derniersJours(7, decaleCle(fin, -7)).map((k) => jourDe(k, cle)), r = { jours };
  for (const q of ['eveil', 'dodo']) { const x = moyenne(jours, q), y = moyenne(avant, q); r[q] = { m: x.m, ecart: x.n >= 3 && y.n >= 3 ? Math.round(x.m - y.m) : undefined }; }
  return r;
}
