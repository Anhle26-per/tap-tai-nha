// Service worker: cho app chạy khi không có mạng.
// Chiến lược "mạng trước": có mạng thì luôn lấy bản mới nhất (nên đẩy code lên GitHub
// là điện thoại tự cập nhật), mất mạng thì dùng bản đã lưu.
const CACHE = 'tap-den-tet-v31';
const SHELL = [
  './', 'index.html', 'style.css', 'app.js', 'ui.js', 'buddy-rig.js', 'buddy-clips.js', 'buddy.js', 'buddy-chat.js', 'pose_player.js', 'programs.js', 'generator.js', 'yoga.js', 'quick.js', 'wins.js', 'guide.js', 'warmup.js', 'food.js', 'circle.js', 'ics.js', 'account_config.js', 'account.js', 'data.js', 'coach_data.js', 'coach_data_en.js', 'voice_data.js', 'voice.js', 'music.js', 'coach.js', 'manifest.webmanifest', 'img/buddy/lan.webp', 'img/buddy/lan-tay.webp', 'img/buddy/lan-goc.webp', 'img/buddy/lan-noi.webp', 'img/buddy/lan-sau.webp', 'img/badges.webp',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    fetch(req)
      .then(res => {
        if (res.ok && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('index.html')))
  );
});
