/* ديننا: حساب محلي (اسم + صورة) على جهاز المستخدم بس، من غير سيرفر.
   v171 إصلاح «حط صورتك مش شغالة»: الزر بقى label طبيعي مربوط بالـ input
   (مش ضغطة برمجية على input مخفي display:none بتتجاهلها غلافات أندرويد)،
   والـ input مخفي بصريًا بس وجوه الكارت. قراءة الصورة ببدائل:
   createImageBitmap (اتجاه الصورة) ثم ObjectURL ثم FileReader، وقبول
   ملف من غير نوع معلن. رسالة بـ toast كمان. */
(function () {
  "use strict";
  var KEY = "deenna.account.v1";
  function get() { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { return {}; } }
  function set(a) { try { localStorage.setItem(KEY, JSON.stringify(a)); return true; } catch (e) { return false; } }
  function esc(s) {
    return String(s || "").replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function route() { return (location.hash || "").replace(/^#\/?/, "").split("/")[0] || "home"; }
  function note(msg) {
    var n = document.getElementById("dAcctNote");
    if (n) n.textContent = msg;
    try { if (typeof window.toast === "function") window.toast(msg); } catch (e) {}
  }
  function looksImage(file) {
    if (/^image\//.test(file.type || "")) return true;
    if (!file.type) return true;
    return /\.(jpe?g|png|webp|gif|bmp|heic|heif|avif)$/i.test(file.name || "");
  }
  function saveFromSource(src, w, h) {
    var size = 256, c = document.createElement("canvas");
    c.width = size; c.height = size;
    var ctx = c.getContext("2d");
    ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, size, size);
    var side = Math.min(w, h);
    ctx.drawImage(src, (w - side) / 2, (h - side) / 2, side, side, 0, 0, size, size);
    var a = get(); a.photo = c.toDataURL("image/jpeg", 0.85);
    if (set(a) && get().photo) { paint(true); note("اتحفظت صورتك على جهازك ✓"); }
    else note("الصورة كبيرة على مساحة الجهاز، جرّب صورة أصغر.");
  }
  function fail() { note("ما قدرناش نقرا الصورة دي، جرّب صورة JPG أو PNG."); }
  function process(file) {
    if (!file) return;
    if (!looksImage(file)) { note("اختار ملف صورة."); return; }
    note("بنجهّز صورتك…");
    function viaImg(src, revoke) {
      var img = new Image();
      img.onload = function () {
        try { saveFromSource(img, img.naturalWidth, img.naturalHeight); } catch (e) { fail(); }
        if (revoke) URL.revokeObjectURL(src);
      };
      img.onerror = function () {
        if (revoke) URL.revokeObjectURL(src);
        try {
          var r = new FileReader();
          r.onload = function () {
            var img2 = new Image();
            img2.onload = function () {
              try { saveFromSource(img2, img2.naturalWidth, img2.naturalHeight); } catch (e) { fail(); }
            };
            img2.onerror = fail;
            img2.src = r.result;
          };
          r.onerror = fail;
          r.readAsDataURL(file);
        } catch (e) { fail(); }
      };
      img.src = src;
    }
    if (window.createImageBitmap) {
      var p = null;
      try { p = createImageBitmap(file, { imageOrientation: "from-image" }); } catch (e) {}
      if (p && p.then) {
        p.then(function (bmp) {
          try { saveFromSource(bmp, bmp.width, bmp.height); } catch (e) { fail(); }
          if (bmp.close) bmp.close();
        }, function () { viaImg(URL.createObjectURL(file), true); });
        return;
      }
    }
    viaImg(URL.createObjectURL(file), true);
  }
  var lastPaint = "";
  function syncCircle() {
    var c = document.getElementById("dAcctCircle");
    if (c) c.style.display = get().photo ? "none" : "flex";
  }
  function paint(force) {
    var a = get();
    var sig = (a.name || "") + "|" + (a.photo || "").length + "|" + route();
    var img = document.getElementById("dAcctImg");
    if (img) {
      if (a.photo) { if (img.getAttribute("src") !== a.photo) img.src = a.photo; img.style.display = "block"; }
      else img.style.display = "none";
    }
    var rm = document.getElementById("dAcctRemove");
    if (rm) rm.style.display = a.photo ? "" : "none";
    var add = document.getElementById("dAcctAddTxt");
    if (add) add.textContent = a.photo ? "غيّر الصورة" : "حط صورتك";
    var greet = document.getElementById("dAcctGreet");
    if (greet && (force || sig !== lastPaint)) {
      if (a.name || a.photo) {
        greet.style.display = "flex";
        greet.innerHTML =
          (a.photo ? '<img src="' + a.photo + '" alt="" style="width:44px;height:44px;border-radius:50%;object-fit:cover;border:2px solid #d9b45b">' : "") +
          '<span style="font-weight:800">أهلًا' + (a.name ? "، " + esc(a.name) : "") + " 👋</span>";
      } else greet.style.display = "none";
    }
    lastPaint = sig;
    syncCircle();
  }
  function inject() {
    var app = document.getElementById("app");
    if (!app) return;
    if (route() === "settings" && !document.getElementById("dAcctCard")) {
      var a = get();
      var d = document.createElement("div");
      d.className = "card"; d.id = "dAcctCard";
      d.innerHTML =
        '<div class="card-h"><span class="dot"></span>حسابي على الجهاز</div>' +
        '<div class="s" style="margin-bottom:10px">اسمك وصورتك بيتخزنوا على جهازك بس، من غير تسجيل دخول ومن غير ما يترفعوا لأي مكان.</div>' +
        '<div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap">' +
          '<label for="dAcctInput" aria-label="حط صورتك" style="cursor:pointer;line-height:0">' +
            '<img id="dAcctImg" alt="صورتي" style="width:64px;height:64px;border-radius:50%;object-fit:cover;display:none;border:2px solid #d9b45b">' +
            '<span id="dAcctCircle" style="display:flex;width:64px;height:64px;border-radius:50%;border:2px dashed #d9b45b;align-items:center;justify-content:center;font-size:26px">📷</span>' +
          '</label>' +
          '<input id="dAcctName" type="text" maxlength="40" placeholder="اسمك" value="' + esc(a.name || "") + '" ' +
            'style="font:inherit;flex:1;min-width:140px;padding:10px 12px;border-radius:12px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.06);color:inherit">' +
        '</div>' +
        '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px;align-items:center">' +
          '<button class="btn" type="button" id="dAcctSave">احفظ الاسم</button>' +
          '<label class="btn ghost" id="dAcctAdd" for="dAcctInput" style="cursor:pointer;display:inline-flex;align-items:center;position:relative">' +
            '<span id="dAcctAddTxt">حط صورتك</span>' +
            '<input id="dAcctInput" type="file" accept="image/*" style="position:absolute;width:1px;height:1px;opacity:0;overflow:hidden">' +
          '</label>' +
          '<button class="btn ghost" type="button" id="dAcctRemove" style="display:none">شيل الصورة</button>' +
        '</div><div class="s" id="dAcctNote" style="margin-top:8px"></div>' +
        '<div class="s" style="margin-top:4px;opacity:.75">لو المعرض ما فتحش من التطبيق، افتح ديننا من المتصفح وحط صورتك من هناك.</div>';
      var top = app.querySelector(".topbar");
      if (top && top.nextSibling) app.insertBefore(d, top.nextSibling); else app.insertBefore(d, app.firstChild);
      d.querySelector("#dAcctSave").addEventListener("click", function () {
        var acc = get();
        acc.name = d.querySelector("#dAcctName").value.trim().slice(0, 40);
        if (set(acc)) { paint(true); note("اتحفظ اسمك على جهازك ✓"); }
      });
      var inp = d.querySelector("#dAcctInput");
      inp.addEventListener("change", function () { process(inp.files && inp.files[0]); inp.value = ""; });
      d.querySelector("#dAcctRemove").addEventListener("click", function () {
        var acc = get(); delete acc.photo; set(acc); paint(true); note("اتشالت الصورة.");
      });
    }
    if (route() === "home" && !document.getElementById("dAcctGreet")) {
      var g = document.createElement("div");
      g.id = "dAcctGreet";
      g.style.cssText = "display:none;align-items:center;gap:12px;margin:0 0 14px";
      var top2 = app.querySelector(".topbar");
      if (top2 && top2.nextSibling) app.insertBefore(g, top2.nextSibling);
      else if (top2) app.appendChild(g);
    }
    paint(false);
  }
  function init() {
    inject();
    var app = document.getElementById("app");
    if (app) new MutationObserver(function () { inject(); }).observe(app, { childList: true });
    window.addEventListener("hashchange", function () {
      [80, 350, 900].forEach(function (t) { setTimeout(inject, t); });
    });
    window.deennaAccountState = function () {
      var a = get();
      return { name: a.name || "", hasPhoto: !!a.photo, photoBytes: (a.photo || "").length };
    };
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { setTimeout(init, 300); });
  else setTimeout(init, 300);
})();
