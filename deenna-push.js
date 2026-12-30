/* ديننا — تنبيهات المواقيت (Web Push)
   ملف عادي (مش module): بيحمّل قبل app.js وبيحط window.DeennaPush */
(function () {
  'use strict';

  /* ====== العنوان اللي هيطلع بعد النشر على Cloudflare ====== */
  var API = 'https://deenna-push.deenna-push.workers.dev';

  var ID_KEY = 'deenna.push.id';
  var ON_KEY = 'deenna.push.on';
  var MORNING_KEY = 'deenna.push.morning';
  var EVENING_KEY = 'deenna.push.evening';
  var PRE_KEY = 'deenna.push.pre';   // تنبيه قبل الصلاة بربع ساعة (مفتوح افتراضيًا)
  var DEFAULT_PLACE = null; /* مفيش مدينة افتراضية: لازم المستخدم يختار مكانه الأول */

  function settings() {
    if (typeof window.__deennaPushSettings === 'function') {
      try { return window.__deennaPushSettings(); } catch (e) {}
    }
    try {
      var s = JSON.parse(localStorage.getItem('deenna.settings') || '{}') || {};
      var p = (s.place && s.place.lat) ? s.place : null;
      if (!p) return null;
      return { city: p.city, lat: p.lat, lon: p.lon, method: s.method || 'egypt' };
    } catch (e) { return null; }
  }
  function deviceId() {
    try {
      var id = localStorage.getItem(ID_KEY);
      if (!id) {
        id = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2));
        localStorage.setItem(ID_KEY, id);
      }
      return id;
    } catch (e) { return ''; }
  }
  function isOn() { try { return localStorage.getItem(ON_KEY) === '1'; } catch (e) { return false; } }
  function flagOn(k) { try { return localStorage.getItem(k) !== '0'; } catch (e) { return true; } }
  function setFlag(k, v) { try { localStorage.setItem(k, v ? '1' : '0'); } catch (e) {} }
  function setOn(v) { try { localStorage.setItem(ON_KEY, v ? '1' : '0'); } catch (e) {} }
  function isIOS() {
    return /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }
  function standalone() {
    return window.navigator.standalone === true ||
      (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
  }
  function supported() { return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window; }
  function keyBytes(b64) {
    var pad = '='.repeat((4 - (b64.length % 4)) % 4);
    var s = (b64 + pad).replace(/-/g, '+').replace(/_/g, '/');
    var raw = atob(s), out = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }

  /* ====== أيام الصيام (نفس قواعد التطبيق) ====== */
  function hijriNum(d) {
    try {
      var f = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', year: 'numeric' });
      var o = {};
      f.formatToParts(d).forEach(function (p) { o[p.type] = p.value; });
      return { d: +o.day, m: +o.month, y: +o.year };
    } catch (e) { return null; }
  }
  function tags(date) {
    if (typeof window.__deennaFastingTags === 'function') {
      try { return window.__deennaFastingTags(date) || []; } catch (e) {}
    }
    var h = hijriNum(date); if (!h) return [];
    if ((h.m === 10 && h.d === 1) || (h.m === 12 && h.d >= 10 && h.d <= 13)) return [];
    var wd = date.getDay(), t = [];
    if (h.m === 9) t.push('رمضان');
    if (wd === 1) t.push('الاثنين');
    if (wd === 4) t.push('الخميس');
    if (h.d === 13 || h.d === 14 || h.d === 15) t.push('الأيام البيض');
    if (h.m === 1 && h.d === 9) t.push('تاسوعاء');
    if (h.m === 1 && h.d === 10) t.push('عاشوراء');
    if (h.m === 12 && h.d === 9) t.push('يوم عرفة');
    if (h.m === 10 && h.d >= 2 && h.d <= 7) t.push('الست من شوال');
    return t;
  }
  function fastingList(days) {
    var out = [], now = new Date();
    for (var i = 0; i < (days || 60); i++) {
      var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
      var t = tags(d);
      if (t.length) out.push({ d: d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2), tags: t });
    }
    return out;
  }

  function payload(sub) {
    var s = settings();
    if (!s) throw new Error('no-place');
    var tz = 'Africa/Cairo';
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || tz; } catch (e) {}
    var dev = '';
    try {
      dev = [(navigator.userAgent || ''), (navigator.platform || ''),
        (screen && screen.width ? screen.width + 'x' + screen.height : ''), tz].join('|').slice(0, 120);
    } catch (e) {}
    return {
      id: deviceId(), sub: sub, tz: tz, device: dev,
      lat: s.lat, lon: s.lon, method: s.method, city: s.city,
      fasting: fastingList(60),
      adhkar: { morning: flagOn(MORNING_KEY), evening: flagOn(EVENING_KEY), offsetMin: 30 },
      pre: flagOn(PRE_KEY), preMin: 15,
      friday: (function(){ try { return localStorage.getItem('deenna.friday.reminder') !== '0'; } catch (e) { return true; } })(),
      fridayAt: 9, fridayEve: true, fridayEveAt: 20,
      fastingOn: flagOn('deenna.push.fasting'),
    };
  }
  function post(path, body) {
    return fetch(API + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body || {}),
    }).then(function (r) { return r.json(); });
  }

  function currentSub() {
    return navigator.serviceWorker.ready.then(function (reg) {
      return reg.pushManager.getSubscription();
    });
  }

  /* ====== تشغيل / إيقاف ====== */
  function enable() {
    if (!supported()) return Promise.reject(new Error('unsupported'));
    if (isIOS() && !standalone()) return Promise.reject(new Error('ios-install'));
    return navigator.serviceWorker.ready.then(function (reg) {
      return Notification.requestPermission().then(function (perm) {
        if (perm !== 'granted') throw new Error('denied');
        return fetch(API + '/vapid').then(function (r) { return r.json(); }).then(function (j) {
          return reg.pushManager.getSubscription().then(function (old) {
            if (old) return old;
            return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(j.key) });
          });
        });
      }).then(function (sub) {
        return post('/subscribe', payload(sub));
      }).then(function (res) {
        if (!res || !res.ok) throw new Error('server');
        setOn(true);
        return true;
      });
    });
  }
  function disable() {
    return currentSub().then(function (sub) {
      var id = deviceId();
      var done = sub ? sub.unsubscribe() : Promise.resolve();
      return done.then(function () { return post('/unsubscribe', { id: id }); });
    }).catch(function () {}).then(function () { setOn(false); return false; });
  }
  /* استدعِها كل مرة التطبيق يفتح، وبعد تغيير المدينة أو طريقة الحساب */
  function sync() {
    if (!supported() || !isOn()) return Promise.resolve(false);
    return currentSub().then(function (sub) {
      if (!sub) return enable().then(function () { return true; }, function () { setOn(false); return false; });
      return post('/subscribe', payload(sub)).then(function (r) { return !!(r && r.ok); });
    }).catch(function () { return false; });
  }
  function test() { return post('/test', { id: deviceId() }); }

  /* ====== كارت الواجهة ====== */
  /* جوه غلاف الأندرويد (WebView) مفيش Web Push، فمنعرضش أي رسالة عن المتصفح.
     بنكتشف الغلاف من UA (كل WebView فيه "; wv") أو من جسر جافاسكريبت لو موجود. */
  function isNativeApp() {
    try {
      var ua = navigator.userAgent || '';
      if (/;\s*wv\)/.test(ua)) return true;
      if (window.DeennaAndroid || window.DeennaNative || window.AndroidBridge) return true;
      if (location.search.indexOf('app=1') > -1) return true;
    } catch (e) {}
    return false;
  }
  function state() {
    if (!supported()) return 'unsupported';
    if (isIOS() && !standalone()) return 'ios-install';
    if (window.Notification && Notification.permission === 'denied') return 'denied';
    return isOn() ? 'on' : 'off';
  }
  var NOTE = 'هيوصلك تنبيه بوقت كل صلاة، وتنبيه قبلها بربع ساعة، وتنبيه بالصيام قبلها بيوم. تنبيه مهم: صوت الأذان بيشتغل والتطبيق مفتوح بس، وتنبيهات Push ممكن تتأخر أو ما توصلش حسب المتصفح والنظام وتوفير البطارية — ما تعتمدش عليها لوحدها. تثبيت التطبيق على الشاشة الرئيسية بيحسّن فرص الوصول، وعلى آيفون هو شرط التنبيهات.';
  var flash = '';
  function adhkarRow(label, key, on) {
    return '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:10px">' +
      '<span>' + label + '</span>' +
      '<button class="btn ' + (on ? '' : 'ghost') + '" style="padding:7px 14px;font-size:14px" ' +
      'data-act="pushadhkar" data-which="' + key + '">' + (on ? 'شغالة ✓' : 'مقفولة') + '</button></div>';
  }
  function adhkarRows() {
    return '<div style="margin-top:12px;border-top:1px solid var(--line);padding-top:10px">' +
      adhkarRow('تنبيه قبل الصلاة بربع ساعة', 'pre', flagOn(PRE_KEY)) +
      adhkarRow('أذكار الصباح — بعد الفجر بنص ساعة', 'morning', flagOn(MORNING_KEY)) +
      adhkarRow('أذكار المساء — بعد العصر بنص ساعة', 'evening', flagOn(EVENING_KEY)) +
      '</div>';
  }
  function toggleAdhkar(which) {
    if (which === 'pre') setFlag(PRE_KEY, !flagOn(PRE_KEY));
    else if (which === 'morning') setFlag(MORNING_KEY, !flagOn(MORNING_KEY));
    else if (which === 'evening') setFlag(EVENING_KEY, !flagOn(EVENING_KEY));
    else return;
    render();
    sync();
  }

  function card() {
    var st = state(), body;
    /* في نسخة الأندرويد الإشعارات بقت أصلية جوه التطبيق — مفيش كارت هنا خالص */
    if (isNativeApp()) return '';
    if (st === 'unsupported') {
      body = '<div class="note">المتصفح ده مش بيدعم تنبيهات Push. صوت الأذان بيشتغل والتطبيق مفتوح بس — ثبّت التطبيق على الشاشة الرئيسية وجرّب من متصفح بيدعم التنبيهات.</div>';
      var installU = '<button class="btn ghost wide" style="margin-top:10px" data-act="install">ثبّت التطبيق على الشاشة الرئيسية</button>' +
        '<div class="note">آيفون: سفاري ← زر المشاركة ← «إضافة إلى الشاشة الرئيسية» ← «إضافة»، وبعدين افتحه من الأيقونة وفعّل التنبيهات.</div>';
      return '<div class="card" id="pushCard"><div class="card-h"><span class="dot"></span>تنبيهات المواقيت</div><div id="pushBody">' + body + installU + '</div></div>';
    }
    if (!settings()) {
      body = '<div class="note">حدّد مدينتك الأول من فوق عشان التنبيهات تتحسب على مكانك — مش هنفترض مدينة مكانك.</div>' +
        '<button class="btn wide" data-act="locsheet">اختر مدينتك</button>';
    } else if (st === 'ios-install') {
      body = '<div class="note">على الآيفون التنبيهات بتشتغل بس بعد ما تضيف التطبيق للشاشة الرئيسية: دوس زر المشاركة في سفاري ← «إضافة إلى الشاشة الرئيسية»، وبعدها افتحه من هناك وشغّل التنبيهات.</div>';
    } else if (st === 'denied') {
      body = '<div class="note">التنبيهات مقفولة من إعدادات المتصفح. افتح إعدادات الموقع (علامة القفل جنب العنوان) واسمح بالإشعارات، وبعدها ارجع هنا.</div>';
    } else if (st === 'on') {
      body = '<button class="btn wide" data-act="pushtest">جرّب تنبيه دلوقتي</button>' +
        '<button class="btn ghost wide" style="margin-top:8px" data-act="pushtoggle" id="pushBtn">اقفل التنبيهات</button>' +
        '<div class="note">التنبيهات شغالة ✓ ' + NOTE + '</div>' + adhkarRows();
    } else {
      body = '<button class="btn wide" data-act="pushtoggle" id="pushBtn">شغّل التنبيهات</button>' +
        '<div class="note">' + NOTE + '</div>';
    }
    var msg = flash ? '<div class="note" style="color:#b3261e">' + flash + '</div>' : '';
    var install = '<div class="caveat">تنبيه مهم: صوت الأذان بيشتغل والتطبيق مفتوح بس، وتنبيهات Push ممكن تتأخر أو ما توصلش حسب المتصفح والنظام وتوفير البطارية — ما تعتمدش عليها لوحدها.</div>' +
      '<button class="btn ghost wide" style="margin-top:10px" data-act="install">ثبّت التطبيق على الشاشة الرئيسية</button>' +
      '<div class="note">آيفون: سفاري ← زر المشاركة ← «إضافة إلى الشاشة الرئيسية» ← «إضافة»، وبعدين افتحه من الأيقونة وفعّل التنبيهات.</div>';
    return '<div class="card" id="pushCard"><div class="card-h"><span class="dot"></span>تنبيهات المواقيت</div>' +
      '<div id="pushBody">' + msg + body + install + '</div></div>';
  }
  function toggle() {
    var btn = document.getElementById('pushBtn');
    if (btn) { btn.disabled = true; btn.textContent = 'لحظة…'; }
    var st = state();
    flash = '';
    var op = st === 'on' ? disable() : enable().then(function (v) { return test().then(function () { return v; }, function () { return v; }); });
    return op.then(function () { render(); }, function (e) {
      var msg = e && e.message === 'ios-install'
        ? 'ضيف التطبيق للشاشة الرئيسية الأول (زر المشاركة ← إضافة إلى الشاشة الرئيسية).'
        : e && e.message === 'denied'
          ? 'لازم توافق على الإشعارات عشان التنبيهات تشتغل.'
          : 'مش قادر أشغّل التنبيهات دلوقتي. اتأكد من الاتصال وجرّب تاني.';
      flash = msg;
      render();
    });
  }
  function render() {
    var old = document.getElementById('pushCard');
    if (!old) return;
    var tmp = document.createElement('div');
    tmp.innerHTML = card();
    old.parentNode.replaceChild(tmp.firstChild, old);
  }

  /* رسايل من الـ service worker */
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', function (e) {
      var d = e.data || {};
      if (d.deenna === 'resubscribe') sync();
      if (d.deenna === 'adhan' && typeof window.DeennaAdhan === 'function') {
        try { window.DeennaAdhan(); } catch (e) {}
      }
      if (d.deenna === 'open' && d.url) location.hash = d.url.replace(/^\.?\//, '');
    });
    window.addEventListener('load', function () { setTimeout(sync, 3000); });
    document.addEventListener('visibilitychange', function(){ if(!document.hidden) setTimeout(sync,1000); });
    window.addEventListener('online', function(){ setTimeout(sync,1000); });
  }

  /* ====== تركيب كارت التنبيهات جوه صفحة الصلاة ====== */
  function inject() {
    var pv = document.getElementById('pv');
    if (!pv || !pv.querySelector('#methodSel')) return;
    if (document.getElementById('pushCard')) return;
    var wrap = document.createElement('div');
    wrap.innerHTML = card();
    if (wrap.firstChild) pv.appendChild(wrap.firstChild);
  }
  function watch() {
    inject();
    try {
      new MutationObserver(function () { inject(); })
        .observe(document.body, { childList: true, subtree: true });
    } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch);
  else watch();
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-act]') : null;
    if (!t) return;
    var a = t.getAttribute('data-act');
    if (a === 'pushtoggle') { e.stopPropagation(); toggle(); return; }
    if (a === 'pushtest') { e.stopPropagation(); flash=''; test().then(function(r){ flash = (r&&r.ok)?'بعتنا تنبيه تجريبي، لو ما وصلش راجع إذن الإشعارات وتوفير البطارية.':'التنبيه التجريبي ما اتبعتش، جرّب تقفل التنبيهات وتشغلها تاني.'; render(); }, function(){ flash='التنبيه التجريبي ما اتبعتش، اتأكد من الاتصال.'; render(); }); return; }
    if (a === 'pushadhkar') { e.stopPropagation(); toggleAdhkar(t.getAttribute('data-which')); return; }
    if (a === 'geoloc') setTimeout(sync, 2500);
  }, true);
  document.addEventListener('change', function (e) {
    var id = e.target && e.target.id;
    if (id === 'govSel' || id === 'citySel' || id === 'methodSel') setTimeout(sync, 400);
  }, true);

  window.DeennaPush = {
    API: API, card: card, state: state, toggle: toggle,
    enable: enable, disable: disable, sync: sync, test: test, render: render,
  };
})();
