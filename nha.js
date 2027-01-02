/* nha.js - màn "Hôm nay" có cô Vy và màn cuối tập (đợt 1). Không lưu dữ liệu riêng: đọc tiến độ qua ctx.
   app.js gọi NHA.khoiTao(ctx): st() trạng thái nghe, ml() mục lục, bai() bài hôm nay, ten(m), tuan(số), chuoi(), nghiCon(),
   phutMucTieu(), ngay(), doc(câu), ic(tên). */
(function () {
'use strict';

var MOC = [3, 7, 15, 30, 60, 100];
var VIDEO = 'nghe/vy/chao.mp4', ANH = 'nghe/vy/chao.jpg';
var C = null, blob = '', dichVi = false;

function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function anhTap(id) { return 'nghe/' + encodeURIComponent(id) + '/p1.webp'; }
function phutHomNay() { return Math.floor(C.st().phut[C.ngay()] || 0); }

function loiChao() {
  var g = new Date().getHours(), buoi = g < 11 ? 'morning' : g < 18 ? 'afternoon' : 'evening';
  var moi = !Object.keys(C.st().xong).length;
  return {
    en: 'Good ' + buoi + '! ' + (moi ? "I'm Vy. Nice to meet you." : "I'm so glad you're back."),
    vi: 'Chào Thầy! ' + (moi ? 'Em là Vy. Rất vui được gặp Thầy.' : 'Em vui vì Thầy đã quay lại.')
  };
}

// ---------- đường tuần: mỗi tập một trạm, cuối đường là rương ----------
function duongTuan(t) {
  var ds = NG.danhSach(C.ml()).filter(function (m) { return m.tuan === t.m.tuan; }), xong = C.st().xong;
  var con = ds.filter(function (m) { return !xong[m.id]; }).length;
  var tram = ds.map(function (m, i) {
    var x = xong[m.id], nay = m.id === t.m.id;
    return '<span class="vy-st' + (x ? ' x' : '') + (nay ? ' now' : '') + '">' + (nay ? i + 1 : x ? C.ic('check') : i + 1) + '</span>';
  }).join('');
  return '<div class="vy-sec"><div class="vy-row"><b>' + esc(C.tuan(t.m.tuan)) + '</b><span>' + (con ? con + ' tập nữa mở rương' : 'Rương đã mở') + '</span></div>' +
    '<div class="vy-path" aria-label="Đã học ' + (ds.length - con) + ' trên ' + ds.length + ' tập">' + tram + '<span class="vy-st gift' + (con ? '' : ' x') + '" aria-hidden="true">🎁</span></div></div>';
}

// ---------- mốc chuỗi ngày ----------
function mocChuoi() {
  var n = C.chuoi(), dich = MOC.filter(function (m) { return m > n; })[0] || n + 30;
  var ve = MOC.slice(0, 4), vt = [12, 37, 63, 88];
  var day = n >= 30 ? 100 : n < 3 ? n / 3 * 12 : n < 7 ? 12 + (n - 3) / 4 * 25 : n < 15 ? 37 + (n - 7) / 8 * 26 : 63 + (n - 15) / 15 * 25;
  return '<div class="vy-sec"><div class="vy-row"><b>Còn ' + (dich - n) + ' ngày đến mốc ' + dich + '</b><span>nghỉ tuần này: còn ' + C.nghiCon() + '</span></div>' +
    '<div class="vy-moc" aria-hidden="true"><i style="width:' + Math.round(day) + '%"></i>' +
    ve.map(function (m, i) { return '<u class="' + (n >= m ? 'got' : '') + '" style="left:' + vt[i] + '%">' + m + '</u>'; }).join('') + '</div></div>';
}

function dauTrang(nutSangToi) {
  var p = phutHomNay(), muc = C.phutMucTieu(), pc = Math.min(100, Math.round(p / muc * 100)), l = loiChao();
  return '<div class="vy-hero">' +
    '<video class="vy-video" muted playsinline preload="auto" poster="' + ANH + '" aria-label="Cô Vy chào"></video>' +
    '<div class="vy-bar"><span class="vy-chip">🔥 <b>' + C.chuoi() + '</b> ngày liền</span><span class="vy-right">' + nutSangToi +
    '<button class="vy-ring" data-act="mucphut" style="--pc:' + pc + '%" aria-label="Hôm nay ' + p + ' trên ' + muc + ' phút, bấm để đổi mục tiêu"><i>' + p + '/' + muc + '<small>phút</small></i></button></span></div>' +
    '<div class="vy-say"><div class="vy-who"><b>Vy</b><button class="vy-snd" data-act="vynoi" aria-label="Nghe cô Vy nói">' + C.ic('volume') + '</button></div>' +
    '<button class="vy-loi" data-act="vydich"><span lang="en">' + esc(l.en) + '</span>' + (dichVi ? '<em>' + esc(l.vi) + '</em>' : '<small>Chạm để xem tiếng Việt</small>') + '</button></div></div>';
}

function giua(t) {
  var chu = t.kieu === 'tiep' ? 'Học tiếp · bước ' + (C.st().dang.buoc + 1) + '/7' : t.kieu === 'on' ? 'Ôn lại · 10 phút' : 'Vào tập · 10 phút';
  var tap = C.ten(t.m);
  return '<div class="vy-ep">' + (t.m.tranh ? '<img src="' + anhTap(t.m.id) + '" alt="">' : '') + '<div><small>' + esc(tap) + ' · Room 207</small><h1>' + esc(t.m.ten) + '</h1></div></div>' +
    '<div class="vy-cta"><button class="pri" data-act="nghoc">▶ ' + chu + '</button><button class="vy-tay" data-act="ngranh">' + C.ic('headphones') + '<span>Rảnh tay</span></button></div>' +
    duongTuan(t) + mocChuoi();
}

// Gọi sau khi dựng màn: tải video thành blob (chạy được khi mất mạng, Safari không đòi tải từng đoạn).
function chayVideo() {
  var v = document.querySelector('.vy-video'); if (!v) return;
  v.muted = true;
  v.addEventListener('click', function () { v.currentTime = 0; var p = v.play(); if (p) p.catch(function () {}); });
  function phat() { v.src = blob; var p = v.play(); if (p) p.catch(function () { /* máy chặn tự phát: để ảnh */ }); }
  if (blob) { phat(); return; }
  if (!window.fetch) return;
  fetch(VIDEO).then(function (r) { if (!r.ok) throw new Error(r.status); return r.blob(); })
    .then(function (b) { if (!blob) blob = URL.createObjectURL(new Blob([b], { type: 'video/mp4' })); if (v.isConnected) phat(); })
    .catch(function () { /* còn ảnh chờ */ });
}

// ---------- cuối tập: quà, lửa chuỗi ngày, hé lộ tập sau ----------
function cuoiTap(bai, chuoi) {
  var ds = C.ml() ? NG.danhSach(C.ml()) : [], i = ds.map(function (m) { return m.id; }).indexOf(bai.id);
  var sau = ds.slice(i + 1).filter(function (m) { return !C.st().xong[m.id]; })[0];
  var dich = MOC.filter(function (m) { return m > chuoi; })[0];
  var h = '<div class="vy-lua"><b>🔥</b><strong>' + chuoi + ' ngày liền</strong><span>' +
    (MOC.indexOf(chuoi) >= 0 ? 'Thầy đã chạm mốc ' + chuoi + ' ngày!' : dich ? 'Còn ' + (dich - chuoi) + ' ngày đến mốc ' + dich : 'Giữ lửa nhé Thầy') + '</span></div>';
  if (sau) h += '<details class="vy-qua"><summary>🎁 Mở hộp quà: hé lộ tập sau</summary>' + (sau.tranh ? '<img src="' + anhTap(sau.id) + '" alt="Tranh của tập sau">' : '') +
    '<p><b>' + esc(C.ten(sau)) + ' · ' + esc(sau.ten) + '</b></p>' + (bai.cauTreo ? '<p lang="en">' + esc(bai.cauTreo) + '</p>' : '') + '</details>';
  return h + (sau ? '<button class="pri big" data-act="ditiep">Đi tiếp ▶</button>' : '') + '<button class="soft" data-go="home">Về màn Hôm nay</button>';
}

window.NHA = {
  khoiTao: function (ctx) { C = ctx; }, dauTrang: dauTrang, giua: giua, chayVideo: chayVideo, cuoiTap: cuoiTap,
  dich: function () { dichVi = !dichVi; }, loiEn: function () { return loiChao().en; }
};
})();
