/* ==========================================================================
   [逻辑 03] 主题外观引擎（主题色派生、自定义背景图压缩存储、明暗切换 applyTheme）
   内容：颜色混合与对比度计算(deriveTheme)、theme 读取/保存、阴湿模式暗黑变量覆盖与无损恢复(applyTheme)、
         背景图本地压缩编码(compressThemeImage)。
   修改方式：加预设主题色改 01-core.js 里的 THEME_PRESETS；调暗黑系配色改本文件 applyTheme 的 darkVars。
   ========================================================================== */
'use strict';

var themeSaveTimer = null;
/* ---------------------------------------------------------------------
   Theme: accent colour + optional background image
   --------------------------------------------------------------------- */
function normalizeHex(v) {
  var s = String(v || '').trim().toLowerCase();
  if (/^#[0-9a-f]{3}$/.test(s)) s = '#' + s[1] + s[1] + s[2] + s[2] + s[3] + s[3];
  return /^#[0-9a-f]{6}$/.test(s) ? s : '';
}
function hexToRgb(hex) {
  var h = normalizeHex(hex); if (!h) return null;
  return { r: parseInt(h.slice(1, 3), 16), g: parseInt(h.slice(3, 5), 16), b: parseInt(h.slice(5, 7), 16) };
}
function rgbToHex(r, g, b) {
  function c(x) { var n = Math.round(x); n = Math.max(0, Math.min(255, n)); return (n < 16 ? '0' : '') + n.toString(16); }
  return '#' + c(r) + c(g) + c(b);
}
// t 是 b 的占比：t=1 全取 b，t=0 全取 a。
function mixHex(a, b, t) {
  var A = hexToRgb(a), B = hexToRgb(b);
  return rgbToHex(A.r + (B.r - A.r) * t, A.g + (B.g - A.g) * t, A.b + (B.b - A.b) * t);
}
function relLum(hex) {
  var c = hexToRgb(hex);
  var v = [c.r, c.g, c.b].map(function (x) { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); });
  return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
}
function contrastRatio(a, b) {
  var la = relLum(a), lb = relLum(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}
function deriveTheme(accent) {
  accent = normalizeHex(accent) || DEFAULT_THEME.accent;
  var soft = mixHex(accent, '#ffffff', 0.86);
  var strongBg = mixHex(accent, '#ffffff', 0.90);
  var surface = mixHex(accent, '#ffffff', 0.945);
  var border = mixHex(accent, '#ffffff', 0.885);
  var rule = mixHex(accent, '#ffffff', 0.93);
  var control = mixHex(accent, '#ffffff', 0.79);
  var line = mixHex(accent, '#ffffff', 0.80);
  var underline = mixHex(accent, '#ffffff', 0.52);
  var selection = mixHex(accent, '#ffffff', 0.78);
  var strong = mixHex(accent, '#000000', 0.16);
  var inkStrong = mixHex(accent, '#000000', 0.35);
  var step = 0.35;
  while (contrastRatio(inkStrong, soft) < 4.6 && step < 0.86) { step += 0.07; inkStrong = mixHex(accent, '#000000', step); }
  var onAccent = contrastRatio('#ffffff', accent) >= contrastRatio('#1f201d', accent) ? '#ffffff' : '#1f201d';
  var rgb = hexToRgb(accent);
  return {
    '--accent': accent,
    '--accent-strong': strong,
    '--accent-on': onAccent,
    '--accent-ink-strong': inkStrong,
    '--accent-soft': soft,
    '--accent-line': line,
    '--accent-underline': underline,
    '--accent-ring': 'rgba(' + rgb.r + ', ' + rgb.g + ', ' + rgb.b + ', .14)',
    '--selection-bg': selection,
    '--surface': surface,
    '--surface-strong': strongBg,
    '--border': border,
    '--rule': rule,
    '--control': control,
    '--pill-teal-bg': soft,
    '--pill-teal-ink': inkStrong,
    '--pill-neutral-bg': mixHex(accent, '#ffffff', 0.93),
    '--pill-neutral-ink': inkStrong
  };
}
function hexToRgba(hex, alpha) {
  var c = hexToRgb(hex);
  if (!c) return 'rgba(255, 255, 255, ' + alpha + ')' ;
  return 'rgba(' + c.r + ', ' + c.g + ', ' + c.b + ', ' + alpha + ')' ;
}
function loadTheme() {
  var t = { accent: DEFAULT_THEME.accent, bgImage: '', bgVeil: DEFAULT_THEME.bgVeil, panelAlpha: DEFAULT_THEME.panelAlpha };
  var raw = null;
  try { raw = localStorage.getItem(THEME_KEY); } catch (e) {}
  if (!raw) return t;
  try {
    var o = JSON.parse(raw);
    if (o && typeof o === 'object') {
      var a = normalizeHex(o.accent); if (a) t.accent = a;
      if (typeof o.bgImage === 'string' && /^data:image\/(?:jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(o.bgImage)) t.bgImage = o.bgImage;
      var v = Number(o.bgVeil);
      if (isFinite(v)) t.bgVeil = Math.min(0.95, Math.max(0.25, v));
      var pa = Number(o.panelAlpha);
      if (isFinite(pa)) t.panelAlpha = Math.round(Math.min(1, Math.max(0.1, pa)) * 100) / 100;
    }
  } catch (e) {}
  return t;
}
function saveTheme() {
  try { localStorage.setItem(THEME_KEY, JSON.stringify(theme)); return true; }
  catch (e) { toast('主题保存失败：浏览器本地存储空间可能已满，可以换一张小一点的背景图'); return false; }
}
var theme = loadTheme();
function applyTheme() {
  var root = document.documentElement;
  var extraDarkKeys = [
    '--ground', '--text', '--muted', '--faint',
    '--pill-positive-bg', '--pill-positive-ink',
    '--pill-negative-bg', '--pill-negative-ink',
    '--warn-bg', '--warn-ink', '--positive', '--negative'
  ];
  var veil = Math.min(0.95, Math.max(0.25, Number(theme.bgVeil) || DEFAULT_THEME.bgVeil));
  var panelAlpha = Math.round(Math.min(1, Math.max(0.1, Number(theme.panelAlpha) || DEFAULT_THEME.panelAlpha)) * 100) / 100;
  if (yinshiMode) {
    var darkVars = {
      '--ground': '#0c0d11',
      '--text': '#eae6ef',
      '--muted': '#a19ba9',
      '--faint': '#726c7c',
      '--accent': '#c93b52',
      '--accent-strong': '#df4d65',
      '--accent-on': '#ffffff',
      '--accent-ink-strong': '#f59aa8',
      '--accent-soft': 'rgba(201, 59, 82, .17)',
      '--accent-line': 'rgba(201, 59, 82, .36)',
      '--accent-underline': 'rgba(223, 77, 101, .62)',
      '--accent-ring': 'rgba(201, 59, 82, .30)',
      '--selection-bg': 'rgba(201, 59, 82, .34)',
      '--surface': '#171720',
      '--surface-strong': '#251720',
      '--border': '#2b2836',
      '--rule': '#211f2b',
      '--control': '#3d384c',
      '--pill-teal-bg': 'rgba(201, 59, 82, .19)',
      '--pill-teal-ink': '#f6a1ae',
      '--pill-neutral-bg': '#1f1e29',
      '--pill-neutral-ink': '#cac4d3',
      '--pill-positive-bg': 'rgba(46, 160, 95, .20)',
      '--pill-positive-ink': '#7be2a7',
      '--pill-negative-bg': 'rgba(220, 62, 78, .24)',
      '--pill-negative-ink': '#ff9ba7',
      '--warn-bg': 'rgba(198, 134, 38, .20)',
      '--warn-ink': '#f5c77a',
      '--positive': '#4cc980',
      '--negative': '#f06474'
    };
    Object.keys(darkVars).forEach(function (k) { root.style.setProperty(k, darkVars[k]); });
    var dAlpha = theme.bgImage ? Math.max(0.76, panelAlpha) : 0.96;
    root.style.setProperty('--bg-veil', String(Math.max(0.68, veil)));
    root.style.setProperty('--panel-alpha', String(dAlpha));
    root.style.setProperty('--panel-bg', 'rgba(19, 19, 26, ' + dAlpha + ')');
    root.style.setProperty('--panel-soft', 'rgba(25, 24, 34, ' + dAlpha + ')');
    root.style.setProperty('--panel-strong', 'rgba(38, 22, 31, ' + dAlpha + ')');
    document.body.classList.add('yinshi-mode');
  } else {
    document.body.classList.remove('yinshi-mode');
    extraDarkKeys.forEach(function (k) { root.style.removeProperty(k); });
    var vars = deriveTheme(theme.accent);
    Object.keys(vars).forEach(function (k) { root.style.setProperty(k, vars[k]); });
    root.style.setProperty('--bg-veil', String(veil));
    root.style.setProperty('--panel-alpha', String(panelAlpha));
    root.style.setProperty('--panel-bg', 'rgba(255, 255, 255, ' + panelAlpha + ')');
    root.style.setProperty('--panel-soft', hexToRgba(vars['--surface'], panelAlpha));
    root.style.setProperty('--panel-strong', hexToRgba(vars['--surface-strong'], panelAlpha));
  }
  if (theme.bgImage) {
    root.style.setProperty('--theme-bg', 'url("' + theme.bgImage + '")');
    document.body.classList.add('has-bg');
  } else {
    root.style.removeProperty('--theme-bg');
    document.body.classList.remove('has-bg');
  }
  syncYinshiChrome();
}
function compressThemeImage(file) {
  if (!file) return;
  if (!/^image\//.test(file.type || '')) { toast('请选择图片文件'); return; }
  if (file.size > 25 * 1024 * 1024) { toast('图片太大了，请选 25 MB 以内的图片'); return; }
  var reader = new FileReader();
  reader.onload = function () {
    var img = new Image();
    img.onload = function () {
      var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
      if (!w || !h) { toast('图片读取失败，请换一张'); return; }
      var scale = Math.min(1, 1600 / w, 1000 / h);
      var cw = Math.max(1, Math.round(w * scale)), ch = Math.max(1, Math.round(h * scale));
      var canvas = document.createElement('canvas');
      canvas.width = cw; canvas.height = ch;
      var ctx = canvas.getContext('2d');
      if (!ctx) { toast('当前浏览器无法处理这张图片'); return; }
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, cw, ch);
      ctx.drawImage(img, 0, 0, cw, ch);
      var dataUrl = '';
      try { dataUrl = canvas.toDataURL('image/jpeg', 0.82); } catch (e) {}
      if (!dataUrl || dataUrl.length < 30) { toast('图片处理失败，请换一张'); return; }
      if (dataUrl.length > 1300000) {
        cw = Math.max(1, Math.round(cw * 0.78)); ch = Math.max(1, Math.round(ch * 0.78));
        canvas.width = cw; canvas.height = ch;
        ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, cw, ch);
        ctx.drawImage(img, 0, 0, cw, ch);
        dataUrl = canvas.toDataURL('image/jpeg', 0.72);
      }
      if (dataUrl.length > 1600000) { toast('图片压缩后仍然太大，请换一张小一点的图片'); return; }
      var prev = theme.bgImage;
      theme.bgImage = dataUrl;
      if (!saveTheme()) { theme.bgImage = prev; applyTheme(); return; }
      applyTheme();
      if (ui.modal && ui.modal.type === 'theme') renderModal();
      toast('背景已更新');
    };
    img.onerror = function () { toast('图片读取失败，请换一张图片'); };
    img.src = String(reader.result || '');
  };
  reader.onerror = function () { toast('读取图片失败，请重试'); };
  reader.readAsDataURL(file);
}

