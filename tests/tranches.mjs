/* Le découpage en tranches. Lancer : TZ=Europe/Paris node tests/tranches.mjs */
import assert from 'node:assert/strict';
import * as store from '../js/store.js';
import { prevues, journeeEnTranches, planDe, placer, bornes, placeDans, bonJour, trancheDe } from '../js/tranches.js';
import { ETAPES } from '../js/contenu.js';
import { bilan } from '../js/commun.js';
import { MIN, HEURE } from '../js/age.js';
const J = '2026-12-23', T = (h, m = 0, j = 23) => +new Date(2026, 11, j, h, m), VraiDate = Date;
const a = (h, m, j) => { const n = T(h, m, j); globalThis.Date = class extends VraiDate { constructor(...x) { super(...(x.length ? x : [n])); } static now() { return n; } }; return n; };
const vider = () => store.toutes(() => true).forEach((f) => store.supprimer(f.id));
let n = 0; const note = (k, t, d = {}) => store.poser(`e-20261223-t${n++}`, { k, t, ...d });
const profil = () => store.regler('profil', { naissance: '2026-11-03' });
const vue = (h, m, j) => { a(h, m, j); return journeeEnTranches(J); };

/* Le plan tient debout à tous les âges */
for (const e of ETAPES) {
  const p = planDe(e), dodo = p.reduce((s, t) => s + (t.dodo ? (t.dodo[0] + t.dodo[1]) / 2 : 0), 0) / 60, [mini, maxi] = e.sommeil.match(/\d+/g).map(Number);
  assert.ok(dodo >= mini - 0.6 && dodo <= maxi + 0.6, `${e.nom} : ${dodo.toFixed(1)} h de sommeil prévues pour ${e.sommeil}`);
  p.forEach((t) => { assert.doesNotMatch(t.mot, /\d+ h\b/, 'pas d’heure prévue dans les conseils'); assert.ok(t.nom && t.mot && ['bib', 'repas'].includes(t.quoi)); if (t.eveil) assert.ok(t.eveil[0] < t.eveil[1]); });
}
profil();
const p = prevues(J); assert.equal(p.length, 6); assert.deepEqual(p.map((t) => t.nom), ['Réveil', 'Fin de matinée', 'Après-midi', 'Début de soirée', 'Coucher', 'Nuit']);
assert.equal(p[0].de, T(7)); assert.equal(p[5].de, T(3, 30, 24)); assert.equal(p[4].a, T(0, 0, 24));

/* Rien de noté */
let v = vue(16); assert.equal(v.cours, null); assert.ok(v.lignes.every((l) => !l.reel)); assert.deepEqual(v.lignes.map((l) => l.etat), ['avant', 'avant', 'avenir', 'avenir', 'avenir', 'avenir']);

/* Une vraie journée */
note('bib', T(7, 40), { ml: 120 }); note('couche', T(7, 55), { pipi: 1 }); note('dodo', T(8, 40), { fin: T(10, 50) }); // tranche 1
note('couche', T(10, 55), { selles: 1 }); note('bib', T(11, 10), { ml: 90 }); note('bib', T(11, 50), { ml: 30 }); note('dodo', T(13, 0), { fin: T(13, 40) }); // tranche 2, biberon en deux fois
note('bib', T(15, 30), { ml: 130 }); note('couche', T(15, 50), { pipi: 1, selles: 1 }); note('bain', T(16, 5));
v = vue(16, 12);
assert.deepEqual(v.lignes.map((l) => l.etat), ['passe', 'passe', 'cours', 'avenir', 'avenir', 'avenir']);
const [t1, t2, t3] = v.lignes.map((l) => l.reel);
assert.equal(t1.eveil, 60 * MIN); assert.equal(t1.dodo, 130 * MIN); assert.equal(t1.couches.length, 1);
assert.equal(t2.debut, T(10, 50)); assert.equal(t2.ml, 120); assert.equal(t2.repas.length, 2); assert.equal(t2.couches.length, 1); assert.equal(t2.eveil, 130 * MIN);
assert.equal(t3.debut, T(13, 40)); assert.ok(t3.eveilEnCours); assert.equal(t3.autres[0].k, 'bain'); assert.equal(v.cours.nom, 'Après-midi');

