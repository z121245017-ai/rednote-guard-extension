# 红书卫士 RedNote Guard - 小红书违禁词检测与笔记导出

[![Manifest V3](https://img.shields.io/badge/Manifest-V3-FF2442)](#)
[![Version](https://img.shields.io/badge/Version-v1.1.0-0EA5E9)](#)
[![Local-First](https://img.shields.io/badge/Privacy-100%25%20Local--First-16A34A)](#)

**红书卫士 RedNote Guard** 是一款 **100% 本地离线、零网络请求** 的 Chrome Manifest V3 扩展程序，专为小红书创作者、运营团队与知识库整理者打造：

- **合规违禁词扫描 & 一键改写**：本地检测《广告法》极限词（如 `最/第一/唯一/绝对/全网最低/100%`）、医疗/功效夸大词（如 `根治/药效/美白祛斑/三天见效`）、站外引流风险（如 `加V/vx/微信/私信领/扫码进群`）以及用户自定义词库；输出 `0-100` 风险评分、分组片段与中文一键安全改写。
- **笔记与评论纯本地导出**：自动解析小红书创作编辑器与笔记详情页（及评论区），并支持手动粘贴/内置示例兜底，纯客户端 Blob 导出为：
  - **CSV（含 UTF-8 BOM）**：Excel 双击直接打开不乱码
  - **Markdown（含 YAML Frontmatter）**：直接导入 Obsidian / Notion
  - **结构化 JSON**：便于二次数据分析
- **绝对隐私安全**：`manifest.json` 显式配置 `connect-src 'none'`，仅使用最小权限（`activeTab`、`storage`、`scripting`），零 `<all_urls>`、零 Cookie 读取、零外部请求、零遥测。

---

## English Overview

**RedNote Guard & Exporter** is a 100% local-first Chrome Manifest V3 extension for Xiaohongshu (RedNote) creators and researchers:
1. **Compliance Scanner & Chinese Rewrite Engine** (`src/rules/xhs_compliance.js`): Detects Advertising Law extreme claims, medical/cosmetic overclaims, off-platform diversion phrases, and user custom rules. Produces a `0-100` risk score, grouped snippets, and one-click compliant Chinese rewrites.
2. **Local Note & Comment Exporter** (`src/exporter/xhs_exporter.js`): Extracts creator-editor drafts or note details + comments locally (with manual paste & sample fallback) and downloads Excel-safe UTF-8 BOM `.csv`, Obsidian/Notion-ready `.md`, and `.json` purely via browser `Blob`.
3. **Zero Outbound Network Calls**: Enforced via `connect-src 'none'` in `manifest.json` and verified by automated static & Headless Chrome E2E audits.

---

## 快速安装 / Quick Install (1 分钟免费加载)

### 方法一：直接下载 GitHub Release `v1.1.0` 安装包（推荐 · 零费用）
- **直链下载**：[`rednote-guard-exporter-v1.1.0.zip`](https://github.com/z121245017-ai/rednote-guard-extension/releases/download/v1.1.0/rednote-guard-exporter-v1.1.0.zip)（[GitHub Release v1.1.0](https://github.com/z121245017-ai/rednote-guard-extension/releases/tag/v1.1.0) / 仓库备份 [`dist/rednote-guard-exporter-v1.1.0.zip`](dist/rednote-guard-exporter-v1.1.0.zip)）
- **在线介绍与演示页**：[`https://z121245017-ai.github.io/rednote-guard-extension/`](https://z121245017-ai.github.io/rednote-guard-extension/)

1 分钟完成 Chrome / Edge / Arc 侧载安装：
1. 下载 [`rednote-guard-exporter-v1.1.0.zip`](https://github.com/z121245017-ai/rednote-guard-extension/releases/download/v1.1.0/rednote-guard-exporter-v1.1.0.zip) 并完整解压到一个固定文件夹（请勿删除该文件夹）。
2. 在浏览器地址栏打开 `chrome://extensions/`（Edge 为 `edge://extensions/`，Arc 为 `arc://extensions/`）。
3. 开启右上角 **开发者模式（Developer mode）**。
4. 点击左上角 **加载已解压的扩展程序（Load unpacked）**，选择解压后包含 `manifest.json` 的文件夹即可使用。

### 方法二：从源码目录加载
直接在 `chrome://extensions/` 选择仓库根目录（包含 `manifest.json`）。

---

## 目录结构 / Project Structure

```text
├── manifest.json                 # Manifest V3 配置（最小权限 + connect-src 'none'）
├── popup.html / popup.css / popup.js
├── assets/wechat-coffee-light.png # 本地内置赞赏码卡片（零外链请求）
├── content.js                    # 小红书页面 DOM 提取与改写回填
├── src/
│   ├── rules/xhs_compliance.js   # 合规规则引擎与中文一键改写
│   └── exporter/xhs_exporter.js  # DOM 提取与 CSV(BOM)/Markdown/JSON 导出器
├── icons/                        # 16x16 / 48x48 / 128x128 PNG 图标
├── docs/                         # GitHub Pages 官网与隐私声明
├── store-assets/                 # 1280x800 应用商店宣传截图
├── tests/                        # Node 单元测试与 Headless Chrome E2E 测试
├── dist/                         # 可直接加载/上架的纯净 ZIP 发布包
├── STORE_LISTING.md              # Chrome Web Store 上架文案与权限说明
└── 使用与上架指南.md              # Chrome 商店上架 + 国内离线分发指南
```

---

## 本地测试 / Running Tests

```bash
# 1. 运行 Node 单元测试 + 静态零联网安全审计
/Users/zhufan/.local/share/today-node/bin/node --test tests/unit.test.js

# 2. 运行 Headless Chrome (--load-extension) 端到端验证
NODE_PATH=/Users/zhufan/Code/today-qa/web-e2e/node_modules /Users/zhufan/.local/share/today-node/bin/node tests/e2e.test.js
```
