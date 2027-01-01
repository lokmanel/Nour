/* Deux téléphones, un carnet : ce qui doit toujours marcher. Lancer : node tests/deux-telephones.mjs */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { servir } from './serveur.mjs';
import { FauxRelais } from './faux-relais.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');

const srv = await servir(), nav = await chromium.launch(), soucis = [];
async function essai(nomEssai, suite) {
const rl = new FauxRelais();
const ok = (t) => console.log(`  ok  [${nomEssai}] ${t}`);
async function telephone(nom) {
  const c = await nav.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, locale: 'fr-FR', timezoneId: 'Europe/Paris', reducedMotion: 'reduce', serviceWorkers: 'block', permissions: ['clipboard-read', 'clipboard-write'] });
  await rl.brancher(c, nom);
  const p = await c.newPage(); await p.clock.install({ time: new Date('2026-12-23T16:12:00+01:00') });
  p.setDefaultTimeout(9000); p.on('pageerror', (e) => soucis.push(`${nom} : ${e.message}`));
  p.nom = nom; return p;
}
const fini = (p) => p.waitForSelector('.transfo', { state: 'detached' });
const texte = (p) => p.locator('#vue').innerText();
const attend = (p, t) => p.waitForFunction((x) => document.querySelector('#vue').innerText.includes(x), t);
const parti = (p) => p.waitForSelector('.panneau', { state: 'detached' });
const tranche = (p, nom) => p.locator('.tr').filter({ has: p.locator('.tr__tete b', { hasText: new RegExp(`^${nom}$`) }) });
const biberon = async (p, ml) => { await p.click('[data-a="menu"]'); await verser(p, ml); };
const verser = async (p, ml) => { await p.click('.gestes >> text=Biberon'); await p.waitForSelector('.est-ouvert .bibe__ml'); for (let i = 0; i < 40; i++) { const n = +(await p.locator('.bibe__ml b').innerText()); if (n === ml) break; await p.click(`[data-pas="${n < ml ? 10 : -10}"]`); } await p.click('.feuille [data-ok]'); await p.waitForSelector('.panneau', { state: 'detached' }); };
const biberon2 = async (p, ml) => { await p.click('.barre [data-a="aller:accueil"]'); await biberon(p, 90); await p.evaluate(async (x) => { const s = await import('/js/store.js'); const l = s.evenements('bib'); const e = l.sort((q, r) => q.u - r.u).pop(); s.poser(e.id, { ml: x }, { remplace: false }); }, ml); await p.waitForSelector('#lien[data-mode=ok]'); await p.waitForTimeout(1500); await p.waitForSelector('#lien[data-mode=ok]'); };
const bibs = (p) => p.evaluate(async () => (await import('/js/store.js')).evenements('bib').map((e) => e.ml).sort((a, b) => a - b));
const memes = async (a, b, voulu) => { for (let i = 0; i < 45; i++) { if (JSON.stringify(await bibs(a)) === JSON.stringify(voulu) && JSON.stringify(await bibs(b)) === JSON.stringify(voulu)) return; await a.waitForTimeout(300); } assert.fail(`attendu ${voulu}, A ${await bibs(a)}, B ${await bibs(b)}`); };

  const a = await telephone('A');
  await a.goto(srv.url);
  await a.click('[data-go]'); await a.click('[data-n=Papa]'); await a.fill('[name=nee]', '2026-11-03'); await a.click('[data-go]'); await fini(a);
  await biberon(a, 90); await attend(a, '90 ml'); ok('un biberon se note sans connexion');

  assert.equal(rl.recus, 0); ok('rien ne part tant qu’on n’a invité personne');
  await a.click('[data-a="inviter"]'); await a.waitForSelector('.invite__qr svg'); await a.click('[data-copier]');
  const lien = await a.evaluate(() => navigator.clipboard.readText()); assert.match(lien, /#rejoindre=FEE-[\w-]{43}$/);
  assert.ok(rl.recus >= 2); ok('un seul geste : carnet créé, envoyé, QR code et lien prêts');

  const b = await telephone('B');
  await b.goto(lien); await b.click('[data-n=Maman]'); await b.waitForSelector('#app:not([hidden])'); await fini(b); await attend(b, '90 ml');
  assert.ok(!b.url().includes('FEE-')); ok('le deuxième téléphone rejoint avec le lien, la clé quitte la barre d’adresse');
  await a.waitForSelector('.invite >> text=Maman a rejoint le carnet'); await a.click('.invite [data-ferme]'); await a.waitForSelector('.panneau', { state: 'detached' }); assert.equal(await a.locator('[data-a=inviter]').count(), 0); ok('le premier voit l’autre arriver, l’invitation disparaît de l’accueil');

  await suite({ a, b, rl, lien, telephone, ok, parti, tranche, verser, biberon, biberon2, bibs, memes, attend, texte });
}

