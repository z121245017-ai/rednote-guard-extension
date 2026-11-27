(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.XHSExporter = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const UTF8_BOM = '\uFEFF';

  function cleanText(value) {
    return String(value || '')
      .replace(/\u00a0/g, ' ')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  function pickFirstText(doc, selectors) {
    for (const sel of selectors) {
      const el = doc.querySelector(sel);
      if (el) {
        const val = typeof el.value === 'string' && el.tagName !== 'DIV' ? el.value : el.textContent;
        const cleaned = cleanText(val);
        if (cleaned) return cleaned;
      }
    }
    return '';
  }

  function extractTags(doc, bodyText) {
    const tagSet = new Set();
    const tagNodes = doc.querySelectorAll('a.tag, .topic-tag, [data-testid="xhs-tag"], .tag-item, #hash-tag');
    tagNodes.forEach((node) => {
      const t = cleanText(node.textContent).replace(/^#/, '');
      if (t) tagSet.add(t);
    });

    const matches = String(bodyText || '').match(/#([^\s#\[\]]{1,30})/g) || [];
    for (const m of matches) {
      const t = m.slice(1).trim();
      if (t) tagSet.add(t);
    }
    return Array.from(tagSet);
  }

  /**
   * Parse Xiaohongshu note / creator-editor / comments from a Document-like object.
   * Works with live browser `document` as well as test DOM objects.
   */
  function extractFromDocument(doc, options) {
    const opts = options || {};
    const url = opts.url || (doc.location ? doc.location.href : '') || '';

    // Detect creator editor fields first
    const editorTitleInput = doc.querySelector(
      'input.d-text, input[placeholder*="填写标题"], input[data-testid="creator-title"], #creator-title'
    );
    const editorBodyEl = doc.querySelector(
      '#post-textarea, [data-testid="creator-editor"], .ql-editor, [contenteditable="true"].c-input_inner, textarea[placeholder*="正文"], #creator-content'
    );

    const isCreatorEditor = Boolean(editorTitleInput || editorBodyEl);

    const title = isCreatorEditor && editorTitleInput
      ? cleanText(editorTitleInput.value || editorTitleInput.textContent)
      : pickFirstText(doc, [
          '#detail-title',
          '.note-content .title',
          'h1.title',
          '[data-testid="note-title"]',
          'h1'
        ]) || cleanText(doc.title || '未命名小红书笔记');

    const content = isCreatorEditor && editorBodyEl
      ? cleanText(typeof editorBodyEl.value === 'string' ? editorBodyEl.value : editorBodyEl.innerText || editorBodyEl.textContent)
      : pickFirstText(doc, [
          '#detail-desc .note-text',
          '#detail-desc',
          '.note-content .desc',
          '[data-testid="note-content"]',
          'article .content'
        ]);

    const author = pickFirstText(doc, [
      '.author-container .username',
      '.author-wrapper .name',
      '[data-testid="note-author"]',
      '.creator-name',
      '.user-nickname'
    ]) || '本地创作者';

    const publishTime = pickFirstText(doc, [
      '.bottom-container .date',
      '.note-content .date',
      '[data-testid="note-date"]',
      'time'
    ]);

    const likes = pickFirstText(doc, [
      '.engage-bar .like-wrapper .count',
      '[data-testid="note-likes"]',
      '.like-count'
    ]) || '0';

    const collects = pickFirstText(doc, [
      '.engage-bar .collect-wrapper .count',
      '[data-testid="note-collects"]',
      '.collect-count'
    ]) || '0';

    const comments = [];
    const commentEls = doc.querySelectorAll(
      '.comments-container .comment-item, .list-container .comment-item, [data-testid="comment-item"], .comment-card'
    );

    commentEls.forEach((item, index) => {
      const cAuthor = item.querySelector('.author-wrapper .name, .user-name, [data-testid="comment-author"]');
      const cText = item.querySelector('.content, .note-text, [data-testid="comment-content"]');
      const cTime = item.querySelector('.info .date, .time, [data-testid="comment-time"]');
      const cLikes = item.querySelector('.like .count, [data-testid="comment-likes"]');
      const cReplyTo = item.querySelector('.reply-target, [data-testid="comment-reply-to"]');

      const contentVal = cleanText(cText ? cText.textContent : '');
      if (!contentVal) return;

      comments.push({
        index: index + 1,
        author: cleanText(cAuthor ? cAuthor.textContent : '') || `用户${index + 1}`,
        content: contentVal,
        time: cleanText(cTime ? cTime.textContent : ''),
        likes: cleanText(cLikes ? cLikes.textContent : '') || '0',
        replyTo: cleanText(cReplyTo ? cReplyTo.textContent : '')
      });
    });

    const tags = extractTags(doc, content);

    return {
      schemaVersion: '1.0.0',
      exportedAt: new Date().toISOString(),
      source: isCreatorEditor ? 'creator_editor' : 'note_detail',
      url,
      note: {
        title,
        author,
        publishTime,
        content,
        tags,
        likes,
        collects,
        commentCount: comments.length
      },
      comments
    };
  }

  /**
   * Build structured note payload from pasted manual text in fallback mode.
   */
  function buildFromPlainText(rawText, meta) {
    const info = meta || {};
    const text = cleanText(rawText);
    const lines = text ? text.split('\n') : [];
    const inferredTitle = info.title || (lines[0] ? lines[0].slice(0, 40) : '手动粘贴笔记');
    const tags = Array.from(new Set((text.match(/#([^\s#\[\]]{1,30})/g) || []).map((t) => t.slice(1))));

    return {
      schemaVersion: '1.0.0',
      exportedAt: new Date().toISOString(),
      source: 'manual_paste',
      url: info.url || '',
      note: {
        title: inferredTitle,
        author: info.author || '手动导入',
        publishTime: info.publishTime || '',
        content: text,
        tags,
        likes: info.likes || '0',
        collects: info.collects || '0',
        commentCount: Array.isArray(info.comments) ? info.comments.length : 0
      },
      comments: Array.isArray(info.comments) ? info.comments : []
    };
  }

  function escapeCsvCell(value) {
    const str = String(value === null || value === undefined ? '' : value);
    if (/[",\r\n]/.test(str)) {
      return '"' + str.replace(/"/g, '""') + '"';
    }
    return str;
  }

  /**
   * Export note and comments to Excel-safe UTF-8 BOM CSV.
   */
  function toCSV(payload, complianceResult) {
    const data = payload || { note: {}, comments: [] };
    const note = data.note || {};
    const comments = Array.isArray(data.comments) ? data.comments : [];
    const comp = complianceResult || { score: '', totalMatches: '', matches: [] };

    const headers = [
      'record_type',
      'note_title',
      'author',
      'content',
      'tags',
      'likes',
      'collects',
      'time',
      'reply_to',
      'risk_score',
      'risk_terms',
      'source_url'
    ];

    const riskTerms = Array.isArray(comp.matches)
      ? Array.from(new Set(comp.matches.map((m) => m.term))).join(' | ')
      : '';

    const rows = [
      [
        'note',
        note.title || '',
        note.author || '',
        note.content || '',
        Array.isArray(note.tags) ? note.tags.join(', ') : '',
        note.likes || '0',
        note.collects || '0',
        note.publishTime || '',
        '',
        comp.score !== undefined && comp.score !== '' ? String(comp.score) : '',
        riskTerms,
        data.url || ''
      ]
    ];

    for (const c of comments) {
      rows.push([
        'comment',
        note.title || '',
        c.author || '',
        c.content || '',
        '',
        c.likes || '0',
        '',
        c.time || '',
        c.replyTo || '',
        '',
        '',
        data.url || ''
      ]);
    }

    const csvLines = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(','));
    return UTF8_BOM + csvLines.join('\r\n') + '\r\n';
  }

  /**
   * Export note and comments to Obsidian / Notion ready Markdown with YAML frontmatter.
   */
  function toMarkdown(payload, complianceResult) {
    const data = payload || { note: {}, comments: [] };
    const note = data.note || {};
    const comments = Array.isArray(data.comments) ? data.comments : [];
    const tags = Array.isArray(note.tags) ? note.tags : [];
    const comp = complianceResult || null;

    // JSON strings are valid YAML double-quoted scalars and round-trip exactly (paths, newlines, quotes).
    const yamlEscape = (s) => JSON.stringify(String(s || '')).replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

    const lines = [
      '---',
      `title: ${yamlEscape(note.title || '未命名笔记')}`,
      `author: ${yamlEscape(note.author || '')}`,
      `source: ${yamlEscape(data.source || 'xiaohongshu')}`,
      `url: ${yamlEscape(data.url || '')}`,
      `exported_at: ${yamlEscape(data.exportedAt || new Date().toISOString())}`,
      `likes: ${yamlEscape(note.likes || '0')}`,
      `collects: ${yamlEscape(note.collects || '0')}`,
      tags.length ? `tags:\n${tags.map((t) => `  - ${yamlEscape(t)}`).join('\n')}` : 'tags: []',
      comp ? `risk_score: ${comp.score}` : 'risk_score: null',
      '---',
      '',
      `# ${note.title || '未命名小红书笔记'}`,
      '',
      `- **作者**: ${note.author || '未知'}${note.publishTime ? `  |  **时间**: ${note.publishTime}` : ''}`,
      `- **互动**: 点赞 ${note.likes || '0'} · 收藏 ${note.collects || '0'} · 评论 ${comments.length}`,
      tags.length ? `- **标签**: ${tags.map((t) => `#${t}`).join(' ')}` : '',
      '',
      '## 笔记正文',
      '',
      note.content || '_（正文为空）_',
      ''
    ].filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''));

    if (comp) {
      lines.push('');
      lines.push('## 合规扫描摘要');
      lines.push('');
      lines.push(`- **风险评分**: ${comp.score}/100（${comp.riskLabel || ''}）`);
      lines.push(`- **命中条数**: ${comp.totalMatches}`);
      if (comp.matches && comp.matches.length) {
        lines.push('');
        lines.push('| 类别 | 命中词 | 建议替换 |');
        lines.push('| --- | --- | --- |');
        for (const m of comp.matches) {
          const cell = (v) => String(v == null ? '' : v).replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
          lines.push(`| ${cell(m.category)} | ${cell(m.matchedText)} | ${cell(m.suggestion)} |`);
        }
      }
    }

    lines.push('');
    lines.push(`## 评论区导出 (${comments.length})`);
    lines.push('');

    if (comments.length === 0) {
      lines.push('_暂无提取到的评论_');
    } else {
      for (const c of comments) {
        const replyPart = c.replyTo ? ` 回复 @${c.replyTo}` : '';
        const metaPart = [c.time, c.likes ? `👍 ${c.likes}` : ''].filter(Boolean).join(' · ');
        lines.push(`- **${c.author}**${replyPart}${metaPart ? ` (${metaPart})` : ''}: ${c.content}`);
      }
    }

    return lines.join('\n') + '\n';
  }

  function toJSON(payload, complianceResult) {
    const data = Object.assign({}, payload || {});
    if (complianceResult) {
      data.compliance = {
        score: complianceResult.score,
        riskLevel: complianceResult.riskLevel,
        riskLabel: complianceResult.riskLabel,
        totalMatches: complianceResult.totalMatches,
        matches: complianceResult.matches,
        rewrittenText: complianceResult.rewrittenText
      };
    }
    return JSON.stringify(data, null, 2) + '\n';
  }

  function sanitizeFilename(name) {
    return String(name || 'rednote-export')
      .replace(/[\\/:*?"<>|\s]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 60) || 'rednote-export';
  }

  /**
   * Purely client-side Blob download (zero external requests).
   */
  function triggerLocalDownload(filename, content, mimeType) {
    if (typeof document === 'undefined' || typeof Blob === 'undefined') {
      throw new Error('triggerLocalDownload requires a browser DOM environment');
    }
    const blob = new Blob([content], { type: mimeType || 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 250);
    return { filename, bytes: blob.size };
  }

  return {
    UTF8_BOM,
    extractFromDocument,
    buildFromPlainText,
    escapeCsvCell,
    toCSV,
    toMarkdown,
    toJSON,
    sanitizeFilename,
    triggerLocalDownload
  };
});
