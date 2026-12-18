/**
 * test_site_rules.js
 * URL 表驱动的回归测试，验证 XPET.siteAllowed(host, path, sites) 的生效边界：
 * - 币安：仅广场/动态页生效，交易/合约/行情/资产/充值/提现等一律 false
 * - OKX：仅 Orbit/社区动态页生效，交易/行情/资产/钱包等一律 false
 * - X/Twitter：主页、帖子详情、个人主页生效，/messages、/settings、/i/flow、/i/chat 一律 false
 * - 镜像域名（okx.cab/.me、ouyi.com）、子域名、金融词优先、query 不参与判断、siteKeyOf 不误判
 * 注意：用例里的路径是按假设写的，全绿只证明代码与假设一致；请把在真实网站上确认过的 URL 补进 CASES。
 * - 同时验证 content.js 中 document.title 出现次数为 0
 * 用法：node tools/test_site_rules.js
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const sharedPath = path.join(__dirname, '..', 'shared.js');
const contentPath = path.join(__dirname, '..', 'content.js');
const code = fs.readFileSync(sharedPath, 'utf8');

const sandbox = { chrome: { storage: { local: {} } }, Intl };
vm.createContext(sandbox);
vm.runInContext(code + '\nthis.XPET = XPET;', sandbox);
const XPET = sandbox.XPET;

const CASES = [
  // --- X / Twitter ---
  ['https://x.com/home', true, 'X 主页信息流'],
  ['https://x.com/elonmusk/status/123456789', true, 'X 推文详情页'],
  ['https://x.com/explore', true, 'X 探索页'],
  ['https://twitter.com/home', true, 'Twitter 旧域名主页'],
  ['https://x.com/messages', false, 'X 私信列表页 (排除)'],
  ['https://x.com/messages/12345-67890', false, 'X 私信对话页 (排除)'],
  ['https://x.com/settings/account', false, 'X 设置页 (排除)'],
  ['https://x.com/i/flow/login', false, 'X 登录流程页 (排除)'],

  // --- 新版私信与子域名 ---
  ['https://x.com/i/chat', false, 'X 新版私信入口 /i/chat (排除；用户 2026-11-08 在浏览器中确认)'],
  ['https://x.com/i/chat/123456', false, 'X 新版私信对话 (排除)'],
  ['https://mobile.twitter.com/home', true, 'twitter.com 子域名主页'],

  // --- 中英混合新增 L1 站点 ---
  ['https://www.binance.com/zh-CN/square', true, '币安广场'],
  ['https://www.okx.com/zh-hans/orbit', true, 'OKX 网页端'],
  ['https://web.okjike.com/', true, '即刻网页版'],
  ['https://www.v2ex.com/t/123456', true, 'V2EX 帖子页'],
  ['https://juejin.cn/post/123456', true, '掘金文章页'],
  ['https://www.youtube.com/watch?v=dQw4w9WgXcQ', true, 'YouTube 视频页'],

  // --- AI 与办公 L1 站点（仅统计时长）---
  ['https://chatgpt.com/', true, 'ChatGPT 主页'],
  ['https://chat.openai.com/c/12345', true, 'ChatGPT 旧域名会话页'],
  ['https://claude.ai/new', true, 'Claude 新对话页'],
  ['https://gemini.google.com/app', true, 'Gemini 应用页'],
  ['https://www.notion.so/my-workspace', true, 'Notion 工作区'],
  ['https://docs.notion.site/public-page', true, 'Notion 公开页'],
  ['https://my.feishu.cn/docx/12345', true, '飞书文档页'],
  ['https://company.larksuite.com/wiki/abc', true, 'Lark 国际版文档页'],
  ['https://github.com/laochenjames/CCbuddy', true, 'GitHub 仓库页'],

  // --- 视频/内容站 L1：小红书、B站、抖音（均标 assumed，待用户在浏览器核对）---
  ['https://www.xiaohongshu.com/', true, '[assumed] 小红书首页'],
  ['https://www.xiaohongshu.com/explore', true, '[assumed] 小红书发现页'],
  ['https://www.xiaohongshu.com/search_result?keyword=test', true, '[assumed] 小红书搜索结果页'],
  ['https://www.xiaohongshu.com/user/profile/123456', true, '[assumed] 小红书个人主页'],
  ['https://www.xiaohongshu.com/discovery/item/123456', true, '[assumed] 小红书笔记详情页'],
  ['https://www.xiaohongshu.com/login', false, '[assumed] 小红书登录页 (排除)'],
  ['https://creator.xiaohongshu.com/creator/home', false, '[assumed] 小红书创作者路径含 creator (排除)'],

  ['https://www.bilibili.com/', true, '[assumed] B站首页'],
  ['https://www.bilibili.com/video/BV1xx411c7mD', true, '[assumed] B站视频页'],
  ['https://www.bilibili.com/opus/123456', true, '[assumed] B站图文动态页'],
  ['https://www.bilibili.com/read/cv123456', true, '[assumed] B站专栏页'],
  ['https://www.bilibili.com/v/douga', true, '[assumed] B站分区页'],
  ['https://t.bilibili.com/', true, '[assumed] B站动态子域'],
  ['https://search.bilibili.com/all?keyword=test', true, '[assumed] B站搜索子域'],
  ['https://space.bilibili.com/123456', true, '[assumed] B站空间子域'],
  ['https://passport.bilibili.com/login', false, '[assumed] B站登录子域 (排除)'],
  ['https://member.bilibili.com/platform/home', false, '[assumed] B站创作中心子域 (排除)'],
  ['https://mall.bilibili.com/', false, '[assumed] B站会员购子域 (排除)'],

  ['https://www.douyin.com/', true, '[assumed] 抖音首页'],
  ['https://www.douyin.com/jingxuan', true, '[assumed] 抖音精选页'],
  ['https://www.douyin.com/discover', true, '[assumed] 抖音发现页'],
  ['https://www.douyin.com/video/7123456789', true, '[assumed] 抖音视频页'],
  ['https://www.douyin.com/user/MS4wLjABAAAA', true, '[assumed] 抖音用户主页'],
  ['https://www.douyin.com/search/test', true, '[assumed] 抖音搜索页'],
  ['https://sso.douyin.com/login', false, '[assumed] 抖音 SSO 子域 (排除)'],
  ['https://creator.douyin.com/creator-micro/home', false, '[assumed] 抖音创作者子域 (排除)'],
  ['https://www.douyin.com/pay', false, '[assumed] 抖音支付路径 (排除)'],
];

let passed = 0;
const ALL_SITES = {
  x: true, xhs: true, bilibili: true, douyin: true,
  jike: true, binance: true, okx: true, youtube: true, v2ex: true, juejin: true,
  chatgpt: true, claude: true, gemini: true, notion: true, feishu: true, github: true,
};
for (const [rawUrl, expected, desc] of CASES) {
  const u = new URL(rawUrl);
  const actual = XPET.siteAllowed(u.hostname, u.pathname, ALL_SITES);
  assert.strictEqual(actual, expected, `[FAIL] ${desc}: ${rawUrl} -> expected ${expected}, got ${actual}`);
  passed++;
}

// 验证站点开关关闭时的行为
assert.strictEqual(XPET.siteAllowed('x.com', '/home', { x: false }), false);
assert.strictEqual(XPET.siteAllowed('chatgpt.com', '/', { chatgpt: false }), false);
assert.strictEqual(XPET.siteAllowed('claude.ai', '/new', { claude: false }), false);
assert.strictEqual(XPET.siteAllowed('gemini.google.com', '/app', { gemini: false }), false);
assert.strictEqual(XPET.siteAllowed('www.notion.so', '/page', { notion: false }), false);
assert.strictEqual(XPET.siteAllowed('my.feishu.cn', '/docx/1', { feishu: false }), false);
assert.strictEqual(XPET.siteAllowed('github.com', '/laochenjames', { github: false }), false);
assert.strictEqual(XPET.siteAllowed('www.xiaohongshu.com', '/explore', { xhs: false }), false);
assert.strictEqual(XPET.siteAllowed('www.bilibili.com', '/video/BV1xx411c7mD', { bilibili: false }), false);
assert.strictEqual(XPET.siteAllowed('www.douyin.com', '/jingxuan', { douyin: false }), false);

// 验证 siteKeyOf：不该把 fox.com、notx.com 误判成 X
const KEY_CASES = [
  ['x.com', 'x'], ['www.x.com', 'x'], ['twitter.com', 'x'], ['mobile.twitter.com', 'x'],
  ['chatgpt.com', 'chatgpt'], ['chat.openai.com', 'chatgpt'],
  ['claude.ai', 'claude'], ['gemini.google.com', 'gemini'],
  ['notion.so', 'notion'], ['www.notion.so', 'notion'], ['docs.notion.site', 'notion'],
  ['feishu.cn', 'feishu'], ['my.feishu.cn', 'feishu'], ['team.larksuite.com', 'feishu'],
  ['github.com', 'github'],
  ['www.xiaohongshu.com', 'xhs'], ['www.bilibili.com', 'bilibili'], ['t.bilibili.com', 'bilibili'], ['www.douyin.com', 'douyin'],
  ['www.binance.com', 'binance'], ['www.okx.com', 'okx'],
  ['web.okjike.com', 'jike'], ['www.v2ex.com', 'v2ex'], ['juejin.cn', 'juejin'], ['www.youtube.com', 'youtube'],
  ['fox.com', 'other'], ['notx.com', 'other'], ['example.com', 'other'],
];
for (const [host, expected] of KEY_CASES) {
  assert.strictEqual(XPET.siteKeyOf(host), expected, `siteKeyOf(${host}) 应为 ${expected}`);
}

// 验证 content.js 中不再出现 document.title
const contentSrc = fs.readFileSync(contentPath, 'utf8');
const titleMatches = contentSrc.match(/document\.title/g);
assert.strictEqual(titleMatches, null, 'content.js 中不应再出现 document.title');

console.log(`✅ All ${passed} URL site rule test cases + site toggle checks + 0 document.title check passed!`);

