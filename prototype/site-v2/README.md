# 业火红莲 · 方案册 v2 多页原型

`prototype/site-v2/` — 按 IA 方案 B 的多页原型：首页 + 3 章样张 + 登记控制台 + 决策/风险 + 关于 + 4 个卷页 + 搜索 + 404。视觉以 Active Theory 的体验语言为主体（黑场、镜头、转场、WebGL 场、编辑级排版），红莲概念只做 VI 注入（红 / 黑 / 银、发光红、莲花徽记、技术档案式标注）。

状态：可运行、已实测、已截图。对应源版本 **v2.2 / 2026-12-15**。**未提交、未 push、未发布**；未改 `index.html`、`assets/`、`src/`、`state/` 与共享 YAML。

---

## 1. 打开方式

```bash
python3 -m http.server 8899
# http://127.0.0.1:8899/prototype/site-v2/
```

必须走静态服务器：登记分片、搜索分片用 `fetch`，`file://` 下会失败。

| 参数 | 作用 |
| --- | --- |
| `?skip=1` | 跳过加载器 |
| `?no-gl=1` | 强制隐藏 canvas，验证无 WebGL 降级 |
| `?lite=1` | 低画质：DPR 上限 0.75、余烬 55% |
| `#tbd-pwr-01` | 登记项深链，自动载入全部分片并打开抽屉 |
| `#decisions-D-07` / `#risks` | 决策 / 风险深链 |
| `search.html?q=热管理` | 搜索页带查询进入 |

---

## 2. 页面地图

| 页面 | 文件 | 内容 |
| --- | --- | --- |
| 首页 | `index.html` | 加载器、三镜头（点火 / 索引 / 入章）、卷册索引、整机 2.5D 演示位、台账摘要 |
| 第 1 章 | `chapter-01.html` | 方案总论：6 节、平台要素表、系统架构图（原创 SVG）、设计图版位 |
| 第 3 章 | `chapter-03.html` | 动力与推进：2 节 / 16 小节、18 项指标表、拓扑图、91 条登记 |
| 第 6 章 | `chapter-06.html` | 短时飞行与吸附：9 节、辅助方案判断、16 条登记 |
| 登记控制台 | `register.html` | 418 条，按 9 片懒加载；分组 / P0 / 状态 / 类别 / 搜索、分页、抽屉、深链 |
| 决策与风险 | `decisions.html` | D-01–D-24（4 待决）、R-01–R-26 按章分组 |
| 关于 | `about.html` | 文档控制、数据口径、版本记录、可访问性、原型边界 |
| 卷页 ×4 | `volume-01…04.html` | 每卷章节索引、登记计数、样张入口 |
| 搜索 | `search.html` | 4 个分片（541 条），输入后才请求 |
| 404 | `404.html` | 编号不在册时的兜底与三条出口 |

---

## 3. 交互

### 首页
- 加载器有真实闸门（文档、场景编译、字体、两帧、`load`），带百分比与跳过。
- 三镜头随滚动切相机，也可点「播放镜头」显式回放；出现遮幅、镜头说明与 ESC 跳过。
- 卷册索引悬停 / 聚焦揭示章节，`章节 ＋` 可键盘展开；邻项降对比不位移。
- 整机 2.5D 演示位：滚到附近才加载 `viewer.js` 与 `viewer.css`，可拖动或按左右方向键旋转。

### 章页（三栏）
- 目录随滚动高亮，`Ctrl / ⌘ + B` 收起；390 下进底部 sheet。
- 正文为静态 HTML：指标表保留「待填」红色芯片，图注声明「结构示意」。
- 右栏情境：本页小节、关联决策、风险、登记组；评审模式追加 P0 / 责任人 / 开口决策。
- 每章预留 1 个设计图版位与 1 个整机模型位（见 §4）。
- 打印样式把正文强制为深色，隐藏场景、目录与工具栏。

### 登记控制台
- 418 条来自 `src/register/*/*.yaml`；索引 9 片（每片 50 条），首屏只取第 1 片。
- 首次筛选 / 搜索 / 翻页 / 深链时才并行载入其余分片；抽屉详情按登记组懒加载。
- 筛选写入 URL；结果条数与 `aria-live` 同步；空结果给三条出口。
- 390 下抽屉为底部 sheet；`Esc` 关闭并把焦点还给该行。