const echanges = async ({ a, b, rl, ok, biberon, memes, attend }) => {
  await biberon(a, 120); await memes(a, b, [90, 120]); await b.waitForSelector('.dire >> text=Papa'); ok('noté chez l’un, visible et annoncé chez l’autre');
  await b.evaluate(async () => { const s = await import('/js/store.js'); document.querySelector('#app').insertAdjacentHTML('beforeend', `<button data-a="corriger:${s.evenements('bib').find((e) => e.ml === 120).id}" id="essai">x</button>`); document.querySelector('#essai').click(); }); await b.waitForSelector('.est-ouvert'); await b.click('[data-pas="-10"]'); await b.click('.feuille [data-ok]'); await memes(a, b, [90, 110]); ok('corrigé chez l’autre, corrigé partout');

  await b.waitForSelector('.panneau', { state: 'detached' });
  await Promise.all([biberon(a, 60), biberon(b, 70)]); await memes(a, b, [60, 70, 90, 110]);
  await Promise.all([1, 2, 3].flatMap((i) => [a, b].map((p, j) => p.evaluate(async (ml) => { const s = await import('/js/store.js'); s.poser(s.nouvelId(), { k: 'bib', ml, t: Date.now() }); }, 100 * i + 10 * j + 5)))); await memes(a, b, [60, 70, 90, 105, 110, 115, 205, 215, 305, 315]);
  ok('écritures en même temps : rien de perdu');

  rl.couper('B'); await biberon(b, 80); await b.waitForSelector('#lien[data-mode=horsligne]'); await biberon(a, 130);
  rl.rendre('B'); await b.evaluate(() => dispatchEvent(new Event('online'))); await memes(a, b, [60, 70, 80, 90, 105, 110, 115, 130, 205, 215, 305, 315]); ok('hors ligne : gardé, puis envoyé au retour du réseau');

  await a.evaluate(async () => { const s = await import('/js/store.js'); s.evenements('bib').filter((e) => e.ml > 100).forEach((e) => s.supprimer(e.id)); }); await memes(a, b, [60, 70, 80, 90]); ok('supprimé chez l’un, supprimé chez l’autre');

  for (const u of ['wss://nos.lol/', 'wss://relay.primal.net/', 'wss://nostr.mom/']) { rl.enPanne.add(u); rl.evs.delete(u); } for (const x of [...rl.abonnes]) if (rl.enPanne.has(x.url)) { rl.abonnes.delete(x); x.fermer(); }
  await biberon(b, 50); await memes(a, b, [50, 60, 70, 80, 90]); ok('trois relais sur quatre en panne : on continue');
  rl.enPanne.clear(); rl.evs.clear(); await a.evaluate(async () => { const s = await import('/js/store.js'); const e = await s.etat.lire('relais'); for (const m of Object.values(e.memoire)) m.complet = 1; await s.etat.ecrire('relais', e); }); await a.reload();
  await a.waitForSelector('#lien[data-mode=ok]'); const rendus = () => rl.evs.size === 4 && [...rl.evs.values()].every((m) => m.size >= 2); for (let i = 0; i < 40 && !rendus(); i++) await a.waitForTimeout(200); assert.ok(rendus()); ok('les relais ont tout oublié : le téléphone leur redonne le carnet');
};

