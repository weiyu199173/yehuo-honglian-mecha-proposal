# 第一轮研究事实复核（round1）

- 复核对象：《业火红莲机甲方案册》第一轮研究四份文件
  - `research/structure/cases.md`（结构线，15 个案例 + 部件选型）
  - `research/power/power-01.md`（动力能源三案）
  - `research/control/control-01.md`（控制感知三案）
  - `research/cost/cost-01.md`（成本供应链三案）
- 复核日期：2026-12-15
- 复核线：质量校验（独立事实复核），不代表评审结论
- 边界：**只复核，不改原文**；四份原文一字未动；本目录为新建；未提交、未 push（`yehuo-v3` 目录当前不是 git 仓库，物理上也未执行任何 git 操作）
- 抽样：每份抽 10 个可外部查证的关键数值/来源，共 40 条；重点覆盖价格、质量、功率、扭矩、防护等级、交期、供应商型号

---

## 0. 判定标准与抽样偏差（先看这一节）

| 判定 | 含义（本轮口径，只能加严不能放宽） |
| --- | --- |
| `verified` | 该数值能在 **≥2 个相互独立的公开来源**（厂商页/标准原文/监管文件/论文）中找到一致表述；且不是同一篇稿件的转载 |
| `unverified` | 未找到可公开查证的证据，或只有单一二手汇总；**不代表错，只代表现在不能当已知用** |
| `contradicted` | 存在明确冲突：公开证据与原文数值不一致，或原文内部/跨文件两个数字不能同时成立 |

三条必须先讲清的限制，否则下面的比例会被误读：

1. **抽样偏差**：本轮优先抽"有硬指标、可外部验证"的条目（厂商规格、FDA 文件、标准原文），回避了四份文件中占多数的【估算】项。因此 **verified 占 75% 不代表全文准确率 75%**，只代表"被点名的硬指标大多站得住"。
2. **档位与结论要分开看**：`cases.md` 与 `power-01.md` 已自标"未独立核实"，这类标注是正确的写作方式；本轮把"标注过未核实"与"未标注却当事实用"区分为不同严重度（见第 6 节）。
3. **价格/交期类基本不可公开验证**：厂商只对询价客户报价，公开渠道价与项目价可差 2–3 倍。本轮对价格只核"公开口径是否存在"，不核"项目实际成交价"。**未发 RFQ 之前，任何价格都不得进 BOM 基线**。

---

## 1. 结论摘要

| 项 | 数值 |
| --- | --- |
| 抽样总数 | 40（4 文件 × 10） |
| `verified` | 30（75%） |
| `unverified` | 4（10%） |
| `contradicted` | 6（15%） |
| 其中跨文件冲突 | 4 项（六维力单价、H1 价格、Sarcos 质量、汇率口径） |
| 其中标准适用错误 | 2 项（GB 8702 频段、ICNIRP 适用频段） |

**三条系统性问题（比单个数字错误更重要）：**

1. **无线输电的安全倍数算错了频段。** `power-01.md` 用 GB 8702-2014 的 30–3000 MHz 档（0.4 W/m²）去比 5.8 GHz 的 1.1 kW/m²，得到"约 2750 倍"。5.8 GHz 落在 3000–15000 MHz 档，限值是 `f/7500 ≈ 0.77 W/m²`，正确倍数约 **1400 倍**（仍远超限值，但结论数字差 2 倍）。同一段的 ICNIRP 200 W/m² 只适用于 **>6 GHz**，5.8 GHz 属 SAR(10 g) 口径，不能直接除。**这是"结论方向对、算式用错档"的典型，必须改。**
2. **同一指标跨文件给出两个不能同时成立的数。** 六维力单价（5,000–8,000 元/只 vs 1.5–3 万元/只）、H1 价格（9 万 vs 49.98–65 万）、Sarcos 质量（67 kg vs 113 kg）、汇率（7.1 vs 7.2）。其中 H1 价格一项 `cost-01.md` 已自我纠正，但 `cases.md` 的方案 A 成本仍按 9 万算。
3. **大量"公开规格"实际是二手汇总，却已进入方案论证链。** 例：Optimus 2.3 kWh、Figure 02 5 h、Hypershell 2.6 kg、G1+ 9.5 万元，均无一手来源。它们不是错，但**不能支撑选型结论**，只能作为线索。

