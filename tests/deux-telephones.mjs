/* Deux téléphones, un carnet : ce qui doit toujours marcher. Lancer : node tests/deux-telephones.mjs */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { servir } from './serveur.mjs';
import { FauxGitHub } from './faux-github.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');

const srv = await servir(), nav = await chromium.launch(), soucis = [];
async function essai(nomEssai, suite) {
const gh = new FauxGitHub();
const ok = (t) => console.log(`  ok  [${nomEssai}] ${t}`);
async function telephone(nom) {
  const c = await nav.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, locale: 'fr-FR', timezoneId: 'Europe/Paris', reducedMotion: 'reduce', serviceWorkers: 'block', permissions: ['clipboard-read', 'clipboard-write'] });
  await gh.brancher(c, nom);
  const p = await c.newPage(); await p.clock.install({ time: new Date('2026-12-23T16:12:00+01:00') });
  p.setDefaultTimeout(9000); p.on('pageerror', (e) => soucis.push(`${nom} : ${e.message}`));
  p.nom = nom; return p;
}
const fini = (p) => p.waitForSelector('.transfo', { state: 'detached' });
const texte = (p) => p.locator('#vue').innerText();
const attend = (p, t) => p.waitForFunction((x) => document.querySelector('#vue').innerText.includes(x), t);
const biberon = async (p, ml) => { await p.click('[data-a="noter:bib"]'); await p.waitForSelector('.est-ouvert .bibe__ml'); for (let i = 0; i < 40; i++) { const n = +(await p.locator('.bibe__ml b').innerText()); if (n === ml) break; await p.click(`[data-pas="${n < ml ? 10 : -10}"]`); } await p.click('.feuille [data-ok]'); await p.waitForSelector('.panneau', { state: 'detached' }); };
const biberon2 = async (p, ml) => { await p.click('.barre [data-a="aller:accueil"]'); await biberon(p, 90); await p.evaluate(async (x) => { const s = await import('/js/store.js'); const l = s.evenements('bib'); const e = l.sort((q, r) => q.u - r.u).pop(); s.poser(e.id, { ml: x }, { remplace: false }); }, ml); await p.waitForSelector('#lien[data-mode=ok]'); await p.waitForTimeout(1500); await p.waitForSelector('#lien[data-mode=ok]'); };
const bibs = (p) => p.evaluate(async () => (await import('/js/store.js')).evenements('bib').map((e) => e.ml).sort((a, b) => a - b));
const memes = async (a, b, voulu) => { for (let i = 0; i < 45; i++) { if (JSON.stringify(await bibs(a)) === JSON.stringify(voulu) && JSON.stringify(await bibs(b)) === JSON.stringify(voulu)) return; await a.waitForTimeout(300); } assert.fail(`attendu ${voulu}, A ${await bibs(a)}, B ${await bibs(b)}`); };

  const a = await telephone('A');
  await a.goto(srv.url);
  await a.click('[data-go]'); await a.click('[data-n=Papa]'); await a.fill('[name=nee]', '2026-11-03'); await a.click('[data-go]'); await fini(a);
  await biberon(a, 90); await attend(a, '90 ml'); ok('un biberon se note sans connexion');

  await a.click('[data-a="relier"]');
  const relier = async (cle) => { await a.fill('[name=cle]', cle); await a.click('.feuille [data-ok]'); await a.waitForFunction(() => { const e = document.querySelector('.feuille .erreur'); return (e && !e.hidden) || document.querySelector('[data-envoyer]'); }); return a.evaluate(() => { const e = document.querySelector('.feuille .erreur'); return e && !e.hidden ? e.textContent : ''; }); };
  assert.match(await relier('mauvaise'), /ne reconnaît pas/); gh.prive = false;
  assert.match(await relier(gh.jeton), /public/); assert.equal(gh.version, 0); gh.prive = true; ok('clé fausse et dépôt public refusés, rien n’est envoyé');
  assert.equal(await relier(gh.jeton), ''); await a.click('[data-copier]');
  const lien = await a.evaluate(() => navigator.clipboard.readText()); assert.match(lien, /#rejoindre=FEE-/); await a.click('.feuille [data-ferme]');
  assert.ok(gh.lire('famille.json')); ok('dépôt vide relié, carnet envoyé');

  const b = await telephone('B');
  await b.goto(lien); await b.click('[data-n=Maman]'); await b.waitForSelector('#app:not([hidden])'); await fini(b); await attend(b, '90 ml');
  assert.ok(!b.url().includes('FEE-')); ok('le deuxième téléphone rejoint avec le lien, la clé quitte la barre d’adresse');

  await suite({ a, b, gh, ok, biberon, biberon2, bibs, memes, attend, texte });
}

