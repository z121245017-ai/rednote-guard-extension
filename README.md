# 红书卫士 - 小红书发稿前敏感词自查（v1.2.0）

发稿前的第二双眼睛：把笔记标题和正文粘贴进来，逐条标出可能需要复核的原句。**只提示，不改稿**，改不改由你决定。结果仅供发布前自查参考，不构成法律意见。

## 1.2.0 做什么 / 不做什么

- 做：标题、正文分开检查；「建议复核」给可参考写法，「可能误报」只说明原因；识别否定提醒、引号转述、成分含量、产品/职业名称等常见误报语境；标题、正文分开复制原文；字数计数（标题 20、正文 1000）；草稿在本次浏览器会话中暂存。
- 不做：读取网页、自动改写、回填编辑器、导出笔记或评论（导出代码仍在 `src/exporter/`，暂不打包，CSV 公式注入的跨软件验收完成前不会恢复）。

## 权限与隐私

- 只申请 `storage`：自定义词条存在 `chrome.storage.local`，草稿存在 `chrome.storage.session`（浏览器重启后清空）。
- 没有内容脚本、没有 host 权限；扩展页面 CSP `connect-src 'none'`，零网络请求。

## 开发与验证

```bash
node --test tests/unit.test.js            # 规则、误报回归、导出器 YAML 回读、静态审计
bash scripts/package.sh                   # 生成 dist/rednote-guard-v1.2.0.zip（只含运行时文件）
NODE_PATH=<playwright 所在 node_modules> node tests/e2e.test.js   # 真实 Chromium 加载扩展的端到端检查
```

## License

MIT