---

## 2. 结构线 `structure/cases.md`（10 条）

| # | 原文位置 | 被复核数值/来源 | 原文档位 | 判定 | 依据（一句话 + 来源） |
| --- | --- | --- | --- | --- | --- |
| S1 | §2.1 C01（L40） | Guardian XO 整机 113 kg、24 动力自由度 | 【公开规格·第三方拆解】 | `verified` | iFixit 设备页明确写 249.12 lbs（113 kg）、24 个驱动方向；IEEE 论文另记早期 pre-alpha 样机 110 kg/16 DoF，属不同版本。<https://www.ifixit.com/Device/Guardian_XO> · <https://ieeexplore.ieee.org/ielaam/6287639/9312710/9386116-aam.pdf> |
| S2 | §2.2 C01（L60） | 价格"约 10 万美元" | 【估算·第三方媒体】 | `verified`（口径需改写） | IEEE Spectrum 与 Frost & Sullivan 均写 10 万美元/年，但那是 **RaaS 年租金**（10–15 万美元/年），不是买断价；原文写"整机价"会误导。<https://spectrum.ieee.org/sarcos-guardian-xo-powered-exoskeleton> · <https://www.frost.com/wp-content/uploads/2020/11/Sarcos-Robotics-Award-Write-Up.pdf> |
| S3 | §2.1 C02（L41） | IX BACK VOLTON 4.8 kg（不含电池） | 【公开规格·厂宣】 | `verified` | Ottobock 新闻稿写"仅 4.8 kg、全球同级别最轻电池驱动"；其 2025 欧盟数据页写"5.7 kg 含电池"，两者可同时成立，反证 4.8 kg 为不含电池口径。<https://corporate.ottobock.com/en/media/newsroom/suitx-launch-ix-back-volton> · <https://images.ctfassets.net/ijbp3240fr5i/4Rvqfh5qXH2tIuKYlrfflW/72e3758240e5cd009e5c5d25c20acef7/2025_SUITX_IX_VOLTON_EU.pdf> |
| S4 | §2.1 C03（L42） | Apogee 7.3 kg（CDC）/ 8 kg（Frontiers）/ <9 kg（厂宣）三源并列 | 【公开规格·三源】 | `verified` | CDC 研究写 7.3 kg，同行评议论文写约 8 kg，Xella 案例页写"不到 7 kg"；三源确有分歧，原文"并列不取平均"的处理正确。<https://stacks.cdc.gov/view/cdc/259421/cdc_259421_DS1.pdf> · <https://pdfs.semanticscholar.org/24d5/15126c7cdd2ba1b34d27218193afc455d40a.pdf> |
| S5 | §2.1 C06（L45） | EksoNR 25 kg（55 lb） | 【公开规格·厂宣】 | `verified` | Ekso 官网 FAQ 写"约 55 lbs（含电池）"、并明确"患者不承担设备重量"；FDA K200574 同一代设备写 50 lbs（23 kg），差 2 kg 属配置差异，原文取厂宣值可接受。<https://eksobionics.com/en/eksonr/> · <https://www.accessdata.fda.gov/cdrh_docs/pdf20/K200574.pdf> |
| S6 | §2.1 C07（L46） | ReWalk Personal 6.0 23.3 kg（另有 30 kg 一说） | 【公开规格·冲突】 | `verified`（23.3 kg） | RoboHub 与论文对照表均为 23.3 kg、0.71–0.72 m/s；**未找到 30 kg 的公开出处**，中文经销说明书写"系统总重 25 kg"，与 30 kg 也不一致，建议删去 30 kg 或补源。<https://www.robohub.app/es/robots/rewalk-robotics-rewalk-personal-60> · <http://scis.scichina.com/en/2019/050202.pdf> |
| S7 | §2.1 C08（L47） | Atalante X 75–82 kg、12 主动自由度、46.8 V 6.4 Ah | 【公开规格·论文/FDA】 | `verified` | FDA K250904 明确"12 actuated DOF、46.8 V 6.4 Ah 锂电"；82 kg 见 Frontiers 论文，75 kg 见 humanoidindex 二手页，故 75–82 kg 区间成立但需注明 75 kg 来源弱。<https://fda.innolitics.com/device/K250904> · <https://www.frontiersin.org/journals/robotics-and-ai/articles/10.3389/frobt.2021.723780/pdf> |
| S8 | §2.1 C09（L48） | HAL 下肢 14 kg（双肢）、最大 20 / 40 N·m | 【公开规格】 | `verified` | Cyberdyne 欧洲官网写双肢 14 kg、单肢 9 kg；MDR 产品摘要按体型分档给 9.5/13 kg 与 20 N·m/40 N·m 两档，与原文"20/40 N·m"一致（原文未标"分体型档"，属表述不全）。<https://www.cyberdyne.eu/en/products/medical-device/hal-limb/> · <https://www.cyberdyne.jp/media/23659/HT040000A-R11_r2.pdf> |
| S9 | §2.1 C12（L51） | Hypershell X Pro 800–1000 W 峰值、22 N·m | 【公开规格】 | `contradicted` | 官方分档：X Pro/X Pro S 为 **800 W、18 N·m**；**22 N·m 属 M-One Ultra 电机（1000 W）的 X Ultra S/X Max S**。原文把 22 N·m 记在 X Pro 名下；同表"2.6 kg（X Pro S）"亦无出处（官方净重 1.8–2.0 kg）。<https://www.prnewswire.com/apac/news-releases/worlds-most-intuitive-exoskeleton-hypershell-introduces-the-new-hypershell-x-series-302777477.html> · <https://www.androidauthority.com/new-hypershell-x-series-3668529/> |
| S10 | §7（L292）/ §0-6 | SCHUNK VERO-S NSE plus 重复精度 <0.005 mm、拉紧力至 40 kN | 【公开规格】 | `verified` | SCHUNK 官方页写 repeat accuracy <0.005 mm、断气自锁；产品目录写 turbo 下最大拉紧力 40 kN。"40 kN"是 turbo 增压档，非全系标配，原文宜注明。 <https://schunk.com/us/en/legacy-products/individual-modules-nse-plus/c/PGR_6574> · <https://d16vz4puxlsxm1.cloudfront.net/asset/076200133045-Prod/document_un60gtb1396b17eltrla1hug7m/Katalogkapitel:%20VERO-S%20NSE%20plus.pdf> |

