/* Prayer times: computed in the browser with adhan (MIT), Egyptian method. No network, no keys. */
(function () {
  var AR = '٠١٢٣٤٥٦٧٨٩';
  function toAr(s) { return String(s).replace(/[0-9]/g, function (d) { return AR[+d]; }); }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }

  var CITIES = [
    ['القاهرة', 30.0444, 31.2357], ['الجيزة', 30.0131, 31.2089], ['الإسكندرية', 31.2001, 29.9187],
    ['بورسعيد', 31.2653, 32.3019], ['السويس', 29.9668, 32.5498], ['الإسماعيلية', 30.5965, 32.2715],
    ['دمياط', 31.4165, 31.8133], ['المنصورة', 31.0409, 31.3785], ['طنطا', 30.7865, 31.0004],
    ['الزقازيق', 30.5877, 31.5020], ['دمنهور', 31.0341, 30.4682], ['كفر الشيخ', 31.1107, 30.9388],
    ['بنها', 30.4660, 31.1840], ['شبين الكوم', 30.5556, 31.0090], ['الفيوم', 29.3084, 30.8428],
    ['بني سويف', 29.0744, 31.0979], ['المنيا', 28.1099, 30.7503], ['أسيوط', 27.1809, 31.1837],
    ['سوهاج', 26.5591, 31.6957], ['قنا', 26.1551, 32.7160], ['الأقصر', 25.6872, 32.6396],
    ['أسوان', 24.0889, 32.8998], ['الغردقة', 27.2579, 33.8116], ['شرم الشيخ', 27.9158, 34.3300],
    ['العريش', 31.1316, 33.8033], ['مرسى مطروح', 31.3543, 27.2373], ['الخارجة', 25.4510, 30.5460]
  ];
  var NAMES = { fajr: 'الفجر', sunrise: 'الشروق', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء' };
  var ORDER = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];

  var el = {
    city: document.getElementById('city'),
    geo: document.getElementById('geo'),
    date: document.getElementById('pdate'),
    name: document.getElementById('next-name'),
    at: document.getElementById('next-at'),
    cd: document.getElementById('next-cd'),
    times: document.getElementById('times')
  };
  if (!el.times) return;

  var place = load();
  var state = { pt: null, next: null, timer: null };

  function load() {
    try { var s = JSON.parse(localStorage.getItem('td-place') || 'null'); if (s && s.lat) return s; } catch (e) {}
    return { label: 'القاهرة', lat: 30.0444, lon: 31.2357, city: 0 };
  }
  function save() { try { localStorage.setItem('td-place', JSON.stringify(place)); } catch (e) {} }

  function fmtTime(d) {
    var h = d.getHours(), m = d.getMinutes(), s = h < 12 ? 'ص' : 'م';
    var h12 = h % 12; if (h12 === 0) h12 = 12;
    return toAr(h12) + ':' + toAr(pad(m)) + ' ' + s;
  }
  function fmtDate(d) {
    var wd = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'][d.getDay()];
    var mo = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'][d.getMonth()];
    return wd + ' ' + toAr(d.getDate()) + ' ' + mo;
  }
  function compute(now) {
    var c = new adhan.Coordinates(place.lat, place.lon);
    var params = adhan.CalculationMethod.Egyptian();
    var pt = new adhan.PrayerTimes(c, now, params);
    state.pt = pt;
    var p = pt.nextPrayer(now);
    var when;
    if (p === adhan.Prayer.None) {
      var tomorrow = new Date(now.getTime() + 864e5);
      var pt2 = new adhan.PrayerTimes(c, tomorrow, params);
      state.next = { key: 'fajr', at: pt2.fajr };
    } else {
      state.next = { key: p, at: pt.timeForPrayer(p) };
    }
    return pt;
  }
  function paintTimes(pt, now) {
    var html = '';
    for (var i = 0; i < ORDER.length; i++) {
      var k = ORDER[i], t = pt[ORDER[i]];
      if (!t) continue;
      var cur = state.next && state.next.key === k ? ' now' : '';
      html += '<div class="' + cur.trim() + '"><div class="lbl">' + NAMES[k] + '</div><div class="val">' + fmtTime(t) + '</div></div>';
    }
    el.times.innerHTML = html;
  }
  function paintNext(now) {
    var n = state.next;
    el.name.textContent = NAMES[n.key];
    el.at.textContent = fmtTime(n.at);
    var diff = n.at - now;
    if (diff < 0) diff = 0;
    var mins = Math.floor(diff / 60000), h = Math.floor(mins / 60), m = mins % 60;
    var txt;
    if (mins < 1) txt = 'الآن';
    else if (h > 0) txt = toAr(h) + ' س ' + toAr(m) + ' د';
    else txt = toAr(m) + ' د';
    el.cd.innerHTML = '<b>' + txt + '</b>متبقي';
  }
  function tick() {
    var now = new Date();
    if (!state.pt || now >= state.next.at) { compute(now); paintTimes(state.pt, now); }
    paintNext(now);
    el.date.textContent = fmtDate(now);
  }
  function buildCitySelect() {
    var s = el.city;
    s.innerHTML = CITIES.map(function (c, i) { return '<option value="' + i + '">' + c[0] + '</option>'; }).join('')
      + '<option value="gps">موقعي</option>';
    s.value = place.city != null ? String(place.city) : 'gps';
    if (place.city == null) { var o = document.createElement('option'); o.value = 'here'; o.textContent = place.label; s.insertBefore(o, s.firstChild); s.value = 'here'; }
  }
  el.city.addEventListener('change', function () {
    var v = el.city.value;
    if (v === 'gps') { geo(); return; }
    if (v === 'here') { place.city = null; save(); refresh(); return; }
    var c = CITIES[+v];
    place = { label: c[0], lat: c[1], lon: c[2], city: +v };
    save(); refresh();
  });
  function geo() {
    if (!navigator.geolocation) { alert('المتصفح لا يدعم تحديد الموقع. اختر مدينتك من القائمة.'); return; }
    el.city.disabled = true;
    navigator.geolocation.getCurrentPosition(function (pos) {
      place = { label: 'موقعي', lat: pos.coords.latitude, lon: pos.coords.longitude, city: null };
      save(); buildCitySelect(); el.city.disabled = false; refresh();
    }, function () {
      el.city.disabled = false; el.city.value = place.city != null ? String(place.city) : 'here';
      alert('لم نتمكن من قراءة موقعك. اختر مدينتك من القائمة.');
    }, { timeout: 8000, maximumAge: 600000 });
  }
  if (el.geo) el.geo.addEventListener('click', geo);

  function refresh() {
    compute(new Date());
    paintTimes(state.pt, new Date());
    tick();
  }
  buildCitySelect();
  refresh();
  state.timer = setInterval(tick, 1000);
})();
