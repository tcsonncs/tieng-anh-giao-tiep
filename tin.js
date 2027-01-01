/* tin.js - mục Tin thời sự: nghe tin viết lại bằng tiếng Anh dễ, 3 bậc 3–6–10 câu.
   Dữ liệu: nghe/tin/tin.json (danh sách đợt này) và nghe/tin/N###/bai.json. Không lưu gì ngoài "tin đã nghe". */
(function () {
'use strict';
var ID_RE = /^N\d{3}$/, MP3_RE = /^c\d{2}\.mp3$/, KHOA = 'tagt_tin_v1';
var C = null, DS = null, B = null, au = null, hang = [], dang = 0, cho = null, phien = 0, loi = '', caBo = false;

function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function nut(a, chu, lop, them) { return '<button class="' + (lop || '') + '" data-act="' + a + '"' + (them || '') + '>' + chu + '</button>'; }
function daNghe() { try { var j = JSON.parse(localStorage.getItem(KHOA)); return Array.isArray(j) ? j : []; } catch (e) { return []; } }
function ghiDaNghe(id) {
  var ds = daNghe().filter(function (x) { return x !== id; }).concat(id).slice(-200);
  try { localStorage.setItem(KHOA, JSON.stringify(ds)); } catch (e) { /* bỏ qua */ }
}
function taiJson(p) { return fetch(p, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }

function dung() {
  if (cho) { clearTimeout(cho); cho = null; }
  hang = []; dang = 0;
  if (au) { try { au.pause(); } catch (e) { /* bỏ qua */ } }
  toSang();
}
function toSang() {
  Array.prototype.forEach.call(document.querySelectorAll('[data-tin-cau]'), function (e) { e.classList.toggle('dang', Number(e.dataset.tinCau) === dang); });
}
function phatMot(toc) {
  var n = hang.shift();
  if (n == null) { dang = 0; toSang(); if (B && caBo) ghiDaNghe(B.id); return; }
  var c = B.bai.cau[n - 1];
  if (!c || !MP3_RE.test(c.mp3)) { phatMot(toc); return; }
  if (!au) au = new Audio();
  dang = n; toSang();
  au.onended = function () { cho = setTimeout(function () { phatMot(toc); }, 450); };
  au.onerror = function () { loiTieng(); };
  au.src = 'nghe/tin/' + B.id + '/' + c.mp3;
  au.preservesPitch = true; au.webkitPreservesPitch = true;
  au.defaultPlaybackRate = toc; au.playbackRate = toc;
  var p = au.play();
  if (p && p.catch) p.catch(function (er) { if (!er || er.name !== 'AbortError') loiTieng(); });
}
function loiTieng() { dung(); loi = 'Không phát được tiếng. Thầy bật mạng rồi bấm lại.'; C.ve(); }
function phat(ds, cham) {
  dung();
  var t = C.tocDo();
  hang = ds.slice(); caBo = ds.length > 1;   // chạm nghe một câu thì chưa tính là đã nghe tin
  phatMot(cham ? Math.max(0.65, Math.round(t * 80) / 100) : t);
}

function moDanhSach() {
  B = null; loi = '';
  var my = ++phien;
  taiJson('nghe/tin/tin.json').then(function (j) {
    if (my !== phien) return;
    DS = { ngay: String(j.ngay || ''), bai: (Array.isArray(j.bai) ? j.bai : []).filter(function (x) { return x && ID_RE.test(x.id); }) };
    C.ve();
  }).catch(function () { if (my === phien) { loi = 'Chưa tải được tin. Khi có mạng, Thầy mở lại.'; C.ve(); } });
}
function moTin(id) {
  if (!ID_RE.test(id)) return;
  dung(); loi = '';
  var my = ++phien;
  taiJson('nghe/tin/' + id + '/bai.json').then(function (j) {
    if (my !== phien || !j || !Array.isArray(j.cau) || !Array.isArray(j.bac)) return;
    B = { id: id, bai: j, bac: 0, chu: false, nghia: false, tl: null };
    C.ve(); window.scrollTo(0, 0);
  }).catch(function () { if (my === phien) { loi = 'Chưa tải được tin này.'; C.ve(); } });
}

function ve(v) {
  var h = '';
  if (loi) h += '<div class="card"><p role="alert">' + esc(loi) + '</p></div>';
  if (!B) {
    h = '<button class="ghost ng-back" data-go="home">← Hôm nay</button><h1>Tin tuần này</h1>' + h;
    if (!DS) { if (!loi) h += '<div class="card"><p>Đang tải tin…</p></div>'; v.innerHTML = h; return; }
    var roi = daNghe(), ngay = DS.ngay.split('-').reverse().join('/');
    h += '<p class="th">Cập nhật ngày ' + esc(ngay) + '. Mỗi tin nghe bản 3 câu trước.</p>' + DS.bai.map(function (x) {
      return '<button class="ng-link" data-act="timo" data-k="' + esc(x.id) + '"><b>' + esc(x.mang) + (roi.indexOf(x.id) >= 0 ? ' · ✓ đã nghe' : '') + '</b><span>' + esc(x.ten) + '</span></button>';
    }).join('');
    v.innerHTML = h; return;
  }
  var b = B.bai, ds = b.bac[B.bac] || [], q = b.yChinh;
  h = '<button class="ghost ng-back" data-act="tids">← Các tin</button><h1>' + esc(b.ten) + '</h1><p class="th">' + esc(b.boiCanh) + '</p>' + h;
  h += '<div class="card"><div class="row">' + [3, 6, 10].map(function (n, k) { return nut('tibac', n + ' câu', B.bac === k ? 'pri' : '', ' data-k="' + k + '" aria-pressed="' + (B.bac === k) + '"'); }).join('') + '</div>' +
    '<div class="row">' + nut('tinghe', C.ic('volume') + ' Nghe', 'pri') + nut('ticham', C.ic('turtle') + ' Nghe chậm') + nut('tiim', 'Dừng') + '</div>' +
    '<div class="row">' + nut('tichu', B.chu ? 'Ẩn chữ' : 'Hiện chữ') + nut('tinghia', B.nghia ? 'Ẩn nghĩa' : 'Hiện nghĩa') + '</div>' +
    ds.map(function (n, i) {
      var c = b.cau[n - 1];
      return '<button class="ng-dong" data-act="ticau" data-k="' + n + '" data-tin-cau="' + n + '"><p>' +
        (B.chu ? '<span lang="en">' + esc(c.en) + '</span>' : 'Câu ' + (i + 1) + ' (chạm để nghe)') +
        (B.nghia ? '<br><small>' + esc(c.vi) + '</small>' : '') + '</p></button>';
    }).join('') + '</div>';
  if (q) {
    h += '<div class="card"><p><b>' + esc(q.hoi) + '</b></p><div class="list ng-chon">' + q.chon.map(function (t, k) {
      var dau = B.tl == null ? '' : k === q.dung ? ' ✓' : k === B.tl ? ' ✗' : '';
      return nut('titl', esc(t) + dau, 'item', ' data-k="' + k + '"' + (B.tl != null ? ' disabled' : ''));
    }).join('') + '</div>' + (B.tl != null ? '<p class="ng-kq ' + (B.tl === q.dung ? 'dung' : 'sai') + '" role="status">' + (B.tl === q.dung ? '✓ Đúng rồi!' : '✗ Chưa đúng.') + '</p>' : '') + '</div>';
  }
  if (B.chu && Array.isArray(b.tuMoi) && b.tuMoi.length) {
    h += '<div class="card"><p class="tag">Từ mới</p>' + b.tuMoi.map(function (t) { return '<p><b lang="en">' + esc(t.en) + '</b>: ' + esc(t.vi) + '</p>'; }).join('') + '</div>';
  }
  h += '<div class="card"><p class="tag">Nguồn</p>' + (b.nguon || []).map(function (n) {
    return /^https:\/\//.test(n.url) ? '<p><a href="' + esc(n.url) + '" target="_blank" rel="noopener">' + esc(n.ten) + '</a> · ' + esc(n.ngay) + '</p>' : '';
  }).join('') + '</div>';
  v.innerHTML = h;
  toSang();
}

function bam(a, el) {
  var k = el.dataset.k;
  if (a === 'timo') { moTin(k); return; }
  if (a === 'tids') { dung(); phien++; B = null; loi = ''; C.ve(); return; }
  if (!B) return;
  loi = '';
  if (a === 'tinghe' || a === 'ticham') { phat(B.bai.bac[B.bac], a === 'ticham'); return; }
  if (a === 'ticau') { phat([Number(k)]); return; }
  if (a === 'tiim') { dung(); return; }
  if (a === 'tibac') { dung(); B.bac = Math.max(0, Math.min(2, Number(k))); }
  else if (a === 'tichu') B.chu = !B.chu;
  else if (a === 'tinghia') B.nghia = !B.nghia;
  else if (a === 'titl' && B.tl == null) B.tl = Number(k);
  C.ve();
}

window.TIN = {
  gan: function (c) { C = c; },
  mo: moDanhSach,
  roi: function () { dung(); phien++; B = null; },
  ve: ve,
  bam: bam
};
}());
