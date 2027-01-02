/* ديننا v213: زر «رجوع» من فوق بمنطق واحد ثابت في كل التطبيق:
   - شاشة فرعية ← قسمها الرئيسي
   - قسم رئيسي (قرآن/أذكار/صلاة/المزيد) ← الرئيسية
   - الرئيسية ← تأكيد خروج، والخروج يخرج فعلًا
   ما بيرجعش لشاشات قديمة في التاريخ ولا يلف: التنقل للوالد بيستبدل
   المدخل الحالي في السجل (replaceState) فزر رجوع الموبايل ما يرجعش
   للشاشة اللي طلعت منها. */
(function () {
  "use strict";
  var MAIN = { quran: 1, adhkar: 1, prayer: 1, more: 1 };
  var PARENT = {
    mushaf: "quran", mushafs: "quran", radio: "quran", surahs: "quran",
    search: "quran", "tafsir-search": "quran", hifz: "quran", tilawa: "quran",
    "khatma-plan": "quran", goto: "quran",
    "mushaf-page": "mushafs",
    tasbih: "adhkar", baqara: "quran", notebook: "more",
    fasting: "prayer", "ramadan-calendar": "prayer", ramadan: "prayer"
  };
  function parts() {
    return (location.hash || "").replace(/^#\/?/, "").split("/").filter(Boolean);
  }
  function route() { return parts()[0] || "home"; }
  function parentOf() {
    var p = parts(), r = p[0] || "home";
    if (r === "home") return "exit";
    if (p.length > 1) {
      if (r === "mushaf-page") return "mushafs";
      if (r === "mushaf" || r === "quran") return "quran";
      return r;
    }
    if (MAIN[r]) return "home";
    return PARENT[r] || "more";
  }

  var bar = document.createElement("div");
  bar.id = "dBackBar";
  bar.innerHTML = '<button type="button" id="dBackBtn" aria-label="رجوع">‹ رجوع</button>';
  var sheet = document.createElement("div");
  sheet.id = "dExitSheet";
  sheet.hidden = true;
  sheet.innerHTML =
    '<div class="dExitCard"><h3>متأكد إنك عايز تخرج؟</h3>' +
    '<p>هنقفل ديننا ونرجعك بره التطبيق.</p>' +
    '<div class="dExitRow"><button type="button" id="dExitYes">خروج</button>' +
    '<button type="button" id="dExitNo">أكمل</button></div></div>';
  var style = document.createElement("style");
  style.textContent =
    "#dBackBar{position:sticky;top:0;z-index:95;padding:8px 14px;" +
    "background:rgba(6,32,28,.94);backdrop-filter:blur(6px)}" +
    "#dBackBtn{font:inherit;font-weight:800;font-size:15px;color:#06201c;background:#d9b45b;" +
    "border:0;border-radius:999px;padding:8px 20px;cursor:pointer;min-height:40px}" +
    "#dBackBtn:active{transform:scale(.97)}" +
    ".topbar [data-act='back']{display:none}" +
    "#dExitSheet{position:fixed;inset:0;z-index:200;background:rgba(0,0,0,.55);" +
    "display:flex;align-items:flex-end;justify-content:center}" +
    "#dExitSheet[hidden]{display:none}" +
    ".dExitCard{background:#0a2e29;color:#f3ead2;border-radius:20px 20px 0 0;" +
    "padding:20px;width:100%;max-width:480px;text-align:center}" +
    ".dExitCard h3{margin:0 0 6px}.dExitCard p{margin:0 0 16px;opacity:.85}" +
    ".dExitRow{display:flex;gap:10px}.dExitRow button{flex:1;font:inherit;font-weight:800;" +
    "border-radius:999px;padding:12px;cursor:pointer;border:0;min-height:48px}" +
    "#dExitYes{background:#d9b45b;color:#06201c}" +
    "#dExitNo{background:transparent;color:#f3ead2;border:1px solid #d9b45b}";
  document.head.appendChild(style);

  function paint() {
    var btn = document.getElementById("dBackBtn");
    if (btn) btn.textContent = route() === "home" ? "✕ خروج" : "‹ رجوع";
  }
  function goParent(dest) {
    try {
      history.replaceState(null, "", "#/" + dest);
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    } catch (e) { location.hash = "#/" + dest; }
    paint();
  }
  function doExit() {
    sheet.hidden = true;
    if (window.DeennaAndroid && DeennaAndroid.exitApp) { DeennaAndroid.exitApp(); return; }
    history.back();
  }
  function goBack() {
    var dest = parentOf();
    if (dest === "exit") { sheet.hidden = false; return; }
    goParent(dest);
  }
  bar.addEventListener("click", function (e) {
    if (e.target.closest("#dBackBtn")) goBack();
  });
  sheet.addEventListener("click", function (e) {
    if (e.target.id === "dExitYes") doExit();
    else if (e.target.id === "dExitNo" || e.target === sheet) sheet.hidden = true;
  });
  window.addEventListener("hashchange", paint);

  function init() {
    var app = document.getElementById("app") || document.body;
    app.parentNode.insertBefore(bar, app);
    document.body.appendChild(sheet);
    paint();
    window.deennaBackState = function () {
      return { route: route(), parent: parentOf(), barVisible: true };
    };
    window.deennaGoBack = goBack;
    window.deennaParentOf = parentOf;
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { setTimeout(init, 400); });
  else setTimeout(init, 400);
})();
