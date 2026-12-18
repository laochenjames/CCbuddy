# CCbuddy 融合版架构交接文档

> **主工作区**：`e:\Doc\Python_daye\CCbuddy\extension`  
> **核心策略**：以成熟的 `CCagentX` 为底座（收录页、设置、皮肤、双语、Grok OAuth / BYOK），嫁接 `CCbd` 的宠物 5 态精灵图、书桌场景与工位卡，彻底剥离所有跨平台网页行为监控。

---

## 一、核心模块清单（`extension/`）

1. **底座（直接复用自 `CCagentX`）**：
   - 收录库与创作工作台：`library.html` / `library.css` / `library.js` / `studio.js` / `split.js` / `workbench-ux.js` / `prompts.js`
   - 皮肤与双语：`themes.css` / `theme-boot.js` / `theme-logic.js` / `popup-themes.css` / `i18n.js` / `_locales/`
   - 模型连接与收录：`background.js`（含 Grok OAuth、BYOK、新增 `CC_GENERATE_PET_PERSONA` 宠物人设生成）、`content.js`、`popup.html/js/css`
2. **陪伴书桌抽屉（`companion_desk.js` / `companion_desk.css`，挂载在 `library.html` 头部「🐾 陪伴书桌」）**：
   - **Chill With You / Body Doubling 5 态状态机**：正常工作（`working`）、定时眨眼（`blink`）、未开番茄钟闲置 90s 发呆（`daydreaming`）、240s 打盹（`sleeping`）、工作中点击喝水并冒泡说一句（`drinking`）。
   - **番茄专注钟**：15/25/45m/正计时，记录今日与累计专注数据到 `ccBuddyFocusStats`。
   - **书桌白噪音**：雨声 / 暖风 / 氛围 3 音轨，优先加载本地 `audio/rain.mp3`、`audio/warm.mp3`、`audio/lofi.mp3`，缺失时自动回退离线 Web Audio。
   - **AI 定制宠物风格**：输入风格描述，调用已连接的 Grok / BYOK 生成低打扰台词库并持久化到 `ccBuddyPetPersona`。
   - **创作工位卡**：一键 Canvas 生成 PNG 工位卡，展示「累计收录灵感 / 已整理分析 / 今日番茄专注 / 累计专注时长」与当前场景/宠物形象。
3. **可选网页纯陪伴桌宠（`pet_widget.js`）**：
   - 默认关闭，可在「🐾 陪伴书桌」中一键开关（`ccBuddyWebPetEnabled`）。
   - **零网页行为监控**：不监听点赞/浏览/停留时长，仅响应左键点击（喝水 + 冒泡）与闲置发呆/打盹。
4. **美术资产（复用自 `CCbd`）**：
   - 11 套场景图：`scenes/*.webp`
   - 7 套 5 态角色精灵：`sprites/`（`chabit`、`chabit2`、`grok`、`deepseek`、`xiaoc9`、`maomao1`、`longniang1`）

---

## 二、语法校验命令

```powershell
cd e:\Doc\Python_daye\CCbuddy\extension; $ok=$true; Get-ChildItem -Filter *.js | ForEach-Object { node --check $_.Name; if($LASTEXITCODE -ne 0){ Write-Output "FAIL: $($_.Name)"; $ok=$false } }; if($ok){ Write-Output "ALL_JS_SYNTAX_OK" }
```
