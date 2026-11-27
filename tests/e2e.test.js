// Real Chromium end-to-end check for 红书卫士 1.2.0 (paste-only, read-only hints + field copy).
// Run: NODE_PATH=<dir containing playwright> node tests/e2e.test.js
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = path.resolve(import.meta.dirname, '..');
const VERSION = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.json'), 'utf8')).version;
const ZIP_PATH = path.join(ROOT, 'dist', `rednote-guard-v${VERSION}.zip`);

async function run() {
  execFileSync('bash', [path.join(ROOT, 'scripts', 'package.sh')], { stdio: 'ignore' });
  const listing = execFileSync('unzip', ['-Z1', ZIP_PATH]).toString().trim().split('\n');
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'rednote-e2e-'));
  const extDir = path.join(tmpRoot, 'ext');
  fs.mkdirSync(extDir, { recursive: true });
  execFileSync('unzip', ['-q', ZIP_PATH, '-d', extDir]);

  let passed = 0;
  const check = async (name, fn) => {
    await fn();
    passed += 1;
    console.log(`PASS ${name}`);
  };

  await check('zip ships only the checker (no exporter, no content script, no tests/docs)', async () => {
    for (const bad of [/xhs_exporter/, /^content\.js$/, /^tests\//, /^docs\//, /^store-assets\//, /^xhs-editorial-kit\//, /^dist\//]) {
      assert.ok(!listing.some((f) => bad.test(f)), `zip should not contain ${bad}`);
    }
    for (const must of ['manifest.json', 'popup.html', 'popup.js', 'src/rules/xhs_compliance.js', 'assets/wechat-coffee-light.png']) {
      assert.ok(listing.includes(must), `zip missing ${must}`);
    }
  });

  const context = await chromium.launchPersistentContext(path.join(tmpRoot, 'profile'), {
    channel: 'chromium',
    headless: true,
    viewport: { width: 420, height: 900 },
    args: [`--disable-extensions-except=${extDir}`, `--load-extension=${extDir}`]
  });
  const consoleErrors = [];
  const pageErrors = [];
  const external = [];
  try {
    const extPage = await context.newPage();
    await extPage.goto('chrome://extensions/', { waitUntil: 'domcontentloaded' });
    await extPage.waitForTimeout(300);
    const extensionId = await extPage.evaluate(() => {
      const mgr = document.querySelector('extensions-manager');
      const list = mgr && mgr.shadowRoot && mgr.shadowRoot.querySelector('extensions-item-list');
      const items = list && list.shadowRoot ? Array.from(list.shadowRoot.querySelectorAll('extensions-item')) : [];
      return items[0] ? items[0].getAttribute('id') : null;
    });
    await extPage.close();
    assert.ok(extensionId, 'extension id');
    const origin = `chrome-extension://${extensionId}`;

    const popup = await context.newPage();
    popup.on('console', (m) => m.type() === 'error' && consoleErrors.push(m.text()));
    popup.on('pageerror', (e) => pageErrors.push(e.message));
    popup.on('request', (r) => {
      if (!/^(chrome-extension|data|blob):/.test(r.url())) external.push(r.url());
    });
    await popup.goto(`${origin}/popup.html`, { waitUntil: 'load' });

    const title = '全网最低！三天见效的面霜';
    const body = '商家说“全网第一”，我没觉得。睡衣是100% 棉。大家不要扫码进群，小心被骗。想要的私信领。';
    await popup.fill('#titleInput', title);
    await popup.fill('#bodyInput', body);
    await popup.waitForTimeout(400);

    await check('hints list both fields, high-confidence first, original text untouched', async () => {
      const items = await popup.$$eval('.match-item', (els) =>
        els.map((e) => ({
          conf: e.getAttribute('data-confidence'),
          where: e.querySelector('.match-where').textContent,
          mark: e.querySelector('mark').textContent,
          suggest: e.querySelector('.match-suggest') ? e.querySelector('.match-suggest').textContent : ''
        }))
      );
      const high = items.filter((i) => i.conf === 'high').map((i) => i.mark);
      const low = items.filter((i) => i.conf === 'low').map((i) => i.mark);
      assert.deepEqual(high, ['全网最低', '三天见效', '私信领']);
      assert.ok(low.includes('全网第一') && low.includes('100%') && low.includes('扫码进群'), JSON.stringify(low));
      const firstLow = items.findIndex((i) => i.conf === 'low');
      assert.ok(items.slice(0, firstLow).every((i) => i.conf === 'high'));
      assert.ok(items.filter((i) => i.conf === 'low').every((i) => i.suggest === ''), 'low hints carry no suggestion');
      assert.ok(items.some((i) => i.where.startsWith('标题')) && items.some((i) => i.where.startsWith('正文')));
      assert.equal(await popup.inputValue('#titleInput'), title);
      assert.equal(await popup.inputValue('#bodyInput'), body);
      assert.match(await popup.textContent('#summaryLine'), /建议复核 3 处/);
    });

    await check('copy title and copy body put the exact original text on the clipboard', async () => {
      // Headless cannot grant clipboard permissions to extension origins, so record what the page writes.
      await popup.evaluate(() => {
        window.__copied = [];
        navigator.clipboard.writeText = async (t) => {
          window.__copied.push(t);
        };
      });
      await popup.click('#btnCopyTitle');
      await popup.click('#btnCopyBody');
      assert.deepEqual(await popup.evaluate(() => window.__copied), [title, body]);
      assert.match(await popup.textContent('#statusBanner'), /已复制正文（原文，未做任何改动）/);
    });

    await check('draft survives closing and reopening the popup (session storage)', async () => {
      await popup.waitForTimeout(400);
      await popup.reload({ waitUntil: 'load' });
      await popup.waitForTimeout(300);
      assert.equal(await popup.inputValue('#titleInput'), title);
      assert.equal(await popup.inputValue('#bodyInput'), body);
      const local = await popup.evaluate(() => new Promise((r) => chrome.storage.local.get(null, r)));
      assert.ok(!JSON.stringify(local).includes('三天见效'), 'draft must not be written to persistent local storage');
    });

    await check('clean text shows "本地词库未命中" without promising approval', async () => {
      await popup.click('#btnClear');
      await popup.fill('#titleInput', '周末的早餐');
      await popup.fill('#bodyInput', '煎蛋、牛奶和一点水果。');
      await popup.waitForTimeout(300);
      assert.equal((await popup.textContent('#summaryLine')).trim(), '本地词库未命中');
      assert.match(await popup.textContent('#resultList'), /不代表一定能通过平台审核/);
    });

    await check('title over 20 characters is flagged in the counter', async () => {
      await popup.fill('#titleInput', '这是一个超过二十个字的小红书笔记标题用来测试计数器');
      await popup.waitForTimeout(200);
      assert.equal(await popup.evaluate(() => document.getElementById('titleCount').classList.contains('is-over')), true);
    });

    await check('custom words are hint-only and persist', async () => {
      await popup.click('summary');
      await popup.fill('#customWordsInput', '牛奶=>鲜奶');
      await popup.click('#btnSaveRules');
      await popup.waitForTimeout(300);
      assert.match(await popup.textContent('#resultList'), /可参考写法：鲜奶（不会自动替换）/);
      assert.equal(await popup.inputValue('#bodyInput'), '煎蛋、牛奶和一点水果。');
    });

    await check('no horizontal overflow inside the 396px popup body', async () => {
      // The action popup is sized by its fixed 396px body; nothing inside may be wider than that.
      await popup.setViewportSize({ width: 396, height: 800 });
      const overflow = await popup.evaluate(() => document.body.scrollWidth - document.body.clientWidth);
      assert.ok(overflow <= 0, `overflow ${overflow}px`);
    });

    await check('zero console errors, page errors and network requests', async () => {
      assert.deepEqual(consoleErrors, []);
      assert.deepEqual(pageErrors, []);
      assert.deepEqual(external, []);
    });
    console.log(`ALL E2E CHECKS PASSED: ${passed}`);
  } finally {
    await context.close();
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
