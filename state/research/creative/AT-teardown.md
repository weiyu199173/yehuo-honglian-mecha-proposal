# Active Theory 体验语言 · 技术拆解与三套复刻方案

- 对象：`https://activetheory.net/`（当前线上版本，HTML `last-modified: 2026-11-25 19:01:30 GMT`）
- 日期：2026-12-15（Asia/Shanghai）
- 方法：真实 HTTP 访问与响应头记录 + 首页 HTML / 应用 bundle / UIL 参数文件静态分析 + 无头浏览器实际访问 + 公开访谈与奖项资料交叉核对
- 关联产物：`prototype/at/`（可运行首页与内页样例）、`prototype/at/evidence/`（实测截图与 JSON）、`prototype/at/tools/measure.mjs`（CDP 实测脚本）
- 边界：只做体验语言与工程方法研究；**不复制对方代码、着色器、字体、图片、视频、音频与文案**。本文引用的标识符、尺寸与数值仅用于分析。

---

## 0. 结论先行

1. Active Theory 的“电影感”不是一个特效，而是**一条连续的 3D 舞台 + 编辑级 DOM 排版 + 事件驱动的加载与相机转场 + 自定义光标/声音**共同构成的体验语言。页面不是“翻页”，而是“摄影机在场景里移动”。
2. 技术底座是自研 JavaScript 框架 **Hydra**（不是开源 Hydra 视频合成器），配合自研 WebGL2 渲染器、GLUI 可视化场景编辑、UIL 参数转储、KTX2/Draco 资产与 UnrealBloom 后处理。公开访谈明确说明 Hydra 是内部框架。
3. 它的强项是**场景调度、资产管线与 GPU 分级**；弱项是**可访问性**：`user-scalable=no`、全局 `user-select:none`、bundle 中没有任何 `prefers-*` 查询、无 reduced-motion、Awwwards 可访问性分项仅 6.40/10。
4. 降级是**硬闸门**：WebGL 缺失、GPU 在黑名单、浏览器版本过低或命中 `?unsupported` 时，直接跳到静态 `unsupported.html`（196,572 B 背景图 + 一行提示），没有“低质量但可继续”的中间层。
5. 对本项目的建议：**方案 A（可行性）立即落地**——复刻体验语言，不复制引擎；**方案 B（突破）只做可复用的小型场景运行时与数据接口**；**方案 C（猜想）不进入本期范围**。

---

## 1. 证据与访问记录

### 1.1 一手证据（2026-12-15 实测）

| 证据 | 观察值 | 说明 |
| --- | --- | --- |
| `GET /` | `HTTP/2 200`，HTML 11,445 B；Brotli 2,974 B | 单页应用外壳；`last-modified 2026-11-25` |
| `assets/js/app.1795632580760.js` | 1,821,339 B；Brotli **348,347 B**；gzip 434,718 B | 主 bundle，含 Hydra、渲染器、UI、音频、多人 |
| `assets/data/uil.1795632580760.json` | 223,372 B；Brotli **19,781 B** | UIL 参数转储：2,593 个键 |
| 字体 `NBArchitektStd-Regular.woff2` | 19,428 B，`cache-control: immutable, max-age=31536000` | 自托管商用字体，三档字重 |
| 字体 `NBArchitektStd-Bold.woff2` | 18,972 B | 同上 |
| `unsupported.html` | HTML 1,834 B；背景图 `unsupported-bg.jpg` 196,572 B | WebGL/GPU/版本不满足时的静态降级页 |
| 资产清单（bundle 内 `filename/bytes` 记录） | **351 条，合计 175.33 MB** | 不是首屏加载量，是全站资产池 |
| 资产类型 | JSON 109.78 MB / PNG 30.01 MB / BIN 17.63 MB / JPG 14.85 MB / KTX2 3.07 MB | JSON 内含大量场景几何与烘焙数据 |
| 无头浏览器访问 | Chrome 157 + SwiftShader 被判定不支持，重定向 `/unsupported` | 沙箱无可用 GPU；见 1.3 限制 |

响应头补充：HSTS、`x-frame-options: DENY`、`x-content-type-options: nosniff`；静态字体/图片一年 immutable，JS 一小时。JS 使用 Brotli，首屏壳层约 **2.97 KB HTML + 348 KB JS + 19.8 KB UIL + 约 58 KB 三档字体 ≈ 429 KB**（未计场景网格、纹理与视频）。

### 1.2 公开资料

| 来源 | 关键信息 | 用途 |
| --- | --- | --- |
| Webby Awards《Active Theory v5》访谈 | 站点用 WebGL + 内部 JavaScript 框架 **Hydra**；ATv5 原计划 3 个环境，最终做了 **8 个 3D 环境**；场景转场用于讲故事；Venice Beach 与 Amsterdam Canals 是环境灵感 | 确认 Hydra 身份、场景数量与转场意图 |
| Awwwards《Active Theory V6》 | SOTD 7.95/10；Dev Award 7.92；分项：Semantics 7.20、Animations **9.60**、Accessibility **6.40**、WPO 8.60、Responsive 8.00、Markup 7.20；V6 带来新渲染技术、AI chat、multiplayer | 第三方对动画/性能/可访问性的量化评价 |
| webgpu.com 案例页 | 自研 Hydra 是完整 3D 引擎，带可视化 GUI；状态化/函数式；**桌面 LCP 约 1.3 s**；Draco 压缩网格、视频懒加载 | 性能与编辑器能力的交叉证据（第三方，未独立复测） |
| Awwwards《Active Theory v4》 | v4 首页是 5 段重复小巷几何的无限旅程，场景颜色取自视频帧平均色 | 体验语言的历史连续性：相机旅程 + 视频驱动的色彩 |

