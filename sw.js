// L'appli s'ouvre même sans réseau : ses fichiers sont gardés sur le téléphone, et remplacés dès qu'une version plus récente arrive.
const NAME = 'oryon-55', FILES = ['./', 'index.html', 'style.css', 'orb.js', 'ouverture.js', 'scene.js', 'names.js', 'parler.js', 'rail.js', 'troisd.js', 'jouer.js', 'jeu.html', 'plugins.js', 'need.js', 'strong.js', 'projects.js', 'accueil.js', 'signale.js', 'app.js', 'order.js', 'demo.js', 'prodtel.js', 'sentier.js', 'syncbase.js', 'synctel.js', 'sync.js', 'vendor/qrcode.js', 'vendor/jsqr.js', 'distance.js', 'meteo.js', 'libre.js', 'cartes.js', 'randotel.js', 'rando.js', 'carnet.js', 'voyage.js', 'sono.js', 'melodie.js', 'messons.js', 'prod.js', 'rendu.js', 'chant.js', 'beat.js', 'artistes.js', 'vendor/lamejs.js', 'vendor/marked.umd.js', 'vendor/purify.min.js', 'manifest.webmanifest', 'icon-petit.png', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(NAME).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n !== NAME && n !== 'oryon-cartes').map((n) => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return; // les messages ne passent jamais par ici
  e.respondWith((async () => {
    const c = await caches.open(NAME), old = await c.match(e.request, { ignoreSearch: true });
    if (old && /\/(?:astres|sons)\//.test(e.request.url)) return old; // les planètes et les instruments ne changent pas : une fois chargées, elles marchent sans réseau
    const fresh = fetch(e.request, { cache: 'no-cache' }).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; });
    if (!old) return fresh; fresh.catch(() => {}); e.waitUntil(fresh.catch(() => {}));
    return Promise.race([fresh.catch(() => old), new Promise((r) => setTimeout(() => r(old), 1500))]); // réseau lent : on ouvre la copie
  })());
});
