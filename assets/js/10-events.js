/* ==========================================================================
   [逻辑 10] 主视图渲染调度与全局事件/键盘快捷键分发
   内容：render() 视图路由分发、全局点击事件委托(onClick)、输入与表单监听(onInput / onChange)、
         以及全部快捷键处理(onKeyDown / onKeyUp：A-F / 1-6 / Enter / Backspace / ←→ / Tab / F / Ctrl / Esc)。
   修改方式：新增按钮交互在 onClick 的 switch(action) 加一个 case；调整快捷键看 onKeyDown。
   ========================================================================== */
'use strict';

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
    case 'toggle-yinshi': e.preventDefault(); if (ui.menuOpen) closeMenu(false); toggleYinshi(); break;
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

