/**
 * 站点注册表重构前的“黄金表”回归测试（Phase 2.1）
 * 覆盖 x / twitter / binance / okx 及其镜像域名、FIN_PATH、X 排除路径与 sites 开关。
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const sharedPath = path.join(__dirname, '..', 'shared.js');
const sandbox = { chrome: { storage: { local: {} } }, Intl };
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(sharedPath, 'utf8') + '\nthis.XPET = XPET;', sandbox);
const XPET = sandbox.XPET;

const ALL_ON = { x: true, chatgpt: true, claude: true, gemini: true, notion: true, feishu: true, github: true };

// [host, path, sites, expectedKey, expectedAllowed, desc]
const GOLDEN = [
  // X / Twitter
  ['x.com', '/home', ALL_ON, 'x', true, 'X 首页'],
  ['www.x.com', '/elonmusk', ALL_ON, 'x', true, 'www.x.com 用户页'],
  ['twitter.com', '/home', ALL_ON, 'x', true, 'twitter.com 首页'],
  ['mobile.twitter.com', '/explore', ALL_ON, 'x', true, 'mobile.twitter.com'],
  ['x.com', '/messages', ALL_ON, 'x', false, 'X 私信页排除'],
  ['x.com', '/messages/12345', ALL_ON, 'x', false, 'X 私信会话页排除'],
  ['x.com', '/settings', ALL_ON, 'x', false, 'X 设置页排除'],
  ['x.com', '/settings/account', ALL_ON, 'x', false, 'X 设置子页排除'],
  ['x.com', '/i/flow/login', ALL_ON, 'x', false, 'X 登录流程排除'],
  ['x.com', '/i/chat', ALL_ON, 'x', false, 'X 新版私信入口排除'],
  ['x.com', '/i/chat/999', ALL_ON, 'x', false, 'X 新版私信子页排除'],
  ['x.com', '/home', { x: false }, 'x', false, 'X 开关关闭'],
  ['notx.com', '/home', ALL_ON, 'other', false, 'notx.com 不误判为 X'],
  ['fox.com', '/home', ALL_ON, 'other', false, 'fox.com 不误判为 X'],

  // AI & Productivity L1 sites
  ['chatgpt.com', '/', ALL_ON, 'chatgpt', true, 'ChatGPT 首页'],
  ['chat.openai.com', '/c/123', ALL_ON, 'chatgpt', true, 'ChatGPT 旧域名'],
  ['chatgpt.com', '/', { chatgpt: false }, 'chatgpt', false, 'ChatGPT 开关关闭'],
  ['claude.ai', '/new', ALL_ON, 'claude', true, 'Claude 新对话'],
  ['claude.ai', '/new', { claude: false }, 'claude', false, 'Claude 开关关闭'],
  ['gemini.google.com', '/app', ALL_ON, 'gemini', true, 'Gemini 应用'],
  ['gemini.google.com', '/app', { gemini: false }, 'gemini', false, 'Gemini 开关关闭'],
  ['www.notion.so', '/page', ALL_ON, 'notion', true, 'Notion 工作区'],
  ['docs.notion.site', '/p', ALL_ON, 'notion', true, 'Notion 公开页'],
  ['my.feishu.cn', '/docx/1', ALL_ON, 'feishu', true, '飞书文档'],
  ['team.larksuite.com', '/wiki/1', ALL_ON, 'feishu', true, 'Lark 国际版'],
  ['github.com', '/laochenjames/CCbuddy', ALL_ON, 'github', true, 'GitHub 仓库'],
  ['github.com', '/', { github: false }, 'github', false, 'GitHub 开关关闭'],
  ['www.binance.com', '/zh-CN/square', ALL_ON, 'binance', true, '币安广场'],
  ['www.okx.com', '/zh-hans/orbit', ALL_ON, 'okx', true, 'OKX 网页端'],
  ['web.okjike.com', '/', ALL_ON, 'jike', true, '即刻网页版'],
  ['www.v2ex.com', '/t/1', ALL_ON, 'v2ex', true, 'V2EX'],
  ['juejin.cn', '/post/1', ALL_ON, 'juejin', true, '掘金'],
  ['www.youtube.com', '/watch?v=1', ALL_ON, 'youtube', true, 'YouTube'],
];

assert.ok(GOLDEN.length >= 25, `黄金表用例数应 >= 25，当前 ${GOLDEN.length}`);

for (const [host, path, sites, expKey, expAllowed, desc] of GOLDEN) {
  assert.strictEqual(XPET.siteKeyOf(host), expKey, `siteKeyOf 失败: ${desc} (${host})`);
  assert.strictEqual(XPET.siteAllowed(host, path, sites), expAllowed, `siteAllowed 失败: ${desc} (${host}${path})`);
}

console.log(`✅ test_sites_golden.js: ${GOLDEN.length} 组黄金表用例全部通过！`);

// Phase 2.4: normalizeDay 回归测试（未知站点 key 保留 + 旧数据兼容）
const withTemp = {
  post: 3,
  seconds: 120,
  bySite: {
    x: { seconds: 60, post: 1 },
    testsite: { seconds: 60, post: 2, like: 5 },
  },
};
const once = XPET.normalizeDay(withTemp);
const twice = XPET.normalizeDay(once);
assert.strictEqual(twice.bySite.testsite.seconds, 60, '未知站点 key seconds 不应丢失');
assert.strictEqual(twice.bySite.testsite.post, 2, '未知站点 key post 不应丢失');
assert.strictEqual(twice.bySite.testsite.like, 5, '未知站点 key like 不应丢失');
assert.strictEqual(twice.bySite.chatgpt.seconds, 0, '缺失的注册站点应补空');
assert.strictEqual(twice.bySite.github.seconds, 0, '缺失的注册站点应补空');
assert.strictEqual(twice.bySite.x.post, 1, '已有注册站点数据应保留');
console.log('✅ test_sites_golden.js: normalizeDay 未知 key 保留与旧数据兼容测试通过！');
