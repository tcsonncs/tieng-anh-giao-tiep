/* ranh.js - màn Nghe rảnh tay và kho tiếng tải sẵn (KeHoach_LamLai_v01.md, mục 4 và B6; phiếu P09).
   Rảnh tay dùng một thẻ audio và một tệp ranh.mp3 duy nhất, để còn chạy khi khoá màn hình.
   Tiếng lưu trong cache 'tagt-nghe' (khoá kèm mã băm ở tieng.json), phát ra từ blob để tránh lỗi 206 của Safari.
   app.js gọi RANH.khoiTao(ctx): st(), luu(), ve(), ngay(), xongNgay(), ds() (mã các bài theo thứ tự). */
(function () {
'use strict';

var KHO = 'tagt-nghe', LRU = 'tagt_tieng_lru', GIU = 10, DU_NGAY = 480;
var ID_RE = /^[A-Za-z0-9_-]{1,40}$/, MP3_RE = /^[A-Za-z0-9_]{1,20}\.mp3$/;
var C = null, B = null, au = null, phien = 0, MAP = {}, MAMAP = {}, dangTai = {}, mocT = 0, gom = 0, biAn = false;

function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function thuMuc(id) { return 'nghe/' + encodeURIComponent(id) + '/'; }
function thuMucDe(id) { return 'nghe/do/' + String(id).toLowerCase() + '/'; }

// ---------- kho tiếng ----------
function moKho() { return window.caches ? caches.open(KHO).catch(function () { return null; }) : Promise.resolve(null); }
function tuyetDoi(p) { return new URL(p, location.href).href; }
// Cùng bản tiếng thì giữ nguyên địa chỉ blob: thẻ audio có thể đang phát chính địa chỉ đó (ví dụ bấm Tải sẵn khi đang nghe).
function datMap(path, blob, ma) {
  if (MAP[path] && MAMAP[path] === ma) return;
  if (MAP[path]) URL.revokeObjectURL(MAP[path]);
  MAP[path] = URL.createObjectURL(blob); MAMAP[path] = ma;
}
// Danh sách {ten, ma} của một thư mục tiếng: ưu tiên tieng.json; mất mạng thì lấy theo những gì đã lưu.
function danhSachTep(tm, kho) {
  return fetch(tm + 'tieng.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (j) {
      var ds = Object.keys(j).filter(function (k) { return MP3_RE.test(k); }).map(function (k) { return { ten: k, ma: String(j[k]) }; });
      if (!ds.length) throw new Error('rong');
      return ds;
    }).catch(function (er) {
      if (!kho) throw er;
      return kho.keys().then(function (ks) {
        var dau = tuyetDoi(tm), ds = [];
        ks.forEach(function (q) {
          var u = new URL(q.url);
          if (q.url.indexOf(dau) === 0) ds.push({ ten: u.pathname.split('/').pop(), ma: u.searchParams.get('v') || '' });
        });
        if (!ds.length) throw er;
        return ds;
      });
    });
}
function layMot(tm, t, kho) {
  var path = tm + t.ten, khoa = tuyetDoi(path + '?v=' + encodeURIComponent(t.ma));
  function taiMang() {
    return fetch(path, { cache: 'no-cache' }).then(function (r) {
      if (r.status !== 200) throw new Error(r.status);
      return r.blob().then(function (b) {
        if (!kho) return b;
        // bỏ bản cũ của cùng tệp (lời đã sửa) rồi mới ghi bản mới; bộ nhớ đầy thì vẫn phát được lần này
        return kho.delete(tuyetDoi(path), { ignoreSearch: true })
          .then(function () { return kho.put(khoa, new Response(b, { headers: { 'Content-Type': 'audio/mpeg' } })); })
          .catch(function () { /* bỏ qua */ }).then(function () { return b; });
      });
    });
  }
  return (kho ? kho.match(khoa) : Promise.resolve(null)).then(function (m) { return m ? m.blob() : taiMang(); })
    .then(function (b) { datMap(path, b, t.ma); });
}
function ghiGanDay(tm, kho) {
  if (!kho || tm.indexOf('nghe/do/') === 0) return Promise.resolve();
  var ds = [];
  try { ds = JSON.parse(localStorage.getItem(LRU)) || []; } catch (e) { ds = []; }
  ds = (Array.isArray(ds) ? ds : []).filter(function (x) { return typeof x === 'string' && x !== tm; }).concat(tm);
  var bo = ds.splice(0, Math.max(0, ds.length - GIU));
  try { localStorage.setItem(LRU, JSON.stringify(ds)); } catch (e2) { /* bỏ qua */ }
  if (!bo.length) return Promise.resolve();
  return kho.keys().then(function (ks) {
    return Promise.all(ks.filter(function (q) { return bo.some(function (x) { return q.url.indexOf(tuyetDoi(x)) === 0; }); })
      .map(function (q) { return kho.delete(q); }));
  });
}
// Tải (hoặc lấy từ kho) mọi tệp tiếng của một thư mục.
function napThuMuc(tm) {
  if (dangTai[tm]) return dangTai[tm];
  if (!window.fetch || !window.URL) return Promise.reject(new Error('fetch'));
  var p = moKho().then(function (kho) {
    return danhSachTep(tm, kho).then(function (ds) {
      return ds.reduce(function (truoc, t) { return truoc.then(function () { return layMot(tm, t, kho); }); }, Promise.resolve())
        .then(function () { return ghiGanDay(tm, kho); });
    });
  });
  dangTai[tm] = p;
  p.then(function () { delete dangTai[tm]; }, function () { delete dangTai[tm]; });
  return p;
}
function nap(id) { if (ID_RE.test(id)) napThuMuc(thuMuc(id)).catch(function () { /* buổi học vẫn phát thẳng từ mạng */ }); }
function napDe(id) { if (/^[A-D]$/.test(id)) napThuMuc(thuMucDe(id)).catch(function () { /* như trên */ }); }
function src(path) { return MAP[path] || path; }

// ---------- màn rảnh tay ----------
function ghiPhut() { if (gom > 0 && C) { NG.congPhut(C.st(), C.ngay(), gom); gom = 0; C.luu(); } }
function phutGiay(s) { s = Math.max(0, Math.round(s || 0)); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
function capNhat() {
  var e = document.getElementById('ra-gio');
  if (e && au) e.textContent = phutGiay(au.currentTime) + (isFinite(au.duration) ? ' / ' + phutGiay(au.duration) : '');
}
// Cộng phần đã phát. Khi màn hình khoá, máy báo thưa nên cho phép bước nhảy dài, tối đa bằng cả tệp.
function dem() {
  var t = au.currentTime, d = t - mocT, dai = au.duration; mocT = t;
  if (d < 0 && au.loop && isFinite(dai)) d += dai;
  var toiDa = (biAn || document.hidden) && isFinite(dai) ? dai : 2;
  if (d > 0 && d <= toiDa && B) {
    gom += d; B.giay += d;
    if (!B.tinh && B.giay >= DU_NGAY) { B.tinh = true; ghiPhut(); C.xongNgay(); }
  }
  if (!document.hidden) biAn = false;
}
function may() {
  if (au) return au;
  au = new Audio(); au.preload = 'auto';
  au.addEventListener('timeupdate', function () { if (!B) return; dem(); capNhat(); });
  au.addEventListener('play', function () { if (B) { B.phat = true; C.ve(); } });
  au.addEventListener('pause', function () { ghiPhut(); if (B) { B.phat = false; C.ve(); } });
  au.addEventListener('loadedmetadata', capNhat);
  au.addEventListener('error', function () { if (B && B.xem === 'san') { B.xem = 'loi'; C.ve(); } });
  document.addEventListener('visibilitychange', function () { if (document.hidden) biAn = true; else if (B) C.ve(); });
  return au;
}
function tenPhien(m) {
  if (!('mediaSession' in navigator) || !window.MediaMetadata) return;
  navigator.mediaSession.metadata = new MediaMetadata({ title: m.ten, artist: 'Room 207 · nghe rảnh tay' });
}
function phatTam() {
  if (!B || B.xem !== 'san') return;
  var a = may();
  if (!a.paused) { a.pause(); return; }
  if (a.ended) a.currentTime = 0;
  mocT = a.currentTime;
  var p = a.play();
  if (p && p.catch) p.catch(function (er) { if (B && (!er || er.name !== 'AbortError')) { B.xem = 'loi'; C.ve(); } });
}
function mo(m) {
  var my = ++phien;
  B = { m: m, xem: 'tai', phat: false, lap: false, giay: 0, tinh: false, sanTai: '' };
  napThuMuc(thuMuc(m.id)).then(function () {
    if (my !== phien) return;
    var u = MAP[thuMuc(m.id) + 'ranh.mp3'];
    if (!u) throw new Error('thieu');
    var a = may(); a.src = u; a.loop = B.lap; mocT = 0;
    B.xem = 'san'; tenPhien(m); C.ve();
  }).catch(function () { if (my === phien) { B.xem = 'loi'; C.ve(); } });
}
function roi() {
  if (!B) return;
  phien++; B = null;
  if (au) { try { au.pause(); } catch (e) { /* bỏ qua */ } }
  ghiPhut();
}
// Tranh của bài đi qua sw.js nên chỉ cần gọi một lần là được lưu cho lúc mất mạng.
function taiAnh(tm) {
  return function (j) {
    return Promise.all((j && Array.isArray(j.anh) ? j.anh : []).filter(function (p) { return /^p[1-4]\.webp$/.test(p); }).map(function (p) { return fetch(tm + p); }));
  };
}
function tai7() {
  if (!B || B.sanTai === 'dang') return;
  var ds = C.ds(), i = Math.max(0, ds.indexOf(B.m.id));
  var bai = ds.slice(i).concat(ds.slice(0, i)).slice(0, 7);
  var viec = bai.map(function (id) { return { tm: thuMuc(id), json: thuMuc(id) + 'bai.json' }; })
    .concat(['a', 'b', 'c', 'd'].map(function (d) { return { tm: thuMucDe(d), json: 'nghe/do/de_' + d + '.json' }; }));
  var my = phien, xong = 0, hong = 0;
  function bao() { if (my === phien) { B.sanTai = 'dang'; B.tien = xong + '/' + viec.length; C.ve(); } }
  bao();
  viec.reduce(function (truoc, v) {
    return truoc.then(function () {
      return fetch(v.json).then(function (r) { return r.json(); }).then(taiAnh(v.tm)).catch(function () { /* thiếu tranh vẫn nghe được */ }).then(function () { return napThuMuc(v.tm); }).catch(function () { hong++; }).then(function () { xong++; bao(); });
    });
  }, Promise.resolve()).then(function () {
    if (my !== phien) return;
    B.sanTai = hong ? 'Còn ' + hong + ' mục chưa tải được. Thầy thử lại khi mạng tốt hơn.' : 'Đã tải xong ' + bai.length + ' bài và 4 đề đo.';
    C.ve();
  });
}
function ve(v) {
  var h = '<button class="ghost ng-back" data-go="home">← Hôm nay</button>';
  if (!B) { v.innerHTML = h; return; }
  h += '<h1>Nghe rảnh tay</h1><div class="ng-cover"><b>' + esc(B.m.ten) + '</b><span>Room 207</span></div>';
  if (B.xem === 'tai') h += '<div class="card"><p>Đang tải tiếng của bài…</p></div>';
  else if (B.xem === 'loi') h += '<div class="warn">Không phát được. Bài này chưa tải sẵn trong máy và đang không có mạng.</div><button class="pri big" data-act="ralai">Thử lại</button>';
  else {
    h += '<button class="pri big" data-act="raphat">' + (B.phat ? 'Tạm dừng' : 'Phát') + '</button>' +
      '<p class="ng-note" id="ra-gio" aria-live="off"></p>' +
      '<button class="soft" data-act="ralap" aria-pressed="' + B.lap + '">Lặp lại: ' + (B.lap ? 'đang bật' : 'đang tắt') + '</button>' +
      '<p class="ng-note">Tắt lặp thì hết bài tự dừng. Lái xe: bấm phát trước khi đi, không chạm máy trên đường. Nếu khoá máy mà tiếng tắt, Thầy mở app bằng Safari.</p>';
  }
  h += '<button class="ng-link" data-act="ratai"' + (B.sanTai === 'dang' ? ' disabled' : '') + '><b>' + (B.sanTai === 'dang' ? 'Đang tải ' + esc(B.tien) + '…' : 'Tải sẵn 7 bài') + '</b><span>' +
    esc(B.sanTai && B.sanTai !== 'dang' ? B.sanTai : 'Để nghe khi không có mạng, khoảng 20 MB') + '</span></button>';
  v.innerHTML = h;
  capNhat();
}
var lanBam = {};
function bam(a) {
  var gio = Date.now();
  if (lanBam[a] && gio - lanBam[a] < 500) return;      // chạm đúp: không vừa phát đã tạm dừng
  lanBam[a] = gio;
  if (a === 'raphat') phatTam();
  else if (a === 'ralap' && B) { B.lap = !B.lap; if (au) au.loop = B.lap; C.ve(); }
  else if (a === 'ralai' && B) { mo(B.m); C.ve(); }
  else if (a === 'ratai') tai7();
}

// App bị đóng hẳn khi đang chạy nền thì vẫn giữ được số phút đã nghe tới lúc khoá máy.
document.addEventListener('visibilitychange', function () { if (document.hidden) ghiPhut(); });
window.addEventListener('pagehide', ghiPhut);

window.RANH = { khoiTao: function (ctx) { C = ctx; }, mo: mo, roi: roi, ve: ve, bam: bam, nap: nap, napDe: napDe, src: src };
})();
