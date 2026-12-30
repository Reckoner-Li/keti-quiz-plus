/* ==========================================================================
   [逻辑 08] 刷题核心引擎（题卡渲染、多图网格判别、灯箱、笔记、词刻滚动、速刷与总结页）
   内容：速刷断点保存(saveQuickProgress)、配图灯箱(openLightbox)、选项多列排版判定(optionsLayoutInfo)、
         单/多/判断/填空/主观题渲染(renderQuestionCard)、反馈与解析(feedbackHtml)、
         词刻滚动引擎(startCike / renderCike / advanceAfterFeedback)、速刷引擎(renderQuick)与总结页(renderSummary)。
   修改方式：调选项分栏字数阈值改 optionsLayoutInfo；改滚动作答自动推进延迟改 scheduleAutoAdvance。
   ========================================================================== */
'use strict';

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
  var qWhisper = (yinshiMode && !responded) ? '<div class="yinshi-whisper" role="note">' + svg('eye') + '<span>' + esc(ysPick(YINSHI.whispers, q.id + ':' + seenOf(q.id))) + '</span></div>' : '';
  return '<article class="' + cardCls + '" data-qid="' + q.id + '">' +
    '<div class="q-card-top"><div class="q-meta"><span>' + TYPE[q.type].label + '</span><i class="sep"></i><span>' + esc(cat.short || '') + '</span><i class="sep"></i><span>' + esc(q.topic) + '</span><i class="sep"></i><span>难度 · ' + (LEVELS[q.level] || '基础') + '</span></div>' +
    '<div class="q-card-tools">' + noteBtn +
    '<button type="button" class="icon-btn q-fav star-btn' + (fav ? ' is-fav' : '') + '" data-action="toggle-fav" data-id="' + q.id + '" aria-label="' + (fav ? '取消收藏' : '收藏本题') + '" aria-pressed="' + fav + '">' + svg('star') + '</button></div></div>' +
    (noteOpen ? notePanelHtml(q) : '') +
    qWhisper +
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
  var fbSeed = q.id + ':' + seenOf(q.id) + ':' + (ctx.stats ? ctx.stats.attempts : 0);
  if (q.type === 'short') {
    if (correct) {
      title = yinshiMode ? ysPick(YINSHI.correctTitles, fbSeed) : '自评：会了';
      body = (yinshiMode ? '<p class="yinshi-fb-quote">' + esc(ysPick(YINSHI.correctLines, fbSeed)) + '</p>' : '') +
        '<p>已计入正确作答；参考答案已在上方展开。</p>' + explainBlockHtml(q, true);
    } else {
      title = yinshiMode ? ysPick(YINSHI.wrongTitles, fbSeed) : (isCike && ctx.phase !== 'new' ? '自评：没把握，本题回炉' : '自评：没把握');
      body = (yinshiMode ? '<p class="yinshi-fb-quote">' + esc(ysPick(YINSHI.wrongLines, fbSeed)) + '</p>' : '') +
        '<p>已记为错题。' + (isCike && ctx.phase !== 'new' ? (yinshiMode ? esc(ysPick(YINSHI.requeueNotes, fbSeed)) : '本题会排到本轮末尾，稍后再出现一次。') : (isCike ? '需要再记一遍本题。' : (yinshiMode ? esc(ysPick(YINSHI.wrongBookNotes, fbSeed)) : '已收入错题本；连续答对 2 次后自动移出。'))) + '</p>' + explainBlockHtml(q, false);
    }
  } else if (correct) {
    title = yinshiMode ? ysPick(YINSHI.correctTitles, fbSeed) : '回答正确';
    body = (yinshiMode ? '<p class="yinshi-fb-quote">' + esc(ysPick(YINSHI.correctLines, fbSeed)) + '</p>' : '') +
      '<p>' + answerInlineEsc(q) + '</p>' + explainBlockHtml(q, true);
  } else {
    title = yinshiMode ? ysPick(YINSHI.wrongTitles, fbSeed) : '答错了';
    var your = q.type === 'fill' ? '你的答案：' + esc(quizUI.input) : (q.type === 'multi' ? (multiSelection().length ? '你的选择：' + multiSelection().map(function (i) { return optionLetter(i) + '. ' + esc(q.options[i]); }).join('；') : '') : (quizUI.selected != null ? '你的选择：' + optionLetter(quizUI.selected) + '. ' + esc(q.options[quizUI.selected]) : ''));
    body = (yinshiMode ? '<p class="yinshi-fb-quote">' + esc(ysPick(YINSHI.wrongLines, fbSeed)) + '</p>' : '') +
      '<p>正确答案：' + answerInlineEsc(q) + '</p>' + (your ? '<p class="feedback-your">' + your + '</p>' : '') + explainBlockHtml(q, false);
    if (isCike && ctx.phase === 'new') body += '<p class="feedback-your">' + (q.type === 'short' ? '再记一遍后，重新自评。' : (q.explain ? '看懂解析后，再答一次本题。' : '记住正确答案，再答一次本题。')) + '</p>';
    else if (isCike) body += '<p class="feedback-your">' + (yinshiMode ? esc(ysPick(YINSHI.requeueNotes, fbSeed)) : '本题已排到本轮末尾，稍后会再出现一次。') + '</p>';
    else body += '<p class="feedback-your">' + (yinshiMode ? esc(ysPick(YINSHI.wrongBookNotes, fbSeed)) : '已收入错题本；之后连续答对 2 次，会自动移出待订正。') + '</p>';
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
    '<header class="focus-top"><button type="button" class="focus-brand" data-action="cike-exit" aria-label="退出滚动学习">' + MARK_SMALL + '<span>' + APP_NAME_HTML + '</span></button><div class="focus-title"><strong>滚动学习</strong>' + esc(s.title) + ' · ' + esc(s.unitLabel) + '</div>' + yinshiTopButton() + aiTopButton() + '<button type="button" class="btn ghost small focus-exit" data-action="cike-exit">退出</button></header>' +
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
  var exTitle = yinshiMode ? ysPick(YINSHI.exitTitles, 'cike:' + s.learnedCount) : '先滚到这里？';
  var exMsg = yinshiMode
    ? '才学了 ' + s.learnedCount + ' / ' + s.ids.length + ' 题（' + phaseLabel(s.phase) + '）就要走吗？……好吧，进度我都替你锁好了。你很快就会回来继续滚的，对吧？'
    : '这一组的进度已经自动保存（已学 ' + s.learnedCount + ' / ' + s.ids.length + ' 题 · ' + phaseLabel(s.phase) + '）。回到首页后，点“继续滚动学习”就能接着这一组继续。';
  openModal({ type: 'confirm', title: exTitle, message: exMsg, confirmLabel: '保存并退出', cancelLabel: yinshiMode ? '留下来继续' : '继续学习', onConfirm: function () { resetQuizUI(); go('#/home'); } });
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
    '<header class="focus-top"><button type="button" class="focus-brand" data-action="quick-exit" aria-label="退出速刷">' + MARK_SMALL + '<span>' + APP_NAME_HTML + '</span></button><div class="focus-title"><strong>速刷</strong>' + esc(quick.title) + '</div>' + yinshiTopButton() + aiTopButton() + '<button type="button" class="btn ghost small focus-exit" data-action="quick-exit">退出</button></header>' +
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
  var exTitle = yinshiMode ? ysPick(YINSHI.exitTitles, 'quick:' + quick.index) : '先退出这次速刷？';
  var exMsg = yinshiMode
    ? '才刷到第 ' + (quick.index + 1) + ' / ' + quick.ids.length + ' 题就想跑呀？……没关系，' + pos + '，我就停在这里等你回来。'
    : '进度已自动保存：' + (quick.index + 1) + ' / ' + quick.ids.length + ' 题，' + pos + '。回到首页或题库后，点“继续速刷”就能接着做。';
  openModal({ type: 'confirm', title: exTitle, message: exMsg, confirmLabel: '保存并退出', cancelLabel: yinshiMode ? '留下来继续' : '继续速刷', onConfirm: function () { var o = quick && quick.origin ? quick.origin : '#/bank'; if (quick && (quizUI.responded || quizUI.revealed)) saveQuickProgress(); quick = null; resetQuizUI(); go(o); } });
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
  if (yinshiMode) {
    if (s.accuracy >= 0.85) title = '做得很好……看来不用关小黑屋了。';
    else if (s.accuracy >= 0.6) title = '勉强守住下偏差呢，还不能松懈哦。';
    else title = '错得有点多呢……别想走，陪我重滚。';
  }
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

