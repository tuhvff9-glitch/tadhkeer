/* Adhkar counters (saved per day) + hadith filter. */
(function () {
  var AR = '٠١٢٣٤٥٦٧٨٩';
  function toAr(s) { return String(s).replace(/[0-9]/g, function (d) { return AR[+d]; }); }
  function norm(s) {
    return String(s).replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u200C-\u200F]/g, '')
      .replace(/[\u0623\u0625\u0622\u0671]/g, 'ا').replace(/\u0649/g, 'ي').replace(/\u0629/g, 'ه')
      .replace(/\s+/g, ' ').trim();
  }
  var today = new Date().toISOString().slice(0, 10);
  var set = document.body.getAttribute('data-set');
  var key = 'td-adhkar-' + today;

  function store() { try { return JSON.parse(localStorage.getItem(key) || '{}'); } catch (e) { return {}; } }
  function put(o) { try { localStorage.setItem(key, JSON.stringify(o)); } catch (e) {} }

  var items = document.querySelectorAll('.dhikr[data-count]');
  if (items.length && set) {
    var saved = store()[set] || {};
    function paintProgress() {
      var done = 0;
      items.forEach(function (n) { if (+n.getAttribute('data-left') === 0) done++; });
      var bar = document.querySelector('.progress .bar i'), num = document.querySelector('.progress .n');
      if (bar) bar.style.width = (done / items.length * 100) + '%';
      if (num) num.textContent = done === items.length ? 'تمّت كلها ✓' : 'تم ' + toAr(done) + ' من ' + toAr(items.length);
    }
    items.forEach(function (node) {
      var id = node.getAttribute('data-item');
      var total = +node.getAttribute('data-count');
      var left = saved[id] != null ? Math.max(0, Math.min(total, saved[id])) : total;
      var btn = node.querySelector('.counter');
      function draw() {
        node.setAttribute('data-left', left);
        node.classList.toggle('done', left === 0);
        btn.textContent = left === 0 ? '✓' : toAr(left);
        btn.setAttribute('aria-label', left === 0 ? 'تم' : 'باقي ' + toAr(left));
      }
      btn.addEventListener('click', function () {
        left = left === 0 ? total : left - 1;
        var s = store(); s[set] = s[set] || {}; s[set][id] = left; put(s);
        draw(); paintProgress();
      });
      draw();
    });
    paintProgress();
  }

  var search = document.getElementById('q');
  if (search) {
    var cards = [].slice.call(document.querySelectorAll('.had-card'));
    var chips = [].slice.call(document.querySelectorAll('.chip'));
    var active = 'all';
    var empty = document.getElementById('empty');
    function apply() {
      var q = norm(search.value);
      var shown = 0;
      cards.forEach(function (c) {
        var ok = (active === 'all' || c.getAttribute('data-collection') === active) &&
                 (!q || norm(c.getAttribute('data-text')).indexOf(q) > -1);
        c.hidden = !ok; if (ok) shown++;
      });
      if (empty) empty.hidden = shown > 0;
    }
    chips.forEach(function (ch) {
      ch.addEventListener('click', function () {
        active = ch.getAttribute('data-collection');
        chips.forEach(function (o) { o.setAttribute('aria-pressed', o === ch ? 'true' : 'false'); });
        apply();
      });
    });
    search.addEventListener('input', apply);
    var reset = document.getElementById('reset-search');
    if (reset) reset.addEventListener('click', function () {
      search.value = ''; active = 'all';
      chips.forEach(function (o) { o.setAttribute('aria-pressed', o.getAttribute('data-collection') === 'all' ? 'true' : 'false'); });
      apply(); search.focus();
    });
  }
})();