### 1.3 访问限制（必须如实记录）

本次沙箱只有 SwiftShader 软件光栅化，没有可用 GPU。Chrome 能创建 WebGL2 上下文，但站点通过 GPU 黑名单/渲染器判断后跳转到 `/unsupported`，因此**未能取得正常 WebGL 首页的动态画面**。这不影响对 HTML、bundle、UIL、响应头与降级页的分析；但“真实观感”部分依赖公开访谈与奖项描述，已在文中标注来源。`/unsupported` 的截图与源码是真实访问结果，也正好构成降级策略的一手证据。

---

## 2. 十个维度拆解

### 2.1 加载：把“等待”做成品牌时刻

- 加载器不是简单转圈，而是**分阶段门控**：代码里至少登记了 5 个加载门（初始 2 个、`FXScroll/firstScene`、`ContactUI/ready`、`NavUI/ready`），另有 GLUI 加载片段就绪后触发一次。进度来自真实子系统完成度，而不是纯定时器。
- 视觉上是一个 **16 行 × 30 列的 `/` 字符矩阵**：随百分比从左上向右下填充；每两帧把部分字符替换成当前百分比数字；外层用 `radial-gradient(black 49%, transparent 50%)` 做圆形遮罩，形成“扫描显影”的感觉。
- 排版参数可精确读到：背景层 13 px、`#81ecfe`；数字层 16 px、`#e0fff6`；`letter-spacing: 0.1em`；加载器以约 **12 fps** 刷新，刻意低于主渲染帧率，制造终端/仪表的颗粒感。
- 场景资源与 UI 资源分阶段放行：先壳层，再首个场景，再 Contact/Nav UI，最后 GLUI。这样即使场景很重，品牌界面先出现，用户不会面对纯黑屏。
- 没有发现“跳过加载”或“低质量先看”的分支；加载器完成即进入主场景。

**可复刻点**：真实门控 + 低帧率字符/数字显影 + 极窄字距。**不要复刻**：他们的字符矩阵尺寸、配色与具体文案。

### 2.2 场景：一个连续的舞台，而不是一组页面

- 根节点 `#Stage` 固定全屏，`html/body` `overflow:hidden`、`touch-action:none`、背景纯黑；所有内容在舞台内由相机与图层组织。
- UIL 中可读到 **16 组命名相机配置**（66 个 `CAMERA` 参数键），每组包含 `position / lookAt / fov / lerpSpeed / moveXY / wobbleStrength` 等参数。例如首页 `fov 30`、`position [0,2,40]`、`lookAt [0,4.59,0]`、`lerpSpeed 0.1`；Work 页 `fov 35`、`lerpSpeed 0.07`；CleanRoom `fov 30`、`lerpSpeed 0.08`。
- 场景 token 包括 `Home / homeScene / Work / WorkDetail / WorkDetailParticles / About / Contact / ContactUs / Footer / CleanRoom / TreeScene / ParticleTest / JellyfishDemo / particleTest`。公开访谈说 ATv5 有 8 个环境；当前版本的 UIL 中仍能读到这些场景 token，具体环境数量未逐一验证。
- 场景不是纯背景：`NavUI`、`ChatUI`、`LoaderGLUI` 都是 GLUI 片段，导航与聊天也参与 3D/GL 层；同时有 `GLA11y` 把 3D 文本镜像成隐藏 DOM，供读屏与 SEO 使用。
- 相机带 `wobbleStrength`（如 0.1）和鼠标 `moveXY`，形成细微漂浮与视差；这比“鼠标跟随大位移”更克制，是电影感的重要来源。
- 54 个着色器/材质组，包含 `HomeLogoShader`、`FloorShader`、`WallShader`、`JellyShader`、`WorkGlassShader`、`TreeWaterShader`、`ChainShader`、`UnrealBloomComposite` 等；说明场景由大量专用材质拼成，而不是一个通用 PBR 走天下。

**可复刻点**：一个固定舞台 + 少量相机状态 + 轻微 wobble/视差。**不要复刻**：他们的场景几何、贴图、品牌符号与 54 组材质。

### 2.3 WebGL / Hydra：自研引擎 + 数据驱动的场景参数

