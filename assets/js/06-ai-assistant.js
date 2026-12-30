/* ==========================================================================
   [逻辑 06] AI 答疑模块（DeepSeek 官网独立小窗 + 页面内流式 API 备用问答）
   内容：API key 读写、独立小窗定位打开(openAiOfficialWindow)、AI 浮窗面板渲染(renderAiPanel)
         以及基于 fetch ReadableStream 的 DeepSeek 流式对话请求(aiRequest)。
   修改方式：换默认模型或 API 地址去 01-core.js 改 AI_API_URL / AI_API_MODEL；改小窗尺寸看 aiWindowFeatures。
   ========================================================================== */
'use strict';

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