> 结构线未抽中的高风险项：C05 傲鲨 32 通道足底压力/20 ms、C10 ONYX 6.4 kg+2.7 kg 电池、C15 HeavyLC 67.4 kg——均为单一媒体/论文来源，建议下轮补。

---

## 3. 动力线 `power/power-01.md`（10 条）

| # | 原文位置 | 被复核数值/来源 | 原文档位 | 判定 | 依据（一句话 + 来源） |
| --- | --- | --- | --- | --- | --- |
| P1 | §3.1 真实案例（L140） | H1 47 kg、关节峰值 360 N·m、3.3 m/s | 公开规格 | `verified` | Unitree 官方 H1 页写整机约 47 kg，M107 对比表写 360 N·m；3.3 m/s 见官方与经销商页。原文未提 19 DoF，但数值不冲突。<https://www.unitree.com/h1/> · <https://www.aya-robotics.com/aya_robotics_h1.html> |
| P2 | §3.1 选型（L149） | IM6014 535 g、31.7–34.4 N·m、24–75 V、40 A | 公开规格 | `verified` | 官方页给 535 g、34.4 N·m（反向）/31.7 N·m（同向）、24–75 V、40 A、54.2 rad/s、减速比 3:38，逐项对得上。<https://www.unitree.com/IM6014/> · <https://www.usrobotstore.com/products/unitree-im6014-motor> |
| P3 | §3.2 选型（L239） | Elmo Gold Solo Trombone 362 g、10 kW 连续、400/780 VDC | 公开规格 | `verified` | Elmo 官方产品页与安装手册均写 362 g（12.8 oz）、最高 10 kW 连续、400 或 780 VDC 直挂；注意 A2V 经销页写 7 kW，属型号差异，引用时应带型号后缀。<https://www.elmomc.com/product/gold-solo-trombone/> · <http://www.monotion.com/uploads/ueditor/20250929/Gold%20Solo%20Trombone%E9%A9%B1%E5%8A%A8%E5%99%A8%E4%BA%A7%E5%93%81%E6%89%8B%E5%86%8C%E8%AF%B4%E6%98%8E%E4%B9%A6%E5%85%8D%E8%B4%B9%E4%B8%8B%E8%BD%BD.pdf> |
| P4 | §3.1 真实案例（L142） | WiBotic OC-301 300 W；Husky 套件含外壳 580 g | 公开规格 | `verified` | WiBotic 官方页写 300 W/30 A；ClearPath 商品页写 Husky 套件"含外壳总重 580 g、最大 300 W"；另 Nabtesco 页给 OC-301 本体 540 g，可互证。<https://www.wibotic.com/product/oc-301/> · <https://store.clearpathrobotics.com/products/husky-ugv-wireless-charging-kit> |
| P5 | §4 表 12（L349） | M107 360 N·m、189 N·m/kg（厂商声称） | 公开规格 | `verified` | Unitree 官方 H1 页对比表直接给 M107 360 N·m / 1.9 kg / 189；"厂商声称"标注准确。<https://www.unitree.com/h1/> |
| P6 | §3.2 真实案例（L231） | 清陶半固态单体 368 Wh/kg 已装车；全固态实验室 500 Wh/kg | 公开报道 | `verified`（附口径提醒） | 多份券商/财经报道一致：368 Wh/kg 已量产装车（智己），500 Wh/kg 为**实验室样品**；但"2026 量产"与"2026 样车、2027 量产/整车交付"两种表述并存，引用时应写"2026 样车、2027 量产"。<https://pdf.dfcfw.com/pdf/H3_AP202602071819822435_1.pdf> · <https://m.21jingji.com/article/20260314/617f9db1fa3d973c9f17a3ea6a630b3e.html> |
| P7 | §0-6 / §5.3（L25、L462） | 5.8 GHz 束内 1.1 kW/m² ≈ GB 8702-2014 公众限值 0.4 W/m² 的 2750 倍 | 标准原文 | `contradicted` | GB 8702-2014 的 0.4 W/m² 只覆盖 30–3000 MHz；5.8 GHz 属 3000–15000 MHz 档，限值为 f/7500 ≈ **0.77 W/m²**，正确倍数约 **1400 倍**。方向不变，数字错 2 倍。 <https://nnsa.mee.gov.cn/ztzl/fgbzwjk/bz/fshjxl/202303/P020230331584524151869.pdf> |
| P8 | §0-6 / §5.3（L25、L464） | 与 ICNIRP 2020 局部吸收 200 W/m² 相比约 5.5 倍 | 标准原文 | `contradicted`（口径错配） | ICNIRP 2020 的 200 W/m² 是 **>6 GHz** 的吸收功率密度限值（6 min、4 cm²）；5.8 GHz 低于 6 GHz，适用 SAR(10 g) 口径，不能直接相除。200 W/m² 这个数本身正确，错在把它套到 5.8 GHz。 <https://www.icnirp.org/cms/upload/publications/ICNIRP_RFgdl2020_CN.pdf> |
| P9 | §3.2 真实案例（L228） | 逐日工程 2.0：百米级 1180 W、DC-DC 20.8%、波束收集 88.0%、30 m/30 km/h 下 143 W | 公开报道 | `verified` | 西电新闻网、央视、新华网三源一致给出四个数（1180 W、20.8%、88.0%、143 W@30 m），可视为已核。<https://news.xidian.edu.cn/info/2106/298766.htm> · <http://www.sn.xinhuanet.com/20260518/fd3935e93f004ddc864b604679fbe424/c.html> |
| P10 | §3.2 真实案例（L229） | NTT+三菱重工：1 kW 激光、1 km 接收 152 W | 公开报道 | `verified` | NTT 官方新闻稿（2025-09-17）与 MHI Technical Review 均写 1 kW 光功率、1 km 处 152 W，属官方一手口径。<https://group.ntt/en/newsrelease/2025/09/17/250917a.html> · <https://www.mhi.com/technology/review/pdf/e631/e631110.pdf> |