### 决策 / 风险、卷页、搜索、404
- 决策支持「全部 / 已决 / 待决」，行点击更新详情并写 `#decisions-D-xx`；风险按章分组，不编造评分。
- 卷页列出每章节数、登记条数、P0 与样张状态；卷 04 链接附录与关于页。
- 搜索：清单 `search/manifest.json` + 4 个卷分片；输入 ≥2 字符才请求，显示「已载入 4 个分片 / 541 条」。
- 404 给出首页、搜索、登记三条出口，不自动跳转。

---

## 4. 图位与 3D / 2.5D 演示位

**首屏不加载大图或模型。** 图位只输出占位框与契约，视觉资产线交付后替换属性即可。

| 组件 | 位置 | 契约 | 加载 |
| --- | --- | --- | --- |
| 设计图版位 | 3 个章页正文（第二节之后） | `data-src` → webp/avif，宽度 ≥1600，16:9 | 进入视口 360px 内加载 `viewer.js`，再请求图片 |
| 整机 3D 位 | 首页 `#assembly` | `data-model` → 本地 glb / 压缩网格；现在是 2.5D 线框 | 同上；`viewer.js` 不创建 WebGL 上下文 |
| 章页模型位 | 章页正文，与设计图版相邻 | 同上，21:9 | 随章页滚动进入视口 |

替换方式：只改 `data-src` / `data-model`；真实模型加载管线监听 `yhhl:load-model` 事件（当前只记录状态，不伪造模型）。2.5D 占位可拖动、可聚焦、左右方向键旋转；reduced-motion 下不自动旋转。加载器在元素进入视口 160px 时才注入资源。

`viewer.js` + `viewer.css` 合计约 3.6 KB gzip，按需加载，不计入首屏预算。

---

## 5. 视觉与 VI

**AT 是主体**：近黑底、超大字号与描边字、极细规则线、编号化索引、摄影机运动、红色只作状态与焦点。

**红莲只做 VI 注入**：主色 `#d8202b`，发光红 `#ff3b30`，银 `#c9ced4`，骨白 `#ece9e3`；八瓣莲花徽记以手写 SVG 出现在页头、页脚、加载器与场景线框中；技术档案标注包括 `SHEET 03 / FIG.02`、角标记、`01 / SOURCE`、`FIG. SLOT` 与「非工程图」声明。

**没有嵌入概念图原图**：两张附件只用于提取配色、莲花形态与档案标注语言；站内 0 张 `<img>`（图位未接入资产）、0 个外链，图形全部为手写 SVG / Canvas / WebGL 几何。

**场景**（`assets/scene.js`，原创）：全屏背景着色器 + 余烬 + 4 个线框批次（莲花、档案环、地面网格、测量线），6 个 draw call。**只首页加载**；章页与台账页使用静态 SVG 线稿 + CSS 渐变，避免每页背 WebGL 运行时。

---

## 6. 技术拆解

- 无框架、无构建依赖；源码 `assets/site.css`、`assets/site.js`、`assets/scene.js`、`assets/viewer.js` 保持可读。
- `tools/build-assets.py` 按页生成 `assets/b/<page>.css|js`：
  - CSS 按选择器分到 base / home / chapter / register / decisions / about / overlay / drawer / palette，再压缩空白与注释。
  - JS 按功能段拼装：core（加载器 / 光标 / 滚动 / 转场 / 菜单 / 索引）+ 当前页模块；无关页面的 `init*` 用空实现占位。
- `data-core` 只在关于页加载；章页、首页、卷页、搜索、404 不背元数据。`scene.js` 只在首页加载。
- 登记索引 9 片 + 详情 34 组；搜索 4 片。全部同源 `fetch`。
- 图位加载器内置于 core：`[data-slot]` 进入 360px 时注入 `viewer.css` / `viewer.js`。
- 转场：内页跳转用 CSS 幕布；无场景 / reduced-motion 时直接跳转。

### 目录

