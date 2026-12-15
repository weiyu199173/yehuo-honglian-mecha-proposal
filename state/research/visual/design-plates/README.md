# BA-A 设计图版与图表系统

外骨骼方案册（业火红莲 BA-A）的视觉研究产物：8 张技术档案式 SVG 图版、1 套无依赖图表组件、1 个图版画廊页，以及配套截图。所有内容离线可用、0 外部请求，不修改共享 YAML / `index.html` / `assets/`，未提交、未 push。

- 日期：2026-12-15
- 状态：研究稿 / 未入基线
- 视觉：红 / 黑 / 银 + 发光红，莲花徽记，技术档案式标注
- 入口：[`index.html`](index.html)（图版画廊）、[`charts/charts-demo.html`](charts/charts-demo.html)（图表组件演示）
- 模型原型：[`../../../../prototype/model-3d/`](../../../../prototype/model-3d/)

## 1. 目录

```
design-plates/
├── index.html                  图版画廊 + 图表嵌入示例 + VI 规范
├── facts.json                  事实基线（V/E、来源、派生关系）
├── plates/
│   ├── 01-three-view.svg       正 / 侧 / 背三视图与总体包络
│   ├── 02-exploded.svg         分层爆炸与 9 模块清单
│   ├── 03-load-path.svg        承力路径与 3+2+1 接口载荷
│   ├── 04-quick-release.svg    5 点快拆剖面与背板布局
│   ├── 05-thermal.svg          热管理回路与排热能力
│   ├── 06-power-flow.svg       行走功率流与续航
│   ├── 07-control.svg          五层控制架构与降级
│   └── 08-mass.svg             质量分配与载体敏感性
├── charts/
│   ├── charts.css              组件样式（暗场默认 / 纸面可切换）
│   ├── charts.js               纯 SVG 渲染器（bar / line / range / sankey / table）
│   ├── chart-data.js           图表数据（与 facts.json 同源）
│   └── charts-demo.html        全组件演示（含纸面 / 暗场切换）
├── shots/                      1280 / 390 截图
└── README.md
```

## 2. 预览

在仓库根目录起静态服务器：

```bash
python3 -m http.server 8899
```

- 图版画廊：`http://127.0.0.1:8899/state/research/visual/design-plates/index.html`
- 图表演示：`http://127.0.0.1:8899/state/research/visual/design-plates/charts/charts-demo.html`
- 单张图版：直接打开 `plates/01-three-view.svg` … `plates/08-mass.svg`
- 模型原型：`http://127.0.0.1:8899/prototype/model-3d/index.html`

图版与图表都不依赖服务器端能力；`file://` 直接打开也可用。画廊里的图版灯箱、`?view=plates` / `?view=charts` / `?view=system` / `?view=data` 过滤参数只用于预览与截图。

## 3. 图版清单

| # | 图版 | 主要内容 | 关键数字 |
|---|---|---|---|
| 01 | 三视图与总体包络 | 正 / 侧 / 背；壳体 0 执行器；3+2+1 接口与 5 点快拆位置 | 127 kg 典型；125–140 包络；1810 / 600 / 380 / 470 mm（E，NTS） |
| 02 | 分层爆炸与模块清单 | 9 个可分离模块；中央幽灵装配体；质量闭合 | 壳体 66.0 kg（E）；快拆 7.0 kg（V）；整机 127.0 kg（V） |
| 03 | 承力路径与接口载荷 | 肩背 → 背架 → 髋 → 快拆 → 骨盆；接口放大 | 1.25 kN（V）；单侧 3.1 kN（E）；0.47 kN·m（E） |
| 04 | 5 点快拆与 3+2+1 | A–A 剖面、背板内侧布局、拆装顺序 | 3 锥面 / 2 锥销 / 1 防错（V）；5 点 7.0 kg（V）；±0.05 mm（E） |
| 05 | 热管理与排热能力 | 液冷回路、能力 vs 负荷、温度链 | 2.0 m²（V）；440 / 880 / 1600 W（V）；305 W 行走热（E） |
| 06 | 功率流与续航 | 行走 900 W 桑基、模式表、能量账本 | 3 kWh / 15 kg（V）；0.9 kW 行走（E）；6 kW 峰值（E）；100 A（V，派生） |
| 07 | 控制架构与降级 | 任务 / 智能 / 运动 / 实时 / 执行五层；独立安全层 | 1 kHz / 500 Hz / <10 ms（E）；Orin NX 100 TOPS（V）；壳体 0 执行器（V） |
| 08 | 质量分配与敏感性 | 分项堆叠、壳体 / 载体 / 余量、载体敏感性 | 127.0 kg（V）；余量 16.0 / 24.2%（E）；140 上限 ⇒ 载体 ≤58 kg（V，派生） |

