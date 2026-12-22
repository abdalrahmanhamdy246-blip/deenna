/* roadmap-b.js — ديننا: الأذكار الصوتية + قصص الأنبياء والسيرة + بحث القرآن والتفسير
   ملف مستقل: بيحقن الـCSS بتاعه وبيعرّض window.RoadmapB = { adhkar, stories, search }
   كل دالة بتاخد عنصر DOM وترسم جواه. عربي RTL.

   بيانات البحث (اتفحصت من ملفات التطبيق الحالية في نفس المجلد):
   - qmeta.json : { meta:[{n,name,type,count} ×114], parts:[[1,3],[4,6],...,[73,114]], tparts:[[1,77],[78,114]] }
   - q1.json..q8.json : مصفوفة سور حسب parts، وكل سورة مصفوفة نصوص آيات (بالرسم العثماني والتشكيل)
   - t1.json : كائن { "رقم الآية العالمي": "نص التفسير الميسر" } لكنه فيه الآيات 1..7 بس (الفاتحة)
   - t2.json : نفس الشكل وفيه الآيات 5673..6236 (النبأ..الناس)
   يعني التفسير المتخزن محليًا مش كامل: آيات النص (8..5672) مالهاش تفسير في الملفات،
   فبنعرض مقتطف التفسير لما يكون موجود، وبنقول بصراحة لما يكون مش متخزن محليًا. */
