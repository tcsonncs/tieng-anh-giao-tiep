/* nghe.js - phần luyện nghe (KeHoach_LamLai_v01.md, B4–B6).
   Đợt này (P07): trạng thái, làm sạch, chọn bài, hộp ôn, điểm bài, phút nghe, sao lưu.
   Màn buổi học (P08) ở buoi.js; bài đo (P10) ở do.js; rảnh tay (P09) ở ranh.js. Dữ liệu lưu riêng ở khoá tagt_nghe_v1. */
(function (goc) {
'use strict';

var KEY = 'tagt_nghe_v1';
var INTV = [1, 2, 4, 8, 16];          // hộp 1..5 hẹn lại sau bao nhiêu ngày
var ID_RE = /^[A-Za-z0-9_-]{1,40}$/;
var ON_RE = /^[A-Za-z0-9_-]{1,40}:[0-9]{1,3}$/;
var TL_RE = /^[A-Za-z0-9_]{1,12}$/;
var DATE_RE = /^\d{4}-\d\d-\d\d$/;
var CAM = ['__proto__', 'constructor', 'prototype'];
var DE = ['A', 'B', 'C', 'D'];
var LOP = ['am', 'tu', 'cau', 'y'];   // bắt âm, từ, câu, nối ý
var LUOT_NGHE = 2;                    // bài đo: mỗi đoạn tiếng nghe tối đa 2 lần, đề nào cũng như nhau
var CACH_NGAY = 28;                   // đo lại sau 4 tuần

function isObj(x) { return !!x && typeof x === 'object' && !Array.isArray(x); }
function num(x, d) { x = typeof x === 'number' ? x : (typeof x === 'string' && x.trim() !== '' ? Number(x) : NaN); return isFinite(x) ? x : d; }
function kep(x, lo, hi, d) { return Math.min(hi, Math.max(lo, num(x, d))); }
function nguyen(x, lo, hi, d) { return Math.round(kep(x, lo, hi, d)); }
function khoaTot(k, re) { return CAM.indexOf(k) < 0 && re.test(k); }
function cac(o, re) { return isObj(o) ? Object.keys(o).filter(function (k) { return khoaTot(k, re); }) : []; }
function laId(x) { return typeof x === 'string' && khoaTot(x, ID_RE); }
function laNgay(x) { return typeof x === 'string' && DATE_RE.test(x); }

function macDinh() { return { v: 1, xong: {}, dang: null, on: {}, phut: {}, 'do': [], tocDo: 0.85, gocY: 1, gan: [], themLuot: 0, dangDo: null }; }

// ---------- làm sạch mọi dữ liệu đọc từ máy hoặc tệp sao lưu ----------
function lamSach(o) {
  var s = macDinh();
  if (!isObj(o)) return s;
  cac(o.xong, ID_RE).forEach(function (id) {
    var p = o.xong[id];
    if (isObj(p)) s.xong[id] = { ngay: laNgay(p.ngay) ? p.ngay : '', diem: kep(p.diem, 0, 1, 0), lan: nguyen(p.lan, 1, 9999, 1) };
  });
  var d = o.dang;
  if (isObj(d) && laId(d.id)) {
    var tl = {};
    cac(d.tl, TL_RE).slice(0, 60).forEach(function (k) {
      var x = d.tl[k];
      if (Array.isArray(x)) tl[k] = x.slice(0, 20).map(function (y) { return kep(y, 0, 999, 0); });
      else if (num(x, null) !== null) tl[k] = kep(x, 0, 999, 0);
    });
    s.dang = { id: d.id, buoc: nguyen(d.buoc, 0, 6, 0), i: nguyen(d.i, 0, 99, 0), tl: tl };
    var on = (Array.isArray(d.on) ? d.on : []).filter(function (k) { return typeof k === 'string' && khoaTot(k, ON_RE); }).slice(0, 3);
    if (on.length) s.dang.on = on;
  }
  cac(o.on, ON_RE).slice(0, 2000).forEach(function (k) {
    var p = o.on[k];
    if (isObj(p)) s.on[k] = { hop: nguyen(p.hop, 1, 5, 1), han: nguyen(p.han, 0, 999999, 0) };
  });
  cac(o.phut, DATE_RE).forEach(function (k) { var m = kep(o.phut[k], 0, 1440, 0); if (m > 0) s.phut[k] = m; });
  if (Array.isArray(o['do'])) s['do'] = o['do'].filter(isObj).slice(-100).map(function (r) {
    function chuoiNgan(a) { return Array.isArray(a) ? a.filter(function (x) { return typeof x === 'string'; }).slice(0, 30).map(function (x) { return x.slice(0, 60); }) : []; }
    return { de: DE.indexOf(r.de) >= 0 ? r.de : 'A', ngay: laNgay(r.ngay) ? r.ngay : '',
      am: nguyen(r.am, 0, 6, 0), tu: nguyen(r.tu, 0, 6, 0), cau: nguyen(r.cau, 0, 6, 0), y: nguyen(r.y, 0, 6, 0),
      chuaBiet: chuoiNgan(r.chuaBiet), chuaNghe: chuoiNgan(r.chuaNghe) };
  });
  s.tocDo = kep(o.tocDo, 0.7, 1.1, 0.85);
  s.gocY = nguyen(o.gocY, 0, 2, 1);
  if (Array.isArray(o.gan)) s.gan = o.gan.slice(-3).map(function (x) { return kep(x, 0, 1, 0); });
  s.themLuot = nguyen(o.themLuot, 0, 1, 0);
  var dd = o.dangDo;
  if (isObj(dd) && DE.indexOf(dd.de) >= 0) {       // bài đo làm dở: tl[số câu] = lựa chọn (-1: không nghe ra), ng = số lần đã nghe, biet = đã biết nghĩa chưa
    s.dangDo = { de: dd.de, tl: {}, ng: {}, biet: {} };
    cac(dd.tl, /^([1-9]|1[0-9]|2[0-4])$/).forEach(function (k) { s.dangDo.tl[k] = nguyen(dd.tl[k], -1, 2, -1); });
    cac(dd.ng, /^[cd]([1-9]|1[0-9]|2[0-4])$/).forEach(function (k) { s.dangDo.ng[k] = nguyen(dd.ng[k], 0, LUOT_NGHE, 0); });
    cac(dd.biet, /^[0-9]{1,2}$/).slice(0, 40).forEach(function (k) { s.dangDo.biet[k] = nguyen(dd.biet[k], 0, 1, 0); });
  }
  return s;
}

// ---------- đọc, ghi ----------
// kho là localStorage (hoặc đối tượng giả khi thử). Bản hỏng được giữ lại để cứu.
function nap(kho) {
  var raw = null;
  try { raw = kho.getItem(KEY); } catch (e) { return macDinh(); }
  if (!raw) return macDinh();
  try { return lamSach(JSON.parse(raw)); }
  catch (e) {
    try { kho.setItem(KEY + '_hong', raw); } catch (e2) { /* bỏ qua */ }
    return macDinh();
  }
}
function luu(kho, st) { try { kho.setItem(KEY, JSON.stringify(st)); return true; } catch (e) { return false; } }

// ---------- mục lục ----------
function danhSach(mucLuc) {
  var a = isObj(mucLuc) && Array.isArray(mucLuc.bai) ? mucLuc.bai : [];
  var thay = {};
  return a.filter(function (m) {
    if (!isObj(m) || !laId(m.id) || (m.loai !== 'phim' && m.loai !== 'tin') || thay['#' + m.id]) return false;
    thay['#' + m.id] = 1; return true;
  });
}
function daXong(st, id) { return Object.prototype.hasOwnProperty.call(st.xong, id); }

/* Chọn bài cho "Học hôm nay". Trả về:
   { kieu: 'tiep'|'moi'|'on', id } hoặc null khi mục lục trống.
   Bài đang dở còn trong mục lục thì làm tiếp. Từ bài thứ 8, vị trí 3 và 7 trong mỗi nhóm 7 dành cho tin mới nhất chưa học. */
function chonBai(st, mucLuc) {
  var ds = danhSach(mucLuc);
  if (st.dang && ds.some(function (m) { return m.id === st.dang.id; })) return { kieu: 'tiep', id: st.dang.id };
  if (!ds.length) return null;
  var chua = ds.filter(function (m) { return !daXong(st, m.id); });
  var phim = chua.filter(function (m) { return m.loai === 'phim'; });
  var tin = chua.filter(function (m) { return m.loai === 'tin'; });
  var thu = Object.keys(st.xong).length + 1;          // bài sắp học là bài thứ mấy
  var viTri = (thu - 1) % 7 + 1;
  var choTin = thu >= 8 && (viTri === 3 || viTri === 7);
  if (choTin && tin.length) return { kieu: 'moi', id: tin[tin.length - 1].id };
  if (phim.length) return { kieu: 'moi', id: phim[0].id };
  if (tin.length) return { kieu: 'moi', id: tin[tin.length - 1].id };
  var cu = ds.slice().sort(function (a, b) { return st.xong[a.id].diem - st.xong[b.id].diem; });
  return { kieu: 'on', id: cu[0].id };
}

// ---------- câu ôn (hộp 1..5) ----------
// Câu phải mở gợi ý từ nấc 3 trở lên, hoặc bắt âm sai: đưa vào hộp 1.
function themOn(st, khoa, homNay) {
  if (!khoaTot(khoa, ON_RE)) return false;
  st.on[khoa] = { hop: 1, han: homNay + INTV[0] };
  return true;
}
function traLoiOn(st, khoa, dung, homNay) {
  if (!Object.prototype.hasOwnProperty.call(st.on, khoa)) return false;
  var p = st.on[khoa];
  p.hop = dung ? Math.min(5, p.hop + 1) : 1;
  p.han = homNay + INTV[p.hop - 1];
  return true;
}
function onDenHan(st, homNay, toiDa) {
  return Object.keys(st.on).filter(function (k) { return st.on[k].han <= homNay; })
    .sort(function (a, b) { return st.on[a].han - st.on[b].han || st.on[a].hop - st.on[b].hop || (a < b ? -1 : 1); })
    .slice(0, toiDa || 3);
}

// ---------- điểm bài ----------
// tl: ba0, ba1... (bắt âm), y (ý chính), l2 (lượt 2): 1 = đúng, 0 hoặc thiếu = chưa đúng. Đoán trước và "kể lại" không tính.
function diemBai(bai, tl) {
  tl = isObj(tl) ? tl : {};
  var khoa = [];
  (isObj(bai) && Array.isArray(bai.batAm) ? bai.batAm : []).forEach(function (q, i) { khoa.push('ba' + i); });
  if (isObj(bai) && isObj(bai.yChinh)) khoa.push('y');
  if (isObj(bai) && isObj(bai.luot2) && bai.luot2.kieu !== 'kelai') khoa.push('l2');
  if (!khoa.length) return 0;
  var dung = khoa.filter(function (k) { return tl[k] === 1; }).length;
  return Math.round(dung / khoa.length * 100) / 100;
}
function xongBai(st, id, diem, ngay) {
  if (!laId(id)) return false;
  var cu = daXong(st, id) ? st.xong[id] : null;
  st.xong[id] = { ngay: laNgay(ngay) ? ngay : '', diem: kep(diem, 0, 1, 0), lan: cu ? Math.min(9999, cu.lan + 1) : 1 };
  if (st.dang && st.dang.id === id) st.dang = null;
  return true;
}

// ---------- tự điều chỉnh (mục A6) ----------
// Dưới 50% ở hai bài liền: phát chậm hơn, thêm một lượt nghe. Từ 85% ở ba bài liền: bớt gợi ý, tăng tốc.
// Đã chỉnh thì đếm lại từ đầu, để không chỉnh dồn mỗi bài.
function dieuChinh(st, diem) {
  st.gan = st.gan.concat(kep(diem, 0, 1, 0)).slice(-3);
  if (diem >= 0.5) st.themLuot = 0;
  var hai = st.gan.slice(-2);
  if (hai.length === 2 && hai.every(function (d) { return d < 0.5; })) {
    st.tocDo = chinhToc(st.tocDo, -0.05); st.themLuot = 1; st.gocY = 1; st.gan = []; return 'cham';
  }
  if (st.gan.length === 3 && st.gan.every(function (d) { return d >= 0.85; })) {
    st.tocDo = chinhToc(st.tocDo, 0.05); st.themLuot = 0; st.gocY = 0; st.gan = []; return 'nhanh';
  }
  return '';
}
function chinhToc(v, them) { return kep(Math.round((v + them) * 100) / 100, 0.7, 1.1, 0.85); }

// ---------- tốc độ, phút nghe ----------
function tocDoCham(st) { return Math.max(0.65, Math.round(st.tocDo * 0.8 * 100) / 100); }
function congPhut(st, ngay, giay) {
  if (!laNgay(ngay) || !(giay > 0) || !isFinite(giay)) return;
  st.phut[ngay] = Math.min(1440, Math.round(((st.phut[ngay] || 0) + giay / 60) * 100) / 100);
}
function tongPhut(st) { return Math.floor(Object.keys(st.phut).reduce(function (t, k) { return t + st.phut[k]; }, 0)); }

// ---------- bài đo (mục A8, phiếu P10) ----------
function deKeTiep(st) { return DE[st['do'].length % DE.length]; }      // xoay vòng A, B, C, D
function batDauDo(st) { st.dangDo = { de: deKeTiep(st), tl: {}, ng: {}, biet: {} }; return st.dangDo; }
function traLoiDuoc(tl, n) { return Object.prototype.hasOwnProperty.call(tl, n); }
function cauChuaLam(de, tl) {
  for (var i = 0; i < de.cau.length; i++) if (!traLoiDuoc(tl, de.cau[i].n)) return de.cau[i];
  return null;
}
/* Điểm bốn lớp và các mục cần hỏi lại "có biết nghĩa không": từ của câu sai; câu đếm từ không có từ khoá thì hỏi cả câu.
   Một từ sai ở nhiều câu chỉ hỏi một lần. */
function chamDo(de, tl) {
  var ra = { am: 0, tu: 0, cau: 0, y: 0, sai: [] }, thay = {};
  de.cau.forEach(function (c) {
    if (LOP.indexOf(c.lop) < 0) return;
    if (traLoiDuoc(tl, c.n) && tl[c.n] === c.dung) { ra[c.lop]++; return; }
    var ds = Array.isArray(c.tu) && c.tu.length ? c.tu : c.en ? [{ en: c.en, vi: c.nghia || '', caCau: true }] : [];
    ds.forEach(function (t) {
      var k = '#' + String(t.en).toLowerCase();
      if (thay[k]) return;
      thay[k] = 1; ra.sai.push({ en: String(t.en), vi: String(t.vi || ''), caCau: !!t.caCau, n: c.n });
    });
  });
  return ra;
}
function mucChuaHoi(sai, biet) {
  for (var i = 0; i < sai.length; i++) if (!traLoiDuoc(biet, i)) return i;
  return -1;
}
// Đã trả lời đủ câu và đủ mục hỏi lại thì ghi một lần đo. Trả về bản ghi, chưa đủ thì null.
function xongDo(st, de, ngay) {
  var d = st.dangDo;
  if (!d || !de || d.de !== de.id || cauChuaLam(de, d.tl)) return null;
  var kq = chamDo(de, d.tl);
  if (mucChuaHoi(kq.sai, d.biet) >= 0) return null;
  var r = { de: d.de, ngay: laNgay(ngay) ? ngay : '', am: kq.am, tu: kq.tu, cau: kq.cau, y: kq.y, chuaBiet: [], chuaNghe: [] };
  kq.sai.forEach(function (x, i) { r[d.biet[i] === 1 ? 'chuaNghe' : 'chuaBiet'].push(x.en.slice(0, 60)); });
  st['do'] = st['do'].concat(r).slice(-100);
  st.dangDo = null;
  return r;
}
// Số ngày còn lại tới lần đo sau; 0 là đo được rồi (chưa đo lần nào cũng là 0).
function conNgayDo(st, homNay) {
  var cuoi = st['do'][st['do'].length - 1];
  if (!cuoi || !laNgay(cuoi.ngay) || !laNgay(homNay)) return 0;
  var qua = Math.round((Date.parse(homNay) - Date.parse(cuoi.ngay)) / 864e5);
  return Math.max(0, Math.min(CACH_NGAY, CACH_NGAY - qua));
}

// ---------- sao lưu ----------
// Tệp sao lưu = tiến độ cũ (tagt_v1) thêm mục "nghe". Tệp cũ không có mục này: giữ nguyên phần nghe đang có.
function ghepSaoLuu(cu, st) {
  var ra = {};
  Object.keys(cu).forEach(function (k) { ra[k] = cu[k]; });
  ra.nghe = st;
  return ra;
}
function tuSaoLuu(tep, dangCo) { return isObj(tep) && isObj(tep.nghe) ? lamSach(tep.nghe) : dangCo; }

var NG = { KEY: KEY, macDinh: macDinh, lamSach: lamSach, nap: nap, luu: luu, danhSach: danhSach, chonBai: chonBai,
  themOn: themOn, traLoiOn: traLoiOn, onDenHan: onDenHan, diemBai: diemBai, xongBai: xongBai,
  tocDoCham: tocDoCham, dieuChinh: dieuChinh, chinhToc: chinhToc, congPhut: congPhut, tongPhut: tongPhut, ghepSaoLuu: ghepSaoLuu, tuSaoLuu: tuSaoLuu,
  LUOT_NGHE: LUOT_NGHE, deKeTiep: deKeTiep, batDauDo: batDauDo, cauChuaLam: cauChuaLam, chamDo: chamDo, mucChuaHoi: mucChuaHoi, xongDo: xongDo, conNgayDo: conNgayDo };

if (typeof module === 'object' && module.exports) module.exports = NG;
else goc.NG = NG;
})(this);
