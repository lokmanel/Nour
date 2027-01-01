/* L'app s'ouvre même sans réseau. Réseau d'abord (toujours la dernière version), copie gardée sinon. */
const CACHE = 'petite-fee-13';
const COQUE = ['./', 'index.html', 'manifest.webmanifest', 'css/app.css', 'css/fees.css', 'fonts/bagel-fat-one.woff2', 'fonts/fredoka.woff2', 'fonts/nunito.woff2', 'icones/icone.svg', 'icones/icone-180.png', 'icones/icone-192.png',
  ...['app', 'store', 'sync', 'age', 'contenu', 'commun', 'fees', 'magie', 'icones', 'feuilles', 'tranches', 'reel', 'agenda', 'avis', 'tiers/secp256k1', 'tiers/qr', 'vues/accueil', 'vues/rythme', 'vues/tranche', 'vues/journee', 'vues/rituels', 'vues/eveil', 'vues/agenda', 'vues/reel', 'vues/avis', 'vues/reglages', 'vues/bienvenue'].map((f) => `js/${f}.js`)];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(COQUE)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((l) => Promise.all(l.filter((k) => k.startsWith('petite-fee-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // rien d'extérieur en cache
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const garde = await cache.match(e.request, { ignoreSearch: true });
    const reseau = fetch(e.request, { cache: 'no-cache' }).then((r) => { if (r.ok) cache.put(e.request, r.clone()); return r; });
    if (!garde) return reseau;
    // Réseau lent (la nuit, au fond du lit) : au bout de 2,5 s on sert la copie.
    return Promise.race([reseau.catch(() => garde), new Promise((ok) => setTimeout(() => ok(garde), 2500))]);
  })());
});

/* --- Les notifications ------------------------------------------------------------
   Elles arrivent chiffrées (voir js/avis.js) : la clé est dans le carnet de ce téléphone. Un iPhone exige qu'on affiche toujours quelque chose. */
const cleDuCarnet = () => new Promise((ok, non) => {
  const o = indexedDB.open('petite-fee'); o.onerror = non;
  o.onsuccess = () => { const q = o.result.transaction('fiches').objectStore('fiches').get('avis-cle'); q.onsuccess = () => { o.result.close(); ok(q.result?.v); }; q.onerror = non; };
});
const octets = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function ouvrirMessage(data) {
  const t = octets(data.text()), k = await crypto.subtle.importKey('raw', octets(await cleDuCarnet()), 'AES-GCM', false, ['decrypt']);
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: t.subarray(0, 12) }, k, t.subarray(12))));
}
self.addEventListener('push', (e) => e.waitUntil((async () => {
  const m = await ouvrirMessage(e.data).catch(() => ({ quoi: 'rien', titre: 'Petite Fée', texte: 'Ouvrez l’app pour voir où en est sa journée.' }));
  await self.registration.showNotification(m.titre, { body: m.texte, icon: 'icones/icone-192.png', tag: m.quoi === 'essai' ? 'essai' : 'fenetre', renotify: true, lang: 'fr' });
  for (const c of await self.clients.matchAll({ type: 'window', includeUncontrolled: true })) c.postMessage({ avis: m.quoi });
})()));
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((l) => (l[0] ? l[0].focus() : self.clients.openWindow('./'))));
});
