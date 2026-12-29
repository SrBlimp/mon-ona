/* Service worker: permet jugar sense connexió.
 * Les dades de l'Ona són a IndexedDB/localStorage i NO es toquen mai des d'aquí:
 * actualitzar l'aplicació només canvia els fitxers en memòria cau. */
const VERSION = 'om-v2.30.0';
const ASSETS = [
  './', 'index.html', 'manifest.webmanifest', 'css/main.css',
  'js/config.js', 'js/core/util.js', 'js/core/schema.js', 'js/core/merge.js', 'js/core/storage.js', 'js/core/store.js', 'js/core/cloud.js', 'js/vendor/supabase.js', 'js/core/ona-voice.js', 'js/core/ona-worker.js', 'js/core/speech.js', 'js/core/sound.js', 'js/core/adaptive.js', 'js/core/rewards.js',
  'js/content/english.js', 'js/content/catalan.js', 'js/content/math.js', 'js/content/logic.js', 'js/content/more.js', 'js/content/feel.js', 'js/content/science.js', 'js/content/society.js', 'js/content/mid.js', 'js/content/high.js', 'js/content/plus-inf.js', 'js/content/plus-prim.js', 'js/content/plus-prim2.js', 'js/content/plus-prim3.js', 'js/content/constellations.js', 'js/content/rewards-data.js', 'js/content/album-themes.js', 'js/content/curriculum.js',
  'js/ui/viz.js', 'js/engine/gen-english.js', 'js/engine/gen-math.js', 'js/engine/gen-reading.js', 'js/engine/gen-logic.js', 'js/engine/gen-more.js', 'js/engine/gen-feel.js', 'js/engine/gen-early.js', 'js/engine/gen-sci.js', 'js/engine/gen-soc.js', 'js/engine/gen-mid.js', 'js/engine/gen-robot.js', 'js/engine/gen-high.js', 'js/engine/gen-art.js', 'js/engine/gen-plus.js', 'js/engine/gen-abac.js', 'js/engine/session.js', 'js/engine/variety.js',
  'js/ui/mascot.js', 'js/ui/fx.js', 'js/ui/core.js', 'js/ui/widgets.js', 'js/ui/widgets2.js', 'js/ui/widgets3.js', 'js/ui/abacus.js', 'js/ui/readhelp.js', 'js/ui/album-art.js',
  'js/screens/activity.js', 'js/screens/home.js', 'js/screens/media.js', 'js/screens/rewards.js', 'js/screens/bonus.js', 'js/screens/practice.js', 'js/screens/parents-progress.js', 'js/screens/admin.js', 'js/screens/parents.js', 'js/games/minigames.js', 'js/app.js',
  'assets/fonts/fredoka-latin-500-normal.woff2', 'assets/fonts/fredoka-latin-600-normal.woff2', 'assets/fonts/fredoka-latin-700-normal.woff2', 'assets/fonts/fredoka-latin-ext-600-normal.woff2',
  'assets/fonts/andika-latin-400-normal.woff2', 'assets/fonts/andika-latin-700-normal.woff2',
  'assets/icons/icon.svg', 'assets/icons/icon-192.png', 'assets/icons/icon-512.png',
];

self.addEventListener('install', (e) => {
  // cache: 'reload' → baixa sempre els fitxers del servidor, no de la memòria cau del navegador
  // (GitHub Pages diu al navegador que els guardi 10 minuts i, si no, la versió nova podria quedar amb fitxers antics).
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('om-') && k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

// Xarxa primer per a TOT (amb revalidació, sense fer cas de la memòria cau del navegador) i memòria cau
// només quan no hi ha connexió. Així, quan es publica una versió nova a GitHub Pages, sempre es carreguen
// tots els fitxers nous alhora (mai una barreja de fitxers vells i nous) i l'app continua funcionant sense Internet.
// Les dades de l'infant no són aquí (són a IndexedDB i localStorage): actualitzar no les toca mai.
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  // La veu catalana pròpia (uns 49 MB, js/core/ona-voice.js) té memòria cau a part: no es torna a baixar mai amb una versió nova.
  if (req.url.includes('/assets/veu/')) { e.respondWith(caches.open('veu-ona-1').then((c) => c.match(req, { ignoreSearch: true })).then((r) => r || fetch(req))); return; }
  e.respondWith(fetch(req, { cache: 'no-cache' }).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || (req.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});
