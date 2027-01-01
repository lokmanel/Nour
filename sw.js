/* L'app s'ouvre même sans réseau. Réseau d'abord (toujours la dernière version), copie gardée sinon. */
const CACHE = 'petite-fee-12';
const COQUE = ['./', 'index.html', 'manifest.webmanifest', 'css/app.css', 'css/fees.css', 'fonts/bagel-fat-one.woff2', 'fonts/fredoka.woff2', 'fonts/nunito.woff2', 'icones/icone.svg', 'icones/icone-180.png', 'icones/icone-192.png',
  ...['app', 'store', 'sync', 'age', 'contenu', 'commun', 'fees', 'magie', 'icones', 'feuilles', 'tranches', 'reel', 'agenda', 'tiers/secp256k1', 'tiers/qr', 'vues/accueil', 'vues/rythme', 'vues/tranche', 'vues/journee', 'vues/rituels', 'vues/eveil', 'vues/agenda', 'vues/reel', 'vues/reglages', 'vues/bienvenue'].map((f) => `js/${f}.js`)];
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