/* Elle s'endort, puis se réveille : la tranche suivante s'ouvre toute seule */
const d = note('dodo', T(16, 20)); v = vue(17); assert.ok(v.cours.reel.dort); assert.equal(v.cours.reel.dodo, 40 * MIN); assert.equal(v.cours.nom, 'Après-midi');
store.poser(d.id, { fin: T(18) }, { remplace: false }); v = vue(18, 10); assert.ok(v.cours.reel.attente); assert.equal(v.cours.nom, 'Début de soirée'); assert.equal(v.cours.reel.eveil, 10 * MIN);

/* Biberon donné en dormant : le dodo se partage */
note('bib', T(19), { ml: 120 }); note('dodo', T(23, 0), { fin: T(7, 0, 24) }); note('bib', T(4, 0, 24), { ml: 100 });
v = vue(9, 0, 24); a(9, 0, 24); v = journeeEnTranches(J); const nuit = v.lignes.at(-1); assert.equal(nuit.nom, 'Nuit'); assert.equal(nuit.reel.dodo, 3 * HEURE); assert.ok(nuit.reel.dodos[0].suite);
assert.equal(v.lignes.reduce((s, l) => s + (l.reel?.dodo || 0), 0), (130 + 40 + 100 + 480) * MIN); // aucune minute perdue ni comptée deux fois
assert.ok(!v.auj && !v.cours);

/* Un biberon de plus que prévu, et un prévu qui n'est pas venu */
vider(); profil(); note('bib', T(7, 30), { ml: 120 }); note('bib', T(9, 30), { ml: 60 }); note('bib', T(11, 30), { ml: 120 }); note('bib', T(19), { ml: 120 }); v = vue(19, 30);
assert.deepEqual(v.lignes.map((l) => [l.nom, l.etat]), [['Réveil', 'passe'], ['Fin de matinée', 'passe'], ['En plus', 'passe'], ['Après-midi', 'vide'], ['Début de soirée', 'cours'], ['Coucher', 'avenir'], ['Nuit', 'avenir']]);
assert.equal(v.lignes[0].reel.eveil, undefined); // dodo pas noté : on ne l'invente pas

/* Une tranche créée par les parents, avec son nom */
vider(); profil(); note('bib', T(7, 30), { ml: 120 }); note('dodo', T(8, 30), { fin: T(11, 0) }); note('bib', T(11, 10), { ml: 120 });
const petit = note('bib', T(11, 50), { ml: 40 }); assert.equal(vue(12).lignes[1].reel.ml, 160); // sans tranche à part : un complément
const m = store.poser(`${petit.id}-t`, { k: 'tranche', t: petit.t, nom: 'Petit creux', pour: petit.id, plus: 1 });
note('couche', T(12, 5), { pipi: 1 }); note('dodo', T(12, 20), { fin: T(14, 0) }); v = vue(14, 30);
assert.deepEqual(v.lignes.map((l) => [l.nom, l.etat]), [['Réveil', 'passe'], ['Fin de matinée', 'passe'], ['Petit creux', 'passe'], ['Après-midi', 'cours'], ['Début de soirée', 'avenir'], ['Coucher', 'avenir'], ['Nuit', 'avenir']]);
let x = v.lignes[2].reel; assert.equal(x.ml, 40); assert.equal(x.couches.length, 1); assert.equal(x.dodo, 100 * MIN); assert.equal(x.eveil, 30 * MIN); assert.equal(v.lignes[1].reel.ml, 120); assert.equal(v.lignes[1].reel.eveilSansDodo, 50 * MIN);
assert.equal(bilan(J).liste.length, 6); // un nom de tranche n'est pas une note
store.poser(petit.id, { t: T(11, 40) }, { remplace: false }); assert.equal(vue(14, 30).lignes[2].reel.repas[0].t, T(11, 40)); // l'heure corrigée, le nom suit
store.supprimer(m.id); v = vue(14, 30); assert.equal(v.lignes[1].reel.ml, 160); assert.equal(v.lignes[1].reel.dodo, 100 * MIN); // supprimée : ses notes restent

/* L'éveil continue quand la tranche ajoutée tombe au milieu */
vider(); profil(); note('bib', T(11), { ml: 120 }); const p2 = note('bib', T(11, 40), { ml: 30 }); store.poser(`${p2.id}-t`, { k: 'tranche', t: p2.t, nom: 'Encore un', pour: p2.id, plus: 1 }); v = vue(11, 55);
assert.equal(v.cours.nom, 'Encore un'); assert.equal(v.cours.reel.depuis, T(11)); assert.equal(v.cours.reel.eveil, 15 * MIN);

