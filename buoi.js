/* buoi.js - buổi học 10 phút, 7 bước (KeHoach_LamLai_v01.md, mục A3, A6, B5; phiếu P08).
   Tiến độ nằm trong NG (khoá tagt_nghe_v1), ở dang = { id, buoc 0..6, i, tl, on }, nên tải lại vẫn tiếp đúng chỗ.
   app.js gọi BUOI.khoiTao(ctx) một lần; ctx cho: st() trạng thái nghe, luu(), ve() dựng lại màn, hom() số ngày,
   ngay() yyyy-mm-dd, xongNgay() tính chuỗi ngày, cai() cài đặt chung. */
(function () {
'use strict';

var TEN = ['Khởi động', 'Bắt âm', 'Đoán trước', 'Nghe lượt 1', 'Nghe lượt 2', 'Nghe lượt 3', 'Nói'];
var MP3_RE = /^c\d{2,3}\.mp3$/;
var C = null;
var BAI = {};                 // bai.json đã tải, theo id
var B = null;                 // phiên đang mở: { bai, loi, kq, hienNghia, noi: {...} }
var phien = 0;                // tăng mỗi lần mở/rời màn, để bỏ kết quả tải cũ

function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function laMang(x) { return Array.isArray(x); }

// ---------- tải bài ----------
function hopLe(j, id) {
  return !!j && j.id === id && laMang(j.cau) && j.cau.length > 0 && j.cau.every(function (c, k) { return c && c.n === k + 1 && MP3_RE.test(c.mp3); }) &&
    laMang(j.batAm) && !!j.doan && laMang(j.doan.chon) && !!j.yChinh && laMang(j.yChinh.chon) && !!j.luot2 && laMang(j.chot) &&
    (j.luot2.kieu !== 'xeptranh' || (laMang(j.luot2.tranh) && j.luot2.tranh.length >= 3));
}
function tai(id) {
  if (BAI[id]) return Promise.resolve(BAI[id]);
  if (!window.fetch) return Promise.reject(new Error('fetch'));
  return fetch('nghe/' + encodeURIComponent(id) + '/bai.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (j) { if (!hopLe(j, id)) throw new Error('khuon'); BAI[id] = j; return j; });
}
function cau(bai, n) { return bai && bai.cau[n - 1]; }
var ANH_RE = /^p[1-4]\.webp$/;
function anh(bai, p, moTa) {        // chưa có tranh, hoặc tên tệp lạ, thì không hiện gì
  return ANH_RE.test(p || '') ? '<img class="ng-anh" src="nghe/' + encodeURIComponent(bai.id) + '/' + p + '" alt="' + esc(moTa || '') + '" width="800" height="600">' : '';
}
// Ngày chẵn (tập số chẵn) đóng vai, ngày lẻ nhại câu; Thầy đổi được bằng nút.
function dongVai(d) { return d.tl.dv != null ? d.tl.dv === 1 : Number(B.bai.id.replace(/\D/g, '')) % 2 === 0; }

// ---------- phát tiếng: một thẻ audio dùng suốt buổi ----------
var au = null, hang = [], vi = 0, cho = null, token = 0, dangPhat = false, cuoiT = 0, gom = 0;
function may() {
  if (au) return au;
  au = new Audio(); au.preload = 'auto';
  au.addEventListener('timeupdate', function () {       // phút nghe: cộng độ chênh currentTime, bỏ bước nhảy trên 2 giây
    var d = au.currentTime - cuoiT; cuoiT = au.currentTime;
    if (d > 0 && d < 2) gom += d;
  });
  au.addEventListener('ended', function () {
    ghiPhut();
    var my = token;
    if (vi + 1 < hang.length) { vi++; cho = setTimeout(function () { if (my === token) phatMot(); }, 450); }
    else { dangPhat = false; toSang(); }
  });
  au.addEventListener('error', function () { if (dangPhat) loiTieng(); });
  return au;
}
function ghiPhut() { if (gom > 0 && C) { NG.congPhut(C.st(), C.ngay(), gom); gom = 0; C.luu(); } }
function loiTieng() {
  dangPhat = false; toSang();
  var e = document.getElementById('nb-msg');
  if (e) { e.textContent = 'Không phát được tiếng. Tập này chưa có tệp tiếng, hoặc đang mất mạng. Thầy vẫn bấm Tiếp để đi tiếp được.'; e.classList.remove('hide'); }
}
function phatMot() {
  var m = hang[vi]; if (!m) return;
  var a = may(), my = token;
  dangPhat = true; cuoiT = 0;
  a.src = window.RANH ? RANH.src(m.src) : m.src;
  a.defaultPlaybackRate = m.toc; a.playbackRate = m.toc;
  a.preservesPitch = true; a.webkitPreservesPitch = true;
  var p = a.play();
  if (p && p.catch) p.catch(function (er) { if (my === token && (!er || er.name !== 'AbortError')) loiTieng(); });
  toSang();
}
function dung() {
  token++; dangPhat = false; hang = []; vi = 0;
  if (cho) { clearTimeout(cho); cho = null; }
  if (au) { try { au.pause(); } catch (e) { /* bỏ qua */ } }
  ghiPhut(); toSang();
}
// ds: số câu của bài, hoặc 'ca' (cả tập)
function phat(bai, ds, cham) {
  dung();
  var st = C.st(), toc = cham ? NG.tocDoCham(st) : st.tocDo, goc = 'nghe/' + encodeURIComponent(bai.id) + '/';
  hang = ds.map(function (n) {
    if (n === 'ca') return { src: goc + 'ca.mp3', n: 0, toc: toc };
    var c = cau(bai, n); return c ? { src: goc + c.mp3, n: n, toc: toc } : null;
  }).filter(Boolean);
  vi = 0; phatMot();
}
function toSang() {
  var n = dangPhat && hang[vi] ? hang[vi].n : 0;
  Array.prototype.forEach.call(document.querySelectorAll('[data-cau]'), function (e) { e.classList.toggle('dang', Number(e.dataset.cau) === n); });
}

// ---------- ghi âm khi nhại ----------
function noiMoi() { return { ph: 'cho', url: '', msg: '' }; }
function boGhi() {
  if (B && B.noi) { if (B.noi.url) { try { URL.revokeObjectURL(B.noi.url); } catch (e) { /* bỏ qua */ } } B.noi = noiMoi(); }
  if (window.NOI) NOI.cancel();
}
function ghiAm() {
  if (!B || B.noi.ph === 'ghi') return;
  dung(); boGhi();
  var n = B.noi, my = phien;
  if (!window.NOI || !NOI.canRec || !C.cai().rec) { n.msg = 'Máy không ghi âm được hoặc Thầy đã tắt ghi âm. Thầy cứ nói to theo câu mẫu.'; C.ve(); return; }
  n.ph = 'ghi'; n.msg = 'Đang chờ micro…'; C.ve();
  var het = function (chu) { if (my !== phien || B.noi !== n) return; n.ph = 'cho'; n.msg = chu; C.ve(); };
  NOI.start({ rec: true, asr: false }).then(function (r) {
    if (my !== phien || B.noi !== n) { NOI.cancel(); return; }
    if (!r.rec) { NOI.cancel(); het('Không ghi âm được. Thầy cứ nói to theo câu mẫu.'); return; }
    n.msg = 'Đang ghi âm. Thầy nói theo, xong thì bấm Dừng.'; C.ve();
  }, function (er) { het(er && er.code === 'denied' ? 'Máy chưa cho dùng micro. Thầy cứ nói to theo câu mẫu.' : 'Không ghi âm được. Thầy cứ nói to theo câu mẫu.'); });
}
function dungGhi() {
  if (!B || B.noi.ph !== 'ghi') return;
  var n = B.noi, my = phien; n.ph = 'doi'; C.ve();
  NOI.stop().then(function (r) {
    if (my !== phien || B.noi !== n) return;
    n.ph = 'xong';
    if (r.blob) { try { n.url = URL.createObjectURL(r.blob); n.msg = ''; } catch (e) { n.msg = 'Không mở được bản ghi.'; } } else n.msg = 'Bản ghi bị trống.';
    C.ve();
  });
}
function ngheMinh() {
  if (!B || !B.noi.url) return;
  dung();
  var p = new Audio(B.noi.url).play(); if (p && p.catch) p.catch(function () { /* bỏ qua */ });
}

// ---------- mở, rời ----------
// Mở buổi của bài id. Bài đang dở đúng id thì tiếp; bài khác thì bắt đầu mới.
function mo(id) {
  var st = C.st(), my = ++phien;
  B = { bai: null, loi: false, kq: null, nghia: false, mau: false, noi: noiMoi(), id: id };
  tai(id).then(function (bai) {
    if (my !== phien) return;
    if (!st.dang || st.dang.id !== id) st.dang = { id: id, buoc: 0, i: 0, tl: {}, on: NG.onDenHan(st, C.hom(), 3) };
    C.luu();
    var can = (st.dang.on || []).map(function (k) { return k.split(':')[0]; });     // câu ôn có thể thuộc tập khác
    if (window.RANH) can.forEach(function (x) { if (x !== id) RANH.nap(x); });      // tiếng của câu ôn cũng phải phát từ bản đã lưu
    return Promise.all(can.map(function (x) { return tai(x).catch(function () { return null; }); })).then(function () {
      if (my !== phien) return; B.bai = bai; C.ve();
    });
  }).catch(function () { if (my === phien) { B.loi = true; C.ve(); } });
}
function roi() { if (!B) return; dung(); boGhi(); phien++; B = null; }

// ---------- chuyển bước ----------
function sangBuoc(b) {
  var d = C.st().dang; dung(); boGhi();
  d.buoc = b; d.i = 0; C.luu(); C.ve(); window.scrollTo(0, 0);
}
function cauOn() {       // các câu ôn còn tìm được nội dung
  return (C.st().dang.on || []).map(function (k) {
    var p = k.split(':'), bai = BAI[p[0]], c = cau(bai, Number(p[1]));
    return c ? { khoa: k, bai: bai, c: c } : null;
  }).filter(Boolean);
}
function themOn(n) {
  var k = B.bai.id + ':' + n, st = C.st();
  if (!(st.on[k] && st.on[k].hop === 1)) NG.themOn(st, k, C.hom());
}
function ketThuc() {
  var st = C.st(), d = st.dang, bai = B.bai;
  dung(); boGhi();
  var diem = NG.diemBai(bai, d.tl);
  NG.xongBai(st, bai.id, diem, C.ngay());
  var chinh = NG.dieuChinh(st, diem);
  C.luu();
  B.kq = { diem: diem, chuoi: C.xongNgay(), chinh: chinh };
  C.ve(); window.scrollTo(0, 0);
}

// Thứ tự phương án bắt âm: xáo theo bài và số câu, tải lại vẫn y nguyên.
function xao(a, hat) {
  var h = 2166136261, i, j, t;
  for (i = 0; i < hat.length; i++) h = Math.imul(h ^ hat.charCodeAt(i), 16777619);
  a = a.slice();
  for (i = a.length - 1; i > 0; i--) { h = Math.imul(h ^ (h >>> 13), 1274126177); j = (h >>> 0) % (i + 1); t = a[i]; a[i] = a[j]; a[j] = t; }
  return a;
}
function dapAnCua(q) { return q.kieu === 'dien' ? q.che : q.dapAn; }     // dạng điền từ: đáp án chính là từ bị che
function phuongAn(q, i) {
  if (q.kieu === 'dem') return [q.dapAn - 1, q.dapAn, q.dapAn + 1].map(String);
  return xao([dapAnCua(q)].concat(q.nhieu), B.bai.id + ':' + i);
}
function cauGoiY() {       // câu dùng cho gợi ý ở lượt 2
  var l = B.bai.luot2;
  if (l.kieu === 'giuloai' && laMang(l.cauChot)) return l.cauChot;
  if (l.kieu === 'doantiep') return [l.dungSau - 1, l.dungSau].filter(function (n) { return n > 0; });
  return B.bai.chot;
}
function day(a, b) { var r = []; for (var n = a; n <= b; n++) r.push(n); return r; }

// ---------- dựng màn ----------
function nut(a, chu, lop, them) { return '<button class="' + (lop || '') + '" data-act="' + a + '"' + (them || '') + '>' + chu + '</button>'; }
function nutNghe(ds, chu, lop) { return nut('nbphat', IC('volume') + ' ' + chu, lop, ' data-k="' + ds + '"'); }
function tiep(chu, a) { return nut(a || 'nbbuoc', chu || 'Tiếp', 'pri big ng-tiep'); }
function loiCau(c, nghia) {
  return '<div class="ng-cau" data-cau="' + c.n + '"><small>' + esc(c.vai) + '</small><p lang="en">' + esc(c.en) + '</p>' + (nghia ? '<p class="th">' + esc(c.vi) + '</p>' : '') + '</div>';
}
function luaChon(ds, a, chon, dung_) {      // sau khi trả lời: đánh dấu đúng, sai bằng cả chữ và màu
  return ds.map(function (x, k) {
    var xong = chon != null, lop = 'opt', dau = '';
    if (xong && k === dung_) { lop += ' right'; dau = '✓ '; }
    else if (xong && k === chon) { lop += dung_ == null ? ' sel' : ' wrong'; dau = dung_ == null ? '● ' : '✗ '; }
    return '<button class="' + lop + '" data-act="' + a + '" data-k="' + k + '"' + (xong ? ' disabled' : '') + '>' + dau + esc(x) + '</button>';
  }).join('');
}
function nhanXet(dung_) { return '<p class="ng-kq ' + (dung_ ? 'dung' : 'sai') + '" role="status">' + (dung_ ? '✓ Đúng rồi!' : '✗ Chưa đúng.') + '</p>'; }

function veKhoiDong(d) {
  var on = cauOn(), bai = B.bai;
  if (d.i < on.length) {
    var x = on[d.i], hien = d.tl.m === d.i + 1;
    return '<div class="card"><p>Câu ôn ' + (d.i + 1) + '/' + on.length + '. Thầy nghe lại câu từng khó.</p><div class="row">' +
      nut('nbon', IC('volume') + ' Nghe', 'pri') + '</div>' +
      (hien ? loiCau(x.c, true) + '<div class="row">' + nut('nbnho', '✗ Chưa nghe ra', '', ' data-k="0"') + nut('nbnho', '✓ Nghe ra rồi', 'pri', ' data-k="1"') + '</div>'
        : '<div class="row">' + nut('nbhien', 'Hiện câu', '') + '</div>') + '</div>';
  }
  return '<div class="card"><p><b>Bối cảnh:</b> ' + esc(bai.boiCanh) + '</p>' +
    (laMang(bai.tuMoi) && bai.tuMoi.length ? '<p><b>Từ mới:</b> ' + bai.tuMoi.map(function (t) { return '<span lang="en">' + esc(t.en) + '</span>: ' + esc(t.vi); }).join('; ') + '</p>' : '') +
    '</div>' + tiep();
}
// Che trên chữ gốc rồi mới esc: nếu esc trước thì dấu nháy (can't) thành &#39;, không che được và lộ đáp án.
function cheTu(cau_, tu) {
  var re = new RegExp('\\b' + String(tu).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i'), m = re.exec(cau_);
  return m ? esc(cau_.slice(0, m.index)) + '_____' + esc(cau_.slice(m.index + m[0].length)) : esc(cau_);
}
function veBatAm(d) {
  var ds = B.bai.batAm, i = Math.min(d.i, ds.length - 1), q = ds[i], c = cau(B.bai, q.cau);
  var tl = d.tl['ba' + i], chon = tl == null ? null : d.tl['c' + i], pa = phuongAn(q, i);
  var dap = pa.indexOf(String(dapAnCua(q)));
  var hoi = q.kieu === 'dem' ? 'Câu này có mấy từ?' : q.kieu === 'dien' ? 'Từ nào còn thiếu?' : (q.hoi || 'Thầy nghe thấy từ nào?');
  var h = '<div class="card"><p>Câu ' + (i + 1) + '/' + ds.length + '. <b>' + esc(hoi) + '</b></p><div class="row">' + nutNghe(q.cau, 'Nghe', 'pri') + nut('nbphat', IC('turtle') + ' Nghe chậm', '', ' data-k="' + q.cau + '" data-cham="1"') + '</div>';
  if (q.kieu === 'dien' && tl == null) h += '<p class="en" lang="en">' + cheTu(c.en, q.che) + '</p>';
  h += '<div class="ng-chon">' + luaChon(pa, 'nbba', chon, dap) + '</div>';
  if (tl != null) h += nhanXet(tl === 1) + loiCau(c, true);
  h += '</div>';
  if (tl != null) h += tiep(i + 1 < ds.length ? 'Câu tiếp' : 'Tiếp', i + 1 < ds.length ? 'nbcau' : 'nbbuoc');
  return h;
}
function veDoan(d) {
  var q = B.bai.doan, chon = d.tl.d == null ? null : d.tl.d;
  return '<div class="card">' + anh(B.bai, (B.bai.anh || [])[0], 'Tranh mở đầu tập') + '<p><b>' + esc(q.hoi) + '</b></p><p class="th">Đoán trước khi nghe, không tính điểm.</p><div class="ng-chon">' + luaChon(q.chon, 'nbdoan', chon, null) + '</div></div>' +
    (chon != null ? tiep('Nghe xem có đúng không') : '');
}
function veLuot1(d) {
  var q = B.bai.yChinh, chon = d.tl.y == null ? null : d.tl.cy, them = C.st().themLuot === 1;
  var h = '<div class="card"><p>Nghe trọn tập, chưa xem chữ.' + (them ? ' Hôm nay tập được phát hai lần.' : '') + '</p><div class="row">' + nut('nbca', IC('volume') + ' Nghe cả tập', 'pri') + nut('nbim', 'Dừng') + '</div>' +
    '<p><b>' + esc(q.hoi) + '</b></p><div class="ng-chon">' + luaChon(q.chon, 'nby', chon, q.dung) + '</div>';
  if (chon != null) h += nhanXet(d.tl.y === 1) + (d.tl.d != null ? '<p class="th">Lúc đoán trước Thầy chọn: “' + esc(B.bai.doan.chon[d.tl.d]) + '”.</p>' : '');
  return h + '</div>' + (chon != null ? tiep() : '');
}
function veGoiY(d, traLoi) {
  var g = d.tl.g || 0, toiDa = C.st().gocY === 0 && !traLoi ? 2 : 4, ds = cauGoiY();
  var ten = ['Nghe chậm', 'Hiện từ khoá', 'Hiện cả câu', 'Hiện nghĩa Việt'];
  var h = '<div class="card ng-goiy"><p><b>Bí thì mở gợi ý</b> <span class="th">(' + g + '/4)</span></p>';
  if (g >= 1) h += '<div class="row">' + nut('nbphat', IC('turtle') + ' Nghe chậm câu chính', '', ' data-k="' + ds.join(',') + '" data-cham="1"') + '</div>';
  if (g >= 2) h += ds.map(function (n) {
    var c = cau(B.bai, n);
    return g >= 3 ? loiCau(c, g >= 4) : '<p class="th">Câu ' + n + ', từ khoá: <b lang="en">' + esc((c.khoa || []).join(', ')) + '</b></p>';
  }).join('');
  if (g < toiDa) h += nut('nbgoiy', 'Gợi ý ' + (g + 1) + ': ' + ten[g], 'ghost');
  return h + '</div>';
}
function thuTuXao(n) {       // thứ tự bày thẻ xếp tranh, không bao giờ trùng thứ tự đúng
  var goc = day(0, n - 1), a = xao(goc, B.bai.id + ':xt');
  return a.join() === goc.join() ? a.slice(1).concat(a[0]) : a;
}
function veXepTranh(d) {
  var l = B.bai.luot2, n = l.tranh.length, chon = d.tl.xt || [], xong = d.tl.l2 != null;
  var h = '<div class="card"><p>Nghe lại, rồi chạm các tranh <b>theo thứ tự câu chuyện</b>.</p><div class="row">' + nut('nbca', IC('volume') + ' Nghe cả tập', 'pri') + nut('nbim', 'Dừng') + '</div>' +
    (l.hoi ? '<p><b>' + esc(l.hoi) + '</b></p>' : '');
  h += thuTuXao(n).map(function (k) {
    var t = l.tranh[k], v = chon.indexOf(k), dung_ = xong && v === k;
    return '<button class="ng-xt' + (v >= 0 ? ' sel' : '') + (dung_ ? ' dung' : '') + '" data-act="nbxt" data-k="' + k + '"' + (xong ? ' disabled' : '') + '>' + anh(B.bai, t.p, '') +
      '<span><b class="ng-so">' + (v >= 0 ? v + 1 : '?') + '</b> ' + esc(t.chu) + (xong ? (dung_ ? ' ✓' : ' ✗ đúng ra là số ' + (k + 1)) : '') + '</span></button>';
  }).join('');
  if (!xong) h += '<div class="row">' + nut('nbxtlai', 'Chọn lại', '', chon.length ? '' : ' disabled') + nut('nbxtchot', 'Chốt thứ tự', 'pri', chon.length === n ? '' : ' disabled') + '</div>';
  else h += nhanXet(d.tl.l2 === 1);
  return h + '</div>' + veGoiY(d, xong) + (xong ? tiep() : '');
}
function veLuot2(d) {
  var l = B.bai.luot2, h = '';
  if (l.kieu === 'xeptranh') return veXepTranh(d);
  if (l.kieu === 'giuloai') {
    var lo = d.tl.lo || [], xong = d.tl.l2 != null, con = l.the.length - lo.length;
    h = '<div class="card"><p>Nghe lại, rồi loại dần các thẻ sai cho đến khi còn một thẻ.</p><div class="row">' + nut('nbca', IC('volume') + ' Nghe cả tập', 'pri') + nut('nbim', 'Dừng') + '</div><p><b>' + esc(l.hoi) + '</b></p>';
    h += l.the.map(function (t, k) {
      var bo = lo.indexOf(k) >= 0, dau = xong ? (k === l.dung ? '✓ ' : k === d.tl.cl ? '✗ ' : '') : '';
      return '<div class="ng-the' + (bo ? ' bo' : '') + (xong && k === l.dung ? ' dung' : '') + '"><span>' + dau + esc(t.chu) + (bo ? ' <small>đã loại</small>' : '') + '</span>' +
        (xong ? '' : nut('nbloai', bo ? 'Lấy lại' : 'Loại', '', ' data-k="' + k + '" aria-label="' + (bo ? 'Lấy lại thẻ ' : 'Loại thẻ ') + esc(t.chu) + '"')) + '</div>';
    }).join('');
    if (!xong) h += nut('nbchot', con === 1 ? 'Chốt thẻ còn lại' : 'Còn ' + con + ' thẻ', 'pri big', con === 1 ? '' : ' disabled');
    else h += nhanXet(d.tl.l2 === 1) + (l.giaiThich ? '<p class="th">' + esc(l.giaiThich) + '</p>' : '');
    return h + '</div>' + veGoiY(d, xong) + (xong ? tiep() : '');
  }
  if (l.kieu === 'doantiep') {
    var chon = d.tl.l2 == null ? null : d.tl.cl;
    h = '<div class="card"><p>Đoạn nghe dừng giữa chừng. Thầy đoán câu tiếp theo.</p><div class="row">' + nutNghe(day(1, l.dungSau).join(','), 'Nghe đến chỗ dừng', 'pri') + nut('nbim', 'Dừng') + '</div>' +
      '<p><b>' + esc(l.hoi) + '</b></p><div class="ng-chon">' + luaChon(l.chon, 'nbl2', chon, l.dung) + '</div>';
    if (chon != null) h += nhanXet(d.tl.l2 === 1) + (l.giaiThich ? '<p class="th">' + esc(l.giaiThich) + '</p>' : '') +
      '<div class="row">' + nutNghe(day(l.dungSau + 1, B.bai.cau.length).join(','), 'Nghe phần còn lại') + '</div>';
    return h + '</div>' + veGoiY(d, chon != null) + (chon != null ? tiep() : '');
  }
  if (l.kieu === 'kelai') {
    var mau = d.tl.km === 1, y = d.tl.ky || [];
    h = '<div class="card"><p>Nghe lại, rồi <b>nói to một câu tiếng Việt</b> kể chuyện của tập này. Không tính điểm.</p><div class="row">' + nut('nbca', IC('volume') + ' Nghe cả tập', 'pri') + nut('nbim', 'Dừng') + '</div>' + (l.hoi ? '<p><b>' + esc(l.hoi) + '</b></p>' : '');
    if (!mau) h += nut('nbmau', 'Tôi nói xong, xem câu mẫu', 'big');
    else h += '<div class="note">' + esc(l.mau) + '</div><p class="th">Thầy tự đánh dấu ý đã nói được:</p>' + (l.y || []).map(function (t, k) {
      var co = y.indexOf(k) >= 0;
      return '<button class="opt' + (co ? ' sel' : '') + '" data-act="nby2" data-k="' + k + '" aria-pressed="' + co + '">' + (co ? '☑ ' : '☐ ') + esc(t) + '</button>';
    }).join('');
    return h + '</div>' + veGoiY(d, mau) + (mau ? tiep() : '');
  }
  return '<div class="card"><p>Dạng bài này chưa làm. Thầy nghe lại cả tập.</p><div class="row">' + nut('nbca', 'Nghe cả tập', 'pri') + '</div></div>' + tiep();
}
function veLuot3() {
  var h = '<div class="card"><p>Nghe trọn tập, nhìn chữ. Câu đang nói được tô màu. Chạm một câu để nghe lại riêng câu đó.</p><div class="row">' +
    nutNghe(day(1, B.bai.cau.length).join(','), 'Nghe cả tập', 'pri') + nut('nbim', 'Dừng') + nut('nbnghia', B.nghia ? 'Ẩn nghĩa' : 'Hiện nghĩa') + '</div>';
  h += B.bai.cau.map(function (c) { return '<button class="ng-dong" data-act="nbphat" data-k="' + c.n + '">' + loiCau(c, B.nghia) + '</button>'; }).join('');
  return h + '</div>' + tiep();
}
function ghiAmNut(n) {
  var h = '<div class="row ng-ghi">';
  h += n.ph === 'ghi' ? nut('nbdung', 'Dừng ghi', 'pri') : nut('nbghi', IC('mic') + ' ' + (n.url ? 'Ghi lại' : 'Ghi âm'), '', n.ph === 'doi' ? ' disabled' : '');
  if (n.url) h += nut('nbminh', 'Nghe giọng Thầy');
  return h + '</div>' + (n.msg ? '<p class="th" role="status">' + esc(n.msg) + '</p>' : '');
}
function nutDoiKieu(vai) { return nut('nbvai', vai ? 'Đổi sang nhại câu' : 'Đổi sang đóng vai', 'ghost ng-tiep'); }
function veVai(d) {
  var ds = B.bai.cau, i = Math.min(d.i, ds.length - 1), c = ds[i], ta = c.vai === B.bai.vaiThay;
  var h = '<div class="card"><p>Đóng vai <b>' + esc(B.bai.vaiThay) + '</b> · câu ' + (i + 1) + '/' + ds.length + '.</p>';
  if (ta) h += '<p class="ng-hoi"><b>Đến lượt Thầy.</b> Nói bằng tiếng Anh:</p><p class="ng-noi">' + esc(c.vi) + '</p>';
  else h += '<p class="ng-hoi"><b>' + esc(c.vai) + ' đang nói.</b> Thầy nghe.</p><div class="row">' + nutNghe(c.n, 'Nghe', 'pri') + '</div>';
  if (B.mau) h += loiCau(c, true) + (ta ? '<div class="row">' + nutNghe(c.n, 'Nghe câu mẫu', 'pri') + '</div>' : '');
  else h += nut('nbvx', ta ? 'Xem câu mẫu' : 'Hiện chữ', 'big');
  if (ta) h += ghiAmNut(B.noi);
  h += '</div>';
  return h + tiep(i + 1 < ds.length ? 'Câu tiếp' : 'Xong buổi học', i + 1 < ds.length ? 'nbcau' : 'nbxong') + nutDoiKieu(true);
}
function veNoi(d) {
  if (dongVai(d)) return veVai(d);
  var ds = B.bai.chot, i = Math.min(d.i, ds.length - 1), c = cau(B.bai, ds[i]), n = B.noi;
  var h = '<div class="card"><p>Nhại câu ' + (i + 1) + '/' + ds.length + '. Nghe, rồi nói theo đúng nhịp.</p>' + loiCau(c, true) +
    '<div class="row">' + nutNghe(c.n, 'Nghe', 'pri') + nut('nbphat', IC('turtle') + ' Chậm', '', ' data-k="' + c.n + '" data-cham="1"') + '</div>' + ghiAmNut(n) + '</div>';
  return h + tiep(i + 1 < ds.length ? 'Câu tiếp' : 'Xong buổi học', i + 1 < ds.length ? 'nbcau' : 'nbxong') + nutDoiKieu(false);
}
function veKetQua() {
  var k = B.kq, bai = B.bai;
  return CONFETTI() + '<div class="winhead">' + MS('cheer', 110) + '<h1>Xong ' + esc(bai.ten) + (/[?!.]$/.test(bai.ten) ? '' : '!') + '</h1></div>' +
    '<div class="card"><p>Đúng <b>' + Math.round(k.diem * 100) + '%</b> · Chuỗi <b>' + k.chuoi + '</b> ngày · <b>' + NG.tongPhut(C.st()) + '</b> phút đã nghe</p>' +
    (k.chinh === 'cham' ? '<p class="th">Hai bài liền còn khó, bài sau phát chậm hơn và nghe thêm một lượt.</p>' : '') +
    (k.chinh === 'nhanh' ? '<p class="th">Ba bài liền rất tốt, bài sau nhanh hơn một chút và ít gợi ý hơn.</p>' : '') + '</div>' +
    (bai.cauTreo ? '<div class="card"><p class="tag">Tập sau</p><p class="en">' + esc(bai.cauTreo) + '</p></div>' : '') +
    '<button class="pri big" data-go="home">Về màn hình chính</button>';
}
function ve(v) {
  var dau = '<button class="ghost ng-back" data-go="home">← Hôm nay</button>';
  if (!B || (!B.bai && !B.loi)) { v.innerHTML = dau + '<div class="card"><p>Đang mở bài…</p></div>'; return; }
  if (B.loi) { v.innerHTML = dau + '<div class="warn">Không mở được bài này. Khi có mạng, Thầy đóng app rồi mở lại.</div>'; return; }
  if (B.kq) { v.innerHTML = veKetQua(); return; }
  var st = C.st(), d = st.dang;
  if (!d || d.id !== B.bai.id) { v.innerHTML = dau + '<div class="card"><p>Bài này đã đóng. Thầy về màn Hôm nay.</p></div>'; return; }
  var h = dau + '<div class="steps" aria-hidden="true">' + TEN.map(function (t, k) { return '<i class="' + (k < d.buoc ? 'on' : k === d.buoc ? 'cur' : '') + '"></i>'; }).join('') + '</div>' +
    '<div class="tag">Bước ' + (d.buoc + 1) + '/7 · ' + TEN[d.buoc] + ' · ' + esc(B.bai.ten) + (B.bai.duyet === 'chua' ? '<span class="badge">Chưa duyệt</span>' : '') + '</div>' +
    '<div class="ng-toc"><span>Tốc độ <b>' + st.tocDo.toFixed(2).replace('.', ',') + '×</b></span>' + nut('nbtoc', '−', '', ' data-k="-1" aria-label="Chậm hơn"') + nut('nbtoc', '+', '', ' data-k="1" aria-label="Nhanh hơn"') + '</div>' +
    '<div class="warn hide" id="nb-msg" role="alert"></div>';
  h += [veKhoiDong, veBatAm, veDoan, veLuot1, veLuot2, veLuot3, veNoi][d.buoc](d);
  v.innerHTML = h; toSang();
}

// ---------- bấm nút ----------
function so(b) { return parseInt(b.dataset.k, 10); }
function bam(a, b) {
  if (!B || !B.bai || B.kq) return;
  var st = C.st(), d = st.dang, bai = B.bai; if (!d || d.id !== bai.id) return;
  var k = so(b);
  if (a === 'nbphat') { phat(bai, String(b.dataset.k).split(',').map(Number), b.dataset.cham === '1'); return; }
  if (a === 'nbca') { phat(bai, st.themLuot === 1 && d.buoc === 3 ? ['ca', 'ca'] : ['ca'], false); return; }
  if (a === 'nbim') { dung(); return; }
  if (a === 'nbtoc') { st.tocDo = NG.chinhToc(st.tocDo, k * 0.05); dung(); C.luu(); C.ve(); return; }
  if (a === 'nbbuoc') { sangBuoc(Math.min(6, d.buoc + 1)); return; }
  if (a === 'nbcau') {
    dung(); boGhi(); B.mau = false; d.i++; C.luu(); C.ve(); window.scrollTo(0, 0);
    if (d.buoc === 1 && bai.batAm[d.i]) phat(bai, [bai.batAm[d.i].cau]);
    if (d.buoc === 6 && dongVai(d) && bai.cau[d.i] && bai.cau[d.i].vai !== bai.vaiThay) phat(bai, [bai.cau[d.i].n]);
    return;
  }
  if (a === 'nbxong') { if (d.buoc === 6) ketThuc(); return; }
  if (d.buoc === 0) {
    var on = cauOn(), x = on[d.i]; if (!x) return;
    if (a === 'nbon') { phat(x.bai, [x.c.n]); return; }
    if (a === 'nbhien') d.tl.m = d.i + 1;
    else if (a === 'nbnho') { NG.traLoiOn(st, x.khoa, k === 1, C.hom()); dung(); d.i++; delete d.tl.m; C.luu(); C.ve(); if (on[d.i]) phat(on[d.i].bai, [on[d.i].c.n]); return; }
    else return;
  } else if (d.buoc === 1 && a === 'nbba') {
    var i = Math.min(d.i, bai.batAm.length - 1), q = bai.batAm[i];
    if (d.tl['ba' + i] != null) return;
    var pa = phuongAn(q, i); if (!(k >= 0 && k < pa.length)) return;
    d.tl['c' + i] = k; d.tl['ba' + i] = pa[k] === String(dapAnCua(q)) ? 1 : 0;
    if (!d.tl['ba' + i]) themOn(q.cau);
  } else if (d.buoc === 2 && a === 'nbdoan') {
    if (d.tl.d != null || !(k >= 0 && k < bai.doan.chon.length)) return; d.tl.d = k;
  } else if (d.buoc === 3 && a === 'nby') {
    if (d.tl.y != null || !(k >= 0 && k < bai.yChinh.chon.length)) return; d.tl.cy = k; d.tl.y = k === bai.yChinh.dung ? 1 : 0;
  } else if (d.buoc === 4) {
    var l = bai.luot2, lo = d.tl.lo || [];
    if (a === 'nbgoiy') {
      d.tl.g = Math.min(4, (d.tl.g || 0) + 1);
      if (d.tl.g >= 3) cauGoiY().forEach(themOn);          // phải xem cả câu: đưa vào hộp ôn
      C.luu(); C.ve();
      if (d.tl.g === 1) phat(bai, cauGoiY(), true);
      return;
    }
    if (a === 'nbloai' && d.tl.l2 == null && k >= 0 && k < l.the.length) d.tl.lo = lo.indexOf(k) >= 0 ? lo.filter(function (x) { return x !== k; }) : lo.concat(k);
    else if (a === 'nbchot' && d.tl.l2 == null && l.the.length - lo.length === 1) {
      for (var j = 0; j < l.the.length; j++) if (lo.indexOf(j) < 0) d.tl.cl = j;
      d.tl.l2 = d.tl.cl === l.dung ? 1 : 0;
    } else if (a === 'nbl2' && d.tl.l2 == null && k >= 0 && k < l.chon.length) { d.tl.cl = k; d.tl.l2 = k === l.dung ? 1 : 0; dung(); }
    else if (a === 'nbmau') d.tl.km = 1;
    else if (a === 'nby2' && k >= 0) { var y = d.tl.ky || []; d.tl.ky = y.indexOf(k) >= 0 ? y.filter(function (x) { return x !== k; }) : y.concat(k); }
    else if (a === 'nbxt' && d.tl.l2 == null && k >= 0 && k < l.tranh.length) { var xt = d.tl.xt || []; if (xt.indexOf(k) >= 0) return; d.tl.xt = xt.concat(k); }
    else if (a === 'nbxtlai' && d.tl.l2 == null) delete d.tl.xt;
    else if (a === 'nbxtchot' && d.tl.l2 == null && (d.tl.xt || []).length === l.tranh.length) { d.tl.l2 = d.tl.xt.every(function (x, v) { return x === v; }) ? 1 : 0; dung(); }
    else return;
  } else if (d.buoc === 5 && a === 'nbnghia') { B.nghia = !B.nghia; }
  else if (d.buoc === 6) {
    if (a === 'nbghi') ghiAm(); else if (a === 'nbdung') dungGhi(); else if (a === 'nbminh') ngheMinh();
    else if (a === 'nbvx') { B.mau = true; C.ve(); }
    else if (a === 'nbvai') { var vai = !dongVai(d); dung(); boGhi(); B.mau = false; d.tl.dv = vai ? 1 : 0; d.i = 0; C.luu(); C.ve(); window.scrollTo(0, 0); }
    return;
  } else return;
  C.luu(); C.ve();
}

document.addEventListener('visibilitychange', function () { if (document.hidden && C) ghiPhut(); });
window.addEventListener('pagehide', function () { if (C) ghiPhut(); });

window.BUOI = { khoiTao: function (ctx) { C = ctx; }, mo: mo, roi: roi, ve: ve, bam: bam, TEN: TEN };
})();
