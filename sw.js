/* sw.js - lưu file app để chạy khi mất mạng. Đổi file nào thì TĂNG SỐ CACHE bên dưới. */
var CACHE = 'tagt-v37';
var FILES = ['./', 'index.html', 'style.css', 'nghe.css', 'app.js', 'nghe.js', 'buoi.js', 'do.js', 'ranh.js', 'tin.js', 'nha.js', 'nha.css', 'nghe/vy/chao.mp4', 'nghe/vy/nen1.mp4', 'nghe/vy/nen2.mp4', 'nghe/vy/nen3.mp4', 'nghe/vy/chao.jpg', 'nghe/muc_luc.json', 'nghe/tin/tin.json',
  'nghe/T001/bai.json', 'nghe/T002/bai.json', 'nghe/T003/bai.json', 'nghe/T004/bai.json', 'nghe/T005/bai.json', 'nghe/T006/bai.json', 'nghe/T007/bai.json',
  'nghe/T008/bai.json', 'nghe/T009/bai.json', 'nghe/T010/bai.json', 'nghe/T011/bai.json', 'nghe/T012/bai.json', 'nghe/T013/bai.json', 'nghe/T014/bai.json', 'nghe/T015/bai.json', 'nghe/T016/bai.json', 'nghe/T017/bai.json', 'nghe/T018/bai.json', 'nghe/T019/bai.json', 'nghe/T020/bai.json', 'nghe/T021/bai.json', 'nghe/T022/bai.json', 'nghe/do/de_a.json', 'nghe/do/de_b.json', 'nghe/do/de_c.json', 'nghe/do/de_d.json',
  'icons.js', 'art.js', 'noi.js', 'nhapvai.js', 'email.js',
  'data/cau_chao_lop.js', 'data/cau_giang_toan.js', 'data/cau_giao_bai.js', 'data/cau_hoi_dap.js', 'data/cau_khen_nhac.js', 'data/cau_quan_lop.js', 'data/cau_dong_nghiep.js', 'data/cau_hoi_thao.js', 'data/toan.js', 'data/toan2.js', 'data/hoithoai.js',
  'data/mau.js', 'data/doan.js', 'data/tinhhuong.js', 'data/email.js',
  'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png'];
function moiNhat(f) { return new Request(f, { cache: 'reload' }); }
// Lưu sẵn tranh của các tập đã có tranh, để mất mạng vẫn thấy. Thiếu một tấm cũng không làm hỏng việc cài.
function luuTranh(c) {
  return c.match('nghe/muc_luc.json').then(function (r) { return r.json(); }).then(function (ml) {
    var ds = [];
    ml.bai.forEach(function (m) { if (m.tranh) [1, 2, 3].forEach(function (k) { ds.push('nghe/' + m.id + '/p' + k + '.webp'); }); });
    return Promise.all(ds.map(function (f) { return c.add(moiNhat(f)).catch(function () {}); }));
  }).catch(function () {});
}
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES.map(moiNhat)).then(function () { return luuTranh(c); }); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf('tagt-v') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  var u = new URL(e.request.url);
  if (u.origin !== self.location.origin) return;
  if (/\.mp3$/.test(u.pathname)) return;      // tiếng không qua bộ đệm này: Safari đòi trả từng đoạn (206); ranh.js tự lưu vào 'tagt-nghe'
  // ưu tiên bản mới trên mạng (đổi file là thấy ngay), mất mạng thì dùng bản đã lưu
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(function (r) {
    if (r.ok) { var copy = r.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, copy); }); }
    return r;
  }).catch(function () {
    return caches.match(e.request, { ignoreSearch: true }).then(function (m) { return m || caches.match('index.html'); });
  }));
});
