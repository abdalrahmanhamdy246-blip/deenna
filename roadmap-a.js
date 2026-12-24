/*
 * RoadmapA — standalone preview module for Deenna.
 *
 * Exposes: window.RoadmapA = { tilawa(el), plan(el) }
 *
 * tilawa: a recitation *training assistant* trial. It records on-device,
 *         plays the recording back, plays a reference reciter (with a TTS
 *         fallback), and reports only honest, measurable things: waveform,
 *         volume, pauses and an estimated speech rate — plus an OPTIONAL,
 *         off-by-default Web SpeechRecognition transcript word-match.
 *         It does NOT assess tajweed, makhraj, or grant any certification.
 *         The recording itself is never uploaded or stored.
 *
 * plan:   khatma / hifz goal tracking persisted in localStorage under
 *         the key "deenna.roadmap.plan".
 *
 * No dependencies. Injects its own CSS once. Arabic RTL UI.
 */
(function () {
  'use strict';

  /* ------------------------------------------------------------------ CSS */
  var CSS = [
    '.ra-wrap{direction:rtl;text-align:right;font-family:inherit;color:inherit;line-height:1.7;box-sizing:border-box;max-width:760px;margin:0 auto}',
    '.ra-wrap *{box-sizing:border-box}',
    '.ra-card{border:1px solid rgba(127,127,127,.35);border-radius:16px;padding:18px;margin:0 0 16px;background:rgba(127,127,127,.06)}',
    '.ra-title{font-size:1.35rem;font-weight:800;margin:0 0 4px}',
    '.ra-sub{opacity:.85;margin:0 0 12px;font-size:.95rem}',
    '.ra-warn{border:1px solid rgba(217,164,65,.65);background:rgba(217,164,65,.12);border-radius:12px;padding:12px 14px;margin:0 0 14px;font-size:.95rem}',
    '.ra-note{font-size:.88rem;opacity:.85;margin:8px 0 0}',
    '.ra-row{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:10px 0}',
    '.ra-row label{font-weight:700}',
    '.ra-wrap select,.ra-wrap input[type="number"]{font:inherit;padding:8px 10px;border-radius:10px;border:1px solid rgba(127,127,127,.5);background:transparent;color:inherit;min-height:42px}',
    '.ra-wrap select option{color:#111}',
    '.ra-btn{font:inherit;font-weight:700;cursor:pointer;border:1px solid rgba(127,127,127,.5);background:transparent;color:inherit;border-radius:999px;padding:9px 18px;min-height:44px}',
    '.ra-btn:hover:not(:disabled){border-color:#0f766e}',
    '.ra-btn:disabled{opacity:.45;cursor:not-allowed}',
    '.ra-btn-primary{background:#0f766e;border-color:#0f766e;color:#fff}',
    '.ra-btn-danger{background:#b91c1c;border-color:#b91c1c;color:#fff}',
    '.ra-btn-gold{background:#b8860b;border-color:#b8860b;color:#fff}',
    '.ra-ayah{font-family:"Amiri","Traditional Arabic","Scheherazade New",serif;font-size:1.9rem;line-height:2.2;text-align:center;padding:18px 12px;border-radius:14px;background:rgba(15,118,110,.08);border:1px solid rgba(15,118,110,.3);margin:12px 0}',
    '.ra-ayah .ra-ayah-num{font-size:1rem;opacity:.75;vertical-align:super}',
    '.ra-status{min-height:1.7em;font-weight:700;margin:8px 0}',
    '.ra-meter{height:12px;border-radius:999px;background:rgba(127,127,127,.25);overflow:hidden;margin:8px 0}',
    '.ra-meter>div{height:100%;width:0;background:#0f766e;transition:width .08s linear}',
    '.ra-wrap audio{width:100%;margin:8px 0}',
    '.ra-wave{width:100%;height:110px;display:block;border-radius:12px;background:rgba(127,127,127,.1)}',
    '.ra-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:12px 0}',
    '.ra-stat{border:1px solid rgba(127,127,127,.3);border-radius:12px;padding:10px 12px;text-align:center}',
    '.ra-stat b{display:block;font-size:1.25rem}',
    '.ra-stat span{font-size:.85rem;opacity:.85}',
    '.ra-diff{font-size:1.25rem;line-height:2.1;padding:12px;border-radius:12px;background:rgba(127,127,127,.08)}',
    '.ra-w-ok{color:#15803d;font-weight:700}',
    '.ra-w-miss{color:#b91c1c;text-decoration:line-through}',
    '.ra-w-extra{color:#b45309;background:rgba(217,164,65,.2);border-radius:6px;padding:0 4px}',
    '.ra-check{display:flex;gap:10px;align-items:flex-start;cursor:pointer;margin:10px 0}',
    '.ra-check input{width:22px;height:22px;margin-top:4px;flex:none}',
    '.ra-progress{height:18px;border-radius:999px;background:rgba(127,127,127,.25);overflow:hidden;margin:10px 0}',
    '.ra-progress>div{height:100%;background:linear-gradient(90deg,#b8860b,#0f766e);transition:width .4s ease}',
    '.ra-days{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0}',
    '.ra-day{width:34px;height:34px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:.78rem;border:1px solid rgba(127,127,127,.45);opacity:.75}',
    '.ra-day-done{background:#0f766e;border-color:#0f766e;color:#fff;opacity:1;font-weight:800}',
    '.ra-day-today{outline:2px solid #b8860b;outline-offset:2px;opacity:1;font-weight:800}',
    '.ra-big-check{font-size:1.05rem;padding:12px 22px}',
    '@media (max-width:520px){.ra-ayah{font-size:1.55rem}.ra-card{padding:14px}}'
  ].join('\n');

  function injectCss() {
    if (document.getElementById('roadmap-a-style')) return;
    var style = document.createElement('style');
    style.id = 'roadmap-a-style';
    style.textContent = CSS;
    document.head.appendChild(style);
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function fmt(n, digits) {
    var v = Number(n);
    if (!isFinite(v)) return '—';
    return v.toLocaleString('ar-EG', {
      minimumFractionDigits: digits || 0,
      maximumFractionDigits: digits || 0
    });
  }

  /* ================================================================ TILAWA */

  // Built-in short surahs only (trial scope). Reference audio uses the
  // well-known EveryAyah per-ayah pattern: SSSAAA.mp3 (surah, ayah padded).
  var SURAHS = [
    {
      id: 1, name: 'الفاتحة', ayat: [
        'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ',
        'ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَٰلَمِينَ',
        'ٱلرَّحْمَٰنِ ٱلرَّحِيمِ',
        'مَٰلِكِ يَوْمِ ٱلدِّينِ',
        'إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ',
        'ٱهْدِنَا ٱلصِّرَٰطَ ٱلْمُسْتَقِيمَ',
        'صِرَٰطَ ٱلَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ ٱلْمَغْضُوبِ عَلَيْهِمْ وَلَا ٱلضَّآلِّينَ'
      ]
    },
    {
      id: 112, name: 'الإخلاص', ayat: [
        'قُلْ هُوَ ٱللَّهُ أَحَدٌ',
        'ٱللَّهُ ٱلصَّمَدُ',
        'لَمْ يَلِدْ وَلَمْ يُولَدْ',
        'وَلَمْ يَكُن لَّهُۥ كُفُوًا أَحَدٌۢ'
      ]
    }
    ,
    { id: 103, name: 'العصر', ayat: ['وَٱلْعَصْرِ','إِنَّ ٱلْإِنسَٰنَ لَفِى خُسْرٍ','إِلَّا ٱلَّذِينَ ءَامَنُوا۟ وَعَمِلُوا۟ ٱلصَّٰلِحَٰتِ وَتَوَاصَوْا۟ بِٱلْحَقِّ وَتَوَاصَوْا۟ بِٱلصَّبْرِ'] },
    { id: 108, name: 'الكوثر', ayat: ['إِنَّآ أَعْطَيْنَٰكَ ٱلْكَوْثَرَ','فَصَلِّ لِرَبِّكَ وَٱنْحَرْ','إِنَّ شَانِئَكَ هُوَ ٱلْأَبْتَرُ'] },
    { id: 113, name: 'الفلق', ayat: ['قُلْ أَعُوذُ بِرَبِّ ٱلْفَلَقِ','مِن شَرِّ مَا خَلَقَ','وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ','وَمِن شَرِّ ٱلنَّفَّٰثَٰتِ فِى ٱلْعُقَدِ','وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ'] },
    { id: 114, name: 'الناس', ayat: ['قُلْ أَعُوذُ بِرَبِّ ٱلنَّاسِ','مَلِكِ ٱلنَّاسِ','إِلَٰهِ ٱلنَّاسِ','مِن شَرِّ ٱلْوَسْوَاسِ ٱلْخَنَّاسِ','ٱلَّذِى يُوَسْوِسُ فِى صُدُورِ ٱلنَّاسِ','مِنَ ٱلْجِنَّةِ وَٱلنَّاسِ'] }
  ];

  function pad3(n) { return ('00' + n).slice(-3); }
  function reciterUrl(surahId, ayahNum) {
    return 'https://everyayah.com/data/Alafasy_128kbps/' +
      pad3(surahId) + pad3(ayahNum) + '.mp3';
  }

  // Arabic normalisation for the (approximate) transcript word-match only.
  function normalizeWord(w) {
    return String(w || '')
      .replace(/[ً-ٰٟۖ-ۭ]/g, '')   // diacritics / Quranic marks
      .replace(/ـ/g, '')                              // tatweel
      .replace(/[ٱإأآ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/ؤ/g, 'و')
      .replace(/ئ/g, 'ي')
      .replace(/[^\u0621-\u064A]/g, '')
      .trim();
  }
  function wordsOf(text) {
    return String(text || '').split(/\s+/).filter(Boolean);
  }

  // LCS word diff: returns [{type:'ok'|'miss'|'extra', word}] + match count.
  function wordDiff(targetWords, heardWords) {
    var t = targetWords.map(normalizeWord);
    var h = heardWords.map(normalizeWord);
    var n = t.length, m = h.length;
    var dp = [];
    for (var i = 0; i <= n; i++) { dp.push(new Array(m + 1).fill(0)); }
    for (i = n - 1; i >= 0; i--) {
      for (var j = m - 1; j >= 0; j--) {
        dp[i][j] = (t[i] && t[i] === h[j])
          ? dp[i + 1][j + 1] + 1
          : Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
    var out = [], matched = 0;
    i = 0; var k = 0;
    while (i < n && k < m) {
      if (t[i] && t[i] === h[k]) { out.push({ type: 'ok', word: targetWords[i] }); matched++; i++; k++; }
      else if (dp[i + 1][k] >= dp[i][k + 1]) { out.push({ type: 'miss', word: targetWords[i] }); i++; }
      else { out.push({ type: 'extra', word: heardWords[k] }); k++; }
    }
    while (i < n) { out.push({ type: 'miss', word: targetWords[i] }); i++; }
    while (k < m) { out.push({ type: 'extra', word: heardWords[k] }); k++; }
    return { parts: out, matched: matched, total: n };
  }

  function tilawa(el) {
    if (!el) return;
    injectCss();
    if (el._roadmapACleanup) { try { el._roadmapACleanup(); } catch (e) { /* noop */ } }

    var SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition || null;

    el.innerHTML =
      '<div class="ra-wrap" dir="rtl" lang="ar">' +
        '<div class="ra-card">' +
          '<h2 class="ra-title">🎙️ مساعد التدريب على التلاوة</h2>' +
          '<p class="ra-sub">نسخة تجريبية للتدريب على ٦ سور قصيرة (الفاتحة والعصر والكوثر والإخلاص والفلق والناس): اسمع القارئ، سجّل تلاوتك، قارن بنفسك، وشوف قياسات بسيطة لصوتك.</p>' +
          '<div class="ra-warn"><strong>تنبيه مهم:</strong> هذا <strong>مساعد تدريب لا يغني عن شيخ</strong>. ' +
            'هو لا يقيّم التجويد ولا مخارج الحروف ولا المدّ والغنّة، ولا يمنح إجازة أو شهادة. ' +
            'القياسات اللي تحت (موجة الصوت، مستوى الصوت، الوقفات، سرعة الكلام) وصفية فقط، ومطابقة الكلمات تقريبية وقد تخطئ.</div>' +

          '<div class="ra-row">' +
            '<label for="ra-surah">السورة</label>' +
            '<select id="ra-surah">' +
              SURAHS.map(function (s, idx) {
                return '<option value="' + idx + '">سورة ' + esc(s.name) + '</option>';
              }).join('') +
            '</select>' +
            '<label for="ra-ayah">الآية</label>' +
            '<select id="ra-ayah"></select>' +
          '</div>' +

          '<div class="ra-ayah" id="ra-ayah-text" aria-live="polite"></div>' +

          '<div class="ra-row">' +
            '<button type="button" class="ra-btn ra-btn-gold" id="ra-listen">▶️ اسمع القارئ (العفاسي)</button>' +
            '<button type="button" class="ra-btn" id="ra-tts">🔊 نطق آلي بديل</button>' +
            '<button type="button" class="ra-btn" id="ra-stop-ref" disabled>⏹ إيقاف الاستماع</button>' +
          '</div>' +
          '<audio id="ra-ref-audio" controls preload="none"></audio>' +
          '<p class="ra-note">صوت القارئ يُحمَّل من الإنترنت عند الضغط على «اسمع القارئ» فقط. النطق الآلي بديل تقريبي وليس تلاوة.</p>' +
          '<div class="ra-row"><label for="ra-repeat">تكرار الاستماع</label><select id="ra-repeat"><option value="1">مرة واحدة</option><option value="3">٣ مرات</option><option value="5">٥ مرات</option></select>' +
            '<label for="ra-speed">سرعة القارئ</label><select id="ra-speed"><option value="0.75">أبطأ ٠٫٧٥</option><option value="1" selected>طبيعية</option></select></div>' +
          '<div class="ra-warn" style="border-color:rgba(15,118,110,.5);background:rgba(15,118,110,.1)"><strong>خطة تدريب بسيطة:</strong> ١) اسمع الآية وكرر مع القارئ. ٢) اقرأ لوحدك من غير صوت. ٣) سجّل واسمع نفسك وقارن. ٤) اعرض تلاوتك على شيخ أو معلم للتصحيح الحقيقي.</div>' +
          '<p class="ra-note" id="ra-attempts" aria-live="polite"></p>' +

          '<hr style="border:none;border-top:1px solid rgba(127,127,127,.3);margin:18px 0">' +

          '<div class="ra-warn">🔒 <strong>خصوصية التسجيل:</strong> عند الضغط على «ابدأ التسجيل» سيطلب المتصفح إذن الميكروفون. ' +
            '<strong>تسجيلك يبقى على جهازك فقط</strong> — لا يُرفع لأي خادم، ولا يُحفظ في التطبيق، ويختفي عند مغادرة الصفحة أو تسجيل محاولة جديدة.</div>' +

          '<label class="ra-check">' +
            '<input type="checkbox" id="ra-use-sr"' + (SpeechRec ? '' : ' disabled') + '>' +
            '<span><strong>مطابقة كلمات تقريبية (اختياري، مقفول افتراضيًا):</strong> استخدام تعرّف المتصفح على الكلام بالعربية (ar-SA) ' +
            'لمقارنة الكلمات المسموعة بالنص. تنبيه: بعض المتصفحات تعالج هذا التعرّف عبر خدمتها الخاصة، ففعّله فقط لو موافق. ' +
            'من غيره يفضل التسجيل والقياسات على جهازك بالكامل.' +
            (SpeechRec ? '' : ' <em>(غير متاح في متصفحك الحالي.)</em>') + '</span>' +
          '</label>' +

          '<div class="ra-row">' +
            '<button type="button" class="ra-btn ra-btn-primary" id="ra-record">🎙️ ابدأ التسجيل</button>' +
            '<button type="button" class="ra-btn ra-btn-danger" id="ra-stop" disabled>⏹ أوقف التسجيل</button>' +
            '<span id="ra-timer" aria-live="off"></span>' +
          '</div>' +
          '<div class="ra-meter" aria-hidden="true"><div id="ra-meter-fill"></div></div>' +
          '<p class="ra-status" id="ra-status" aria-live="polite"></p>' +

          '<div id="ra-result" hidden>' +
            '<h3>تسجيلك — قارنه بنفسك مع القارئ</h3>' +
            '<audio id="ra-my-audio" controls></audio>' +
            '<canvas class="ra-wave" id="ra-wave" width="720" height="110" role="img" ' +
              'aria-label="موجة صوت تسجيلك: الأعمدة الأطول صوت أعلى، والفراغات وقفات"></canvas>' +
            '<div class="ra-grid" id="ra-stats"></div>' +
            '<p class="ra-note">القياسات محسوبة على جهازك من تسجيلك فقط. «سرعة الكلام» تقدير على افتراض أنك قرأت النص المختار كاملًا، ' +
              'وهي ليست حكمًا على صحة التلاوة أو التجويد.</p>' +
            '<div id="ra-diff-box"></div>' +
          '</div>' +
        '</div>' +
      '</div>';

    var $ = function (id) { return el.querySelector('#' + id); };
    var surahSel = $('ra-surah'), ayahSel = $('ra-ayah'), ayahText = $('ra-ayah-text');
    var refAudio = $('ra-ref-audio'), myAudio = $('ra-my-audio');
    var statusEl = $('ra-status'), timerEl = $('ra-timer');
    var recordBtn = $('ra-record'), stopBtn = $('ra-stop');
    var listenBtn = $('ra-listen'), ttsBtn = $('ra-tts'), stopRefBtn = $('ra-stop-ref');
    var useSr = $('ra-use-sr'), resultBox = $('ra-result');
    var repeatSel = $('ra-repeat'), speedSel = $('ra-speed'), attemptsEl = $('ra-attempts');

    var state = {
      stream: null, recorder: null, chunks: [], startedAt: 0, timerId: null,
      audioCtx: null, analyser: null, rafId: null, blobUrl: null,
      recognition: null, transcript: '', refQueue: [], destroyed: false
    };

    function currentSurah() { return SURAHS[Number(surahSel.value) || 0]; }
    // ayahSel value: -1 = whole surah, otherwise 0-based ayah index.
    function selectedAyat() {
      var s = currentSurah(), v = Number(ayahSel.value);
      if (v < 0) return s.ayat.map(function (t, i) { return { num: i + 1, text: t }; });
      return [{ num: v + 1, text: s.ayat[v] }];
    }
    function targetText() {
      return selectedAyat().map(function (a) { return a.text; }).join(' ');
    }

    function renderAyahOptions() {
      var s = currentSurah();
      var opts = '<option value="-1">السورة كاملة (' + fmt(s.ayat.length) + ' آيات)</option>';
      s.ayat.forEach(function (_, i) {
        opts += '<option value="' + i + '">الآية ' + fmt(i + 1) + '</option>';
      });
      ayahSel.innerHTML = opts;
      ayahSel.value = '0';
      renderAyahText();
    }
    function attemptsKey(){ return 'deenna.tilawa.attempts'; }
    function loadAttempts(){ try{ var v=JSON.parse(localStorage.getItem(attemptsKey())||'{}'); return v&&typeof v==='object'?v:{}; }catch(e){ return {}; } }
    function renderAttempts(){
      var all=loadAttempts(), total=0, k;
      for(k in all) total += (+all[k]||0);
      var cur = +all[currentSurah().id]||0;
      attemptsEl.textContent = 'محاولات التسجيل على جهازك: ' + fmt(total) + ' إجمالًا، منها ' + fmt(cur) + ' لسورة ' + currentSurah().name + '. العدّاد بس اللي بيتحفظ، التسجيل نفسه ما بيتحفظش.';
    }
    function renderAyahText() {
      ayahText.innerHTML = selectedAyat().map(function (a) {
        return esc(a.text) + ' <span class="ra-ayah-num">﴿' + fmt(a.num) + '﴾</span>';
      }).join(' ');
      stopReference();
      resultBox.hidden = true;
      statusEl.textContent = '';
      renderAttempts();
    }

    /* --- reference reciter audio (sequential for whole surah) + TTS --- */
    function playNextRef() {
      var next = state.refQueue.shift();
      if (!next) { stopRefBtn.disabled = true; return; }
      refAudio.src = reciterUrl(currentSurah().id, next);
      refAudio.playbackRate = Number(speedSel.value) || 1;
      var p = refAudio.play();
      if (p && p.catch) p.catch(function () { /* handled by error listener */ });
    }
    function stopReference() {
      state.refQueue = [];
      try { refAudio.pause(); refAudio.removeAttribute('src'); refAudio.load(); } catch (e) { /* noop */ }
      if (window.speechSynthesis) window.speechSynthesis.cancel();
      stopRefBtn.disabled = true;
    }
    listenBtn.addEventListener('click', function () {
      stopReference();
      var nums = selectedAyat().map(function (a) { return a.num; });
      state.refQueue = [];
      for (var ri = 0; ri < (Number(repeatSel.value)||1); ri++) state.refQueue = state.refQueue.concat(nums);
      stopRefBtn.disabled = false;
      statusEl.textContent = 'جارٍ تشغيل تلاوة القارئ…';
      playNextRef();
    });
    refAudio.addEventListener('ended', playNextRef);
    refAudio.addEventListener('error', function () {
      if (!refAudio.getAttribute('src')) return;
      state.refQueue = [];
      stopRefBtn.disabled = true;
      statusEl.textContent = 'تعذّر تحميل صوت القارئ (تحقق من الإنترنت). جرّب «نطق آلي بديل».';
    });
    ttsBtn.addEventListener('click', function () {
      if (!('speechSynthesis' in window)) {
        statusEl.textContent = 'النطق الآلي غير متاح في هذا المتصفح.';
        return;
      }
      stopReference();
      var u = new SpeechSynthesisUtterance(
        targetText().replace(/[ً-ٰٟۖ-ۭ]/g, ''));
      u.lang = 'ar-SA';
      u.rate = 0.8;
      stopRefBtn.disabled = false;
      u.onend = u.onerror = function () { stopRefBtn.disabled = true; };
      window.speechSynthesis.speak(u);
      statusEl.textContent = 'نطق آلي تقريبي — ليس تلاوة قارئ.';
    });
    stopRefBtn.addEventListener('click', stopReference);

    /* --- recording (on-device only) --- */
    function setRecordingUi(on) {
      recordBtn.disabled = on;
      stopBtn.disabled = !on;
      surahSel.disabled = on;
      ayahSel.disabled = on;
      useSr.disabled = on || !SpeechRec;
    }
    function stopTracks() {
      if (state.stream) state.stream.getTracks().forEach(function (t) { t.stop(); });
      state.stream = null;
      if (state.rafId) cancelAnimationFrame(state.rafId);
      state.rafId = null;
      if (state.timerId) clearInterval(state.timerId);
      state.timerId = null;
      $('ra-meter-fill').style.width = '0%';
    }
    function startMeter() {
      try {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        state.audioCtx = state.audioCtx || new AC();
        var src = state.audioCtx.createMediaStreamSource(state.stream);
        state.analyser = state.audioCtx.createAnalyser();
        state.analyser.fftSize = 512;
        src.connect(state.analyser);
        var data = new Uint8Array(state.analyser.fftSize);
        var tick = function () {
          if (!state.analyser || state.destroyed) return;
          state.analyser.getByteTimeDomainData(data);
          var sum = 0;
          for (var i = 0; i < data.length; i++) {
            var v = (data[i] - 128) / 128; sum += v * v;
          }
          var rms = Math.sqrt(sum / data.length);
          $('ra-meter-fill').style.width = Math.min(100, rms * 300) + '%';
          state.rafId = requestAnimationFrame(tick);
        };
        tick();
      } catch (e) { /* meter is optional */ }
    }

    function startRecognition() {
      state.transcript = '';
      if (!useSr.checked || !SpeechRec) return;
      try {
        var rec = new SpeechRec();
        rec.lang = 'ar-SA';
        rec.continuous = true;
        rec.interimResults = true;
        rec.onresult = function (ev) {
          var finalText = '', interim = '';
          for (var i = 0; i < ev.results.length; i++) {
            if (ev.results[i].isFinal) finalText += ev.results[i][0].transcript + ' ';
            else interim += ev.results[i][0].transcript;
          }
          state.transcript = (finalText + interim).trim();
        };
        rec.onerror = function () { /* transcript is best-effort only */ };
        rec.start();
        state.recognition = rec;
      } catch (e) { state.recognition = null; }
    }
    function stopRecognition() {
      if (state.recognition) {
        try { state.recognition.stop(); } catch (e) { /* noop */ }
        state.recognition = null;
      }
    }

    recordBtn.addEventListener('click', function () {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia ||
          typeof MediaRecorder === 'undefined') {
        statusEl.textContent = 'التسجيل غير متاح في هذا المتصفح. جرّب متصفحًا حديثًا مع ميكروفون.';
        return;
      }
      stopReference();
      statusEl.textContent = 'جارٍ طلب إذن الميكروفون… التسجيل يبقى على جهازك ولا يُرفع لأي مكان.';
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
        if (state.destroyed) { stream.getTracks().forEach(function (t) { t.stop(); }); return; }
        state.stream = stream;
        state.chunks = [];
        var mime = '';
        ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg']
          .forEach(function (m) {
            if (!mime && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) mime = m;
          });
        state.recorder = mime ? new MediaRecorder(stream, { mimeType: mime })
                              : new MediaRecorder(stream);
        state.recorder.ondataavailable = function (ev) {
          if (ev.data && ev.data.size) state.chunks.push(ev.data);
        };
        state.recorder.onstop = onRecordingStopped;
        state.startedAt = Date.now();
        startRecognition();
        state.recorder.start(250);
        setRecordingUi(true);
        startMeter();
        statusEl.textContent = '🔴 جارٍ التسجيل على جهازك… اقرأ النص الظاهر، ثم اضغط «أوقف التسجيل».';
        state.timerId = setInterval(function () {
          var sec = Math.floor((Date.now() - state.startedAt) / 1000);
          timerEl.textContent = '⏱ ' + fmt(Math.floor(sec / 60)) + ':' +
            ('0' + (sec % 60)).slice(-2);
          if (sec >= 180) stopRecording(); // 3-minute trial cap
        }, 250);
      }).catch(function () {
        statusEl.textContent = 'لم يتم منح إذن الميكروفون، فلم يبدأ أي تسجيل. يمكنك السماح به من إعدادات المتصفح ثم المحاولة مجددًا.';
      });
    });

    function stopRecording() {
      stopRecognition();
      if (state.recorder && state.recorder.state !== 'inactive') state.recorder.stop();
      else { stopTracks(); setRecordingUi(false); }
    }
    stopBtn.addEventListener('click', stopRecording);

    function onRecordingStopped() {
      var durationSec = Math.max(0.1, (Date.now() - state.startedAt) / 1000);
      stopTracks();
      setRecordingUi(false);
      timerEl.textContent = '';
      var blob = new Blob(state.chunks, {
        type: (state.recorder && state.recorder.mimeType) || 'audio/webm'
      });
      state.chunks = [];
      if (state.blobUrl) URL.revokeObjectURL(state.blobUrl);
      state.blobUrl = URL.createObjectURL(blob);
      myAudio.src = state.blobUrl;
      resultBox.hidden = false;
      try{ var _all=loadAttempts(); _all[currentSurah().id]=(+_all[currentSurah().id]||0)+1; localStorage.setItem(attemptsKey(),JSON.stringify(_all)); }catch(e){}
      renderAttempts();
      statusEl.textContent = 'تم التسجيل على جهازك. اسمعه وقارنه بالقارئ بنفسك.';
      analyse(blob, durationSec);
      renderDiff();
    }

    /* --- honest on-device analysis: waveform / volume / pauses / rate --- */
    function analyse(blob, fallbackDuration) {
      var statsEl = $('ra-stats');
      statsEl.innerHTML = '<div class="ra-stat"><b>…</b><span>جارٍ تحليل التسجيل على جهازك</span></div>';
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC || !blob.arrayBuffer) {
        statsEl.innerHTML = stat(fmt(fallbackDuration, 1) + ' ث', 'مدة التسجيل') +
          '<div class="ra-stat"><b>—</b><span>تحليل الموجة غير متاح في هذا المتصفح</span></div>';
        return;
      }
      state.audioCtx = state.audioCtx || new AC();
      blob.arrayBuffer().then(function (buf) {
        return state.audioCtx.decodeAudioData(buf);
      }).then(function (audioBuffer) {
        if (state.destroyed) return;
        drawWaveform(audioBuffer);
        var m = measure(audioBuffer);
        var targetWords = wordsOf(targetText()).length;
        var speakMin = m.speakingSec / 60;
        var wpm = speakMin > 0.02 ? targetWords / speakMin : 0;
        var volLabel = m.avgDb > -18 ? 'مرتفع' : (m.avgDb > -30 ? 'متوسط' : 'منخفض');
        statsEl.innerHTML =
          stat(fmt(m.durationSec, 1) + ' ث', 'مدة التسجيل') +
          stat(volLabel + ' (' + fmt(Math.round(m.avgDb)) + ' dB)', 'متوسط مستوى الصوت أثناء الكلام') +
          stat(fmt(Math.round(m.peakDb)) + ' dB', 'أعلى مستوى صوت') +
          stat(fmt(m.pauseCount), 'وقفات ≥ ٠٫٤ ثانية') +
          stat(fmt(m.longestPause, 1) + ' ث', 'أطول وقفة') +
          stat(fmt(Math.round(m.silencePct)) + '٪', 'نسبة الصمت من التسجيل') +
          stat(wpm ? fmt(Math.round(wpm)) + ' كلمة/دقيقة' : '—',
               'سرعة كلام تقديرية (لو قرأت النص كاملًا)') +
          stat(m.stabilityLabel, 'ثبات مستوى الصوت (وصفي)');
      }).catch(function () {
        statsEl.innerHTML = stat(fmt(fallbackDuration, 1) + ' ث', 'مدة التسجيل') +
          '<div class="ra-stat"><b>—</b><span>تعذّر تحليل الموجة في هذا المتصفح، لكن يمكنك سماع التسجيل والمقارنة بنفسك</span></div>';
      });
    }
    function stat(value, label) {
      return '<div class="ra-stat"><b>' + esc(value) + '</b><span>' + esc(label) + '</span></div>';
    }
    function measure(audioBuffer) {
      var data = audioBuffer.getChannelData(0);
      var sr = audioBuffer.sampleRate;
      var frame = Math.max(1, Math.floor(sr * 0.05)); // 50ms frames
      var rmsArr = [], peak = 0;
      for (var i = 0; i < data.length; i += frame) {
        var sum = 0, end = Math.min(data.length, i + frame);
        for (var j = i; j < end; j++) {
          sum += data[j] * data[j];
          var a = Math.abs(data[j]); if (a > peak) peak = a;
        }
        rmsArr.push(Math.sqrt(sum / Math.max(1, end - i)));
      }
      var peakRms = Math.max.apply(null, rmsArr.concat([0]));
      var threshold = Math.max(0.015, peakRms * 0.12);
      var speechFrames = rmsArr.filter(function (r) { return r > threshold; });
      var first = rmsArr.findIndex(function (r) { return r > threshold; });
      var last = rmsArr.length - 1;
      while (last > first && rmsArr[last] <= threshold) last--;

      var pauseCount = 0, longestPause = 0, run = 0;
      for (var k = first; k >= 0 && k <= last; k++) {
        if (rmsArr[k] <= threshold) { run++; }
        else {
          if (run * 0.05 >= 0.4) pauseCount++;
          longestPause = Math.max(longestPause, run * 0.05);
          run = 0;
        }
      }
      var avgRms = speechFrames.length
        ? speechFrames.reduce(function (a, b) { return a + b; }, 0) / speechFrames.length : 0;
      var variance = speechFrames.length
        ? speechFrames.reduce(function (a, b) { return a + Math.pow(b - avgRms, 2); }, 0) / speechFrames.length : 0;
      var cv = avgRms > 0 ? Math.sqrt(variance) / avgRms : 0;
      return {
        durationSec: audioBuffer.duration,
        speakingSec: speechFrames.length * 0.05,
        avgDb: avgRms > 0 ? 20 * Math.log10(avgRms) : -60,
        peakDb: peak > 0 ? 20 * Math.log10(peak) : -60,
        pauseCount: pauseCount,
        longestPause: longestPause,
        silencePct: rmsArr.length ? (1 - speechFrames.length / rmsArr.length) * 100 : 0,
        stabilityLabel: !speechFrames.length ? 'لا صوت واضح'
          : (cv < 0.55 ? 'ثابت نسبيًا' : (cv < 0.9 ? 'متغير قليلًا' : 'متذبذب'))
      };
    }
    function drawWaveform(audioBuffer) {
      var canvas = $('ra-wave');
      var ctx = canvas.getContext('2d');
      var data = audioBuffer.getChannelData(0);
      var w = canvas.width, h = canvas.height, mid = h / 2;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#0f766e';
      var bars = 140, per = Math.floor(data.length / bars) || 1;
      for (var b = 0; b < bars; b++) {
        var max = 0;
        for (var i = b * per; i < Math.min(data.length, (b + 1) * per); i += 16) {
          var a = Math.abs(data[i]); if (a > max) max = a;
        }
        var barH = Math.max(2, max * (h - 8));
        ctx.fillRect((w / bars) * b + 1, mid - barH / 2, Math.max(1, w / bars - 2), barH);
      }
    }

    /* --- optional transcript word-match (approximate, never tajweed) --- */
    function renderDiff() {
      var box = $('ra-diff-box');
      if (!useSr.checked) { box.innerHTML = ''; return; }
      // Give late final recognition results a moment to arrive.
      setTimeout(function () {
        if (state.destroyed) return;
        var heard = wordsOf(state.transcript);
        if (!heard.length) {
          box.innerHTML = '<p class="ra-note">لم يصل نص من تعرّف الكلام (قد يكون غير متاح أو لم يسمع صوتًا واضحًا). ' +
            'هذا لا يعني أن تلاوتك خطأ — قارن بالسماع بنفسك أو اعرضها على شيخ.</p>';
          return;
        }
        var diff = wordDiff(wordsOf(targetText()), heard);
        var pct = diff.total ? Math.round((diff.matched / diff.total) * 100) : 0;
        box.innerHTML =
          '<h3>مطابقة كلمات تقريبية: ' + fmt(pct) + '٪ (' + fmt(diff.matched) + ' من ' + fmt(diff.total) + ' كلمة)</h3>' +
          '<div class="ra-diff">' + diff.parts.map(function (p) {
            var cls = p.type === 'ok' ? 'ra-w-ok' : (p.type === 'miss' ? 'ra-w-miss' : 'ra-w-extra');
            return '<span class="' + cls + '">' + esc(p.word) + '</span>';
          }).join(' ') + '</div>' +
          '<p class="ra-note"><span class="ra-w-ok">أخضر</span>: كلمة سمعها التعرّف مطابقة • ' +
          '<span class="ra-w-miss">أحمر مشطوب</span>: لم يسمعها التعرّف • ' +
          '<span class="ra-w-extra">أصفر</span>: كلمة زائدة سمعها. ' +
          'تعرّف الكلام يخطئ كثيرًا مع التلاوة والمدّ، فاعتبرها إشارة للمراجعة فقط — ليست تصحيح تجويد ولا حكمًا على قراءتك.</p>' +
          '<p class="ra-note">النص الذي سمعه المتصفح: «' + esc(state.transcript) + '»</p>';
      }, 600);
    }

    surahSel.addEventListener('change', renderAyahOptions);
    ayahSel.addEventListener('change', renderAyahText);
    renderAyahOptions();

    el._roadmapACleanup = function () {
      state.destroyed = true;
      stopRecognition();
      if (state.recorder && state.recorder.state !== 'inactive') {
        state.recorder.onstop = null;
        try { state.recorder.stop(); } catch (e) { /* noop */ }
      }
      stopTracks();
      stopReference();
      if (state.blobUrl) URL.revokeObjectURL(state.blobUrl);
    };
  }

  /* ================================================================== PLAN */

  var PLAN_KEY = 'deenna.roadmap.plan';
  var MUSHAF_PAGES = 604; // Madina mushaf

  function dateKey(d) {
    return d.getFullYear() + '-' +
      ('0' + (d.getMonth() + 1)).slice(-2) + '-' +
      ('0' + d.getDate()).slice(-2);
  }
  function parseKey(key) {
    var p = String(key || '').split('-').map(Number);
    return new Date(p[0] || 1970, (p[1] || 1) - 1, p[2] || 1);
  }
  function addDays(d, n) {
    var c = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    c.setDate(c.getDate() + n);
    return c;
  }
  function fmtDate(d) {
    try {
      return d.toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    } catch (e) { return dateKey(d); }
  }

  function loadPlan() {
    try {
      var raw = window.localStorage.getItem(PLAN_KEY);
      var plan = raw ? JSON.parse(raw) : null;
      if (plan && plan.type && plan.checks && typeof plan.checks === 'object') return plan;
    } catch (e) { /* storage unavailable / corrupt -> treat as no plan */ }
    return null;
  }
  function savePlan(plan) {
    try { window.localStorage.setItem(PLAN_KEY, JSON.stringify(plan)); } catch (e) { /* noop */ }
  }

  // Derived numbers for a plan. dailyPages is exact; display rounds it.
  function planMath(plan) {
    var totalPages, dailyPages, totalDays, goalLabel;
    if (plan.type === 'khatma') {
      totalPages = MUSHAF_PAGES;
      totalDays = plan.days;
      dailyPages = MUSHAF_PAGES / plan.days;
      goalLabel = 'ختمة في ' + fmt(plan.days) + ' يوم';
    } else {
      totalPages = plan.totalPages || MUSHAF_PAGES;
      dailyPages = plan.pagesPerWeek / 7;
      totalDays = Math.ceil((totalPages / plan.pagesPerWeek) * 7);
      goalLabel = 'حفظ ' + fmt(plan.pagesPerWeek) + ' صفحة أسبوعيًا' +
        (totalPages >= MUSHAF_PAGES ? ' (المصحف كاملًا)' : ' من هدف ' + fmt(totalPages) + ' صفحة');
    }
    var checkedDays = Object.keys(plan.checks).filter(function (k) { return plan.checks[k]; }).length;
    var donePages = Math.min(totalPages, checkedDays * dailyPages);
    var pct = totalPages ? Math.min(100, (donePages / totalPages) * 100) : 0;
    var remainingPages = Math.max(0, totalPages - donePages);
    var remainingDays = dailyPages > 0 ? Math.ceil(remainingPages / dailyPages) : 0;
    return {
      totalPages: totalPages, dailyPages: dailyPages, totalDays: totalDays,
      goalLabel: goalLabel, checkedDays: checkedDays, donePages: donePages,
      pct: pct, remainingPages: remainingPages, remainingDays: remainingDays,
      plannedEnd: addDays(parseKey(plan.startDate), totalDays - 1)
    };
  }

  function streakOf(plan) {
    var today = new Date();
    var cursor = plan.checks[dateKey(today)] ? today : addDays(today, -1);
    var streak = 0;
    while (plan.checks[dateKey(cursor)]) {
      streak++;
      cursor = addDays(cursor, -1);
    }
    return streak;
  }

  function plan(el) {
    if (!el) return;
    injectCss();

    var editing = false;

    function render() {
      var current = loadPlan();
      var showForm = !current || editing;
      var todayKey = dateKey(new Date());

      var html =
        '<div class="ra-wrap" dir="rtl" lang="ar"><div class="ra-card">' +
          '<h2 class="ra-title">🗓️ خطة الختمة والحفظ</h2>' +
          '<p class="ra-sub">اختر هدفك، وعلّم على ورد اليوم كل يوم. خطتك محفوظة على جهازك فقط.</p>';

      if (current && !editing) {
        var m = planMath(current);
        var doneToday = !!current.checks[todayKey];
        var dailyJuz = m.dailyPages / (MUSHAF_PAGES / 30);
        html +=
          '<div class="ra-warn" style="border-color:rgba(15,118,110,.5);background:rgba(15,118,110,.1)">' +
            '<strong>هدفك:</strong> ' + esc(m.goalLabel) +
            ' • بدأت: ' + esc(fmtDate(parseKey(current.startDate))) +
            ' • الانتهاء المخطط: ' + esc(fmtDate(m.plannedEnd)) + '</div>' +

          '<p style="font-size:1.1rem;margin:10px 0"><strong>ورد اليوم:</strong> حوالي ' +
            fmt(m.dailyPages, 1) + ' صفحة' +
            (current.type === 'khatma'
              ? ' (نحو ' + fmt(dailyJuz, dailyJuz < 1 ? 2 : 1) + ' جزء)'
              : ' (نحو ' + fmt(Math.round(m.dailyPages * 15)) + ' سطرًا من مصحف المدينة)') +
          '</p>' +

          '<div class="ra-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" ' +
            'aria-valuenow="' + Math.round(m.pct) + '" aria-label="نسبة إنجاز الخطة">' +
            '<div style="width:' + m.pct.toFixed(1) + '%"></div></div>' +
          '<p class="ra-note">أنجزت ' + fmt(m.pct, 1) + '٪ — حوالي ' + fmt(Math.floor(m.donePages)) +
            ' من ' + fmt(m.totalPages) + ' صفحة، والمتبقي حوالي ' + fmt(Math.ceil(m.remainingPages)) +
            ' صفحة (' + fmt(m.remainingDays) + ' يوم بالوتيرة الحالية).</p>' +

          '<div class="ra-grid">' +
            stat(fmt(streakOf(current)) + ' يوم', 'سلسلة أيام متتالية 🔥') +
            stat(fmt(m.checkedDays), 'يوم أنجزت فيه الورد') +
            stat(fmt(m.dailyPages, 1) + ' صفحة', 'الهدف اليومي') +
            stat(fmt(m.remainingDays) + ' يوم', 'المتبقي تقريبًا') +
          '</div>' +

          '<div class="ra-row">' +
            '<button type="button" class="ra-btn ra-big-check ' + (doneToday ? '' : 'ra-btn-primary') +
              '" id="ra-check-today" aria-pressed="' + doneToday + '">' +
              (doneToday ? '✅ أنجزت ورد اليوم — اضغط للتراجع' : '✔️ علّم أنك أنجزت ورد اليوم') +
            '</button>' +
          '</div>' +

          '<p class="ra-note">آخر ١٤ يومًا:</p><div class="ra-days">' +
            lastDaysHtml(current) +
          '</div>' +

          '<div class="ra-row">' +
            '<button type="button" class="ra-btn" id="ra-edit-plan">تغيير الهدف</button>' +
            '<button type="button" class="ra-btn" id="ra-reset-plan">حذف الخطة والتقدم</button>' +
          '</div>';
      }

      if (showForm) {
        html +=
          '<form id="ra-plan-form">' +
            '<div class="ra-row">' +
              '<label for="ra-goal">الهدف</label>' +
              '<select id="ra-goal">' +
                '<option value="khatma-30">ختمة في ٣٠ يومًا (جزء يوميًا تقريبًا)</option>' +
                '<option value="khatma-60">ختمة في ٦٠ يومًا (نصف جزء يوميًا تقريبًا)</option>' +
                '<option value="khatma-90">ختمة في ٩٠ يومًا (ثلث جزء يوميًا تقريبًا)</option>' +
                '<option value="hifz">حفظ: صفحات أسبوعيًا</option>' +
              '</select>' +
            '</div>' +
            '<div id="ra-hifz-fields" hidden>' +
              '<div class="ra-row">' +
                '<label for="ra-ppw">صفحات الحفظ أسبوعيًا</label>' +
                '<input type="number" id="ra-ppw" min="1" max="35" step="1" value="2" inputmode="numeric">' +
              '</div>' +
              '<div class="ra-row">' +
                '<label for="ra-hifz-total">هدف الحفظ الكلي</label>' +
                '<select id="ra-hifz-total">' +
                  '<option value="20">جزء واحد (٢٠ صفحة تقريبًا)</option>' +
                  '<option value="100">٥ أجزاء (١٠٠ صفحة تقريبًا)</option>' +
                  '<option value="302">نصف المصحف (٣٠٢ صفحة)</option>' +
                  '<option value="604" selected>المصحف كاملًا (٦٠٤ صفحات)</option>' +
                '</select>' +
              '</div>' +
            '</div>' +
            '<p class="ra-status" id="ra-plan-preview" aria-live="polite"></p>' +
            '<div class="ra-row">' +
              '<button type="submit" class="ra-btn ra-btn-primary">' +
                (current ? 'بدء خطة جديدة بهذا الهدف' : 'ابدأ الخطة من اليوم') + '</button>' +
              (current ? '<button type="button" class="ra-btn" id="ra-cancel-edit">إلغاء</button>' : '') +
            '</div>' +
            (current
              ? '<p class="ra-note">بدء خطة جديدة يصفّر علامات الأيام والسلسلة الحالية.</p>'
              : '') +
          '</form>';
      }

      html += '</div></div>';
      el.innerHTML = html;
      wire(current);
    }

    function stat(value, label) {
      return '<div class="ra-stat"><b>' + esc(value) + '</b><span>' + esc(label) + '</span></div>';
    }

    function lastDaysHtml(current) {
      var out = '';
      var today = new Date();
      for (var i = 13; i >= 0; i--) {
        var d = addDays(today, -i);
        var key = dateKey(d);
        var cls = 'ra-day' + (current.checks[key] ? ' ra-day-done' : '') +
          (i === 0 ? ' ra-day-today' : '');
        out += '<span class="' + cls + '" title="' + esc(fmtDate(d)) + '">' +
          fmt(d.getDate()) + '</span>';
      }
      return out;
    }

    function draftPlan() {
      var goal = el.querySelector('#ra-goal').value;
      if (goal.indexOf('khatma-') === 0) {
        return { type: 'khatma', days: Number(goal.split('-')[1]) };
      }
      var ppw = Math.min(35, Math.max(1,
        Math.round(Number(el.querySelector('#ra-ppw').value) || 1)));
      return {
        type: 'hifz', pagesPerWeek: ppw,
        totalPages: Number(el.querySelector('#ra-hifz-total').value) || MUSHAF_PAGES
      };
    }

    function updatePreview() {
      var preview = el.querySelector('#ra-plan-preview');
      if (!preview) return;
      var draft = draftPlan();
      draft.startDate = dateKey(new Date());
      draft.checks = {};
      var m = planMath(draft);
      preview.textContent = 'الهدف اليومي: حوالي ' + fmt(m.dailyPages, 1) +
        ' صفحة يوميًا • المدة الكلية: حوالي ' + fmt(m.totalDays) +
        ' يوم • الانتهاء المتوقع: ' + fmtDate(m.plannedEnd);
    }

    function wire(current) {
      var checkBtn = el.querySelector('#ra-check-today');
      if (checkBtn && current) {
        checkBtn.addEventListener('click', function () {
          var fresh = loadPlan() || current;
          var key = dateKey(new Date());
          if (fresh.checks[key]) delete fresh.checks[key];
          else fresh.checks[key] = true;
          savePlan(fresh);
          render();
        });
      }
      var editBtn = el.querySelector('#ra-edit-plan');
      if (editBtn) editBtn.addEventListener('click', function () { editing = true; render(); });

      var resetBtn = el.querySelector('#ra-reset-plan');
      if (resetBtn) resetBtn.addEventListener('click', function () {
        if (!window.confirm('حذف الخطة وكل التقدم المحفوظ على هذا الجهاز؟')) return;
        try { window.localStorage.removeItem(PLAN_KEY); } catch (e) { /* noop */ }
        editing = false;
        render();
      });

      var form = el.querySelector('#ra-plan-form');
      if (form) {
        var goalSel = el.querySelector('#ra-goal');
        var hifzFields = el.querySelector('#ra-hifz-fields');
        var syncHifz = function () {
          hifzFields.hidden = goalSel.value !== 'hifz';
          updatePreview();
        };
        goalSel.addEventListener('change', syncHifz);
        el.querySelector('#ra-ppw').addEventListener('input', updatePreview);
        el.querySelector('#ra-hifz-total').addEventListener('change', updatePreview);
        syncHifz();

        form.addEventListener('submit', function (ev) {
          ev.preventDefault();
          if (current && Object.keys(current.checks).length &&
              !window.confirm('بدء خطة جديدة سيصفّر تقدمك وسلسلتك الحالية. متابعة؟')) return;
          var next = draftPlan();
          next.startDate = dateKey(new Date());
          next.checks = {};
          next.createdAt = new Date().toISOString();
          savePlan(next);
          editing = false;
          render();
        });

        var cancelBtn = el.querySelector('#ra-cancel-edit');
        if (cancelBtn) cancelBtn.addEventListener('click', function () {
          editing = false; render();
        });
      }
    }

    render();
  }

  window.RoadmapA = { tilawa: tilawa, plan: plan };
})();