```
prototype/site-v2/
├─ index.html / chapter-01|03|06.html / register / decisions / about
├─ volume-01…04.html / search.html / 404.html
├─ assets/
│  ├─ site.css site.js scene.js viewer.js viewer.css search-page.js
│  ├─ b/<page>.css|js        构建产物（不手改）
│  ├─ data-core.js data-ledger.js data-register.js
│  ├─ data/reg-1…9.json      登记索引分片
│  └─ data/reg/<GROUP>.json  登记详情（34 组）
├─ search/manifest.json + v1…v4.json
├─ tools/
│  ├─ build-data.py build-assets.py render-chapter.py build-pages.py
│  ├─ budget.py shoot.mjs probe.mjs
│  └─ chapter.template.html
└─ evidence/  34 张截图 + report.json + budget.json
```

---

## 7. 数据与构建

```bash
python3 tools/build-data.py        # YAML → data-*.js + 登记分片/详情
python3 tools/build-assets.py      # site.css/site.js → assets/b/*（CSS/JS 分页）
python3 tools/render-chapter.py    # ch1/ch3/ch6 → 3 个章页
python3 tools/build-pages.py       # 卷页 ×4 + 404 + 搜索页 + 搜索分片
python3 tools/budget.py            # 逐页 gzip → evidence/budget.json
CHROME=/opt/google/chrome/chrome node tools/shoot.mjs
```

口径：**4 卷 / 8 章 / 69 节 / 418 登记项 / 129 P0 / 34 组 / 24 决策（20 已决、4 待决）/ 26 风险**。第 3 章 91 条（P0 17），第 6 章 16 条（P0 3），第 1 章暂无登记项。

已知口径漂移：仓库 README / WORKFLOW 曾写 371 / 413 条，本原型以 `src/register` 实际 418 条为准，不改共享文档。

---

## 8. 实测（Chrome 157 headless，SwiftShader）

| 页面 | 视口 | `scrollWidth` | 页面高 | 外部请求 | 控制台错误 |
| --- | --- | --- | --- | --- | --- |
| 首页 | 1280×800 | 1280 | 3419 | 0 | 0 |
| 第 1 章 | 1280×800 | 1280 | 3863 | 0 | 0 |
| 第 3 章 | 1280×800 | 1280 | 8075 | 0 | 0 |
| 第 6 章 | 1280×800 | 1280 | 3470 | 0 | 0 |
| 登记控制台 | 1280×800 | 1280 | 2901 | 0 | 0 |
| 决策与风险 | 1280×800 | 1280 | 1856 | 0 | 0 |
| 关于 | 1280×800 | 1280 | 4315 | 0 | 0 |
| 卷 02 | 1280×800 | 1280 | 1051 | 0 | 0 |
| 搜索 | 1280×800 | 1280 | 800 | 0 | 0 |
| 404 | 1280×800 | 1280 | 800 | 0 | 0 |
| 首页 | 390×844 | 390 | 4460 | 0 | 0 |
| 第 3 章 | 390×844 | 390 | 10517 | 0 | 0 |
| 登记控制台 | 390×844 | 390 | 6164 | 0 | 0 |
| 决策与风险 | 390×844 | 390 | 2401 | 0 | 0 |
| 卷 02 | 390×844 | 390 | 1247 | 0 | 0 |
| 搜索 | 390×844 | 390 | 844 | 0 | 0 |

- 每页 1 个 `<h1>`；`<img>` 0；`<a href^=http>` 0；资源全部同源。
- 移动端首条登记行 542 px；首屏数字 487 px。

### 键盘与降级

| 项目 | 结果 |
| --- | --- |
| 首个 Tab | `跳到正文` |
| `Ctrl K` | 索引打开，输入「登记」剩 3 项 |
| `Ctrl B` | 目录收起，`aria-pressed=true` |
| 搜索「热管理」 | 7 条，`aria-live` 同步 |
| 抽屉 `Esc` | 关闭，焦点回 `.reg-row` |
| reduced-motion | 加载器移除、`scene.running=false`、reveal 直接可见、2.5D 不自动旋转 |
| `?no-gl=1` | canvas 隐藏，静态线稿接管 |
| 2.5D 位 | 可聚焦、左右键旋转；无 WebGL 上下文 |
| 结构 | 地标、`aria-current`、`aria-live`、`role=tablist`、原生 `dialog` 焦点管理 |

