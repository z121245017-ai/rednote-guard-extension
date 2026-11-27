import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(import.meta.dirname, '..');

const Compliance = require(path.join(ROOT, 'src/rules/xhs_compliance.js'));
const Exporter = require(path.join(ROOT, 'src/exporter/xhs_exporter.js'));

test('detects Advertising Law extreme claims and avoids common false positives', () => {
  const risky = '这是全网最低价！销量冠军，绝对是第一名，唯一选择，100%好评，最好用！';
  const res = Compliance.scanText(risky);

  assert.ok(res.score > 0 && res.score <= 100, `score out of range: ${res.score}`);
  assert.ok(res.categories.advertising_extreme.count >= 5);
  const terms = res.categories.advertising_extreme.matches.map((m) => m.matchedText);
  assert.ok(terms.some((t) => t.includes('全网最低')));
  assert.ok(terms.some((t) => t.includes('唯一')));
  assert.ok(terms.some((t) => t.includes('绝对')));
  assert.ok(terms.some((t) => t.includes('100%')));
  assert.ok(terms.some((t) => t.includes('第一')));
  assert.ok(terms.some((t) => t.includes('最好')));

  const safe = '收到新品后我第一时间试用了，整体体验感比较温和，分享给大家参考。';
  const safeRes = Compliance.scanText(safe);
  assert.equal(safeRes.score, 0);
  assert.equal(safeRes.totalMatches, 0);
  assert.equal(safeRes.riskLevel, 'safe');
});

test('detects medical/cosmetic efficacy overclaims and off-platform diversion risks', () => {
  const text = '这款精华能根治痘痘、药效级美白祛斑、三天见效！想要教程请私信领，或者加V/vx进微信群扫码进群。';
  const res = Compliance.scanText(text);

  assert.equal(res.score, 100);
  assert.equal(res.riskLevel, 'high');
  assert.ok(res.categories.medical_efficacy.count >= 4);
  assert.ok(res.categories.traffic_diversion.count >= 4);

  const rw = Compliance.rewriteText(text);
  assert.ok(rw.appliedCount >= 8);
  assert.ok(!rw.rewrittenText.includes('根治'));
  assert.ok(!rw.rewrittenText.includes('美白祛斑'));
  assert.ok(!rw.rewrittenText.includes('三天见效'));
  assert.ok(!rw.rewrittenText.includes('扫码进群'));
  assert.equal(rw.afterScore, 0, `expected rewritten text score 0, got ${rw.afterScore}: ${rw.rewrittenText}`);
});

test('supports user-customizable wordlists with custom replacements', () => {
  const text = '这件是平替天花板，内部价入手超划算';
  const res = Compliance.scanText(text, {
    customWords: '平替=>高性价比替代\n内部价=>限时福利价'
  });

  assert.equal(res.categories.custom.count, 2);
  assert.equal(res.categories.advertising_extreme.count, 1);
  assert.ok(res.rewrittenText.includes('高性价比替代'));
  assert.ok(res.rewrittenText.includes('限时福利价'));
  assert.ok(!res.rewrittenText.includes('天花板'));
});

test('exports CSV with UTF-8 BOM and strict RFC 4180 escaping', () => {
  const payload = {
    schemaVersion: '1.0.0',
    exportedAt: '2026-11-27T00:00:00.000Z',
    source: 'note_detail',
    url: 'https://www.xiaohongshu.com/explore/123',
    note: {
      title: '测试笔记, "引号" 与换行',
      author: '作者A',
      publishTime: '2026-11-27',
      content: '第一行内容\n第二行带,逗号和"双引号"',
      tags: ['标签1', '标签2'],
      likes: '99',
      collects: '50'
    },
    comments: [
      {
        index: 1,
        author: '评论者,甲',
        content: '说得对 "赞"',
        time: '刚刚',
        likes: '3',
        replyTo: ''
      }
    ]
  };

  const scan = Compliance.scanText(payload.note.content);
  const csv = Exporter.toCSV(payload, scan);

  assert.ok(csv.startsWith('\uFEFF'), 'CSV must start with UTF-8 BOM');
  assert.ok(csv.includes('"测试笔记, ""引号"" 与换行"'));
  assert.ok(csv.includes('"第一行内容\n第二行带,逗号和""双引号"""'));
  assert.ok(csv.includes('"评论者,甲"'));
  assert.ok(csv.includes('"说得对 ""赞"""'));
});

test('exports Obsidian/Notion Markdown and structured JSON', () => {
  const payload = Exporter.buildFromPlainText('春季防晒功课\n轻薄不搓泥 #防晒 #护肤', {
    title: '春季防晒功课',
    author: '测试博主',
    comments: [{ index: 1, author: '路人乙', content: '油皮可以用吗？', time: '1小时前', likes: '5', replyTo: '' }]
  });
  const scan = Compliance.scanText(payload.note.content);

  const md = Exporter.toMarkdown(payload, scan);
  assert.ok(md.startsWith('---\n'));
  assert.ok(md.includes('title: "春季防晒功课"'));
  assert.ok(md.includes('## 笔记正文'));
  assert.ok(md.includes('## 评论区导出 (1)'));
  assert.ok(md.includes('**路人乙**'));

  const jsonStr = Exporter.toJSON(payload, scan);
  const parsed = JSON.parse(jsonStr);
  assert.equal(parsed.note.title, '春季防晒功课');
  assert.equal(parsed.comments.length, 1);
  assert.equal(parsed.compliance.score, 0);
});

test('static security audit: Manifest V3 minimal permissions and zero outbound network calls', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.json'), 'utf8'));
  assert.equal(manifest.manifest_version, 3);
  assert.equal(manifest.version, '1.1.0');
  assert.ok(manifest.name.length <= 75, `manifest.name exceeds 75 chars: ${manifest.name.length}`);
  assert.ok(fs.existsSync(path.join(ROOT, 'assets', 'wechat-coffee-light.png')), 'Local coffee QR asset missing');
  assert.ok(!manifest.permissions.includes('cookies'));
  assert.ok(!manifest.permissions.includes('<all_urls>'));
  assert.ok(!manifest.host_permissions || !manifest.host_permissions.includes('<all_urls>'));
  assert.ok(
    manifest.content_security_policy?.extension_pages?.includes("connect-src 'none'"),
    'Manifest CSP must enforce connect-src none'
  );

  const runtimeJsFiles = [
    'popup.js',
    'content.js',
    'src/rules/xhs_compliance.js',
    'src/exporter/xhs_exporter.js'
  ];

  const forbiddenPatterns = [
    /\bfetch\s*\(/,
    /\bXMLHttpRequest\b/,
    /\bWebSocket\b/,
    /navigator\.sendBeacon/,
    /\beval\s*\(/,
    /\bnew\s+Function\s*\(/
  ];

  for (const rel of runtimeJsFiles) {
    const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    for (const pat of forbiddenPatterns) {
      assert.equal(pat.test(src), false, `Forbidden pattern ${pat} found in ${rel}`);
    }
  }

  const popupHtml = fs.readFileSync(path.join(ROOT, 'popup.html'), 'utf8');
  assert.equal(/<script\b(?![^>]*\bsrc=)/i.test(popupHtml), false, 'popup.html must not contain inline scripts');
  assert.equal(/https?:\/\//i.test(popupHtml), false, 'popup.html must not reference external URLs');
});
