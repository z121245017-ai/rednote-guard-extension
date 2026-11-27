# Chrome Web Store Listing — 红书卫士 1.2.0

> 范围说明：1.2.0 是「发稿前自查」版，只做只读提示和字段复制。不读取网页、不自动改写、不回填编辑器、不导出笔记或评论。

## Store Title（18 / 75）
`红书卫士 - 小红书发稿前敏感词自查`

## Short Description（≤75，62 字）
`粘贴笔记标题和正文，在本机标出广告极限词、功效夸大、站外引流等值得复核的原句，改不改由你决定。仅供自查参考，不构成法律意见。`

## Detailed Description（中文）

红书卫士是发稿前的第二双眼睛：把标题和正文粘贴进来，它会逐条标出可能需要再看一眼的原句。

**只提示，不改稿**
- 标题和正文分开检查、分开复制；复制的是你的原文，插件不会改动任何一个字。
- 提示分两档：「建议复核」给出可参考的写法；「可能误报」只说明原因，不给替换词。
- 会识别常见的误报语境：否定提醒（“不要扫码进群”）、引号里的转述（商家原话）、成分含量（“100% 棉”）、产品和职业名称（“微信支付”“治疗师”）。
- 标题超过 20 字、正文超过 1000 字会在计数器上标红。
- 未命中时只显示「本地词库未命中」，不承诺一定能通过平台审核。

**本地运行**
- 不读取任何网页，不联网，不上传文案。
- 草稿只在本次浏览器会话中暂存（关闭弹窗再打开还在，重启浏览器后清空）。
- 自定义词条保存在本机，只用于提示，不会自动替换。

结果仅供发布前自查参考，不构成法律意见。

## Permission Justification

| Permission | Justification |
| :--- | :--- |
| `storage` | 保存自定义词条和打赏状态（`chrome.storage.local`）；草稿暂存在 `chrome.storage.session`，浏览器重启后清空。 |

No content scripts, no host permissions, no `activeTab` / `scripting`. Extension pages enforce `connect-src 'none'`.

## Privacy
- Privacy Policy URL: `https://z121245017-ai.github.io/rednote-guard-extension/privacy.html`

## Store assets to refresh before resubmission
- 旧截图包含风险分、一键改写和导出页，需按 1.2.0 界面重新截图。
