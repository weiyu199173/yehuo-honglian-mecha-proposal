/* BA-A 图表数据：与 facts.json 同源，供演示页与方案页直接引用。 */
window.YH_DATA = {
  mass: {
    unit: "kg",
    total: 127.0,
    typical: [126, 129],
    envelope: [125, 140],
    items: [
      { label: "载体", value: 45.0, status: "E", color: "steel" },
      { label: "承力框架", value: 16.0, status: "E", color: "silver" },
      { label: "防护 / 蒙皮", value: 12.0, status: "E", color: "slate" },
      { label: "能源 3 kWh", value: 15.0, status: "V", color: "gold" },
      { label: "热管理", value: 5.5, status: "E", color: "flame" },
      { label: "算力 / 感知", value: 4.5, status: "E", color: "cyan" },
      { label: "任务载荷", value: 6.0, status: "E", color: "violet" },
      { label: "5 点快拆", value: 7.0, status: "V", color: "ember" },
      { label: "未分配余量", value: 16.0, status: "E", color: "muted" }
    ]
  },
  power: {
    unit: "kW",
    energyKwh: 3.0,
    usableKwh: 2.7,
    peakKw: 6.0,
    points: [
      { label: "待机", x: 0.35, y: 7.7, hLabel: "7.7 h" },
      { label: "工位", x: 0.45, y: 6.0, hLabel: "6.0 h" },
      { label: "行走", x: 0.9, y: 3.0, hLabel: "3.0 h" },
      { label: "奔跑", x: 2.0, y: 1.35, hLabel: "1.35 h" }
    ],
    modes: [
      { label: "待机", value: 0.35, status: "E" },
      { label: "工位", value: 0.45, status: "E" },
      { label: "行走", value: 0.9, status: "E" },
      { label: "奔跑", value: 2.0, status: "E" }
    ]
  },
  cost: {
    unit: "万元",
    cases: [
      { label: "A 可行性", min: 31.0, max: 79.1, firstMin: 49, firstMax: 137 },
      { label: "B 突破", min: 71, max: 152, firstMin: 142, firstMax: 330 },
      { label: "C 猜想", min: 14, max: 30, firstMin: 18, firstMax: 42 }
    ],
    structure: [
      { label: "载体", min: 30, max: 35 },
      { label: "快拆接口", min: 8, max: 20 },
      { label: "结构 / 复材", min: 13, max: 18 },
      { label: "感知 / 算力", min: 11, max: 15 },
      { label: "热 / 线束 / 防护", min: 7, max: 10 },
      { label: "头盔", min: 6, max: 9 },
      { label: "关节 / 执行器", min: 5, max: 8 },
      { label: "末端 / 工具", min: 3, max: 5 },
      { label: "能源", min: 2, max: 4 },
      { label: "标准件 / 辅材", min: 1, max: 3 }
    ]
  },
  risks: [
    { id: "R-C02", label: "载体价格口径错误", l: 4, i: 5, mitigation: "2026 公开价重算 + 询价", status: "E" },
    { id: "R-PLAT", label: "平台接口封闭", l: 4, i: 5, mitigation: "索取 SDK / 接口清单，合同约定", status: "E" },
    { id: "R-THERM", label: "1.6 kW 热负荷触顶", l: 4, i: 4, mitigation: "液冷 + 工位对接 + 降额", status: "E" },
    { id: "R-C04", label: "整机质量超 140 kg", l: 3, i: 5, mitigation: "载体 ≤58 kg；余量口径定稿", status: "E" },
    { id: "R-C17", label: "B 案超预算", l: 3, i: 5, mitigation: "分阶段投入；奔跑二期", status: "E" },
    { id: "R-QR", label: "快拆精度 ↔ 质量 / 成本", l: 3, i: 4, mitigation: "2 锥销 + 端面；1 万次插拔", status: "E" },
    { id: "R-C13", label: "无线输电成本 / 安全", l: 3, i: 4, mitigation: "工位侧受能；首版只预留", status: "E" },
    { id: "R-CERT", label: "认证与合规缺口", l: 3, i: 4, mitigation: "提前做认证路径与预算", status: "E" }
  ],
  sankey: {
    unit: "W",
    nodes: [
      { id: "battery", label: "电池 3 kWh", col: 0 },
      { id: "bus", label: "60 V 母线", col: 1 },
      { id: "drive", label: "载体驱动", col: 2 },
      { id: "compute", label: "算力 / 感知", col: 2 },
      { id: "thermal", label: "热管理", col: 2 },
      { id: "mech", label: "机械输出", col: 3 },
      { id: "heat", label: "废热", col: 3 }
    ],
    links: [
      { source: "battery", target: "bus", value: 880 },
      { source: "battery", target: "heat", value: 20 },
      { source: "bus", target: "drive", value: 700 },
      { source: "bus", target: "compute", value: 100 },
      { source: "bus", target: "thermal", value: 80 },
      { source: "drive", target: "mech", value: 595 },
      { source: "drive", target: "heat", value: 105 },
      { source: "compute", target: "heat", value: 100 },
      { source: "thermal", target: "heat", value: 80 }
    ]
  }
};