/* Une tranche sans biberon, remplie après coup ; un simple changement de nom */
vider(); profil(); const b1 = note('bib', T(7, 30), { ml: 120 }); note('dodo', T(8, 30), { fin: T(9, 30) }); note('tranche', T(9, 45), { nom: 'Promenade', plus: 1 }); v = vue(12);
x = v.lignes[1]; assert.equal(x.nom, 'Promenade'); assert.equal(x.reel.debut, T(9, 30)); assert.equal(x.reel.repas.length, 0); note('bib', T(9, 45), { ml: 50 }); v = vue(12); assert.equal(v.lignes[1].reel.ml, 50); assert.equal(v.lignes.filter((l) => l.reel).length, 2);
store.poser(`${b1.id}-t`, { k: 'tranche', t: b1.t, nom: 'Grand réveil', pour: b1.id }); v = vue(12); assert.equal(v.lignes[0].nom, 'Grand réveil'); assert.equal(v.lignes[0].prevu.nom, 'Réveil');

/* Créée pendant un dodo : le dodo se partage */
vider(); profil(); note('bib', T(22, 30), { ml: 130 }); note('dodo', T(23), { fin: T(6, 0, 24) }); note('tranche', T(2, 0, 24), { nom: 'Câlin de nuit', plus: 1 }); a(9, 0, 24); v = journeeEnTranches(J);
assert.equal(v.lignes.find((l) => l.nom === 'Câlin de nuit').reel.dodo, 4 * HEURE); assert.equal(v.lignes.reduce((s, l) => s + (l.reel?.dodo || 0), 0), 7 * HEURE);

/* Placer sans heure : chaque place garde la sienne, une tranche ajoutée se met entre ses voisines */
assert.deepEqual(placer([60, null, 300]), [60, 180, 300]); assert.deepEqual(placer([300, 60, 500]), [60, 300, 500]); assert.deepEqual(placer([null, 100]), [50, 100]); assert.deepEqual(placer([100, null, null]), [100, 546, 993]);

/* Journée type adaptée par les parents */
store.regler('plan-1', [{ nom: 'Réveil', h: '06:45', eveil: 60, dodo: 120, ml: 110 }, { nom: 'Midi', h: '12:15', eveil: 0, dodo: 0 }]);
const q = prevues(J); assert.equal(q.length, 2); assert.equal(q[0].nom, 'Midi'); assert.equal(q[1].milieu, T(6, 45, 24)); assert.deepEqual(q[1].dodo, [90, 150]); assert.equal(q[0].dodo, null);
store.supprimer('plan-1');

/* Ce que vous mettez dans une tranche y reste, à n'importe quelle heure */
const L = (nom) => v.lignes.find((l) => l.nom === nom), dans = (nom) => placeDans(L(nom), J), quoi = (nom) => L(nom).notes.map((e) => e.k).join();
vider(); profil(); note('bib', T(21, 40), { ml: 90 }); note('dodo', T(22, 30)); v = vue(22, 34); assert.equal(v.cours.nom, 'Coucher'); assert.equal(L('Nuit').etat, 'avenir');
assert.equal(dans('Nuit'), `${J}:Nuit`);
note('temp', T(22, 34), { c: 37.2, dans: dans('Nuit') }); v = vue(22, 35); // un mot, une mesure : la nuit n'a pas commencé pour autant
assert.equal(quoi('Nuit'), 'temp'); assert.equal(v.cours.nom, 'Coucher'); assert.ok(v.cours.reel.dort); assert.equal(v.lignes.length, 6);
note('couche', T(22, 40), { pipi: 1, dans: dans('Nuit') }); v = vue(22, 50); // une couche la fait commencer, et le dodo se partage
assert.equal(v.cours.nom, 'Nuit'); assert.equal(quoi('Nuit'), 'dodo,temp,couche'); assert.equal(L('Coucher').reel.dodo, 10 * MIN); assert.equal(L('Nuit').reel.dodo, 10 * MIN); assert.equal(quoi('Coucher'), 'bib,dodo');
note('bib', T(1, 0, 24), { ml: 60, dans: dans('Nuit') }); note('bib', T(4, 30, 24), { ml: 80, dans: dans('Nuit') }); a(5, 0, 24); v = journeeEnTranches(J); // deux biberons dans la même nuit
assert.equal(L('Nuit').reel.ml, 140); assert.equal(v.lignes.length, 6); assert.equal(v.lignes.filter((l) => l.reel).length, 2); assert.equal(L('Coucher').reel.ml, 90);

