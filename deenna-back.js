/* ديننا v222: منطق رجوع واحد ثابت — زر التطبيق وزر/إيماءة نظام أندرويد
   نفس السلوك بالضبط، وكل شاشة ترجع لأصلها الطبيعي المتوقع:
   - بنتتبع مسار التنقل الفعلي (منين جيت) في مكدّس، فالرجوع يرجّعك
     للشاشة اللي كنت فيها فعلًا (مفكرتي ← ورد البقرة يرجع لمفكرتي،
     والإعدادات من القرآن ترجع للقرآن).
   - لو مفيش مسار (رابط مباشر/تحديث صفحة): الأصل الطبيعي من الخريطة
     (سورة/مصحف ← قائمة القرآن، فرعي ← قسمه، قسم رئيسي ← الرئيسية).
   - التبديل بين التابات الرئيسية بيصفّر المكدّس، فالرجوع من أي تاب
     رئيسي يروح للرئيسية مش لتاب تاني.
   - التنقل جوه نفس الشاشة (صفحة مصحف تانية، سورة تانية) ما بيتراكمش.
   - الرئيسية: تأكيد خروج.
   زر النظام: الغلاف الأصلي بيعمل web.goBack() على تاريخ الـWebView،
   فبنحط «حارس» في التاريخ ونمسك popstate ونفرض نفس وجهة زر التطبيق،
   فمفيش قفز لشاشة قديمة أو غريبة. */