---

## 9. 预算（gzip -9，首屏）

| 页面 | HTML | 首屏资源 | 合计 |
| --- | --- | --- | --- |
| 首页 | 6.2 | 23.5 | **29.1** |
| 第 1 章 | 7.5 | 15.7 | **23.2** |
| 第 3 章 | 13.0 | 15.7 | **28.7** |
| 第 6 章 | 7.0 | 15.5 | **22.5** |
| 登记控制台 | 3.2 | 21.9（含首片 2.4） | **25.1** |
| 决策与风险 | 2.8 | 23.7 | **26.5** |
| 关于 | 4.9 | 18.9 | **23.8** |
| 卷 02 | 2.4 | 15.4 | **17.8** |
| 搜索 | 2.2 | 14.0 | **16.2** |
| 404 | 2.0 | 12.6 | **14.6** |

全部 ≤ 30 KB（明细见 `evidence/budget.json`）。控制方式：

1. 场景只在首页；章页 / 台账页用静态线稿，省 8.2 KB。
2. CSS / JS 按页拆分并压缩，避免每页背全部控制台样式。
3. 登记索引 9 片、详情 34 组、搜索 4 片，首屏只取必需分片。
4. `viewer`（图位 / 2.5D）与抽屉样式按需注入。
5. 部署层再开 Brotli（本地 gzip 已达标）；未用 CDN 或外链字体。

运行参数：DPR 上限 2（移动 1.6）、余烬 2600（移动 1100）、6 个 draw call；连续 90 帧超阈值自动降 DPR。SwiftShader 实测约 6.3 fps，只作下限。

---

## 10. 证据

`evidence/` 共 34 张截图 + `report.json` + `budget.json`。重跑：

```bash
CHROME=/opt/google/chrome/chrome node tools/shoot.mjs
python3 tools/budget.py
```

- 1280：首页 / 三镜头遮幅 / 索引 / 整机演示位 / 台账 / 加载器、第 1/3/6 章、章页设计图版位、指标表、拓扑图、登记台 / 抽屉、决策、风险、关于、卷 02、搜索、404、reduced-motion、no-WebGL。
- 390：首页、镜头、第 3 章、目录 sheet、指标表、登记台 / 抽屉、决策、卷 02、搜索。
- `report.json`：逐页宽度 / 高度 / 请求清单 / 外链 / 筛选与抽屉 / 键盘 / 控制台错误 / 预算。

---

## 11. 已知限制

1. 只接第 1、3、6 章；其余 5 章标「待接入」，不伪造正文。
2. 卷 04 附录仅链接关于页，未做 A–G 独立页；`/full/` 打印版未做。
3. 设计图版与 3D 模型只有占位与接入契约，真实 webp / glb 未交付；未实现 glb 加载管线（只发 `yhhl:load-model` 事件）。
4. 登记筛选首次交互会载入其余 8 片（约 17 KB gzip 总量）；首屏只显示第 1 片 50 条，计数按 418 显示。
5. 搜索为子串匹配，无拼音 / 模糊 / 分词；541 条来自章节、小节、决策、风险与登记标题。
6. 截图为软件渲染；未做 VoiceOver / NVDA 真机走查。
7. 2.5D 为示意线框，不是整机工程模型。

---

## 12. 边界与原创

- 只改 `prototype/site-v2/`；未改仓库根 `index.html`、根 `assets/`、`src/**`、`state/**` 与共享 YAML；未提交、未 push。
- 未使用 Active Theory 的代码、着色器、字体、图片、视频、音频或文案；交互结构参照团队既有拆解 `yehuo-v3/web/at-tech/prototype/at/` 与 `yehuo-v3/web/ia/AT-wireframes.html`（IA 方案 B），只延续结论。
- 两张概念图附件仅作 VI 参考，原图仍在 `.attachments/`，站点不引用。
- 场景、拓扑图、架构图、2.5D 线框为结构示意，不对应真实结构、接口或管路。