每张图版都是 1600 × 1000 的独立 SVG，含外框、角标、图例、标题栏、第一角投影说明；文字使用系统字体，不嵌入外网字体。图版内 V / E 标记与画廊、图表一致。

## 4. 图表组件

`charts.js` 暴露 `window.YHCharts.mount(el, spec)`，按容器宽度重绘（`ResizeObserver`），不依赖 ECharts / D3 / 外部字体。

支持的 `type`：

- `bar`：横向柱状，支持 `unit`、`max`、`total`、`labelWidth`、V/E 标记；
- `line`：折线 / 面积，支持 `xMax`、`yMax`、`xLabel`、`yLabel`、`note`；
- `range`：区间条（min–max），用于成本结构、三案 BOM；
- `sankey`：四列能流桑基，节点 / 链路按 W 比例；
- `table`：可访问表格，支持数字列、状态列、合计行。

最小嵌入示例：

```html
<link rel="stylesheet" href="charts/charts.css">
<script src="charts/chart-data.js"></script>
<script src="charts/charts.js"></script>

<div class="yh-chart">
  <div class="yh-chart__head"><div class="yh-chart__title">整机质量分项</div></div>
  <div class="yh-chart__body" id="mass-bar"></div>
</div>

<script>
  YHCharts.mount(document.getElementById('mass-bar'), {
    type: 'bar', unit: 'kg', max: 128, total: 127,
    items: YH_DATA.mass.items
  });
</script>
```

纸面主题：在 `.yh-chart` 上加 `data-theme="paper"`（`charts-demo.html?theme=paper` 可预览）。图表示例页包含质量、功率、成本、风险、桑基五组，以及暗场 / 纸面切换。

## 5. VI 令牌

| 名称 | 值 | 用途 |
|---|---|---|
| 业火红 | `#C8102E` | 标志、章节号、关键结论；暗场仅大字号 |
| 业火红 · 发光 | `#FF3A24` | 暗场小字、承力 / 热流、交互态 |
| 炽焰橙 | `#FF6A13` | 能量、热、渐变辅助 |
| 熔金 | `#E0A526` | 数值高亮、E 估算、待确认 |
| 冷钢青 | `#37D3E8` | 接口、数据、V 已核 |
| 深空黑 | `#0B0D12` | 暗场底、图版底 |
| 钛灰 | `#8B9199` | 次级文字、结构线 |
| 冷光白 | `#F4F5F7` | 暗场标题与正文 |

- 字体：中文系统黑体（苹方 / 思源黑体 / Noto Sans CJK），数字与编号用 JetBrains Mono 或系统等宽；不引入外网字体。
- 栅格：桌面 1440 / 12 栏 / gutter 24 / margin 96；手机 390 / 4 栏 / gutter 16 / margin 20。
- 图版画布：1600 × 1000 / 40 px 内边距 / 20 与 100 px 网格 / 右下标题栏 / 左下 V·E 图例。
- 状态：V = 已核 / 基线或可直接复算；E = 估算 / 待验证。V 不等于第三方独立复核，E 不当定值引用。
- 动效：页面只做入场与悬停；图版默认静态；`prefers-reduced-motion` 关闭位移与自动播放。

## 6. 事实基线（摘要）

`facts.json` 是完整登记表；`charts/chart-data.js` 是图表子集，两处数值必须同步。

