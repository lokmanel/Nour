/* Les notifications : quand, quoi, et rien en clair. À lancer avec : TZ=Europe/Paris node tests/avis.mjs */
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { createECDH, createDecipheriv, hkdfSync, randomBytes } from 'node:crypto';
const VRAI = Date.now.bind(Date); let decalage = +new Date(2026, 11, 20, 12, 0) - VRAI(); Date.now = () => VRAI() + decalage;
const aller = (h, m = 0, j = 20) => { decalage = +new Date(2026, 11, j, h, m, 5) - VRAI(); };
const store = await import('../js/store.js'), N = await import('../js/avis.js'), { hm, MIN } = await import('../js/age.js'), { etape } = await import('../js/commun.js');
const memoire = new Map(); store.etat.lire = async (k) => memoire.get(k); store.etat.ecrire = async (k, v) => { memoire.set(k, v); };
store.regler('profil', { nom: 'Lila', naissance: '2026-11-03' });
const T = (j, h, m = 0) => +new Date(2026, 11, j, h, m); let n = 0;
const note = (k, t, d) => store.poser(`e-20261203-a${n++}`, { k, t, ...d });
const propre = (s) => s.replace(/\u00a0/g, ' ');

/* --- Sans habitude connue : son âge --- */
assert.equal(N.prochain(), null);
aller(9, 30); const d0 = note('dodo', T(20, 7, 30), { fin: T(20, 9, 0) }); let p = N.prochain(); const [a, b] = etape().eveil;
assert.equal(p.quoi, 'sommeil'); assert.ok(p.vers - T(20, 9) >= a * MIN && p.vers - T(20, 9) <= (b + 30) * MIN); store.supprimer(d0.id);

/* --- Ses habitudes : 80 min d'éveil, 2 h de dodo --- */
for (let j = 13; j < 20; j++) [8, 11, 14, 17, 20, 24, 28, 32].forEach((h, i, l) => { if (i === 7) return; note('bib', T(j, h, j % 3), { ml: 90 }); note('dodo', T(j, h, 80), { fin: T(j, l[i + 1]) }); });
aller(8, 30); note('bib', T(20, 8, 5), { ml: 90 }); p = N.prochain();
assert.equal(p.quoi, 'sommeil'); assert.equal(p.vers, T(20, 9, 20)); assert.equal(p.a, T(20, 9, 10)); assert.equal(p.tu, '');
assert.equal(p.titre, 'Fenêtre de sommeil dans 10 min'.replace('10 min', '10\u00a0min')); assert.equal(propre(p.texte), 'Lila est éveillée depuis 8 h 00. On la prépare pour un dodo vers 9 h 20.');
N.regler({ avant: 0 }); p = N.prochain(); assert.equal(p.a, p.vers); assert.equal(p.titre, 'Fenêtre de sommeil'); N.regler({ avant: 10 });
N.regler({ fenetre: 60 }); assert.equal(hm(N.prochain().vers), hm(T(20, 9, 0))); N.regler({ fenetre: 0 });
aller(9, 40); const dodo = note('dodo', T(20, 9, 30)); p = N.prochain(); assert.equal(p.quoi, 'eveil'); assert.equal(p.vers, T(20, 11, 10)); assert.match(propre(p.texte), /^Lila dort depuis 9 h 30\. D’habitude, elle se réveille vers 11 h 10\.$/);
aller(11, 30); assert.equal(N.prochain().tu, 'passe'); // personne n'a noté le réveil : on ne répète pas
aller(9, 40); store.supprimer(dodo.id); console.log('ok  la prochaine fenêtre suit son rythme, et ses réglages');

/* --- La nuit --- */
aller(0, 20, 21); store.evenements('dodo').filter((e) => e.t > T(20, 8)).forEach((e) => store.supprimer(e.id)); note('bib', T(21, 0, 10), { ml: 70 }); note('dodo', T(20, 21, 30), { fin: T(21, 0, 5) });
assert.equal(N.prochain().tu, 'nuit'); N.regler({ nuit: 1 }); assert.equal(N.prochain().tu, ''); N.regler({ nuit: 0 }); console.log('ok  silence de 23 h à 7 h, sauf si on le demande');

/* Noté trop tard pour prévenir 10 min avant : on prévient à l'heure. Et plus du tout une fois l'heure passée. */
store.evenements().filter((e) => e.t > T(20, 7)).forEach((e) => store.supprimer(e.id)); aller(9, 14); let bib = note('bib', T(20, 8, 5), { ml: 90 });
assert.deepEqual([N.prochain().a, N.prochain().titre, N.prochain().tu], [T(20, 9, 20), 'Fenêtre de sommeil', '']); aller(9, 30); assert.equal(N.prochain().tu, 'passe'); console.log('ok  noté en retard');

