/* ديننا: زر «رجوع» مكتوب وظاهر فوق كل قسم غير الرئيسية، وزر رجوع
   الموبايل يرجّع جوه التطبيق بدل ما يقفله.
   التنقل أصلًا بالهاش (#/...) فكل قسم له مدخل في سجل المتصفح،
   وده بيخلي رجوع الموبايل يشتغل جوه التطبيق طول ما التنقل حصل من جوه.
   اللي بنضيفه هنا: (١) زر رجوع مكتوب بدل أيقونة بس/من غير زر في
   التابات الرئيسية، (٢) لو التطبيق اتفتح على قسم مباشرة (لينك عميق)
   بنحط الرئيسية وراه في السجل عشان أول رجوع ما يخرجش بره.
   حدّ صادق: على الرئيسية نفسها، رجوع الموبايل بيخرج عادي. */
(function () {
  "use strict";
  var stack = []; /* آخر شاشات جوه التطبيق، آخر عنصر هو الحالي */
  function route() {
    return (location.hash || "").replace(/^#\/?/, "").split("/")[0] || "home";
  }
  var bar = document.createElement("div");
  bar.id = "dBackBar";
  bar.innerHTML = '<button type="button" id="dBackBtn" aria-label="رجوع">‹ رجوع</button>';
  var style = document.createElement("style");
  style.textContent =
    "#dBackBar{position:sticky;top:0;z-index:95;display:none;padding:8px 14px;" +
    "background:rgba(6,32,28,.94);backdrop-filter:blur(6px)}" +
    "#dBackBar.show{display:block}" +
    "#dBackBtn{font:inherit;font-weight:800;font-size:15px;color:#06201c;background:#d9b45b;" +
    "border:0;border-radius:999px;padding:8px 20px;cursor:pointer;min-height:40px}" +
    "#dBackBtn:active{transform:scale(.97)}" +
    /* الزر المكتوب بيغني عن أيقونة الرجوع الصغيرة في الشريط العلوي */
    ".topbar [data-act='back']{display:none}";
  document.head.appendChild(style);

  function paint() {
    var show = route() !== "home";
    if (bar.classList.contains("show") !== show) bar.classList.toggle("show", show);
  }
  function goBack() {
    /* v210: جوه المصحف، «رجوع» من فوق يطلع لقائمة القرآن/المصاحف،
       مش يرجع للصفحة اللي قبلها (تقليب الصفحات بزراير السابق/التالي). */
    var r = route();
    if (r === "mushaf") { location.hash = "#/quran"; return; }
    if (r === "mushaf-page") { location.hash = "#/mushafs"; return; }
    if (r === "mushafs") { location.hash = "#/quran"; return; }
    if (stack.length > 1) history.back();
    else location.hash = "#/home";
  }
  bar.addEventListener("click", function (e) {
    if (e.target.closest("#dBackBtn")) goBack();
  });
  window.addEventListener("hashchange", function () {
    var h = location.hash || "#/home";
    if (stack.length > 1 && stack[stack.length - 2] === h) stack.pop();
    else if (stack[stack.length - 1] !== h) stack.push(h);
    if (stack.length > 60) stack.shift();
    paint();
  });

  function init() {
    var app = document.getElementById("app") || document.body;
    app.parentNode.insertBefore(bar, app);
    stack = [location.hash || "#/home"];
    if (route() !== "home") {
      /* دخول مباشر على قسم: الرئيسية وراه في السجل */
      try {
        var cur = location.hash;
        history.replaceState(null, "", "#/home");
        history.pushState(null, "", cur);
        stack = ["#/home", cur];
      } catch (e) {}
    }
    paint();
    window.deennaBackState = function () {
      return { route: route(), depth: stack.length - 1, barVisible: bar.classList.contains("show") };
    };
    window.deennaGoBack = goBack;
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { setTimeout(init, 400); });
  else setTimeout(init, 400);
})();
