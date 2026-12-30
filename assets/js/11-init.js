/* ==========================================================================
   [逻辑 11] 应用启动入口、全局事件注册、切屏抓包彩蛋与调试钩子
   内容：注入导航图标、绑定全局 DOM/窗口事件、阴湿监督模式切屏提醒(visibilitychange)、
         首屏初始化渲染，以及导出 window.__KETI_READY__ 与 window.__KETI_DEBUG__。
   修改方式：如需增加页面启动时的一次性初始化动作，加在本文件末尾即可。
   ========================================================================== */
'use strict';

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
document.addEventListener('visibilitychange', function () {
  if (document.hidden) {
    yinshiHiddenAt = Date.now();
  } else if (yinshiMode && yinshiHiddenAt) {
    var awaySec = Math.round((Date.now() - yinshiHiddenAt) / 1000);
    yinshiHiddenAt = 0;
    if (awaySec >= 4) {
      var msg = ysPick(YINSHI.tabReturnToasts, String(awaySec) + ':' + Date.now()).replace('{s}', String(awaySec));
      toast(msg);
    }
  }
});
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
