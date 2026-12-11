/* Weinatlas – Service Worker: hält die App-Hülle (Seite, Schriften, Symbole) offline bereit.
   Daten (Supabase), KI-Aufrufe und Bilder anderer Adressen laufen NIE darüber und werden nie zwischengespeichert. */
const CACHE = 'weinatlas-454d93fd26';
const SHELL = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png", "./fonts/fraunces-latin-300-normal.woff2", "./fonts/fraunces-latin-500-italic.woff2", "./fonts/fraunces-latin-500-normal.woff2", "./fonts/fraunces-latin-600-normal.woff2", "./fonts/ibm-plex-mono-latin-400-normal.woff2", "./fonts/ibm-plex-mono-latin-500-normal.woff2", "./fonts/inter-latin-400-normal.woff2", "./fonts/inter-latin-500-normal.woff2", "./fonts/inter-latin-600-normal.woff2"];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('weinatlas-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;   // nur eigene Dateien
  if (req.mode === 'navigate') {
    // Seite: zuerst Netz (damit Updates sofort ankommen), ohne Netz die gespeicherte Fassung
    e.respondWith(
      fetch(req).then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put('./index.html', copy)); return res; })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }
  // Schriften, Symbole, Manifest: zuerst aus dem Speicher
  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }))
  );
});
