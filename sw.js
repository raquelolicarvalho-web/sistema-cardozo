// Sistema Cardozo: funciona como app e mostra os arquivos guardados no banco (/_blob/<id>).
const VERSAO = 'cardozo-v1';
const SB = 'https://onjhvdoabpbflkvjlxsg.supabase.co';
const ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9uamh2ZG9hYnBiZmxrdmpseHNnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTczNTUzMjAsImV4cCI6MjExMjkzMTMyMH0.rz7zBco4EMkWLCA5Yj7TvTzsntousyoxeoZEwTsI54Q';
let tok = null;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSAO).then(c => c.addAll(['./', 'manifest.webmanifest', 'icones/icone-192.png'])).catch(() => {}));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== VERSAO && k !== 'cardozo-arquivos') await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('message', e => { if (e.data && 'token' in e.data) tok = e.data.token; });

async function pedirToken() {
  if (tok) return tok;
  for (const c of await self.clients.matchAll({ type: 'window' })) {
    const t = await new Promise(res => {
      const ch = new MessageChannel();
      ch.port1.onmessage = ev => res(ev.data && ev.data.token);
      c.postMessage({ pedirToken: true }, [ch.port2]);
      setTimeout(() => res(null), 3000);
    });
    if (t) { tok = t; return t; }
  }
  return null;
}

async function arquivo(req, id) {
  const cache = await caches.open('cardozo-arquivos');
  const hit = await cache.match(id);
  if (hit) return hit;
  const t = await pedirToken();
  if (!t) return new Response('Entre no Sistema', { status: 401 });
  let r = await fetch(SB + '/storage/v1/object/authenticated/sistema/' + encodeURIComponent(id), { headers: { Authorization: 'Bearer ' + t, apikey: ANON } });
  if (r.status === 400 || r.status === 401 || r.status === 403) { tok = null; const t2 = await pedirToken(); if (t2 && t2 !== t) r = await fetch(SB + '/storage/v1/object/authenticated/sistema/' + encodeURIComponent(id), { headers: { Authorization: 'Bearer ' + t2, apikey: ANON } }); }
  if (r.ok) await cache.put(id, r.clone());
  return r;
}

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (u.origin === location.origin && u.pathname.startsWith('/_blob/')) {
    e.respondWith(arquivo(e.request, decodeURIComponent(u.pathname.slice(7))));
    return;
  }
  // Páginas do próprio Sistema: tenta a internet primeiro (sempre a versão nova); sem internet, usa a cópia guardada.
  if (e.request.method === 'GET' && u.origin === location.origin && e.request.url.startsWith(self.registration.scope)) {
    e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(VERSAO).then(x => x.put(e.request, c)); } return r; })
      .catch(() => caches.match(e.request).then(r => r || caches.match('./'))));
  }
});
