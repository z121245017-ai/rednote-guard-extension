(function () {
  'use strict';

  if (globalThis.__REDNOTE_GUARD_CONTENT_LOADED__) {
    return;
  }
  globalThis.__REDNOTE_GUARD_CONTENT_LOADED__ = true;

  function findCreatorEditorTarget() {
    return document.querySelector(
      '#post-textarea, [data-testid="creator-editor"], .ql-editor, [contenteditable="true"].c-input_inner, textarea[placeholder*="正文"], #creator-content'
    );
  }

  function applyTextToCreatorEditor(newText) {
    const target = findCreatorEditorTarget();
    if (!target) {
      return { ok: false, reason: '未在当前页面检测到小红书发布编辑器正文框' };
    }

    if (typeof target.value === 'string' && (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT')) {
      target.focus();
      target.value = newText;
      target.dispatchEvent(new Event('input', { bubbles: true }));
      target.dispatchEvent(new Event('change', { bubbles: true }));
      return { ok: true, mode: 'value' };
    }

    target.focus();
    target.innerText = newText;
    target.dispatchEvent(new Event('input', { bubbles: true }));
    return { ok: true, mode: 'contenteditable' };
  }

  function collectPageData() {
    if (!globalThis.XHSExporter) {
      return { ok: false, error: 'XHSExporter not initialized' };
    }
    const extracted = globalThis.XHSExporter.extractFromDocument(document, {
      url: window.location.href
    });
    const combinedText = [extracted.note.title, extracted.note.content].filter(Boolean).join('\n\n');
    return {
      ok: true,
      extracted,
      combinedText,
      hasCreatorEditor: Boolean(findCreatorEditorTarget())
    };
  }

  if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.onMessage) {
    chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
      if (!message || !message.type) return;

      if (message.type === 'REDNOTE_PING') {
        sendResponse({ ok: true });
        return;
      }

      if (message.type === 'REDNOTE_EXTRACT_PAGE') {
        sendResponse(collectPageData());
        return;
      }

      if (message.type === 'REDNOTE_APPLY_REWRITE') {
        sendResponse(applyTextToCreatorEditor(message.text || ''));
        return;
      }
    });
  }
})();
