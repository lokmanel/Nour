/* Dates, étapes et repères. Lancer : TZ=Europe/Paris node tests/ages.mjs */
import assert from 'node:assert/strict';
import { age, ajoutMois, journee, joursEntre, cle } from '../js/age.js';
import { ETAPES, etapeDe, RDV, RITUELS, PREMIERES, CONSEILS } from '../js/contenu.js';
const n = '2025-08-31', a = (s) => age(n, new Date(`${s}T12:00`)); // un 31 : les fins de mois sont le piège
assert.equal(a('2025-08-31').jours, 0); assert.equal(a('2025-10-30').mois, 1); assert.equal(a('2025-10-31').mois, 2); assert.equal(a('2025-10-31').texte, '2 mois'); assert.equal(a('2025-10-24').texte, '7 semaines et 5 jours');
assert.equal(a('2026-02-27').mois, 5); assert.equal(a('2026-02-28').mois, 6); assert.equal(a('2027-08-31').mois, 24); assert.equal(ajoutMois(n, 6), '2026-02-28');
assert.equal(journee(+new Date('2026-12-24T06:59'), 7), '2026-12-23'); assert.equal(journee(+new Date('2026-12-24T07:00'), 7), '2026-12-24');
assert.equal(joursEntre('2027-03-27', '2027-03-29'), 2); // changement d'heure
ETAPES.forEach((e, i) => { if (i) assert.equal(e.de, ETAPES[i - 1].a, `trou avant ${e.nom}`); assert.ok(e.lait.jour[0] < e.lait.jour[1] && e.eveil[0] < e.eveil[1] && e.oui.length && e.non.length && e.nouveau.length && e.journee.length, e.nom); });
for (let m = 0; m < 48; m++) { const e = etapeDe(m); assert.ok(m >= e.de && m < e.a); for (const r of Object.values(RITUELS)) assert.ok(r.etapes.some(([, x = 0, y = 999]) => m >= x && m < y)); if (m < 36) assert.ok(CONSEILS.some(([x, y]) => m >= x && m < y), `pas de conseil à ${m} mois`); }
assert.deepEqual(RDV.map((r) => r.mois), [...RDV.map((r) => r.mois)].sort((x, y) => x - y)); assert.equal(new Set(PREMIERES.map((p) => p[0])).size, PREMIERES.length);
console.log(`Tout passe (${ETAPES.length} étapes, ${RDV.length} rendez-vous, aujourd'hui ${cle(new Date())}).`);
