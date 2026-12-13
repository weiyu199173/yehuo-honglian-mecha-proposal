(function () {
  var search = document.getElementById('reg-search');
  var selGroup = document.getElementById('reg-group');
  var selPrio = document.getElementById('reg-prio');
  var selCat = document.getElementById('reg-cat');
  var reset = document.getElementById('reg-reset');
  var counter = document.getElementById('reg-count');
  if (!search) { return; }
  var rows = Array.prototype.slice.call(document.querySelectorAll('table.reg tbody tr'));
  var groups = Array.prototype.slice.call(document.querySelectorAll('h4[id^="reg-"]'));

  function apply() {
    var q = search.value.trim().toLowerCase();
    var g = selGroup.value, p = selPrio.value, c = selCat.value;
    var shown = 0;
    rows.forEach(function (tr) {
      var ok = (!q || tr.textContent.toLowerCase().indexOf(q) >= 0) &&
               (!p || tr.querySelector('.prio').textContent.trim() === p) &&
               (!c || tr.children[2].textContent.trim() === c);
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

  [search, selGroup, selPrio, selCat].forEach(function (el) {
    el.addEventListener('input', apply);
    el.addEventListener('change', apply);
  });
  reset.addEventListener('click', function () {
    search.value = ''; selGroup.value = ''; selPrio.value = ''; selCat.value = '';
    apply();
  });
  apply();
})();
