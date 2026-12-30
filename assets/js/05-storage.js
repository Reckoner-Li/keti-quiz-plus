/* ==========================================================================
   [逻辑 05] 学习进度持久化（localStorage）、背知识/分组统计与临时界面状态
   内容：state 结构初始化与清洗(sanitizeState / loadState / save)、答题统计(recordAttempt)、
         背知识会话队列(startKnowledge / markKnowledge)、章节分组计算(getUnits)、以及 quizUI / ui / toast。
   修改方式：改“连续答对几次移出错题本”看 isMasteredP / isPendingWrongP；改每组默认题量看 freshState。
   ========================================================================== */
'use strict';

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
  if (yinshiMode && !s.done) {
    toast(ysPick(known ? YINSHI.learnKnownToasts : YINSHI.learnAgainToasts, id + ':' + (p.seen || 0)));
  }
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