- Hydra 是 Active Theory 从 Flash→HTML5 时期演化来的内部框架，公开访谈与案例页均确认。bundle 中可见 `Class(function Hydra())`、`Render` 循环、`Component` 生命周期、`HydraObject` DOM 抽象、`GLUI` 编辑器、`hydra_progress / hydra_complete / hydra_visibility / hydra_webgl_context_loss` 事件总线。
- 渲染器优先 **WebGL2**，同时保留 WebGL1 路径（`forceWebGL1`、`?compat` 查询）；扩展探测包括 ASTC/ETC/BPTC/S3TC、浮点纹理、`OES_vertex_array_object`、`ANGLE_instanced_arrays`、`OVR_multiview2` 等。
- 几何与纹理管线：Draco 压缩网格、KTX2/Basis 压缩纹理、实例化、视锥剔除、遮挡查询（`ANY_SAMPLES_PASSED_CONSERVATIVE`）；后处理包含 UnrealBloom、DOF、体积/合成 pass。
- 场景参数存在 UIL JSON 里：2,593 个键，其中 `MESH` 333、`INPUT` 1,266、`CAMERA` 66；参数名直接对应 shader uniform（如 `uColor0`、`uPhong`、`uFresnelPow`、`uDistortStrength`）。这说明美术可以在 **GLUI 可视化界面**里调场景，不需要改代码。
- `?p=` 查询会进入 Playground/GLUI 模式，说明线上包与编辑器共用一套运行时；这对“设计—实现—验收”协作非常关键。

**可复刻点**：参数与代码分离、相机/材质注册表、可视化调试入口。**不要复刻**：Hydra 本身、其 GLUI 代码与 UIL 数据。

### 2.4 转场：相机插值，不是页面滑入

- 转场的核心是 `lerpSpeed`：相机位置/朝向每帧向目标状态插值（0.07–0.1 量级），因此切换是“摄影机运动”，不是 CSS 位移。
- 场景切换时，旧场景组、粒子、后处理参数一起过渡；UIL 里甚至能看到 `WorkCompositeuTransition` 这样的转场 uniform。
- 路由变化（hash / pushState）只改变状态，真正发生在画面里的是相机与场景组的进入/退出。
- 加载器到主场景的交接也是“舞台揭幕”：门控完成后才放行首场景，避免相机在资源未就绪时穿帮。

**可复刻点**：用滚动进度或路由状态驱动相机目标，再用阻尼插值；跨文档时用一层可中断的“幕布”承接。**不要复刻**：他们的具体相机轨迹与场景内容。

### 2.5 导航：极简 DOM 标签 + 3D 交互 + 路由器

- 导航文本极少：`Work / About / Contact / Home / Footer` 等；`NavUI` 是 GLUI 片段，说明导航视觉可能由 GL 层合成，DOM 侧另有可点击/可访问的镜像（`GLA11y` / SEO 链接）。
- 路由同时支持 hash 与 `history.pushState`；bundle 中有 `HASH_UPDATE` 事件与 `Router` / `ViewState` 类。
- 键盘处理存在（`Tab`、`ArrowUp/ArrowDown`、`Esc`），但 3D 场景的主要交互仍依赖指针；`Interaction3D` 做 raycast、hover cursor 与点击回调。
- V6 还加入了 AI chat 与多人 WebSocket（`ChatUI`、`GameCenter`、`multiplayer_*` 事件），导航不再只是链接，也可以是自然语言指令与在场感。

**可复刻点**：少而大的导航、真实链接、键盘可达、hover 光标语义。**不要复刻**：AI/多人后端（本期 0 外链，不需要）。

### 2.6 排版：把字体当作场景材质

- 自托管 **NB Architekt Std** 三档字重（Regular/Light/Bold），woff2 约 19 KB/档；几何感强、字距紧，适合做超大标题与微型标签的强对比。
- 典型层级：超大标题（接近满屏） + 8–11 px 的全大写标签 + 0.1em 左右字距 + 高对比黑白 + 橙/青点缀。加载器里 13 px 与 16 px 的两层文字就是典型。
- 文字既可以是 DOM，也可以是 GLText/纹理；DOM 负责可读性与可访问性，GL 负责透视、模糊、叠加与场景融合。
- 风险：大量 8–10 px 标签在移动端与低视力用户下可读性差；`user-scalable=no` 又禁止缩放，放大了这个问题。

**可复刻点**：大/小极端对比、全大写小标签、紧字距、文字与场景叠压。**不要复刻**：NB Architekt 字体文件（商用授权）与他们的具体字阶。

### 2.7 音效：48 kHz WebAudio + 3D 声场 + 对象池

- 音频上下文固定 48 kHz；支持 `Audio3D`、AVF/NBuffer 等 3D 音频后端；SFX 用 `ObjectPool` 复用，避免频繁创建节点。
- 有 `visibilityMuted` / focus 处理：失焦或页面隐藏时自动静音/暂停，回来再恢复；移动端有解锁流程（用户手势后 resume）。
- 声音默认不大规模自动播放；交互（hover/click/进入）驱动短音效，环境声在进入后渐入。
- 没有发现 `prefers-reduced-motion` 与声音的联动；这与整体 a11y 缺失一致。

**可复刻点**：默认静音、手势解锁、失焦静音、短音效 + 低频环境层。**不要复刻**：他们的音源与音效设计。

### 2.8 性能：重资产 + 强分级

