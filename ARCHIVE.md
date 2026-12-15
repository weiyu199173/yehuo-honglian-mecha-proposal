# ARCHIVE · 业火红莲方案册（暂停归档）

本文件是 `yehuo-honglian-mecha-proposal` 的暂停归档说明。**项目自 2026-12-16 起暂停**，不再继续 ch5–ch8、ch5–ch6 半成品或其他新内容；恢复时先读本文件，再按第 4 节执行。

## 0. 基线

| 项 | 值 |
| --- | --- |
| 暂停日期 | 2026-12-16 |
| 基线分支 | `main` |
| 基线提交 | `3e01d49`（完整哈希 `3e01d495a2a080159e19de9fffeb237c38320c59`，提交信息「文案 v1.1：ch3/ch4 按中文规范精修，附逐段 redline」） |
| 版本 | v2.8（`src/content/iterations.yaml` 最后一条） |
| 线上地址 | <https://weiyu199173.github.io/yehuo-honglian-mecha-proposal/> |
| 备用站点 | <https://37phkt4a0458zijm0ny.traesite.cn>（站点 ID `37phkt4a0458zijm0ny`） |
| 站点入口 | 根 `index.html` 跳转到 `v3/`（18 页多页主站，保留 hash）；v2.5 单页版在 `classic.html` |

## 1. 暂停时状态核对（2026-12-16 实测）

| 检查 | 结果 |
| --- | --- |
| `git status` | 干净，无未提交改动、无 stash |
| `git log --oneline origin/main..HEAD` | 空（无未推送提交） |
| `HEAD` / `main` / `origin/main` | 均为 `3e01d49`（同一提交） |
| 历史深度 | 完整 49 个提交（已 `git fetch --unshallow`） |
| ch5–ch6 半成品 | 无。工作区干净，`ch5.yaml` / `ch6.yaml` 最后一次改动停在 v1.4 迁移（`26f96dd`），未启动文案 pass |

## 2. 已完成

1. **v3 根入口 18 页**：`v3/` 下 18 个 HTML —— 首页、`chapter-01`…`chapter-08`（8 章正文）、`register.html`（登记台）、`decisions.html`（决策与风险）、`about.html`、`volume-01`…`volume-04`（4 个卷页）、`search.html`、`404.html`。全部离线运行，0 外部请求。
2. **26 条决策 + D-27**：`src/content/decisions.yaml` 共 D-01…D-27 计 27 条，`status` 全部为「已决」（已决 27 / 待决 0）。D-01 维持 C 路线；D-27 为 2026-12-16 新增的质量余量偏差接受条。
3. **418 条登记项**：`src/register/` 34 组（33 个原稿分组 + REQ 组）、418 个 YAML（一条一文件）；状态分布 待办 371 / 进行中 47。
4. **129 条 P0 已落 Agent**：按 D-04 口径把 owner 落到 Agent 名 —— 方案架构 59、结构工程 29、动力能源 17、控制感知 8、体验设计 7、体验设计 / 交互开发 6、质量校验 3，合计 129 条。
5. **20 + 20 条 P0 评审**：第 8 章 8.6 第一批 20 条（结构 6 / 动力 5 / 控制 4 / 安全 3 / 总体 2，v2.6）；8.7 第二批 20 条（结构 / 动力 / 控制 / 安全 / 总体各 4，v2.8）；两批均按六列格式（问题 / A-B-C 方案 / 判据 / 验证 / 来源 / 结论）落表，对应 40 条登记项回填 note、`status` 置「进行中」，结论仍为建议稿。
6. **8 张设计图版 + 2.5D 整机**：`v3/assets/plates/` 8 张 SVG（三视图、分层爆炸、承力路径、5 点快拆、热管理、功率流、控制架构、质量分配）按章落到第二节之后、进视口 240 px 按需注入；整机 2.5D 用 CSS 3D + 内联 SVG（**不使用 WebGL**），10 个热点，支持拖动 / 方向键 / `+`-爆炸 / `L`-标注 / `F`-降级平铺 / 复位，390 宽度用热点 chip 列表兜底。
7. **图表 / 动效 / 登记台**：`assets/charts/` 复用 YHCharts（SVG、无依赖），1.7 与 2.19 各回填质量 / 功率 / 成本 / 风险 4 张；首页三镜头动效 + 载入器，`prefers-reduced-motion` 直接显示正文；`v3/register.html` 418 条筛选 / 深链（`#tbd-*`）/ 抽屉，`Ctrl+K` 命令面板，`Ctrl+B` 收左栏。
8. **巡检与预算**：1280 / 390 双宽度 18 页 × 2 = 36 项检查，0 溢出 / 0 console error / 0 外链 / 0 预算失败，39 张截图（`v3/evidence/`）；章页 gzip ≤30 KiB，两处例外见第 3 节。
9. **ch1–ch4 文案精修**：v1.0（`573a16d`）ch1 1.1–1.3 转 C 路线口径、需求域统一 18、2.19 结构化；v1.1（`3e01d49`）ch3 / ch4 按中文规范精修，逐段 redline 见 `state/research/copy/redline-ch3-ch4.md`。

## 3. 未完成（恢复后的待办口径）

