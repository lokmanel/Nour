/* L'agenda : lecture des agendas, robot, habitudes, proposition. Lancer : TZ=Europe/Paris node tests/agenda.mjs */
import assert from 'node:assert/strict';
import { lireAgenda, instant } from '../js/ics.js';
import { ramasser, chiffrer } from '../outils/agenda.mjs';
import * as store from '../js/store.js';
import * as A from '../js/agenda.js';
import { cle } from '../js/age.js';

/* --- Lire un agenda --- */
const P = (a, m, j, h = 0, mi = 0) => +new Date(a, m - 1, j, h, mi);
const ev = (...l) => ['BEGIN:VEVENT', ...l, 'END:VEVENT'].join('\r\n'), cal = (...l) => ['BEGIN:VCALENDAR', 'VERSION:2.0', ...l, 'END:VCALENDAR'].join('\r\n');
const lire = (x, de = P(2027, 1, 1), a = P(2027, 2, 1)) => lireAgenda(cal(...[x].flat()), de, a);
let r = lire(ev('UID:1', 'DTSTART:20270105T090000Z', 'DTEND:20270105T100000Z', 'SUMMARY:Appel\\, devis', 'LOCATION:Une adresse très longue qui passe', ' à la ligne', 'DESCRIPTION:a\\nb', 'BEGIN:VALARM', 'DESCRIPTION:alarme', 'END:VALARM'));
assert.deepEqual(r, [{ uid: '1', titre: 'Appel, devis', lieu: 'Une adresse très longue qui passeà la ligne', mot: 'a\nb', t: P(2027, 1, 5, 10), fin: P(2027, 1, 5, 11) }]);
r = lire(ev('UID:2', 'DTSTART;VALUE=DATE:20261230', 'DTEND;VALUE=DATE:20270103', 'SUMMARY:Vacances')); assert.equal(r[0].le, '2026-12-30'); assert.equal(r[0].au, '2027-01-03');
assert.equal(lire(ev('UID:3', 'DTSTART;TZID=Europe/Paris:20270110T100000', 'DTEND;TZID=Europe/Paris:20270110T110000', 'STATUS:CANCELLED')).length, 0);
// Tous les lundis et jeudis depuis l'été : l'heure reste 7 h au mur malgré le changement d'heure. Une fois retirée, une fois déplacée, une fois annulée.
const serie = ['UID:s', 'DTSTART;TZID=Europe/Paris:20260706T070000', 'DTEND;TZID=Europe/Paris:20260706T080000', 'RRULE:FREQ=WEEKLY;BYDAY=MO,TH', 'EXDATE;TZID=Europe/Paris:20270107T070000', 'SUMMARY:Sport'];
r = lire([ev(...serie), ev('UID:s', 'RECURRENCE-ID;TZID=Europe/Paris:20270111T070000', 'DTSTART;TZID=Europe/Paris:20270112T180000', 'DTEND;TZID=Europe/Paris:20270112T190000', 'SUMMARY:Sport décalé'), ev('UID:s', 'RECURRENCE-ID;TZID=Europe/Paris:20270114T070000', 'DTSTART;TZID=Europe/Paris:20270114T070000', 'STATUS:CANCELLED')], P(2027, 1, 1), P(2027, 1, 19));
assert.deepEqual(r.map((e) => new Date(e.t).toLocaleString('fr-FR')), ['04/01/2027 07:00:00', '12/01/2027 18:00:00', '18/01/2027 07:00:00']);
const fois = (regle, n = 6, debut = '20270131T100000') => lire(ev('UID:m', `DTSTART;TZID=Europe/Paris:${debut}`, 'DURATION:PT1H', `RRULE:${regle}`), P(2027, 1, 1), P(2029, 1, 1)).slice(0, n).map((e) => cle(new Date(e.t)));
assert.deepEqual(fois('FREQ=MONTHLY', 3), ['2027-01-31', '2027-03-31', '2027-05-31']); assert.deepEqual(fois('FREQ=MONTHLY;BYDAY=-1FR', 3), ['2027-02-26', '2027-03-26', '2027-04-30']);
assert.deepEqual(fois('FREQ=WEEKLY;INTERVAL=2;COUNT=3'), ['2027-01-31', '2027-02-14', '2027-02-28']); assert.deepEqual(fois('FREQ=DAILY;UNTIL=20270202T090000Z'), ['2027-01-31', '2027-02-01', '2027-02-02']);
assert.throws(() => lireAgenda('<html>connexion</html>', 0, 1)); assert.equal(instant(Date.UTC(2027, 6, 1, 7), 'Europe/Paris'), P(2027, 7, 1, 7));
console.log('ok  lire un agenda : fuseaux, répétitions, exceptions, journées entières');