| 指标 | 观察/来源 | 判断 |
| --- | --- | --- |
| 首屏壳层 | HTML 2.97 KB br + JS 348 KB br + UIL 19.8 KB br + 字体约 58 KB | 约 429 KB，尚未计场景资产 |
| 全站资产池 | 351 条 / 175.33 MB | 靠懒加载、按场景分组、视频预览控制首屏 |
| 桌面 LCP | 约 1.3 s（webgpu.com，第三方，未独立复测） | 与 Draco、视频懒加载、壳层优先一致 |
| Awwwards WPO | 8.60/10 | 第三方评价偏正面 |
| GPU 分级 | 内置 Apple GPU 型号/屏幕高度/DPR 映射、GPU 黑名单 | 按设备能力调整质量 |
| 渲染优化 | 实例化、视锥剔除、遮挡查询、KTX2、Draco、Bloom/DOF pass | 典型高性能 WebGL 管线 |
| 首屏风险 | 1.8 MB JS（未压缩）、着色器编译、场景切换 | 低端机易掉帧/发热；硬降级是他们的解法 |

**可复刻点**：壳层优先、资产分组、DPR 上限、GPU/帧率分级、可见性暂停。**不要复刻**：1.8 MB 单 bundle 的耦合方式；本项目应拆小。

### 2.9 可访问性：有“无障碍层”，但整体不足

已确认的事实：

- `viewport` 同时设置 `maximum-scale=1.0, user-scalable=no`，**禁止缩放**（WCAG 1.4.4 风险）。
- `#Stage *` 全局 `user-select:none`；文本难以选择、复制。
- HTML、CSS、bundle 中**没有 `prefers-reduced-motion`、`prefers-color-scheme`、`prefers-contrast` 等查询**；动画无法按系统偏好降级。
- 存在 `.GLA11y` 隐藏层与 `GLA11y.registerPage/textNode`：把 3D 场景中的文本注册成隐藏 DOM，供读屏/SEO；存在 `$.fn.accessible()`、`aria-label`、`role`、`tabindex` 辅助方法。说明团队意识到 3D 文本的可访问性问题，但覆盖范围有限。
- 键盘有 Tab/方向键/Esc 处理，但核心体验仍以指针/场景为主。
- Awwwards Dev Award 的可访问性分项 **6.40/10**，在六个分项中最低（动画 9.60、WPO 8.60）。

**结论**：AT 的“无障碍层”是**为 3D 文本补 DOM 镜像**，不是“完整体验可键盘/可降级”。复刻时不能照搬，必须补齐。

### 2.10 降级：硬闸门，没有中间态

- `UnsupportedRedirect` 逻辑：若浏览器版本低于 Chrome 55 / Firefox 51 / Safari 8 / IE 13，或 WebGL 不可用，或 GPU 命中黑名单，或 URL 带 `?unsupported`，则跳转 `./fallback` / `unsupported.html`（搜索引擎 bot 在白名单内，避免 SEO 被误伤）。
- 降级页是**纯静态**：1,834 B HTML + 196,572 B JPG 背景 + 2 s 淡入的一行 “Your browser is not supported”；没有导航、没有内容替代、没有 reduced-motion 处理。
- 运行时有 `webglcontextlost` 事件、`NoGLPolyfill`、WebGL1 `?compat` 路径；但普通低端 GPU 没有“关掉后处理/降分辨率继续看”的分级 UI。
- 评价：硬闸门能保证品牌体验不被低质量渲染破坏，但**放弃了一整类用户**；对“方案册/评审”场景，可读性优先，硬闸门不合适。

---

## 3. 体验语言提炼（可复刻的 10 条）

1. **先黑场，再点火**：加载器是品牌时刻，不是遮羞布；进度要来自真实门控。
2. **一个舞台**：全屏固定场景，内容浮在场景上，而不是每屏一张背景图。
3. **相机是导航**：转场靠相机位置/朝向插值，速度慢、幅度克制。
4. **极少但极响的排版**：超大标题 + 微型全大写标签，字距紧，留白狠。
5. **光标有语义**：默认小而克制，hover 时扩张并给出动作词。
6. **声音默认关闭**：手势解锁，失焦静音，环境声低频、短音效点睛。
7. **场景参与 UI**：导航、加载、聊天都可以是 GL 层的一部分，但必须保留 DOM 镜像。
8. **参数与代码分离**：相机、材质、后处理参数可外部调节，方便设计与验收。
9. **按设备分级**：DPR 上限、粒子/后处理分级、GPU 黑名单、可见性暂停。
10. **降级要软**：AT 的硬闸门是反面教材；方案册应提供静态海报/低质量模式/减少动态效果三层降级。

---

## 4. 三套复刻方案

### 方案 A｜可行性优先：叙事外壳 + 轻 WebGL（推荐，已落地原型）

**目标**：复刻“体验语言”的 80%，不复制引擎与资产。

