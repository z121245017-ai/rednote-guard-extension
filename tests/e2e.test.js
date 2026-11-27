import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const ROOT = path.resolve(import.meta.dirname, '..');
const ZIP_PATH = path.join(ROOT, 'dist/rednote-guard-exporter-v1.1.0.zip');

const NOTE_FIXTURE_HTML = `<!DOCTYPE html>
<html lang="zh-CN">
<head><meta charset="utf-8"><title>小红书笔记详情 Fixture</title></head>
<body>
  <div class="author-container"><span class="username">美妆实测君</span></div>
  <h1 id="detail-title">实测对比：最温和的提亮精华分享</h1>
  <div id="detail-desc">
    <span class="note-text">姐妹们注意避雷：别信那些宣称全网最低、100%根治、三天见效、私信领加V的营销话术！正常护肤需要坚持。#成分党 #护肤笔记</span>
    <a class="tag">#成分党</a>
    <a class="tag">#护肤笔记</a>
  </div>
  <div class="bottom-container"><span class="date">2026-11-27 09:30</span></div>
  <div class="engage-bar">
    <span class="like-wrapper"><span class="count">520</span></span>
    <span class="collect-wrapper"><span class="count">318</span></span>
  </div>
  <div class="comments-container">
    <div class="comment-item">
      <div class="author-wrapper"><span class="name">早八打工人</span></div>
      <div class="content">说得太真实了，差点被“三天见效”智商税坑了</div>
      <div class="info"><span class="date">1小时前</span></div>
      <div class="like"><span class="count">42</span></div>
    </div>
    <div class="comment-item">
      <div class="author-wrapper"><span class="name">敏感肌自救</span></div>
      <div class="content">感谢避坑，收藏慢慢看！</div>
      <div class="reply-target">早八打工人</div>
      <div class="info"><span class="date">20分钟前</span></div>
      <div class="like"><span class="count">11</span></div>
    </div>
  </div>
</body>
</html>`;

const CREATOR_FIXTURE_HTML = `<!DOCTYPE html>
<html lang="zh-CN">
<head><meta charset="utf-8"><title>小红书创作服务平台 Fixture</title></head>
<body>
  <input data-testid="creator-title" value="全网第一推荐！绝对好用的通勤包" />
  <textarea id="post-textarea">这只包全网最低，绝对是唯一值得买的天花板！想看更多可以私信领或扫码进群。</textarea>
</body>
</html>`;

function startLocalServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const reqPath = (req.url || '/').split('?')[0];
      if (reqPath === '/fixture/note.html') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(NOTE_FIXTURE_HTML);
        return;
      }
      if (reqPath === '/fixture/creator.html') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(CREATOR_FIXTURE_HTML);
        return;
      }
      if (reqPath === '/docs/' || reqPath === '/docs/index.html') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(fs.readFileSync(path.join(ROOT, 'docs/index.html')));
        return;
      }
      if (reqPath === '/docs/privacy.html') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(fs.readFileSync(path.join(ROOT, 'docs/privacy.html')));
        return;
      }
      if (reqPath === '/docs/assets/wechat-coffee-light.png') {
        res.writeHead(200, { 'Content-Type': 'image/png' });
        res.end(fs.readFileSync(path.join(ROOT, 'docs/assets/wechat-coffee-light.png')));
        return;
      }
      res.writeHead(404);
      res.end('Not Found');
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