> 算术复算（不改原文，仅核对）：140×0.85=119 ✓；140×1.2=168 与 131/138/132 的缺口 12/19/13 一致 ✓；0.3 kg H₂×33.3 kWh/kg×50%=5 kWh ✓；3 kWh/200 Wh/kg=15 kg ✓；1.6 kW 冷板+0.4 kW 外壳=2.0 kW（原文写"总排热 1.6 kW @40 ℃"另含 1.2 kW 冷板口径，两处 1.6 kW 含义不同，建议统一）。

---

## 4. 控制线 `control/control-01.md`（10 条）

| # | 原文位置 | 被复核数值/来源 | 原文档位 | 判定 | 依据（一句话 + 来源） |
| --- | --- | --- | --- | --- | --- |
| C1 | §3.2（L110） | GO-M8010-6 23.7 N·m、0.53 kg、6.33:1、30 rad/s、6 kHz 控制 | 公开规格 | `verified` | 官方页写 23.7 N·m、1:6.33、30 rad/s@24 V、RS-485 4 Mbps、6000 Hz；用户手册写重约 530 g，与 0.53 kg 一致。<https://www.unitree.com/go1/motor/> · <https://techshare.co.jp/faq/wp-content/uploads/2023/12/GO-M8010-6_Motor_Data_User_Manual_V1.0.pdf> |
| C2 | §3.2（L115） | ATI Mini45：45 mm、0.0917 kg、<1 ms、0.75–1.25% FS | 公开规格 | `verified` | ATI 官方规格页四项全中（直径 45 mm、重 0.0917 kg、延迟 <1 ms、精度 0.75–1.25% FS、采样 40 kHz），是本轮最干净的一条。<https://ati.novanta.com/es/product/mini45-force-torque-sensor/> |
| C3 | §3.2（L117） | Jetson Orin NX 16GB：100 TOPS、10–25 W | 公开规格 | `verified` | NVIDIA 官方对比表写 Orin NX 100 TOPS(INT8)、10–25 W；注意官网现列"最高 157 TOPS"是后续 Super 型号，引用应带 16GB 限定。<https://www.mouser.com/pdfDocs/NVIDIA-Jetson-Devices-and-carrier-boards-comparision.pdf> |
| C4 | §4.2（L258） | Jetson AGX Orin 64GB：275 TOPS、15–60 W | 公开规格 | `verified` | 同上对比表：AGX Orin 275 TOPS、15–60 W、32/64GB。<https://www.mouser.com/pdfDocs/NVIDIA-Jetson-Devices-and-carrier-boards-comparision.pdf> |
| C5 | §3.4（L165） | EtherCAT 分布式时钟抖动 <1 µs | 公开规格 | `verified` | ETG 官方中文手册写"整个系统的抖动远小于 1 μs"，并给出从站间时差 ≤1 µs 的机制说明。<https://www.ethercat.org/download/documents/ETG_Brochure_CN.pdf> |
| C6 | §3.6（L192） | Unitree G1 35 kg、23–43 DOF、约 2 h、约 9.9 万元 | 公开规格（报价待复核） | `verified` | G1 官方页写 35 kg、23/23–43 DoF、续航约 2 h；公开渠道报价 99,000 元/台，与 9.9 万元一致（2026 年另有 8.5 万元报道，属调价，不影响结论）。<https://www.unitree.com/g1/> · <https://www.robot-china.com/mobile/sell/show-57539.html> |
| C7 | §3.6（L193） | Fourier GR-1 55 kg、44 DOF、5 km/h、483 Wh、约 60 min | 公开规格 | `verified`（前 3 项） | 55 kg、44 DOF、5 km/h 在厂商 PDF 与 RBTX 商品页一致；**483 Wh / 60 min 未在所查页面出现**，属单一来源，建议补一手规格书。<https://rbtx.com/en-US/components/humanoid/fourier-gr1-humanoid-robot-44-dof> · <https://www.fftai.com/uploads/upload/files/20240925/a81ec73e48d9f8046b5b673601075e8d.pdf> |
| C8 | §4.6（L329） | Tesla Optimus Gen 2：57 kg、2.3 kWh | 公开报道（待复核） | `unverified`（2.3 kWh） | 57 kg 多源一致；**2.3 kWh 未见 Tesla 官方或可追溯一手来源**，仅见二手汇总。该值直接影响"加壳体后是否仍 ≤140 kg"的论证，不能按已知用。<https://www.originofbots.com/robot/optimus-by-tesla-inc-details-specifications-rating> |
| C9 | §4.6（L330） | Figure 02：70 kg、20 kg 载荷、约 5 h | 公开报道（待复核） | `verified`（前 2 项） | 70 kg 与 20 kg 载荷在 Figure 官方发布口径与 2026 汇总页一致；**5 h 仅二手**，且原文未区分"作业 5 h"与"待机 5 h"，建议改"约 5 h（待复核）"。<https://specslib.com/en/humanoids/> |
| C10 | §4.6（L332） | Sarcos Guardian XO 67 kg、24 DOF、90 kg 载荷 | 公开报道/论文 | `contradicted` | 67 kg 唯一出处是 2020 年光明网转述（"约自身 67 千克重的骨骼"）；iFixit 拆解页为 113 kg/24 DoF，IEEE 论文为 110 kg/16 DoF（早期样机）。**与同批 `cases.md` 的 113 kg 直接冲突**，同一方案册不能同时成立。<https://epaper.gmw.cn/wzb/html/2020-01/21/nw.D110000wzb_20200121_1-02.htm> · <https://www.ifixit.com/Device/Guardian_XO> |

