/* ديننا: حساب محلي (اسم + صورة) بيتخزن على جهاز المستخدم بس.
   مفيش تسجيل دخول ولا سيرفر: الاسم والصورة في localStorage،
   والصورة بتتصغّر قبل الحفظ وما بتترفعش لأي مكان. */
(function () {
  "use strict";
  var KEY = "deenna.account.v1";
  function get() {
    try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { return {}; }
  }
  function set(a) {
    try { localStorage.setItem(KEY, JSON.stringify(a)); return true; } catch (e) { return false; }
  }
  function esc(s) {
    return String(s || "").replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function route() { return (location.hash || "").replace(/^#\/?/, "").split("/")[0] || "home"; }
  var input = document.createElement("input");
  input.type = "file"; input.accept = "image/*"; input.id = "dAcctInput"; input.style.display = "none";
  input.addEventListener("change", function () { process(input.files && input.files[0]); input.value = ""; });
  function note(msg) {
    var n = document.getElementById("dAcctNote");
    if (n) n.textContent = msg;
  }
  function process(file) {
    if (!file) return;
    if (!/^image\//.test(file.type || "")) { note("اختار ملف صورة."); return; }
    var url = URL.createObjectURL(file), img = new Image();
    img.onload = function () {
      try {
        var size = 256, c = document.createElement("canvas");
        c.width = size; c.height = size;
        var side = Math.min(img.naturalWidth, img.naturalHeight);
        c.getContext("2d").drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, size, size);
        var a = get(); a.photo = c.toDataURL("image/jpeg", 0.85);
        if (set(a)) { paint(); note("اتحفظت صورتك على جهازك ✓"); }
        else note("الصورة كبيرة على مساحة الجهاز، جرّب صورة أصغر.");
      } catch (e) { note("ما قدرناش نقرا الصورة دي، جرّب غيرها."); }
      URL.revokeObjectURL(url);
    };
    img.onerror = function () { URL.revokeObjectURL(url); note("ما قدرناش نقرا الصورة دي، جرّب غيرها."); };
    img.src = url;
  }
  function paint() {
    var a = get();
    var img = document.getElementById("dAcctImg");
    if (img) {
      if (a.photo) { img.src = a.photo; img.style.display = "block"; } else img.style.display = "none";
    }
    var rm = document.getElementById("dAcctRemove");
    if (rm) rm.style.display = a.photo ? "" : "none";
    var add = document.getElementById("dAcctAdd");
    if (add) add.textContent = a.photo ? "غيّر الصورة" : "حط صورتك";
    var greet = document.getElementById("dAcctGreet");
    if (greet) {
      if (a.name || a.photo) {
        greet.style.display = "flex";
        greet.innerHTML =
          (a.photo ? '<img src="' + a.photo + '" alt="" style="width:44px;height:44px;border-radius:50%;object-fit:cover;border:2px solid #d9b45b">' : "") +
          '<span style="font-weight:800">أهلًا' + (a.name ? "، " + esc(a.name) : "") + " 👋</span>";
      } else greet.style.display = "none";
    }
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
          '<img id="dAcctImg" alt="صورتي" style="width:64px;height:64px;border-radius:50%;object-fit:cover;display:none;border:2px solid #d9b45b">' +
          '<input id="dAcctName" type="text" maxlength="40" placeholder="اسمك" value="' + esc(a.name || "") + '" ' +
            'style="font:inherit;flex:1;min-width:140px;padding:10px 12px;border-radius:12px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.06);color:inherit">' +
        '</div>' +
        '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px">' +
          '<button class="btn" type="button" id="dAcctSave">احفظ الاسم</button>' +
          '<button class="btn ghost" type="button" id="dAcctAdd">حط صورتك</button>' +
          '<button class="btn ghost" type="button" id="dAcctRemove" style="display:none">شيل الصورة</button>' +
        '</div><div class="s" id="dAcctNote" style="margin-top:8px"></div>';
      var top = app.querySelector(".topbar");
      if (top && top.nextSibling) app.insertBefore(d, top.nextSibling); else app.insertBefore(d, app.firstChild);
      d.querySelector("#dAcctSave").addEventListener("click", function () {
        var acc = get();
        acc.name = d.querySelector("#dAcctName").value.trim().slice(0, 40);
        if (set(acc)) { paint(); note("اتحفظ اسمك على جهازك ✓"); }
      });
      d.querySelector("#dAcctAdd").addEventListener("click", function () { input.click(); });
      d.querySelector("#dAcctRemove").addEventListener("click", function () {
        var acc = get(); delete acc.photo; set(acc); paint(); note("اتشالت الصورة.");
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
    paint();
  }
  function init() {
    document.body.appendChild(input);
    inject();
    var app = document.getElementById("app");
    if (app) new MutationObserver(function () { inject(); }).observe(app, { childList: true });
    window.addEventListener("hashchange", function () { setTimeout(inject, 350); });
    window.deennaAccountState = function () {
      var a = get();
      return { name: a.name || "", hasPhoto: !!a.photo, photoBytes: (a.photo || "").length };
    };
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { setTimeout(init, 300); });
  else setTimeout(init, 300);
})();
