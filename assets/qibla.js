/* Qibla bearing: great-circle heading to the Kaaba, computed here, no service. */
(function () {
  var KAABA = [21.4225, 39.8262];
  var AR = '٠١٢٣٤٥٦٧٨٩';
  var toAr = function (s) { return String(s).replace(/[0-9]/g, function (d) { return AR[+d]; }); };
  var NAMES = ['شمال', 'شمال شرق', 'شرق', 'جنوب شرق', 'جنوب', 'جنوب غرب', 'غرب', 'شمال غرب'];

  function bearing(lat, lon) {
    var p1 = lat * Math.PI / 180, p2 = KAABA[0] * Math.PI / 180, dl = (KAABA[1] - lon) * Math.PI / 180;
    var y = Math.sin(dl), x = Math.cos(p1) * Math.tan(p2) - Math.sin(p1) * Math.cos(dl);
    return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
  }
  function distance(lat, lon) {
    var R = 6371.0088, p1 = lat * Math.PI / 180, p2 = KAABA[0] * Math.PI / 180;
    var dp = p2 - p1, dl = (KAABA[1] - lon) * Math.PI / 180;
    var a = Math.sin(dp / 2) * Math.sin(dp / 2) + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) * Math.sin(dl / 2);
    return 2 * R * Math.asin(Math.sqrt(a));
  }
  function dirName(b) { return NAMES[Math.round(b / 45) % 8]; }

  var el = {
    city: document.getElementById('q-city'), geo: document.getElementById('q-geo'),
    deg: document.getElementById('q-deg'), dir: document.getElementById('q-dir'),
    km: document.getElementById('q-km'), dial: document.getElementById('q-dial'),
    needle: document.getElementById('q-needle'), btn: document.getElementById('q-start'),
    hint: document.getElementById('q-hint'), live: document.getElementById('q-live')
  };
  if (!el.deg) return;

  var place = window.placeLoad();
  var heading = null, watch = null;

  function draw() {
    var b = bearing(place.lat, place.lon);
    el.deg.textContent = toAr(Math.round(b)) + '°';
    el.dir.textContent = dirName(b);
    el.km.textContent = toAr(Math.round(distance(place.lat, place.lon)));
    var nb = heading == null ? b : ((b - heading) % 360 + 360) % 360;
    el.needle.style.transform = 'rotate(' + nb.toFixed(2) + 'deg)';
    if (heading == null) {
      el.dial.style.transform = 'rotate(0deg)';
      el.live.textContent = 'الهاتف ثابت';
      el.hint.textContent = 'من الشمال، اتجه ' + toAr(Math.round(b)) + '° مع عقارب الساعة (' + dirName(b) + ').';
    } else {
      el.dial.style.transform = 'rotate(' + (-heading).toFixed(2) + 'deg)';
      var rel = ((b - heading) % 360 + 360) % 360;
      var turn = rel > 180 ? rel - 360 : rel;
      el.live.textContent = 'البوصلة تعمل';
      el.hint.textContent = Math.abs(turn) < 4 ? 'أنت في اتجاه القبلة الآن.'
        : 'أدر الهاتف ' + toAr(Math.round(Math.abs(turn))) + '° ' + (turn > 0 ? 'يمينًا' : 'يسارًا') + '.';
    }
  }
  function setPlace(p) { place = p; window.placeSave(p); draw(); }
  function buildCities() {
    var s = el.city;
    s.innerHTML = window.PLACES.map(function (c, i) { return '<option value="' + i + '">' + c[0] + '</option>'; }).join('') + '<option value="gps">موقعي</option>';
    if (place.city != null) s.value = String(place.city);
    else { var o = document.createElement('option'); o.value = 'here'; o.textContent = place.label; s.insertBefore(o, s.firstChild); s.value = 'here'; }
  }
  el.city.addEventListener('change', function () {
    var v = el.city.value;
    if (v === 'gps') { geo(); return; }
    if (v === 'here') { var p = window.placeLoad(); p.city = null; setPlace(p); return; }
    var c = window.PLACES[+v];
    setPlace({ label: c[0], lat: c[1], lon: c[2], city: +v });
  });
  function geo() {
    if (!navigator.geolocation) { alert('المتصفح لا يدعم تحديد الموقع. اختر مدينتك.'); return; }
    navigator.geolocation.getCurrentPosition(function (pos) {
      setPlace({ label: 'موقعي', lat: pos.coords.latitude, lon: pos.coords.longitude, city: null });
      buildCities(); el.city.value = 'here';
    }, function () { alert('لم نتمكن من قراءة موقعك. اختر مدينتك من القائمة.'); }, { timeout: 8000, maximumAge: 600000 });
  }
  if (el.geo) el.geo.addEventListener('click', geo);

  function onOrient(e) {
    var h = null;
    if (typeof e.webkitCompassHeading === 'number' && !isNaN(e.webkitCompassHeading)) h = e.webkitCompassHeading;
    else if (e.absolute && typeof e.alpha === 'number') h = 360 - e.alpha;
    else if (typeof e.alpha === 'number') h = 360 - e.alpha;
    if (h == null) return;
    heading = h;
    draw();
  }
  function start() {
    if (watch) return;
    var ev = ('ondeviceorientationabsolute' in window) ? 'deviceorientationabsolute' : 'deviceorientation';
    window.addEventListener(ev, onOrient, true);
    window.addEventListener('deviceorientation', onOrient, true);
    watch = ev;
    el.btn.hidden = true;
    setTimeout(function () { if (heading == null) el.hint.textContent = 'جهازك لا يرسل قراءة بوصلة. استخدم الرقم: ' + toAr(Math.round(bearing(place.lat, place.lon))) + '° من الشمال.'; }, 2500);
  }
  el.btn.addEventListener('click', function () {
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
      DeviceOrientationEvent.requestPermission().then(function (r) { if (r === 'granted') start(); else el.hint.textContent = 'لم يُسمح بالوصول إلى البوصلة. استخدم الرقم: ' + toAr(Math.round(bearing(place.lat, place.lon))) + '° من الشمال.'; })
        .catch(function () { el.hint.textContent = 'لم يُسمح بالوصول إلى البوصلة.'; });
    } else start();
  });

  buildCities(); draw();
})();
