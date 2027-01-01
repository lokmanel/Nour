/* Le réel et son évolution. À lancer avec : TZ=Europe/Paris node tests/reel.mjs */
import assert from 'node:assert/strict';
const VRAI = Date, MIDI = +new Date(2026, 11, 20, 12, 0); let decalage = MIDI - VRAI.now();
Date.now = () => VRAI.prototype.getTime.call(new VRAI()) + decalage; // le 20 décembre à midi, quel que soit le jour
const store = await import('../js/store.js'), R = await import('../js/reel.js'), { bilan, jourActuel } = await import('../js/commun.js'), { MIN, decaleCle } = await import('../js/age.js');
store.regler('profil', { nom: 'Lila', naissance: '2026-11-03' });
const auj = jourActuel(); assert.equal(auj, '2026-12-20');
const T = (k, h, m = 0) => { const [a, b, c] = k.split('-').map(Number); return +new Date(a, b - 1, c, h, m); };
let n = 0; const note = (k, t, d) => store.poser(`e-20261203-r${n++}`, { k, t, ...d });
const vide = () => store.toutes((f) => f.id.startsWith('e-')).forEach((f) => store.supprimer(f.id));
const proche = (a, b, mot) => assert.ok(Math.abs(a - b) < 0.02, `${mot} : ${a} au lieu de ${b}`);

/* --- Une journée simple, posée à la main --- */
const poser = (k, eveil, oublie) => [[8, 0], [11, 0], [14, 0], [17, 0], [20, 0], [24, 0], [28, 0]].forEach(([h], i, l) => { note('bib', T(k, h), { ml: 90 }); if (i !== oublie) note('dodo', T(k, h, eveil), { fin: i < 6 ? T(k, l[i + 1][0]) : T(k, 32) }); });
for (let j = 1; j <= 6; j++) poser(decaleCle(auj, -j), 70); // avec aujourd'hui, cela fait 7 jours
for (let j = 7; j <= 15; j++) poser(decaleCle(auj, -j), 50);
let e = R.evolution(auj), hier = e.jours.at(-2);
proche(hier.eveil, 7 * 70, 'éveil d’hier'); proche(hier.dodo, 1440 - 7 * 70, 'dodo d’hier'); assert.equal(hier.partiel, false);
proche(e.eveil.m, 490, 'éveil moyen'); assert.equal(e.eveil.ecart, 140); assert.equal(e.dodo.ecart, -140); // aujourd'hui, pas fini, ne compte pas
const un = R.aSuivre()[0]; e = R.evolution(auj, un.cle); proche(e.jours.at(-2).eveil, 70, 'son premier éveil'); proche(e.jours.at(-2).dodo, 110, 'son premier dodo'); assert.equal(e.eveil.ecart, 20); assert.equal(e.jours.at(-1).encours, 'eveil'); proche(e.jours.at(-1).eveil, 240, 'levée depuis 8 h, pas encore nourrie'); proche(e.eveil.m, 70, 'moyenne sans l’éveil en cours');
console.log('ok  éveil et dodo justes, par tranche et par jour, et l’écart avec les 7 jours d’avant');

/* --- Un dodo oublié n'est pas inventé --- */
const k2 = decaleCle(auj, -2); store.toutes((f) => f.k === 'dodo' && f.t === T(k2, 8, 70)).forEach((f) => store.supprimer(f.id));
e = R.evolution(auj, un.cle); assert.equal(e.jours.at(-3).eveil, undefined); assert.equal(e.jours.at(-3).dodo, undefined); proche(e.eveil.m, 70, 'moyenne sans le jour oublié');
assert.equal(R.evolution(auj).jours.at(-3).partiel, true); proche(R.evolution(auj).eveil.m, 490, 'moyenne des jours complets'); assert.ok(R.vecu(k2).some((t) => t.bouts[0].sorte === 'flou'));
console.log('ok  un dodo oublié reste oublié, et ne fausse pas la moyenne');

/* --- En ce moment --- */
note('bib', T(auj, 8), { ml: 90 }); note('dodo', T(auj, 9), { fin: T(auj, 11, 20) }); let v = R.vecu(auj).at(-1); assert.equal(v.encours, 'eveil'); proche(v.eveil, 40, 'chrono d’éveil');
note('bib', T(auj, 11, 30), { ml: 90 }); note('dodo', T(auj, 11, 50)); v = R.vecu(auj).at(-1); assert.equal(v.encours, 'dodo'); proche(v.dodo, 10, 'chrono de dodo'); proche(v.eveil, 30, 'éveil avant ce dodo');
decalage += 5 * MIN; proche(R.vecu(auj).at(-1).dodo, 15, 'le chrono avance'); decalage -= 5 * MIN; assert.deepEqual(R.vecu(decaleCle(auj, 1)).filter((t) => t.k > auj), []);
console.log('ok  ce qui est en cours avance tout seul');

/* --- Des journées au hasard --- */
let graine = 7; const alea = (a, b) => { graine = (graine * 1103515245 + 12345) % 2147483648; return Math.round(a + (graine / 2147483648) * (b - a)); };
let vues = 0;
for (let tour = 0; tour < 40; tour++) {
  vide(); let t = T('2026-12-10', alea(5, 9), alea(0, 59));
  while (t < T('2026-12-15', 7)) {
    note('bib', t + alea(0, 12) * MIN, { ml: 80 }); const d = t + alea(15, 130) * MIN, f = d + alea(25, 260) * MIN;
    if (alea(0, 9) > 1) note('dodo', d, { fin: f }); if (alea(0, 9) > 8) note('bib', d + alea(-20, 60) * MIN, { ml: 30 }); t = f;
  }
  for (const k of ['2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13', '2026-12-14']) {
    const l = R.vecu(k).flatMap((x) => x.bouts).sort((a, b) => a.de - b.de); vues += l.length;
    l.forEach((x, i) => { assert.ok(x.a > x.de && x.de >= 420 && x.a <= 1860, JSON.stringify(x)); if (i) assert.ok(x.de >= l[i - 1].a - 0.02, `deux moments en même temps le ${k} : ${JSON.stringify([l[i - 1], x])}`); });
    proche(l.filter((x) => x.sorte === 'dodo').reduce((m, x) => m + x.a - x.de, 0), bilan(k).dodo / MIN, `dodo du ${k}, comme dans Rythme`);
  }
}
console.log(`ok  ${vues} moments au hasard : jamais deux en même temps, et le même total de sommeil que dans Rythme`);
