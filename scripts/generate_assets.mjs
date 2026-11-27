import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const ROOT = path.resolve(import.meta.dirname, '..');
const ICONS_DIR = path.join(ROOT, 'icons');
const STORE_DIR = path.join(ROOT, 'store-assets');
const COFFEE_QR_PATH = path.join(ROOT, 'assets', 'wechat-coffee-light.png');
const COFFEE_QR_DATA_URI = fs.existsSync(COFFEE_QR_PATH)
  ? `data:image/png;base64,${fs.readFileSync(COFFEE_QR_PATH).toString('base64')}`
  : '';

fs.mkdirSync(ICONS_DIR, { recursive: true });
fs.mkdirSync(STORE_DIR, { recursive: true });

const CHROME_PATH = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

function iconHtml(size) {
  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><style>
  html, body { margin: 0; padding: 0; width: ${size}px; height: ${size}px; background: transparent; overflow: hidden; }
</style></head>
<body>
  <svg width="${size}" height="${size}" viewBox="0 0 128 128" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FF3B5C"/>
        <stop offset="100%" stop-color="#E01435"/>
      </linearGradient>
    </defs>
    <rect x="4" y="4" width="120" height="120" rx="28" fill="url(#g)" />
    <path d="M64 23L96 35.5V60.5C96 82.5 82 99.5 64 106.5C46 99.5 32 82.5 32 60.5V35.5L64 23Z" fill="#FFFFFF" />
    <path d="M51 64L60.5 73.5L79.5 53.5" stroke="#FF2442" stroke-width="9.5" stroke-linecap="round" stroke-linejoin="round" fill="none" />
  </svg>
</body>
</html>`;
}

function screenshotHtml({ badge, title, subtitle, popupTabHtml, rightPanelHtml }) {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<style>
  * { box-sizing: border-box; }
  body {
    margin: 0;
    width: 1280px;
    height: 800px;
    font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif;
    background: linear-gradient(135deg, #fff5f7 0%, #ffe8ed 55%, #fff9fa 100%);
    color: #1f2329;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 44px 56px;
  }
  .canvas {
    width: 100%;
    height: 100%;
    display: grid;
    grid-template-columns: 1.05fr 0.95fr;
    gap: 42px;
    align-items: center;
  }
  .pill {
    display: inline-block;
    background: #ffffff;
    color: #ff2442;
    border: 1px solid #ffc7d0;
    padding: 6px 14px;
    border-radius: 999px;
    font-size: 14px;
    font-weight: 700;
    margin-bottom: 18px;
  }
  h1 {
    margin: 0 0 16px;
    font-size: 42px;
    line-height: 1.2;
    letter-spacing: -0.02em;
  }
  .sub {
    margin: 0 0 28px;
    font-size: 18px;
    line-height: 1.6;
    color: #555b64;
  }
  .feature-card {
    background: #ffffff;
    border: 1px solid #f0dce0;
    border-radius: 18px;
    padding: 22px 24px;
    box-shadow: 0 14px 36px rgba(255, 36, 66, 0.08);
  }
  .mock-browser {
    background: #ffffff;
    border: 1px solid #edd6dc;
    border-radius: 20px;
    box-shadow: 0 24px 54px rgba(31, 35, 41, 0.14);
    overflow: hidden;
  }
  .mock-bar {
    background: #fdf2f4;
    padding: 12px 18px;
    display: flex;
    align-items: center;
    gap: 8px;
    border-bottom: 1px solid #f0dce0;
    font-size: 13px;
    color: #646a73;
  }
  .dot { width: 10px; height: 10px; border-radius: 50%; background: #ff5f56; }
  .dot.y { background: #ffbd2e; }
  .dot.g { background: #27c93f; }
  .mock-body {
    padding: 22px;
  }
  .score-row {
    display: flex;
    align-items: center;
    gap: 16px;
    background: #fff9fa;
    border: 1px solid #f2dce1;
    border-radius: 14px;
    padding: 14px 16px;
    margin-bottom: 14px;
  }
  .ring {
    width: 66px;
    height: 66px;
    border-radius: 50%;
    border: 4px solid #dc2626;
    background: #fef2f2;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    font-weight: 800;
    font-size: 22px;
    color: #dc2626;
  }
  .ring.safe { border-color: #16a34a; background: #ecfdf3; color: #16a34a; }
  .tag {
    display: inline-block;
    padding: 4px 10px;
    border-radius: 7px;
    font-size: 12px;
    font-weight: 700;
    background: #fff0f3;
    color: #ff2442;
    margin-right: 6px;
  }
  .hit {
    background: #fff9fa;
    border: 1px solid #f4dde2;
    border-radius: 10px;
    padding: 10px 12px;
    margin-bottom: 8px;
    font-size: 13px;
  }
  .hit strong { color: #dc2626; }
  .hit span { color: #16a34a; font-weight: 700; }
  .btn-bar {
    display: flex;
    gap: 10px;
    margin-top: 14px;
  }
  .btn {
    padding: 10px 16px;
    border-radius: 10px;
    font-weight: 700;
    font-size: 13px;
    background: #ff2442;
    color: #fff;
  }
  .btn.sec {
    background: #fff0f3;
    color: #ff2442;
    border: 1px solid #ffc7d0;
  }
</style>
</head>
<body>
  <div class="canvas">
    <div>
      <div class="pill">${badge}</div>
      <h1>${title}</h1>
      <p class="sub">${subtitle}</p>
      <div class="feature-card">${rightPanelHtml}</div>
    </div>
    <div class="mock-browser">
      <div class="mock-bar">
        <span class="dot"></span><span class="dot y"></span><span class="dot g"></span>
        <span style="margin-left:8px;">红书卫士 RedNote Guard v1.1.0 — 100% 本地离线</span>
      </div>
      <div class="mock-body">${popupTabHtml}</div>
    </div>
  </div>
</body>
</html>`;
}

