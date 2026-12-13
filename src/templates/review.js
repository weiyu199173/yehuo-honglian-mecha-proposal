(function () {
  var DATA = /*__DATA__*/;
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