(function () {
  'use strict';

  /* ---------- قاعدة المسارات: نفس مجلد ملف الـJS ده (عشان يشتغل من أي صفحة) ---------- */
  var BASE = '';
  try {
    var cs = document.currentScript;
    if (cs && cs.src) BASE = cs.src.replace(/[^/]*$/, '');
  } catch (e) { /* سيبها فاضية = نسبي للصفحة */ }

  /* ---------- أدوات صغيرة ---------- */
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function arNum(n) { return Number(n).toLocaleString('ar-EG'); }

  /* تطبيع عربي للبحث: شيل التشكيل وعلامات المصحف والتطويل، ووحّد صور الحروف.
     الألف الخنجرية (ٰ) ليها صورتين في الإملاء الحديث: «الرحمن» من غير ألف و«السماوات/القيامة» بألف،
     فبنفهرس الآية بالصورتين (حذفها / تحويلها لألف) والبحث يطابق أي واحدة. */
  function normalizeAr(s, daggerAsAlef) {
    return String(s || '')
      .replace(/\u0670/g, daggerAsAlef ? 'ا' : '')
      .replace(/[\u064B-\u065F\u0640\u06D6-\u06ED\u08D3-\u08FF]/g, '')
      .replace(/[ٱإأآ]/g, 'ا')
      .replace(/ؤ/g, 'و')
      .replace(/ئ/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي')
      .replace(/[^\u0621-\u064A0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /* ---------- CSS (يتحقن مرة واحدة) ---------- */
  var CSS = [
    '.rmb{direction:rtl;text-align:right;font-family:inherit;line-height:1.8;color:inherit}',
    '.rmb *{box-sizing:border-box}',
    '.rmb h2{margin:.2em 0 .1em;font-size:1.45em}',
    '.rmb .rmb-sub{opacity:.75;margin:0 0 14px;font-size:.95em}',
    '.rmb-card{border:1px solid rgba(201,162,39,.45);border-radius:16px;padding:16px;margin:12px 0;background:rgba(127,127,127,.07)}',
    '.rmb-btn{appearance:none;border:1px solid rgba(201,162,39,.7);background:rgba(201,162,39,.14);color:inherit;',
    'border-radius:12px;padding:10px 18px;font:inherit;font-weight:700;cursor:pointer;min-height:44px}',
    '.rmb-btn:hover{background:rgba(201,162,39,.26)}',
    '.rmb-btn:disabled{opacity:.45;cursor:default}',
    '.rmb-btn.rmb-main{background:#c9a227;color:#1c1602;border-color:#c9a227}',
    '.rmb-btn.rmb-ghost{background:transparent}',
    '.rmb-row{display:flex;gap:10px;flex-wrap:wrap;align-items:center}',
    '.rmb select,.rmb input[type="search"]{font:inherit;color:inherit;background:rgba(127,127,127,.10);',
    'border:1px solid rgba(127,127,127,.45);border-radius:12px;padding:9px 12px;min-height:44px}',
    '.rmb label{font-weight:700;font-size:.92em}',
    '.rmb-note{font-size:.88em;opacity:.78;margin-top:10px}',
    '.rmb-warn{border:1px dashed rgba(201,162,39,.8);border-radius:12px;padding:10px 14px;margin:12px 0;font-size:.93em}',
    /* الأذكار */
    '.rmb-dhikr{font-size:1.35em;line-height:2;text-align:center;margin:10px 0}',
    '.rmb-dhikr-src{text-align:center;opacity:.7;font-size:.88em}',
    '.rmb-count{display:block;margin:14px auto;width:150px;height:150px;border-radius:50%;cursor:pointer;',
    'border:3px solid #c9a227;background:rgba(201,162,39,.12);color:inherit;font:inherit}',
    '.rmb-count b{display:block;font-size:2.6em;line-height:1.15}',
    '.rmb-count span{font-size:.85em;opacity:.75}',
    '.rmb-count:active{background:rgba(201,162,39,.3)}',
    '.rmb-bar{height:8px;border-radius:99px;background:rgba(127,127,127,.25);overflow:hidden;margin:12px 0}',
    '.rmb-bar i{display:block;height:100%;background:#c9a227;transition:width .3s}',
    '.rmb-list{list-style:none;margin:0;padding:0}',
    '.rmb-list li{display:flex;justify-content:space-between;gap:10px;padding:9px 12px;border-radius:10px;cursor:pointer}',
    '.rmb-list li:hover{background:rgba(127,127,127,.10)}',
    '.rmb-list li.rmb-on{background:rgba(201,162,39,.18);font-weight:700}',
    '.rmb-list li.rmb-done{opacity:.55}',
    '.rmb-list .rmb-x{opacity:.7;font-size:.88em;white-space:nowrap}',
    /* القصص */
    '.rmb-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:12px}',
    '.rmb-story{border:1px solid rgba(201,162,39,.45);border-radius:16px;padding:16px;background:rgba(127,127,127,.07);',
    'cursor:pointer;text-align:right;font:inherit;color:inherit;width:100%}',
    '.rmb-story:hover{background:rgba(201,162,39,.12)}',
    '.rmb-story h3{margin:.15em 0;font-size:1.15em}',
    '.rmb-tag{display:inline-block;font-size:.8em;font-weight:700;border:1px solid rgba(201,162,39,.7);',
    'border-radius:99px;padding:1px 10px;color:#c9a227}',
    '.rmb-story p{margin:.4em 0;opacity:.85;font-size:.94em}',
    '.rmb-article p{margin:.7em 0;font-size:1.06em}',
    '.rmb-lesson{border-inline-start:4px solid #c9a227;padding:6px 14px;margin:16px 0;background:rgba(201,162,39,.10);border-radius:8px}',
    /* البحث */
    '.rmb-searchrow{display:flex;gap:10px;flex-wrap:wrap}',
    '.rmb-searchrow input{flex:1 1 220px;font-size:1.1em}',
    '.rmb-chip{border:1px solid rgba(127,127,127,.5);background:transparent;color:inherit;border-radius:99px;',
    'padding:4px 14px;font:inherit;cursor:pointer;min-height:36px}',
    '.rmb-chip:hover{border-color:#c9a227}',
    '.rmb-ayah{font-size:1.22em;line-height:2.05;margin:6px 0}',
    '.rmb-ayah mark{background:rgba(201,162,39,.45);color:inherit;border-radius:4px;padding:0 2px}',
    '.rmb-ref{font-weight:700;color:#c9a227;font-size:.95em}',
    '.rmb-tafsir{font-size:.95em;opacity:.88;border-top:1px dashed rgba(127,127,127,.4);padding-top:8px;margin-top:8px}',
    '.rmb-tafsir summary{cursor:pointer;font-weight:700}',
    '.rmb-status{margin:12px 0;min-height:1.6em}'
  ].join('\n');

  function injectCss() {
    if (document.getElementById('rmb-css')) return;
    var st = document.createElement('style');
    st.id = 'rmb-css';
    st.textContent = CSS;
    document.head.appendChild(st);
  }
  function mount(el) {
    injectCss();
    el.innerHTML = '';
    var root = document.createElement('div');
    root.className = 'rmb';
    root.setAttribute('dir', 'rtl');
    root.setAttribute('lang', 'ar');
    el.appendChild(root);
    return root;
  }

  /* ============================================================
     ١) الأذكار الصوتية: نطق عربي + تكرار تلقائي + عدّاد ينتقل لوحده
     ============================================================ */
  var MORNING = [
    { t: 'أصبحنا وأصبح الملك لله، والحمد لله، لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير، رب أسألك خير ما في هذا اليوم وخير ما بعده، وأعوذ بك من شر ما في هذا اليوم وشر ما بعده.',
      n: 1, src: 'من أذكار الصباح المأثورة' },
    { t: 'اللهم بك أصبحنا، وبك أمسينا، وبك نحيا، وبك نموت، وإليك النشور.',
      n: 1, src: 'من أذكار الصباح المأثورة' },
    { t: 'رضيت بالله ربا، وبالإسلام دينا، وبمحمد صلى الله عليه وسلم نبيا.',
      n: 3, src: 'من قالها ثلاثا حين يصبح كفاه الله ما أهمه' },
    { t: 'بسم الله الذي لا يضر مع اسمه شيء في الأرض ولا في السماء وهو السميع العليم.',
      n: 3, src: 'من قالها ثلاثا لم تضره فجأة بلاء' },
    { t: 'حسبي الله لا إله إلا هو، عليه توكلت وهو رب العرش العظيم.',
      n: 7, src: 'من قالها سبع مرات كفاه الله ما أهمه' },
    { t: 'اللهم إني أصبحت أشهدك، وأشهد حملة عرشك، وملائكتك، وجميع خلقك، أنك أنت الله لا إله إلا أنت وحدك لا شريك لك، وأن محمدا عبدك ورسولك.',
      n: 4, src: 'من قالها أربعا أعتق الله ربعه من النار' },
    { t: 'سيد الاستغفار: اللهم أنت ربي لا إله إلا أنت، خلقتني وأنا عبدك، وأنا على عهدك ووعدك ما استطعت، أعوذ بك من شر ما صنعت، أبوء لك بنعمتك علي، وأبوء بذنبي فاغفر لي، فإنه لا يغفر الذنوب إلا أنت.',
      n: 1, src: 'من قالها موقنا بها حين يصبح دخل الجنة إن مات من يومه' },
    { t: 'سبحان الله وبحمده.',
      n: 100, src: 'من قالها مائة مرة حطت خطاياه وإن كانت مثل زبد البحر' },
    { t: 'لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير.',
      n: 10, src: 'من قالها عشرا كانت له عدل أربع رقاب' },
    { t: 'اللهم إني أسألك علما نافعا، ورزقا طيبا، وعملا متقبلا.',
      n: 1, src: 'دعاء النبي صلى الله عليه وسلم بعد صلاة الفجر' }
  ];

  function adhkar(el) {
    var root = mount(el);
    var synth = ('speechSynthesis' in window) ? window.speechSynthesis : null;

    root.innerHTML =
      '<h2>الأذكار الصوتية — أذكار الصباح</h2>' +
      '<p class="rmb-sub">اضغط «تشغيل» وهيتقال الذكر بصوت الجهاز ويتكرر لوحده، والعدّاد يعدّ وينتقل للذكر اللي بعده تلقائيًا. تقدر كمان تدوس على العدّاد بإيدك.</p>' +
      (synth ? '' : '<div class="rmb-warn">المتصفح ده مش بيدعم النطق الصوتي، فالصوت مش هيشتغل — لكن العدّاد اليدوي شغال: دوس على الدايرة مع كل مرة.</div>') +
      '<div class="rmb-warn" data-rmb="novoice" hidden>ملقيناش صوت عربي على الجهاز، فالنطق ممكن يطلع بلكنة غريبة أو ميطلعش. العدّاد والانتقال التلقائي شغالين عادي، وتقدر تعدّ بإيدك من الدايرة.</div>' +
      '<div class="rmb-card">' +
        '<div class="rmb-row" style="justify-content:space-between">' +
          '<b data-rmb="pos"></b><span data-rmb="state" aria-live="polite"></span>' +
        '</div>' +
        '<p class="rmb-dhikr" data-rmb="text"></p>' +
        '<div class="rmb-dhikr-src" data-rmb="src"></div>' +
        '<button type="button" class="rmb-count" data-rmb="count" aria-label="عدّ مرة">' +
          '<b data-rmb="countn">٠</b><span data-rmb="countof"></span>' +
        '</button>' +
        '<div class="rmb-bar"><i data-rmb="bar" style="width:0%"></i></div>' +
        '<div class="rmb-row" style="justify-content:center">' +
          '<button type="button" class="rmb-btn rmb-main" data-rmb="play">▶ تشغيل</button>' +
          '<button type="button" class="rmb-btn" data-rmb="pause" disabled>⏸ إيقاف مؤقت</button>' +
          '<button type="button" class="rmb-btn rmb-ghost" data-rmb="stop" disabled>⏹ إيقاف</button>' +
        '</div>' +
        '<div class="rmb-row" style="justify-content:center;margin-top:12px">' +
          '<button type="button" class="rmb-btn rmb-ghost" data-rmb="prev">الذكر اللي قبله</button>' +
          '<button type="button" class="rmb-btn rmb-ghost" data-rmb="next">الذكر اللي بعده</button>' +
        '</div>' +
        '<div class="rmb-row" style="justify-content:center;margin-top:14px">' +
          '<label>عدد التكرار <select data-rmb="repeat">' +
            '<option value="auto" selected>حسب كل ذكر (المأثور)</option>' +
            '<option value="1">مرة واحدة</option><option value="3">٣ مرات</option>' +
            '<option value="7">٧ مرات</option><option value="10">١٠ مرات</option>' +
            '<option value="33">٣٣ مرة</option><option value="100">١٠٠ مرة</option>' +
          '</select></label>' +
          '<label>سرعة النطق <select data-rmb="rate">' +
            '<option value="0.75">هادية</option>' +
            '<option value="0.9" selected>عادية</option>' +
            '<option value="1.1">سريعة</option>' +
          '</select></label>' +
        '</div>' +
      '</div>' +
      '<div class="rmb-card"><b>أذكار الصباح في الجلسة دي</b>' +
        '<ul class="rmb-list" data-rmb="list"></ul>' +
        '<p class="rmb-note">دي مختارات من أذكار الصباح المأثورة للتجربة الصوتية، مش القائمة الكاملة — القائمة الكاملة موجودة في قسم الأذكار في التطبيق. الصوت من محرك نطق الجهاز، مش تسجيل قارئ.</p>' +
      '</div>';

    function q(name) { return root.querySelector('[data-rmb="' + name + '"]'); }
    var ui = {
      pos: q('pos'), state: q('state'), text: q('text'), src: q('src'),
      count: q('count'), countn: q('countn'), countof: q('countof'), bar: q('bar'),
      play: q('play'), pause: q('pause'), stop: q('stop'),
      prev: q('prev'), next: q('next'), repeat: q('repeat'), rate: q('rate'),
      list: q('list'), novoice: q('novoice')
    };

    var st = { i: 0, count: 0, playing: false, paused: false, finished: false, gen: 0, timer: null, watch: null };

    function target() {
      var v = ui.repeat.value;
      return v === 'auto' ? MORNING[st.i].n : Math.max(1, parseInt(v, 10) || 1);
    }
    function arabicVoice() {
      if (!synth) return null;
      var vs = synth.getVoices() || [];
      var ar = vs.filter(function (v) { return /^ar([-_]|$)/i.test(v.lang || ''); });
      if (!ar.length) return null;
      return ar.filter(function (v) { return /ar[-_](EG|SA)/i.test(v.lang); })[0] || ar[0];
    }
    function checkVoice() {
      if (!synth) return;
      var vs = synth.getVoices() || [];
      if (vs.length) ui.novoice.hidden = !!arabicVoice();
    }
    if (synth) {
      checkVoice();
      if (synth.addEventListener) synth.addEventListener('voiceschanged', checkVoice);
      else synth.onvoiceschanged = checkVoice;
    }

    function renderList() {
      ui.list.innerHTML = MORNING.map(function (d, idx) {
        var cls = idx === st.i && !st.finished ? 'rmb-on' : (idx < st.i || st.finished ? 'rmb-done' : '');
        var short = d.t.length > 64 ? d.t.slice(0, 64) + '…' : d.t;
        return '<li class="' + cls + '" data-i="' + idx + '"><span>' + esc(short) + '</span>' +
               '<span class="rmb-x">× ' + arNum(d.n) + '</span></li>';
      }).join('');
      Array.prototype.forEach.call(ui.list.children, function (li) {
        li.addEventListener('click', function () { jumpTo(parseInt(li.getAttribute('data-i'), 10)); });
      });
    }
    function render() {
      var d = MORNING[st.i], tg = target();
      ui.pos.textContent = st.finished ? 'خلصت أذكار الصباح ✓' :
        'الذكر ' + arNum(st.i + 1) + ' من ' + arNum(MORNING.length);
      ui.text.textContent = st.finished ? 'تقبل الله منك، وبارك لك في يومك.' : d.t;
      ui.src.textContent = st.finished ? '' : d.src;
      ui.countn.textContent = arNum(st.count);
      ui.countof.textContent = st.finished ? 'تم بحمد الله' : 'من ' + arNum(tg) + ' — دوس للعدّ';
      var totalDone = 0, totalAll = 0;
      MORNING.forEach(function (x, idx) {
        var t = ui.repeat.value === 'auto' ? x.n : tg;
        totalAll += t;
        totalDone += st.finished ? t : (idx < st.i ? t : (idx === st.i ? Math.min(st.count, t) : 0));
      });
      ui.bar.style.width = (totalAll ? Math.round(totalDone * 100 / totalAll) : 0) + '%';
      ui.state.textContent = st.finished ? '' :
        (st.playing ? (st.paused ? 'واقف مؤقتًا' : 'بيتقال دلوقتي…') : '');
      ui.play.textContent = st.finished ? '↻ من الأول' : (st.paused ? '▶ كمّل' : (st.playing ? '▶ شغال' : '▶ تشغيل'));
      ui.play.disabled = st.playing && !st.paused;
      ui.pause.disabled = !st.playing;
      ui.pause.textContent = st.paused ? '▶ استئناف' : '⏸ إيقاف مؤقت';
      ui.stop.disabled = !st.playing && st.count === 0 && st.i === 0;
      ui.prev.disabled = st.i === 0 && !st.finished;
      ui.next.disabled = st.finished || st.i >= MORNING.length - 1;
      renderList();
    }

    function clearTimer() { if (st.timer) { clearTimeout(st.timer); st.timer = null; } }
    function cancelSpeech() {
      st.gen++;
      clearTimer();
      if (synth) { try { synth.cancel(); } catch (e) {} }
    }
    function stopWatch() { if (st.watch) { clearInterval(st.watch); st.watch = null; } }
    function startWatch() {
      stopWatch();
      /* لو الشاشة اتقفلت/اتبدلت والعنصر خرج من الصفحة، وقّف الصوت */
      st.watch = setInterval(function () {
        if (!document.contains(root)) { halt(false); stopWatch(); }
      }, 1000);
    }

    function speakOnce() {
      if (!st.playing || st.paused || st.finished) return;
      if (!synth) { /* من غير نطق: مفيش تقدم تلقائي، العدّ يدوي */ return; }
      var gen = ++st.gen;
      var u = new SpeechSynthesisUtterance(MORNING[st.i].t);
      u.lang = 'ar-SA';
      var v = arabicVoice();
      if (v) { u.voice = v; u.lang = v.lang; }
      u.rate = parseFloat(ui.rate.value) || 0.9;
      u.onend = function () { if (gen === st.gen) advance(true); };
      u.onerror = function (ev) {
        if (gen !== st.gen) return;
        if (ev && (ev.error === 'canceled' || ev.error === 'interrupted')) return;
        /* خطأ نطق حقيقي: وقّف بدل ما نلف في حلقة، وسيب العدّ اليدوي */
        halt(false);
        ui.state.textContent = 'النطق وقف بسبب مشكلة في صوت الجهاز — تقدر تعدّ بإيدك أو تجرب التشغيل تاني.';
      };
      try { synth.speak(u); } catch (e) { halt(false); }
    }

    /* مرة واحدة خلصت (صوت أو دوسة): عدّ، وكرر أو انتقل للي بعده */
    function advance(fromSpeech) {
      if (st.finished) return;
      st.count++;
      if (st.count >= target()) {
        if (st.i >= MORNING.length - 1) {
          st.finished = true; st.playing = false; st.paused = false;
          cancelSpeech(); stopWatch(); render();
          return;
        }
        st.i++; st.count = 0;
      }
      render();
      if (st.playing && !st.paused) {
        clearTimer();
        st.timer = setTimeout(speakOnce, fromSpeech ? 450 : 250);
      }
    }

    function play() {
      if (st.finished) { st.i = 0; st.count = 0; st.finished = false; }
      if (st.paused && synth) {
        st.paused = false;
        try { synth.resume(); } catch (e) {}
        /* لو الاستئناف ما كمّلش النطق (بعض المتصفحات)، ابدأ المرة الحالية من أولها */
        clearTimer();
        st.timer = setTimeout(function () {
          if (st.playing && !st.paused && synth && !synth.speaking && !synth.pending) speakOnce();
        }, 600);
        render(); return;
      }
      st.playing = true; st.paused = false;
      startWatch(); render(); speakOnce();
      if (!synth) ui.state.textContent = 'مفيش نطق على الجهاز — دوس على العدّاد مع كل مرة وهيتنقل لوحده.';
    }
    function pauseToggle() {
      if (!st.playing) return;
      if (st.paused) { play(); return; }
      st.paused = true;
      clearTimer();
      if (synth) { try { synth.pause(); } catch (e) {} }
      render();
    }
    function halt(reset) {
      st.playing = false; st.paused = false;
      cancelSpeech(); stopWatch();
      if (reset) { st.i = 0; st.count = 0; st.finished = false; }
      render();
    }
    function jumpTo(idx) {
      if (idx < 0 || idx >= MORNING.length) return;
      var wasPlaying = st.playing && !st.paused;
      cancelSpeech();
      st.i = idx; st.count = 0; st.finished = false; st.paused = false;
      if (!wasPlaying) st.playing = false;
      render();
      if (wasPlaying) speakOnce();
    }

    ui.play.addEventListener('click', play);
    ui.pause.addEventListener('click', pauseToggle);
    ui.stop.addEventListener('click', function () { halt(true); });
    ui.prev.addEventListener('click', function () { jumpTo(st.finished ? MORNING.length - 1 : st.i - 1); });
    ui.next.addEventListener('click', function () { jumpTo(st.i + 1); });
    ui.count.addEventListener('click', function () {
      if (st.finished) return;
      cancelSpeech();               /* اقطع النطق الحالي عشان العدّ اليدوي ما يتلخبطش معاه */
      advance(false);
    });
    ui.repeat.addEventListener('change', function () {
      if (st.count > target()) st.count = target();
      render();
    });
    render();
  }

  /* ============================================================
     ٢) قصص الأنبياء والسيرة: ملخصات أصلية قصيرة بمصادرها
     ============================================================ */
  var STORIES = [
    {
      id: 'nuh', tag: 'قصص الأنبياء', title: 'نوح عليه السلام والسفينة', mins: 3,
      excerpt: 'قرون من الدعوة بصبر، وسفينة بتتبني في مكان ما فيهوش بحر، ونجاة للمؤمنين.',
      body: [
        'دعا نوح عليه السلام قومه إلى عبادة الله وحده زمنًا طويلًا جدًا، فما آمن معه إلا قليل، وبقي أكثر قومه على عنادهم يسخرون منه ويؤذونه. ومع طول السنين ما ترك الدعوة، دعاهم ليلًا ونهارًا، سرًا وجهرًا، وبكل أسلوب يقدر عليه.',
        'ثم أوحى الله إليه أن يصنع سفينة، فبدأ يبنيها وقومه يمرون عليه ويستهزئون: سفينة في البر؟ لكنه كان يعرف أن أمر الله آتٍ لا محالة، فأتمّ عمله بثقة ويقين.',
        'وجاء الطوفان فغمر الماء الأرض، وحملت السفينة نوحًا ومن آمن معه ومن كل زوجين اثنين، ونجا المؤمنون وغرق المعاندون. ثم استقرت السفينة على الجودي، وبدأت الحياة من جديد بأهل الإيمان.'
      ],
      lesson: 'الصبر على الحق ولو طال الطريق، وأن السخرية من الناس لا تعني أنك على باطل.',
      source: 'ملخص أصلي من قصة نوح في القرآن: سورة هود (الآيات ٢٥–٤٨)، وسورة نوح، وسورة المؤمنون (٢٣–٣٠).'
    },
    {
      id: 'ibrahim', tag: 'قصص الأنبياء', title: 'إبراهيم عليه السلام وبناء الكعبة', mins: 3,
      excerpt: 'من تحطيم الأصنام والنار التي صارت بردًا وسلامًا، إلى رفع قواعد البيت الحرام مع ابنه إسماعيل.',
      body: [
        'نشأ إبراهيم عليه السلام في قوم يعبدون الأصنام، فدعاهم إلى عبادة الله وحده، وحاجّهم بالعقل والمنطق، حتى كسّر أصنامهم ليُريهم أنها لا تنفع ولا تضر. فغضبوا وألقوه في نار عظيمة، فجعلها الله عليه بردًا وسلامًا ونجّاه.',
        'وهاجر إبراهيم بدينه، وابتلاه الله بابتلاءات عظيمة فصبر وصدّق، حتى صار إمامًا للناس وقدوة في التوحيد والتسليم لأمر الله.',
        'ثم أمره الله أن يرفع قواعد الكعبة في مكة مع ابنه إسماعيل عليهما السلام، فبنيا البيت وهما يدعوان: ربنا تقبل منا إنك أنت السميع العليم. ومن يومها والكعبة قبلة للمسلمين ومهوى أفئدتهم.'
      ],
      lesson: 'التوحيد والتسليم لله، وأن العمل الصالح يُختم دائمًا بسؤال الله القبول.',
      source: 'ملخص أصلي من القرآن: سورة الأنبياء (٥١–٧٠)، وسورة البقرة (١٢٤–١٢٩)، وسورة الصافات (٩٩–١١١).'
    },
    {
      id: 'yusuf', tag: 'قصص الأنبياء', title: 'يوسف عليه السلام: من الجُبّ إلى العرش', mins: 4,
      excerpt: 'حلم صغير، وغيرة إخوة، وسجن ظلم، ثم عفو عظيم وتمكين في الأرض.',
      body: [
        'رأى يوسف وهو صغير حلمًا عجيبًا: أحد عشر كوكبًا والشمس والقمر ساجدين له. فحسده إخوته وألقوه في بئر عميقة، ثم بيع عبدًا في مصر، وهناك تعرّض لفتنة عظيمة فاختار السجن على معصية الله.',
        'وفي السجن لم ينسَ دعوته، ففسّر أحلام السجناء ودعاهم إلى التوحيد. ثم فسّر حلم الملك الذي عجز عنه الجميع، فخرج مبرّأً من التهمة، وتولّى خزائن مصر بحكمة وأمانة.',
        'وجاءه إخوته بعد سنين يطلبون الطعام وهم لا يعرفونه، فعفا عنهم وقال: لا تثريب عليكم اليوم، وجمع الله شمله بأبيه يعقوب عليه السلام، وتحقّق الحلم القديم.'
      ],
      lesson: 'حسن الظن بالله والصبر على الظلم، وأن العفو عند القدرة من أعظم الأخلاق.',
      source: 'ملخص أصلي من سورة يوسف كاملة، وهي السورة التي سماها الله أحسن القصص.'
    },
    {
      id: 'musa', tag: 'قصص الأنبياء', title: 'موسى عليه السلام وفرعون', mins: 4,
      excerpt: 'طفل في تابوت على النيل، يكبر ليقف أمام أطغى ملوك الأرض، وينشق البحر للمؤمنين.',
      body: [
        'وُلد موسى عليه السلام في زمن كان فرعون يقتل فيه أبناء بني إسرائيل، فألهم الله أمه أن تضعه في تابوت وتلقيه في النيل، فالتقطه آل فرعون وتربّى في قصره نفسه، تحت عين الله ورعايته.',
        'وكبر موسى وكلّمه الله عند الطور وأرسله إلى فرعون بالآيات، فتكبّر فرعون وادّعى الربوبية، وجمع السحرة ليواجهوا موسى، فآمن السحرة أنفسهم لما رأوا الحق.',
        'ثم خرج موسى ببني إسرائيل ليلًا، فلحقهم فرعون وجنوده حتى صار البحر أمامهم والعدو خلفهم، فأوحى الله إلى موسى أن يضرب البحر بعصاه فانشقّ طريقًا يبسًا، ونجا المؤمنون وغرق فرعون وجنوده.'
      ],
      lesson: 'أن تدبير الله فوق كل تدبير، وأن النصر يأتي مع الثقة بالله ولو انقطعت الأسباب.',
      source: 'ملخص أصلي من القرآن: سورة القصص (١–٤٢)، وسورة طه (٩–٧٩)، وسورة الشعراء (١٠–٦٨).'
    },
    {
      id: 'maryam', tag: 'قصص الأنبياء', title: 'مريم وعيسى عليهما السلام', mins: 3,
      excerpt: 'عبادة خالصة في المحراب، وبشارة عظيمة، ومعجزة طفل يتكلم في المهد.',
      body: [
        'كانت مريم عليها السلام عابدة قانتة، تربّت في كفالة زكريا عليه السلام، وكلما دخل عليها المحراب وجد عندها رزقًا من عند الله. فاصطفاها الله وطهّرها وفضّلها على نساء العالمين.',
        'وجاءتها الملائكة بالبشارة: أنها ستلد كلمة من الله اسمه المسيح عيسى ابن مريم، وجيهًا في الدنيا والآخرة ومن المقربين. فتعجّبت كيف يكون لها ولد ولم يمسسها بشر، فقيل لها: كذلك الله يخلق ما يشاء.',
        'وحملت مريم بعيسى واعتزلت قومها، ثم عادت به تحمله فاتهموها، فأشارت إليه، فتكلّم الطفل في المهد معلنًا أنه عبد الله آتاه الكتاب وجعله نبيًا، فبرّأ الله أمه وكانت آية للناس ورحمة.'
      ],
      lesson: 'العفاف والعبادة والثقة بالله وقت الاتهام، وأن الله يدافع عن أوليائه.',
      source: 'ملخص أصلي من القرآن: سورة آل عمران (٣٥–٤٧)، وسورة مريم (١٦–٣٤).'
    },
    {
      id: 'hijra', tag: 'السيرة النبوية', title: 'الهجرة النبوية إلى المدينة', mins: 4,
      excerpt: 'خروج في الليل، وغار ثور، وسراقة في الطريق، ووصول غيّر وجه التاريخ.',
      body: [
        'اشتد أذى قريش للنبي صلى الله عليه وسلم وأصحابه في مكة، فأذن الله لهم بالهجرة إلى المدينة المنورة، حيث بايعه أهلها على النصرة. وخرج النبي صلى الله عليه وسلم ليلًا مع أبي بكر رضي الله عنه، وترك عليًا رضي الله عنه في فراشه ليردّ الأمانات إلى أهلها.',
        'ولحق بهما المطاردون حتى وصلوا إلى غار ثور، فخاف أبو بكر على النبي صلى الله عليه وسلم، فقال له مطمئنًا: لا تحزن إن الله معنا. ثم تابعا الطريق، ولحقهما سراقة بن مالك طمعًا في الجائزة، فعجز عنهما ورجع.',
        'ووصل النبي صلى الله عليه وسلم إلى قباء ثم إلى المدينة، فاستقبله أهلها بالفرح، وبنى المسجد النبوي، وآخى بين المهاجرين والأنصار، وبدأت مرحلة جديدة لبناء مجتمع الإسلام.'
      ],
      lesson: 'الأخذ بالأسباب مع التوكل الكامل على الله، وأن معية الله أعظم أمان.',
      source: 'ملخص أصلي من السيرة النبوية، ومن القرآن: سورة التوبة (٤٠)، وسورة الأنفال (٣٠). للتفصيل يُرجع لكتب السيرة المعتمدة مثل سيرة ابن هشام والرحيق المختوم.'
    }
  ];

  function stories(el) {
    var root = mount(el);

    function listView() {
      root.innerHTML =
        '<h2>قصص الأنبياء والسيرة</h2>' +
        '<p class="rmb-sub">قصص قصيرة مكتوبة بأسلوب مبسّط، وكل قصة تحتها مصدرها من القرآن أو السيرة عشان ترجع للأصل.</p>' +
        '<div class="rmb-grid">' +
        STORIES.map(function (s, i) {
          return '<button type="button" class="rmb-story" data-i="' + i + '">' +
            '<span class="rmb-tag">' + esc(s.tag) + '</span>' +
            '<h3>' + esc(s.title) + '</h3>' +
            '<p>' + esc(s.excerpt) + '</p>' +
            '<p>⏱ قراءة ' + arNum(s.mins) + ' دقائق تقريبًا</p>' +
          '</button>';
        }).join('') +
        '</div>' +
        '<p class="rmb-note">الملخصات دي للتقريب والتشويق، ومش بديل عن قراءة القصة في القرآن أو كتب السيرة المعتمدة.</p>';
      Array.prototype.forEach.call(root.querySelectorAll('.rmb-story'), function (b) {
        b.addEventListener('click', function () { readView(parseInt(b.getAttribute('data-i'), 10)); });
      });
    }

    function readView(i) {
      var s = STORIES[i];
      if (!s) return listView();
      root.innerHTML =
        '<button type="button" class="rmb-btn rmb-ghost" data-rmb="back">› كل القصص</button>' +
        '<article class="rmb-article rmb-card">' +
          '<span class="rmb-tag">' + esc(s.tag) + '</span>' +
          '<h2>' + esc(s.title) + '</h2>' +
          '<p class="rmb-sub">⏱ قراءة ' + arNum(s.mins) + ' دقائق تقريبًا</p>' +
          s.body.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') +
          '<div class="rmb-lesson"><b>العبرة:</b> ' + esc(s.lesson) + '</div>' +
          '<p class="rmb-note"><b>المصدر:</b> ' + esc(s.source) + '</p>' +
        '</article>' +
        '<div class="rmb-row" style="justify-content:space-between">' +
          '<button type="button" class="rmb-btn" data-rmb="prev" ' + (i === 0 ? 'disabled' : '') + '>القصة اللي قبلها</button>' +
          '<button type="button" class="rmb-btn" data-rmb="next" ' + (i >= STORIES.length - 1 ? 'disabled' : '') + '>القصة اللي بعدها</button>' +
        '</div>';
      root.querySelector('[data-rmb="back"]').addEventListener('click', listView);
      root.querySelector('[data-rmb="prev"]').addEventListener('click', function () { readView(i - 1); });
      root.querySelector('[data-rmb="next"]').addEventListener('click', function () { readView(i + 1); });
      try { root.scrollIntoView({ block: 'start' }); } catch (e) {}
    }

    listView();
  }

  /* ============================================================
     ٣) بحث القرآن والتفسير: من ملفات التطبيق نفسها (q1..q8 + qmeta + t1/t2)
     ============================================================ */
  var quranCache = null;   /* Promise<index> بعد أول تحميل ناجح */

  function fetchJson(name) {
    return fetch(BASE + name + '.json').then(function (r) {
      if (!r.ok) throw new Error(name + '.json: HTTP ' + r.status);
      return r.json();
    });
  }

  function loadQuran(onProgress) {
    if (quranCache) return quranCache;
    var done = 0, total = 11; /* qmeta + q1..q8 + t1 + t2 */
    function tick() { done++; if (onProgress) onProgress(done, total); }
    function grab(name, required) {
      return fetchJson(name).then(function (j) { tick(); return j; }, function (e) {
        tick();
        if (required) throw e;
        return null; /* التفسير اختياري: غيابه مش بيوقف البحث */
      });
    }
    var jobs = [grab('qmeta', true)];
    for (var p = 1; p <= 8; p++) jobs.push(grab('q' + p, true));
    jobs.push(grab('t1', false));
    jobs.push(grab('t2', false));

    quranCache = Promise.all(jobs).then(function (res) {
      var qmeta = res[0], parts = res.slice(1, 9);
      if (!qmeta || !Array.isArray(qmeta.meta) || !Array.isArray(qmeta.parts)) {
        throw new Error('بنية qmeta.json مش زي المتوقع');
      }
      var tafsir = {};
      [res[9], res[10]].forEach(function (t) {
        if (t && typeof t === 'object') {
          Object.keys(t).forEach(function (k) { if (typeof t[k] === 'string') tafsir[k] = t[k]; });
        }
      });
      /* فهرس مسطّح: كل آية برقم سورة ورقم آية ورقم عالمي ونص مطبّع للبحث */
      var ayahs = [], offset = 0;
      qmeta.meta.forEach(function (m) { m._offset = offset; offset += m.count; });
      qmeta.parts.forEach(function (range, pi) {
        var surahs = parts[pi];
        if (!Array.isArray(surahs)) throw new Error('بنية q' + (pi + 1) + '.json مش زي المتوقع');
        surahs.forEach(function (verses, si) {
          var sid = range[0] + si;
          var meta = qmeta.meta[sid - 1];
          if (!meta || !Array.isArray(verses)) return;
          verses.forEach(function (text, vi) {
            ayahs.push({
              sid: sid, name: meta.name, ayah: vi + 1,
              global: meta._offset + vi + 1,
              text: String(text), norm: normalizeAr(text), norm2: normalizeAr(text, true)
            });
          });
        });
      });
      if (ayahs.length < 6000) throw new Error('بيانات القرآن ناقصة (' + ayahs.length + ' آية بس)');
      return { ayahs: ayahs, tafsir: tafsir, tafsirCount: Object.keys(tafsir).length };
    });
    /* لو التحميل فشل، اسمح بإعادة المحاولة بدل ما نكاش الفشل */
    quranCache.catch(function () { quranCache = null; });
    return quranCache;
  }

  function highlight(text, tokens) {
    return text.split(/\s+/).map(function (w) {
      var nw = normalizeAr(w), nw2 = normalizeAr(w, true);
      var hit = tokens.some(function (t) {
        return (nw && nw.indexOf(t) !== -1) || (nw2 && nw2.indexOf(t) !== -1);
      });
      return hit ? '<mark>' + esc(w) + '</mark>' : esc(w);
    }).join(' ');
  }

  function search(el) {
    var root = mount(el);
    root.innerHTML =
      '<h2>بحث القرآن والتفسير</h2>' +
      '<p class="rmb-sub">اكتب كلمة أو أكتر (من غير تشكيل عادي) وهنبحث في نص المصحف كله من ملفات التطبيق، ونعرض التفسير الميسر لما يكون متخزن على الجهاز.</p>' +
      '<form class="rmb-searchrow" data-rmb="form">' +
        '<input type="search" data-rmb="input" placeholder="مثال: الصبر، نور السماوات، الرحمن" aria-label="كلمة البحث" autocomplete="off">' +
        '<button type="submit" class="rmb-btn rmb-main" data-rmb="go">ابحث</button>' +
      '</form>' +
      '<div class="rmb-row" style="margin-top:10px"><span>جرّب:</span>' +
        ['الرحمن', 'الصبر', 'نور', 'الجنة', 'يوم القيامة'].map(function (w) {
          return '<button type="button" class="rmb-chip" data-w="' + esc(w) + '">' + esc(w) + '</button>';
        }).join('') +
      '</div>' +
      '<div class="rmb-status" data-rmb="status" aria-live="polite"></div>' +
      '<div data-rmb="results"></div>' +
      '<p class="rmb-note">البحث بيتم محليًا في ملفات المصحف بتاعة التطبيق (q1–q8) بعد تحميلها مرة واحدة. ' +
      'التفسير الميسر المتخزن محليًا حاليًا بيغطي الفاتحة وسور النبأ لحد الناس بس، فآيات كتير هتظهر من غير تفسير لحد ما ملفات التفسير تكمل — وهنقول ده صراحة تحت كل نتيجة.</p>';

    var form = root.querySelector('[data-rmb="form"]');
    var input = root.querySelector('[data-rmb="input"]');
    var goBtn = root.querySelector('[data-rmb="go"]');
    var status = root.querySelector('[data-rmb="status"]');
    var results = root.querySelector('[data-rmb="results"]');
    var busy = false;

    function run(raw) {
      var query = normalizeAr(raw);
      var tokens = query.split(' ').filter(Boolean);
      results.innerHTML = '';
      if (!tokens.length || query.replace(/\s/g, '').length < 2) {
        status.textContent = 'اكتب كلمة من حرفين على الأقل عشان نبحث.';
        return;
      }
      if (busy) return;
      busy = true; goBtn.disabled = true;
      status.textContent = 'بنحمّل ملفات المصحف…';
      loadQuran(function (d, t) {
        status.textContent = 'بنحمّل ملفات المصحف… (' + arNum(d) + ' من ' + arNum(t) + ')';
      }).then(function (idx) {
        var hits = idx.ayahs.filter(function (a) {
          return tokens.every(function (t) {
            return a.norm.indexOf(t) !== -1 || a.norm2.indexOf(t) !== -1;
          });
        });
        var CAP = 100;
        status.textContent = hits.length
          ? 'لقينا ' + arNum(hits.length) + ' آية فيها «' + raw.trim() + '»' +
            (hits.length > CAP ? ' — بنعرض أول ' + arNum(CAP) + ' بس، ضيّق البحث بكلمة تانية.' : '.')
          : 'مفيش آية فيها «' + raw.trim() + '» بالنص ده. جرّب كلمة أقصر أو صيغة تانية (البحث بيطابق حروف الكلمة نفسها).';
        results.innerHTML = hits.slice(0, CAP).map(function (a) {
          var t = idx.tafsir[String(a.global)];
          var tHtml;
          if (t) {
            var clean = t.replace(/\s*[-–—]\s*$/, '').trim();
            var snippet = clean.length > 240 ? clean.slice(0, 240).trim() + '…' : clean;
            tHtml = '<div class="rmb-tafsir"><b>التفسير الميسر:</b> ' + esc(snippet) +
              (clean.length > 240
                ? '<details><summary>التفسير كامل</summary><p>' + esc(clean) + '</p></details>' : '') +
              '</div>';
          } else {
            tHtml = '<div class="rmb-tafsir">التفسير الميسر للآية دي مش متخزن محليًا في ملفات التطبيق الحالية.</div>';
          }
          return '<div class="rmb-card">' +
            '<div class="rmb-ref">سورة ' + esc(a.name) + ' — الآية ' + arNum(a.ayah) + '</div>' +
            '<p class="rmb-ayah">' + highlight(a.text, tokens) + ' ﴿' + arNum(a.ayah) + '﴾</p>' +
            tHtml + '</div>';
        }).join('');
      }).catch(function (err) {
        status.innerHTML = '';
        results.innerHTML =
          '<div class="rmb-warn"><b>معرفناش نحمّل ملفات المصحف.</b><br>' +
          'البحث محتاج ملفات q1.json لحد q8.json وqmeta.json تكون جنب التطبيق ويتفتح من رابط أو سيرفر محلي — ' +
          'فتح الصفحة من ملف مباشرة (file://) بيمنع المتصفح يقرأ الملفات دي.' +
          '<br><small>' + esc(err && err.message ? err.message : err) + '</small>' +
          '<br><button type="button" class="rmb-btn" data-rmb="retry" style="margin-top:10px">حاول تاني</button></div>';
        var retry = results.querySelector('[data-rmb="retry"]');
        if (retry) retry.addEventListener('click', function () { run(input.value); });
      }).then(function () {
        busy = false; goBtn.disabled = false;
      });
    }

    form.addEventListener('submit', function (ev) { ev.preventDefault(); run(input.value); });
    Array.prototype.forEach.call(root.querySelectorAll('.rmb-chip'), function (c) {
      c.addEventListener('click', function () {
        input.value = c.getAttribute('data-w');
        run(input.value);
      });
    });
  }

  window.RoadmapB = { adhkar: adhkar, stories: stories, search: search };
})();
