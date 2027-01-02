// 온라인이면 항상 최신 파일, 끊기면 저장해 둔 파일로 플레이한다.
const CACHE = 'bokdong-ride', FILES = ["./","icons/icon-192.png","icons/icon-512.png","manifest.webmanifest","src/art/awake.js","src/art/bike.js","src/art/body.js","src/art/clay.js","src/art/coast.js","src/art/crew.js","src/art/dog.js","src/art/face.js","src/art/friends.js","src/art/market.js","src/art/night.js","src/art/people.js","src/art/props.js","src/art/ranch.js","src/art/soft.js","src/art/wild.js","src/audio.js","src/battle.js","src/battlemode.js","src/battleprops.js","src/battleui.js","src/config.js","src/course.js","src/garage.js","src/ghost.js","src/inapp.js","src/link.js","src/main.js","src/mobile.js","src/net.js","src/netrace.js","src/night.js","src/online.js","src/portraits.js","src/racers.js","src/rider.js","src/rush.js","src/save.js","src/sheep.js","src/sim.js","src/stages.js","src/story.js","src/style.css","src/tide.js","src/tracks.js","src/ui.js","src/view.js","src/world.js","vendor/three.core.js","vendor/three.module.js"]; // 배포할 때 tools/publish.mjs가 전체 파일 목록으로 바꾼다
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then((c) => Promise.allSettled(FILES.map((f) => c.add(new Request(f, { cache: 'no-cache' })))))); });
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  const page = e.request.mode === 'navigate', key = page ? self.registration.scope : e.request;
  e.respondWith(fetch(e.request, page ? undefined : { cache: 'no-cache' }).then((r) => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(key, copy))); }
    if (r.status >= 500) return caches.match(key, { ignoreSearch: true }).then((c) => c || r); // 서버가 잠깐 아프면 저장해 둔 파일로
    return r;
  }).catch(() => caches.match(key, { ignoreSearch: true }).then((r) => r || Response.error())));
});
