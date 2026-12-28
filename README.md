# @sad-marmot/dsh-zhihu

DSH（DeepSeek Harness）侧边栏知乎阅读插件：**推荐 / 热榜信息流、展开回答全文、完整问题内容、评论区**。纯匿名 web 接口 + 本机登录 Cookie，**无需知乎开放平台 key**。

## 功能

- 左侧栏「知乎」入口 + 右侧栏页签（设置里均可开关），中央面板「推荐 / 热榜」双 tab。
- **推荐 / 热榜**：匿名接口（`topstory/recommend`、`topstory/hot-list`），无需任何登录，本地缓存 + 节流。
- **展开阅读**：问题摘要 → 完整问题正文；回答默认折叠 → 点击展开**全文**（x-zse-96 本地签名 + 登录 Cookie）。
- **评论区**：根评论 + 子回复树（comment_v5），内嵌回复直出 + 游标翻页 + 按 ID 去重。
- 一键跳转知乎原文。

## 安装

从 npm 安装（推荐）：

```bash
dsh plugin --profile <你的profile> add @sad-marmot/dsh-zhihu
```

或从源码本地安装：克隆本仓库后执行

```bash
dsh plugin --profile <你的profile> add <本仓库克隆目录>
```

也可在 DSH「设置 → 插件」中本地安装，重启 profile 即可。

## 配置

唯一凭据是**你自己的登录 Cookie**（解锁全文 / 问题 / 评论；推荐与热榜无需登录）：

1. 浏览器登录知乎 → `F12` → 网络 → 任意请求 → 完整复制请求头里的 `Cookie`（需含 `d_c0` 与 `z_c0`）。
2. DSH「设置 → 知乎」粘贴 → **保存并验证**（仅存本机凭据存储，不上传）。
3. 面板徽标显示「已登录 · 全文」。

## 架构

```
dsh-zhihu/
├── index.js    Host 半：webServer 路由（/zhihu/api/*）、凭据、节流与日限额
├── zhihu.js    上游客户端：匿名热榜/推荐 + 内部 API（x-zse-96 签名）+ HTML 白名单净化
├── client.js   Client 半：sidebar.panellist 入口 + main 面板 + 右侧页签 + 设置页（React + --dsw-* token）
└── cordis.patch.yml
```

- Host 半在本地 GUI 同源下提供只读 JSON API（owner-only 鉴权），避免 CORS。
- 上游 HTML 经标签白名单净化后再下发渲染（防 XSS）。
- 内部接口每日 400 次软上限，超限自动降级并提示。

## 合规

仅供本机个人低频阅读使用；请勿批量抓取、分发内容或访问付费内容。遵守知乎服务条款。

## 相关

- [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)
