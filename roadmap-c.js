/* Deenna roadmap C — Ramadan, Zakat, Duas by need, English landing.
   Standalone: injects its own CSS, no dependencies except optional window.PT
   (prayer.js) + saved place in localStorage 'deenna.settings' for imsak/iftar.
   Exposes window.RoadmapC = { ramadan(el), zakat(el), duas(el), english(el) }. */
(function () {
  'use strict';

  /* ---------- helpers ---------- */
  var ARD = '٠١٢٣٤٥٦٧٨٩';
  function arNum(s) { return String(s).replace(/[0-9]/g, function (d) { return ARD[+d]; }); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function storeGet(k, fb) {
    try { var v = JSON.parse(localStorage.getItem(k)); return (v == null ? fb : v); }
    catch (e) { return fb; }
  }
  function storeSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  /* parse a number accepting Arabic-Indic digits, commas and spaces */
  function num(v) {
    if (v == null) return 0;
    var s = String(v).replace(/[٠-٩]/g, function (d) { return ARD.indexOf(d); })
      .replace(/[,،\s]/g, '').replace(/[٫]/g, '.');
    var n = parseFloat(s);
    return isFinite(n) && n > 0 ? n : 0;
  }
  function money(n) {
    if (!isFinite(n)) return '—';
    var r = Math.round(n * 100) / 100;
    try { return r.toLocaleString('ar-EG', { maximumFractionDigits: 2 }); }
    catch (e) { return arNum(r.toLocaleString('en-US')); }
  }
  var GREG_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو',
    'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  var WEEKDAYS = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  function gregTxt(d) {
    return WEEKDAYS[d.getDay()] + ' ' + arNum(d.getDate()) + ' ' +
      GREG_MONTHS[d.getMonth()] + ' ' + arNum(d.getFullYear());
  }

  /* ---------- CSS (injected once) ---------- */
  function injectCSS() {
    if (document.getElementById('rmc-style')) return;
    var css = [
      '.rmc{font-family:inherit;color:var(--text,#122026);line-height:1.9}',
      '.rmc[dir="rtl"]{text-align:right}.rmc[dir="ltr"]{text-align:left;line-height:1.65}',
      '.rmc h2{font-size:24px;margin:4px 0 6px;color:var(--emerald,#123F35)}',
      '[data-theme="dark"] .rmc h2{color:var(--gold,#D4AF70)}',
      '.rmc h3{font-size:18px;margin:0 0 8px;color:var(--emerald,#123F35)}',
      '[data-theme="dark"] .rmc h3{color:var(--gold,#D4AF70)}',
      '.rmc .rmc-sub{color:var(--text-muted,#536770);font-size:14px;margin:0 0 14px}',
      '.rmc-card{background:var(--surface,#fff);border:1px solid var(--border,#DCE5E0);',
      'border-radius:16px;padding:16px;margin:0 0 14px;box-shadow:var(--card-shadow,0 10px 26px rgba(16,28,43,.055))}',
      '.rmc-hero{background:linear-gradient(135deg,var(--hero-1,#1C5F4D),var(--hero-3,#0B2422));',
      'color:#F5F1E8;border:none;text-align:center;padding:22px 16px}',
      '.rmc-hero h2,.rmc-hero h3{color:#F5F1E8}',
      '.rmc-hero .rmc-sub{color:rgba(245,241,232,.85)}',
      '.rmc-count{display:flex;gap:8px;justify-content:center;margin:14px 0 6px;flex-wrap:wrap}',
      '.rmc-count div{background:rgba(245,241,232,.12);border:1px solid rgba(212,175,112,.55);',
      'border-radius:14px;min-width:68px;padding:8px 6px}',
      '.rmc-count b{display:block;font-size:28px;line-height:1.2;color:#D4AF70}',
      '.rmc-count span{font-size:12px;opacity:.9}',
      '.rmc-note{font-size:13px;color:var(--text-muted,#536770);background:var(--surface-alt,#EBF1EE);',
      'border-radius:12px;padding:10px 12px;margin-top:10px}',
      '.rmc-hero .rmc-note{background:rgba(245,241,232,.1);color:rgba(245,241,232,.92)}',
      '.rmc-grid2{display:grid;grid-template-columns:1fr 1fr;gap:10px}',
      '@media(max-width:480px){.rmc-grid2{grid-template-columns:1fr}}',
      '.rmc-time{text-align:center;border:1px solid var(--border,#DCE5E0);border-radius:14px;padding:12px 8px}',
      '.rmc-time .lbl{font-size:13px;color:var(--text-muted,#536770)}',
      '.rmc-time .val{font-size:26px;font-weight:700;color:var(--emerald,#123F35)}',
      '[data-theme="dark"] .rmc-time .val{color:var(--gold,#D4AF70)}',
      '.rmc-days{display:grid;grid-template-columns:repeat(6,1fr);gap:8px}',
      '@media(max-width:480px){.rmc-days{grid-template-columns:repeat(5,1fr)}}',
      '.rmc-day{border:1px solid var(--border,#DCE5E0);background:var(--surface,#fff);color:inherit;',
      'border-radius:12px;padding:8px 2px;font-family:inherit;cursor:pointer;text-align:center}',
      '.rmc-day b{display:block;font-size:16px}.rmc-day span{font-size:11px;color:var(--text-muted,#536770)}',
      '.rmc-day.fast{background:var(--primary,#0F6B47);border-color:var(--primary,#0F6B47);color:#fff}',
      '.rmc-day.fast span{color:rgba(255,255,255,.85)}',
      '.rmc-day.excused{background:rgba(212,175,112,.28);border-color:var(--gold,#D4AF70)}',
      '.rmc-day.missed{background:rgba(190,60,50,.12);border-color:rgba(190,60,50,.45)}',
      '.rmc-bar{height:10px;border-radius:99px;background:var(--surface-alt,#EBF1EE);overflow:hidden;margin:8px 0}',
      '.rmc-bar i{display:block;height:100%;background:linear-gradient(90deg,var(--primary,#0F6B47),var(--gold,#D4AF70));transition:width .3s}',
      '.rmc-btn{border:1px solid var(--gold,#D4AF70);background:transparent;color:inherit;border-radius:12px;',
      'padding:8px 14px;font-family:inherit;font-size:14px;cursor:pointer}',
      '.rmc-btn.solid{background:var(--primary,#0F6B47);border-color:var(--primary,#0F6B47);color:#fff}',
      '.rmc label.rmc-f{display:block;font-size:14px;margin:0 0 10px}',
      '.rmc label.rmc-f span{display:block;margin-bottom:4px}',
      '.rmc input[type="text"],.rmc input[type="number"],.rmc input[type="time"],.rmc select{',
      'width:100%;box-sizing:border-box;padding:11px;border-radius:12px;font-family:inherit;font-size:16px;',
      'border:1px solid var(--border,#DCE5E0);background:var(--surface,#fff);color:var(--text,#122026)}',
      '.rmc input:focus,.rmc select:focus{outline:2px solid var(--gold,#D4AF70);outline-offset:1px}',
      '.rmc table{width:100%;border-collapse:collapse;font-size:15px}',
      '.rmc td{padding:7px 4px;border-bottom:1px dashed var(--border,#DCE5E0)}',
      '.rmc td:last-child{text-align:left;font-weight:700;white-space:nowrap}',
      '.rmc[dir="ltr"] td:last-child{text-align:right}',
      '.rmc-result{text-align:center;padding:16px;border-radius:14px;margin-top:12px;',
      'background:var(--surface-alt,#EBF1EE);border:1px solid var(--gold-line,rgba(212,175,112,.5))}',
      '.rmc-result .big{font-size:32px;font-weight:800;color:var(--emerald,#123F35)}',
      '[data-theme="dark"] .rmc-result .big{color:var(--gold,#D4AF70)}',
      '.rmc-chips{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 14px}',
      '.rmc-chip{border:1px solid var(--border,#DCE5E0);background:var(--surface,#fff);color:inherit;',
      'border-radius:99px;padding:7px 16px;font-family:inherit;font-size:15px;cursor:pointer}',
      '.rmc-chip.on{background:var(--primary,#0F6B47);border-color:var(--primary,#0F6B47);color:#fff}',
      '.rmc-dua{font-size:20px;line-height:2.1;margin:6px 0}',
      '.rmc-src{font-size:13px;color:var(--accent,#9A6B16)}',
      '.rmc-row{display:flex;align-items:center;gap:10px;flex-wrap:wrap}',
      '.rmc-row .sp{margin-inline-start:auto}',
      '.rmc a.rmc-cta{display:inline-block;background:var(--primary,#0F6B47);color:#fff;text-decoration:none;',
      'border-radius:12px;padding:10px 18px;margin:4px 4px 4px 0;font-weight:700}',
      '.rmc a.rmc-cta.ghost{background:transparent;color:inherit;border:1px solid var(--gold,#D4AF70)}',
      '.rmc .tr{font-style:italic;color:var(--text-muted,#536770)}',
      '.rmc .ar-big{font-size:22px;line-height:2}',
      '.rmc ul{margin:6px 0;padding-inline-start:22px}'
    ].join('');
    var st = document.createElement('style');
    st.id = 'rmc-style';
    st.textContent = css;
    document.head.appendChild(st);
  }
  function mount(el, dir, html) {
    injectCSS();
    el.innerHTML = '<div class="rmc" dir="' + dir + '">' + html + '</div>';
    return el.querySelector('.rmc');
  }

  /* ================= Ramadan ================= */
  /* Next 1 Ramadan via the browser's Umm al-Qura Hijri calendar (approximate:
     the month is confirmed by moon sighting). Falls back to the tabular
     (civil) Hijri calendar when Intl islamic calendar is unavailable. */
  function hijriParts(date) {
    try {
      var fmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura',
        { day: 'numeric', month: 'numeric', year: 'numeric' });
      var p = fmt.formatToParts(date), o = {};
      p.forEach(function (x) { o[x.type] = parseInt(x.value, 10); });
      if (o.day && o.month && o.year) return o;
    } catch (e) {}
    return null;
  }
  function tabularRamadanStart(after) {
    /* civil Hijri: 1 Muharram 1 AH = JD 1948440; Ramadan = month 9 */
    function hijriToJD(y, m, d) {
      return d + Math.ceil(29.5 * (m - 1)) + (y - 1) * 354 +
        Math.floor((3 + 11 * y) / 30) + 1948439.5;
    }
    function jdToDate(jd) { return new Date((jd - 2440587.5) * 86400000); }
    var nowJD = after.getTime() / 86400000 + 2440587.5;
    var y = Math.floor((nowJD - 1948439.5) / 354.367) + 1;
    for (var i = 0; i < 3; i++) {
      var start = jdToDate(hijriToJD(y + i, 9, 1));
      start.setHours(0, 0, 0, 0);
      var end = jdToDate(hijriToJD(y + i, 10, 1)); /* 1 Shawwal */
      end.setHours(0, 0, 0, 0);
      if (after < end) return { start: start, end: end, year: y + i };
    }
    return null;
  }
  function ramadanInfo(now) {
    now = now || new Date();
    var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var hp = hijriParts(today);
    if (hp) {
      if (hp.month === 9) {
        var start = new Date(today); start.setDate(start.getDate() - (hp.day - 1));
        /* find 1 Shawwal by stepping forward */
        var end = new Date(today);
        for (var i = 0; i < 35; i++) {
          end.setDate(end.getDate() + 1);
          var q = hijriParts(end);
          if (q && q.month === 10 && q.day === 1) break;
        }
        return { phase: 'in', day: hp.day, start: start, end: end, year: hp.year,
                 daysTotal: Math.round((end - start) / 86400000) };
      }
      var d = new Date(today);
      for (var j = 0; j < 400; j++) {
        d.setDate(d.getDate() + 1);
        var p = hijriParts(d);
        if (p && p.month === 9 && p.day === 1) {
          return { phase: 'before', start: new Date(d), year: p.year,
                   days: Math.round((d - today) / 86400000) };
        }
      }
    }
    var t = tabularRamadanStart(today);
    if (!t) return null;
    if (today >= t.start && today < t.end) {
      return { phase: 'in', day: Math.round((today - t.start) / 86400000) + 1,
               start: t.start, end: t.end, year: t.year,
               daysTotal: Math.round((t.end - t.start) / 86400000) };
    }
    return { phase: 'before', start: t.start, year: t.year,
             days: Math.round((t.start - today) / 86400000) };
  }

  function savedPlace() {
    var s = storeGet('deenna.settings', {});
    if (s && s.place && isFinite(+s.place.lat) && isFinite(+s.place.lon) && s.place.city) {
      return { place: s.place, method: s.method || 'egypt', asr: s.asr || 1, offsets: s.offsets || {} };
    }
    return null;
  }
  function fmtHour(PT, h) {
    if (h == null || !isFinite(h)) return '—';
    if (PT && PT.fmtTime) return PT.fmtTime(((h % 24) + 24) % 24);
    var mins = Math.round((((h % 24) + 24) % 24) * 60);
    var hh = Math.floor(mins / 60), mm = mins % 60, pm = hh >= 12;
    hh = hh % 12; if (!hh) hh = 12;
    return arNum(hh + ':' + String(mm).padStart(2, '0')) + ' ' + (pm ? 'م' : 'ص');
  }

  function ramadan(el) {
    var info = ramadanInfo(new Date());
    var trackerKey = 'deenna.roadmap.ramadanTracker';
    var tr = storeGet(trackerKey, {});
    if (!tr || typeof tr !== 'object' || !tr.days) tr = { days: {} };
    var manual = storeGet('deenna.roadmap.ramadanManual', {});

    var hero = '';
    if (!info) {
      hero = '<div class="rmc-card rmc-hero"><h2>🌙 رمضان</h2>' +
        '<p class="rmc-sub">تعذّر حساب موعد رمضان على هذا الجهاز.</p></div>';
    } else if (info.phase === 'in') {
      hero = '<div class="rmc-card rmc-hero"><h2>🌙 رمضان مبارك</h2>' +
        '<p class="rmc-sub">اليوم ' + arNum(info.day) + ' من رمضان ' + arNum(info.year) + ' هـ' +
        (info.daysTotal ? ' · الشهر ' + arNum(info.daysTotal) + ' يومًا بحسب الحساب' : '') + '</p>' +
        '<div class="rmc-count" id="rmc-cd"></div>' +
        '<div class="rmc-note">التاريخ تقريبي بحسب الحساب الفلكي، ويثبت الشهر بالرؤية الشرعية للهلال، ' +
        'فقد يتقدّم أو يتأخّر يومًا بحسب إعلان الجهة المختصة في بلدك.</div></div>';
    } else {
      hero = '<div class="rmc-card rmc-hero"><h2>🌙 العدّ التنازلي لرمضان</h2>' +
        '<p class="rmc-sub">١ رمضان ' + arNum(info.year) + ' هـ يوافق تقريبًا<br><b>' +
        esc(gregTxt(info.start)) + '</b></p>' +
        '<div class="rmc-count" id="rmc-cd"></div>' +
        '<div class="rmc-note">موعد تقريبي بحسب الحساب الفلكي (تقويم أم القرى)، ويثبت دخول الشهر ' +
        'بالرؤية الشرعية للهلال، فقد يفرق يومًا عن الإعلان الرسمي في بلدك.</div></div>';
    }

    var root = mount(el, 'rtl', hero +
      '<div class="rmc-card"><h3>الإمساك والإفطار اليوم</h3><div id="rmc-times"></div>' +
      '<div id="rmc-manual"></div></div>' +
      '<div class="rmc-card"><h3>متابعة صيام الشهر — ٣٠ يومًا</h3>' +
      '<p class="rmc-sub">اضغط على اليوم لتبديل حالته: صمتُ ← عذر شرعي ← فاتني (قضاء) ← بلا حالة. ' +
      'تُحفظ المتابعة على جهازك فقط.</p>' +
      '<div class="rmc-bar"><i id="rmc-barfill" style="width:0%"></i></div>' +
      '<p class="rmc-sub" id="rmc-trsum" style="margin-bottom:10px"></p>' +
      '<div class="rmc-days" id="rmc-days"></div>' +
      '<div class="rmc-row" style="margin-top:12px">' +
      '<button type="button" class="rmc-btn" id="rmc-reset">تصفير المتابعة</button></div></div>' +
      '<div class="rmc-card"><h3>استعدادات سريعة</h3><ul>' +
      '<li>قضاء ما فات من صيام العام الماضي قبل دخول رمضان.</li>' +
      '<li>خطة ختمة: جزء كل يوم يختم في ٣٠ يومًا، أو ٤ صفحات بعد كل صلاة.</li>' +
      '<li>تجهيز صدقة يومية ولو قليلة، وإفطار صائم ولو بتمرة.</li>' +
      '<li>ضبط النوم على السحور وصلاة الفجر جماعة.</li></ul></div>');

    /* --- countdown tick --- */
    var cd = root.querySelector('#rmc-cd');
    function tick() {
      if (!cd || !document.contains(cd)) return;
      if (!info) return;
      var target = info.phase === 'in' ? info.end : info.start;
      var diff = Math.max(0, target - new Date());
      var d = Math.floor(diff / 86400000), h = Math.floor(diff / 3600000) % 24,
          m = Math.floor(diff / 60000) % 60, s = Math.floor(diff / 1000) % 60;
      var lbl = info.phase === 'in' ? 'متبقٍّ على نهاية الشهر تقريبًا' : '';
      cd.innerHTML =
        '<div><b>' + arNum(d) + '</b><span>يوم</span></div>' +
        '<div><b>' + arNum(h) + '</b><span>ساعة</span></div>' +
        '<div><b>' + arNum(m) + '</b><span>دقيقة</span></div>' +
        '<div><b>' + arNum(s) + '</b><span>ثانية</span></div>' +
        (lbl ? '<div style="min-width:100%;background:none;border:none;font-size:12px">' + lbl + '</div>' : '');
      setTimeout(tick, 1000);
    }
    tick();

    /* --- imsak / iftar from existing prayer data, else manual --- */
    var timesBox = root.querySelector('#rmc-times');
    var manualBox = root.querySelector('#rmc-manual');
    function manualHTML(note) {
      return '<div class="rmc-note">' + note + '</div>' +
        '<div class="rmc-grid2" style="margin-top:10px">' +
        '<label class="rmc-f"><span>وقت الإمساك (يدوي)</span>' +
        '<input type="time" id="rmc-m-imsak" value="' + esc(manual.imsak || '') + '"></label>' +
        '<label class="rmc-f"><span>وقت الإفطار (يدوي)</span>' +
        '<input type="time" id="rmc-m-iftar" value="' + esc(manual.iftar || '') + '"></label></div>' +
        '<p class="rmc-sub" style="margin:0">تُحفظ المواعيد اليدوية على جهازك، وحدّثها مع تغيّر مواقيت مدينتك خلال الشهر.</p>';
    }
    function bindManual() {
      ['imsak', 'iftar'].forEach(function (k) {
        var inp = root.querySelector('#rmc-m-' + k);
        if (inp) inp.addEventListener('change', function () {
          manual[k] = inp.value; storeSet('deenna.roadmap.ramadanManual', manual);
        });
      });
    }
    function renderTimes() {
      var PT = window.PT, sp = savedPlace();
      if (PT && PT.prayerTimes && sp) {
        try {
          var t = PT.prayerTimes(new Date(), +sp.place.lat, +sp.place.lon, sp.method,
            { tz: sp.place.tz || '', asr: sp.asr, offsets: sp.offsets });
          if (t && t.fajr != null && t.maghrib != null) {
            var methodName = (PT.METHODS && PT.METHODS[sp.method] && PT.METHODS[sp.method].name) || '';
            timesBox.innerHTML =
              '<p class="rmc-sub">بحسب مواقيت مدينتك المحفوظة: <b>' + esc(sp.place.city) + '</b>' +
              (methodName ? ' · ' + esc(methodName) : '') + '</p>' +
              '<div class="rmc-grid2">' +
              '<div class="rmc-time"><div class="lbl">الإمساك (قبل الفجر بـ١٠ دقائق احتياطًا)</div>' +
              '<div class="val">' + fmtHour(PT, t.fajr - 10 / 60) + '</div>' +
              '<div class="lbl">أذان الفجر ' + fmtHour(PT, t.fajr) + '</div></div>' +
              '<div class="rmc-time"><div class="lbl">الإفطار (أذان المغرب)</div>' +
              '<div class="val">' + fmtHour(PT, t.maghrib) + '</div>' +
              '<div class="lbl">العشاء والتراويح ' + fmtHour(PT, t.isha) + '</div></div></div>' +
              '<div class="rmc-note">الإمساك قبل الفجر بعشر دقائق احتياط متعارف عليه في كثير من ' +
              'التقاويم، والأصل أن الصيام يبدأ بطلوع الفجر؛ فمن أكل أو شرب حتى أذان الفجر فصومه صحيح ' +
              'عند جمهور العلماء. تأكد من مواقيت مسجدك أو تقويم بلدك الرسمي.</div>';
            manualBox.innerHTML = '';
            return;
          }
        } catch (e) {}
      }
      timesBox.innerHTML = '<div class="rmc-grid2">' +
        '<div class="rmc-time"><div class="lbl">الإمساك</div><div class="val">' +
        (manual.imsak ? arNum(manual.imsak) : '—') + '</div></div>' +
        '<div class="rmc-time"><div class="lbl">الإفطار</div><div class="val">' +
        (manual.iftar ? arNum(manual.iftar) : '—') + '</div></div></div>';
      manualBox.innerHTML = manualHTML(
        'لم نجد مدينة محفوظة لمواقيت الصلاة بعد، فأدخل موعدي الإمساك والإفطار لمدينتك يدويًا من ' +
        'تقويم بلدك أو مسجدك، أو اختر مدينتك من قسم مواقيت الصلاة في التطبيق لتظهر المواعيد تلقائيًا.');
      bindManual();
    }
    renderTimes();
    if (!window.PT) window.addEventListener('pt-ready', renderTimes, { once: true });

    /* --- 30-day tracker --- */
    var STATES = ['', 'fast', 'excused', 'missed'];
    var LABELS = { '': '—', fast: 'صمتُ ✓', excused: 'عذر', missed: 'قضاء' };
    var daysBox = root.querySelector('#rmc-days');
    function renderTracker() {
      var html = '', fast = 0, excused = 0, missed = 0;
      for (var d = 1; d <= 30; d++) {
        var st = tr.days[d] || '';
        if (st === 'fast') fast++; else if (st === 'excused') excused++; else if (st === 'missed') missed++;
        html += '<button type="button" class="rmc-day ' + st + '" data-day="' + d + '" ' +
          'aria-label="يوم ' + arNum(d) + ' — ' + LABELS[st] + '"><b>' + arNum(d) + '</b>' +
          '<span>' + LABELS[st] + '</span></button>';
      }
      daysBox.innerHTML = html;
      root.querySelector('#rmc-barfill').style.width = Math.round(fast / 30 * 100) + '%';
      root.querySelector('#rmc-trsum').textContent =
        'صمتَ ' + arNum(fast) + ' من ٣٠ يومًا' +
        (excused ? ' · عذر شرعي ' + arNum(excused) : '') +
        (missed ? ' · عليك قضاء ' + arNum(missed) : '');
      Array.prototype.forEach.call(daysBox.querySelectorAll('.rmc-day'), function (btn) {
        btn.addEventListener('click', function () {
          var day = btn.getAttribute('data-day');
          var cur = STATES.indexOf(tr.days[day] || '');
          var next = STATES[(cur + 1) % STATES.length];
          if (next) tr.days[day] = next; else delete tr.days[day];
          tr.year = info ? info.year : null;
          storeSet(trackerKey, tr);
          renderTracker();
        });
      });
    }
    renderTracker();
    root.querySelector('#rmc-reset').addEventListener('click', function () {
      if (window.confirm('تصفير متابعة الصيام كلها؟')) {
        tr = { days: {} }; storeSet(trackerKey, tr); renderTracker();
      }
    });
  }

  /* ================= Zakat ================= */
  function zakat(el) {
    var KEY = 'deenna.roadmap.zakat';
    var v = storeGet(KEY, {});
    if (!v || typeof v !== 'object') v = {};
    function field(id, label, hint, val) {
      return '<label class="rmc-f"><span>' + label + '</span>' +
        '<input type="text" inputmode="decimal" id="rmc-z-' + id + '" value="' + esc(val || '') +
        '" placeholder="٠">' + (hint ? '<small class="rmc-sub">' + hint + '</small>' : '') + '</label>';
    }
    var root = mount(el, 'rtl',
      '<h2>حاسبة الزكاة</h2>' +
      '<p class="rmc-sub">زكاة المال والذهب والفضة وعروض التجارة بنسبة ٢٫٥٪ إذا بلغ المال النصاب وحال عليه الحول.</p>' +
      '<div class="rmc-card"><h3>أسعار اليوم والنصاب</h3>' +
      '<div class="rmc-grid2">' +
      field('goldprice', 'سعر جرام الذهب اليوم (عيار ٢٤)', 'أدخله بسعر بلدك اليوم؛ النصاب بالذهب = ٨٥ جرامًا.', v.goldprice) +
      field('silverprice', 'سعر جرام الفضة اليوم', 'النصاب بالفضة = ٥٩٥ جرامًا.', v.silverprice) +
      '</div>' +
      '<label class="rmc-f"><span>حساب النصاب على أساس</span>' +
      '<select id="rmc-z-basis">' +
      '<option value="gold"' + (v.basis !== 'silver' ? ' selected' : '') + '>الذهب (٨٥ جرامًا) — الأشهر اليوم</option>' +
      '<option value="silver"' + (v.basis === 'silver' ? ' selected' : '') + '>الفضة (٥٩٥ جرامًا) — أنفع للفقراء</option>' +
      '</select></label>' +
      '<p class="rmc-sub" id="rmc-z-nisab" style="margin:0"></p></div>' +
      '<div class="rmc-card"><h3>أموالك الزكوية</h3>' +
      field('cash', 'النقود والمدخرات والحسابات البنكية', 'كل ما تملكه من مال نقدي فاضل عن حاجتك.', v.cash) +
      '<div class="rmc-grid2">' +
      field('goldg', 'الذهب (بالجرام)', 'عيار ٢٤؛ وإن كان أقل فحوّله: الوزن × العيار ÷ ٢٤.', v.goldg) +
      field('silverg', 'الفضة (بالجرام)', '', v.silverg) +
      '</div>' +
      field('trade', 'عروض التجارة (قيمة البضاعة بسعر البيع اليوم)', 'وما في حكمها من أموال معدة للبيع والربح.', v.trade) +
      field('debts', 'ديون عليك مستحقة تُخصم', 'عند من يقول بخصم الدين من المال الزكوي.', v.debts) +
      '<div id="rmc-z-out"></div></div>' +
      '<div class="rmc-card"><h3>تنبيهات مهمة</h3><ul>' +
      '<li>هذه الحاسبة استرشادية للتقريب، ولا تغني عن سؤال أهل العلم الموثوقين في حالتك الخاصة.</li>' +
      '<li>شرطا وجوب الزكاة: بلوغ النصاب، ومرور حول قمري كامل على المال وهو في ملكك.</li>' +
      '<li>زكاة الذهب المعدّ للزينة واللبس فيها خلاف مشهور بين العلماء؛ والأحوط إخراجها، واسأل من تثق به.</li>' +
      '<li>لا زكاة في بيت السكنى والسيارة الشخصية وأثاث البيت، ولا في مال لم يبلغ النصاب.</li>' +
      '<li>أسعار الذهب والفضة تتغيّر يوميًا، فحدّث السعر قبل الحساب، وتأكد من عملة الإدخال واحدة في كل الخانات.</li>' +
      '</ul></div>');

    var ids = ['goldprice', 'silverprice', 'cash', 'goldg', 'silverg', 'trade', 'debts'];
    function calc() {
      var o = { basis: root.querySelector('#rmc-z-basis').value };
      ids.forEach(function (id) { o[id] = root.querySelector('#rmc-z-' + id).value; });
      storeSet(KEY, o);
      var gp = num(o.goldprice), sp = num(o.silverprice);
      var nisabGold = gp ? 85 * gp : 0, nisabSilver = sp ? 595 * sp : 0;
      var nisab = o.basis === 'silver' ? nisabSilver : nisabGold;
      root.querySelector('#rmc-z-nisab').innerHTML =
        'نصاب الذهب: <b>' + (nisabGold ? money(nisabGold) : '— أدخل سعر الذهب') + '</b>' +
        ' · نصاب الفضة: <b>' + (nisabSilver ? money(nisabSilver) : '— أدخل سعر الفضة') + '</b>';
      var cash = num(o.cash), goldVal = num(o.goldg) * gp, silverVal = num(o.silverg) * sp,
          trade = num(o.trade), debts = num(o.debts);
      var total = Math.max(0, cash + goldVal + silverVal + trade - debts);
      var out = root.querySelector('#rmc-z-out');
      var rows =
        '<table>' +
        '<tr><td>النقود والمدخرات</td><td>' + money(cash) + '</td></tr>' +
        '<tr><td>قيمة الذهب</td><td>' + money(goldVal) + '</td></tr>' +
        '<tr><td>قيمة الفضة</td><td>' + money(silverVal) + '</td></tr>' +
        '<tr><td>عروض التجارة</td><td>' + money(trade) + '</td></tr>' +
        '<tr><td>الديون المخصومة</td><td>− ' + money(debts) + '</td></tr>' +
        '<tr><td><b>إجمالي المال الزكوي</b></td><td>' + money(total) + '</td></tr>' +
        '<tr><td>النصاب (' + (o.basis === 'silver' ? 'فضة' : 'ذهب') + ')</td><td>' +
        (nisab ? money(nisab) : '—') + '</td></tr></table>';
      var verdict;
      if (!nisab) {
        verdict = '<div class="rmc-result"><div>أدخل سعر ' +
          (o.basis === 'silver' ? 'الفضة' : 'الذهب') + ' اليوم أولًا لحساب النصاب والزكاة.</div></div>';
      } else if (total >= nisab && total > 0) {
        verdict = '<div class="rmc-result"><div>بلغ مالك النصاب، فالزكاة الواجبة (٢٫٥٪) هي:</div>' +
          '<div class="big">' + money(total * 0.025) + '</div>' +
          '<div class="rmc-sub" style="margin:0">بشرط مرور الحول القمري على المال.</div></div>';
      } else {
        verdict = '<div class="rmc-result"><div>مالك الزكوي أقل من النصاب، فلا زكاة واجبة فيه الآن.</div>' +
          '<div class="rmc-sub" style="margin:0">وإن تصدّقت تطوعًا فهو خير لك.</div></div>';
      }
      out.innerHTML = rows + verdict;
    }
    ids.forEach(function (id) {
      root.querySelector('#rmc-z-' + id).addEventListener('input', calc);
    });
    root.querySelector('#rmc-z-basis').addEventListener('change', calc);
    calc();
  }

  /* ================= Duas by need ================= */
  var DUA_CATS = [
    { id: 'hamm', label: 'همّ وحزن', duas: [
      { t: 'دعوة ذي النون', x: 'لَا إِلَٰهَ إِلَّا أَنتَ سُبْحَانَكَ إِنِّي كُنتُ مِنَ الظَّالِمِينَ',
        s: 'سورة الأنبياء، الآية ٨٧ — قال ﷺ: لم يدعُ بها مسلم في شيء قط إلا استجاب الله له (رواه الترمذي)' },
      { t: 'الاستعاذة من الهم والحزن', x: 'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْهَمِّ وَالْحَزَنِ، وَالْعَجْزِ وَالْكَسَلِ، وَالْبُخْلِ وَالْجُبْنِ، وَضَلَعِ الدَّيْنِ، وَغَلَبَةِ الرِّجَالِ',
        s: 'متفق عليه (رواه البخاري ومسلم)' },
      { t: 'حسبنا الله', x: 'حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ',
        s: 'سورة آل عمران، الآية ١٧٣' }
    ]},
    { id: 'rizq', label: 'رزق وقضاء دين', duas: [
      { t: 'الكفاية بالحلال', x: 'اللَّهُمَّ اكْفِنِي بِحَلَالِكَ عَنْ حَرَامِكَ، وَأَغْنِنِي بِفَضْلِكَ عَمَّنْ سِوَاكَ',
        s: 'رواه الترمذي وحسّنه' },
      { t: 'خير الدنيا والآخرة', x: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ',
        s: 'سورة البقرة، الآية ٢٠١ — كان من أكثر دعاء النبي ﷺ (متفق عليه)' },
      { t: 'مالك الملك', x: 'اللَّهُمَّ مَالِكَ الْمُلْكِ تُؤْتِي الْمُلْكَ مَن تَشَاءُ وَتَنزِعُ الْمُلْكَ مِمَّن تَشَاءُ وَتُعِزُّ مَن تَشَاءُ وَتُذِلُّ مَن تَشَاءُ ۖ بِيَدِكَ الْخَيْرُ ۖ إِنَّكَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ',
        s: 'سورة آل عمران، الآية ٢٦' }
    ]},
    { id: 'shifa', label: 'شفاء ومرض', duas: [
      { t: 'رقية النبي ﷺ للمريض', x: 'أَذْهِبِ الْبَاسَ رَبَّ النَّاسِ، اشْفِ وَأَنْتَ الشَّافِي، لَا شِفَاءَ إِلَّا شِفَاؤُكَ، شِفَاءً لَا يُغَادِرُ سَقَمًا',
        s: 'متفق عليه (رواه البخاري ومسلم)' },
      { t: 'الدعاء للمريض', x: 'أَسْأَلُ اللَّهَ الْعَظِيمَ رَبَّ الْعَرْشِ الْعَظِيمِ أَنْ يَشْفِيَكَ',
        s: 'رواه أبو داود والترمذي — يُقال سبع مرات عند عيادة المريض' },
      { t: 'فهو يشفين', x: 'وَإِذَا مَرِضْتُ فَهُوَ يَشْفِينِ',
        s: 'سورة الشعراء، الآية ٨٠' }
    ]},
    { id: 'safar', label: 'سفر', duas: [
      { t: 'دعاء ركوب الدابة', x: 'سُبْحَانَ الَّذِي سَخَّرَ لَنَا هَٰذَا وَمَا كُنَّا لَهُ مُقْرِنِينَ وَإِنَّا إِلَىٰ رَبِّنَا لَمُنقَلِبُونَ',
        s: 'سورة الزخرف، الآيتان ١٣–١٤ — ومن دعاء النبي ﷺ في السفر (رواه مسلم)' },
      { t: 'دعاء السفر', x: 'اللَّهُمَّ إِنَّا نَسْأَلُكَ فِي سَفَرِنَا هَٰذَا الْبِرَّ وَالتَّقْوَىٰ، وَمِنَ الْعَمَلِ مَا تَرْضَىٰ، اللَّهُمَّ هَوِّنْ عَلَيْنَا سَفَرَنَا هَٰذَا وَاطْوِ عَنَّا بُعْدَهُ، اللَّهُمَّ أَنْتَ الصَّاحِبُ فِي السَّفَرِ وَالْخَلِيفَةُ فِي الْأَهْلِ',
        s: 'رواه مسلم' },
      { t: 'توديع المسافر', x: 'أَسْتَوْدِعُ اللَّهَ دِينَكَ وَأَمَانَتَكَ وَخَوَاتِيمَ عَمَلِكَ',
        s: 'رواه الترمذي — يُقال لمن تودّعه مسافرًا' }
    ]},
    { id: 'maghfira', label: 'مغفرة وتوبة', duas: [
      { t: 'سيد الاستغفار', x: 'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي، فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ',
        s: 'رواه البخاري — من قالها موقنًا بها صباحًا أو مساءً فمات دخل الجنة' },
      { t: 'دعاء آدم عليه السلام', x: 'رَبَّنَا ظَلَمْنَا أَنفُسَنَا وَإِن لَّمْ تَغْفِرْ لَنَا وَتَرْحَمْنَا لَنَكُونَنَّ مِنَ الْخَاسِرِينَ',
        s: 'سورة الأعراف، الآية ٢٣' },
      { t: 'رب اغفر لي وتب عليّ', x: 'رَبِّ اغْفِرْ لِي وَتُبْ عَلَيَّ، إِنَّكَ أَنْتَ التَّوَّابُ الرَّحِيمُ',
        s: 'رواه أبو داود والترمذي — كان ﷺ يعدّها في المجلس الواحد مائة مرة' }
    ]},
    { id: 'ahl', label: 'أهل وأولاد', duas: [
      { t: 'قرة أعين', x: 'رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ وَاجْعَلْنَا لِلْمُتَّقِينَ إِمَامًا',
        s: 'سورة الفرقان، الآية ٧٤' },
      { t: 'مقيم الصلاة', x: 'رَبِّ اجْعَلْنِي مُقِيمَ الصَّلَاةِ وَمِن ذُرِّيَّتِي ۚ رَبَّنَا وَتَقَبَّلْ دُعَاءِ',
        s: 'سورة إبراهيم، الآية ٤٠' },
      { t: 'للّوالدين', x: 'رَبِّ ارْحَمْهُمَا كَمَا رَبَّيَانِي صَغِيرًا',
        s: 'سورة الإسراء، الآية ٢٤' }
    ]},
    { id: 'ilm', label: 'علم وامتحان وتيسير', duas: [
      { t: 'دعاء موسى عليه السلام', x: 'رَبِّ اشْرَحْ لِي صَدْرِي وَيَسِّرْ لِي أَمْرِي وَاحْلُلْ عُقْدَةً مِّن لِّسَانِي يَفْقَهُوا قَوْلِي',
        s: 'سورة طه، الآيات ٢٥–٢٨' },
      { t: 'لا سهل إلا ما جعلته سهلًا', x: 'اللَّهُمَّ لَا سَهْلَ إِلَّا مَا جَعَلْتَهُ سَهْلًا، وَأَنْتَ تَجْعَلُ الْحَزْنَ إِذَا شِئْتَ سَهْلًا',
        s: 'رواه ابن حبان في صحيحه' },
      { t: 'رب زدني علمًا', x: 'رَبِّ زِدْنِي عِلْمًا',
        s: 'سورة طه، الآية ١١٤' }
    ]},
    { id: 'hifz', label: 'حفظ وحماية', duas: [
      { t: 'بسم الله الذي لا يضر', x: 'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ',
        s: 'رواه أبو داود والترمذي — ثلاث مرات صباحًا ومساءً' },
      { t: 'أعوذ بكلمات الله التامات', x: 'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ',
        s: 'رواه مسلم' },
      { t: 'حسبي الله', x: 'حَسْبِيَ اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ ۖ عَلَيْهِ تَوَكَّلْتُ ۖ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ',
        s: 'سورة التوبة، الآية ١٢٩ — ومن قالها سبع مرات كفاه الله ما أهمّه (رواه أبو داود)' }
    ]}
  ];

  function duas(el) {
    var root = mount(el, 'rtl',
      '<h2>أدعية بحسب الحاجة</h2>' +
      '<p class="rmc-sub">اختر حاجتك، وادعُ بيقين وحضور قلب، وألحّ في الدعاء ولا تستعجل الإجابة.</p>' +
      '<div class="rmc-chips" id="rmc-dua-chips"></div><div id="rmc-dua-list"></div>' +
      '<div class="rmc-card"><h3>من آداب الدعاء</h3><ul>' +
      '<li>ابدأ بحمد الله والصلاة على النبي ﷺ، واختم بهما.</li>' +
      '<li>استقبل القبلة وارفع يديك، وتحرَّ أوقات الإجابة: الثلث الأخير من الليل، وبين الأذان والإقامة، وآخر ساعة من الجمعة.</li>' +
      '<li>ادعُ وأنت موقن بالإجابة، ولا تدعُ بإثم أو قطيعة رحم.</li></ul></div>');
    var chips = root.querySelector('#rmc-dua-chips');
    var list = root.querySelector('#rmc-dua-list');
    var current = DUA_CATS[0].id;
    function render() {
      chips.innerHTML = DUA_CATS.map(function (c) {
        return '<button type="button" class="rmc-chip' + (c.id === current ? ' on' : '') +
          '" data-cat="' + c.id + '">' + esc(c.label) + '</button>';
      }).join('');
      Array.prototype.forEach.call(chips.querySelectorAll('.rmc-chip'), function (b) {
        b.addEventListener('click', function () { current = b.getAttribute('data-cat'); render(); });
      });
      var cat = DUA_CATS.filter(function (c) { return c.id === current; })[0];
      list.innerHTML = cat.duas.map(function (d, i) {
        return '<div class="rmc-card"><div class="rmc-row"><h3 style="margin:0">' + esc(d.t) + '</h3>' +
          '<button type="button" class="rmc-btn sp" data-copy="' + i + '">نسخ الدعاء</button></div>' +
          '<p class="rmc-dua">' + esc(d.x) + '</p>' +
          '<p class="rmc-src">المصدر: ' + esc(d.s) + '</p></div>';
      }).join('');
      Array.prototype.forEach.call(list.querySelectorAll('[data-copy]'), function (b) {
        b.addEventListener('click', function () {
          var txt = cat.duas[+b.getAttribute('data-copy')].x;
          function done() { b.textContent = 'تم النسخ ✓'; setTimeout(function () { b.textContent = 'نسخ الدعاء'; }, 1600); }
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(txt).then(done, function () {});
          } else {
            var ta = document.createElement('textarea');
            ta.value = txt; document.body.appendChild(ta); ta.select();
            try { document.execCommand('copy'); done(); } catch (e) {}
            document.body.removeChild(ta);
          }
        });
      });
    }
    render();
  }

  /* ================= English landing ================= */
  function english(el) {
    mount(el, 'ltr',
      '<div class="rmc-card rmc-hero"><h2>🌙 Deenna — Your Daily Companion</h2>' +
      '<p class="rmc-sub">Prayer times, Qur\'an, morning &amp; evening adhkar, and gentle daily ' +
      'reminders — made for Muslims everywhere, including the diaspora far from home. ' +
      'Free, no ads, works offline after the first visit.</p>' +
      '<p><a class="rmc-cta" href="#/home">Open the app</a>' +
      '<a class="rmc-cta ghost" href="#/quran">Read Qur\'an</a>' +
      '<a class="rmc-cta ghost" href="#/adhkar">Adhkar</a></p>' +
      '<div class="rmc-note">This English section is a preview: the full app interface is currently ' +
      'in Arabic, and a complete English version is on the roadmap. The explanations below help you ' +
      'use the main sections in the meantime.</div></div>' +

      '<div class="rmc-card"><h3>🕌 Prayer (Salah) — five times a day</h3>' +
      '<p>Muslims pray five obligatory prayers spread through the day. Deenna calculates the times ' +
      'for your city (choose your city and calculation method in the prayer section, e.g. ISNA for ' +
      'North America or MWL for Europe) and can alert you at each adhan.</p><ul>' +
      '<li><b>Fajr</b> — dawn, before sunrise</li>' +
      '<li><b>Dhuhr</b> — just after midday</li>' +
      '<li><b>Asr</b> — afternoon</li>' +
      '<li><b>Maghrib</b> — right after sunset</li>' +
      '<li><b>Isha</b> — night</li></ul>' +
      '<p class="rmc-sub" style="margin:0">Before praying, Muslims perform wudu (ablution) and face ' +
      'the qibla — the direction of the Kaaba in Makkah, which the app also shows for your location.</p></div>' +

      '<div class="rmc-card"><h3>📖 Qur\'an</h3>' +
      '<p>The Qur\'an is the word of Allah revealed to the Prophet Muhammad ﷺ over 23 years. It has ' +
      '114 surahs (chapters) and about 604 pages in the standard mushaf. In Deenna you can read page ' +
      'by page, bookmark where you stopped, listen to recitation, and follow a daily portion (wird) ' +
      'to finish a full reading (khatmah) at your own pace.</p>' +
      '<p class="rmc-sub" style="margin:0">New to Arabic script? Start with the transliteration sample ' +
      'below and listen while you follow the text.</p></div>' +

      '<div class="rmc-card"><h3>📿 Adhkar — morning &amp; evening remembrances</h3>' +
      '<p>Adhkar are short phrases of remembrance and supplication said after Fajr and after Asr (or ' +
      'Maghrib), asking Allah for protection and gratitude through the day and night. Each dhikr in ' +
      'the app shows its source and a counter for its repetitions. A few essentials:</p><ul>' +
      '<li><span class="ar-big" dir="rtl">سُبْحَانَ اللهِ وَبِحَمْدِهِ</span><br>' +
      '<span class="tr">SubhanAllahi wa bihamdih</span> — “Glory and praise be to Allah” (×100)</li>' +
      '<li><span class="ar-big" dir="rtl">أَسْتَغْفِرُ اللهَ وَأَتُوبُ إِلَيْهِ</span><br>' +
      '<span class="tr">Astaghfirullaha wa atubu ilayh</span> — “I seek Allah\'s forgiveness and turn to Him in repentance” (×100)</li>' +
      '<li><span class="ar-big" dir="rtl">لَا إِلَهَ إِلَّا اللهُ وَحْدَهُ لَا شَرِيكَ لَهُ</span><br>' +
      '<span class="tr">La ilaha illa Allah, wahdahu la sharika lah</span> — “There is no god but Allah, alone, with no partner”</li></ul></div>' +

      '<div class="rmc-card"><h3>✍️ Transliteration sample — Al-Fatiha (the Opening)</h3>' +
      '<p>The first surah of the Qur\'an, recited in every unit of prayer:</p>' +
      '<p class="ar-big" dir="rtl">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ۝ الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ ۝ ' +
      'الرَّحْمَٰنِ الرَّحِيمِ ۝ مَالِكِ يَوْمِ الدِّينِ ۝ إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ</p>' +
      '<p class="tr">Bismillahir-Rahmanir-Rahim. Alhamdu lillahi Rabbil-\'alamin. Ar-Rahmanir-Rahim. ' +
      'Maliki yawmid-din. Iyyaka na\'budu wa iyyaka nasta\'in.</p>' +
      '<p>“In the name of Allah, the Most Gracious, the Most Merciful. All praise is for Allah, Lord ' +
      'of the worlds — the Most Gracious, the Most Merciful, Master of the Day of Judgment. You alone ' +
      'we worship, and You alone we ask for help.” <span class="rmc-src">(Qur\'an 1:1–5, meaning)</span></p></div>' +

      '<div class="rmc-card"><h3>🌙 Ramadan &amp; Zakat, briefly</h3>' +
      '<p><b>Ramadan</b> is the ninth month of the Islamic lunar calendar, in which Muslims fast from ' +
      'dawn (Fajr) to sunset (Maghrib), pray extra night prayers (tarawih), and give generously. ' +
      'Its start is confirmed by the sighting of the new moon, so dates may differ by a day between countries.</p>' +
      '<p><b>Zakat</b> is the obligatory charity on qualifying wealth — 2.5% of savings, gold, silver ' +
      'and trade goods above the nisab threshold, after one lunar year. The Arabic sections of Deenna ' +
      'include a Ramadan countdown with a 30-day tracker and a zakat calculator.</p>' +
      '<p style="margin:0"><a class="rmc-cta ghost" href="#/roadmap/ramadan">Ramadan (Arabic)</a>' +
      '<a class="rmc-cta ghost" href="#/roadmap/zakat">Zakat calculator (Arabic)</a></p></div>' +

      '<div class="rmc-card"><h3>For the diaspora</h3>' +
      '<p>Living far from a Muslim-majority country can make the basics harder: finding prayer times ' +
      'for your city, keeping up with adhkar, teaching children to read Qur\'an. Deenna keeps all of ' +
      'that in one light, free app that works offline — set your city once and the times, qibla and ' +
      'reminders follow you. A full English interface is planned; until then, this page explains what ' +
      'each section does.</p></div>');
  }

  window.RoadmapC = { ramadan: ramadan, zakat: zakat, duas: duas, english: english };
})();