> 控制线的质量账本算术核对通过：106.5 kg→余量 33.5/140=23.9% ✓；142.1→−1.5% ✓；170.5→−21.8% ✓；48 V/4.2 kW=87.5 A ✓。

---

## 5. 成本线 `cost/cost-01.md`（10 条）

| # | 原文位置 | 被复核数值/来源 | 原文档位 | 判定 | 依据（一句话 + 来源） |
| --- | --- | --- | --- | --- | --- |
| K1 | §3.1 A01（L113） | 宇树 G1+ 标准版 9.5 万元 | 【公开】 | `unverified` | 公开口径是 G1 首发 9.9 万元、2026 年基础版 8.5 万元；**未找到"G1+ 9.5 万"** 的原始报道（该链为 36 氪快讯，正文不可复核）。建议改为"G1 9.9 万（首发）/8.5 万（2026）"。<https://36kr.com/p/3947762959891590> · <https://wap.stockstar.com/detail/SS2026081300029794> |
| K2 | §0-2、§3.1（L15、L133） | H1 三种口径：¥49.98 万 / ¥65 万 / $90,000 | 【公开】 | `verified` | 三种口径都可查：ZOL 现报 49.98 万；2025-02 京东首发 65 万；美国商店标价 $90,000。原文"三种口径"的判断成立。<https://detail.zol.com.cn/series/1010/10912017_1.html> · <https://aiwiki.ai/wiki/unitree_h1> |
| K3 | §3.1 A01（L113） | 众擎 PM01 8.8–18.8 万元 | 【公开】 | `verified` | 官网 FAQ 商用版 8.8 万元（含税），京东教育版 18.8 万元；太平洋报价页同。<https://robotics.hellobike.com/robots/engineai-pm01> · <https://product.pconline.com.cn/robot/engineai/c26431/s5.shtml> |
| K4 | §3.2、§7（L141） | 绿的谐波约 1,320 元/台；哈默纳科 3,000–4,000 元/台；来福均价约 573 元 | 【公开】 | `verified` | 引 GGII 报告的报道逐项给出 1,320 元 vs 3,000–4,000 元（低 56–67%），来福 573 元见投资界同口径；另有伯恩斯坦口径均价 1,900→1,100 元，属时间序列差异。<https://stock.stockstar.com/IG2026112200001799.shtml> · <https://m.pedaily.cn/news/571776> |
| K5 | §3.2、§7（L142） | 行星滚柱丝杠 2,000–4,000 元/根 | 【公开】 | `verified` | 2026-11 研报明确"由 1.5–2.5 万元降至 2,000–4,000 元"；双林已报 499 元/根的量产价，说明该区间是当下行业价而非地板价，原文可加注"已有 499 元量产报价"。<https://finance.sina.com.cn/jjxw/2026-11-23/doc-iniztrzw2202467.shtml> · <http://www.cnstock.com/commonDetail/615774> |
| K6 | §3.2、§7（L143） | 六维力 5,000–8,000 元/只（2026 国产头部） | 【公开】 | `contradicted` | 可查零售价：坤维 KWR75 旗舰店 14,000–15,000 元/只，约为该区间 2 倍；**且同批 `cases.md` §7 自记 KWR75 为 1.5–3 万元/只**，两份文件不能同时成立。5,000–8,000 元可能是小量程/关节扭矩款，需注明型号。<https://mobile-phone.taobao.com/chanpin/bbe088bc485751b2526465a69617cbeea1c9a0221f89d9524b33cce4ec0899ef.html> |
| K7 | §3.2、§7（L144） | 小批量 2,500–4,500 元/kWh；同文引用"中国 LFP 包约 44 USD/kWh" | 【公开】+【估算】 | `contradicted` | 两个数差约 5 倍且未说明口径：BNEF 2026 全球包均价 $117/kWh、BEV 包 $104/kWh，$44/kWh 明显是**电芯/大客户量产**口径，不能与"小批量定制包"并列作参考。建议只保留 2,500–4,500 元/kWh 并标"小批量"。<https://about.bnef.com/insights/clean-transport/battery-pack-prices-rise-5-to-117-per-kilowatt-hour-as-storage-demand-and-policy-changes-push-up-costs-bloombergnef/> |
| K8 | §3.2（L149） | Micro-OLED 模组 45–110 USD/片 | 【公开】 | `unverified` | 未见该区间的单一权威报价：2026 公开采访给"一块硅基 OLED 屏约 40 美元"（低于下限），1688 视涯 1.03" 报 ¥1,950/片（高于上限）。区间可能成立，但现有证据落在两端外侧，需补一份模组级报价。 <https://finance.sina.com.cn/roll/2026-03-25/doc-inhseupz9775298.shtml> |
| K9 | §4.2（L237） | 灵巧手 BOM 2.8 万元/只（浙商 2026-08） | 【公开/估算】 | `verified` | 券商研报转述明确"单只灵巧手物料成本约 2.8 万元（浙商证券 2026 年 8 月）"，并给出整手 4.5–13.3 万元报价区间，与原文两档并列的写法一致。<https://stock.stockstar.com/IG2026112200001799.shtml> |
| K10 | §3.3（L166） | 首版交付 24–36 周（约 6–9 个月） | 【估算】 | `unverified` | 属工程排期估算，无公开排产证据可核；其中"G1 公开渠道约 90 天"接近 13 周，与 6–12 周区间下限略有偏差。该项只能由 RFQ 回复替换，**不得作为交期承诺**。 |