- 技术：原生 DOM/CSS 排版 + 单个 WebGL2 canvas（背景、粒子、线框三个批次，6 个 draw call）；原生滚动 + 阻尼相机；自定义光标；WebAudio 合成环境声；跨文档幕布转场；无第三方依赖、无外链。
- 覆盖：加载 85%、场景 65%、转场 70%、导航 85%、排版 90%、音效 60%、性能 90%、可访问性 90%、降级 95%。
- 优点：体积小（首页约 27 KB gzip）、可控、可维护、可在静态站点/方案册中直接运行；移动端与 reduced-motion 容易做对。
- 风险：场景复杂度有限，无法做到 AT 那种多环境连续叙事；需要靠排版、相机与粒子质感补足。
- 适用：本期方案册首页、章节内页、评审演示。

### 方案 B｜突破：小型场景运行时 + 数据驱动（选择性采用）

**目标**：把 A 的“一个场景”升级为可复用的**小型 Hydra-like 运行时**，支撑 3–5 个章节场景。

- 技术：场景图/组件生命周期 + JSON 场景参数（相机、材质、后处理）+ 资源清单与 KTX2/Draco（可选）+ 半分辨率 Bloom + 场景注册表 + 可视化调试面板（按 `?p=1` 打开）。
- 覆盖：场景 85%、转场 90%、性能 75%、可访问性 80%。
- 优点：内页扩展成本低；相机/材质可以像 AT 一样数据化；未来可复用到其他方案册。
- 风险：工程量明显上升；需要真实 GPU 做性能验收；容易过度设计。**只做被 2 个以上页面复用的能力**。
- 适用：方案册中确有 3D 叙事需求的章节（如动力拓扑、平台形态），不适用于纯文字章节。

### 方案 C｜猜想：Hydra 级全实时 + AI/多人（不进入本期）

**目标**：完整复刻 AT V6 的“多环境 + AI chat + multiplayer + WebGPU”。

- 技术：多场景流式加载、服务端房间/状态同步、AI 导航、WebGPU 渲染、实时音视频/在场。
- 覆盖：体验 95%，但与本期约束冲突：静态离线、0 外链、无后端、评审场景需要可打印/可读。
- 风险：极高；维护成本与安全面不可控；对方案册的“信息传达”目标没有正收益。
- 结论：仅作为独立 R&D 猜想，不纳入本期。

### 方案对比

| 维度 | A 可行性 | B 突破 | C 猜想 |
| --- | --- | --- | --- |
| 体验覆盖 | 约 80% | 约 90% | 约 95% |
| 工程量 | 小 | 中 | 大 |
| 技术风险 | 低 | 中高 | 高 |
| 0 外链 / 离线 | 满足 | 满足（资产本地） | 不满足 |
| 可访问性 | 易做对 | 需专门治理 | 很难 |
| 维护性 | 高 | 中 | 低 |
| 结论 | **采用** | 选择性采用 | 不做 |

---

## 5. 可运行原型：`prototype/at/`

### 5.1 文件与运行

```text
prototype/at/
├─ index.html          首页（1280 / 390 双宽）
├─ inner.html          内页样例：第 03 章 动力与推进系统
├─ at.css              全部样式（无外链字体/图片）
├─ at.js               WebGL2 场景、加载器、光标、音频、转场、HUD、AT API
├─ favicon.svg         原创图标
├─ tools/measure.mjs   CDP 实测脚本（Node 22，无第三方依赖）
└─ evidence/           实测截图与 report.json
```

运行（在仓库根目录）：

```bash
python3 -m http.server 4173 --bind 127.0.0.1
# 打开 http://127.0.0.1:4173/prototype/at/
```

调试参数：

| 参数 | 作用 |
| --- | --- |
| `?hud=1` | 显示 FPS / 帧时间 / DPR / 粒子 / draw call / long task |
| `?hq=1` | 关闭自适应降级，强制全质量（用于截图/对比） |
| `?lite=1` | 强制轻量模式：跳过全屏背景着色、粒子降到 55%、DPR 0.7 |
| `?no-gl=1` | 强制无 WebGL，验证静态海报降级 |

### 5.2 AT 观察 → 原型实现映射

| AT 的体验语言 | 原型实现 | 位置 |
| --- | --- | --- |
| 分阶段数字加载器 | 4 个真实门控（DOM / 场景 / 字体 / 双 rAF）+ 880 ms 最短幕 + 约 10 fps 字形扰动；100% 后自动/按钮进入 | `at.js` `Loader` |
| 全屏连续场景 | 自定义 WebGL2：背景全屏三角 + 3200 粒子 + 圆环/八瓣/二十面体/地面网格 4 个线批次 | `at.js` `Scene` |
| 相机驱动转场 | 滚动进度 → 阻尼相机（距离/偏航/俯仰/目标点）；章节段把核心右移，给文字让位 | `at.js` `Scene.render` |
| 克制视差 | 指针归一化 + 阻尼，位移约 ±1.1 世界单位 | `at.js` `setPointer` |
| 自定义光标 | 26 px 环 + 3 px 点，hover 扩张到 58 px 并显示动作词 | `at.css` / `Cursor` |
| 编辑级排版 | 超大中文标题 + 描边字 + 8–11 px mono 标签 + 0.16–0.22em 字距 | `at.css` |
| 声音默认关闭 | WebAudio 合成 46/69/92.5 Hz drone + 带通噪声；手势开关；失焦挂起 | `at.js` `Ambience` |
| 场景/页面转场 | 同源链接拦截 → 620 ms 幕布 → `sessionStorage` 标记 → 目标页揭幕 | `at.js` `navigate` |
| 质量分级 | DPR 上限 2 / 1.85；5.5 s 后低于 40 fps 降 DPR，低于 30 fps 进 lite；可见性暂停 | `at.js` `Scene` |
| 软降级 | 无 WebGL → 静态 SVG 海报 + CSS 渐变；reduced-motion → 单帧静态场景、无光标、无加载动画 | `at.css` / `at.js` |

