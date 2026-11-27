(function () {
  'use strict';

  const STORAGE_KEY = 'rednote_guard_custom_words_v1';
  const COFFEE_STORAGE_KEY = 'rednote_guard_coffee_supported_v1';

  const SAMPLE_NOTE = {
    schemaVersion: '1.0.0',
    exportedAt: new Date().toISOString(),
    source: 'sample_fixture',
    url: 'https://www.xiaohongshu.com/explore/sample-guard-demo',
    note: {
      title: '全网最低！号称三天见效的美白祛斑精华测评',
      author: '小红薯种草实验室',
      publishTime: '2026-11-27 10:00',
      content:
        '姐妹们，这瓶精华号称全网第一、100%无副作用，甚至写着根治暗沉、美白祛斑、三天见效！不过实际体验下来还是要理性看待成分表现。想要领取功课表可以私信领，别在评论区发微信或扫码进群哦。#护肤功课 #成分党 #理性种草',
      tags: ['护肤功课', '成分党', '理性种草'],
      likes: '1280',
      collects: '642',
      commentCount: 2
    },
    comments: [
      {
        index: 1,
        author: '早睡早起小橘子',
        content: '谢谢避雷！敏感肌真的不敢碰宣称“三天见效”的猛药。',
        time: '10分钟前',
        likes: '45',
        replyTo: ''
      },
      {
        index: 2,
        author: '成分课代表',
        content: '普通护肤品不能写根治和药效，发之前自查一下违禁词很关键！',
        time: '5分钟前',
        likes: '19',
        replyTo: '早睡早起小橘子'
      }
    ]
  };

  let state = {
    customWords: '',
    coffeeSupported: false,
    currentPayload: null,
    lastScan: null
  };

  const els = {
    tabBtns: Array.from(document.querySelectorAll('.tab-btn')),
    tabPanels: Array.from(document.querySelectorAll('.tab-panel')),
    statusBanner: document.getElementById('statusBanner'),
    noteTextInput: document.getElementById('noteTextInput'),
    scoreRing: document.getElementById('scoreRing'),
    scoreValue: document.getElementById('scoreValue'),
    riskLabel: document.getElementById('riskLabel'),
    matchTotal: document.getElementById('matchTotal'),
    categoryPills: document.getElementById('categoryPills'),
    matchesList: document.getElementById('matchesList'),
    rewriteOutput: document.getElementById('rewriteOutput'),
    customWordsInput: document.getElementById('customWordsInput'),
    expSource: document.getElementById('expSource'),
    expTitle: document.getElementById('expTitle'),
    expAuthor: document.getElementById('expAuthor'),
    expTags: document.getElementById('expTags'),
    expCommentCount: document.getElementById('expCommentCount'),
    commentPreview: document.getElementById('commentPreview'),
    coffeeModal: document.getElementById('coffeeModal'),
    coffeeFooterCard: document.getElementById('coffeeFooterCard'),
    btnReopenCoffee: document.getElementById('btnReopenCoffee'),
    btnOpenCoffeeTop: document.getElementById('btnOpenCoffeeTop')
  };

  function showStatus(message, isOk) {
    els.statusBanner.textContent = message;
    els.statusBanner.classList.remove('is-hidden', 'is-ok');
    if (isOk) {
      els.statusBanner.classList.add('is-ok');
    }
  }

  function clearStatus() {
    els.statusBanner.classList.add('is-hidden');
  }

  function switchTab(tabName) {
    els.tabBtns.forEach((btn) => {
      const active = btn.dataset.tab === tabName;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    els.tabPanels.forEach((panel) => {
      panel.classList.toggle('is-active', panel.id === `tab-${tabName}`);
    });
  }

  function loadCustomWords() {
    return new Promise((resolve) => {
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        chrome.storage.local.get([STORAGE_KEY], (res) => {
          resolve((res && res[STORAGE_KEY]) || '');
        });
        return;
      }
      try {
        resolve(localStorage.getItem(STORAGE_KEY) || '');
      } catch (_err) {
        resolve('');
      }
    });
  }

  function saveCustomWords(value) {
    return new Promise((resolve) => {
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        chrome.storage.local.set({ [STORAGE_KEY]: value }, () => resolve());
        return;
      }
      try {
        localStorage.setItem(STORAGE_KEY, value);
      } catch (_err) {
        // Ignore storage error in restricted context
      }
      resolve();
    });
  }

  function loadCoffeeSupported() {
    return new Promise((resolve) => {
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        chrome.storage.local.get([COFFEE_STORAGE_KEY], (res) => {
          resolve(Boolean(res && res[COFFEE_STORAGE_KEY]));
        });
        return;
      }
      try {
        resolve(localStorage.getItem(COFFEE_STORAGE_KEY) === '1');
      } catch (_err) {
        resolve(false);
      }
    });
  }

  function saveCoffeeSupported(value) {
    const flag = Boolean(value);
    return new Promise((resolve) => {
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        chrome.storage.local.set({ [COFFEE_STORAGE_KEY]: flag }, () => resolve());
        return;
      }
      try {
        localStorage.setItem(COFFEE_STORAGE_KEY, flag ? '1' : '0');
      } catch (_err) {
        // Ignore storage error
      }
      resolve();
    });
  }

  function renderCoffeeState(supported) {
    state.coffeeSupported = Boolean(supported);
    if (els.coffeeFooterCard && els.btnReopenCoffee) {
      els.coffeeFooterCard.classList.toggle('is-hidden', state.coffeeSupported);
      els.btnReopenCoffee.classList.toggle('is-hidden', !state.coffeeSupported);
    }
    if (els.btnOpenCoffeeTop) {
      els.btnOpenCoffeeTop.textContent = state.coffeeSupported ? '☕ 已支持' : '☕ 请作者喝咖啡';
    }
  }

  function openCoffeeModal() {
    if (els.coffeeModal) {
      els.coffeeModal.classList.remove('is-hidden');
    }
  }

  function closeCoffeeModal() {
    if (els.coffeeModal) {
      els.coffeeModal.classList.add('is-hidden');
    }
  }

  function renderScanResult(result) {
    state.lastScan = result;
    els.scoreValue.textContent = String(result.score);
    els.scoreRing.setAttribute('data-level', result.riskLevel);
    els.riskLabel.setAttribute('data-level', result.riskLevel);
    els.riskLabel.textContent = result.riskLabel;
    els.matchTotal.textContent = `${result.totalMatches} 处风险词`;

    els.categoryPills.innerHTML = '';
    Object.values(result.categories).forEach((cat) => {
      const pill = document.createElement('span');
      pill.className = 'cat-pill' + (cat.count > 0 ? ' has-hit' : '');
      pill.textContent = `${cat.label} ${cat.count}`;
      els.categoryPills.appendChild(pill);
    });

    els.matchesList.innerHTML = '';
    if (result.totalMatches === 0) {
      const p = document.createElement('p');
      p.className = 'empty-tip';
      p.textContent = els.noteTextInput.value.trim()
        ? '未检测到违禁词或高危导流词，可放心发布。'
        : '输入或抓取文案后，将在此列出违禁词详情。';
      els.matchesList.appendChild(p);
    } else {
      Object.values(result.categories).forEach((cat) => {
        if (cat.count === 0) return;
        const group = document.createElement('div');
        group.className = 'match-group';

        const title = document.createElement('div');
        title.className = 'match-group-title';
        title.textContent = `${cat.label} (${cat.count})`;
        group.appendChild(title);

        cat.matches.forEach((m) => {
          const item = document.createElement('div');
          item.className = 'match-item';

          const top = document.createElement('div');
          top.className = 'match-top';

          const term = document.createElement('span');
          term.className = 'match-term';
          term.textContent = `命中：${m.matchedText}`;

          const suggest = document.createElement('span');
          suggest.className = 'match-suggest';
          suggest.textContent = `建议改为：${m.suggestion}`;

          top.appendChild(term);
          top.appendChild(suggest);

          const snippet = document.createElement('div');
          snippet.className = 'match-snippet';
          snippet.textContent = `${m.snippet} · ${m.reason}`;

          item.appendChild(top);
          item.appendChild(snippet);
          group.appendChild(item);
        });

        els.matchesList.appendChild(group);
      });
    }

    els.rewriteOutput.value = result.rewrittenText || '';
  }

  function renderExportSummary(payload) {
    state.currentPayload = payload;
    const note = (payload && payload.note) || {};
    const comments = (payload && payload.comments) || [];

    const sourceNames = {
      creator_editor: '小红书创作编辑器',
      note_detail: '小红书笔记详情页',
      sample_fixture: '内置示例数据',
      manual_paste: '手动粘贴文案'
    };

    els.expSource.textContent = sourceNames[payload.source] || payload.source || '本地数据';
    els.expTitle.textContent = note.title || '未命名笔记';
    els.expAuthor.textContent = note.author || '-';
    els.expTags.textContent = `${(note.tags || []).length} 个`;
    els.expCommentCount.textContent = `${comments.length} 条`;

    els.commentPreview.innerHTML = '';
    if (comments.length === 0) {
      const p = document.createElement('p');
      p.className = 'empty-tip';
      p.textContent = '当前数据源未包含评论列表，将导出笔记正文与合规扫描报告。';
      els.commentPreview.appendChild(p);
      return;
    }

    comments.slice(0, 5).forEach((c) => {
      const row = document.createElement('div');
      row.className = 'comment-row';

      const head = document.createElement('div');
      const author = document.createElement('span');
      author.className = 'comment-author';
      author.textContent = c.author;
      head.appendChild(author);

      if (c.time || c.likes) {
        const meta = document.createElement('span');
        meta.className = 'comment-meta';
        meta.textContent = [c.time, c.likes ? `赞 ${c.likes}` : ''].filter(Boolean).join(' · ');
        head.appendChild(meta);
      }

      const body = document.createElement('div');
      body.textContent = (c.replyTo ? `回复 @${c.replyTo}：` : '') + c.content;

      row.appendChild(head);
      row.appendChild(body);
      els.commentPreview.appendChild(row);
    });
  }

  function runScan() {
    const text = els.noteTextInput.value || '';
    const result = globalThis.XHSCompliance.scanText(text, {
      customWords: state.customWords
    });
    renderScanResult(result);

    if (!state.currentPayload || state.currentPayload.source === 'manual_paste') {
      renderExportSummary(
        globalThis.XHSExporter.buildFromPlainText(text, {
          title: text.split('\n')[0] ? text.split('\n')[0].slice(0, 32) : '手动粘贴笔记'
        })
      );
    }
    return result;
  }

  function getActiveTab() {
    return new Promise((resolve) => {
      if (typeof chrome === 'undefined' || !chrome.tabs || !chrome.tabs.query) {
        resolve(null);
        return;
      }
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        resolve(tabs && tabs[0] ? tabs[0] : null);
      });
    });
  }

  function sendTabMessage(tabId, message) {
    return new Promise((resolve) => {
      chrome.tabs.sendMessage(tabId, message, (response) => {
        if (chrome.runtime && chrome.runtime.lastError) {
          resolve({ ok: false, error: chrome.runtime.lastError.message });
          return;
        }
        resolve(response || { ok: false, error: 'Empty response' });
      });
    });
  }

  async function ensureContentScriptAndExtract() {
    const tab = await getActiveTab();
    if (!tab || !tab.id) {
      showStatus('未检测到可用浏览器标签页，可使用粘贴或“载入示例”模式。', false);
      return;
    }

    let res = await sendTabMessage(tab.id, { type: 'REDNOTE_EXTRACT_PAGE' });
    if (!res || !res.ok) {
      if (typeof chrome !== 'undefined' && chrome.scripting && chrome.scripting.executeScript) {
        try {
          await chrome.scripting.executeScript({
            target: { tabId: tab.id },
            files: ['src/rules/xhs_compliance.js', 'src/exporter/xhs_exporter.js', 'content.js']
          });
          res = await sendTabMessage(tab.id, { type: 'REDNOTE_EXTRACT_PAGE' });
        } catch (err) {
          showStatus(`无法读取当前标签页（${err && err.message ? err.message : '受限页面'}），请使用粘贴或示例模式。`, false);
          return;
        }
      }
    }

    if (res && res.ok && res.extracted) {
      els.noteTextInput.value = res.combinedText || res.extracted.note.content || '';
      renderExportSummary(res.extracted);
      runScan();
      showStatus(
        `已从当前页面提取：${res.extracted.note.title}（${res.extracted.comments.length} 条评论）`,
        true
      );
    } else {
      showStatus('当前页面未识别到笔记正文，请手动粘贴文案或点击“载入示例”。', false);
    }
  }

  async function applyRewriteToPageEditor() {
    const rewritten = els.rewriteOutput.value || '';
    if (!rewritten) {
      showStatus('请先生成合规改写文案。', false);
      return;
    }
    const tab = await getActiveTab();
    if (!tab || !tab.id) {
      showStatus('当前不在浏览器扩展上下文，无法回填页面编辑器。', false);
      return;
    }
    const res = await sendTabMessage(tab.id, {
      type: 'REDNOTE_APPLY_REWRITE',
      text: rewritten
    });
    if (res && res.ok) {
      showStatus('已将合规改写文案回填到小红书编辑框！', true);
    } else {
      showStatus((res && res.reason) || '未检测到创作编辑器输入框，可直接点击“复制”。', false);
    }
  }

  function exportCurrent(format) {
    const payload =
      state.currentPayload ||
      globalThis.XHSExporter.buildFromPlainText(els.noteTextInput.value || '');
    const scanResult = state.lastScan || runScan();
    const baseName = globalThis.XHSExporter.sanitizeFilename(payload.note && payload.note.title);

    if (format === 'csv') {
      const csv = globalThis.XHSExporter.toCSV(payload, scanResult);
      const info = globalThis.XHSExporter.triggerLocalDownload(
        `${baseName}.csv`,
        csv,
        'text/csv;charset=utf-8'
      );
      showStatus(`已本地导出 CSV（含 UTF-8 BOM）：${info.filename}（${info.bytes} B）`, true);
      return;
    }

    if (format === 'md') {
      const md = globalThis.XHSExporter.toMarkdown(payload, scanResult);
      const info = globalThis.XHSExporter.triggerLocalDownload(
        `${baseName}.md`,
        md,
        'text/markdown;charset=utf-8'
      );
      showStatus(`已本地导出 Markdown：${info.filename}（${info.bytes} B）`, true);
      return;
    }

    const json = globalThis.XHSExporter.toJSON(payload, scanResult);
    const info = globalThis.XHSExporter.triggerLocalDownload(
      `${baseName}.json`,
      json,
      'application/json;charset=utf-8'
    );
    showStatus(`已本地导出 JSON：${info.filename}（${info.bytes} B）`, true);
  }

  function bindEvents() {
    els.tabBtns.forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    document.getElementById('btnCapturePage').addEventListener('click', () => {
      clearStatus();
      ensureContentScriptAndExtract();
    });

    document.getElementById('btnRefreshExport').addEventListener('click', () => {
      clearStatus();
      ensureContentScriptAndExtract();
    });

    document.getElementById('btnLoadSample').addEventListener('click', () => {
      const clone = JSON.parse(JSON.stringify(SAMPLE_NOTE));
      els.noteTextInput.value = `${clone.note.title}\n\n${clone.note.content}`;
      renderExportSummary(clone);
      runScan();
      showStatus('已载入小红书合规检测与评论导出示例数据。', true);
    });

    document.getElementById('btnScanNow').addEventListener('click', () => {
      clearStatus();
      runScan();
    });

    els.noteTextInput.addEventListener('input', () => {
      state.currentPayload = null;
      runScan();
    });

    document.getElementById('btnApplyRewrite').addEventListener('click', () => {
      const rw = globalThis.XHSCompliance.rewriteText(els.noteTextInput.value || '', {
        customWords: state.customWords
      });
      els.rewriteOutput.value = rw.rewrittenText;
      showStatus(
        `已完成合规改写（替换 ${rw.appliedCount} 处，风险分 ${rw.beforeScore} -> ${rw.afterScore}）`,
        true
      );
    });

    document.getElementById('btnCopyRewrite').addEventListener('click', async () => {
      const text = els.rewriteOutput.value || '';
      if (!text) {
        showStatus('暂无可复制的改写文案。', false);
        return;
      }
      try {
        await navigator.clipboard.writeText(text);
        showStatus('已复制合规改写文案到剪贴板。', true);
      } catch (_err) {
        els.rewriteOutput.select();
        document.execCommand('copy');
        showStatus('已复制合规改写文案。', true);
      }
    });

    document.getElementById('btnFillEditor').addEventListener('click', () => {
      applyRewriteToPageEditor();
    });

    document.getElementById('btnExportCsv').addEventListener('click', () => exportCurrent('csv'));
    document.getElementById('btnExportMd').addEventListener('click', () => exportCurrent('md'));
    document.getElementById('btnExportJson').addEventListener('click', () => exportCurrent('json'));

    document.getElementById('btnSaveRules').addEventListener('click', async () => {
      state.customWords = els.customWordsInput.value || '';
      await saveCustomWords(state.customWords);
      runScan();
      showStatus('自定义词库已保存至本地存储并重新扫描。', true);
    });

    document.getElementById('btnResetRules').addEventListener('click', async () => {
      state.customWords = '';
      els.customWordsInput.value = '';
      await saveCustomWords('');
      runScan();
      showStatus('已清空自定义敏感词库。', true);
    });

    els.btnOpenCoffeeTop.addEventListener('click', openCoffeeModal);
    document.getElementById('btnOpenCoffeeFooter').addEventListener('click', openCoffeeModal);
    els.btnReopenCoffee.addEventListener('click', openCoffeeModal);
    document.getElementById('btnCloseCoffee').addEventListener('click', closeCoffeeModal);
    document.getElementById('btnCoffeeLater').addEventListener('click', closeCoffeeModal);
    els.coffeeModal.addEventListener('click', (event) => {
      if (event.target === els.coffeeModal) {
        closeCoffeeModal();
      }
    });
    document.getElementById('btnCoffeeSupported').addEventListener('click', async () => {
      await saveCoffeeSupported(true);
      renderCoffeeState(true);
      closeCoffeeModal();
      showStatus('已收到支持 · 感谢请作者喝咖啡 ☕', true);
    });
  }

  async function init() {
    const [customWords, coffeeSupported] = await Promise.all([
      loadCustomWords(),
      loadCoffeeSupported()
    ]);
    state.customWords = customWords;
    els.customWordsInput.value = state.customWords;
    renderCoffeeState(coffeeSupported);
    bindEvents();
    renderExportSummary(globalThis.XHSExporter.buildFromPlainText(''));
    runScan();
  }

  init();
})();
