/* ==========================================================================
   [逻辑 09] 全部模态弹窗与移动端菜单控制
   内容：openModal / closeModal / renderModal、主题外观弹窗(themeModalHtml)、章节分组弹窗(categoryModalHtml)、
         科目切换与自建科目弹窗、题目详情弹窗(questionModalHtml)、外部导入题目弹窗与收藏/菜单开关。
   修改方式：改某个弹窗内容直接找对应的 xxxModalHtml() 函数；改弹窗宽窄与圆角看 css/03-quiz-modal.css。
   ========================================================================== */
'use strict';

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
      '<section class="theme-section theme-yinshi-section" aria-labelledby="theme-yinshi-title">' +
        '<div class="theme-yinshi-card' + (yinshiMode ? ' is-on' : '') + '">' +
          '<div class="theme-yinshi-copy">' +
            '<div class="theme-yinshi-head"><h3 id="theme-yinshi-title">' + svg('eye') + '阴湿监督模式</h3><span class="pill ' + (yinshiMode ? 'pill-teal' : 'pill-neutral') + '">' + (yinshiMode ? '监督中' : '正经模式') + '</span></div>' +
            '<p>开启后切换为阴暗系深红刷题界面，并解锁病娇学霸监督语录与切屏提醒。关闭后<strong>立刻恢复</strong>你下面保存的原主题色、背景图与正经版界面，绝不修改原有外观配置。</p>' +
          '</div>' +
          '<button type="button" class="yinshi-switch' + (yinshiMode ? ' is-on' : '') + '" data-action="toggle-yinshi" role="switch" aria-checked="' + (yinshiMode ? 'true' : 'false') + '" aria-label="切换阴湿监督模式"><span class="yinshi-switch-thumb"></span></button>' +
        '</div>' +
      '</section>' +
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
    a.href = url; a.download = '公差60新增科目模板.json';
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
    a.href = url; a.download = '公差60导入题目模板.json';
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