| 项 | 数值 | 档 | 来源 / 说明 |
|---|---|---|---|
| 整机典型质量 | 126–129 kg | V | BA-A 基线 |
| 整机包络 | 125–140 kg | V | 140 为单一硬上限（暂定） |
| 壳体执行器 | 0 | V | 关节由载体提供 |
| 接口 | 3 锥面 + 2 锥销 + 1 防错 | V | BA-A |
| 快拆 | 5 点 / 7.0 kg | V | 分钟级拆装 |
| 能源 | 15.0 kg / 3.0 kWh | V | 200 Wh/kg 包级（派生） |
| 行走扭矩 | 330 / 290 / 350 N·m | V | 按髋 / 膝 / 踝映射；如基线定义不同改 `facts.json` 一处 |
| 换热面 / 排热 | 2.0 m² / 440 / 880 / 1600 W | V | 自然 / 行走 / 液冷阈值 |
| 整机自重 | 1.25 kN | V | 127 kg × 9.81 |
| 单侧设计载荷 | 3.1 kN | E | 动载 2.5×、单支撑包络 |
| 背架弯矩 | 0.47 kN·m | E | 0.15 m 偏置 |
| 质量分项 / 余量 | 66.0 / 16.0 kg | E | 余量 24.2%（D-20 15–25%） |
| A 案 BOM | 31.0–79.1 万元 | E | cost-01，未询价 |
| 控制实时性 | 1 kHz / 500 Hz / <10 ms | E | control-01，待实测 |
| 风险暴露 | 12–20 分 | E | 评审用相对分值，非概率 |

## 7. 验证

- **0 外链**：`grep -rIn "https\?://" …` 除 SVG `xmlns` 外无命中；无 CDN、无外部字体、无远程图片。
- **双宽**：1280 与 390 截图见 `shots/`；390 下图版使用横向滚动容器（`min-width: 900px`），页面本身无横向溢出。
- **图表**：`ResizeObserver` 按容器宽度重绘；暗场 / 纸面两套令牌；表格与图共用 `chart-data.js`。
- **SVG 渲染**：8 张图版在 Chrome 142 headless 下逐张渲染通过；`viewBox` 与 `width/height` 同时给出，`<img>` 嵌入不依赖脚本。
- **体积（gzip）**：图版 4.6–7.5 KB/张；`charts.js` 5.1 KB；`charts.css` 1.5 KB；画廊 HTML 13.1 KB。图版 02 未压缩 160 KB，因为 9 个裁剪重复了模块路径；gzip 后 7.5 KB，可接受。
- **边界**：图版只写 `state/research/visual/design-plates/`；模型只写 `prototype/model-3d/`；未改 `src/**`、共享 YAML、`index.html`、`assets/`；未提交、未 push、未发布。

## 8. 截图

| 文件 | 内容 |
|---|---|
| `shots/1280-hero.png` | 画廊首屏 1280 × 900 |
| `shots/1280-plates.png` | 图版区 1280 × 1300（图版 01 完整、02 开头） |
| `shots/1280-charts.png` | 图表演示 1280 × 900（首屏质量区） |
| `shots/1280-sankey.png` | 桑基图单独预览 1280 × 900 |
| `shots/1280-paper.png` | 图表纸面主题 1280 × 900 |
| `shots/390-hero.png` | 画廊首屏 390 × 844 |
| `shots/390-plates.png` | 图版区 390 × 1150（横向滚动 + 提示） |
| `shots/390-charts.png` | 图表演示 390 × 844 |

## 9. 已知边界 / 下一步

- 三视图尺寸是包络示意（NTS）；只有质量、能源、热能力、扭矩是基线数字。
- 03 图只剖到 2 个锥面，第 3 个在剖切面外；04 图背板布局为示意，不是生产图。
- 热负荷按模式估算；440 / 880 / 1600 W 是排热能力，不是负荷。
- 成本未发 RFQ；风险分为评审用相对分值。
- 扭矩顺序默认“髋 / 膝 / 踝”；若 BA-A 定义不同，只改 `facts.json` 与该表的说明。
- 图版 02 的 9 个裁剪重复了模块路径，后续可改为 `<defs>` + `<use>` 压缩未压缩体积。
- 390 下图版采用横向滚动而非重排；如需要手机端可读的“单栏图版”，应另做移动版图版，而不是缩放 1600 画布。