async function main() {
  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    headless: true
  });

  try {
    // 1. Generate icons (16, 48, 128) with transparent background
    for (const size of [16, 48, 128]) {
      const page = await browser.newPage({
        viewport: { width: size, height: size },
        deviceScaleFactor: 1
      });
      await page.setContent(iconHtml(size));
      await page.screenshot({
        path: path.join(ICONS_DIR, `icon${size}.png`),
        omitBackground: true
      });
      await page.close();
    }

    // 2. Generate 3 Chrome Web Store screenshots (1280x800)
    const screens = [
      {
        file: 'screenshot-1-compliance-1280x800.png',
        badge: '合规扫描 + 一键安全改写',
        title: '发笔记前先扫一遍\n告别限流与违禁词踩坑',
        subtitle: '内置《广告法》极限词、医疗功效夸大、站外引流风险三大规则引擎，支持中文一键合规改写与编辑器回填。',
        rightPanelHtml: `
          <div style="font-weight:700;margin-bottom:8px;font-size:15px;">覆盖 4 大高频违规维度</div>
          <div style="color:#555b64;font-size:14px;line-height:1.8;">
            • 广告法极限词：最 / 第一 / 唯一 / 绝对 / 全网最低 / 100%<br/>
            • 医疗功效夸大：根治 / 药效 / 美白祛斑 / 三天见效<br/>
            • 站外引流风险：加V / vx / 微信 / 私信领 / 扫码进群<br/>
            • 自定义敏感词：支持 <code>敏感词=&gt;替换词</code> 本地持久化
          </div>`,
        popupTabHtml: `
          <div class="score-row">
            <div class="ring">88</div>
            <div>
              <div style="font-weight:800;font-size:16px;margin-bottom:6px;">高风险 · 命中 4 处风险词</div>
              <span class="tag">极限词 2</span><span class="tag">功效夸大 1</span><span class="tag">引流 1</span>
            </div>
          </div>
          <div class="hit"><strong>命中：全网最低</strong> → <span>建议改为：性价比很不错</span></div>
          <div class="hit"><strong>命中：美白祛斑</strong> → <span>建议改为：提亮肤色、改善暗沉</span></div>
          <div class="hit"><strong>命中：三天见效</strong> → <span>建议改为：坚持使用更显状态</span></div>
          <div class="hit"><strong>命中：加V / 私信领</strong> → <span>建议改为：站内留言沟通</span></div>
          <div class="btn-bar"><div class="btn">一键合规改写</div><div class="btn sec">回填到编辑框</div></div>`
      },
      {
        file: 'screenshot-2-exporter-1280x800.png',
        badge: '笔记 & 评论本地导出',
        title: 'CSV / Markdown / JSON\n纯浏览器本地一键留档',
        subtitle: '自动解析小红书笔记标题、正文、标签与评论区结构；CSV 默认写入 UTF-8 BOM，Excel 双击打开绝不乱码。',
        rightPanelHtml: `
          <div style="font-weight:700;margin-bottom:8px;font-size:15px;">三种常用本地导出格式</div>
          <div style="color:#555b64;font-size:14px;line-height:1.8;">
            • <strong>Excel CSV</strong>：含 UTF-8 BOM（<code>\\uFEFF</code>），完整记录正文与评论行<br/>
            • <strong>Obsidian / Notion MD</strong>：自带 YAML Frontmatter 属性头与评论列表<br/>
            • <strong>JSON 数据包</strong>：保留笔记互动指标、评论回复关系与合规扫描结果
          </div>`,
        popupTabHtml: `
          <div class="score-row">
            <div class="ring safe">0</div>
            <div>
              <div style="font-weight:800;font-size:16px;margin-bottom:4px;">已提取：早秋通勤穿搭分享</div>
              <div style="font-size:13px;color:#646a73;">作者：小红薯穿搭日记 · 标签 4 个 · 评论 28 条</div>
            </div>
          </div>
          <div class="hit"><strong>评论 #1 @早八人</strong>：求链接！西装外套版型太好看了吧</div>
          <div class="hit"><strong>评论 #2 @可乐加冰</strong>：小个子 158 穿 S 码合适吗？</div>
          <div class="btn-bar" style="flex-direction:column;">
            <div class="btn" style="text-align:center;">导出 CSV（UTF-8 BOM · Excel 兼容）</div>
            <div class="btn sec" style="text-align:center;">导出 Markdown（Obsidian / Notion）</div>
            <div class="btn sec" style="text-align:center;background:#fff;color:#1f2329;border-color:#e5d5d9;">导出结构化 JSON</div>
          </div>`
      },
      {
        file: 'screenshot-3-privacy-rules-1280x800.png',
        badge: '100% Local-First 隐私设计',
        title: '零网络请求 · 零 Cookie 读取\n创作草稿绝不离开你的电脑',
        subtitle: 'Manifest V3 显式声明 connect-src \'none\'，仅使用最小必要权限，适合重视账号安全与商业隐私的团队使用。',
        rightPanelHtml: `
          <div style="font-weight:700;margin-bottom:8px;font-size:15px;">可审计的安全边界</div>
          <div style="color:#555b64;font-size:14px;line-height:1.8;">
            • <code>connect-src 'none'</code>：从浏览器安全策略层彻底封死外网请求<br/>
            • 零 <code>&lt;all_urls&gt;</code>、零 <code>cookies</code> 权限、零第三方统计 SDK<br/>
            • 支持 <code>chrome.storage.local</code> 离线保存团队专属词库
          </div>`,
        popupTabHtml: `
          <div style="font-weight:700;font-size:15px;margin-bottom:8px;">自定义敏感词库</div>
          <div class="hit" style="font-family:monospace;line-height:1.7;">
            平替=&gt;高性价比替代<br/>
            内部价=&gt;限时福利价<br/>
            闭眼冲=&gt;按需参考入手
          </div>
          <div class="score-row" style="margin-top:12px;">
            <div class="ring safe" style="font-size:15px;">0 请求</div>
            <div>
              <div style="font-weight:800;font-size:15px;">本地隐私审计通过</div>
              <div style="font-size:12.5px;color:#646a73;">权限：activeTab · storage · scripting</div>
            </div>
          </div>`
      },
      {
        file: 'screenshot-4-coffee-support-1280x800.png',
        badge: 'v1.1.0 FeHelper 风格 · 本地内置赞赏卡片',
        title: '核心功能永久免费\n零打扰支持作者持续维护',
        subtitle: '内置本地微信赞赏卡片（零外部网络请求），点击「我已打赏」后自动收纳为温柔感谢提示，绝不弹窗骚扰。',
        rightPanelHtml: `
          <div style="font-weight:700;margin-bottom:8px;font-size:15px;">v1.1.0 全新体验升级</div>
          <div style="color:#555b64;font-size:14px;line-height:1.8;">
            • <strong>ASO 优化命名</strong>：红书卫士 RedNote Guard - 小红书违禁词检测与笔记导出<br/>
            • <strong>顶栏轻入口</strong>：<code>☕ 请作者喝咖啡</code> 一键展开赞赏卡片<br/>
            • <strong>本地持久化状态</strong>：点击「我已打赏」后持久记录并展示感谢徽章<br/>
            • <strong>隐私红线不变</strong>：图片打包于扩展本地，继续保持 <code>connect-src 'none'</code>
          </div>`,
        popupTabHtml: `
          <div style="background:#f8fafc;border:1px solid #d1fae5;border-radius:14px;padding:14px;text-align:center;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
              <span style="font-size:11px;font-weight:800;color:#047857;background:#ecfdf5;border:1px solid #a7f3d0;padding:3px 9px;border-radius:999px;">SUPPORT / 支持红书卫士持续维护</span>
              <span style="color:#64748b;font-weight:700;">×</span>
            </div>
            <img src="${COFFEE_QR_DATA_URI}" alt="WeChat Coffee Card" style="width:268px;height:auto;border-radius:12px;display:inline-block;margin-bottom:10px;" />
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
              <div style="padding:8px 10px;border-radius:8px;background:#fff;border:1px solid #e2e8f0;font-size:12px;font-weight:700;color:#334155;">以后再说</div>
              <div style="padding:8px 10px;border-radius:8px;background:linear-gradient(135deg,#07c160,#10b981);font-size:12px;font-weight:700;color:#fff;">我已打赏</div>
            </div>
          </div>`
      }
    ];

    for (const s of screens) {
      const page = await browser.newPage({
        viewport: { width: 1280, height: 800 },
        deviceScaleFactor: 1
      });
      await page.setContent(screenshotHtml(s));
      await page.screenshot({ path: path.join(STORE_DIR, s.file) });
      await page.close();
    }

    console.log('Generated icons and store screenshots successfully.');
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
