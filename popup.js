(function () {
  'use strict';

  const STORAGE_KEY = 'rednote_guard_custom_words_v1';
  const COFFEE_STORAGE_KEY = 'rednote_guard_coffee_supported_v1';
  const DRAFT_KEY = 'rednote_guard_draft_v1';
  const TITLE_LIMIT = 20;
  const BODY_LIMIT = 1000;

  const SAMPLE = {
    title: '全网最低！三天见效的面霜测评',
    body:
      '这瓶面霜我用了两周，商家说“全网第一”，我自己没感觉那么夸张。\n' +
      '面料那件睡衣是100% 棉，摸着挺舒服。\n' +
      '提醒一句：评论区有人让扫码进群领小样，大家不要扫码进群，小心被骗。\n' +
      '想要同款的可以私信领链接。'
  };

  const CONTEXT_LABEL = {
    normal: '',
    negated: '否定/提醒语境',
    quoted: '引号内',
    factual: '名称或成分'
  };

  const state = { customWords: '', coffeeSupported: false };
  const $ = (id) => document.getElementById(id);
  const els = {
    titleInput: $('titleInput'),
    bodyInput: $('bodyInput'),
    titleCount: $('titleCount'),
    bodyCount: $('bodyCount'),
    summaryLine: $('summaryLine'),
    resultList: $('resultList'),
    statusBanner: $('statusBanner'),
    customWordsInput: $('customWordsInput'),
    coffeeFooterCard: $('coffeeFooterCard'),
    btnReopenCoffee: $('btnReopenCoffee'),
    btnOpenCoffeeTop: $('btnOpenCoffeeTop'),
    coffeeModal: $('coffeeModal')
  };

  function showStatus(text, ok) {
    els.statusBanner.textContent = text;
    els.statusBanner.classList.remove('is-hidden', 'is-ok');
    if (ok) els.statusBanner.classList.add('is-ok');
    clearTimeout(showStatus.timer);
    showStatus.timer = setTimeout(() => els.statusBanner.classList.add('is-hidden'), 2600);
  }

  function area(name) {
    if (typeof chrome === 'undefined' || !chrome.storage) return null;
    return chrome.storage[name] || null;
  }

  function storageGet(areaName, key, fallback) {
    return new Promise((resolve) => {
      const a = area(areaName);
      if (a) {
        a.get([key], (res) => resolve(res && key in res ? res[key] : fallback));
        return;
      }
      try {
        const raw = (areaName === 'session' ? sessionStorage : localStorage).getItem(key);
        resolve(raw === null ? fallback : JSON.parse(raw));
      } catch (_e) {
        resolve(fallback);
      }
    });
  }

  function storageSet(areaName, key, value) {
    return new Promise((resolve) => {
      const a = area(areaName);
      if (a) {
        a.set({ [key]: value }, () => resolve(!(chrome.runtime && chrome.runtime.lastError)));
        return;
      }
      try {
        (areaName === 'session' ? sessionStorage : localStorage).setItem(key, JSON.stringify(value));
        resolve(true);
      } catch (_e) {
        resolve(false);
      }
    });
  }

  // Draft lives in session storage only: survives the popup closing, cleared when the browser restarts.
  let draftTimer = null;
  function saveDraftSoon() {
    clearTimeout(draftTimer);
    draftTimer = setTimeout(() => {
      storageSet('session', DRAFT_KEY, { title: els.titleInput.value, body: els.bodyInput.value });
    }, 200);
  }

  function updateCounts() {
    const t = [...els.titleInput.value].length;
    const b = [...els.bodyInput.value].length;
    els.titleCount.textContent = `${t} / ${TITLE_LIMIT}`;
    els.bodyCount.textContent = `${b} / ${BODY_LIMIT}`;
    els.titleCount.classList.toggle('is-over', t > TITLE_LIMIT);
    els.bodyCount.classList.toggle('is-over', b > BODY_LIMIT);
    $('btnCopyTitle').disabled = t === 0;
    $('btnCopyBody').disabled = b === 0;
  }

  function highlightSnippet(text, m) {
    const wrap = document.createElement('div');
    wrap.className = 'match-snippet';
    const start = Math.max(0, m.index - 14);
    const end = Math.min(text.length, m.index + m.length + 14);
    const pre = (start > 0 ? '…' : '') + text.slice(start, m.index);
    const post = text.slice(m.index + m.length, end) + (end < text.length ? '…' : '');
    wrap.appendChild(document.createTextNode(pre.replace(/\r?\n+/g, '↵')));
    const mark = document.createElement('mark');
    mark.textContent = m.matchedText;
    wrap.appendChild(mark);
    wrap.appendChild(document.createTextNode(post.replace(/\r?\n+/g, '↵')));
    return wrap;
  }

  function renderItem(fieldLabel, text, m) {
    const item = document.createElement('div');
    item.className = 'match-item';
    item.setAttribute('data-confidence', m.confidence);

    const top = document.createElement('div');
    top.className = 'match-top';
    const badge = document.createElement('span');
    badge.className = 'conf-badge';
    badge.setAttribute('data-confidence', m.confidence);
    badge.textContent = m.confidence === 'high' ? '建议复核' : '可能误报';
    const where = document.createElement('span');
    where.className = 'match-where';
    const cat = (globalThis.XHSCompliance.CATEGORIES[m.category] || {}).label || '';
    const ctx = CONTEXT_LABEL[m.context] ? ` · ${CONTEXT_LABEL[m.context]}` : '';
    where.textContent = `${fieldLabel} · ${cat}${ctx}`;
    top.appendChild(badge);
    top.appendChild(where);
    item.appendChild(top);

    item.appendChild(highlightSnippet(text, m));

    const why = document.createElement('div');
    why.className = 'match-reason';
    why.textContent = m.note || m.reason;
    item.appendChild(why);

    if (m.suggestion) {
      const ref = document.createElement('div');
      ref.className = 'match-suggest';
      ref.textContent = `可参考写法：${m.suggestion}（不会自动替换）`;
      item.appendChild(ref);
    }
    return item;
  }

  function runCheck() {
    updateCounts();
    const title = els.titleInput.value;
    const body = els.bodyInput.value;
    els.resultList.innerHTML = '';

    if (!title.trim() && !body.trim()) {
      els.summaryLine.textContent = '等待输入';
      const p = document.createElement('p');
      p.className = 'empty-tip';
      p.textContent = '粘贴标题和正文后，这里会逐条列出可能需要复核的原句。原文不会被改动，改不改由你决定。';
      els.resultList.appendChild(p);
      return null;
    }

    const res = globalThis.XHSCompliance.checkFields({ title, body }, { customWords: state.customWords });
    if (res.total === 0) {
      els.summaryLine.textContent = '本地词库未命中';
      const p = document.createElement('p');
      p.className = 'empty-tip';
      p.textContent = '本地词库未命中。这只代表这份词库没有找到，不代表一定能通过平台审核。';
      els.resultList.appendChild(p);
      return res;
    }

    els.summaryLine.textContent = `建议复核 ${res.high} 处 · 可能误报 ${res.low} 处`;
    const ordered = [
      ...res.title.matches.map((m) => ['标题', title, m]),
      ...res.body.matches.map((m) => ['正文', body, m])
    ].sort((a, b) => (a[2].confidence === b[2].confidence ? 0 : a[2].confidence === 'high' ? -1 : 1));
    for (const [label, text, m] of ordered) {
      els.resultList.appendChild(renderItem(label, text, m));
    }
    return res;
  }

  let checkTimer = null;
  function onInput() {
    updateCounts();
    saveDraftSoon();
    clearTimeout(checkTimer);
    checkTimer = setTimeout(runCheck, 150);
  }

  async function copyField(value, label) {
    if (!value) {
      showStatus(`${label}是空的`, false);
      return;
    }
    try {
      await navigator.clipboard.writeText(value);
      showStatus(`已复制${label}（原文，未做任何改动）`, true);
    } catch (_e) {
      showStatus('剪贴板不可用，请手动选中复制', false);
    }
  }

  function renderCoffee(supported) {
    state.coffeeSupported = Boolean(supported);
    els.coffeeFooterCard.classList.toggle('is-hidden', state.coffeeSupported);
    els.btnReopenCoffee.classList.toggle('is-hidden', !state.coffeeSupported);
    els.btnOpenCoffeeTop.title = state.coffeeSupported ? '已支持，感谢' : '请作者喝咖啡';
  }

  async function init() {
    state.customWords = await storageGet('local', STORAGE_KEY, '');
    els.customWordsInput.value = state.customWords;
    renderCoffee(await storageGet('local', COFFEE_STORAGE_KEY, false));

    const draft = await storageGet('session', DRAFT_KEY, null);
    if (draft && typeof draft === 'object') {
      els.titleInput.value = draft.title || '';
      els.bodyInput.value = draft.body || '';
    }

    els.titleInput.addEventListener('input', onInput);
    els.bodyInput.addEventListener('input', onInput);
    $('btnCopyTitle').addEventListener('click', () => copyField(els.titleInput.value, '标题'));
    $('btnCopyBody').addEventListener('click', () => copyField(els.bodyInput.value, '正文'));
    $('btnClear').addEventListener('click', () => {
      els.titleInput.value = '';
      els.bodyInput.value = '';
      saveDraftSoon();
      runCheck();
    });
    $('btnLoadSample').addEventListener('click', () => {
      els.titleInput.value = SAMPLE.title;
      els.bodyInput.value = SAMPLE.body;
      saveDraftSoon();
      runCheck();
    });
    $('btnSaveRules').addEventListener('click', async () => {
      state.customWords = els.customWordsInput.value;
      await storageSet('local', STORAGE_KEY, state.customWords);
      runCheck();
      showStatus('自定义词条已保存', true);
    });
    $('btnResetRules').addEventListener('click', async () => {
      els.customWordsInput.value = '';
      state.customWords = '';
      await storageSet('local', STORAGE_KEY, '');
      runCheck();
      showStatus('自定义词条已清空', true);
    });

    const openCoffee = () => els.coffeeModal.classList.remove('is-hidden');
    const closeCoffee = () => els.coffeeModal.classList.add('is-hidden');
    $('btnOpenCoffeeTop').addEventListener('click', openCoffee);
    $('btnOpenCoffeeFooter').addEventListener('click', openCoffee);
    els.btnReopenCoffee.addEventListener('click', openCoffee);
    $('btnCloseCoffee').addEventListener('click', closeCoffee);
    $('btnCoffeeLater').addEventListener('click', closeCoffee);
    els.coffeeModal.addEventListener('click', (e) => {
      if (e.target === els.coffeeModal) closeCoffee();
    });
    $('btnCoffeeSupported').addEventListener('click', async () => {
      await storageSet('local', COFFEE_STORAGE_KEY, true);
      renderCoffee(true);
      closeCoffee();
      showStatus('感谢支持！', true);
    });

    runCheck();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