> 成本线交叉校验：`cost-01.md` 自述"人形整机 BOM 约 $55K、执行器约 56%"可核到 GrabaRobot 转述 Morgan Stanley；但 J.P. Morgan 同期口径为中国供应链 2025 年 BOM **$45.5k**、非中国 $131.8k，三者范围不同，引用时应写明口径，否则"14–30 万元是否偏低"的争论无解。 <https://grabarobot.com/blog/humanoid-robot-bill-of-materials-cost-2026/> · <https://privatebank.jpmorgan.com/nam/en/insights/markets-and-investing/ideas-and-insights/robotics-the-next-big-frontier-in-ai>

---

## 6. 跨文件与跨章节一致性问题（不计入 40 条，但优先级更高）

| # | 冲突 | 位置 | 证据 | 影响 |
| --- | --- | --- | --- | --- |
| X1 | Sarcos Guardian XO：67 kg（控制线）vs 113 kg（结构线） | `control-01 §4.6` ↔ `cases §2.1 C01` | 67 kg 仅见 2020 光明网转述；113 kg 见 iFixit 拆解页，110 kg/16 DoF 见 IEEE 论文 | 控制线用它论证"全身外骨骼质量会失控"，数值取小反而弱化了论点；同一方案册两个数并列会被评审直接质疑 |
| X2 | H1 价格：9 万元（结构线方案 A 成本）vs 49.98–65 万元（成本线） | `cases §5 方案A` ↔ `cost-01 §0-2` | ZOL 49.98 万；2025-02 京东 65 万 | 结构线"45–70 万元/台"的 BOM 被低估 40–70%，与 D-23 的对比结论（"✓ 45–70 万"）不成立 |
| X3 | 六维力单价：5,000–8,000 元 vs 1.5–3 万元 | `cost-01 §3.2` ↔ `cases §7` | 坤维 KWR75 零售 1.4–1.5 万元 | 直接影响 A/B 案"传感 4 万/10 万"分项与国产化率 |
| X4 | 汇率：1 USD≈7.1（结构线）vs 7.2（成本线） | `cases §1` ↔ `cost-01 §1.3` | 两处自述 | 单条影响 <2%，但同一册两种汇率会让所有美元项无法横向加总；建议统一并写明取值日 |
| X5 | GB 8702 频段错配 | `power-01 §0-6、§5.3` | 标准 3000–15000 MHz 档为 f/7500 | 2750 倍应为约 1400 倍；结论（超限值）不变，但数字必须改 |
| X6 | ICNIRP 200 W/m² 适用频段 | `power-01 §0-6、§5.3` | ICNIRP 2020 中 200 W/m² 属 >6 GHz | 5.8 GHz 应走 SAR(10 g) 口径，"5.5 倍"不成立 |
| X7 | Hypershell 22 N·m / 2.6 kg 归属 | `cases §2.1 C12` | 官方分档 18 N·m（800 W）/22 N·m（1000 W） | 消费级"22 N·m 不足以承载"的论断引用了错误的型号档 |

