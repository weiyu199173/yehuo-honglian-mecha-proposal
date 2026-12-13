(function () {
  var style = getComputedStyle(document.documentElement);
  var accent = style.getPropertyValue('--accent').trim();
  var accent2 = style.getPropertyValue('--accent2').trim();
  var ink = style.getPropertyValue('--ink').trim();
  var muted = style.getPropertyValue('--muted').trim();
  var rule = style.getPropertyValue('--rule').trim();
  var bg2 = style.getPropertyValue('--bg2').trim();
  var DATA = {"groups": [["RD01", "RD01 人工智能辅助系统", 9], ["RD02", "RD02 能源系统", 7], ["RD03", "RD03 信息输入系统", 12], ["RD04", "RD04 人体意图识别与人机交互", 6], ["RD05", "RD05 运动与姿态控制", 3], ["RD06", "RD06 结构与穿戴适配", 5], ["RD07", "RD07 环境适应与生命保障", 3], ["RD08", "RD08 通信与数据安全", 6], ["RD09", "RD09 执行器与动力输出", 6], ["RD10", "RD10 热管理与散热", 4], ["RD11", "RD11 安全冗余与故障保护", 3], ["RD12", "RD12 维护升级与模块化扩展", 5], ["RD13", "RD13 任务载荷与外部接口", 3], ["RD14", "RD14 电磁兼容与抗干扰", 3], ["RD15", "RD15 人机工效与舒适性", 3], ["RD16", "RD16 可靠性、可测试性、可维修性", 4], ["PWR", "PWR 混合动力架构", 62], ["ENV-L", "ENV-L 陆地环境", 6], ["ENV-S", "ENV-S 天空环境", 6], ["ENV-M", "ENV-M 海洋环境", 7], ["ENV-C", "ENV-C 跨环境共用方案（待验证猜想）", 4], ["ENV-F", "ENV-F 远期 / 非当前工程目标（低可行性）", 3], ["ENV-P", "ENV-P 验证优先级", 3], ["HMI", "HMI 头盔显示 / 声学 / 多模态输入", 69], ["DBD1", "DBD1 离子风致动器（混合动力与热管理辅助）", 16], ["DBD2", "DBD2 阵列化与函道化推进器改造", 22], ["DBD3", "DBD3 无叶风扇式三级气流放大", 25], ["AERO", "AERO 短时飞行 / 吸附辅助方案", 16], ["ARCH", "ARCH 平台形态与总体架构", 21], ["PROC", "PROC 机甲 18 步流程节点", 18], ["COMMON", "COMMON 跨流程共用项", 11], ["REQ", "REQ 需求完整性与可行性审查", 22], ["RD17", "RD17 内嵌机器人载体", 10], ["RD18", "RD18 整机总体指标与预算分配", 10]], "cats": [["指标与目标值", 130], ["安全与风险", 59], ["选型与方案", 50], ["流程与交付物", 47], ["测试与验证", 35], ["接口与协议", 29], ["排期与资源", 29], ["其他待确认", 27], ["计算与仿真", 7]], "prios": [["P0", 125], ["P1", 225], ["P2", 63]]};

  function baseOption() {
    return {
      animation: false,
      tooltip: { trigger: 'axis', appendToBody: true, axisPointer: { type: 'shadow' } },
      grid: { left: 12, right: 28, top: 16, bottom: 12, containLabel: true },
      textStyle: { fontFamily: getComputedStyle(document.body).fontFamily, color: ink }
    };
  }

  // 图 6：各登记分组待完善项数量
  var g = DATA.groups.slice().reverse();
  var c1 = echarts.init(document.getElementById('chart-group'), null, { renderer: 'svg' });
  c1.setOption(Object.assign(baseOption(), {
    tooltip: { trigger: 'axis', appendToBody: true, axisPointer: { type: 'shadow' } },
    xAxis: { type: 'value', splitLine: { lineStyle: { color: rule } }, axisLabel: { color: muted } },
    yAxis: { type: 'category', data: g.map(function (d) { return d[1]; }), axisLabel: { color: ink, fontSize: 11 },
             axisLine: { lineStyle: { color: rule } }, axisTick: { show: false } },
    series: [{ type: 'bar', data: g.map(function (d) { return d[2]; }), barMaxWidth: 18,
               itemStyle: { color: accent, borderRadius: [0, 3, 3, 0] },
               label: { show: true, position: 'right', color: muted, fontSize: 11 } }]
  }));

  // 图 7：类别分布
  var c2 = echarts.init(document.getElementById('chart-cat'), null, { renderer: 'svg' });
  c2.setOption(Object.assign(baseOption(), {
    xAxis: { type: 'value', splitLine: { lineStyle: { color: rule } }, axisLabel: { color: muted } },
    yAxis: { type: 'category', data: DATA.cats.map(function (d) { return d[0]; }).reverse(),
             axisLabel: { color: ink }, axisLine: { lineStyle: { color: rule } }, axisTick: { show: false } },
    series: [{ type: 'bar', data: DATA.cats.map(function (d) { return d[1]; }).reverse(), barMaxWidth: 20,
               itemStyle: { color: accent2, borderRadius: [0, 3, 3, 0] },
               label: { show: true, position: 'right', color: muted, fontSize: 11 } }]
  }));

  // 图 8：优先级分布
  var c3 = echarts.init(document.getElementById('chart-prio'), null, { renderer: 'svg' });
  c3.setOption({
    animation: false,
    tooltip: { trigger: 'item', appendToBody: true, formatter: '{b}：{c} 条（{d}%）' },
    color: [accent, accent2, muted],
    legend: { bottom: 0, textStyle: { color: ink } },
    series: [{ type: 'pie', radius: ['45%', '68%'], center: ['50%', '45%'],
               data: DATA.prios.map(function (k) { return { name: k[0], value: k[1] }; }),
               label: { formatter: '{b}\n{c} 条', color: ink, fontSize: 12 },
               itemStyle: { borderColor: '#fff', borderWidth: 2 } }]
  });

  window.addEventListener('resize', function () { c1.resize(); c2.resize(); c3.resize(); });
})();
