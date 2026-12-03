# 🌍 社区站点适配指南（Community Site Adapters）

想让 **CCbuddy 赛博同桌** 出现在你常用的平台（如 Reddit、即刻、掘金、V2EX、Threads、YouTube 等）吗？

欢迎为自己常用的网站提交一份声明式适配规则 PR！**合并后，你的名字和主页链接（X / GitHub）将永久署名在插件设置页的站点列表以及 README 贡献者榜中。**

---

## 1. 适配分两个等级

- **L1（纯陪伴，5 分钟搞定）**：只在目标网站的指定路径展示网页搭子、记录在线时长，不统计点赞/发帖。
- **L2（完整互动统计）**：在 L1 基础上，用纯声明式 CSS 选择器规则统计点赞、收藏、发帖、转发、关注。

> **隐私与合规红线**：规则必须 100% 纯声明式数据，**禁止**读取页面正文/标题/用户隐私信息，**禁止**在登录、支付、交易、私信、设置等敏感页面生效。

---

## 2. 如何提交一个新站点（3 步）

### 第一步：在 `shared.js` 的 `XPET.SITES` 中添加站点定义

```js
{
  key: 'reddit',
  name: 'Reddit',
  icon: '🤖',
  level: 'L1', // 或 'L2'
  generic: false,
  clickPool: 'click', // 或自定义专属点击台词 key
  ctrlEnterPost: false,
  author: '@your_handle',              // 你的署名（将显示在插件设置页）
  authorUrl: 'https://x.com/your_handle', // 你的 X 或 GitHub 主页
  matchHost: (host) => host === 'reddit.com' || host.endsWith('.reddit.com'),
  allowPath: (path) => !/^\/(login|register|settings|message)(\/|$)/.test(path),
}
```

### 第二步（可选，L2 互动统计）：在 `shared.js` 的 `XPET.DOMESTIC_RULES` 添加规则

```js
reddit: [
  {
    act: 'like',
    sel: 'button[aria-label="Upvote"]',
    pre: { absentClass: 'is-active' },
    post: { presentClass: 'is-active' },
    pollMs: 1500,
  },
]
```

> **懒人技巧**：可以把目标网站点赞/收藏按钮的 HTML 片段直接发给 AI（ChatGPT / Claude / DeepSeek），让它参照 `shared.js` 里 `weibo` / `zhihu` 的规则格式帮你生成！

### 第三步：在 `manifest.json` 补充域名匹配并提交 PR

1. 在 `manifest.json` 的 `content_scripts[0].matches` 和 `web_accessible_resources[0].matches` 中加入对应域名。
2. 本地运行 `npm test` 确保全部测试通过。
3. 提交 Pull Request，并在 PR 描述里附上你的署名链接。

---

感谢每一位共建者！🎉
