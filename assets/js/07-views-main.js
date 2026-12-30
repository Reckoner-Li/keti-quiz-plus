/* ==========================================================================
   [逻辑 07] 路由导航与主页面渲染（首页、背知识、滚动中心、题库、错题本、学习数据与备份）
   内容：Hash 路由(currentRoute / go / syncChrome)、移动端抽屉菜单、renderHome / renderLearn /
         renderRoll / renderBank / renderWrong / renderStats，以及全科目 JSON 导出/导入与重置。
   修改方式：改某个主页面的排版或文案，按函数名直接定位对应的 renderXxx() 即可。
   ========================================================================== */
'use strict';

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
  var icons = { learn: 'learn', home: 'home', roll: 'refresh', bank: 'bank', wrong: 'wrong', stats: 'stats', theme: 'theme', yinshi: 'eye', ai: 'ai', api: 'ai' };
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
  var titles = { learn: '背知识', home: APP_NAME_HTML, roll: '滚动刷题', bank: '题库', wrong: '错题本', stats: '学习数据', summary: '学习结果' };
  var mt = $('#mobile-bar-title');
  if (mt) {
    if (route === 'home' || !titles[route]) mt.innerHTML = APP_NAME_HTML;
    else mt.textContent = titles[route];
  }
  syncYinshiChrome();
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
    '<div class="mobile-sheet-head"><a class="brand" href="#/home" aria-label="' + APP_NAME + ' · 返回首页"><span class="brand-mark" aria-hidden="true"><img src="' + esc(assetUrl('assets/icon.png')) + '" width="32" height="32" alt=""></span><span class="brand-text"><span class="brand-name">' + APP_NAME_HTML + '</span><span class="brand-scope course-switcher-name">' + esc(CURRENT_COURSE.name) + '</span></span></a><button type="button" class="icon-btn" data-action="close-menu" aria-label="关闭导航菜单">' + svg('close') + '</button></div>' +
    '<nav class="mobile-sheet-nav" aria-label="移动端导航">' +
    '<button class="nav-item nav-course-switch" type="button" data-action="open-course-switch"><span class="nav-ico">' + svg('switch') + '</span><span>切换科目</span><span class="nav-ai-tag">' + esc(CURRENT_COURSE.name) + '</span></button>' +
    navLink('learn', '#/learn', '背知识', 'learn', '') + navLink('home', '#/home', '首页', 'home', '') + navLink('roll', '#/roll', '滚动刷题', 'refresh', '') +
    navLink('bank', '#/bank', '题库', 'bank', '') +
    '<a class="nav-item" href="#/wrong"' + (active === 'wrong' ? ' aria-current="page"' : '') + '><span class="nav-ico">' + svg('wrong') + '</span><span>错题本</span>' + badgeHtml + '</a>' +
    navLink('stats', '#/stats', '学习数据', 'stats', '') +
    '<button class="nav-item" type="button" data-action="open-theme"><span class="nav-ico">' + svg('theme') + '</span><span>主题外观</span></button>' +
    '<button class="nav-item nav-yinshi' + (yinshiMode ? ' is-on' : '') + '" type="button" data-action="toggle-yinshi" aria-pressed="' + (yinshiMode ? 'true' : 'false') + '"><span class="nav-ico">' + svg('eye') + '</span><span>阴湿监督</span><span class="nav-yinshi-pill">' + (yinshiMode ? '开' : '关') + '</span></button>' +
    '<button class="nav-item nav-ai" type="button" data-action="open-ai"><span class="nav-ico">' + svg('ai') + '</span><span>AI 答疑</span><span class="nav-ai-tag">DeepSeek</span></button>' +
    '<button class="nav-item nav-api" type="button" data-action="open-ai-api"><span class="nav-ico">' + svg('ai') + '</span><span>API 备用</span><span class="nav-ai-tag">DeepSeek</span></button>' +
    '</nav>' +
    '<div class="mobile-sheet-note">' + (yinshiMode
      ? '下偏差为 0，少一分重修。<br>你的每一次作答和每一道错题，我都替你好好存在这台设备里了。'
      : ((TOTAL || KTOTAL)
        ? (KTOTAL + ' 条知识点 · ' + TOTAL + ' 道题' + (META.sources && META.sources.length ? ' · ' + META.sources.length + ' 份课程资料整理' : '') + '。<br>学习进度只保存在此浏览器中，无需登录；可在“学习数据”导出备份。')
        : '当前科目还没有题目和知识点，可以切换科目或在题库导入题目。<br>学习进度只保存在此浏览器中，无需登录。')) + '</div>';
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
  var homeTitle = yinshiMode ? ysPick(YINSHI.homeHead, dayKey() + ':' + s.seen + ':' + pending) : '今天，先背熟几条知识点。';
  return '<div class="home-wrap">' +
    '<header class="home-head"><h1>' + esc(homeTitle) + '</h1><p class="home-fact">' + esc(fact) + '</p></header>' +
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
function yinshiTopButton() {
  return '<button type="button" class="btn ghost small focus-yinshi' + (yinshiMode ? ' is-on' : '') + '" data-action="toggle-yinshi" aria-pressed="' + (yinshiMode ? 'true' : 'false') + '" title="一键切换阴湿监督模式 / 切回正经外观（不改原主题）" aria-label="' + (yinshiMode ? '切回正经外观' : '开启阴湿监督模式') + '">' + svg('eye') + '<span>' + (yinshiMode ? '切回正经' : '阴湿监督') + '</span></button>';
}
function learnFocusTop(scope) {
  return '<header class="focus-top"><button type="button" class="focus-brand" data-action="learn-exit" aria-label="退出背知识，回到首页">' + MARK_SMALL + '<span>' + APP_NAME_HTML + '</span></button><div class="focus-title"><strong>背知识</strong>' + esc(kScopeName(scope)) + '</div><button type="button" class="btn ghost small focus-tool" data-action="open-learn-scope">换章节</button>' + yinshiTopButton() + aiTopButton() + '<button type="button" class="btn ghost small focus-exit" data-action="learn-exit">退出</button></header>';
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
    var kWhisper = yinshiMode ? '<div class="yinshi-whisper" role="note">' + svg('eye') + '<span>' + esc(ysPick(YINSHI.learnWhispers, c.id + ':' + left)) + '</span></div>' : '';
    body = '<article class="k-card" data-kid="' + c.id + '" aria-labelledby="k-title">' +
      '<div class="k-top"><div class="k-meta"><span>' + esc(cat.name || '') + '</span>' + (c.topic && c.topic !== cat.name ? '<i class="sep"></i><span>' + esc(c.topic) + '</span>' : '') + '</div><span class="k-counter">本轮还剩 ' + left + ' / ' + total + ' 条</span></div>' +
      kWhisper +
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
  var wrongSub = yinshiMode
    ? '你错过的每一道题，我都替你好好锁在这里了。连续答对 2 次，我才勉强放它走。'
    : '答错自动收录；之后连续答对 2 次，会自动移入“已订正”。滚动重练会按“词刻式”循环把最需要订正的题滚熟。';
  return '<div class="page wrong-page">' +
    '<div class="page-head"><div><h1>错题本</h1><p class="page-sub">' + wrongSub + '</p></div>' +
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
    app: APP_NAME, type: BACKUP_TYPE, backupVersion: BACKUP_VERSION,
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
    a.href = url; a.download = '公差60学习记录-' + dayKey() + '.json';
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
    } catch (e) { toast('导入失败：' + (e && e.message ? e.message : '请选择由本应用导出的 JSON 记录文件')); }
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