/* Dans une tranche déjà remplie : l'heure ne compte plus, la place si */
vider(); profil(); const b2 = note('bib', T(7, 30), { ml: 120 }); note('dodo', T(8, 30), { fin: T(10) }); note('bib', T(11, 10), { ml: 100 }); note('dodo', T(12), { fin: T(13) }); v = vue(15);
assert.equal(dans('Réveil'), `=${b2.id}`); note('couche', T(14, 50), { pipi: 1, dans: dans('Réveil') }); note('bib', T(8, 0), { ml: 20, dans: dans('Réveil') }); note('bib', T(6, 59), { ml: 5, dans: dans('Réveil') }); v = vue(15);
assert.equal(quoi('Réveil'), 'bib,bib,bib,dodo,couche'); assert.equal(L('Réveil').reel.ml, 145); assert.equal(L('Fin de matinée').reel.ml, 100); assert.equal(v.cours.nom, 'Après-midi'); assert.ok(v.cours.reel.attente);
const apres = note('bib', T(15, 5), { ml: 110, dans: dans('Après-midi') }); v = vue(15, 10); assert.equal(v.cours.nom, 'Après-midi'); assert.equal(v.cours.reel.debut, T(13)); // l'éveil part toujours du réveil
store.supprimer(b2.id); v = vue(15, 10); assert.equal(v.lignes.flatMap((l) => l.notes).length + journeeEnTranches('2026-12-22').lignes.flatMap((l) => l.notes).length, 7); // la note qui servait de repère est partie : les autres se rangent à leur heure
store.poser(apres.id, { dans: `${J}:Nuit` }, { remplace: false }); v = vue(15, 10); assert.ok(quoi('Nuit').includes('bib')); assert.equal(trancheDe(store.lireFiche(apres.id)).l.nom, 'Nuit');

/* Un biberon rangé dans une tranche plus tardive : la suivante garde sa place */
vider(); profil(); note('bib', T(20), { ml: 90, dans: `${J}:Nuit` }); note('bib', T(22, 30), { ml: 120 }); v = vue(23); assert.deepEqual(v.lignes.filter((l) => l.reel).map((l) => [l.nom, l.reel.ml]), [['Coucher', 120], ['Nuit', 90]]);

/* Dans une tranche créée ; dans un moment qui a changé de nom ; la nuit racontée le lendemain matin */
vider(); profil(); note('bib', T(11), { ml: 120 }); const cr = note('tranche', T(12), { nom: 'Chez mamie', plus: 1 }); v = vue(12, 30); assert.equal(dans('Chez mamie'), `=${cr.id}`); note('bib', T(14, 30), { ml: 50, dans: dans('Chez mamie') }); note('bain', T(18), { dans: dans('Chez mamie') }); v = vue(18, 5); assert.equal(quoi('Chez mamie'), 'bib,bain');
store.supprimer(cr.id); v = vue(18, 5); assert.equal(v.lignes.flatMap((l) => l.notes).length, 3);
note('note', T(18), { mot: 'x', dans: `${J}:Ancien nom` }); v = vue(18, 5); assert.equal(quoi('Ancien nom'), 'note'); assert.equal(dans('Ancien nom'), `${J}:Ancien nom`);
assert.equal(bonJour('2026-12-24:Nuit', T(3, 0, 24)), `${J}:Nuit`); assert.equal(bonJour(`${J}:Nuit`, T(7, 10, 24)), `${J}:Nuit`); assert.equal(bonJour('=x', T(3)), '=x');
const c1 = note('note', T(9), { mot: 'a' }), c2 = note('note', T(9), { mot: 'b', dans: `=${c1.id}` }); store.poser(c1.id, { dans: `=${c2.id}` }, { remplace: false }); vue(18, 5); // deux notes qui se renvoient l'une à l'autre : rien ne se bloque

