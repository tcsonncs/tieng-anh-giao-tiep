/* do.js - bài đo 24 câu và màn kết quả bốn lớp (KeHoach_LamLai_v01.md, mục A8; phiếu P10).
   Phần tính điểm ở nghe.js. Bài làm dở nằm ở dangDo (khoá tagt_nghe_v1) nên tải lại vẫn tiếp đúng câu.
   Trong lúc đo không báo đúng sai, không chỉnh tốc độ: bốn đề phải đo như nhau.
   app.js gọi DO.khoiTao(ctx): st(), luu(), ve(), ngay(), cai(). */
(function () {
'use strict';

var MP3_RE = /^[cd]\d{1,2}\.mp3$/;
var LOP = [
  ['am', 'Bắt âm', 'Nhìn chữ thì hiểu, nghe thì chưa nhận ra'],
  ['tu', 'Từ', 'Số và từ nghe riêng lẻ'],
  ['cau', 'Câu', 'Hiểu trọn một câu ngắn'],
  ['y', 'Nối ý', 'Nhớ và nối các câu trong một đoạn']
];
var C = null, DE = {}, B = null, phien = 0, au = null, khoaPhat = '', mocT = 0, gom = 0;

function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function hopLe(j, id) {
  return !!j && j.id === id && Array.isArray(j.cau) && j.cau.length === 24 && Array.isArray(j.doan) &&
    j.doan.every(function (d) { return d && MP3_RE.test(d.mp3); }) &&
    j.cau.every(function (c, k) {
      return c && c.n === k + 1 && Array.isArray(c.chon) && c.chon.length === 3 && (c.doan ? j.doan.some(function (d) { return d.id === c.doan; }) : MP3_RE.test(c.mp3));
    });
}
function tai(id) {
  if (DE[id]) return Promise.resolve(DE[id]);
  if (!window.fetch) return Promise.reject(new Error('fetch'));
  return fetch('nghe/do/de_' + id.toLowerCase() + '.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (j) { if (!hopLe(j, id)) throw new Error('khuon'); DE[id] = j; return j; });
}

// ---------- tiếng ----------
function ghiPhut() { if (gom > 0 && C) { NG.congPhut(C.st(), C.ngay(), gom); gom = 0; C.luu(); } }
function may() {
  if (au) return au;
  au = new Audio(); au.preload = 'auto';
  au.addEventListener('timeupdate', function () { var d = au.currentTime - mocT; mocT = au.currentTime; if (d > 0 && d < 2) gom += d; });
  au.addEventListener('playing', function () {        // chỉ tính một lượt nghe khi tiếng đã thật sự chạy
    if (!khoaPhat || !B) return;
    var d = C.st().dangDo, k = khoaPhat; khoaPhat = '';
    if (!d) return;
    d.ng[k] = Math.min(NG.LUOT_NGHE, (d.ng[k] || 0) + 1); C.luu(); B.phat = true; C.ve();
  });
  au.addEventListener('ended', function () { ghiPhut(); if (B) { B.phat = false; C.ve(); } });
  au.addEventListener('pause', function () {         // máy tự ngắt (cuộc gọi, khoá màn hình): không kẹt ở "Đang phát…"
    if (B && B.phat && au.paused && !au.ended) { B.phat = false; ghiPhut(); C.ve(); }
  });
  au.addEventListener('error', loiTieng);
  return au;
}
function loiTieng() { if (!B) return; khoaPhat = ''; B.phat = false; B.loiTieng = true; C.ve(); }
function dung() { khoaPhat = ''; if (B) B.phat = false; if (au) { try { au.pause(); } catch (e) { /* bỏ qua */ } } ghiPhut(); }
// Câu thuộc đoạn thì dùng tiếng của đoạn (chung 2 lượt cho cả 3 câu hỏi).
function tieng(c) {
  if (!c.doan) return { khoa: 'c' + c.n, mp3: c.mp3 };
  var i = 0; while (B.de.doan[i].id !== c.doan) i++;
  return { khoa: 'd' + (i + 1), mp3: B.de.doan[i].mp3 };
}
function phat() {
  var d = C.st().dangDo, c = d && NG.cauChuaLam(B.de, d.tl); if (!c || B.phat || khoaPhat) return;
  var t = tieng(c); if ((d.ng[t.khoa] || 0) >= NG.LUOT_NGHE) return;
  var a = may(), my = phien, khoa = t.khoa;
  B.loiTieng = false; khoaPhat = khoa; mocT = 0;
  var tep = 'nghe/do/' + B.de.id.toLowerCase() + '/' + t.mp3;
  a.src = window.RANH ? RANH.src(tep) : tep;
  var p = a.play();
  if (p && p.catch) p.catch(function (er) { if (my === phien && (!er || er.name !== 'AbortError')) loiTieng(); });
}

// ---------- mở, rời ----------
function mo() {
  var st = C.st(), my = ++phien, d = st.dangDo;
  var cuoi = st['do'][st['do'].length - 1];
  B = { de: null, loi: false, phat: false, loiTieng: false, xem: d ? 'lam' : NG.conNgayDo(st, C.ngay()) > 0 ? 'kq' : 'dau' };
  var id = d ? d.de : B.xem === 'kq' ? cuoi.de : NG.deKeTiep(st);
  tai(id).then(function (de) { if (my !== phien) return; B.de = de; ketThucNeuDu(); C.ve(); })
    .catch(function () { if (my === phien) { B.loi = true; C.ve(); } });
}
function roi() { if (!B) return; dung(); phien++; B = null; }
function ketThucNeuDu() { if (NG.xongDo(C.st(), B.de, C.ngay())) { C.luu(); B.xem = 'kq'; window.scrollTo(0, 0); return true; } return false; }

// ---------- dựng màn ----------
function nut(a, chu, lop, them) { return '<button class="' + (lop || '') + '" data-act="' + a + '"' + (them || '') + '>' + chu + '</button>'; }
function banThu() { return B.de && B.de.duyet === 'chua' ? '<p class="ng-note">Đề này chưa được soát độc lập và chưa được Thầy duyệt, nên kết quả chỉ để tham khảo.</p>' : ''; }
function veDau() {
  var lan = C.st()['do'].length;
  return '<h1>Bài đo nghe</h1><div class="card"><p>24 câu, khoảng 8 phút, chia bốn lớp:</p><ul class="ng-ds">' +
    LOP.map(function (l) { return '<li><b>' + l[1] + '</b>: ' + l[2].toLowerCase() + ' (6 câu)</li>'; }).join('') + '</ul>' +
    '<p>Mỗi đoạn tiếng nghe được <b>' + NG.LUOT_NGHE + ' lần</b>. Không nghe ra thì bấm <b>Không nghe ra</b>, đừng đoán.</p>' +
    '<p class="th">Không báo đúng sai trong lúc làm. Thoát giữa chừng thì lần sau làm tiếp.</p></div>' +
    nut('bdbatdau', lan ? 'Bắt đầu đo lần ' + (lan + 1) : 'Bắt đầu đo', 'pri big') + banThu() +
    (lan ? nut('bdxemkq', 'Xem kết quả lần trước', 'ghost ng-tiep') : '');
}
function veCau(d, c) {
  var t = tieng(c), da = d.ng[t.khoa] || 0, con = NG.LUOT_NGHE - da;
  var lop = LOP.filter(function (l) { return l[0] === c.lop; })[0];
  var chu = B.phat ? 'Đang phát…' : con <= 0 ? 'Đã nghe đủ ' + NG.LUOT_NGHE + ' lần' : da ? 'Nghe lại (còn ' + con + ' lần)' : c.doan ? 'Nghe đoạn' : 'Nghe';
  var khoa = da ? '' : ' disabled';      // chưa nghe được lần nào thì chưa cho trả lời
  var h = '<div class="tag">Câu ' + c.n + '/24 · ' + lop[1] + (B.de.duyet === 'chua' ? '<span class="badge">Bản thử</span>' : '') + '</div>' +
    '<div class="ng-bar ng-do-bar" aria-hidden="true"><i style="width:' + Math.round((c.n - 1) / 24 * 100) + '%"></i></div>' +
    (B.loiTieng ? '<div class="warn" role="alert">Không phát được tiếng. Khi có mạng, Thầy bấm Nghe lại. Lượt này chưa bị tính.</div>' : '') +
    '<div class="card ng-do">' + nut('bdnghe', IC('volume') + ' ' + chu, 'pri big', B.phat || con <= 0 ? ' disabled' : '') +
    '<p class="ng-hoi"><b>' + esc(c.hoi) + '</b></p><div class="ng-chon">' +
    c.chon.map(function (x, k) { return nut('bdchon', esc(x), 'opt', ' data-n="' + c.n + '" data-k="' + k + '"' + khoa); }).join('') + '</div>' +
    nut('bdchon', 'Không nghe ra', 'ghost ng-khong', ' data-n="' + c.n + '" data-k="-1"' + khoa) + '</div>';
  return h;
}
function veHoiTu(kq, i) {
  var x = kq.sai[i];
  return '<h1>Còn một bước</h1><p class="ng-note">Đây là chỗ Thầy chưa nghe đúng, giờ nhìn chữ. Trả lời thật để app tách được “chưa biết từ” với “chưa nghe ra”.</p>' +
    '<div class="card"><div class="tag">' + (i + 1) + '/' + kq.sai.length + '</div><p class="ng-chu" lang="en">' + esc(x.en) + '</p>' +
    '<p><b>Nhìn chữ, Thầy có biết ' + (x.caCau ? 'câu này nghĩa là gì' : 'nghĩa') + ' không?</b></p>' +
    nut('bdbiet', 'Biết nghĩa', 'opt', ' data-i="' + i + '" data-k="1"') + nut('bdbiet', 'Không biết', 'opt', ' data-i="' + i + '" data-k="0"') + '</div>';
}
function nghiaCua(en) {
  var ra = '';
  B.de.cau.some(function (c) {
    (c.tu || []).some(function (t) { if (String(t.en).slice(0, 60) === en) { ra = t.vi; return true; } return false; });
    if (!ra && c.en && c.en.slice(0, 60) === en && c.nghia) ra = c.nghia;
    return !!ra;
  });
  return ra;
}
function veDanhSach(ten, ghiChu, ds) {
  if (!ds.length) return '';
  return '<div class="card"><p><b>' + ten + '</b> (' + ds.length + ')</p><p class="th">' + ghiChu + '</p><ul class="ng-ds">' +
    ds.map(function (en) { var vi = nghiaCua(en); return '<li><b lang="en">' + esc(en) + '</b>' + (vi ? ': ' + esc(vi) : '') + '</li>'; }).join('') + '</ul></div>';
}
function veKetQua() {
  var ds = C.st()['do'], r = ds[ds.length - 1], cu = ds[ds.length - 2], con = NG.conNgayDo(C.st(), C.ngay());
  if (!r) return veDau();
  var yeu = LOP.reduce(function (a, l) { return r[l[0]] < r[a[0]] ? l : a; }, LOP[0]);
  var tong = LOP.reduce(function (t, l) { return t + r[l[0]]; }, 0);
  var h = '<h1>Kết quả đo</h1><p class="ng-note">Lần ' + ds.length + (r.ngay ? ' · ' + r.ngay.split('-').reverse().join('/') : '') + ' · đề ' + r.de + ' · đúng ' + tong + '/24</p><div class="card">' +
    LOP.map(function (l) {
      var so = r[l[0]], lech = cu ? so - cu[l[0]] : 0;
      var doi = !cu ? '' : Math.abs(lech) < 2 ? 'Lần trước ' + cu[l[0]] + '/6: chưa khác rõ' : 'Lần trước ' + cu[l[0]] + '/6: ' + (lech > 0 ? '▲ tiến bộ' : '▼ giảm');
      return '<div class="ng-lop"><p><span><b>' + l[1] + '</b><small>' + l[2] + '</small></span><b>' + so + '/6</b></p>' +
        '<span class="ng-bar" aria-hidden="true"><i style="width:' + Math.round(so / 6 * 100) + '%"></i></span>' + (doi ? '<small>' + doi + '</small>' : '') + '</div>';
    }).join('') +
    (tong < 24 ? '<p class="th">Lớp cần chú ý nhất: <b>' + yeu[1] + '</b>.</p>' : '') + '</div>' +
    veDanhSach('Chưa biết từ', 'Cần học từ trước, nghe thêm chưa đủ.', r.chuaBiet) +
    veDanhSach('Biết chữ mà chưa nghe ra', 'Cần luyện tai: nghe lại, nghe chậm rồi nghe thường.', r.chuaNghe) +
    (!r.chuaBiet.length && !r.chuaNghe.length ? '<div class="card"><p>Lần này Thầy nghe đúng cả 24 câu.</p></div>' : '') +
    '<p class="ng-note">Đây là thước đo riêng của app, không phải bậc CEFR. Lệch 1 câu chưa coi là tiến bộ hay thụt lùi.' +
    (con > 0 ? ' Nên đo lại sau ' + con + ' ngày.' : ' Đã đến lúc đo lại.') + '</p>' + banThu() +
    '<button class="pri big" data-go="home">Về màn hình chính</button>' +
    nut('bddo', con > 0 ? 'Đo lại ngay (chưa đủ 4 tuần)' : 'Đo lại', 'ghost ng-tiep');
  return h;
}
function ve(v) {
  var dau = '<button class="ghost ng-back" data-go="home">← Hôm nay</button>';
  if (!B || (!B.de && !B.loi)) { v.innerHTML = dau + '<div class="card"><p>Đang mở bài đo…</p></div>'; return; }
  if (B.loi) { v.innerHTML = dau + '<div class="warn">Không mở được đề. Khi có mạng, Thầy đóng app rồi mở lại.</div>'; return; }
  var d = C.st().dangDo, h;
  if (B.xem === 'lam' && d && d.de === B.de.id) {
    var c = NG.cauChuaLam(B.de, d.tl);
    if (c) h = veCau(d, c);
    else { var kq = NG.chamDo(B.de, d.tl), i = NG.mucChuaHoi(kq.sai, d.biet); h = i >= 0 ? veHoiTu(kq, i) : veKetQua(); }
  } else h = B.xem === 'kq' ? veKetQua() : veDau();
  v.innerHTML = dau + h;
}

// ---------- bấm nút ----------
function bam(a, b) {
  if (!B || !B.de) return;
  var st = C.st();
  if (a === 'bddo') { B.xem = 'dau'; var id = NG.deKeTiep(st), my = phien; B.de = null; C.ve(); tai(id).then(function (de) { if (my !== phien) return; B.de = de; C.ve(); }).catch(function () { if (my === phien) { B.loi = true; C.ve(); } }); window.scrollTo(0, 0); return; }
  if (a === 'bdxemkq') { var cuoi = st['do'][st['do'].length - 1], m2 = phien; if (!cuoi) return; tai(cuoi.de).then(function (de) { if (m2 !== phien) return; B.de = de; B.xem = 'kq'; C.ve(); window.scrollTo(0, 0); }).catch(function () { if (m2 === phien) { B.loi = true; C.ve(); } }); return; }
  if (a === 'bdbatdau') {
    if (st.dangDo || B.de.id !== NG.deKeTiep(st)) return;
    NG.batDauDo(st); C.luu(); B.xem = 'lam'; C.ve(); window.scrollTo(0, 0); return;
  }
  var d = st.dangDo; if (!d || d.de !== B.de.id || B.xem !== 'lam') return;
  if (a === 'bdnghe') { phat(); return; }
  if (a === 'bdchon') {
    var c = NG.cauChuaLam(B.de, d.tl), k = parseInt(b.dataset.k, 10);
    if (!c || String(c.n) !== b.dataset.n || !(k >= -1 && k <= 2) || !(d.ng[tieng(c).khoa] > 0)) return;
    var truoc = tieng(c).khoa;
    d.tl[c.n] = k; C.luu(); B.loiTieng = false;
    var sau = NG.cauChuaLam(B.de, d.tl);
    if (!sau || tieng(sau).khoa !== truoc) dung();     // cùng một đoạn thì cứ để tiếng chạy tiếp
  } else if (a === 'bdbiet') {
    var i = parseInt(b.dataset.i, 10), kq = NG.chamDo(B.de, d.tl);
    if (i !== NG.mucChuaHoi(kq.sai, d.biet)) return;
    d.biet[i] = b.dataset.k === '1' ? 1 : 0; C.luu();
  } else return;
  if (!ketThucNeuDu()) { C.ve(); window.scrollTo(0, 0); } else C.ve();
}

document.addEventListener('visibilitychange', function () { if (document.hidden && C) ghiPhut(); });
window.addEventListener('pagehide', function () { if (C) ghiPhut(); });

window.DO = { khoiTao: function (ctx) { C = ctx; }, mo: mo, roi: roi, ve: ve, bam: bam };
})();
