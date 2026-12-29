/* ==========================================================================
   刻题 · 多科目刷题与背知识
   Vanilla JS SPA · 数据在 assets/data/ 下，按科目分开
   ========================================================================== */
(function () {
  'use strict';

  var APP_VERSION = '1.9.0';
  var BUILTIN_COURSES = [];
  var CUSTOM_COURSES = [];
  var CURRENT_COURSE = null;
  var DATA = null;
  var BASE_QUESTIONS = [];
  var BASE_CATS = [];
  var CUSTOM_STORE_KEY = 'keti_custom_questions_v1';
  var CUSTOM_QUESTIONS = [];
  var IMPORTED_CAT_ID = 'imported';
  var QUESTIONS = [];
  var QMAP = new Map();
  var CATS = [];
  var CATMAP = new Map();
  var META = {};
  var TOTAL = 0;
  var KNOW_DATA = { meta: { total: 0 }, categories: [], cards: [] };
  var KCARDS = [];
  var KMAP = new Map();
  var KCATS = [];
  var KCATMAP = new Map();
  var KTOTAL = 0;
  var COURSE_STORE_KEY = 'keti_courses_v1';
  var ACTIVE_COURSE_KEY = 'keti_active_course_v1';
  var DEFAULT_COURSE_ID = 'ai';
  var BACKUP_TYPE = 'keti-learning-backup';
  var BACKUP_VERSION = 2;
  var TYPE = {
    single: { label: '单选题', short: '单选' },
    multi: { label: '多选题', short: '多选' },
    judge: { label: '判断题', short: '判断' },
    fill: { label: '填空题', short: '填空' },
    short: { label: '计算 / 主观题', short: '主观' }
  };
  var OPTION_LETTERS = 'ABCDEF';
  function optionLetter(i) { return OPTION_LETTERS.charAt(i) || String(i + 1); }
  var LEVELS = { 1: '基础', 2: '进阶', 3: '挑战' };
  var BANK_LEVEL_KEYS = ['all', '1', '2', '3'];
  var UNIT_SIZES = [5, 10, 15, 20];
  var STORE_KEY = 'keti_progress_v1';
  var THEME_KEY = 'keti_theme_v1';
  var AI_URL = 'https://chat.deepseek.com/';
  var AI_API_URL = 'https://api.deepseek.com/chat/completions';
  var AI_API_MODEL = 'deepseek-chat';
  var AI_KEY_STORE = 'keti_ai_key_v1';
  var AI_WINDOW_NAME = 'keti_deepseek_popup';
  function aiSystemPrompt() {
    var name = CURRENT_COURSE ? CURRENT_COURSE.name : '本科课程';
    return '你是“刻题”学习网站里的答疑助手，服务对象是复习《' + name + '》的本科生。回答用中文，先给结论再解释，概念准确、例子简短；不确定时说明以课程教材和真题为准。';
  }
  var THEME_PRESETS = [
    { name: '墨绿', color: '#1b6e66' },
    { name: '黛蓝', color: '#2f5d8a' },
    { name: '紫藤', color: '#6b4f93' },
    { name: '朱砂', color: '#ae4434' },
    { name: '赭石', color: '#8a5a2b' },
    { name: '石墨', color: '#3d4440' }
  ];
  var DEFAULT_THEME = { accent: '#1b6e66', bgImage: '', bgVeil: 0.72, panelAlpha: 0.6 };
  var theme = loadTheme();
  var themeSaveTimer = null;
  var BANK_PAGE_SIZE = 20;
  var WRONG_PAGE_SIZE = 15;

  /* ---------------------------------------------------------------------
     Icons (one outline set, 1.7px stroke)
     --------------------------------------------------------------------- */
  var ICON_PATHS = {
    learn: '<path d="M12 6.6C9.8 5 6.8 4.5 3.5 5.2v13c3.3-.7 6.3-.2 8.5 1.4 2.2-1.6 5.2-2.1 8.5-1.4v-13c-3.3-.7-6.3-.2-8.5 1.4z"/><path d="M12 6.6v13"/>',
    home: '<path d="M3.5 10.7 12 3.8l8.5 6.9"/><path d="M5.7 9.4V20h12.6V9.4"/><path d="M9.7 20v-5.8h4.6V20"/>',
    bank: '<rect x="4" y="4" width="16" height="16" rx="2.5"/><path d="M8 9h8M8 13h8M8 17h5"/>',
    wrong: '<path d="M6.5 3.8h11v16.4L12 16.8l-5.5 3.4z"/><path d="M9.5 8.6h5M9.5 12h3.2"/>',
    stats: '<path d="M4.5 20V11M10 20V4.5M15.5 20v-6.4M21 20H3"/>',
    search: '<circle cx="10.8" cy="10.8" r="6.3"/><path d="m15.5 15.5 4.2 4.2"/>',
    star: '<path d="M12 3.7 14.6 9l5.9.6-4.4 3.9 1.3 5.8L12 16.5 6.6 19.3l1.3-5.8L3.5 9.6 9.4 9z"/>',
    check: '<path d="M5 12.5 9.5 17 19 7.5"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    play: '<path d="M8 5.4v13.2L19 12z" fill="currentColor" stroke="none"/>',
    download: '<path d="M12 4v11M7.5 10.8 12 15.3l4.5-4.5M5 19.5h14"/>',
    upload: '<path d="M12 15.5v-11M7.5 8.7 12 4.2l4.5 4.5M5 19.5h14"/>',
    trash: '<path d="M4.5 7h15M9.5 7V4.3h5V7M6.8 7l.8 12.2h8.8L17.2 7M10 10.8v5M14 10.8v5"/>',
    chevron: '<path d="m9 5.5 6.5 6.5L9 18.5"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    refresh: '<path d="M20 11.2A8 8 0 0 0 5.6 6.7L4 8.3M4 4.2v4.1h4.1M4 12.8a8 8 0 0 0 14.4 4.5L20 15.7M20 19.8v-4.1h-4.1"/>',
    switch: '<path d="M4 8h13M13.6 4.5 17.1 8l-3.5 3.5M20 16H7M10.4 12.5 6.9 16l3.5 3.5"/>',
    arrowLeft: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    note: '<path d="M5 4.5h9.5l4.5 4.5v10.5H5z"/><path d="M14.5 4.5V9H19M8.2 12.4h7.6M8.2 15.9h5.3"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    ai: '<path d="M11 4l1.5 4.1 4.1 1.5-4.1 1.5L11 15.2 9.5 11.1 5.4 9.6l4.1-1.5z"/><path d="M18 14.6l.8 2.1 2.1.8-2.1.8-.8 2.1-.8-2.1-2.1-.8 2.1-.8z"/>',
    theme: '<path d="M12 3.6a8.4 8.4 0 1 0 0 16.8c1.25 0 2.2-.92 2.2-2.1 0-.58-.26-1.04-.26-1.55 0-1 .82-1.78 1.82-1.78h1.35a3.2 3.2 0 0 0 3.2-3.2c0-4.45-3.7-8.17-8.31-8.17z"/><circle cx="7.9" cy="11.6" r="1" fill="currentColor" stroke="none"/><circle cx="10.5" cy="8" r="1" fill="currentColor" stroke="none"/><circle cx="14.7" cy="8.1" r="1" fill="currentColor" stroke="none"/>'
  };
  function svg(name, cls) {
    return '<svg' + (cls ? ' class="' + cls + '"' : '') + ' viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICON_PATHS[name] || '') + '</svg>';
  }
  var INLINE_ASSETS = null;
  function assetUrl(p) {
    if (!p || typeof p !== 'string') return '';
    if (INLINE_ASSETS === null) {
      var el = document.getElementById('keti-inline-assets');
      if (el) {
        try { INLINE_ASSETS = JSON.parse(el.textContent || '{}'); } catch (e) { INLINE_ASSETS = {}; }
      } else {
        INLINE_ASSETS = window.__KETI_INLINE_ASSETS__ || {};
      }
    }
    return Object.prototype.hasOwnProperty.call(INLINE_ASSETS, p) ? INLINE_ASSETS[p] : p;
  }
  var MARK_SMALL = '<span class="brand-mark" aria-hidden="true"><img src="' + assetUrl('assets/icon.png') + '" width="28" height="28" alt=""></span>';

  /* ---------------------------------------------------------------------
     Utilities
     --------------------------------------------------------------------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function dayKey(d) {
    d = d ? new Date(d) : new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function fmtDateCN(d) {
    d = d || new Date();
    return (d.getMonth() + 1) + '月' + d.getDate() + '日 周' + '日一二三四五六'[d.getDay()];
  }
  function fmtDuration(sec) {
    sec = Math.max(0, Math.round(sec || 0));
    if (sec < 60) return sec + ' 秒';
    var m = Math.floor(sec / 60), s = sec % 60;
    return s ? m + ' 分 ' + s + ' 秒' : m + ' 分钟';
  }
  function fmtRelative(ts) {
    if (!ts) return '—';
    var d = new Date(ts), now = new Date();
    var diff = Math.max(0, Date.now() - ts);
    if (diff < 60 * 1000) return '刚刚';
    if (diff < 60 * 60 * 1000) return Math.floor(diff / 60000) + ' 分钟前';
    var today = dayKey(now), k = dayKey(d);
    if (k === today) return '今天 ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
    var y = new Date(now); y.setDate(y.getDate() - 1);
    if (k === dayKey(y)) return '昨天 ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
    if (d.getFullYear() === now.getFullYear()) return (d.getMonth() + 1) + '月' + d.getDate() + '日';
    return d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日';
  }
  function pctText(x) { return Math.round(x * 100) + '%'; }
  function stemSummary(q) { return String(q.stem || '').replace(/\s+/g, ' ').trim(); }
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function range(n) { var a = []; for (var i = 0; i < n; i++) a.push(i); return a; }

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
  function applyTheme() {
    var vars = deriveTheme(theme.accent), root = document.documentElement;
    Object.keys(vars).forEach(function (k) { root.style.setProperty(k, vars[k]); });
    var veil = Math.min(0.95, Math.max(0.25, Number(theme.bgVeil) || DEFAULT_THEME.bgVeil));
    root.style.setProperty('--bg-veil', String(veil));
    var panelAlpha = Math.round(Math.min(1, Math.max(0.1, Number(theme.panelAlpha) || DEFAULT_THEME.panelAlpha)) * 100) / 100;
    root.style.setProperty('--panel-alpha', String(panelAlpha));
    root.style.setProperty('--panel-bg', 'rgba(255, 255, 255, ' + panelAlpha + ')');
    root.style.setProperty('--panel-soft', hexToRgba(vars['--surface'], panelAlpha));
    root.style.setProperty('--panel-strong', hexToRgba(vars['--surface-strong'], panelAlpha));
    if (theme.bgImage) {
      root.style.setProperty('--theme-bg', 'url("' + theme.bgImage + '")');
      document.body.classList.add('has-bg');
    } else {
      root.style.removeProperty('--theme-bg');
      document.body.classList.remove('has-bg');
    }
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

  /* ---------------------------------------------------------------------
     Imported questions (stored separately from built-in bank)
     --------------------------------------------------------------------- */
  function cleanImportStem(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function parseJudgeAnswer(raw) {
    if (typeof raw === 'number') {
      if (raw === 0) return 0;
      if (raw === 1) return 1;
      throw new Error('judge 题的 answer 请写 "正确"/"错误" 或 true/false；如果要写下标，只能写 0（正确）或 1（错误）');
    }
    var t = String(raw == null ? '' : raw).trim().toLowerCase();
    if (['正确', '对', 'true', 't', '√', 'yes', '是'].indexOf(t) >= 0) return 0;
    if (['错误', '错', 'false', 'f', '×', 'x', 'no', '否'].indexOf(t) >= 0) return 1;
    throw new Error('judge 题的 answer 需要是 "正确"/"错误" 或 true/false');
  }
  function normalizeImportedQuestion(raw, index, forStore) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('题目必须是 JSON 对象');
    var type = String(raw.type || '').trim().toLowerCase();
    if (!TYPE[type]) throw new Error('type 必须是 single、multi、judge、fill、short 之一');
    var stem = typeof raw.stem === 'string' ? raw.stem.trim() : '';
    if (!stem) throw new Error('缺少题干 stem');
    if (stem.length > 4000) throw new Error('题干太长（上限 4000 字）');
    var q = {
      id: '', type: type, category: IMPORTED_CAT_ID, topic: '', stem: stem,
      level: (Number(raw.level) === 2 || Number(raw.level) === 3) ? Number(raw.level) : 1,
      explain: typeof raw.explain === 'string' ? raw.explain.trim().slice(0, 20000) : '',
      sources: [{ code: 'IMP', label: '外部导入', no: '' }]
    };
    q.topic = typeof raw.topic === 'string' && raw.topic.trim() ? raw.topic.trim().slice(0, 80) : '导入题目';
    if (typeof raw.image === 'string' && raw.image.trim()) q.image = raw.image.trim().slice(0, 2000);
    if (type === 'single' || type === 'multi') {
      if (!Array.isArray(raw.options) || raw.options.length < 2 || raw.options.length > 6) throw new Error(type + ' 题的 options 需要 2 到 6 个选项');
      var optImgs = [];
      if (raw.optionImages != null) {
        if (!Array.isArray(raw.optionImages)) throw new Error('optionImages 需要和 options 等长的数组');
        if (raw.optionImages.length > raw.options.length) throw new Error('optionImages 不能比 options 更长');
        raw.optionImages.forEach(function (s) { optImgs.push(typeof s === 'string' ? s.trim().slice(0, 2000) : ''); });
        while (optImgs.length < raw.options.length) optImgs.push('');
      }
      var opts = raw.options.map(function (o, i) {
        var text = typeof o === 'string' ? o.trim() : '';
        if (!text && !optImgs[i]) throw new Error('第 ' + (i + 1) + ' 个选项既没有文字也没有图片');
        return text.slice(0, 500);
      });
      var idx = -1, ans = raw.answer;
      if (type === 'single') {
        if (typeof ans === 'number' && Number.isInteger(ans)) idx = ans;
        else if (typeof ans === 'string') {
          var at = ans.trim();
          if (/^[A-Fa-f]$/.test(at)) idx = at.toUpperCase().charCodeAt(0) - 65;
          else if (/^[0-9]+$/.test(at)) idx = parseInt(at, 10);
          else idx = opts.indexOf(at);
        }
        if (idx < 0 || idx >= opts.length) throw new Error('single 题的 answer 需要是选项字母（如 "B"），且不能超出选项范围');
        q.options = opts; q.answer = idx; q.answerText = opts[idx];
      } else {
        var list = Array.isArray(ans) ? ans.slice() : [ans];
        if (typeof ans === 'string') {
          var mt = ans.trim();
          if (/^[A-Fa-f]{2,6}$/.test(mt)) list = mt.split('');
          else if (/[,\s，;；|]/.test(mt)) list = mt.split(/[,\s，;；|]+/).filter(Boolean);
        }
        var picks = [];
        list.forEach(function (item) {
          var ii = -1;
          if (typeof item === 'number' && Number.isInteger(item)) ii = item;
          else if (typeof item === 'string') {
            var s = item.trim();
            if (/^[A-Fa-f]$/.test(s)) ii = s.toUpperCase().charCodeAt(0) - 65;
            else if (/^[0-9]+$/.test(s)) ii = parseInt(s, 10);
            else ii = opts.indexOf(s);
          }
          if (ii < 0 || ii >= opts.length) throw new Error('multi 题的 answer 需要是 2 到 6 个选项下标、字母（如 "AC" 或 ["A","C"]）或选项文字');
          if (picks.indexOf(ii) < 0) picks.push(ii);
        });
        if (!picks.length) throw new Error('multi 题的 answer 至少要选一个选项');
        picks.sort(function (a, b) { return a - b; });
        q.options = opts; q.answer = picks; q.answerText = picks.map(function (i) { return optionLetter(i) + '. ' + opts[i]; }).join('；');
      }
      if (optImgs.some(function (s) { return !!s; })) q.optionImages = optImgs;
    } else if (type === 'judge') {
      var ji = parseJudgeAnswer(raw.answer);
      q.options = ['正确', '错误']; q.answer = ji; q.answerText = q.options[ji];
    } else if (type === 'fill') {
      var list = Array.isArray(raw.answer) ? raw.answer : [raw.answer];
      list = list.filter(function (a) { return typeof a === 'string' && a.trim(); }).map(function (a) { return a.trim(); });
      if (!list.length) throw new Error('fill 题的 answer 需要是非空字符串，或非空字符串数组');
      var extra = [];
      if (raw.accept != null) {
        var acc = Array.isArray(raw.accept) ? raw.accept : [raw.accept];
        acc.forEach(function (a) { if (typeof a === 'string' && a.trim()) extra.push(a.trim()); });
      }
      var accept = [];
      list.concat(extra).forEach(function (a) { if (accept.indexOf(a) < 0) accept.push(a); });
      q.answer = list[0]; q.answerText = list[0]; q.accept = accept;
    } else if (type === 'short') {
      var ref = typeof raw.reference === 'string' ? raw.reference.trim() : (typeof raw.answer === 'string' ? raw.answer.trim() : '');
      if (!ref) throw new Error('short 题的 reference 需要是非空参考答案');
      if (ref.length > 10000) throw new Error('short 题的参考答案太长（上限 10000 字）');
      q.reference = ref; q.answerText = '';
    }
    var explicit = '';
    if (raw.id != null && String(raw.id).trim() !== '') {
      var idText = String(raw.id).trim().replace(/[^A-Za-z0-9_-]/g, '');
      if (!idText) throw new Error('id 只能包含字母、数字、下划线和连字符');
      explicit = /^imp-/.test(idText) ? idText : 'imp-' + idText;
      if (explicit.length > 60) throw new Error('id 太长（上限 60 个字符）');
      q.id = explicit;
    } else if (forStore) {
      throw new Error('导入题目缺少 id');
    } else {
      q.id = 'imp-' + Date.now().toString(36) + '-' + (index + 1).toString(36) + '-' + Math.random().toString(36).slice(2, 6);
    }
    return { q: q, explicitId: explicit };
  }
  function loadCustomQuestionsStore() {
    CUSTOM_QUESTIONS = [];
    try {
      var raw = localStorage.getItem(CUSTOM_STORE_KEY);
      if (!raw) return;
      var arr = JSON.parse(raw);
      if (!Array.isArray(arr)) return;
      var baseIds = new Set(BASE_QUESTIONS.map(function (q) { return q.id; }));
      var seen = new Set();
      arr.forEach(function (item, i) {
        try {
          var res = normalizeImportedQuestion(item, i, true);
          if (baseIds.has(res.q.id) || seen.has(res.q.id)) return;
          seen.add(res.q.id); CUSTOM_QUESTIONS.push(res.q);
        } catch (e) { console.warn('忽略失效的导入题目：' + e.message); }
      });
    } catch (e) { CUSTOM_QUESTIONS = []; }
  }
  function persistCustomQuestions() {
    try { localStorage.setItem(CUSTOM_STORE_KEY, JSON.stringify(CUSTOM_QUESTIONS)); return true; }
    catch (e) { return false; }
  }
  function rebuildQuestionIndex() {
    QUESTIONS = BASE_QUESTIONS.concat(CUSTOM_QUESTIONS);
    QMAP = new Map(QUESTIONS.map(function (q) { return [q.id, q]; }));
    var byCat = {};
    QUESTIONS.forEach(function (q) {
      var c = byCat[q.category] || (byCat[q.category] = { single: 0, multi: 0, judge: 0, fill: 0, short: 0, total: 0 });
      c[q.type] = (c[q.type] || 0) + 1; c.total += 1;
    });
    CATS = BASE_CATS.map(function (c) {
      var cc = byCat[c.id] || {};
      return Object.assign({}, c, {
        count: cc.total || 0,
        counts: { single: cc.single || 0, multi: cc.multi || 0, judge: cc.judge || 0, fill: cc.fill || 0, short: cc.short || 0 }
      });
    });
    if (CUSTOM_QUESTIONS.length) {
      var ic = byCat[IMPORTED_CAT_ID] || {};
      CATS.push({
        id: IMPORTED_CAT_ID, order: 99, name: '导入题目', short: '导入', desc: '自己从外部导入的题目，保存在当前浏览器里。',
        count: ic.total || 0,
        counts: { single: ic.single || 0, multi: ic.multi || 0, judge: ic.judge || 0, fill: ic.fill || 0, short: ic.short || 0 }
      });
    }
    CATMAP = new Map(CATS.map(function (c) { return [c.id, c]; }));
    TOTAL = QUESTIONS.length;
    var sv = document.querySelector('.sidebar-version');
    if (sv) sv.textContent = '题库 ' + APP_VERSION + ' · ' + KTOTAL + ' 条知识点 · ' + TOTAL + ' 题';
  }
  function defaultQuizMeta(name) {
    return {
      title: '刻题 · ' + name + ' 刷题题库', course: name, version: '0.1', generatedAt: '', total: 0,
      counts: {}, withExplain: 0, bySource: {}, sources: [], referenceDocs: [], revisions: [],
      dedupe: { rawTotal: 0, finalTotal: 0, removed: 0 }
    };
  }
  function defaultKnowledgeMeta(name) {
    return { title: '刻题 · 背知识清单（' + name + '）', version: '0.1', generatedAt: '', total: 0, byCategory: {}, note: '' };
  }
  function normalizeQuizData(raw, name) {
    raw = raw && typeof raw === 'object' ? raw : {};
    var meta = Object.assign(defaultQuizMeta(name), raw.meta && typeof raw.meta === 'object' ? raw.meta : {});
    meta.bySource = meta.bySource && typeof meta.bySource === 'object' && !Array.isArray(meta.bySource) ? meta.bySource : {};
    meta.sources = Array.isArray(meta.sources) ? meta.sources : [];
    meta.referenceDocs = Array.isArray(meta.referenceDocs) ? meta.referenceDocs : [];
    meta.revisions = Array.isArray(meta.revisions) ? meta.revisions : [];
    meta.dedupe = Object.assign({ rawTotal: 0, finalTotal: 0, removed: 0 }, meta.dedupe && typeof meta.dedupe === 'object' ? meta.dedupe : {});
    var questions = Array.isArray(raw.questions) ? raw.questions.filter(function (q) { return q && typeof q === 'object' && q.id && q.type; }).map(function (q) { return Object.assign({}, q); }) : [];
    var categories = Array.isArray(raw.categories) ? raw.categories.filter(function (c) { return c && typeof c === 'object' && c.id; }).map(function (c) { return Object.assign({}, c); }) : [];
    var catIds = new Set(categories.map(function (c) { return c.id; }));
    var maxOrder = categories.reduce(function (m, c) { return Math.max(m, Number(c.order) || 0); }, 0);
    questions.forEach(function (q) {
      q.category = String(q.category || 'general').trim() || 'general';
      if (!catIds.has(q.category)) {
        catIds.add(q.category);
        categories.push({ id: q.category, order: ++maxOrder, name: '未分类', short: '其他', desc: '', count: 0 });
      }
    });
    meta.total = questions.length;
    return { meta: meta, categories: categories, questions: questions };
  }
  function normalizeKnowledgeData(raw, name) {
    raw = raw && typeof raw === 'object' ? raw : {};
    var meta = Object.assign(defaultKnowledgeMeta(name), raw.meta && typeof raw.meta === 'object' ? raw.meta : {});
    var cards = Array.isArray(raw.cards) ? raw.cards.filter(function (c) { return c && typeof c === 'object' && c.id && c.title && Array.isArray(c.points); }).map(function (c) {
      var out = Object.assign({}, c);
      out.category = String(c.category || 'general').trim() || 'general';
      out.title = String(c.title);
      out.topic = String(c.topic == null ? '' : c.topic);
      out.points = c.points.map(function (p) { return String(p); });
      if (out.tip != null) out.tip = String(out.tip);
      return out;
    }) : [];
    var categories = Array.isArray(raw.categories) ? raw.categories.filter(function (c) { return c && typeof c === 'object' && c.id; }).map(function (c) { return Object.assign({}, c, { id: String(c.id) }); }) : [];
    meta.total = cards.length;
    return { meta: meta, categories: categories, cards: cards };
  }
  function normalizeCourseDefinition(raw, builtin, fallbackId) {
    if (!raw || typeof raw !== 'object') return null;
    var name = String(raw.name || (raw.questions && raw.questions.meta && raw.questions.meta.course) || '').trim();
    if (!name) return null;
    var id = String(raw.id || fallbackId || '').trim();
    if (!/^[A-Za-z0-9_-]{1,64}$/.test(id)) return null;
    return {
      id: id, name: name.slice(0, 60), short: String(raw.short || name.slice(0, 6)).trim().slice(0, 12),
      builtin: !!builtin, createdAt: Number(raw.createdAt) || Date.now(),
      questions: normalizeQuizData(raw.questions, name), knowledge: normalizeKnowledgeData(raw.knowledge, name)
    };
  }
  function newCourseId() {
    return 'custom-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }
  function loadBuiltinCourses() {
    var raw = Array.isArray(window.KETI_COURSES) ? window.KETI_COURSES : [];
    if (!raw.length && window.QUIZ_DATA) {
      raw = [{
        id: 'ai', name: (window.QUIZ_DATA.meta && window.QUIZ_DATA.meta.course) || '默认科目',
        questions: window.QUIZ_DATA, knowledge: window.KNOWLEDGE_DATA || null
      }];
    }
    var out = [], seen = new Set();
    raw.forEach(function (item) {
      var c = normalizeCourseDefinition(item, true);
      if (!c || seen.has(c.id)) return;
      seen.add(c.id); out.push(c);
    });
    return out;
  }
  function loadCustomCourses() {
    CUSTOM_COURSES = [];
    try {
      var raw = localStorage.getItem(COURSE_STORE_KEY);
      if (!raw) return;
      var arr = JSON.parse(raw);
      if (!Array.isArray(arr)) return;
      var used = new Set(BUILTIN_COURSES.map(function (c) { return c.id; }));
      arr.forEach(function (item) {
        if (!item || typeof item !== 'object') return;
        var id = item.id && /^[A-Za-z0-9_-]{1,64}$/.test(String(item.id)) ? String(item.id) : newCourseId();
        if (used.has(id)) return;
        var c = normalizeCourseDefinition(item, false, id);
        if (!c) return;
        used.add(c.id); CUSTOM_COURSES.push(c);
      });
    } catch (e) { CUSTOM_COURSES = []; }
  }
  function persistCustomCourses() {
    try { localStorage.setItem(COURSE_STORE_KEY, JSON.stringify(CUSTOM_COURSES)); return true; }
    catch (e) { return false; }
  }
  function allCourses() { return BUILTIN_COURSES.concat(CUSTOM_COURSES); }
  function courseById(id) {
    var list = allCourses();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function progressKeyFor(courseId) {
    return courseId === DEFAULT_COURSE_ID ? STORE_KEY : 'keti_progress_v2_' + courseId;
  }
  function customQuestionKeyFor(courseId) {
    return courseId === DEFAULT_COURSE_ID ? 'keti_custom_questions_v1' : 'keti_custom_questions_v2_' + courseId;
  }
  function applyCourse(course) {
    CURRENT_COURSE = course;
    DATA = course.questions;
    BASE_QUESTIONS = course.questions.questions.slice();
    BASE_CATS = course.questions.categories.map(function (c) {
      return Object.assign({}, c, { counts: Object.assign({}, c.counts || {}) });
    });
    META = course.questions.meta;
    KNOW_DATA = course.knowledge;
    KCARDS = Array.isArray(KNOW_DATA.cards) ? KNOW_DATA.cards : [];
    KMAP = new Map(KCARDS.map(function (c) { return [c.id, c]; }));
    KTOTAL = KCARDS.length;
    var kcRaw = Array.isArray(KNOW_DATA.categories) ? KNOW_DATA.categories : [];
    var kcCount = {}, kcSeen = new Set(), kcMax = 0;
    KCARDS.forEach(function (c) { kcCount[c.category] = (kcCount[c.category] || 0) + 1; });
    KCATS = kcRaw.filter(function (c) { return c && c.id && !kcSeen.has(c.id); }).map(function (c) {
      kcSeen.add(c.id); kcMax = Math.max(kcMax, Number(c.order) || 0);
      return Object.assign({}, c, { order: Number(c.order) || 0, count: kcCount[c.id] || 0 });
    });
    var quizCatNames = {};
    BASE_CATS.forEach(function (c) { quizCatNames[c.id] = c.name; });
    KCARDS.forEach(function (c) {
      if (kcSeen.has(c.category)) return;
      kcSeen.add(c.category);
      var longName = quizCatNames[c.category] || c.category;
      KCATS.push({ id: c.category, order: ++kcMax, name: longName, short: longName.length <= 4 ? longName : longName.slice(0, 4), desc: '', count: kcCount[c.category] || 0 });
    });
    KCATMAP = new Map(KCATS.map(function (c) { return [c.id, c]; }));
    CUSTOM_STORE_KEY = customQuestionKeyFor(course.id);
    loadCustomQuestionsStore();
    rebuildQuestionIndex();
  }
  function bootstrapCourses() {
    BUILTIN_COURSES = loadBuiltinCourses();
    loadCustomCourses();
    var activeId = '';
    try { activeId = String(localStorage.getItem(ACTIVE_COURSE_KEY) || ''); } catch (e) {}
    var course = courseById(activeId) || courseById(DEFAULT_COURSE_ID) || allCourses()[0];
    if (!course) { CURRENT_COURSE = null; return false; }
    applyCourse(course);
    try { localStorage.setItem(ACTIVE_COURSE_KEY, course.id); } catch (e) {}
    return true;
  }
  function refreshCourseChrome() {
    if (!CURRENT_COURSE) return;
    document.title = '刻题 · ' + CURRENT_COURSE.name;
    var meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute('content', '刻题：' + CURRENT_COURSE.name + ' 题库与词刻式滚动刷题。背知识、滚动强化、结课复习，让每一道题滚到不会忘。');
    $all('#course-switcher-name, .mobile-sheet .course-switcher-name').forEach(function (el) { el.textContent = CURRENT_COURSE.name; });
    var sv = document.querySelector('.sidebar-version');
    if (sv) sv.textContent = '题库 ' + APP_VERSION + ' · ' + KTOTAL + ' 条知识点 · ' + TOTAL + ' 题';
  }
  function resetCourseUi() {
    ui.bank = { search: '', cat: 'all', type: 'all', level: 'all', status: 'all', shuffle: false, page: 1 };
    ui.wrong = { tab: 'pending', page: 1 };
    ui.importDraft = { text: '', fileName: '', result: null };
    ui.courseDraft = { name: '', text: '', fileName: '', error: '' };
    lastSummary = null; quick = null; resetQuizUI();
  }
  function switchCourse(id) {
    var c = courseById(id);
    if (!c) return false;
    if (CURRENT_COURSE && c.id === CURRENT_COURSE.id) { closeModal(false); return false; }
    save();
    try { localStorage.setItem(ACTIVE_COURSE_KEY, c.id); } catch (e) {}
    resetCourseUi();
    applyCourse(c);
    state = loadState();
    quick = state.quickSession || null;
    refreshCourseChrome();
    closeModal(false);
    if (ui.menuOpen) closeMenu(false);
    go('#/home');
    toast('已切换到 ' + c.name);
    return true;
  }
  function countCourseQuestions(course) {
    var base = course.questions && Array.isArray(course.questions.questions) ? course.questions.questions.length : 0;
    if (CURRENT_COURSE && course.id === CURRENT_COURSE.id) return base + CUSTOM_QUESTIONS.length;
    try {
      var arr = JSON.parse(localStorage.getItem(customQuestionKeyFor(course.id)) || '[]');
      return base + (Array.isArray(arr) ? arr.length : 0);
    } catch (e) { return base; }
  }
  function countCourseKnowledge(course) {
    return course.knowledge && Array.isArray(course.knowledge.cards) ? course.knowledge.cards.length : 0;
  }
  function parseImportText(text) {
    var src = String(text == null ? '' : text).trim();
    if (!src) throw new Error('请先粘贴题目 JSON，或选择 JSON 文件。');
    var parsed;
    try { parsed = JSON.parse(src); }
    catch (e) { throw new Error('JSON 解析失败：' + e.message); }
    var arr = Array.isArray(parsed) ? parsed : (parsed && Array.isArray(parsed.questions) ? parsed.questions : null);
    if (!arr) throw new Error('顶层需要是 {"questions": [...]}，或者直接是一个题目数组。');
    if (!arr.length) throw new Error('没有找到题目。');
    var items = [], errors = [];
    arr.forEach(function (raw, i) {
      try {
        var res = normalizeImportedQuestion(raw, i, false);
        items.push({ q: res.q, explicitId: res.explicitId, index: i + 1 });
      } catch (e) { errors.push({ index: i + 1, message: e.message }); }
    });
    if (!items.length) {
      var err = new Error('没有可导入的题目，请按提示修正格式。');
      err.details = errors;
      throw err;
    }
    return { items: items, errors: errors };
  }
  function applyImportItems(items) {
    var next = CUSTOM_QUESTIONS.slice();
    var baseIds = new Set(BASE_QUESTIONS.map(function (q) { return q.id; }));
    var baseKeys = new Set(BASE_QUESTIONS.map(function (q) { return q.type + '\u0001' + cleanImportStem(q.stem); }));
    var imported = 0, replaced = 0, skipped = 0, errors = [];
    items.forEach(function (item) {
      var q = item.q;
      if (baseIds.has(q.id)) { errors.push({ index: item.index, message: 'id 与内置题目冲突' }); return; }
      if (!item.explicitId) {
        var n = 1;
        while (baseIds.has(q.id) || next.some(function (c) { return c.id === q.id; })) q.id = q.id + '-' + (n++);
      }
      var key = q.type + '\u0001' + cleanImportStem(q.stem);
      var pos = item.explicitId ? next.findIndex(function (c) { return c.id === q.id; }) : -1;
      if (pos >= 0) {
        var dupOther = baseKeys.has(key) || next.some(function (c, i) { return i !== pos && c.type === q.type && cleanImportStem(c.stem) === cleanImportStem(q.stem); });
        if (dupOther) { skipped++; return; }
        next[pos] = q; imported++; replaced++;
      } else {
        var dup = baseKeys.has(key) || next.some(function (c) { return c.type === q.type && cleanImportStem(c.stem) === cleanImportStem(q.stem); });
        if (dup) { skipped++; return; }
        next.push(q); imported++;
      }
    });
    if (!imported) return { imported: 0, replaced: 0, skipped: skipped, errors: errors };
    var previous = CUSTOM_QUESTIONS;
    CUSTOM_QUESTIONS = next;
    if (!persistCustomQuestions()) {
      CUSTOM_QUESTIONS = previous;
      throw new Error('写入浏览器本地存储失败：可能是空间已满或禁用了本地存储。');
    }
    rebuildQuestionIndex();
    pruneRemovedQuestionRefs();
    save();
    return { imported: imported, replaced: replaced, skipped: skipped, errors: errors };
  }
  function pruneRemovedQuestionRefs() {
    var changed = false;
    if (state.quickSession) {
      if (typeof quick !== 'undefined' && quick === state.quickSession) state.quickSession = quick;
      var ids = state.quickSession.ids.filter(function (id) { return QMAP.has(id); });
      if (!ids.length) { state.quickSession = null; quick = null; changed = true; }
      else if (ids.length !== state.quickSession.ids.length) {
        state.quickSession.ids = ids;
        state.quickSession.index = Math.min(state.quickSession.index, ids.length - 1);
        state.quickSession.wrongIds = state.quickSession.wrongIds.filter(function (id) { return ids.indexOf(id) >= 0; });
        changed = true;
      }
    }
    if (state.activeSession && !state.activeSession.ids.every(function (id) { return QMAP.has(id); })) { state.activeSession = null; changed = true; }
    Object.keys(state.q).forEach(function (id) { if (!QMAP.has(id)) { delete state.q[id]; changed = true; } });
    if (typeof ui !== 'undefined' && ui && ui.bank && ui.bank.cat === IMPORTED_CAT_ID && !CUSTOM_QUESTIONS.length) { ui.bank.cat = 'all'; ui.bank.page = 1; changed = true; }
    if (changed) save();
  }
  function clearCustomQuestions() {
    CUSTOM_QUESTIONS = [];
    try { localStorage.removeItem(CUSTOM_STORE_KEY); } catch (e) {}
    rebuildQuestionIndex();
    pruneRemovedQuestionRefs();
    save();
  }

  /* ---------------------------------------------------------------------
     Persistent state
     --------------------------------------------------------------------- */
  function freshState() {
    return { version: 1, settings: { unitSize: 10 }, q: {}, units: {}, daily: {}, sessions: [], activeSession: null, quickSession: null, knowledge: { progress: {}, session: null } };
  }
  function sanitizeKP(p) {
    p = p && typeof p === 'object' ? p : {};
    return { seen: Math.max(0, Number(p.seen) || 0), mastered: !!p.mastered, lastAt: Number(p.lastAt) || 0 };
  }
  function sanitizeKSession(s) {
    if (!s || typeof s !== 'object' || !Array.isArray(s.queue)) return null;
    if (s.scope !== 'all' && !KCATMAP.has(s.scope)) return null;
    var queue = s.queue.filter(function (id) { return KMAP.has(id); });
    var done = !!s.done || queue.length === 0;
    if (!queue.length && !s.done) return null;
    var order = Array.isArray(s.order) ? s.order.filter(function (id) { return KMAP.has(id); }) : [];
    if (!order.length) order = queue.slice();
    queue.forEach(function (id) { if (!order.includes(id)) order.push(id); });
    var againIds = Array.isArray(s.againIds) ? s.againIds.filter(function (id) { return KMAP.has(id) && order.includes(id); }) : [];
    return {
      scope: s.scope, queue: queue, order: order, againIds: againIds, total: Math.max(order.length, Number(s.total) || 0),
      mastered: Math.max(0, Number(s.mastered) || 0), again: Math.max(0, Number(s.again) || 0),
      cursor: Math.min(Math.max(0, Number(s.cursor) || 0), Math.max(0, queue.length - 1)),
      startedAt: Number(s.startedAt) || Date.now(), updatedAt: Number(s.updatedAt) || Date.now(),
      reviewAll: !!s.reviewAll, done: done
    };
  }
  function sanitizeQEntry(p) {
    p = p && typeof p === 'object' ? p : {};
    return {
      correct: Math.max(0, Number(p.correct) || 0),
      wrong: Math.max(0, Number(p.wrong) || 0),
      streak: Math.max(0, Number(p.streak) || 0),
      fav: !!p.fav,
      lastAt: Number(p.lastAt) || 0,
      lastResult: p.lastResult === 'correct' || p.lastResult === 'wrong' ? p.lastResult : '',
      lastWrongAt: Number(p.lastWrongAt) || 0,
      note: typeof p.note === 'string' ? p.note.slice(0, 20000) : ''
    };
  }
  function sanitizeActive(s) {
    if (!s || typeof s !== 'object' || !Array.isArray(s.ids) || !s.ids.length) return null;
    if (!['new', 'reinforce', 'review'].includes(s.phase)) return null;
    if (!s.ids.every(function (id) { return QMAP.has(id); })) return null;
    var out = Object.assign({}, s);
    out.ids = s.ids.slice();
    out.learnedCount = Math.min(out.ids.length, Math.max(0, Number(s.learnedCount) || 0));
    out.reinforceQueue = Array.isArray(s.reinforceQueue) ? s.reinforceQueue.filter(function (i) { return i >= 0 && i < out.ids.length; }) : [];
    out.reviewQueue = Array.isArray(s.reviewQueue) ? s.reviewQueue.filter(function (i) { return i >= 0 && i < out.ids.length; }) : [];
    out.reinforcePos = Math.max(0, Number(s.reinforcePos) || 0);
    out.reviewPos = Math.max(0, Number(s.reviewPos) || 0);
    var st = s.stats || {};
    out.stats = { attempts: Number(st.attempts) || 0, correct: Number(st.correct) || 0, wrong: Number(st.wrong) || 0 };
    out.wrongIds = Array.isArray(s.wrongIds) ? s.wrongIds.filter(function (id) { return QMAP.has(id); }) : [];
    out.requeued = Number(s.requeued) || 0;
    out.startedAt = Number(s.startedAt) || Date.now();
    out.updatedAt = Number(s.updatedAt) || Date.now();
    // 兼容旧版“每学一道就滚动”的存档：还没学完整组时，回到新学阶段继续；
    // 整组学完后只统一滚动强化一遍，不再在每题之后插入整轮回刷。
    if (out.phase === 'reinforce' && out.learnedCount < out.ids.length) {
      out.phase = 'new'; out.reinforceQueue = []; out.reinforcePos = 0;
    }
    if (out.phase === 'reinforce' && (out.reinforcePos >= out.reinforceQueue.length || out.reinforceQueue.length === 0)) return null;
    if (out.phase === 'review' && (out.reviewPos >= out.reviewQueue.length || out.reviewQueue.length === 0)) return null;
    if (out.phase === 'new' && out.learnedCount >= out.ids.length) return null;
    return out;
  }
  function sanitizeQuickPending(p) {
    if (!p || typeof p !== 'object' || (!p.responded && !p.revealed)) return null;
    return {
      responded: !!p.responded,
      result: p.result === 'correct' || p.result === 'wrong' ? p.result : null,
      selected: Array.isArray(p.selected) ? p.selected.filter(function (v) { return Number.isInteger(v); }).slice(0, 6) : (Number.isInteger(p.selected) ? p.selected : null),
      input: typeof p.input === 'string' ? p.input.slice(0, 5000) : '',
      revealed: !!p.revealed,
      selfRated: typeof p.selfRated === 'boolean' ? p.selfRated : null,
      noteOpen: !!p.noteOpen
    };
  }
  function sanitizeQuickSession(s) {
    if (!s || typeof s !== 'object' || !Array.isArray(s.ids)) return null;
    var ids = s.ids.filter(function (id) { return QMAP.has(id); });
    if (!ids.length) return null;
    var st = s.stats || {};
    var origin = typeof s.origin === 'string' && s.origin.charAt(0) === '#' ? s.origin : '#/bank';
    return {
      ids: ids,
      title: typeof s.title === 'string' && s.title.trim() ? s.title.trim().slice(0, 80) : '速刷',
      origin: origin,
      index: Math.min(Math.max(0, Number(s.index) || 0), ids.length - 1),
      stats: { attempts: Number(st.attempts) || 0, correct: Number(st.correct) || 0, wrong: Number(st.wrong) || 0 },
      wrongIds: Array.isArray(s.wrongIds) ? s.wrongIds.filter(function (id, i, arr) { return ids.indexOf(id) >= 0 && arr.indexOf(id) === i; }) : [],
      startedAt: Number(s.startedAt) || Date.now(),
      updatedAt: Number(s.updatedAt) || Date.now(),
      done: false,
      pending: sanitizeQuickPending(s.pending)
    };
  }
  function sanitizeState(obj) {
    var s = freshState();
    if (!obj || typeof obj !== 'object') return s;
    var us = Number(obj.settings && obj.settings.unitSize);
    s.settings.unitSize = UNIT_SIZES.includes(us) ? us : 10;
    if (obj.q && typeof obj.q === 'object') {
      Object.keys(obj.q).forEach(function (k) { if (QMAP.has(k)) s.q[k] = sanitizeQEntry(obj.q[k]); });
    }
    if (obj.units && typeof obj.units === 'object') s.units = obj.units;
    if (obj.daily && typeof obj.daily === 'object') s.daily = obj.daily;
    if (Array.isArray(obj.sessions)) s.sessions = obj.sessions.slice(0, 30);
    s.activeSession = sanitizeActive(obj.activeSession);
    s.quickSession = sanitizeQuickSession(obj.quickSession);
    if (obj.knowledge && typeof obj.knowledge === 'object') {
      var kp = obj.knowledge.progress;
      if (kp && typeof kp === 'object') Object.keys(kp).forEach(function (k) { if (KMAP.has(k)) s.knowledge.progress[k] = sanitizeKP(kp[k]); });
      s.knowledge.session = sanitizeKSession(obj.knowledge.session);
    }
    return s;
  }
  function loadState() {
    try {
      var key = progressKeyFor(CURRENT_COURSE ? CURRENT_COURSE.id : DEFAULT_COURSE_ID);
      var raw = localStorage.getItem(key);
      if (!raw) return freshState();
      return sanitizeState(JSON.parse(raw));
    } catch (e) { return freshState(); }
  }
  bootstrapCourses();
  var state = loadState();
  var storageWarned = false;
  function save() {
    try {
      var key = progressKeyFor(CURRENT_COURSE ? CURRENT_COURSE.id : DEFAULT_COURSE_ID);
      localStorage.setItem(key, JSON.stringify(state));
    }
    catch (e) {
      if (!storageWarned) { storageWarned = true; toast('浏览器本地存储不可用，本次进度可能无法保存。'); }
    }
  }
  function ensureQ(qid) {
    if (!state.q[qid]) state.q[qid] = { correct: 0, wrong: 0, streak: 0, fav: false, lastAt: 0, lastResult: '', lastWrongAt: 0, note: '' };
    return state.q[qid];
  }
  function noteOf(qid) { var p = state.q[qid]; return p && p.note ? p.note : ''; }
  function getP(qid) { return state.q[qid] || null; }
  function seenOf(qid) { var p = state.q[qid]; return p ? (p.correct + p.wrong) : 0; }
  function isMasteredP(p) { return !!p && p.streak >= 2; }
  function isPendingWrongP(p) { return !!p && p.wrong > 0 && p.streak < 2; }
  function isFav(qid) { return !!(state.q[qid] && state.q[qid].fav); }
  function recordAttempt(qid, correct) {
    var now = Date.now();
    var p = ensureQ(qid);
    if (correct) { p.correct += 1; p.streak += 1; p.lastResult = 'correct'; }
    else { p.wrong += 1; p.streak = 0; p.lastResult = 'wrong'; p.lastWrongAt = now; }
    p.lastAt = now;
    var k = dayKey(now);
    if (!state.daily[k]) state.daily[k] = { answered: 0, correct: 0, units: 0 };
    state.daily[k].answered += 1;
    if (correct) state.daily[k].correct += 1;
    save();
  }
  function overallStats() {
    var seen = 0, mastered = 0, correct = 0, wrong = 0, fav = 0, pending = 0, cats = new Set();
    QUESTIONS.forEach(function (q) {
      var p = state.q[q.id]; if (!p) return;
      var att = p.correct + p.wrong;
      if (att > 0) { seen++; cats.add(q.category); correct += p.correct; wrong += p.wrong; }
      if (p.streak >= 2) mastered++;
      if (p.fav) fav++;
      if (p.wrong > 0 && p.streak < 2) pending++;
    });
    return { seen: seen, mastered: mastered, correct: correct, wrong: wrong, attempts: correct + wrong, accuracy: (correct + wrong) ? correct / (correct + wrong) : null, fav: fav, pending: pending, cats: cats.size };
  }
  function pendingWrongList() {
    var arr = QUESTIONS.filter(function (q) { var p = state.q[q.id]; return isPendingWrongP(p); });
    arr.sort(function (a, b) {
      var pa = state.q[a.id], pb = state.q[b.id];
      return (pb.wrong - pa.wrong) || ((pb.lastWrongAt || 0) - (pa.lastWrongAt || 0));
    });
    return arr;
  }
  function calcStreak() {
    var count = 0, d = new Date();
    var activeToday = (state.daily[dayKey(d)] && state.daily[dayKey(d)].answered > 0);
    if (!activeToday) d.setDate(d.getDate() - 1);
    while (state.daily[dayKey(d)] && state.daily[dayKey(d)].answered > 0) {
      count++; d.setDate(d.getDate() - 1);
    }
    return count;
  }

  /* ---------------------------------------------------------------------
     Knowledge (背知识) helpers — declarative cards, never questions
     --------------------------------------------------------------------- */
  function kGet(id) { return KMAP.get(id) || null; }
  function kP(id) { return state.knowledge.progress[id] || null; }
  function kIsMastered(id) { var p = kP(id); return !!(p && p.mastered); }
  function kScopeCards(scope) { return scope === 'all' ? KCARDS.slice() : KCARDS.filter(function (c) { return c.category === scope; }); }
  function kScopeName(scope) { if (scope === 'all') return '全部章节'; var c = KCATMAP.get(scope); return c ? c.name : scope; }
  function kMetaLine(cat, card) { var name = (cat && cat.name) || ''; var topic = (card && card.topic) || ''; return (name && topic && topic !== name) ? name + ' · ' + topic : (name || topic); }
  function kScopeStats(scope) {
    var cards = kScopeCards(scope), mastered = 0, seen = 0;
    cards.forEach(function (c) { var p = kP(c.id); if (p) { if (p.mastered) mastered++; if (p.seen > 0) seen++; } });
    return { total: cards.length, mastered: mastered, seen: seen, pct: cards.length ? mastered / cards.length : 0 };
  }
  function kOverallStats() {
    var mastered = 0, seen = 0;
    KCARDS.forEach(function (c) { var p = kP(c.id); if (p) { if (p.mastered) mastered++; if (p.seen > 0) seen++; } });
    return { total: KTOTAL, mastered: mastered, seen: seen, pct: KTOTAL ? mastered / KTOTAL : 0 };
  }
  function recommendedKnowledgeScope() {
    if (!KTOTAL) return null;
    if (!KCATS.length) {
      return KCARDS.some(function (c) { return !kIsMastered(c.id); }) ? 'all' : null;
    }
    for (var i = 0; i < KCATS.length; i++) {
      var cards = kScopeCards(KCATS[i].id);
      if (cards.some(function (c) { return !kIsMastered(c.id); })) return KCATS[i].id;
    }
    return null;
  }
  function nextKnowledgeScope(current) {
    if (!KCATS.length) return null;
    var start = KCATS.findIndex(function (c) { return c.id === current; });
    for (var step = 1; step <= KCATS.length; step++) {
      var cat = KCATS[(start + step + KCATS.length) % KCATS.length];
      if (cat.id === current) continue;
      if (kScopeCards(cat.id).some(function (c) { return !kIsMastered(c.id); })) return cat.id;
    }
    return null;
  }
  function startKnowledge(scope, opts) {
    opts = opts || {};
    if (scope !== 'all' && !KCATMAP.has(scope)) scope = 'all';
    var cards = kScopeCards(scope);
    if (!cards.length) { state.knowledge.session = null; save(); return; }
    var unmastered = cards.filter(function (c) { return !kIsMastered(c.id); });
    var reviewAll = !!opts.reviewAll || unmastered.length === 0;
    var queue = (reviewAll ? cards : unmastered).map(function (c) { return c.id; });
    state.knowledge.session = {
      scope: scope, queue: queue, order: queue.slice(), againIds: [], total: queue.length, mastered: 0, again: 0,
      cursor: 0, reviewAll: reviewAll, done: queue.length === 0, startedAt: Date.now(), updatedAt: Date.now()
    };
    save();
  }
  function ensureKnowledgeSession() {
    var s = state.knowledge.session;
    if (!s || (s.scope !== 'all' && !KCATMAP.has(s.scope))) startKnowledge('all');
  }
  function currentKnowledgeId(s) {
    if (!s || s.done || !s.queue || !s.queue.length) return null;
    var i = Math.min(Math.max(0, Number(s.cursor) || 0), s.queue.length - 1);
    return s.queue[i];
  }
  function moveKnowledge(delta) {
    var s = state.knowledge.session; if (!s || s.done || !s.queue.length) return;
    if (s.queue.length < 2) return;
    var n = s.queue.length, i = Math.min(Math.max(0, Number(s.cursor) || 0), n - 1);
    s.cursor = (i + delta + n) % n;
    s.updatedAt = Date.now();
    save(); render();
  }
  function markKnowledge(known) {
    var s = state.knowledge.session; if (!s || s.done || !s.queue.length) return;
    var n = s.queue.length, i = Math.min(Math.max(0, Number(s.cursor) || 0), n - 1);
    var id = s.queue[i], card = kGet(id);
    if (!card) {
      s.queue.splice(i, 1);
      if (!s.queue.length) s.done = true;
      else if (i >= s.queue.length) s.cursor = 0;
      save(); render(); return;
    }
    var p = state.knowledge.progress[id];
    if (!p) p = state.knowledge.progress[id] = { seen: 0, mastered: false, lastAt: 0 };
    p.seen += 1; p.lastAt = Date.now(); s.updatedAt = Date.now();
    if (known) {
      p.mastered = true; s.queue.splice(i, 1); s.mastered += 1;
      if (!s.queue.length) s.done = true;
      else if (i >= s.queue.length) s.cursor = 0;
    } else {
      p.mastered = false; s.queue.splice(i, 1); s.queue.push(id); s.again += 1;
      s.cursor = i >= s.queue.length - 1 ? 0 : i;
      if (!s.againIds) s.againIds = [];
      if (!s.againIds.includes(id)) s.againIds.push(id);
    }
    save(); render();
  }

  /* ---------------------------------------------------------------------
     Units & sessions helpers
     --------------------------------------------------------------------- */
  function getUnitSize() { return state.settings.unitSize || 10; }
  function categoryQuestions(catId) { return QUESTIONS.filter(function (q) { return q.category === catId; }); }
  function getUnits(catId, size) {
    size = size || getUnitSize();
    var arr = categoryQuestions(catId), units = [];
    for (var i = 0; i < arr.length; i += size) {
      var slice = arr.slice(i, i + size);
      units.push({ index: units.length, key: catId + ':' + size + ':' + units.length, catId: catId, size: size, start: i + 1, end: i + slice.length, ids: slice.map(function (q) { return q.id; }), label: '第 ' + (units.length + 1) + ' 组', range: '第 ' + (i + 1) + '–' + (i + slice.length) + ' 题' });
    }
    return units;
  }
  function catProgress(catId, size) {
    var units = getUnits(catId, size), done = 0;
    units.forEach(function (u) { if (state.units[u.key]) done++; });
    var qs = categoryQuestions(catId), seen = 0;
    qs.forEach(function (q) { if (seenOf(q.id) > 0) seen++; });
    return { units: units.length, done: done, seen: seen, total: qs.length };
  }
  function recommendedUnit(preferCatId) {
    var size = getUnitSize();
    if (!CATS.length) return null;
    var order = preferCatId && CATMAP.has(preferCatId) ? [CATMAP.get(preferCatId)].concat(CATS.filter(function (c) { return c.id !== preferCatId; })) : CATS.slice();
    for (var ci = 0; ci < order.length; ci++) {
      var units = getUnits(order[ci].id, size);
      for (var ui = 0; ui < units.length; ui++) {
        if (!state.units[units[ui].key]) return { cat: order[ci], unit: units[ui], size: size };
      }
    }
    var cat = preferCatId && CATMAP.has(preferCatId) ? CATMAP.get(preferCatId) : CATS[0];
    var fallback = getUnits(cat.id, size)[0];
    if (!fallback) return null;
    return { cat: cat, unit: fallback, size: size };
  }
  function validActiveSession() {
    var s = state.activeSession;
    if (!s) return null;
    var clean = sanitizeActive(s);
    if (!clean) { state.activeSession = null; save(); return null; }
    return clean;
  }
  function phaseLabel(phase) { return phase === 'new' ? '新学' : phase === 'reinforce' ? '滚动强化' : phase === 'review' ? '结课复习' : '完成'; }
  function unitTimeHint(size) { return size <= 5 ? '约 5–8 分钟' : size <= 10 ? '约 10–15 分钟' : size <= 15 ? '约 15–22 分钟' : '约 20–30 分钟'; }
  function activeIndex(s) {
    if (!s) return -1;
    if (s.phase === 'new') return s.learnedCount < s.ids.length ? s.learnedCount : -1;
    if (s.phase === 'reinforce') return s.reinforceQueue[s.reinforcePos];
    if (s.phase === 'review') return s.reviewQueue[s.reviewPos];
    return -1;
  }
  function activeQuestion(s) { var i = activeIndex(s); return i >= 0 ? QMAP.get(s.ids[i]) : null; }
  function startReview(s) {
    s.reviewQueue = shuffle(range(s.ids.length));
    s.reviewPos = 0;
    s.phase = 'review';
  }
  function sessionProgressLine(s) {
    var n = s.ids.length, acc = s.stats.attempts ? pctText(s.stats.correct / s.stats.attempts) : '—';
    if (s.phase === 'new') return '新学 <strong>' + s.learnedCount + '/' + n + '</strong> 题 · 学完整组后再统一滚动强化';
    if (s.phase === 'reinforce') return '新学 <strong>' + n + '/' + n + '</strong> 题 · 滚动强化 <strong>' + Math.min(s.reinforcePos + 1, s.reinforceQueue.length) + '/' + s.reinforceQueue.length + '</strong> · 正确率 <strong>' + acc + '</strong>';
    return '新学 <strong>' + n + '/' + n + '</strong> 题 · 结课复习 <strong>' + Math.min(s.reviewPos + 1, s.reviewQueue.length) + '/' + s.reviewQueue.length + '</strong> · 正确率 <strong>' + acc + '</strong>';
  }

  /* ---------------------------------------------------------------------
     Transient UI state
     --------------------------------------------------------------------- */
  function freshQuizUI() { return { selected: null, input: '', result: null, responded: false, revealed: false, selfRated: null, noteOpen: false, timer: null }; }
  function multiSelection() { return Array.isArray(quizUI.selected) ? quizUI.selected.slice().sort(function (a, b) { return a - b; }) : []; }
  var quizUI = freshQuizUI();
  var quick = state.quickSession || null;
  var lastSummary = null;
  var ui = {
    modal: null, modalLastFocus: null, lightbox: null, menuOpen: false,
    bank: { search: '', cat: 'all', type: 'all', level: 'all', status: 'all', shuffle: false, page: 1 },
    wrong: { tab: 'pending', page: 1 },
    importDraft: { text: '', fileName: '', result: null },
    courseDraft: { name: '', text: '', fileName: '', error: '' }
  };
  function resetQuizUI() {
    if (quizUI.timer) { clearTimeout(quizUI.timer); quizUI.timer = null; }
    var fresh = freshQuizUI();
    Object.keys(fresh).forEach(function (k) { quizUI[k] = fresh[k]; });
  }
  function toast(message) {
    var root = $('#toast-root'); if (!root) return;
    var el = document.createElement('div'); el.className = 'toast'; el.textContent = message;
    root.appendChild(el);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 2600);
  }
  /* ---------------------------------------------------------------------
     AI 答疑：官网独立小窗 + 页面内 API 备用
     --------------------------------------------------------------------- */
  var aiPopup = null;
  function loadAiKey() {
    try { return String(localStorage.getItem(AI_KEY_STORE) || '').trim(); } catch (e) { return ''; }
  }
  function storeAiKey(key) {
    try { localStorage.setItem(AI_KEY_STORE, key); return true; } catch (e) { return false; }
  }
  var ai = {
    open: false, tab: 'home', key: loadAiKey(), draft: '', keyDraft: '',
    messages: [], busy: false, error: '', blocked: false,
    abortController: null, abortReason: '', reqSeq: 0
  };
  function aiWindowFeatures() {
    var w = 460, h = 780;
    var sx = typeof window.screenX === 'number' ? window.screenX : 0;
    var sy = typeof window.screenY === 'number' ? window.screenY : 0;
    var outerW = window.outerWidth || (window.screen && window.screen.availWidth) || w;
    var outerH = window.outerHeight || (window.screen && window.screen.availHeight) || h;
    var availW = (window.screen && window.screen.availWidth) || outerW;
    var availH = (window.screen && window.screen.availHeight) || outerH;
    var left = Math.round(sx + (outerW - w) / 2);
    var top = Math.round(sy + (outerH - h) / 2);
    left = Math.min(Math.max(0, left), Math.max(0, availW - w));
    top = Math.min(Math.max(0, top), Math.max(0, availH - h));
    return 'popup=yes,width=' + w + ',height=' + h + ',left=' + left + ',top=' + top + ',resizable=yes,scrollbars=yes';
  }
  function openAiOfficialWindow() {
    if (aiPopup && !aiPopup.closed) {
      try { aiPopup.focus(); return true; } catch (e) {}
    }
    var win = null;
    try { win = window.open(AI_URL, AI_WINDOW_NAME, aiWindowFeatures()); } catch (e) { win = null; }
    if (!win) return false;
    aiPopup = win;
    try { win.opener = null; } catch (e) {}
    return true;
  }
  function openAiChat() {
    if (ui.menuOpen) closeMenu(false);
    // 开小窗之前先把当前进度落盘，回来还能接上。
    if (currentRoute() === 'quick' && quick) saveQuickProgress();
    else save();
    if (openAiOfficialWindow()) { if (ai.open) closeAiPanel(); return; }
    // 单按 Ctrl 不算点击，浏览器会拦截弹窗；这时退到页面内的小面板，不离开当前页。
    openAiPanel('home', true);
  }
  function aiIsOpen() {
    return ai.open || !!(aiPopup && !aiPopup.closed);
  }
  function closeAiPopup() {
    var win = aiPopup;
    aiPopup = null;
    if (win && !win.closed) { try { win.close(); } catch (e) {} }
  }
  function toggleAiChat() {
    if (aiIsOpen()) {
      if (ui.menuOpen) closeMenu(false);
      closeAiPanel();
      closeAiPopup();
      return;
    }
    openAiChat();
  }
  function openAiPanel(tab, blocked) {
    if (ui.menuOpen) closeMenu(false);
    ai.open = true;
    ai.tab = tab === 'api' ? 'api' : 'home';
    ai.blocked = !!blocked && ai.tab === 'home';
    renderAiPanel();
    focusAiPanelPrimary();
  }
  function closeAiPanel() {
    if (!ai.open) return;
    if (ai.busy) {
      ai.abortReason = 'user';
      try { if (ai.abortController) ai.abortController.abort(); } catch (e) {}
    }
    ai.open = false;
    var root = $('#ai-float-root'); if (root) root.innerHTML = '';
  }
  function focusAiPanelPrimary() {
    setTimeout(function () {
      if (!ai.open) return;
      var sel = ai.tab === 'api' ? (ai.key ? '#ai-input' : '#ai-key-input') : '.ai-home .btn.primary';
      var el = $(sel);
      if (el) { try { el.focus({ preventScroll: true }); } catch (e) { try { el.focus(); } catch (e2) {} } }
    }, 0);
  }
  function renderAiPanel() {
    var root = $('#ai-float-root'); if (!root) return;
    if (!ai.open) { root.innerHTML = ''; return; }
    var isApi = ai.tab === 'api';
    var tabs = '<div class="ai-tabs" role="tablist" aria-label="答疑方式">' +
      '<button type="button" class="ai-tab' + (!isApi ? ' is-active' : '') + '" role="tab" aria-selected="' + (!isApi ? 'true' : 'false') + '" data-action="ai-tab" data-tab="home">官网小窗</button>' +
      '<button type="button" class="ai-tab' + (isApi ? ' is-active' : '') + '" role="tab" aria-selected="' + (isApi ? 'true' : 'false') + '" data-action="ai-tab" data-tab="api">API 备用</button>' +
    '</div>';
    root.innerHTML = '<section class="ai-float" role="dialog" aria-labelledby="ai-float-title">' +
      '<header class="ai-float-head">' +
        '<div class="ai-float-brand"><span class="ai-float-mark" aria-hidden="true">' + svg('ai') + '</span><div><strong id="ai-float-title">AI 答疑</strong><span class="ai-float-sub">' + (isApi ? '页面内 API · ' + AI_API_MODEL : '官网独立小窗') + '</span></div></div>' +
        '<button type="button" class="icon-btn ai-close" data-action="ai-close" aria-label="关闭 AI 答疑">' + svg('close') + '</button>' +
      '</header>' + tabs +
      '<div class="ai-panel-body">' + (isApi ? aiApiBodyHtml() : aiHomeBodyHtml()) + '</div>' +
    '</section>';
    scrollAiMessages();
  }
  function aiHomeBodyHtml() {
    return '<div class="ai-home">' +
      (ai.blocked
        ? '<div class="ai-notice is-warn">单按 Ctrl 只触发了键盘事件，浏览器把弹出的官网小窗拦住了。点下面按钮再开一次就行。</div>'
        : '<div class="ai-notice">官网答疑在独立小窗里打开，不占标签页，也不会离开当前题目。</div>') +
      '<div class="ai-home-main">' +
        '<span class="ai-home-badge" aria-hidden="true">' + svg('ai') + '</span>' +
        '<h3>在独立小窗里问 DeepSeek</h3>' +
        '<p>用官网账号直接问，免费，登录状态和聊天记录都跟着浏览器走。窗口大约 460 × 780，可以随手拖动或缩小。</p>' +
      '</div>' +
      '<div class="ai-home-actions">' +
        '<button type="button" class="btn primary" data-action="ai-open-official">' + svg('ai') + '打开官网小窗</button>' +
        '<button type="button" class="btn small" data-action="ai-tab" data-tab="api">用 API 备用</button>' +
      '</div>' +
      '<p class="ai-fine">点了没反应的话，看地址栏右侧有没有拦截弹窗的图标，允许后再点一次。API 备用就在上面的「API 备用」页签里，配一次 key 就能用。</p>' +
    '</div>';
  }
  function aiApiBodyHtml() {
    if (!ai.key) {
      return '<div class="ai-setup">' +
        '<h3>配置 API 备用</h3>' +
        '<p class="ai-setup-lead">不开官网小窗也能直接问。需要一个 DeepSeek API key，按用量计费；不配置也不影响官网小窗。</p>' +
        '<ol class="ai-steps">' +
          '<li>在 <a class="text-link" href="https://platform.deepseek.com/api_keys" target="_blank" rel="noopener">platform.deepseek.com</a> 创建一个 API key。</li>' +
          '<li>把 key 粘到下面保存。它只存在这台浏览器的本地存储里，提问时只发送到 api.deepseek.com。</li>' +
        '</ol>' +
        '<label class="ai-field-label" for="ai-key-input">DeepSeek API key</label>' +
        '<input id="ai-key-input" class="ai-key-input" type="password" autocomplete="off" spellcheck="false" placeholder="sk-..." value="' + esc(ai.keyDraft) + '" aria-describedby="ai-key-error">' +
        '<div id="ai-key-error" class="ai-error" role="alert"' + (ai.error ? '' : ' hidden') + '>' + esc(ai.error) + '</div>' +
        '<div class="ai-setup-actions"><button type="button" class="btn primary small" data-action="ai-save-key">保存并开始</button><button type="button" class="btn ghost small" data-action="ai-tab" data-tab="home">先看官网小窗</button></div>' +
        '<p class="ai-fine">模型固定用 ' + AI_API_MODEL + '，由本页面直接请求 DeepSeek 官方接口。公共电脑上用完可以点“更换 key”清除。</p>' +
      '</div>';
    }
    var errHtml = ai.error ? '<div class="ai-error" role="alert">' + esc(ai.error) + '</div>' : '';
    var actions = ai.busy
      ? '<button type="button" class="btn small" data-action="ai-stop">停止</button>'
      : '<button type="button" class="btn primary small" data-action="ai-send">发送</button>';
    return '<div class="ai-chat">' +
      '<div class="ai-chat-bar"><span class="ai-key-state">API key 已保存在本机</span><button type="button" class="link-btn" data-action="ai-clear-key">更换 key</button></div>' +
      '<div class="ai-messages" id="ai-messages" role="log" aria-live="polite" aria-relevant="additions text">' + aiMessagesHtml() + '</div>' +
      '<div id="ai-error-wrap"' + (errHtml ? '' : ' hidden') + '>' + errHtml + '</div>' +
      '<div class="ai-composer">' +
        '<textarea id="ai-input" class="ai-input" rows="2" maxlength="2000" placeholder="输入问题，Enter 发送，Shift+Enter 换行" aria-label="输入问题">' + esc(ai.draft) + '</textarea>' +
        '<div class="ai-composer-actions" id="ai-composer-actions">' + actions + '</div>' +
      '</div>' +
      '<p class="ai-fine">回答由 DeepSeek 模型生成，可能出错，请对照课程资料。对话只留在当前页面，刷新就清空。</p>' +
    '</div>';
  }
  function aiMessagesHtml() {
    if (!ai.messages.length) {
      return '<div class="ai-empty" id="ai-empty">' + svg('ai') + '<strong>想问什么？</strong><span>比如「K-means 和 KNN 有什么区别」「A* 的 h(n) 为什么不能高估」。下面直接输入就行。</span></div>';
    }
    return ai.messages.map(function (m, idx) {
      var isUser = m.role === 'user';
      var text = m.content || (isUser ? '' : (m.pending ? '正在思考…' : ''));
      return '<div class="ai-msg ' + (isUser ? 'is-user' : 'is-ai') + (m.pending && !m.content ? ' is-pending' : '') + '" data-idx="' + idx + '">' +
        '<div class="ai-msg-role">' + (isUser ? '你' : 'DeepSeek') + '</div>' +
        '<div class="ai-msg-text">' + esc(text) + '</div>' +
      '</div>';
    }).join('');
  }
  function scrollAiMessages() {
    var list = $('#ai-messages'); if (!list) return;
    list.scrollTop = list.scrollHeight;
  }
  function renderAiMessagesOnly() {
    var list = $('#ai-messages'); if (!list) return;
    list.innerHTML = aiMessagesHtml();
    list.scrollTop = list.scrollHeight;
  }
  function updateAiMessageDom(index) {
    var list = $('#ai-messages'); if (!list) return;
    var node = list.querySelector('.ai-msg[data-idx="' + index + '"]');
    var m = ai.messages[index]; if (!node || !m) return;
    var textEl = node.querySelector('.ai-msg-text');
    var next = m.content || (m.pending ? '正在思考…' : '');
    if (textEl && textEl.textContent !== next) textEl.textContent = next;
    node.classList.toggle('is-pending', !!m.pending && !m.content);
    list.scrollTop = list.scrollHeight;
  }
  function refreshAiComposer() {
    var actions = $('#ai-composer-actions');
    if (actions) actions.innerHTML = ai.busy ? '<button type="button" class="btn small" data-action="ai-stop">停止</button>' : '<button type="button" class="btn primary small" data-action="ai-send">发送</button>';
    var wrap = $('#ai-error-wrap');
    if (wrap) { wrap.innerHTML = ai.error ? '<div class="ai-error" role="alert">' + esc(ai.error) + '</div>' : ''; wrap.hidden = !ai.error; }
  }
  function saveAiKeyFromInput() {
    var inp = $('#ai-key-input');
    var raw = String(inp ? inp.value : ai.keyDraft || '').trim();
    function showErr(msg) {
      ai.keyDraft = raw;
      var err = $('#ai-key-error');
      if (err) { err.textContent = msg; err.hidden = false; }
      if (inp) { try { inp.focus(); } catch (e) {} }
    }
    if (!raw) { showErr('先粘贴 API key。'); return; }
    if (/\s/.test(raw)) { showErr('key 里不能有空格或换行，检查一下是不是复制完整了。'); return; }
    if (!storeAiKey(raw)) { showErr('浏览器本地存储不可用，key 没法保存。'); return; }
    ai.key = raw; ai.keyDraft = ''; ai.error = ''; ai.tab = 'api';
    renderAiPanel();
    focusAiPanelPrimary();
    toast('API key 已保存在本机');
  }
  function clearAiKey() {
    if (ai.busy) {
      ai.reqSeq += 1;
      ai.busy = false;
      ai.abortReason = 'user';
      try { if (ai.abortController) ai.abortController.abort(); } catch (e) {}
      ai.abortController = null;
    }
    try { localStorage.removeItem(AI_KEY_STORE); } catch (e) {}
    ai.key = ''; ai.keyDraft = ''; ai.error = ''; ai.messages = []; ai.draft = ''; ai.tab = 'api';
    renderAiPanel();
    focusAiPanelPrimary();
    toast('API key 已清除');
  }
  function aiSend() {
    if (!ai.key) { openAiPanel('api'); return; }
    if (ai.busy) return;
    var input = $('#ai-input');
    var text = String(input ? input.value : ai.draft || '').trim();
    if (!text) { if (input) input.focus(); return; }
    if (text.length > 2000) text = text.slice(0, 2000);
    ai.error = ''; ai.draft = '';
    if (input) input.value = '';
    ai.messages.push({ role: 'user', content: text });
    ai.messages.push({ role: 'assistant', content: '', pending: true });
    ai.busy = true;
    renderAiMessagesOnly();
    refreshAiComposer();
    if (input) input.focus();
    aiRequest();
  }
  function aiStop() {
    if (!ai.busy) return;
    ai.abortReason = 'user';
    try { if (ai.abortController) ai.abortController.abort(); } catch (e) {}
  }
  function buildAiPayload() {
    var hist = ai.messages.filter(function (m) {
      return m.role === 'user' || (m.role === 'assistant' && m.content);
    }).slice(-12);
    return [{ role: 'system', content: aiSystemPrompt() }].concat(hist.map(function (m) {
      return { role: m.role, content: m.content };
    }));
  }
  function aiHttpErrorText(status, detail) {
    if (status === 401) return 'API key 无效或已过期。点上面的“更换 key”重新填一个。';
    if (status === 402) return 'API 账户余额不足，去开放平台充值后再试。';
    if (status === 429) return '请求太频繁或额度受限，等一会儿再试。';
    if (status === 400) return '请求被 API 拒绝：' + (detail || '检查一下输入内容。');
    if (status >= 500) return 'DeepSeek 服务暂时不可用（' + status + '），稍后再试。';
    return 'API 返回错误（' + status + '）' + (detail ? '：' + detail : '。');
  }
  async function aiRequest() {
    ai.reqSeq += 1;
    var reqSeq = ai.reqSeq;
    var assistantIndex = ai.messages.length - 1;
    var assistant = ai.messages[assistantIndex];
    var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    ai.abortController = ctrl;
    ai.abortReason = '';
    var timer = setTimeout(function () {
      if (ai.abortController === ctrl && ai.reqSeq === reqSeq) {
        ai.abortReason = 'timeout';
        try { if (ctrl) ctrl.abort(); } catch (e) {}
      }
    }, 120000);
    function rollbackExchange() {
      var pos = ai.messages.indexOf(assistant);
      if (pos < 0) return '';
      var text = '';
      if (pos > 0 && ai.messages[pos - 1] && ai.messages[pos - 1].role === 'user') {
        text = ai.messages[pos - 1].content || '';
        ai.messages.splice(pos - 1, 2);
      } else {
        ai.messages.splice(pos, 1);
      }
      return text;
    }
    function restoreDraft(text) {
      if (!text) return;
      var inp = $('#ai-input');
      if (inp && !inp.value.trim()) inp.value = text;
      if (!ai.draft || !ai.draft.trim()) ai.draft = text;
    }
    try {
      var res = await fetch(AI_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + ai.key },
        body: JSON.stringify({ model: AI_API_MODEL, messages: buildAiPayload(), stream: true }),
        signal: ctrl ? ctrl.signal : undefined
      });
      if (!res.ok) {
        var raw = '';
        try { raw = await res.text(); } catch (e) {}
        var detail = '';
        try { var j = JSON.parse(raw); if (j && j.error && j.error.message) detail = j.error.message; } catch (e) {}
        throw new Error(aiHttpErrorText(res.status, detail));
      }
      if (res.body && typeof res.body.getReader === 'function') {
        var reader = res.body.getReader();
        var decoder = new TextDecoder('utf-8');
        var buffer = '';
        var consumeLine = function (line) {
          line = line.replace(/\r$/, '');
          if (line.indexOf('data:') !== 0) return;
          var data = line.slice(5).trim();
          if (!data || data === '[DONE]') return;
          try {
            var obj = JSON.parse(data);
            var delta = obj && obj.choices && obj.choices[0] && obj.choices[0].delta && obj.choices[0].delta.content;
            if (delta) {
              assistant.content += delta;
              assistant.pending = false;
              updateAiMessageDom(assistantIndex);
            }
          } catch (e) {}
        };
        while (true) {
          var step = await reader.read();
          if (step.done) { buffer += decoder.decode(); break; }
          buffer += decoder.decode(step.value, { stream: true });
          var lines = buffer.split('\n');
          buffer = lines.pop();
          for (var i = 0; i < lines.length; i++) consumeLine(lines[i]);
        }
        if (buffer.trim()) consumeLine(buffer);
      } else {
        var dataObj = await res.json();
        var content = dataObj && dataObj.choices && dataObj.choices[0] && dataObj.choices[0].message && dataObj.choices[0].message.content;
        if (content) { assistant.content = content; assistant.pending = false; updateAiMessageDom(assistantIndex); }
      }
      assistant.pending = false;
      if (!assistant.content) assistant.content = '（API 没有返回内容，请再试一次。）';
    } catch (err) {
      assistant.pending = false;
      if (ai.reqSeq !== reqSeq) {
        // 面板已清空或重新开始，这次请求的结果不再影响界面。
      } else if (ai.abortReason === 'user') {
        if (!assistant.content) {
          restoreDraft(rollbackExchange());
        } else {
          assistant.content += '\n\n（已停止生成）';
        }
      } else if (ai.abortReason === 'timeout') {
        if (!assistant.content) {
          restoreDraft(rollbackExchange());
          ai.error = '等待超时，API 没有返回内容，请再试一次。';
        } else {
          assistant.content += '\n\n（等待超时，回答没有生成完。）';
          ai.error = '回答超时，可以先看上面的部分内容，或再问一次。';
        }
      } else {
        var msg = err && err.message ? err.message : '请求失败。';
        if ((err && err.name === 'TypeError') || /Failed to fetch|Load failed|NetworkError/i.test(msg)) {
          msg = '连不上 api.deepseek.com，检查网络后再试一次。';
        }
        restoreDraft(rollbackExchange());
        ai.error = msg;
      }
    } finally {
      clearTimeout(timer);
      if (ai.abortController === ctrl) ai.abortController = null;
      if (ai.reqSeq === reqSeq) {
        ai.busy = false;
        ai.abortReason = '';
        assistant.pending = false;
        if (ai.open) {
          renderAiMessagesOnly();
          refreshAiComposer();
        }
      }
    }
  }
  function quickPendingOf() {
    return {
      responded: !!quizUI.responded, result: quizUI.result, selected: Array.isArray(quizUI.selected) ? quizUI.selected.slice() : quizUI.selected,
      input: quizUI.input || '', revealed: !!quizUI.revealed, selfRated: quizUI.selfRated,
      noteOpen: !!quizUI.noteOpen
    };
  }
  function applyQuickPending(p) {
    if (!p) return;
    quizUI.responded = !!p.responded; quizUI.result = p.result; quizUI.selected = Array.isArray(p.selected) ? p.selected.slice() : p.selected;
    quizUI.input = p.input || ''; quizUI.revealed = !!p.revealed; quizUI.selfRated = p.selfRated;
    quizUI.noteOpen = !!p.noteOpen;
  }
  function hydrateQuickPending() {
    if (currentRoute() === 'quick' && quick && quick.pending) applyQuickPending(quick.pending);
  }
  function saveQuickProgress() {
    if (!quick) return;
    quick.updatedAt = Date.now();
    quick.pending = (quizUI.responded || quizUI.revealed) ? quickPendingOf() : null;
    state.quickSession = quick;
    save();
  }

  /* ---------------------------------------------------------------------
     Routing & chrome
     --------------------------------------------------------------------- */
  function currentRoute() {
    var h = location.hash.replace(/^#\/?/, '').split('?')[0];
    return h || 'home';
  }
  function go(hash) {
    if (location.hash === hash) { render(); }
    else { location.hash = hash; }
  }
  function replaceGo(hash) {
    try { history.replaceState(null, '', hash); } catch (e) { location.hash = hash; return; }
    onRouteChange();
  }
  function onRouteChange() {
    closeLightbox();
    closeModal(false);
    resetQuizUI();
    hydrateQuickPending();
    if (ui.menuOpen) closeMenu(false);
    window.scrollTo(0, 0);
    render();
  }
  function injectNavIcons() {
    var icons = { learn: 'learn', home: 'home', roll: 'refresh', bank: 'bank', wrong: 'wrong', stats: 'stats', theme: 'theme', ai: 'ai', api: 'ai' };
    Object.keys(icons).forEach(function (k) {
      var slot = document.querySelector('.sidebar [data-nav="' + k + '"] .nav-ico');
      if (slot) slot.innerHTML = svg(icons[k]);
    });
  }
  function syncChrome(route) {
    document.body.dataset.mode = (route === 'cike' || route === 'quick' || route === 'learn') ? 'focus' : 'app';
    var active = ['learn', 'home', 'roll', 'bank', 'wrong', 'stats'].includes(route) ? route : null;
    $all('.sidebar .nav-item').forEach(function (a) {
      if (a.dataset.nav === active) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    var pending = pendingWrongList().length;
    var badge = $('#nav-wrong-count');
    if (badge) { badge.hidden = pending === 0; badge.textContent = pending > 99 ? '99+' : String(pending); }
    var titles = { learn: '背知识', home: '刻题', roll: '滚动刷题', bank: '题库', wrong: '错题本', stats: '学习数据', summary: '学习结果' };
    var mt = $('#mobile-bar-title'); if (mt) mt.textContent = titles[route] || '刻题';
    var menuBtn = $('.mobile-menu-btn'); if (menuBtn) menuBtn.setAttribute('aria-expanded', ui.menuOpen ? 'true' : 'false');
    renderMobileSheet(route, active, pending);
    var sheet = $('#mobile-sheet'); if (sheet) sheet.hidden = !ui.menuOpen;
  }
  function renderMobileSheet(route, active, pending) {
    var sheet = $('#mobile-sheet'); if (!sheet) return;
    function navLink(id, href, label, iconName, badge) {
      return '<a class="nav-item" href="' + href + '"' + (active === id ? ' aria-current="page"' : '') + '><span class="nav-ico">' + svg(iconName) + '</span><span>' + label + '</span>' + (badge ? '<span class="nav-badge">' + badge + '</span>' : '') + '</a>';
    }
    var badgeHtml = pending ? '<span class="nav-badge">' + (pending > 99 ? '99+' : pending) + '</span>' : '';
    sheet.innerHTML =
      '<div class="mobile-sheet-head"><a class="brand" href="#/home" aria-label="刻题 · 返回首页"><span class="brand-mark" aria-hidden="true"><img src="' + esc(assetUrl('assets/icon.png')) + '" width="32" height="32" alt=""></span><span class="brand-text"><span class="brand-name">刻题</span><span class="brand-scope course-switcher-name">' + esc(CURRENT_COURSE.name) + '</span></span></a><button type="button" class="icon-btn" data-action="close-menu" aria-label="关闭导航菜单">' + svg('close') + '</button></div>' +
      '<nav class="mobile-sheet-nav" aria-label="移动端导航">' +
      '<button class="nav-item nav-course-switch" type="button" data-action="open-course-switch"><span class="nav-ico">' + svg('switch') + '</span><span>切换科目</span><span class="nav-ai-tag">' + esc(CURRENT_COURSE.name) + '</span></button>' +
      navLink('learn', '#/learn', '背知识', 'learn', '') + navLink('home', '#/home', '首页', 'home', '') + navLink('roll', '#/roll', '滚动刷题', 'refresh', '') +
      navLink('bank', '#/bank', '题库', 'bank', '') +
      '<a class="nav-item" href="#/wrong"' + (active === 'wrong' ? ' aria-current="page"' : '') + '><span class="nav-ico">' + svg('wrong') + '</span><span>错题本</span>' + badgeHtml + '</a>' +
      navLink('stats', '#/stats', '学习数据', 'stats', '') +
      '<button class="nav-item" type="button" data-action="open-theme"><span class="nav-ico">' + svg('theme') + '</span><span>主题外观</span></button>' +
      '<button class="nav-item nav-ai" type="button" data-action="open-ai"><span class="nav-ico">' + svg('ai') + '</span><span>AI 答疑</span><span class="nav-ai-tag">DeepSeek</span></button>' +
      '<button class="nav-item nav-api" type="button" data-action="open-ai-api"><span class="nav-ico">' + svg('ai') + '</span><span>API 备用</span><span class="nav-ai-tag">DeepSeek</span></button>' +
      '</nav>' +
      '<div class="mobile-sheet-note">' + ((TOTAL || KTOTAL)
        ? (KTOTAL + ' 条知识点 · ' + TOTAL + ' 道题' + (META.sources && META.sources.length ? ' · ' + META.sources.length + ' 份课程资料整理' : '') + '。<br>学习进度只保存在此浏览器中，无需登录；可在“学习数据”导出备份。')
        : '当前科目还没有题目和知识点，可以切换科目或在题库导入题目。<br>学习进度只保存在此浏览器中，无需登录。') + '</div>';
  }
  /* ---------------------------------------------------------------------
     Home
     --------------------------------------------------------------------- */
  function staticTrackDemo() {
    var pips = '';
    for (var i = 0; i < 10; i++) {
      var cls = 'pip';
      if (i < 3) cls += ' is-done';
      if (i === 3) cls += ' is-current';
      pips += '<span class="' + cls + '"></span>';
    }
    return '<div class="track track-lg" aria-hidden="true">' + pips + '</div>';
  }
  function renderHome() {
    var s = overallStats();
    var ks = kOverallStats();
    var pending = pendingWrongList().length;
    var active = validActiveSession();
    var ksess = state.knowledge.session;
    var kChapters = KCATS.filter(function (c) { return c.count > 0; }).length;
    var dateLine = fmtDateCN(new Date());
    var fact;
    if (ksess && !ksess.done && ksess.queue.length) {
      fact = dateLine + ' · 背知识进行中：' + kScopeName(ksess.scope) + '，本轮还剩 ' + ksess.queue.length + ' 条；全部已背熟 ' + ks.mastered + ' / ' + KTOTAL + ' 条知识点。';
    } else if (KTOTAL > 0 && ks.mastered >= KTOTAL) {
      fact = dateLine + ' · 全部 ' + KTOTAL + ' 条知识点已背熟；想检测掌握程度，再去“滚动刷题”逐组过一遍。';
    } else {
      if (!KTOTAL && !TOTAL) fact = dateLine + ' · 当前科目还没有题目和知识点；可以切换科目，或在题库导入题目。';
      else if (!KTOTAL) fact = dateLine + ' · ' + TOTAL + ' 道题，已练 ' + s.seen + ' 题' + (pending ? '；还有 ' + pending + ' 道错题待订正。' : '；没有待订正的错题。');
      else fact = dateLine + ' · ' + KTOTAL + ' 条知识点，已背熟 ' + ks.mastered + ' 条；' + TOTAL + ' 道题，已练 ' + s.seen + ' 题' + (pending ? '；还有 ' + pending + ' 道错题待订正。' : '；没有待订正的错题。');
    }
    var knowFoot = KTOTAL === 0 ? '背熟后会显示在这里' : (ks.mastered >= KTOTAL ? '全部知识点已背熟，可再复习一遍' : '还剩 ' + Math.max(0, KTOTAL - ks.mastered) + ' 条未背熟，一条条来');
    var qp = quickProgressPanel();
    return '<div class="home-wrap">' +
      '<header class="home-head"><h1>今天，先背熟几条知识点。</h1><p class="home-fact">' + esc(fact) + '</p></header>' +
      '<section class="tile-row" aria-label="学习概况">' +
        '<div class="count-tile"><span class="count-label">知识点总量</span><div class="count-value">' + KTOTAL + '<small>条</small></div><span class="count-foot">' + (KTOTAL > 0 ? '覆盖 ' + kChapters + ' 章 · 直接显示，逐条背诵' : '当前科目还没有知识点') + '</span></div>' +
        '<div class="count-tile"><span class="count-label">已背熟知识点</span><div class="count-value">' + ks.mastered + '<small>条</small></div><span class="count-foot">' + knowFoot + '</span></div>' +
        '<div class="count-tile"><span class="count-label">已练题目</span><div class="count-value">' + s.seen + '<small>题</small></div><span class="count-foot">' + (TOTAL > 0 ? '共 ' + TOTAL + ' 题 · 已掌握 ' + s.mastered + ' 题' : '当前科目还没有题目') + '</span></div>' +
        '<div class="count-tile' + (pending > 0 ? ' is-warn' : '') + '"><span class="count-label">待订正错题</span><div class="count-value">' + pending + '<small>道</small></div><span class="count-foot">' + (pending > 0 ? '连续答对 2 次后自动移出' : '错题本目前是空的') + '</span></div>' +
      '</section>' +
      '<div class="home-grid">' +
        (qp ? '<div class="span-12">' + qp + '</div>' : '') +
        '<div class="span-9">' + renderKnowledgeHomePanel(ksess) + '</div>' +
        '<div class="span-3">' + renderKnowledgeRulePanel() + '</div>' +
        '<div class="span-6">' + homeRollPanel(active, recommendedUnit(null)) + '</div>' +
        '<div class="span-6">' + renderRecentPanel(3) + '</div>' +
        '<div class="span-12">' + renderChapterPanel() + '</div>' +
      '</div>' +
      '<p class="home-foot">' + homeFootText(kChapters) + '</p>' +
    '</div>';
  }
  function homeFootText(kChapters) {
    var bits = [];
    if (KTOTAL > 0) bits.push(KTOTAL + ' 条知识点' + (kChapters ? '按 ' + kChapters + ' 个章节整理' : '') + '，直接显示、逐条背诵');
    if (TOTAL > 0) {
      var srcN = META.sources && META.sources.length ? META.sources.length : 0;
      var revN = META.revisions && META.revisions.length ? META.revisions.length : 0;
      bits.push('题库入库 ' + TOTAL + ' 题' + (srcN ? '，来自 ' + srcN + ' 份课程资料' : '') + (revN ? '，' + revN + ' 处原卷答案/计算已订正' : ''));
    }
    var text = bits.length ? bits.join('；') + '。' : '当前科目还没有内容，可以切换科目，或在题库导入题目。';
    if (CURRENT_COURSE && CURRENT_COURSE.id === 'ai') text += '详细记录见随附的《题库说明》与《知识清单》。';
    return esc(text);
  }
  function renderKnowledgeHomePanel(s) {
    if (!KTOTAL) {
      return '<section class="active-panel know-panel is-idle" aria-labelledby="active-title">' +
        '<div class="active-head"><div><h2 id="active-title">背知识</h2><p class="active-sub">当前科目还没有知识点。</p></div><span class="pill pill-neutral">暂无内容</span></div>' +
        '<div class="active-body"><div class="empty-well"><span>可以切换科目；新增科目时附上知识点，或先到题库刷题。</span><div class="k-actions"><button type="button" class="btn small" data-action="open-course-switch">切换科目</button><a class="btn small" href="#/bank">去题库</a></div></div></div>' +
      '</section>';
    }
    if (s && !s.done && s.queue.length) {
      var card = kGet(currentKnowledgeId(s)); if (!card) return '';
      var kcat = KCATMAP.get(card.category) || {};
      var total = s.total || s.queue.length, left = s.queue.length, done = Math.max(0, total - left), pct = total ? Math.round(done / total * 100) : 0;
      return '<section class="active-panel know-panel" aria-labelledby="active-title">' +
        '<div class="active-head"><div><h2 id="active-title">继续背知识：' + esc(kScopeName(s.scope)) + '</h2><p class="active-sub">本轮还剩 <strong>' + left + '</strong> 条 · 已背熟 <strong>' + done + ' / ' + total + '</strong> 条</p></div><span class="pill pill-teal">背知识</span></div>' +
        '<div class="active-body"><div class="learn-bar" role="progressbar" aria-valuemin="0" aria-valuemax="' + total + '" aria-valuenow="' + done + '" aria-label="本轮背知识进度"><i style="width:' + pct + '%"></i></div>' +
          '<div class="k-peek"><div class="k-peek-meta">' + esc(kMetaLine(kcat, card)) + '</div><div class="k-peek-title">正在背：' + esc(card.title) + '</div><p class="k-peek-text">' + esc(card.points[0]) + '</p></div>' +
          '<div class="active-actions"><button type="button" class="btn primary lg" data-action="resume-learn">' + svg('learn') + '继续背知识</button>' + (s.scope !== 'all' ? '<button type="button" class="btn ghost small" data-action="learn-all">背全部未掌握</button>' : '') + '<span class="active-hint">进度已自动保存</span></div>' +
        '</div></section>';
    }
    var recScope = recommendedKnowledgeScope();
    if (recScope) {
      var cat = KCATMAP.get(recScope) || { name: kScopeName(recScope) };
      var st = kScopeStats(recScope);
      var first = kScopeCards(recScope).filter(function (c) { return !kIsMastered(c.id); })[0];
      if (first) {
        var remain = Math.max(0, st.total - st.mastered);
        var kAll = kOverallStats();
        var idleTitle = recScope === 'all' ? '从剩余知识点开始背' : '从下一章开始背熟';
        return '<section class="active-panel know-panel is-idle" aria-labelledby="active-title">' +
          '<div class="active-head"><div><h2 id="active-title">' + idleTitle + '</h2><p class="active-sub">推荐：<strong>' + esc(cat.name) + '</strong> · 还剩 ' + remain + ' 条未背熟（共 ' + st.total + ' 条）</p></div><span class="pill pill-neutral">直接显示 · 逐条背</span></div>' +
          '<div class="active-body"><div class="learn-bar" role="progressbar" aria-valuemin="0" aria-valuemax="' + KTOTAL + '" aria-valuenow="' + kAll.mastered + '" aria-label="背知识总进度"><i style="width:' + (KTOTAL ? Math.round(kAll.mastered / KTOTAL * 100) : 0) + '%"></i></div>' +
            '<div class="k-peek"><div class="k-peek-meta">' + esc(kMetaLine(cat, first)) + '</div><div class="k-peek-title">' + esc(first.title) + '</div><p class="k-peek-text">' + esc(first.points[0]) + '</p></div>' +
            '<div class="active-actions"><button type="button" class="btn primary lg" data-action="start-learn-recommended">' + svg('learn') + '开始背知识</button><button type="button" class="btn ghost small" data-action="learn-all">背全部未掌握</button><span class="active-hint">点“会了”进入下一条</span></div>' +
          '</div></section>';
      }
    }
    return '<section class="active-panel know-panel" aria-labelledby="active-title">' +
      '<div class="active-head"><div><h2 id="active-title">知识点已全部背熟</h2><p class="active-sub">全部 ' + KTOTAL + ' 条知识点都已标记为“会了”。可以再复习一遍，或去滚动刷题检测。</p></div><span class="pill pill-pos">全部背熟</span></div>' +
      '<div class="active-body"><div class="active-actions"><button type="button" class="btn primary lg" data-action="learn-review-all">再复习全部一遍</button><a class="btn ghost small" href="#/roll">去滚动刷题</a></div></div></section>';
  }
  function renderKnowledgeRulePanel() {
    return '<section class="panel rule-panel" aria-labelledby="rules-title">' +
      '<h2 class="panel-title" id="rules-title">背知识怎么做</h2>' +
      '<ol class="steps">' +
        '<li><div><strong>直接显示</strong><span>展开全部要点，直接读背。</span></div></li>' +
        '<li><div><strong>Enter · 会了</strong><span>记为已背熟，自动保存并进入下一条。</span></div></li>' +
        '<li><div><strong>Backspace · 还不熟</strong><span>排到本轮末尾，稍后再出现。</span></div></li>' +
        '<li><div><strong>← → · 切换</strong><span>前后翻看当前队列，不改变背熟结果。</span></div></li>' +
      '</ol>' +
      '<p class="rule-note">进度自动保存；在首页点“继续背知识”可接着背。</p>' +
      '<p class="rule-foot">背熟后再去滚动刷题检测。</p>' +
    '</section>';
  }
  function homeRollPanel(s, rec) {
    if (s) {
      return '<section class="panel roll-teaser" aria-labelledby="roll-home-title">' +
        '<div class="roll-mini-head"><h2 class="panel-title" id="roll-home-title">滚动刷题进行中</h2><span class="pill pill-teal">' + phaseLabel(s.phase) + '</span></div>' +
        '<p class="roll-mini-sub"><strong>' + esc(s.title) + '</strong> · ' + esc(s.unitLabel) + '</p>' + renderTrack(s, true) + trackLegendHtml() +
        '<p class="roll-mini-desc">' + sessionProgressLine(s) + '</p>' +
        '<div class="roll-mini-actions"><button type="button" class="btn" data-action="resume-cike">' + svg('play') + '继续滚动</button><button type="button" class="btn ghost small" data-action="open-category" data-cat="' + esc(s.catId || ((QMAP.get(s.ids[0]) || {}).category || '')) + '">换一组</button></div>' +
      '</section>';
    }
    if (!rec || !rec.unit) {
      return '<section class="panel roll-teaser" aria-labelledby="roll-home-title">' +
        '<div class="roll-mini-head"><h2 class="panel-title" id="roll-home-title">用滚动刷题检测</h2><span class="pill pill-neutral">暂无题目</span></div>' +
        '<p class="roll-mini-desc">当前科目还没有可滚动的题目。可以在题库导入题目，或切换科目。</p>' +
        '<div class="roll-mini-actions"><button type="button" class="btn small" data-action="open-course-switch">切换科目</button><a class="btn ghost small" href="#/bank">去题库</a></div>' +
      '</section>';
    }
    var u = rec.unit;
    return '<section class="panel roll-teaser" aria-labelledby="roll-home-title">' +
      '<div class="roll-mini-head"><h2 class="panel-title" id="roll-home-title">用滚动刷题检测</h2><span class="pill pill-neutral">准备好再开始</span></div>' +
      '<p class="roll-mini-sub">推荐：<strong>' + esc(rec.cat.name) + ' · ' + esc(u.label) + '</strong>（' + esc(u.range) + '）</p>' + staticTrackDemo() + trackLegendHtml() +
      '<p class="roll-mini-desc">新学 → 滚动强化 → 结课复习：先学完整组，再按顺序统一回刷一遍，最后打乱重测。</p>' +
      '<div class="roll-mini-actions"><button type="button" class="btn" data-action="start-recommended-roll">' + svg('play') + '开始滚动这一组</button><a class="btn ghost small" href="#/roll">滚动刷题页</a></div>' +
    '</section>';
  }
  function trackLegendHtml() {
    return '<div class="track-legend" aria-hidden="true"><span><i class="lg-dot is-done"></i>已通过</span><span><i class="lg-dot is-current"></i>当前</span><span><i class="lg-dot is-requeue"></i>回炉</span></div>';
  }
  function phaseGuideHtml(current) {
    var steps = [['new', '新学', '先学完整组，答对才通过'], ['reinforce', '滚动强化', '整组按顺序回刷，答错回炉'], ['review', '结课复习', '整组打乱再测，错题回炉']];
    return '<div class="phase-guide" aria-label="滚动流程">' + steps.map(function (st) {
      return '<div class="phase-step' + (current === st[0] ? ' is-current' : '') + '"><span class="phase-k">' + st[1] + '</span><span class="phase-v">' + st[2] + '</span></div>';
    }).join('') + '</div>';
  }
  function renderRulesPanel() {
    return '<section class="panel rule-panel" aria-labelledby="rules-title">' +
      '<h2 class="panel-title" id="rules-title">一组题怎么滚</h2>' +
      '<ol class="steps">' +
        '<li><div><strong>新学</strong><span>先按顺序学完整组；答错看解析后重答本题，答对才通过。</span></div></li>' +
        '<li><div><strong>滚动强化</strong><span>整组学完后，统一按顺序回刷一遍；答错排到本轮末尾。</span></div></li>' +
        '<li><div><strong>结课复习</strong><span>整组打乱再测；错题回到本轮末尾。</span></div></li>' +
      '</ol>' +
      '<p class="rule-foot">滚动强化中答对自动推进，答错才停下来。</p>' +
    '</section>';
  }
  function sessionRowHtml(s) {
    var title = s.kind === 'cike' ? (s.title + ' · ' + (s.unitLabel || '')) : s.title;
    var acc = s.attempts ? pctText(s.accuracy) : '—';
    return '<div class="session-row"><div class="session-main"><strong>' + esc(title) + '</strong><span>' + (s.kind === 'cike' ? '滚动' : '速刷') + ' · ' + fmtRelative(s.at) + ' · 用时 ' + fmtDuration(s.seconds) + ' · 作答 ' + s.attempts + ' 次</span></div><div class="session-side"><strong>' + acc + '</strong><span>正确率</span></div></div>';
  }
  function renderRecentPanel(limit) {
    var slots = '';
    for (var i = 0; i < limit; i++) {
      if (state.sessions[i]) slots += sessionRowHtml(state.sessions[i]);
      else slots += '<div class="session-slot-empty">' + (i === 0 ? '完成第一组滚动后，这里会出现你的第一条记录' : '完成下一组后，这里会多一条记录') + '</div>';
    }
    return '<section class="panel recent-panel" aria-labelledby="recent-title">' +
      '<div class="panel-head"><h2 class="panel-title" id="recent-title">最近完成</h2><span class="panel-meta">共 ' + state.sessions.length + ' 次</span></div>' +
      '<div class="recent-slots">' + slots + '</div>' +
    '</section>';
  }
  function renderSourcePanel() {
    var entries = Object.keys(META.bySource || {}).map(function (k) { return { name: k, count: META.bySource[k] }; });
    entries.sort(function (a, b) { return b.count - a.count; });
    if (!entries.length) {
      var msg = TOTAL ? '当前题库来自外部导入，暂无来源统计。' : '当前科目还没有题目。可以在题库导入题目，或切换科目。';
      return '<section class="panel" aria-labelledby="source-title">' +
        '<div class="panel-head"><h2 class="panel-title" id="source-title">题库来源</h2><span class="panel-meta">' + TOTAL + ' 题</span></div>' +
        '<div class="empty-well"><span>' + msg + '</span>' + (TOTAL ? '' : '<div class="k-actions"><button type="button" class="btn small" data-action="open-course-switch">切换科目</button></div>') + '</div>' +
      '</section>';
    }
    var max = Math.max.apply(null, entries.map(function (e) { return e.count; })) || 1;
    var rawN = META.dedupe ? (Number(META.dedupe.rawTotal) || 0) : 0;
    var removedN = META.dedupe ? (Number(META.dedupe.removed) || 0) : 0;
    var revN = META.revisions ? META.revisions.length : 0;
    var notes = [];
    if (rawN) notes.push('原始候选 ' + rawN + ' 条，合并或剔除 ' + removedN + ' 条重复与冲突');
    if (revN) notes.push(revN + ' 处原卷答案已订正');
    return '<section class="panel" aria-labelledby="source-title">' +
      '<div class="panel-head"><h2 class="panel-title" id="source-title">题库来源</h2><span class="panel-meta">' + TOTAL + ' 题</span></div>' +
      '<div class="source-list">' + entries.map(function (e) {
        return '<div class="source-row"><span class="source-name">' + esc(e.name) + '</span><span class="source-val">' + e.count + ' 题<small>' + pctText(TOTAL ? e.count / TOTAL : 0) + '</small></span><div class="bar-track"><i style="width:' + Math.round(e.count / max * 100) + '%"></i></div></div>';
      }).join('') + '</div>' +
      (notes.length ? '<p class="source-note">' + notes.join('；') + '。</p>' : '') +
    '</section>';
  }
  function renderChapterPanel() {
    var size = getUnitSize();
    var cats = KCATS.length ? KCATS : CATS;
    if (!cats.length) {
      return '<section class="panel chapter-panel" aria-labelledby="chapter-title">' +
        '<div class="panel-head"><h2 class="panel-title" id="chapter-title">按章节学习</h2><div class="chapter-tools"><span class="tool-label">0 章 · 0 条知识点 · 0 道题</span></div></div>' +
        '<div class="empty-well"><span>当前科目还没有章节内容。可以切换科目，或在题库导入题目。</span><div class="k-actions"><button type="button" class="btn small" data-action="open-course-switch">切换科目</button><a class="btn small" href="#/bank">去题库</a></div></div>' +
      '</section>';
    }
    return '<section class="panel chapter-panel" aria-labelledby="chapter-title">' +
      '<div class="panel-head"><h2 class="panel-title" id="chapter-title">按章节学习</h2><div class="chapter-tools"><span class="tool-label">' + cats.length + ' 章 · ' + KTOTAL + ' 条知识点 · ' + TOTAL + ' 道题</span><a class="link-btn" href="#/bank">在题库中查看全部</a></div></div>' +
      '<div class="chapter-grid">' + cats.map(function (kc) {
        var c = CATMAP.get(kc.id) || {};
        var qCount = Number(c.count) || 0;
        var ks = kScopeStats(kc.id), pr = catProgress(kc.id, size);
        var pct = ks.total ? Math.round(ks.pct * 100) : 0;
        return '<button type="button" class="chapter-item" data-action="open-category" data-cat="' + esc(kc.id) + '">' +
          '<div class="chapter-item-top"><span class="chapter-name">' + esc(kc.name) + '</span><span class="chapter-count">' + ks.total + ' 条知识点</span></div>' +
          '<div class="chapter-desc">' + esc(kc.desc || c.desc || '') + '</div>' +
          '<div class="chapter-progress"><div class="bar-track"><i style="width:' + pct + '%"></i></div><span>背熟 ' + ks.mastered + '/' + ks.total + ' · 题目 ' + pr.seen + '/' + qCount + '</span></div>' +
        '</button>';
      }).join('') + '</div>' +
    '</section>';
  }

  /* ---------------------------------------------------------------------
     背知识 (Learn) — default screen, direct display, one by one
     --------------------------------------------------------------------- */
  function knowledgeTrackHtml(s) {
    var order = (s.order && s.order.length) ? s.order : (s.queue || []).slice();
    var queueSet = new Set(s.queue || []), againSet = new Set(s.againIds || []);
    var currentId = (!s.done && s.queue && s.queue.length) ? currentKnowledgeId(s) : null;
    var html = '';
    order.forEach(function (id) {
      var cls = 'pip';
      if (id === currentId) cls += ' is-current';
      else if (!queueSet.has(id)) cls += ' is-done';
      else if (againSet.has(id)) cls += ' is-requeue';
      html += '<span class="' + cls + '"></span>';
    });
    var left = (s.queue || []).length, total = order.length, doneN = Math.max(0, total - left);
    var label = '知识轨道：共 ' + total + ' 条，已背熟 ' + doneN + ' 条，还剩 ' + left + ' 条';
    return '<div class="track track-lg learn-track' + (total > 20 ? ' track-dense' : '') + '" role="img" aria-label="' + esc(label) + '">' + html + '</div>';
  }
  function knowledgeLegendHtml() {
    return '<div class="track-legend" aria-hidden="true"><span><i class="lg-dot is-done"></i>已背熟</span><span><i class="lg-dot is-current"></i>当前</span><span><i class="lg-dot is-requeue"></i>还不熟</span></div>';
  }
  function aiTopButton() {
    return '<button type="button" class="btn ghost small focus-ai" data-action="open-ai" title="打开或关闭 DeepSeek 答疑（单按 Ctrl）" aria-label="AI 答疑">' + svg('ai') + '<span>AI 答疑</span><kbd class="focus-kbd">Ctrl</kbd></button>';
  }
  function learnFocusTop(scope) {
    return '<header class="focus-top"><button type="button" class="focus-brand" data-action="learn-exit" aria-label="退出背知识，回到首页">' + MARK_SMALL + '<span>刻题</span></button><div class="focus-title"><strong>背知识</strong>' + esc(kScopeName(scope)) + '</div><button type="button" class="btn ghost small focus-tool" data-action="open-learn-scope">换章节</button>' + aiTopButton() + '<button type="button" class="btn ghost small focus-exit" data-action="learn-exit">退出</button></header>';
  }
  function renderLearn() {
    if (!KTOTAL) {
      return '<div class="focus-shell learn-focus" data-route="learn">' + learnFocusTop('all') + '<main class="focus-body learn-body"><div class="empty-panel"><div class="empty-well"><h1 class="k-title">背知识</h1><span>当前科目还没有知识点。可以切换科目，或在首页新增科目时附上知识点数据。</span><div class="k-actions"><button type="button" class="btn" data-action="open-course-switch">切换科目</button><button type="button" class="btn ghost" data-action="learn-exit">返回首页</button></div></div></div></main></div>';
    }
    ensureKnowledgeSession();
    var s = state.knowledge.session;
    if (!s) {
      return '<div class="focus-shell learn-focus" data-route="learn">' + learnFocusTop('all') + '<main class="focus-body learn-body"><div class="empty-panel"><div class="empty-well"><h1 class="k-title">背知识</h1><span>知识点数据没有加载成功，请确认 assets/knowledge.js 存在。</span></div></div></main></div>';
    }
    var scope = s.scope, st = kScopeStats(scope);
    var left = s.queue.length, total = (s.order && s.order.length) || s.total || 0, masteredRound = Math.max(0, total - left);
    var body = '', hints = '';
    if (s.done || !left) {
      var secs = Math.max(1, Math.round((Date.now() - s.startedAt) / 1000));
      var nextScope = nextKnowledgeScope(scope);
      var nextCat = nextScope ? KCATMAP.get(nextScope) : null;
      var title = scope === 'all' ? '全部知识点都背熟了。' : (kScopeName(scope) + '，背熟了。');
      var primary = nextScope
        ? '<button type="button" class="btn primary lg" data-action="learn-next" data-scope="' + esc(nextScope) + '">背下一章：' + esc((nextCat || {}).name || kScopeName(nextScope)) + '</button>'
        : '<button type="button" class="btn primary lg" data-action="learn-review" data-scope="' + esc(scope) + '">再复习' + (scope === 'all' ? '全部' : '这一章') + '一遍</button>';
      var secondary = nextScope
        ? '<button type="button" class="btn" data-action="learn-review" data-scope="' + esc(scope) + '">再复习这一遍</button>'
        : '<a class="btn" href="#/roll">去滚动刷题检测</a>';
      body = '<section class="k-card k-done" aria-labelledby="k-title">' +
        '<div class="k-top"><div class="k-meta"><span>' + esc(kScopeName(scope)) + '</span><i class="sep"></i><span>本轮完成</span></div><span class="pill pill-pos">已背熟</span></div>' +
        '<h1 class="k-title" id="k-title">' + esc(title) + '</h1>' +
        '<p class="k-lead">' + (scope === 'all' ? '全部 ' : '本章 ') + st.total + ' 条知识点都已标记为“会了”。' + (s.again ? '本轮有 ' + s.again + ' 次“还不熟”回看，多背一遍就记住了。' : '本轮没有回看，一遍通过。') + '</p>' +
        '<div class="k-done-stats">' +
          '<div><span>本轮背熟</span><strong>' + masteredRound + '<small>条</small></strong></div>' +
          '<div><span>回看次数</span><strong>' + s.again + '<small>次</small></strong></div>' +
          '<div><span>本轮用时</span><strong>' + fmtDuration(secs).replace(' ', '') + '</strong></div>' +
        '</div>' +
        '<div class="k-actions">' + primary + secondary + '</div>' +
      '</section>';
    } else {
      var curId = currentKnowledgeId(s);
      var c = kGet(curId);
      if (!c) { markKnowledge(true); return ''; }
      var cat = KCATMAP.get(c.category) || {};
      var idx = Math.max(0, s.queue.indexOf(curId));
      var navHtml = '<div class="k-nav"><button type="button" class="btn small ghost" data-action="k-prev"' + (left <= 1 ? ' disabled' : '') + '>' + svg('arrowLeft') + '上一条</button><span class="k-nav-pos">第 ' + (idx + 1) + ' / ' + left + ' 条</span><button type="button" class="btn small ghost" data-action="k-next"' + (left <= 1 ? ' disabled' : '') + '>下一条' + svg('chevron') + '</button></div>';
      var knownLabel = '会了，下一条';
      var againLabel = left === 1 ? '还不熟，再读一遍' : '还不熟，回头再背';
      var hint = left === 1 ? '本轮只剩这一条了：再读一遍，确认记住后点“会了”。' : '点“还不熟”会把它放到本轮末尾；本轮还剩 ' + left + ' 条。';
      var tip = c.tip ? '<div class="k-tip"><span class="k-tip-label">记忆钩子 / 易错点</span><p>' + esc(c.tip) + '</p></div>' : '';
      var kMedia = renderMediaGallery(mediaListOf(c.image, c.images), 'k-media', c.title + ' 示意图');
      body = '<article class="k-card" data-kid="' + c.id + '" aria-labelledby="k-title">' +
        '<div class="k-top"><div class="k-meta"><span>' + esc(cat.name || '') + '</span>' + (c.topic && c.topic !== cat.name ? '<i class="sep"></i><span>' + esc(c.topic) + '</span>' : '') + '</div><span class="k-counter">本轮还剩 ' + left + ' / ' + total + ' 条</span></div>' +
        '<h1 class="k-title" id="k-title">' + esc(c.title) + '</h1>' +
        '<ul class="k-points">' + c.points.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul>' +
        kMedia + tip + navHtml +
        '<div class="k-actions"><button type="button" class="btn primary lg" data-action="k-known">' + svg('check') + knownLabel + '</button><button type="button" class="btn lg" data-action="k-again">' + svg('refresh') + againLabel + '</button><span class="k-hint">' + esc(hint) + '</span></div>' +
      '</article>';
      hints = '<p class="key-hints learn-hints"><span><kbd>Enter</kbd> 会了</span><span><kbd>Backspace</kbd> 还不熟</span><span><kbd>←</kbd> <kbd>→</kbd> 切换</span><span><kbd>Esc</kbd> 退出</span><span>进度自动保存 · 顶部可换章节</span></p>';
    }
    var head = '<div class="study-head">' + knowledgeTrackHtml(s) + knowledgeLegendHtml() +
      '<div class="study-status"><span>本轮已背熟 <strong>' + masteredRound + '</strong> / ' + total + ' 条 · 还剩 <strong>' + left + '</strong> 条</span><span class="status-extra">' + esc(kScopeName(scope)) + '累计 ' + st.mastered + ' / ' + st.total + ' 条</span></div></div>';
    return '<div class="focus-shell learn-focus" data-route="learn">' + learnFocusTop(scope) +
      '<main class="focus-body learn-body">' + head + body + hints + '</main></div>';
  }
  function learnScopeModalHtml() {
    var cur = state.knowledge.session, activeScope = cur && !cur.done ? cur.scope : null;
    var rows = [{ id: 'all', name: '全部章节', desc: (KCATS.length ? '按 ' + KCATS.length + ' 个章节顺序，' : '') + '背诵所有还没背熟的知识点', st: kOverallStats() }];
    KCATS.forEach(function (c) { rows.push({ id: c.id, name: c.name, desc: c.desc || '', st: kScopeStats(c.id) }); });
    var list = rows.map(function (r) {
      var isActive = activeScope === r.id;
      var allDone = r.st.total > 0 && r.st.mastered >= r.st.total;
      var side = isActive
        ? '<span class="pill pill-teal">进行中</span><span class="unit-badge">本轮还剩 ' + cur.queue.length + ' 条</span>'
        : '<span class="unit-badge">已背熟 ' + r.st.mastered + ' / ' + r.st.total + ' 条</span>' + (allDone ? '<span class="pill pill-pos">全部背熟</span>' : '');
      return '<button type="button" class="unit-row' + (isActive ? ' is-active' : '') + '" data-action="learn-pick-scope" data-scope="' + esc(r.id) + '">' +
        '<span class="unit-main"><span class="unit-title">' + esc(r.name) + '</span><span class="unit-sub">' + esc(r.desc) + '</span></span>' +
        '<span class="unit-side">' + side + '</span><span class="chev">' + svg('chevron') + '</span></button>';
    }).join('');
    return '<div class="modal-overlay" data-overlay="1"><section class="modal wide" role="dialog" aria-modal="true" aria-labelledby="scope-modal-title">' +
      '<div class="modal-head"><div><h2 id="scope-modal-title">换章节</h2><p class="modal-sub">选择要背的范围：已背熟的条目会自动跳过；若全部背熟，则进入整章复习。</p></div><button type="button" class="icon-btn modal-close" data-action="close-modal" aria-label="关闭">' + svg('close') + '</button></div>' +
      '<div class="modal-body"><div class="unit-list">' + list + '</div></div>' +
      '<div class="modal-foot"><span class="foot-note">换章节会开始新的一轮队列；已背熟的进度不会丢失。每条点“会了”才会计入已背熟。</span></div>' +
    '</section></div>';
  }

  /* ---------------------------------------------------------------------
     滚动刷题 hub (Roll) — explicit entry, after 背知识
     --------------------------------------------------------------------- */
  function renderRoll() {
    var active = validActiveSession();
    var rec = recommendedUnit(null);
    var panel;
    if (active) {
      panel = '<section class="active-panel" aria-labelledby="roll-title">' +
        '<div class="active-head"><div><h2 id="roll-title">继续滚动：' + esc(active.title) + '</h2><p class="active-sub"><strong>' + esc(active.unitLabel) + '</strong> · ' + phaseLabel(active.phase) + '</p></div><span class="pill pill-teal">进行中</span></div>' +
        '<div class="active-body">' + renderTrack(active, true) + trackLegendHtml() + '<div class="active-stats">' + sessionProgressLine(active) + '</div>' + phaseGuideHtml(active.phase) +
        '<div class="active-actions"><button type="button" class="btn primary lg" data-action="resume-cike">' + svg('play') + '继续滚动学习</button><button type="button" class="btn ghost small" data-action="open-category" data-cat="' + esc(active.catId || ((QMAP.get(active.ids[0]) || {}).category || '')) + '">查看章节分组</button><span class="active-hint">进度已自动保存</span></div></div>' +
      '</section>';
    } else if (rec && rec.unit) {
      var u = rec.unit;
      panel = '<section class="active-panel is-idle" aria-labelledby="roll-title">' +
        '<div class="active-head"><div><h2 id="roll-title">从下一组开始滚动检测</h2><p class="active-sub">推荐：<strong>' + esc(rec.cat.name) + ' · ' + esc(u.label) + '</strong>（' + esc(u.range) + '，共 ' + u.ids.length + ' 题）</p></div><span class="pill pill-neutral">词刻式滚动</span></div>' +
        '<div class="active-body">' + staticTrackDemo() + trackLegendHtml() + '<div class="active-stats">先学完整组，再按顺序滚动强化一遍，最后结课复习。不会每学一道题就整轮回刷，学完整组后统一滚动。</div>' + phaseGuideHtml(null) +
        '<div class="active-actions"><button type="button" class="btn primary lg" data-action="start-recommended-roll">' + svg('play') + '开始这一组</button><button type="button" class="btn ghost small" data-action="open-category" data-cat="' + esc(rec.cat.id) + '">另选一组</button><span class="active-hint">' + unitTimeHint(u.ids.length) + '</span></div></div>' +
      '</section>';
    } else {
      panel = '<section class="active-panel is-idle" aria-labelledby="roll-title">' +
        '<div class="active-head"><div><h2 id="roll-title">滚动刷题</h2><p class="active-sub">当前科目还没有可滚动的题目。</p></div><span class="pill pill-neutral">暂无题目</span></div>' +
        '<div class="active-body"><div class="active-actions"><button type="button" class="btn primary lg" data-action="open-course-switch">' + svg('switch') + '切换科目</button><a class="btn ghost small" href="#/bank">去题库</a></div></div>' +
      '</section>';
    }
    return '<div class="page roll-page">' +
      '<div class="page-head"><div><h1>滚动刷题</h1><p class="page-sub">准备好再用滚动检测：每组按“新学 → 滚动强化 → 结课复习”循环。先学完整组，再统一按顺序滚动强化，最后打乱做结课复习；答对自动推进，答错回到本轮末尾。建议先去“背知识”把知识点背熟，再回来滚动。</p></div><div class="page-actions"><a class="btn" href="#/learn">' + svg('learn') + '先去背知识</a></div></div>' +
      '<div class="roll-grid"><div class="span-8">' + panel + '</div><div class="span-4">' + rollRulesPanel() + '</div><div class="span-12">' + rollChapterPanel() + '</div></div>' +
    '</div>';
  }
  function rollRulesPanel() {
    return '<section class="panel rule-panel" aria-labelledby="roll-rules-title">' +
      '<h2 class="panel-title" id="roll-rules-title">一组题怎么滚</h2>' +
      '<ol class="steps">' +
        '<li><div><strong>新学</strong><span>先按顺序学完整组；答错看解析后重答本题，答对才通过。</span></div></li>' +
        '<li><div><strong>滚动强化</strong><span>整组学完后统一按顺序回刷一遍；答对自动推进，答错排到本轮末尾。</span></div></li>' +
        '<li><div><strong>结课复习</strong><span>整组打乱再测；答错的题回到本轮末尾，直到答对。</span></div></li>' +
      '</ol>' +
      '<p class="rule-foot">滚动只用于检测，不替代背知识；一组 ' + getUnitSize() + ' 题，' + unitTimeHint(getUnitSize()) + '。每组题量可在“学习数据”调整。</p>' +
    '</section>';
  }
  function rollChapterPanel() {
    var size = getUnitSize();
    if (!CATS.length) {
      return '<section class="panel chapter-panel" aria-labelledby="roll-chapter-title">' +
        '<div class="panel-head"><h2 class="panel-title" id="roll-chapter-title">按章节选择滚动分组</h2><div class="chapter-tools"><span class="tool-label">每组 ' + size + ' 题</span></div></div>' +
        '<div class="empty-well"><span>当前科目还没有可滚动的题目。可以切换科目，或在题库导入题目。</span><div class="k-actions"><button type="button" class="btn small" data-action="open-course-switch">切换科目</button><a class="btn small" href="#/bank">去题库</a></div></div>' +
      '</section>';
    }
    return '<section class="panel chapter-panel" aria-labelledby="roll-chapter-title">' +
      '<div class="panel-head"><h2 class="panel-title" id="roll-chapter-title">按章节选择滚动分组</h2><div class="chapter-tools"><span class="tool-label">每组 ' + size + ' 题</span><a class="link-btn" href="#/stats">调整每组题量</a></div></div>' +
      '<div class="chapter-grid">' + CATS.map(function (c) {
        var pr = catProgress(c.id, size), pct = pr.units ? Math.round(pr.done / pr.units * 100) : 0;
        return '<button type="button" class="chapter-item" data-action="open-category" data-cat="' + esc(c.id) + '">' +
          '<div class="chapter-item-top"><span class="chapter-name">' + esc(c.name) + '</span><span class="chapter-count">' + c.count + ' 题 · ' + pr.units + ' 组</span></div>' +
          '<div class="chapter-desc">' + esc(c.desc) + '</div>' +
          '<div class="chapter-progress"><div class="bar-track"><i style="width:' + pct + '%"></i></div><span>完成 ' + pr.done + '/' + pr.units + ' 组 · 已练 ' + pr.seen + ' 题</span></div>' +
        '</button>';
      }).join('') + '</div>' +
    '</section>';
  }
  function renderTrack(s, large) {
    var n = s.ids.length, current = -1, requeued = new Set();
    if (s.phase === 'new') current = s.learnedCount;
    else if (s.phase === 'reinforce' || s.phase === 'review') {
      var queue = s.phase === 'reinforce' ? s.reinforceQueue : s.reviewQueue;
      var pos = s.phase === 'reinforce' ? s.reinforcePos : s.reviewPos;
      current = queue[pos];
      // 只有本轮已经答错、被排到末尾再次出现的题才标“回炉”，不把正常等待的题也染成橙色。
      var seenInRound = new Set();
      for (var p = 0; p < pos; p++) seenInRound.add(queue[p]);
      for (var f = pos + 1; f < queue.length; f++) { if (seenInRound.has(queue[f])) requeued.add(queue[f]); }
    }
    var html = '';
    for (var i = 0; i < n; i++) {
      var cls = 'pip', learned = i < s.learnedCount;
      if (s.phase === 'new') {
        if (learned) cls += ' is-done';
      } else {
        if (requeued.has(i)) cls += ' is-requeue';
        else if (learned) cls += ' is-done';
      }
      if (i === current) cls += ' is-current';
      html += '<span class="' + cls + '"></span>';
    }
    var label = trackAria(s);
    return '<div class="track' + (large ? ' track-lg' : '') + '" role="img" aria-label="' + esc(label) + '">' + html + '</div>';
  }
  function trackAria(s) {
    var n = s.ids.length;
    if (s.phase === 'new') return '滚动轨道：已通过 ' + s.learnedCount + ' 题，共 ' + n + ' 题；当前新学第 ' + (s.learnedCount + 1) + ' 题';
    if (s.phase === 'reinforce') return '滚动轨道：滚动强化，已学 ' + s.learnedCount + ' 题，本轮队列 ' + s.reinforceQueue.length + ' 题';
    return '滚动轨道：结课复习，已学 ' + n + ' 题，本轮队列 ' + s.reviewQueue.length + ' 题';
  }

  /* ---------------------------------------------------------------------
     Bank
     --------------------------------------------------------------------- */
  var BANK_STATUS = { all: '全部状态', unseen: '未练', seen: '已练', mastered: '已掌握', wrong: '待订正错题', fav: '收藏' };
  function normalizeSearch(s) { return String(s || '').toLowerCase().replace(/\s+/g, ''); }
  function matchesBank(q) {
    var f = ui.bank, p = getP(q.id);
    if (f.cat !== 'all' && q.category !== f.cat) return false;
    if (f.type !== 'all' && q.type !== f.type) return false;
    if (f.level !== 'all' && Number(f.level) !== q.level) return false;
    if (f.status !== 'all') {
      if (f.status === 'unseen' && seenOf(q.id) > 0) return false;
      if (f.status === 'seen' && seenOf(q.id) === 0) return false;
      if (f.status === 'mastered' && !isMasteredP(p)) return false;
      if (f.status === 'wrong' && !isPendingWrongP(p)) return false;
      if (f.status === 'fav' && !(p && p.fav)) return false;
    }
    if (f.search) {
      var needle = normalizeSearch(f.search);
      var hay = normalizeSearch(q.stem + ' ' + q.topic + ' ' + (q.options || []).join(' ') + ' ' + (CATMAP.get(q.category) || {}).name + ' ' + q.id);
      if (hay.indexOf(needle) === -1) return false;
    }
    return true;
  }
  function getFilteredBank() { return QUESTIONS.filter(matchesBank); }
  function anyBankFilter() { var f = ui.bank; return !!(f.search || f.cat !== 'all' || f.type !== 'all' || f.level !== 'all' || f.status !== 'all'); }
  function rowStatus(q) {
    var p = getP(q.id);
    if (isPendingWrongP(p)) return { cls: 'pill-neg', text: '待订正' };
    if (isMasteredP(p)) return { cls: 'pill-pos', text: '已掌握' };
    var att = seenOf(q.id);
    if (att > 0) return { cls: 'pill-neutral', text: '已练 ' + att + ' 次' };
    return { cls: 'pill-neutral', text: '未练' };
  }
  function questionRowHtml(q, metaText, opts) {
    opts = opts || {};
    var st = rowStatus(q), fav = isFav(q.id);
    return '<div class="q-row" role="button" tabindex="0" data-action="open-question" data-id="' + q.id + '" aria-label="查看题目：' + esc(stemSummary(q).slice(0, 60)) + '">' +
      '<div class="q-row-main"><div class="q-row-line"><span class="type-tag">' + TYPE[q.type].short + '</span><span class="q-row-stem">' + esc(stemSummary(q)) + '</span></div><div class="q-row-meta">' + esc(metaText) + '</div></div>' +
      '<div class="q-row-side">' + (opts.hideStatus ? '' : '<span class="pill ' + st.cls + '">' + st.text + '</span>') +
        '<button type="button" class="icon-btn star-btn' + (fav ? ' is-fav' : '') + '" data-action="toggle-fav" data-id="' + q.id + '" aria-label="' + (fav ? '取消收藏' : '收藏本题') + '" aria-pressed="' + fav + '">' + svg('star') + '</button>' +
      '</div></div>';
  }
  function bankRowMeta(q) { return '真题难度 ' + (LEVELS[q.level] || '基础') + ' · ' + (CATMAP.get(q.category) || {}).short + ' · ' + q.topic + ' · ' + q.id.toUpperCase(); }
  function bankCtaText(n) { return '速刷当前 · ' + n + ' 题'; }
  function renderBank() {
    var f = ui.bank;
    var cats = '<option value="all">全部章节</option>' + CATS.map(function (c) { return '<option value="' + c.id + '"' + (f.cat === c.id ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('');
    var types = '<option value="all">全部题型</option>' + Object.keys(TYPE).map(function (t) { return '<option value="' + t + '"' + (f.type === t ? ' selected' : '') + '>' + TYPE[t].label + '</option>'; }).join('');
    var levels = BANK_LEVEL_KEYS.map(function (k) {
      var label = k === 'all' ? '全部难度' : (LEVELS[Number(k)] || '') + '难度';
      return '<option value="' + k + '"' + (f.level === k ? ' selected' : '') + '>' + label + '</option>';
    }).join('');
    var statuses = Object.keys(BANK_STATUS).map(function (k) { return '<option value="' + k + '"' + (f.status === k ? ' selected' : '') + '>' + BANK_STATUS[k] + '</option>'; }).join('');
    var n = getFilteredBank().length;
    var bankSub = TOTAL
      ? (TOTAL + ' 道题，覆盖 ' + CATS.length + ' 个章节。按章节、题型、真题难度或掌握状态筛选，也可以直接速刷当前结果；点击任意题目查看答案与解析。真题难度按真题来源和解题步骤分为基础、进阶、挑战三档。')
      : '当前科目还没有题目。可以切换科目，或在右上角导入题目。';
    return '<div class="page bank-page">' +
      '<div class="page-head"><div><h1>题库</h1><p class="page-sub">' + bankSub + '</p></div>' +
      '<div class="page-actions"><button type="button" class="btn" data-action="open-import">' + svg('plus') + '导入题目</button><button type="button" class="btn primary" id="bank-cta" data-action="start-bank-quick"' + (n === 0 ? ' disabled' : '') + '>' + svg('play') + '<span id="bank-cta-label">' + bankCtaText(n) + '</span></button></div></div>' +
      quickProgressPanel() +
      '<div class="filter-bar" role="search">' +
        '<div class="search-wrap">' + svg('search') + '<input id="bank-search" class="search-input" type="search" placeholder="搜索题干、知识点或选项" aria-label="搜索题目" value="' + esc(f.search) + '" autocomplete="off"></div>' +
        '<select id="bank-cat" class="select" aria-label="按章节筛选">' + cats + '</select>' +
        '<select id="bank-type" class="select" aria-label="按题型筛选">' + types + '</select>' +
        '<select id="bank-level" class="select" aria-label="按真题难度筛选" title="基础：概念与识记；进阶：计算与综合；挑战：主观大题">' + levels + '</select>' +
        '<select id="bank-status" class="select" aria-label="按状态筛选">' + statuses + '</select>' +
        '<label class="check-toggle"><input id="bank-shuffle" type="checkbox"' + (f.shuffle ? ' checked' : '') + '><span>速刷时打乱</span></label>' +
        '<button type="button" class="link-btn" id="bank-clear" data-action="bank-clear"' + (anyBankFilter() ? '' : ' hidden') + '>清除筛选</button>' +
      '</div>' +
      '<div id="bank-results">' + bankResultsHtml() + '</div>' +
    '</div>';
  }
  function bankResultsHtml() {
    var list = getFilteredBank(), pages = Math.max(1, Math.ceil(list.length / BANK_PAGE_SIZE));
    ui.bank.page = Math.min(Math.max(1, ui.bank.page), pages);
    var page = ui.bank.page, start = (page - 1) * BANK_PAGE_SIZE, rows = list.slice(start, start + BANK_PAGE_SIZE);
    if (!list.length) {
      if (!TOTAL) {
        return '<div class="empty-panel"><div class="empty-well"><span>当前科目还没有题目。可以切换科目，或在右上角导入题目。</span><div class="k-actions"><button type="button" class="btn small" data-action="open-course-switch">切换科目</button><button type="button" class="btn small" data-action="open-import">导入题目</button></div></div></div>';
      }
      return '<div class="empty-panel"><div class="empty-well"><span>没有符合条件的题目。可以换一个关键词、调整难度，或清除筛选后再看。</span><button type="button" class="btn small" data-action="bank-clear">清除筛选</button></div></div>';
    }
    return '<div class="result-meta"><span>显示第 ' + (start + 1) + '–' + (start + rows.length) + ' 题，共 ' + list.length + ' 题</span><span>点击题目查看答案与解析</span></div>' +
      '<div class="list-panel">' + rows.map(function (q) { return questionRowHtml(q, bankRowMeta(q)); }).join('') + '</div>' +
      '<div class="pager"><span class="pager-info">第 ' + page + ' / ' + pages + ' 页</span><div class="pager-btns"><button type="button" class="btn small" data-action="bank-page" data-page="' + (page - 1) + '"' + (page <= 1 ? ' disabled' : '') + '>' + svg('arrowLeft') + '上一页</button><button type="button" class="btn small" data-action="bank-page" data-page="' + (page + 1) + '"' + (page >= pages ? ' disabled' : '') + '>下一页' + svg('chevron') + '</button></div></div>';
  }
  function updateBankResults() {
    var box = $('#bank-results'); if (!box) return;
    box.innerHTML = bankResultsHtml();
    var n = getFilteredBank().length, cta = $('#bank-cta'), label = $('#bank-cta-label');
    if (cta) cta.disabled = n === 0;
    if (label) label.textContent = bankCtaText(n);
    var clear = $('#bank-clear'); if (clear) clear.hidden = !anyBankFilter();
  }
  function clearBankFilters() {
    ui.bank.search = ''; ui.bank.cat = 'all'; ui.bank.type = 'all'; ui.bank.level = 'all'; ui.bank.status = 'all'; ui.bank.page = 1;
    render();
  }
  function bankPage(page) {
    ui.bank.page = page; updateBankResults();
    var top = $('.bank-page'); if (top) window.scrollTo({ top: Math.max(0, top.getBoundingClientRect().top + window.scrollY - 12), behavior: 'smooth' });
  }
  function bankQuickTitle() {
    var f = ui.bank, parts = [];
    if (f.cat !== 'all') parts.push((CATMAP.get(f.cat) || {}).short || '章节');
    if (f.type !== 'all') parts.push(TYPE[f.type].label);
    if (f.level !== 'all') parts.push('难度·' + (LEVELS[Number(f.level)] || ''));
    if (f.status !== 'all') parts.push(BANK_STATUS[f.status]);
    return '题库速刷 · ' + (parts.length ? parts.join(' · ') : '全部题目');
  }

  /* ---------------------------------------------------------------------
     Wrong book
     --------------------------------------------------------------------- */
  function renderWrong() {
    var pending = pendingWrongList();
    var resolved = QUESTIONS.filter(function (q) { var p = state.q[q.id]; return p && p.wrong > 0 && p.streak >= 2; });
    resolved.sort(function (a, b) { return (state.q[b.id].lastAt || 0) - (state.q[a.id].lastAt || 0); });
    var tab = ui.wrong.tab === 'resolved' ? 'resolved' : 'pending';
    var list = tab === 'pending' ? pending : resolved;
    var pages = Math.max(1, Math.ceil(list.length / WRONG_PAGE_SIZE));
    ui.wrong.page = Math.min(Math.max(1, Number(ui.wrong.page) || 1), pages);
    var page = ui.wrong.page, start = (page - 1) * WRONG_PAGE_SIZE, rows = list.slice(start, start + WRONG_PAGE_SIZE);
    var size = getUnitSize(), take = Math.min(size, pending.length);
    var listHtml;
    if (!rows.length) {
      listHtml = '<div class="empty-panel"><div class="empty-well"><span>' + (tab === 'pending'
        ? '没有待订正的错题。答错的题会自动出现在这里；之后连续答对 2 次，它会移入“已订正”。'
        : '还没有已订正的错题。把待订正的题滚熟后，它们会出现在这里。') + '</span><a class="btn small" href="#/home">去首页选一组</a></div></div>';
    } else {
      listHtml = '<div class="result-meta"><span>共 ' + list.length + ' 道' + (tab === 'pending' ? '待订正' : '已订正') + '错题</span><span>点击题目查看答案与解析</span></div>' +
        '<div class="list-panel">' + rows.map(function (q) {
          var p = state.q[q.id];
          var meta = tab === 'pending'
            ? '答错 ' + p.wrong + ' 次 · 最近 ' + fmtRelative(p.lastWrongAt) + ' · ' + (CATMAP.get(q.category) || {}).short
            : '连续答对 ' + p.streak + ' 次 · 最近订正 ' + fmtRelative(p.lastAt) + ' · ' + (CATMAP.get(q.category) || {}).short;
          return questionRowHtml(q, meta);
        }).join('') + '</div>' +
        (pages > 1 ? '<div class="pager"><span class="pager-info">第 ' + page + ' / ' + pages + ' 页</span><div class="pager-btns"><button type="button" class="btn small" data-action="wrong-page" data-page="' + (page - 1) + '"' + (page <= 1 ? ' disabled' : '') + '>' + svg('arrowLeft') + '上一页</button><button type="button" class="btn small" data-action="wrong-page" data-page="' + (page + 1) + '"' + (page >= pages ? ' disabled' : '') + '>下一页' + svg('chevron') + '</button></div></div>' : '');
    }
    return '<div class="page wrong-page">' +
      '<div class="page-head"><div><h1>错题本</h1><p class="page-sub">答错自动收录；之后连续答对 2 次，会自动移入“已订正”。滚动重练会按“词刻式”循环把最需要订正的题滚熟。</p></div>' +
      '<div class="page-actions"><button type="button" class="btn primary" data-action="start-wrong-cike"' + (pending.length ? '' : ' disabled') + '>' + svg('refresh') + '滚动重练待订正 · ' + take + ' 道</button></div></div>' +
      '<div class="tabs" role="tablist" aria-label="错题状态"><button type="button" class="tab" role="tab" aria-selected="' + (tab === 'pending') + '" data-action="wrong-tab" data-tab="pending">待订正 <span class="tab-count">' + pending.length + '</span></button><button type="button" class="tab" role="tab" aria-selected="' + (tab === 'resolved') + '" data-action="wrong-tab" data-tab="resolved">已订正 <span class="tab-count">' + resolved.length + '</span></button></div>' +
      listHtml +
    '</div>';
  }

  /* ---------------------------------------------------------------------
     Stats
     --------------------------------------------------------------------- */
  function statCell(label, value, unit, foot) {
    return '<div class="stat-cell"><div class="stat-label">' + label + '</div><div class="stat-value">' + value + (unit ? '<small>' + unit + '</small>' : '') + '</div><div class="stat-foot">' + foot + '</div></div>';
  }
  function renderStats() {
    var s = overallStats(), ks = kOverallStats(), streak = calcStreak(), today = state.daily[dayKey()] || { answered: 0 };
    var size = getUnitSize();
    var totalUnits = 0; CATS.forEach(function (c) { totalUnits += getUnits(c.id, size).length; });
    var seg = UNIT_SIZES.map(function (n) { return '<button type="button" data-action="set-unit-size" data-size="' + n + '" aria-pressed="' + (size === n) + '">' + n + ' 题</button>'; }).join('');
    var preview = '<ul class="size-preview" aria-label="不同题量对应的分组数">' + UNIT_SIZES.map(function (n) {
      var cnt = 0; CATS.forEach(function (c) { cnt += getUnits(c.id, n).length; });
      return '<li' + (n === size ? ' class="is-current"' : '') + '><strong>' + cnt + ' 组</strong>' + n + ' 题/组</li>';
    }).join('') + '</ul>';
    var catRows = !CATS.length ? '<div class="empty-well"><span>当前科目还没有题目。</span></div>' : CATS.map(function (c) {
      var qs = categoryQuestions(c.id), mastered = 0, seen = 0, correct = 0, attempts = 0;
      qs.forEach(function (q) {
        var p = state.q[q.id]; if (!p) return;
        var att = p.correct + p.wrong;
        if (att > 0) { seen++; correct += p.correct; attempts += att; }
        if (p.streak >= 2) mastered++;
      });
      var pr = catProgress(c.id, size);
      var pct = qs.length ? mastered / qs.length : 0;
      var acc = attempts ? pctText(correct / attempts) : '—';
      return '<div class="cat-stat">' +
        '<div class="cat-stat-name"><strong>' + esc(c.name) + '</strong><span>共 ' + qs.length + ' 题 · ' + pr.units + ' 组</span></div>' +
        '<div class="cat-stat-bar"><div class="bar-track"><i style="width:' + Math.round(pct * 100) + '%"></i></div><div class="bar-sub"><span>已练 ' + seen + ' 题</span><span>正确率 ' + acc + '</span></div></div>' +
        '<div class="cat-stat-num"><strong>' + mastered + ' / ' + qs.length + '</strong><span>已掌握</span></div>' +
      '</div>';
    }).join('');
    var sessions = state.sessions.slice(0, 8);
    return '<div class="page stats-page">' +
      '<div class="page-head"><div><h1>学习数据</h1><p class="page-sub">当前科目：' + esc(CURRENT_COURSE.name) + '。只统计这台设备上的学习记录；背知识进度、题目作答与错题状态都会保存在本机；题目连续答对 2 次记为“已掌握”。</p></div></div>' +
      '<section class="k-progress-panel" aria-labelledby="k-progress-title"><div class="k-progress-copy"><h2 id="k-progress-title">背知识进度</h2><p>' + (ks.total ? ('已背熟 <strong>' + ks.mastered + '</strong> / ' + ks.total + ' 条知识点' + (ks.mastered >= ks.total ? '，全部背熟。' : '，还剩 ' + Math.max(0, ks.total - ks.mastered) + ' 条。')) : '当前科目还没有知识点。') + '</p></div><div class="k-progress-bar"><div class="bar-track"><i style="width:' + Math.round(ks.pct * 100) + '%"></i></div><span>' + Math.round(ks.pct * 100) + '%</span></div><a class="btn small" href="#/learn">' + svg('learn') + '去背知识</a></section>' +
      '<div class="stat-strip">' +
        statCell('作答次数', s.attempts, '次', '答对 ' + s.correct + ' 次 · 答错 ' + s.wrong + ' 次') +
        statCell('正确率', s.accuracy == null ? '—' : pctText(s.accuracy), '', s.attempts ? '基于 ' + s.attempts + ' 次作答' : '完成第一次作答后开始计算') +
        statCell('已练题目', s.seen, '题', '共 ' + TOTAL + ' 题，已掌握 ' + s.mastered + ' 题') +
        statCell('连续学习', streak, '天', today.answered > 0 ? '今日已答 ' + today.answered + ' 题' : '今日还没有作答') +
      '</div>' +
      '<div class="stats-grid">' +
        '<section class="panel mastery-panel span-7" aria-labelledby="mastery-title"><div class="panel-head"><h2 class="panel-title" id="mastery-title">题目章节掌握</h2><span class="panel-meta">按连续答对 2 次计</span></div>' + catRows + '</section>' +
        '<div class="stats-side span-5">' +
          '<section class="panel" aria-labelledby="setting-title"><div class="panel-head"><h2 class="panel-title" id="setting-title">每组题量</h2><span class="panel-meta">自动保存</span></div>' +
            '<div class="setting-row"><div><strong>滚动一组的题数</strong><p>影响章节分组，以及“错题滚动重练”每次最多滚几道。改变后，新开始的组按新题量拆分；进行中的一组不受影响。</p></div><div class="seg" role="group" aria-label="每组题量">' + seg + '</div></div>' +
            '<p class="danger-line">当前每组 ' + size + ' 题，共 ' + totalUnits + ' 个章节分组' + (state.activeSession ? '；进行中的一组仍有 ' + state.activeSession.ids.length + ' 题。' : '。') + '</p>' + preview +
          '</section>' +
          '<section class="panel" aria-labelledby="record-title"><div class="panel-head"><h2 class="panel-title" id="record-title">学习记录</h2><span class="panel-meta">仅保存在本机</span></div>' +
            '<div class="setting-block"><strong>备份与重置</strong><p>换设备、清理浏览器或在另一台电脑接着刷，可以先导出 JSON 备份；导入会覆盖备份内各科目的学习记录。</p>' +
            '<div class="setting-actions"><button type="button" class="btn small" data-action="open-theme">' + svg('theme') + '主题与背景</button><button type="button" class="btn small" data-action="export-data">' + svg('download') + '导出记录</button><button type="button" class="btn small" data-action="import-data">' + svg('upload') + '导入记录</button><button type="button" class="btn small danger" data-action="ask-reset">' + svg('trash') + '重置当前科目</button></div>' +
            '<p class="danger-line">导出包含所有科目的学习进度、笔记、错题、收藏、导入题和自建科目；主题外观与 AI API key 不在备份里。导入会覆盖备份内对应科目的记录和导入题，并用备份里的自建科目替换当前自建科目。</p>' +
            '<input type="file" id="import-file" accept=".json,application/json" hidden></div>' +
          '</section>' +
        '</div>' +
        '<section class="panel span-12" aria-labelledby="history-title"><div class="panel-head"><h2 class="panel-title" id="history-title">最近完成</h2><span class="panel-meta">共 ' + state.sessions.length + ' 次</span></div>' +
          (sessions.length ? '<div class="recent-list">' + sessions.map(sessionRowHtml).join('') + '</div>' : '<div class="empty-well"><span>还没有滚动或速刷记录。先用“背知识”记住，再去“滚动刷题”检测，这里会留下用时与正确率。</span><a class="btn small" href="#/learn">去背知识</a><a class="btn small" href="#/roll">去滚动刷题</a></div>') +
        '</section>' +
      '</div>' +
    '</div>';
  }
  function setUnitSize(n) {
    if (!UNIT_SIZES.includes(n)) return;
    state.settings.unitSize = n; save();
    if (currentRoute() === 'stats' || currentRoute() === 'home') render();
  }
  function buildBackupObject() {
    save();
    var courses = [];
    allCourses().forEach(function (c) {
      var progress = null;
      if (CURRENT_COURSE && c.id === CURRENT_COURSE.id) progress = state;
      else {
        try { progress = JSON.parse(localStorage.getItem(progressKeyFor(c.id)) || 'null'); } catch (e) { progress = null; }
      }
      var custom = null;
      if (CURRENT_COURSE && c.id === CURRENT_COURSE.id) custom = CUSTOM_QUESTIONS;
      else {
        try { custom = JSON.parse(localStorage.getItem(customQuestionKeyFor(c.id)) || '[]'); } catch (e) { custom = []; }
      }
      var entry = {
        id: c.id, name: c.name, builtin: !!c.builtin,
        progress: progress || freshState(),
        customQuestions: Array.isArray(custom) ? custom : []
      };
      if (!c.builtin) {
        entry.definition = {
          id: c.id, name: c.name, short: c.short, createdAt: c.createdAt,
          questions: c.questions, knowledge: c.knowledge
        };
      }
      courses.push(entry);
    });
    return {
      app: '刻题', type: BACKUP_TYPE, backupVersion: BACKUP_VERSION,
      exportedAt: new Date().toISOString(), appVersion: APP_VERSION,
      activeCourseId: CURRENT_COURSE ? CURRENT_COURSE.id : DEFAULT_COURSE_ID,
      courses: courses
    };
  }
  function exportData() {
    try {
      var payload = buildBackupObject();
      var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      var url = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = url; a.download = '刻题学习记录-' + dayKey() + '.json';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1200);
      toast('已导出全部科目的学习数据');
    } catch (e) { toast('导出失败：' + (e && e.message ? e.message : '浏览器没有完成导出')); }
  }
  function parseBackupV2(obj) {
    if (!Array.isArray(obj.courses) || !obj.courses.length) throw new Error('备份里没有科目记录');
    var entries = [], seen = new Set();
    obj.courses.forEach(function (raw, i) {
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('备份里第 ' + (i + 1) + ' 个科目格式不对');
      var id = String(raw.id || '');
      if (!/^[A-Za-z0-9_-]{1,64}$/.test(id)) throw new Error('备份里第 ' + (i + 1) + ' 个科目的标识无效');
      if (seen.has(id)) throw new Error('备份里有重复的科目：' + id);
      seen.add(id);
      var builtin = BUILTIN_COURSES.some(function (b) { return b.id === id; });
      var course;
      if (builtin) {
        course = BUILTIN_COURSES.find(function (b) { return b.id === id; });
      } else {
        if (!raw.definition || typeof raw.definition !== 'object' || Array.isArray(raw.definition)) {
          throw new Error('备份里的自建科目《' + (raw.name || id) + '》缺少科目定义');
        }
        var defRaw = Object.assign({}, raw.definition);
        defRaw.id = id;
        if (!defRaw.name) defRaw.name = raw.name;
        course = normalizeCourseDefinition(defRaw, false);
        if (!course) throw new Error('备份里的自建科目《' + (raw.name || id) + '》定义无效');
      }
      if (raw.progress != null && (typeof raw.progress !== 'object' || Array.isArray(raw.progress))) {
        throw new Error('科目《' + course.name + '》的学习记录格式不对');
      }
      var customQs = [];
      if (raw.customQuestions != null) {
        if (!Array.isArray(raw.customQuestions)) throw new Error('科目《' + course.name + '》的导入题格式不对');
        var baseIds = new Set(course.questions.questions.map(function (q) { return q.id; }));
        var qSeen = new Set();
        raw.customQuestions.forEach(function (item, j) {
          var res;
          try { res = normalizeImportedQuestion(item, j, true); }
          catch (e) { throw new Error('科目《' + course.name + '》的导入题第 ' + (j + 1) + ' 题有误：' + e.message); }
          if (baseIds.has(res.q.id)) throw new Error('科目《' + course.name + '》的导入题 id 与科目内置题目冲突：' + res.q.id);
          if (qSeen.has(res.q.id)) throw new Error('科目《' + course.name + '》的导入题 id 重复：' + res.q.id);
          qSeen.add(res.q.id); customQs.push(res.q);
        });
      }
      entries.push({ id: id, builtin: builtin, course: course, progress: raw.progress || {}, customQuestions: customQs });
    });
    return {
      entries: entries,
      activeCourseId: typeof obj.activeCourseId === 'string' ? obj.activeCourseId : '',
      exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : '',
      appVersion: typeof obj.appVersion === 'string' ? obj.appVersion : '',
      isV2: true
    };
  }
  function snapshotStorageKeys(keys) {
    var snap = {};
    keys.forEach(function (k) { try { snap[k] = localStorage.getItem(k); } catch (e) { snap[k] = null; } });
    return snap;
  }
  function restoreStorageKeys(snap) {
    Object.keys(snap).forEach(function (k) {
      try {
        if (snap[k] == null) localStorage.removeItem(k);
        else localStorage.setItem(k, snap[k]);
      } catch (e) {}
    });
  }
  function collectImportKeys(entries, oldCustomIds) {
    var keys = new Set([COURSE_STORE_KEY, ACTIVE_COURSE_KEY]);
    if (CURRENT_COURSE) { keys.add(progressKeyFor(CURRENT_COURSE.id)); keys.add(customQuestionKeyFor(CURRENT_COURSE.id)); }
    entries.forEach(function (e) { keys.add(progressKeyFor(e.id)); keys.add(customQuestionKeyFor(e.id)); });
    oldCustomIds.forEach(function (id) { keys.add(progressKeyFor(id)); keys.add(customQuestionKeyFor(id)); });
    return keys;
  }
  function finishCourseImport() {
    loadCustomCourses();
    bootstrapCourses();
    resetCourseUi(); lastSummary = null; quick = null; resetQuizUI();
    state = loadState(); quick = state.quickSession || null;
    refreshCourseChrome(); closeModal(false);
    if (ui.menuOpen) closeMenu(false);
    go('#/home');
  }
  function applyBackupV2(parsed) {
    save();
    var oldCustomIds = CUSTOM_COURSES.map(function (c) { return c.id; });
    var snap = snapshotStorageKeys(collectImportKeys(parsed.entries, oldCustomIds));
    try {
      var newCustom = [];
      parsed.entries.forEach(function (e) { if (!e.builtin) newCustom.push(e.course); });
      CUSTOM_COURSES = newCustom;
      if (!persistCustomCourses()) throw new Error('写入浏览器本地存储失败：空间可能已满');
      parsed.entries.forEach(function (e) {
        var course = e.builtin ? BUILTIN_COURSES.find(function (b) { return b.id === e.id; }) : e.course;
        if (!course) throw new Error('找不到要导入的科目：' + e.id);
        applyCourse(course);
        var qkey = customQuestionKeyFor(e.id);
        if (e.customQuestions.length) localStorage.setItem(qkey, JSON.stringify(e.customQuestions));
        else localStorage.removeItem(qkey);
        CUSTOM_STORE_KEY = qkey;
        loadCustomQuestionsStore();
        rebuildQuestionIndex();
        var clean = sanitizeState(e.progress);
        localStorage.setItem(progressKeyFor(e.id), JSON.stringify(clean));
      });
      var activeId = parsed.activeCourseId;
      if (!activeId || !courseById(activeId)) {
        activeId = courseById(DEFAULT_COURSE_ID) ? DEFAULT_COURSE_ID : (allCourses()[0] ? allCourses()[0].id : '');
      }
      if (!activeId) throw new Error('备份里没有可用科目');
      localStorage.setItem(ACTIVE_COURSE_KEY, activeId);
      var newCustomIds = new Set(newCustom.map(function (c) { return c.id; }));
      oldCustomIds.forEach(function (id) {
        if (newCustomIds.has(id)) return;
        try { localStorage.removeItem(progressKeyFor(id)); localStorage.removeItem(customQuestionKeyFor(id)); } catch (e) {}
      });
      finishCourseImport();
      toast('学习记录已导入');
    } catch (err) {
      restoreStorageKeys(snap);
      loadCustomCourses();
      try { bootstrapCourses(); } catch (e) {}
      resetCourseUi(); lastSummary = null; quick = null; resetQuizUI();
      try { state = loadState(); quick = state.quickSession || null; } catch (e) {}
      refreshCourseChrome(); closeModal(false); render();
      toast('导入失败：' + (err && err.message ? err.message : '写入本地存储失败'));
    }
  }
  function applyLegacyBackup(obj) {
    var ai = courseById(DEFAULT_COURSE_ID) || BUILTIN_COURSES[0];
    if (!ai) { toast('导入失败：找不到默认科目'); return; }
    save();
    var keys = new Set([progressKeyFor(ai.id), ACTIVE_COURSE_KEY]);
    var snap = snapshotStorageKeys(keys);
    try {
      applyCourse(ai);
      var clean = sanitizeState(obj);
      localStorage.setItem(progressKeyFor(ai.id), JSON.stringify(clean));
      localStorage.setItem(ACTIVE_COURSE_KEY, ai.id);
      finishCourseImport();
      toast('旧版学习记录已导入到《' + ai.name + '》');
    } catch (err) {
      restoreStorageKeys(snap);
      try { bootstrapCourses(); } catch (e) {}
      resetCourseUi(); lastSummary = null; quick = null; resetQuizUI();
      try { state = loadState(); quick = state.quickSession || null; } catch (e) {}
      refreshCourseChrome(); closeModal(false); render();
      toast('导入失败：' + (err && err.message ? err.message : '写入本地存储失败'));
    }
  }
  function importFile(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      var obj;
      try { obj = JSON.parse(String(reader.result || '')); }
      catch (e) { toast('导入失败：文件不是有效的 JSON'); return; }
      try {
        if (obj && typeof obj === 'object' && obj.type === BACKUP_TYPE) {
          if (obj.backupVersion !== BACKUP_VERSION) throw new Error('备份版本不受支持（需要 backupVersion ' + BACKUP_VERSION + '）');
          var parsed = parseBackupV2(obj);
          var customN = parsed.entries.filter(function (e) { return !e.builtin; }).length;
          var names = parsed.entries.map(function (e) { return '《' + e.course.name + '》'; }).join('、');
          var when = '';
          if (parsed.exportedAt) { var d = new Date(parsed.exportedAt); if (!isNaN(d.getTime())) when = '（导出时间：' + d.toLocaleString() + '）'; }
          var msg = '备份' + when + '包含 ' + parsed.entries.length + ' 个科目：' + esc(names) + (customN ? '，其中 ' + customN + ' 个自建科目' : '') + '。' +
            '<br><br>导入后会覆盖这些科目的学习进度、笔记、错题、收藏和导入题，并用备份里的自建科目替换当前的自建科目：备份里没有的自建科目会被移除。' +
            '<br>备份里没有的内置科目、主题外观和 AI API key 都不受影响。';
          openModal({ type: 'confirm', title: '导入全部科目备份？', message: msg, confirmLabel: '确认导入', cancelLabel: '取消', onConfirm: function () { applyBackupV2(parsed); } });
        } else if (obj && typeof obj === 'object' && obj.q && typeof obj.q === 'object') {
          var ai = courseById(DEFAULT_COURSE_ID) || BUILTIN_COURSES[0];
          var aiName = ai ? ai.name : '人工智能与计算科学A';
          openModal({ type: 'confirm', title: '导入旧版学习记录？', message: '这是旧版的单科目学习记录，只会覆盖《' + esc(aiName) + '》的学习进度、错题、笔记和收藏。<br><br>其他科目、导入题、自建科目、主题外观和 AI 设置都会保留。', confirmLabel: '确认导入', cancelLabel: '取消', onConfirm: function () { applyLegacyBackup(obj); } });
        } else throw new Error('格式不符');
      } catch (e) { toast('导入失败：' + (e && e.message ? e.message : '请选择由“刻题”导出的 JSON 记录文件')); }
    };
    reader.onerror = function () { toast('读取文件失败，请重试'); };
    reader.readAsText(file, 'utf-8');
  }
  function askReset() {
    var name = CURRENT_COURSE ? CURRENT_COURSE.name : '当前科目';
    openModal({ type: 'confirm', title: '重置当前科目的学习记录？', message: '这会清除《' + esc(name) + '》的背知识进度、作答统计、错题本、收藏、已完成的分组和进行中的滚动学习。<br><br>本组题量、其他科目、导入题、自建科目、主题外观和 AI 设置都会保留。此操作无法撤销。', confirmLabel: '确认重置', cancelLabel: '取消', danger: true, onConfirm: function () {
      var size = state.settings.unitSize;
      state = freshState(); state.settings.unitSize = size;
      lastSummary = null; quick = null; resetQuizUI();
      save(); go('#/home'); toast('已重置当前科目的学习记录');
    } });
  }

  /* ---------------------------------------------------------------------
     Question rendering (quiz + detail)
     --------------------------------------------------------------------- */
  var IMG_CAPTIONS = {
    'assets/img/motherboard.png': 'PC 机主板示意图',
    'assets/img/firewall.png': '防火墙位置示意图',
    'assets/img/eth_frame_mac.png': '以太网帧格式：① 源 MAC 地址　② ？　③ 控制信息　④ 有效载荷　⑤ 校验信息',
    'assets/img/eth_frame_payload.png': '以太网帧格式：① 源 MAC 地址　② 目的 MAC 地址　③ 控制信息　④ ？　⑤ 校验信息'
  };
  function imageCaption(path) { return IMG_CAPTIONS[path] || '题目配图'; }
  function mediaListOf(single, list) {
    var out = [];
    function pushItem(item) {
      if (!item) return;
      if (typeof item === 'string' && item.trim()) out.push({ src: item.trim(), caption: '' });
      else if (typeof item === 'object' && typeof item.src === 'string' && item.src.trim()) {
        out.push({ src: item.src.trim(), caption: typeof item.caption === 'string' ? item.caption.trim() : '' });
      }
    }
    pushItem(single);
    if (Array.isArray(list)) list.forEach(pushItem);
    return out;
  }
  function renderMediaGallery(items, cls, defaultAlt) {
    if (!items || !items.length) return '';
    var gridCls = cls + (items.length > 1 ? ' is-multi' : ' is-single');
    return '<div class="' + gridCls + '">' + items.map(function (it) {
      var cap = it.caption || '';
      var alt = cap || defaultAlt || '参考图示';
      return '<figure class="media-fig">' +
        '<img class="zoomable-img" src="' + esc(assetUrl(it.src)) + '" alt="' + esc(alt) + '" loading="lazy" data-action="zoom-image" data-src="' + esc(it.src) + '" data-caption="' + esc(cap || defaultAlt || '') + '" title="点击放大查看">' +
        (cap ? '<figcaption>' + esc(cap) + '<span class="media-zoom-tip">点击放大</span></figcaption>' : '<figcaption><span class="media-zoom-tip">点击图片放大查看</span></figcaption>') +
      '</figure>';
    }).join('') + '</div>';
  }
  function openLightbox(src, caption) {
    var resolved = assetUrl(src);
    if (!resolved) return;
    ui.lightbox = { src: resolved, caption: caption || '' };
    var root = $('#keti-lightbox');
    if (!root) {
      root = document.createElement('div');
      root.id = 'keti-lightbox';
      document.body.appendChild(root);
    }
    root.innerHTML = '<div class="lightbox-overlay" data-action="close-lightbox" role="dialog" aria-modal="true" aria-label="图片放大预览">' +
      '<div class="lightbox-inner">' +
        '<button type="button" class="icon-btn lightbox-close" data-action="close-lightbox" aria-label="关闭大图预览">' + svg('close') + '</button>' +
        '<img class="lightbox-img" src="' + esc(resolved) + '" alt="' + esc(caption || '大图预览') + '">' +
        (caption ? '<div class="lightbox-caption">' + esc(caption) + '</div>' : '') +
      '</div>' +
    '</div>';
  }
  function closeLightbox() {
    if (!ui.lightbox) return;
    ui.lightbox = null;
    var root = $('#keti-lightbox');
    if (root) root.innerHTML = '';
  }
  function normFill(v) {
    return String(v == null ? '' : v).normalize('NFKC').toLowerCase().replace(/\s+/g, '').replace(/[。，、；：,.;:!?'"“”‘’]/g, '');
  }
  function checkFill(q, input) {
    var n = normFill(input); if (!n) return false;
    var list = q.accept && q.accept.length ? q.accept : [q.answer];
    return list.some(function (a) { return normFill(a) === n; });
  }
  function answerPlain(q) {
    if (q.type === 'single') return optionLetter(q.answer) + '. ' + q.options[q.answer];
    if (q.type === 'multi') return q.answer.map(function (i) { return optionLetter(i) + '. ' + q.options[i]; }).join('；');
    if (q.type === 'judge') return q.answerText;
    if (q.type === 'fill') return q.answer;
    return '见参考答案';
  }
  function answerInlineEsc(q) {
    if (q.type === 'single') return '<span class="feedback-answer">' + optionLetter(q.answer) + '. ' + esc(q.options[q.answer]) + '</span>';
    if (q.type === 'multi') return '<span class="feedback-answer">' + q.answer.map(function (i) { return optionLetter(i) + '. ' + esc(q.options[i]); }).join('；') + '</span>';
    if (q.type === 'judge') return '<span class="feedback-answer">' + esc(q.answerText) + '</span>';
    if (q.type === 'fill') return '<span class="feedback-answer">' + esc(q.answer) + '</span>';
    return '';
  }
  function optionsLayoutInfo(q) {
    var opts = Array.isArray(q.options) ? q.options : [];
    var n = opts.length;
    var imgs = Array.isArray(q.optionImages) ? q.optionImages : [];
    var hasOptImgs = imgs.some(Boolean);
    var maxLen = 0, hasOptText = false;
    for (var i = 0; i < n; i++) {
      var s = String(opts[i] == null ? '' : opts[i]).trim();
      if (s.length) hasOptText = true;
      if (s.length > maxLen) maxLen = s.length;
    }
    var optCls = '', rowOpts = false;
    if (hasOptImgs) {
      optCls = 'is-img-grid' + (hasOptText ? ' has-opt-text' : ' is-img-only-grid');
    } else if (q.type === 'judge') {
      optCls = 'is-judge-grid';
      rowOpts = true;
    } else if (n >= 2 && n <= 5 && maxLen <= 8) {
      optCls = 'is-mini-grid';
      rowOpts = true;
    } else if (n >= 3 && n <= 6 && maxLen <= 34) {
      optCls = 'is-short-grid' + (n >= 5 && maxLen <= 16 ? ' is-compact-3col' : '');
    }
    return { hasOptImgs: hasOptImgs, hasOptText: hasOptText, optCls: optCls, rowOpts: rowOpts, count: n };
  }
  function isWideMediaQuestion(q) {
    return !!(q && (q.image || (Array.isArray(q.optionImages) && q.optionImages.some(Boolean))));
  }
  function optionMediaHtml(q, i, zoomable) {
    if (!q.optionImages || !q.optionImages[i]) return '';
    var src = q.optionImages[i];
    var resolved = assetUrl(src);
    var alt = '选项 ' + optionLetter(i) + ' 配图';
    if (zoomable) {
      return '<img class="option-media zoomable-img" src="' + esc(resolved) + '" alt="' + alt + '" loading="lazy" data-action="zoom-image" data-src="' + esc(src) + '" data-caption="' + alt + '" title="点击放大查看">';
    }
    return '<img class="option-media" src="' + esc(resolved) + '" alt="' + alt + '" loading="lazy">';
  }
  function optionHtml(q, i, text) {
    var cls = 'option', mark = '';
    var multi = q.type === 'multi';
    var picks = multi ? multiSelection() : [];
    var picked = multi ? picks.indexOf(i) >= 0 : quizUI.selected === i;
    var correct = multi ? q.answer.indexOf(i) >= 0 : i === q.answer;
    var hasImg = !!(q.optionImages && q.optionImages[i]);
    var trimmedText = text == null ? '' : String(text).trim();
    if (hasImg) cls += trimmedText ? ' has-media' : ' has-media is-img-only';
    if (quizUI.responded) {
      if (correct) { cls += ' is-correct'; mark = svg('check'); }
      if (picked && quizUI.result === 'wrong') { cls += ' is-wrong'; mark = svg('x'); }
      if (!correct && !picked) cls += ' is-dim';
    } else if (multi && picked) {
      cls += ' is-picked'; mark = svg('check');
    }
    var pressed = multi ? ' aria-pressed="' + picked + '"' : '';
    var btn = '<button type="button" class="' + cls + '" data-action="answer" data-idx="' + i + '"' + pressed + (quizUI.responded ? ' disabled' : '') + '><span class="option-key">' + optionLetter(i) + '</span><span class="option-text">' + (text ? esc(text) : '') + optionMediaHtml(q, i, false) + '</span><span class="option-mark" aria-hidden="true">' + mark + '</span></button>';
    if (!hasImg) return btn;
    var src = q.optionImages[i];
    var cap = '选项 ' + optionLetter(i) + ' 配图';
    return '<div class="option-wrap has-media">' + btn +
      '<button type="button" class="option-zoom" data-action="zoom-image" data-src="' + esc(src) + '" data-caption="' + cap + '" title="放大查看' + cap + '" aria-label="放大查看' + cap + '">' + svg('search') + '</button>' +
    '</div>';
  }
  function notePanelHtml(q) {
    var note = noteOf(q.id), has = !!note;
    return '<div class="note-panel">' +
      '<div class="note-panel-head"><label class="note-label" for="note-text">我的笔记</label><span class="note-status" id="note-status">' + (has ? '已自动保存' : '写下的笔记会自动保存') + '</span></div>' +
      '<textarea id="note-text" class="note-text" data-note-id="' + q.id + '" rows="3" maxlength="20000" placeholder="记下易错点、口诀或自己的理解。下次刷到这道题，点“笔记”就能看到。">' + esc(note) + '</textarea>' +
      '<div class="note-actions"><button type="button" class="link-btn" data-action="note-clear" data-id="' + q.id + '">清空笔记</button><span class="note-tip">点右上角笔记图标或按 Tab 可收起</span></div>' +
    '</div>';
  }
  function toggleQuizNote() {
    if (ui.modal || ui.menuOpen) return;
    quizUI.noteOpen = !quizUI.noteOpen;
    if (currentRoute() === 'quick' && quick && (quizUI.responded || quizUI.revealed)) saveQuickProgress();
    render();
    if (quizUI.noteOpen) {
      var nta = $('#note-text');
      if (nta) { try { nta.focus({ preventScroll: true }); } catch (e) { nta.focus(); } }
    }
  }
  function noteEditorHtml(q, textareaId) {
    var note = noteOf(q.id);
    return '<div class="detail-note">' +
      '<div class="note-panel-head"><label class="note-label" for="' + textareaId + '">我的笔记</label><span class="note-status">' + (note ? '已自动保存' : '写下的笔记会自动保存') + '</span></div>' +
      '<textarea id="' + textareaId + '" class="note-text" data-note-id="' + q.id + '" rows="3" maxlength="20000" placeholder="记下易错点、口诀或自己的理解，刷题时会跟着这道题显示。">' + esc(note) + '</textarea>' +
      '<div class="note-actions"><button type="button" class="link-btn" data-action="note-clear" data-id="' + q.id + '">清空笔记</button></div>' +
    '</div>';
  }
  function renderQuestionCard(q, mode) {
    var isCike = mode === 'cike', responded = quizUI.responded, body = '';
    var lay = optionsLayoutInfo(q);
    var optsCls = 'options' + (lay.optCls ? ' ' + lay.optCls : '');
    if (q.type === 'single' || q.type === 'judge') {
      body = '<div class="' + optsCls + '" data-count="' + lay.count + '" role="group" aria-label="选项">' + q.options.map(function (o, i) { return optionHtml(q, i, o); }).join('') + '</div>';
    } else if (q.type === 'multi') {
      var pickedCount = multiSelection().length;
      body = '<div class="' + optsCls + '" data-count="' + lay.count + '" role="group" aria-label="选项（可多选）">' + q.options.map(function (o, i) { return optionHtml(q, i, o); }).join('') + '</div>';
      if (!responded) body += '<div class="multi-actions"><button type="button" class="btn primary" data-action="submit-multi"' + (pickedCount ? '' : ' disabled') + '>提交答案</button><span class="fill-hint">多选题：选好全部选项后点提交</span></div>';
    } else if (q.type === 'fill') {
      body = '<div class="fill-box"><label class="fill-label" for="fill-input">填写答案</label><div class="fill-row"><input id="fill-input" class="fill-input" type="text" value="' + esc(quizUI.input) + '" placeholder="在这里输入答案" autocomplete="off" autocapitalize="off" spellcheck="false" aria-describedby="fill-hint"' + (responded ? ' disabled' : '') + '><button type="button" class="btn primary" data-action="submit-fill"' + (responded ? ' disabled' : '') + '>提交</button></div><p class="fill-hint" id="fill-hint">按 Enter 提交；不区分大小写、全半角与空格。</p></div>';
    } else {
      if (!quizUI.revealed) {
        body = '<div class="short-prompt"><p>先在草稿纸上写出思路或答案，再查看参考答案并自评。计算题与流程图题按步骤给分，自评会计入正确率。</p><div class="btn-row"><button type="button" class="btn primary" data-action="short-reveal">查看参考答案</button><span class="kbd-hint">Space</span></div></div>';
      } else {
        body = '<div class="reference-box"><div class="ref-head">参考答案</div><pre class="ref-text">' + esc(q.reference || '') + '</pre></div>';
        if (!responded) {
          body += '<div class="self-rate"><p>看懂并会做了吗？自评会计入统计，请如实选择。</p><div class="btn-row"><button type="button" class="btn primary" data-action="short-rate" data-known="1">会了，继续</button><button type="button" class="btn" data-action="short-rate" data-known="0">' + (isCike ? '没把握，回炉' : '没把握') + '</button><span class="kbd-hint">1 / 2</span></div></div>';
        }
      }
    }
    var fav = isFav(q.id), cat = CATMAP.get(q.category) || {};
    var fig = q.image ? '<figure class="q-figure"><img class="zoomable-img" src="' + esc(assetUrl(q.image)) + '" alt="' + esc(imageCaption(q.image)) + '" data-action="zoom-image" data-src="' + esc(q.image) + '" data-caption="' + esc(imageCaption(q.image)) + '" title="点击放大查看"><figcaption>' + esc(imageCaption(q.image)) + '</figcaption></figure>' : '';
    var feedback = responded ? feedbackHtml(q, mode) : '';
    var note = noteOf(q.id), noteOpen = !!quizUI.noteOpen;
    var noteBtn = '<button type="button" class="icon-btn q-note-btn' + (note ? ' has-note' : '') + (noteOpen ? ' is-active' : '') + '" data-action="toggle-note" aria-label="' + (noteOpen ? '收起笔记' : (note ? '查看笔记' : '添加笔记')) + '" aria-expanded="' + noteOpen + '">' + svg('note') + (note ? '<span class="q-note-dot" aria-hidden="true"></span>' : '') + '</button>';
    var cardCls = 'q-card' +
      (q.image ? ' has-stem-img' : '') +
      (lay.hasOptImgs ? ' has-opt-imgs' : '') +
      (lay.rowOpts ? ' has-row-opts' : '') +
      (q.type === 'multi' ? ' is-multi' : '') +
      (responded ? ' is-responded' : '');
    return '<article class="' + cardCls + '" data-qid="' + q.id + '">' +
      '<div class="q-card-top"><div class="q-meta"><span>' + TYPE[q.type].label + '</span><i class="sep"></i><span>' + esc(cat.short || '') + '</span><i class="sep"></i><span>' + esc(q.topic) + '</span><i class="sep"></i><span>难度 · ' + (LEVELS[q.level] || '基础') + '</span></div>' +
      '<div class="q-card-tools">' + noteBtn +
      '<button type="button" class="icon-btn q-fav star-btn' + (fav ? ' is-fav' : '') + '" data-action="toggle-fav" data-id="' + q.id + '" aria-label="' + (fav ? '取消收藏' : '收藏本题') + '" aria-pressed="' + fav + '">' + svg('star') + '</button></div></div>' +
      (noteOpen ? notePanelHtml(q) : '') +
      '<h2 class="q-text">' + esc(q.stem) + '</h2><div class="q-stage">' + fig + '<div class="q-stage-main">' + body + '</div></div>' + feedback +
    '</article>';
  }
  function feedbackAction(ctx, isCike, q) {
    if (isCike) {
      var s = ctx, correct = quizUI.result === 'correct';
      if (correct) {
        if (s.phase === 'new') {
          if (s.learnedCount + 1 >= s.ids.length) return { label: '进入滚动强化（共 ' + s.ids.length + ' 题）', note: '学完整组，按 Enter 继续' };
          return { label: '下一题', note: '按 Enter 继续' };
        }
        if (s.phase === 'reinforce') return { label: '继续', note: '答对后自动进入下一题' };
        var last = s.reviewPos >= s.reviewQueue.length - 1;
        return { label: last ? '完成本组' : '下一题', note: '按 Enter 继续' };
      }
      if (s.phase === 'new') return { label: q.type === 'short' ? '再记一遍' : '再试一次', note: '答对本题才能通过' };
      return { label: '继续 · 本题回炉', note: '答错的题会回到本轮末尾' };
    }
    var lastQ = quick && quick.index >= quick.ids.length - 1;
    return { label: lastQ ? '查看结果' : '下一题', note: '按 Enter 继续' };
  }
  function explainBlockHtml(q, correct) {
    var text = q.explain;
    var media = mediaListOf(q.explainImage, q.explainImages);
    if (!text && !media.length) {
      if (q.type === 'short') text = '题库未附额外解析，参考答案已在上方，按步骤自己复述一遍即可。';
      else if (correct) text = '题库未附详细解析，记住上面的正确答案即可。';
      else text = '题库未附详细解析，对照上面的正确答案订正一遍。';
    }
    var mediaHtml = renderMediaGallery(media, 'explain-media', '答案详解图示');
    return '<div class="feedback-explain-block"><div class="feedback-explain-title">解析</div>' +
      (text ? '<p class="feedback-explain">' + esc(text) + '</p>' : '') +
      mediaHtml +
    '</div>';
  }
  function feedbackHtml(q, mode) {
    var isCike = mode === 'cike', ctx = isCike ? state.activeSession : quick;
    if (!ctx) return '';
    var correct = quizUI.result === 'correct';
    var act = feedbackAction(ctx, isCike, q);
    var title = '', body = '';
    if (q.type === 'short') {
      if (correct) {
        title = '自评：会了';
        body = '<p>已计入正确作答；参考答案已在上方展开。</p>' + explainBlockHtml(q, true);
      } else {
        title = isCike && ctx.phase !== 'new' ? '自评：没把握，本题回炉' : '自评：没把握';
        body = '<p>已记为错题。' + (isCike && ctx.phase !== 'new' ? '本题会排到本轮末尾，稍后再出现一次。' : (isCike ? '需要再记一遍本题。' : '已收入错题本；连续答对 2 次后自动移出。')) + '</p>' + explainBlockHtml(q, false);
      }
    } else if (correct) {
      title = '回答正确';
      body = '<p>' + answerInlineEsc(q) + '</p>' + explainBlockHtml(q, true);
    } else {
      title = '答错了';
      var your = q.type === 'fill' ? '你的答案：' + esc(quizUI.input) : (q.type === 'multi' ? (multiSelection().length ? '你的选择：' + multiSelection().map(function (i) { return optionLetter(i) + '. ' + esc(q.options[i]); }).join('；') : '') : (quizUI.selected != null ? '你的选择：' + optionLetter(quizUI.selected) + '. ' + esc(q.options[quizUI.selected]) : ''));
      body = '<p>正确答案：' + answerInlineEsc(q) + '</p>' + (your ? '<p class="feedback-your">' + your + '</p>' : '') + explainBlockHtml(q, false);
      if (isCike && ctx.phase === 'new') body += '<p class="feedback-your">' + (q.type === 'short' ? '再记一遍后，重新自评。' : (q.explain ? '看懂解析后，再答一次本题。' : '记住正确答案，再答一次本题。')) + '</p>';
      else if (isCike) body += '<p class="feedback-your">本题已排到本轮末尾，稍后会再出现一次。</p>';
      else body += '<p class="feedback-your">已收入错题本；之后连续答对 2 次，会自动移出待订正。</p>';
    }
    return '<div class="feedback ' + (correct ? 'is-correct' : 'is-wrong') + '" role="status">' +
      '<div class="feedback-head"><span class="feedback-icon">' + svg(correct ? 'check' : 'x') + '</span>' + title + '</div>' +
      '<div class="feedback-body">' + body + '</div>' +
      '<div class="feedback-actions"><button type="button" class="btn primary" data-action="feedback-primary">' + act.label + '</button><span class="feedback-note">' + act.note + '</span></div>' +
    '</div>';
  }
  function getHints(q, isCike) {
    var parts;
    if (q.type === 'single' || q.type === 'multi') {
      var keys = q.options.map(function (_, i) { return '<kbd>' + optionLetter(i) + '</kbd>'; }).join('');
      if (q.type === 'multi') parts = ['<span>' + keys + ' 或 <kbd>1</kbd>–<kbd>' + q.options.length + '</kbd> 多选，<kbd>Enter</kbd> 提交</span>'];
      else parts = ['<span>' + keys + ' 或 <kbd>1</kbd>–<kbd>' + q.options.length + '</kbd> 作答</span>'];
    }
    else if (q.type === 'judge') parts = ['<span><kbd>A</kbd><kbd>B</kbd> 或 <kbd>T</kbd><kbd>F</kbd> 作答</span>'];
    else if (q.type === 'fill') parts = ['<span><kbd>Enter</kbd> 提交答案</span>'];
    else parts = [quizUI.revealed ? '<span><kbd>1</kbd> 会了　<kbd>2</kbd> 没把握</span>' : '<span><kbd>Space</kbd> 查看参考答案</span>'];
    if (quizUI.responded) parts.push('<span><kbd>Enter</kbd> ' + (quizUI.result === 'correct' && isCike && state.activeSession && state.activeSession.phase === 'reinforce' ? '立即继续' : '继续') + '</span>');
    parts.push('<span><kbd>F</kbd> 收藏</span>');
    if (!isCike) parts.push('<span><kbd>←</kbd><kbd>→</kbd> 切换题目</span>');
    parts.push('<span><kbd>Ctrl</kbd> AI 答疑 开/关</span>');
    parts.push('<span><kbd>Tab</kbd> 笔记</span>');
    parts.push('<span><kbd>Esc</kbd> 退出</span>');
    return parts.join('');
  }

  /* ---------------------------------------------------------------------
     Cike rolling engine
     --------------------------------------------------------------------- */
  function startCike(opts) {
    var s = {
      id: 'c' + Date.now(), kind: 'cike', ids: opts.ids.slice(), title: opts.title, unitLabel: opts.unitLabel || '',
      unitKey: opts.unitKey || ('free:' + Date.now()), catId: opts.catId || null, size: opts.size || getUnitSize(),
      createdAt: Date.now(), updatedAt: Date.now(), startedAt: Date.now(),
      learnedCount: 0, phase: 'new', reinforceQueue: [], reinforcePos: 0, reviewQueue: [], reviewPos: 0,
      stats: { attempts: 0, correct: 0, wrong: 0 }, wrongIds: [], requeued: 0
    };
    state.activeSession = s; save(); resetQuizUI(); lastSummary = null;
    go('#/cike');
  }
  function renderCike() {
    var s = state.activeSession; if (!s) return '';
    var q = activeQuestion(s); if (!q) return '';
    var n = s.ids.length;
    var statusMain, extra = s.requeued ? '本组已回炉 ' + s.requeued + ' 次' : '';
    if (s.phase === 'new') statusMain = '新学第 <strong>' + (s.learnedCount + 1) + '</strong> / ' + n + ' 题';
    else if (s.phase === 'reinforce') statusMain = '滚动强化 · 第 <strong>' + (s.reinforcePos + 1) + '</strong> / ' + s.reinforceQueue.length + ' 题';
    else statusMain = '结课复习 · 第 <strong>' + (s.reviewPos + 1) + '</strong> / ' + s.reviewQueue.length + ' 题';
    return '<div class="focus-shell" data-route="cike" data-phase="' + s.phase + '">' +
      '<header class="focus-top"><button type="button" class="focus-brand" data-action="cike-exit" aria-label="退出滚动学习">' + MARK_SMALL + '<span>刻题</span></button><div class="focus-title"><strong>滚动学习</strong>' + esc(s.title) + ' · ' + esc(s.unitLabel) + '</div>' + aiTopButton() + '<button type="button" class="btn ghost small focus-exit" data-action="cike-exit">退出</button></header>' +
      '<main class="focus-body cike-body' + (isWideMediaQuestion(q) ? ' is-wide' : '') + '"><h1 class="sr-only">滚动学习：' + esc(s.title) + ' ' + esc(s.unitLabel) + '</h1>' +
        '<div class="study-head">' + renderTrack(s, true) + '<div class="study-status"><span>' + statusMain + '</span><span class="status-extra">' + extra + '</span></div></div>' +
        renderQuestionCard(q, 'cike') +
        '<p class="key-hints">' + getHints(q, true) + '</p>' +
      '</main></div>';
  }
  function currentCtx() { return currentRoute() === 'cike' ? state.activeSession : quick; }
  function bumpSession(ctx, qid, correct) {
    ctx.stats.attempts += 1;
    if (correct) ctx.stats.correct += 1;
    else {
      ctx.stats.wrong += 1;
      if (!ctx.wrongIds.includes(qid)) ctx.wrongIds.push(qid);
    }
    if (state.activeSession === ctx) { ctx.updatedAt = Date.now(); save(); }
  }
  function scheduleAutoAdvance() {
    if (quizUI.timer) { clearTimeout(quizUI.timer); quizUI.timer = null; }
    if (currentRoute() !== 'cike' || !state.activeSession || state.activeSession.phase !== 'reinforce' || quizUI.result !== 'correct') return;
    quizUI.timer = setTimeout(function () {
      quizUI.timer = null;
      if (currentRoute() === 'cike' && state.activeSession && quizUI.responded && quizUI.result === 'correct') advanceAfterFeedback();
    }, 760);
  }
  function optionIndexFromKey(k, n) {
    if (typeof k !== 'string' || k.length !== 1 || n <= 0) return -1;
    var li = 'abcdef'.indexOf(k.toLowerCase());
    if (li >= 0 && li < Math.min(n, 6)) return li;
    if (k >= '1' && k <= '6') { var ni = Number(k) - 1; if (ni < n) return ni; }
    return -1;
  }
  function handleAnswerClick(idx) {
    if (quizUI.responded) return;
    var q = currentQuizQuestion(currentRoute()); if (!q) return;
    if (q.type === 'multi') { toggleMultiOption(idx); return; }
    submitChoice(idx);
  }
  function toggleMultiOption(idx) {
    if (quizUI.responded) return;
    var q = currentQuizQuestion(currentRoute()); if (!q || q.type !== 'multi') return;
    if (!Number.isInteger(idx) || idx < 0 || idx >= q.options.length) return;
    var picks = multiSelection();
    var pos = picks.indexOf(idx);
    if (pos >= 0) picks.splice(pos, 1); else picks.push(idx);
    picks.sort(function (a, b) { return a - b; });
    quizUI.selected = picks;
    render();
  }
  function submitMulti() {
    if (quizUI.responded) return;
    var ctx = currentCtx(); if (!ctx) return;
    var q = currentQuizQuestion(currentRoute()); if (!q || q.type !== 'multi') return;
    var picks = multiSelection();
    if (!picks.length) { toast('先选出你认为正确的选项'); return; }
    var ans = q.answer.slice().sort(function (a, b) { return a - b; });
    var ok = picks.length === ans.length && picks.every(function (v, i) { return v === ans[i]; });
    quizUI.responded = true; quizUI.selected = picks; quizUI.result = ok ? 'correct' : 'wrong';
    recordAttempt(q.id, ok); bumpSession(ctx, q.id, ok);
    if (currentRoute() === 'quick') saveQuickProgress();
    render();
    if (ok) scheduleAutoAdvance();
  }
  function submitChoice(idx) {
    if (quizUI.responded) return;
    var ctx = currentCtx(); if (!ctx) return;
    var q = currentRoute() === 'cike' ? activeQuestion(ctx) : (quick ? QMAP.get(quick.ids[quick.index]) : null);
    if (!q) return;
    var ok = idx === q.answer;
    quizUI.responded = true; quizUI.selected = idx; quizUI.result = ok ? 'correct' : 'wrong';
    recordAttempt(q.id, ok); bumpSession(ctx, q.id, ok);
    if (currentRoute() === 'quick') saveQuickProgress();
    render();
    if (ok) scheduleAutoAdvance();
  }
  function submitFill() {
    if (quizUI.responded) return;
    var ctx = currentCtx(); if (!ctx) return;
    var q = currentRoute() === 'cike' ? activeQuestion(ctx) : (quick ? QMAP.get(quick.ids[quick.index]) : null);
    if (!q) return;
    var input = $('#fill-input'); var val = input ? input.value : quizUI.input;
    val = String(val || '').trim();
    if (!val) { if (input) input.focus(); return; }
    quizUI.input = val;
    var ok = checkFill(q, val);
    quizUI.responded = true; quizUI.selected = null; quizUI.result = ok ? 'correct' : 'wrong';
    recordAttempt(q.id, ok); bumpSession(ctx, q.id, ok);
    if (currentRoute() === 'quick') saveQuickProgress();
    render();
    if (ok) scheduleAutoAdvance();
  }
  function revealShort() {
    if (quizUI.responded || quizUI.revealed) return;
    quizUI.revealed = true;
    if (currentRoute() === 'quick') saveQuickProgress();
    render();
  }
  function rateShort(known) {
    if (quizUI.responded || !quizUI.revealed) return;
    var ctx = currentCtx(); if (!ctx) return;
    var q = currentRoute() === 'cike' ? activeQuestion(ctx) : (quick ? QMAP.get(quick.ids[quick.index]) : null);
    if (!q) return;
    quizUI.responded = true; quizUI.selfRated = known; quizUI.selected = known ? 1 : 0; quizUI.result = known ? 'correct' : 'wrong';
    recordAttempt(q.id, known); bumpSession(ctx, q.id, known);
    if (currentRoute() === 'quick') saveQuickProgress();
    render();
    if (known) scheduleAutoAdvance();
  }
  function advanceAfterFeedback() {
    if (!quizUI.responded) return;
    if (quizUI.timer) { clearTimeout(quizUI.timer); quizUI.timer = null; }
    var route = currentRoute(), correct = quizUI.result === 'correct';
    if (route === 'cike') {
      var s = state.activeSession; if (!s) return;
      if (!correct) {
        if (s.phase === 'new') { resetQuizUI(); render(); return; }
        // requeue current index to end of this round's queue
        if (s.phase === 'reinforce') {
          var idx = s.reinforceQueue[s.reinforcePos];
          s.reinforceQueue.push(idx); s.requeued += 1; s.reinforcePos += 1;
          if (s.reinforcePos >= s.reinforceQueue.length) startReview(s);
          s.updatedAt = Date.now(); save(); resetQuizUI(); render(); return;
        }
        if (s.phase === 'review') {
          var ridx = s.reviewQueue[s.reviewPos];
          s.reviewQueue.push(ridx); s.requeued += 1; s.reviewPos += 1;
          if (s.reviewPos >= s.reviewQueue.length) { finishCike(s); return; }
          s.updatedAt = Date.now(); save(); resetQuizUI(); render(); return;
        }
        resetQuizUI(); render(); return;
      }
      // correct
      if (s.phase === 'new') {
        s.learnedCount += 1;
        // 新学阶段只向前走；整组学完后，才开始一遍完整的滚动强化。
        if (s.learnedCount >= s.ids.length) {
          s.reinforceQueue = range(s.ids.length); s.reinforcePos = 0; s.phase = 'reinforce';
        }
        s.updatedAt = Date.now(); save(); resetQuizUI(); render(); return;
      }
      if (s.phase === 'reinforce') {
        s.reinforcePos += 1;
        if (s.reinforcePos >= s.reinforceQueue.length) startReview(s);
        s.updatedAt = Date.now(); save(); resetQuizUI(); render(); return;
      }
      if (s.phase === 'review') {
        s.reviewPos += 1;
        if (s.reviewPos >= s.reviewQueue.length) { finishCike(s); return; }
        s.updatedAt = Date.now(); save(); resetQuizUI(); render(); return;
      }
    } else if (route === 'quick') {
      if (!quick) return;
      quick.pending = null;
      if (quick.index >= quick.ids.length - 1) { finishQuick(); return; }
      quick.index += 1; resetQuizUI(); saveQuickProgress(); render(); return;
    }
  }
  function finishCike(s) {
    var n = s.ids.length, attempts = s.stats.attempts, correct = s.stats.correct, wrong = s.stats.wrong;
    var acc = attempts ? correct / attempts : 0, sec = Math.max(1, Math.round((Date.now() - s.startedAt) / 1000));
    var wrongIds = s.wrongIds.slice();
    if (s.unitKey && s.unitKey.indexOf('wrong:') !== 0) {
      state.units[s.unitKey] = { completedAt: Date.now(), attempts: attempts, correct: correct, wrong: wrong, acc: acc, total: n };
    }
    var dk = dayKey();
    if (!state.daily[dk]) state.daily[dk] = { answered: 0, correct: 0, units: 0 };
    state.daily[dk].units += 1;
    var summary = { kind: 'cike', title: s.title, unitLabel: s.unitLabel, total: n, attempts: attempts, correct: correct, wrong: wrong, accuracy: acc, seconds: sec, at: Date.now(), wrongIds: wrongIds, unitKey: s.unitKey, catId: s.catId || null, ids: s.ids.slice(), requeued: s.requeued };
    state.sessions.unshift({ kind: 'cike', title: s.title, unitLabel: s.unitLabel, total: n, attempts: attempts, correct: correct, wrong: wrong, accuracy: acc, seconds: sec, at: summary.at, wrongCount: wrongIds.length });
    state.sessions = state.sessions.slice(0, 30);
    state.activeSession = null; lastSummary = summary; resetQuizUI(); save();
    go('#/summary');
  }
  function askCikeExit() {
    var s = state.activeSession; if (!s) { go('#/home'); return; }
    openModal({ type: 'confirm', title: '先滚到这里？', message: '这一组的进度已经自动保存（已学 ' + s.learnedCount + ' / ' + s.ids.length + ' 题 · ' + phaseLabel(s.phase) + '）。回到首页后，点“继续滚动学习”就能接着这一组继续。', confirmLabel: '保存并退出', cancelLabel: '继续学习', onConfirm: function () { resetQuizUI(); go('#/home'); } });
  }

  /* ---------------------------------------------------------------------
     Quick practice engine
     --------------------------------------------------------------------- */
  function quickProgressPanel() {
    var qs = state.quickSession; if (!qs || !qs.ids || !qs.ids.length) return '';
    var total = qs.ids.length, pos = Math.min(total, qs.index + 1);
    var done = Math.min(total, qs.index + (qs.pending && qs.pending.responded ? 1 : 0));
    var pct = Math.round(done / total * 100);
    return '<section class="panel quick-progress-panel" aria-label="未完成的速刷">' +
      '<div class="quick-progress-info"><span class="pill pill-teal">速刷进行中</span>' +
        '<div class="quick-progress-title">' + esc(qs.title) + '</div>' +
        '<div class="quick-progress-sub">上次做到第 ' + pos + ' / ' + total + ' 题 · 已答对 ' + qs.stats.correct + ' 题' + (qs.stats.wrong ? ' · 答错 ' + qs.stats.wrong + ' 题' : '') + '</div></div>' +
      '<div class="quick-progress-side"><div class="quick-bar" role="progressbar" aria-valuemin="0" aria-valuemax="' + total + '" aria-valuenow="' + done + '" aria-label="速刷已答进度"><i style="width:' + pct + '%"></i></div>' +
        '<div class="quick-progress-actions"><button type="button" class="btn primary small" data-action="resume-quick">继续速刷</button><button type="button" class="btn ghost small" data-action="discard-quick">放弃</button></div></div>' +
    '</section>';
  }
  function startQuick(opts) {
    if (!opts.ids || !opts.ids.length) return;
    var ids = opts.ids.slice();
    if (opts.shuffle) ids = shuffle(ids);
    quick = { ids: ids, title: opts.title || '速刷', origin: opts.origin || '#/bank', index: 0, stats: { attempts: 0, correct: 0, wrong: 0 }, wrongIds: [], startedAt: Date.now(), updatedAt: Date.now(), done: false, pending: null };
    state.quickSession = quick;
    lastSummary = null; resetQuizUI(); save();
    go('#/quick');
  }
  function currentQuizQuestion(route) {
    if (route === 'quick') return quick ? (QMAP.get(quick.ids[quick.index]) || null) : null;
    if (route === 'cike') { var s = state.activeSession; return s ? activeQuestion(s) : null; }
    return null;
  }
  function focusFillIfReady(route) {
    if (ui.modal || quizUI.responded || quizUI.noteOpen) return;
    var q = currentQuizQuestion(route);
    if (!q || q.type !== 'fill') return;
    var input = $('#fill-input');
    if (!input || input.disabled) return;
    try { input.focus({ preventScroll: true }); } catch (e) { input.focus(); }
  }
  function exitQuizWithSave(route) {
    if (route === 'quick') {
      if (!quick) { go('#/bank'); return; }
      saveQuickProgress();
      var origin = quick.origin || '#/bank';
      quick = null;
      resetQuizUI();
      save();
      go(origin);
      toast('进度已保存');
      return;
    }
    if (route === 'cike') {
      if (!state.activeSession) { go('#/home'); return; }
      state.activeSession.updatedAt = Date.now();
      save();
      resetQuizUI();
      go('#/home');
      toast('进度已保存');
    }
  }
  function renderQuick() {
    if (!quick) return '';
    var q = QMAP.get(quick.ids[quick.index]); if (!q) return '';
    var total = quick.ids.length, done = quick.index + (quizUI.responded ? 1 : 0);
    var width = Math.round(done / total * 100);
    var atStart = quick.index === 0, atEnd = quick.index === total - 1;
    return '<div class="focus-shell" data-route="quick">' +
      '<header class="focus-top"><button type="button" class="focus-brand" data-action="quick-exit" aria-label="退出速刷">' + MARK_SMALL + '<span>刻题</span></button><div class="focus-title"><strong>速刷</strong>' + esc(quick.title) + '</div>' + aiTopButton() + '<button type="button" class="btn ghost small focus-exit" data-action="quick-exit">退出</button></header>' +
      '<main class="focus-body' + (isWideMediaQuestion(q) ? ' is-wide' : '') + '"><h1 class="sr-only">速刷：' + esc(quick.title) + '</h1>' +
        '<div class="quick-head"><div class="quick-topline"><div class="quick-pos"><span>第</span><input id="quick-pos" class="quick-pos-input" type="number" min="1" max="' + total + '" step="1" value="' + (quick.index + 1) + '" inputmode="numeric" autocomplete="off" aria-label="输入题号，按 Enter 或点跳转"><span>/ ' + total + ' 题</span><button type="button" class="quick-pos-go" data-action="quick-jump">跳转</button></div><span class="quick-title-text" title="' + esc(quick.title) + '">' + esc(quick.title) + '</span></div><div class="quick-bar" role="progressbar" aria-valuemin="0" aria-valuemax="' + total + '" aria-valuenow="' + done + '" aria-label="速刷进度"><i style="width:' + width + '%"></i></div></div>' +
        renderQuestionCard(q, 'quick') +
        '<div class="quick-pager">' +
          '<button type="button" class="btn ghost small" data-action="quick-prev"' + (atStart ? ' disabled' : '') + '>' + svg('arrowLeft') + '<span>上一题</span></button>' +
          '<button type="button" class="btn ghost small" data-action="quick-next"' + (atEnd && !quizUI.responded ? ' disabled' : '') + '><span>' + (atEnd && quizUI.responded ? '查看结果' : '下一题') + '</span>' + svg('chevron') + '</button>' +
        '</div>' +
        '<p class="key-hints">' + getHints(q, false) + '</p>' +
      '</main></div>';
  }
  function jumpQuickTo(raw) {
    if (!quick) return;
    var total = quick.ids.length, n = Number(raw);
    if (!Number.isInteger(n) || n < 1 || n > total) {
      toast('请输入 1 到 ' + total + ' 之间的题号');
      var input = $('#quick-pos'); if (input) { input.value = quick.index + 1; input.focus(); input.select(); }
      return;
    }
    if (n === quick.index + 1) { return; }
    // 已提交的作答已经随 recordAttempt 保存；跳走后当前题未提交的草稿不留。
    quick.index = n - 1;
    quick.pending = null;
    resetQuizUI();
    saveQuickProgress();
    render();
    window.scrollTo(0, 0);
    toast('已跳到第 ' + n + ' 题');
  }
  function stepQuick(delta) {
    if (!quick || currentRoute() !== 'quick') return;
    var total = quick.ids.length, next = quick.index + delta;
    if (next < 0) { toast('已经是第一题'); return; }
    if (next >= total) {
      if (quizUI.responded) { advanceAfterFeedback(); return; }
      toast('已经是最后一题，答完按 Enter 查看结果');
      return;
    }
    // 和手动跳转一样：已提交的作答已经保存，跳走后当前题未提交的草稿不留。
    quick.index = next;
    quick.pending = null;
    resetQuizUI();
    saveQuickProgress();
    render();
    window.scrollTo(0, 0);
  }
  function finishQuick() {
    var qk = quick; if (!qk) return;
    var n = qk.ids.length, attempts = qk.stats.attempts, correct = qk.stats.correct, wrong = qk.stats.wrong;
    var acc = attempts ? correct / attempts : 0, sec = Math.max(1, Math.round((Date.now() - qk.startedAt) / 1000));
    var summary = { kind: 'quick', title: qk.title, origin: qk.origin, total: n, attempts: attempts, correct: correct, wrong: wrong, accuracy: acc, seconds: sec, at: Date.now(), wrongIds: qk.wrongIds.slice(), ids: qk.ids.slice() };
    state.sessions.unshift({ kind: 'quick', title: qk.title, total: n, attempts: attempts, correct: correct, wrong: wrong, accuracy: acc, seconds: sec, at: summary.at, wrongCount: summary.wrongIds.length });
    state.sessions = state.sessions.slice(0, 30);
    lastSummary = summary; state.quickSession = null; quick = null; resetQuizUI(); save();
    go('#/summary');
  }
  function askQuickExit() {
    if (!quick) { go('#/bank'); return; }
    if (quick.stats.attempts === 0 && !quizUI.responded && !quizUI.revealed) { state.quickSession = null; resetQuizUI(); quick = null; save(); go('#/bank'); return; }
    var pos = quizUI.responded || quizUI.revealed ? '当前这道题连同答案已经保存' : '下一道题的位置已经保存';
    openModal({ type: 'confirm', title: '先退出这次速刷？', message: '进度已自动保存：' + (quick.index + 1) + ' / ' + quick.ids.length + ' 题，' + pos + '。回到首页或题库后，点“继续速刷”就能接着做。', confirmLabel: '保存并退出', cancelLabel: '继续速刷', onConfirm: function () { var o = quick && quick.origin ? quick.origin : '#/bank'; if (quick && (quizUI.responded || quizUI.revealed)) saveQuickProgress(); quick = null; resetQuizUI(); go(o); } });
  }
  function askDiscardQuick() {
    var qs = state.quickSession; if (!qs) return;
    openModal({ type: 'confirm', title: '放弃这次速刷？', message: '放弃后，<strong>' + esc(qs.title) + '</strong> 的速刷进度将从第 ' + (qs.index + 1) + ' 题清除，已经产生的作答统计和错题不受影响。', confirmLabel: '放弃速刷', cancelLabel: '保留进度', onConfirm: function () { state.quickSession = null; if (quick === qs) quick = null; resetQuizUI(); save(); toast('已放弃速刷'); render(); } });
  }
  function withQuickReplaceConfirm(begin) {
    var qs = state.quickSession;
    if (!qs || !qs.ids || !qs.ids.length) { begin(); return; }
    openModal({ type: 'confirm', title: '开始新的速刷？', message: '当前有一次未完成的速刷（<strong>' + esc(qs.title) + '</strong>，第 ' + Math.min(qs.ids.length, qs.index + 1) + ' / ' + qs.ids.length + ' 题）。开始新的速刷会替换它，原进度不会保留。', confirmLabel: '开始新的速刷', cancelLabel: '保留原进度', onConfirm: begin });
  }

  /* ---------------------------------------------------------------------
     Summary
     --------------------------------------------------------------------- */
  function renderSummary() {
    var s = lastSummary; if (!s) return '';
    var isCike = s.kind === 'cike', acc = s.attempts ? pctText(s.accuracy) : '—';
    var title = isCike ? '这一组，滚熟了。' : '这一轮速刷完成。';
    var sub = isCike ? (esc(s.title) + ' · ' + esc(s.unitLabel || '') + ' · 共 ' + s.total + ' 题') : (esc(s.title) + ' · 共 ' + s.total + ' 题');
    var rec = isCike ? recommendedUnit(s.catId) : null;
    var originLabel = ({ '#/home': '返回首页', '#/wrong': '返回错题本', '#/roll': '返回滚动刷题', '#/learn': '返回背知识', '#/bank': '返回题库' })[s.origin] || '返回题库';
    var primary = isCike
      ? '<button type="button" class="btn primary lg" data-action="summary-next">再滚一组</button>'
      : '<button type="button" class="btn primary lg" data-action="summary-origin">' + originLabel + '</button>';
    var secondary = isCike
      ? '<button type="button" class="btn" data-action="summary-home">返回首页</button>'
      : '<button type="button" class="btn" data-action="summary-retry">再刷一遍</button>';
    var wrongBlock = '';
    if (s.wrongIds.length) {
      wrongBlock = '<section class="summary-panel" aria-labelledby="summary-wrong-title"><h2 id="summary-wrong-title">这一轮需要再看一眼的 ' + s.wrongIds.length + ' 道题</h2><p class="panel-sub">答错的题已经进入错题本；连续答对 2 次后会自动移入“已订正”。点击题目可查看完整解析。</p>' +
        s.wrongIds.map(function (id) { var q = QMAP.get(id); if (!q) return ''; return questionRowHtml(q, '正确答案：' + answerPlain(q) + ' · 本轮曾答错', { hideStatus: true }); }).join('') + '</section>';
    }
    var footNote = isCike
      ? '滚动强化与结课复习中，答错会回到本轮末尾再出现，直到答对；本组最终作答 ' + s.attempts + ' 次。'
      : '速刷按顺序完成，每题只判定一次；答错的题已收入错题本。';
    return '<div class="summary-wrap">' +
      '<header class="summary-head"><h1>' + title + '</h1><p class="summary-sub">' + sub + '</p></header>' +
      '<div class="stat-strip">' +
        statCell('作答次数', s.attempts, '次', '答对 ' + s.correct + ' 次 · 答错 ' + s.wrong + ' 次') +
        statCell('正确率', acc, '', s.correct + ' / ' + s.attempts + ' 次作答') +
        statCell('错题', s.wrongIds.length, '道', s.wrongIds.length ? '已自动收入错题本' : '本轮没有错题') +
        statCell('用时', fmtDuration(s.seconds), '', isCike ? '完成一组完整滚动' : '完成一次速刷') +
      '</div>' +
      '<p class="summary-note">' + footNote + '</p>' +
      wrongBlock +
      '<div class="summary-actions">' + primary + secondary + (s.wrongIds.length ? '<button type="button" class="btn ghost" data-action="summary-wrong">去错题本</button>' : '') + '</div>' +
      (isCike ? '<p class="summary-next">下一组：' + esc(rec.cat.name) + ' · ' + esc(rec.unit.label) + '（' + esc(rec.unit.range) + '）</p>' : '') +
    '</div>';
  }
  function summaryNext() {
    if (!lastSummary) { go('#/home'); return; }
    var rec = recommendedUnit(lastSummary.catId || null);
    lastSummary = null;
    startCikeViaUnit(rec.cat, rec.unit);
  }
  function summaryOrigin() {
    var o = lastSummary && lastSummary.origin ? lastSummary.origin : '#/bank';
    go(o);
  }
  function summaryHome() { go('#/home'); }

  /* ---------------------------------------------------------------------
     Start helpers
     --------------------------------------------------------------------- */
  function startCikeViaUnit(cat, unit) {
    startCike({ ids: unit.ids, title: cat.name, unitLabel: unit.label + '（' + unit.range + '）', unitKey: unit.key, catId: cat.id, size: unit.size });
  }
  function withReplaceConfirm(begin) {
    var a = state.activeSession;
    if (!a) { begin(); return; }
    openModal({ type: 'confirm', title: '开始新的一组？', message: '当前有一组未完成的滚动学习（<strong>已学 ' + a.learnedCount + ' / ' + a.ids.length + ' 题</strong>）。开始新的一组会替换它，原组未完成的进度不会保留；已经产生的作答统计会保留。', confirmLabel: '开始新的一组', cancelLabel: '先不换', onConfirm: begin });
  }
  function startLearnForScope(scope, opts) {
    startKnowledge(scope, opts || {});
    go('#/learn');
  }
  function startRecommendedLearn() {
    var sc = recommendedKnowledgeScope();
    startKnowledge(sc || 'all');
    go('#/learn');
  }
  function startLearnAll() { startKnowledge('all'); go('#/learn'); }
  function handleUnitStart(catId, unitIndex) {
    var cat = CATMAP.get(catId); if (!cat) return;
    var units = getUnits(catId); var unit = units[unitIndex]; if (!unit) return;
    var begin = function () { closeModal(false); startCikeViaUnit(cat, unit); };
    withReplaceConfirm(begin);
  }
  function startRecommended() {
    var rec = recommendedUnit(null);
    var begin = function () { closeModal(false); startCikeViaUnit(rec.cat, rec.unit); };
    withReplaceConfirm(begin);
  }
  function handleCategoryQuick(catId) {
    var cat = CATMAP.get(catId); if (!cat) return;
    var from = (ui.modal && ui.modal.from) || currentRoute();
    var origin = (from === 'home' || from === 'roll' || from === 'learn') ? '#/' + from : '#/home';
    var ids = categoryQuestions(catId).map(function (q) { return q.id; });
    if (!ids.length) return;
    var opts = { ids: ids, title: cat.name + ' · 章节速刷', origin: origin, shuffle: false };
    withQuickReplaceConfirm(function () { closeModal(false); startQuick(opts); });
  }
  function startBankQuick() {
    var ids = getFilteredBank().map(function (q) { return q.id; });
    if (!ids.length) return;
    var opts = { ids: ids, title: bankQuickTitle(), origin: '#/bank', shuffle: !!ui.bank.shuffle };
    withQuickReplaceConfirm(function () { startQuick(opts); });
  }
  function startWrongCike() {
    var pending = pendingWrongList(); if (!pending.length) return;
    var size = getUnitSize(), take = pending.slice(0, size);
    var begin = function () {
      closeModal(false);
      startCike({ ids: take.map(function (q) { return q.id; }), title: '错题滚动', unitLabel: '最需订正的 ' + take.length + ' 道（待订正共 ' + pending.length + ' 道）', unitKey: 'wrong:' + Date.now(), catId: null, size: take.length });
      if (pending.length > take.length) setTimeout(function () { toast('本轮先滚最需订正的 ' + take.length + ' 道，其余 ' + (pending.length - take.length) + ' 道下一轮继续'); }, 500);
    };
    withReplaceConfirm(begin);
  }

  /* ---------------------------------------------------------------------
     Modals
     --------------------------------------------------------------------- */
  function openModal(m) {
    if (!ui.modal) { ui.modalLastFocus = document.activeElement; }
    ui.modal = m; renderModal();
  }
  function closeModal(restoreFocus) {
    var had = !!ui.modal;
    ui.modal = null;
    var root = $('#modal-root'); if (root) root.innerHTML = '';
    document.body.classList.remove('modal-open');
    if (had && restoreFocus !== false && ui.modalLastFocus && document.contains(ui.modalLastFocus)) {
      try { ui.modalLastFocus.focus({ preventScroll: true }); } catch (e) { ui.modalLastFocus.focus(); }
    }
    if (had && restoreFocus !== false) ui.modalLastFocus = null;
  }
  function focusModal() {
    var root = $('#modal-root'); if (!root) return;
    var target = root.querySelector('[data-autofocus]') || root.querySelector('.modal-close') || root.querySelector('button, a, input, select');
    if (target) { try { target.focus({ preventScroll: true }); } catch (e) { target.focus(); } }
  }
  function renderModal() {
    var root = $('#modal-root'); if (!root) return;
    var m = ui.modal;
    if (!m) { root.innerHTML = ''; document.body.classList.remove('modal-open'); return; }
    var html = '';
    if (m.type === 'category') html = categoryModalHtml(m);
    else if (m.type === 'scope') html = learnScopeModalHtml(m);
    else if (m.type === 'question') html = questionModalHtml(m);
    else if (m.type === 'confirm') html = confirmModalHtml(m);
    else if (m.type === 'import') html = importModalHtml(m);
    else if (m.type === 'theme') html = themeModalHtml();
    else if (m.type === 'courseSwitch') html = courseSwitchModalHtml();
    else if (m.type === 'courseAdd') html = courseAddModalHtml();
    root.innerHTML = html;
    document.body.classList.add('modal-open');
    focusModal();
  }
  function themePresetButtonsHtml() {
    return THEME_PRESETS.map(function (p) {
      var active = theme.accent === p.color;
      return '<button type="button" class="theme-swatch' + (active ? ' is-active' : '') + '" data-action="theme-color" data-color="' + p.color + '" aria-pressed="' + (active ? 'true' : 'false') + '" aria-label="主题色：' + p.name + '">' +
        '<span class="theme-swatch-dot" style="background:' + p.color + '"></span><span class="theme-swatch-name">' + p.name + '</span>' + (active ? '<span class="theme-swatch-check">' + svg('check') + '</span>' : '') + '</button>';
    }).join('');
  }
  function themeModalHtml() {
    var veilPct = Math.round(Math.min(0.95, Math.max(0.25, Number(theme.bgVeil) || DEFAULT_THEME.bgVeil)) * 100);
    var panelPct = Math.round((1 - Math.min(1, Math.max(0.1, Number(theme.panelAlpha) || DEFAULT_THEME.panelAlpha))) * 100);
    var hasBg = !!theme.bgImage;
    var preset = THEME_PRESETS.some(function (p) { return p.color === theme.accent; });
    return '<div class="modal-overlay" data-overlay="1"><section class="modal theme-modal" role="dialog" aria-modal="true" aria-labelledby="theme-modal-title">' +
      '<div class="modal-head"><div><h2 id="theme-modal-title">主题与背景</h2><p class="modal-sub">挑一个顺眼的主题色，也可以把你喜欢的图片铺成背景。设置只保存在这台浏览器里。</p></div><button type="button" class="icon-btn modal-close" data-action="close-modal" aria-label="关闭">' + svg('close') + '</button></div>' +
      '<div class="modal-body">' +
        '<section class="theme-section" aria-labelledby="theme-color-title"><div class="theme-section-head"><h3 id="theme-color-title">主题色</h3><span class="theme-current">当前 <code id="theme-color-value">' + esc(theme.accent) + '</code></span></div>' +
          '<div class="theme-swatches" role="group" aria-label="主题色">' + themePresetButtonsHtml() + '</div>' +
          '<label class="theme-custom" for="theme-color-custom"><span class="theme-custom-label">自定义颜色</span><input id="theme-color-custom" type="color" value="' + esc(theme.accent) + '"><span class="theme-custom-hint">' + (preset ? '也可以直接点上面的色块' : '正在使用自定义颜色') + '</span></label>' +
        '</section>' +
        '<section class="theme-section" aria-labelledby="theme-bg-title"><div class="theme-section-head"><h3 id="theme-bg-title">背景图片</h3><span class="theme-current">只存在当前浏览器</span></div>' +
          '<div class="theme-bg-row">' +
            (hasBg ? '<div class="theme-bg-preview has-image" role="img" aria-label="当前背景图预览"></div>' : '<div class="theme-bg-preview"><span>还没有背景图</span></div>') +
            '<div class="theme-bg-actions">' +
              '<div class="btn-row"><button type="button" class="btn small" data-action="theme-bg-choose">' + svg('upload') + (hasBg ? '更换图片' : '导入图片') + '</button>' + (hasBg ? '<button type="button" class="btn small danger" data-action="theme-bg-remove">' + svg('trash') + '移除背景</button>' : '') + '</div>' +
              '<p class="theme-hint">支持 JPG、PNG、WebP 等常见图片。导入时会自动压缩到合适尺寸；更换时新图会直接替换旧图。</p>' +
              '<input id="theme-bg-file" type="file" accept="image/*" hidden>' +
            '</div>' +
          '</div>' +
          '<div class="theme-veil' + (hasBg ? '' : ' is-disabled') + '"><label for="theme-bg-veil">背景淡化 <strong id="theme-bg-veil-val">' + veilPct + '%</strong></label><input id="theme-bg-veil" class="theme-range" type="range" min="25" max="95" step="1" value="' + veilPct + '"' + (hasBg ? '' : ' disabled') + '><span class="theme-veil-hint">数字越大，背景越淡，文字越清楚。</span></div>' +
        '</section>' +
        '<section class="theme-section" aria-labelledby="theme-panel-title"><div class="theme-section-head"><h3 id="theme-panel-title">板块透明度</h3><span class="theme-current">0% 不透明 · 90% 最透</span></div>' +
          '<div class="theme-veil"><label for="theme-panel-alpha">板块透明度 <strong id="theme-panel-alpha-val">' + panelPct + '%</strong></label><input id="theme-panel-alpha" class="theme-range" type="range" min="0" max="90" step="1" value="' + panelPct + '"><span class="theme-veil-hint">数字越大，卡片和侧栏越透，背景图越明显；0% 就是纯白不透明。</span></div>' +
        '</section>' +
      '</div>' +
      '<div class="modal-foot"><button type="button" class="btn small ghost" data-action="theme-reset">恢复默认外观</button><div class="foot-actions"><button type="button" class="btn primary" data-action="close-modal">完成</button></div></div>' +
    '</section></div>';
  }
  function openCategoryModal(catId) {
    var cat = CATMAP.get(catId), kc = KCATMAP.get(catId);
    if (!cat && !kc) return;
    openModal({ type: 'category', catId: catId, from: currentRoute() === 'cike' ? 'home' : currentRoute() });
  }
  function categoryModalHtml(m) {
    var cat = CATMAP.get(m.catId) || null, kc = KCATMAP.get(m.catId) || cat;
    if (!kc) return '';
    var catId = kc.id;
    var size = getUnitSize(), units = getUnits(catId, size), active = state.activeSession;
    var qs = categoryQuestions(catId), seen = 0; qs.forEach(function (q) { if (seenOf(q.id) > 0) seen++; });
    var ks = kScopeStats(catId), ksession = state.knowledge.session;
    var kActive = !!(ksession && !ksession.done && ksession.scope === catId);
    var kRemain = kActive ? ksession.queue.length : (ks.total - ks.mastered);
    var kLabel = kActive ? '继续背本章知识（还剩 ' + kRemain + ' 条）' : (ks.mastered >= ks.total && ks.total > 0 ? '复习本章知识（已全部背熟）' : '背本章知识（' + ks.total + ' 条 · 已背熟 ' + ks.mastered + ' 条）');
    var rows = units.map(function (u) {
      var done = state.units[u.key], isActive = !!(active && active.unitKey === u.key);
      var topics = []; u.ids.forEach(function (id) { var q = QMAP.get(id); if (q && q.topic && !topics.includes(q.topic)) topics.push(q.topic); });
      var sub = topics.slice(0, 2).join(' / ') + (topics.length > 2 ? ' 等' : '');
      var side = '';
      if (isActive) side = '<span class="pill pill-teal">进行中</span><span class="unit-badge">已学 ' + active.learnedCount + ' / ' + active.ids.length + ' 题</span>';
      else if (done) side = '<span class="pill pill-pos">已完成</span><span class="unit-badge">正确率 ' + pctText(done.acc || 0) + '% · ' + done.attempts + ' 次作答</span>';
      else side = '<span class="unit-badge">' + u.ids.length + ' 题</span>';
      return '<button type="button" class="unit-row' + (isActive ? ' is-active' : '') + '" data-action="unit-start" data-cat="' + esc(catId) + '" data-unit="' + u.index + '">' +
        '<span class="unit-main"><span class="unit-title">' + esc(u.label) + ' · 第 ' + u.start + '–' + u.end + ' 题</span><span class="unit-sub">主题：' + esc(sub || kc.desc || '') + '</span></span>' +
        '<span class="unit-side">' + side + '</span><span class="chev">' + svg('chevron') + '</span></button>';
    }).join('');
    var knowBox = ks.total
      ? '<div class="cat-start-box cat-know-box"><div class="cat-start-label">第一步 · 背知识</div><h3>直接显示，一条条背熟</h3><p>本章 ' + ks.total + ' 条知识点，已背熟 ' + ks.mastered + ' 条。点“会了”进入下一条；“还不熟”会放到本轮末尾，稍后再背。</p><button type="button" class="btn primary" data-action="cat-start-knowledge" data-cat="' + esc(catId) + '">' + esc(kLabel) + '</button></div>'
      : '<div class="cat-start-box cat-know-box"><div class="cat-start-label">第一步 · 背知识</div><h3>本章暂无知识点</h3><p>可以直接用下面的题目滚动检测；需要背的知识点可以在自建科目的数据里补充。</p></div>';
    var quickBtn = qs.length
      ? '<button type="button" class="btn" data-action="category-quick" data-cat="' + esc(catId) + '">速刷本章全部</button>'
      : '<button type="button" class="btn" disabled>本章暂无题目</button>';
    var listHtml = qs.length ? '<div class="cat-section-title"><span>滚动刷题 · 选一组开始</span><small>已练 ' + seen + ' / ' + qs.length + ' 题 · 已掌握 ' + qs.filter(function (q) { return isMasteredP(getP(q.id)); }).length + ' 题</small></div>' + '<div class="unit-list">' + (rows || '') + '</div>' : '';
    return '<div class="modal-overlay" data-overlay="1"><section class="modal wide" role="dialog" aria-modal="true" aria-labelledby="cat-modal-title">' +
      '<div class="modal-head"><div><h2 id="cat-modal-title">' + esc(kc.name) + '</h2><p class="modal-sub">' + esc(kc.desc || (cat && cat.desc) || '') + '</p></div><button type="button" class="icon-btn modal-close" data-action="close-modal" aria-label="关闭">' + svg('close') + '</button></div>' +
      '<div class="modal-body"><div class="cat-start-grid">' +
        knowBox +
        '<div class="cat-start-box"><div class="cat-start-label">第二步 · 滚动检测</div><h3>用题目检测记住了没有</h3><p>' + (qs.length ? '本章 ' + qs.length + ' 道题，分 ' + units.length + ' 组（每组 ' + size + ' 题）。建议先背知识，再选一组开始滚动。' : (ks.total ? '本章没有配套题目，先把上面的知识点背熟即可。' : '本章目前没有内容，可以回到首页切换章节。')) + '</p><div class="btn-row">' + quickBtn + '</div></div>' +
      '</div>' + listHtml + '</div>' +
      '<div class="modal-foot"><span class="foot-note">' + (qs.length ? '每组 ' + size + ' 题；可在“学习数据”调整每组题量。选一组即开始“新学 → 滚动强化 → 结课复习”。' : (ks.total ? '点“背本章知识”逐条背诵；关掉弹窗可回到首页看整体进度。' : '可以回到首页切换有内容的章节。')) + '</span></div>' +
    '</section></div>';
  }
  function courseRowHtml(c, active) {
    var qn = countCourseQuestions(c), kn = countCourseKnowledge(c);
    var tags = [];
    if (active) tags.push('<span class="pill pill-teal">当前</span>');
    tags.push('<span class="course-row-tag">' + (c.builtin ? '内置科目' : '自建科目') + '</span>');
    return '<button type="button" class="course-row' + (active ? ' is-active' : '') + '" data-action="course-pick" data-id="' + esc(c.id) + '"' + (active ? ' aria-current="true"' : '') + '>' +
      '<span class="course-row-main"><span class="course-row-name">' + esc(c.name) + '</span>' +
      '<span class="course-row-meta">' + kn + ' 条知识点 · ' + qn + ' 道题</span></span>' +
      '<span class="course-row-side">' + tags.join('') + '<span class="chev">' + svg(active ? 'check' : 'chevron') + '</span></span>' +
    '</button>';
  }
  function courseSwitchModalHtml() {
    var list = allCourses();
    return '<div class="modal-overlay" data-overlay="1"><section class="modal narrow" role="dialog" aria-modal="true" aria-labelledby="course-switch-title">' +
      '<div class="modal-head"><div><h2 id="course-switch-title">切换科目</h2><p class="modal-sub">每个科目单独保存进度、笔记、错题和导入题。当前在《' + esc(CURRENT_COURSE ? CURRENT_COURSE.name : '') + '》。</p></div><button type="button" class="icon-btn modal-close" data-action="close-modal" aria-label="关闭">' + svg('close') + '</button></div>' +
      '<div class="modal-body"><div class="course-list">' + list.map(function (c) { return courseRowHtml(c, CURRENT_COURSE && c.id === CURRENT_COURSE.id); }).join('') + '</div></div>' +
      '<div class="modal-foot"><button type="button" class="btn small" data-action="open-course-add">' + svg('plus') + '新增科目</button><div class="foot-actions"><button type="button" class="btn" data-action="close-modal">关闭</button></div></div>' +
    '</section></div>';
  }
  function courseDataTemplateObject() {
    return {
      _说明: 'questions 里的题目可以按这个结构写；没有 id 会自动编号。single 的 answer 写选项下标（从 0 开始）或字母，multi 的 answer 写数组（如 ["A","C"]）。knowledge.cards 是背知识卡片，points 是字符串数组。',
      name: '示例科目',
      questions: {
        meta: { course: '示例科目', title: '示例科目题库', version: '1.0', sources: [{ label: '自建科目', file: '手动整理' }], bySource: { '自建科目': 1 }, revisions: [] },
        categories: [{ id: 'ch1', order: 1, name: '第一章 示例章节', short: '示例章节', desc: '这一章用来演示题目和知识点的写法' }],
        questions: [{
          id: 'demo-q1', type: 'single', category: 'ch1', topic: '示例知识点', level: 1,
          stem: '示例：以下哪一项是这门课的学习目标？', options: ['掌握基本概念', '背下所有选项', '跳过例题', '只看标题'], answer: 0,
          explain: '示例解析：先理解概念，再用题目检查。', sources: [{ code: 'CUSTOM', label: '自建科目', no: '' }]
        }]
      },
      knowledge: {
        meta: { title: '示例科目背知识清单', version: '1.0', note: '' },
        categories: [{ id: 'ch1', order: 1, name: '第一章 示例章节', short: '示例章节', desc: '这一章用来演示题目和知识点的写法' }],
        cards: [{ id: 'demo-k1', category: 'ch1', topic: '示例知识点', title: '示例知识点', points: ['第一条要点', '第二条要点'], tip: '可选的记忆提示' }]
      }
    };
  }
  function courseAddModalHtml() {
    var d = ui.courseDraft;
    var example = JSON.stringify(courseDataTemplateObject(), null, 2);
    return '<div class="modal-overlay" data-overlay="1"><section class="modal wide" role="dialog" aria-modal="true" aria-labelledby="course-add-title">' +
      '<div class="modal-head"><div><h2 id="course-add-title">新增科目</h2><p class="modal-sub">先填科目名称，再决定要不要同时导入科目数据。也可以先建一个空科目，之后在题库里导入题目。</p></div><button type="button" class="icon-btn modal-close" data-action="close-modal" aria-label="关闭">' + svg('close') + '</button></div>' +
      '<div class="modal-body">' +
        '<label class="note-label" for="course-add-name">科目名称</label>' +
        '<input id="course-add-name" class="import-text course-name-input" type="text" maxlength="40" data-autofocus placeholder="例如：机械工程基础" value="' + esc(d.name) + '">' +
        '<div class="import-help"><h3>科目数据（可选）</h3><ul>' +
          '<li>顶层是一个 JSON 对象，可以同时包含 <code>questions</code>（题库）和 <code>knowledge</code>（背知识点）。</li>' +
          '<li><code>questions.questions</code> 里每题写 <code>type</code>（single、multi、judge、fill、short）和 <code>stem</code>，其余写法和题库导入题目一致；<code>category</code> 对应章节 id。</li>' +
          '<li><code>questions.categories</code> 是题库章节，<code>knowledge.categories</code> 是背知识章节，<code>knowledge.cards</code> 是知识卡片（每条包含 id、category、title、points）。</li>' +
          '<li>两个部分都可以省略；只建空科目时直接留空。</li>' +
        '</ul>' +
        '<details class="import-example"><summary>查看完整示例 JSON</summary><pre>' + esc(example) + '</pre></details>' +
        '<div class="import-file-row"><button type="button" class="btn small" data-action="course-data-template">' + svg('download') + '下载模板</button>' +
          '<button type="button" class="btn small" data-action="course-data-choose-file">' + svg('upload') + '选择 JSON 文件</button>' +
          '<span class="import-file-name">' + (d.fileName ? '已读取：' + esc(d.fileName) : '没有现成的数据可以先不选') + '</span>' +
          '<input type="file" id="course-data-file" accept=".json,application/json" hidden></div>' +
        '</div>' +
        '<label class="note-label" for="course-data-text">科目数据 JSON</label>' +
        '<textarea id="course-data-text" class="import-text" spellcheck="false" placeholder="可选：在这里粘贴科目数据 JSON，或点上面的“选择 JSON 文件”">' + esc(d.text) + '</textarea>' +
        '<div id="course-add-error" class="field-error" role="alert">' + (d.error ? esc(d.error) : '') + '</div>' +
      '</div>' +
      '<div class="modal-foot"><span class="foot-note">创建后会直接切换到新科目。科目数据和进度都只保存在这台浏览器里。</span><div class="foot-actions"><button type="button" class="btn" data-action="close-modal">取消</button><button type="button" class="btn primary" data-action="course-add">创建并切换</button></div></div>' +
    '</section></div>';
  }
  function openCourseAddModal() {
    ui.courseDraft = { name: '', text: '', fileName: '', error: '' };
    openModal({ type: 'courseAdd' });
  }
  function downloadCourseTemplate() {
    try {
      var text = JSON.stringify(courseDataTemplateObject(), null, 2);
      var blob = new Blob([text], { type: 'application/json;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url; a.download = '刻题新增科目模板.json';
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} }, 2000);
      toast('科目数据模板已下载');
    } catch (e) { toast('浏览器未能下载模板，可展开“完整示例 JSON”手动复制'); }
  }
  function readCourseDataFile(file) {
    var reader = new FileReader();
    reader.onload = function () {
      ui.courseDraft.text = String(reader.result || '');
      ui.courseDraft.fileName = file.name || '';
      ui.courseDraft.error = '';
      if (ui.modal && ui.modal.type === 'courseAdd') renderModal();
      toast('已读取 ' + (file.name || 'JSON 文件'));
    };
    reader.onerror = function () { toast('读取文件失败，请确认它是 UTF-8 编码的 JSON 文件'); };
    reader.readAsText(file, 'utf-8');
  }
  function normalizeCourseQuestion(raw, index) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('第 ' + (index + 1) + ' 道题不是对象');
    var type = String(raw.type || '').trim().toLowerCase();
    if (!TYPE[type]) throw new Error('第 ' + (index + 1) + ' 道题的 type 需要是 single、multi、judge、fill、short 之一');
    var stem = typeof raw.stem === 'string' ? raw.stem.trim() : '';
    if (!stem) throw new Error('第 ' + (index + 1) + ' 道题缺少题干 stem');
    if (stem.length > 4000) throw new Error('第 ' + (index + 1) + ' 道题题干太长（上限 4000 字）');
    var id = typeof raw.id === 'string' ? raw.id.trim() : '';
    if (!id) id = 'cq-' + Date.now().toString(36) + '-' + (index + 1).toString(36);
    if (!/^[A-Za-z0-9_-]{1,60}$/.test(id)) throw new Error('第 ' + (index + 1) + ' 道题的 id 只能包含字母、数字、下划线和连字符（最长 60）');
    var q = {
      id: id, type: type, category: String(raw.category || 'general').trim() || 'general',
      topic: typeof raw.topic === 'string' && raw.topic.trim() ? raw.topic.trim().slice(0, 80) : '科目题目',
      stem: stem, level: (Number(raw.level) === 2 || Number(raw.level) === 3) ? Number(raw.level) : 1,
      explain: typeof raw.explain === 'string' ? raw.explain.trim().slice(0, 20000) : '',
      sources: Array.isArray(raw.sources) ? raw.sources.filter(function (x) { return x && typeof x === 'object'; }).map(function (x) { return Object.assign({ code: 'CUSTOM', label: '自建科目', no: '' }, x); }) : [{ code: 'CUSTOM', label: '自建科目', no: '' }]
    };
    if (typeof raw.image === 'string' && raw.image.trim()) q.image = raw.image.trim().slice(0, 2000);
    if (type === 'single' || type === 'multi') {
      if (!Array.isArray(raw.options) || raw.options.length < 2 || raw.options.length > 6) throw new Error('第 ' + (index + 1) + ' 道题的 options 需要 2 到 6 个选项');
      var optImgs = [];
      if (raw.optionImages != null) {
        if (!Array.isArray(raw.optionImages)) throw new Error('第 ' + (index + 1) + ' 道题的 optionImages 需要和 options 等长的数组');
        if (raw.optionImages.length > raw.options.length) throw new Error('第 ' + (index + 1) + ' 道题的 optionImages 不能比 options 更长');
        raw.optionImages.forEach(function (s) { optImgs.push(typeof s === 'string' ? s.trim().slice(0, 2000) : ''); });
        while (optImgs.length < raw.options.length) optImgs.push('');
      }
      var opts = raw.options.map(function (o, i) {
        var text = typeof o === 'string' ? o.trim() : '';
        if (!text && !optImgs[i]) throw new Error('第 ' + (index + 1) + ' 道题的第 ' + (i + 1) + ' 个选项既没有文字也没有图片');
        return text;
      });
      var idx = -1, ans = raw.answer;
      if (type === 'single') {
        if (typeof ans === 'number' && Number.isInteger(ans)) idx = ans;
        else if (typeof ans === 'string') {
          var at = ans.trim();
          if (/^[A-Fa-f]$/.test(at)) idx = at.toUpperCase().charCodeAt(0) - 65;
          else if (/^[0-9]+$/.test(at)) idx = parseInt(at, 10);
          else idx = opts.indexOf(at);
        }
        if (idx < 0 || idx >= opts.length) throw new Error('第 ' + (index + 1) + ' 道题的 answer 需要是选项下标、选项字母或与选项一致的文字');
        q.options = opts; q.answer = idx; q.answerText = opts[idx];
      } else {
        var list = Array.isArray(ans) ? ans.slice() : [ans];
        if (typeof ans === 'string') {
          var mt = ans.trim();
          if (/^[A-Fa-f]{2,6}$/.test(mt)) list = mt.split('');
          else if (/[,\s，;；|]/.test(mt)) list = mt.split(/[,\s，;；|]+/).filter(Boolean);
        }
        var picks = [];
        list.forEach(function (item) {
          var ii = -1;
          if (typeof item === 'number' && Number.isInteger(item)) ii = item;
          else if (typeof item === 'string') {
            var s = item.trim();
            if (/^[A-Fa-f]$/.test(s)) ii = s.toUpperCase().charCodeAt(0) - 65;
            else if (/^[0-9]+$/.test(s)) ii = parseInt(s, 10);
            else ii = opts.indexOf(s);
          }
          if (ii < 0 || ii >= opts.length) throw new Error('第 ' + (index + 1) + ' 道题的 multi answer 需要是选项下标、字母或选项文字');
          if (picks.indexOf(ii) < 0) picks.push(ii);
        });
        if (!picks.length) throw new Error('第 ' + (index + 1) + ' 道题的 multi answer 至少要选一个选项');
        picks.sort(function (a, b) { return a - b; });
        q.options = opts; q.answer = picks; q.answerText = picks.map(function (i) { return optionLetter(i) + '. ' + opts[i]; }).join('；');
      }
      if (optImgs.some(function (s) { return !!s; })) q.optionImages = optImgs;
    } else if (type === 'judge') {
      var ji = parseJudgeAnswer(raw.answer);
      q.options = ['正确', '错误']; q.answer = ji; q.answerText = q.options[ji];
    } else if (type === 'fill') {
      var list = Array.isArray(raw.answer) ? raw.answer : [raw.answer];
      list = list.filter(function (a) { return typeof a === 'string' && a.trim(); }).map(function (a) { return a.trim(); });
      if (!list.length) throw new Error('第 ' + (index + 1) + ' 道题的 answer 需要是非空字符串或字符串数组');
      var accept = [];
      var extra = raw.accept == null ? [] : (Array.isArray(raw.accept) ? raw.accept : [raw.accept]);
      list.concat(extra).forEach(function (a) { if (typeof a === 'string' && a.trim() && accept.indexOf(a.trim()) < 0) accept.push(a.trim()); });
      q.answer = list[0]; q.answerText = list[0]; q.accept = accept;
    } else {
      var ref = typeof raw.reference === 'string' ? raw.reference.trim() : (typeof raw.answer === 'string' ? raw.answer.trim() : '');
      if (!ref) throw new Error('第 ' + (index + 1) + ' 道题的 short 类型需要 reference 参考答案');
      q.reference = ref.slice(0, 10000); q.answer = ''; q.answerText = '见参考答案';
    }
    return q;
  }
  function parseCourseQuestionsInput(input, courseName) {
    var pkg;
    if (Array.isArray(input)) pkg = { questions: input };
    else if (input && typeof input === 'object') pkg = input;
    else throw new Error('questions 需要是题库对象或题目数组。');
    var arr = Array.isArray(pkg.questions) ? pkg.questions : null;
    if (!arr) throw new Error('questions.questions 需要是题目数组。');
    var qs = [], seenIds = new Set();
    arr.forEach(function (raw, i) {
      var q = normalizeCourseQuestion(raw, i);
      if (seenIds.has(q.id)) throw new Error('第 ' + (i + 1) + ' 道题的 id 与前面重复：' + q.id);
      seenIds.add(q.id); qs.push(q);
    });
    var cats = Array.isArray(pkg.categories) ? pkg.categories.filter(function (c) { return c && typeof c === 'object' && c.id; }).map(function (c) {
      return { id: String(c.id), order: Number(c.order) || 0, name: String(c.name || c.id), short: String(c.short || String(c.name || c.id).slice(0, 4)), desc: String(c.desc || ''), count: Number(c.count) || 0, counts: Object.assign({}, c.counts || {}) };
    }) : [];
    var seenCats = new Set(), uniqueCats = [];
    cats.forEach(function (c) { if (!seenCats.has(c.id)) { seenCats.add(c.id); uniqueCats.push(c); } });
    var maxOrder = uniqueCats.reduce(function (m, c) { return Math.max(m, c.order || 0); }, 0);
    qs.forEach(function (q) {
      if (!seenCats.has(q.category)) {
        seenCats.add(q.category); maxOrder++;
        uniqueCats.push({ id: q.category, order: maxOrder, name: q.category === 'general' ? '未分类' : q.category, short: '其他', desc: '', count: 0, counts: {} });
      }
    });
    var meta = Object.assign(defaultQuizMeta(courseName), pkg.meta && typeof pkg.meta === 'object' ? pkg.meta : {});
    meta.course = courseName; meta.total = qs.length;
    return normalizeQuizData({ meta: meta, categories: uniqueCats, questions: qs }, courseName);
  }
  function parseCourseKnowledgeInput(input, courseName) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('knowledge 需要是包含 categories 和 cards 的对象。');
    if (input.cards != null && !Array.isArray(input.cards)) throw new Error('knowledge.cards 需要是数组。');
    if (input.categories != null && !Array.isArray(input.categories)) throw new Error('knowledge.categories 需要是数组。');
    var cards = Array.isArray(input.cards) ? input.cards : [];
    var seen = new Set();
    cards.forEach(function (c, i) {
      if (!c || typeof c !== 'object' || Array.isArray(c)) throw new Error('knowledge.cards 第 ' + (i + 1) + ' 条不是对象');
      if (!c.id || !String(c.id).trim()) throw new Error('knowledge.cards 第 ' + (i + 1) + ' 条缺少 id');
      if (seen.has(String(c.id))) throw new Error('knowledge.cards 第 ' + (i + 1) + ' 条 id 重复：' + c.id);
      seen.add(String(c.id));
      if (!c.title || !String(c.title).trim()) throw new Error('knowledge.cards 第 ' + (i + 1) + ' 条缺少 title');
      if (!Array.isArray(c.points) || !c.points.length) throw new Error('knowledge.cards 第 ' + (i + 1) + ' 条的 points 需要是非空数组');
    });
    var cats = Array.isArray(input.categories) ? input.categories : [];
    var catSeen = new Set();
    cats.forEach(function (c, i) {
      if (!c || typeof c !== 'object' || !c.id) throw new Error('knowledge.categories 第 ' + (i + 1) + ' 条缺少 id');
      if (catSeen.has(String(c.id))) throw new Error('knowledge.categories id 重复：' + c.id);
      catSeen.add(String(c.id));
    });
    return normalizeKnowledgeData({ meta: input.meta || {}, categories: cats, cards: cards }, courseName);
  }
  function createCourseFromDraft() {
    var nameEl = $('#course-add-name'), textEl = $('#course-data-text');
    if (nameEl) ui.courseDraft.name = nameEl.value;
    if (textEl) ui.courseDraft.text = textEl.value;
    var fail = function (message) { ui.courseDraft.error = message; renderModal(); };
    var name = String(ui.courseDraft.name || '').trim();
    if (!name) return fail('先给科目起个名字。');
    if (name.length > 40) return fail('科目名称最多 40 个字。');
    var dup = allCourses().some(function (c) { return c.name.toLowerCase() === name.toLowerCase(); });
    if (dup) return fail('已经有一个同名科目，换个名字。');
    var text = String(ui.courseDraft.text || '').trim();
    var qpkg = null, kpkg = null;
    if (text) {
      var parsed;
      try { parsed = JSON.parse(text); }
      catch (e) { return fail('科目数据 JSON 解析失败：' + e.message); }
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return fail('科目数据 JSON 顶层需要是对象。');
      if (parsed.questions == null && parsed.knowledge == null) return fail('科目数据里至少要包含 questions 或 knowledge 其中一项；只建空科目的话，把文本框留空。');
      try {
        if (parsed.questions != null) qpkg = parseCourseQuestionsInput(parsed.questions, name);
        if (parsed.knowledge != null) kpkg = parseCourseKnowledgeInput(parsed.knowledge, name);
      } catch (e) { return fail(e.message || '科目数据格式有误'); }
    }
    var course = normalizeCourseDefinition({
      id: newCourseId(), name: name, short: name.slice(0, 6), builtin: false, createdAt: Date.now(),
      questions: qpkg || normalizeQuizData(null, name), knowledge: kpkg || normalizeKnowledgeData(null, name)
    }, false);
    if (!course) return fail('科目标识无效，请重试。');
    CUSTOM_COURSES.push(course);
    if (!persistCustomCourses()) {
      CUSTOM_COURSES.pop();
      return fail('写入浏览器本地存储失败：空间可能已满。');
    }
    ui.courseDraft = { name: '', text: '', fileName: '', error: '' };
    closeModal(false);
    switchCourse(course.id);
    toast('已创建并切换到 ' + course.name);
  }
  function questionModalHtml(m) {
    var q = QMAP.get(m.qid); if (!q) return '';
    var cat = CATMAP.get(q.category) || {}, p = getP(q.id), fav = isFav(q.id);
    var stemHtml = esc(q.stem);
    var fig = q.image ? '<div class="detail-image"><img class="zoomable-img" src="' + esc(assetUrl(q.image)) + '" alt="' + esc(imageCaption(q.image)) + '" data-action="zoom-image" data-src="' + esc(q.image) + '" data-caption="' + esc(imageCaption(q.image)) + '" title="点击放大查看"></div>' : '';
    var optsHtml = '', modalLay = null;
    if (q.type === 'single' || q.type === 'judge' || q.type === 'multi') {
      modalLay = optionsLayoutInfo(q);
      optsHtml = '<div class="options static' + (modalLay.optCls ? ' ' + modalLay.optCls : '') + '" data-count="' + modalLay.count + '">' + q.options.map(function (o, i) {
        var ok = q.type === 'multi' ? q.answer.indexOf(i) >= 0 : i === q.answer;
        var hasImg = !!(q.optionImages && q.optionImages[i]);
        var trimmed = o == null ? '' : String(o).trim();
        var ocls = 'option' + (ok ? ' is-correct' : '') + (hasImg ? (trimmed ? ' has-media' : ' has-media is-img-only') : '');
        return '<div class="' + ocls + '"><span class="option-key">' + optionLetter(i) + '</span><span class="option-text">' + esc(o) + optionMediaHtml(q, i, true) + '</span><span class="option-mark" aria-hidden="true">' + (ok ? svg('check') : '') + '</span></div>';
      }).join('') + '</div>';
    }
    var detailStage = (fig || optsHtml)
      ? '<div class="detail-stage' + (q.image && modalLay && modalLay.hasOptImgs ? ' has-split' : '') + '">' + fig + optsHtml + '</div>'
      : '';
    var box = '';
    var explainMediaHtml = renderMediaGallery(mediaListOf(q.explainImage, q.explainImages), 'explain-media', '答案详解图示');
    if (q.type === 'short') {
      box = '<div class="detail-answer-box"><h3>参考答案</h3><pre class="ref-text">' + esc(q.reference || '') + '</pre>' + (q.explain || explainMediaHtml ? '<div class="detail-explain"><strong class="detail-explain-title">解析</strong>' + esc(q.explain || '') + explainMediaHtml + '</div>' : '') + '</div>';
    } else {
      var accept = '';
      if (q.type === 'fill' && q.accept && q.accept.length > 1) accept = '<div class="detail-accept">也可写作：' + esc(q.accept.slice(1).join(' / ')) + '</div>';
      box = '<div class="detail-answer-box"><h3>' + (q.type === 'fill' ? '参考答案' : '正确答案') + '</h3><div class="detail-answer">' + esc(q.type === 'fill' ? q.answer : answerPlain(q)) + '</div>' + accept + '<div class="detail-explain"><strong class="detail-explain-title">解析</strong>' + esc(q.explain || (explainMediaHtml ? '' : '题库未附详细解析，记住上面的正确答案即可。')) + explainMediaHtml + '</div></div>';
    }
    var rev = q.revised && q.revision ? '<div class="revision-note">已订正：原答案/结论为“' + esc(q.revision.old) + '”，现为“' + esc(q.revision.new) + '”。' + esc(q.revision.reason) + '</div>' : '';
    var src = q.sources.map(function (s) { return esc(s.label) + ' ' + esc(s.no); }).join('；');
    var statsLine = '作答 ' + seenOf(q.id) + ' 次';
    if (p && seenOf(q.id) > 0) statsLine += ' · 正确率 ' + pctText(p.correct / seenOf(q.id)) + ' · ' + (p.streak >= 2 ? '已掌握' : (p.wrong > 0 ? '待订正' : '练习中'));
    else statsLine += ' · 还没有作答记录';
    return '<div class="modal-overlay" data-overlay="1"><section class="modal wide" role="dialog" aria-modal="true" aria-labelledby="q-modal-title">' +
      '<div class="modal-head"><div><div class="detail-meta"><span>' + TYPE[q.type].label + '</span><i class="sep"></i><span>' + esc(cat.name || '') + '</span><i class="sep"></i><span>' + esc(q.topic) + '</span><i class="sep"></i><span>真题难度 · ' + (LEVELS[q.level] || '基础') + '</span><i class="sep"></i><span>' + q.id.toUpperCase() + '</span></div><h2 id="q-modal-title" class="sr-only">题目详情</h2><div class="detail-stem">' + stemHtml + '</div></div><button type="button" class="icon-btn modal-close" data-action="close-modal" aria-label="关闭">' + svg('close') + '</button></div>' +
      '<div class="modal-body">' + detailStage + box + rev + noteEditorHtml(q, 'modal-note-text') + '<div class="detail-source">来源：' + esc(src) + '<br><span class="detail-stats">' + esc(statsLine) + '</span></div></div>' +
      '<div class="modal-foot"><div class="detail-foot-left"><button type="button" class="fav-text-btn' + (fav ? ' is-fav' : '') + '" data-action="toggle-fav" data-id="' + q.id + '" aria-pressed="' + fav + '">' + svg('star') + (fav ? '已收藏' : '收藏本题') + '</button></div><div class="foot-actions"><button type="button" class="btn" data-action="close-modal">关闭</button></div></div>' +
    '</section></div>';
  }
  function importTemplateObject() {
    return { questions: [
      { type: 'single', stem: '示例：以下哪一项属于人工智能的三要素？', options: ['数据', '网络', '显示器', '键盘'], answer: 'A', explain: '人工智能的三要素是数据、算法、算力。', level: 1, topic: '第一章 概述' },
      { type: 'multi', stem: '示例：下列哪些属于输出设备？', options: ['显示器', '打印机', '扫描仪', '音箱'], answer: ['A', 'B', 'D'], explain: '显示器、打印机、音箱是输出设备，扫描仪是输入设备。', level: 1, topic: '第一章 概述' },
      { type: 'judge', stem: '示例：无损压缩可以完整还原原始数据。', answer: '正确', explain: '无损压缩只去掉冗余，解压后与原数据完全一致。', level: 1 },
      { type: 'fill', stem: '示例：标准 ASCII 码用几位二进制表示一个字符？只填数字。', answer: '7', accept: ['七'], explain: '标准 ASCII 是 7 位，扩展 ASCII 是 8 位。', level: 1 },
      { type: 'short', stem: '示例：简述 K-means 聚类的基本步骤。', reference: '选定 K 和初始质心；把每个样本分到最近的质心；用簇内均值更新质心；重复直到质心不再变化或达到最大迭代次数。', explain: '目标是最小化簇内误差平方和。', level: 2 }
    ] };
  }
  function importResultHtml(res) {
    if (!res) return '<div class="import-placeholder">还没有导入记录。导入后，这里会显示新增、替换和跳过的题数。</div>';
    var html = '<div class="import-summary' + (res.ok ? '' : ' is-error') + '">' + esc(res.ok
      ? '导入完成：新增或更新 ' + res.imported + ' 题' + (res.replaced ? '（其中替换旧导入题 ' + res.replaced + ' 题）' : '') + (res.skipped ? '，跳过重复 ' + res.skipped + ' 题' : '') + '。当前共有 ' + CUSTOM_QUESTIONS.length + ' 道导入题。'
      : '导入失败：' + (res.message || '请检查格式。')) + '</div>';
    if (res.errors && res.errors.length) {
      html += '<ul class="import-errors">' + res.errors.map(function (line) { return '<li>' + esc(line) + '</li>'; }).join('') + '</ul>';
    }
    return html;
  }
  function importModalHtml() {
    var d = ui.importDraft;
    var example = JSON.stringify(importTemplateObject(), null, 2);
    return '<div class="modal-overlay" data-overlay="1"><section class="modal wide" role="dialog" aria-modal="true" aria-labelledby="import-modal-title">' +
      '<div class="modal-head"><div><h2 id="import-modal-title">导入题目</h2><p class="modal-sub">把题目按固定 JSON 格式粘贴进来，或选择 JSON 文件。导入的题只保存在当前浏览器里，会出现在题库的“导入题目”分类中，可以筛选、速刷和写笔记。</p></div><button type="button" class="icon-btn modal-close" data-action="close-modal" aria-label="关闭">' + svg('close') + '</button></div>' +
      '<div class="modal-body">' +
        '<div class="import-help"><h3>格式说明</h3><ul>' +
          '<li>最外层写 <code>{"questions": [...]}</code>，也可以直接写一个题目数组。</li>' +
          '<li>每题必填 <code>type</code>（single 单选、multi 多选、judge 判断、fill 填空、short 主观题）和 <code>stem</code>（题干）。</li>' +
          '<li><code>single</code> / <code>multi</code>：<code>options</code> 写 2–6 个选项；<code>single</code> 的 <code>answer</code> 写正确选项字母（如 "B"），<code>multi</code> 写数组（如 ["A","C"]）；<code>judge</code>：<code>answer</code> 写 "正确" 或 "错误"。</li>' +
          '<li><code>fill</code>：<code>answer</code> 写答案（多个可接受答案用数组），<code>accept</code> 可选；<code>short</code>：<code>reference</code> 写参考答案。</li>' +
          '<li>可选字段：<code>explain</code>（解析）、<code>level</code>（1 基础 / 2 进阶 / 3 挑战）、<code>topic</code>（知识点）、<code>id</code>（再次导入时覆盖同 id 的题）、<code>image</code>（题干图地址）、<code>optionImages</code>（与选项等长的图片地址数组）。</li>' +
        '</ul>' +
        '<details class="import-example"><summary>查看五种题型的完整示例 JSON</summary><pre>' + esc(example) + '</pre></details>' +
        '<div class="import-file-row"><button type="button" class="btn small" data-action="import-template">' + svg('download') + '下载模板</button>' +
          '<button type="button" class="btn small" data-action="import-choose-file">' + svg('upload') + '选择 JSON 文件</button>' +
          '<span class="import-file-name">' + (d.fileName ? '已读取：' + esc(d.fileName) : '也可以先下载模板，照着改成自己的题') + '</span>' +
          '<input type="file" id="import-q-file" accept=".json,application/json" hidden></div>' +
        '</div>' +
        '<label class="note-label" for="import-text">题目 JSON</label>' +
        '<textarea id="import-text" class="import-text" spellcheck="false" data-autofocus placeholder="在这里粘贴 JSON，或点上面的“选择 JSON 文件”">' + esc(d.text) + '</textarea>' +
        '<div id="import-result" class="import-result">' + importResultHtml(d.result) + '</div>' +
      '</div>' +
      '<div class="modal-foot"><div class="detail-foot-left">' + (CUSTOM_QUESTIONS.length ? '<button type="button" class="link-btn danger-link" data-action="import-clear-all">清空导入题（' + CUSTOM_QUESTIONS.length + '）</button>' : '') + '</div>' +
        '<div class="foot-actions"><button type="button" class="btn" data-action="close-modal">关闭</button><button type="button" class="btn primary" data-action="import-apply">导入题目</button></div></div>' +
    '</section></div>';
  }
  function openImportModal() {
    if (ui.modal && ui.modal.type !== 'import') { ui.importDraft.result = null; }
    openModal({ type: 'import' });
  }
  function downloadImportTemplate() {
    try {
      var text = JSON.stringify(importTemplateObject(), null, 2);
      var blob = new Blob([text], { type: 'application/json;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url; a.download = '刻题导入题目模板.json';
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} }, 2000);
      toast('模板已下载，可用记事本或 VSCode 修改');
    } catch (e) { toast('浏览器未能下载模板，可展开“完整示例 JSON”手动复制'); }
  }
  function readImportFile(file) {
    var reader = new FileReader();
    reader.onload = function () {
      ui.importDraft.text = String(reader.result || '');
      ui.importDraft.fileName = file.name || '';
      ui.importDraft.result = null;
      if (ui.modal && ui.modal.type === 'import') renderModal();
      toast('已读取 ' + (file.name || 'JSON 文件'));
    };
    reader.onerror = function () { toast('读取文件失败，请确认它是 UTF-8 编码的 JSON 文件'); };
    reader.readAsText(file, 'utf-8');
  }
  function applyImportDraft() {
    var ta = $('#import-text'); if (ta) ui.importDraft.text = ta.value;
    var text = ui.importDraft.text;
    try {
      var parsed = parseImportText(text);
      var out = applyImportItems(parsed.items);
      var allErrors = parsed.errors.concat(out.errors || []);
      var lines = allErrors.map(function (x) { return '第 ' + x.index + ' 题：' + x.message; });
      if (!out.imported) {
        ui.importDraft.result = { ok: false, message: out.skipped ? '这些题目已经存在，全部被跳过。' : '没有题目被导入，请检查下面的错误。', errors: lines };
      } else {
        ui.importDraft.result = { ok: true, imported: out.imported, replaced: out.replaced, skipped: out.skipped, errors: lines };
        if (!allErrors.length) ui.importDraft.text = '';
        toast('已导入 ' + out.imported + ' 道题');
        render();
      }
    } catch (err) {
      ui.importDraft.result = { ok: false, message: err.message || '导入失败', errors: (err.details || []).map(function (x) { return '第 ' + x.index + ' 题：' + x.message; }) };
    }
    renderModal();
  }
  function askClearCustomQuestions() {
    if (!CUSTOM_QUESTIONS.length) return;
    openModal({ type: 'confirm', title: '清空所有导入题目？', message: '将删除全部 <strong>' + CUSTOM_QUESTIONS.length + ' 道</strong>导入题，以及这些题的作答记录和笔记。内置题库不受影响。此操作不能撤销。', confirmLabel: '清空导入题', danger: true, cancelLabel: '保留', onConfirm: function () {
      clearCustomQuestions();
      ui.importDraft.text = ''; ui.importDraft.fileName = ''; ui.importDraft.result = null;
      toast('已清空导入题');
      render();
    } });
  }
  function confirmModalHtml(m) {
    return '<div class="modal-overlay" data-overlay="1"><section class="modal narrow" role="dialog" aria-modal="true" aria-labelledby="confirm-title">' +
      '<div class="modal-head"><h2 id="confirm-title">' + esc(m.title || '请确认') + '</h2><button type="button" class="icon-btn modal-close" data-action="close-modal" aria-label="关闭">' + svg('close') + '</button></div>' +
      '<div class="modal-body"><p class="confirm-msg">' + (m.message || '') + '</p></div>' +
      '<div class="modal-foot"><span class="foot-note"></span><div class="foot-actions"><button type="button" class="btn" data-action="close-modal" data-autofocus>' + esc(m.cancelLabel || '取消') + '</button><button type="button" class="btn ' + (m.danger ? 'danger-solid' : 'primary') + '" data-action="confirm-ok">' + esc(m.confirmLabel || '确定') + '</button></div></div>' +
    '</section></div>';
  }
  function toggleFav(qid) {
    var p = ensureQ(qid); p.fav = !p.fav; save();
    var route = currentRoute();
    if (route === 'bank') updateBankResults();
    else if (route === 'wrong') render();
    else if (route === 'cike' || route === 'quick') render();
    if (ui.modal && ui.modal.type === 'question' && ui.modal.qid === qid) renderModal();
  }

  /* ---------------------------------------------------------------------
     Menu
     --------------------------------------------------------------------- */
  function openMenu() {
    ui.menuOpen = true;
    document.body.classList.add('menu-open');
    var route = currentRoute();
    var active = ['learn', 'home', 'roll', 'bank', 'wrong', 'stats'].includes(route) ? route : null;
    renderMobileSheet(route, active, pendingWrongList().length);
    var sheet = $('#mobile-sheet'); if (sheet) sheet.hidden = false;
    var menuBtn = $('.mobile-menu-btn'); if (menuBtn) menuBtn.setAttribute('aria-expanded', 'true');
    if (sheet) {
      var first = sheet.querySelector('.mobile-sheet-head .icon-btn');
      if (first) { try { first.focus({ preventScroll: true }); } catch (e) { first.focus(); } }
    }
  }
  function closeMenu(restore) {
    var was = ui.menuOpen;
    ui.menuOpen = false;
    document.body.classList.remove('menu-open');
    var sheet = $('#mobile-sheet'); if (sheet) sheet.hidden = true;
    var btn = $('.mobile-menu-btn'); if (btn) { btn.setAttribute('aria-expanded', 'false'); if (was && restore !== false) { try { btn.focus({ preventScroll: true }); } catch (e) { btn.focus(); } } }
  }

  /* ---------------------------------------------------------------------
     Main render
     --------------------------------------------------------------------- */
  function render() {
    var route = currentRoute();
    if (route === 'cike' && !validActiveSession()) { replaceGo('#/roll'); return; }
    if (route === 'quick' && !quick) { replaceGo('#/bank'); return; }
    if (route === 'summary' && !lastSummary) { replaceGo('#/home'); return; }
    if (!['learn', 'home', 'roll', 'bank', 'wrong', 'stats', 'cike', 'quick', 'summary'].includes(route)) { replaceGo('#/home'); return; }
    if ((route === 'home' || route === 'roll') && state.activeSession && !validActiveSession()) { state.activeSession = null; save(); }
    var html = '';
    if (route === 'learn') html = renderLearn();
    else if (route === 'home') html = renderHome();
    else if (route === 'roll') html = renderRoll();
    else if (route === 'bank') html = renderBank();
    else if (route === 'wrong') html = renderWrong();
    else if (route === 'stats') html = renderStats();
    else if (route === 'cike') html = renderCike();
    else if (route === 'quick') html = renderQuick();
    else if (route === 'summary') html = renderSummary();
    var view = $('#view'); if (view) view.innerHTML = html;
    syncChrome(route);
    if (route === 'quick' || route === 'cike') focusFillIfReady(route);
  }

  /* ---------------------------------------------------------------------
     Events
     --------------------------------------------------------------------- */
  function onClick(e) {
    if (e.target && e.target.matches && e.target.matches('.modal-overlay')) { closeModal(); return; }
    if (e.target.closest && e.target.closest('#mobile-sheet a[href]')) { closeMenu(false); return; }
    var el = e.target.closest ? e.target.closest('[data-action]') : null;
    if (!el) return;
    var action = el.dataset.action;
    switch (action) {
      case 'open-menu': e.preventDefault(); openMenu(); break;
      case 'zoom-image': e.preventDefault(); e.stopPropagation(); openLightbox(el.dataset.src || el.getAttribute('src'), el.dataset.caption || el.getAttribute('alt') || ''); break;
      case 'close-lightbox': e.preventDefault(); e.stopPropagation(); closeLightbox(); break;
      case 'close-menu': e.preventDefault(); closeMenu(true); break;
      case 'open-category': e.preventDefault(); openCategoryModal(el.dataset.cat); break;
      case 'open-course-switch': e.preventDefault(); if (ui.menuOpen) closeMenu(false); openModal({ type: 'courseSwitch' }); break;
      case 'course-pick': e.preventDefault(); (function () {
        var cid = el.dataset.id || '';
        if (!cid || !courseById(cid)) return;
        if (CURRENT_COURSE && cid === CURRENT_COURSE.id) { closeModal(false); return; }
        closeModal(false);
        switchCourse(cid);
      })(); break;
      case 'open-course-add': e.preventDefault(); openCourseAddModal(); break;
      case 'course-add': e.preventDefault(); createCourseFromDraft(); break;
      case 'course-data-template': e.preventDefault(); downloadCourseTemplate(); break;
      case 'course-data-choose-file': e.preventDefault(); (function () { var inp = $('#course-data-file'); if (inp) inp.click(); })(); break;
      case 'k-prev': e.preventDefault(); moveKnowledge(-1); break;
      case 'k-next': e.preventDefault(); moveKnowledge(1); break;
      case 'close-modal': e.preventDefault(); closeModal(); break;
      case 'confirm-ok': e.preventDefault(); if (ui.modal && typeof ui.modal.onConfirm === 'function') { var fn = ui.modal.onConfirm; closeModal(false); fn(); } break;
      case 'start-recommended':
      case 'start-recommended-roll': e.preventDefault(); startRecommended(); break;
      case 'resume-learn': e.preventDefault(); go('#/learn'); break;
      case 'learn-exit': e.preventDefault(); go('#/home'); break;
      case 'open-learn-scope': e.preventDefault(); openModal({ type: 'scope' }); break;
      case 'learn-pick-scope': e.preventDefault(); (function () {
        var sc = el.dataset.scope || 'all', cur = state.knowledge.session;
        closeModal(false);
        if (cur && !cur.done && cur.scope === sc) { render(); return; }
        startKnowledge(sc); go('#/learn');
      })(); break;
      case 'learn-all': e.preventDefault(); startLearnAll(); break;
      case 'start-learn-recommended': e.preventDefault(); startRecommendedLearn(); break;
      case 'learn-next': e.preventDefault(); startKnowledge(el.dataset.scope || 'all'); go('#/learn'); break;
      case 'learn-review': e.preventDefault(); startKnowledge(el.dataset.scope || 'all', { reviewAll: true }); go('#/learn'); break;
      case 'learn-review-all': e.preventDefault(); startKnowledge('all', { reviewAll: true }); go('#/learn'); break;
      case 'k-known': e.preventDefault(); markKnowledge(true); break;
      case 'k-again': e.preventDefault(); markKnowledge(false); break;
      case 'cat-start-knowledge': e.preventDefault(); (function () {
        var kc = el.dataset.cat || 'all', cur = state.knowledge.session;
        closeModal(false);
        if (cur && !cur.done && cur.scope === kc) go('#/learn');
        else startLearnForScope(kc);
      })(); break;
      case 'resume-cike': e.preventDefault(); resetQuizUI(); go('#/cike'); break;
      case 'unit-start': e.preventDefault(); handleUnitStart(el.dataset.cat, Number(el.dataset.unit)); break;
      case 'category-quick': e.preventDefault(); handleCategoryQuick(el.dataset.cat); break;
      case 'bank-clear': e.preventDefault(); clearBankFilters(); break;
      case 'bank-page': e.preventDefault(); if (!el.disabled) bankPage(Number(el.dataset.page)); break;
      case 'start-bank-quick': e.preventDefault(); if (!el.disabled) startBankQuick(); break;
      case 'open-question': e.preventDefault(); openModal({ type: 'question', qid: el.dataset.id, from: currentRoute() }); break;
      case 'toggle-fav': e.preventDefault(); e.stopPropagation(); toggleFav(el.dataset.id); break;
      case 'toggle-note': e.preventDefault(); toggleQuizNote(); break;
      case 'note-clear': e.preventDefault(); (function () {
        var qid = el.dataset.id; if (!qid || !QMAP.has(qid)) return;
        ensureQ(qid).note = ''; save();
        if (currentRoute() === 'quick' && quick && (quizUI.responded || quizUI.revealed)) saveQuickProgress();
        if (ui.modal && ui.modal.type === 'question') renderModal(); else render();
        toast('笔记已清空');
      })(); break;
      case 'resume-quick': e.preventDefault(); (function () {
        var qs = state.quickSession;
        if (!qs) { toast('没有进行中的速刷'); render(); return; }
        quick = qs; resetQuizUI(); applyQuickPending(quick.pending); go('#/quick');
      })(); break;
      case 'discard-quick': e.preventDefault(); askDiscardQuick(); break;
      case 'open-import': e.preventDefault(); openImportModal(); break;
      case 'import-template': e.preventDefault(); downloadImportTemplate(); break;
      case 'import-choose-file': e.preventDefault(); (function () { var inp = $('#import-q-file'); if (inp) inp.click(); })(); break;
      case 'import-apply': e.preventDefault(); applyImportDraft(); break;
      case 'import-clear-all': e.preventDefault(); askClearCustomQuestions(); break;
      case 'wrong-tab': e.preventDefault(); ui.wrong.tab = el.dataset.tab === 'resolved' ? 'resolved' : 'pending'; ui.wrong.page = 1; render(); break;
      case 'wrong-page': e.preventDefault(); if (!el.disabled) { ui.wrong.page = Number(el.dataset.page); render(); window.scrollTo({ top: 0, behavior: 'smooth' }); } break;
      case 'start-wrong-cike': e.preventDefault(); if (!el.disabled) startWrongCike(); break;
      case 'set-unit-size': e.preventDefault(); setUnitSize(Number(el.dataset.size)); break;
      case 'export-data': e.preventDefault(); exportData(); break;
      case 'import-data': e.preventDefault(); var fi = $('#import-file'); if (fi) fi.click(); break;
      case 'ask-reset': e.preventDefault(); askReset(); break;
      case 'answer': e.preventDefault(); if (!el.disabled) handleAnswerClick(Number(el.dataset.idx)); break;
      case 'submit-multi': e.preventDefault(); submitMulti(); break;
      case 'submit-fill': e.preventDefault(); submitFill(); break;
      case 'short-reveal': e.preventDefault(); revealShort(); break;
      case 'short-rate': e.preventDefault(); rateShort(el.dataset.known === '1'); break;
      case 'feedback-primary': e.preventDefault(); advanceAfterFeedback(); break;
      case 'quick-jump': e.preventDefault(); (function () { var inp = $('#quick-pos'); jumpQuickTo(inp ? inp.value : ''); })(); break;
      case 'quick-prev': e.preventDefault(); stepQuick(-1); break;
      case 'quick-next': e.preventDefault(); stepQuick(1); break;
      case 'cike-exit': e.preventDefault(); askCikeExit(); break;
      case 'quick-exit': e.preventDefault(); askQuickExit(); break;
      case 'summary-next': e.preventDefault(); summaryNext(); break;
      case 'summary-home': e.preventDefault(); summaryHome(); break;
      case 'summary-origin': e.preventDefault(); summaryOrigin(); break;
      case 'summary-retry': e.preventDefault(); if (lastSummary) { var ls = lastSummary; lastSummary = null; startQuick({ ids: ls.ids, title: ls.title, origin: ls.origin, shuffle: false }); } break;
      case 'summary-wrong': e.preventDefault(); go('#/wrong'); break;
      case 'open-theme': e.preventDefault(); if (ui.menuOpen) closeMenu(false); openModal({ type: 'theme' }); break;
      case 'open-ai': e.preventDefault(); openAiChat(); break;
      case 'open-ai-api': e.preventDefault(); if (ui.menuOpen) closeMenu(false); openAiPanel('api', false); break;
      case 'ai-close': e.preventDefault(); closeAiPanel(); break;
      case 'ai-tab': e.preventDefault(); (function () {
        var tab = el.dataset.tab === 'api' ? 'api' : 'home';
        if (ai.open && ai.tab === tab) { focusAiPanelPrimary(); return; }
        openAiPanel(tab, false);
      })(); break;
      case 'ai-open-official': e.preventDefault(); (function () {
        if (openAiOfficialWindow()) closeAiPanel();
        else { ai.blocked = true; ai.tab = 'home'; renderAiPanel(); }
      })(); break;
      case 'ai-save-key': e.preventDefault(); saveAiKeyFromInput(); break;
      case 'ai-clear-key': e.preventDefault(); clearAiKey(); break;
      case 'ai-send': e.preventDefault(); aiSend(); break;
      case 'ai-stop': e.preventDefault(); aiStop(); break;
      case 'theme-color': e.preventDefault(); (function () {
        var c = normalizeHex(el.dataset.color); if (!c) return;
        theme.accent = c; applyTheme(); saveTheme();
        if (ui.modal && ui.modal.type === 'theme') renderModal();
      })(); break;
      case 'theme-bg-choose': e.preventDefault(); (function () { var inp = $('#theme-bg-file'); if (inp) inp.click(); })(); break;
      case 'theme-bg-remove': e.preventDefault(); (function () {
        if (!theme.bgImage) return;
        theme.bgImage = ''; applyTheme(); saveTheme();
        if (ui.modal && ui.modal.type === 'theme') renderModal();
        toast('已移除背景图');
      })(); break;
      case 'theme-reset': e.preventDefault(); (function () {
        theme = { accent: DEFAULT_THEME.accent, bgImage: '', bgVeil: DEFAULT_THEME.bgVeil, panelAlpha: DEFAULT_THEME.panelAlpha };
        applyTheme(); saveTheme();
        if (ui.modal && ui.modal.type === 'theme') renderModal();
        toast('已恢复默认外观');
      })(); break;
      default: break;
    }
  }
  var searchComposing = false;
  var searchTimer = null;
  function onInput(e) {
    var t = e.target;
    if (!t) return;
    if (t.classList && t.classList.contains('note-text') && t.dataset.noteId) {
      var nid = t.dataset.noteId;
      if (!QMAP.has(nid)) return;
      var val = t.value.slice(0, 20000);
      ensureQ(nid).note = val;
      save();
      var wrap = t.closest('.note-panel, .detail-note');
      if (wrap) { var st = wrap.querySelector('.note-status'); if (st) st.textContent = val ? '已自动保存' : '写下的笔记会自动保存'; }
      var card = t.closest('.q-card');
      if (card) { var nb = card.querySelector('.q-note-btn'); if (nb) nb.classList.toggle('has-note', !!val); }
      return;
    }
    if (t.id === 'ai-input') { ai.draft = t.value; return; }
    if (t.id === 'ai-key-input') { ai.keyDraft = t.value; return; }
    if (t.id === 'import-text') { ui.importDraft.text = t.value; return; }
    if (t.id === 'course-add-name') {
      ui.courseDraft.name = t.value;
      if (ui.courseDraft.error) { ui.courseDraft.error = ''; var ce1 = $('#course-add-error'); if (ce1) ce1.textContent = ''; }
      return;
    }
    if (t.id === 'course-data-text') {
      ui.courseDraft.text = t.value;
      if (ui.courseDraft.error) { ui.courseDraft.error = ''; var ce2 = $('#course-add-error'); if (ce2) ce2.textContent = ''; }
      return;
    }
    if (t.id === 'bank-search') {
      ui.bank.search = t.value;
      if (searchComposing) return;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(function () { ui.bank.page = 1; updateBankResults(); }, 160);
    } else if (t.id === 'fill-input') {
      quizUI.input = t.value;
    } else if (t.id === 'theme-color-custom') {
      var tc = normalizeHex(t.value);
      if (tc) {
        theme.accent = tc; applyTheme(); saveTheme();
        var tcVal = $('#theme-color-value'); if (tcVal) tcVal.textContent = tc;
        $all('.theme-swatch').forEach(function (btn) {
          var on = btn.dataset.color === tc;
          btn.classList.toggle('is-active', on);
          btn.setAttribute('aria-pressed', on ? 'true' : 'false');
          var chk = btn.querySelector('.theme-swatch-check');
          if (on && !chk) btn.insertAdjacentHTML('beforeend', '<span class="theme-swatch-check">' + svg('check') + '</span>');
          else if (!on && chk) chk.remove();
        });
      }
    } else if (t.id === 'theme-bg-veil') {
      var vv = Number(t.value);
      if (isFinite(vv)) {
        theme.bgVeil = Math.min(0.95, Math.max(0.25, vv / 100));
        document.documentElement.style.setProperty('--bg-veil', String(theme.bgVeil));
        var vl = $('#theme-bg-veil-val'); if (vl) vl.textContent = Math.round(theme.bgVeil * 100) + '%';
        clearTimeout(themeSaveTimer); themeSaveTimer = setTimeout(saveTheme, 250);
      }
    } else if (t.id === 'theme-panel-alpha') {
      var pv = Number(t.value);
      if (isFinite(pv)) {
        var tPct = Math.min(90, Math.max(0, Math.round(pv)));
        theme.panelAlpha = (100 - tPct) / 100;
        applyTheme();
        var pl = $('#theme-panel-alpha-val'); if (pl) pl.textContent = tPct + '%';
        clearTimeout(themeSaveTimer); themeSaveTimer = setTimeout(saveTheme, 250);
      }
    }
  }
  function onChange(e) {
    var t = e.target; if (!t) return;
    if (t.id === 'bank-cat') { ui.bank.cat = t.value; ui.bank.page = 1; updateBankResults(); }
    else if (t.id === 'bank-type') { ui.bank.type = t.value; ui.bank.page = 1; updateBankResults(); }
    else if (t.id === 'bank-level') { ui.bank.level = t.value; ui.bank.page = 1; updateBankResults(); }
    else if (t.id === 'bank-status') { ui.bank.status = t.value; ui.bank.page = 1; updateBankResults(); }
    else if (t.id === 'bank-shuffle') { ui.bank.shuffle = t.checked; }
    else if (t.id === 'import-file') { var f = t.files && t.files[0]; t.value = ''; if (f) importFile(f); }
    else if (t.id === 'import-q-file') { var qf = t.files && t.files[0]; t.value = ''; if (qf) readImportFile(qf); }
    else if (t.id === 'course-data-file') { var cf = t.files && t.files[0]; t.value = ''; if (cf) readCourseDataFile(cf); }
    else if (t.id === 'theme-color-custom') { if (ui.modal && ui.modal.type === 'theme') renderModal(); }
    else if (t.id === 'theme-bg-file') { var bgf = t.files && t.files[0]; t.value = ''; if (bgf) compressThemeImage(bgf); }
    else if (t.id === 'theme-bg-veil') { clearTimeout(themeSaveTimer); themeSaveTimer = null; saveTheme(); }
    else if (t.id === 'theme-panel-alpha') { clearTimeout(themeSaveTimer); themeSaveTimer = null; saveTheme(); }
  }
  function onSubmit(e) { e.preventDefault(); }
  function onCompositionStart(e) { if (e.target && e.target.id === 'bank-search') searchComposing = true; }
  function onCompositionEnd(e) { if (e.target && e.target.id === 'bank-search') { searchComposing = false; ui.bank.search = e.target.value; ui.bank.page = 1; updateBankResults(); } }

  function isTypingTarget(t) {
    if (!t) return false;
    var tag = (t.tagName || '').toLowerCase();
    return tag === 'input' || tag === 'textarea' || tag === 'select' || t.isContentEditable;
  }
  var ctrlDown = false, ctrlCombo = false;
  function onKeyDown(e) {
    // 单按 Ctrl 时松开切换 AI 答疑；中间按过别的键或鼠标，就算组合操作。
    if (e.key === 'Control') {
      if (ui.modal) return;
      if (!e.isComposing && !e.repeat) { ctrlDown = true; ctrlCombo = false; }
      return;
    }
    if (ctrlDown) ctrlCombo = true;
    if (e.isComposing || e.keyCode === 229) return;
    // Lightbox first
    if (ui.lightbox) {
      if (e.key === 'Escape') { e.preventDefault(); closeLightbox(); }
      return;
    }
    // Modal first
    if (ui.modal) {
      if (e.key === 'Escape') { e.preventDefault(); closeModal(); return; }
      if (e.key === 'Tab') {
        var root = $('#modal-root'); if (!root) return;
        var nodes = $all('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex="0"]', root).filter(function (el) { return el.offsetParent !== null || el === document.activeElement; });
        if (!nodes.length) return;
        var first = nodes[0], last = nodes[nodes.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
      return;
    }
    if (ui.menuOpen) { if (e.key === 'Escape') { e.preventDefault(); closeMenu(true); } return; }
    // AI 面板浮在页面上但不锁滚动，键盘事件先归它管，别透到背后的速刷快捷键。
    var inAiPanel = !!(e.target && e.target.closest && e.target.closest('#ai-float-root'));
    // AI 面板开着时，人在页面哪块都先收面板，免得还要先点回面板里按 Esc。
    if (e.key === 'Escape' && ai.open) { e.preventDefault(); closeAiPanel(); return; }
    if (inAiPanel) {
      if (e.target.id === 'ai-input' && e.key === 'Enter' && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); aiSend(); return; }
      if (e.target.id === 'ai-key-input' && e.key === 'Enter') { e.preventDefault(); saveAiKeyFromInput(); return; }
      return;
    }
    var route = currentRoute();
    // 所有页面都能按 Esc 退出：速刷和滚动学习保存进度，其余页面回首页。
    if (e.key === 'Escape' && route !== 'home') {
      e.preventDefault();
      if (route === 'quick' || route === 'cike') exitQuizWithSave(route);
      else go('#/home');
      return;
    }
    if (route === 'quick' || route === 'cike') {
      if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); toggleQuizNote(); return; }
    }
    if (isTypingTarget(e.target)) {
      if (e.target.id === 'quick-pos' && e.key === 'Enter') { e.preventDefault(); jumpQuickTo(e.target.value); return; }
      if (e.target.id === 'fill-input' && e.key === 'Enter') { e.preventDefault(); submitFill(); }
      return;
    }
    if (route === 'quick' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      e.preventDefault();
      stepQuick(e.key === 'ArrowLeft' ? -1 : 1);
      return;
    }
    // row/section role=button keyboard activation
    var active = document.activeElement;
    if (active && active.getAttribute && active.getAttribute('role') === 'button' && active.dataset.action === 'open-question' && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault(); active.click(); return;
    }
    if (route === 'learn') {
      var tag = active && active.tagName ? active.tagName.toUpperCase() : '';
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      var ks = state.knowledge.session; if (!ks || ks.done) return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        moveKnowledge(e.key === 'ArrowLeft' ? -1 : 1);
        return;
      }
      if (tag === 'BUTTON' || tag === 'A') return;
      if (e.key === 'Enter') { e.preventDefault(); markKnowledge(true); }
      else if (e.key === 'Backspace') { e.preventDefault(); markKnowledge(false); }
      return;
    }
    if (route !== 'cike' && route !== 'quick') return;
    var q = route === 'cike' ? (state.activeSession ? activeQuestion(state.activeSession) : null) : (quick ? QMAP.get(quick.ids[quick.index]) : null);
    if (!q) return;
    var k = e.key;
    if (k === 'f' || k === 'F') { e.preventDefault(); toggleFav(q.id); return; }
    if (quizUI.responded) {
      if (k === 'Enter' || k === ' ') { e.preventDefault(); advanceAfterFeedback(); }
      return;
    }
    if (q.type === 'single') {
      var si = optionIndexFromKey(k, q.options.length);
      if (si >= 0) { e.preventDefault(); submitChoice(si); }
    } else if (q.type === 'multi') {
      var mi = optionIndexFromKey(k, q.options.length);
      if (mi >= 0) { e.preventDefault(); toggleMultiOption(mi); }
      else if (k === 'Enter') { e.preventDefault(); submitMulti(); }
    } else if (q.type === 'judge') {
      var mapJ = { a: 0, b: 1, A: 0, B: 1, '1': 0, '2': 1, t: 0, f: 1, T: 0, F: 1 };
      if (Object.prototype.hasOwnProperty.call(mapJ, k)) { e.preventDefault(); submitChoice(mapJ[k]); }
    } else if (q.type === 'short') {
      if (!quizUI.revealed) {
        if (k === ' ' || k === 'Enter') { e.preventDefault(); revealShort(); }
      } else {
        if (k === '1') { e.preventDefault(); rateShort(true); }
        else if (k === '2') { e.preventDefault(); rateShort(false); }
      }
    }
  }

  function onKeyUp(e) {
    if (e.key !== 'Control') return;
    var fire = ctrlDown && !ctrlCombo;
    ctrlDown = false; ctrlCombo = false;
    if (fire) toggleAiChat();
  }
  function cancelCtrlChord() { if (ctrlDown) ctrlCombo = true; }
  function resetCtrlChord() { ctrlDown = false; ctrlCombo = false; }

  /* ---------------------------------------------------------------------
     Init
     --------------------------------------------------------------------- */
  injectNavIcons();
  window.addEventListener('hashchange', onRouteChange);
  document.addEventListener('click', onClick);
  document.addEventListener('input', onInput);
  document.addEventListener('change', onChange);
  document.addEventListener('submit', onSubmit);
  document.addEventListener('compositionstart', onCompositionStart);
  document.addEventListener('compositionend', onCompositionEnd);
  document.addEventListener('keydown', onKeyDown);
  document.addEventListener('keyup', onKeyUp);
  document.addEventListener('mousedown', cancelCtrlChord);
  document.addEventListener('wheel', cancelCtrlChord, { passive: true });
  window.addEventListener('blur', resetCtrlChord);
  if (!location.hash || location.hash === '#/' || location.hash === '#') {
    try { history.replaceState(null, '', '#/home'); } catch (e) { location.hash = '#/home'; }
  }
  hydrateQuickPending();
  applyTheme();
  refreshCourseChrome();
  render();
  window.__KETI_READY__ = true;
  window.__KETI_DEBUG__ = {
    snapshot: function () {
      var ks = state.knowledge.session;
      return { route: currentRoute(), courseId: CURRENT_COURSE ? CURRENT_COURSE.id : '', courseName: CURRENT_COURSE ? CURRENT_COURSE.name : '', courses: allCourses().map(function (c) { return { id: c.id, name: c.name, builtin: !!c.builtin, questions: countCourseQuestions(c), knowledge: countCourseKnowledge(c) }; }), knowledgeCurrent: currentKnowledgeId(ks), knowledgeCursor: ks ? ((ks.queue || []).length ? Math.min(Math.max(0, Number(ks.cursor) || 0), ks.queue.length - 1) : 0) : 0, modal: ui.modal ? ui.modal.type : null, state: JSON.parse(JSON.stringify(state)), quizUI: { responded: quizUI.responded, result: quizUI.result, selected: quizUI.selected, input: quizUI.input, revealed: quizUI.revealed, noteOpen: quizUI.noteOpen }, theme: { accent: theme.accent, bgVeil: theme.bgVeil, panelAlpha: theme.panelAlpha, hasBg: !!theme.bgImage }, ai: { open: ai.open, tab: ai.tab, hasKey: !!ai.key, busy: ai.busy, messages: ai.messages.length, blocked: ai.blocked, popupOpen: !!(aiPopup && !aiPopup.closed) } };
    }
  };
})();
