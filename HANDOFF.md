# CCbuddy 赛博老铁 · 新窗口交接文档

> **主工作区**：`e:\Doc\Python_daye\CCbuddy`（GitHub：`https://github.com/laochenjames/CCbuddy`，`main` 分支）  
> **定位**：创作者的跨平台本地灵感收录与赛博老铁沉浸陪伴（`CCagentX` 成熟工作台底座 + `CCbd` 陪伴老铁/场景/老铁卡，零网页行为监控）。

---

## 一、核心架构与文件清单（`extension/`）

1. **灵感收录与工作台（底座）**：
   - `library.html` / `library.css` / `library.js` / `split.js` / `studio.js` / `workbench-ux.js`
   - `split.js`：左侧导航 + 折叠「模型授权与 API Key」+ 快捷开关；右列 AI 分析框滚到底/顶前严格只滚内层，滚到尽头后继续滚带动外层页面。
   - `studio.js`：已移除经验值与等级体系，保留「近 7 天」灵感收录/合成产出概览 + 数据分析入口 + 网页老铁开关与模式（先开总开关再选模式）。
   - `themes.css` / `theme-boot.js` / `theme-logic.js` / `popup-themes.css`：4 套主题（`mono` / `anime` / `obsidian` / `editorial`），宽屏设置页自适应双列网格。
2. **赛博老铁悬浮球与陪伴面板（`companion_desk.js` / `companion_desk.css` / `audio_catalog.js`）**：
   - **内外完全统一**：`manifest.json` 在 X（`x.com`/`twitter.com`）和知乎（`zhihu.com`）直接加载同一套 `companion_desk.css` + `companion_desk.js`，跨页面实时同步开关、形象、天气、人设、大小与主题（`ccBuddyTheme`）；支持 **`Alt+P` 老板键** 一键隐藏/显示。
   - **四边吸边缩进**：拖到屏幕上下左右任意边缘（32px 内）自动吸边，移开立刻缩成统一 `24×64px` / `64×24px` 小条（带防抖冷却），悬停弹出。
   - **5 态状态机**：默认 `daydreaming`（发呆）→ 点击番茄钟开始进入 `working`（工作 + 自动眨眼）→ 未开番茄钟且窗口失焦满 120s 进入 `sleeping`（打盹）→ 点击老铁进入 `drinking`（喝水 3s + 气泡回应）。
   - **每日轮流解锁**：安装时记录 `ccBuddyInstalledAt`，每角色初始套（`chabit`、`chabit2`、`baozou1`、`baozou2`、`grok2`、`deepseek2`、`xiaoc1`、`maomao1`、`longniang1`）第 0 天可用；其余 89 套云端时装按安装天数 **每天解锁 1 套、5 角色轮流解锁**。
   - **天气与换装双开关**：`ccBuddyAutoScene`（天气按本地时间自动切换）、`ccBuddyAutoOutfit`（固定角色随机换装，仅从已解锁中选）。
   - **番茄钟 + 云端音乐/白噪音**：支持自定义分钟（1~180m）；10 首 Lo-Fi 音乐 + 5 个白噪音（4 首真 mp3 + 1 个离线 Web Audio 篝火），带进度条与云端 `catalog.json` 热更新。
   - **4 套主题老铁卡**：置顶「生成老铁卡」按钮，1200×675 高清 Canvas，支持暗夜/黑白/动漫/纸感切换、一键复制图片与下载 PNG。
3. **推文分析、引用评论与作者档案（`prompts.js` / `background.js` / `content.js` / `content_zhihu.js`）**：
   - 6 个分析视角：`money`（赚钱）、`invest`（交易）、`learn`（AI）、`reply`（互动，已用新版情绪价值+真人对话 Prompt）、`quote`（引用评论，犀利分析+3 条引用草稿）、`custom`（自定义）。
   - Prompt 独立文档：[PROMPT_REPLY.md](file:///e:/Doc/Python_daye/CCbuddy/PROMPT_REPLY.md)、[PROMPT_ALL_LENSES.md](file:///e:/Doc/Python_daye/CCbuddy/PROMPT_ALL_LENSES.md)。
   - **作者档案**：`ccAuthorProfiles`（最多 300 位），分析推文时自动注入 `<author_profile>`，分析后按设置周期（7 天 / 14 天）后台调用 Grok 联网更新。
   - **定向本地活跃时长**：`background.js` 事件驱动时间戳差值法（零 `setInterval`），严格白名单（`x.com` / `zhihu.com` / `library.html`）+ 60s `chrome.idle` 空闲剔除 + 失焦停表。

---

## 二、云端资产服务器（`ccbuddy.mycici.top`）

- **SSH**：`root@77.237.232.33`（端口 `22`）
- **目录**：`/opt/ccbuddy-assets/`
  - `sprites/`：94 套重抠 5 帧透明 `.webp` 时装 + `versions.json`
  - `audio/lofi/`：10 首真 `.mp3`（`coffee_shop.mp3` 等）
  - `audio/ambient/`：4 个白噪音 `.mp3`（`rain.mp3`、`forest.mp3`、`ocean.mp3`、`cafe.mp3`）
  - `catalog.json`：素材热更新清单（服装 `roles`、天气场景 `scenes`、音乐 `lofi`、白噪音 `ambient`、老铁气泡台词 `persona`、快捷人设预设 `stylePresets`，每 30 分钟同步，无需重打包）
  - `prompts.json`：AI 与业务热更新清单（系统提示词、各视角模板 `templates`、`deepReqs`、动态分析视角 `lenses`、默认模型 `models`、X 选择器兜底 `selectors`，每 30 分钟同步，无需重打包；本地模板见 `tools/remote_configs/`）
- **GitHub Pages**：`CNAME` = `buddy.mycici.top`

---

## 三、开发规范与语法校验命令

- **每次修改 JS 后必跑语法校验**：
  ```powershell
  cd e:\Doc\Python_daye\CCbuddy\extension; $ok=$true; Get-ChildItem -Filter *.js | ForEach-Object { node --check $_.Name; if($LASTEXITCODE -ne 0){ Write-Output "FAIL: $($_.Name)"; $ok=$false } }; if($ok){ Write-Output "ALL_JS_SYNTAX_OK" }
  ```
- **打包注意**：`raw_images/`、`cloud_sprites/`、`tools/`、`promo/`、`store_assets/` 均在 `extension/` 外，Chrome 扩展加载目录始终为 `e:\Doc\Python_daye\CCbuddy\extension`。
