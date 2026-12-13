(function () {
  var style = getComputedStyle(document.documentElement);
  var accent = style.getPropertyValue('--accent').trim();
  var accent2 = style.getPropertyValue('--accent2').trim();
  var ink = style.getPropertyValue('--ink').trim();
  var muted = style.getPropertyValue('--muted').trim();
  var rule = style.getPropertyValue('--rule').trim();
  var bg2 = style.getPropertyValue('--bg2').trim();
  var DATA = /*__DATA__*/;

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