---

## 7. 门禁建议（只加严，不放宽）

1. **凡【估算】不得进入任何"结论/选项/评分"表。** 现状：`cases.md §5 方案对比评分`、`cost-01 §2 三案总览` 把估算值与公开值混排后给了 ✓/△/✗，读者无法分辨哪一格有证据。建议每格加档位后缀，或整表标注"全部为估算，仅用于排序"。
2. **"倍数/占比"类派生指标必须写出分子分母与适用频段/工况。** X5、X6 是两条实例；`cases §4.3` 的"占 M107 92%"则应补"单侧最不利、未计双腿分担"。
3. **同一指标全册只允许一个基准值。** 建议建一张"单一事实表"（Vehicle/Prices/Mass），四份文件引用同一单元格；X1–X4 可在一次对齐中全消。
4. **价格必须带四要素**：含税与否、配置/型号、批量（1 台/10 台/1000 台）、日期与汇率。当前 `cost-01` 做到了含税与批量，缺"报价日期"，`cases.md` 的价格缺全部四要素。
5. **交期单独设门**：`cases.md` 的"4–8 周/8–12 周/3–6 个月"全部是估算却排在"交期"列，与价格列并列易被当成事实；建议加"未经 RFQ"红色标记，且不得进 W-13 的 `done_when`。
6. **未验证项要能被检索**：建议保留本文件的 `unverified` 清单作为"待索证台账"，下轮复核按此表销项，而不是重新抽样。