### 5.3 内页扩展接口

页面级声明（无需改 JS）：

```html
<body data-at-page="inner" data-at-mood="cool">
```

运行时 API：

```js
// 登记一个页面（供导航/调试读取）
AT.registerPage('chapter-04', { mood: 'cool', transition: 'ember' });

// 带幕布转场跳转；reduced-motion 下自动直跳
AT.navigate('inner.html?ch=4');

// 切换场景情绪：forge（火/暖）或 cool（冷/青）
AT.setMood('cool');

// 滚动进度 0..1（也可由内页自己的阅读进度驱动）
AT.setProgress(0.42);

// 性能与资源自检
const perf = AT.perf;             // fps / frameMs / cpuFrameMs / dpr / particles / drawCalls
const audit = AT.audit();         // 请求主机、传输量、是否 0 外链
const timing = AT.timing();       // DCL / load / first paint / 资源
await AT.measure(3000);           // 3 秒 rAF 采样
```

新增一个内页的最小步骤：

1. 复制 `inner.html` 的结构，改 `data-at-page`、`data-at-mood`、标题与正文；
2. 引入同一份 `at.css` / `at.js`；
3. 用 `data-at-link` 标记同源跳转链接，自动获得幕布转场；
4. 需要不同相机时，在 `Scene.render` 里按 `pageName` 增加一组相机参数，或后续接入 B 方案的 JSON 场景表。

### 5.4 性能实测（真实运行，非估算）

环境：Chrome 157 headless，**SwiftShader 软件光栅化（无 GPU）**，1280×800 / 390×844，本地 HTTP，缓存禁用。脚本：`tools/measure.mjs`，原始数据：`evidence/report.json`。

| 运行 | 视口 | 模式 | FPS | 帧时间 | CPU 提交 | DPR | 粒子 | Draw calls |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 首页全量 | 1280×800 | 动画 | 9.4 | 105.9 ms | 1.6–12.1 ms | 1.00 | 3200 | 6 |
| 首页 lite | 1280×800 | 动画 | 13.5 | 74.0 ms | 6.4–12.6 ms | 0.70 | 1760 | 5 |
| 首页移动 | 390×844 | 动画 | 11.4–13.2 | 75–88 ms | — | 1.44 | 1400 | 6 |
| 内页 | 1280×800 | 动画 | 8.3–8.5 | 117–130 ms | — | 1.00 | 2000 | 6 |
| reduced-motion | 1280×800 | 静态 | 0（rAF 停止） | — | — | 1.00 | 3200 | 6（单帧） |
| 无 WebGL | 1280×800 | DOM-only | **60.1–60.4** | 16.5 ms | — | — | 0 | 0 |

补充实测：

- 首屏壳层：HTML 5,386 B gzip + CSS 8,541 B gzip + JS 12,769 B gzip ≈ **26.7 KB gzip**；无字体、无图片请求。
- 网络：首页/内页均只有 2–3 个本地请求，`AT.audit()` 的 `externalHosts` 为 `[]`，`localOnly: true`。
- 首绘：软件渲染下约 1.14 s（受着色器编译与 SwiftShader 影响）；`DOMContentLoaded` 约 131 ms；`initMs` 约 540–652 ms。
- long task：初始化阶段 0.1–1.9 s（着色器编译为主），运行期未捕获持续 long task；详见 `report.json`。
- 控制台：`consoleErrors: []`。

**必须说明的偏差**：SwiftShader 是 CPU 软件光栅化，通常比集成 GPU 慢一个数量级。上表的 FPS 是**下限/最坏情况**，不能当作真机指标。CPU 提交仅 1.6–12.6 ms、draw call 5–6，说明瓶颈在软件光栅化而不是 JS/场景组织；在真实 GPU 上，3200 粒子 + 6 draw call + 全屏背景属于轻量负载。

**真机验收建议**（下一步执行）：

1. 设备：M1/M2 MacBook、Intel Iris 笔记本、iPhone 13/SE、Android 中端机；
2. 视口：1280×800、390×844，DPR 1/2；
3. 场景：首屏静止 10 s、连续滚动 10 s、内页滚动 10 s；
4. 判据：p95 帧时间 ≤ 16.7 ms；无 > 50 ms 的持续 long task；`AT.audit().externalHosts` 为空；reduced-motion 下 rAF 为 0；
5. 未达标：先降 DPR 到 1.5/0.7，再进 lite，最后静态海报；不允许白屏。