const echanges = async ({ a, b, gh, ok, biberon, memes, attend }) => {
  await biberon(a, 120); await memes(a, b, [90, 120]); await b.waitForSelector('.dire >> text=Papa'); ok('noté chez l’un, visible et annoncé chez l’autre');
  await b.locator('.fil .ev', { hasText: '120 ml' }).click(); await b.waitForSelector('.est-ouvert'); await b.click('[data-pas="-10"]'); await b.click('.feuille [data-ok]'); await memes(a, b, [90, 110]); ok('corrigé chez l’autre, corrigé partout');

  gh.lent = 120; const avant = gh.conflits;
  await b.waitForSelector('.panneau', { state: 'detached' });
  await Promise.all([biberon(a, 60), biberon(b, 70)]); await memes(a, b, [60, 70, 90, 110]);
  await Promise.all([1, 2, 3].flatMap((i) => [a, b].map((p, j) => p.evaluate(async (ml) => { const s = await import('/js/store.js'); s.poser(s.nouvelId(), { k: 'bib', ml, t: Date.now() }); }, 100 * i + 10 * j + 5)))); await memes(a, b, [60, 70, 90, 105, 110, 115, 205, 215, 305, 315]);
  gh.lent = 0; ok(`écritures en même temps : rien de perdu (${gh.conflits - avant} conflits réglés)`);

  gh.horsLigne.add('B'); await biberon(b, 80); await attend(b, '80 ml'); await b.waitForSelector('#lien[data-mode=horsligne]'); await biberon(a, 130);
  gh.horsLigne.delete('B'); await b.evaluate(() => dispatchEvent(new Event('online'))); await memes(a, b, [60, 70, 80, 90, 105, 110, 115, 130, 205, 215, 305, 315]); ok('hors ligne : gardé, puis envoyé au retour du réseau');

  await a.evaluate(async () => { const s = await import('/js/store.js'); s.evenements('bib').filter((e) => e.ml > 100).forEach((e) => s.supprimer(e.id)); }); await memes(a, b, [60, 70, 80, 90]); ok('supprimé chez l’un, supprimé chez l’autre');

};

const quotidien = async ({ a, b, gh, ok, biberon2, bibs, memes, attend }) => {
  await a.click('[data-a="dort"]'); await attend(b, 'Elle dort depuis'); await b.click('[data-a="reveil"]'); await attend(a, 'Éveillée depuis'); ok('dodo lancé par l’un, arrêté par l’autre');

  await b.click('.barre [data-a="aller:rituels"]'); await b.locator('.etape').first().click(); await a.click('.barre [data-a="aller:rituels"]'); await a.waitForSelector('.etape[aria-checked=true] >> text=Maman'); ok('rituel coché à deux');

  await a.evaluate(async () => { const s = await import('/js/store.js'); s.poser(s.nouvelId(), { k: 'note', t: Date.now(), mot: '<img src=x onerror="window.pirate=1">' }); }); await b.click('.barre [data-a="aller:accueil"]'); await attend(b, '<img src=x'); assert.equal(await b.evaluate(() => window.pirate), undefined); ok('un texte bizarre reste du texte');

  await b.goto('about:blank'); await biberon2(a, 95); await b.goto(srv.url); await b.waitForSelector('.carte--neuf >> text=Papa a noté 1 biberon (95 ml)'); await b.click('[data-a="vu"]'); await b.waitForSelector('.carte--neuf', { state: 'detached' }); await a.evaluate(async () => { const s = await import('/js/store.js'); s.evenements('bib').filter((e) => e.ml === 95).forEach((e) => s.supprimer(e.id)); }); await memes(a, b, [90]); ok('« pendant votre absence » résume ce que l’autre a noté');

  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
  await a.click('.rond--verre'); await a.setInputFiles('[data-photo]', { name: 'x.png', mimeType: 'image/png', buffer: png }); await a.waitForSelector('#fee img'); await b.waitForSelector('#fee img'); assert.ok(gh.lire('photo.json')); ok('image personnelle : dans le carnet privé, sur les deux téléphones');

  await b.reload(); await b.waitForSelector('.gemmes'); assert.deepEqual(await bibs(b), [90]); ok('tout est encore là après réouverture');
  const tout = JSON.stringify([...gh.fichiers.keys()].map((f) => gh.lire(f))) + await a.evaluate(async () => (await import('/js/store.js')).exporter());
  assert.ok(!tout.includes(gh.jeton)); ok('la clé n’est ni dans le carnet ni dans la sauvegarde');
  const n = gh.journal.length; await a.waitForTimeout(100); gh.jeton = 'autre'; await a.waitForSelector('#lien[data-mode=cle]'); ok(`clé révoquée : l’app le dit (${n} appels en tout)`);
};

try {
  await Promise.all([essai('échanges', echanges), essai('quotidien', quotidien)]);
  assert.deepEqual(soucis, []); console.log('Tout passe.');
} catch (e) { console.error('ÉCHEC', e.message, soucis); process.exitCode = 1; } finally { await nav.close(); srv.fermer(); }
