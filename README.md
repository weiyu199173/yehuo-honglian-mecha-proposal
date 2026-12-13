# 业火红莲 · 决胜未来

**多功能用途可穿戴全封闭式外骨骼机甲 方案册（v1.3）**

总体方案册，用于方案评审、任务分解与排期跟踪。内容覆盖需求体系、动力与推进、头盔显示与多模态输入、DBD / 离子风技术专题、短时飞行与吸附辅助方案、平台形态与总体架构、研发流程与里程碑，并附待完善事项登记表、风险与约束汇总、视觉识别系统（VI）规范与 P0 评审清单。

## 在线访问

- GitHub Pages：<https://weiyu199173.github.io/yehuo-honglian-mecha-proposal/>
- 备用站点：<https://37phkt4a0458zijm0ny.traesite.cn>

## 目录结构（内容与版式分离）

| 路径 | 说明 |
| --- | --- |
| `src/content/chapters/*.yaml` | 章节正文，一章一个文件（`ch1`…`ch8`、`appA`） |
| `src/register/<组码>/*.yaml` | 待完善事项登记表，**一条一个文件**（31 组、371 条） |
| `src/content/*.yaml` | 需求域总览、登记分组、风险、术语、链接、迭代记录、登记规则 |
| `src/templates/` | 版式：样式表与前端脚本模板 |
| `src/build.py` | 构建脚本：读数据 → 生成 `index.html` 与 `assets/` |
| `src/vi.py` | 标志、配色与视觉识别系统（附录 E） |
| `tools/` | 迁移与导入工具（一次性使用） |
| `index.html`、`assets/` | 构建产物，由 `src/` 生成，**不要手改** |
| `_shared/` | ECharts、Mermaid 运行时与字体 |
| `.nojekyll` | 关闭 Jekyll 处理，保证 `_shared/` 可被直接访问 |

## 常见修改怎么落地

| 需求 | 改动位置 |
| --- | --- |
| 新增 / 删除 / 修改一条待完善项 | `src/register/<组码>/` 下增删改对应 YAML（改完重新构建） |
| 改某章正文 | `src/content/chapters/<章>.yaml` |
| 新增一章 | 在 `src/content/chapters/` 新建 YAML，并在 `src/build.py` 的 `CHAPTER_ORDER` 登记 |
| 改风险、术语、链接、迭代记录 | `src/content/` 下对应 YAML |
| 改版式、配色、图表样式 | `src/templates/` |
| 改标志与 VI | `src/vi.py` 与 `src/templates/style.css` |

## 构建

```bash
pip install -r requirements.txt
python3 src/build.py
```

推送 `src/` 或 `tools/` 的改动后，GitHub Actions 会自动重新构建并提交产物，Pages 随之更新。

## 版本

| 版本 | 日期 | 说明 |
| --- | --- | --- |
| v0.1 | 2026-12-12 | 《设计流程待完善清单（持续迭代版）》原稿 |
| v1.0 | 2026-12-13 | 标准化成册：10 章 + 附录，371 条登记表、风险汇总、术语表 |
| v1.1 | 2026-12-13 | 新增视觉识别系统（VI）规范，封面与导航改为深色品牌面 |
| v1.2 | 2026-12-13 | 工程化：内容与版式分离，章节与登记表改为数据文件；新增附录 F（P0 评审清单与关键决策点） |
| v1.3 | 2026-12-13 | 记录 D-01 决议（维持 C 路线）；新增附录 G 需求完整性、可行性与预留接口审查与 REQ 登记组 22 条 |

## 说明

本册内容来自项目内部方案整理，原稿中的技术参数、公开资料数据与外部链接未做独立核实；标注“建议”的内容需经评审确认。`tools/export_legacy.py` 为一次性迁移工具，重新运行会覆盖手工维护的登记项状态与责任人字段。
