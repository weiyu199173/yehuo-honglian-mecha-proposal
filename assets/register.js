(function () {
  var toc = document.querySelector('.toc details');
  if (toc && window.matchMedia) {
    var mq = window.matchMedia('(max-width:1000px)');
    var syncToc = function () { toc.open = !mq.matches; };
    syncToc();
    if (mq.addEventListener) { mq.addEventListener('change', syncToc); }
  }
  function syncStick() {
    var bar = document.querySelector('.reg-filter');
    document.documentElement.style.setProperty('--stick', (bar ? bar.offsetHeight : 0) + 'px');
  }
  syncStick();
  window.addEventListener('resize', syncStick);
  window.addEventListener('load', syncStick);
  var search = document.getElementById('reg-search');
  if (!search) { return; }
  var sel = {
    group: document.getElementById('reg-group'),
    prio: document.getElementById('reg-prio'),
    cat: document.getElementById('reg-cat'),
    status: document.getElementById('reg-status')
  };
  var reset = document.getElementById('reg-reset');
  var counter = document.getElementById('reg-count');
  var rows = Array.prototype.slice.call(document.querySelectorAll('table.reg tbody tr'));
  var groups = Array.prototype.slice.call(document.querySelectorAll('h4[id^="reg-"]'));

  function apply() {
    var q = search.value.trim().toLowerCase();
    var shown = 0;
    rows.forEach(function (tr) {
      var ok = (!q || tr.textContent.toLowerCase().indexOf(q) >= 0) &&
               (!sel.group.value || tr.parentNode.getAttribute('data-group') === sel.group.value) &&
               (!sel.prio.value || tr.getAttribute('data-prio') === sel.prio.value) &&
               (!sel.cat.value || tr.getAttribute('data-cat') === sel.cat.value) &&
               (!sel.status.value || tr.getAttribute('data-status') === sel.status.value);
      tr.classList.toggle('hidden', !ok);
      if (ok) { shown++; }
    });
    groups.forEach(function (h) {
      var tbl = h.nextElementSibling;
      var visible = tbl ? tbl.querySelectorAll('tbody tr:not(.hidden)').length : 0;
      h.classList.toggle('hidden', visible === 0);
    });
    counter.textContent = '显示 ' + shown + ' / ' + rows.length + ' 条';
  }

  [search].concat(Object.keys(sel).map(function (k) { return sel[k]; })).forEach(function (el) {
    el.addEventListener('input', apply);
    el.addEventListener('change', apply);
  });
  reset.addEventListener('click', function () {
    search.value = '';
    Object.keys(sel).forEach(function (k) { sel[k].value = ''; });
    apply();
  });
  apply();
})();
