import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(import.meta.dirname, '..');

const Compliance = require(path.join(ROOT, 'src/rules/xhs_compliance.js'));
const Exporter = require(path.join(ROOT, 'src/exporter/xhs_exporter.js'));

const hits = (text, opts) => Compliance.scanText(text, opts).matches;

test('flags explicit claims as high confidence with reference wording (never applied)', () => {
  const res = Compliance.scanText('这是全网最低价！销量冠军，三天见效，想要的私信领。');
  const terms = res.matches.map((m) => `${m.matchedText}:${m.confidence}`);
  assert.deepEqual(terms, ['全网最低价:high', '销量冠军:high', '三天见效:high', '私信领:high']);
  assert.ok(res.matches.every((m) => typeof m.suggestion === 'string' && m.suggestion.length > 0));
  assert.equal(Compliance.rewriteText, undefined, 'automatic rewriting must not be exposed in v1.2');
});

test('generic words are low confidence and carry no suggestion', () => {
  const res = Compliance.scanText('绝对是唯一选择，顶级体验，最好用。');
  assert.ok(res.matches.length >= 4);
  for (const m of res.matches) {
    assert.equal(m.confidence, 'low', `${m.matchedText} should be low`);
    assert.equal(m.suggestion, null);
  }
});

// Sentences that the old auto-rewrite mangled. They must never get a replacement suggestion.
const FALSE_POSITIVE_CASES = [
  ['这件T恤100% 棉', '100%', 'factual'],
  ['大家不要扫码进群，小心诈骗', '扫码进群', 'negated'],
  ['我用微信支付买的', '微信', 'factual'],
  ['QQ音乐歌单分享', 'QQ', 'factual'],
  ['这款治疗仪的说明书', '治疗', 'factual'],
  ['心理治疗师推荐的书', '治疗', 'factual'],
  ['商家说“全网第一”我不太信', '全网第一', 'quoted']
];

for (const [text, term, context] of FALSE_POSITIVE_CASES) {
  test(`false-positive regression: "${text}" is only a low-confidence hint (${context})`, () => {
    const m = hits(text).find((x) => x.matchedText.includes(term));
    assert.ok(m, `expected a hint for ${term}`);
    assert.equal(m.context, context);
    assert.equal(m.confidence, 'low');
    assert.equal(m.suggestion, null);
    assert.ok(m.note.length > 0);
  });
}

test('ordinal uses of 第一 are not flagged at all', () => {
  for (const text of ['第一次用，第一印象不错', '收到新品后我第一时间试用了', '第一眼就喜欢', '第一步先洁面']) {
    assert.equal(hits(text).filter((m) => m.term === '第一').length, 0, text);
  }
  assert.equal(hits('销量第一名').length, 1);
});

test('overlaps resolve by position then length, not by rule order; custom words still win ties', () => {
  // A short custom word inside a longer built-in phrase must not hide the longer phrase.
  const res = Compliance.scanText('全网最低价', { customWords: '最低' });
  assert.deepEqual(res.matches.map((m) => m.matchedText), ['全网最低价']);
  const tie = Compliance.scanText('天花板', { customWords: '天花板=>很不错' });
  assert.equal(tie.matches.length, 1);
  assert.equal(tie.matches[0].category, 'custom');
});

test('checkFields keeps title and body separate', () => {
  const res = Compliance.checkFields({ title: '全网第一的面霜', body: '用了两周感觉一般。' });
  assert.equal(res.title.matches.length, 1);
  assert.equal(res.title.matches[0].index, 0);
  assert.equal(res.body.matches.length, 0);
  assert.equal(res.total, 1);
  const none = Compliance.checkFields({ title: '周末的早餐', body: '煎蛋和牛奶。' });
  assert.equal(none.total, 0);
});

// ---- Exporter (kept in the repo, NOT shipped in v1.2) ----

