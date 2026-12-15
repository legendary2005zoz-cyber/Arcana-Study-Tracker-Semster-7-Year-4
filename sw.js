const CACHE_NAME = 'arcana-y4-sem7-v12';
const ASSETS = [
  './', './index.html', './manifest.json', './icon-192.png',
  './icon-512.png', './apple-touch-icon.png', './qbanks/cardio.json', './qbanks/endo.json',
  './qbanks/neuro.json', './qbanks/obs.json', './qbanks/peds1.json', './qbanks/peds2.json',
  './qbanks/ai_bank.json', './images/logo.jpg', './images/osce-02.jpg', './images/osce-03.jpg',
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
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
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
