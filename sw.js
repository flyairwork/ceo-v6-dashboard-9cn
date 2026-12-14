const CACHE_NAME = 'webapp-v5'; // Đổi thành v2, v3... mỗi khi sửa giao diện

// Danh sách các file giao diện cần lưu sẵn để chạy offline
const STATIC_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png'
  // Thêm './style.css', './app.js' nếu bạn tách file riêng
];

// 1. Cài đặt: Lưu sẵn toàn bộ giao diện vào Cache
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS))
  );
  self.skipWaiting(); // Kích hoạt bản mới ngay lập tức
});

// 2. Kích hoạt: Tự động xóa các bản Cache cũ
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

// 3. Xử lý truy cập mạng & Offline
self.addEventListener('fetch', (event) => {
  const req = event.request;

  // Chỉ cache các yêu cầu GET
  if (req.method !== 'GET') return;

  // Nếu là gọi API bên ngoài (ví dụ Google Apps Script): Ưu tiên Mạng -> Mất mạng lấy Cache
  if (!req.url.startsWith(self.location.origin)) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
          return res;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  // Nếu là file giao diện nội bộ: Lấy từ Cache ngay lập tức, đồng thời âm thầm cập nhật bản mới
  event.respondWith(
    caches.match(req).then((cached) => {
      const networkFetch = fetch(req).then((res) => {
        caches.open(CACHE_NAME).then((cache) => cache.put(req, res.clone()));
        return res;
      });
      return cached || networkFetch;
    })
  );
});
