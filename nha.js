/* nha.js - màn "Hôm nay" có cô Vy và màn cuối tập (đợt 1). Không lưu dữ liệu riêng: đọc tiến độ qua ctx.
   app.js gọi NHA.khoiTao(ctx): st() trạng thái nghe, ml() mục lục, bai() bài hôm nay, ten(m), tuan(số), chuoi(), nghiCon(),
   phutMucTieu(), ngay(), doc(câu), ic(tên). */
(function () {
'use strict';

var MOC = [3, 7, 15, 30, 60, 100];
// chao.mp4: cô Vy nói, có tiếng. nen.mp4: không tiếng, lặp mãi để cô luôn cử động.
var VIDEO = 'nghe/vy/chao.mp4', NEN = 'nghe/vy/nen.mp4', ANH = 'nghe/vy/chao.jpg';
var C = null, dichVi = false, vNen = null, vNoi = null, daChao = false;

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
    '<div class="vy-bar"><span class="vy-chip">🔥 <b>' + C.chuoi() + '</b> ngày liền</span><span class="vy-right">' + nutSangToi +
    '<button class="vy-ring" data-act="mucphut" style="--pc:' + pc + '%" aria-label="Hôm nay ' + p + ' trên ' + muc + ' phút, bấm để đổi mục tiêu"><i>' + p + '/' + muc + '<small>phút</small></i></button></span></div>' +
    '<div class="vy-say"><div class="vy-who"><b>Vy</b><button class="vy-snd" data-act="vynoi" aria-label="Nghe cô Vy nói">' + C.ic('volume') + '</button></div>' +
    '<button class="vy-loi" data-act="vydich"><span lang="en">' + esc(l.en) + '</span>' + (dichVi ? '<em>' + esc(l.vi) + '</em>' : '<small>Chạm để xem tiếng Việt</small>') + '</button></div>' +
    (daChao ? '' : '<button class="vy-nghe" data-act="vynoi">🔊 Nghe cô Vy chào</button>') + '</div>';
}

function giua(t) {
  var chu = t.kieu === 'tiep' ? 'Học tiếp · bước ' + (C.st().dang.buoc + 1) + '/7' : t.kieu === 'on' ? 'Ôn lại · 10 phút' : 'Vào tập · 10 phút';
  var tap = C.ten(t.m);
  return '<div class="vy-ep">' + (t.m.tranh ? '<img src="' + anhTap(t.m.id) + '" alt="">' : '') + '<div><small>' + esc(tap) + ' · Room 207</small><h1>' + esc(t.m.ten) + '</h1></div></div>' +
    '<div class="vy-cta"><button class="pri" data-act="nghoc">▶ ' + chu + '</button><button class="vy-tay" data-act="ngranh">' + C.ic('headphones') + '<span>Rảnh tay</span></button></div>' +
    duongTuan(t) + mocChuoi();
}

// ---------- video cô Vy ----------
// Hai thẻ video giữ nguyên suốt phiên, mỗi lần dựng lại màn thì gắn vào: lời chào không bị cắt, hình không nháy.
function chay(v) { var p = v.play(); return p || Promise.resolve(); }
function nap(v, tep) {
  v.src = tep;   // chạy ngay cả khi chưa tải xong blob
  if (!window.fetch) return;
  fetch(tep).then(function (r) { if (!r.ok) throw new Error(r.status); return r.blob(); }).then(function (b) {
    if (!v.paused && v === vNoi) return;   // đang nói thì không đổi nguồn
    v.src = URL.createObjectURL(new Blob([b], { type: 'video/mp4' }));
    if (v === vNen && v.isConnected && vNoi.paused) chay(v).catch(function () {});
  }).catch(function () { /* giữ nguồn thẳng */ });
}
function taoVideo(lop, nhan) {
  var v = document.createElement('video');
  v.className = 'vy-video ' + lop; v.setAttribute('playsinline', ''); v.preload = 'auto'; v.poster = ANH; v.setAttribute('aria-label', nhan);
  v.addEventListener('click', noi);
  return v;
}
function veNen() {   // nói xong hoặc bị ngắt: quay về vòng cử động, khung đầu khớp khung cuối lời chào
  if (!vNoi) return;
  vNoi.classList.remove('on');
  try { vNen.currentTime = 0; } catch (e) {}
  chay(vNen).catch(function () {});
}
function noi() {
  if (!vNoi) return;
  vNoi.muted = false;
  try { vNoi.currentTime = 0; } catch (e) {}
  chay(vNoi).then(function () {
    daChao = true; vNoi.classList.add('on'); vNen.pause();
    var n = document.querySelector('.vy-nghe'); if (n) n.remove();
  }).catch(function () { /* máy chặn tự phát tiếng: chờ Thầy chạm nút */ });
}
function chayVideo() {
  var h = document.querySelector('.vy-hero'); if (!h) return;
  var moi = !vNen;
  if (moi) {
    vNen = taoVideo('vy-nen', 'Cô Vy'); vNen.muted = true; vNen.loop = true; vNen.setAttribute('muted', '');
    vNoi = taoVideo('vy-noi', 'Cô Vy chào');
    vNoi.addEventListener('ended', veNen);
    vNoi.addEventListener('pause', function () { if (vNoi.classList.contains('on') && !vNoi.ended && vNoi.isConnected) veNen(); });
    nap(vNen, NEN); nap(vNoi, VIDEO);
  }
  h.insertBefore(vNoi, h.firstChild); h.insertBefore(vNen, vNoi);
  if (vNoi.paused) { vNoi.classList.remove('on'); chay(vNen).catch(function () {}); }
  if (moi) noi();
}
// iPhone tạm dừng video khi chuyển app hoặc tiết kiệm pin: mở lại hay chạm vào màn hình thì cho chạy tiếp.
function danhThuc() { if (!document.hidden && vNen && vNen.isConnected && vNen.paused && vNoi.paused) chay(vNen).catch(function () {}); }
document.addEventListener('visibilitychange', danhThuc);
window.addEventListener('pageshow', danhThuc);
document.addEventListener('touchend', danhThuc, { passive: true });
document.addEventListener('click', danhThuc);

// Đổi dòng tiếng Việt tại chỗ, không dựng lại màn.
function dich() {
  dichVi = !dichVi;
  var b = document.querySelector('.vy-loi'); if (!b) return;
  var l = loiChao();
  b.innerHTML = '<span lang="en">' + esc(l.en) + '</span>' + (dichVi ? '<em>' + esc(l.vi) + '</em>' : '<small>Chạm để xem tiếng Việt</small>');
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
  dich: dich, noi: noi
};
})();