/* --- Le vrai mini-service, en mémoire ------------------------------------------------ */
registerHooks({ resolve: (s, c, n) => (s === 'cloudflare:workers' ? { url: 'data:text/javascript,export class DurableObject{constructor(c,e){this.ctx=c;this.env=e}}', shortCircuit: true } : n(s, c)) });
const S = await import('../service/src/index.js'), ORIGINE = 'https://lokmanel.github.io', U = 'https://essai.exemple.workers.dev';
const mem = new Map(); let reveil = 0;
const storage = { get: async (k) => structuredClone(mem.get(k)), put: async (k, v) => { mem.set(k, structuredClone(v)); }, delete: async (k) => mem.delete(k), list: async ({ prefix }) => new Map([...mem].filter(([k]) => k.startsWith(prefix)).map(([k, v]) => [k, structuredClone(v)])), setAlarm: async (t) => { reveil = t; }, deleteAlarm: async () => { reveil = 0; } };
const env = { ORIGINE }, objet = new S.Reveil({ storage, blockConcurrencyWhile: (f) => f() }, env); env.REVEIL = { idFromName: (x) => x, get: () => objet };
const appel = (chemin, d, origin = ORIGINE) => S.default.fetch(new Request(U + chemin, d ? { method: 'POST', body: JSON.stringify(d), headers: { origin } } : { headers: { origin } }), env);
const envois = [], recus = []; let panne = false, reponse = () => 201;
globalThis.fetch = async (url, o = {}) => {
  if (!url.startsWith(U)) { recus.push({ url, h: o.headers, corps: Buffer.from(o.body) }); return new Response(null, { status: reponse(url) }); }
  if (panne) throw new Error('hors ligne'); envois.push(o.body); return S.default.fetch(new Request(url, { ...o, headers: { origin: ORIGINE } }), env);
};
const tour = async () => { N.programmer(0); await new Promise((ok) => setTimeout(ok, 60)); }, sonner = async () => { assert.ok(reveil, 'aucun réveil prévu'); decalage = reveil + 20 - VRAI(); reveil = 0; await objet.alarm(); return recus.splice(0).sort((x, y) => (x.url < y.url ? 1 : -1)); }; // envoyés ensemble : l'ordre d'arrivée ne compte pas
const tel = (n) => { const e = createECDH('prime256v1'); e.generateKeys(); return { e, auth: randomBytes(16), endpoint: `https://web.push.apple.com/${n}` }; }, A = tel('papa'), B = tel('maman');
/** Ce que fait un téléphone : vérifier la signature du service, ouvrir l'enveloppe (RFC 8291), puis le texte (sw.js). */
const ouvrir = async (t, m) => {
  const b = m.corps, sel = b.subarray(0, 16), pub = b.subarray(21, 86), h = (s, k, i, n) => Buffer.from(hkdfSync('sha256', k, s, i, n)), ikm = h(t.auth, t.e.computeSecret(pub), Buffer.concat([Buffer.from('WebPush: info\0'), t.e.getPublicKey(), pub]), 32);
  const d = createDecipheriv('aes-128-gcm', h(sel, ikm, 'Content-Encoding: aes128gcm\0', 16), h(sel, ikm, 'Content-Encoding: nonce\0', 12)); d.setAuthTag(b.subarray(-16)); const clair = Buffer.concat([d.update(b.subarray(86, -16)), d.final()]); assert.equal(clair.at(-1), 2);
  const [, j, k] = /^vapid t=(\S+), k=(\S+)$/.exec(m.h.authorization), [x, y, z] = j.split('.'), P = Buffer.from(k, 'base64url'), v = await crypto.subtle.importKey('raw', P, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
  assert.ok(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, v, Buffer.from(z, 'base64url'), Buffer.from(`${x}.${y}`))); const c = JSON.parse(Buffer.from(y, 'base64url')); assert.deepEqual([c.aud, c.sub, c.exp * 1000 > Date.now() && c.exp * 1000 < Date.now() + 864e5], ['https://web.push.apple.com', ORIGINE, true]);
  const o = Buffer.from(clair.subarray(0, -1).toString(), 'base64'), q = await crypto.subtle.importKey('raw', Buffer.from(store.reglage('avis-cle'), 'base64'), 'AES-GCM', false, ['decrypt']); return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: o.subarray(0, 12) }, q, o.subarray(12))));
};
const boiteDe = () => JSON.parse(envois.at(-1)).boite, attente = () => [...mem].find(([k]) => k.startsWith('b:'))?.[1].attente;

