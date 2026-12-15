# v3 · 业火红莲方案册（根入口）

`v3/` 是 v2 原型的多页升级版：18 个静态页、8 章正文、8 张设计图版、整机 2.5D 演示与 YHCharts 图表。
全部离线运行，0 外部请求；首屏不加载图版 / 模型 / 图表，交互后才按需请求。

站点根 `index.html` 跳转到这里；旧地址 `prototype/site-v3/` 保留一个跳转页，旧链接不断。
v2.5 单页方案册（原根 `index.html`）移到根 `classic.html`，旧锚点（`#ch1`…`#appG` 等）仍在。

## 页面

| 页面 | 文件 | 说明 |
|---|---|---|
| 首页 | `index.html` | 三镜头、卷册索引、台账摘要、整机 2.5D 演示 |
| 章页 ×8 | `chapter-01.html` … `chapter-08.html` | 三栏正文 + 图版位 + 整机位 +（1/2 章）图表 |
| 登记控制台 | `register.html` | 418 条登记项，筛选 / 深链 / 抽屉 |
| 决策与风险 | `decisions.html` | D-01–D-27、R-01–R-27，深链与抽屉 |
| 关于 | `about.html` | 数据口径、可访问性与性能说明 |
| 卷页 ×4 | `volume-01.html` … `volume-04.html` | 卷内章节索引 |
| 搜索 | `search.html` | 按卷分片（`search/v1–v4.json`） |
| 404 | `404.html` | 静态错误页 |

章页正文直接来自 `src/content/chapters/ch*.yaml`（v2.5 内容基线），构建时渲染，不手写正文。
`chapter-02.html` 的 2.19 保留了源文件里的「图位占位」说明；资产已就位，但原稿文字不改。

## 本次升级（v2 → v3）

1. **设计图版接入**：8 张 SVG（`assets/plates/`）按章落到第二节之后，替代原「占位契约」。
   图版按需加载：进入视口 240 px 内才注入 `<img>`；小屏容器内横向滚动查看整幅。
2. **整机 2.5D**：首页与 8 个章页都有整机位。组件改编自 `prototype/model-3d/`
   的图层几何与 10 个热点（同一套质量 / 状态口径），CSS 3D + 内联 SVG，**不使用 WebGL**。
   支持拖动、方向键、`+/-` 爆炸、`L` 标注、`F` 降级平铺、视角切换、重置；
   390 宽度下热点重叠时可用热点 chip 列表选择。章内 SVG 图在小屏改为容器内横向滚动，避免整幅压缩后文字不可读。
3. **图表**：`assets/charts/` 复用 `state/research/visual/design-plates/charts/` 的 `YHCharts`
   （SVG、无依赖）。1.7 与 2.19 各回填质量 / 功率 / 成本 / 风险 4 张；1.7 的风险图与质量上限 R-C04 直接相关。
   风险图为 L×I 相对暴露分值，明确标注「非概率」。
4. **补章**：第 2 / 4 / 5 / 7 / 8 章接入，连同 1 / 3 / 6 共 8 章；卷页、搜索分片、登记与决策页同步到 26 项决策。
5. **按需加载与预算**：命令面板 / 移动目录拆成 `assets/b/palette.{js,css}`，首次打开才请求；
   载入器只在首页打包；章页 JS 不再包含目录逻辑。章页 gzip ≤30 KiB，chapter-08 因 20 行评审表单页
   记 40 KiB 例外、chapter-02 因 2.19 结构化记 32 KiB 例外；最大非例外章页 29,017 B（chapter-05）。

### 图版 → 章节

| 章 | 图版 | 内容 |
|---|---|---|
| 1 | `02-exploded` | 分层爆炸与模块清单 |
| 2 | `08-mass` | 质量分配与敏感性 |
| 3 | `06-power-flow` | 功率流与续航 |
| 4 | `07-control` | 控制架构与降级 |
| 5 | `05-thermal` | 热管理与排热能力 |
| 6 | `04-quick-release` | 5 点快拆与 3+2+1 |
| 7 | `03-load-path` | 承力路径与接口载荷 |
| 8 | `01-three-view` | 三视图与总体包络 |

## 构建

依赖 Python 3 + `pyyaml>=6.0`（不依赖 Node 构建）。