async function main() {
  assert.ok(fs.existsSync(ZIP_PATH), `Missing zip package: ${ZIP_PATH}`);

  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'rednote-e2e-'));
  const extDir = path.join(tmpRoot, 'ext');
  const userDataDir = path.join(tmpRoot, 'profile');
  const downloadDir = path.join(tmpRoot, 'downloads');
  fs.mkdirSync(extDir, { recursive: true });
  fs.mkdirSync(userDataDir, { recursive: true });
  fs.mkdirSync(downloadDir, { recursive: true });

  // Clean unzip verification
  execFileSync('unzip', ['-q', ZIP_PATH, '-d', extDir]);
  assert.ok(fs.existsSync(path.join(extDir, 'manifest.json')), 'manifest.json missing after unzip');

  const { server, baseUrl } = await startLocalServer();
  let context;

  try {
    context = await chromium.launchPersistentContext(userDataDir, {
      channel: 'chromium',
      headless: true,
      acceptDownloads: true,
      downloadsPath: downloadDir,
      args: [
        `--disable-extensions-except=${extDir}`,
        `--load-extension=${extDir}`
      ]
    });

    // Discover loaded extension ID from chrome://extensions Shadow DOM, CDP targets, or Preferences
    let extId = null;
    const extPage = await context.newPage();
    await extPage.goto('chrome://extensions/', { waitUntil: 'domcontentloaded' });
    await extPage.waitForTimeout(300);
    extId = await extPage.evaluate(() => {
      const mgr = document.querySelector('extensions-manager');
      const list = mgr && mgr.shadowRoot && mgr.shadowRoot.querySelector('extensions-item-list');
      const items = list && list.shadowRoot ? Array.from(list.shadowRoot.querySelectorAll('extensions-item')) : [];
      return items[0] ? items[0].getAttribute('id') : null;
    });
    await extPage.close();

    if (!extId) {
      const cdp = await context.newCDPSession(context.pages()[0] || await context.newPage());
      const targetsRes = await cdp.send('Target.getTargets');
      for (const t of targetsRes.targetInfos || []) {
        const m = (t.url || '').match(/^chrome-extension:\/\/([a-p]{32})\//);
        if (m) {
          extId = m[1];
          break;
        }
      }
    }

    assert.ok(extId, 'Failed to resolve loaded extension ID in Headless Chrome');
    console.log(`Loaded extension ID from unzipped package: ${extId}`);

    // Route Xiaohongshu URLs locally in-memory so Manifest V3 content_scripts activate with zero external traffic
    const mockedXhsUrls = new Set([
      'https://www.xiaohongshu.com/explore/fixture-note',
      'https://creator.xiaohongshu.com/publish/fixture-creator'
    ]);

    await context.route('https://www.xiaohongshu.com/explore/fixture-note', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'text/html; charset=utf-8',
        body: NOTE_FIXTURE_HTML
      });
    });

    await context.route('https://creator.xiaohongshu.com/publish/fixture-creator', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'text/html; charset=utf-8',
        body: CREATOR_FIXTURE_HTML
      });
    });

    // Track external requests globally
    const externalRequests = [];
    context.on('request', (req) => {
      const u = req.url();
      if (
        !mockedXhsUrls.has(u) &&
        !u.startsWith(baseUrl) &&
        !u.startsWith(`chrome-extension://${extId}`) &&
        !u.startsWith('data:') &&
        !u.startsWith('blob:') &&
        !u.startsWith('about:') &&
        !u.startsWith('chrome://')
      ) {
        externalRequests.push(u);
      }
    });

    // 1. Verify Note Detail + Comment Extraction + CSV/MD/JSON Blob Exports
    const notePage = await context.newPage();
    await notePage.goto('https://www.xiaohongshu.com/explore/fixture-note', { waitUntil: 'domcontentloaded' });
    await notePage.bringToFront();

    const popupPage = await context.newPage();
    const popupErrors = [];
    popupPage.on('console', (msg) => {
      if (msg.type() === 'error') popupErrors.push(msg.text());
    });
    popupPage.on('pageerror', (err) => popupErrors.push(err.message));

    await popupPage.goto(`chrome-extension://${extId}/popup.html`, { waitUntil: 'domcontentloaded' });
    await popupPage.waitForTimeout(200);

    // Ensure notePage is active tab when clicking Capture Page
    await notePage.bringToFront();
    await popupPage.evaluate(async () => {
      document.getElementById('btnCapturePage').click();
    });
    await popupPage.waitForTimeout(600);

    const extractedTitle = await popupPage.textContent('#expTitle');
    const extractedCount = await popupPage.textContent('#expCommentCount');
    const scoreText = await popupPage.textContent('#scoreValue');
    assert.ok(extractedTitle.includes('最温和的提亮精华分享'), `Unexpected title: ${extractedTitle}`);
    assert.equal(extractedCount.trim(), '2 条');
    assert.ok(Number(scoreText) > 0, `Expected positive risk score, got ${scoreText}`);

    // Switch to Local Export tab and verify CSV/MD/JSON downloads
    await popupPage.click('button[data-tab="export"]');

    const [csvDl] = await Promise.all([
      popupPage.waitForEvent('download'),
      popupPage.click('#btnExportCsv')
    ]);
    const csvPath = path.join(downloadDir, csvDl.suggestedFilename());
    await csvDl.saveAs(csvPath);
    const csvBytes = fs.readFileSync(csvPath);
    assert.equal(csvBytes[0], 0xef);
    assert.equal(csvBytes[1], 0xbb);
    assert.equal(csvBytes[2], 0xbf);
    const csvContent = csvBytes.toString('utf8');
    assert.ok(csvContent.includes('早八打工人'));
    assert.ok(csvContent.includes('敏感肌自救'));

    const [mdDl] = await Promise.all([
      popupPage.waitForEvent('download'),
      popupPage.click('#btnExportMd')
    ]);
    const mdPath = path.join(downloadDir, mdDl.suggestedFilename());
    await mdDl.saveAs(mdPath);
    const mdContent = fs.readFileSync(mdPath, 'utf8');
    assert.ok(mdContent.includes('## 评论区导出 (2)'));

    const [jsonDl] = await Promise.all([
      popupPage.waitForEvent('download'),
      popupPage.click('#btnExportJson')
    ]);
    const jsonPath = path.join(downloadDir, jsonDl.suggestedFilename());
    await jsonDl.saveAs(jsonPath);
    const jsonParsed = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
    assert.equal(jsonParsed.comments.length, 2);

    // 2. Verify Creator Editor extraction + rewrite autofill back to editor
    const creatorPage = await context.newPage();
    await creatorPage.goto('https://creator.xiaohongshu.com/publish/fixture-creator', { waitUntil: 'domcontentloaded' });
    await creatorPage.bringToFront();

    await popupPage.evaluate(() => {
      document.querySelector('button[data-tab="scan"]').click();
      document.getElementById('btnCapturePage').click();
    });
    await popupPage.waitForTimeout(500);
    await creatorPage.bringToFront();
    await popupPage.evaluate(() => {
      document.getElementById('btnApplyRewrite').click();
      document.getElementById('btnFillEditor').click();
    });
    await popupPage.waitForTimeout(400);

    const updatedEditorText = await creatorPage.$eval('#post-textarea', (el) => el.value);
    assert.ok(!updatedEditorText.includes('全网最低'), 'Creator editor should be updated with compliant text');
    assert.ok(!updatedEditorText.includes('扫码进群'), 'Creator editor should not retain diversion phrase');

    // 3. Verify Custom Wordlist storage persistence
    await popupPage.click('button[data-tab="rules"]');
    await popupPage.fill('#customWordsInput', '绝绝子=>超喜欢');
    await popupPage.click('#btnSaveRules');
    await popupPage.waitForTimeout(200);
    await popupPage.reload({ waitUntil: 'domcontentloaded' });
    const persistedVal = await popupPage.inputValue('#customWordsInput');
    assert.equal(persistedVal, '绝绝子=>超喜欢');

    // 4. Verify FeHelper-style Coffee Support modal + local QR load + storage persistence
    await popupPage.click('#btnOpenCoffeeTop');
    await popupPage.waitForSelector('#coffeeModal:not(.is-hidden)');
    const qrImgOk = await popupPage.$eval('.modal-qr-img', (img) => img.complete && img.naturalWidth > 0);
    assert.equal(qrImgOk, true, 'Local wechat-coffee-light.png must load cleanly in modal');
    await popupPage.click('#btnCoffeeSupported');
    await popupPage.waitForFunction(() => document.getElementById('coffeeModal')?.classList.contains('is-hidden'));
    await popupPage.reload({ waitUntil: 'domcontentloaded' });
    const thanksVisible = await popupPage.$eval('#btnReopenCoffee', (el) => !el.classList.contains('is-hidden'));
    const thanksText = await popupPage.textContent('#btnReopenCoffee');
    assert.equal(thanksVisible, true, 'Appreciation pill must persist across popup reload');
    assert.ok(thanksText.includes('已收到支持 · 感谢喝咖啡'), `Unexpected thanks text: ${thanksText}`);

    assert.equal(popupErrors.length, 0, `Popup errors: ${popupErrors.join('; ')}`);

    // 5. Verify docs/index.html and docs/privacy.html (0 console errors, 0 page errors, 0 external requests)
    for (const docPath of ['/docs/index.html', '/docs/privacy.html']) {
      const page = await context.newPage();
      const consoleErrs = [];
      const pageErrs = [];
      page.on('console', (m) => {
        if (m.type() === 'error') consoleErrs.push(m.text());
      });
      page.on('pageerror', (e) => pageErrs.push(e.message));

      await page.goto(`${baseUrl}${docPath}`, { waitUntil: 'networkidle' });
      if (docPath === '/docs/index.html') {
        const outText = await page.textContent('#demoOutput');
        assert.ok(outText.includes('改写建议'), 'Interactive landing demo should render rewrite');
        const docsQrOk = await page.$eval('#support img', (img) => img.complete && img.naturalWidth > 0);
        assert.equal(docsQrOk, true, 'docs/index.html coffee QR card must render cleanly');
      }
      assert.equal(consoleErrs.length, 0, `Console errors on ${docPath}: ${consoleErrs.join('; ')}`);
      assert.equal(pageErrs.length, 0, `Page errors on ${docPath}: ${pageErrs.join('; ')}`);
      await page.close();
    }

    assert.equal(externalRequests.length, 0, `Unexpected external network requests: ${externalRequests.join(', ')}`);
    console.log('E2E verification passed: 0 console errors, 0 page errors, 0 external requests.');
  } finally {
    if (context) await context.close();
    server.close();
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