/* --- Le robot --- */
const t0 = P(2027, 1, 2, 14), VraiDate = Date; globalThis.Date = class extends VraiDate { constructor(...x) { super(...(x.length ? x : [t0])); } static now() { return t0; } };
store.devenir('Papa'); store.regler('profil', { nom: 'Lila', naissance: '2026-11-03' });
A.relier('Papa', 'https://calendar.google.com/calendar/ical/p/private-1/basic.ics'); A.relier('Maman', 'https://calendar.google.com/calendar/ical/m/private-2/basic.ics');
const reglage = JSON.parse(Buffer.from(A.pourLeRobot().slice(7), 'base64').toString()); assert.deepEqual(Object.keys(reglage.liens), ['Papa', 'Maman']);
const sport = store.poser('agd-abc1', { quoi: 'sport', qui: 'Papa', jours: [6], de: 420, a: 510 }), lienG = new URL(A.versGoogle(sport, '2027-01-02')).searchParams;
assert.equal(lienG.get('dates'), '20270102T070000/20270102T083000'); assert.equal(lienG.get('recur'), 'RRULE:FREQ=WEEKLY;BYDAY=SA'); assert.equal(new URL(A.versGoogle({ id: 'agd-x', quoi: 'autre', le: '2027-01-02', de: 1380, a: 60 })).searchParams.get('dates'), '20270102T230000/20270103T010000');
const chercher = async (l) => (/private-1/.test(l) ? cal(ev('UID:a', 'DTSTART;TZID=Europe/Paris:20270102T070000', 'DTEND;TZID=Europe/Paris:20270102T083000', `RRULE:FREQ=WEEKLY;BYDAY=SA`, 'SUMMARY:Sport', `DESCRIPTION:${lienG.get('details').replace(/,/g, '\\,')}`)) : Promise.reject(new Error('refuse')));
const contenu = await ramasser(reglage, t0, chercher), f = await chiffrer(reglage.cle, contenu);
assert.equal((await chiffrer(reglage.cle, contenu)).sceau, f.sceau); assert.notEqual((await chiffrer(reglage.cle, contenu)).d, f.d); assert.doesNotMatch(JSON.stringify(f), /Sport|Papa|google/);
await assert.rejects(A.dechiffrer(btoa('x'.repeat(32)), f));
assert.equal(await A.etatDe('Papa'), 'attente'); globalThis.fetch = async () => ({ ok: true, json: async () => f }); await A.rafraichir(true);
assert.equal(await A.etatDe('Papa'), 'ok'); assert.equal(await A.etatDe('Maman'), 'refuse');
const s2 = A.duJour('2027-01-02').items; assert.equal(s2.length, 1); assert.deepEqual([s2[0].source, s2[0].quoi, s2[0].qui, s2[0].de, s2[0].a, s2[0].mot], ['google', 'sport', 'Papa', 420, 510, '']); assert.equal(store.lireFiche('agd-abc1'), undefined);
for (const [x, v] of [['webcal://p1-caldav.icloud.com/published/2/abc', true], ['https://calendar.google.com/calendar/ical/x/private-9/basic.ics ', true], ['https://calendar.google.com/calendar/u/0/r', false], ['bonjour', false]]) assert.equal(!!A.lireAdresse(x), v);
assert.ok(A.publique('https://calendar.google.com/calendar/ical/x/public/basic.ics'));
A.relier('Papa', ''); A.relier('Maman', ''); assert.equal(A.duJour('2027-01-02').items.length, 0);
assert.doesNotMatch(store.exporter(), /private-|agenda-cle/); console.log('ok  le robot : chiffré, rien en clair, un créneau envoyé dans Google n’est pas en double');

/* --- Ses habitudes --- */
let h0 = A.habitudes(); assert.equal(h0.jours, 0); assert.equal(h0.moments.length, 6);
let n = 0; for (let j = 27; j <= 31; j++) { const T = (h, m) => +new VraiDate(2026, 11, j, h, m), note = (k, t, d) => store.poser(`e-20261227-a${n++}`, { k, t, ...d }); for (const [b, d, fin] of [[7, 8, 10.5], [10.5, 12, 14], [14, 15.5, 17], [17, 18, 19], [19, 21, 27], [27, 27.5, 31]]) { note('bib', T(0, b * 60 + 5), { ml: 90 }); note('dodo', T(0, d * 60), { fin: T(0, fin * 60) }); } }
h0 = A.habitudes(); assert.equal(h0.jours, 5); assert.deepEqual(h0.moments[1], { i: 1, nom: 'Fin de matinée', de: 630, dodo: 720, fin: 840 });
const lignes = A.morceaux(h0.moments); assert.equal(lignes.reduce((m, x) => m + x.a - x.de, 0), 1440); assert.match(A.ouCa(725, 830, h0.moments), /^Pendant son dodo \(Fin de matinée\)$/);
console.log('ok  ses habitudes : apprises sur ses derniers jours, 24 h pleines');