### 5.5 降级与可访问性实测

| 场景 | 结果 | 证据 |
| --- | --- | --- |
| `prefers-reduced-motion: reduce` | 加载器隐藏、rAF 停止、光标隐藏、单帧静态场景；内容完整可读 | `evidence/1280-reduced-motion.png`；`report.json` 中 `rafAnimating: false` |
| 无 WebGL（`?no-gl=1`） | canvas `display:none`，静态 SVG 海报 `opacity:1`，DOM-only 60.1–60.4 fps | `evidence/1280-no-webgl.png` |
| 1280 首页 | 标题/正文/导航/概要完整；场景压暗、可读 | `evidence/1280-home.png` |
| 390 首页 | 标题、正文、按钮、2×2 概要完整；无横向滚动 | `evidence/390-home.png` |
| 390 技术域 | 卡片单列、字号与行高可读；声音/目录可用 | `evidence/390-domains.png` |
| 390 内页 | 标题/元信息可读；表格 354 px 内换行，无横向溢出 | `evidence/390-inner.png`、`evidence/390-inner-table.png` |
| 内页 1280 | 标题、元信息、拓扑图、参数表可读；场景局部压暗 | `evidence/1280-inner.png` |

已实现的可访问性补强（相对 AT 的缺口）：

- 允许缩放：`viewport` 不设 `maximum-scale` / `user-scalable=no`；
- 不劫持滚动：保留原生滚动，只把滚动进度映射给相机；键盘、触控板与读屏都能按浏览器默认方式工作；
- 语义结构：`header/nav/main/section/article/footer`、单一 `h1`、跳转链接、`aria-label`、`dialog` 原生焦点与 Esc；
- 键盘：所有导航/按钮可 Tab，锚点可用 Enter，移动目录用原生 `<dialog>`；
- 减少动态：系统偏好生效，加载器直接消失，场景只渲染一帧；
- 声音默认关闭，按钮有 `aria-pressed`；
- 无 WebGL 时保留完整内容与静态海报；
- `prefers-contrast: more` 提高边框/次要文字对比；`prefers-reduced-transparency` 关闭毛玻璃。

仍需补测：读屏软件（VoiceOver/NVDA）对 canvas 描述与章节顺序的实际朗读；200% 缩放下 390 布局；键盘焦点在长页面中的可见性。

### 5.6 性能预算与降级阶梯

| 预算项 | 目标 | 实测/状态 |
| --- | --- | --- |
| 首页首载（HTML+CSS+JS，gzip） | ≤ 30 KB | **约 26.7 KB**（分文件 gzip 合计） |
| 首载请求数 | ≤ 4 | 4（HTML + CSS + JS + favicon） |
| 外部请求 | **0** | 0（`AT.audit().externalHosts = []`） |
| WebGL draw calls | ≤ 8 | 5–6 |
| 桌面粒子 | ≤ 3200 | 3200（移动 1400，内页 2000） |
| DPR 上限 | 桌面 2 / 移动 1.85 | 实际按设备 DPR 与自适应缩放 |
| 1280 目标帧率 | 集成 GPU 60 fps | 软件渲染下限 9.4 fps；待真机复测 |
| 390 目标帧率 | 中端手机 60 fps | 软件渲染下限 11.4 fps；待真机复测 |
| 初始化 long task | 真机 ≤ 120 ms | 软件渲染 0.1–1.9 s；待真机复测 |
| reduced-motion | rAF 停止、内容完整 | 已满足 |
| 无 WebGL | 内容完整、静态海报 | 已满足；DOM-only 60.1–60.4 fps |

**降级阶梯（从高到低，不白屏）**：

1. **全量**：背景着色 + 3200 粒子 + 4 个线批次 + 全屏后处理（本原型没有 Bloom，预留）。
2. **lite**：跳过全屏背景着色（交给 CSS 渐变），粒子降到 55%，DPR 降到 0.7；`?lite=1` 可强制。
3. **静态海报**：WebGL 不可用 / 上下文丢失 → 隐藏 canvas，显示原创 SVG 线稿与 CSS 渐变；内容与导航完整。
4. **reduced-motion**：不启动 rAF，只渲染一帧；加载器直接消失；光标隐藏；滚动改为原生即时。

与 AT 的硬闸门相比，这套阶梯的核心差异是：**任何一级都保留可读的方案内容**。

---

## 6. 瓶颈闭环记录

