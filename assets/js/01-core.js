/* ==========================================================================
   [逻辑 01] 全局配置常量、品牌名称、SVG 图标库、内联资源解析与基础工具函数
   内容：版本号、科目/进度/主题 localStorage 键名、品牌名(APP_NAME / APP_SUBTITLE)、AI 接口配置、
         ICON_PATHS 图标集、单文件版内联图解析(assetUrl)以及 DOM/日期/洗牌工具函数。
   修改方式：改应用名称/副标题直接改 APP_NAME / APP_SUBTITLE；新增图标在 ICON_PATHS 加 SVG path；
            请勿随意修改 STORE_KEY / THEME_KEY / YINSHI_KEY，以免丢失本地学习进度。
   ========================================================================== */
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
var APP_NAME = '公差 60⁺⁴⁰₀';
var APP_NAME_HTML = '公差 60<span class="tol-dev" aria-hidden="true"><sup>+40</sup><sub>0</sub></span>';
var APP_SUBTITLE = '下偏差为 0，多一分浪费，少一分重修';
var STORE_KEY = 'keti_progress_v1';
var THEME_KEY = 'keti_theme_v1';
var YINSHI_KEY = 'keti_yinshi_v1';
var AI_URL = 'https://chat.deepseek.com/';
var AI_API_URL = 'https://api.deepseek.com/chat/completions';
var AI_API_MODEL = 'deepseek-chat';
var AI_KEY_STORE = 'keti_ai_key_v1';
var AI_WINDOW_NAME = 'keti_deepseek_popup';
function aiSystemPrompt() {
  var name = CURRENT_COURSE ? CURRENT_COURSE.name : '本科课程';
  return '你是“' + APP_NAME + '”学习网站里的答疑助手，服务对象是复习《' + name + '》的本科生。回答用中文，先给结论再解释，概念准确、例子简短；不确定时说明以课程教材和真题为准。';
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
  eye: '<path d="M2.5 12s3.5-6.2 9.5-6.2 9.5 6.2 9.5 6.2-3.5 6.2-9.5 6.2S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.6"/>',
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