/* --- Une journée va de 7 h à 7 h --- */
store.poser('agd-nuit', { quoi: 'autre', qui: 'Papa', nom: 'Avion', le: '2027-01-02', de: 180, a: 240 }); store.poser('agd-tot', { quoi: 'sport', qui: 'Maman', le: '2027-01-02', de: 390, a: 480 });
const ven = A.pageDu('2027-01-01').items, sam = A.pageDu('2027-01-02').items;
assert.deepEqual(ven.map((x) => [x.cle, x.k, x.de, x.a]), [['agd-nuit', '2027-01-02', 1620, 1680], ['agd-tot', '2027-01-02', 1830, 1860]]); // la nuit de vendredi à samedi est à vendredi
assert.deepEqual(sam.map((x) => [x.cle, x.de, x.a, x.debut, x.suite]), [['agd-tot', 420, 480, 390, true]]); assert.equal(A.semaine('2026-12-28', 'Maman').sport.fois, 1); assert.equal(A.semaine('2026-12-28', 'Maman').sport.min, 90);
assert.equal(A.morceaux(h0.moments, 420).reduce((m, x) => m + x.a - x.de, 0), 1440); assert.ok(A.morceaux(h0.moments, 420).every((x) => x.de >= 420 && x.a <= 1860));
store.supprimer('agd-nuit'); store.supprimer('agd-tot'); console.log('ok  une journée va de 7 h à 7 h, la nuit reste avec son jour');

/* --- La proposition tient debout, quel que soit le rythme --- */
let g = 7; const hasard = (a, b) => { g = (g * 1103515245 + 12345) % 2147483648; return a + (g / 2147483648) * (b - a); }, a5 = (x) => Math.round(x / 5) * 5; let heures = 0, but = 0;
for (let i = 0; i < 4000; i++) {
  const m = [], nb = Math.floor(hasard(4, 9)); let t = a5(hasard(360, 620)); const t1 = t;
  for (let k = 0; k < nb; k++) { const pas = a5((1440 / nb) * hasard(0.7, 1.3)), de = t; t = k === nb - 1 ? t1 + 1440 : Math.min(t + Math.max(pas, 40), t1 + 1440 - (nb - k - 1) * 40); m.push({ i: k, nom: `T${k}`, de, dodo: Math.min(de + a5(hasard(15, 110)), t - 10), fin: t }); }
  const v = { qui: 'Papa', sport: [0, 60, 90, 120][i % 4], quand: ['tot', 'sieste', 'soir'][i % 3], heures: [0, 10, 20, 30, 35][i % 5], jours: [1, 2, 3, 4, 5] }, l = A.proposer(m, v), total = l.filter((x) => x.quoi === 'travail').reduce((y, x) => y + x.a - x.de, 0), mot = JSON.stringify({ m, v, l });
  assert.ok(l.every((x) => x.de >= 420 && x.a <= 1440 && x.a - x.de >= 40), mot);
  for (const x of l) for (const y of l) if (x !== y) assert.ok(x.a <= y.de || y.a <= x.de, `deux créneaux en même temps : ${mot}`);
  assert.equal(l.filter((x) => x.quoi === 'sport').length, v.sport ? 1 : 0, mot); assert.ok(l.every((x) => x.quoi !== 'sport' || x.a - x.de === v.sport)); assert.ok(total <= (v.heures * 60) / 5 + 30, mot); // un créneau de moins de 45 min ne sert à rien : on dépasse un peu plutôt que de le couper
  if (v.heures === 20) { heures += total; but += 240; }
}
assert.ok(heures / but > 0.9, `20 h demandées, ${Math.round((heures / but) * 20)} h trouvées en moyenne`);
const prop = A.proposer(h0.moments, { qui: 'Papa', sport: 90, quand: 'tot', heures: 20, jours: [1, 2, 3, 4, 5] }), mienne = store.poser('agd-moi', { quoi: 'autre', qui: 'Papa', le: '2027-01-20', de: 600, a: 660 });
A.adopter(prop, 'Papa'); assert.equal(A.creneaux().length, prop.length + 1); const defaire = A.adopter(prop.slice(0, 2), 'Papa'); assert.equal(A.creneaux().length, 3); defaire(); assert.equal(A.creneaux().length, prop.length + 1); assert.ok(store.lireFiche(mienne.id));
const sem = A.semaine('2027-01-04', 'Papa'); assert.equal(sem.sport.fois, 7); assert.ok(Math.abs(sem.travail.min - 1200) <= 80);
store.poser('agd-m', { quoi: 'rdv', qui: 'Maman', le: '2027-01-04', de: prop.find((x) => x.quoi === 'travail').de, a: prop.find((x) => x.quoi === 'travail').a }); assert.equal(A.tousPris(A.duJour('2027-01-04').items).length, 1);
console.log(`ok  la proposition : 4000 rythmes, jamais deux créneaux en même temps (20 h demandées, ${Math.round((heures / but) * 200) / 10} h trouvées en moyenne)`);