/* Les tranches se suivent, sans en sauter : réveil à 11 h 37 après Réveil, même quand ses biberons sont espacés de 4 h 30 d'habitude */
const noms = () => v.lignes.filter((l) => l.reel).map((l) => l.nom).join(' > ');
vider(); profil(); for (const j of [21, 22]) for (const h of [7.5, 12, 16.5, 21]) note('bib', T(h | 0, (h % 1) * 60, j), { ml: 110 });
note('dodo', T(7, 2), { fin: T(9, 19) }); note('bib', T(9, 50), { ml: 110 }); v = vue(10); assert.equal(v.cours.nom, 'Réveil');
note('dodo', T(10, 54), { fin: T(11, 37) }); v = vue(11, 46); assert.equal(v.cours.nom, 'Fin de matinée'); assert.ok(v.cours.reel.attente); assert.equal(noms(), 'Réveil > Fin de matinée');
v = vue(13, 50); assert.equal(v.cours.nom, 'Fin de matinée'); // elle attend : le nom ne bouge pas
note('bib', T(13, 50), { ml: 100 }); v = vue(14); assert.equal(v.cours.nom, 'Fin de matinée'); assert.equal(v.lignes[2].etat, 'avenir');

/* Réveillée une demi-heure après le coucher : c'est déjà la nuit. Un troisième repas avant midi n'est pas l'après-midi. */
vider(); profil(); note('bib', T(21, 54), { ml: 120 }); note('dodo', T(22, 34), { fin: T(23, 4) }); v = vue(23, 10); assert.equal(noms(), 'Coucher > Nuit');
vider(); profil(); note('bib', T(7), { ml: 90 }); note('dodo', T(8), { fin: T(9) }); note('bib', T(9, 10), { ml: 90 }); note('dodo', T(10), { fin: T(11, 20) }); v = vue(11, 30); assert.equal(noms(), 'Réveil > Fin de matinée > En plus'); note('bib', T(11, 40), { ml: 90 }); note('dodo', T(12, 30), { fin: T(13, 30) }); v = vue(13, 40); assert.equal(v.cours.nom, 'Après-midi');

/* Biberon noté juste avant « Elle est réveillée » : son éveil reste dans Réveil, Fin de matinée attend son tour */
for (const [bib, fin] of [[T(8, 50), T(8, 50) + 40000], [T(8, 50), T(9, 30)], [T(8, 50), T(8, 49)]]) {
  vider(); profil(); note('bib', T(22, 0, 22), { ml: 120 }); note('dodo', T(23, 0, 22), { fin }); note('bib', bib, { ml: 90 }); note('couche', T(8, 50) + 20000, { pipi: 1 }); note('vitd', T(8, 50) + 30000); v = vue(10, 5);
  assert.equal(noms(), 'Réveil'); assert.equal(v.cours.reel.eveil, T(10, 5) - fin); assert.ok(v.cours.reel.eveilEnCours); assert.equal(v.cours.reel.dodos.length, 0); assert.equal(v.cours.reel.couches.length, 1); assert.equal(L('Fin de matinée').etat, 'avenir');
  assert.equal(journeeEnTranches('2026-12-22').lignes.reduce((x, l) => x + (l.reel?.dodo || 0), 0), fin - T(23, 0, 22)); // la nuit garde tout son dodo
  note('bib', T(9, 35), { ml: 30 }); v = vue(10, 6); assert.equal(v.cours.reel.ml, 120); // un complément
  note('dodo', T(10, 10), { fin: T(11) }); v = vue(11, 5); assert.equal(noms(), 'Réveil > Fin de matinée'); assert.equal(L('Réveil').reel.eveil, T(10, 10) - fin); assert.equal(L('Réveil').reel.dodo, 50 * MIN);
}
/* Un éveil déplacé à la main dans la tranche d'avant, puis la suite de la journée */
vider(); profil(); note('bib', T(7, 30), { ml: 90 }); const dm = note('dodo', T(8, 30), { fin: T(9) }); v = vue(10); assert.equal(noms(), 'Réveil > Fin de matinée'); assert.equal(v.cours.reel.eveil, 60 * MIN);
store.poser(dm.id, { meme: 1 }, { remplace: false }); v = vue(10); assert.equal(noms(), 'Réveil'); assert.equal(v.cours.nom, 'Réveil'); assert.equal(v.cours.reel.eveil, 120 * MIN); assert.equal(v.cours.reel.depuis, T(9)); assert.ok(v.cours.reel.eveilEnCours); assert.equal(L('Fin de matinée').etat, 'avenir');
const dm2 = note('dodo', T(10, 10)); v = vue(10, 30); assert.ok(v.cours.reel.dort); assert.equal(v.cours.reel.eveil, 130 * MIN); assert.equal(v.cours.reel.dodo, 50 * MIN); store.poser(dm2.id, { fin: T(11) }, { remplace: false }); v = vue(11, 10); assert.equal(noms(), 'Réveil > Fin de matinée');
store.supprimer(dm2.id); note('bib', T(10, 40), { ml: 100 }); v = vue(11); assert.equal(noms(), 'Réveil > Fin de matinée'); assert.equal(L('Réveil').reel.eveil, 160 * MIN); assert.equal(L('Fin de matinée').reel.ml, 100);