```bash
cd v3
python3 tools/build-data.py      # src → assets/data-*.js 与搜索分片
python3 tools/render-chapter.py  # 8 个章页
python3 tools/build-assets.py    # assets/site.{css,js} → assets/b/*（按页拆包）
python3 tools/build-pages.py     # 卷页 / 搜索 / 404
python3 tools/budget.py          # gzip 预算 → evidence/budget.json
```

预览（仓库根目录）：

```bash
python3 -m http.server 8899 --bind 127.0.0.1
# http://127.0.0.1:8899/v3/
```

## 验收

```bash
cd <repo>
BASE=http://127.0.0.1:8899/v3/ \
CHROME=/opt/google/chrome/chrome \
NODE_PATH=$(npm root -g) \
node v3/tools/shoot.mjs
```

产物在 `evidence/`：`report.json`、`budget.json`、39 张截图（1280 / 390 两套）。
当前结果：18 页 × 2 宽度 = 36 项检查，**0 溢出 / 0 console error / 0 外链 / 0 预算失败**；
`Ctrl+K` 命令面板、`Ctrl+B` 收左栏、整机方向键、Esc 关闭均通过；Skip link 是首个焦点，图版链接可 Tab，图表为 `role="img"` 带文字摘要；
`prefers-reduced-motion` 跳过载入器并直接显示正文；`--disable-webgl` 下隐藏 canvas、显示静态海报。

预算（gzip / 页，含 HTML + 首屏 CSS + JS + favicon）：
章页 ≤30 KiB，两处例外：`chapter-08` 因 20 行评审表单页记 40 KiB 上限；
`chapter-02` 因 2.19 结构化为 7 个小节 6 张表，记 32 KiB 上限。
其余最大章页 29,017 B（`chapter-05`），首页 28,241 B；图版、图表、整机、命令面板资源不计入首屏。

## 本轮缺陷修复

1. **登记抽屉可见**：`openDrawer()` 增加 `.is-open`，关闭事件移除；CSS 增加 `dialog.drawer[open].is-open` 高优先级规则，覆盖 `@starting-style` 的 `translateX(102%)`。1280 右侧抽屉、390 底部 sheet 均可见，Esc 关闭后 `visibility:hidden`。
2. **登记深链**：`writeURL()` 不再清空 `location.hash`；`deepLink()` 兼容 URL 编码，载入与 `hashchange` 时按 `#tbd-*` 找到条目、翻到所在页、开抽屉并高亮行。`#tbd-pwr-01`、`#tbd-aero-03` 的 hash、抽屉、高亮均保留。
3. **章页 skip link**：8 个章页改为 `href="#article"`，正文 `article` 加 `tabindex="-1"`。Tab + Enter 后 hash 为 `#article`，焦点落在正文。

回归结果见 `report.json` 的 `repairs` 字段：`repairFailures: []`；抽屉在 reduced-motion 下同样直接可见；`?no-gl=1` 仍显示静态海报；1280/390 无新增溢出。

## 资源与边界

- 改动范围：`v3/` 与 `src/**`（章节注记、决策、风险、迭代记录）；根 `index.html` / `classic.html` / `assets/` 由 `src/build.py` 生成，不手改。
- 图版来源于 `state/research/visual/design-plates/plates/`，原样复制到 `assets/plates/`。
- 图表来源于 `state/research/visual/design-plates/charts/`，原样复制到 `assets/charts/`。
- 整机组件依据 `prototype/model-3d/` 的图层、热点与投影参数改写，未修改原目录。
- 正文中的 `http(s)` 链接在构建时替换为「外链已移除」；SVG 的 `xmlns` 不是请求。
- 已随 v2.7 提交 `main` 并推送，GitHub Pages 自动发布。

## 已知问题

- 2.19 的源稿「图位占位（设计图版 / 3D 渲染待补）」仍按原文渲染；实际图版与整机已接入，待内容线更新源稿。
- 整机热点在 390 宽度下仍会重叠；已用 chip 列表提供等价选择路径。
- 第 8 章源稿存在两个「8.4」小节编号；构建保留原文，锚点用 `s8-4` / `s8-5` 区分。
- headless SwiftShader 下首页 WebGL 会输出 GPU 驱动性能警告（非应用日志、非 error）；真实 GPU 环境通常不出现。