const quotidien = async ({ a, b, rl, lien, telephone, ok, parti, tranche, verser, biberon2, bibs, memes, attend, texte }) => {
  await a.click('.mnt__pied [data-a="dort"]'); await attend(b, 'elle dort depuis'); const dodos = (p) => p.evaluate(async () => { const s = await import('/js/store.js'); return s.evenements('dodo').map((e) => [e.id, e.t, !!e.fin]); }), attendre = (p) => p.waitForTimeout(950); // le temps qu'un bouton qui vient de changer réponde
  const [[id, debut]] = await dodos(b);
  await attendre(b); await b.click('.chaine li:last-child .maille'); await b.waitForSelector('.est-ouvert >> text=Elle dort'); await b.click('.feuille__tete [data-ferme]'); await parti(b); assert.deepEqual(await dodos(b), [[id, debut, false]]); ok('toucher la lune n’arrête pas le dodo');
  await b.click('.mnt__pied [data-a="reveil"]'); await attend(a, 'réveillée depuis'); ok('dodo lancé par l’un, arrêté par l’autre, la tranche suivante s’ouvre');
  await attendre(a); await a.click('.mnt__pied [data-a="encore"]'); await attend(b, 'elle dort depuis'); assert.deepEqual(await dodos(b), [[id, debut, false]]); ok('réveil par erreur : « Elle dort encore » reprend le même chrono sur les deux téléphones');
  await attendre(b); await b.click('.mnt__pied [data-a="reveil"]'); await attend(a, 'réveillée depuis'); await a.locator('.cs--violet').first().click(); await a.click('.feuille [data-mode=chrono]'); await a.click('.feuille [data-ok]'); await parti(a); await attend(b, 'elle dort depuis'); assert.deepEqual(await dodos(b), [[id, debut, false]]); ok('la reprise marche aussi en touchant le dodo dans sa tranche');
  await a.click('.mnt__pied >> text=Réveillée plus tôt'); await a.waitForSelector('.est-ouvert >> text=Elle dort'); await a.click('.feuille__tete [data-ferme]'); await parti(a);
  const oubli = debut - 20 * 60000; await a.locator('.cs--violet').first().click(); await a.fill('.feuille [data-heure=quand] input', await a.evaluate((t) => { const d = new Date(t - new Date(t).getTimezoneOffset() * 60000); return d.toISOString().slice(0, 16); }, oubli)); await a.click('.feuille [data-ok]'); await parti(a);
  await b.waitForFunction(async (t) => { const s = await import('/js/store.js'); const d = s.evenements('dodo').at(-1); return !d.fin && Math.abs(d.t - t) < 60000; }, oubli); assert.match(await a.locator('.dire').innerText(), /Le chrono tourne, elle dort depuis (19|20|21)\smin/); ok('chrono oublié : début mis après coup, il continue sur les deux téléphones');
  await a.click('.dire button'); await b.waitForFunction(async (t) => (await import('/js/store.js')).evenements('dodo').at(-1).t === t, debut); ok('et ça s’annule, chez les deux');
  await attendre(b); await b.click('.mnt__pied [data-a="reveil"]'); await attend(a, 'réveillée depuis');

  await b.click('.barre [data-a="aller:rituels"]'); await b.locator('.etape').first().click(); await a.click('.barre [data-a="aller:rituels"]'); await a.waitForSelector('.etape[aria-checked=true] >> text=Maman'); assert.deepEqual(await a.locator('.choix button').allInnerTexts(), ['Le matin', 'Le soir']); ok('rituel coché à deux, matin et soir seulement');
  const etapes = (p) => p.locator('.etape > span:nth-child(2)').allInnerTexts(), soins = (l) => l.filter((x) => /Vitamine D|BioGaia|Bébé Gaz|antifongique/i.test(x));
  await a.click('[data-a="rituel:matin"]'); assert.deepEqual(soins(await etapes(a)), ['Vitamine D', 'BioGaia', 'Bébé Gaz', 'Pipette antifongique']); await a.click('[data-a="rituel:soir"]'); assert.deepEqual(soins(await etapes(a)), ['Bébé Gaz', 'Pipette antifongique']);
  await a.click('.etape >> text=Bébé Gaz'); await b.waitForSelector('.etape[aria-checked=true] >> text=Bébé Gaz'); await a.click('[data-a="rituel:matin"]'); assert.equal(await a.locator('.etape[aria-checked=true]', { hasText: 'Bébé Gaz' }).count(), 0); ok('soins du matin et du soir, cochés séparément');
  await a.evaluate(async () => { const s = await import('/js/store.js'); s.regler('rituel-matin', ['Bonjour', 'Biberon', 'vitamine d', 'Habits']); }); await a.waitForSelector('.etape >> text=Habits'); assert.deepEqual(await etapes(a), ['Bonjour', 'Biberon', 'BioGaia', 'Bébé Gaz', 'Pipette antifongique', 'vitamine d', 'Habits']);
  await a.click('[data-a="editer-rituel:matin"]'); await a.waitForSelector('.est-ouvert [name=l]'); await a.fill('[name=l]', 'Bonjour\nBiberon\nBioGaia'); await a.click('.feuille [data-ok]'); await a.waitForSelector('.panneau', { state: 'detached' }); assert.deepEqual(await etapes(a), ['Bonjour', 'Biberon', 'BioGaia']); ok('rituel déjà adapté : soins ajoutés une fois, puis la liste des parents fait foi');

  await a.evaluate(async () => { const s = await import('/js/store.js'); s.poser(s.nouvelId(), { k: 'note', t: Date.now(), mot: '<img src=x onerror="window.pirate=1">' }); }); await b.click('.barre [data-a="aller:accueil"]'); await attend(b, '<img src=x'); assert.equal(await b.evaluate(() => window.pirate), undefined); ok('un texte bizarre reste du texte');

  await a.click('.barre [data-a="aller:accueil"]'); await a.click('[data-a="adapter"]'); await a.waitForSelector('.est-ouvert .plan'); await a.fill('.plan >> nth=0 >> [name=nom]', 'Tout premier'); await a.click('.feuille [data-ok]'); await attend(b, 'Tout premier'); ok('moments renommés par l’un, partagés avec l’autre');

  assert.doesNotMatch(await texte(a), /prévu|en général|repère|à l’heure|plus tard|plus tôt|Prochain vers|[-−+]\d+ ?(min|ml|h)|\d–\d/i); ok('rien de prévu à l’écran, seulement ce qui s’est passé');
  await a.click('.barre [data-a="aller:accueil"]'); await a.click('[data-a="nouvelle"]'); await a.waitForSelector('.est-ouvert [name=nom]'); await a.fill('[name=nom]', 'Petit creux'); await a.click('.feuille [data-ok]'); await a.waitForSelector('.est-ouvert #feuille-titre >> text=Petit creux'); await verser(a, 40); await attend(b, 'Petit creux'); await tranche(b, 'Petit creux').getByText('40 ml').waitFor(); ok('tranche créée et nommée par l’un, remplie à la baguette, visible chez l’autre');
  await b.click('.tr__tete >> text=Petit creux'); await b.click('.feuille >> text=Renommer ou supprimer'); await b.waitForSelector('.est-ouvert [name=nom]'); await b.fill('[name=nom]', 'Goûter surprise'); await b.click('.feuille [data-ok]'); await attend(a, 'Goûter surprise'); ok('renommée par l’autre');
  await parti(b); await b.click('.tr__tete >> text=Goûter surprise'); await b.click('.feuille >> text=Renommer ou supprimer'); await b.click('.est-ouvert [data-oter]'); await a.waitForFunction(() => !document.querySelector('#vue').innerText.includes('Goûter surprise')); assert.deepEqual(await bibs(a), [40, 90]); ok('supprimée : ses notes restent');
  await a.evaluate(async () => { const s = await import('/js/store.js'); s.evenements('bib').filter((e) => e.ml === 40).forEach((e) => s.supprimer(e.id)); }); await memes(a, b, [90]);

  // La nuit n'a pas commencé : on peut déjà tout y mettre, et ça y reste.
  await tranche(a, 'Nuit').locator('.tr__tete').click(); await a.click('.geste >> text=Petit mot'); await a.fill('[name=txt]', 'Doudou dans le lit'); await a.click('.feuille [data-ok]'); await parti(a); await tranche(b, 'Nuit').getByText('Doudou dans le lit').waitFor(); await b.waitForSelector('.dire >> text=Papa'); assert.match(await a.locator('.dire').innerText(), /noté dans Nuit/);
  await tranche(b, 'Nuit').locator('.tr__tete').click(); await b.click('.geste >> text=Couche'); await b.click('.gros-choix >> text=Pipi'); await parti(b); await tranche(a, 'Nuit').getByText('pipi').waitFor(); ok('tranche Nuit remplie par les deux avant l’heure');
  await tranche(a, 'Nuit').getByText('pipi').click(); await a.click('summary >> text=Changer de tranche'); await a.click('[data-place] >> text=Coucher'); await a.click('.feuille [data-ok]'); await parti(a); await tranche(b, 'Coucher').getByText('pipi').waitFor(); assert.equal(await tranche(b, 'Nuit').getByText('pipi').count(), 0); ok('une note change de tranche');
  await a.click('.barre__plus'); await a.click('.puces--file >> text=Nuit'); await a.click('.geste >> text=Température'); await a.click('.feuille [data-ok]'); await parti(a); await tranche(b, 'Nuit').getByText('Température').waitFor(); ok('la grande baguette vise aussi une tranche');
  assert.doesNotMatch(await texte(a), /À venir|Quand appeler/); assert.deepEqual((await a.locator('.barre').innerText()).split('\n').filter(Boolean), ['Accueil', 'Rythme', 'Rituels', 'Éveil']);
  await a.click('.barre [data-a="aller:accueil"]'); await a.click('#vue [data-a="agenda"]'); await a.click('#vue [data-a="agd-proposer"]'); await a.click('.est-ouvert [data-choix=sport] [data-v="60"]'); await a.click('.feuille [data-ok]'); await parti(a); await a.waitForSelector('.ag__b >> text=Sport');
  await b.click('.barre [data-a="aller:accueil"]'); await b.click('#vue [data-a="agenda"]'); await b.waitForSelector('.ag__b >> text=Sport'); ok('la semaine proposée à l’un est dans l’agenda des deux');
  await b.click('.ag__b >> text=Sport'); await b.click('.feuille [data-mod]'); await b.locator('.mom--dodo').first().click(); await b.fill('.feuille [name=nom]', 'Salle'); await b.click('.feuille [data-ok]'); await parti(b); await a.waitForSelector('.ag__b >> text=Salle'); ok('un créneau se déplace sur une autre tranche, chez les deux');
  await a.click('.ag__b >> text=Salle'); assert.match(await a.locator('.feuille a').getAttribute('href'), /^https:\/\/calendar\.google\.com\/calendar\/render\?action=TEMPLATE&text=Salle&.*recur=RRULE/); await a.click('.feuille [data-sauf]'); await parti(a); await b.waitForSelector('.ag__b >> text=Salle', { state: 'detached' }); await a.click('.sem button >> nth=5'); await a.waitForSelector('.ag__b >> text=Salle'); ok('« Pas ce jour-là » ne retire que ce jour, et le lien Google est prêt');
  // Le réel à côté du prévu : ce que l'un note se voit chez l'autre, et se corrige depuis l'agenda.
  await b.click('.sem [aria-current]'); await a.evaluate(async () => { const s = await import('/js/store.js'), t = s.evenements('bib').at(-1).t; s.poser('e-20261203-reel', { k: 'bib', t: t - 5 * 3600000, ml: 77 }); s.poser('e-20261203-reel2', { k: 'dodo', t: t - 4 * 3600000, fin: t - 2.5 * 3600000 }); });
  await b.waitForSelector('.ag__v[aria-label*="éveil 1 h, dodo 1h30"]'); assert.equal(await b.locator('.agd-idee').count(), 0); await b.click('.ag__v[aria-label*="éveil 1 h, dodo 1h30"]'); await b.waitForSelector('.est-ouvert >> text=77 ml'); await b.click('.feuille__tete [data-ferme]'); ok('le réel est dans l’agenda des deux, et s’ouvre au toucher');
  await b.click('[data-a="agd-mode:evo"]'); await b.waitForSelector('.evo tbody tr >> nth=6'); await b.click('[data-a="agd-suivre:0"]'); await b.waitForSelector('[data-a="agd-suivre:0"][aria-pressed=true]'); await b.click('[data-a^="agd-evo:"] >> nth=0'); await b.waitForSelector('.jour p >> text=De 7 h à 7 h'); await b.click('.gs button >> nth=0'); await b.waitForSelector('.ag'); ok('son évolution : par tranche, semaine par semaine, et un jour s’ouvre');
  await a.evaluate(async () => { const s = await import('/js/store.js'); s.supprimer('e-20261203-reel'); s.supprimer('e-20261203-reel2'); });
  await a.click('.barre [data-a="aller:eveil"]'); await a.click('[data-a="partie:sante"]'); await a.click('[data-a="urgence"]'); await a.waitForSelector('.est-ouvert >> text=Appeler le 15'); await a.click('.feuille__tete [data-ferme]'); await parti(a); await a.click('.barre [data-a="aller:accueil"]'); ok('accueil allégé, « Quand appeler » reste dans Éveil');
  await a.evaluate(async () => { const s = await import('/js/store.js'); s.evenements().filter((e) => e.dans).forEach((e) => s.supprimer(e.id)); });

  await b.goto('about:blank'); await biberon2(a, 95); await b.goto(srv.url); await b.waitForSelector('.carte--neuf >> text=Papa a noté 1 biberon (95 ml)'); await b.click('[data-a="vu"]'); await b.waitForSelector('.carte--neuf', { state: 'detached' }); await a.evaluate(async () => { const s = await import('/js/store.js'); s.evenements('bib').filter((e) => e.ml === 95).forEach((e) => s.supprimer(e.id)); }); await memes(a, b, [90]); ok('« pendant votre absence » résume ce que l’autre a noté');

  // Une vraie image, assez lourde pour voyager en plusieurs morceaux.
  const png = await a.evaluate(() => { const c = document.createElement('canvas'); c.width = c.height = 600; const x = c.getContext('2d'), d = x.createImageData(600, 600); for (let i = 0; i < d.data.length; i++) d.data[i] = i % 4 === 3 ? 255 : (Math.random() * 90 + (i % 2400) / 16) | 0; x.putImageData(d, 0, 0); return c.toDataURL('image/png').split(',')[1]; });
  await a.click('.rond--verre'); await a.setInputFiles('[data-photo]', { name: 'x.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') }); await a.waitForSelector('#fee img'); await b.waitForSelector('#fee img', { timeout: 15000 });
  const [pa, pb] = await Promise.all([a, b].map((p) => p.evaluate(() => document.querySelector('#fee img').src))); assert.equal(pa, pb); assert.ok(pa.length > 50000 && pa.length < 200000, `image de ${pa.length}`); ok(`image personnelle : réduite (${Math.round(pa.length / 1000)} Ko), identique sur les deux téléphones`);

  await b.reload(); await b.waitForSelector('.tranches'); assert.deepEqual(await bibs(b), [90]); ok('tout est encore là après réouverture');

  const code = /FEE-[\w-]+/.exec(lien)[0], passe = rl.tout();
  for (const mot of ['Papa', 'Maman', '2026-11-03', 'naissance', 'bib', code, code.slice(4)]) assert.ok(!passe.includes(`"${mot}"`) && !passe.includes(code.slice(4)), mot);
  assert.ok(!(await a.evaluate(async () => (await import('/js/store.js')).exporter())).includes(code.slice(4))); assert.deepEqual(rl.refus, []); ok('les relais ne voient que du chiffré, la clé n’est pas dans la sauvegarde');

  const c = await telephone('C'); await c.goto(lien.replace(/.{6}$/, 'AAAAAA')); await c.click('[data-n=Maman]'); await c.waitForSelector('text=Ce carnet est encore vide', { timeout: 20000 }); ok('un mauvais lien n’ouvre rien et le dit');
};

try {
  // Sans argument : tout. « echanges » ou « quotidien » : une moitié.
  const seul = process.argv[2], tous = { echanges, quotidien };
  await Promise.all(Object.keys(tous).filter((n) => !seul || n === seul).map((n) => essai(n, tous[n])));
  assert.deepEqual(soucis, []); console.log('Tout passe.');
} catch (e) { console.error('ÉCHEC', e.message, soucis); process.exitCode = 1; } finally { await nav.close(); srv.fermer(); }