aller(8, 30, 21); note('dodo', T(21, 5), { fin: T(21, 8) }); bib = note('bib', T(21, 8, 5), { ml: 90 }); await tour(); assert.equal(envois.length, 0); // pas de service branché : rien ne sort du téléphone
assert.equal(await N.brancher('https://exemple.com'), 'forme'); assert.equal(await N.brancher(' ESSAI.exemple.workers.dev/ '), ''); assert.equal(N.service(), U); await tour(); assert.equal(envois.length, 1); // seulement la demande de clé
store.regler('avis-cle', randomBytes(32).toString('base64')); assert.doesNotMatch(store.exporter(), /avis-cle|avis-service|workers\.dev/);
await tour(); assert.equal([...mem.keys()].filter((k) => k.startsWith('b:')).length, 0); // personne d'abonné : le service ne garde rien
const boite = boiteDe(); for (const t of [A, B]) assert.equal((await appel('/abonner', { boite, endpoint: t.endpoint, auth: t.auth.toString('base64url'), p256dh: t.e.getPublicKey('base64url') })).status, 200);
memoire.clear(); await tour(); assert.equal(reveil, T(21, 9, 10)); const n0 = envois.length; await tour(); await tour(); assert.equal(envois.length, n0);
assert.ok(!/Lila|sommeil|dodo|eveil/i.test(envois.at(-1))); let r = await sonner(); assert.deepEqual(r.map((x) => x.url), [A.endpoint, B.endpoint]); assert.deepEqual([(await ouvrir(A, r[0])).titre, (await ouvrir(B, r[1])).quoi], [`Fenêtre de sommeil dans 10\u00a0min`, 'sommeil']); assert.equal(r[0].h.urgency, 'high');
console.log('ok  les deux téléphones reçoivent le message, signé et chiffré');
aller(9, 12, 21); await tour(); memoire.clear(); await tour(); assert.equal(reveil, 0); console.log('ok  une fenêtre ne sonne qu’une fois, même si l’autre parent ouvre l’app ensuite');

/* Un dodo noté avant l'heure remplace le message ; supprimé, l'ancien revient ; de nuit ou sans note, plus rien. */
aller(9, 15, 21); let dd = note('dodo', T(21, 9, 15)); await tour(); assert.equal(reveil, T(21, 10, 45)); const vieux = envois.at(-1);
store.poser(dd.id, { k: 'dodo', t: T(21, 9, 15), fin: T(21, 9, 40) }); aller(9, 41, 21); await tour(); assert.notEqual(attente()?.quand, T(21, 10, 45)); const juste = attente();
await appel('/fenetre', JSON.parse(vieux)); assert.deepEqual(attente(), juste); console.log('ok  toujours remplacé par le suivant, et un téléphone en retard n’écrase rien');
panne = true; store.supprimer(dd.id); await tour(); panne = false; await tour(); assert.notDeepEqual(attente(), juste);
store.evenements().filter((e) => e.t > T(21, 7)).forEach((e) => store.supprimer(e.id)); aller(21, 40, 21); bib = note('bib', T(21, 20, 2), { ml: 90 }); const nuit = note('dodo', T(21, 21, 40)); await tour(); const p2 = N.prochain(); assert.equal(Boolean(attente()), !p2.tu); N.regler({ avant: 0 }); await tour(); assert.equal(N.prochain().tu, 'nuit'); assert.equal(reveil, 0); N.regler({ avant: 10, nuit: 1 }); await tour(); assert.ok(reveil); N.regler({ nuit: 0 });
store.supprimer(nuit.id); console.log('ok  hors ligne puis de retour, et rien la nuit');

/* Les ennuis : service d'Apple en panne, app désinstallée, demandes venues d'ailleurs. */
store.evenements().filter((e) => e.t > T(21, 7)).forEach((e) => store.supprimer(e.id)); aller(14, 10, 22); note('bib', T(22, 14, 2), { ml: 90 }); await tour(); reponse = (u) => (u === A.endpoint ? 410 : 503); await sonner(); assert.ok(reveil); reponse = () => 201; r = await sonner(); assert.deepEqual(r.map((x) => x.url), [B.endpoint]); assert.equal(reveil, 0); assert.equal([...mem].find(([k]) => k.startsWith('b:'))[1].tels.length, 1); console.log('ok  nouvel essai après une panne, téléphone disparu oublié');
assert.equal((await appel('/cle', null, 'https://ailleurs.example')).status, 403); assert.equal((await appel('/abonner', { boite: 'x', endpoint: 'https://ailleurs.example/x', auth: 'a', p256dh: 'b' })).status, 400); assert.equal((await appel('/essai', { boite: 'inconnue', endpoint: A.endpoint, message: 'a' })).status, 404); assert.equal((await S.default.fetch(new Request(U + '/'), env)).status, 200);
for (let i = 0; i < 9; i++) await appel('/abonner', { boite: `intrus${i}`, endpoint: `https://web.push.apple.com/i${i}`, auth: 'YQ', p256dh: 'YQ' }); assert.ok(mem.has(`b:${boite}`)); assert.equal([...mem.keys()].filter((k) => k.startsWith('b:')).length, 5); console.log('ok  fermé aux autres sites, et rempli sans jamais chasser la famille');
process.exit(0);
