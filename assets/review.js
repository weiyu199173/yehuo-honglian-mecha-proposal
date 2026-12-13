(function () {
  var DATA = {"intro": "逐题作答，回答会自动保存在本机浏览器，可随时中断续答；完成后点“复制答案”或“导出 Markdown”，把结果发回即可。写不确定的地方也没关系，标注“待研究”，我会去查同类量级与公开资料。", "groups": [{"code": "RD17", "title": "RD-17 内嵌机器人载体", "questions": [{"id": "Q17-01", "q": "载体形态选什么？为什么？", "hint": "考虑典型场景（室内 / 野外 / 废墟）、越障与稳定性、能耗、开发成本，以及与机甲壳体的匹配。", "options": ["人形", "轮腿", "履腿", "混合构型", "暂不确定"]}, {"id": "Q17-02", "q": "载体的角色：只做“内骨架”（不能独立运行），还是本身是一台可独立作业的机器人？", "hint": "决定维修、应急与复用价值，也决定载体自身要投入多少。", "options": ["只做内骨架", "可独立运行", "先内骨架后补独立运行"]}, {"id": "Q17-03", "q": "载体来源：外购成熟机器人平台 + 自研壳体，还是全自研？", "hint": "外购可大幅缩短周期，但受限于接口与性能；自研可控但周期长。", "options": ["外购成熟平台", "全自研", "混合（外购本体 + 自研关键部件）", "已有自研积累"]}, {"id": "Q17-04", "q": "主要作业任务按优先级排个序：搬运 / 精细操作 / 巡检 / 救援 / 伴随保障，第一位是什么？", "hint": "决定自由度、末端执行器与负载指标。", "options": ["搬运", "精细操作", "巡检", "救援", "伴随保障"]}, {"id": "Q17-05", "q": "载体的负载与作业能力目标（额定负载、作业半径、重复定位精度）？", "hint": "不确定可写量级或“待研究”，我会查同类产品量级供你参考。"}, {"id": "Q17-06", "q": "载体的能源：自带电池（与壳体解耦），还是由壳体统一供电？", "hint": "影响独立性、拆装、热管理与安全。", "options": ["载体自带电池", "壳体统一供电", "双路可切换"]}, {"id": "Q17-07", "q": "末端执行器：需要几只手？手爪 / 工具快换接口 / 专用工具？", "hint": "决定操作能力与接口复杂度。", "options": ["双臂 + 手爪", "单臂 + 工具快换", "通用工具接口", "暂不确定"]}, {"id": "Q17-08", "q": "本体安全的底线：失电自锁、抱闸、零力脱开、急停，最低必须满足哪些？", "hint": "关系到人机共处场景与事故后果。", "options": ["失电自锁", "抱闸", "零力脱开", "急停", "全部都要"]}, {"id": "Q17-09", "q": "载体与壳体的耦合方式：分钟级快拆、小时级拆装，还是半永久装配？", "hint": "决定接口复杂度、锁紧可靠性与重复定位精度要求。", "options": ["分钟级快拆", "小时级拆装", "半永久装配"]}, {"id": "Q17-10", "q": "载体开发节奏：先小比例样机验证，还是直接全尺寸？", "hint": "与第 8 章流程调整、附录 G.6 预留要求相关。", "options": ["先小比例样机", "直接全尺寸", "台式验证 → 小比例 → 全尺寸"]}]}, {"code": "RD18", "title": "RD-18 整机总体指标与预算分配", "questions": [{"id": "Q18-01", "q": "整机最硬的三项指标是什么？（必须达到，达不到就否决）", "hint": "例如整机质量、续航、作业负载、速度、环境适应等级。"}, {"id": "Q18-02", "q": "整机质量上限（含载体与壳体）？有没有参考量级？", "hint": "可写“待研究”，我会给出同类系统量级参考。"}, {"id": "Q18-03", "q": "续航时间与任务半径目标：连续作业多久、离开基地多远？", "hint": "决定能源架构与补能方式。"}, {"id": "Q18-04", "q": "作业负载目标（额定 / 峰值）？", "hint": "与 RD-17 的载体负载能力互为约束。"}, {"id": "Q18-05", "q": "速度目标：行走 / 奔跑 / 越障高度 / 爬坡角度？", "hint": "影响动力选型与结构强度。"}, {"id": "Q18-06", "q": "环境适应等级：IP 防护、温度范围、涉水深度、盐雾与 EMC？", "hint": "可按场景分级给出“必须 / 期望”。"}, {"id": "Q18-07", "q": "预算余量策略是否接受（质量 15–25%、功率 20–30%、算力 20–30%、散热 ≥20%）？余量不足时优先保哪项？", "hint": "这是“以后能加新模块”的关键约束。", "options": ["接受该余量", "余量偏低", "余量偏高", "优先保质量", "优先保功率", "优先保算力"]}, {"id": "Q18-08", "q": "成本目标：BOM 上限或单台成本量级？是否考虑量产？", "hint": "与附录 G.3 缺口 G-03 关联。"}, {"id": "Q18-09", "q": "尺寸包络：整机长宽高上限？是否需要通过标准门洞、电梯或车厢？", "hint": "决定载具适配与通过性。"}, {"id": "Q18-10", "q": "第一版样机的验收指标如何收敛？用哪些可测量的指标判断“第一版成功”？", "hint": "与 1.3 第一版样机目标呼应。"}]}]};
  var KEY = 'yhhl-review-answers-v1';
  var modal = document.getElementById('rv-modal');
  if (!modal || !DATA || !DATA.groups) { return; }

  var store = {};
  try { store = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { store = {}; }
  var group = null, idx = 0;
  var $ = function (id) { return document.getElementById(id); };
  var el = {
    title: $('rv-title'), qno: $('rv-qno'), qtext: $('rv-qtext'), hint: $('rv-hint'),
    opts: $('rv-opts'), ans: $('rv-ans'), dots: $('rv-dots'), bar: $('rv-bar'),
    prog: $('rv-prog'), prev: $('rv-prev'), next: $('rv-next'), toast: $('rv-toast')
  };

  function save() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} }
  function ansOf(q) { return store[q.id] || ''; }
  function done(q) { return ansOf(q).trim().length > 0; }
  function countDone(g) { return g.questions.filter(done).length; }

  function toast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add('on');
    setTimeout(function () { el.toast.classList.remove('on'); }, 1800);
  }

  function refreshProgress() {
    var total = group.questions.length, n = countDone(group);
    el.bar.style.width = (total ? Math.round(n / total * 100) : 0) + '%';
    el.prog.textContent = '已答 ' + n + ' / ' + total;
    var btns = el.dots.querySelectorAll('.rv-dot');
    group.questions.forEach(function (q, i) {
      if (btns[i]) { btns[i].classList.toggle('done', done(q)); }
    });
  }

  function renderDots() {
    el.dots.innerHTML = '';
    group.questions.forEach(function (q, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'rv-dot' + (i === idx ? ' on' : '') + (done(q) ? ' done' : '');
      b.innerHTML = '<i></i><span>' + q.id + '</span>';
      b.addEventListener('click', function () { idx = i; render(); });
      el.dots.appendChild(b);
    });
  }

  function render() {
    var q = group.questions[idx];
    el.title.textContent = group.title + ' · 评审问答';
    el.qno.textContent = q.id + '（' + (idx + 1) + ' / ' + group.questions.length + '）';
    el.qtext.textContent = q.q;
    el.hint.textContent = q.hint || '';
    el.hint.style.display = q.hint ? '' : 'none';
    el.opts.innerHTML = '';
    (q.options || []).forEach(function (o) {
      var c = document.createElement('button');
      c.type = 'button';
      c.className = 'rv-chip';
      c.textContent = o;
      c.addEventListener('click', function () {
        var v = el.ans.value.trim();
        el.ans.value = v ? v + '；' + o : o;
        el.ans.dispatchEvent(new Event('input'));
        el.ans.focus();
      });
      el.opts.appendChild(c);
    });
    el.ans.value = ansOf(q);
    el.prev.disabled = idx === 0;
    el.next.disabled = idx === group.questions.length - 1;
    renderDots();
    refreshProgress();
  }

  function open(code) {
    group = DATA.groups.filter(function (g) { return g.code === code; })[0];
    if (!group) { return; }
    var first = group.questions.findIndex(function (q) { return !done(q); });
    idx = first >= 0 ? first : 0;
    modal.hidden = false;
    document.body.classList.add('rv-open');
    render();
    el.ans.focus();
  }

  function close() {
    modal.hidden = true;
    document.body.classList.remove('rv-open');
    refreshLaunch();
  }

  function markdown() {
    var lines = ['# 业火红莲 · ' + group.title + ' 评审问答', ''];
    var now = new Date();
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    lines.push('导出时间：' + now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate()) +
               ' ' + pad(now.getHours()) + ':' + pad(now.getMinutes()) +
               ' ｜ 已答 ' + countDone(group) + ' / ' + group.questions.length);
    lines.push('');
    group.questions.forEach(function (q) {
      lines.push('## ' + q.id + ' ' + q.q);
      if (q.hint) { lines.push('> 提示：' + q.hint); }
      var a = ansOf(q).trim();
      lines.push('');
      lines.push(a ? a : '（未回答）');
      lines.push('');
    });
    return lines.join('\n');
  }

  function refreshLaunch() {
    DATA.groups.forEach(function (g) {
      var hosts = document.querySelectorAll('[data-rv-status="' + g.code + '"]');
      var text = '已答 ' + countDone(g) + ' / ' + g.questions.length + ' 题';
      Array.prototype.forEach.call(hosts, function (host) { host.textContent = text; });
    });
  }

  el.ans.addEventListener('input', function () {
    var q = group.questions[idx];
    store[q.id] = el.ans.value;
    save();
    refreshProgress();
  });
  el.prev.addEventListener('click', function () { if (idx > 0) { idx--; render(); } });
  el.next.addEventListener('click', function () { if (idx < group.questions.length - 1) { idx++; render(); } });

  $('rv-export').addEventListener('click', function () {
    var blob = new Blob([markdown()], { type: 'text/markdown;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'yhhl-' + group.code + '-review.md';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    toast('已导出 Markdown');
  });

  $('rv-copy').addEventListener('click', function () {
    var md = markdown();
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = md;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); toast('已复制到剪贴板'); } catch (e) { toast('复制失败，请用导出'); }
      document.body.removeChild(ta);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(md).then(function () { toast('已复制到剪贴板'); }, fallback);
    } else { fallback(); }
  });

  $('rv-clear').addEventListener('click', function () {
    if (!window.confirm('清空本组全部回答？')) { return; }
    group.questions.forEach(function (q) { delete store[q.id]; });
    save();
    render();
    toast('已清空本组回答');
  });

  Array.prototype.forEach.call(document.querySelectorAll('[data-rv-close]'), function (b) {
    b.addEventListener('click', close);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !modal.hidden) { close(); }
  });
  Array.prototype.forEach.call(document.querySelectorAll('[data-rv-open]'), function (b) {
    b.addEventListener('click', function () { open(b.getAttribute('data-rv-open')); });
  });

  refreshLaunch();
})();