(function () {
  "use strict";
  var MAIN = { home: 1, quran: 1, adhkar: 1, prayer: 1, more: 1 };
  var PARENT = {
    mushaf: "quran", mushafs: "quran", "mushaf-page": "mushafs", radio: "quran",
    surahs: "quran", search: "quran", goto: "quran", "tafsir-search": "quran",
    tilawa: "quran", hifz: "quran", hifz2: "quran", "khatma-plan": "quran",
    baqara: "quran", "quran-scroll": "quran",
    tasbih: "adhkar",
    qibla: "prayer", fasting: "prayer", ramadan: "prayer", "ramadan-calendar": "prayer",
    notebook: "more", qada: "more", favorites: "more", money: "more",
    settings: "more", notifications: "more", sources: "more", privacy: "more",
    report: "more", daily: "more", track: "more", muhasaba: "more",
    habits: "more", stats: "more", wird: "more", nafs: "more", izni: "more",
    dua: "more", learn: "more", stories: "more", seerah: "more", quiz: "more",
    kids: "more", women: "more", sheikhs: "more", ask: "more", course: "more",
    silsila: "more", names: "more", riyad: "more", arbaeen: "more",
    ruqya: "more", asbab: "more", mut: "more", maw: "more"
  };
  var LIST_PARENT = {
    quran: "quran", mushaf: "quran", "mushaf-page": "mushafs", adhkar: "adhkar",
    notebook: "notebook", learn: "learn", course: "course", silsila: "silsila",
    story: "stories", seerah: "seerah", riyad: "riyad", arbaeen: "arbaeen",
    quiz: "quiz", wird: "wird", hifz: "hifz", asbab: "asbab", mut: "mut"
  };
  /* تسميات وجهة الرجوع بصياغة عربية سليمة كاملة (v224):
     «لـ» + «ال» بتتكتب «لل» من غير ألف، فبنخزن الصيغة النهائية
     لكل وجهة بدل التركيب الآلي اللي كان بيطلع «لالرئيسية». */
  var DEST = {
    home: "للرئيسية", quran: "للقرآن", adhkar: "للأذكار", prayer: "للصلاة",
    more: "للمزيد", mushafs: "للمصاحف", mushaf: "للمصحف", "mushaf-page": "للمصاحف",
    notebook: "لمفكرتي", settings: "للإعدادات", notifications: "للتنبيهات",
    sources: "للمصادر", privacy: "للخصوصية", report: "للإبلاغ",
    daily: "لآية اليوم", track: "للمتابعة", muhasaba: "للمحاسبة",
    habits: "للعادات", stats: "للإحصائيات", wird: "للورد", nafs: "للجانب النفسي",
    izni: "لعِظني", dua: "للدعاء", "duas-need": "لأدعية الحاجة",
    learn: "للعلوم الشرعية", stories: "للقصص", story: "للقصص",
    "prophets-stories": "لقصص الأنبياء", seerah: "للسيرة", quiz: "للمسابقات",
    kids: "للأطفال", women: "للسيدات", sheikhs: "للدعاة والمشايخ", ask: "لاسأل",
    course: "للدورات", silsila: "للسلاسل", names: "لأسماء الله الحسنى",
    riyad: "لرياض الصالحين", arbaeen: "للأربعين النووية", ruqya: "للرقية",
    asbab: "لأسباب النزول", mut: "للمتشابهات", maw: "لمواضع القرآن",
    baqara: "لورد البقرة", hifz: "للحفظ", hifz2: "للحفظ والتسميع",
    "khatma-plan": "لخطة الختمة", search: "للبحث", goto: "للموضع",
    "tafsir-search": "للبحث في التفسير", "tafsir-trans": "للتفسير والترجمة",
    tilawa: "لتدريب التلاوة", radio: "للإذاعة", surahs: "للسور",
    "quran-scroll": "لعرض الآيات", "quran-plus": "لأدوات القرآن",
    tasbih: "للتسبيح", qibla: "للقبلة", fasting: "للصيام", ramadan: "لرمضان",
    "ramadan-calendar": "لتقويم رمضان", qada: "للقضاء", favorites: "للمفضلة",
    money: "لأموالي", zakat: "لحاسبة الزكاة", works: "لأعمالي",
    english: "للإنجليزية", "reciters-all": "للقراء", roadmap: "للخطة",
    install: "للتثبيت", "adhkar-audio": "للأذكار"
  };

  function parts() {
    return (location.hash || "").replace(/^#\/?/, "").split("/").filter(Boolean);
  }
  function route() { return parts()[0] || "home"; }
  function curHash() { return "#/" + (parts().join("/") || "home"); }

  function parentOf() {
    var p = parts(), r = p[0] || "home";
    if (r === "home") return "exit";
    if (p.length > 1) return LIST_PARENT[r] || r;
    if (MAIN[r]) return "home";
    return PARENT[r] || "more";
  }

  var SKEY = "deenna.navstack.v222";
  var stack = [];
  try { stack = JSON.parse(sessionStorage.getItem(SKEY) || "[]") || []; } catch (e) { stack = []; }
  var current = curHash();
  var handlingBack = false;
  var exiting = false;

  function saveStack() {
    try { sessionStorage.setItem(SKEY, JSON.stringify(stack.slice(-30))); } catch (e) {}
  }
  function onNavigate() {
    var now = curHash();
    if (now === current) { paint(); return; }
    var prev = current, prevRoute = prev.replace(/^#\//, "").split("/")[0];
    var nowRoute = route();
    current = now;
    if (handlingBack) { handlingBack = false; paint(); return; }
    if (MAIN[nowRoute] && parts().length === 1) {
      stack = [];
    } else if (nowRoute === prevRoute) {
      /* نفس الشاشة بمعرّف تاني: ما نراكمش */
    } else if (stack.length && stack[stack.length - 1] === now) {
      stack.pop();
    } else {
      stack.push(prev);
    }
    saveStack();
    paint();
    armGuard(); /* حارس جديد فوق الشاشة الحالية عشان زر النظام يهبط عليها */
  }

  function backDest() {
    if (route() === "home") return "exit";
    while (stack.length && stack[stack.length - 1] === curHash()) stack.pop();
    if (stack.length) return stack[stack.length - 1].replace(/^#\//, "");
    return parentOf();
  }

  var bar = document.createElement("div");
  bar.id = "dBackBar";
  bar.innerHTML = '<button type="button" id="dBackBtn" aria-label="رجوع">' +
    '<span class="db-arrow" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none">' +
    '<path d="M9 5l7 7-7 7" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>' +
    '<span id="dBackLbl">رجوع</span></button>';
  var sheet = document.createElement("div");
  sheet.id = "dExitSheet";
  sheet.hidden = true;
  sheet.innerHTML =
    '<div class="dExitCard"><h3>متأكد إنك عايز تخرج؟</h3>' +
    '<p>هنقفل ديننا ونرجعك بره التطبيق.</p>' +
    '<div class="dExitRow"><button type="button" id="dExitYes">خروج</button>' +
    '<button type="button" id="dExitNo">أكمل</button></div></div>';
  var style = document.createElement("style");
  style.textContent = ".topbar [data-act='back']{display:none}";
  document.head.appendChild(style);

  function paint() {
    var lbl = document.getElementById("dBackLbl");
    var btn = document.getElementById("dBackBtn");
    if (!lbl) return;
    if (route() === "home") {
      lbl.textContent = "خروج";
      if (btn) btn.setAttribute("aria-label", "خروج");
    } else {
      var d = backDest();
      var dr = String(d).split("/")[0];
      lbl.textContent = "رجوع" + (DEST[dr] ? " " + DEST[dr] : "");
      if (btn) btn.setAttribute("aria-label", lbl.textContent);
    }
  }

  function goTo(dest) {
    handlingBack = true;
    try {
      history.replaceState(null, "", "#/" + dest);
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    } catch (e) { location.hash = "#/" + dest; }
    current = curHash();
    paint();
  }

  function doExit() {
    sheet.hidden = true;
    if (window.DeennaAndroid && DeennaAndroid.exitApp) { DeennaAndroid.exitApp(); return; }
    if (window.DeennaNative && DeennaNative.exitApp) { DeennaNative.exitApp(); return; }
    exiting = true;
    history.back();
  }

  function goBack() {
    var dest = backDest();
    if (dest === "exit") { sheet.hidden = false; return; }
    if (stack.length && stack[stack.length - 1].replace(/^#\//, "") === dest) stack.pop();
    saveStack();
    goTo(dest);
    armGuard();
  }

  bar.addEventListener("click", function (e) {
    if (e.target.closest("#dBackBtn")) goBack();
  });
  sheet.addEventListener("click", function (e) {
    if (e.target.id === "dExitYes") doExit();
    else if (e.target.id === "dExitNo" || e.target === sheet) sheet.hidden = true;
  });

  function armGuard() {
    try { history.pushState({ dback: 1 }, "", location.href); } catch (e) {}
  }
  window.addEventListener("popstate", function (e) {
    if (exiting) { history.back(); return; }
    /* كروم بيطلق popstate كمان مع التنقل الأمامي بالهاش: ده بيهبط على
       هاش جديد مختلف عن الحالي، فنتجاهله ونسيب onNavigate يتعامل.
       زر النظام الحقيقي بيهبط على مدخل بنفس هاش الشاشة الحالية
       (الحارس اللي فوقها اتشال)، ومدخل الحارس نفسه حالته dback. */
    if (e.state && e.state.dback) return;
    if (curHash() !== current) return;
    var dest = backDest();
    if (dest === "exit") {
      armGuard();
      sheet.hidden = false;
      paint();
      return;
    }
    if (stack.length && stack[stack.length - 1].replace(/^#\//, "") === dest) stack.pop();
    saveStack();
    goTo(dest);
    armGuard();
  });

  window.addEventListener("hashchange", onNavigate);

  function init() {
    var app = document.getElementById("app") || document.body;
    app.parentNode.insertBefore(bar, app);
    document.body.appendChild(sheet);
    current = curHash();
    if (MAIN[route()] && parts().length === 1) { stack = []; saveStack(); }
    armGuard();
    paint();
    window.deennaBackState = function () {
      return { route: route(), parent: parentOf(), dest: backDest(), stack: stack.slice(), barVisible: true };
    };
    window.deennaGoBack = goBack;
    window.deennaParentOf = parentOf;
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { setTimeout(init, 400); });
  else setTimeout(init, 400);
})();