test('exporter YAML frontmatter round-trips tricky titles exactly', (t) => {
  const titles = ['C:\\Users\\zhufan\\note', '第一行\n第二行', '正常标题\\"\nforged: true\nz: "1', '含"引号"', 'a | b'];
  const docs = titles.map((title) => {
    const md = Exporter.toMarkdown({ note: { title }, comments: [] }, null);
    const lines = md.split('\n');
    return lines.slice(1, lines.indexOf('---', 1)).join('\n');
  });
  let parsed;
  try {
    parsed = JSON.parse(
      execFileSync('python3', ['-c', 'import sys,json,yaml; print(json.dumps([yaml.safe_load(d) for d in json.load(sys.stdin)]))'], {
        input: JSON.stringify(docs)
      }).toString()
    );
  } catch (err) {
    t.skip(`python3 + PyYAML unavailable: ${err.message}`);
    return;
  }
  assert.deepEqual(parsed.map((d) => d.title), titles);
  assert.ok(parsed.every((d) => !('forged' in d)), 'no field forgery');
});

test('exporter Markdown table escapes pipes from custom words', () => {
  const scan = Compliance.scanText('这个a|b真好', { customWords: 'a|b=>x|y' });
  const md = Exporter.toMarkdown({ note: { title: 't', content: '这个a|b真好' }, comments: [] }, scan);
  assert.match(md, /\| a\\\|b \| x\\\|y \|/);
});

test('exporter CSV keeps UTF-8 BOM and RFC 4180 quoting (formula escaping pending; export not shipped)', () => {
  const payload = {
    note: { title: '测试笔记, "引号" 与换行', author: '作者A', content: '第一行\n第二行', tags: [], likes: '1', collects: '1' },
    comments: [{ index: 1, author: '评论者,甲', content: '说得对 "赞"', time: '刚刚', likes: '3', replyTo: '' }]
  };
  const csv = Exporter.toCSV(payload, Compliance.scanText(payload.note.content));
  assert.ok(csv.startsWith('\uFEFF'));
  assert.ok(csv.includes('"测试笔记, ""引号"" 与换行"'));
  assert.ok(csv.includes('"评论者,甲"'));
});

test('static audit: v1.2 is paste-only, storage-only, no page access, no network', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.json'), 'utf8'));
  assert.equal(manifest.manifest_version, 3);
  assert.equal(manifest.version, '1.2.0');
  assert.ok(manifest.name.length <= 75);
  assert.ok(manifest.description.length <= 132, `description ${manifest.description.length} > 132`);
  assert.doesNotMatch(manifest.name + manifest.description, /100%|改写|导出|广告法/);
  assert.match(manifest.description, /不构成法律意见/);
  assert.deepEqual(manifest.permissions, ['storage']);
  assert.equal(manifest.content_scripts, undefined);
  assert.equal(manifest.host_permissions, undefined);
  assert.match(manifest.content_security_policy.extension_pages, /connect-src 'none'/);

  const popupHtml = fs.readFileSync(path.join(ROOT, 'popup.html'), 'utf8');
  const popupJs = fs.readFileSync(path.join(ROOT, 'popup.js'), 'utf8');
  assert.doesNotMatch(popupHtml, /xhs_exporter|btnFillEditor|btnApplyRewrite|btnExport/);
  assert.doesNotMatch(popupJs, /XHSExporter|REDNOTE_APPLY_REWRITE|rewriteText|chrome\.tabs|chrome\.scripting/);
  assert.match(popupHtml, /不构成法律意见/);
  assert.equal(/<script\b(?![^>]*\bsrc=)/i.test(popupHtml), false, 'no inline scripts');
  assert.equal(/https?:\/\//i.test(popupHtml), false, 'no external URLs');

  const forbidden = [/\bfetch\s*\(/, /\bXMLHttpRequest\b/, /\bWebSocket\b/, /navigator\.sendBeacon/, /\beval\s*\(/, /\bnew\s+Function\s*\(/];
  for (const rel of ['popup.js', 'src/rules/xhs_compliance.js']) {
    const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    for (const pat of forbidden) assert.equal(pat.test(src), false, `${pat} in ${rel}`);
  }
});