| # | 定问题 | 试解 | 结果 | 失败原因 | 新假设 |
| --- | --- | --- | --- | --- | --- |
| 1 | 加载器首帧被 WebGL 初始化阻塞，页面先黑 | 把场景初始化延后到首帧之后（rAF + setTimeout） | 加载器能在编译前显示；FCP 仍在 1.1–1.2 s 量级 | 无头 SwiftShader 下着色器编译仍占用主线程；CDP paint 计时受软件渲染影响 | 用 `KHR_parallel_shader_compile` + 更小的首帧 shader；或把静态 loader 做成纯 CSS，不等 JS |
| 2 | 软件渲染下 9.4 fps | DPR 0.72 + 粒子 55% + 跳过全屏背景 | 13.5 fps，draw call 6→5 | SwiftShader 的点/线光栅化仍是瓶颈；CPU 提交仅 1.6–12.6 ms | 真机 GPU 验收；若仍低，改为半分辨率粒子层 + CSS 光晕 |
| 3 | 内页正文压在亮色场景上，可读性差 | 降低 cool 模式线条 alpha + 局部径向压暗 + 顶部信息区渐变 | 标题/正文可读，场景仍有层次 | 章节列表区域仍与场景重叠 | 给长列表增加局部 scrim；或让相机在章节段继续右移/拉远 |
| 4 | 右侧进度轨与正文/决议列表碰撞 | 隐藏常驻标签、只留编号与点；内容区增加右内边距；场景在章节段右移 | 1280 下不再碰撞 | 1280 是最窄的桌面断点，1366 以下仍需复查 | 在 1100–1366 增加单独断点，rail 改为仅圆点 |

---

## 7. 复刻边界：不抄清单

| 类别 | 处理 |
| --- | --- |
| 代码 | 不复制 AT 的 Hydra、渲染器、GLUI、着色器、加载器/相机实现；原型全部重写 |
| 字体 | 不使用 NB Architekt；原型使用系统字体栈（Noto/PingFang/Helvetica 等） |
| 图片/视频 | 不使用 AT 的场景贴图、作品视频、social 图、unsupported 背景 |
| 音频 | 不使用 AT 的音源；原型用 WebAudio 合成 drone + 噪声 |
| 文案 | 不使用 AT 的英文文案；原型中文内容来自本项目方案册 |
| 数据 | 不把人家的 UIL JSON 打进产物；只做参数结构研究 |
| 商标 | 不使用 Active Theory 名称/标志作为原型品牌；原型为“业火红莲” |

---

## 8. 下一步

1. 在真实 GPU 设备上跑 `tools/measure.mjs` 同口径验收（1280/390、首页/内页、reduced-motion）。
2. 按验收结果决定是否启用 B 方案的场景表与半分辨率 Bloom；不要在未复用的页面上引入复杂度。
3. 把内页模板扩到 2–3 个章节（需求体系、头盔显示、DBD），验证 `data-at-page` / `AT.navigate` 的复用成本。
4. 做一次读屏 + 200% 缩放 + 键盘全流程巡检，补齐 canvas 场景的文字替代描述。
5. 若后续要并入正式方案册，需由基座维护者决定 `prototype/at/` 到 `src/` 的迁移方式；本任务未改 `index.html`、`assets/` 与共享 YAML，也未提交/推送。

---

## 9. 来源

### 一手来源（2026-12-15 访问）

- 首页：<https://activetheory.net/>（HTML 11,445 B；Brotli 2,974 B）
- 主 bundle：<https://activetheory.net/assets/js/app.1795632580760.js>（1,821,339 B；Brotli 348,347 B）
- UIL 参数：<https://activetheory.net/assets/data/uil.1795632580760.json>（223,372 B；Brotli 19,781 B）
- 降级页：<https://activetheory.net/unsupported>（1,834 B；背景图 196,572 B）
- 字体：`https://activetheory.net/assets/fonts/NBArchitektStd-Regular-export/NBArchitektStd-Regular.woff2`（19,428 B）
- `manifest.json`：<https://activetheory.net/assets/meta/manifest.json>（465 B）
- robots：<https://activetheory.net/robots.txt>（`User-agent: * / Disallow:`）

### 公开资料

- Webby Awards《Active Theory v5》访谈：<https://www.webbyawards.com/crafted-with-code/active-theory/>
- Awwwards《Active Theory V6》：<https://www.awwwards.com/sites/active-theory-v6>
- Awwwards《Active Theory v4》：<https://www.awwwards.com/active-theory-v4-wins-january-2018-site-of-the-month.html>
- webgpu.com 案例页：<https://webgpu.com/showcase/active-theory-portfolio/>
- WebGL/WebGPU 案例库（CHILE20，Hydra 世界转场）：<https://webgpu.com/showcase/chile20-active-theory-webgl-adidas-originals/>

### 本地产物

- 原型：`prototype/at/index.html`、`prototype/at/inner.html`、`prototype/at/at.css`、`prototype/at/at.js`
- 实测脚本：`prototype/at/tools/measure.mjs`
- 实测数据：`prototype/at/evidence/report.json`
- 截图：`prototype/at/evidence/1280-home.png`、`1280-loader.png`、`1280-overview.png`、`1280-chapters.png`、`1280-inner.png`、`1280-inner-env.png`、`1280-lite.png`、`1280-reduced-motion.png`、`1280-no-webgl.png`、`390-home.png`、`390-domains.png`、`390-inner.png`、`390-inner-table.png`

> 说明：公开资料中的 LCP ~1.3 s 为第三方页面所述，本次未在真实 GPU 上独立复测；所有一手体积/请求/降级数据均为 2026-12-15 实测。原型性能数字来自 SwiftShader 软件渲染，只作为下限与回归基线。