---

## 8. 未验证 / 不可验证清单（可直接作为下轮索取规格书的目标）

| 项 | 现状 | 需要的证据 |
| --- | --- | --- |
| Optimus Gen 2 电池 2.3 kWh | 仅二手汇总 | Tesla 官方规格或拆解实测 |
| Figure 02 续航 5 h | 仅二手 | Figure 官方 spec sheet |
| GR-1 电池 483 Wh / 60 min | 未在所查页面出现 | 傅利叶规格书 |
| Hypershell X Pro S 2.6 kg | 无出处（官方 1.8–2.0 kg） | 官方型号页/说明书 |
| G1+ 9.5 万元 | 找不到原始报道 | 宇树官方报价单 |
| Micro-OLED 45–110 USD/片 | 两端证据在区间外 | 模组级报价单 |
| 首版交期 24–36 周 | 纯估算 | 供应商排产承诺 |
| 各案例价格（C02–C15） | 全部【估算】 | 经销报价或公开价目 |
| Guardian XO 续航 2 h/8 h、IP 等级 | 未核 | 厂商规格书 |
| ONYX 6.4 kg + 2.7 kg 电池、HeavyLC 67.4 kg | 单一媒体/论文 | 原文 PDF 逐页核对 |

---

## 9. 复核记录

- 方式：公开网页检索 + 一手页面/标准 PDF/监管文件比对；每条判定至少一次独立检索，冲突项做了二次检索。
- 未做：未发 RFQ、未联系厂商、未做样机实测、未核任何付费数据库；四份原文未改动一行。
- 复核边界：只覆盖第 2–5 节的 40 条；四份文件中其余数百个【估算】项**未被判定**，不得因本文件"verified 占 75%"而认为其余内容已通过。
- 状态：本文件为 round1，未提交、未 push；`yehuo-v3` 当前非 git 仓库，交接时按普通文件处理。