/* L'heure du réveil donnée à la main, sans dodo noté avant */
vider(); profil(); const lv = note('bib', T(8, 50), { ml: 90, leve: T(8, 20) }); v = vue(10); assert.equal(v.cours.reel.eveil, 100 * MIN); assert.equal(v.cours.reel.repas[0].t, T(8, 50));
store.poser(lv.id, { leve: T(9) }, { remplace: false }); v = vue(10); assert.equal(v.cours.reel.eveil, 60 * MIN); note('dodo', T(10, 30)); v = vue(11); assert.equal(v.cours.reel.eveil, 90 * MIN); assert.ok(v.cours.reel.dort);

/* Une matinée jamais notée se passe, un nom absurde aussi */
vider(); profil(); note('bib', T(7, 30), { ml: 110 }); note('bib', T(16), { ml: 110 }); v = vue(16, 5); assert.equal(noms(), 'Réveil > Après-midi'); assert.equal(v.lignes[1].etat, 'vide');

/* 600 journées au hasard, à tous les âges à biberon : dans l'ordre, aucun moment passé avant d'être fini, et un nom donné ne change plus */
let graine = 7; const alea = (x, y) => { graine = (graine * 16807) % 2147483647; return x + (graine / 2147483647) * (y - x); };
let plus = 0, total = 0; const sauts = new Set();
for (let i = 0; i < 600; i++) {
  vider(); store.regler('profil', { naissance: ['2026-12-05', '2026-11-03', '2026-10-02', '2026-09-01'][i % 4] });
  let t = T(7) + alea(0, 150) * MIN; const dits = new Map(), rythme = alea(130, 260);
  const verifier = (q) => { globalThis.Date = class extends VraiDate { constructor(...x) { super(...(x.length ? x : [q])); } static now() { return q; } }; v = journeeEnTranches(J);
    let vu = -1; v.lignes.forEach((l, k) => { if (!l.reel) return; const id = l.reel.debut; if (dits.has(id)) assert.equal(l.nom, dits.get(id), `journée ${i} : un nom a changé tout seul`); else dits.set(id, l.nom); if (l.prevu) { const w = v.plan.indexOf(l.prevu); assert.ok(w > vu); if (w > vu + 1) { assert.ok(id >= bornes(v.plan)[vu + 1].suite, `journée ${i} : ${v.plan[vu + 1].nom} sauté trop tôt`); sauts.add(`${v.plan.length} ${i} ${w}`); } vu = w; } }); };
  while (t < T(4, 0, 24)) {
    const eveil = alea(45, 85) * MIN, fin = t + Math.max(80, alea(rythme - 30, rythme + 30)) * MIN; verifier(t + MIN);
    note('bib', t + alea(1, 25) * MIN, { ml: 110 }); verifier(t + 26 * MIN); const dodo = note('dodo', t + eveil); verifier(t + eveil + 5 * MIN);
    store.poser(dodo.id, { fin }, { remplace: false }); verifier(fin + MIN); t = fin;
  }
  total += dits.size; plus += [...dits.values()].filter((x) => x === 'En plus').length;
}
assert.ok(![...sauts].some((x) => x[0] === '6' && x.at(-1) < 3), 'entre 1 et 3 mois, la matinée ne saute jamais'); assert.ok(sauts.size < total * 0.03);
console.log(`Tranches : tout passe (${total} tranches au hasard : aucun nom changé, ${sauts.size} moments passés car finis, ${plus} en plus).`);
