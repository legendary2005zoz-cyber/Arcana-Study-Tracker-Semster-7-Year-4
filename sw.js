const CACHE_NAME = 'arcana-y4-sem7-v24';
// Downloaded Quran recitation lives in its own cache; it must survive SW updates.
const QURAN_AUDIO_CACHE = 'arcana-quran-audio-v1';
// Downloaded songs (the local mp3 the music player streams) live here.
const MEDIA_CACHE = 'arcana-media-v1';
const QURAN_CDN = 'cdn.islamic.network/quran/audio';
const ASSETS = [
  './', './index.html', './manifest.json', './icon-192.png',
  './icon-512.png', './apple-touch-icon.png', './qbanks/cardio.json', './qbanks/endo.json',
  './qbanks/neuro.json', './qbanks/obs.json', './qbanks/peds1.json', './qbanks/peds2.json',
  './qbanks/ai_bank.json', './games/games.css', './games/games.js', './games/gen-seq.json',
  './games/cases-med2.json', './games/cases-obs1.json', './games/cases-peds1.json',
  './audio/games-correct.mp3', './audio/games-wrong.mp3', './images/logo.jpg', './images/hero-poster.webp.jpg', './images/games/game-match.webp','./images/games/game-memory.webp','./images/games/game-truefalse.webp','./images/games/game-falling.webp','./images/games/game-guess-lecture.webp','./images/games/game-missing-word.webp','./images/games/game-order-structure.webp','./images/games/game-order-steps.webp','./images/games/game-build-case.webp', './images/osce-02.jpg', './images/osce-03.jpg',
  './images/osce-04.jpg', './images/osce-05.jpg', './images/osce-06.jpg', './images/osce-07.jpg',
  './images/osce-08.jpg', './images/osce-09.jpg', './images/osce-10.jpg', './images/osce-11.jpg',
  './images/osce-12.jpg', './images/osce-13.jpg', './images/osce-14.jpg', './images/osce-15.jpg',
  './images/osce-16.jpg', './images/osce-17.jpg', './images/osce-18.jpg', './images/osce-19.jpg',
  './images/osce-20.jpg', './images/osce-21.jpg', './images/osce-22.jpg', './images/osce-23.jpg',
  './images/osce-24.jpg', './images/osce-25.jpg', './images/osce-26.jpg', './images/osce-27.jpg',
  './images/osce-28.jpg', './images/osce-29.jpg', './images/osce-30.jpg', './images/osce-31.jpg',
  './images/osce-32.jpg', './images/osce-33.jpg', './images/osce-34.jpg', './images/osce-35.jpg',
  './images/osce-36.jpg', './images/osce-37.jpg', './images/osce-38.jpg', './images/osce-39.jpg',
  './images/osce-40.jpg', './images/osce-41.jpg', './images/osce-42.jpg', './images/osce-43.jpg',
  './images/osce-44.jpg', './images/osce-45.jpg', './images/osce-46.jpg', './images/osce-47.jpg',
  './images/osce-48.jpg', './images/osce-49.jpg', './images/osce-50.jpg', './images/osce-51.jpg',
  './images/osce-52.jpg', './images/osce-53.jpg', './images/osce-54.jpg', './images/osce-55.jpg',
  './images/osce-56.jpg', './audio/eg_azan.mp3', './audio/eg_boost_1.mp3', './audio/eg_boost_10.mp3',
  './audio/eg_boost_11.mp3', './audio/eg_boost_12.mp3', './audio/eg_boost_13.mp3', './audio/eg_boost_14.mp3',
  './audio/eg_boost_15.mp3', './audio/eg_boost_2.mp3', './audio/eg_boost_3.mp3', './audio/eg_boost_4.mp3',
  './audio/eg_boost_5.mp3', './audio/eg_boost_6.mp3', './audio/eg_boost_7.mp3', './audio/eg_boost_8.mp3',
  './audio/eg_boost_9.mp3', './audio/eg_danger_1.mp3', './audio/eg_danger_10.mp3', './audio/eg_danger_11.mp3',
  './audio/eg_danger_12.mp3', './audio/eg_danger_13.mp3', './audio/eg_danger_14.mp3', './audio/eg_danger_15.mp3',
  './audio/eg_danger_2.mp3', './audio/eg_danger_3.mp3', './audio/eg_danger_4.mp3', './audio/eg_danger_5.mp3',
  './audio/eg_danger_6.mp3', './audio/eg_danger_7.mp3', './audio/eg_danger_8.mp3', './audio/eg_danger_9.mp3',
  './audio/eg_levelup_f.mp3', './audio/eg_levelup_m.mp3', './audio/eg_prayer_rem.mp3', './audio/eg_timer_done_f.mp3',
  './audio/eg_timer_done_m.mp3'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME && k !== QURAN_AUDIO_CACHE && k !== MEDIA_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  // Downloaded audio (Quran ayahs, the song): cache first, so it starts instantly
  // and keeps playing with no connection.
  if (e.request.url.indexOf(QURAN_CDN) !== -1 || e.request.destination === 'audio' || e.request.destination === 'video') {
    // The recitation CDN sends no CORS headers, so a cached copy is one whole opaque
    // body with no status and no length. It can only answer a request from byte 0;
    // handing that same whole body back for a mid-file Range is what made a long
    // surah jump backwards or die partway. Ask the network first for those, and keep
    // the cache only as the offline fallback.
    const m = /bytes=\s*(\d+)/i.exec(e.request.headers.get('range') || '');
    if (m && Number(m[1]) > 0) {
      e.respondWith(fetch(e.request).catch(() => caches.match(e.request)));
      return;
    }
    e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request)));
    return;
  }
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(e.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(e.request))
  );
});

/* ---------- Web Push (morning brief · adhan · exam eve) ---------- */
self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (e) { data = { title: 'أركانا', body: event.data ? event.data.text() : '' }; }
  const title = data.title || 'أركانا';
  const options = {
    body: data.body || '',
    icon: './icon-192.png',
    badge: './icon-192.png',
    dir: 'rtl',
    lang: 'ar',
    tag: data.tag || 'arcana',
    renotify: false,
    data: { url: data.url || './' }
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = (event.notification.data && event.notification.data.url) || './';
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if (c.url.indexOf(self.registration.scope) === 0 && 'focus' in c) return c.focus();
      }
      return clients.openWindow(target);
    })
  );
});
