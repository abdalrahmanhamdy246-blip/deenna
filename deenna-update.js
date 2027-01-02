/* ديننا — زر «تحديث»: لما تنزل نسخة جديدة على السيرفر، يظهر شريط واضح
   فيه زر «تحديث»؛ دوسة واحدة تفعّل النسخة الجديدة وتعيد التحميل مرة واحدة،
   بدل الخروج والدخول كتير.
   الكشف بطريقتين: version.json على السيرفر (بيتقرأ من الشبكة دايمًا،
   مش من الكاش) + service worker جديد مستنّي التفعيل.
   بيشتغل في المتصفح وفي غلاف الأندرويد (حتى لو الـSW مش مدعوم هناك،
   فحص النسخة وتفريغ الكاش وإعادة التحميل بيشتغلوا).
   عند كل نشر: ارفع الرقم في ٣ أماكن مع بعض — DEENNA_BUILD في index.html،
   وversion.json، وV في sw.js — وإلا الزر مش هيظهر. */
(function(){
'use strict';
var BUILD=window.DEENNA_BUILD||'';
var serverVersion=null, reg=null, shown=false, applying=false, reloaded=false;
var lastCheck=0;

function dismissed(v){
  try{ return !!v && sessionStorage.getItem('deenna.updateDismissed')===v; }catch(e){ return false; }
}

function show(v){
  if(shown||applying) return;
  if(v && dismissed(v)) return;
  shown=true;
  var bar=document.createElement('div');
  bar.id='deennaUpdateBar';
  bar.setAttribute('role','alert');
  bar.style.cssText='position:fixed;inset-inline:12px;bottom:calc(var(--nav-h,74px) + var(--safe-bottom,0px) + 26px);z-index:80;'+
    'display:flex;align-items:center;gap:10px;padding:12px 14px;border-radius:18px;'+
    'background:linear-gradient(160deg,rgba(15,107,71,.97),rgba(9,58,42,.98));'+
    'border:1px solid rgba(226,181,90,.55);box-shadow:0 14px 34px rgba(6,40,30,.4);'+
    'color:#fff;font-family:inherit;max-width:520px;margin-inline:auto';
  var txt=document.createElement('div');
  txt.style.cssText='flex:1;font-size:14px;font-weight:700;line-height:1.6';
  txt.textContent='فيه تحديث جديد لديننا ✨';
  var btn=document.createElement('button');
  btn.id='deennaUpdateBtn';
  btn.type='button';
  btn.textContent='تحديث';
  btn.style.cssText='flex:0 0 auto;min-height:44px;padding:8px 22px;border:0;border-radius:999px;cursor:pointer;'+
    'background:linear-gradient(160deg,#f3d98b,#e2b55a);color:#123f35;font-size:15px;font-weight:800;font-family:inherit';
  btn.addEventListener('click',function(){ apply(btn); });
  var x=document.createElement('button');
  x.type='button';
  x.setAttribute('aria-label','إغلاق');
  x.textContent='✕';
  x.style.cssText='flex:0 0 auto;width:36px;height:36px;border:0;border-radius:999px;cursor:pointer;'+
    'background:rgba(255,255,255,.14);color:#fff;font-size:14px;font-family:inherit';
  x.addEventListener('click',function(){
    try{ sessionStorage.setItem('deenna.updateDismissed', v||serverVersion||'sw'); }catch(e){}
    if(bar.parentNode) bar.parentNode.removeChild(bar);
    shown=false;
  });
  bar.appendChild(txt); bar.appendChild(btn); bar.appendChild(x);
  document.body.appendChild(bar);
}

function reloadOnce(){
  if(reloaded) return;
  reloaded=true;
  try{
    var u=location.pathname+'?upd='+Date.now()+location.hash;
    location.replace(u);
  }catch(e){ try{ location.reload(); }catch(e2){} }
}

function clearShellCaches(){
  if(!window.caches || !caches.keys) return Promise.resolve();
  return caches.keys().then(function(ks){
    /* نفرّغ كاش التطبيق نفسه بس؛ التنزيلات اللي المستخدم اختارها
       (تلاوات/تفاسير محفوظة) تفضل زي ما هي */
    return Promise.all(ks.filter(function(k){
      return k.indexOf('deenna-')===0 &&
             k.indexOf('deenna-audio')!==0 &&
             k.indexOf('deenna-tj')!==0;
    }).map(function(k){ return caches.delete(k); }));
  }).catch(function(){});
}

function apply(btn){
  if(applying) return;
  applying=true;
  if(btn){ btn.disabled=true; btn.textContent='بيتحدّث…'; }
  try{ sessionStorage.setItem('deenna.updateAccepted', serverVersion||'1'); }catch(e){}
  var done=false;
  var finish=function(){
    if(done) return; done=true;
    clearShellCaches().then(reloadOnce);
  };
  /* لو الـSW الجديد مستنّي: نفعّله، وcontrollerchange هيعيد التحميل.
     ولو ما حصلش في ٤ ثواني، نفرّغ الكاش ونعيد التحميل بنفسنا. */
  setTimeout(finish, 4000);
  var go=function(){
    if(reg && reg.waiting && navigator.serviceWorker && navigator.serviceWorker.controller){
      try{ reg.waiting.postMessage({deenna:'skipWaiting'}); return; }catch(e){}
    }
    finish();
  };
  if(reg){
    var p;
    try{ p=reg.update(); }catch(e){ p=null; }
    if(p && p.then){
      /* نستنى لحظة لو فيه SW جديد بيتركّب */
      p.then(function(){ return new Promise(function(r){ setTimeout(r,600); }); })
       .then(go).catch(go);
    } else go();
  } else go();
}

function checkVersion(){
  if(!BUILD) return Promise.resolve();
  return fetch('version.json?t='+Date.now(),{cache:'no-store'})
    .then(function(r){ return r.ok ? r.json() : null; })
    .then(function(d){
      if(d && d.version && d.version!==BUILD){
        serverVersion=d.version;
        show(d.version);
      }
    }).catch(function(){});
}

function watchReg(r){
  reg=r;
  if(r.waiting && navigator.serviceWorker.controller) show(serverVersion||'sw');
  r.addEventListener('updatefound',function(){
    var w=r.installing;
    if(!w) return;
    w.addEventListener('statechange',function(){
      if(w.state==='installed' && navigator.serviceWorker.controller) show(serverVersion||'sw');
    });
  });
}

function checkSW(){
  if(!('serviceWorker' in navigator)) return Promise.resolve();
  return navigator.serviceWorker.getRegistration().then(function(r){
    if(!r){
      /* التسجيل بيحصل على load في app152؛ نستنى ونحاول تاني مرة */
      return new Promise(function(res){ setTimeout(res,1500); })
        .then(function(){ return navigator.serviceWorker.getRegistration(); });
    }
    return r;
  }).then(function(r){
    if(!r) return;
    watchReg(r);
    try{ return r.update().catch(function(){}); }catch(e){}
  }).catch(function(){});
}

function check(){
  var now=Date.now();
  if(now-lastCheck<30000) return;
  lastCheck=now;
  checkVersion();
  checkSW();
}

if('serviceWorker' in navigator){
  navigator.serviceWorker.addEventListener('controllerchange',function(){
    var ok=false;
    try{ ok=!!sessionStorage.getItem('deenna.updateAccepted'); }catch(e){}
    if(applying||ok) reloadOnce();
  });
}

window.addEventListener('load',function(){ setTimeout(check,1200); });
document.addEventListener('visibilitychange',function(){
  if(document.visibilityState==='visible') check();
});
window.addEventListener('online',check);

/* للاختبار والتشخيص */
window.DeennaUpdate={check:function(){ lastCheck=0; check(); }, show:show, build:BUILD};
})();
