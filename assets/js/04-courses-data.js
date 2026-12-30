/* ==========================================================================
   [逻辑 04] 多科目管理、外部导入题目校验与题库索引构建
   内容：导入题格式规范化与校验(normalizeImportedQuestion)、自定义题库存储、内置/自建科目加载与切换
         (bootstrapCourses / switchCourse)、以及 QMAP / CATMAP / KMAP 索引重建。
   修改方式：调整导入 JSON 支持的字段或校验规则改 normalizeImportedQuestion；新增内置科目请改 data/courses.js。
   ========================================================================== */
'use strict';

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
    title: APP_NAME + ' · ' + name + ' 刷题题库', course: name, version: '0.1', generatedAt: '', total: 0,
    counts: {}, withExplain: 0, bySource: {}, sources: [], referenceDocs: [], revisions: [],
    dedupe: { rawTotal: 0, finalTotal: 0, removed: 0 }
  };
}
function defaultKnowledgeMeta(name) {
  return { title: APP_NAME + ' · 背知识清单（' + name + '）', version: '0.1', generatedAt: '', total: 0, byCategory: {}, note: '' };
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
  document.title = APP_NAME + ' · ' + CURRENT_COURSE.name;
  var meta = document.querySelector('meta[name="description"]');
  if (meta) meta.setAttribute('content', APP_NAME + '：' + APP_SUBTITLE + ' · ' + CURRENT_COURSE.name + ' 题库与滚动刷题。');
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

