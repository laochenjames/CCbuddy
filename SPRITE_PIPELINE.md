# CCbuddy 5 帧透明时装精灵图批量处理流程（给新窗口 Agent）

> **工作目录**：`e:\Doc\Python_daye\CCbuddy`  
> **目标**：把 `raw_images\时装图\生成成品\` 下的 5 个角色新时装（`ANI`、`大肥鱼`、`小C`、`猫猫`、`龙娘`）从原始 `.jpeg` 批量抠图、生成 **5 帧透明 `.webp`**，输出到独立目录（例如 `cloud_sprites/`），用于直接上传至云端 CDN `https://ccbuddy.mycici.top/sprites/<roleId>/`。  
> **注意**：`chabit` / `chabit2`（CICI）与 `baozou1` / `baozou2`（暴走）保留原图，**不要替换**。

---

## 一、目录与角色 ID 映射

| 原始素材目录（`raw_images\时装图\生成成品\`） | 对应云端角色 ID 前缀 | 说明 |
| :--- | :--- | :--- |
| `ANI/` | `grok2` ~ `grok12`（及新增编号） | 替换旧版 `grok2+` |
| `大肥鱼/` | `deepseek2` ~ `deepseek11`（及新增编号） | 替换旧版 `deepseek2+` |
| `小C/` | `xiaoc1` ~ `xiaoc13`（及新增编号） | 替换旧版 `xiaoc*` |
| `猫猫/` | `maomao1` ~ `maomao11`（及新增编号） | 替换旧版 `maomao*` |
| `龙娘/` | `longniang1` ~ `longniang13`（及新增编号） | 替换旧版 `longniang*` |

---

## 二、每套时装的目标产物（严格 5 帧透明 `.webp`）

每个 `<roleId>/` 目录下只需保留以下 **5 个文件**（尺寸统一，背景透明，WebP 有损/无损质量约 82~88）：

1. `working_normal.webp` — 平时正常工作（由 `working.jpeg` 抠图生成）
2. `working_closed.webp` — 闭眼工作（用于眨眼动画：若源目录有 `working_closed.jpeg` 则直接抠图；若无则基于 `working_normal.webp` 做眼部闭眼合成或参考 `tools/build_new_sprites.py`）
3. `daydreaming.webp` — 离开/闲置发呆（由 `daydreaming.jpeg` 抠图生成）
4. `sleeping.webp` — 长时间闲置睡觉（由 `sleeping.jpeg` 抠图生成）
5. `drinking.webp` — 点击老铁喝水互动（由 `drinking.jpeg` 抠图生成）

---

## 三、已迁移的本地参考工具（`e:\Doc\Python_daye\CCbuddy\tools\`）

- `tools/build_new_sprites.py`：批量抠图（rembg / 背景去除）、裁切居中、统一画布尺寸与导出 `.webp` 的现成参考脚本。
- `tools/build_pet_assets.py`：早期分层眼部与精灵图构建脚本。
- `tools/optimize_sprites.py`：WebP 体积压缩优化脚本。

---

## 四、给新窗口 Agent 的执行步骤

1. **检查 Python 环境与参考脚本**：
   - 先阅读 `tools/build_new_sprites.py` 和 `tools/optimize_sprites.py`，确认本地 Python 环境中 `Pillow`、`rembg`（或原有抠图依赖）是否可用。
2. **编写/运行批量转换脚本**：
   - 遍历 `raw_images\时装图\生成成品\{ANI,大肥鱼,小C,猫猫,龙娘}\` 下每个子文件夹。
   - 保持每套时装生成上述 5 个 `.webp` 文件到 `e:\Doc\Python_daye\CCbuddy\cloud_sprites\<roleId>\`（不污染 `extension/sprites/`，插件包内只保留 6 套基础本地角色：`chabit`、`chabit2`、`grok`、`deepseek`、`baozou1`、`baozou2`）。
   - 同时输出一份 `cloud_sprites/manifest.json`（记录每个 `roleId` 对应的中文服装名，方便后续同步更新 `companion_desk.js` 中的 `ROLES` 列表）。
3. **抽检与体积优化**：
   - 运行 `tools/optimize_sprites.py` 控制单张 `.webp` 体积在 30KB~80KB 以内，保证云端热更新秒开。
   - 抽查 2~3 套输出图确认边缘抠图干净、无白边、5 帧齐全。
4. **上传云端并同步插件列表**：
   - 将 `cloud_sprites/` 同步上传至服务器 `https://ccbuddy.mycici.top/sprites/`。
   - 如新增了超出原编号范围的时装，同步更新 `extension/companion_desk.js` 中的 `ROLES` 数组并执行 `node --check extension/companion_desk.js`。