1. **ch5–ch8 文案 pass**：redline §4 明确「尚未覆盖 ch5–ch8」；同批未覆盖的还有 v3 静态页文案（index / about / volume / decisions）与 `decisions.yaml`、`risks.yaml` 正文。
2. **`Nm → N·m` 剩余章节**：ch3 的 3.1.7 与 3.1.10 表仍用 `Nm`、`Nm/kg`（redline §3 待核 2）；该项需全册同改，单章改会造成新不一致。
3. **`穿戴者 → 操作者` 剩余章节**：ch1 3 处（1.1「原稿表述（A 路线，保留）」块按规矩不改，另 2 处为 1.x 列表与 1.x 流程图 `OP` 节点）、ch4 3 处（4.1 / 4.3 / 4.8）。C 路线下操作者在载体内，口径应与 1.1 的「载体 / 壳体」一致。
4. **129 / 138 与 126–129 口径**：3.1.10 的 D-02 callout 写「分项合计 129 kg（含快拆 138 kg）」，1.7 写典型 126–129 kg、验收包络 125–140 kg，138 kg 在 1.7 表内无对应行（redline §3 待核 1）。须先确认算法与来源，再决定是否改引用。
5. **D-27 的 11.8%**：BA-A 首版质量余量 11.8%（干重 110 + 余量 13 = 123，加快拆 3–6 得 126–129）已接受为首版偏差，但两条补齐路径（能源包 3 kWh / 15 kg → 3.2 kWh / 15.5 kg；任务载荷 6 kg → 4 kg）**均未执行**，需在 G2 预算门前落地；按 1.7 复算单条路径后余量率仍为 11.8% / 12.0%，低于 D-20 下沿 15%。
6. **W-10 重评**：触发条件已写入 D-27 与 `state/roadmap.yaml`（补不齐，或 G2 复测仍低于 15%，重开整机质量上限与九项分项预算重算），**尚未触发**，`status` 仍为 done。
7. **单页预算例外**：`v3/tools/budget.py` 保留 `chapter-08.html` 40 KiB（两批 20 行评审表单页，实测 38,138 B）与 `chapter-02.html` 32 KiB（2.19 结构化后 7 小节 6 表）两处例外；其余章页 ≤30 KiB（最大 29,017 B，`chapter-05`），首页 28,241 B。
8. **推进队列开口**：`state/roadmap.yaml` 中 W-07（剩余需求缺口评审，pending）、W-13（成本预算与量产口径，pending）、W-15（网页形态与技术线评审，in_progress）三项未收口。

## 4. 恢复步骤

1. 读本文件 → `state/program/PROGRAM.md` 与 `state/program/WBS.yaml`（总控与台账）→ `state/research/copy/style-guide.md`（文案规范 v1.0）。
   - 注意：规范文 `state/research/copy/style-guide.md` 当前**未在仓库内**（`state/research/copy/` 只有 `redline-ch3-ch4.md`，其首行引用了该规范的基准 `b93d393`）。恢复文案 pass 前需先把它补回或按 redline 的既有格式重建，否则 ch5–ch8 的判定口径无锚点。
2. 读 `WORKFLOW.md`（推进协议）、`README.md`（目录与构建）、`state/roadmap.yaml` 与 `state/questions.yaml`（队列与问题库）。
3. 装依赖并构建单页册：
   ```bash
   pip install -r requirements.txt
   python3 src/build.py
   ```
4. v3 四步构建 + 预算闸门：
   ```bash
   cd v3
   python3 tools/build-data.py      # src → assets/data-*.js 与搜索分片
   python3 tools/render-chapter.py  # 8 个章页
   python3 tools/build-assets.py    # assets/site.{css,js} → assets/b/*（按页拆包）
   python3 tools/build-pages.py     # 卷页 / 搜索 / 404
   python3 tools/budget.py          # gzip 预算 → evidence/budget.json
   ```
5. 巡检（可选但建议）：仓库根起 `python3 -m http.server 8899 --bind 127.0.0.1`，再按 `v3/README.md`「验收」跑 `v3/tools/shoot.mjs`，确认 36 项 0 失败。
6. 提交并推 `main`：
   ```bash
   git add -A && git commit -m "<版本>：<做了什么>"
   git push origin main
   ```
   推送凭据只走环境变量或临时的 `GIT_ASKPASS`，**不得写进仓库、remote 或提交记录**。
7. CI 边界：`.github/workflows/build.yml` 只在 `src/**`、`tools/**` 变更时触发（重建 `index.html` / `classic.html` / `assets/` 并自动提交）；只改文档不会触发重建，Pages 仍会按分支内容重新发布。

## 5. 边界（恢复后仍适用）

- 只改 `src/**`、`state/**`、`tools/**`、`v3/**`；`index.html`、`classic.html`、`assets/` 是构建产物，**禁止手改**，CI 会覆盖。
- 不得擅自改动已决决策（C 路线 D-01、D-07…D-27）；冲突须走「改路线 / 加约束 / 否决」确认流程。
- 不得删除原稿内容；被替换的原始条目保留并标注（如 1.1「原稿表述（A 路线，保留）」）。
- 不伪造数据与来源；外部数据标「待核实」，新增内容标「建议稿 / 待评审」。

## 6. 归档包

归档包不随仓库提交，另存于共享盘（bundle 为全历史裸包，patch 为 `3e01d49..HEAD` 的等价补丁）：

```bash
git bundle create yehuo-archive-3e01d49.bundle --all
git format-patch 3e01d49..HEAD -o patches/
```

校验方式：`sha256sum` 逐文件记录，恢复时 `git bundle verify` 与 `git am`（或 `git apply`）回放。
