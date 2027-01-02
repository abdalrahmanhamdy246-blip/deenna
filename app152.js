/* ديننا — تطبيق ويب يعمل من المتصفح ويُثبَّت على الشاشة الرئيسية */
(function(){
'use strict';

/* ============================ أدوات ============================ */
var appEl = document.getElementById('app');
/* شاشة الافتتاح: مرة واحدة في الفتح البارد بس، ومابتلمسش أي حاجة بعدها */
(function(){
  var sp=document.getElementById('splash');
  if(!sp) return;
  var seen=false;
  try{ seen=sessionStorage.getItem('deenna.splash')==='1'; }catch(e){}
  if(seen){ sp.parentNode.removeChild(sp); return; }
  try{ sessionStorage.setItem('deenna.splash','1'); }catch(e){}
  setTimeout(function(){ sp.className='gone'; }, 620);
  setTimeout(function(){ if(sp.parentNode) sp.parentNode.removeChild(sp); }, 980);
})();
var navEl = document.getElementById('nav');
var sheetEl = document.getElementById('sheet');
var toastEl = document.getElementById('toast');

function $(s, r){ return (r||document).querySelector(s); }
function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g, function(c){
  return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
function arNum(n){ return String(n).replace(/[0-9]/g, function(d){ return '٠١٢٣٤٥٦٧٨٩'[d]; }); }
var store = {
  get: function(k,d){ try{ var v=localStorage.getItem(k); return v?JSON.parse(v):d; }catch(e){ return d; } },
  set: function(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} }
};
function pad(n){ return n<10?'0'+n:''+n; }
function todayKey(){ var d=new Date(); return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()); }
function toast(msg){
  toastEl.innerHTML='<span>'+esc(msg)+'</span>'; toastEl.hidden=false;
  clearTimeout(toast._t); toast._t=setTimeout(function(){ toastEl.hidden=true; }, 2100);
}
function haptic(ms){
  try{
    if(typeof S!=='undefined' && S.haptic===false) return;
    if(!navigator.vibrate) return;
    if(ms && ms.length!==undefined){ navigator.vibrate(ms); return; }
    var d=Math.max(20, Math.round(ms||12));
    navigator.vibrate([d,28,d]);
  }catch(e){}
}

/* ============================ حالة ============================ */
var APP_VERSION='٢٫٢';
var S = store.get('deenna.settings', {});
if(!S || typeof S!=='object' || Array.isArray(S)) S={};
S = Object.assign({ theme:'light', qsize:26, dhsize:19, intro:false, sfx:false, hijriAdj:0, msh:'paper' }, S);
if(!isFinite(+S.qsize) || +S.qsize<19 || +S.qsize>34) S.qsize=26; else S.qsize=+S.qsize;
if(!isFinite(+S.dhsize) || +S.dhsize<15 || +S.dhsize>28) S.dhsize=19; else S.dhsize=+S.dhsize;
S.hijriAdj = (S.hijriAdj===-1||S.hijriAdj===1)?S.hijriAdj:0;
if(!S.v2defaults){ S.intro=false; S.sfx=false; S.v2defaults=1; try{ store.set('deenna.settings',S); }catch(e){} }
function hasPlace(){ return !!(S.place && isFinite(+S.place.lat) && isFinite(+S.place.lon) && S.place.city); }
function hijriAdjDate(date){ var d=new Date(date||new Date()); d.setDate(d.getDate()+(S.hijriAdj||0)); return d; }
function hijriTxt(date){ var PT=window.PT; if(!PT) return ''; var h=PT.hijriDate(hijriAdjDate(date||new Date())); return arNum(h.day)+' '+h.month+' '+arNum(h.year)+' هـ'; }
function normAr(t){ return String(t||'').replace(/[\u064B-\u065F\u0670]/g,'').replace(/[إأآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/ؤ/g,'و').replace(/ئ/g,'ي').trim().toLowerCase(); }
function dhikrCountLabel(n){ n=+n||0; if(n===1) return 'ذكر واحد'; if(n===2) return 'ذكران'; if(n>=3&&n<=10) return arNum(n)+' أذكار'; return arNum(n)+' ذكرًا'; }
/* صفحة التطبيق على Uptodown — منشورة من ٢١ ديسمبر ٢٠٢٦ */
var UPTODOWN_URL='https://deenna.ar.uptodown.com/android';
var P = store.get('deenna.progress', { lastRead:null, tasbih:{}, dhikr:{}, quiz:{} });
function saveS(){ store.set('deenna.settings', S); }
function saveP(){ store.set('deenna.progress', P); }
function themeMode(){ var m=S.theme||'light'; return (m==='dark'||m==='system')?m:'light'; }
function sysDark(){ try{ return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches); }catch(e){ return false; } }
function effectiveTheme(){ var m=themeMode(); return m==='system' ? (sysDark()?'dark':'light') : m; }
function applyTheme(){ var d=(effectiveTheme()==='dark');
  document.documentElement.setAttribute('data-theme', d?'dark':'light');
  var m=document.querySelector('meta[name="theme-color"]'); if(m) m.setAttribute('content', d?'#0b1318':'#0f4635');
try{
  var _mq=window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  if(_mq && _mq.addEventListener) _mq.addEventListener('change',function(){ if(themeMode()==='system') applyTheme(); });
  else if(_mq && _mq.addListener) _mq.addListener(function(){ if(themeMode()==='system') applyTheme(); });
}catch(e){}
  try{ document.documentElement.style.setProperty('--dhsize',(S.dhsize||19)+'px'); }catch(e){}
  try{ document.documentElement.style.setProperty('--qline',(S.qline||3)); }catch(e){}
  try{ document.documentElement.style.setProperty('--qalign',S.qalign==='justify'?'justify':'right'); }catch(e){} }


/* ============================ صوت الافتتاح ============================ */
// يُشغَّل مرة واحدة عند أول لمسة، بعد إيماءة المستخدم فقط، ولا يعطّل أي شيء.
var INTRO_TRIED=false;
function introEl(){ return document.getElementById('intro'); }
function introSessionDone(){ try{ return sessionStorage.getItem('deenna.introPlayed')==='1'; }catch(e){ return INTRO_TRIED; } }
function introMarkDone(){ INTRO_TRIED=true; try{ sessionStorage.setItem('deenna.introPlayed','1'); }catch(e){} }
function introPlay(){
  if(INTRO_TRIED || introSessionDone()) return;
  introMarkDone();
  if(S.intro!==true) return;
  if((window.DEENNA_SOUNDS||{}).intro){ sndPlay('intro'); return; }
  var el=introEl(); if(!el) return;
  try{
    el.volume=0.9;
    var p=el.play();
    if(p && p.catch) p.catch(function(){ /* blocked or unsupported — stay quiet */ });
  }catch(e){ /* never surface an error for a nicety */ }
}
function bindIntro(){
  var once=function(){ introPlay(); };
  document.addEventListener('pointerdown', once, { once:true, capture:true, passive:true });
  document.addEventListener('touchstart', once, { once:true, capture:true, passive:true });
  document.addEventListener('keydown', once, { once:true, capture:true });
}

/* ============================ أصوات مدمجة ============================ */
// الأصوات جوه audio/sounds.js كـ data URI، فبتشتغل أوفلاين من غير تحميل.
// صوت واحد بس بيشتغل في نفس اللحظة: اللي بيبدأ بيوقف اللي قبله.
var SND={}, SND_NOW=null;
var SND_VOL={ intro:0.75, correct:0.6, wrong:0.6 };
function sndGet(k){
  if(Object.prototype.hasOwnProperty.call(SND,k)) return SND[k];
  var d=(window.DEENNA_SOUNDS||{})[k];
  if(!d){ SND[k]=null; return null; }
  try{ var a=new Audio(d); a.preload='auto'; a.volume=(SND_VOL[k]||0.6); SND[k]=a; }
  catch(e){ SND[k]=null; }
  return SND[k];
}
function sndPlay(k){
  var a=sndGet(k); if(!a) return;
  try{
    if(SND_NOW && SND_NOW!==a){ try{ SND_NOW.pause(); SND_NOW.currentTime=0; }catch(e){} }
    try{ a.pause(); a.currentTime=0; }catch(e){}
    SND_NOW=a;
    var p=a.play(); if(p && p.catch) p.catch(function(){ /* blocked — stay quiet */ });
  }catch(e){}
}
function quizSnd(ok){ if(S.qsnd===false) return; sndPlay(ok?'correct':'wrong'); }

/* ============================ الأذان ============================ */
// تسجيلات أذان مدمجة في audio/ad/ كأجزاء base64، بتشتغل أوفلاين. الرخص والمصادر موثقة في صفحة المصادر.
// ما تضيفش تسجيل جديد من غير توثيق مصدره في صفحة المصادر.
var ADHAN_LIST=[
  {k:'madinah',n:'أذان المسجد النبوي (المدينة)',c:'archive.org · CC BY-NC-ND 4.0'},
  {k:'makkah',n:'أذان المسجد الحرام (مكة)',c:'Seyfula Islam · CC BY 3.0'},
  {k:'makkah2',n:'أذان الحرم المكي — علي بن أحمد ملا',c:'Kiwifu/adhan-mp3'},
  {k:'qatami',n:'أذان ناصر القطامي',c:'Kiwifu/adhan-mp3'},
  {k:'naqshbandi',n:'أذان سيد النقشبندي',c:'Kiwifu/adhan-mp3'},
  {k:'alafasy',n:'أذان مشاري راشد العفاسي',c:'AlAdhan.com · الحقوق للمؤذن'},
  {k:'nafees',n:'أذان أحمد النفيس',c:'AlAdhan.com · الحقوق للمؤذن'},
  {k:'ozcan',n:'أذان حافظ مصطفى أوزجان (تركيا)',c:'AlAdhan.com · الحقوق للمؤذن'},
  {k:'zahrani',n:'أذان منصور الزهراني',c:'AlAdhan.com · الحقوق للمؤذن'},
  {k:'beautiful',n:'أذان هادئ',c:'Adam-synagda · CC0'},
  {k:'aaqib',n:'أذان عاقب عزيز',c:'Atcovi / Aaqib Azeez · CC0'}
];
var ADHAN_CHUNKS={madinah:3,makkah:10,makkah2:8,qatami:5,naqshbandi:5,alafasy:8,nafees:7,ozcan:8,zahrani:5,beautiful:8,aaqib:4};
var ADHAN_URL={}, ADHAN_LOADING={}, ADHAN_AUDIO=null, ADHAN_PLAYING=null, ADHAN_AUTO=false;
var ADHAN_UNLOCKED=false, ADHAN_MARK='', ADHAN_NEED=null, ADHAN_EXTRA='', ADHAN_BOOT=Date.now();
// صمت قصير جدًا (١٢٠ مللي ثانية): بيتشغّل مع لمسة الزرار عشان المتصفح يسمح بالصوت بعدها.
var ADHAN_SILENT='data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjEyLjEwMwAAAAAAAAAAAAAA//NwwAAAAAAAAAAAAEluZm8AAAAPAAAABwAAA5EAUFBQUFBQUFBQUFBQUFBtbW1tbW1tbW1tbW1tbYqKioqKioqKioqKioqKqKioqKioqKioqKioqKioxcXFxcXFxcXFxcXFxcXi4uLi4uLi4uLi4uLi4v//////////////////AAAAAExhdmM2Mi4yOAAAAAAAAAAAAAAAACQDKgAAAAAAAAORy3LMEAAAAAAAAAAAAAAAAAD/80DEAAAAA0gAAAAATEFNRTMuMTAwVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zQsRbAAADSAAAAABVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zQMSkAAADSAAAAABVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NCxKMAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NAxKQAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVMQU1FMy4xMDBVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/80LEowAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/80DEpAAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVQ==';
function adhanPickKey(){ var k=S.adhanPick,i; for(i=0;i<ADHAN_LIST.length;i++) if(ADHAN_LIST[i].k===k) return k; return 'madinah'; }
function adhanName(k){ var i; for(i=0;i<ADHAN_LIST.length;i++) if(ADHAN_LIST[i].k===k) return ADHAN_LIST[i].n; return ''; }
function b64ToBlob(b64){
  var bin=atob(b64), n=bin.length, u=new Uint8Array(n), i;
  for(i=0;i<n;i++) u[i]=bin.charCodeAt(i);
  return new Blob([u],{type:'audio/mpeg'});
}
function loadAdhan(k){
  if(ADHAN_URL[k]) return Promise.resolve(ADHAN_URL[k]);
  if(ADHAN_LOADING[k]) return ADHAN_LOADING[k];
  var n=ADHAN_CHUNKS[k]||0, i=0;
  ADHAN_LOADING[k]=new Promise(function(res,rej){
    (function next(){
      if(i>=n){
        var data=(window.DEENNA_AD||{})[k];
        if(!data) return rej(new Error('no-data'));
        try{ ADHAN_URL[k]=URL.createObjectURL(b64ToBlob(data)); }catch(e){ return rej(e); }
        return res(ADHAN_URL[k]);
      }
      i++;
      var sc=document.createElement('script');
      sc.src='audio/ad/'+k+'-'+i+'.js';
      sc.onload=next; sc.onerror=function(){ rej(new Error('chunk')); };
      document.head.appendChild(sc);
    })();
  });
  return ADHAN_LOADING[k];
}
function adhanFmt(s){
  if(!isFinite(s)||s<0) s=0;
  var m=Math.floor(s/60), r=Math.floor(s%60);
  return arNum(m)+':'+arNum(r<10?'0'+r:r);
}
function adhanEl(){
  if(ADHAN_AUDIO) return ADHAN_AUDIO;
  var a=new Audio(); a.preload='auto'; a.volume=0.85;
  a.addEventListener('timeupdate',adhanTick);
  a.addEventListener('ended',function(){ adhanStopPreview(); });
  a.addEventListener('error',function(){ if(ADHAN_PLAYING) adhanStopPreview(); });
  ADHAN_AUDIO=a; return a;
}
function adhanBtn(k){
  var b=document.querySelector('[data-act="adprev"][data-k="'+k+'"]');
  if(!b) return null;
  var playing=(ADHAN_PLAYING===k);
  b.textContent=playing?'إيقاف':'اسمع';
  if(playing) b.classList.remove('ghost'); else b.classList.add('ghost');
  return b;
}
function adhanBarEl(){
  var el=document.getElementById('adhanBar');
  if(el) return el;
  el=document.createElement('div');
  el.id='adhanBar';
  el.style.cssText='position:fixed;left:10px;right:10px;bottom:78px;z-index:70;background:#0f4635;color:#f5f1e8;border-radius:14px;padding:12px 14px;box-shadow:0 8px 26px rgba(0,0,0,.28)';
  el.innerHTML='<div style="display:flex;align-items:center;gap:10px">'+
    '<span id="adhanTxt" style="flex:1;font-size:14px;line-height:1.6"></span>'+
    '<button class="btn" id="adhanBtn" style="padding:8px 16px;font-size:14px" data-act="adhanstop">إيقاف</button>'+
    '</div>'+
    '<div id="adhanProg" style="height:4px;border-radius:3px;background:rgba(255,255,255,.22);margin-top:10px;overflow:hidden">'+
    '<div id="adhanProgIn" style="height:100%;width:0;background:#f5f1e8"></div></div>';
  document.body.appendChild(el);
  return el;
}
function adhanBar(show, blocked){
  if(!show){
    var e=document.getElementById('adhanBar');
    if(e&&e.parentNode) e.parentNode.removeChild(e);
    return;
  }
  adhanBarEl();
  var txt=document.getElementById('adhanTxt'), b=document.getElementById('adhanBtn'), pr=document.getElementById('adhanProg');
  var k=ADHAN_PLAYING||ADHAN_NEED||adhanPickKey();
  if(blocked){
    if(txt) txt.innerHTML='<b>المتصفح منع الأذان يشتغل لوحده</b><br><span style="opacity:.85;font-size:12px">'+esc(adhanName(k))+' — دوس «شغّل الأذان» عشان تسمعه</span>';
    if(b){ b.textContent='شغّل الأذان'; b.setAttribute('data-act','adhanresume'); }
    if(pr) pr.style.display='none';
    return;
  }
  if(b){ b.textContent='إيقاف'; b.setAttribute('data-act','adhanstop'); }
  if(pr) pr.style.display='';
  adhanTick();
}
function adhanTick(){
  var txt=document.getElementById('adhanTxt'), pr=document.getElementById('adhanProgIn');
  if(!txt || ADHAN_NEED) return;
  var a=ADHAN_AUDIO, k=ADHAN_PLAYING||adhanPickKey();
  var cur=a?a.currentTime:0, dur=a&&isFinite(a.duration)?a.duration:0;
  txt.innerHTML='<b>الأذان شغال</b><br><span style="opacity:.85;font-size:12px">'+esc(adhanName(k))+
    (ADHAN_EXTRA?' · '+esc(ADHAN_EXTRA):'')+' · '+adhanFmt(cur)+' / '+adhanFmt(dur)+'</span>';
  if(pr && dur) pr.style.width=Math.min(100,(cur/dur)*100)+'%';
}
function adhanStopPreview(){
  var k=ADHAN_PLAYING;
  ADHAN_PLAYING=null; ADHAN_AUTO=false; ADHAN_NEED=null; ADHAN_EXTRA='';
  if(ADHAN_AUDIO){ try{ ADHAN_AUDIO.pause(); ADHAN_AUDIO.currentTime=0; }catch(e){} }
  adhanBar(false);
  if(k) adhanBtn(k);
}
// المتصفح مبيسمحش بالصوت من غير لمسة. بنشغّل صمت قصير مع اللمسة عشان نفتح الصوت.
function adhanUnlock(){
  if(ADHAN_UNLOCKED) return Promise.resolve(true);
  if(ADHAN_PLAYING) return Promise.resolve(true);
  var a=adhanEl();
  return new Promise(function(res){
    var done=false;
    function fin(ok){
      if(done) return; done=true;
      try{ a.pause(); a.currentTime=0; }catch(e){}
      try{ a.volume=0.85; }catch(e){}
      if(ok) ADHAN_UNLOCKED=true;
      res(ok);
    }
    try{
      a.volume=0; a.src=ADHAN_SILENT;
      var pr=a.play();
      if(pr&&pr.then) pr.then(function(){ setTimeout(function(){ fin(true); },150); }).catch(function(){ fin(false); });
      else setTimeout(function(){ fin(true); },150);
    }catch(e){ fin(false); }
  });
}
function adhanPlayKey(k, auto, mark){
  if(!k) k=adhanPickKey();
  if(auto && ADHAN_PLAYING) return;
  if(!auto && ADHAN_PLAYING===k){ adhanStopPreview(); return; }
  adhanStopPreview();
  var stopped='';
  if(auto && typeof QA!=='undefined' && QA && QA.state==='playing'){ qaPause(); stopped='التلاوة اتوقفت'; }
  ADHAN_PLAYING=k; ADHAN_AUTO=!!auto; ADHAN_MARK=mark||''; ADHAN_EXTRA=stopped;
  adhanBar(true);
  loadAdhan(k).then(function(url){
    if(SND_NOW){ try{ SND_NOW.pause(); SND_NOW.currentTime=0; }catch(e){} }
    var a=adhanEl();
    a.volume=0.85; a.src=url;
    function started(){
      ADHAN_UNLOCKED=true;
      if(mark) store.set('deenna.adhan.last',mark);
      adhanBar(true);
    }
    var pr=a.play();
    if(pr && pr.then) pr.then(started).catch(function(){
      ADHAN_PLAYING=null; ADHAN_AUTO=false; ADHAN_EXTRA='';
      // بنسجّل إن الوقت عدّى عشان منحاولش كل ٣٠ ثانية ونحن عارفين إن الصوت مقفول
      if(mark) store.set('deenna.adhan.last',mark);
      if(auto){ ADHAN_NEED=k; ADHAN_MARK=mark||''; adhanBar(true,true); }
      else { adhanBar(false); toast('دوس «اسمع» تاني عشان يشتغل الصوت'); }
    });
    else started();
  }).catch(function(){
    ADHAN_PLAYING=null; ADHAN_AUTO=false; ADHAN_EXTRA='';
    adhanBar(false);
    if(!auto) toast('الأذان مش محمّل');
  });
}
function adhanResume(){
  var k=ADHAN_NEED||ADHAN_PLAYING||adhanPickKey(), mark=ADHAN_MARK;
  ADHAN_NEED=null;
  adhanUnlock().then(function(){ adhanPlayKey(k,true,mark); });
}
var ADHAN_CHECKING=false;
function adhanNative(){ try{ return !!(window.DeennaAndroid||window.DeennaNative); }catch(e){ return false; } }
function adhanNativeFiredAt(){
  try{
    if(window.DeennaNative && typeof window.DeennaNative.lastAdhanAt==='function')
      return +window.DeennaNative.lastAdhanAt()||0;
  }catch(e){}
  return -1; // غلاف قديم ما يعرفش يقول: ما نشغّلش عشان ما يتكررش
}
function adhanDue(force){
  if(S.adhan===false) return;
  // داخل غلاف أندرويد الأصلي خدمة الأذان الأصلية هي المصدر الأول للصوت
  // عشان الأذان ما يتسمعش مرتين والتطبيق مفتوح. بس لو عدّت 25 ثانية
  // على الوقت والمنبه الأصلي ما وصلش (سجلّه فاضي)، الويب يشغّل كاحتياطي
  // بدل ما الأذان يفوت خالص والتطبيق مفتوح قدامه.
  var nativeFallback=false;
  if(adhanNative()){
    if(adhanNativeFiredAt()<0) return;
    nativeFallback=true;
  }
  if(!window.PT) return;
  if(ADHAN_CHECKING) return;
  ADHAN_CHECKING=true;
  Promise.resolve().then(timesNow).then(function(t){
    ADHAN_CHECKING=false;
    if(!t) return;
    var now=Date.now(), i, k, at;
    var zone=place().tz||'', pp=window.PT.tzParts(new Date(), zone);
    var stamp=pp?(pp.y+'-'+pp.mo+'-'+pp.d):new Date().toDateString();
    var dayStart=window.PT.dayStart(new Date(), zone);
    for(i=0;i<PT.PRAYER_ORDER.length;i++){
      k=PT.PRAYER_ORDER[i];
      if(k==='sunrise') continue;                     // الشروق مش وقت أذان
      if(typeof t[k]!=='number') continue;            // المواقيت راجعة بالساعات العشرية
      at=dayStart+Math.round(t[k]*3600000);
      if(now>=at && now-at<180000){
        if(nativeFallback){
          if(now-at<25000) return; // ادي الأصلي فرصته الأول
          if(Math.abs(adhanNativeFiredAt()-at)<60000) return; // وصل خلاص
        }
        // الوقت عدّى والتطبيق كان مقفول؟ منشغّلش الأذان الفايت.
        if(!force && at<ADHAN_BOOT) return;
        var mark=stamp+'|'+k;
        if(store.get('deenna.adhan.last','')===mark) return;
        adhanPlayKey(null, true, mark);
        return;
      }
    }
  }).catch(function(){ ADHAN_CHECKING=false; });
}
window.DeennaAdhan=function(){ adhanDue(true); };
function unlockAdhanOnFirstGesture(){
  document.removeEventListener('pointerdown', unlockAdhanOnFirstGesture);
  document.removeEventListener('keydown', unlockAdhanOnFirstGesture);
  document.removeEventListener('click', unlockAdhanOnFirstGesture);
  adhanUnlock();
}
function bindAdhan(){
  adhanDue();
  setInterval(adhanDue, 30000);
  document.addEventListener('pointerdown', unlockAdhanOnFirstGesture, {once:true, passive:true});
  document.addEventListener('keydown', unlockAdhanOnFirstGesture, {once:true});
  document.addEventListener('click', unlockAdhanOnFirstGesture, {once:true});
  document.addEventListener('visibilitychange', function(){
    if(document.visibilityState==='visible'){ adhanDue(); return; }
    if(!ADHAN_AUTO) adhanStopPreview();
  });
}

/* ============================ بيانات ============================ */
var DCACHE = {};
/* fetch بوقت محدود: أي طلب ما يردّش في الوقت ده بنعتبره فشل،
   عشان مفيش شاشة تفضل بتلف للأبد على نت ضعيف */
function fetchTO(url, ms, opts){
  ms=ms||9000;
  return new Promise(function(res,rej){
    var done=false;
    var t=setTimeout(function(){ if(!done){ done=true; rej(new Error('timeout')); } }, ms);
    fetch(url, opts||{}).then(function(r){
      if(done) return; done=true; clearTimeout(t); res(r);
    }, function(e){ if(done) return; done=true; clearTimeout(t); rej(e); });
  });
}
function fetchJson(name, ms){
  return fetchTO(name+'.json', ms||9000).then(function(r){
    if(!r.ok) throw new Error('http '+r.status);
    return r.json();
  });
}
/* آخر نسخة شغالة من كل ملف بيانات بتتخزن على الجهاز،
   فأي شاشة تفتح فورًا بالمحتوى المحفوظ بدل ما تستنى النت */
var PERSIST_SKIP=/^q[1-8]$/;
function dataCached(name){
  if(PERSIST_SKIP.test(name)) return null;
  try{ var raw=localStorage.getItem('deenna.d.'+name); return raw?JSON.parse(raw):null; }catch(e){ return null; }
}
function dataStore(name,j){
  if(PERSIST_SKIP.test(name)) return;
  try{ var str=JSON.stringify(j); if(str.length>180000) return; localStorage.setItem('deenna.d.'+name,str); }catch(e){}
}
function data(name){
  if(DCACHE[name]) return Promise.resolve(DCACHE[name]);
  var cached=dataCached(name);
  if(cached){
    DCACHE[name]=cached;
    fetchJson(name).then(function(j){ dataStore(name,j); DCACHE[name]=j; }).catch(function(){});
    return Promise.resolve(cached);
  }
  return fetchJson(name).then(function(j){ dataStore(name,j); DCACHE[name]=j; return j; });
}
var LOADER_T=null;
function loader(txt){
  appEl.innerHTML='<div class="loader"><div class="spin"></div><div>'+esc(txt||'جاري التحميل…')+'</div></div>';
  /* لو الشاشة فضلت على التحميل أكتر من ١٢ ثانية، منسيبها إطلاقًا:
     بنحوّلها لرسالة واضحة وزرار «حاول تاني» */
  clearTimeout(LOADER_T);
  LOADER_T=setTimeout(function(){
    if(appEl.querySelector('.loader')) fail('الشاشة دي خدت وقت أكتر من اللازم.');
  }, 12000);
}
window.addEventListener('error',function(e){
  try{ if(appEl.querySelector('.loader')) fail('حصل خطأ في تحميل الشاشة.'); }catch(e2){}
});
window.addEventListener('unhandledrejection',function(){
  try{ if(appEl.querySelector('.loader')) fail('حصل خطأ في تحميل الشاشة.'); }catch(e2){}
});
function fail(msg){
  clearTimeout(LOADER_T);
  if(typeof msg!=='string') msg='';   /* .catch(fail) بيمرّر Error — منعرضهوش للمستخدم */
  appEl.innerHTML='<div class="empty">'+(msg?esc(msg)+'<br>':'')+
    'مش قادر أحمّل البيانات دلوقتي.<br><span class="tiny">اتأكد من الاتصال بالإنترنت وبعدين جرّب تاني.</span>'+
    '<br><button class="btn" data-act="retry" style="margin-top:16px">حاول تاني</button></div>';
}

/* ============================ طبقة بيانات القرآن ============================ */
var QM=null, QP={};
function qmeta(){ return QM? Promise.resolve(QM) : data('qmeta').then(function(j){ try{ if(j.meta&&j.meta[54]) j.meta[54].type='مكية'; }catch(e){} QM=j; return j; }); }
function partOf(sid){ for(var i=0;i<QM.parts.length;i++){ if(sid>=QM.parts[i][0] && sid<=QM.parts[i][1]) return i+1; } return 1; }
function qpart(p){ if(QP[p]) return Promise.resolve(QP[p]); return data('q'+p).then(function(a){ QP[p]=a; return a; }); }
function surahText(sid){ return qmeta().then(function(m){ var p=partOf(sid); return qpart(p).then(function(arr){ return arr[sid-m.parts[p-1][0]]; }); }); }
function globalAyah(m,sid,idx){ var g=0; for(var i=0;i<sid-1;i++) g+=m.meta[i].count; return g+idx; }
function tafsirFor(sid,idx){
  return qmeta().then(function(m){
    var g=globalAyah(m,sid,idx), tp=(sid<=77)?1:2;
    function fromApi(){
      return fetchTO('https://api.alquran.cloud/v1/ayah/'+g+'/ar.muyassar', 8000).then(function(r){ return r.json(); })
        .then(function(j){ return (j && j.data && j.data.text) || ''; });
    }
    return data('t'+tp).then(function(o){ return o[String(g)] || fromApi(); }).catch(fromApi);
  });
}

/* ============================ الأماكن والمواقيت ============================ */
var PLACES=null;
function fixPlaces(P){
  try{
    var egypt=null,i,j; for(i=0;i<P.length;i++) if(P[i].c==='مصر') egypt=P[i];
    if(!egypt) return P;
    function group(name){ for(var a=0;a<egypt.groups.length;a++) if(egypt.groups[a].g===name) return egypt.groups[a]; var g={g:name,cities:[]}; egypt.groups.push(g); return g; }
    var moves={'التل الكبير':'الإسماعيلية','أطفيح':'الجيزة','إسنا':'الأقصر','أرمنت':'الأقصر','الخانكة':'القليوبية'};
    var found={};
    for(i=0;i<egypt.groups.length;i++){ var g=egypt.groups[i];
      g.cities=g.cities.filter(function(c){ if(moves[c.n]){ if(!found[c.n]) found[c.n]=c; return false; } if(c.n==='الصف'&&g.g!=='الجيزة') return false; return true; });
    }
    for(var n in moves){ if(found[n] && !group(moves[n]).cities.some(function(c){return c.n===n;})) group(moves[n]).cities.push(found[n]); }
    /* تصحيحات أسماء/تكرارات (v2.1) حتى لو places.json القديم في الكاش */
    var ren={'السنطه':'السنطة','كوم حماده':'كوم حمادة','سيدى برانى':'سيدي براني'};
    egypt.groups.forEach(function(g){
      var sn={};
      g.cities=g.cities.filter(function(c){
        if(c.n==='بركة السبح') return false;
        if(ren[c.n]) c.n=ren[c.n];
        if(sn[c.n]) return false; sn[c.n]=1; return true;
      });
    });
    var gz=group('الجيزة'), seen={};
    gz.cities=gz.cities.filter(function(c){ if(seen[c.n]) return false; seen[c.n]=1; return true; });
  }catch(e){}
  return P;
}
function places(){ return PLACES? Promise.resolve(PLACES) : data('places').then(function(j){ PLACES=fixPlaces(j); return PLACES; }); }
var DEFAULT_PLACE={country:'مصر', gov:'أسيوط', city:'أسيوط', lat:27.1809, lon:31.1837, tz:'Africa/Cairo'};
function place(){
  var p=hasPlace()? S.place : DEFAULT_PLACE;
  if(!p.country) p.country='مصر';
  if(!p.tz) p.tz='Africa/Cairo';
  return p;
}
function placeName(){ return hasPlace()? place().city : 'اختر مدينتك'; }
function ptReady(){
  if(window.PT) return Promise.resolve(window.PT);
  return new Promise(function(res){
    if(window.PT) return res(window.PT);
    window.addEventListener('pt-ready', function(){ res(window.PT); }, {once:true});
    setTimeout(function(){ if(window.PT) res(window.PT); }, 3000);
  });
}
function methodKey(){ return S.method||'egypt'; }
function timesNow(){
  if(!hasPlace()) return Promise.resolve(null);
  var p=place();
  return ptReady().then(function(PT){
    var t=PT.prayerTimes(new Date(), p.lat, p.lon, methodKey(),
      {tz:p.tz||'', asr:S.asr||1, offsets:S.offsets||{}});
    if(t){ t.lat=p.lat; t.lon=p.lon; t.method=methodKey(); t.zone=p.tz||''; }
    return t;
  });
}

/* ============================ أيقونات ============================ */
var IC = {
  home:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 11.2 12 4l8 7.2V20a1 1 0 0 1-1 1h-4.6v-6H9.6v6H5a1 1 0 0 1-1-1z" stroke-linejoin="round"/></svg>',
  more:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/></svg>',
  quran:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M3 18.6c3-1.3 6-1.2 9 .6 3-1.8 6-1.9 9-.6V6.4c-3-1.3-6-1.2-9 .6-3-1.8-6-1.9-9-.6z" stroke-linejoin="round"/><path d="M12 7v12.2M6 9.6c1.5-.5 3-.4 4.2.2M13.8 9.8c1.2-.6 2.7-.7 4.2-.2" stroke-linecap="round"/></svg>',
  adhkar:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="3.2"/><path d="M12 3v2.4M12 18.6V21M3 12h2.4M18.6 12H21M5.6 5.6l1.7 1.7M16.7 16.7l1.7 1.7M18.4 5.6l-1.7 1.7M7.3 16.7l-1.7 1.7" stroke-linecap="round"/></svg>',
  prayer:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 3.5c2.2 2.6 3.3 4.6 3.3 6.2a3.3 3.3 0 0 1-6.6 0c0-1.6 1.1-3.6 3.3-6.2z" stroke-linejoin="round"/><path d="M4 20.5h16M6.5 17.5h11" stroke-linecap="round"/></svg>',
  learn:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 4 3 8.3l9 4.3 9-4.3z" stroke-linejoin="round"/><path d="M7 10.6v4.6c0 1.6 2.2 2.8 5 2.8s5-1.2 5-2.8v-4.6"/></svg>',
  stories:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 6.5C10.4 5.2 8.2 4.6 5 4.6v13c3.2 0 5.4.6 7 1.9 1.6-1.3 3.8-1.9 7-1.9v-13c-3.2 0-5.4.6-7 1.9z" stroke-linejoin="round"/><path d="M12 6.5v13"/></svg>',
  quiz:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M8 4h8v3H8z" stroke-linejoin="round"/><path d="M8 5.5H6.5A1.5 1.5 0 0 0 5 7v12a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19V7a1.5 1.5 0 0 0-1.5-1.5H16" stroke-linejoin="round"/><path d="M9 12.5h6M9 16h4" stroke-linecap="round"/></svg>',
  gear:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="3"/><path d="M19.4 14.5a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2v.2a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0-1.2-2.9H3a2 2 0 1 1 0-4h.2a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 2.9-1.2V3a2 2 0 1 1 4 0v.2a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0 1.2 2.9H21a2 2 0 1 1 0 4h-.2a1.7 1.7 0 0 0-1.4 1.4z" stroke-linejoin="round"/></svg>',
  play:'<svg viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M8.4 4.9c0-.8.9-1.3 1.6-.8l8.9 6.3c.6.4.6 1.3 0 1.7l-8.9 6.3c-.7.5-1.6 0-1.6-.8z"/></svg>',
  down:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M12 4v10m0 0l-4.2-4.2M12 14l4.2-4.2M5 19.5h14" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  pause:'<svg viewBox="0 0 24 24" fill="currentColor" stroke="none"><rect x="7" y="5" width="3.6" height="14" rx="1.3"/><rect x="13.4" y="5" width="3.6" height="14" rx="1.3"/></svg>',
  back:'›', chev:'‹', close:'✕',
  sun:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.9 1.9M16.8 16.8l1.9 1.9M18.7 5.3l-1.9 1.9M7.2 16.8l-1.9 1.9" stroke-linecap="round"/></svg>',
  moon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M20 14.5A8.2 8.2 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" stroke-linejoin="round"/></svg>',
  wake:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="13" r="5"/><path d="M12 2.8v2.4M4.6 6.2l1.7 1.7M19.4 6.2l-1.7 1.7M2.5 13H4M20 13h1.5M7 20.5l1.6-1.6M17 20.5l-1.6-1.6" stroke-linecap="round"/></svg>',
  beads:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="7.2" stroke-dasharray="2.4 2.6"/><circle cx="12" cy="3.4" r="1.6"/></svg>',
  shield:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 3.2 5.4 6v5.4c0 4.2 2.8 7.6 6.6 9.4 3.8-1.8 6.6-5.2 6.6-9.4V6z" stroke-linejoin="round"/><path d="M9.3 12.1l2 2 3.5-3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  dua:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M8 13.5V6.2a1.4 1.4 0 0 1 2.8 0v5.1" stroke-linecap="round"/><path d="M10.8 11V5.4a1.4 1.4 0 0 1 2.8 0v5.6" stroke-linecap="round"/><path d="M13.6 11V6.6a1.4 1.4 0 0 1 2.8 0V13" stroke-linecap="round"/><path d="M16.4 9.8a1.4 1.4 0 0 1 2.8 0v3.6c0 4.1-2.9 7.1-7 7.1s-6.2-2.4-6.2-5.4v-2.2" stroke-linecap="round"/></svg>',
  ruqya:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M6.3 14.2v-1.5C6.3 8.6 8.8 5.9 12 5.9s5.7 2.7 5.7 6.8v1.5" stroke-linecap="round"/><rect x="4" y="13.2" width="3.8" height="6.2" rx="1.9"/><rect x="16.2" y="13.2" width="3.8" height="6.2" rx="1.9"/></svg>',
  nafs:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 20.2c-4.2-2.6-7.2-5.6-7.2-9A4.4 4.4 0 0 1 12 8.4a4.4 4.4 0 0 1 7.2 2.8c0 3.4-3 6.4-7.2 9z" stroke-linejoin="round"/><path d="M12 8.4V5.2" stroke-linecap="round"/></svg>',
  share:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="17.5" cy="6" r="2.6"/><circle cx="6.5" cy="12" r="2.6"/><circle cx="17.5" cy="18" r="2.6"/><path d="M8.9 10.7l6.3-3.4M8.9 13.3l6.3 3.4" stroke-linecap="round"/></svg>',
  book2:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v15H6.5A2.5 2.5 0 0 0 4 20.5z" stroke-linejoin="round"/><path d="M8.2 7h7.2M8.2 10.4h5" stroke-linecap="round"/></svg>'
};

/* ============================ أيقونات مرسومة (Illustrated icons) ============================ */
/* أيقونة لكل قسم: بلاطة مستديرة بلون من ألوان ديننا + رسمة مسطحة بسيطة،
   نفس المقاس ونفس سماكة الخط في كل الأيقونات. */
var TILE_E='#0C4A42', TILE_G='#E8A33D', TILE_I='#FFF6E0';
function tile(fill,op){ return '<rect x="1" y="1" width="46" height="46" rx="15" fill="'+fill+'" fill-opacity="'+(op||'.14')+'"/>'; }
var IL = {
  quran:'<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="مصحف مفتوح">'+
    '<path d="M5.5 37c6.2-2.8 12.7-2.6 18.5 1 5.8-3.6 12.3-3.8 18.5-1V12.8c-6.2-2.8-12.7-2.6-18.5 1-5.8-3.6-12.3-3.8-18.5-1z" fill="#08332E" stroke="#E8A33D" stroke-width="1.8" stroke-linejoin="round"/>'+
    '<path d="M9.2 35.2c4.9-2.1 9.9-2 14.8.9 4.9-2.9 9.9-3 14.8-.9V15.4c-4.9-2.1-9.9-2-14.8.9-4.9-2.9-9.9-3-14.8-.9z" fill="#FFF6E0"/>'+
    '<path d="M24 16.3v19.8" stroke="#E8A33D" stroke-width="1.8" stroke-linecap="round"/>'+
    '<path d="M12.6 20.2c2.9-1 5.7-.9 8.2.3M12.6 24.4c2.9-1 5.7-.9 8.2.3M12.6 28.6c2.9-1 5.7-.9 8.2.3" stroke="#0C4A42" stroke-width="1.7" fill="none" stroke-linecap="round" opacity=".6"/>'+
    '<path d="M27.2 20.5c2.5-1.2 5.3-1.3 8.2-.3M27.2 24.7c2.5-1.2 5.3-1.3 8.2-.3M27.2 28.9c2.5-1.2 5.3-1.3 8.2-.3" stroke="#0C4A42" stroke-width="1.7" fill="none" stroke-linecap="round" opacity=".6"/>'+
    '<path d="M24 6.2l2.1 3-2.1 3-2.1-3z" fill="#F2B84B"/>'+
    '<path d="M21.4 37.4h5.2v7.4L24 42.4l-2.6 2.4z" fill="#E8A33D" stroke="#08332E" stroke-width=".9" stroke-linejoin="round"/></svg>',
  adhkar:'<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">'+tile(TILE_E,'.08')+
    '<mask id="adm"><rect width="48" height="48" fill="#000"/><circle cx="23" cy="26" r="10" fill="#fff"/><circle cx="28.5" cy="21.5" r="9" fill="#000"/></mask>'+
    '<rect width="48" height="48" fill="#E8A33D" mask="url(#adm)"/>'+
    '<path d="M33 13.5l1.2 2.7 2.7 1.2-2.7 1.2-1.2 2.7-1.2-2.7-2.7-1.2 2.7-1.2z" fill="#E8A33D"/>'+
    '<circle cx="37" cy="24" r="1.4" fill="#E8A33D"/></svg>',
  prayer:'<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">'+tile(TILE_E,'.07')+
    '<path d="M13 33V25.5a11 11 0 0 1 22 0V33z" fill="#FFF6E0" stroke="#0C4A42" stroke-width="1.7" stroke-linejoin="round"/>'+
    '<path d="M19 33v-5.4a5 5 0 0 1 10 0V33" fill="#0C4A42" fill-opacity=".16"/>'+
    '<path d="M24 12c-2.3 2.4-3.4 3.9-3.4 5.2a3.4 3.4 0 0 0 6.8 0c0-1.3-1.1-2.8-3.4-5.2z" fill="#E8A33D"/>'+
    '<rect x="9" y="33" width="30" height="3.2" rx="1.6" fill="#E8A33D"/></svg>',
  learn:'<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">'+tile(TILE_G,'.18')+
    '<rect x="13.5" y="11" width="21" height="27" rx="3" fill="#FFF6E0" stroke="#0C4A42" stroke-width="1.7"/>'+
    '<path d="M20 11h7v12.5l-3.5-2.8-3.5 2.8z" fill="#E8A33D"/>'+
    '<path d="M18 30h12" stroke="#0C4A42" stroke-width="1.5" stroke-linecap="round" opacity=".4"/></svg>',
  stories:'<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">'+tile(TILE_G,'.18')+
    '<path d="M12 32.5c4.6-1.9 8.2-1.5 11 .9 2.8-2.4 6.4-2.8 11-.9V16.3c-4.6-1.9-8.2-1.5-11 .9-2.8-2.4-6.4-2.8-11-.9z" fill="#FFF6E0" stroke="#0C4A42" stroke-width="1.6" stroke-linejoin="round"/>'+
    '<path d="M23 17.2v16.2" stroke="#0C4A42" stroke-width="1.5" stroke-linecap="round"/>'+
    '<path d="M12 35.4c4.6-1.9 8.2-1.5 11 .9 2.8-2.4 6.4-2.8 11-.9" fill="none" stroke="#E8A33D" stroke-width="2.2" stroke-linecap="round"/>'+
    '<path d="M33.5 12.2l.9 2 2 .9-2 .9-.9 2-.9-2-2-.9 2-.9z" fill="#E8A33D"/></svg>'+tile(TILE_E,'.08')+
    '<path d="M14 12h16a4 4 0 0 1 4 4v20a4 4 0 0 1-4 4H14z" fill="#0C4A42"/>'+
    '<path d="M14 12v28" stroke="#E8A33D" stroke-width="2.4" stroke-linecap="round"/>'+
    '<path d="M27 18l1.7 3.7 4 .4-3 2.8.8 3.9-3.5-2-3.5 2 .8-3.9-3-2.8 4-.4z" fill="#E8A33D"/></svg>',
  quiz:'<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">'+tile(TILE_G,'.18')+
    '<rect x="14" y="12" width="20" height="26" rx="3.4" fill="#FFF6E0" stroke="#0C4A42" stroke-width="1.7"/>'+
    '<rect x="19" y="9" width="10" height="5.4" rx="2.4" fill="#E8A33D"/>'+
    '<path d="M19 26.5l3.4 3.4L29.5 22" stroke="#0C4A42" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  dua:'<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">'+tile(TILE_G,'.18')+
    '<path d="M24 34s-9.5-5.9-9.5-12A5.9 5.9 0 0 1 24 18.2a5.9 5.9 0 0 1 9.5 3.8C33.5 28.1 24 34 24 34z" fill="#E8A33D"/>'+
    '<path d="M15 14.5l.9 2 2 .9-2 .9-.9 2-.9-2-2-.9 2-.9z" fill="#0C4A42" fill-opacity=".55"/>'+
    '<circle cx="33.5" cy="15" r="1.5" fill="#0C4A42" fill-opacity=".45"/></svg>',
  nafs:'<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">'+tile(TILE_E,'.08')+
    '<path d="M22.6 12.6c4.6 0 8 3.2 8 7.6 0 2.4-.9 4.1-2.4 5.4-.9.8-1.4 1.5-1.4 2.7v1.1h-5.6v-2.2c0-1.2-.5-1.9-1.4-2.7-1.7-1.5-2.4-3.2-2.4-5.3 0-4.2 2.9-6.6 5.2-6.6z" fill="#FFF6E0" stroke="#0C4A42" stroke-width="1.7" stroke-linejoin="round"/>'+
    '<path d="M23.2 16.2c2.2 0 3.8 1.4 3.8 3.6" stroke="#0C4A42" stroke-width="1.3" stroke-linecap="round" opacity=".4"/>'+
    '<path d="M10.5 34.6h5.4l2.3-4.8 3 8.2 2.6-4.9h5.3" stroke="#E8A33D" stroke-width="2.3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  sprout:'<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">'+tile(TILE_G,'.18')+
    '<path d="M24 35V21.5" stroke="#0C4A42" stroke-width="1.9" stroke-linecap="round"/>'+
    '<path d="M24.4 22.4c0-5 3.6-8.6 9.1-8.6 0 5-3.7 8.6-9.1 8.6z" fill="#E8A33D"/>'+
    '<path d="M23.6 27.6c0-4.3-3.1-7.4-7.7-7.4 0 4.3 3.1 7.4 7.7 7.4z" fill="#0C4A42" fill-opacity=".5"/>'+
    '<path d="M15 35.6h18" stroke="#0C4A42" stroke-width="1.8" stroke-linecap="round" opacity=".45"/></svg>',
  beads:'<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">'+tile(TILE_G,'.18')+
    '<circle cx="24" cy="23" r="9.5" fill="none" stroke="#0C4A42" stroke-width="1.6" stroke-opacity=".35"/>'+
    '<g fill="#E8A33D"><circle cx="24" cy="13.5" r="2.5"/><circle cx="31" cy="16" r="2.5"/><circle cx="34" cy="23" r="2.5"/><circle cx="31" cy="30" r="2.5"/><circle cx="24" cy="32.5" r="2.5"/><circle cx="17" cy="30" r="2.5"/><circle cx="14" cy="23" r="2.5"/><circle cx="17" cy="16" r="2.5"/></g>'+
    '<path d="M24 35v4" stroke="#0C4A42" stroke-width="1.6" stroke-linecap="round"/></svg>',
  sun:'<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">'+tile(TILE_G,'.18')+
    '<circle cx="24" cy="24" r="8" fill="#E8A33D"/>'+
    '<g stroke="#E8A33D" stroke-width="2" stroke-linecap="round"><path d="M24 9.5v3.6M24 34.9v3.6M9.5 24h3.6M34.9 24h3.6M14.6 14.6l2.6 2.6M30.8 30.8l2.6 2.6M33.4 14.6l-2.6 2.6M17.2 30.8l-2.6 2.6"/></g></svg>',
  book2:'<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">'+tile(TILE_E,'.08')+
    '<path d="M12 13.5A3.5 3.5 0 0 1 15.5 10H36v24H15.5A3.5 3.5 0 0 0 12 37.5z" fill="#FFF6E0" stroke="#0C4A42" stroke-width="1.7" stroke-linejoin="round"/>'+
    '<path d="M18 17h11M18 22h8" stroke="#0C4A42" stroke-width="1.6" stroke-linecap="round" opacity=".55"/></svg>',
  shield:'<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">'+tile(TILE_E,'.08')+
    '<path d="M24 11.5l9.5 3.6v8.2c0 6-3.9 10.6-9.5 13-5.6-2.4-9.5-7-9.5-13v-8.2z" fill="#FFF6E0" stroke="#0C4A42" stroke-width="1.7" stroke-linejoin="round"/>'+
    '<path d="M24 17.6v9.2M19.4 22.2h9.2" stroke="#E8A33D" stroke-width="2.4" stroke-linecap="round"/>'+
    '<circle cx="24" cy="22.2" r="3.1" fill="none" stroke="#0C4A42" stroke-width="1.2" opacity=".45"/></svg>'+tile(TILE_G,'.18')+
    '<path d="M24 11l10 3.4v9c0 6.4-4.2 11.4-10 13.6-5.8-2.2-10-7.2-10-13.6v-9z" fill="#FFF6E0" stroke="#0C4A42" stroke-width="1.7" stroke-linejoin="round"/>'+
    '<path d="M24 18l1.8 3.9 4.2.5-3.1 2.9.8 4.1-3.7-2.1-3.7 2.1.8-4.1-3.1-2.9 4.2-.5z" fill="#E8A33D"/></svg>',
  ruqya:'<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">'+tile('#0E6B63','.22')+'<path d="M12.6 27.4v-3.1c0-6.6 4.9-11.6 11.4-11.6s11.4 5 11.4 11.6v3.1" fill="none" stroke="#E8A33D" stroke-width="2.6" stroke-linecap="round"/>'+'<rect x="8.4" y="25.2" width="7.4" height="11.4" rx="3.7" fill="#E8A33D"/>'+'<rect x="32.2" y="25.2" width="7.4" height="11.4" rx="3.7" fill="#E8A33D"/>'+'<path d="M35.9 30.6h-1.2M13.3 30.6h1.2" stroke="#0C4A42" stroke-width="1.6" stroke-linecap="round" opacity=".45"/></svg>',
  home:'<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">'+tile(TILE_E,'.08')+
    '<path d="M12 24.5 24 14l12 10.5V35a1.5 1.5 0 0 1-1.5 1.5h-21A1.5 1.5 0 0 1 12 35z" fill="#FFF6E0" stroke="#0C4A42" stroke-width="1.7" stroke-linejoin="round"/>'+
    '<path d="M21 36.5v-7h6v7" fill="#E8A33D"/></svg>',
  habits:'<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">'+tile(TILE_G,'.18')+
    '<rect x="15" y="11" width="19" height="26" rx="4" fill="#FFF6E0" stroke="#0C4A42" stroke-width="1.7"/>'+
    '<path d="M15 17h-3M15 24h-3M15 31h-3" stroke="#0C4A42" stroke-width="1.7" stroke-linecap="round"/>'+
    '<path d="M24.5 29s-5-3.2-5-6.2a2.9 2.9 0 0 1 5-1.8 2.9 2.9 0 0 1 5 1.8c0 3-5 6.2-5 6.2z" fill="#E8A33D"/></svg>',
  more:'<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">'+tile(TILE_G,'.18')+
    '<g fill="#0C4A42"><circle cx="16" cy="24" r="2.6"/><circle cx="24" cy="24" r="2.6" fill="#E8A33D"/><circle cx="32" cy="24" r="2.6"/></g></svg>'
};
IL.tasbih=IL.beads; IL.moon=IL.adhkar;

/* ============================ إطار الصفحة ============================ */
var APP_URL='https://abdalrahmanhamdy246-blip.github.io/deenna/';
var FEEDBACK_URL='https://docs.google.com/forms/d/e/1FAIpQLSdR2r9z8HFgIzqMnyE9NF-x-6rkRdckrj6Y9X9TJ0W85-TH1Q/viewform';
function shareApp(){
  var msg='جرّب تطبيق «ديننا»: مواقيت الصلاة والأذان، القرآن والمصحف، الأذكار، إذاعات القرآن، وعِظني — مجانًا وبدون إعلانات. شارك ولك الأجر 🌿';
  if(navigator.share){
    navigator.share({title:'ديننا',text:msg,url:UPTODOWN_URL}).catch(function(){});
    return;
  }
  var full=msg+'\nحمّله من Uptodown: '+UPTODOWN_URL+'\nأو افتحه من المتصفح: '+APP_URL;
  if(navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(full).then(function(){ toast('الرابط اتنسخ — ابعته لأي حد'); })
      .catch(function(){ fallbackCopy(full); });
    return;
  }
  fallbackCopy(full);
}
function fallbackCopy(txt){
  try{
    var t=document.createElement('textarea'); t.value=txt; t.setAttribute('readonly','');
    t.style.position='fixed'; t.style.top='-1000px'; document.body.appendChild(t);
    t.select(); document.execCommand('copy'); t.remove();
    toast('الرابط اتنسخ — ابعته لأي حد');
  }catch(e){ toast('رابط Uptodown: '+UPTODOWN_URL); }
}
var FQ=(function(){ try{ var v=getComputedStyle(document.documentElement).getPropertyValue('--font-quran').trim(); return v||'serif'; }catch(e){ return 'serif'; } })();
var LOGO='deenna-logo.png?v=220';
function topbar(title, sub, opts){
  opts = opts||{};
  var right = opts.back
    ? '<button class="iconbtn" data-act="back" aria-label="رجوع">'+IC.back+'</button>'+
      '<div class="brand" style="margin-inline-start:6px"><span><span class="bt">'+esc(title||'ديننا')+'</span>'+
      (sub?'<span class="bs">'+esc(sub)+'</span>':'')+'</span></div>'
    : '<div class="brand"><span class="mark"><img src="'+LOGO+'" alt="ديننا"></span>'+
      '<span><span class="bt">'+esc(title||'ديننا')+'</span>'+(sub?'<span class="bs">'+esc(sub)+'</span>':'')+'</span></div>';
  var left = opts.left||'';
  if(!opts.noGear) left += '<button class="iconbtn" data-act="go" data-href="#/settings" aria-label="الإعدادات">'+IC.gear+'</button>';
  return '<div class="topbar">'+right+'<div class="spacer"></div>'+left+'</div>';
}
function navBar(active){
  if(['home','quran','adhkar','prayer','more'].indexOf(active)===-1) active='more';
  var items=[
    ['#/home','home','الرئيسية'],['#/quran','quran','القرآن'],['#/adhkar','adhkar','الأذكار'],
    ['#/prayer','prayer','الصلاة'],['#/more','more','المزيد']
  ];
  var h='<div class="nav-inner">';
  for(var i=0;i<items.length;i++){
    var it=items[i];
    h+='<a href="'+it[0]+'" class="'+(active===it[1]?'on':'')+'"'+(active===it[1]?' aria-current="page"':'')+'><span class="tabic">'+(IL[it[1]]||IC[it[1]])+'</span><span>'+it[2]+'</span></a>';
  }
  h+='</div>';
  navEl.innerHTML=h;
}
/* v196: تابات الأذكار بروح المرجع، بهوية ديننا الداكنة */
function adhTabs(active){
  var t=[['#/adhkar/29','morning','أذكار الصباح'],['#/adhkar/30','evening','أذكار المساء'],
         ['#/adhkar/25','prayer','أذكار الصلاة'],['#/tasbih','tasbih','السبحة']];
  var h='<div class="sectabs" role="tablist" aria-label="أقسام الأذكار">';
  for(var i=0;i<t.length;i++) h+='<a role="tab" href="'+t[i][0]+'" class="'+(active===t[i][1]?'on':'')+'"'+(active===t[i][1]?' aria-selected="true"':'')+'>'+t[i][2]+'</a>';
  return h+'</div>';
}
var QUIET='<div class="quiet"><div class="line">لا تنسوني من صالح دعائكم</div><div class="sig">أخوكم عبدالرحمن حمدي</div></div>';

/* ============================ الرئيسية ============================ */
var SWAPSVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12a8 8 0 0 1-13.7 5.7"/><path d="M4 12a8 8 0 0 1 13.7-5.7"/><path d="M18 2v4h-4"/><path d="M6 22v-4h4"/></svg>';
var PINSVG='<svg class="pin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11z"/><circle cx="12" cy="10" r="2.4"/></svg>';

/* ============================ صوت نقر خفيف ============================ */
/* نغمة قصيرة من WebAudio (مش موسيقى): نقرة واحدة قصيرة جدًا. مفيش أي ملف صوتي
   ومفيش لحن — تقدر تكتمها من الإعدادات. */
var SFX_C=null;
function tapSfx(){
  if(S.sfx!==true) return;
  try{
    var AC=window.AudioContext||window.webkitAudioContext; if(!AC) return;
    if(!SFX_C) SFX_C=new AC();
    if(SFX_C.state==='suspended'){ try{ SFX_C.resume(); }catch(e){} }
    var t=SFX_C.currentTime;
    var o=SFX_C.createOscillator(), g=SFX_C.createGain();
    o.type='sine'; o.frequency.setValueAtTime(1180,t); o.frequency.exponentialRampToValueAtTime(760,t+0.045);
    g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(0.055,t+0.006);
    g.gain.exponentialRampToValueAtTime(0.0001,t+0.055);
    o.connect(g); g.connect(SFX_C.destination); o.start(t); o.stop(t+0.07);
  }catch(e){}
}

function isNewUser(){ return !hasPlace() && !P.lastRead; }

/* ===== v197 إضافات معتمدة: بحث سريع، ورد اليوم، تنبيهات، أعمالي ===== */
function flagGet(k,def){ try{ var v=localStorage.getItem(k); return v===null?def:v!=='0'; }catch(e){ return def; } }
function flagSet(k,v){ try{ localStorage.setItem(k,v?'1':'0'); }catch(e){} }
function dhikrSettings(){
  try{ var d=JSON.parse(localStorage.getItem('deenna.dhikrReminders')||'{}')||{};
    return {on:d.on!==false,mins:[15,30,60].indexOf(+d.mins)>-1?+d.mins:15,quiet:d.quiet!==false,dnd:d.dnd===true};
  }catch(e){ return {on:true,mins:15,quiet:true,dnd:false}; }
}
function syncNotifBridge(){
  var d=dhikrSettings();
  try{ if(window.DeennaAndroid&&DeennaAndroid.setDhikrReminders)
    DeennaAndroid.setDhikrReminders(JSON.stringify(d)); }catch(e){}
  try{ if(window.DeennaAndroid&&DeennaAndroid.setNotificationSettings)
    DeennaAndroid.setNotificationSettings(JSON.stringify({
      adhan:S.adhan!==false, dhikr:d,
      extra_pre:flagGet('deenna.push.pre',true),
      extra_morning:flagGet('deenna.push.morning',true),
      extra_evening:flagGet('deenna.push.evening',true),
      extra_friday:flagGet('deenna.friday.reminder',true),
      extra_fasting:flagGet('deenna.push.fasting',true)
    })); }catch(e){}
  try{ if(window.DeennaPush&&window.DeennaPush.sync) window.DeennaPush.sync(); }catch(e){}
}
function notifRow(key,title,sub,on){
  return '<div class="row"><span><span class="t">'+esc(title)+'</span><br><span class="s">'+esc(sub)+'</span></span>'+
    '<button class="btn '+(on?'':'ghost')+'" style="margin-inline-start:auto" data-act="notif-toggle" data-k="'+key+'" aria-pressed="'+(on?'true':'false')+'">'+(on?'شغالة ✓':'مقفولة')+'</button></div>';
}
function viewNotifications(){
  navBar('more');
  var perm=('Notification' in window)?Notification.permission:'unsupported';
  var permTxt=perm==='granted'?'إشعارات النظام مسموحة ✅':perm==='denied'?'إشعارات النظام محظورة — اسمح بيها من إعدادات المتصفح أو الموبايل':'لسه ما سمحتش بإشعارات النظام';
  var native=!!(window.DeennaAndroid||window.DeennaNative);
  var d=dhikrSettings();
  var h=topbar('التنبيهات والأذان','كل التنبيهات في مكان واحد',{back:true});
  h+='<div class="card"><div class="card-h"><span class="dot"></span>حالة الأذونات</div>'+
     '<div class="small">'+permTxt+'</div>'+
     '<div class="small" style="margin-top:6px">'+(native?'أنت جوه نسخة الأندرويد: التنبيهات والأذان بيشتغلوا من الموبايل نفسه والتطبيق مقفول، بشرط أذونات الإشعارات والمنبهات الدقيقة والبطارية.':'من المتصفح: فعّل التنبيهات من صفحة الصلاة.')+'</div>'+
     '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">'+
     (perm==='default'?'<button class="btn" data-act="notif-perm">فعّل إشعارات النظام</button>':'')+
     (native?'<button class="btn" data-act="notif-native">افتح إعدادات أندرويد للتنبيهات</button>':'')+
     '<button class="btn ghost" data-act="notif-test">جرّب تذكير ذكر دلوقتي</button></div></div>';
  h+='<div class="card"><div class="card-h"><span class="dot"></span>الصلاة والأذان</div>'+
     notifRow('adhan','الأذان وقت الصلاة','أذان كامل بصوت المؤذن المختار من الإعدادات',S.adhan!==false)+
     notifRow('pre','تنبيه قبل الصلاة','قبل كل صلاة بربع ساعة',flagGet('deenna.push.pre',true))+
     notifRow('friday','تذكير صلاة الجمعة','الخميس بالليل، والجمعة الصبح مع سورة الكهف والصلاة على النبي ﷺ',flagGet('deenna.friday.reminder',true))+
     '</div>';
  h+='<div class="card"><div class="card-h"><span class="dot"></span>الأذكار والورد</div>'+
     notifRow('dhikr','تذكيرات الذكر','ذكر دوّار مع الصلاة على النبي ﷺ — كل '+arNum(d.mins)+' دقيقة',d.on)+
     '<div style="display:flex;gap:8px;margin:10px 0;flex-wrap:wrap" role="group" aria-label="فترة تذكير الذكر">'+
     [15,30,60].map(function(m){return '<button class="thbtn'+(d.mins===m?' on':'')+'" data-act="notif-dhmins" data-v="'+m+'">كل '+arNum(m)+' دقيقة</button>';}).join('')+'</div>'+
     notifRow('dhquiet','هدوء بالليل','مفيش تذكيرات ذكر من ١١ مساءً لـ ٦ صباحًا',d.quiet)+
     notifRow('dnd','عدم الإزعاج أثناء الصلاة','يكتم تذكيرات الذكر وقت الصلاة وبعدها بربع ساعة',d.dnd)+
     notifRow('morning','أذكار الصباح','بعد الفجر بنص ساعة',flagGet('deenna.push.morning',true))+
     notifRow('evening','أذكار المساء','بعد العصر بنص ساعة',flagGet('deenna.push.evening',true))+
     notifRow('fasting','تنبيه الصيام','الليلة اللي قبل يوم الصيام السنة',flagGet('deenna.push.fasting',true))+
     '</div>';
  h+='<div class="note">أي تغيير هنا بيتحفظ على جهازك وبيتزامن مع نسخة الأندرويد.</div>';
  appEl.innerHTML=h;
}
function homeWirdCard(){
  var k=(P&&P.khamsa&&typeof P.khamsa==='object')?P.khamsa:null;
  var today=(k&&k.d===todayKey());
  var cur=today?Math.max(0,+((k.c||{}).quran)||0):0;
  var tg=Math.max(1,+(((k||{}).t||{}).quran)||1);
  var pct=Math.min(100,Math.round(cur/tg*100));
  var mark=pmLast();
  var cont=mark?{href:'#/mushaf/'+mark.page,label:'أكمل من صفحة '+arNum(mark.page)}
    :(P.lastRead?{href:'#/quran/'+P.lastRead.s,label:'أكمل القراءة'}:{href:'#/quran',label:'ابدأ القراءة'});
  return '<div class="card wird-home"><div class="row" style="border-bottom:0;padding-bottom:2px">'+
    '<span><span class="t">ورد القرآن النهاردة</span><br><span class="s">'+
    (cur>0?('سجلت '+khQFmt(cur,khQUnit(k))+' من '+khQFmt(tg,khQUnit(k))):'لسه ما سجلتش ورد قرآن النهاردة — الهدف '+khQFmt(tg,khQUnit(k)))+
    '</span></span><span class="wird-pct num">'+arNum(pct)+'٪</span></div>'+
    '<div class="wird-bar" aria-hidden="true"><span style="width:'+pct+'%"></span></div>'+
    '<div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">'+
    '<a class="btn" href="'+cont.href+'" style="flex:1;text-align:center;text-decoration:none">'+cont.label+'</a>'+
    '<a class="btn ghost" href="#/wird/khamsa" style="flex:1;text-align:center;text-decoration:none">الأوراد الخمسة</a></div></div>';
}
function homeSearchHtml(){
  return '<div class="home-search"><label class="search home-search-box"><span aria-hidden="true">🔍</span>'+
   '<input id="home-search" type="search" placeholder="دوّر على قسم أو سورة أو ذكر…" aria-label="بحث سريع في ديننا" autocomplete="off"></label>'+
   '<div id="home-search-results" class="home-search-results" hidden></div></div>';
}
function bindHomeSearch(){
  var inp=document.getElementById('home-search'), box=document.getElementById('home-search-results');
  if(!inp||!box) return;
  var sections=[];
  MORE_GROUPS.forEach(function(g){ g[1].forEach(function(r){ sections.push({t:r[2],s:r[3],href:r[0],kind:'قسم'}); }); });
  [['التنبيهات والأذان','كل التنبيهات في مكان واحد','#/notifications'],
   ['إذاعات القرآن','مكة والقاهرة وإذاعات القراء','#/radio'],
   ['المصحف الشريف','صفحات المصحف والعلامة','#/mushaf/1'],
   ['السبحة الإلكترونية','عدّاد التسبيح','#/tasbih'],
   ['اتجاه القبلة ومواقيت الصلاة','الصلاة القادمة والقبلة','#/prayer'],
   ['مفكرتي','مهام اليوم وتدويناتك على جهازك','#/notebook'],
   ['ورد سورة البقرة','خطة يومية لقراءة البقرة وتتبع التقدم','#/baqara'],
   ['قضاء الصلوات الفائتة','حاسبة ومتابعة القضاء','#/qada'],
   ['المفضلة','كل اللي علّمته بقلب','#/favorites'],
   ['أموالي','دخل ومصروف ورصيد','#/money'],
   ['أعمالي','قولها وتُرْجُمان وقناة الباشمترجم','#/works']
  ].forEach(function(r){ sections.push({t:r[0],s:r[1],href:r[2],kind:'قسم'}); });
  var surahs=null, adhkar=null, loading=false;
  function ensure(){
    if(loading||(surahs&&adhkar)) return; loading=true;
    Promise.all([qmeta().catch(function(){return null;}),adhkarData().catch(function(){return null;})]).then(function(res){
      if(res[0]&&res[0].meta) surahs=res[0].meta.map(function(m,i){return {t:'سورة '+m.name,s:'السورة '+arNum(i+1)+' · '+arNum(m.count)+' آية',href:'#/quran/'+(i+1)+'~1',kind:'سورة'};});
      if(res[1]) adhkar=res[1].map(function(d){return {t:d.title,s:'أذكار — اضغط وابدأ العدّ',href:'#/adhkar/'+d.id,kind:'ذكر'};});
      loading=false; draw();
    });
  }
  function draw(){
    var q=normAr(inp.value||'');
    if(q.length<2){ box.hidden=true; box.innerHTML=''; return; }
    ensure();
    var all=sections.concat(surahs||[]).concat(adhkar||[]);
    var hits=all.filter(function(x){ return normAr(x.t+' '+x.s).indexOf(q)>-1; }).slice(0,8);
    box.hidden=false;
    box.innerHTML=hits.length?hits.map(function(x){
      return '<a class="home-search-hit" href="'+x.href+'"><span><b>'+esc(x.t)+'</b><i>'+esc(x.s)+'</i></span><em>'+x.kind+'</em></a>';
    }).join(''):'<div class="home-search-empty">مفيش نتيجة بالاسم ده — جرّب كلمة أقصر.</div>';
  }
  inp.addEventListener('input',draw);
  inp.addEventListener('focus',ensure);
}


/* ===== v225 «سماء حية»: بطاقات سريعة + إذاعة مميزة + حالة اليوم + آية اليوم ===== */
function homeRadioHtml(){
  var qp=window.__QP, now=qp&&qp.nowPlaying?qp.nowPlaying():null;
  var last=qp&&qp.lastRadio?qp.lastRadio():null;
  var sub, live, btn;
  if(now){ sub='شغالة دلوقتي: '+(now.label||'إذاعة القرآن'); live='<span class="r-live on">🔴 بث مباشر شغال</span>';
    btn='<button class="r-btn stop" id="home-radio-btn" type="button">⏹ إيقاف</button>'; }
  else if(last&&last.url){ sub='أكمل الاستماع: '+(last.label||'آخر إذاعة'); live='<span class="r-live">🔴 بث مباشر</span>';
    btn='<button class="r-btn" id="home-radio-btn" type="button">▶ شغّل</button>'; }
  else { sub='مكة والقاهرة وكل القراء'; live='<span class="r-live">🔴 بث مباشر</span>';
    btn='<button class="r-btn" id="home-radio-btn" type="button">▶ شغّل</button>'; }
  return '<div class="radio225" role="region" aria-label="إذاعات القرآن">'+
    '<a href="#/radio" style="display:flex;align-items:center;gap:13px;flex:1;min-width:0;text-decoration:none;color:inherit">'+
    '<span class="r-ico" aria-hidden="true">📻</span><span class="r-tx"><b>إذاعات القرآن</b><i>'+esc(sub)+'</i>'+live+'</span></a>'+btn+'</div>';
}
function bindHomeRadio(){
  var b=document.getElementById('home-radio-btn'); if(!b) return;
  b.onclick=function(){
    var qp=window.__QP; if(!qp) return;
    var now=qp.nowPlaying?qp.nowPlaying():null;
    if(now){ qp.stopAudio(); }
    else{
      var last=qp.lastRadio?qp.lastRadio():null;
      if(last&&last.url) qp.play(last.url,last.label||'آخر إذاعة');
      else qp.play('https://live.kwikmotion.com/sbrksaquranradiolive/ksaquranradio/playlist.m3u8','إذاعة القرآن الكريم من مكة المكرمة');
    }
    setTimeout(function(){
      var box=document.getElementById('home-radio');
      if(box){ box.innerHTML=homeRadioHtml(); bindHomeRadio(); }
    },350);
  };
}
function homeQuickHtml(){
  var hour=new Date().getHours();
  var morning=hour<15;
  var k=(P&&P.khamsa&&typeof P.khamsa==='object')?P.khamsa:null;
  var today=(k&&k.d===todayKey());
  var cur=today?Math.max(0,+((k.c||{}).quran)||0):0;
  var tg=Math.max(1,+(((k||{}).t||{}).quran)||1);
  var wirdSub=cur>0?('سجلت '+khQFmt(cur,khQUnit(k))+' من '+khQFmt(tg,khQUnit(k))):('الهدف: '+khQFmt(tg,khQUnit(k)));
  var cont=P.lastRead?('#/quran/'+P.lastRead.s):'#/quran';
  var tasks=[]; try{ tasks=JSON.parse(localStorage.getItem('deenna.tasks.v1')||'[]')||[]; }catch(e){}
  var tk=todayKey(), tt=tasks.filter(function(t){return t.date===tk;});
  var doneN=tt.filter(function(t){return t.done;}).length;
  var taskSub=tt.length?('خلصت '+arNum(doneN)+' من '+arNum(tt.length)+' مهمة النهاردة'):'مهام وورد سورة البقرة';
  function q(href,ico,t,sub){ return '<a href="'+href+'"><span class="q-ico" aria-hidden="true">'+ico+'</span><b>'+t+'</b><i>'+esc(sub)+'</i></a>'; }
  return '<div class="quick225">'+
    q(cont,'📖','ورد القرآن',wirdSub)+
    q(morning?'#/adhkar/29':'#/adhkar/30',morning?'🌿':'🌙',morning?'أذكار الصباح':'أذكار المساء','كمّل من حيث وقفت')+
    q('#/notebook','✍️','مفكرتي',taskSub)+
    q('#/prayer','🕌','مواقيت الصلاة',hasPlace()?('كل مواقيت '+placeName()):'حدّد مدينتك الأول')+
    '</div>';
}
function homeStatusHtml(){
  var k=(P&&P.khamsa&&typeof P.khamsa==='object')?P.khamsa:null;
  var today=(k&&k.d===todayKey());
  var cur=today?Math.max(0,+((k.c||{}).quran)||0):0;
  var tg=Math.max(1,+(((k||{}).t||{}).quran)||1);
  var wpct=Math.min(100,Math.round(cur/tg*100));
  var tasks=[]; try{ tasks=JSON.parse(localStorage.getItem('deenna.tasks.v1')||'[]')||[]; }catch(e){}
  var tk=todayKey(), tt=tasks.filter(function(t){return t.date===tk;});
  var doneN=tt.filter(function(t){return t.done;}).length;
  return '<div class="status225" aria-label="حالة اليوم">'+
    '<a href="#/wird/khamsa"><b>'+arNum(wpct)+'٪</b><i>ورد القرآن</i></a>'+
    '<a href="#/adhkar"><b id="home-adhkar-pct">…</b><i>أذكار اليوم</i></a>'+
    '<a href="#/notebook"><b>'+arNum(doneN)+'/'+arNum(tt.length)+'</b><i>مهام النهاردة</i></a></div>';
}
function fillHomeStatus(){
  adhkarData().then(function(A){
    var el=document.getElementById('home-adhkar-pct'); if(!el) return;
    var morning=null,evening=null;
    for(var i=0;i<A.length;i++){ if(A[i].id===29)morning=A[i]; if(A[i].id===30)evening=A[i]; }
    var d=new Date().getHours()<15?morning:evening;
    if(!d){ el.textContent='—'; return; }
    var pct=d.items.length?Math.round(adhDoneCount(d)/d.items.length*100):0;
    el.textContent=arNum(pct)+'٪';
  }).catch(function(){ var el=document.getElementById('home-adhkar-pct'); if(el)el.textContent='—'; });
}
function fillHomeAyah(){
  dailyPick().then(function(D){
    var el=document.getElementById('home-ayah'); if(!el) return;
    el.innerHTML='<a class="ayah225" href="#/daily"><div class="a-h">آية اليوم</div>'+
      '<div class="a-t">﴿'+esc(D.ay.t)+'﴾</div>'+
      '<div class="a-s">سورة '+esc(D.ay.name)+' — الآية '+arNum(D.ay.a)+' · اضغط لحديث اليوم</div></a>';
  }).catch(function(){});
}

function viewHome(){
  navBar('home');
  var newUser=isNewUser();
  function hrow(href,ico,t,sub,id){
    return '<a class="hrow203" href="'+href+'"><span class="hr-ico">'+ico+'</span>'+
      '<span class="hr-tx"><b>'+t+'</b><i'+(id?' id="'+id+'"':'')+'>'+sub+'</i></span><span class="chev">‹</span></a>';
  }
  var day=[];
  if(!newUser && new Date().getDay()===5)
    day.push(hrow('#/quran/18',IL.quran,'سورة الكهف','جمعة مباركة — اقرأ سورة الكهف'));
  var _fc=newUser?null:fastCard(); if(_fc) day.push(hrow('#/fasting',IL.prayer,esc(_fc.t),esc(_fc.s)));
  if(P.lastRead) day.push(hrow('#/quran/'+P.lastRead.s,IL.quran,'تابع القراءة','', 'lr'));
  day.push(hrow('#/daily',IL.quran,'آية اليوم وحديث اليوم','تتغيّر كل يوم'));
  day.push(hrow('#/adhkar',IL.adhkar,'أذكار الصباح والمساء','حصن المسلم والعدّاد'));
  day.push(hrow('#/izni',IL.izni,'عِظني','٥٦ مقطعًا صوتيًا وعظات عن التوبة'));
  if(!newUser){
    day.push(hrow('#/muhasaba',IL.prayer,'محاسبة النفس','صلواتك وصيامك وورد أذكارك'));
    day.push(hrow('#/quiz/daily',IL.quiz,'تحدي اليوم','٧ أسئلة من أقسام التطبيق'));
  }
  function tile(href,ico,t){
    return '<a class="htile203" href="'+href+'"><span class="ht-ico">'+ico+'</span><b>'+t+'</b></a>';
  }
  /* v203: رئيسية مبسطة بجد — بحث، صلاة، ورد، وكارتين مجمعين بس،
     وكل باقي الأقسام في «المزيد» من غير حذف أي راوت. */
  appEl.innerHTML = topbar('ديننا',(hasPlace()?placeName()+' · ':'')+(hijriTxt()||'قرآن وأذكار ومواقيت')) +
    (newUser?'<div class="note" style="margin:0 0 14px"><b>السلام عليكم ورحمة الله وبركاته.</b> حدّد مدينتك عشان مواقيت الصلاة والقبلة يبقوا على مكانك، وبعدين ابدأ بآية اليوم أو أذكار الصباح والمساء. باقي الأقسام كلها في «المزيد» تحت.</div>':'') +
    '<div id="hero"></div>' +
    '<div id="home-radio">'+homeRadioHtml()+'</div>' +
    homeQuickHtml() +
    homeStatusHtml() +
    '<div id="home-ayah"></div>' +
    homeSearchHtml() +
    '<div class="card hgroup203"><div class="hg-head"><b>يومك</b><a href="#/names">اسم الله اليوم ‹</a></div>' +
      day.join('') + '</div>' +
    '<div class="card hgroup203"><div class="hg-head"><b>أدواتي</b></div><div class="htiles203">' +
      tile('#/notebook',IL.habits,'مفكرتي') +
      tile('#/favorites',IL.dua,'المفضلة') +
      tile('#/qada',IL.prayer,'قضاء الصلوات') +
      tile('#/money',IL.quiz,'أموالي') +
    '</div></div>' +
    '<div class="hbottom203">' +
      '<a class="hall" href="#/more"><span>كل الأقسام</span><span class="chev">‹</span></a>' +
      '<a class="hall" href="#/works"><span>أعمالي ✨</span><span class="chev">‹</span></a>' +
      '<button class="hall share-home" data-act="shareapp"><span>شارك التطبيق 🌿</span><span class="chev">‹</span></button>' +
    '</div>';
  ptReady().then(function(){ var bs=document.querySelector('.brand .bs');
    if(bs&&hijriTxt()) bs.textContent=(hasPlace()?placeName()+' · ':'')+hijriTxt(); }).catch(function(){});
  bindHomeSearch();
  bindHomeRadio();
  fillHomeStatus();
  fillHomeAyah();
  fillHomeTracks();
  if(!newUser) fillNameDay();
  if(P.lastRead){
    qmeta().then(function(Q){
      var m=Q.meta[P.lastRead.s-1], e=document.getElementById('lr');
      if(e&&m) e.textContent='سورة '+m.name+' — من الآية '+arNum(P.lastRead.a||1);
    }).catch(function(){});
  }
  if(!hasPlace()){
    var hb=document.getElementById('hero');
    if(hb) hb.innerHTML='<div class="hero"><div class="pattern"></div><div class="top"><span class="label">مواقيت الصلاة</span></div>'+
      '<div class="row"><span class="name" style="font-size:20px">حدّد مكانك الأول</span></div>'+
      '<p style="color:rgba(245,241,232,.85);font-size:13px;line-height:1.8;margin:6px 0 12px">مش هنعرض مواقيت مدينة افتراضية. اختار مدينتك أو استخدم موقعك الحالي عشان المواقيت والقبلة يبقوا على مكانك فعلًا.</p>'+
      '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" data-act="geoloc">استخدم موقعي الحالي</button>'+
      '<button class="btn ghost" data-act="locsheet">اختر مدينتك</button></div></div>';
    if(!newUser) maybeLocSheet();
  } else timesNow().then(function(t){
    renderHero(t);
    timers.push(setInterval(function(){ renderHero(t); }, 20000));
  }).catch(function(){
    var h=document.getElementById('hero');
    if(h) h.innerHTML='<div class="hero"><div class="pattern"></div><div class="top"><span class="label">المواقيت</span></div>'+
      '<div class="row"><span class="name">—</span></div></div>';
  });
}
/* عدّاد الصلاة القادمة: بيتحدّث كل ثانية من الساعة نفسها (مش من عدّاد ناقص)،
   فلو التطبيق راح في الخلفية ورجع بيلاقي الرقم صح على طول. */
var HERO_T=null, HERO_S=null;
function heroStop(){ if(HERO_T){ clearInterval(HERO_T); HERO_T=null; } HERO_S=null; }
function heroTick(){
  var s=HERO_S; if(!s) return;
  if(!document.getElementById('hero')){ heroStop(); return; }
  var PT=window.PT; if(!PT) return;
  var now=new Date(), p=PT.tzParts(now, s.tz);
  var hNow=p ? (p.h+p.mi/60+p.s/3600) : (now.getHours()+now.getMinutes()/60+now.getSeconds()/3600);
  var rem=s.nx.at-hNow; if(s.nx.tomorrow) rem+=24;
  if(rem<=0){ heroStop(); timesNow().then(function(t){ renderHero(t); }).catch(function(){}); return; }
  var cd=document.getElementById('hcd');
  if(cd) cd.textContent='بعد '+PT.fmtRemaining(rem);
  var nextAt=s.nx.tomorrow ? (s.nx.at+24) : s.nx.at;
  var span=nextAt-s.prev; if(!(span>0)) span=1;
  var f=(hNow-s.prev)/span; if(f<0) f=0; if(f>1) f=1;
  var bi=document.getElementById('hbar');
  if(bi) bi.style.width=(f*100).toFixed(1)+'%';
  var orb=document.getElementById('sky-orb');
  if(orb){
    var ang=Math.PI*(1-f);
    orb.style.left=(50+40*Math.cos(ang)).toFixed(1)+'%';
    orb.style.top=(196-128*Math.sin(ang)).toFixed(1)+'px';
  }
}
function heroStart(st){ heroStop(); HERO_S=st; heroTick(); HERO_T=setInterval(heroTick,1000); }
try{ document.addEventListener('visibilitychange',function(){ if(document.visibilityState==='visible' && HERO_S) heroTick(); }); }catch(e){}

/* خلفية صورة صحراوية لكل صلاة (صور عبدالرحمن)، والشروق يفضل بالمنظر المرسوم */
function prayerScene(key){
  if(key==='fajr'||key==='dhuhr'||key==='asr'||key==='maghrib'||key==='isha'){
    return '<div class="scene" aria-hidden="true"><img class="scene-photo" src="img/prayers/'+key+'.jpg" alt="" loading="eager" decoding="async"><div class="scene-shade"></div></div>';
  }
  var P={
    fajr:   {sky:['#16324f','#7a5a78','#e8a87c'],sun:[318,118,17,'#ffd9a0'],hill:'#1d4a3a',hill2:'#123528',river:'#7fb6c9',stars:1},
    sunrise:{sky:['#8fc7dd','#cfe9ee','#f7e3b0'],sun:[318,86,19,'#fff3c4'],hill:'#3f7d54',hill2:'#2a5c3e',river:'#8fc7dd',stars:0},
    dhuhr:  {sky:['#6db9dc','#bfe6f2','#eef8f4'],sun:[318,42,21,'#fff7d6'],hill:'#4c8a5a',hill2:'#33684a',river:'#7fc4de',stars:0},
    asr:    {sky:['#e9b96f','#f2d49a','#f9ecc8'],sun:[318,74,20,'#ffe9b0'],hill:'#5c7d46',hill2:'#3d5c36',river:'#a8c8b8',stars:0},
    maghrib:{sky:['#33254f','#8a4460','#e86a4a'],sun:[318,122,18,'#ffb27a'],hill:'#2a3d33',hill2:'#1a2b24',river:'#c98a7a',stars:1},
    isha:   {sky:['#081a33','#122c4d','#1c3a5e'],sun:[318,44,15,'#f5efdc'],hill:'#14352a',hill2:'#0c261e',river:'#3a6a8a',stars:1,moon:1}
  }[key]||null;
  if(!P) P={sky:['#6db9dc','#bfe6f2','#eef8f4'],sun:[318,42,21,'#fff7d6'],hill:'#4c8a5a',hill2:'#33684a',river:'#7fc4de',stars:0};
  var id='sc'+key;
  var stars=P.stars?'<g fill="#fff" opacity=".85"><circle cx="40" cy="26" r="1.6"/><circle cx="96" cy="14" r="1.2"/><circle cx="150" cy="34" r="1.5"/><circle cx="210" cy="18" r="1.1"/><circle cx="262" cy="30" r="1.4"/><circle cx="356" cy="16" r="1.2"/><circle cx="70" cy="52" r="1.1"/><circle cx="240" cy="52" r="1"/></g>':'';
  var orb=P.moon
    ? '<circle cx="'+P.sun[0]+'" cy="'+P.sun[1]+'" r="'+P.sun[2]+'" fill="'+P.sun[3]+'"/><circle cx="'+(P.sun[0]+7)+'" cy="'+(P.sun[1]-4)+'" r="'+(P.sun[2]-3)+'" fill="'+P.sky[1]+'"/>'
    : '<circle cx="'+P.sun[0]+'" cy="'+P.sun[1]+'" r="'+(P.sun[2]+9)+'" fill="'+P.sun[3]+'" opacity=".35"/><circle cx="'+P.sun[0]+'" cy="'+P.sun[1]+'" r="'+P.sun[2]+'" fill="'+P.sun[3]+'"/>';
  function palm(x,y,h,c){return '<g stroke="'+c+'" fill="none" stroke-linecap="round"><path d="M'+x+' '+y+' q3 '+(-h*.55)+' 8 '+(-h)+'" stroke-width="4"/><g stroke-width="3.4">'
    +'<path d="M'+(x+8)+' '+(y-h)+' q-16 -10 -28 -4"/><path d="M'+(x+8)+' '+(y-h)+' q-10 -14 -22 -15"/>'
    +'<path d="M'+(x+8)+' '+(y-h)+' q2 -16 12 -22"/><path d="M'+(x+8)+' '+(y-h)+' q14 -10 26 -6"/>'
    +'<path d="M'+(x+8)+' '+(y-h)+' q16 -2 24 8"/></g></g>';}
  return '<div class="scene" aria-hidden="true"><svg viewBox="0 0 400 180" preserveAspectRatio="xMidYMid slice">'
    +'<defs><linearGradient id="'+id+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+P.sky[0]+'"/><stop offset=".55" stop-color="'+P.sky[1]+'"/><stop offset="1" stop-color="'+P.sky[2]+'"/></linearGradient></defs>'
    +'<rect width="400" height="180" fill="url(#'+id+')"/>'+stars+orb
    +'<g fill="#ffffff" opacity=".55"><ellipse cx="80" cy="46" rx="34" ry="8"/><ellipse cx="104" cy="40" rx="22" ry="7"/><ellipse cx="228" cy="64" rx="28" ry="7"/></g>'
    +'<path d="M0 128 Q70 104 150 120 T400 112 V180 H0 Z" fill="'+P.hill+'" opacity=".75"/>'
    +'<path d="M0 146 Q90 126 200 140 T400 134 V180 H0 Z" fill="'+P.hill2+'"/>'
    +'<path d="M0 166 Q120 156 240 164 T400 160 V180 H0 Z" fill="'+P.river+'" opacity=".9"/>'
    +'<g fill="'+P.hill2+'"><rect x="262" y="120" width="42" height="22" rx="2"/><path d="M262 120 a21 15 0 0 1 42 0 Z"/><rect x="312" y="96" width="7" height="46"/><path d="M309 96 a6.5 8 0 0 1 13 0 Z"/><rect x="314.6" y="82" width="1.8" height="8"/><rect x="278" y="128" width="10" height="14" rx="5" fill="#ffd98a" opacity=".85"/></g>'
    +palm(52,152,58,P.hill2)+palm(112,158,42,P.hill2)+palm(372,156,48,P.hill2)
    +'</svg><div class="scene-shade"></div></div>';
}

window.__prayerScene=prayerScene;
function renderHero(t){
  if(!t) return;
  ptReady().then(function(PT){
    var nx=PT.nextPrayer(t);
    var parts=String(PT.fmtTime(nx.at)).split(' ');
    var tm=parts[0], per=parts[1]||'';
    var seq=['fajr','dhuhr','asr','maghrib','isha'];
    var idx=seq.indexOf(nx.key), prev=null;
    if(nx.key==='sunrise') prev=t.fajr;
    else if(idx>0) prev=t[seq[idx-1]];
    if(prev==null){
      var y=new Date(Date.now()-86400000);
      var ty=PT.prayerTimes(y, t.lat, t.lon, t.method, {tz:t.zone||''});
      prev=ty ? (ty.isha-24) : null;
    }
    if(prev==null) prev=nx.at-1;
    var el=document.getElementById('hero');
    if(!el) return;
    var phase=nx.key, orbKind=(nx.key==='isha'||nx.key==='fajr')?'moon':'sun';
    var labels={fajr:'الفجر',dhuhr:'الظهر',asr:'العصر',maghrib:'المغرب',isha:'العشاء'};
    var dots=seq.map(function(k2,i2){
      var cls=k2===nx.key?'on':(nx.tomorrow||i2<idx||(nx.key==='sunrise'&&k2==='fajr')?'done':'');
      return '<span class="sky-dot '+cls+'"><i></i>'+labels[k2]+'</span>';
    }).join('');
    el.innerHTML='<div class="sky225" data-phase="'+phase+'" data-orb="'+orbKind+'" role="region" aria-label="الصلاة القادمة '+nx.label+'">'+
      '<div class="sky-stars" aria-hidden="true"></div>'+
      '<div class="sky-arc" aria-hidden="true"><svg viewBox="0 0 300 150" preserveAspectRatio="none"><path d="M6 146 A144 144 0 0 1 294 146" fill="none" stroke="rgba(255,249,234,.55)" stroke-width="2.4" stroke-dasharray="7 8" stroke-linecap="round"/></svg></div>'+
      '<div class="sky-orb" id="sky-orb" aria-hidden="true" style="left:90%;top:196px"></div>'+
      '<div class="sky-ground" aria-hidden="true"></div>'+
      '<div class="sky-in">'+
      '<div class="sky-top"><span class="sky-label">الصلاة القادمة</span><button class="locchip" data-act="locsheet" aria-label="تغيير المدينة">'+PINSVG+'<span>مدينتك: <b>'+esc(placeName())+'</b></span><span class="locswap" title="تغيير المدينة" aria-hidden="true">'+SWAPSVG+'</span></button></div>'+
      '<div class="sky-mid"><div class="sky-row"><span class="sky-name">'+nx.label+'</span><span class="sky-time num">'+tm+' <small>'+per+'</small></span></div>'+
      '<div class="sky-cd" id="hcd">بعد '+PT.fmtRemaining(nx.remaining)+(nx.tomorrow?' (بكرة)':'')+'</div>'+
      '<div class="sky-bar"><i id="hbar" style="width:0%"></i></div>'+
      '<div class="sky-dots">'+dots+'</div></div></div></div>';
    heroStart({nx:nx, prev:prev, tz:t.zone||place().tz||''});
  });
}

/* بطاقة مدخل موحّدة للإضافات الموزعة على أقسامها الطبيعية */
function featCard(href,icon,title,sub){
  return '<a class="qrow" href="'+href+'" style="margin-bottom:10px"><span class="ic" style="width:38px;height:38px;border-radius:11px;background:linear-gradient(145deg,#15553f,#0a2e23);display:grid;place-items:center;color:#e7c87a">'+(IL[icon]||IC[icon]||'')+'</span>'+
    '<span><span class="qt">'+title+'</span><br><span class="qs">'+sub+'</span></span><span class="chev">‹</span></a>';
}
IL.izni='<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">'+tile(TILE_G,'.20')+'<path d="M24 10c2.6 3.4 4 5.6 4 7.6a4 4 0 0 1-8 0c0-2 1.4-4.2 4-7.6z" fill="#E8A33D"/><path d="M14 38c3-6.5 6.5-9.5 10-9.5S31 31.5 34 38" fill="none" stroke="#0C4A42" stroke-width="2.4" stroke-linecap="round"/><path d="M11 41h26" stroke="#0C4A42" stroke-width="2.4" stroke-linecap="round"/></svg>';

function viewWorks(){
  navBar('more');
  function wcard(ico,t,sub,href,btn){
    return '<div class="card works-card"><div class="row" style="border-bottom:0">'+
      '<span class="works-ico" aria-hidden="true">'+ico+'</span>'+
      '<span><span class="t">'+t+'</span><br><span class="s">'+sub+'</span></span></div>'+
      '<a class="btn wide" href="'+href+'" target="_blank" rel="noopener" style="display:block;text-align:center;text-decoration:none;margin-top:10px">'+btn+'</a></div>';
  }
  var h=topbar('أعمالي','مشاريع عبدالرحمن حمدي — نفع وصدقة جارية بإذن الله',{back:true});
  h+=wcard('🗣️','تطبيق قولها Qulha','تعلّم الإنجليزية من الصفر: دروس ومحادثة وشادوينج وصوتيات','https://qulha.ar.uptodown.com/android','حمّل قولها على أندرويد');
  h+=wcard('📚','موقع تُرْجُمان','تأسيس الترجمة عربي ⇄ إنجليزي من الصفر، للطلاب والمبتدئين','https://abdalrahmanhamdy246-blip.github.io/english-spark/turjuman/','افتح تُرْجُمان');
  h+=wcard('▶️','قناة الباشمترجم English','دروس إنجليزية وشادوينج وصوتيات على يوتيوب — اشتركوا في القناة','https://youtube.com/@abdalrahmanhamdy8458','اشترك في القناة');
  h+=wcard('<span style="display:inline-flex;width:44px;height:44px;border-radius:50%;background:#1877f2;color:#fff;align-items:center;justify-content:center;font:700 30px Arial,sans-serif;line-height:1">f</span>','صفحتي الشخصية على فيسبوك','تابعني على فيسبوك','https://www.facebook.com/share/1HWYA6QYey/','افتح الصفحة');
  h+='<div class="card"><div class="card-h"><span class="dot"></span>شارك ولك الأجر 🌿</div>'+
     '<div class="small">لو ديننا أو أي عمل من دول نفعك، شاركه مع أهلك وأصحابك، فالدال على الخير كفاعله.</div>'+
     '<button class="btn wide" data-act="shareapp" style="margin-top:12px">شارك تطبيق ديننا</button></div>';
  appEl.innerHTML=h;
}
var MORE_GROUPS=[
  ['كل يوم',[
    ['#/wird','adhkar','وردي','خطة الحفظ ورمضان والإحصائيات'],
    ['#/hifz2','quran','الحفظ والتسميع','كرر واخفي وسجّل وقارن بصوت القارئ'],
    ['#/khatma-plan','quran','خطة الحفظ والختمة','هدف يومي وسلسلة أيام وتقدم'],
    ['#/tilawa','ruqya','مساعد تدريب التلاوة','سجّل وقارن — لا يغني عن شيخ'],
    ['#/tasbih','beads','المسبحة','عدّاد تسبيح يشتغل أوفلاين'],
    ['#/dua','dua','الأدعية','أدعية القرآن والسنة مرتبة بالحاجة'],
    ['#/duas-need','dua','أدعية بالحاجة','هم ورزق وشفاء وسفر — ٨ فئات'],
    ['#/habits','habits','عاداتي','عادات يومية وسلسلة أيام'],
    ['#/izni','izni','عِظني','٥٦ مقطعًا صوتيًا وعظات مكتوبة عن التوبة'],
    ['#/baqara','quran','ورد سورة البقرة','٢٨٦ آية بخطة يومية وتتبع تقدم'],
    ['#/notebook','habits','مفكرتي','مهام اليوم وتدويناتك — على جهازك'],
    ['#/favorites','dua','المفضلة','كل اللي علّمته بقلب في مكان واحد']
  ]],
  ['خاص',[
    ['#/kids','sprout','وضع الأطفال','سور قصيرة وأدعية ونجوم صلاة — من غير حساب'],
    ['#/women','dua','وصية رسول الله ﷺ','للنساء — الدورة والقضاء والحيض والنفاس على جهازك'],
    ['tafi.html','sprout','برنامج التعافي','برنامج ٩٠ يوم — على جهازك']
  ]],
  ['عبادة ومناسبات',[
    ['#/fasting','prayer','الصيام','أيام الصيام وفضلها ومواعيدها'],
    ['#/ramadan-calendar','moon','تقويم رمضان','عدّاد وإمساك وإفطار ومتابعة ٣٠ يوم'],
    ['#/zakat','quiz','حاسبة الزكاة','مال وذهب وفضة وتجارة'],
    ['#/ruqya','ruqya','الرقية الشرعية','آيات وأدعية — بمراجعها وصوتها'],
    ['#/names','sun','أسماء الله الحسنى','اسم كل يوم بمعناه'],
    ['#/qada','prayer','قضاء الصلوات الفائتة','حاسبة ومتابعة يوم بيوم'],
    ['#/money','quiz','أموالي','دخل ومصروف ورصيد — على جهازك بس']
  ]],
  ['تعلّم',[
    ['#/course','learn','تعلم علوم شرعية','مسار: طهارة ← صلاة ← فقه'],
    ['#/silsila','learn','الدروس المسجّلة','أصول الإيمان وربع المهلكات'],
    ['#/sheikhs','stories','الدعاة والمشايخ','مواقعهم وقنواتهم الرسمية'],
    ['#/ask','learn','اسأل','بنوصلك لمصدر مفتوح'],
    ['#/sources','learn','المصادر','كل مصدر ومحتواه'],
    ['#/english','learn','English','Deenna for English speakers']
  ]],
  ['محتوى',[
    ['#/stories','stories','القصص والسيرة','قصص القرآن ومحطات السيرة'],
    ['#/prophets-stories','stories','قصص الأنبياء والسيرة','قصص قصيرة بمصادرها'],
    ['#/arbaeen','book2','الأربعون النووية','٤٢ حديثاً بنصها وشرحها'],
    ['#/riyad','quran','رياض الصالحين','٣٦٩ باباً — المتن كامل'],
    ['#/quiz','quiz','المسابقات','تحديات وأسئلة بمراجعها'],
    ['#/nafs','nafs','الجانب النفسي','دورات مختارة بروابطها']
  ]],
  ['علوم القرآن',[
    ['#/tafsir-search','quran','بحث القرآن والتفسير','ابحث بكلمة وشوف التفسير الميسر'],
    ['#/surahs','quran','فهرس السور','مكية ومدنية ورقم الصفحة وعلامتك'],
    ['#/asbab','book2','أسباب النزول','٤٤٦ سبباً — لباب النقول للسيوطي'],
    ['#/mut','book2','المتشابهات','٦٠٦ موضع — أسرار التكرار للكرماني'],
    ['#/maw','quran','مواضع القرآن','فهرس كلمات المصحف وبحث فيها']
  ]],
  ['إعدادات وثقة',[
    ['#/notifications','prayer','التنبيهات والأذان','الأذان وتذكيرات الذكر وكل الإشعارات'],
    ['#/works','sun','أعمالي','قولها وتُرْجُمان وقناة الباشمترجم English'],
    ['#/settings','more','الإعدادات','الشكل والمكان والبيانات'],
    ['#/privacy','shield','سياسة الخصوصية','إيه بيتحفظ على جهازك وإيه بيطلع بره'],
    ['#/report','dua','بلّغ عن خطأ','تصحيح نص أو مشكلة في التطبيق']
  ]]
];
function viewDua(){
  navBar('more');
  loader('بجلب الأدعية…');
  data('dua').then(function(groups){
    var h=topbar('الأدعية','مرتبة بالحاجة',{back:true});
    h+=featCard('#/duas-need','dua','أدعية بالحاجة','هم ورزق وشفاء وسفر — ٨ فئات جاهزة');
    var i,j,g;
    for(i=0;i<groups.length;i++){
      g=groups[i];
      h+='<div class="section"><h3>'+esc(g.need)+'</h3></div>';
      for(j=0;j<g.items.length;j++){
        var it=g.items[j];
        h+='<div class="card" style="margin-bottom:10px">'+
           '<div style="font-family:var(--font-quran);font-size:var(--dhsize,19px);line-height:2.6;margin-bottom:8px">'+esc(it.t)+'</div>'+
           '<div style="font-size:var(--fs-11);color:var(--gold-ink)">'+esc(it.s)+'</div>'+
           '</div>';
      }
    }
    h+='<div class="note">الأدعية من القرآن الكريم بنصها ومن كتاب «حصن المسلم» للشيخ سعيد بن علي بن وهف القحطاني (hisnmuslim.com)، وكل دعاء مكتوب مصدره تحته.</div>';
    appEl.innerHTML=h;
  }).catch(fail);
}
function viewNafs(){
  navBar('more');
  loader('بجلب الدورات…');
  data('nafs').then(function(list){
    var items=(list&&list.items)?list.items:(Array.isArray(list)?list:[]);
    var h=topbar('الجانب النفسي','',{back:true});
    if(!items.length){
      h+='<div class="card"><div class="card-h"><span class="dot"></span>الدورات</div>'+
         '<div class="small">المحتوى هنا لسه بيُضاف. كل دورة هتظهر بكارت: عنوانها، سطر وصف، وزرار يفتح رابطها.</div></div>';
    }else{
      for(var i=0;i<items.length;i++){
        var it=items[i]||{};
        h+='<div class="card" style="margin-bottom:12px">'+
           '<div style="font-weight:700;font-size:var(--fs-17);margin-bottom:5px">'+esc(it.title||'')+'</div>'+
           (it.desc?'<div style="color:var(--ink-3);font-size:var(--fs-13);line-height:1.75;margin-bottom:11px">'+esc(it.desc)+'</div>':'')+
           (it.url?'<a class="btn wide" style="display:block;text-align:center;text-decoration:none" href="'+esc(it.url)+'" target="_blank" rel="noopener">افتح</a>':'')+
           '</div>';
      }
    }
    h+='<div class="note">الروابط بتفتح في تاب جديد. المحتوى من مصدره زي ما هو.</div>';
    appEl.innerHTML=h;
  }).catch(fail);
}
function viewMore(){
  navBar('more');
  var h=topbar('المزيد','كل الأقسام والإعدادات'), g, i;
  h+='<div class="more-search"><input id="more-search" type="search" placeholder="دوّر على قسم… مثال: زكاة، أطفال، إذاعة" aria-label="بحث في الأقسام"></div><p class="more-empty" id="more-empty" hidden>مفيش قسم بالاسم ده. جرّب كلمة أقصر.</p>';
  for(g=0;g<MORE_GROUPS.length;g++){
    var rows=MORE_GROUPS[g][1];
    h+='<div class="more-group mg-'+g+'"><div class="section more-head"><span class="more-head-dot"></span><h3>'+esc(MORE_GROUPS[g][0])+'</h3><span class="more-count">'+rows.length+'</span></div><div class="secgrid">';
    for(i=0;i<rows.length;i++){
      var _rt=rows[i][2], _rs=rows[i][3];
      /* القسم الخاص: مخفي باسمه ورا كود، إلا لو اتظبط على الإظهار من إعدادات القسم */
      if(rows[i][0]==='tafi.html' && String(store.get('deenna.tafi.show','0'))!=='1'){ _rt='تعافي'; _rs='بكود سري'; }
      var _kids=rows[i][0]==='#/kids';
      h+='<a class="seccard'+(_kids?' seccard-kids':'')+'" href="'+rows[i][0]+'"><span class="sico">'+(_kids?'<span aria-hidden="true">🌟</span>':(IL[rows[i][1]]||IC[rows[i][1]]))+'</span>'+
         '<span class="stxt"><span class="st">'+_rt+'</span><span class="ss">'+_rs+'</span>'+(_kids?'<span class="kids-more-badge">للأبطال الصغيرين ⭐</span>':'')+'</span><span class="schev">‹</span></a>';
    }
    h+='</div></div>';
  }
  h+=QUIET;
  appEl.innerHTML=h;
  var inp=document.getElementById('more-search');
  if(inp) inp.addEventListener('input',function(){
    var norm=function(s){return String(s||'').replace(/[\u064B-\u0652\u0670]/g,'')};
    var q=norm(inp.value.trim()), any=false;
    document.querySelectorAll('.more-group').forEach(function(gr){
      var vis=false;
      gr.querySelectorAll('.seccard').forEach(function(c){
        var show=!q||norm(c.textContent).indexOf(q)>=0;
        c.style.display=show?'':'none'; if(show)vis=true;
      });
      gr.style.display=vis?'':'none'; if(vis)any=true;
    });
    var em=document.getElementById('more-empty'); if(em)em.hidden=any;
  });
}

/* ============================ التلاوة الصوتية ============================ */
/* ملفات mp3 كاملة لكل سورة: mp3quran.net (API v3) و way2quran.com */
var RECITERS=[
  {id:'abdulbasit', name:'عبد الباسط عبد الصمد', srv:'https://cdn.mp3quran.net/audio/abdulbasit-abdulsamad/r3/'},
  {id:'minshawi', name:'محمد صديق المنشاوي', srv:'https://cdn.mp3quran.net/audio/muhammad-minshawi/r1/'},
  {id:'husary', name:'محمود خليل الحصري', srv:'https://cdn.mp3quran.net/audio/mahmoud-husary/r1/'},
  {id:'sudais', name:'عبد الرحمن السديس', srv:'https://cdn.mp3quran.net/audio/abdulrahman-sudais/r1/'},
  {id:'shuraim', name:'سعود الشريم', srv:'https://cdn.mp3quran.net/audio/saud-shuraim/r1/'},
  {id:'muaiqly', name:'ماهر المعيقلي', srv:'https://cdn.mp3quran.net/audio/maher-muaiqly/r1/'},
  {id:'dosari', name:'ياسر الدوسري', srv:'https://cdn.mp3quran.net/audio/yasser-dosari/r1/'},
  {id:'ajmi', name:'أحمد بن علي العجمي', srv:'https://cdn.mp3quran.net/audio/ahmad-ajmi/r1/'},
  {id:'luhaidan', name:'محمد اللحيدان', srv:'https://cdn.mp3quran.net/audio/muhammad-luhaidan/r1/'},
  {id:'qatami', name:'ناصر القطامي', srv:'https://cdn.mp3quran.net/audio/nasser-qatami/r1/'},
  {id:'kaseb', name:'أحمد كاسب', srv:'https://media.way2quran.com/ahmed-kaseb/hafs-an-asim/', miss:[99]},
  {id:'abada', name:'محمد عبادة', srv:'https://media.way2quran.com/muhammad-abadh/hafs-an-asim/'},
  {id:'turki', name:'بدر التركي', srv:'https://cdn.mp3quran.net/audio/badr-turki/r1/'},
  {id:'abkar', name:'إدريس أبكر', srv:'https://cdn.mp3quran.net/audio/idrees-abkar/r1/'},
  {id:'abbad', name:'فارس عباد', srv:'https://cdn.mp3quran.net/audio/fares-abbad/r1/'},
  {id:'banna', name:'محمود علي البنا', srv:'https://cdn.mp3quran.net/audio/mahmoud-banna/r1/'},
  {id:'refaat', name:'محمد رفعت', srv:'https://cdn.mp3quran.net/audio/muhammad-refaat/r1/',
    only:[1,10,11,12,17,18,19,20,48,54,55,56,69,72,73,75,76,77,78,79,81,82,83,85,86,87,88,89,96,98,100]},
  {id:'ismail', name:'مصطفى إسماعيل', srv:'https://cdn.mp3quran.net/audio/mustafa-ismail/r1/'},
  {id:'nufais', name:'أحمد النفيس', srv:'https://cdn.mp3quran.net/audio/ahmad-nufais/r1/'},
  {id:'kamel', name:'عبدالله كامل', srv:'https://cdn.mp3quran.net/audio/abdullah-kamel/r1/'},
  {id:'saqir', name:'يوسف الصقير', srv:'https://media.way2quran.com/yousef-bin-muhammad-al-saqir/hafs-an-asim/', pad:false,
    only:[1,2,3,4,5,6,7,11,12,13,14,15,16,17,18,19,20,21,22,23,24,26,27,31,32,36,37,38,40,41,42,44,45,46,47,49,50,51,52,53,54,55,56,61,62,63,67,68,69,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114]},
  {id:'sufi', name:'عبدالرشيد الصوفي', srv:'https://cdn.mp3quran.net/audio/abdulrasheed-sufi/r3/'},
  {id:'sobhi', name:'إسلام صبحي', srv:'https://cdn.mp3quran.net/audio/islam-sobhi/r1/', miss:[37,39,40,45,65]},
  {id:'ayyub', name:'محمد أيوب', srv:'https://cdn.mp3quran.net/audio/muhammad-ayyub/r1/'},
  {id:'talib', name:'أحمد بن طالب حميد', srv:'https://cdn.mp3quran.net/audio/ahmad-humaid/r1/', miss:[9,14,16,17,23,24,33]},
  {id:'hudhaifi', name:'علي الحذيفي', srv:'https://cdn.mp3quran.net/audio/ali-hudhaifi/r1/'},
  {id:'baleela', name:'بندر بليلة', srv:'https://cdn.mp3quran.net/audio/bandar-baleela/r1/'},
  {id:'afasy', name:'مشاري العفاسي', srv:'https://cdn.mp3quran.net/audio/mishary-alafasy/r1/'},
  {id:'ghamdi', name:'سعد الغامدي', srv:'https://cdn.mp3quran.net/audio/saad-ghamdi/r1/'},
  {id:'jaber', name:'علي جابر', srv:'https://cdn.mp3quran.net/audio/ali-jaber/r1/'},
  {id:'sayegh', name:'توفيق الصايغ', srv:'https://cdn.mp3quran.net/audio/tawfeeq-sayegh/r1/'},
  {id:'jadani', name:'هيثم الجدعاني', srv:'https://cdn.mp3quran.net/audio/haitham-jadani/r1/', miss:[5,18,22,42,58,59,60,65,66,71,73,74,86]},
  {id:'arkani', name:'عبد الولي الأركاني', srv:'https://cdn.mp3quran.net/audio/abdulwali-arkani/r1/'},
  {id:'barrak', name:'محمد البراك', srv:'https://cdn.mp3quran.net/audio/muhammad-barrak/r1/', miss:[2,3,4,5,6,7,8,9,10,11,13,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,38,39,40,41,42,43,46,47,48,49,58,59,60,61,62,63,64,65,66]},
  {id:'sheim', name:'عبد العزيز سحيم', srv:'https://cdn.mp3quran.net/audio/abdelaziz-sheim/r1/', only:[1,18,19,31,49,50,51,55,56,66,67,72,75,87,89,112]},
  {id:'kurdi', name:'رعد الكردي', srv:'https://cdn.mp3quran.net/audio/raad-kurdi/r1/'},
  {id:'ghazali', name:'محمد الغزالي', srv:'https://media.way2quran.com/muhammad-al-ghazali/hafs-an-asim/'},
  {id:'mousa', name:'عبد الله الموسى', srv:'https://cdn.mp3quran.net/audio/abdullah-mousa/r1/'},
  {id:'omar', name:'عمر هشام العربي', srv:'https://archive.org/download/Omar-Hisham/',
    only:[1,12,14,16,17,18,19,20,22,25,32,36,40,44,49,50,51,52,53,54,55,56,58,59,61,62,66,67,68,69,70,71,72,73,75,76,77,78,79,80,81,82,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,109,110,111,112,113,114]},
  {id:'tarabulsi', name:'أحمد خضر الطرابلسي', srv:'https://media.way2quran.com/ahmed-trabelsi/hafs-an-asim/'},
  {id:'balushi', name:'هزاع البلوشي', srv:'https://cdn.mp3quran.net/audio/hazza-balushi/r1/', miss:[2,3,4,5,7,9,10,11,16,23,24,26,27,28,33,48,58,59,60,62,64,65,66]}
];
function reciterById(id){
  for(var i=0;i<RECITERS.length;i++) if(RECITERS[i].id===id) return RECITERS[i];
  return RECITERS[0];
}
function reciterId(){
  var id=store.get('deenna.reciter','');
  for(var i=0;i<RECITERS.length;i++) if(RECITERS[i].id===id) return id;
  return RECITERS[0].id;
}
function reciter(){ return reciterById(reciterId()); }
function recHas(r,sid){
  sid=+sid;
  if(r.miss && r.miss.indexOf(sid)>-1) return false;
  if(r.only) return r.only.indexOf(sid)>-1;
  return true;
}
function qaUrl(r,sid){
  var n=(r.pad===false)?String(sid):((sid<10?'00':(sid<100?'0':''))+sid);
  return r.srv + n + '.mp3';
}
function surahName(sid){ var m=(QM&&QM.meta)?QM.meta[sid-1]:null; return m?m.name:''; }
function fmtSec(s){
  s=Math.max(0,Math.floor(s||0));
  var h=Math.floor(s/3600), m=Math.floor((s%3600)/60), sec=s%60;
  return arNum((h?h+':'+pad(m):''+m)+':'+pad(sec));
}

var QA={ el:null, box:null, sid:0, rid:'', state:'idle', msg:'', tmo:null, stopping:false, msInit:false, mode:'file', list:null, cur:0 };
function qaBox(){
  if(QA.box) return QA.box;
  var b=document.createElement('div');
  b.className='qplayer'; b.id='qplayer'; b.hidden=true;
  b.innerHTML='<button class="qpbtn" data-act="qptoggle" aria-label="تشغيل أو إيقاف"><span id="qpico"></span></button>'+
    '<div class="qpinfo"><div class="qpn" id="qpn"></div><div class="qps" id="qps"></div>'+
    '<div class="qpbar" id="qpbar" data-act="qpseek"><i id="qpfill"></i></div></div>'+
    '<button class="qpx" data-act="qpstop" aria-label="إغلاق المشغل" title="إغلاق المشغل">'+
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';
  document.body.appendChild(b);
  QA.box=b;
  return b;
}
function qaEl(){
  if(QA.el) return QA.el;
  var el=document.createElement('audio');
  el.id='qaudio'; el.preload='none'; el.setAttribute('playsinline','');
  el.addEventListener('playing',function(){ QA.state='playing'; QA.msg=''; qaSync(); });
  el.addEventListener('waiting',function(){ if(QA.state==='playing'){ QA.state='buffering'; qaSync(); } });
  el.addEventListener('stalled',function(){ if(QA.state==='playing'){ QA.state='buffering'; qaSync(); } });
  el.addEventListener('pause',function(){ if(QA.state==='playing'||QA.state==='buffering'){ QA.state='paused'; qaSync(); } });
  el.addEventListener('ended',qaEnded);
  el.addEventListener('timeupdate',qaTick);
  el.addEventListener('seeked',qaTick);
  el.addEventListener('ratechange',qaTick);
  el.addEventListener('loadedmetadata',qaSync);
  el.addEventListener('error',function(){ if(QA.stopping||!QA.sid) return; qaFail(); });
  document.body.appendChild(el);
  QA.el=el;
  return el;
}
/* صوت آية-آية: بس للقراء اللي تسجيلهم على Quran.com متطابق مع اللي في التطبيق.
   أي قارئ مش متحقق، الزرار بيبقى «اسمع السورة» بدل ما يشغّل حاجة غلط. */
var AYAH_AUDIO={
  abdulbasit:{base:'https://verses.quran.com/AbdulBaset/Murattal/mp3/'},
  sudais:{base:'https://verses.quran.com/Sudais/mp3/'},
  minshawi:{base:'https://verses.quran.com/Minshawi/Murattal/mp3/'},
  shuraim:{base:'https://verses.quran.com/Shuraym/mp3/'},
  husary:{base:'https://mirrors.quranicaudio.com/everyayah/Husary_64kbps/'}
};
var HF_AUD=null, HF_KEY=null;
function ayahAudioUrl(rid,s,a){
  var m=AYAH_AUDIO[rid]; if(!m) return null;
  return m.base+p3(s)+p3(a)+'.mp3';
}
function hfPlay(s,a,btn){
  var rid=reciter().id, url=ayahAudioUrl(rid,s,a);
  if(!url){ return; }
  var key=s+':'+a;
  if(HF_AUD && HF_KEY===key){ try{ HF_AUD.pause(); }catch(e){} HF_AUD=null; HF_KEY=null; if(btn) btn.classList.remove('on'); return; }
  if(HF_AUD){ try{ HF_AUD.pause(); }catch(e){} }
  var prev=document.querySelector('.hfplay.on'); if(prev) prev.classList.remove('on');
  HF_AUD=new Audio(url); HF_KEY=key;
  if(btn) btn.classList.add('on');
  HF_AUD.onended=function(){ if(btn) btn.classList.remove('on'); HF_AUD=null; HF_KEY=null; };
  HF_AUD.onerror=function(){ if(btn) btn.classList.remove('on'); toast('الصوت مش راضي يشتغل دلوقتي'); HF_AUD=null; HF_KEY=null; };
  var pr=HF_AUD.play();
  if(pr&&pr.catch) pr.catch(function(){ if(btn) btn.classList.remove('on'); toast('دوس تاني عشان الصوت يشتغل'); });
  haptic(10);
}

/* ============================ تتبع الكلمات في التلاوة ============================ */
/* Quran.com بيوفّر توقيت لكل كلمة (segments) لعدد محدود من التسجيلات. اللي
   عنده توقيتات بنشغّل السورة آية آية من ملفاتهم ونلوّن الكلمة اللي بتتقرا،
   واللي معندوش بنسيب الملف الكامل شغال من غير تلوين — مش بنخمّن. */
var QCOM={abdulbasit:2, sudais:3, minshawi:9, shuraim:10, husary:6};
var QTC={};
function qtRec(r){ return (r&&QCOM[r.id])||0; }
function qtLoad(r,sid){
  var k=r.id+':'+sid; if(QTC[k]) return Promise.resolve(QTC[k]);
  var id=QCOM[r.id]; if(!id) return Promise.resolve(null);
  return fetchTO('https://api.quran.com/api/v4/recitations/'+id+'/by_chapter/'+sid+'?per_page=300&fields=segments',12000)
    .then(function(res){ if(!res.ok) throw new Error('http'); return res.json(); })
    .then(function(j){
      var af=(j&&j.audio_files)||[]; if(!af.length) throw new Error('empty');
      var list=[], i, m;
      for(i=0;i<af.length;i++){
        var v=af[i], u=String(v.url||'');
        if(u.indexOf('//')===0) u='https:'+u;
        else if(!/^https?:/.test(u)) u='https://verses.quran.com/'+u;
        var sg=[], raw=v.segments||[];
        for(m=0;m<raw.length;m++) sg.push([+raw[m][1], +raw[m][2], +raw[m][3]]);
        list.push({a:+String(v.verse_key).split(':')[1], u:u, sg:sg});
      }
      QTC[k]=list; return list;
    });
}
var HL={key:'',els:null,cur:0};
function hlClear(){
  if(HL.els){ for(var i=0;i<HL.els.length;i++) HL.els[i].classList.remove('hl'); }
  HL.els=null; HL.key=''; HL.cur=0;
  var ac=document.querySelector('.ayah.cur'); if(ac) ac.classList.remove('cur');
}
function hlAyah(sid,ayah){
  var key=sid+':'+ayah;
  if(HL.key===key) return;
  hlClear(); HL.key=key;
  HL.els=document.querySelectorAll('.w[data-sid="'+sid+'"][data-i="'+ayah+'"]');
  var ac=document.querySelector('.ayah[data-sid="'+sid+'"][data-i="'+ayah+'"]');
  if(ac) ac.classList.add('cur');
}
function hlWord(n){
  if(!HL.els||!HL.els.length||n===HL.cur) return;
  var prev=HL.els[HL.cur-1]; if(prev) prev.classList.remove('hl');
  var el=HL.els[n-1]; if(!el) return;
  el.classList.add('hl'); HL.cur=n;
  var r=el.getBoundingClientRect();
  if(r.top<70||r.bottom>window.innerHeight-90){ try{ el.scrollIntoView({block:'center',behavior:'smooth'}); }catch(e){} }
}
function qtActiveSeg(list,i,t){
  var it=list[i]; if(!it||!it.sg||!it.sg.length) return 0;
  var ms=t*1000, sg=it.sg, lo=0, hi=sg.length-1, out=0;
  while(lo<=hi){
    var mid=(lo+hi)>>1;
    if(sg[mid][1]<=ms){ out=mid; lo=mid+1; } else hi=mid-1;
  }
  return sg[out][0];
}
/* ============================ علامة الصفحة «كمّل من هنا» ============================ */
/* علامة مستقلة عن ختمة المصحف: لكل صفحة علامة واحدة، وبنعرض آخر علامة
   استخدمها في الرئيسية وفي القارئ. */
var PMK='deenna.pageMark';
function pmAll(){ var m=store.get(PMK,{}); return (m&&typeof m==='object'&&!Array.isArray(m))?m:{}; }
function pmOf(page){ return pmAll()[String(page)]||null; }
function pmSet(page,s,a){ var m=pmAll(); m[String(page)]={s:s,a:a,t:Date.now()}; store.set(PMK,m); }
function pmDel(page){ var m=pmAll(); delete m[String(page)]; store.set(PMK,m); }
function pmLast(){
  var m=pmAll(), out=null, k;
  for(k in m){ if(!m.hasOwnProperty(k)||!m[k]) continue;
    if(!out || (+m[k].t||0)>(+out.t||0)) out={page:+k,s:+m[k].s,a:+m[k].a,t:+m[k].t||0};
  }
  return out;
}
function pmWhere(x){ return 'صفحة '+arNum(x.page)+' · '+(surahName(x.s)||'')+' '+arNum(x.a); }
function pageOfVerse(s,a){
  return data('pages').then(function(PG){
    for(var i=0;i<PG.length;i++){ var r=PG[i];
      if((r[1]<s||(r[1]===s&&r[2]<=a))&&(r[3]>s||(r[3]===s&&r[4]>=a))) return r[0];
    }
    return 1;
  });
}
function pmCard(){
  var x=pmLast(); if(!x) return '';
  return '<div class="pmcard"><a class="pmgo" href="#/mushaf/'+x.page+'">'+
    '<span class="pmico">'+IL.quran+'</span>'+
    '<span class="pmtxt"><span class="pml">كمّل من هنا</span><span class="pms">'+esc(pmWhere(x))+'</span></span>'+
    '<span class="chev">‹</span></a></div>';
}
function pmPageBar(page,s,a){
  var on=pmOf(page), x=pmLast();
  return '<div class="pmbar">'+
    (on?'<span class="pmdone">🔖 صفحتي المعلّمة هنا ✓</span><button class="btn ghost" data-act="pmdel" data-page="'+page+'">شيل العلامة</button>'
       :'<button class="btn gold" data-act="pmset" data-page="'+page+'" data-s="'+s+'" data-a="'+a+'">🔖 علّم الصفحة دي</button>')+
    (x&&x.page!==page?'<a class="btn ghost" href="#/mushaf/'+x.page+'">🔖 ارجع لصفحتي المعلّمة · صفحة '+arNum(x.page)+'</a>':'')+
    '<span class="pmplay">'+playBtn(s,'')+'</span>'+
    '</div>';
}
function pmReaderBar(){
  var x=pmLast();
  return '<div class="pmbar">'+
    '<button class="btn ghost" data-act="pmsethere">علّم مكاني هنا</button>'+
    (x?'<a class="btn gold" href="#/mushaf/'+x.page+'">كمّل من هنا · صفحة '+arNum(x.page)+'</a>':'')+
    '</div>';
}
function qaPlay(sid,resume){
  var el=qaEl(), r=reciter();
  clearTimeout(QA.tmo);
  var same=(QA.sid===sid && QA.rid===r.id);
  QA.state='loading'; QA.msg='';
  if(!resume || !same){
    QA.sid=sid; QA.rid=r.id;
    qaSync();
    if(qtRec(r) && navigator.onLine!==false){
      qtLoad(r,sid).then(function(list){
        if(QA.sid!==sid || QA.rid!==r.id) return;
        if(!list||!list.length) throw new Error('none');
        QA.mode='ayah'; QA.list=list; QA.cur=0; hlClear();
        try{ el.src=list[0].u; el.currentTime=0; }catch(e){}
        qaStart();
      }).catch(function(){ qaFile(sid,r); });
      return;
    }
    qaFile(sid,r);
    return;
  }
  qaSync();
  qaStart();
}
function qaFile(sid,r){
  var el=qaEl();
  QA.mode='file'; QA.list=null; QA.cur=0; hlClear();
  dlSource(sid,r.id).then(function(src){
    if(QA.sid!==sid || QA.rid!==r.id) return;
    try{ el.src=src; el.currentTime=0; }catch(e){}
    qaStart();
  });
}
function qaEnded(){
  if(QA.mode==='ayah' && QA.list && QA.cur<QA.list.length-1){
    QA.cur++;
    var it=QA.list[QA.cur];
    try{ QA.el.src=it.u; QA.el.currentTime=0; }catch(e){}
    qaStart();
    return;
  }
  QA.state='paused'; hlClear(); qaSync();
}
function qaStart(){
  var el=QA.el;
  if(!el) return;
  var p;
  try{ p=el.play(); }catch(err){ qaFail(); return; }
  if(p&&p.catch) p.catch(function(err){
    if(err&&err.name==='AbortError') return;
    if(err&&err.name==='NotAllowedError'){ QA.state='paused'; QA.msg='دوس تشغيل تاني عشان الصوت يشتغل'; qaSync(); return; }
    qaFail();
  });
  clearTimeout(QA.tmo);
  QA.tmo=setTimeout(function(){ if(QA.state==='loading') qaFail(); },20000);
}
function qaPause(){
  if(QA.el){ try{ QA.el.pause(); }catch(e){} }
  if(QA.state!=='idle'&&QA.state!=='error') QA.state='paused';
  qaSync();
}
function qaStop(){
  clearTimeout(QA.tmo);
  var el=QA.el;
  QA.sid=0; QA.state='idle'; QA.msg=''; QA.mode='file'; QA.list=null; QA.cur=0; hlClear();
  if(el){
    QA.stopping=true;
    try{ el.pause(); }catch(e){}
    try{ el.removeAttribute('src'); el.load(); }catch(e){}
    setTimeout(function(){ QA.stopping=false; },80);
  }
  qaSync();
}
function qaFail(msg){
  clearTimeout(QA.tmo);
  QA.state='error';
  QA.msg=msg||'مش قادر أشغّل التلاوة — اتأكد من الإنترنت';
  if(QA.el){ try{ QA.el.pause(); }catch(e){} }
  toast(QA.msg);
  qaSync();
}
function qaToggle(sid){
  sid=+sid; if(!sid) return;
  var r=reciter();
  if(!recHas(r,sid)){ toast('السورة دي مش متاحة بصوت '+r.name+' — اختار قارئ تاني'); return; }
  if(QA.sid===sid && (QA.state==='playing'||QA.state==='loading'||QA.state==='buffering')){ qaPause(); return; }
  if(QA.sid===sid && QA.state==='paused'){ qaPlay(sid,true); return; }
  qaPlay(sid,false);
}
function qaSeek(e){
  var el=QA.el, bar=document.getElementById('qpbar');
  if(!el||!bar||!isFinite(el.duration)||!el.duration) return;
  var r=bar.getBoundingClientRect();
  if(!r.width) return;
  var f=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width));
  try{ el.currentTime=f*el.duration; }catch(err){}
  qaTick();
}
function qaTick(){
  var el=QA.el; if(!el) return;
  if(QA.mode==='ayah' && QA.list && QA.list[QA.cur] && QA.state==='playing'){
    var it=QA.list[QA.cur];
    hlAyah(QA.sid,it.a);
    hlWord(qtActiveSeg(QA.list,QA.cur,el.currentTime));
  }
  var cur=document.getElementById('qpcur');
  var d=isFinite(el.duration)?el.duration:0;
  if(cur) cur.textContent=(QA.mode==='ayah'?'وقت الآية الحالية ':'الوقت ')+fmtSec(el.currentTime)+(d?(' من '+(QA.mode==='ayah'?'مدة الآية الحالية ':'مدة التلاوة ')+fmtSec(d)):' — المدة بتظهر بعد بدء التشغيل');
  var fill=document.getElementById('qpfill');
  if(fill) fill.style.width=(d?Math.min(100,(el.currentTime/d)*100):0)+'%';
  qaPos();
}
function qaSync(){
  var _h=(location.hash||'');
  var onQ=_h.indexOf('#/quran')===0 || _h.indexOf('#/mushaf')===0;
  var show=!!QA.sid && onQ;
  var box=qaBox();
  box.hidden=!show;
  document.body.classList.toggle('qplaying',show);
  var st=QA.state, busy=(st==='playing'||st==='buffering'||st==='loading');
  var nm=document.getElementById('qpn');
  if(nm) nm.textContent=QA.sid?('سورة '+(surahName(QA.sid)||'')):'';
  var ico=document.getElementById('qpico');
  if(ico) ico.innerHTML=(st==='loading')?'<span class="qspin"></span>':(busy?IC.pause:IC.play);
  var ps=document.getElementById('qps');
  if(ps){
    if(st==='error'){ ps.className='qps err'; ps.textContent=QA.msg||'مش قادر أشغّل التلاوة — اتأكد من الإنترنت'; }
    else{
      ps.className='qps';
      var el=QA.el, cur=(el&&el.currentTime)||0, d=(el&&isFinite(el.duration))?el.duration:0;
      var ax=(QA.mode==='ayah'&&QA.list)?(' · آية '+arNum(QA.list[QA.cur].a)+'/'+arNum(QA.list.length)):'';
      ps.innerHTML='<span>'+esc(reciterById(QA.rid).name)+'</span>'+ax+' · <span id="qpcur">'+(QA.mode==='ayah'?'وقت الآية الحالية ':'الوقت ')+fmtSec(cur)+(d?(' من '+(QA.mode==='ayah'?'مدة الآية الحالية ':'مدة التلاوة ')+fmtSec(d)):' — المدة بتظهر بعد بدء التشغيل')+'</span>';
    }
  }
  var fill=document.getElementById('qpfill');
  if(fill){ var e2=QA.el, dd=(e2&&isFinite(e2.duration))?e2.duration:0;
    fill.style.width=(dd?Math.min(100,(e2.currentTime/dd)*100):0)+'%'; }
  var btns=document.querySelectorAll('[data-act="qp"]');
  for(var i=0;i<btns.length;i++){
    var b=btns[i], sid=+b.getAttribute('data-sid'), mine=(sid===QA.sid);
    var bico=b.querySelector('.qpico'), lbl=b.querySelector('.qlt');
    if(bico) bico.innerHTML=(mine&&st==='loading')?'<span class="qspin"></span>':(mine&&busy?IC.pause:IC.play);
    if(lbl) lbl.textContent=(mine&&st==='loading')?'بجيب التلاوة…':((mine&&busy)?'إيقاف مؤقت':'استمع للسورة');
    b.classList.toggle('on',mine&&busy);
  }
  qaMedia();
}
function setReciter(id){
  var r=reciterById(id);
  store.set('deenna.reciter',r.id);
  var ns=document.querySelectorAll('[data-qrecname]');
  for(var i=0;i<ns.length;i++) ns[i].textContent=r.name;
  var rows=document.querySelectorAll('[data-act="qprec"]');
  for(var j=0;j<rows.length;j++) rows[j].classList.toggle('on',rows[j].getAttribute('data-rid')===r.id);
  if(QA.sid){
    if(!recHas(r,QA.sid)){ qaStop(); toast('السورة دي مش متاحة بصوت '+r.name); }
    else if(QA.state==='playing'||QA.state==='loading'||QA.state==='buffering'){ qaPlay(QA.sid,false); }
    else { qaStop(); }
  }
  qaSync();
}
function reciterBar(){
  return '<button class="qpick" data-act="qsheet">'+
    '<span class="qpickico">'+IL.quran+'</span>'+
    '<span class="qpicktxt"><span class="qpkl">القارئ</span><span class="qpkv" data-qrecname>'+esc(reciter().name)+'</span></span>'+
    '<span class="chev">‹</span></button>';
}
function openReciterSheet(){
  var cur=reciterId(), rows='';
  for(var i=0;i<RECITERS.length;i++){
    var r=RECITERS[i];
    var sub=r.only?('تلاوات مختارة — '+arNum(r.only.length)+' سورة'):'مرتل — حفص عن عاصم';
    rows+='<div class="row qrecrow'+(r.id===cur?' on':'')+'" role="button" data-act="qprec" data-rid="'+r.id+'" data-n="'+esc(r.name)+'">'+
      '<span class="ic" style="font-size:12px;font-weight:700">'+arNum(i+1)+'</span>'+
      '<span><span class="t">'+esc(r.name)+(QCOM[r.id]?' <span class="qwb">بيتظلل</span>':'')+'</span><span class="s">'+sub+'</span></span>'+
      '<span class="qchk">'+(r.id===cur?'✓':'')+'</span></div>';
  }
  sheetEl.hidden=false;
  sheetEl.innerHTML='<div class="sheet-in qsheet"><button class="sheet-x" data-act="closesheet">'+IC.close+'</button>'+
    '<h4>القارئ</h4>'+
    '<div class="qlegend">القرّاء اللي جانبهم «بيتظلل» بتتلوّن معاهم كل كلمة أثناء التلاوة.</div>'+
    '<div class="qsearch"><span>🔍</span><input id="qrs" placeholder="دوّر على قارئ بالاسم" inputmode="search" autocomplete="off"></div>'+
    '<div class="qreclist" id="qrlist">'+rows+'</div>'+
    '<div class="qrnone" id="qrnone" hidden>مفيش قارئ بالاسم ده</div>'+
    '<div class="src">التلاوات من mp3quran.net و way2quran.com — ملف كامل لكل سورة بيتشغّل من الإنترنت. والقرّاء اللي عليهم «بيتظلل» تلاوتهم آية آية من Quran.com مع توقيت كل كلمة.</div></div>';
  var inp=document.getElementById('qrs');
  if(inp){
    inp.addEventListener('input',function(){
      var t=inp.value.trim(), list=document.getElementById('qrlist');
      if(!list) return;
      var rs=list.querySelectorAll('.qrecrow'), shown=0;
      for(var j=0;j<rs.length;j++){
        var hit=(!t)||rs[j].getAttribute('data-n').indexOf(t)>-1;
        rs[j].hidden=!hit; if(hit) shown++;
      }
      var none=document.getElementById('qrnone');
      if(none) none.hidden=shown>0;
    });
  }
}
function playBtn(sid,name,big){
  var r=reciter(), ok=recHas(r,sid);
  return '<button class="'+(big?'btn wide qlbtn':'qplay')+(ok?'':' off')+'" data-act="qp" data-sid="'+sid+'"'+
    (ok?'':' data-off="1"')+' aria-label="تشغيل سورة '+esc(name||'')+'"><span class="qpico">'+IC.play+'</span>'+
    (big?'<span class="qlt">استمع للسورة</span>':'')+'</button>';
}
function listenCard(n){
  var r=reciter(), ok=recHas(r,n);
  var h='<div class="qlisten">'+playBtn(n,'',true)+
    '<div class="qrecnote">بصوت <b data-qrecname>'+esc(r.name)+'</b></div>';
  if(!ok) h+='<div class="qrecwarn">التلاوة دي مش متاحة بصوت '+esc(r.name)+' — <span data-act="qsheet">اختار قارئ تاني</span></div>';
  h+='<button class="btn ghost wide qdlbig" data-act="qdl" data-big="1" data-sid="'+n+'">'+(dlGet(r.id,n)?('محمّلة · '+fmtSize(dlGet(r.id,n).bytes)+' — اضغط للحذف'):'تنزيل السورة')+'</button>';
  return h+'</div>';
}
function dlBtn(sid){
  var rid=reciterId(), d=dlGet(rid,sid), st=(DL[rid+':'+sid]||{}).state;
  var inner=(st==='run')?'<span class="qdlp">…</span>':(d?'✓':(st==='err'?'!':IC.down));
  return '<button class="qdl'+(d?' on':'')+(st==='run'?' run':'')+(st==='err'?' err':'')+'" data-act="qdl" data-sid="'+sid+'" aria-label="تنزيل السورة">'+inner+'</button>';
}

/* ============================ تنزيل التلاوات + أوفلاين ============================ */
var ACACHE='deenna-audio-v1';
var DL={}, DLMAP={};
function dlKey(rid,sid){ return '/__deenna-audio/'+rid+'/'+sid+'.mp3'; }
function dlMeta(){ return store.get('deenna.dl',{}); }
function dlSave(m){ store.set('deenna.dl',m); }
function dlGet(rid,sid){ var m=dlMeta(); return m[rid+':'+sid]||null; }
function dlTotal(){
  var m=dlMeta(), b=0, n=0;
  for(var k in m){ if(!m.hasOwnProperty(k)) continue; b+=(m[k].bytes||0); n++; }
  return {bytes:b,count:n};
}
function fmtSize(b){
  b=+b||0;
  if(b>=1048576) return arNum((b/1048576).toFixed(1))+' م.ب';
  if(b>=1024) return arNum(Math.round(b/1024))+' ك.ب';
  return arNum(b)+' بايت';
}
function dlHeadSize(rid,sid){
  return fetchTO(qaUrl(reciterById(rid),sid), 8000, {method:'HEAD',cache:'no-store'}).then(function(r){
    return r.ok?(+r.headers.get('content-length')||0):0;
  }).catch(function(){ return 0; });
}
function dlSource(sid,rid){
  var key=rid+':'+sid;
  if(DLMAP[key]) return Promise.resolve(DLMAP[key]);
  if(!('caches' in window)) return Promise.resolve(qaUrl(reciterById(rid),sid));
  return caches.open(ACACHE).then(function(c){ return c.match(dlKey(rid,sid)); }).then(function(res){
    if(!res) return qaUrl(reciterById(rid),sid);
    return res.blob().then(function(b){ DLMAP[key]=URL.createObjectURL(b); return DLMAP[key]; });
  }).catch(function(){ return qaUrl(reciterById(rid),sid); });
}
function dlRender(b){
  var sid=+b.getAttribute('data-sid'), rid=reciterId();
  var d=dlGet(rid,sid), st=(DL[rid+':'+sid]||{}).state, big=b.getAttribute('data-big')==='1';
  b.className=(big?'btn ghost wide qdlbig':'qdl')+(d?' on':'')+(st==='run'?' run':'')+(st==='err'?' err':'');
  if(st==='run'){
    var p=DL[rid+':'+sid], pct=(p&&p.total)?Math.min(99,Math.round(p.got/p.total*100)):0;
    b.innerHTML=big?('بنزّل… '+arNum(pct)+'٪'):('<span class="qdlp">'+arNum(pct)+'٪</span>');
    return;
  }
  if(st==='err'){ b.innerHTML=big?'التنزيل وقف — جرّب تاني':'!'; return; }
  if(d){ b.innerHTML=big?('محمّلة · '+fmtSize(d.bytes)+' — اضغط للحذف'):'✓'; return; }
  b.innerHTML=big?'تنزيل السورة':IC.down;
}
function dlPaint(sid){
  var bs=document.querySelectorAll('[data-act="qdl"][data-sid="'+sid+'"]');
  for(var i=0;i<bs.length;i++) dlRender(bs[i]);
  var mk=document.querySelectorAll('[data-dlm="'+sid+'"]');
  var have=!!dlGet(reciterId(),sid);
  for(var j=0;j<mk.length;j++) mk[j].hidden=!have;
  dlSummary();
}
function dlSummary(){
  var el=document.getElementById('qdlsum'); if(!el) return;
  var t=dlTotal();
  if(!t.count){ el.hidden=true; el.innerHTML=''; return; }
  el.hidden=false;
  el.innerHTML='<span>التحميلات: '+arNum(t.count)+' سورة · '+fmtSize(t.bytes)+'</span>';
}
function dlSheet(sid){
  var r=reciter(), d=dlGet(r.id,sid);
  if(!recHas(r,sid)){ toast('السورة دي مش متاحة بصوت '+r.name); return; }
  sheetEl.hidden=false;
  if(d){
    sheetEl.innerHTML='<div class="sheet-in"><button class="sheet-x" data-act="closesheet">'+IC.close+'</button>'+
      '<h4>سورة '+esc(surahName(sid))+'</h4>'+
      '<div class="small">محمّلة بصوت '+esc(r.name)+' — '+fmtSize(d.bytes)+'</div>'+
      '<button class="btn wide" data-act="qdldel" data-sid="'+sid+'" style="margin-top:12px">حذف التنزيل</button>'+
      '<div class="src">لو حذفتها هتشتغل من الإنترنت تاني.</div></div>';
    return;
  }
  sheetEl.innerHTML='<div class="sheet-in"><button class="sheet-x" data-act="closesheet">'+IC.close+'</button>'+
    '<h4>تنزيل سورة '+esc(surahName(sid))+'</h4>'+
    '<div class="small" id="qdlsz">بجيب الحجم…</div>'+
    '<button class="btn wide" id="qdlgo" data-act="qdlgo" data-sid="'+sid+'" disabled style="margin-top:12px">تنزيل</button>'+
    '<div class="src">بتتحفظ على الجهاز وتشتغل من غير إنترنت.</div></div>';
  dlHeadSize(r.id,sid).then(function(n){
    var e=document.getElementById('qdlsz'), b=document.getElementById('qdlgo');
    if(!e||!b) return;
    if(!n){ e.textContent='مش قادر أعرف الحجم دلوقتي — جرّب تاني'; return; }
    e.innerHTML='الحجم: <b>'+fmtSize(n)+'</b> · بصوت '+esc(r.name);
    b.disabled=false;
    b.setAttribute('data-bytes',n);
  });
}
function dlGo(sid,bytes){
  var r=reciter(), rid=r.id, key=rid+':'+sid;
  closeSheet();
  if(!('caches' in window)){ toast('الجهاز ده مش بيدعم حفظ التلاوات'); return; }
  var start=function(){
    DL[key]={state:'run',got:0,total:+bytes||0};
    dlPaint(sid);
    dlFetch(rid,sid);
  };
  if(navigator.storage&&navigator.storage.estimate&&bytes){
    navigator.storage.estimate().then(function(e){
      if(e&&e.quota&&(e.quota-e.usage)<bytes*1.2){ toast('المساحة على الجهاز مش كافية للسورة دي'); return; }
      start();
    }).catch(start);
  } else start();
}
function dlFetch(rid,sid){
  var key=rid+':'+sid, url=qaUrl(reciterById(rid),sid);
  fetchTO(url, 45000, {cache:'no-store'}).then(function(res){
    if(!res.ok) throw new Error('http '+res.status);
    var total=+res.headers.get('content-length')||0;
    if(!res.body||!res.body.getReader) return res.blob().then(function(b){ return {blob:b}; });
    var reader=res.body.getReader(), chunks=[], got=0;
    function pump(){
      return reader.read().then(function(x){
        if(x.done) return;
        chunks.push(x.value); got+=x.value.length;
        DL[key].got=got; DL[key].total=total||got;
        dlPaint(sid);
        return pump();
      });
    }
    return pump().then(function(){ return {blob:new Blob(chunks,{type:'audio/mpeg'})}; });
  }).then(function(out){
    var blob=out.blob;
    return caches.open(ACACHE).then(function(c){
      return c.put(dlKey(rid,sid),new Response(blob,{headers:{'Content-Type':'audio/mpeg'}}));
    }).then(function(){
      var m=dlMeta(); m[key]={bytes:blob.size,ts:Date.now()}; dlSave(m);
      if(DLMAP[key]){ try{ URL.revokeObjectURL(DLMAP[key]); }catch(e){} delete DLMAP[key]; }
      DL[key]={state:'done'};
    });
  }).catch(function(err){
    DL[key]={state:'err'};
    var msg=/quota/i.test(String((err&&err.name)||(err&&err.message)))?'المساحة على الجهاز خلصت — امسح تحميلات قديمة':'التنزيل وقف — اتأكد من الإنترنت وجرّب تاني';
    toast(msg);
  }).then(function(){ dlPaint(sid); });
}
function dlDel(sid){
  var rid=reciterId(), key=rid+':'+sid;
  if('caches' in window){ caches.open(ACACHE).then(function(c){ return c.delete(dlKey(rid,sid)); }).catch(function(){}); }
  if(DLMAP[key]){ try{ URL.revokeObjectURL(DLMAP[key]); }catch(e){} delete DLMAP[key]; }
  var m=dlMeta(); delete m[key]; dlSave(m);
  DL[key]={state:'idle'};
  closeSheet(); dlPaint(sid); toast('اتحذفت من التحميلات');
}

/* ============================ شاشة القفل (Media Session) ============================ */
var ART=null;
function qaArtwork(){
  if(ART) return ART;
  ART=[];
  fetchTO('deenna-manifest.webmanifest', 8000).then(function(r){ return r.json(); }).then(function(m){
    var icons=(m&&m.icons)||[], out=[];
    for(var i=0;i<icons.length;i++){
      if(icons[i]&&icons[i].src&&/png/i.test(icons[i].type||'')) out.push({src:icons[i].src,sizes:icons[i].sizes||'',type:'image/png'});
    }
    if(out.length){ ART=out; qaMedia(); }
  }).catch(function(){});
  return ART;
}
function qaPos(){
  try{
    if(!('mediaSession' in navigator)||!navigator.mediaSession.setPositionState) return;
    var el=QA.el;
    if(!el||!isFinite(el.duration)||!el.duration) return;
    navigator.mediaSession.setPositionState({duration:el.duration,playbackRate:el.playbackRate||1,position:Math.min(el.currentTime,el.duration)});
  }catch(e){}
}
function qaSeekTo(t){
  var el=QA.el; if(!el) return;
  try{ el.currentTime=Math.max(0,Math.min(t,el.duration||t)); }catch(e){}
  qaTick(); qaPos();
}
function qaSeekBy(d){
  var el=QA.el; if(!el) return;
  qaSeekTo((el.currentTime||0)+d);
}
function qaMedia(){
  try{
    if(!('mediaSession' in navigator)) return;
    var ms=navigator.mediaSession;
    if(!QA.msInit){
      try{ ms.setActionHandler('play',function(){ if(QA.sid) qaPlay(QA.sid,true); }); }catch(e){}
      try{ ms.setActionHandler('pause',function(){ qaPause(); }); }catch(e){}
      try{ ms.setActionHandler('stop',function(){ qaStop(); }); }catch(e){}
      try{ ms.setActionHandler('seekbackward',function(d){ qaSeekBy(-((d&&d.seekOffset)||15)); }); }catch(e){}
      try{ ms.setActionHandler('seekforward',function(d){ qaSeekBy((d&&d.seekOffset)||15); }); }catch(e){}
      try{ ms.setActionHandler('seekto',function(d){ if(d&&d.seekTime!=null) qaSeekTo(d.seekTime); }); }catch(e){}
      QA.msInit=true;
    }
    if(!QA.sid){ return; }
    if(window.MediaMetadata){
      ms.metadata=new MediaMetadata({
        title:'سورة '+(surahName(QA.sid)||''),
        artist:reciterById(QA.rid).name,
        album:'ديننا — القرآن الكريم',
        artwork:qaArtwork()
      });
    }
    ms.playbackState=(QA.state==='playing'||QA.state==='buffering'||QA.state==='loading')?'playing':'paused';
  }catch(e){}
}

/* ============================ القرآن ============================ */
var qSearch='';
function viewQuran(){
  navBar('quran');
  loader('بجيب فهرس السور…');
  Promise.all([qmeta(),data('pages').catch(function(){return null;})]).then(function(R){
    var Q=R[0], PG=R[1];
    window.__qStartPage={};
    if(PG){ for(var i=0;i<PG.length;i++){ var r=PG[i];
      for(var sn=r[1];sn<=r[3];sn++){ if(window.__qStartPage[sn]==null && (sn>r[1]||r[2]===1)) window.__qStartPage[sn]=r[0]; }
    } }
    var h=topbar('ديننا','القرآن الكريم',{noGear:false});
    /* v222: أكمل من حيث وقفت مضغوط، والسور بدري، والأدوات قابلة للطي */
    var pm=pmLast();
    if(pm){
      h+='<a class="qcont" href="#/mushaf/'+pm.page+'"><span class="qc-ic">'+IL.quran+'</span>'+
        '<span class="qc-tx"><span class="qc-t">أكمل من حيث وقفت</span><span class="qc-s">'+esc(pmWhere(pm))+'</span></span>'+
        '<span class="chev">‹</span></a>';
    } else if(P.lastRead && Q.meta[P.lastRead.s-1]){
      h+='<a class="qcont" href="#/quran/'+P.lastRead.s+'"><span class="qc-ic">'+IL.quran+'</span>'+
        '<span class="qc-tx"><span class="qc-t">أكمل من حيث وقفت</span><span class="qc-s">سورة '+esc(Q.meta[P.lastRead.s-1].name)+' · من الآية '+arNum(P.lastRead.a||1)+'</span></span>'+
        '<span class="chev">‹</span></a>';
    }
    h+='<div class="search"><span>🔍</span><input id="qs" placeholder="دوّر على سورة بالاسم أو الرقم" value="'+esc(qSearch)+'" inputmode="text"></div>';
    h+='<div class="qchips"><button data-act="go" data-href="#/search">🔍 بحث في الآيات</button>'+
       '<button data-act="go" data-href="#/goto">↧ روح لموضع</button>'+
       '<button id="qtools-btn" aria-expanded="false">🧰 أدوات القرآن ▾</button></div>';
    h+='<div class="qtools" id="qtools" hidden><div class="qtool-grid">'+
      qTool('#/mushafs','quran','المصاحف')+
      qTool('#/tilawa','ruqya','تدريب التلاوة')+
      qTool('#/khatma-plan','quran','الحفظ والختمة')+
      qTool('#/tafsir-search','book2','بحث وتفسير')+
      qTool('#/hifz2','quran','الحفظ والتسميع')+
      qTool('#/baqara','quran','ورد البقرة')+
      qTool('#/radio','quran','إذاعات القرآن')+
      qTool('#/wird','adhkar','وردي')+
      qTool('#/mushaf/1','quran','المصحف بالصفحات')+
      '</div>'+reciterBar()+
      '<div class="qdlsum" id="qdlsum" hidden></div></div>';
    h+='<div class="qsurah-h"><b>السور</b><span>'+arNum(Q.meta.length)+' سورة · دوس على أي كارت للقراءة</span></div>';
    h+='<div id="qlist"></div>';
    appEl.innerHTML=h;
    drawSurahList(Q);
    dlSummary();
    qaSync();
    var tb=document.getElementById('qtools-btn'), tp=document.getElementById('qtools');
    if(tb&&tp) tb.addEventListener('click',function(){
      var open=tp.hidden; tp.hidden=!open;
      tb.classList.toggle('on',open);
      tb.setAttribute('aria-expanded',open?'true':'false');
      tb.textContent=open?'🧰 أدوات القرآن ▴':'🧰 أدوات القرآن ▾';
    });
    var inp=document.getElementById('qs');
    inp.addEventListener('input',function(){ qSearch=inp.value; drawSurahList(Q); });
  }).catch(fail);
}
function qTool(href,icon,label){
  return '<a class="qtool" href="'+href+'"><span class="qt-ic">'+(IL[icon]||IL.quran)+'</span><span>'+label+'</span></a>';
}
function drawSurahList(Q){
  var list=document.getElementById('qlist'); if(!list) return;
  var term=qSearch.trim();
  var rows='';
  for(var i=0;i<Q.meta.length;i++){
    var m=Q.meta[i];
    if(term && m.name.indexOf(term)===-1 && String(m.n)!==term && arNum(m.n)!==term) continue;
    var pg=window.__qStartPage?window.__qStartPage[m.n]:null;
    rows+='<div class="qcard2"><a class="qc-main" href="#/quran/'+m.n+'~1">'+
      '<span class="qc-top"><span class="qc-num num num-tabular" dir="ltr">'+arNum(m.n)+'</span>'+
      '<span class="qc-name">سورة '+esc(m.name)+'</span></span>'+
      '<span class="qc-meta">'+m.type+' · <span class="num num-tabular">'+arNum(m.count)+'</span> آية'+
      (pg?' · صفحة <span class="num num-tabular">'+arNum(pg)+'</span>':'')+
      ' <span class="dlmark" data-dlm="'+m.n+'" hidden>· محمّل ✓</span></span></a>'+
      '<div class="qc-act">'+playBtn(m.n,m.name)+dlBtn(m.n)+'</div></div>';
  }
  list.innerHTML = rows || '<div class="empty">مفيش سورة بالاسم ده</div>';
  try{ qaSync(); }catch(e){}
}
/* ============================ وضع المصحف ============================ */
/* تقسيم الصفحات هو تقسيم مصحف المدينة الحقيقي (٦٠٤ صفحة)، لكن التخطيط هنا
   ستايل قراءة: علامات آيات مزخرفة وعناوين سور وأرقام صفحات — مش الصفحة
   المطبوعة سطر بسطر. */
var MSH=null;
function mshPaperOn(){ return S.msh!=='plain'; }
function mushafMeta(){ return MSH?Promise.resolve(MSH):data('mushaf').then(function(j){ MSH=j; return j; }); }
function juzOfPage(page){
  var pj=PAGEJUZ&&PAGEJUZ[String(page)];
  return pj?{juz:pj[0],hizb:pj[1]}:{juz:1,hizb:1};
}
function juzOfVerse(s,a){
  var out={juz:1,hizb:1}, i;
  if(!MSH) return out;
  for(i=0;i<MSH.juz.length;i++){ var j=MSH.juz[i]; if(j[0]<s||(j[0]===s&&j[1]<=a)) out.juz=j[2]; }
  for(i=0;i<MSH.hizb.length;i++){ var hz=MSH.hizb[i]; if(hz[0]<s||(hz[0]===s&&hz[1]<=a)) out.hizb=hz[2]; }
  return out;
}
function pageOfAyah(s,a,PG){
  for(var i=0;i<PG.length;i++){ var r=PG[i];
    if((r[1]<s||(r[1]===s&&r[2]<=a))&&(r[3]>s||(r[3]===s&&r[4]>=a))) return r[0]; }
  return 1;
}
function pageOfSurah(s){
  return data('pages').then(function(PG){
    for(var i=0;i<PG.length;i++){ if(PG[i][1]<=s&&s<=PG[i][3]) return PG[i][0]; }
    return 1;
  });
}
var MSHLINES=null, PAGEJUZ=null;
function mshLines(){ return MSHLINES?Promise.resolve(MSHLINES):data('lines').then(function(j){ MSHLINES=j; return j; }); }
function renderMushafPage(page,PG,Q,ctx){ /* v223: ctx={s,a} قارئ سورة بالصفحات */
  var L=MSHLINES[String(page)]||[];
  var prow=PG[page-1]||[page,1,1,1,1];
  var starts=juzOfPage(page);
  var need={}, i, j;
  for(i=0;i<L.length;i++) for(j=0;j<L[i].length;j++) need[L[i][j][0]]=1;
  var sids=Object.keys(need);
  var jobs=sids.map(function(s){ return surahText(+s); });
  jobs.push(data('qnav').catch(function(){return null;}));
  Promise.all(jobs).then(function(texts){
    var QN=texts.pop(), RUB={};
    if(QN&&QN.rub) for(var ri=0;ri<QN.rub.length;ri++) RUB[QN.rub[ri][0]+':'+QN.rub[ri][1]]=ri;
    var T={}; for(i=0;i<sids.length;i++) T[sids[i]]=texts[i];
    var _pp=mshPaperOn(), _pn=[], _k;
    for(_k=prow[1];_k<=prow[3];_k++) if(Q.meta[_k-1]) _pn.push('سورة '+Q.meta[_k-1].name);
    var _rng=(prow[1]===prow[3])
      ?('الآيات '+arNum(prow[2])+'–'+arNum(prow[4]))
      :('سورة '+esc(Q.meta[prow[1]-1].name)+' '+arNum(prow[2])+' ← سورة '+esc(Q.meta[prow[3]-1].name)+' '+arNum(prow[4]));
    var h=ctx
      ? topbar('سورة '+esc(Q.meta[ctx.s-1].name),'صفحة '+arNum(page)+' من '+arNum(PG.length)+' · '+_rng+' · الجزء '+arNum(starts.juz),{back:true})
      : topbar('المصحف','الجزء '+arNum(starts.juz)+' · الحزب '+arNum(starts.hizb),{back:true,left:'<button class="asmini" data-act="autoscroll" id="asbtn">تمرير تلقائي</button><button class="asmini" data-act="asspeed" id="assp" hidden>'+asLabel()+'</button>'});
    if(ctx){ P.lastRead={s:ctx.s,a:ctx.a||prow[2],p:page}; saveP(); }
    if(!ctx) h+='<div class="msh-sel">'+
      '<a class="chip on" href="#/mushaf/'+page+'">📖 ديننا — حفص</a>'+
      '<a class="chip" href="#/mushaf-page/madani-dark/'+page+'">🕌 المدينة مطبوع</a>'+
      '<a class="chip" href="#/mushaf-page/tajweed-dark/'+page+'">🎨 تجويد</a>'+
      '<a class="chip" href="#/mushaf-page/riw-warsh/'+page+'">ورش</a>'+
      '<a class="chip" href="#/mushaf-page/riw-qalun/'+page+'">قالون</a>'+
      '<a class="chip" href="#/mushafs">كل المصاحف والروايات ‹</a></div>'+
      '<div class="msh-zoombar"><button class="btn ghost" id="msh-zout">➖ تصغير</button>'+
      '<span class="small" id="msh-zlbl">١٠٠٪</span>'+
      '<button class="btn ghost" id="msh-zin">➕ تكبير</button></div>';
    if(!ctx) h+=pmPageBar(page,prow[1],prow[2]); /* v210: العلامة فوق الصفحة كمان عشان تبقى باينة */
    h+= _pp ? '<div class="msh-zoomwrap" id="mshzoomwrap"><div class="msh paper" id="mshpage"><div class="pg-frame"><div class="pg-head"><span class="pg-sura">'+esc(_pn[0]||'')+'</span><span class="pg-juzh">الجزء '+arNum(starts.juz)+' · الحزب '+arNum(starts.hizb)+'</span></div><div class="pg-body" id="mshbody" data-pg="'+page+'">'
            : '<div class="msh-zoomwrap" id="mshzoomwrap"><div class="msh" id="mshpage"><div class="msh-pg" id="mshbody" data-pg="'+page+'">';
    for(i=0;i<L.length;i++){
      var line=L[i];
      if(line.length&&line[0][0]&&line[0][1]===1&&line[0][2]===1){ /* v209: عنوان السورة والبسملة سطرين من الـ١٥ */
        var ss=line[0][0];
        h+='<div class="msh-sh"><div class="msh-sn">سورة '+esc(Q.meta[ss-1].name)+'</div>'+
           '<div class="msh-sm">'+esc(Q.meta[ss-1].type)+' · '+arNum(Q.meta[ss-1].count)+' آية</div></div>';
        if(ss!==1&&ss!==9) h+='<div class="bism">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>';
      }
      var wc=0; for(j=0;j<line.length;j++) wc+=(line[j][3]-line[j][2]+1);
      h+='<div class="msh-ln'+(wc<6?' short':'')+'">';
      for(j=0;j<line.length;j++){
        var r=line[j], s=r[0], ay=r[1], w1=r[2], w2=r[3];
        var toks=String((T[s]||[])[ay-1]||'').split(/\s+/).filter(function(x){return x;});
        /* v209-fix: ترتيب الكلمات في lines.json بيعدّ الكلمات الحقيقية بس،
           وعلامات الوقف (ۖ ۗ ۚ...) رموز منفصلة في النص. لو عدّيناها كلمات
           السطر بيخلص بدري وآخر الآية بيقع (زي البقرة ٧: ولهم عذاب عظيم).
           فبنلزق كل علامة في الكلمة اللي قبلها ونعدّ الكلمات الحقيقية بس. */
        var units=[], k;
        for(k=0;k<toks.length;k++){
          if(isMarkTok(toks[k])){ if(units.length) units[units.length-1].m+=toks[k]; }
          else units.push({w:toks[k],m:''});
        }
        /* الصافات ١٣٠: «إِلْ يَاسِينَ» كلمتين في النص وكلمة واحدة في عدّ السطور */
        if(s===37&&ay===130&&units.length===4){ units[2].w+=' '+units[3].w; units[2].m+=units[3].m; units.pop(); }
        if(w1===1&&RUB[s+':'+ay]!==undefined){
          var ridx=RUB[s+':'+ay], rord=['الأول','الثاني','الثالث','الرابع'][ridx%4], rhizb=Math.floor(ridx/4)+1;
          var rlbl=(ridx%8===0)?('الجزء '+arNum(ridx/8+1)+' · الربع '+rord)
                  :(ridx%4===0)?('الحزب '+arNum(rhizb)+' · الربع '+rord)
                  :('الربع '+rord);
          h+='<span class="rub-mark" data-rub="'+(ridx+1)+'">۞ '+rlbl+'</span> ';
        }
        for(k=w1;k<=w2;k++){
          var u=units[k-1]; if(!u) continue;
          h+='<span class="w'+(ctx&&s===ctx.s&&ay===ctx.a&&!(prow[1]===s&&prow[2]===ay)?' ay-hl':'')+'" data-sid="'+s+'" data-i="'+ay+'" data-w="'+k+'">'+esc(u.w)+'</span>'+(u.m?'<span class="msh-mk">'+esc(u.m)+'</span>':'')+' ';
        }
        var isVerseEnd=(r[3]===units.length);
        if(isVerseEnd) h+=' <span class="an mo ayah'+(ctx&&s===ctx.s&&ay===ctx.a&&!(prow[1]===s&&prow[2]===ay)?' ay-hl':'')+'" data-sid="'+s+'" data-i="'+ay+'">'+arNum(ay)+'</span> ';
      }
      h+='</div>';
    }
    h+='</div>';
    if(_pp){
      h+='<div class="pg-foot"><span class="pg-side">الجزء '+arNum(starts.juz)+'</span>'+
         '<span class="pg-num">'+arNum(page)+'</span>'+
         '<span class="pg-side">'+esc((prow[3]&&Q.meta[prow[3]-1])?Q.meta[prow[3]-1].name:'')+'</span></div></div></div></div>';
    } else { h+='</div></div>'; }
    if(ctx){
      var _pv=page>1?PG[page-2]:null, _nx=page<PG.length?PG[page]:null;
      h+='<div class="msh-nav pg-nav">'+
         (_pv?'<a class="btn ghost" id="pg-prev" href="#/quran/'+_pv[1]+'~'+_pv[2]+'">‹ السابقة</a>':'<span></span>')+
         '<span class="pg-ind">صفحة '+arNum(page)+' / '+arNum(PG.length)+'</span>'+
         (_nx?'<a class="btn ghost" id="pg-next" href="#/quran/'+_nx[1]+'~'+_nx[2]+'">التالية ›</a>':'<span></span>')+
         '</div>';
      h+='<div class="pg-tools"><button class="btn ghost" id="msh-zout">➖</button><span class="small" id="msh-zlbl">١٠٠٪</span><button class="btn ghost" id="msh-zin">➕ تكبير</button>'+
         '<a class="btn ghost" style="text-decoration:none" href="#/quran-scroll/'+ctx.s+'~'+(ctx.a||1)+'">عرض الآيات بالتمرير</a></div>';
      h+=pmPageBar(page,prow[1],prow[2]);
      h+='<div class="note">اسحب يمين للصفحة التالية وشمال للسابقة، أو استخدم الأزرار. دوس على أي كلمة يجيب نطقها وتفسير آيتها، وعلى رقم الآية يفتح التفسير.</div>';
    } else {
    h+='<div class="msh-ft"'+(_pp?' style="margin-top:12px"':'')+'><span>صفحة '+arNum(page)+' من '+arNum(PG.length)+'</span></div>';
    h+=pmPageBar(page,prow[1],prow[2]);
    h+='<div class="msh-nav">'+
       (page>1?'<a class="btn ghost" href="#/mushaf/'+(page-1)+'">الصفحة السابقة</a>':'<span></span>')+
       (page<PG.length?'<a class="btn ghost" href="#/mushaf/'+(page+1)+'">الصفحة التالية</a>':'<span></span>')+
       '</div>';
    h+='<div class="msh-jump"><label class="small">روح لصفحة (١–٦٠٤)</label><input id="msh-jump-pg" type="number" min="1" max="604" value="'+page+'"><button class="btn ghost" id="msh-jump-go">روح</button>'+
       '<a class="btn ghost" style="text-decoration:none" href="#/mushaf-page/madani-dark/'+page+'">🖼 صورة الصفحة المطبوعة</a></div>';
    h+='<div class="note">دي صفحة مصحف المدينة بسطورها الحقيقية (٦٠٤ صفحة، ١٥ سطر للصفحة)، والخط بيتصغّر لوحده عشان كل سطر يفضل في مكانه من غير ما يتكسر. دوس على أي كلمة يجيب نطقها وتفسير آيتها، وعلى رقم الآية يفتح التفسير. وكبّر الصفحة بأزرار التكبير، وبدّل المصحف أو الرواية من فوق. وعلامة ۞ الذهبية عند بداية كل ربع وحزب وجزء.</div>';
    }
    appEl.innerHTML=h;
    window.scrollTo(0,0);
    mshFitPage();
    var _zi=document.getElementById('msh-zin'),_zo=document.getElementById('msh-zout');
    if(_zi)_zi.onclick=function(){ MSH_ZOOM=Math.min(2.5,Math.round((MSH_ZOOM+0.25)*100)/100); mshFitPage(); };
    if(_zo)_zo.onclick=function(){ MSH_ZOOM=Math.max(1,Math.round((MSH_ZOOM-0.25)*100)/100); mshFitPage(); };
    if(ctx){
      var _pgEl=document.getElementById('mshpage'), _tx=null, _ty=null;
      if(_pgEl){
        _pgEl.addEventListener('touchstart',function(e){ var t=e.changedTouches[0]; _tx=t.clientX; _ty=t.clientY; },{passive:true});
        _pgEl.addEventListener('touchend',function(e){
          if(_tx==null) return; var t=e.changedTouches[0], dx=t.clientX-_tx, dy=t.clientY-_ty; _tx=null;
          if(Math.abs(dx)<60||Math.abs(dx)<Math.abs(dy)*1.4) return;
          var b=document.getElementById(dx>0?'pg-next':'pg-prev'); if(b) location.hash=b.getAttribute('href');
        },{passive:true});
      }
      var _hl=document.querySelector('.ay-hl');
      if(_hl) setTimeout(function(){ try{ var r=_hl.getBoundingClientRect(); if(r.bottom>innerHeight-90||r.top<70) _hl.scrollIntoView({block:'center'}); }catch(e){} },80);
      try{ qaSync(); }catch(e){}
    }
    var _jg=document.getElementById('msh-jump-go');
    if(_jg)_jg.onclick=function(){var v=+document.getElementById('msh-jump-pg').value;
      if(v>=1&&v<=604)location.hash='#/mushaf/'+v;};
  }).catch(fail);
}
/* v209: تصغير خط الصفحة تلقائيًا عشان أطول سطر حقيقي يكفي عرض الشاشة من غير كسر */
var MSH_ZOOM=1;
function mshFitPage(){
  var body=document.getElementById('mshbody'); if(!body)return;
  var lines=body.querySelectorAll('.msh-ln'); if(!lines.length)return;
  var wrap=document.getElementById('mshzoomwrap'), pg=document.getElementById('mshpage');
  var BASE=24;
  /* v211: نقيس على عرض ١٠٠٪ الأول، وبعدين نكبّر الخط والعرض بنفس النسبة
     عشان كل ضغطة تكبير تكبّر فعليًا وما تقفش عند حد */
  if(pg) pg.style.width='100%';
  body.style.setProperty('--msh-fit',BASE+'px');
  var avail=body.clientWidth; if(!avail)return;
  var max=0,i,w;
  for(i=0;i<lines.length;i++){ w=lines[i].scrollWidth; if(w>max)max=w; }
  if(!max)return;
  var baseSize=Math.max(14,Math.floor(BASE*avail/max*10)/10);
  if(pg) pg.style.width=(MSH_ZOOM*100)+'%';
  var size=Math.round(baseSize*MSH_ZOOM*10)/10;
  body.style.setProperty('--msh-fit',size+'px');
  var zl=document.getElementById('msh-zlbl'); if(zl) zl.textContent=arNum(Math.round(MSH_ZOOM*100))+'٪';
  /* السطر القصير فعلًا (آخر سورة/صفحة) في المنتصف زي المطبوع، والباقي مضبوط من الجانبين */
  for(i=0;i<lines.length;i++){
    lines[i].classList.toggle('short',(+body.getAttribute('data-pg')<=2)||lines[i].scrollWidth<avail*MSH_ZOOM*0.62); /* صفحتا الفاتحة وأول البقرة في المنتصف زي المطبوع */
  }
}
window.addEventListener('resize',function(){ if(document.getElementById('mshbody'))mshFitPage(); });
function lastWordOf(ay,txt){
  var toks=String(txt||'').split(/\s+/).filter(function(x){return x&&!isMarkTok(x);});
  return toks.length;
}
function viewMushaf(arg){
  navBar('quran');
  loader('بجلب الصفحة…');
  Promise.all([data('pages'),mushafMeta(),qmeta(),mshLines().catch(function(){return null;}),
    (PAGEJUZ?Promise.resolve(PAGEJUZ):data('pagejuz').then(function(j){PAGEJUZ=j;return j;}).catch(function(){return null;}))]).then(function(R){
    var PG=R[0], Q=R[2];
    /* #/mushaf/s18 = بداية سورة الكهف (صفحة ٢٩٣)؛ #/mushaf/18 = صفحة ١٨ نفسها.
       قبل كده زرار السورة كان بيبعت رقم السورة كأنه رقم صفحة. */
    if(/^s\d+$/.test(String(arg||''))){
      return pageOfSurah(+String(arg).slice(1)||1).then(function(pp){ location.hash='#/mushaf/'+pp; });
    }
    var page=+arg||1;
    if(String(arg)!==String(page) && page>=1 && page<=PG.length){ location.hash='#/mushaf/'+page; return; }
    if(!(page>=1&&page<=PG.length)){ location.hash='#/mushaf/'+(page>PG.length?PG.length:1); return; }
    var row=PG[page-1], s1=row[1], a1=row[2], s2=row[3], a2=row[4];
    if(MSHLINES && MSHLINES[String(page)]) return renderMushafPage(page,PG,Q);
    var starts=juzOfPage(page);
    var jobs=[], s;
    for(s=s1;s<=s2;s++) jobs.push(surahText(s));
    Promise.all(jobs).then(function(texts){
      var _pp2=mshPaperOn(), _pn2=[], _k2;
      for(_k2=s1;_k2<=s2;_k2++) if(Q.meta[_k2-1]) _pn2.push('سورة '+Q.meta[_k2-1].name);
      var h=topbar('المصحف','الجزء '+arNum(starts.juz)+' · الحزب '+arNum(starts.hizb),{back:true,left:'<button class="asmini" data-act="autoscroll" id="asbtn">تمرير تلقائي</button><button class="asmini" data-act="asspeed" id="assp" hidden>'+asLabel()+'</button>'});
      h+= _pp2 ? '<div class="msh paper"><div class="pg-frame"><div class="pg-head"><span class="pg-sura">'+esc(_pn2.join(' · '))+'</span></div><div class="pg-body">'
               : '<div class="msh">';
      for(s=s1;s<=s2;s++){
        var ay=texts[s-s1], from=(s===s1?a1:1), to=(s===s2?a2:Q.meta[s-1].count), i;
        if(from===1){
          h+='<div class="msh-sh"><div class="msh-sn">سورة '+esc(Q.meta[s-1].name)+'</div>'+
             '<div class="msh-sm">'+esc(Q.meta[s-1].type)+' · '+arNum(Q.meta[s-1].count)+' آية</div></div>';
          if(s!==1&&s!==9) h+='<div class="bism">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>';
        }
        h+='<div class="qtext msh-t" style="font-size:'+S.qsize+'px">';
        for(i=from-1;i<to;i++){
          h+='<span class="ayah" data-sid="'+s+'" data-i="'+(i+1)+'">'+wordSpans(ay[i],s,i+1)+
             '<span class="an mo ayah" data-sid="'+s+'" data-i="'+(i+1)+'">'+arNum(i+1)+'</span></span> ';
        }
        h+='</div>';
      }
      if(_pp2){
        h+='<div class="pg-foot"><span class="pg-side">الجزء '+arNum(starts.juz)+'</span>'+
           '<span class="pg-num">'+arNum(page)+'</span>'+
           '<span class="pg-side">'+esc((s2&&Q.meta[s2-1])?Q.meta[s2-1].name:'')+'</span></div></div></div>';
      }
      h+='<div class="msh-ft"'+(_pp2?' style="margin-top:12px"':'')+'><span>صفحة '+arNum(page)+' من '+arNum(PG.length)+'</span></div>';
      h+=pmPageBar(page,s1,a1);
      h+='<div class="msh-nav">'+
         (page>1?'<a class="btn ghost" href="#/mushaf/'+(page-1)+'">الصفحة السابقة</a>':'<span></span>')+
         (page<PG.length?'<a class="btn ghost" href="#/mushaf/'+(page+1)+'">الصفحة التالية</a>':'<span></span>')+
         '</div>';
      h+='<div class="note">وضع المصحف: تقسيم الصفحات هو تقسيم مصحف المدينة (٦٠٤ صفحة)، لكن ده <b>ستايل قراءة</b> — علامات آيات وعناوين سور وأرقام صفحات — مش تخطيط الصفحة المطبوعة سطر بسطر. دوس على أي كلمة يجيب نطقها وتفسير آيتها، وعلى رقم الآية يفتح التفسير. وكبّر الصفحة بأزرار التكبير، وبدّل المصحف أو الرواية من فوق.</div>';
      appEl.innerHTML=h;
      window.scrollTo(0,0);
    }).catch(fail);
  }).catch(fail);
}
function viewSurah(n){
  /* v223: فتح السورة = صفحات مصحف حقيقية صفحة صفحة، مش تمرير طويل.
     #/quran/2~255 يفتح الصفحة اللي فيها الآية ويميّزها، و#/quran/2 من
     «أكمل من حيث وقفت» يكمّل من آخر موضع، وكروت السور تبعت ~1 للبداية. */
  navBar('quran');
  var jumpA=0, hasA=String(n).indexOf('~')>-1;
  if(hasA){ var jp=String(n).split('~'); n=+jp[0]; jumpA=+jp[1]||0; }
  if(!/^\d+$/.test(String(n))){ location.hash='#/quran'; return; }
  n=+n; if(!(n>=1&&n<=114)){ location.hash='#/quran'; return; }
  if(!hasA && P.lastRead && P.lastRead.s===n && P.lastRead.a>1) jumpA=P.lastRead.a;
  loader('بجلب الصفحة…');
  Promise.all([data('pages'),mushafMeta(),qmeta(),mshLines().catch(function(){return null;}),
    (PAGEJUZ?Promise.resolve(PAGEJUZ):data('pagejuz').then(function(j){PAGEJUZ=j;return j;}).catch(function(){return null;}))]).then(function(R){
    var PG=R[0], Q=R[2], m=Q.meta[n-1];
    if(!m){ location.hash='#/quran'; return; }
    var a=Math.min(Math.max(jumpA||1,1),m.count);
    if(!MSHLINES){ viewSurahScroll(n+'~'+a); return; }
    renderMushafPage(pageOfAyah(n,a,PG),PG,Q,{s:n,a:a});
  }).catch(function(){ viewSurahScroll(n+(jumpA?'~'+jumpA:'')); });
}
function viewSurahScroll(n){
  navBar('quran');
  var jumpA=0;
  if(String(n).indexOf('~')>-1){ var jp=String(n).split('~'); n=+jp[0]; jumpA=+jp[1]||0; }
  if(!/^\d+(~\d+)?$/.test(String(n))){ location.hash='#/quran'; return; }
  n=+n; if(!(n>=1&&n<=114)){ location.hash='#/quran'; return; }
  qmeta().then(function(Q){
    var m=Q.meta[n-1]; if(!m){ location.hash='#/quran'; return; }
    P.lastRead={s:n,a:jumpA||1}; saveP();
    return surahText(n).then(function(ay){
    if(S.tajweed && !TJ && !TJ_BUSY){
      TJ_BUSY=1;
      tjLoad(function(g,t){ var el=document.getElementById('tjbar'); if(el) el.textContent='بنزّل بيانات التجويد…'; })
        .then(function(){ TJ_BUSY=0; setTimeout(function(){ try{ route(); }catch(e){} },40); })
        .catch(function(){ TJ_BUSY=0; toast('مش قدرنا ننزّل بيانات التجويد — النص العادي شغال'); });
    }
    var h=topbar('سورة '+m.name, m.type+' · '+arNum(m.count)+' آية',{back:true});
    h+=tjLegend();
    h+='<div class="readerbar"><div class="b">'+
       '<a class="btn ghost" href="#/quran/'+n+'~'+(jumpA||1)+'" style="padding:6px 10px;font-size:var(--fs-12);text-decoration:none">📖 صفحات المصحف</a>'+
       '<button data-act="qsize" data-d="1" aria-label="تكبير">أ+</button>'+
       '<button data-act="qsize" data-d="-1" aria-label="تصغير">أ−</button>'+asButton()+'</div>'+
       '<div class="tiny muted">'+(S.tajweed?'الألوان للتجويد · اضغط على الآية تفتح تفسيرها':'كلمة = نطقها · رقم الآية = التفسير')+'</div></div>';
    h+=listenCard(n);
    h+=pmReaderBar();
    if(n!==1 && n!==9 && !mshPaperOn()) h+='<div class="bism">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>';
    if(mshPaperOn()){
      var _jz=MSH?juzOfVerse(n,1).juz:0;
      h+='<div class="msh-read paper"><div class="pg-frame">'+
         '<div class="pg-head"><span class="pg-sura">سُورَةُ '+esc(m.name)+'</span></div>'+(_jz?'<div class="pg-juz">الجزء '+arNum(_jz)+' · '+esc(m.type)+' · '+arNum(m.count)+' آية</div>':'')+'<div class="pg-body">'+
         ((n!==1&&n!==9)?'<div class="bism">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>':'')+
         '<div class="qtext quran-text" id="qt" style="font-size:'+S.qsize+'px">'+qtBody(ay,n,m.count)+'</div></div>'+
         '<div class="pg-foot"><span class="pg-side">'+esc(m.type)+'</span>'+
         '<span class="pg-num">'+arNum(m.count)+' آية</span>'+
         '<span class="pg-side">'+esc(m.name)+'</span></div></div></div>';
    } else {
      h+='<div class="qtext quran-text" id="qt" style="font-size:'+S.qsize+'px">'+qtBody(ay,n,m.count)+'</div>';
    }
    h+='<div class="mplayer">'+playBtn(n,m.name)+
       '<span class="mp-txt"><b>سورة '+esc(m.name)+'</b><i>بصوت <span data-qrecname>'+esc(reciter().name)+'</span></i></span>'+
       '<button class="mp-btn" data-act="qsize" data-d="-1" aria-label="تصغير الخط">أ−</button>'+
       '<button class="mp-btn" data-act="qsize" data-d="1" aria-label="تكبير الخط">أ+</button>'+
       '<button class="mp-btn" data-act="pmsethere" aria-label="علّم مكاني هنا">🔖</button></div>';
    h+='<div class="note">النص بالرسم العثماني من مشروع تنزيل، والتفسير من «الميسر» لمجمع الملك فهد. <a href="#/sources">المصادر</a></div>';
    if(n===55) h+='<div class="note">سورة الرحمن: جمهور العلماء على أنها مكية، وقيل مدنية — عشان كده هتلاقي تصنيفها مختلف بين بعض المصاحف والمواقع.</div>';
    h+='<div class="readerbar" style="margin-top:16px">'+
       (n>1?'<a class="btn ghost" href="#/quran/'+(n-1)+'">السورة السابقة</a>':'<span></span>')+
       (n<114?'<a class="btn ghost" href="#/quran/'+(n+1)+'">السورة التالية</a>':'<span></span>')+'</div>';
    if(jumpA) setTimeout(function(){ qJumpTo(jumpA); },60);
    appEl.innerHTML=h;
    qaSync();
    });
  }).catch(fail);
}
function ayahSpans(ay,sid,from,to){
  var h='';
  for(var i=from-1;i<to;i++){
    h+='<span class="ayah" data-sid="'+sid+'" data-i="'+(i+1)+'">'+wordSpans(ay[i],sid,i+1)+
       ' <span class="an" data-sid="'+sid+'" data-i="'+(i+1)+'">'+arNum(i+1)+'</span></span> ';
  }
  return h;
}
/* كل كلمة في الآية لوحدها عشان تقدر تسمع نطقها. علامات الوقف اللي واقفة لوحدها
   بتفضل نص عادي مش قابلة للضغط، لأنها مش كلمة. */
function isMarkTok(t){ return !/[\u0621-\u064A\u0671-\u06D3]/.test(t); }
function wordSpans(txt,sid,idx){
  var t=String(txt==null?'':txt).split(/\s+/), out='', i, w;
  for(i=0;i<t.length;i++){
    w=t[i]; if(!w) continue;
    if(isMarkTok(w)){ out+=esc(w)+' '; continue; }
    out+='<span class="w" data-sid="'+sid+'" data-i="'+idx+'" data-w="'+(i+1)+'">'+esc(w)+'</span> ';
  }
  return out;
}
/* ============================ نطق الكلمة ============================ */
/* ملفات نطق الكلمة الواحدة من Quran.com (audio.qurancdn.com/wbw): تسجيل بشري
   لكل كلمة لوحدها، مش تقطيع لصوت الآية. اسم الملف = السورة_الآية_ترتيب الكلمة،
   والترتيب ده متطابق مع ترتيب كلمات النص عندنا في ٦٢٣٠ آية من ٦٢٣٦. الست
   الباقية الترتيب فيها مختلف، فبنفتح التفسير بدل ما نشغّل كلمة غلط. */
var WA_EL=null, WA_TMO=null;
var WA_SKIP={'2:181':1,'5:52':1,'8:6':1,'13:37':1,'18:1':1};
var WA_SHIFT={'36:52':{from:9,d:-1}};
function p3(n){ n=String(n); while(n.length<3) n='0'+n; return n; }
function waNum(sid,idx,w){
  var sh=WA_SHIFT[sid+':'+idx];
  if(sh && w>=sh.from) w+=sh.d;
  return w;
}
function waClear(){
  var p=document.querySelector('.qtext .w.on'); if(p) p.classList.remove('on');
  clearTimeout(WA_TMO);
}
function waPlay(sid,idx,w,el){
  if(WA_SKIP[sid+':'+idx]){ openAyah(sid,idx); return; }
  if(navigator.onLine===false){ toast('نطق الكلمة محتاج إنترنت'); return; }
  if(typeof QA!=='undefined' && QA.sid && QA.state!=='idle' && QA.state!=='error') qaStop();
  if(!WA_EL){ WA_EL=new Audio(); WA_EL.preload='auto'; }
  try{ WA_EL.pause(); }catch(e){}
  waClear();
  WA_EL.src='https://audio.qurancdn.com/wbw/'+p3(sid)+'_'+p3(idx)+'_'+p3(waNum(sid,idx,w))+'.mp3';
  var pr=null;
  try{ pr=WA_EL.play(); }catch(e){ toast('مش قادر أشغّل النطق'); return; }
  if(pr && pr.catch) pr.catch(function(){ toast('مش قادر أشغّل النطق — جرّب تاني'); });
  haptic(8);
  if(el) el.classList.add('on');
  WA_TMO=setTimeout(waClear,2600);
}
function globalAyah(Q,sid,idx){
  var g=0;
  for(var i=0;i<sid-1;i++) g+=Q.meta[i].count;
  return g+idx;
}
function openAyah(sid,idx){
  qmeta().then(function(Q){
    P.lastRead={s:sid,a:idx}; saveP();
    var m=Q.meta[sid-1];
    return surahText(sid).then(function(ay){
    var txt=ay[idx-1];
    sheetEl.hidden=false;
    sheetEl.innerHTML='<div class="sheet-in"><button class="sheet-x" data-act="closesheet">'+IC.close+'</button>'+
      '<div class="tiny muted">سورة '+esc(m.name)+' — الآية '+arNum(idx)+'</div>'+
      '<div class="at">'+esc(txt)+' <span class="an">'+arNum(idx)+'</span></div>'+
      '<h4>التفسير — الميسر</h4><div class="tf load" id="tf">بجيب التفسير…</div>'+
      '<div class="src">تفسير «الميسر في تفسير القرآن الكريم» — مجمع الملك فهد لطباعة المصحف الشريف، عن طريق AlQuran Cloud.</div></div>';
    tafsirFor(sid,idx).then(function(txt2){
      var e=document.getElementById('tf'); if(!e) return;
      e.classList.remove('load');
      e.textContent = (txt2 || 'التفسير مش متاح دلوقتي.').replace(/\s*[-–—]\s*$/,'');
    }).catch(function(){
      var e=document.getElementById('tf');
      if(e){ e.classList.remove('load'); e.textContent='التفسير لسه بيتحمّل — محتاج اتصال بالإنترنت أول مرة، وبعدها بيتخزن.'; }
    });
    });
  });
}
function openWordSheet(sid,idx,w,word){
  qmeta().then(function(Q){
    var m=Q.meta[sid-1];
    return surahText(sid).then(function(ay){
    var txt=ay[idx-1];
    sheetEl.hidden=false;
    sheetEl.innerHTML='<div class="sheet-in"><button class="sheet-x" data-act="closesheet">'+IC.close+'</button>'+
      '<div class="tiny muted">سورة '+esc(m.name)+' — الآية '+arNum(idx)+'</div>'+
      '<div class="at" style="text-align:center;font-size:34px">'+esc(word)+'</div>'+
      '<button class="btn" id="ws-play" style="width:100%">🔊 اسمع نطق الكلمة</button>'+
      '<div class="at" style="margin-top:12px">'+esc(txt)+' <span class="an">'+arNum(idx)+'</span></div>'+
      '<h4>معنى الكلمة في سياق الآية — التفسير الميسر</h4><div class="tf load" id="tf">بجيب التفسير…</div>'+
      '<div class="src">تفسير «الميسر في تفسير القرآن الكريم» — مجمع الملك فهد لطباعة المصحف الشريف.</div></div>';
    var pb=document.getElementById('ws-play');
    if(pb) pb.onclick=function(){ waPlay(sid,idx,w,null); };
    tafsirFor(sid,idx).then(function(txt2){
      var e=document.getElementById('tf'); if(!e) return;
      e.classList.remove('load');
      e.textContent=(txt2||'التفسير مش متاح دلوقتي.').replace(/\s*[-–—]\s*$/,'');
    }).catch(function(){
      var e=document.getElementById('tf');
      if(e){ e.classList.remove('load'); e.textContent='التفسير لسه بيتحمّل — محتاج اتصال بالإنترنت أول مرة، وبعدها بيتخزن.'; }
    });
    });
  });
}
function closeSheet(){ sheetEl.hidden=true; sheetEl.innerHTML=''; MUH_DAY=null; }

/* ============================ الأذكار ============================ */
function adhkarData(){ return data('adhkar').then(function(A){ try{
  A.forEach(function(d){ if(d.title==='أذكار الآذان') d.title='أذكار الأذان'; });
  /* بطلب عبدالرحمن: كل سورة من المعوذات لوحدها في الصباح والمساء
     (والاستدراك بياخدها من نفس الباب)، بدل كارت واحد متصل.
     الفصل في الكود مش البيانات عشان كاش adhkar.json القديم ما يكسرش العرض. */
  A.forEach(function(d){
    if(d.id!==29 && d.id!==30) return;
    var it=d.items[1];
    if(!it || it.t.indexOf('قُلْ هُوَ')===-1 || it.t.indexOf('الْفَلَقِ')===-1) return;
    var parts=it.t.split(/(?=بسم الله الرحمن الرحيم)/).filter(function(s){ return s.trim(); });
    if(parts.length!==3) return;
    var names=['سورة الإخلاص','سورة الفلق','سورة الناس'];
    var surahs=parts.map(function(s,i){
      return {title:names[i], t:s.trim().replace(/\s*\(ثلاثَ مرَّاتٍ\)\.?$/,''), c:3};
    });
    d.items.splice.apply(d.items,[1,1].concat(surahs));
  });
  migrateMuawwidhatState();
 }catch(e){} return A; }); }
/* ترحيل عدّ اليوم مرة واحدة: الذكر المدمج القديم (فهرس 1) كان بيعدّ
   الثلاث سور معًا، فعدّه بيتنسخ لكل سورة، واللي بعده بيتزحزح فهرسين. */
function migrateMuawwidhatState(){
  try{
    if(localStorage.getItem('deenna.muawwidhatSplit.v1')) return;
    [29,30].forEach(function(door){
      Object.keys(P.dhikr||{}).forEach(function(dayKey){
        var day=P.dhikr[dayKey], moved={};
        Object.keys(day).forEach(function(k){
          var m=k.match(/^(\d+)-(\d+)$/);
          if(!m || +m[1]!==door) return;
          var idx=+m[2], v=day[k]; delete day[k];
          if(idx<1) moved[k]=v;
          else if(idx===1){ moved[door+'-1']=v; moved[door+'-2']=v; moved[door+'-3']=v; }
          else moved[door+'-'+(idx+2)]=v;
        });
        Object.keys(moved).forEach(function(k){ day[k]=moved[k]; });
      });
    });
    saveP();
    localStorage.setItem('deenna.muawwidhatSplit.v1','1');
  }catch(e){}
}
var adhkarSearch='';
function adhDoneCount(d){ var n=0; for(var i=0;i<d.items.length;i++) if(dhikrState(d.id,i)>=d.items[i].c) n++; return n; }
/* v212: ترتيب العرض واحد في كل الحسابات (أذكار المائة مرة آخرًا)،
   والإكمال بيتحسب من كل الأذكار مش من موضع آخر ذكر. */
function doorOrder(d){ var order=[],late=[],j; for(j=0;j<d.items.length;j++){ (d.items[j].c>=100?late:order).push(j); } return order.concat(late); }
function doorRemainingPos(d){ var order=doorOrder(d),out=[],k; for(k=0;k<order.length;k++) if(dhikrState(d.id,order[k])<d.items[order[k]].c) out.push(k); return out; }
function doorAllDone(d){ return d.items.length>0 && adhDoneCount(d)>=d.items.length; }
/* v216: استدراك أذكار الصباح والمساء — أهم الأذكار مختصرة لو فات وقتها.
   العدّادات الأصلية زي ما هي، والعدّ بيتحسب في المجموعة الكاملة نفسها. */
var curIstidrak=null;
function istidrakOrder(d){
  /* آية الكرسي، المعوذات، أصبحنا/أمسينا، سيد الاستغفار، حسبي الله،
     بسم الله الذي لا يضر، رضيت بالله، يا حي يا قيوم، سبحان الله وبحمده،
     (المساء: أعوذ بكلمات الله) والصلاة على النبي */
  var base=(d.id===30)?[0,1,2,3,4,6,10,13,14,15,18,21,22]:[0,1,2,3,4,6,10,13,14,15,18,24];
  return base.filter(function(j){ return j<d.items.length; });
}
function istidrakDone(d){ var o=istidrakOrder(d); for(var k=0;k<o.length;k++) if(dhikrState(d.id,o[k])<d.items[o[k]].c) return false; return o.length>0; }
function viewAdhkar(){
  navBar('adhkar');
  loader('بجيب الأذكار…');
  adhkarData().then(function(A){
    var h=topbar('ديننا','الأذكار والتسبيح');
    h+=adhTabs('');
    h+='<div class="search"><span>🔍</span><input id="adhs" type="search" placeholder="دوّر على باب أذكار… مثال: الأذان" value="'+esc(adhkarSearch)+'" aria-label="بحث في أبواب الأذكار"></div>';
    h+='<div id="adhfeat"></div>';
    h+='<a class="qrow" href="#/tasbih" style="margin:12px 0"><span class="ic" style="width:38px;height:38px;border-radius:11px;background:linear-gradient(145deg,#15553f,#0a2e23);display:grid;place-items:center;color:#e7c87a">'+IL.adhkar+'</span>'+
      '<span><span class="qt">المسبحة</span><br><span class="qs">عدّاد تسبيح يشتغل أوفلاين</span></span><span class="chev">‹</span></a>';
    h+='<div class="sc-h" id="adhgrid-h">كل أبواب الأذكار</div><div class="adhgrid" id="adhlist"></div>';
    h+='<div class="note">الأذكار من كتاب «حصن المسلم من أذكار الكتاب والسنة» للشيخ سعيد بن علي بن وهف القحطاني، عن طريق موقعه الرسمي hisnmuslim.com.</div>';
    appEl.innerHTML=h;
    function featCard(d,cls,icon,sub){
      var done=adhDoneCount(d), tot=d.items.length, pct=tot?Math.round(done/tot*100):0;
      return '<a class="adhfeat '+cls+'" href="#/adhkar/'+d.id+'"><span class="af-ico">'+icon+'</span>'+
        '<b>'+esc(d.title)+'</b><i>'+sub+'</i>'+
        '<span class="af-meta"><span class="num">'+arNum(tot)+'</span> ذكرًا · خلصت <span class="num">'+arNum(done)+'</span> النهاردة</span>'+
        '<span class="af-bar"><span style="width:'+pct+'%"></span></span></a>';
    }
    function drawAdhkar(){
      var box=document.getElementById('adhlist'), feat=document.getElementById('adhfeat'), gh=document.getElementById('adhgrid-h');
      if(!box) return;
      var term=normAr(adhkarSearch), rows='', shown=0;
      var morning=null, evening=null;
      for(var i=0;i<A.length;i++){ if(A[i].id===29) morning=A[i]; if(A[i].id===30) evening=A[i]; }
      if(feat){
        feat.innerHTML = term ? '' :
          '<div class="adhfeats">'+
          (morning?featCard(morning,'af-morning','☀️','ابدأ يومك بيها'):'')+
          (evening?featCard(evening,'af-evening','🌙','اختم يومك بيها'):'')+
          '</div>';
      }
      if(gh) gh.textContent = term ? 'نتائج البحث' : 'كل أبواب الأذكار';
      for(var i2=0;i2<A.length;i2++){
        var d=A[i2];
        if(!term && (d.id===29||d.id===30)) continue;
        if(term && normAr(d.title).indexOf(term)===-1) continue;
        shown++;
        var done=adhDoneCount(d), tot=d.items.length;
        rows+='<a class="adhcard'+(done>=tot&&tot?' alldone':'')+'" href="#/adhkar/'+d.id+'">'+
          '<span class="ac-count num">'+arNum(tot)+'</span>'+
          '<b>'+esc(d.title)+'</b>'+
          '<i>'+dhikrCountLabel(tot)+(done?' · خلصت '+arNum(done):'')+'</i></a>';
      }
      box.innerHTML=rows||'<div class="empty">مفيش باب أذكار بالاسم ده</div>';
    }
    drawAdhkar();
    var inp=document.getElementById('adhs');
    if(inp) inp.addEventListener('input',function(){ adhkarSearch=inp.value; drawAdhkar(); });
  }).catch(fail);
}
function dhikrState(doorId,idx){
  var day=P.dhikr[todayKey()]||{};
  return day[doorId+'-'+idx]||0;
}
function setDhikr(doorId,idx,v){
  var day=P.dhikr[todayKey()]||{};
  day[doorId+'-'+idx]=v; P.dhikr[todayKey()]=day;
  var keys=Object.keys(P.dhikr); if(keys.length>14){ delete P.dhikr[keys[0]]; }
  saveP();
}
var curDoor=null, EXIT_OK=false, SKIP_HASH=null;
/* ============================ مشاركة الذكر كصورة ============================ */
function wrapLines(ctx,text,maxW){
  var words=text.split(/\s+/), lines=[], line='';
  for(var i=0;i<words.length;i++){
    if(!words[i]) continue;
    var t=line?line+' '+words[i]:words[i];
    if(ctx.measureText(t).width>maxW && line){ lines.push(line); line=words[i]; }
    else line=t;
  }
  if(line) lines.push(line);
  return lines;
}
function shareDhikr(doorId,idx){
  adhkarData().then(function(A){
    var d=null,i,j,it=null;
    for(i=0;i<A.length;i++) if(A[i].id===doorId) d=A[i];
    if(!d) return;
    for(j=0;j<d.items.length;j++) if(j===idx) it=d.items[j];
    if(!it) return;
    var W=1080,H=1350;
    var c=document.createElement('canvas'); c.width=W; c.height=H;
    var x=c.getContext('2d');
    var g=x.createLinearGradient(0,0,W,H);
    g.addColorStop(0,'#132234'); g.addColorStop(.55,'#101C2B'); g.addColorStop(1,'#0B1520');
    x.fillStyle=g; x.fillRect(0,0,W,H);
    /* إطار ذهبي مزدوج */
    x.strokeStyle='#E8A33D';
    x.globalAlpha=.30; x.lineWidth=2; x.strokeRect(34,34,W-68,H-68);
    x.globalAlpha=.55; x.lineWidth=1.6; x.strokeRect(52,52,W-104,H-104);
    x.globalAlpha=1;
    /* معين ذهبي أعلى */
    x.save(); x.translate(W/2,150); x.rotate(Math.PI/4);
    x.strokeStyle='#E8A33D'; x.lineWidth=2.4; x.strokeRect(-13,-13,26,26);
    x.restore();
    x.fillStyle='#E8A33D'; x.textAlign='center'; x.textBaseline='middle';
    x.font='600 34px '+FQ;
    x.fillText(d.title||'ذكر', W/2, 240);
    /* النص */
    var maxW=W-240, fs=48, lines, lh;
    do{
      x.font='400 '+fs+'px '+FQ;
      lines=wrapLines(x,it.t,maxW);
      lh=Math.round(fs*1.95);
    } while(lines.length*lh > 780 && fs>26 && (fs-=3)>26);
    var startY=Math.round(H/2 - (lines.length*lh)/2 + lh/2) - 10;
    x.fillStyle='#FFF6E0'; x.textAlign='center'; x.textBaseline='middle';
    for(i=0;i<lines.length;i++) x.fillText(lines[i], W/2, startY+i*lh);
    /* التذييل */
    x.fillStyle='#E8A33D'; x.font='600 32px '+FQ; x.fillText('ديننا', W/2, H-190);
    x.fillStyle='rgba(245,241,232,.62)'; x.font='400 24px '+FQ;
    x.fillText('أذكار من «حصن المسلم»', W/2, H-145);
    if(it.c>1){ x.fillStyle='rgba(245,241,232,.5)'; x.font='400 22px '+FQ; x.fillText('تُقال '+arNum(it.c)+' مرات', W/2, H-108); }
    c.toBlob(function(b){
      if(!b){ toast('مقدرتش أجهز الصورة'); return; }
      var name='deenna-dhikr-'+doorId+'-'+idx+'.png';
      var f=null;
      try{ f=new File([b],name,{type:'image/png'}); }catch(e){}
      if(f && navigator.canShare && navigator.canShare({files:[f]})){
        navigator.share({files:[f],title:'ذكر من ديننا'}).catch(function(){});
        return;
      }
      var u=URL.createObjectURL(b), a2=document.createElement('a');
      a2.href=u; a2.download=name; document.body.appendChild(a2); a2.click();
      setTimeout(function(){ URL.revokeObjectURL(u); a2.remove(); },1500);
      toast('الصورة نزلت — تقدر تبعتها');
    },'image/png');
  }).catch(fail);
}
var doorPos={};
function viewDoor(id,istidrak){
  navBar('adhkar');
  id=+id; istidrak=!!istidrak&&(id===29||id===30); curIstidrak=istidrak?id:null;
  adhkarData().then(function(A){
    var d=null;
    for(var i=0;i<A.length;i++) if(A[i].id===id) d=A[i];
    if(!d){ location.hash='#/adhkar'; return; }
    var order=istidrak?istidrakOrder(d):doorOrder(d);
    var tot=order.length;
    var posKey=istidrak?id+'-i':id;
    var pos=doorPos[posKey];
    if(pos==null || pos<0 || pos>=tot){
      pos=0;
      for(var q=0;q<tot;q++){ if(dhikrState(id,order[q])<d.items[order[q]].c){ pos=q; break; } if(q===tot-1) pos=tot-1; }
    }
    doorPos[posKey]=pos;
    var jj=order[pos], it=d.items[jj], v=dhikrState(id,jj), done=v>=it.c;
    var doneN=0; for(var q2=0;q2<tot;q2++) if(dhikrState(id,order[q2])>=d.items[order[q2]].c) doneN++;
    var allDone=doneN>=tot;
    var remainPos=[]; for(var q3=0;q3<tot;q3++) if(dhikrState(id,order[q3])<d.items[order[q3]].c) remainPos.push(q3);
    var off=(119.4*(1-(it.c?Math.min(1,v/it.c):0))).toFixed(1);
    var h=topbar(istidrak?d.title+' — استدراك':d.title,'',{back:true});
    if(id===29||id===30){
      h+= istidrak
        ? '<div class="note" style="margin:0 0 12px">🌿 <b>استدراك مختصر:</b> أهم أذكار '+(id===29?'الصباح':'المساء')+' بعدّاداتها، لو فاتك وقتها. الأصل إنها تتقال في وقتها، والاستدراك عند الفوات خير من الترك. العدّ هنا بيتحسب في المجموعة الكاملة.</div>'
          +'<a class="btn ghost" style="display:block;text-align:center;margin:0 0 12px" href="#/adhkar/'+id+'">اقرأ '+esc(d.title)+' كاملة ('+arNum(d.items.length)+' ذكرًا)</a>'
        : '<a class="btn ghost" style="display:block;text-align:center;margin:0 0 12px" href="#/adhkar/'+id+'-istidrak">🌿 فاتك وقتها؟ استدراك مختصر — أهم الأذكار</a>';
    }
    h+=adhTabs(id===29?'morning':id===30?'evening':id===25?'prayer':'');
    h+='<div class="doorbar"><span class="prog">خلصت <b class="num">'+arNum(doneN)+'</b> من <b class="num">'+arNum(tot)+'</b> ذكر'+(istidrak?' في الاستدراك':' النهاردة')+'</span>'+
       '<button class="btn ghost" type="button" data-act="dhresetall" data-door="'+id+'">تصفير المجموعة</button></div>';
    h+='<div class="dhpos"><span>الذكر <b class="num">'+arNum(pos+1)+'</b> من <b class="num">'+arNum(tot)+'</b></span>'+
       '<span class="dhpos-bar"><span style="width:'+(tot?Math.round((pos+1)/tot*100):0)+'%"></span></span></div>';
    h+='<div class="dh dhone'+(done?' done':'')+'" data-door="'+id+'" data-idx="'+jj+'" data-c="'+it.c+'">'+
      (it.title?'<div class="dhtitle">'+esc(it.title)+'</div>':'')+
      '<div class="txt">'+esc(it.t)+'</div>'+
      (it.src?'<div class="dbsrc">'+esc(it.src)+'</div>':'')+
      (it.note?'<div class="dbnote">'+esc(it.note).replace(/\n/g,'<br>')+'</div>':'')+
      '<div class="ft"><span class="pill"><span class="num num-tabular">'+arNum(it.c)+'</span>'+(it.c>1?' مرات':' مرة')+'</span>'+
      '<button class="dhshare" type="button" data-act="share" data-door="'+id+'" data-idx="'+jj+'" aria-label="مشاركة الذكر كصورة">'+IC.share+'</button>'+
      '<span class="dhctl"><button type="button" data-act="dhundo" data-door="'+id+'" data-idx="'+jj+'" data-c="'+it.c+'" '+(v>0?'':'disabled')+' aria-label="تراجع عدّة واحدة">تراجع</button>'+
      '<button type="button" data-act="dhreset" data-door="'+id+'" data-idx="'+jj+'" data-c="'+it.c+'" '+(v>0?'':'disabled')+' aria-label="تصفير عدّاد الذكر">تصفير</button></span>'+
      '<button class="dhring'+(done?' on':'')+'" type="button" data-act="dhikr" data-door="'+id+'" data-idx="'+jj+'" data-c="'+it.c+'" aria-label="عدّ الذكر">'+
        '<svg viewBox="0 0 44 44" aria-hidden="true"><circle class="rb" cx="22" cy="22" r="19"/>'+
        '<circle class="rf" id="dr-'+id+'-'+jj+'" cx="22" cy="22" r="19" style="stroke-dasharray:119.4;stroke-dashoffset:'+off+'"/></svg>'+
        '<span class="n" id="dc-'+id+'-'+jj+'">'+(done?'✓':arNum(v))+'</span>'+
      '</button></div>'+
      '<div class="dhhint">دوس على الدايرة مع كل مرة تقول الذكر</div></div>';
    h+='<div class="dhnave">'+
      '<button class="btn ghost" type="button" id="dhprev" '+(pos>0?'':'disabled')+'>السابق</button>'+
      (pos<tot-1
        ? '<button class="btn primary dhnext" type="button" id="dhnext">الذكر اللي بعده ‹</button>'
        : (allDone
          ? '<a class="btn primary dhnext" href="#/adhkar">'+(istidrak?'خلصت الاستدراك ✓':'خلصت المجموعة ✓')+' · رجوع للأذكار</a>'
          : '<button class="btn primary dhnext" type="button" id="dhremain">باقي '+arNum(remainPos.length)+' ذكر لسه ما خلصش — روح لأول ذكر ناقص</button>'))+
      '</div>';
    h+= '<details class="dhall"><summary>'+(istidrak?'أذكار الاستدراك':'كل أذكار الباب')+' ('+arNum(tot)+') — اختار ذكر</summary><div class="dhall-list">';
    for(var k=0;k<tot;k++){
      var oi=order[k], ov=dhikrState(id,oi), od=ov>=d.items[oi].c;
      h+='<button type="button" class="dhjump'+(k===pos?' cur':'')+(od?' done':'')+'" data-pos="'+k+'">'+
         '<span class="num">'+arNum(k+1)+'</span><span class="dj-t">'+esc(d.items[oi].title||d.items[oi].t.slice(0,60))+(d.items[oi].title?'':'…')+'</span>'+
         '<span class="dj-s">'+(od?'✓':arNum(ov)+'/'+arNum(d.items[oi].c))+'</span></button>';
    }
    h+='</div></details>';
    h+='<div class="note">من كتاب «حصن المسلم» — الشيخ سعيد بن علي بن وهف القحطاني (hisnmuslim.com). التكرار المذكور هو ما ورد في الكتاب.</div>';
    appEl.innerHTML=h;
    var _started=false; for(var _s=0;_s<tot;_s++) if(dhikrState(id,order[_s])>0) _started=true;
    curDoor=(allDone||!_started)?null:id;
    function go(npos){ doorPos[posKey]=Math.max(0,Math.min(tot-1,npos)); viewDoor(id,istidrak); window.scrollTo(0,0); }
    var nb=document.getElementById('dhnext'); if(nb) nb.addEventListener('click',function(){ go(pos+1); });
    var pb=document.getElementById('dhprev'); if(pb) pb.addEventListener('click',function(){ go(pos-1); });
    var rb=document.getElementById('dhremain'); if(rb) rb.addEventListener('click',function(){ if(remainPos.length) go(remainPos[0]); });
    var jumps=appEl.querySelectorAll('.dhjump');
    for(var m=0;m<jumps.length;m++) jumps[m].addEventListener('click',function(){ go(+this.getAttribute('data-pos')); });
  }).catch(fail);
}
/* ============================ اختصارات الأذكار ============================ */
var SHORTCUTS=[
  ['#/adhkar/29','أذكار الصباح','sun'],
  ['#/adhkar/30','أذكار المساء','moon'],
  ['#/adhkar/28','أذكار النوم','moon'],
  ['#/adhkar/1','الاستيقاظ','wake'],
  ['#/adhkar/25','بعد الصلاة','prayer'],
  ['#/tasbih','المسبحة','beads'],
  ['#/ruqya','الرقية','ruqya'],
  ['#/arbaeen','الأربعون','book2']
];
function shortcutsRow(){
  var h='<div class="scrow">';
  for(var i=0;i<SHORTCUTS.length;i++){
    var s=SHORTCUTS[i];
    h+='<a class="sc" href="'+s[0]+'"><span class="c">'+(IC[s[2]]||IC.adhkar)+'</span><span class="l">'+esc(s[1])+'</span></a>';
  }
  return h+'</div>';
}

/* ============================ أسماء الله الحسنى ============================ */
function namesData(){ return data('names'); }
/* اسم اليوم: بيتغيّر لوحده كل يوم، ودورة كاملة على ٩٩ اسم */
function nameIndex(){
  var d=new Date();
  var today=Date.UTC(d.getFullYear(),d.getMonth(),d.getDate());
  var days=Math.floor((today-Date.UTC(2026,0,1))/86400000);
  return ((days%99)+99)%99;
}
function nameOfDay(N){ return N.items[nameIndex()]; }
function nameCardHTML(it){
  return '<a class="nday" href="#/names"><span class="nd-l">اسم الله اليوم</span>'+
    '<span class="nd-n">'+esc(it.ar)+'</span>'+
    '<span class="nd-m">'+esc(it.mean)+'</span>'+
    '<span class="nd-c">كل الأسماء التسعة والتسعين ‹</span></a>';
}
function fillNameDay(){
  namesData().then(function(N){
    var box=document.getElementById('nday');
    if(box) box.innerHTML=nameCardHTML(nameOfDay(N));
  }).catch(function(){});
}
function viewNames(){
  navBar('home');
  loader('بجيب الأسماء…');
  namesData().then(function(N){
    var day=nameOfDay(N);
    var h=topbar('أسماء الله الحسنى','اسم كل يوم بمعناه',{back:true});
    h+='<div class="nday big"><span class="nd-l">اسم اليوم</span>'+
      '<span class="nd-n">'+esc(day.ar)+'</span>'+
      '<span class="nd-m">'+esc(day.mean)+'</span>'+
      '</div>';
    h+='<div class="card">';
    for(var i=0;i<N.items.length;i++){
      var it=N.items[i];
      h+='<div class="nrow" data-act="name" data-i="'+i+'"><span class="nn">'+arNum(it.n)+'</span>'+
        '<span class="nb"><span class="nt">'+esc(it.name)+'</span><span class="nm">'+esc(it.mean)+'</span></span>'+
        '<span class="chev">‹</span></div>';
    }
    h+='</div>';
    h+='<div class="note">'+esc(N.src)+'</div>';
    appEl.innerHTML=h;
  }).catch(fail);
}
function openName(i){
  namesData().then(function(N){
    var it=N.items[+i];
    if(!it) return;
    sheetEl.hidden=false;
    sheetEl.innerHTML='<div class="sheet-in"><button class="sheet-x" data-act="closesheet">'+IC.close+'</button>'+
      '<div class="tiny muted">الاسم '+arNum(it.n)+' من ٩٩</div>'+
      '<div class="nm-big">'+esc(it.ar)+'</div>'+
      '<h4>المعنى</h4><div class="tf">'+esc(it.mean)+'</div>'+
      '<div class="src">'+esc(N.src)+'</div></div>';
  }).catch(function(){});
}

/* ============================ الأربعون النووية ============================ */
/* ===== رياض الصالحين: المتن بس جوّه التطبيق، والشرح لينك بره ===== */
var RYI=null, RYC={};
var RIYAD_SHARH='https://shamela.ws/book/9260';
function riyadIdx(){
  return RYI?Promise.resolve(RYI):fetchTO('riyad/index.json',15000).then(function(r){return r.json();}).then(function(j){RYI=j;return j;});
}
function riyadChunk(f){
  if(RYC[f]) return Promise.resolve(RYC[f]);
  return fetchTO('riyad/'+f,20000).then(function(r){return r.json();}).then(function(j){RYC[f]=j;return j;});
}
function riyadFile(idx,n){
  for(var i=0;i<idx.files.length;i++){ if(n>=idx.files[i].from&&n<=idx.files[i].to) return idx.files[i].f; }
  return idx.files[0].f;
}
function viewRiyad(a){
  navBar('more');
  if(a){ if(!/^\d+$/.test(String(a))||+a<1||+a>372){ location.hash='#/riyad'; return; } return viewRiyadBab(+a); }
  loader('بجيب الفهرس…');
  riyadIdx().then(function(idx){
    var h=topbar('رياض الصالحين',arNum(idx.chapters)+' باباً · '+arNum(idx.hadiths)+' حديثاً',{back:true});
    h+='<div class="card" style="padding:6px 0">';
    for(var i=0;i<idx.titles.length;i++){
      var t=idx.titles[i];
      h+='<a class="row" href="#/riyad/'+t.n+'"><span class="ic" style="font-size:12px">'+arNum(t.n)+'</span>'+
         '<span style="flex:1;min-width:0"><span class="t" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+esc(t.t)+'</span></span>'+
         '<span class="chev">‹</span></a>';
    }
    h+='</div>';
    h+='<div class="note">المتن للنووي (ت ٦٧٦هـ) وهو ملك عام. الشرح مش منقول جوه التطبيق — كل باب فيه زرار يفتح الشرح بره.</div>';
    appEl.innerHTML=h; window.scrollTo(0,0);
  }).catch(fail);
}
function viewRiyadBab(n){
  loader('بجيب الباب…');
  riyadIdx().then(function(idx){
    return riyadChunk(riyadFile(idx,n)).then(function(list){
      var b=null,i;
      for(i=0;i<list.length;i++){ if(list[i].n===n){ b=list[i]; break; } }
      if(!b){ toast('الباب مش موجود'); location.hash='#/riyad'; return; }
      var h=topbar('الباب '+arNum(b.n),b.title,{back:true});
      if(b.intro){
        h+='<div class="card"><div class="qtext quran-text" style="font-size:'+S.qsize+'px;line-height:2.5;text-align:justify">'+esc(b.intro)+'</div></div>';
      }
      if(b.hadiths.length){
        h+='<div class="card">';
        for(i=0;i<b.hadiths.length;i++){
          var hd=b.hadiths[i];
          var _tx=hd.t, _tk='', _ix=_tx.lastIndexOf('أخرجه:');
          if(_ix>40){ _tk=_tx.slice(_ix).trim(); _tx=_tx.slice(0,_ix).trim(); }
          h+='<div style="'+(i?'margin-top:16px;padding-top:14px;border-top:1px solid var(--line)':'')+'">'+
             '<div class="tiny" style="color:var(--gold-ink);margin-bottom:5px">الحديث '+arNum(hd.n)+'</div>'+
             '<div style="font-family:var(--font-quran);font-size:'+S.qsize+'px;line-height:2.45;text-align:justify">'+esc(_tx)+'</div>'+
             (_tk?'<div style="font-size:11px;color:var(--ink-3);opacity:.7;margin-top:7px;line-height:1.9">'+esc(_tk)+'</div>':'')+'</div>';
        }
        h+='</div>';
      }
      h+='<div class="card"><div class="card-h"><span class="dot"></span>الشرح</div>'+
         '<div class="small">الشرح مش منقول جوه التطبيق. افتحه من المكتبة الشاملة: «شرح رياض الصالحين» لابن عثيمين.</div>'+
         '<a class="btn wide" href="'+RIYAD_SHARH+'" target="_blank" rel="noopener" style="display:block;text-align:center;text-decoration:none;margin-top:10px">افتح الشرح بره التطبيق</a></div>';
      h+='<div class="readerbar" style="margin-top:14px">'+
         '<a class="btn ghost" href="#/riyad/'+Math.max(1,b.n-1)+'">الباب السابق</a>'+
         '<a class="btn ghost" href="#/riyad/'+Math.min(372,b.n+1)+'">الباب التالي</a></div>';
      appEl.innerHTML=h; window.scrollTo(0,0);
    });
  }).catch(fail);
}
function viewArbaeen(){
  navBar('more');
  loader('بجيب الأربعين…');
  data('arbaeen').then(function(A){
    var h=topbar('الأربعون النووية','',{back:true});
    h+='<div class="card">';
    for(var i=0;i<A.items.length;i++){
      var it=A.items[i];
      h+='<a class="row" href="#/arbaeen/'+it.n+'"><span class="ic" style="font-size:12px">'+arNum(it.n)+'</span>'+
        '<span><span class="t">الحديث '+arNum(it.n)+'</span><span class="s">'+esc((it.note||'').slice(0,58))+'…</span></span>'+
        '<span class="chev">‹</span></a>';
    }
    h+='</div>';
    h+='<div class="note">'+esc(A.src)+'</div>';
    appEl.innerHTML=h;
  }).catch(fail);
}
function viewHadith(n){
  navBar('more');
  n=+n;
  data('arbaeen').then(function(A){
    var it=null;
    for(var i=0;i<A.items.length;i++) if(A.items[i].n===n) it=A.items[i];
    if(!it){ location.hash='#/arbaeen'; return; }
    var h=topbar('الحديث '+arNum(n),'',{back:true});
    h+='<div class="card hd"><div class="hd-t">'+esc(it.text)+'</div>'+
      (it.ref?'<div class="hd-r">'+esc(it.ref)+'</div>':'')+'</div>';
    if(it.note) h+='<div class="card"><div class="hd-h">المعنى بإيجاز</div><div class="hd-n">'+esc(it.note)+'</div></div>';
    h+='<div class="hdnav">'+
      (n>1?'<a class="btn ghost" href="#/arbaeen/'+(n-1)+'">‹ السابق</a>':'<span></span>')+
      (n<A.items.length?'<a class="btn" href="#/arbaeen/'+(n+1)+'">التالي ›</a>':'<span></span>')+
      '</div>';
    h+='<div class="note">'+esc(A.src)+'</div>';
    appEl.innerHTML=h;
    window.scrollTo(0,0);
  }).catch(fail);
}

/* ============================ الرقية الشرعية ============================ */
/* الصوت: تسجيلات حقيقية للقارئ مشاري راشد العفاسي — آية آية (64kbps).
   بنود الأدعية مالهاش تسجيل، فبتتقرأ باللسان وده مكتوب في الصفحة. */
var RQ_BASE='https://everyayah.com/data/Alafasy_64kbps/';
var RQ_CACHE='deenna-ruqya-1';
var RQ_OFF='deenna.ruqya.off';
var RQ={el:null,list:[],cur:-1,ay:0,files:[],all:false,playing:false,obj:null};
function rqP3(n){ return ('00'+n).slice(-3); }
function rqUrl(su,ay){ return RQ_BASE+rqP3(su)+rqP3(ay)+'.mp3'; }
function rqFiles(it){
  var o=[],i,j;
  if(!it||!it.ay) return o;
  for(i=0;i<it.ay.length;i++){ for(j=it.ay[i][1];j<=it.ay[i][2];j++) o.push(rqUrl(it.ay[i][0],j)); }
  return o;
}
function rqAllFiles(items){
  var o=[],i,k,f;
  for(i=0;i<items.length;i++){ f=rqFiles(items[i]); for(k=0;k<f.length;k++) o.push(f[k]); }
  return o;
}
function rqFmt(t){ t=Math.max(0,Math.round(t||0)); var m=Math.floor(t/60), r=t%60; return arNum(m)+':'+arNum(('0'+r).slice(-2)); }
function rqGet(){
  if(RQ.el) return RQ.el;
  var a=new Audio(); a.preload='auto'; a.setAttribute('playsinline','');
  a.addEventListener('timeupdate',rqTick);
  a.addEventListener('ended',rqNext);
  a.addEventListener('play',function(){ RQ.playing=true; rqPaint(); });
  a.addEventListener('pause',function(){ RQ.playing=false; rqPaint(); });
  a.addEventListener('error',function(){ if(RQ.playing) setTimeout(rqNext,400); });
  RQ.el=a; return a;
}
function rqSrc(url){
  if(!window.caches||!window.fetch) return Promise.resolve(url);
  return caches.open(RQ_CACHE).then(function(c){ return c.match(url); })
    .then(function(r){ return r?r.blob():null; })
    .then(function(b){ return b?URL.createObjectURL(b):url; })
    .catch(function(){ return url; });
}
function rqLoad(){
  var a=rqGet(), url=RQ.files[RQ.ay];
  if(!url){ rqStop(); return; }
  rqSrc(url).then(function(src){
    if(RQ.obj){ try{ URL.revokeObjectURL(RQ.obj); }catch(e){} RQ.obj=null; }
    if(src!==url) RQ.obj=src;
    a.src=src;
    var p=a.play(); if(p&&p.catch) p.catch(function(){});
    rqPaint();
  });
}
function rqStart(i,all){
  var f=rqFiles(RQ.list[i]);
  if(!f.length) return;
  RQ.cur=i; RQ.ay=0; RQ.files=f; RQ.all=!!all;
  rqLoad();
}
function rqToggle(i){
  if(RQ.cur===i && RQ.el){
    if(RQ.playing){ RQ.el.pause(); return; }
    var p=RQ.el.play(); if(p&&p.catch) p.catch(function(){});
    return;
  }
  rqStart(i,false);
}
function rqNext(){
  if(RQ.ay<RQ.files.length-1){ RQ.ay++; rqLoad(); return; }
  if(RQ.all){
    var n=RQ.cur+1;
    while(n<RQ.list.length && !rqFiles(RQ.list[n]).length) n++;
    if(n<RQ.list.length){ rqStart(n,true); return; }
  }
  rqStop();
}
function rqStop(){
  if(RQ.el){ try{ RQ.el.pause(); RQ.el.currentTime=0; }catch(e){} }
  if(RQ.obj){ try{ URL.revokeObjectURL(RQ.obj); }catch(e){} RQ.obj=null; }
  RQ.cur=-1; RQ.files=[]; RQ.all=false; RQ.playing=false;
  rqPaint();
}
function rqBar(id,w){ var e=document.getElementById(id); if(e&&e.firstChild) e.firstChild.style.width=Math.max(0,Math.min(100,w))+'%'; }
function rqPaint(){
  var i,b,row;
  for(i=0;i<RQ.list.length;i++){
    b=document.getElementById('rqb'+i);
    if(b) b.textContent=(RQ.cur===i&&RQ.playing)?'❚❚':'▶';
    row=document.getElementById('rqa'+i);
    if(row) row.className='rq-a'+(RQ.cur===i?' on':'');
  }
  var ab=document.getElementById('rqAllBtn');
  if(ab) ab.textContent=(RQ.all&&RQ.playing)?'إيقاف':'شغّل الرقية كلها';
}
function rqTick(){
  var a=RQ.el; if(!a||RQ.cur<0) return;
  var d=isFinite(a.duration)?a.duration:0, t=a.currentTime||0;
  rqBar('rqbar'+RQ.cur, d?(t/d*100):0);
  var tm=document.getElementById('rqt'+RQ.cur);
  if(tm) tm.textContent=rqFmt(t)+(d?' / '+rqFmt(d):'');
  var c=document.getElementById('rqc'+RQ.cur);
  if(c&&RQ.files.length>1) c.textContent=arNum(RQ.ay+1)+'/'+arNum(RQ.files.length);
}
function rqSeek(ev,i){
  if(RQ.cur!==i||!RQ.el) return;
  var bar=ev.currentTarget, r=bar.getBoundingClientRect();
  var d=isFinite(RQ.el.duration)?RQ.el.duration:0;
  if(!d||!r.width) return;
  var f=(r.right-ev.clientX)/r.width;   /* الشريط من اليمين للشمال */
  RQ.el.currentTime=Math.max(0,Math.min(d-0.2,f*d));
}
function rqDownload(){
  var files=rqAllFiles(RQ.list), btn=document.getElementById('rqDl');
  if(!window.caches||!window.fetch){ toast('التحميل للأوفلاين مش مدعوم في المتصفح ده'); return; }
  if(!files.length) return;
  if(btn){ btn.disabled=true; btn.textContent='بيحمّل… ٠ من '+arNum(files.length); }
  var done=0, bad=0;
  caches.open(RQ_CACHE).then(function(c){
    var chain=Promise.resolve();
    files.forEach(function(u){
      chain=chain.then(function(){
        return c.match(u).then(function(hit){
          if(hit){ done++; return; }
          return fetch(u,{mode:'cors'}).then(function(r){ if(r&&r.ok) return c.put(u,r); bad++; })
            .catch(function(){ bad++; }).then(function(){ done++; });
        }).then(function(){ if(btn) btn.textContent='بيحمّل… '+arNum(done)+' من '+arNum(files.length); });
      });
    });
    return chain;
  }).then(function(){
    if(btn) btn.disabled=false;
    if(!bad){
      store.set(RQ_OFF,1);
      if(btn) btn.textContent='متاح أوفلاين ✓';
      toast('تم التحميل — الرقية شغالة من غير نت');
    }else{
      if(btn) btn.textContent='تحميل للاستماع أوفلاين';
      toast('نزّل '+arNum(files.length-bad)+' من '+arNum(files.length)+' — جرّب تاني');
    }
  }).catch(function(){
    if(btn){ btn.disabled=false; btn.textContent='تحميل للاستماع أوفلاين'; }
    toast('مش قادر أحمّل دلوقتي — اتأكد من الاتصال');
  });
}
window.addEventListener('hashchange',function(){ rqStop(); });
var RQ_CSS='<style>'+
  '.rq-a{display:flex;align-items:center;gap:9px;margin:11px 0 3px}'+
  '.rq-b{width:40px;height:40px;border-radius:50%;border:1px solid var(--line);background:rgba(212,175,112,.16);color:var(--gold-ink);font-size:14px;display:flex;align-items:center;justify-content:center;flex:0 0 auto;cursor:pointer}'+
  '.rq-a.on .rq-b{background:var(--gold);color:#0C4A42;border-color:var(--gold)}'+
  '.rq-bar{flex:1;height:7px;border-radius:99px;background:rgba(18,63,53,.16);overflow:hidden;cursor:pointer}'+
  '.rq-bar>i{display:block;height:100%;width:0;background:var(--gold);border-radius:99px;transition:width .18s linear}'+
  '.rq-time{font-size:var(--fs-11);color:var(--ink-3);min-width:70px;text-align:left;font-variant-numeric:tabular-nums}'+
  '.rq-ay{font-size:var(--fs-11);color:var(--ink-3);min-width:34px}'+
  '.rq-np{font-size:var(--fs-11);color:var(--ink-3);margin:9px 0 2px}'+
  '</style>';
function viewRuqya(){
  navBar('adhkar');
  loader('بجيب الرقية…');
  rqStop();
  /* بنقرا ruqya.json من الشبكة الأول (مش من كاش الجهاز) عشان الصوت الجديد يبان من أول فتحة */
  fetchJson('ruqya').then(function(J){ dataStore('ruqya',J); return J; })
    .catch(function(){ return data('ruqya'); })
    .then(function(R){
    var items=R.items||[], i;
    RQ.list=items;
    var off=(String(store.get(RQ_OFF,0))==='1');
    var h=topbar('الرقية الشرعية',(R.reciter?'بصوت '+R.reciter:''),{back:true});
    h+=RQ_CSS;
    h+='<div class="card"><div style="display:flex;gap:8px">'+
       '<button class="btn" id="rqAllBtn" style="flex:1">شغّل الرقية كلها</button>'+
       '<button class="btn ghost" id="rqDl">'+(off?'متاح أوفلاين ✓':'تحميل للاستماع أوفلاين')+'</button></div>'+
       '<div class="note">الصوت تسجيل حقيقي للقارئ '+esc(R.reciter||'مشاري راشد العفاسي')+' — آية آية. بنود الدعاء مالهاش تسجيل، فبتتقرأ باللسان.</div></div>';
    for(i=0;i<items.length;i++){
      var it=items[i], f=rqFiles(it);
      h+='<div class="card rq"><div class="rq-h"><span class="rq-t">'+esc(it.t)+'</span>'+
        (it.rep>1?'<span class="pill">'+arNum(it.rep)+' مرات</span>':'')+'</div>';
      if(f.length){
        h+='<div class="rq-a" id="rqa'+i+'">'+
           '<button class="rq-b" id="rqb'+i+'" aria-label="تشغيل">▶</button>'+
           '<div class="rq-bar" id="rqbar'+i+'"><i></i></div>'+
           '<span class="rq-time" id="rqt'+i+'">٠:٠٠</span>'+
           '<span class="rq-ay" id="rqc'+i+'">'+(f.length>1?('١/'+arNum(f.length)):'')+'</span></div>';
      }else{
        h+='<div class="rq-np">دعاء — يُقرأ باللسان</div>';
      }
      h+='<div class="rq-x'+(it.k==='quran'?' q':'')+'">'+esc(it.txt)+'</div>'+
        '<div class="rq-s">'+esc(it.src)+'</div></div>';
    }
    h+='<div class="note">'+esc(R.src)+'</div>';
    appEl.innerHTML=h;
    window.scrollTo(0,0);
    for(i=0;i<items.length;i++){
      (function(idx){
        var b=document.getElementById('rqb'+idx);
        if(b) b.addEventListener('click',function(){ rqToggle(idx); });
        var bar=document.getElementById('rqbar'+idx);
        if(bar) bar.addEventListener('click',function(ev){ rqSeek(ev,idx); });
      })(i);
    }
    var ab=document.getElementById('rqAllBtn');
    if(ab) ab.addEventListener('click',function(){
      if(RQ.all&&RQ.playing){ rqStop(); return; }
      var n=0;
      while(n<items.length && !rqFiles(items[n]).length) n++;
      if(n<items.length) rqStart(n,true);
    });
    var db=document.getElementById('rqDl');
    if(db) db.addEventListener('click',rqDownload);
  }).catch(fail);
}

function viewTasbih(){
  navBar('adhkar');
  var base=[['سبحان الله',33],['الحمد لله',33],['الله أكبر',34],['لا إله إلا الله',100],['أستغفر الله',100]];
  var custom=store.get('deenna.tbc',[]);
  var presets=base.concat(custom.map(function(c){return [c.t,c.n];}));
  var cur=store.get('deenna.tb',{p:0,n:0});
  if(cur.p>=presets.length){ cur.p=0; cur.n=0; store.set('deenna.tb',cur); }
  var h=topbar('المسبحة','عدّاد تسبيح',{back:true});
  h+=adhTabs('tasbih');
  h+='<div class="tasbih"><div class="presets" id="pres">';
  for(var i=0;i<presets.length;i++){
    if(i<base.length){
      h+='<button data-act="tbpreset" data-i="'+i+'" class="'+(cur.p===i?'on':'')+'">'+esc(presets[i][0])+'</button>';
    }else{
      h+='<span class="cchip"><button data-act="tbpreset" data-i="'+i+'" class="'+(cur.p===i?'on':'')+'">'+esc(presets[i][0])+'</button>'+
         '<button class="cdel" data-act="tbdel" data-i="'+(i-base.length)+'" aria-label="حذف الذكر">✕</button></span>';
    }
  }
  h+='<button class="cadd" data-act="tbadd">+ إضافة ذكر</button>';
  h+='</div><div class="tb-ring" id="ring" style="--tbp:'+(presets[cur.p][1]?Math.round(cur.n/presets[cur.p][1]*100):0)+'"><div><div class="n" id="tbn">'+arNum(cur.n)+'</div><div class="l" id="tbl">'+presets[cur.p][0]+' · من '+arNum(presets[cur.p][1])+'</div></div></div>';
  h+='<div style="display:flex;gap:8px;justify-content:center"><button class="btn ghost" data-act="tbreset">تصفير</button></div>';
  h+='<div class="note">العدّاد محفوظ على جهازك ويشتغل من غير إنترنت.</div></div>';
  appEl.innerHTML=h;
  var ring=document.getElementById('ring');
  ring.addEventListener('click',function(){
    var c=store.get('deenna.tb',{p:0,n:0});
    c.n++;
    haptic(10);
    if(c.n>=presets[c.p][1]){ haptic([18,40,18]); toast('تمّ العدد ✓'); c.n=0; }
    store.set('deenna.tb',c);
    document.getElementById('tbn').textContent=arNum(c.n);
    ring.style.setProperty('--tbp', presets[c.p][1]?Math.round(c.n/presets[c.p][1]*100):0);
    document.getElementById('tbl').textContent=presets[c.p][0]+' · من '+arNum(presets[c.p][1]);
  });
  var pres=document.getElementById('pres');
  pres.addEventListener('click',function(e){
    var b=e.target.closest('[data-act="tbpreset"]'); if(!b) return;
    var c=store.get('deenna.tb',{p:0,n:0}); c.p=+b.getAttribute('data-i'); c.n=0; store.set('deenna.tb',c);
    viewTasbih();
  });
}

/* ============================ الصلاة والقبلة ============================ */
function viewPrayer(){
  navBar('prayer');
  appEl.innerHTML=topbar('ديننا','الصلاة والقبلة')+'<div id="pv"></div>';
  drawPrayer();
}
function citiesOf(P,c){ for(var i=0;i<P.length;i++) if(P[i].c===c) return P[i].groups; return []; }
function flatCities(P,c){
  var gs=citiesOf(P,c), out=[], i, j;
  for(i=0;i<gs.length;i++) for(j=0;j<gs[i].cities.length;j++) out.push(gs[i].cities[j]);
  return out;
}
function setPlace(P,c,g,n){
  var gs=citiesOf(P,c), i, j;
  for(i=0;i<gs.length;i++) for(j=0;j<gs[i].cities.length;j++){
    if(gs[i].cities[j].n===n){
      var city=gs[i].cities[j];
      S.place={country:c, gov:gs[i].g||'', city:city.n, lat:city.lat, lon:city.lon, tz:city.tz||''};
      saveS(); return S.place;
    }
  }
  return null;
}
var OFFSET_KEYS=['fajr','sunrise','dhuhr','asr','maghrib','isha'];
function drawPrayer(){
  var box=document.getElementById('pv'); if(!box) return;
  if(!hasPlace()){
    box.innerHTML='<div class="card"><div class="card-h"><span class="dot"></span>حدّد مكانك الأول</div>'+
      '<p class="small">المواقيت والقبلة بتتحسب على مدينتك، ومش هنفترض مدينة مكانك.</p>'+
      '<div style="display:grid;gap:8px;margin-top:12px"><button class="btn wide" data-act="geoloc">استخدم موقعي الحالي</button>'+
      '<button class="btn ghost wide" data-act="locsheet">اختر مدينتك</button></div>'+
      '<div class="note">موقعك بيتحسب على جهازك وبنقرّبه لأقرب مدينة في قائمة التطبيق؛ الإحداثيات الدقيقة مش بتتبعت لخدمة خرائط. لو فعّلت تنبيهات Push بعد كده، المدينة والإحداثيات بتتبعت لخادم التنبيهات عشان يبعت في الوقت الصح — التفاصيل في <a href="#/privacy">سياسة الخصوصية</a>.</div></div>';
    maybeLocSheet();
    return;
  }
  box.innerHTML='<div class="loader"><div class="spin"></div><div>بحسب المواقيت…</div></div>';
  Promise.all([places(), timesNow(), ptReady()]).then(function(r){
    var P=r[0], t=r[1], PT=r[2], p=place();
    if(!t){ box.innerHTML='<div class="empty">مش قادر أحسب المواقيت لهذا الموقع.</div>'; return; }
    var nx=PT.nextPrayer(t), i;
    var countryOpts='';
    for(i=0;i<P.length;i++) countryOpts+='<option value="'+esc(P[i].c)+'"'+(P[i].c===p.country?' selected':'')+'>'+esc(P[i].c)+'</option>';
    var off=S.offsets||{};
    var h='<div class="card"><div class="card-h"><span class="dot"></span>المكان</div>'+
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">'+
      '<select id="countrySel" style="padding:11px;border-radius:12px;border:1px solid var(--line);background:var(--paper);color:var(--ink);font-family:inherit;font-size:15px">'+countryOpts+'</select>'+
      '<select id="citySel" style="padding:11px;border-radius:12px;border:1px solid var(--line);background:var(--paper);color:var(--ink);font-family:inherit;font-size:15px"></select>'+
      '</div><div class="note" id="placeNote"></div>'+
      '<input id="citySearch" class="locsearch" type="search" placeholder="ابحث عن مدينة أو محافظة…" aria-label="بحث عن مدينة" style="margin-top:8px">'+
      '<div id="cityResults" class="locresults"></div>'+
      '<button class="btn ghost wide" style="margin-top:8px" data-act="geoloc">استخدم موقعي الحالي</button>'+
      '<div class="note">الموقع الحالي بيتحسب على جهازك وبنقرّبه لأقرب مدينة في القائمة؛ مفيش خدمة خرائط بتستقبل إحداثياتك. <a href="#/privacy">الخصوصية</a></div></div>';
    var cityNow=(function(){ var pp=PT.tzParts(new Date(), p.tz||''); return pp? new Date(pp.y, pp.mo-1, pp.d, 12) : new Date(); })();
    h+='<div class="hero np scene-hero scene-'+nx.key+'" style="margin-top:12px">'+prayerScene(nx.key)+'<div class="hd"><div><div class="nx">الصلاة القادمة</div>'+
       '<div class="nn">'+nx.label+' '+PT.fmtTime(nx.at)+'</div><div class="cd">بعد '+PT.fmtRemaining(nx.remaining)+(nx.tomorrow?' (بكرة)':'')+'</div></div>'+
       '<button class="locchip" data-act="locsheet" aria-label="تغيير المدينة">'+PINSVG+'<span>مدينتك: <b>'+esc(p.city)+'</b></span><span class="locswap" title="تغيير المدينة" aria-hidden="true">'+SWAPSVG+'</span></button></div>'+
       '<div class="hijri">'+hijriTxt(cityNow)+' · '+arNum(PT.gregorian(cityNow))+'</div></div>';
    h+='<div class="pt">';
    for(i=0;i<PT.PRAYER_ORDER.length;i++){
      var k=PT.PRAYER_ORDER[i];
      h+='<div class="x'+(k===nx.key?' next':'')+'"><span class="k">'+PT.PRAYER_AR[k]+'</span><span class="v">'+PT.fmtTime(t[k])+'</span></div>';
    }
    h+='</div>';
    var b=PT.qibla(p.lat,p.lon);
    h+='<div class="card" style="margin-top:12px"><div class="card-h"><span class="dot"></span>اتجاه القبلة</div>'+
       '<div class="rose"><div class="dir" id="dir"><div class="nd">▲</div></div><div class="deg" id="qdeg">'+arNum(Math.round(b))+'°</div>'+
       '<div class="ka">الكعبة</div><div class="lbl" id="qlbl">'+esc(PT.cardinal(b))+' — من الشمال، في اتجاه عقارب الساعة</div></div>'+
       '<button class="btn ghost wide" data-act="compass">تشغيل البوصلة</button>'+
       '<div class="note">الزاوية محسوبة من إحداثيات مكانك إلى الكعبة. لو شغّلت البوصلة، السهم بيلف مع حركة الموبايل.</div></div>';
    h+='<div class="card"><div class="card-h"><span class="dot"></span>محاسبة النفس</div>'+
       '<div class="note">علّم صلواتك وصيامك وورد أذكارك بضغطة، وشوف سجلّ آخر ٣٠ يوم.</div>'+
       '<a class="btn ghost wide" href="#/muhasaba">افتح محاسبة النفس</a></div>';
    h+='<div class="card"><div class="card-h"><span class="dot"></span>طريقة الحساب</div><select id="methodSel" style="width:100%;padding:11px;border-radius:12px;border:1px solid var(--line);background:var(--paper);color:var(--ink);font-family:inherit;font-size:15px">';
    var mk=Object.keys(PT.METHODS);
    for(i=0;i<mk.length;i++) h+='<option value="'+mk[i]+'"'+(mk[i]===methodKey()?' selected':'')+'>'+esc(PT.METHODS[mk[i]].name)+'</option>';
    h+='</select>';
    var asrName=(S.asr===2)?'حنفي':'الجمهور';
    var asrTxt=(asrName==='حنفي')?'حنفي — ظل المثلين':'الجمهور (مالكي وشافعي وحنبلي) — ظل المثل';
    h+='<div class="row" style="margin-top:8px"><span><span class="t">مذهب العصر</span><br><span class="s">'+esc(asrTxt)+'</span></span>'+
       '<select id="asrSel" style="margin-inline-start:auto;padding:9px;border-radius:10px;border:1px solid var(--line);background:var(--paper);color:var(--ink);font-family:inherit;font-size:14px">'+
       '<option value="1"'+(asrName!=='حنفي'?' selected':'')+'>الجمهور — مالكي/شافعي/حنبلي (ظل المثل)</option>'+
       '<option value="2"'+(asrName==='حنفي'?' selected':'')+'>حنفي (ظل المثلين)</option></select></div>'+
       '<div class="note" style="margin-top:6px">مالكي وشافعي وحنبلي كلهم بيحسبوا العصر بنفس القاعدة (ظل المثل)، فاختيار أي واحد فيهم بيدي نفس الميعاد. حنفي لوحده بيستخدم ظل المثلين، فالعصر بيتأخر.</div>';
    h+='<details style="margin-top:10px"><summary class="t" style="cursor:pointer;font-size:14px">تعديل يدوي بالدقايق (±) — لو بتتابع مسجد معيّن</summary><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:8px">';
    for(i=0;i<OFFSET_KEYS.length;i++){
      var kk=OFFSET_KEYS[i];
      h+='<label style="font-size:12px;color:var(--muted)">'+PT.PRAYER_AR[kk]+'<br>'+
         '<input id="off-'+kk+'" type="number" inputmode="numeric" step="1" min="-60" max="60" value="'+(Number(off[kk])||0)+'" style="width:100%;padding:8px;border-radius:9px;border:1px solid var(--line);background:var(--paper);color:var(--ink);font-family:inherit;font-size:14px"></label>';
    }
    h+='</div><div class="note" style="margin-top:6px">الدقايق بتتضاف أو تتطرح من الوقت المحسوب.</div></details>';
    h+='<div class="note">المواقيت محسوبة على الجهاز نفسه بتوقيت المدينة المختارة — بتشتغل من غير إنترنت.</div></div>';
    box.innerHTML=h;
    window.__qibla=b;
    fillCities(P, p.country, p.city);
    var note=document.getElementById('placeNote');
    if(note){
      var offH=PT.tzOffset(new Date(), p.tz||'Africa/Cairo');
      var offTxt=(offH>=0?'+':'−')+arNum(Math.abs(Math.round(offH*10)/10));
      note.innerHTML='المدينة: '+esc(p.city)+' · التوقيت: <bdi dir="ltr">UTC'+offTxt+'</bdi>';
    }
    var csSel=document.getElementById('citySel');
    var coSel=document.getElementById('countrySel');
    if(coSel) coSel.addEventListener('change',function(){
      var gs=citiesOf(P,coSel.value);
      var first=null;
      for(var a=0;a<gs.length && !first;a++) if(gs[a].cities.length) first={g:gs[a].g,n:gs[a].cities[0].n};
      if(first && setPlace(P,coSel.value,first.g,first.n)) drawPrayer();
    });
    if(csSel) csSel.addEventListener('change',function(){
      var g=csSel.options[csSel.selectedIndex].getAttribute('data-g')||'';
      if(setPlace(P,coSel?coSel.value:place().country,g,csSel.value)) drawPrayer();
    });
    var ms=document.getElementById('methodSel');
    if(ms) ms.addEventListener('change',function(){ S.method=ms.value; saveS(); drawPrayer(); });
    var as=document.getElementById('asrSel');
    if(as) as.addEventListener('change',function(){ S.asr=(+as.value===2)?2:1; S.asrName=(S.asr===2?'حنفي':'الجمهور'); saveS(); drawPrayer(); });
    bindCitySearch('citySearch','cityResults');
    for(i=0;i<OFFSET_KEYS.length;i++){
      (function(key){
        var el=document.getElementById('off-'+key);
        if(!el) return;
        el.addEventListener('change',function(){
          S.offsets=S.offsets||{};
          S.offsets[key]=Math.max(-60,Math.min(60,+el.value||0));
          saveS(); drawPrayer();
        });
      })(OFFSET_KEYS[i]);
    }
  }).catch(function(){
    box.innerHTML='<div class="empty">مش قادر أحسب المواقيت دلوقتي.</div>';
  });
}
function fillCities(P,country,sel){
  var cs=document.getElementById('citySel'); if(!cs) return;
  var gs=citiesOf(P,country), h='';
  for(var i=0;i<gs.length;i++){
    if(gs[i].g) h+='<optgroup label="'+esc(gs[i].g)+'">';
    for(var j=0;j<gs[i].cities.length;j++){
      var c=gs[i].cities[j];
      h+='<option value="'+esc(c.n)+'" data-g="'+esc(gs[i].g||'')+'"'+(c.n===sel?' selected':'')+'>'+esc(c.n)+'</option>';
    }
    if(gs[i].g) h+='</optgroup>';
  }
  cs.innerHTML=h;
}
var compassOn=false;
function startCompass(){
  if(compassOn){ compassOn=false; toast('البوصلة اتقفلت'); return; }
  function run(){
    window.addEventListener('deviceorientationabsolute', onOrient, true);
    window.addEventListener('deviceorientation', onOrient, true);
    compassOn=true; toast('حرّك الموبايل بشكل رقم ٨');
  }
  if(typeof DeviceOrientationEvent!=='undefined' && typeof DeviceOrientationEvent.requestPermission==='function'){
    DeviceOrientationEvent.requestPermission().then(function(st){
      if(st==='granted') run(); else toast('الإذن مرفوض — استخدم الزاوية الرقمية');
    }).catch(function(){ toast('مش قادر أشغّل البوصلة على الجهاز ده'); });
  } else if(typeof DeviceOrientationEvent!=='undefined'){ run(); }
  else toast('الجهاز مش بيدعم البوصلة');
}
function onOrient(e){
  if(!compassOn) return;
  var head=null;
  if(typeof e.webkitCompassHeading==='number') head=e.webkitCompassHeading;
  else if(e.absolute && typeof e.alpha==='number') head=360-e.alpha;
  if(head==null) return;
  var b=window.__qibla||0;
  var dir=document.getElementById('dir'), lbl=document.getElementById('qlbl');
  if(dir) dir.style.transform='rotate('+(b-head)+'deg)';
  if(lbl) lbl.textContent='بوصلة: '+arNum(Math.round(head))+'° من الشمال';
}

/* ============================ التعليم والفقه ============================ */
var learnCat='الكل';
function viewLearn(){
  navBar('learn');
  loader('بجيب الدروس…');
  data('learn').then(function(L){
    var cats=['الكل'], i;
    for(i=0;i<L.length;i++){ if(cats.indexOf(L[i].cat)===-1) cats.push(L[i].cat); }
    var h=topbar('ديننا','التعليم والفقه');
    h+='<div class="chips" id="lchips">';
    for(i=0;i<cats.length;i++) h+='<button class="chip'+(learnCat===cats[i]?' on':'')+'" data-act="lcat" data-c="'+esc(cats[i])+'">'+esc(cats[i])+'</button>';
    h+='</div><div id="llist"></div>';
    h+='<div class="note">كل درس هنا فتوى منشورة على موقع دار الإفتاء المصرية، بنصّها وبرقمها وتاريخها. لو في خلاف بين المذاهب، الفتوى بتسمّي المذهب — ومن غير ما نختار رأي بدل حد.</div>';
    appEl.innerHTML=h;
    drawLessons(L);
  }).catch(fail);
}
function drawLessons(L){
  var box=document.getElementById('llist'); if(!box) return;
  var rows='';
  for(var i=0;i<L.length;i++){
    var l=L[i];
    if(learnCat!=='الكل' && l.cat!==learnCat) continue;
    rows+='<a class="row" href="#/learn/'+l.id+'"><span class="ic" style="width:auto;min-width:36px;padding:0 7px;font-size:10px;font-weight:600;border-radius:9px;white-space:nowrap">'+esc(l.cat)+'</span>'+
      '<span><span class="t">'+esc(l.title)+'</span><br><span class="s">'+esc(l.cat)+' · دار الإفتاء المصرية'+(l.src.no?' · فتوى '+arNum(l.src.no):'')+'</span></span>'+
      '<span class="chev">‹</span></a>';
  }
  box.innerHTML='<div class="card">'+(rows||'<div class="empty">مفيش دروس في القسم ده</div>')+'</div>';
}
function viewLesson(id){
  navBar('learn');
  data('learn').then(function(L){
    var l=null,i;
    for(i=0;i<L.length;i++) if(L[i].id===id) l=L[i];
    if(!l){ location.hash='#/learn'; return; }
    var h=topbar(l.title,'',{back:true});
    h+='<div class="card"><span class="pill">'+esc(l.cat)+'</span>';
    if(l.q) h+='<div class="lq"><b>السؤال:</b> '+esc(l.q)+'</div>';
    for(i=0;i<l.p.length;i++){
      var line=l.p[i];
      var isH = line.length<80 && !/[.؛:»]$/.test(line) && line.indexOf(' ')<26 && line.length>2;
      var body=esc(line).replace(/﴿([^﴾]*)﴾/g,'<span class="qv">﴿$1﴾</span>');
      h+= isH ? '<div class="lp h">'+body+'</div>' : '<p class="lp">'+body+'</p>';
    }
    if(l.note) h+='<div class="note">'+esc(l.note)+'</div>';
    h+='<div class="src"><b>المصدر:</b> '+esc(l.src.org)+(l.src.no?' — فتوى رقم '+arNum(l.src.no):'')+
       (l.src.date?' — '+esc(l.src.date):'')+(l.src.mufti?' — '+esc(l.src.mufti):'')+
       '<br><a href="'+esc(l.src.url)+'" target="_blank" rel="noopener">اقرأ الفتوى كاملة على موقع دار الإفتاء</a></div></div>';
    appEl.innerHTML=h;
  }).catch(fail);
}

/* ============================ القصص والسيرة ============================ */
function viewStories(){
  navBar('stories');
  loader('بجيب القصص…');
  Promise.all([data('stories'),data('seerah')]).then(function(r){
    var St=r[0], Se=r[1], i;
    var h=topbar('ديننا','القصص والسيرة');
    h+=featCard('#/prophets-stories','stories','قصص الأنبياء والسيرة','٦ قصص قصيرة بمصادرها');
    h+='<div class="chips"><button class="chip on" data-act="stab" data-t="q">قصص القرآن</button>'+
       '<button class="chip" data-act="stab" data-t="s">السيرة</button></div>';
    h+='<div id="stab-q">';
    for(i=0;i<St.length;i++){
      h+='<a class="row" href="#/story/'+St[i].id+'"><span class="ic" style="font-size:11px">'+arNum(i+1)+'</span>'+
         '<span><span class="t">'+esc(St[i].title)+'</span><br><span class="s">'+esc(St[i].sub)+'</span></span><span class="chev">‹</span></a>';
    }
    h+='</div><div id="stab-s" class="hide">';
    for(i=0;i<Se.length;i++){
      h+='<a class="row" href="#/seerah/'+Se[i].id+'"><span class="ic" style="font-size:11px">'+arNum(i+1)+'</span>'+
         '<span><span class="t">'+esc(Se[i].title)+'</span><br><span class="s">'+esc(Se[i].sub)+(Se[i].date?' · '+esc(Se[i].date):'')+'</span></span><span class="chev">‹</span></a>';
    }
    h+='</div>';
    h+='<div class="note">القصص والمحطات كلها بنصوص الآيات من المصحف، والتفسير من «الميسر». مفيش حكاية مكتوبة من غير دليل، والتواريخ بتتكتب بس لما تكون من مصدر مسمّى.</div>';
    appEl.innerHTML=h;
  }).catch(fail);
}
function verseBlock(ranges,map){
  var h='';
  for(var i=0;i<ranges.length;i++){
    var s=ranges[i][0], f=ranges[i][1], t=ranges[i][2], ay=map[s];
    h+='<div class="card" style="margin-top:12px"><div class="card-h"><span class="dot"></span>سورة '+esc(QM.meta[s-1].name)+
       ' — من الآية '+arNum(f)+' إلى '+arNum(t)+'</div>'+
       '<div class="qtext" style="font-size:'+Math.max(19,S.qsize-3)+'px">'+(ay?ayahSpans(ay,s,f,t):'')+'</div></div>';
  }
  return h;
}
function loadRanges(ranges){
  var sids={}, i;
  for(i=0;i<ranges.length;i++) sids[ranges[i][0]]=1;
  return Promise.all(Object.keys(sids).map(function(s){
    return surahText(+s).then(function(ay){ return {s:+s, ay:ay}; });
  })).then(function(list){
    var map={};
    for(i=0;i<list.length;i++) map[list[i].s]=list[i].ay;
    return map;
  });
}
function viewStory(id){
  navBar('stories');
  Promise.all([qmeta(),data('stories')]).then(function(r){
    var St=r[1], st=null, i;
    for(i=0;i<St.length;i++) if(St[i].id===id) st=St[i];
    if(!st){ location.hash='#/stories'; return; }
    loadRanges(st.r).then(function(map){
      var h=topbar(st.title,st.sub,{back:true});
      h+=verseBlock(st.r,map);
      h+='<div class="note">اضغط على أي كلمة تسمع نطقها، ورقم الآية يفتح التفسير من «الميسر».</div>';
      appEl.innerHTML=h;
    });
  }).catch(fail);
}
function viewSeerah(id){
  navBar('stories');
  Promise.all([qmeta(),data('seerah')]).then(function(r){
    var Se=r[1], it=null, i;
    for(i=0;i<Se.length;i++) if(Se[i].id===id) it=Se[i];
    if(!it){ location.hash='#/stories'; return; }
    loadRanges(it.r).then(function(map){
      var h=topbar(it.title,it.sub,{back:true});
      if(it.date) h+='<div class="card"><div class="card-h"><span class="dot"></span>التاريخ</div><div>'+esc(it.date)+
        (it.dsrc?' <span class="tiny muted">(<a href="'+esc(it.dsrc)+'" target="_blank" rel="noopener" style="text-decoration:underline">دار الإفتاء</a>)</span>':'')+'</div></div>';
      h+=verseBlock(it.r,map);
      h+='<div class="note">الآيات هي أصل المحطة، وتفسير «الميسر» بيوضّح سياقها. اضغط على أي كلمة تسمع نطقها، ورقم الآية يفتح التفسير.</div>';
      appEl.innerHTML=h;
    });
  }).catch(fail);
}

/* ============================ المسابقات ============================ */
var TRACKS=['القرآن','الأذكار','الفقه','السيرة والقصص'];
var QZ=null;
function rng(seed){ var s=seed%2147483647; if(s<=0) s+=2147483646; return function(){ s=s*16807%2147483647; return (s-1)/2147483646; }; }
function shuffleArr(a,rnd){
  var b=a.slice(), i, j, t;
  for(i=b.length-1;i>0;i--){ j=Math.floor((rnd?rnd():Math.random())*(i+1)); t=b[i]; b[i]=b[j]; b[j]=t; }
  return b;
}
function viewQuiz(){
  navBar('quiz');
  loader('بجيب الأسئلة…');
  data('quiz').then(function(Q){
    var best=P.quiz||{}, i, h=topbar('ديننا','المسابقات والتحديات');
    h+='<a class="qrow" href="#/quiz/daily" style="margin-bottom:12px"><span class="ic" style="width:38px;height:38px;border-radius:11px;background:linear-gradient(145deg,#15553f,#0a2e23);display:grid;place-items:center;color:#e7c87a">'+IL.quiz+'</span>'+
      '<span><span class="qt">تحدي اليوم</span><br><span class="qs">٧ أسئلة متغيرة كل يوم</span></span><span class="chev">‹</span></a>';
    for(i=0;i<TRACKS.length;i++){
      var t=TRACKS[i], b=best[t];
      h+='<a class="row" href="#/quiz/t'+i+'"><span class="ic" style="font-size:11px">'+arNum(i+1)+'</span>'+
        '<span><span class="t">'+t+'</span><br><span class="s">'+(b?('أفضل نتيجة: '+arNum(b.best)+' / '+arNum(b.total)):'لسه ما اختبرتش')+'</span></span><span class="chev">‹</span></a>';
    }
    h+='<div class="note">كل إجابة معاها مرجعها جوه التطبيق: آية، أو ذكر من حصن المسلم، أو فتوى برقمها. مفيش سؤال إجابته رأي.</div>';
    appEl.innerHTML=h;
  }).catch(fail);
}
function startQuiz(kind){
  navBar('quiz');
  data('quiz').then(function(Q){
    var list, title;
    if(kind==='daily'){
      var seed=0, dk=todayKey().replace(/-/g,'');
      for(var k=0;k<dk.length;k++) seed=seed*10+(+dk[k]);
      list=shuffleArr(Q, rng(seed+7)).slice(0,7);
      title='تحدي اليوم';
    } else {
      if(!/^t\d+$/.test(String(kind))||!TRACKS[+String(kind).slice(1)]){ location.hash='#/quiz'; return; }
      var ti=+String(kind).slice(1);
      var tr=TRACKS[ti];
      list=shuffleArr(Q.filter(function(x){ return x.t===tr; }));
      title=tr;
    }
    var rnd=Math.random;
    QZ={ kind:kind, title:title, i:0, score:0, answered:false, list:list.map(function(q){
      var opts=q.o.map(function(txt,idx){ return {txt:txt, ok:idx===q.a}; });
      return {q:q.q, opts:shuffleArr(opts,rnd), w:q.w, r:q.r};
    })};
    renderQuiz();
  }).catch(fail);
}
function renderQuiz(){
  if(!QZ) return;
  var s=QZ;
  if(s.i>=s.list.length){ return quizEnd(); }
  var q=s.list[s.i];
  var h=topbar(s.title,'',{back:true});
  h+='<div class="qcard"><div class="prog"><i style="width:'+Math.round((s.i/s.list.length)*100)+'%"></i></div>'+
     '<div class="qn">سؤال '+arNum(s.i+1)+' من '+arNum(s.list.length)+' · '+arNum(s.score)+' صح</div>'+
     '<div class="qq">'+esc(q.q)+'</div><div id="opts">';
  var keys=['أ','ب','ج','د'];
  for(var i=0;i<q.opts.length;i++){
    h+='<button class="opt" data-act="ans" data-i="'+i+'"><span class="k">'+keys[i]+'</span><span>'+esc(q.opts[i].txt)+'</span></button>';
  }
  h+='</div><div id="fb"></div></div>';
  appEl.innerHTML=h;
  s.answered=false;
}
function answer(i){
  var s=QZ; if(!s||s.answered) return;
  var q=s.list[s.i]; s.answered=true;
  var ok=!!(q.opts[i] && q.opts[i].ok);
  quizSnd(ok);                       // الصوت الأول، وبعدين تلوين الإجابات
  var opts=document.querySelectorAll('.opt');
  for(var k=0;k<q.opts.length;k++){
    if(k===i){ opts[k].classList.add(q.opts[k].ok?'ok':'bad'); }
    else if(q.opts[k].ok){ opts[k].classList.add('ok'); }
  }
  ok=q.opts[i].ok;
  if(ok){ s.score++; haptic(15); } else { haptic([12,50,12]); }
  var qn=document.querySelector('.qn');
  if(qn) qn.innerHTML='سؤال '+arNum(s.i+1)+' من '+arNum(s.list.length)+' · '+arNum(s.score)+' صح';
  var cheer = ok ? (['ما شاء الله! إجابة صحيحة 👏','تمام! كده صح ✓','برافو، إجابة مضبوطة ✓'][s.score%3]) : 'الإجابة الصح ملوّنة بالأخضر';
  var fb=document.getElementById('fb');
  if(fb){
    fb.innerHTML='<div class="fb '+(ok?'ok':'bad')+'"><b>'+cheer+'</b>'+esc(q.w)+
      '<div class="src" style="margin-top:6px">المرجع: '+esc(q.r)+'</div></div>'+
      '<div style="margin-top:12px"><button class="btn wide" data-act="nextq">'+(s.i+1>=s.list.length?'شوف النتيجة':'السؤال التالي')+'</button></div>';
  }
}
function quizEnd(){
  var s=QZ, t=s.title, pct=Math.round(s.score/s.list.length*100);
  var msg = pct===100?'ما شاء الله، كل الإجابات صح!':pct>=70?'نتيجة حلوة، كمّل كده':pct>=40?'محتاج مراجعة بسيطة، جرّب تاني':'ابدأ بالدروس وبعدين ارجع للتحدي';
  if(s.kind!=='daily'){
    var b=(P.quiz||{})[t];
    if(!b || s.score>b.best){ (P.quiz=P.quiz||{})[t]={best:s.score,total:s.list.length,at:todayKey()}; saveP(); }
  } else {
    var d=P.quiz&&P.quiz.__daily;
    if(!d || s.score>d.best){ (P.quiz=P.quiz||{}).__daily={best:s.score,total:s.list.length,at:todayKey()}; saveP(); }
  }
  var h=topbar('النتيجة','',{back:true});
  h+='<div class="qcard" style="text-align:center"><div style="font-size:42px;font-weight:700;color:var(--green)">'+arNum(s.score)+' / '+arNum(s.list.length)+'</div>'+
     '<div class="muted" style="margin:6px 0 14px">'+esc(msg)+'</div>'+
     '<a class="btn wide" href="#/quiz/'+(s.kind==='daily'?'daily':s.kind)+'" data-act="retry">جرّب تاني</a>'+
     '<div style="margin-top:8px"><a class="btn ghost wide" href="#/quiz">رجوع للمسابقات</a></div></div>';
  appEl.innerHTML=h;
}

/* ============================ المصادر والإعدادات ============================ */
function viewSources(){
  navBar('more');
  var h=topbar('المصادر','',{back:true});
  h+='<div class="card"><div class="card-h"><span class="dot"></span>القرآن والتفسير</div>'+
     '<div class="small">نص المصحف بالرسم العثماني من <b>مشروع تنزيل</b> (tanzil.net)، والتفسير من <b>«الميسر في تفسير القرآن الكريم»</b> — مجمع الملك فهد لطباعة المصحف الشريف، والاتنين عن طريق <b>AlQuran Cloud</b>.</div>'+
     '<div class="src"><a href="https://alquran.cloud" target="_blank" rel="noopener">alquran.cloud</a> · <a href="https://tanzil.net" target="_blank" rel="noopener">tanzil.net</a></div></div>';
  h+='<div class="card"><div class="card-h"><span class="dot"></span>التلاوات الصوتية</div>'+
     '<div class="small">تلاوات مرتلة كاملة لكل سورة (mp3) من <b>mp3quran.net</b> و<b>way2quran.com</b>، بتتشغّل من الإنترنت مباشرة — مش محفوظة على الجهاز.</div>'+
     '<div class="src"><a href="https://mp3quran.net" target="_blank" rel="noopener">mp3quran.net</a> · <a href="https://way2quran.com" target="_blank" rel="noopener">way2quran.com</a></div></div>';
  h+='<div class="card"><div class="card-h"><span class="dot"></span>نطق الكلمة في القرآن</div>'+
     '<div class="small">في شاشة السورة، الضغط على أي كلمة بيشغّل تسجيل نطق الكلمة نفسها من <b>Quran.com</b> — تسجيل بشري لكل كلمة على حدة، مش تقطيع لصوت الآية ولا صوت مُصنَّع. الملفات بتتشغّل من الإنترنت مباشرة، مش محفوظة على الجهاز.</div>'+
     '<div class="src"><a href="https://quran.com" target="_blank" rel="noopener">quran.com</a> · <a href="https://api-docs.quran.foundation" target="_blank" rel="noopener">Quran Foundation API</a></div></div>';
  h+='<div class="card"><div class="card-h"><span class="dot"></span>الأذكار</div>'+
     '<div class="small">من كتاب <b>«حصن المسلم من أذكار الكتاب والسنة»</b> — د. سعيد بن علي بن وهف القحطاني، عن طريق الموقع الرسمي للكتاب.</div>'+
     '<div class="src"><a href="https://www.hisnmuslim.com" target="_blank" rel="noopener">hisnmuslim.com</a><br>عدد التكرار المذكور هو ما ورد في الكتاب نفسه. الكتاب المطبوع بيذكر تخريج كل ذكر؛ وده مش متاح في نسخة الموقع، فبنعرض اسم الكتاب والذكر بدل ما نكتب تخريج مش متأكدين منه.</div></div>';
  h+='<div class="card"><div class="card-h"><span class="dot"></span>الفقه والفتاوى</div>'+
     '<div class="small">كل فتوى أو درس في التطبيق منقول من مصدر مسمّى، ومكتوب معاه رقم الفتوى ولينك الأصل. المصادر: <b>دار الإفتاء المصرية</b>، و<b>إسلام ويب</b>، و<b>موقع الشيخ ابن باز</b>، و<b>موقع الشيخ ابن عثيمين</b>. ولما المذاهب تختلف بنسمّي المذهب صريح بدل ما نختار واحد من غير ما نقول.</div>'+
     '<div class="src"><a href="https://www.dar-alifta.org" target="_blank" rel="noopener">dar-alifta.org</a> · <a href="https://www.islamweb.net" target="_blank" rel="noopener">islamweb.net</a> · <a href="https://binbaz.org.sa" target="_blank" rel="noopener">binbaz.org.sa</a> · <a href="https://binothaimeen.net" target="_blank" rel="noopener">binothaimeen.net</a></div></div>';
  h+='<div class="card"><div class="card-h"><span class="dot"></span>مواقيت الصلاة والقبلة</div>'+
     '<div class="small">المواقيت بتتحسب على جهازك من إحداثيات المدينة نفسها (مش باسم المدينة)، وبتوقيت المدينة نفسها مش توقيت جهازك، فبتشتغل من غير إنترنت. طريقة الحساب بتتغيّر من صفحة الصلاة: الهيئة المصرية العامة للمساحة، أم القرى، رابطة العالم الإسلامي، ISNA، كراتشي، دبي، الكويت، قطر، سنغافورة، تركيا — وكمان مذهب العصر (شافعي/حنفي) وتعديل يدوي بالدقايق. زاوية القبلة محسوبة هندسيًا من الإحداثيات إلى الكعبة.</div>'+
     '<div class="src">معادلات المواقيت معتمدة على حساب الشمس، والاختبارات اللي عملناها بتطابق مواقيت الهيئة المصرية للمدن المصرية.</div></div>';
  h+='<div class="card"><div class="card-h"><span class="dot"></span>القصص والسيرة</div>'+
     '<div class="small">القصص والمحطات معروضة بنصوص الآيات نفسها وتفسير «الميسر»، من غير أي سرد مكتوب من عندنا. التاريخ مكتوب بس لما يكون من مصدر مسمّى (تاريخ غزوة بدر من دار الإفتاء).</div></div>';
  h+='<div class="card"><div class="card-h"><span class="dot"></span>الأصوات</div>'+
     '<div class="small">صوت الأذان تسجيل حقيقي لمؤذن، محفوظ جوه التطبيق فبيشتغل من غير إنترنت، وبيتفتح ويتقفل من الإعدادات.</div>'+
     '<div class="src">أذان المسجد النبوي — من مجموعة «(mp3) Collection Adzan of world» على archive.org، مرفوعة باسم JpnMuslim، ومذكورة برخصة CC BY-NC-ND 4.0 (نسب العمل لصاحبه، غير تجارية، وبدون اشتقاق). عشان كده ديننا مجاني ومن غير إعلانات؛ وأي استخدام تجاري مستقبلًا محتاج تبديل التسجيل الأول. <a href="https://archive.org/details/Mp3CollectionAdzan" target="_blank" rel="noopener">المصدر على archive.org</a><br>'+
     'أذان المسجد الحرام (مكة) — «Adhan, Great Mosque of Mecca - Jan 21, 2013» تسجيل <b>Seyfula Islam</b>، برخصة <a href="https://creativecommons.org/licenses/by/3.0" target="_blank" rel="noopener">CC BY 3.0</a> (نسب العمل لصاحبه)، من ويكيميديا كومنز. <a href="https://commons.wikimedia.org/wiki/File:Adhan,_Great_Mosque_of_Mecca_-_Jan_21,_2013.webm" target="_blank" rel="noopener">صفحة الملف والمصدر</a><br>'+
     'الأذان الهادئ — «Beautiful adhan» لـ<b>Adam-synagda</b>، برخصة <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener">CC0 1.0</a> (ملك عام)، من ويكيميديا كومنز. <a href="https://commons.wikimedia.org/wiki/File:Beautiful_adhan.ogg" target="_blank" rel="noopener">صفحة الملف والمصدر</a><br>'+
     'أذان عاقب عزيز — «The Adhan - Muslim Call to Prayer - Aaqib Azeez» رفع <b>Atcovi</b> بصوت عاقب عزيز، برخصة <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener">CC0 1.0</a> (ملك عام)، من ويكيميديا كومنز. <a href="https://commons.wikimedia.org/wiki/File:The_Adhan_-_Muslim_Call_to_Prayer_-_Aaqib_Azeez.mp3" target="_blank" rel="noopener">صفحة الملف والمصدر</a><br>'+
     'التسجيلات الجديدة دي مرخّصة بحرية (تسمح بالاستخدام التجاري)، واتعدّلت تقنيًا بس: استخراج الصوت من الفيديو عند اللزوم، قصّ الصمت من الأول والآخر، تحويل MP3 أحادي، وتوحيد مستوى الصوت — من غير تغيير في كلمات الأذان أو ترتيبه.<br>'+
     'أذان الحرم المكي بصوت علي بن أحمد ملا، وأذان ناصر القطامي، وأذان سيد النقشبندي — من مجموعة <a href="https://github.com/Kiwifu/adhan-mp3" target="_blank" rel="noopener">Kiwifu/adhan-mp3</a> على GitHub، الموصوفة بأنها مجانية لتطبيقات إسلامية.<br>'+
     'أذان مشاري راشد العفاسي وأحمد النفيس وحافظ مصطفى أوزجان ومنصور الزهراني — من صفحة <a href="https://aladhan.com/download-adhans" target="_blank" rel="noopener">Download Adhans على AlAdhan.com</a> (Islamic Network). الشبكة صرّحت إن مفيش قيد من ناحيتها على الاستخدام، وإن حقوق التسجيلات نفسها للمؤذنين؛ ديننا مجاني ومن غير إعلانات والأذان مش ورا شراء. <a href="https://community.islamic.network/d/266-permission-to-bundle-the-download-adhans-set-in-an-ad-supported-free-app" target="_blank" rel="noopener">تصريح الشبكة</a><br>'+
     'التسجيلات السبعة الجديدة اتعدّلت تقنيًا بس: قصّ الصمت من الأول والآخر، تحويل MP3 أحادي 32kbps، وتوحيد مستوى الصوت — من غير تغيير في كلمات الأذان أو ترتيبه.<br>'+
     'صوت الافتتاح (اختياري ومقفول افتراضيًا) — «يا عم صلي على النبي» للشيخ سمير مصطفى، مقصوص على الصلاة على النبي بس.</div></div>';
  h+='<div class="note">لو لقيت خطأ في نص آية أو ذكر أو فتوى، ده مش مقصود — كل النصوص منقولة من مصادرها، وأي تصحيح بيبدأ من المصدر الأصلي. <a href="#/report">بلّغ عن خطأ</a> · <a href="#/privacy">سياسة الخصوصية</a></div>';
  appEl.innerHTML=h;
}
var deferredPrompt=null;
function kahfOn(){ try{ return localStorage.getItem('deenna.kahf')!=='0'; }catch(e){ return true; } }
function viewSettings(){
  navBar('more');
  var h=topbar('الإعدادات','',{back:true});
  h+='<div class="card"><div class="card-h"><span class="dot"></span>الشكل</div>'+
     '<div class="row"><span><span class="t">مظهر التطبيق</span><br><span class="s">فاتح، ليلي، أو زي إعدادات النظام</span></span>'+
     '<span class="themepick">'+(function(){ var cur=themeMode(), o=[['light','فاتح'],['dark','ليلي'],['system','حسب النظام']], h='';
        for(var i=0;i<o.length;i++) h+='<button class="thbtn'+(cur===o[i][0]?' on':'')+'" data-act="theme" data-v="'+o[i][0]+'">'+o[i][1]+'</button>';
        return h; })()+'</span></div>'+
     '<div class="row"><span><span class="t">صوت الافتتاح</span><br><span class="s">«يا عم صلي على النبي» — بيشتغل مرة واحدة مع أول لمسة</span></span>'+
     '<button class="btn ghost" style="margin-inline-start:auto" data-act="intro">'+((S.intro===true)?'مفتوح':'مقفول')+'</button></div>'+
     '<div class="row"><span><span class="t">صوت الإجابات</span><br><span class="s">«جزاكم الله خيرًا» و«الله يرزقكم من علمه» — في المسابقات وأسئلة الدروس</span></span>'+
     '<button class="btn ghost" style="margin-inline-start:auto" data-act="qsnd">'+((S.qsnd===false)?'مقفول':'مفتوح')+'</button></div>'+
     '<div class="row"><span><span class="t">اهتزاز عند اللمس</span><br><span class="s">اهتزاز محسوس مع كل ذكر أو عدّة (مش متاح على آيفون)</span></span>'+
     '<button class="btn ghost" style="margin-inline-start:auto" data-act="hap">'+((S.haptic===false)?'مقفول':'مفتوح')+'</button></div>'+
     '<div class="row" style="margin-top:8px"><span><span class="t">صوت النقر</span><br><span class="s">نقرة خفيفة على الأزرار والكروت — من غير موسيقى</span></span>'+
     '<button class="btn ghost" style="margin-inline-start:auto" data-act="sfx">'+((S.sfx===true)?'مفتوح':'مقفول')+'</button></div>'+
     '<div class="row"><span><span class="t">تذكير سورة الكهف</span><br><span class="s">بطاقة سورة الكهف في الرئيسية كل يوم جمعة</span></span>'+
     '<button class="btn ghost" style="margin-inline-start:auto" data-act="kahf">'+(kahfOn()?'مفتوح':'مقفول')+'</button></div>'+
     '<div class="row"><span><span class="t">شكل صفحة المصحف</span><br><span class="s">صفحة مطبوعة بإطار وزخرفة، أو ستايل قراءة بسيط</span></span>'+
     '<span style="margin-inline-start:auto;display:flex;gap:6px">'+
     '<button class="btn'+((S.msh!=='plain')?'':' ghost')+'" data-act="mshstyle" data-v="paper">صفحة مصحف</button>'+
     '<button class="btn'+((S.msh==='plain')?'':' ghost')+'" data-act="mshstyle" data-v="plain">عادي</button></span></div>'+
     '<div class="row"><span><span class="t">ألوان التجويد</span><br><span class="s">'+(S.tajweed?(TJ?'مفعّل — البيانات محفوظة على جهازك':'بينزّل البيانات دلوقتي…'):'قلقة وغنة وإخفاء وإدغام ومد بألوان على نص القرآن')+'</span></span>'+
     '<button class="btn ghost" style="margin-inline-start:auto" data-act="tjtog">'+(S.tajweed?'مفعّل':'مقفول')+'</button></div>'+
     '<div class="row"><span><span class="t">حجم خط القرآن</span><br><span class="s">'+arNum(S.qsize)+' بكسل</span></span>'+
     '<span style="margin-inline-start:auto;display:flex;gap:6px"><button class="iconbtn" data-act="qsize" data-d="1">+</button><button class="iconbtn" data-act="qsize" data-d="-1">−</button></span></div>'+
     '<div style="font-family:var(--font-quran);font-size:'+S.qsize+'px;line-height:2.4;padding:10px 12px;border-radius:12px;background:var(--surface-2);margin:2px 0 12px;text-align:center">﴿وَقُل رَّبِّ زِدْنِي عِلْمًا﴾<div class="num" style="font-family:var(--font-ui);font-size:11px;color:var(--gold-ink);margin-top:2px">طه ١١٤</div></div>'+
     '<div class="row"><span><span class="t">تباعد أسطر القرآن</span><br><span class="s">'+arNum(Math.round((S.qline||3)*10)/10)+'</span></span>'+
     '<span style="margin-inline-start:auto;display:flex;gap:6px"><button class="iconbtn" data-act="qline" data-d="1">+</button><button class="iconbtn" data-act="qline" data-d="-1">−</button></span></div>'+
     '<div class="row"><span><span class="t">محاذاة نص القرآن</span><br><span class="s">'+(S.qalign==='justify'?'ضبط من الجانبين':'على اليمين')+'</span></span>'+
     '<button class="btn ghost" style="margin-inline-start:auto" data-act="qalign">'+(S.qalign==='justify'?'ضبط':'يمين')+'</button></div>'+
     '<div class="row"><span><span class="t">حجم خط الأذكار</span><br><span class="s">'+arNum(S.dhsize||19)+' بكسل</span></span>'+
     '<span style="margin-inline-start:auto;display:flex;gap:6px"><button class="iconbtn" data-act="dhsize" data-d="1">+</button><button class="iconbtn" data-act="dhsize" data-d="-1">−</button></span></div>'+
     '<div style="font-family:var(--font-quran);font-size:'+(S.dhsize||19)+'px;line-height:2.6;padding:10px 12px;border-radius:12px;background:var(--surface-2);margin:2px 0 4px">سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ<div style="font-family:var(--font-ui);font-size:11px;color:var(--ink-3);margin-top:2px">متفق عليه</div></div></div>';
  h+='<div class="card"><div class="card-h"><span class="dot"></span>صوت الأذان</div>'+
     '<div class="small">أذان كامل بصوت مؤذن حقيقي، محفوظ جوه التطبيق.</div>'+
     '<button class="btn ghost wide" style="margin-top:10px" data-act="install">ثبّت التطبيق على الشاشة الرئيسية</button>'+
     '<div class="note">آيفون: افتح في سفاري ← زر المشاركة ← «إضافة إلى الشاشة الرئيسية» ← «إضافة»، وبعدين افتحه من الأيقونة وفعّل التنبيهات من صفحة الصلاة.</div>'+
     '<div class="row"><span><span class="t">الأذان وقت الصلاة</span><br><span class="s">بيتشغّل أول ما يدخل الوقت</span></span>'+
     '<button class="btn ghost" style="margin-inline-start:auto" data-act="adhtog">'+((S.adhan===false)?'مقفول':'مفتوح')+'</button></div>';
  for(var ai=0;ai<ADHAN_LIST.length;ai++){
    var A=ADHAN_LIST[ai], sel=(adhanPickKey()===A.k);
    h+='<div class="row"><span><span class="t">'+esc(A.n)+'</span>'+(A.c?'<br><span class="s">'+esc(A.c)+'</span>':'')+'</span>'+
       '<span style="margin-inline-start:auto;display:flex;gap:6px">'+
       '<button class="btn ghost" data-act="adprev" data-k="'+A.k+'">اسمع</button>'+
       '<button class="btn'+((sel)?'':' ghost')+'" data-act="adpick" data-k="'+A.k+'">'+((sel)?'مختار ✓':'اختار')+'</button></span></div>';
  }
  h+='</div>';
  h+='<div class="card"><div class="card-h"><span class="dot"></span>المكان</div>'+
     '<div class="row"><span><span class="t">'+esc(placeName())+'</span><br><span class="s">'+(hasPlace()?esc(place().country||'مصر')+' — المواقيت والقبلة على إحداثيات المكان ده':'لسه ما حددتش مدينتك — المواقيت والقبلة مش هتظهر لحد ما تختارها')+'</span></span>'+
     '<a class="btn ghost" style="margin-inline-start:auto" href="#/prayer">تغيير</a></div></div>';
  h+='<div class="card"><div class="card-h"><span class="dot"></span>التاريخ الهجري</div>'+
     '<div class="row"><span><span class="t">تعديل اليوم الهجري</span><br><span class="s">لو بلدك أعلنت الهلال قبل/بعد الحساب الفلكي بيوم. الحالي: '+(S.hijriAdj===0?'من غير تعديل':(S.hijriAdj>0?'يوم لقدّام (+١)':'يوم لورا (−١)'))+'</span></span>'+
     '<span style="margin-inline-start:auto;display:flex;gap:6px">'+
     '<button class="btn'+(S.hijriAdj===-1?'':' ghost')+'" data-act="hijriadj" data-v="-1">−١</button>'+
     '<button class="btn'+(S.hijriAdj===0?'':' ghost')+'" data-act="hijriadj" data-v="0">٠</button>'+
     '<button class="btn'+(S.hijriAdj===1?'':' ghost')+'" data-act="hijriadj" data-v="1">+١</button></span></div>'+
     '<div class="note">النهاردة بالتعديل الحالي: '+hijriTxt()+' — وبيتطبق على الرئيسية والصلاة وتقويم الصيام والمناسبات.</div></div>';
  h+='<div class="card"><div class="card-h"><span class="dot"></span>التثبيت</div>'+
     '<div class="small">ثبّت ديننا كتطبيق ويب (PWA) على الشاشة الرئيسية: بيفتح بسرعة، وبيشتغل أوفلاين في أجزاء كبيرة، وهو شرط تنبيهات آيفون.</div>'+
     '<div style="margin-top:10px"><button class="btn wide" data-act="install">ثبّت التطبيق</button></div>'+
     '<div class="src" style="margin-top:8px">آيفون: افتح في سفاري ← زر المشاركة ← «إضافة إلى الشاشة الرئيسية» ← «إضافة». أندرويد/كمبيوتر: لو ما ظهرش زرار التثبيت، من قائمة المتصفح اختار «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».</div>'+
     '<div style="margin-top:10px"><button class="btn wide" data-act="apkpage">📱 نسخة الأندرويد على Uptodown</button></div></div>';
  h+='<div class="card"><div class="card-h"><span class="dot"></span>تواصل</div>'+
     '<div class="row"><span><span class="t">اقتراح أو شكوى</span><br><span class="s">بيفتح نموذج Google خارجي — اللي تكتبه هناك بيروح لجوجل وصاحب التطبيق، مش بيتحفظ جوه ديننا</span></span>'+
     '<a class="btn ghost" style="margin-inline-start:auto;text-decoration:none" href="'+FEEDBACK_URL+'" target="_blank" rel="noopener">افتح النموذج</a></div>'+
     '<div class="row"><span><span class="t">بلّغ عن خطأ</span><br><span class="s">تصحيح نص أو مواقيت أو مشكلة</span></span>'+
     '<a class="btn ghost" style="margin-inline-start:auto;text-decoration:none" href="#/report">بلّغ</a></div>'+
     '<div class="row"><span><span class="t">سياسة الخصوصية</span><br><span class="s">إيه بيتحفظ على جهازك وإيه بيطلع بره</span></span>'+
     '<a class="btn ghost" style="margin-inline-start:auto;text-decoration:none" href="#/privacy">اقرأ</a></div>'+
     '<div class="row"><span><span class="t">التنبيهات والأذان</span><br><span class="s">كل التنبيهات وتذكيرات الذكر في مكان واحد</span></span>'+
     '<a class="btn ghost" style="margin-inline-start:auto;text-decoration:none" href="#/notifications">افتح</a></div>'+
     '<div class="row"><span><span class="t">أعمالي</span><br><span class="s">قولها وتُرْجُمان وقناة الباشمترجم English</span></span>'+
     '<a class="btn ghost" style="margin-inline-start:auto;text-decoration:none" href="#/works">افتح</a></div>'+
     '<div class="row"><span><span class="t">شارك التطبيق</span><br><span class="s">رسالة جاهزة ورابط Uptodown — شارك ولك الأجر</span></span>'+
     '<button class="btn ghost" style="margin-inline-start:auto" data-act="shareapp">شارك</button></div></div>';
  h+='<div class="card"><div class="card-h"><span class="dot"></span>عن التطبيق</div>'+
     '<div class="small">ديننا — نسخة '+APP_VERSION+'. المحتوى: قرآن كامل يشتغل أوفلاين، أذكار حصن المسلم، مواقيت الصلاة والقبلة، دروس فقه من دار الإفتاء، قصص وسيرة بالآيات، ومسابقات.</div>'+
     '<div class="src"><a href="#/sources">المصادر</a> · <a href="#/privacy">الخصوصية</a> · <a href="#/report">بلّغ عن خطأ</a></div></div>';
  h+='<div class="card"><div class="card-h"><span class="dot"></span>البيانات والنسخة الاحتياطية</div>'+
     '<div class="row"><span><span class="t">تنزيل نسخة احتياطية</span><br><span class="s">ملف JSON فيه إعداداتك وعاداتك ووردك وتقدمك (من غير كاش المحتوى ولا معرّف التنبيهات)</span></span>'+
     '<button class="btn ghost" style="margin-inline-start:auto" data-act="backup">تنزيل</button></div>'+
     '<div class="row"><span><span class="t">استيراد نسخة احتياطية</span><br><span class="s">هيستبدل بيانات ديننا الحالية على الجهاز ده</span></span>'+
     '<label class="btn ghost" style="margin-inline-start:auto;cursor:pointer">اختر ملف<input id="importFile" type="file" accept="application/json,.json" hidden></label></div>'+
     '<div class="row"><span><span class="t">مسح المحفوظات</span><br><span class="s">آخر موضع قراءة، عدّادات التسبيح، نتائج المسابقات</span></span>'+
     '<button class="btn ghost" style="margin-inline-start:auto" data-act="clear">مسح</button></div></div>';
  h+='<div class="foot">ديننا · نسخة '+APP_VERSION+' · صُنع ليكون معاك في كل يوم</div>';
  appEl.innerHTML=h;
  var imp=document.getElementById('importFile');
  if(imp) imp.addEventListener('change',function(){ if(imp.files&&imp.files[0]) importBackup(imp.files[0]); });
}

function useMyLocation(){
  if(!navigator.geolocation){ toast('الجهاز مش بيدعم تحديد الموقع — اختار مدينتك'); openLocSheet('جهازك مش بيدعم تحديد الموقع. اختار مدينتك من البحث:'); return; }
  toast('بجيب موقعك…');
  navigator.geolocation.getCurrentPosition(function(pos){
    places().then(function(P){
      var lat=pos.coords.latitude, lon=pos.coords.longitude, best=null, bd=1e9, i, j, k;
      for(i=0;i<P.length;i++){
        for(j=0;j<P[i].groups.length;j++){
          var g=P[i].groups[j];
          for(k=0;k<g.cities.length;k++){
            var c=g.cities[k], d=Math.abs(c.lat-lat)+Math.abs(c.lon-lon);
            if(d<bd){ bd=d; best={country:P[i].c, gov:g.g||'', city:c.n, lat:c.lat, lon:c.lon, tz:c.tz||''}; }
          }
        }
      }
      if(best){ S.place=best; saveS(); closeSheet(); toast('المكان: '+best.city); try{ if(window.DeennaPush&&window.DeennaPush.sync) window.DeennaPush.sync(); }catch(e){} route(); }
    });
  },function(){ toast('مش قادر أجيب موقعك — اختار مدينتك'); openLocSheet('ما قدرناش نجيب موقعك (يمكن رفضت الإذن). اختار مدينتك من البحث، والمواقيت هتتحسب عليها:'); },{timeout:8000});
}
/* متغيّرات شاشة الصيام — كانت ناقصة، فكانت الشاشة بتموت قبل ما ترسم */
var fastAnchor=new Date();
var WD_AR=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
var WD_SHORT=['ح','ن','ث','ر','خ','ج','س'];
function fastingData(){ return data('fasting'); }
function hnum(date){
  try{
    var adj=hijriAdjDate(date);
    var d=new Date(adj.getFullYear(),adj.getMonth(),adj.getDate(),12,0,0);
    var p=new Intl.DateTimeFormat('en-u-ca-islamic-umalqura',{day:'numeric',month:'numeric',year:'numeric'}).formatToParts(d);
    var o={}; for(var i=0;i<p.length;i++) o[p[i].type]=p[i].value;
    return {d:+o.day, m:+o.month, y:+o.year};
  }catch(e){ return null; }
}
function hMonthName(date){
  try{ return new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura',{month:'long'}).format(hijriAdjDate(date)); }
  catch(e){ return ''; }
}
function sameDay(a,b){ return a.getFullYear()===b.getFullYear()&&a.getMonth()===b.getMonth()&&a.getDate()===b.getDate(); }
// أيام لا يُصام فيها: عيد الفطر، وعيد الأضحى وأيام التشريق
function fastForbidden(h){ return (h.m===10&&h.d===1) || (h.m===12&&h.d>=10&&h.d<=13); }
function fastingTags(date){
  var h=hnum(date); if(!h) return [];
  if(fastForbidden(h)) return [];
  var wd=date.getDay(), t=[];
  if(h.m===9) t.push('رمضان');
  if(wd===1) t.push('الاثنين');
  if(wd===4) t.push('الخميس');
  if(h.d===13||h.d===14||h.d===15) t.push('الأيام البيض');
  if(h.m===1&&h.d===9) t.push('تاسوعاء');
  if(h.m===1&&h.d===10) t.push('عاشوراء');
  if(h.m===12&&h.d===9) t.push('يوم عرفة');
  if(h.m===10&&h.d>=2&&h.d<=7) t.push('الست من شوال');
  return t;
}
function islamicEvents(h){
  if(!h) return [];
  var e=[];
  if(h.m===1&&h.d===1) e.push('رأس السنة الهجرية');
  if(h.m===1&&h.d===10) e.push('عاشوراء');
  if(h.m===7&&h.d===27) e.push('الإسراء والمعراج');
  if(h.m===9&&h.d===1) e.push('بداية رمضان');
  if(h.m===10&&h.d===1) e.push('عيد الفطر');
  if(h.m===12&&h.d===9) e.push('يوم عرفة');
  if(h.m===12&&h.d===10) e.push('عيد الأضحى');
  if(h.d>=13&&h.d<=15) e.push('الأيام البيض');
  return e;
}
function gregShort(d){ var M=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر']; return arNum(d.getDate())+' '+M[d.getMonth()]; }
function fastCard(){
  var today=new Date(), tom=new Date(today.getFullYear(),today.getMonth(),today.getDate()+1);
  var tt=fastingTags(today), tm=fastingTags(tom);
  if(tt.length) return {t:'النهارده صيام', s:tt.join(' و '), when:today};
  if(tm.length) return {t:'بكرة صيام', s:tm.join(' و '), when:tom};
  for(var i=2;i<70;i++){
    var d=new Date(today.getFullYear(),today.getMonth(),today.getDate()+i);
    var g=fastingTags(d);
    if(g.length){
      var h=hnum(d);
      return {t:'أقرب صيام', s:'بعد '+arNum(i)+' يوم — '+WD_AR[d.getDay()]+' '+arNum(h.d)+' '+hMonthName(d)+' · '+g.join(' و '), when:d};
    }
  }
  return null;
}
function fastRow(){
  var c=fastCard(); if(!c) return '';
  return '<a class="hcard hc-gold" href="#/fasting"><span class="hcico">'+IL.prayer+'</span>'+
    '<span class="hctx"><b>'+esc(c.t)+'</b><i>'+esc(c.s)+'</i></span><span class="chev">‹</span></a>';
}
function hMonthStart(date){
  var d=new Date(date.getFullYear(),date.getMonth(),date.getDate());
  for(var i=0;i<40;i++){ var h=hnum(d); if(h&&h.d===1) return d; d.setDate(d.getDate()-1); }
  return null;
}
function drawFastingCal(){
  var start=hMonthStart(fastAnchor); if(!start) return '';
  var h0=hnum(start), cells=[], d=new Date(start), guard=0;
  while(guard++<32){
    var h=hnum(d); if(!h||h.m!==h0.m||h.y!==h0.y) break;
    cells.push({d:new Date(d), h:h, tags:fastingTags(d), today:sameDay(d,new Date())});
    d.setDate(d.getDate()+1);
  }
  var hd='', i;
  for(i=0;i<7;i++) hd+='<div class="wd">'+WD_SHORT[i]+'</div>';
  var body='';
  for(i=0;i<start.getDay();i++) body+='<div class="cd out"></div>';
  for(i=0;i<cells.length;i++){
    var c=cells[i];
    var ev=islamicEvents(c.h);
    body+='<div class="cd'+(c.tags.length?' fast':'')+(c.today?' today':'')+(ev.length?' event':'')+'" title="'+esc(ev.join(' · '))+'">'+
      '<span class="dn">'+arNum(c.h.d)+'</span><span class="gd">'+gregShort(c.d)+'</span>'+
      (ev.length?'<span class="ev">'+esc(ev[0])+'</span>':(c.tags.length?'<span class="dt"></span>':''))+'</div>';
  }
  return '<div class="calhead"><button class="calbtn" data-act="calnav" data-d="-1" aria-label="الشهر السابق">›</button>'+
    '<div class="calmon">'+esc(hMonthName(start))+' '+arNum(h0.y)+' هـ</div>'+
    '<button class="calbtn" data-act="calnav" data-d="1" aria-label="الشهر التالي">‹</button></div>'+
    '<div class="cal">'+hd+body+'</div>'+
    '<div class="callegend" aria-label="دليل ألوان التقويم">'+
       '<span><span class="sw fast"></span>إطار ذهبي رفيع: يوم صيام سنة (الاثنين والخميس والأيام البيض وغيرها)</span>'+
       '<span><span class="sw event"></span>إطار ذهبي سميك: مناسبة إسلامية</span>'+
       '<span><span class="sw today"></span>أخضر: النهاردة</span>'+
       '<span><span class="sw dotsw"></span>نقطة ذهبية: صيام من غير مناسبة</span></div>'+
       '<div class="note">الرقم الكبير هجري، والصغير تحته ميلادي. دوس على أي يوم في نسخة المتصفح عشان تشوف اسم المناسبة لو موجودة.</div>';
}
function drawCalArrows(){}
function viewFasting(){
  navBar('more');
  loader('بجيب مواعيد الصيام…');
  fastingData().then(function(F){
    var c=fastCard();
    var h=topbar('الصيام','أيام الصيام وفضلها');
    h+=featCard('#/ramadan-calendar','moon','تقويم رمضان','عدّاد وإمساك وإفطار حسب مدينتك ومتابعة ٣٠ يوم');
    if(c){
      h+='<div class="fastnow"><div class="ft">'+esc(c.t)+'</div><div class="fs">'+esc(c.s)+'</div></div>';
    }
    h+='<div class="card"><div class="card-h"><span class="dot"></span>التاريخ الهجري</div>'+
       '<div class="small">النهاردة: <b>'+hijriTxt()+'</b> · '+arNum(new Date().getDate())+'/'+arNum(new Date().getMonth()+1)+'/'+arNum(new Date().getFullYear())+' م'+(S.hijriAdj?' · بتعديل '+(S.hijriAdj>0?'+١':'−١')+' يوم':'')+'</div>'+
       '<div class="row" style="margin-top:8px"><span><span class="t">تعديل اليوم الهجري</span><br><span class="s">لو بلدك أعلنت الهلال بيوم مختلف</span></span>'+
       '<span style="margin-inline-start:auto;display:flex;gap:6px"><button class="btn'+(S.hijriAdj===-1?'':' ghost')+'" data-act="hijriadj" data-v="-1">−١</button><button class="btn'+(S.hijriAdj===0?'':' ghost')+'" data-act="hijriadj" data-v="0">٠</button><button class="btn'+(S.hijriAdj===1?'':' ghost')+'" data-act="hijriadj" data-v="1">+١</button></span></div>'+
       '<div class="note">المناسبات المؤطرة بإطار ذهبي سميك في التقويم: رأس السنة الهجرية، عاشوراء، ٢٧ رجب، بداية رمضان، عيدا الفطر والأضحى، عرفة، والأيام البيض. أما الإطار الذهبي الرفيع فهو أيام صيام السنة زي الاثنين والخميس. التواريخ تقديرية بالحساب (أم القرى) والإعلان الرسمي ممكن يفرق يوم — عشان كده التعديل موجود.</div></div>';
    h+='<div class="section"><h3>شهر '+esc(hMonthName(hMonthStart(fastAnchor)||new Date()))+'</h3></div>';
    h+='<div class="card" id="calwrap">'+drawFastingCal()+
       '<div class="callegend" aria-label="دليل ألوان التقويم">'+
       '<span><span class="sw fast"></span>إطار ذهبي رفيع: يوم صيام سنة (الاثنين والخميس والأيام البيض وغيرها)</span>'+
       '<span><span class="sw event"></span>إطار ذهبي سميك: مناسبة إسلامية</span>'+
       '<span><span class="sw today"></span>أخضر: النهاردة</span>'+
       '<span><span class="sw dotsw"></span>نقطة ذهبية: صيام من غير مناسبة</span></div>'+
       '<div class="note">الرقم الكبير هجري، والصغير تحته ميلادي. دوس على أي يوم في نسخة المتصفح عشان تشوف اسم المناسبة لو موجودة.</div></div>';
    h+='<div class="card"><div class="card-h"><span class="dot"></span>محوّل التاريخ</div>'+
       '<label class="small">ميلادي ← هجري <span class="muted">(يوم/شهر/سنة حسب لغة جهازك)</span><input id="convG" class="convdate" type="date" lang="ar-EG" value="'+todayKey()+'" style="margin-top:6px"></label>'+
       '<button class="btn ghost wide" style="margin-top:8px" data-act="convg">حوّل</button><div class="note" id="convGOut"></div>'+
       '<div class="small" style="margin-top:12px">هجري ← ميلادي (يوم / شهر / سنة)</div>'+
       '<div class="convgrid"><label>اليوم<input id="convHd" type="number" inputmode="numeric" min="1" max="30" placeholder="مثال: ١٣" aria-label="اليوم الهجري"></label><label>الشهر<input id="convHm" type="number" inputmode="numeric" min="1" max="12" placeholder="مثال: ٧" aria-label="الشهر الهجري"></label><label>السنة<input id="convHy" type="number" inputmode="numeric" min="1300" max="1600" placeholder="مثال: ١٤٤٨" aria-label="السنة الهجرية"></label></div>'+
       '<button class="btn ghost wide" style="margin-top:8px" data-act="convh">حوّل</button><div class="note" id="convHOut"></div></div>';
    h+='<div class="section"><h3>أيام الصيام</h3></div><div class="card">';
    for(var i=0;i<F.types.length;i++){
      var t=F.types[i];
      h+='<div class="ftype"><div class="fh"><b>'+esc(t.name)+'</b><span class="chip">'+esc(t.kind)+'</span></div>'+
         '<div class="fw">'+esc(t.when)+'</div>'+
         '<div class="fx">'+esc(t.text)+'</div>'+
         (t.note?'<div class="fn">'+esc(t.note)+'</div>':'')+
         srcRow(t.src)+'</div>';
    }
    h+='</div>';
    h+='<div class="section"><h3>'+esc(F.niyyah.title)+'</h3></div><div class="card"><div class="fx">'+esc(F.niyyah.text)+'</div>'+srcRow(F.niyyah.src)+'</div>';
    
    appEl.innerHTML=h;
  }).catch(function(){ fail(); });
}
function srcRow(s){
  if(!s) return '';
  if(Object.prototype.toString.call(s)==='[object Array]'){
    var o=''; for(var i=0;i<s.length;i++) o+=(i?' · ':'')+'<a href="'+esc(s[i].url)+'" target="_blank" rel="noopener">'+esc(s[i].name)+'</a>';
    return '<div class="src">المصدر: '+o+'</div>';
  }
  return '<div class="src">المصدر: <a href="'+esc(s.url)+'" target="_blank" rel="noopener">'+esc(s.name)+'</a></div>';
}


/* ============================ الدعاة والمشايخ ============================ */
function viewSheikhs(){
  navBar('more');
  loader('بجيب قائمة الشيوخ…');
  data('sheikhs').then(function(SH){
    var h=topbar('الدعاة والمشايخ','مواقعهم الرسمية');
    h+='<div class="note">'+esc(SH.note)+'</div>';
    var g=null;
    for(var i=0;i<SH.sheikhs.length;i++){
      var s=SH.sheikhs[i];
      if(s.group && s.group!==g){ g=s.group; h+='<div class="section"><h3>'+esc(g)+'</h3></div><div class="card">'; }
      h+='<div class="sh"><div class="shn">'+esc(s.name)+'</div>'+
         '<div class="shr">'+esc(s.role)+'</div>'+
         '<div class="sht">'+esc(s.text)+'</div>';
      if(s.links && s.links.length){
        h+='<div class="shl">';
        for(var j=0;j<s.links.length;j++){
          h+='<a class="shlink" href="'+esc(s.links[j].url)+'" target="_blank" rel="noopener">'+esc(s.links[j].label)+' ↗</a>';
        }
        h+='</div>';
      }
      h+='</div>';
      var nx=SH.sheikhs[i+1];
      if(!nx || (nx.group && nx.group!==s.group)) h+='</div>';
    }
    
    appEl.innerHTML=h;
  }).catch(function(){ fail(); });
}

var ASK_TOPICS=['الوضوء','الصلاة','الزكاة','الصيام','الحج','النكاح','الطلاق','البيوع','الأيمان','المواريث'];
var ASK_SRC=[
  {n:'دار الإفتاء المصرية', d:'بحث في فتاوى الدار', u:function(q){ return 'https://www.dar-alifta.org/ar/search?q='+encodeURIComponent(q); }},
  {n:'إسلام ويب', d:'بحث في فتاوى إسلام ويب (عن طريق جوجل)', u:function(q){ return 'https://www.google.com/search?q=site%3Aislamweb.net+'+encodeURIComponent(q); }},
  {n:'موقع الشيخ ابن باز', d:'بحث في فتاوى ومقالات الموقع', u:function(q){ return 'https://binbaz.org.sa/search?q='+encodeURIComponent(q); }},
  {n:'موقع الشيخ ابن عثيمين', d:'بحث في فتاوى الموقع (عن طريق جوجل)', u:function(q){ return 'https://www.google.com/search?q=site%3Abinothaimeen.net+'+encodeURIComponent(q); }}
];
function viewAsk(){
  navBar('more');
  var h=topbar('اسأل','بنوصلك لمصدر مفتوح');
  h+='<div class="note">إحنا مش بنفتي. بتكتب سؤالك، والتطبيق بيفتحلك البحث في موقع عالم موثوق، والفتوى تقراها من المصدر نفسه. لو السؤال في أمر شخصي أو طلاق أو مواريث، اسأل عالم متخصص مش تطبيق.</div>';
  h+='<div class="card"><div class="card-h"><span class="dot"></span>سؤالك</div>'+
     '<input id="askq" class="askin" type="search" placeholder="اكتب سؤالك… مثال: حكم المسح على الجورب" autocomplete="off">'+
     '<div class="chips wrap" id="askchips">';
  for(var i=0;i<ASK_TOPICS.length;i++) h+='<button class="chip" data-act="asktopic" data-t="'+esc(ASK_TOPICS[i])+'">'+esc(ASK_TOPICS[i])+'</button>';
  h+='</div></div>';
  h+='<div class="section"><h3>اسأل في</h3></div><div class="card">';
  for(var j=0;j<ASK_SRC.length;j++){
    h+='<div class="row" style="gap:10px"><span><span class="t">'+esc(ASK_SRC[j].n)+'</span><br><span class="s">'+esc(ASK_SRC[j].d)+'</span></span>'+
       '<button class="btn" style="margin-inline-start:auto;white-space:nowrap" data-act="askgo" data-i="'+j+'">ابحث</button></div>';
  }
  h+='</div>';
  h+='<div class="caveat"><b>قبل ما تدوس «ابحث»:</b> سؤالك بيتبعت في رابط البحث للموقع الخارجي اللي اخترته (أو لجوجل مقصورًا على الموقع)، وبيخضع لسياسة خصوصية الموقع ده. ديننا نفسه مش بيحفظ سؤالك ولا بيبعته لأي نموذج. ولو استخدمت نموذج «اقتراح أو شكوى» في الإعدادات، ده نموذج Google خارجي واللي تكتبه بيروح لجوجل وصاحب التطبيق.</div>'+
     '<div class="note">بعض المواقع مش بتقبل لينك فيه السؤال، فبنفتح جوجل مقصور على الموقع نفسه — النتيجة بتفضل من الموقع الرسمي.</div>';
  
  appEl.innerHTML=h;
}
function askQuery(){
  var e=document.getElementById('askq');
  return e? String(e.value||'').trim() : '';
}


/* ============================ تعلم علوم شرعية ============================ */
var CO=null;
function course(){ return CO? Promise.resolve(CO) : data('course').then(function(j){ CO=j; return j; }); }
function courseDone(){ if(!P.course) P.course={}; return P.course; }
function courseFlat(C){
  var out=[], u, i;
  for(u=0;u<C.units.length;u++) for(i=0;i<C.units[u].lessons.length;i++) out.push({u:u, i:i, l:C.units[u].lessons[i]});
  return out;
}
function viewCourse(){
  navBar('more');
  loader('بجيب الدروس…');
  course().then(function(C){
    var flat=courseFlat(C), done=courseDone(), nDone=0, k;
    for(k=0;k<flat.length;k++) if(done[flat[k].l.learn]) nDone++;
    var pct=Math.round(nDone*100/flat.length);
    var h=topbar(C.title,'مسار مرتب من الطهارة للفقه');
    h+='<div class="card"><div class="cbar"><i style="width:'+pct+'%"></i></div>'+
       '<div class="cstat">خلصت '+arNum(nDone)+' من '+arNum(flat.length)+' دروس</div>'+
       '<div class="src">'+esc(C.intro)+'</div></div>';
    var unlocked=true, u;
    for(u=0;u<C.units.length;u++){
      var U=C.units[u];
      h+='<div class="section"><h3>'+esc(U.title)+'</h3></div><div class="card">';
      for(var i=0;i<U.lessons.length;i++){
        var l=U.lessons[i], isDone=!!done[l.learn];
        var num=arNum(u*10+i+1);
        if(isDone){
          h+='<a class="crow done" href="#/course/'+esc(l.learn)+'"><span class="cn">'+num+'</span>'+
             '<span><span class="ct">'+esc(l.title)+'</span><span class="cs">تم ✓</span></span></a>';
          unlocked=true;
        } else if(unlocked){
          h+='<a class="crow" href="#/course/'+esc(l.learn)+'"><span class="cn">'+num+'</span>'+
             '<span><span class="ct">'+esc(l.title)+'</span><span class="cs">'+esc(U.sub)+'</span></span></a>';
          unlocked=false;
        } else {
          h+='<div class="crow lock"><span class="cn">'+num+'</span>'+
             '<span><span class="ct">'+esc(l.title)+'</span><span class="cs">بعد ما تخلص اللي قبله</span></span></div>';
        }
      }
      h+='</div>';
    }
    
    appEl.innerHTML=h;
  }).catch(function(){ fail(); });
}
function viewCourseLesson(id){
  navBar('more');
  loader('بجيب الدرس…');
  Promise.all([course(), data('learn'), data('quiz')]).then(function(res){
    var C=res[0], L=res[1], Q=res[2], l=null, unit=null, idx=-1, k, u, i;
    for(u=0;u<C.units.length;u++) for(i=0;i<C.units[u].lessons.length;i++){
      if(C.units[u].lessons[i].learn===id){ l=C.units[u].lessons[i]; unit=C.units[u]; }
    }
    for(k=0;k<L.length;k++) if(L[k].id===id) var fatwa=L[k];
    if(!l||!fatwa){ location.hash='#/course'; return; }
    var done=courseDone(), isDone=!!done[id];
    var h=topbar(l.title,'',{back:true});
    h+='<div class="card"><span class="pill">'+esc(unit.title)+'</span>';
    if(fatwa.q) h+='<div class="lq"><b>السؤال:</b> '+esc(fatwa.q)+'</div>';
    for(i=0;i<fatwa.p.length;i++){
      var line=fatwa.p[i];
      var isH = line.length<80 && !/[.؛:»]$/.test(line) && line.indexOf(' ')<26 && line.length>2;
      var body=esc(line).replace(/﴿([^﴾]*)﴾/g,'<span class="qv">﴿$1﴾</span>');
      h+= isH ? '<div class="lp h">'+body+'</div>' : '<p class="lp">'+body+'</p>';
    }
    if(fatwa.note) h+='<div class="note">'+esc(fatwa.note)+'</div>';
    h+='<div class="src"><b>المصدر:</b> '+esc(fatwa.src.org)+(fatwa.src.no?' — فتوى رقم '+arNum(fatwa.src.no):'')+
       (fatwa.src.date?' — '+esc(fatwa.src.date):'')+
       '<br><a href="'+esc(fatwa.src.url)+'" target="_blank" rel="noopener">اقرأ الفتوى كاملة</a></div></div>';
    h+='<div class="section"><h3>فيديو الدرس</h3></div><div class="card">';
    if(l.video && l.video.yt){
      h+='<div class="vbox" id="vbox" data-yt="'+esc(l.video.yt)+'">'+
         '<img class="vposter" loading="lazy" alt="" src="https://i.ytimg.com/vi/'+esc(l.video.yt)+'/hqdefault.jpg">'+
         '<button class="vplay" data-act="vplay" aria-label="تشغيل الفيديو">▶</button>'+
         '<div class="vmeta"><span class="vt">'+esc(l.video.title)+'</span>'+
         '<span class="vs">'+esc(l.video.by)+(l.video.len?' · '+esc(l.video.len):'')+' — بيتحمّل من يوتيوب لما تدوس تشغيل</span></div></div>';
    } else {
      h+='<div class="vslot">'+
         '<div class="vi">▶</div><div class="vt">مكان الفيديو</div><div class="vs">شرح الدرس بالفيديو هيتضاف هنا — من غير تصوير أشخاص، بالرسم والنص والتلاوة المسجلة.</div></div>';
    }
    h+='</div>';
    h+='<div class="section"><h3>أسئلة المراجعة</h3></div><div class="card">';
    if(!l.quiz || !l.quiz.length){
      h+='<div class="small muted">أسئلة الدرس ده لسه بتتجهز — كل سؤال هيبقى جوابه من نص الفتوى نفسها.</div>';
    } else {
      for(i=0;i<l.quiz.length;i++){
        var q=Q[l.quiz[i]]; if(!q) continue;
        h+='<div class="cq"><div class="cqq">'+esc(q.q)+'</div>';
        for(var j=0;j<q.o.length;j++){
          h+='<div class="cqo" data-act="cq" data-i="'+i+'" data-j="'+j+'" data-a="'+q.a+'">'+esc(q.o[j])+'</div>';
        }
        h+='<div class="cqa" id="cqa-'+i+'" hidden>'+esc(q.w)+' — <span class="muted">'+esc(q.r)+'</span></div></div>';
      }
    }
    h+='</div>';
    h+='<div class="card"><button class="btn '+(isDone?'ghost':'')+'" style="width:100%" data-act="coursedone" data-id="'+esc(id)+'">'+
       (isDone?'تم ✓ — تقدر تعيد الدرس':'خلصت الدرس')+'</button></div>';
    
    appEl.innerHTML=h;
  }).catch(function(){ fail(); });
}


/* ============================ الدروس المسجّلة (سلاسل على يوتيوب) ============================ */
var SIL=null, SILLAST=null;
function silsila(){ return SIL? Promise.resolve(SIL) : data('silsila').then(function(j){ SIL=j; return j; }); }
function silTrack(id){ var D=SIL,i; if(!D) return null; for(i=0;i<D.tracks.length;i++) if(D.tracks[i].id===id) return D.tracks[i]; return null; }
function silAll(T){ var out=[],s,i; for(s=0;s<T.sections.length;s++) for(i=0;i<T.sections[s].lessons.length;i++) out.push(T.sections[s].lessons[i]); return out; }
function silDone(){ var v=store.get('deenna.silsila',{}); return (v&&typeof v==='object')?v:{}; }
function silCount(T){ var d=silDone()[T.id]||{}, L=silAll(T), n=0, i; for(i=0;i<L.length;i++) if(d[L[i].v]) n++; return n; }
function silWord(T,n){ var u=(T&&T.unit)||'درس';
  if(u==='حلقة') return (n>=3&&n<=10)?'حلقات':'حلقة';
  return (n>=3&&n<=10)?'دروس':'درس'; }
function silStat(T,n,total){ return n>=total ? ('خلصت '+arNum(total)+' من '+arNum(total)+' — المسار كامل ✓')
                                            : ('خلصت '+arNum(n)+' من '+arNum(total)+' '+silWord(T,total)); }
function silSet(tid,vid,on){
  var D=silDone(); if(!D[tid]) D[tid]={};
  if(on) D[tid][vid]=1; else delete D[tid][vid];
  store.set('deenna.silsila',D);
}
function silToggle(tid,vid){
  var D=silDone(), on=!(D[tid]&&D[tid][vid]);
  silSet(tid,vid,on); haptic(on?14:8);
  var row=document.querySelector('.lrow[data-row="'+vid+'"]');
  if(row){
    row.classList.toggle('done',on);
    var b=row.querySelector('.lchk');
    if(b){ b.textContent=on?'✓':''; b.setAttribute('aria-pressed',on?'true':'false');
      b.setAttribute('aria-label',on?'شيل علامة التم':'علّم الدرس كـ تم'); }
  }
  var T=SILLAST;
  if(T && T.id===tid){
    var L=silAll(T), n=silCount(T), pct=L.length?Math.round(n*100/L.length):0;
    var bar=document.getElementById('silbar'); if(bar) bar.style.width=pct+'%';
    var st=document.getElementById('silstat'); if(st) st.textContent=silStat(T,n,L.length);
    var nb=document.getElementById('silnext'); if(nb) nb.hidden=(n>=L.length);
  }
  toast(on?'تم ✓ اتسجل على جهازك':'شيلنا علامة التم');
}
function silOpenNext(tid){
  var T=silTrack(tid); if(!T) return;
  var d=silDone()[tid]||{}, L=silAll(T), i;
  for(i=0;i<L.length;i++) if(!d[L[i].v]){ window.open('https://www.youtube.com/watch?v='+L[i].v,'_blank','noopener'); return; }
  toast('خلصت المسار كله ✓');
}
function silRows(T, done){
  var h='', n=0, s, i, l, dn, num=(T.numbered!==false);
  for(s=0;s<T.sections.length;s++){
    var SEC=T.sections[s];
    if(SEC.title && SEC.title!=='الدروس') h+='<div class="section"><h3>'+esc(SEC.title)+'</h3></div>';
    h+='<div class="card">';
    for(i=0;i<SEC.lessons.length;i++){
      l=SEC.lessons[i]; n++; dn=!!done[l.v];
      h+='<div class="lrow'+(dn?' done':'')+'" data-row="'+esc(l.v)+'">'+
         '<a class="lmain" href="https://www.youtube.com/watch?v='+esc(l.v)+'" target="_blank" rel="noopener">'+
           (num?'<span class="lcn">'+arNum(n)+'</span>':'')+
           '<span class="ltt"><span class="lt">'+esc(l.title)+'</span>'+(l.desc?'<span class="ld">'+esc(l.desc)+'</span>':'')+'</span>'+
           '<span class="llen">'+esc(fmtSec(l.len))+'</span>'+
         '</a>'+
         '<button class="lchk" data-act="sildone" data-t="'+esc(T.id)+'" data-v="'+esc(l.v)+'" aria-pressed="'+(dn?'true':'false')+'" aria-label="'+(dn?'شيل علامة التم':'علّم الدرس كـ تم')+'">'+(dn?'✓':'')+'</button>'+
         '</div>';
    }
    h+='</div>';
  }
  return h;
}
function silCard(T){
  var L=silAll(T), n=silCount(T), pct=L.length?Math.round(n*100/L.length):0;
  return '<div class="card"><div class="cbar"><i id="silbar" style="width:'+pct+'%"></i></div>'+
    '<div class="cstat" id="silstat">'+silStat(T,n,L.length)+'</div>'+
    '<div class="src">'+esc(T.intro)+'</div>'+
    '<button class="btn wide" id="silnext" data-act="silnext" data-t="'+esc(T.id)+'"'+(n>=L.length?' hidden':'')+'>'+esc('كمّل من أول '+silWord(T,2)+' متبقّي')+'</button>'+
    '</div>';
}
function silSeriesCard(T){
  return '<div class="card"><div class="stitle">'+esc(T.series)+'</div>'+
    '<div class="sby">'+esc(T.by)+'</div>'+
    '<a class="slink" href="'+esc(T.playlist)+'" target="_blank" rel="noopener">'+esc(T.linkLabel||'قائمة التشغيل على يوتيوب')+' ↗</a></div>';
}
function viewSilsila(id){
  navBar('more');
  loader('بجيب الدروس…');
  silsila().then(function(){
    var T=silTrack(id);
    if(!T){ location.hash='#/silsila'; return; }
    SILLAST=T;
    var h=topbar(T.title,'مسار مرتب',{back:true});
    h+=silCard(T);
    h+=silSeriesCard(T);
    h+=silRows(T, silDone()[T.id]||{});
    
    appEl.innerHTML=h;
  }).catch(function(){ fail(); });
}
function viewSilsilaIndex(){
  navBar('more');
  loader('بجيب الدروس…');
  silsila().then(function(D){
    var h=topbar('دروس مسجّلة','سلاسل من قنوات أهل العلم',{back:true}), i, T, L, n;
    h+='<div class="card">';
    for(i=0;i<D.tracks.length;i++){
      T=D.tracks[i]; L=silAll(T); n=silCount(T);
      h+='<a class="row" href="#/silsila/'+esc(T.id)+'"><span class="ic">'+(IC[T.icon]||IC.learn)+'</span>'+
         '<span><span class="t">'+esc(T.title)+'</span><span class="s">'+esc(T.speaker)+' · خلصت '+arNum(n)+' من '+arNum(L.length)+' '+silWord(T,L.length)+'</span></span><span class="chev">‹</span></a>';
    }
    h+='</div>';
    h+='<div class="note">السلاسل دي لدعاة على قنواتهم الرسمية على يوتيوب، والتطبيق بيفتحلك الفيديو عندهم — مفيش صوت ولا فيديو مستضاف هنا.</div>';
    
    appEl.innerHTML=h;
  }).catch(function(){ fail(); });
}
function fillHomeTracks(){
  silsila().then(function(D){
    var box=document.getElementById('silhome'); if(!box) return;
    var h='', i, T, L, n, order=[], started=[], list;
    for(i=0;i<D.tracks.length;i++){ if(silCount(D.tracks[i])) started.push(D.tracks[i]); else order.push(D.tracks[i]); }
    list=started.concat(order).slice(0,4);
    var more=document.getElementById('silmore');
    if(more) more.textContent='كل الدروس ('+arNum(D.tracks.length)+')';
    for(i=0;i<list.length;i++){
      T=list[i]; L=silAll(T); n=silCount(T);
      h+='<a class="qrow" href="#/silsila/'+esc(T.id)+'"><span class="ic">'+(IC[T.icon]||IC.learn)+'</span>'+
         '<span><span class="qt">'+esc(T.title)+'</span><span class="qs">'+esc(T.speaker)+' · خلصت '+arNum(n)+' من '+arNum(L.length)+' '+silWord(T,L.length)+'</span></span><span class="chev">‹</span></a>';
    }
    box.innerHTML=h;
  }).catch(function(){});
}

/* ============================ آية اليوم وحديث اليوم ============================ */
var DAYD=null;
function dailyData(){
  if(DAYD) return Promise.resolve(DAYD);
  return Promise.all([data('hadith'),data('daily')]).then(function(r){ DAYD={h:r[0],a:r[1]}; return DAYD; });
}
function dayNo(){ var d=new Date(); return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000); }
function dailyPick(){
  var n=dayNo();
  return dailyData().then(function(D){
    var hd=D.h[n%D.h.length], ay=D.a[n%D.a.length];
    return qmeta().then(function(Q){
      return surahText(ay[0]).then(function(arr){
        return {had:hd, ay:{s:ay[0],a:ay[1],t:arr[ay[1]-1],name:Q.meta[ay[0]-1].name}};
      });
    });
  });
}
function dailyCards(D){
  var h='';
  h+='<div class="card"><div class="card-h"><span class="dot"></span>آية اليوم</div>'+
     '<div class="at">'+esc(D.ay.t)+' <span class="an">'+arNum(D.ay.a)+'</span></div>'+
     '<div class="note">سورة '+esc(D.ay.name)+' — الآية '+arNum(D.ay.a)+'</div>'+
     '<a class="btn ghost wide" href="#/quran/'+D.ay.s+'">اقرأ السورة كاملة</a></div>';
  h+='<div class="card"><div class="card-h"><span class="dot"></span>حديث اليوم</div>'+
     '<div class="at">'+esc(D.had.t)+'</div>'+
     '<div class="note">'+esc(D.had.g)+' — '+esc(D.had.k||D.had.r)+'</div>'+
     '<a class="btn ghost wide" href="'+esc(D.had.u)+'" target="_blank" rel="noopener">الحديث على الدرر السنية</a></div>';
  return h;
}
function viewDaily(){
  navBar('home');
  appEl.innerHTML=topbar('آية اليوم وحديث اليوم','تتغيّر كل يوم',{back:true})+
    '<div id="dl"><div class="loader"><div class="spin"></div><div>لحظة…</div></div></div>';
  dailyPick().then(function(D){
    var b=document.getElementById('dl'); if(b) b.innerHTML=dailyCards(D);
  }).catch(function(){
    var b=document.getElementById('dl'); if(b) b.innerHTML='<div class="empty">مش قادر أحمّل المحتوى دلوقتي.</div>';
  });
}

/* ============================ تتبع الصلاة ============================ */
var TRACK_KEYS=[['fajr','الفجر'],['dhuhr','الظهر'],['asr','العصر'],['maghrib','المغرب'],['isha','العشاء']];
function trackAll(){ var v=store.get('deenna.track',{}); return (v&&typeof v==='object')?v:{}; }
function trackSave(o){ store.set('deenna.track',o); }
function trackDay(d){ return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()); }
function trackDone(rec){ if(!rec) return 0; var n=0; for(var i=0;i<TRACK_KEYS.length;i++){ if(rec[TRACK_KEYS[i][0]]) n++; } return n; }
function trackStreak(T){
  var n=0, d=new Date();
  if(trackDone(T[trackDay(d)])<5) d.setDate(d.getDate()-1);
  while(trackDone(T[trackDay(d)])===5){ n++; d.setDate(d.getDate()-1); if(n>400) break; }
  return n;
}
function DOW(i){ return ['الأحد','الاتنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'][i]||''; }
/* ============================ محاسبة النفس ============================ */
/* سجلّ يومي بضغطة واحدة: الخمس صلوات + الصيام + ورد الأذكار (صباح ومساء).
   كله محفوظ على الجهاز: الصلوات في deenna.track (نفس المحفوظ القديم، فمفيش
   حاجة بتضيع)، والصيام والأذكار في deenna.muh. */
var MUH_MAX=8, MUH_DAY=null;
function muhAll(){
  var v=store.get('deenna.muh',{});
  if(!v||typeof v!=='object') v={};
  if(!v.fast||typeof v.fast!=='object') v.fast={};
  if(!v.dhikr||typeof v.dhikr!=='object') v.dhikr={};
  return v;
}
function muhSave(o){ store.set('deenna.muh',o); }
function muhFast(d){ return !!muhAll().fast[d]; }
function muhDk(d,k){ return !!(muhAll().dhikr[d]||{})[k]; }
function muhScore(d){
  var n=trackDone((trackAll()[d])||{});
  if(muhFast(d)) n++;
  if(muhDk(d,'am')) n++;
  if(muhDk(d,'pm')) n++;
  return n;
}
function muhPrune(){
  var T=trackAll(), ks=Object.keys(T), i;
  if(ks.length>500){ ks.sort(); for(i=0;i<ks.length-400;i++) delete T[ks[i]]; trackSave(T); }
  var M=muhAll(), fk=Object.keys(M.fast), dk=Object.keys(M.dhikr);
  if(fk.length>500){ fk.sort(); for(i=0;i<fk.length-400;i++) delete M.fast[fk[i]]; }
  if(dk.length>500){ dk.sort(); for(i=0;i<dk.length-400;i++) delete M.dhikr[dk[i]]; }
  muhSave(M);
}
function muhToggle(d,k){
  if(!d) d=trackDay(new Date());
  if(k==='fajr'||k==='dhuhr'||k==='asr'||k==='maghrib'||k==='isha'){
    var T=trackAll(), rec=T[d]||{};
    if(rec[k]) delete rec[k]; else rec[k]=1;
    T[d]=rec; trackSave(T);
  }else{
    var M=muhAll();
    if(k==='fast'){ if(M.fast[d]) delete M.fast[d]; else M.fast[d]=1; }
    else{ var r=M.dhikr[d]||{}; if(r[k]) delete r[k]; else r[k]=1; M.dhikr[d]=r; }
    muhSave(M);
  }
  haptic(12);
  muhPrune();
  if(MUH_DAY) muhDaySheet(MUH_DAY); else viewMuhasaba();
  if(muhScore(d)>=MUH_MAX) toast('يوم كامل ✓ ربنا يتقبل');
}
function muhBtn(d,k,lbl,on){
  return '<button class="muhbtn'+(on?' on':'')+'" data-act="muh" data-d="'+d+'" data-k="'+k+'" aria-pressed="'+(on?'true':'false')+'">'+
    '<span class="muhchk">'+(on?'✓':'')+'</span><span class="muhlbl">'+esc(lbl)+'</span></button>';
}
function muhPrayerRow(d){
  var rec=(trackAll()[d])||{}, h='<div class="muhrow">', i;
  for(i=0;i<TRACK_KEYS.length;i++) h+=muhBtn(d,TRACK_KEYS[i][0],TRACK_KEYS[i][1],!!rec[TRACK_KEYS[i][0]]);
  return h+'</div>';
}
function muhWirdRow(d){
  return '<div class="muhrow two">'+muhBtn(d,'am','ورد الصباح',muhDk(d,'am'))+muhBtn(d,'pm','ورد المساء',muhDk(d,'pm'))+'</div>';
}
/* ============================ السنن والنوافل ============================ */
/* سنن الرواتب مع كل فريضة: ركعتان قبل الفجر، وأربع قبل الظهر وركعتان بعده،
   وركعتان بعد المغرب، وركعتان بعد العشاء — ومعاها الضحى وقيام الليل والوتر.
   كل واحدة بتتحفظ لكل يوم لوحدها، ومحصية في التتبع. */
var NAW_KEYS=[
  ['fajr_b','سنة الفجر','ركعتان قبل الفجر — خير من الدنيا وما فيها'],
  ['dhuhr_b','سنة الظهر القبلية','أربع ركعات قبل الظهر'],
  ['dhuhr_a','سنة الظهر البعدية','ركعتان بعد الظهر'],
  ['maghrib_a','سنة المغرب','ركعتان بعد المغرب'],
  ['isha_a','سنة العشاء','ركعتان بعد العشاء'],
  ['duha','صلاة الضحى','من بعد طلوع الشمس بربع ساعة إلى قبل الظهر'],
  ['qiyam','قيام الليل','ولو ركعتين'],
  ['witr','الوتر','آخر صلاة الليل']
];
function nawAll(){ var v=store.get('deenna.naw',{}); return (v&&typeof v==='object')?v:{}; }
function nawSave(o){ store.set('deenna.naw',o); }
function nawDk(d,k){ var N=nawAll(); return !!(N[d]&&N[d][k]); }
function nawCount(d){ var N=nawAll(), r=N[d]||{}, n=0, i; for(i=0;i<NAW_KEYS.length;i++){ if(r[NAW_KEYS[i][0]]) n++; } return n; }
function nawStreak(){
  var n=0, d=new Date();
  if(nawCount(trackDay(d))<NAW_KEYS.length) d.setDate(d.getDate()-1);
  while(nawCount(trackDay(d))===NAW_KEYS.length){ n++; d.setDate(d.getDate()-1); if(n>400) break; }
  return n;
}
function nawToggle(d,k){
  var N=nawAll(); if(!N[d]) N[d]={};
  if(N[d][k]) delete N[d][k]; else N[d][k]=1;
  nawSave(N); haptic(12);
  if(MUH_DAY) muhDaySheet(MUH_DAY); else viewMuhasaba();
  if(nawCount(d)===NAW_KEYS.length) toast('كمّلت النوافل النهاردة ✓ ربنا يتقبل');
}
function nawRows(d){
  var h='', i, k, on;
  for(i=0;i<NAW_KEYS.length;i++){
    k=NAW_KEYS[i][0]; on=nawDk(d,k);
    h+='<button class="nawrow'+(on?' on':'')+'" data-act="naw" data-d="'+d+'" data-k="'+k+'" aria-pressed="'+(on?'true':'false')+'">'+
       '<span class="nawchk">'+(on?'✓':'')+'</span>'+
       '<span class="nawtxt"><span class="nawt">'+esc(NAW_KEYS[i][1])+'</span><span class="naws">'+esc(NAW_KEYS[i][2])+'</span></span></button>';
  }
  return h;
}
function muhFastHint(){
  var w=new Date().getDay();
  if(w===1) return 'النهاردة الاتنين — يوم صيام سنة.';
  if(w===4) return 'النهاردة الخميس — يوم صيام سنة.';
  return '';
}
function muhBar(n){
  var p=Math.max(0,Math.min(100,Math.round(n/MUH_MAX*100)));
  return '<div class="muhbar"><span style="width:'+p+'%"></span></div>';
}
function viewMuhasaba(){
  navBar('prayer');
  var now=new Date(), tk=trackDay(now), i, d, k, n, lv, cells='', T=trackAll(), M=muhAll();
  var h=topbar('محاسبة النفس','صلواتك وصيامك وورد أذكارك',{back:true});
  h+='<div class="card"><div class="at" style="font-size:17px;line-height:2">﴿يَٰٓأَيُّهَا ٱلَّذِينَ ءَامَنُوا۟ ٱتَّقُوا۟ ٱللَّهَ وَلْتَنظُرْ نَفْسٌۭ مَّا قَدَّمَتْ لِغَدٍۢ ۖ وَٱتَّقُوا۟ ٱللَّهَ ۚ إِنَّ ٱللَّهَ خَبِيرٌۢ بِمَا تَعْمَلُونَ﴾</div>'+
     '<div class="note">سورة الحشر — الآية ١٨ · <a href="#/quran/59">اقرأ السورة</a></div>'+
     '<div class="note" style="opacity:.85">ده سجلّ بينك وبين نفسك، مش حكم على حد. لو فاتك يوم، كمّل من غير ما توقف.</div></div>';
  var done=muhScore(tk);
  h+='<div class="card"><div class="card-h"><span class="dot"></span>النهاردة — '+DOW(now.getDay())+' '+arNum(now.getDate())+'/'+arNum(now.getMonth()+1)+'</div>';
  h+='<div class="muhsep">الصلوات الخمس</div>'+muhPrayerRow(tk);
  h+='<div class="muhsep">الصيام</div><div class="muhrow">'+muhBtn(tk,'fast','صمت النهاردة',muhFast(tk))+'</div>';
  if(muhFastHint()) h+='<div class="tiny" style="margin-top:5px">'+muhFastHint()+'</div>';
  h+='<div class="muhsep">ورد الأذكار</div>'+muhWirdRow(tk);
  h+=muhBar(done);
  h+='<div class="note">'+arNum(done)+' من '+arNum(MUH_MAX)+' النهاردة'+(done>=MUH_MAX?' — يوم كامل ✓':'')+
     ' · <a href="#/adhkar/29">أذكار الصباح</a> · <a href="#/adhkar/30">أذكار المساء</a></div></div>';
  h+='<div class="card"><div class="card-h"><span class="dot"></span>السنن والنوافل</div>'+
     '<div class="note">سنن الرواتب مع كل فريضة، ومعاها الضحى وقيام الليل والوتر.</div>'+
     nawRows(tk)+
     '<div class="note" style="margin-top:8px">«من صلّى اثنتي عشرة ركعة في يوم وليلة بُني له بهن بيت في الجنة» — رواه مسلم</div>'+
     '<div class="muhstat"><span>نوافل النهاردة</span><b>'+arNum(nawCount(tk))+' / '+arNum(NAW_KEYS.length)+'</b></div></div>';
  var p30=0,f30=0,d30=0,full=0;
  for(i=29;i>=0;i--){
    d=new Date(now.getTime()); d.setDate(d.getDate()-i);
    k=trackDay(d); n=muhScore(k);
    p30+=trackDone(T[k]||{});
    if(M.fast[k]) f30++;
    if(M.dhikr[k] && (M.dhikr[k].am||M.dhikr[k].pm)) d30++;
    if(n>=MUH_MAX) full++;
    lv = n===0?0:(n<=2?1:(n<=4?2:(n<MUH_MAX?3:4)));
    cells+='<button class="muhcell lv'+lv+(k===tk?' today':'')+'" data-act="muhday" data-d="'+k+'" aria-label="'+k+' — '+n+' من 8">'+arNum(d.getDate())+'</button>';
  }
  h+='<div class="card"><div class="card-h"><span class="dot"></span>آخر ٣٠ يوم</div><div class="muhgrid">'+cells+'</div>'+
     '<div class="note">كل مربع يوم، وكل ما يغمق يبقى اليوم أكمل. اضغط على أي يوم تشوفه أو تعلّم فيه.</div></div>';
  h+='<div class="card"><div class="card-h"><span class="dot"></span>حساب آخر ٣٠ يوم</div>'+
     '<div class="muhstat"><span>الصلوات</span><b>'+arNum(p30)+' / '+arNum(150)+'</b></div>'+
     '<div class="muhstat"><span>أيام صيام</span><b>'+arNum(f30)+'</b></div>'+
     '<div class="muhstat"><span>أيام فيها ورد أذكار</span><b>'+arNum(d30)+'</b></div>'+
     '<div class="muhstat"><span>أيام كاملة '+arNum(MUH_MAX)+'/'+arNum(MUH_MAX)+'</span><b>'+arNum(full)+'</b></div></div>';
  var st=trackStreak(T);
  h+='<div class="card" style="text-align:center"><div class="card-h" style="justify-content:center"><span class="dot"></span>أيام كاملة متتابعة</div>'+
     '<div style="font-size:17px;font-weight:600;color:var(--emerald-ink);padding:2px 0 6px">'+(st?arNum(st)+' يوم':'لسه ما بدأتش')+'</div>'+
     '<div class="note">اليوم الكامل = الخمس صلوات</div>'+
     '<div class="muhstat" style="margin-top:6px"><span>أيام كاملة في النوافل متتابعة</span><b>'+(nawStreak()?arNum(nawStreak())+' يوم':'—')+'</b></div></div>';
  
  appEl.innerHTML=h;
}
function muhDaySheet(dstr){
  MUH_DAY=dstr;
  var d=new Date(dstr+'T12:00:00'), tk=trackDay(new Date()), n=muhScore(dstr);
  var isT=(dstr===tk);
  var h='<div class="sheet-in"><button class="sheet-x" data-act="closesheet">'+IC.close+'</button>'+
    '<div class="tiny muted">'+(isT?'النهاردة':DOW(d.getDay()))+' '+arNum(d.getDate())+'/'+arNum(d.getMonth()+1)+'</div>'+
    '<div class="at" style="font-size:18px">'+arNum(n)+' من '+arNum(MUH_MAX)+'</div>'+
    '<div class="muhsep">الصلوات الخمس</div>'+muhPrayerRow(dstr)+
    '<div class="muhsep">الصيام</div><div class="muhrow">'+muhBtn(dstr,'fast','صمت النهاردة',muhFast(dstr))+'</div>'+
    '<div class="muhsep">ورد الأذكار</div>'+muhWirdRow(dstr)+
    '<div class="muhsep">السنن والنوافل</div>'+nawRows(dstr)+
    '<button class="btn" data-act="closesheet" style="width:100%;margin-top:14px">تمام</button></div>';
  sheetEl.hidden=false; sheetEl.innerHTML=h;
}

/* ============================ خطة الحفظ ============================ */
/* خطة حفظ محفوظة على الجهاز: نطاق (من سورة/آية إلى سورة/آية) + كمية يومية.
   هدف النهاردة = آيات من غير المحفوظ بعدد الكمية اليومية، وبيخلص لما تكمّلها،
   وبعدها بيقولك خلصت ويسيبك تكمّل براحتك. كل يوم بيتسجل في P.log عشان التتابع. */
var HIFZ_PRESETS=[['جزء عمّ',78,114],['جزء تبارك',67,77],['جزء قد سمع',58,66],['جزء الذاريات',51,57]];
var HIFZ_SEL=null, HIFZ_EXTRA=0, HIFZ_CONFIRM=0, HIFZ_GOAL=0;
function hifzGet(){
  var v=store.get('deenna.hifz',null);
  if(!v || !v.s1 || !v.s2) return null;
  if(!v.done || typeof v.done!=='object') v.done={};
  if(!v.rep || typeof v.rep!=='object') v.rep={};
  if(!v.log || typeof v.log!=='object') v.log={};
  return v;
}
function hifzSet(o){ store.set('deenna.hifz',o); }
function hifzLog(P, day){
  P.log=P.log||{};
  var L=P.log[day];
  if(!L || typeof L!=='object'){ L={n:0,keys:[]}; P.log[day]=L; }
  if(!L.keys || !(L.keys instanceof Array)) L.keys=[];
  if(typeof L.n!=='number') L.n=L.keys.length;
  return L;
}
/* أيام متتابعة فيها حفظ، بتنتهي النهاردة أو إمبارح */
function hifzStreak(P){
  if(!P || !P.log) return 0;
  var d=new Date(), k=trackDay(d), n=0;
  if(!(P.log[k] && P.log[k].n)){ d.setDate(d.getDate()-1); k=trackDay(d); if(!(P.log[k] && P.log[k].n)) return 0; }
  while(P.log[k] && P.log[k].n){
    n++;
    if(n>4000) break;
    d.setDate(d.getDate()-1); k=trackDay(d);
  }
  return n;
}
/* آخر يوم فيه حفظ، وكام يوم عدّى عليه */
function hifzAgo(P){
  if(!P || !P.log) return null;
  var d=new Date(), k, i;
  for(i=0;i<400;i++){
    k=trackDay(d);
    if(P.log[k] && P.log[k].n) return i;
    d.setDate(d.getDate()-1);
  }
  return null;
}
function hifzList(P){
  return qmeta().then(function(Q){
    var out=[], s, a, n, from, to;
    for(s=P.s1;s<=P.s2;s++){
      n=Q.meta[s-1].count;
      from=(s===P.s1)?P.a1:1;
      to=(s===P.s2)?(P.a2||n):n;
      for(a=from;a<=to;a++) out.push({s:s,a:a});
    }
    return out;
  });
}
function hifzName(P){
  return qmeta().then(function(Q){
    var n1=Q.meta[P.s1-1].name, n2=Q.meta[P.s2-1].name;
    return (P.s1===P.s2)? ('سورة '+n1) : ('من '+n1+' إلى '+n2);
  });
}
function inHifz(P,x){
  if(x.s<P.s1 || x.s>P.s2) return false;
  if(x.s===P.s1 && x.a<P.a1) return false;
  if(x.s===P.s2 && P.a2 && x.a>P.a2) return false;
  return true;
}
/* صفحات المصحف المدني الحقيقية: [رقم الصفحة, سورة البداية, آية البداية, سورة النهاية, آية النهاية] */
function pgRange(PG, p){
  for(var i=0;i<PG.length;i++) if(PG[i][0]===p) return PG[i];
  return null;
}
function pgOf(PG, s, a){
  for(var i=0;i<PG.length;i++){
    var p=PG[i];
    if((s>p[1] || (s===p[1] && a>=p[2])) && (s<p[3] || (s===p[3] && a<=p[4]))) return p[0];
  }
  return null;
}
function ayahSeq(Q, s1, a1, s2, a2){
  var out=[], s, a, n;
  for(s=s1;s<=s2;s++){
    n=Q.meta[s-1].count;
    for(a=(s===s1?a1:1); a<=(s===s2?a2:n); a++) out.push({s:s,a:a});
  }
  return out;
}
function pgAyahs(PG, Q, p){
  var r=pgRange(PG,p); if(!r) return [];
  return ayahSeq(Q, r[1], r[2], r[3], r[4]);
}
function hifzSetup(P0){
  var P=HIFZ_SEL||P0||{s1:78,a1:1,s2:114,a2:0,per:5};
  var editing=!!hifzGet();
  var h=topbar('خطة الحفظ', editing?'عدّل الخطة':'اختار النطاق والكمية', {back:true});
  h+='<div class="card"><div class="card-h"><span class="dot"></span>تحفظ إيه؟</div><div class="chips wrap">';
  for(var i=0;i<HIFZ_PRESETS.length;i++){
    var on=(P.s1===HIFZ_PRESETS[i][1] && P.s2===HIFZ_PRESETS[i][2]);
    h+='<button class="chip'+(on?' on':'')+'" data-act="hfpre" data-i="'+i+'">'+esc(HIFZ_PRESETS[i][0])+'</button>';
  }
  h+='</div><div class="tiny" style="margin-top:10px">أو سورة واحدة:</div>';
  h+='<select id="hfs" style="width:100%;padding:11px;border-radius:12px;border:1px solid var(--line);background:var(--surface);color:var(--ink);font-family:inherit;font-size:15px;margin-top:6px">';
  h+='<option value="">— اختار سورة —</option>';
  qmeta().then(function(Q){
    var sel=document.getElementById('hfs'); if(!sel) return;
    for(var i=0;i<Q.meta.length;i++){
      sel.insertAdjacentHTML('beforeend','<option value="'+(i+1)+'"'+(P.s1===i+1&&P.s2===i+1?' selected':'')+'>'+esc(Q.meta[i].name)+'</option>');
    }
  });
  h+='</select></div>';
  h+='<div class="card"><div class="card-h"><span class="dot"></span>كام في اليوم؟</div><div class="chips wrap">';
  var pers=[3,5,10,15], unit=P.unit||'ayah';
  for(var j=0;j<pers.length;j++){
    h+='<button class="chip'+((unit==='ayah'&&P.per===pers[j])?' on':'')+'" data-act="hfper" data-n="'+pers[j]+'" data-u="ayah">'+arNum(pers[j])+' آيات</button>';
  }
  h+='<button class="chip'+((unit==='page'&&P.per===1)?' on':'')+'" data-act="hfper" data-n="1" data-u="page">صفحة</button>';
  h+='<button class="chip'+((unit==='page'&&P.per===2)?' on':'')+'" data-act="hfper" data-n="2" data-u="page">صفحتين</button>';
  h+='</div></div>';
  h+='<div class="card"><button class="btn wide" data-act="hfstart">'+(editing?'احفظ التعديل':'ابدأ الخطة')+'</button>'+
     '<div class="note" style="margin-top:10px">'+(editing
        ? 'اللي حفظته بيتحفظ زي ما هو، والتعديل بيغيّر النطاق أو الكمية بس.'
        : 'الخطة بتتحفظ على جهازك، وتقدر توقفها وتعدّلها في أي وقت.')+'</div>'+
     (editing? '<button class="btn ghost" data-act="hfreset" style="width:100%;margin-top:10px">'+(HIFZ_CONFIRM?'متأكد؟ امسح الخطة كلها':'امسح الخطة وابدأ من جديد')+'</button>'+
       (HIFZ_CONFIRM?'<div class="note" style="color:#b3261e">ده هيمسح كل اللي حفظته في الخطة.</div>':'') : '')+
     '</div>';
  
  appEl.innerHTML=h;
  var sel=document.getElementById('hfs');
  if(sel) sel.addEventListener('change',function(){
    var v=+sel.value; if(!v) return;
    qmeta().then(function(Q){
      var base=HIFZ_SEL||P;
      HIFZ_SEL={s1:v,a1:1,s2:v,a2:Q.meta[v-1].count,per:base.per||5,unit:base.unit||'ayah'};
      hifzSetup();
    });
  });
}
function viewHifz(){
  navBar('more');
  var P=hifzGet();
  if(!P) return hifzSetup();
  var isPage=(P.unit==='page');
  var planP = isPage ? data('pages').then(function(PG){ return PG; }) : Promise.resolve(null);
  Promise.all([hifzList(P), planP, qmeta()]).then(function(res){
    var all=res[0], PG=res[1], Q=res[2];
    return hifzName(P).then(function(nm){
      var done=P.done||{}, rem=[], i, day=trackDay(new Date());
      for(i=0;i<all.length;i++){ if(!done[all[i].s+':'+all[i].a]) rem.push(all[i]); }
      var per=P.per||5, perTxt, daysLeft=0, target=[], goalNow=0, today=[];
      if(isPage){
        perTxt=arNum(per)+' صفحة في اليوم';
        var endA=(P.a2||0)||Q.meta[P.s2-1].count;
        var lastP=pgOf(PG,P.s2,endA)||PG.length;
        var p0=null;
        if(rem.length){
          p0=pgOf(PG,rem[0].s,rem[0].a);
          var r0=p0?pgRange(PG,p0):null;
          if(r0 && !(rem[0].s===r0[1] && rem[0].a===r0[2])) p0=p0+1;
        }
        if(p0){
          for(var p=p0;p<=Math.min(lastP,p0+per-1);p++) target=target.concat(pgAyahs(PG,Q,p));
          target=target.filter(function(x){ return inHifz(P,x) && !done[x.s+':'+x.a]; });
          daysLeft=Math.max(0,lastP-p0+1);
        }
        goalNow=target.length;
      }else{
        perTxt=arNum(per)+' آيات في اليوم';
        daysLeft=rem.length?Math.ceil(rem.length/per):0;
        goalNow=Math.min(per, rem.length);
      }
      var L=P.log&&P.log[day];
      var doneToday=(L&&L.n)||0;
      var goal=(L&&L.goal)||goalNow;
      var left=Math.max(0, goal-doneToday);
      var extra=(HIFZ_EXTRA>0 && left===0 && rem.length>0);
      if(extra) left=goalNow;
      HIFZ_GOAL=goal;
      if(!left) today=[];
      else if(isPage) today=target;
      else today=rem.slice(0,left);
      var streak=hifzStreak(P), ago=hifzAgo(P);
      var h=topbar('خطة الحفظ',nm,{back:true});
      var pct=all.length?Math.round((all.length-rem.length)*100/all.length):0;
      h+='<div class="card"><div class="card-h"><span class="dot"></span>الخطة</div>'+
         '<div class="muhbar"><span style="width:'+pct+'%"></span></div>'+
         '<div class="note">حفظت '+arNum(all.length-rem.length)+' من '+arNum(all.length)+' آية · هدفك '+perTxt+'</div>'+
         '<div class="note">'+(rem.length? ('باقي '+arNum(daysLeft)+' يوم — تاريخ الختم بإذن الله'+hifzDate(daysLeft)) : 'خلصت الخطة كلها ✓')+'</div>'+
         (streak? '<div class="note">أيام متتابعة: '+arNum(streak)+' يوم</div>' : '')+
         (ago!==null && ago>1 ? '<div class="note">آخر حفظ كان قبل '+arNum(ago)+' يوم — كمّل من مكانك.</div>' : '')+
         '<button class="btn ghost" data-act="hfedit" style="margin-top:8px">تعديل الخطة</button></div>';
      if(!rem.length){
        h+='<div class="card" style="text-align:center"><div class="at" style="font-size:18px">خلصت الخطة كلها ✓</div><div class="note">ربنا يثبّت اللي حفظته.</div>'+
           '<button class="btn ghost" data-act="hfedit" style="margin-top:10px">ابدأ خطة جديدة</button></div>';
      }else if(!today.length){
        h+='<div class="card" style="text-align:center"><div class="at" style="font-size:18px">خلصت هدف النهاردة ✓</div>'+
           '<div class="note">حفظت '+arNum(doneToday)+' آية النهاردة. تقدر ترجع تاني بكره، أو تكمّل براحتك.</div>'+
           '<button class="btn ghost" data-act="hfextra" style="margin-top:10px">كمّل براحتك</button></div>';
      }else{
        h+='<div class="card"><div class="card-h"><span class="dot"></span>'+(extra?'زيادة عن هدف النهاردة':'هدف النهاردة')+'</div>'+
           '<div class="note">'+(extra? 'حفظت هدفك خلاص — دي آيات زيادة لو عايز.' : 'حفظت النهاردة '+arNum(doneToday)+' من '+arNum(goal)+' آية.')+'</div>'+
           '<div id="hft"><div class="loader"><div class="spin"></div><div>لحظة…</div></div></div></div>';
      }
      if(doneToday>0){
        h+='<div class="card" style="text-align:center"><button class="btn ghost" data-act="hfundo">تراجع عن آخر آية حفظتها النهاردة</button></div>';
      }
      
      appEl.innerHTML=h;
      if(!today.length) return;
      var need={}, surahs=[], k;
      for(i=0;i<today.length;i++){ if(!need[today[i].s]){ need[today[i].s]=1; surahs.push(today[i].s); } }
      Promise.all(surahs.map(function(s){ return surahText(s).then(function(a){ return {s:s,t:a}; }); })).then(function(res){
        var txt={}; for(i=0;i<res.length;i++) txt[res[i].s]=res[i].t;
        var box=document.getElementById('hft'); if(!box) return;
        var hh='';
        for(i=0;i<today.length;i++){
          var it=today[i], key=it.s+':'+it.a, rep=(P.rep&&P.rep[key])||0;
          hh+='<div class="hf" id="hf-'+it.s+'-'+it.a+'">'+
            '<div class="hfa" data-act="hfshow" data-k="'+key+'">'+esc((txt[it.s]||[])[it.a-1]||'')+' <span class="an">'+arNum(it.a)+'</span></div>'+
            '<div class="hfb">'+
              '<button class="btn ghost" data-act="hfdone" data-k="'+key+'">حفظتها ✓</button>'+
              '<button class="btn ghost" data-act="hfrep" data-k="'+key+'"><span id="hfr-'+it.s+'-'+it.a+'">كرر '+arNum(rep)+'/'+arNum(5)+'</span></button>'+
              '<button class="btn ghost" data-act="hfhide" data-k="'+key+'">سمّعني</button>'+
            '</div>'+
            '<div class="hfx">'+(AYAH_AUDIO[reciter().id]
              ? '<button class="hfplay" data-act="hfplay" data-s="'+it.s+'" data-a="'+it.a+'">▶ اسمع الآية</button>'
              : '<button class="hfplay" data-act="hfsurah" data-s="'+it.s+'">▶ اسمع السورة</button>')+
            '</div></div>';
        }
        box.innerHTML=hh;
      }).catch(function(){ var b=document.getElementById('hft'); if(b) b.innerHTML='<div class="empty">مش قادر أحمّل الآيات دلوقتي.</div>'; });
    });
  }).catch(function(){ fail(); });
}
function hifzDate(daysLeft){
  var d=new Date(Date.now()+Math.max(0,daysLeft-1)*86400000);
  var months=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
  return ' '+arNum(d.getDate())+' '+months[d.getMonth()];
}
function hifzDone(k){
  var P=hifzGet(); if(!P) return;
  if(P.done[k]) return;
  var day=trackDay(new Date());
  P.done[k]=1;
  delete P.rep[k];
  var L=hifzLog(P,day);
  L.keys.push(k);
  L.n=L.keys.length;
  if(!L.goal) L.goal=HIFZ_GOAL||0;
  hifzSet(P);
  haptic(14);
  if(L.goal && L.n===L.goal) toast('خلصت هدف النهاردة ✓');
  viewHifz();
}
function hifzUndo(){
  var P=hifzGet(); if(!P) return;
  var day=trackDay(new Date()), L=hifzLog(P,day);
  if(!L.keys.length){ toast('مفيش حاجة تتراجع النهاردة'); return; }
  var k=L.keys.pop();
  delete P.done[k];
  L.n=L.keys.length;
  hifzSet(P);
  haptic(12);
  HIFZ_EXTRA=0;
  toast('رجّعنا آية '+arNum(+(k.split(':')[1]||0)));
  viewHifz();
}
function hifzClear(){
  hifzSet(null);
  HIFZ_SEL=null; HIFZ_EXTRA=0; HIFZ_CONFIRM=0;
  toast('مسحنا الخطة');
  viewHifz();
}
function hifzRep(k){
  var P=hifzGet(); if(!P) return;
  var n=(P.rep[k]||0);
  if(n>=5){ toast('كفاية ٥ مرات ✓'); return; }
  P.rep[k]=n+1; hifzSet(P); haptic(10);
  var el=document.getElementById('hfr-'+k.replace(':','-'));
  if(el) el.textContent='كرر '+arNum(n+1)+'/'+arNum(5);
  if(n+1>=5) toast('تمّ التكرار ٥ مرات ✓');
}

/* ============================ عاداتي ============================ */
/* عادات يومية بسيطة: كل عادة ليها سجل يومي وسلسلة أيام، وبتتحفظ على الجهاز. */
var HAB_SEED=[['quran_wird','ورد قرآن'],['adhkar_d','أذكار الصباح والمساء'],['sport','رياضة'],['sleep','نوم مبكر']];
function habAll(){
  var v=store.get('deenna.habits',null);
  if(!v || typeof v!=='object' || !(v.list instanceof Array) || !v.seeded){
    v={seeded:1, list:HAB_SEED.map(function(x){ return {id:x[0], name:x[1]}; }), log:{}};
    store.set('deenna.habits',v);
  }
  if(!v.log || typeof v.log!=='object') v.log={};
  return v;
}
function habSave(o){ store.set('deenna.habits',o); }
function habDone(d,id){ var H=habAll(); return !!(H.log[d] && H.log[d][id]); }
function habStreak(id){
  var n=0, d=new Date();
  if(!habDone(trackDay(d),id)) d.setDate(d.getDate()-1);
  while(habDone(trackDay(d),id)){ n++; d.setDate(d.getDate()-1); if(n>400) break; }
  return n;
}
function habToggle(d,id){
  var H=habAll(); if(!H.log[d]) H.log[d]={};
  if(H.log[d][id]) delete H.log[d][id]; else H.log[d][id]=1;
  habSave(H); haptic(12); viewHabits();
}
function habAdd(name){
  name=(name||'').trim(); if(!name){ toast('اكتب اسم العادة'); return; }
  var H=habAll();
  if(H.list.length>=20){ toast('الحد الأقصى ٢٠ عادة'); return; }
  H.list.push({id:'h'+Date.now().toString(36), name:name.slice(0,40)});
  habSave(H); viewHabits(); toast('اتضافت ✓');
}
function habDel(id){
  var H=habAll();
  H.list=H.list.filter(function(x){ return x.id!==id; });
  habSave(H); viewHabits(); toast('اتشالت');
}
function viewHabits(){
  navBar('more');
  var H=habAll(), now=new Date(), tk=trackDay(now), i, done=0;
  var h=topbar('عاداتي','عادات صغيرة كل يوم');
  h+='<div class="card"><div class="card-h"><span class="dot"></span>النهاردة — '+DOW(now.getDay())+' '+arNum(now.getDate())+'/'+arNum(now.getMonth()+1)+'</div>';
  if(!H.list.length){
    h+='<div class="empty">لسه مفيش عادات. ضيف عادة من تحت.</div>';
  }else{
    for(i=0;i<H.list.length;i++){
      var it=H.list[i], on=habDone(tk,it.id), st=habStreak(it.id);
      if(on) done++;
      h+='<div class="habwrap"><button class="nawrow'+(on?' on':'')+'" data-act="hab" data-d="'+tk+'" data-k="'+it.id+'" aria-pressed="'+(on?'true':'false')+'">'+
         '<span class="nawchk">'+(on?'✓':'')+'</span>'+
         '<span class="nawtxt"><span class="nawt">'+esc(it.name)+'</span><span class="naws">'+(st? (arNum(st)+' يوم متتابع') : 'لسه ما بدأتش')+'</span></span></button>'+
         '<button class="habdel" data-act="habdel" data-k="'+it.id+'" aria-label="امسح العادة">✕</button></div>';
    }
    h+='<div class="muhstat" style="margin-top:8px"><span>عادات النهاردة</span><b>'+arNum(done)+' / '+arNum(H.list.length)+'</b></div>';
  }
  h+='</div>';
  h+='<div class="card"><div class="card-h"><span class="dot"></span>إضافة عادة</div>'+
     '<div class="habadd"><input id="habNew" type="text" maxlength="40" placeholder="اسم العادة" aria-label="اسم العادة">'+
     '<button class="btn" data-act="habadd">أضف</button></div>'+
     '<div class="note">كل عادة ليها سجل يومي وسلسلة أيام، وكله محفوظ على جهازك.</div></div>';
  
  appEl.innerHTML=h;
  var inp=document.getElementById('habNew');
  if(inp) inp.addEventListener('keydown',function(e){ if(e.key==='Enter') habAdd(inp.value); });
}

/* ============================ إحصائياتي ============================ */
/* صفحة واحدة بتجمع كل حاجة التطبيق بيتابعها، وكلها من المحفوظ على الجهاز. */
function viewStats(){
  navBar('more');
  var now=new Date(), T=trackAll(), M=muhAll(), i, d, k, p30=0, f30=0, a30=0;
  for(i=29;i>=0;i--){
    d=new Date(now.getTime()); d.setDate(d.getDate()-i); k=trackDay(d);
    p30+=trackDone(T[k]||{});
    if(M.fast[k]) f30++;
    if(M.dhikr[k] && (M.dhikr[k].am||M.dhikr[k].pm)) a30++;
  }
  var taps=0, dk, kk;
  for(dk in (P.dhikr||{})){ for(kk in P.dhikr[dk]) taps+=(P.dhikr[dk][kk]||0); }
  var H=hifzGet(), hDone=H?Object.keys(H.done||{}).length:0;
  var qb=0, qk, qr;
  for(qk in (P.quiz||{})){ qr=P.quiz[qk]; if(qr && qr.best>qb) qb=qr.best; }
  var cDone=Object.keys(courseDone()).length;
  var sd=silDone(), sN=0, t, v;
  for(t in sd){ for(v in sd[t]){ sN++; } }
  var st=trackStreak(T);
  var h=topbar('إحصائياتي','كل حاجة بتتابعها في مكان واحد');
  h+='<div class="card"><div class="card-h"><span class="dot"></span>الصلاة</div>'+
     '<div class="muhstat"><span>صلوات آخر ٣٠ يوم</span><b>'+arNum(p30)+' / '+arNum(150)+'</b></div>'+
     '<div class="muhstat"><span>أيام كاملة متتابعة</span><b>'+(st?arNum(st)+' يوم':'—')+'</b></div>'+
     '<a class="btn ghost wide" href="#/muhasaba" style="margin-top:8px">افتح محاسبة النفس</a></div>';
  h+='<div class="card"><div class="card-h"><span class="dot"></span>الصيام والأذكار</div>'+
     '<div class="muhstat"><span>أيام صيام (٣٠ يوم)</span><b>'+arNum(f30)+'</b></div>'+
     '<div class="muhstat"><span>أيام فيها ورد أذكار</span><b>'+arNum(a30)+'</b></div>'+
     '<div class="muhstat"><span>إجمالي الأذكار اللي عدّيتها</span><b>'+arNum(taps)+'</b></div></div>';
  h+='<div class="card"><div class="card-h"><span class="dot"></span>القرآن</div>'+
     '<div class="muhstat"><span>آيات حفظتها في الخطة</span><b>'+arNum(hDone)+'</b></div>'+
     (H&&hifzStreak(H)? '<div class="muhstat"><span>أيام متتابعة في الحفظ</span><b>'+arNum(hifzStreak(H))+' يوم</b></div>' : '')+
     '<div class="muhstat"><span>آخر قراءة</span><b id="stLR">—</b></div>'+
     '<a class="btn ghost wide" href="#/hifz" style="margin-top:8px">خطة الحفظ</a></div>';
  h+='<div class="card"><div class="card-h"><span class="dot"></span>الدروس والمسابقات</div>'+
     '<div class="muhstat"><span>دروس المسار</span><b>'+arNum(cDone)+'</b></div>'+
     '<div class="muhstat"><span>دروس السلاسل</span><b>'+arNum(sN)+'</b></div>'+
     '<div class="muhstat"><span>أفضل نتيجة في المسابقات</span><b>'+(qb?arNum(qb):'—')+'</b></div></div>';
  h+='<div class="note">كل الأرقام دي من المحفوظ على جهازك، ومفيش أي حاجة بتطلع بره الجهاز.</div>';
  
  appEl.innerHTML=h;
  var lr=document.getElementById('stLR');
  if(lr){
    if(P.lastRead && P.lastRead.s){
      qmeta().then(function(Q){
        var nm=(Q.meta[P.lastRead.s-1]||{}).name||'';
        lr.textContent='سورة '+nm+' — آية '+arNum(P.lastRead.a||1);
      }).catch(function(){ lr.textContent='سورة رقم '+arNum(P.lastRead.s); });
    } else lr.textContent='—';
  }
}

/* ============================ خطة رمضان ============================ */
/* ١ رمضان ١٤٤٨ = الاثنين ٨ فبراير ٢٠٢٧ (حساب فلكي: تحرّي الهلال مساء الأحد ٧ فبراير).
   البداية الرسمية بتعلنها دار الإفتاء بعد الرؤية، فممكن تفرق يوم. */
var RAM_START='2027-02-08', RAM_DAYS=30;
var RAM_MONTHS=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
function ramStore(){
  var v=store.get('deenna.ramadan',{});
  if(!v||typeof v!=='object') v={};
  if(!v.done||typeof v.done!=='object') v.done={};
  if(!v.mode) v.mode='none';
  if(!v.per) v.per={pages:20,ayahs:20};
  return v;
}
function ramSave(o){ store.set('deenna.ramadan',o); }
function ramDay(iso){
  var p=String(iso).split('-');
  return new Date(+p[0], +p[1]-1, +p[2]);
}
function ramInfo(){
  var today=trackDay(new Date()), s=ramDay(RAM_START);
  var e=new Date(s.getTime()); e.setDate(e.getDate()+RAM_DAYS-1);
  var endKey=trackDay(e);
  if(today<RAM_START) return {phase:'before', days:Math.round((s-ramDay(today))/86400000)};
  if(today<=endKey) return {phase:'in', day:Math.round((ramDay(today)-s)/86400000)+1};
  return {phase:'after'};
}
function ramDateTxt(){
  var d=ramDay(RAM_START);
  return arNum(d.getDate())+' '+RAM_MONTHS[d.getMonth()]+' '+arNum(d.getFullYear());
}
function ramPerBox(D){
  var unit=(D.mode==='pages')?'صفحة':'آية';
  var total=(D.mode==='pages')?604:6236;
  var per=(D.per&&D.per[D.mode])||20;
  var days=Math.ceil(total/per);
  return '<div class="row" style="margin-top:6px"><span><span class="t">'+esc(unit)+' كل يوم</span><br><span class="s">'+arNum(per)+' '+esc(unit)+' — تخلص في حوالي '+arNum(days)+' يوم</span></span>'+
    '<span style="margin-inline-start:auto;display:flex;gap:6px">'+
    '<button class="iconbtn" data-act="ramper" data-d="1">+</button>'+
    '<button class="iconbtn" data-act="ramper" data-d="-1">−</button></span></div>';
}
function viewRamadan(){
  navBar('more');
  var R=ramInfo(), D=ramStore(), h=topbar('خطة رمضان','١ رمضان ١٤٤٨ — '+ramDateTxt(),{back:true});
  if(R.phase==='before'){
    h+='<div class="card" style="text-align:center"><div class="card-h" style="justify-content:center"><span class="dot"></span>العد التنازلي</div>'+
       '<div style="font-size:30px;font-weight:700;color:var(--emerald-ink);line-height:1.3">'+arNum(R.days)+'</div>'+
       '<div class="note" style="margin-top:2px">يوم على رمضان</div>'+
       '<div class="tiny" style="margin-top:8px">يبدأ بإذن الله '+ramDateTxt()+' — البداية الرسمية بتتعلن برؤية الهلال، فممكن تفرق يوم.</div></div>';
    h+='<div class="card"><div class="card-h"><span class="dot"></span>هدفك في رمضان</div>'+
       '<div class="tiny" style="margin-bottom:8px">مفيش هدف مفروض عليك — اختار اللي يناسبك، ولو مفيش اختيار يبقى مفيش خطة.</div>'+
       '<div class="chips wrap">'+
       '<button class="chip'+(D.mode==='none'?' on':'')+'" data-act="rammode" data-m="none">بدون خطة</button>'+
       '<button class="chip'+(D.mode==='khatm'?' on':'')+'" data-act="rammode" data-m="khatm">ختم — جزء كل يوم</button>'+
       '<button class="chip'+(D.mode==='pages'?' on':'')+'" data-act="rammode" data-m="pages">صفحات في اليوم</button>'+
       '<button class="chip'+(D.mode==='ayahs'?' on':'')+'" data-act="rammode" data-m="ayahs">آيات في اليوم</button>'+
       '<button class="chip'+(D.mode==='hifz'?' on':'')+'" data-act="rammode" data-m="hifz">حفظ جزء أو سورة</button>'+
       '</div>'+
       (D.mode==='none' ? '<div class="note">مفيش خطة محددة، ومفيش حاجة محسوبة عليك. اختار من فوق وقت ما تحب.</div>' : '')+
       (D.mode==='khatm' ? '<div class="note">جزء كل يوم — ٣٠ جزء على ٣٠ يوم، والعدّاد بيوريك وصلت فين.</div>' : '')+
       ((D.mode==='pages'||D.mode==='ayahs') ? ramPerBox(D) : '')+
       (D.mode==='hifz' ? '<div class="note">بنستخدم خطة الحفظ اللي عملتها: بنقسم اللي فاضل على أيام رمضان.</div><a class="btn ghost wide" href="#/hifz" style="margin-top:8px">افتح خطة الحفظ</a>' : '')+
       '</div>';
    h+='<div class="card"><div class="note">الخطة بتفتح أول يوم رمضان، ومش هتلاقيها في الرئيسية قبل كده.</div></div>';
  }else if(R.phase==='in'){
    h+='<div class="card"><div class="card-h"><span class="dot"></span>يوم '+arNum(R.day)+' من رمضان</div>'+
       '<div class="muhbar"><span style="width:'+Math.round(R.day/RAM_DAYS*100)+'%"></span></div>'+
       '<div class="note">فاضل '+arNum(RAM_DAYS-R.day+1)+' يوم في الشهر</div></div>';
    if(D.mode==='khatm'){
      var done=Object.keys(D.done).length, isDone=!!D.done[R.day];
      h+='<div class="card"><div class="card-h"><span class="dot"></span>جزء النهاردة</div>'+
         '<div class="muhstat"><span>الجزء</span><b>'+arNum(R.day)+' من '+arNum(RAM_DAYS)+'</b></div>'+
         '<div class="muhstat"><span>اللي خلصته</span><b>'+arNum(done)+' / '+arNum(RAM_DAYS)+'</b></div>'+
         '<button class="btn '+(isDone?'':'ghost')+' wide" data-act="ramdone" style="margin-top:10px">'+(isDone?'✓ خلصت جزء النهاردة':'علّم إنك خلصت الجزء')+'</button>'+
         '<div class="note">لو فاتك يوم، تقدر تعلّمه بعد كده من الشهر — العدد الكلي هو اللي بيفرق.</div></div>';
    }else{
      hifzList(hifzGet()||{s1:78,a1:1,s2:114,a2:0,per:5}).then(function(all){
        var HG=hifzGet(), dn=HG?HG.done:{}, rem=0, i;
        for(i=0;i<all.length;i++){ if(!dn[all[i].s+':'+all[i].a]) rem++; }
        var left=Math.max(1,RAM_DAYS-R.day+1), per=Math.ceil(rem/left);
        var box=document.getElementById('ramhifz');
        if(box) box.innerHTML='<div class="muhstat"><span>فاضل من خطتك</span><b>'+arNum(rem)+' آية</b></div>'+
          '<div class="muhstat"><span>هدفك اليومي لحد آخر الشهر</span><b>'+arNum(per)+' آية</b></div>'+
          '<a class="btn wide" href="#/hifz" style="margin-top:10px">افتح خطة الحفظ</a>';
      }).catch(function(){});
      h+='<div class="card"><div class="card-h"><span class="dot"></span>حفظك في رمضان</div><div id="ramhifz"><div class="loader"><div class="spin"></div><div>لحظة…</div></div></div></div>';
    }
  }else{
    h+='<div class="card" style="text-align:center"><div class="at" style="font-size:18px">رمضان '+arNum(1448)+' خلص</div>'+
       '<div class="note">تقبّل الله. تقدر تفتح خطة الحفظ وتكمل عليها.</div>'+
       '<a class="btn ghost wide" href="#/hifz" style="margin-top:10px">خطة الحفظ</a></div>';
  }
  h+='<div class="note">الخطة محفوظة على جهازك.</div>';
  appEl.innerHTML=h;
}

/* ============================ وردي ============================ */
/* مدخل واحد لكل الجديد: خطة الحفظ، خطة رمضان، الورد اليومي، الإحصائيات. */
function viewWirdToday(){
  navBar('more');
  loader('بجلب الورد…');
  data('wird').then(function(list){
    var tk=todayKey();
    if(P.wirdDate!==tk){ P.wirdDate=tk; P.wirdDay={}; saveP(); }
    var day=P.wirdDay||{};
    var h=topbar('الورد اليومي','',{back:true});
    var i,done=0,total=list.length;
    for(i=0;i<list.length;i++){ if((day[list[i].k]||0)>=list[i].n) done++; }
    var pct=total?Math.round(done*100/total):0;
    h+='<div class="card"><div class="row"><span><span class="t">'+arNum(done)+' / '+arNum(total)+' النهاردة</span>'+
       '<br><span class="s">'+DOW(new Date().getDay())+' '+arNum(new Date().getDate())+'/'+arNum(new Date().getMonth()+1)+'</span></span>'+
       '<span style="margin-inline-start:auto;font-family:var(--font-num);font-weight:700;color:var(--gold-ink)">'+arNum(pct)+'%</span></div>'+
       '<div style="height:8px;border-radius:99px;background:rgba(18,63,53,.10);overflow:hidden;margin-top:8px">'+
       '<div style="height:100%;width:'+pct+'%;background:var(--emerald);border-radius:99px"></div></div></div>';
    for(i=0;i<list.length;i++){
      var it=list[i], v=day[it.k]||0, full=v>=it.n;
      h+='<div class="dh'+(full?' done':'')+'" data-k="'+it.k+'">'+
         '<div class="txt" style="font-family:var(--font-ui);font-size:var(--fs-17);line-height:1.6">'+esc(it.t)+'</div>'+
         '<div class="ft"><span class="pill">'+esc(it.g)+'</span>'+
         '<span class="cnt">'+arNum(v)+' / '+arNum(it.n)+'</span>'+
         '<button class="dhring'+(full?' on':'')+'" type="button" data-act="wirdtap" data-k="'+it.k+'" data-n="'+it.n+'" aria-label="عدّ">'+
           '<span class="n">'+(full?'✓':arNum(v))+'</span></button></div></div>';
    }
    h+='<div class="note">الورد بيتصفّر كل يوم لوحده. اضغط الدايرة تحت كل بند عشان تعدّه.</div>';
    appEl.innerHTML=h;
  }).catch(fail);
}
/* ===== الأوراد الخمسة: قرآن · ذكر · صلاة على النبي · استغفار · دعاء ===== */
var KH_DEF = { quran:1, dhikr:100, salat:100, istighfar:100, dua:1 };
var KH_META = [
  { k:'quran',     t:'ورد القرآن',        u:'صفحة', ic:'quran',  pre:[1,2,3,5,10] },
  { k:'dhikr',     t:'ورد الذكر',          u:'مرة',  ic:'adhkar', pre:[33,100,300,1000] },
  { k:'salat',     t:'الصلاة على النبي',   u:'مرة',  ic:'sun',    pre:[10,100,300,1000] },
  { k:'istighfar', t:'الاستغفار',          u:'مرة',  ic:'beads',  pre:[33,100,300,1000] },
  { k:'dua',       t:'ورد الدعاء',         u:'دعوة', ic:'dua',    pre:[1,3,5,10] }
];
/* ورد القرآن: الحساب الداخلي بالصفحات دائمًا (604 صفحة ÷ 30 جزءًا ≈ 20 صفحة للجزء، وربع الجزء ≈ 5 صفحات) */
var KH_QUNITS={page:{t:'صفحات',one:'صفحة',pages:1,pre:[1,2,3,5,10]},rub:{t:'أرباع',one:'ربع',pages:5,pre:[1,2,3,4]},juz:{t:'أجزاء',one:'جزء',pages:20,pre:[1,2,3,5]}};
function khQUnit(k){ return (k&&KH_QUNITS[k.qu])?k.qu:'page'; }
function khQName(n,unit){
  if(unit==='rub') return n===1?'ربع':(n===2?'ربعين':arNum(n)+' أرباع');
  if(unit==='juz') return n===1?'جزء':(n===2?'جزئين':arNum(n)+' أجزاء');
  return arNum(n)+' صفحة';
}
function khQFmt(pages,unit){
  if(unit==='page') return arNum(pages)+' صفحة';
  var per=KH_QUNITS[unit].pages, n=pages/per;
  var label=(n===Math.floor(n))?khQName(n,unit):(arNum(Math.round(n*10)/10)+' '+KH_QUNITS[unit].one);
  return label+' ('+arNum(pages)+' صفحة)';
}
function khState(){
  var tk=todayKey(), k=P.khamsa;
  if(!k || typeof k!=='object'){ k={d:tk,t:{},c:{}}; }
  if(!k.t) k.t={}; if(!k.c) k.c={};
  var i, m;
  for(i=0;i<KH_META.length;i++){
    m=KH_META[i];
    if(!(m.k in k.t)) k.t[m.k]=KH_DEF[m.k];
    if(!(m.k in k.c)) k.c[m.k]=0;
  }
  if(k.d!==tk){ k.d=tk; for(i=0;i<KH_META.length;i++) k.c[KH_META[i].k]=0; }
  if(!KH_QUNITS[k.qu]) k.qu='page';
  P.khamsa=k;
  return k;
}
function khSave(){ saveP(); }
function viewKhamsa(){
  navBar('more');
  var k=khState(), i, m, done=0, tot=0;
  for(i=0;i<KH_META.length;i++){
    m=KH_META[i];
    if(k.c[m.k]>=k.t[m.k]) done++;
    tot+=Math.min(1,k.c[m.k]/Math.max(1,k.t[m.k]));
  }
  var pct=Math.round(tot/KH_META.length*100);
  var h=topbar('الأوراد الخمسة','كل ورد بهدفه — وبيتصفّر كل يوم',{back:true});
  h+='<div class="card"><div class="row"><span><span class="t">خلصت '+arNum(done)+' من '+arNum(KH_META.length)+' النهاردة</span>'+
     '<br><span class="s">'+DOW(new Date().getDay())+' '+arNum(new Date().getDate())+'/'+arNum(new Date().getMonth()+1)+'</span></span>'+
     '<span style="margin-inline-start:auto;font-family:var(--font-num);font-weight:700;color:var(--gold-ink)" dir="ltr">'+pct+'%</span></div>'+
     '<div style="height:8px;border-radius:99px;background:rgba(18,63,53,.10);overflow:hidden;margin-top:8px">'+
     '<div style="height:100%;width:'+pct+'%;background:var(--emerald);border-radius:99px"></div></div></div>';
  for(i=0;i<KH_META.length;i++){
    m=KH_META[i];
    var cur=k.c[m.k], tg=Math.max(1,k.t[m.k]), full=cur>=tg, p=Math.min(100,Math.round(cur/tg*100));
    h+='<div class="card" style="margin-bottom:10px">'+
       '<div class="row" style="border-bottom:0;padding-bottom:4px">'+
         '<span class="ic">'+(IC[m.ic]||'')+'</span>'+
         '<span style="flex:1;min-width:0"><span class="t">'+esc(m.t)+'</span>'+
         '<span class="s">الهدف: '+(m.k==='quran'?khQFmt(tg,khQUnit(k)):arNum(tg)+' '+esc(m.u))+(full?' — خلص ✓':'')+'</span></span>'+
         '<span style="font-family:var(--font-num);font-weight:700;color:'+(full?'var(--emerald-ink)':'var(--gold-ink)')+'" dir="ltr">'+pctOf(cur,tg)+'%</span></div>'+
       '<div style="height:7px;border-radius:99px;background:rgba(18,63,53,.10);overflow:hidden;margin:4px 2px 10px">'+
         '<div style="height:100%;width:'+p+'%;background:'+(full?'var(--emerald)':'linear-gradient(90deg,var(--gold),#EBD3A3)')+';border-radius:99px"></div></div>'+
       (m.k==='quran'?('<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:10px"><span class="tiny muted">الوحدة:</span>'+
         ['page','rub','juz'].map(function(u){return '<button class="btn '+(khQUnit(k)===u?'':'ghost')+'" style="padding:4px 14px;font-size:var(--fs-12)" data-act="khqunit" data-v="'+u+'">'+KH_QUNITS[u].t+'</button>';}).join('')+'</div>'):'')+
       '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">'+
         (m.k==='quran'&&khQUnit(k)!=='page'?'<button class="btn" data-act="khadd" data-k="quran" data-v="'+KH_QUNITS[khQUnit(k)].pages+'" style="flex:1">+ '+KH_QUNITS[khQUnit(k)].one+'</button>':'')+
         '<button class="btn '+(m.k==='quran'&&khQUnit(k)!=='page'?'ghost':'')+'" data-act="khadd" data-k="'+m.k+'" data-v="1" style="flex:1">+ '+arNum(1)+' '+esc(m.u)+'</button>'+
         (m.k==='quran'?'':'<button class="btn ghost" data-act="khadd" data-k="'+m.k+'" data-v="10">+ '+arNum(10)+'</button>')+
         '<button class="btn ghost" data-act="khundo" data-k="'+m.k+'">تراجع</button>'+
       '</div>'+
       '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:10px">'+
         '<span class="tiny muted" style="margin-inline-end:2px">غيّر الهدف:</span>';
    if(m.k==='quran'){
      var qu=KH_QUNITS[khQUnit(k)];
      for(var j=0;j<qu.pre.length;j++){
        var qv=qu.pre[j]*qu.pages;
        h+='<button class="btn '+(qv===k.t.quran?'':'ghost')+'" style="padding:4px 12px;font-size:var(--fs-12)" data-act="khtarget" data-k="quran" data-v="'+qv+'">'+khQName(qu.pre[j],khQUnit(k))+'</button>';
      }
    } else {
      for(var j=0;j<m.pre.length;j++){
        var v=m.pre[j];
        h+='<button class="btn '+(v===k.t[m.k]?'':'ghost')+'" style="padding:4px 12px;font-size:var(--fs-12)" data-act="khtarget" data-k="'+m.k+'" data-v="'+v+'">'+arNum(v)+'</button>';
      }
    }
    h+='</div>'+
       '<div class="tiny" style="margin-top:8px;color:var(--ink-3)">عدّيت '+(m.k==='quran'?(khQFmt(cur,khQUnit(k))+' من '+khQFmt(tg,khQUnit(k))):arNum(cur)+' من '+arNum(tg)+' '+esc(m.u))+'</div>'+
       '</div>';
  }
  h+='<div class="note">كل ورد بيتصفّر لوحده مع بداية يوم جديد، والهدف بتاعك محفوظ على جهازك. لو خلصت ورد بتقدر تزوّد فوق الهدف — النسبة بتقف عند ١٠٠٪. الربع ربع جزء ≈ ٥ صفحات والجزء ≈ ٢٠ صفحة من مصحف ٦٠٤ صفحة.</div>';
  h+='<div class="readerbar"><a class="btn ghost" href="#/wird/today">الورد اليومي</a><a class="btn ghost" href="#/hifz">خطة الحفظ</a></div>';
  appEl.innerHTML=h;
  window.scrollTo(0,0);
}
function pctOf(a,b){ b=Math.max(1,b); return Math.min(100,Math.round(a/b*100)); }
function viewWird(){
  navBar('more');
  var rows=[
    ['#/wird/today','beads','الورد اليومي','سبع حاجات كل يوم وعدّاد لكل واحدة'],
    ['#/wird/khamsa','quran','الأوراد الخمسة','قرآن وذكر وصلاة على النبي واستغفار ودعاء — بهدف لكل واحد'],
    ['#/hifz/tree','book2','شجرة الحفظ','كل جزء وسورة بيتلوّن لما تخلصه'],
    ['#/hifz/test','quiz','اختبر حفظك','أسئلة «كمّل الآية» من اللي حفظته'],
    ['#/hifz','quran','خطة الحفظ','هدف يومي وتاريخ ختم'],
    ['#/ramadan','prayer','خطة رمضان','ختم القرآن أو حفظ جزء'],
    ['#/stats','book2','إحصائياتي','قرآنك وأذكارك وصلواتك في مكان واحد']
  ];
  var h=topbar('وردي','خططك ووردك اليومي في مكان واحد'), i;
  h+='<div class="card">';
  for(i=0;i<rows.length;i++){
    h+='<a class="row" href="'+rows[i][0]+'"><span class="ic">'+IC[rows[i][1]]+'</span>'+
       '<span><span class="t">'+rows[i][2]+'</span><span class="s">'+rows[i][3]+'</span></span><span class="chev">‹</span></a>';
  }
  h+='</div>';
  h+='<div class="note">كل اللي تحت هنا محفوظ على جهازك، وبيتفتح من مكان واحد بدل ما الأقسام تتكرر.</div>';
  
  appEl.innerHTML=h;
}

/* ============================ شجرة الحفظ ============================ */
function hifzTreeData(){
  var P=hifzGet();
  if(!P) return Promise.resolve(null);
  return Promise.all([qmeta(), mushafMeta()]).then(function(res){
    var Q=res[0], M=res[1], done=P.done||{}, juzs={}, i, s, a, f, t, jz, cur, cj, pts, k;
    function addSeg(j,s2,f2,t2){
      if(t2<f2) return;
      var o=juzs[j]||(juzs[j]={j:j,tot:0,mem:0,segs:[]}), mem=0, aa;
      for(aa=f2;aa<=t2;aa++){ if(done[s2+':'+aa]) mem++; }
      o.tot+=(t2-f2+1); o.mem+=mem;
      o.segs.push({s:s2,f:f2,t:t2,mem:mem,tot:t2-f2+1});
    }
    for(s=P.s1;s<=P.s2;s++){
      f=(s===P.s1?P.a1:1);
      t=(s===P.s2?P.a2:Q.meta[s-1].count);
      if(t<f) continue;
      jz=juzOfVerse(s,f).juz;
      pts=[];
      for(i=0;i<M.juz.length;i++){ var J=M.juz[i]; if(J[0]===s && J[1]>=f && J[1]<=t && J[2]!==jz) pts.push(J); }
      pts.sort(function(x,y){ return x[1]-y[1]; });
      cur=f; cj=jz;
      for(k=0;k<pts.length;k++){ addSeg(cj,s,cur,pts[k][1]-1); cur=pts[k][1]; cj=pts[k][2]; }
      addSeg(cj,s,cur,t);
    }
    var next=null, tot=0, mem=0, fullS=0, jl=[], okAll;
    for(i=1;i<=30;i++){ if(juzs[i]){ jl.push(juzs[i]); tot+=juzs[i].tot; mem+=juzs[i].mem; } }
    for(s=P.s1;s<=P.s2;s++){
      f=(s===P.s1?P.a1:1); t=(s===P.s2?P.a2:Q.meta[s-1].count);
      okAll=true;
      for(a=f;a<=t;a++){
        if(!done[s+':'+a]){ okAll=false; if(!next) next={s:s,a:a}; }
      }
      if(okAll && t>=f) fullS++;
    }
    return {P:P,Q:Q,M:M,jl:jl,tot:tot,mem:mem,fullS:fullS,next:next};
  });
}
function viewHifzTree(){
  navBar('more');
  var h=topbar('شجرة الحفظ','كل جزء وسورة بيتلوّن لما تخلصه',{back:true});
  appEl.innerHTML=h+'<div id="treewrap"><div class="note">بنقرأ خطة الحفظ…</div></div>';
  hifzTreeData().then(function(D){
    var W=document.getElementById('treewrap');
    if(!W) return;
    if(!D){
      W.innerHTML='<div class="card"><div class="card-h"><span class="dot"></span>مفيش خطة حفظ لسه</div>'+
        '<div class="small">اعمل خطة الحفظ الأول، وبعدها الشجرة هتتلوّن لوحدها مع كل آية بتحفظها.</div>'+
        '<div class="readerbar" style="margin-top:12px"><a class="btn" href="#/hifz">اعمل خطة الحفظ</a></div></div>';
      return;
    }
    var Q=D.Q, P=D.P, jl=D.jl, i, j, o, sg, p, sp, html='', cnt='من '+Q.meta[P.s1-1].name+' لـ '+Q.meta[P.s2-1].name;
    var overall=pctOf(D.mem,D.tot);
    html+='<div class="card">'+
      '<div class="row" style="border-bottom:0;padding-bottom:2px">'+
        '<span style="flex:1;min-width:0"><span class="t">حفظت '+arNum(D.mem)+' آية من '+arNum(D.tot)+'</span>'+
        '<span class="s">'+arNum(D.fullS)+' سورة كاملة · '+esc(cnt)+'</span></span>'+
        '<span style="font-family:var(--font-num);font-weight:700;color:var(--emerald-ink)" dir="ltr">'+arNum(overall)+'%</span></div>'+
      '<div style="height:8px;border-radius:99px;background:rgba(18,63,53,.10);overflow:hidden;margin:8px 0 0">'+
        '<div style="height:100%;width:'+overall+'%;background:var(--emerald);border-radius:99px"></div></div>'+
      (D.next?'<div class="tiny" style="margin-top:8px;color:var(--ink-3)">اللي جاي: سورة '+esc(Q.meta[D.next.s-1].name)+'، آية '+arNum(D.next.a)+'</div>':'<div class="tiny" style="margin-top:8px;color:var(--emerald-ink);font-weight:700">خلصت الخطة كلها ✓</div>')+
      '</div>';
    html+='<div class="tiny muted" style="margin:2px 4px 12px">كل دايرة = جزء. بتفضي باهتة، وبتبقى ذهبية لما تبدأ، وخضرا لما تخلص.</div>';
    for(i=0;i<jl.length;i++){
      o=jl[i]; p=Math.round(o.mem*100/Math.max(1,o.tot));
      var nodeBg = p>=100 ? 'var(--emerald)' : (p>0 ? 'var(--gold)' : 'rgba(18,63,53,.16)');
      html+='<div style="display:flex;gap:10px;align-items:stretch">'+
        '<div style="display:flex;flex-direction:column;align-items:center;width:34px;flex:none">'+
          '<span style="width:30px;height:30px;border-radius:50%;background:'+nodeBg+';color:#fff;display:flex;align-items:center;justify-content:center;font-family:var(--font-num);font-weight:700;font-size:12px;flex:none">'+arNum(o.j)+'</span>'+
          (i===jl.length-1?'':'<span style="width:2px;flex:1;background:var(--line);margin:5px 0;min-height:8px"></span>')+
        '</div>'+
        '<div class="card" style="flex:1;margin:0 0 10px;padding:12px 14px">'+
          '<div class="row" style="border-bottom:0;padding:0">'+
            '<span style="flex:1;min-width:0"><span class="t" style="font-size:var(--fs-13)">الجزء '+arNum(o.j)+'</span>'+
            '<span class="s">'+arNum(o.mem)+' من '+arNum(o.tot)+' آية</span></span>'+
            '<span style="font-family:var(--font-num);font-weight:700;font-size:var(--fs-12);color:'+(p>=100?'var(--emerald-ink)':(p>0?'var(--gold-ink)':'var(--ink-3)'))+'" dir="ltr">'+arNum(p)+'%</span></div>'+
          '<div style="height:6px;border-radius:99px;background:rgba(18,63,53,.10);overflow:hidden;margin:8px 0 0">'+
            '<div style="height:100%;width:'+p+'%;background:'+(p>=100?'var(--emerald)':'var(--gold)')+';border-radius:99px"></div></div>'+
          '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:9px">';
      for(j=0;j<o.segs.length;j++){
        sg=o.segs[j]; sp=Math.round(sg.mem*100/Math.max(1,sg.tot));
        var bg = sp>=100 ? 'rgba(26,138,86,.22)' : (sp>0 ? 'rgba(212,175,112,.30)' : 'rgba(18,63,53,.05)');
        var bd = sp>=100 ? 'rgba(26,138,86,.60)' : (sp>0 ? 'rgba(212,175,112,.75)' : 'var(--line)');
        var full=(sg.tot>=Q.meta[sg.s-1].count);
        var lab=Q.meta[sg.s-1].name+(full?'':' <span dir="ltr">'+arNum(sg.f)+'-'+arNum(sg.t)+'</span>');
        var here=(D.next && D.next.s===sg.s && D.next.a>=sg.f && D.next.a<=sg.t);
        html+='<a href="#/quran/'+sg.s+'" style="display:flex;align-items:center;justify-content:space-between;gap:6px;padding:7px 9px;border-radius:11px;min-height:0;background:'+bg+';border:1px solid '+bd+';text-decoration:none;color:var(--ink)'+(here?';box-shadow:0 0 0 2px rgba(212,175,112,.45)':'')+'">'+
          '<span style="font-size:var(--fs-12);font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+esc(lab)+'</span>'+
          '<span style="font-size:11px;color:'+(sp>=100?'var(--emerald-ink)':'var(--ink-3)')+';font-family:var(--font-num)" dir="ltr">'+(sp>=100?'✓':arNum(sp)+'%')+'</span></a>';
      }
      html+='</div></div></div>';
    }
    html+='<div class="note">الشجرة بتقرأ من خطة الحفظ نفسها: كل آية بتعلّمها «محفوظة» الجزء والسورة بتتلوّنوا على طول. اضغط على أي سورة تفتحها تقراها.</div>';
    html+='<div class="readerbar"><a class="btn ghost" href="#/hifz">خطة الحفظ</a><a class="btn ghost" href="#/wird">وردي</a></div>';
    W.innerHTML=html;
  });
}

/* ============================ ألوان التجويد ============================ */
var TJ=null, TJ_BUSY=0, TJ_URL='https://api.alquran.cloud/v1/quran/quran-tajweed';
var TJ_RULES={h:'silent',s:'silent',l:'silent',n:'madd',p:'madd',m:'madd',o:'madd',q:'qalqala',g:'ghunna',f:'ikhfa',c:'ikhfa',w:'idgham',a:'idgham',u:'idgham',d:'idgham',z:'idgham',i:'iqlab'};
var TJ_NAMES=[['qalqala','قلقة'],['ghunna','غنة'],['ikhfa','إخفاء'],['idgham','إدغام'],['iqlab','إقلاب'],['madd','مد'],['silent','ساكن / همزة وصل']];
function tjStyle(){
  if(document.getElementById('tjcss')) return;
  var st=document.createElement('style'); st.id='tjcss';
  st.textContent='.tj-qalqala{color:#B3261E}.tj-ghunna{color:#1F7A4D}.tj-ikhfa{color:#A9641A}.tj-idgham{color:#6D3F9E}.tj-iqlab{color:#0E7490}.tj-madd{color:#1D4ED8}.tj-silent{color:#8C8C8C}'+
   "html[data-theme='dark'] .tj-qalqala{color:#FF8A7A}html[data-theme='dark'] .tj-ghunna{color:#5FD39B}html[data-theme='dark'] .tj-ikhfa{color:#E7B25E}html[data-theme='dark'] .tj-idgham{color:#C9A0F5}html[data-theme='dark'] .tj-iqlab{color:#6FD8E8}html[data-theme='dark'] .tj-madd{color:#8FB8FF}html[data-theme='dark'] .tj-silent{color:#9A9A9A}"+
   '.tjleg{display:flex;flex-wrap:wrap;gap:6px;margin:2px 2px 12px}';
  document.head.appendChild(st);
}
function tjParse(j){
  var out=[], d=(j&&j.data&&j.data.surahs)||[], i;
  for(i=0;i<d.length;i++){ out[d[i].number]=d[i].ayahs.map(function(a){ return a.text; }); }
  return out;
}
function tjLoad(onProg){
  if(TJ) return Promise.resolve(TJ);
  var open=(window.caches? caches.open('deenna-tj') : Promise.reject());
  return open.then(function(c){ return c.match(TJ_URL); }).catch(function(){ return null; }).then(function(r){
    return r? r.json() : null;
  }).then(function(j){
    if(j && j.data && j.data.surahs){ TJ=tjParse(j); return TJ; }
    return tjDownload(onProg);
  });
}
function tjDownload(onProg){
  return fetch(TJ_URL).then(function(r){
    if(!r.ok) throw new Error('http '+r.status);
    return r.text().then(function(t){ if(onProg) onProg(t.length,2000000); return t; });
  }).then(function(txt){
    var j=JSON.parse(txt);
    if(!j || !j.data || !j.data.surahs) throw new Error('bad payload');
    return caches.open('deenna-tj').then(function(c){
      return c.put(TJ_URL, new Response(txt,{headers:{'content-type':'application/json'}}));
    }).catch(function(){}).then(function(){ TJ=tjParse(j); return TJ; });
  });
}
function tjHtml(mk){
  if(!mk) return '';
  var s=esc(mk), pass=0, did;
  for(pass=0;pass<4;pass++){
    did=false;
    s=s.replace(/\[([a-z])(?::\d+)?\[([^\[\]]*)\]/g,function(all,code,inner){
      did=true;
      var cls=TJ_RULES[code];
      return cls? '<span class="tj tj-'+cls+'">'+inner+'</span>' : inner;
    });
    if(!did) break;
  }
  return s.replace(/\[[a-z]:?\d*\]?/g,'').replace(/\[[a-z]:?\d*\[/g,'').replace(/[\[\]]/g,'');
}
function tjAyahs(arr,sid,count){
  var h='', i;
  for(i=0;i<count;i++){
    h+='<span class="ayah" data-sid="'+sid+'" data-i="'+(i+1)+'">'+tjHtml(arr[i]||'')+
       ' <span class="an" data-sid="'+sid+'" data-i="'+(i+1)+'">'+arNum(i+1)+'</span></span> ';
  }
  return h;
}
function qtBody(ay,sid,count){
  try{
    if(S.tajweed && TJ && TJ[sid]){ tjStyle(); return tjAyahs(TJ[sid],sid,count); }
  }catch(e){}
  return ayahSpans(ay,sid,1,count);
}
function tjLegend(){
  if(!S.tajweed) return '';
  var h='<div class="tjleg">', i;
  if(!TJ) return '<div class="note" id="tjbar">بنزّل بيانات التجويد… أول مرة بس (حوالي ٢.٥ ميجا)</div>';
  for(i=0;i<TJ_NAMES.length;i++){
    h+='<span class="tiny" style="display:inline-flex;align-items:center;gap:5px;background:var(--surface-2);border:1px solid var(--line);border-radius:99px;padding:3px 9px">'+
       '<i style="width:8px;height:8px;border-radius:50%;background:currentColor;display:inline-block" class="tj-'+TJ_NAMES[i][0]+'"></i>'+
       '<span class="tj-'+TJ_NAMES[i][0]+'" style="font-weight:600">'+TJ_NAMES[i][1]+'</span></span>';
  }
  return h+'</div>';
}

/* ============================ اختبر حفظك ============================ */
function hifzTestEmpty(msg,btn){
  var h=topbar('اختبر حفظك','أسئلة من اللي حفظته في خطتك',{back:true});
  h+='<div class="card"><div class="card-h"><span class="dot"></span>مش جاهز لسه</div>'+
     '<div class="small">'+esc(msg)+'</div>'+
     '<div class="readerbar" style="margin-top:12px"><a class="btn" href="'+(btn||'#/hifz')+'">'+(btn?'افتح الشجرة':'اعمل خطة الحفظ')+'</a></div></div>';
  appEl.innerHTML=h;
}
function startHifzTest(){
  navBar('more');
  var P=hifzGet();
  if(!P) return hifzTestEmpty('اختبر حفظك بيبني الأسئلة من الآيات اللي معلّمها محفوظة في خطة الحفظ. ابدأ الخطة الأول.');
  var keys=Object.keys(P.done||{}), pool=[], i, k;
  for(i=0;i<keys.length;i++){
    k=keys[i].split(':');
    if(+k[0]>=P.s1 && +k[0]<=P.s2 && +k[1]) pool.push({s:+k[0],a:+k[1]});
  }
  if(!pool.length) return hifzTestEmpty('لسه مفيش آيات معلّمة «محفوظة» في خطتك، فمفيش أسئلة أجهّزها. علّم شوية آيات في خطة الحفظ الأول.','#/hifz');
  var h=topbar('اختبر حفظك','أسئلة من اللي حفظته في خطتك',{back:true});
  appEl.innerHTML=h+'<div class="note">بجهّز الأسئلة من اللي حفظته…</div>';
  qmeta().then(function(Q){
    var sids={};
    for(i=0;i<pool.length;i++) sids[pool[i].s]=1;
    var sk=shuffleArr(Object.keys(sids)).slice(0,10);
    return Promise.all(sk.map(function(s){
      return surahText(+s).then(function(a){ return {s:+s,t:a}; }).catch(function(){ return null; });
    })).then(function(res){
      var bys={}, j;
      for(j=0;j<res.length;j++){ if(res[j]) bys[res[j].s]=res[j].t; }
      var cand=[];
      for(j=0;j<pool.length;j++){
        var arr=bys[pool[j].s], t=arr && arr[pool[j].a-1];
        if(!t) continue;
        var w=String(t).split(/\s+/).filter(function(x){ return x; });
        if(w.length<6) continue;
        cand.push({s:pool[j].s,a:pool[j].a,w:w});
      }
      if(!cand.length) return hifzTestEmpty('الآيات اللي حفظتها قصيرة أوي على أسئلة «كمّل الآية». كمّل شوية آيات أطول في الخطة.','#/hifz');
      var pick=shuffleArr(cand).slice(0,10), qs=[], n, z;
      for(n=0;n<pick.length;n++){
        var c=pick[n], head=c.w.slice(0,3).join(' '), ans=c.w.slice(3,6).join(' ');
        var opts=[{txt:ans,ok:true}], guard=0;
        while(opts.length<4 && guard++<400){
          var r=cand[Math.floor(Math.random()*cand.length)];
          var ot=r.w.slice(3,6).join(' ');
          if(!ot || ot===ans) continue;
          var dup=false;
          for(z=0;z<opts.length;z++){ if(opts[z].txt===ot) dup=true; }
          if(!dup) opts.push({txt:ot,ok:false});
        }
        if(opts.length<3) continue;
        qs.push({
          q:'كمّل الآية: «'+head+' …»',
          opts:shuffleArr(opts),
          w:'الآية كاملة: «'+c.w.join(' ')+'»',
          r:'سورة '+Q.meta[c.s-1].name+' — الآية '+arNum(c.a)
        });
      }
      if(!qs.length) return hifzTestEmpty('مش لاقي آيات مناسبة أعمل منها أسئلة. جرّب تعلّم آيات أطول شوية في الخطة.','#/hifz');
      QZ={kind:'hifz',title:'اختبر حفظك',i:0,score:0,answered:false,list:qs};
      renderQuiz();
    });
  }).catch(function(){
    appEl.innerHTML=topbar('اختبر حفظك','',{back:true})+'<div class="card"><div class="small">حصلت مشكلة في تحميل الآيات. جرّب تاني وانت متصل بالإنترنت.</div></div>';
  });
}

/* ============================ أسباب النزول ============================ */
var ASBAB=null, ASBAB_NAMES=null;
function asbabData(){
  if(ASBAB) return Promise.resolve(ASBAB);
  return data('asbab').then(function(j){
    ASBAB=j;
    ASBAB_NAMES={};
    for(var i=0;i<j.surahs.length;i++) ASBAB_NAMES[j.surahs[i].n]=j.surahs[i].name;
    return j;
  });
}
function asbabRow(e){
  var nm=ASBAB_NAMES&&ASBAB_NAMES[e.s]?ASBAB_NAMES[e.s]:'';
  var h='<div style="padding:12px 0;border-bottom:1px solid var(--line)">';
  if(e.v) h+='<div style="font-size:var(--fs-12);font-weight:700;color:var(--gold-ink);margin-bottom:6px">قوله تعالى: '+esc(e.v)+'</div>';
  var _tt=esc(e.t).split('(ك)').join('</div><div class="small" style="line-height:2;color:var(--ink);margin-top:8px">');
  h+='<div class="small" style="line-height:2;color:var(--ink)">'+_tt+'</div>';
  h+='<div style="font-size:11px;color:var(--ink-3);margin-top:8px">'+
     (e.r?esc(e.r)+' · ':'')+'لباب النقول في أسباب النزول — السيوطي'+(nm?' · سورة '+esc(nm):'')+'</div>';
  return h+'</div>';
}
function asbabList(D,q){
  var i, e, out=[], hits=0;
  if(q){
    for(i=0;i<D.e.length && hits<80;i++){
      e=D.e[i];
      if((e.v+' '+e.t).indexOf(q)>=0){ out.push(asbabRow(e)); hits++; }
    }
    return out.length? '<div class="card">'+out.join('')+'</div>' : '<div class="note">مفيش نتيجة لـ «'+esc(q)+'» في الأسباب.</div>';
  }
  var h='<div class="card">';
  for(i=0;i<D.surahs.length;i++){
    var s=D.surahs[i];
    h+='<a class="row" href="#/asbab/'+s.n+'"><span class="ic" style="font-size:12px;font-family:var(--font-num)">'+arNum(s.n)+'</span>'+
       '<span><span class="t">سورة '+esc(s.name)+'</span><span class="s">'+arNum(s.c)+' سبب نزول</span></span><span class="chev">‹</span></a>';
  }
  return h+'</div>';
}
function viewAsbab(n){
  if(n&&(!isFinite(n)||n<1||n>114)){ location.hash='#/asbab'; return; }
  navBar('more');
  appEl.innerHTML=topbar('أسباب النزول','لباب النقول — جلال الدين السيوطي',{back:true})+'<div class="note">بجيب الأسباب…</div>';
  asbabData().then(function(D){
    if(n){
      var i, rows='', cnt=0, nm=ASBAB_NAMES[n]||'';
      for(i=0;i<D.e.length;i++){ if(D.e[i].s===n){ rows+=asbabRow(D.e[i]); cnt++; } }
      var h=topbar('سورة '+esc(nm),arNum(cnt)+' سبب نزول — لباب النقول',{back:true});
      h+='<div class="card">'+(rows||'<div class="small">مفيش أسباب مسجّلة للسورة دي في الكتاب.</div>')+'</div>';
      h+='<div class="note">المصدر: «لباب النقول في أسباب النزول» للإمام جلال الدين السيوطي (ت ٩١١هـ)، وكل سبب مكتوب جنبه مَن أخرجه كما ذكره المصنف.</div>';
      h+='<div class="readerbar"><a class="btn ghost" href="#/asbab">كل السور</a></div>';
      appEl.innerHTML=h;
      return;
    }
    var html=topbar('أسباب النزول','لباب النقول في أسباب النزول — السيوطي',{back:true});
    html+='<div class="card" style="padding:10px 12px"><input id="abq" type="search" placeholder="دوّر في الأسباب… كلمة أو اسم سورة" style="width:100%;border:0;background:transparent;color:var(--ink);font-family:inherit;font-size:var(--fs-14);outline:none"></div>';
    html+='<div id="ablist">'+asbabList(D,'')+'</div>';
    html+='<div class="note">'+arNum(D.meta.count)+' سبب من «لباب النقول في أسباب النزول» للإمام جلال الدين السيوطي (ت ٩١١هـ)، وكل سبب مكتوب جنبه مَن أخرجه.</div>';
    appEl.innerHTML=html;
    var q=document.getElementById('abq');
    if(q) q.addEventListener('input',function(){
      var L=document.getElementById('ablist');
      if(L) L.innerHTML=asbabList(D,this.value.trim());
    });
  }).catch(function(){
    appEl.innerHTML=topbar('أسباب النزول','',{back:true})+'<div class="note">مش قادر أجيب الأسباب دلوقتي — محتاج اتصال بالإنترنت أول مرة.</div>';
  });
}

/* ============================ المتشابهات ============================ */
var MUT=null, MUT_NAMES=null;
function cleanSurahName(s){
  return String(s).replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g,'')
    .replace(/^سورة\s*/,'').trim();
}
function mutData(){
  if(MUT) return Promise.resolve(MUT);
  return data('muta').then(function(j){
    MUT=j;
    MUT_NAMES={};
    for(var i=0;i<j.surahs.length;i++) MUT_NAMES[j.surahs[i].n]=cleanSurahName(j.surahs[i].name);
    return j;
  });
}
function goldQuotes(t){
  return esc(t).replace(/\{([^{}]{1,200})\}/g,function(m,x){
    return '<span style="color:var(--gold-ink);font-weight:600">'+x+'</span>';
  });
}
function mutRow(e){
  var nm=MUT_NAMES&&MUT_NAMES[e.s]?MUT_NAMES[e.s]:'';
  var h='<div style="padding:12px 0;border-bottom:1px solid var(--line)">';
  h+='<div class="small" style="line-height:2.1;color:var(--ink)">'+goldQuotes(e.t)+'</div>';
  h+='<div style="font-size:11px;color:var(--ink-3);margin-top:8px">'+
     'أسرار التكرار في القرآن — الكرماني'+(nm?' · سورة '+esc(nm):'')+(e.n?' · المتشابه '+arNum(e.n):'')+'</div>';
  return h+'</div>';
}
function mutList(D,q){
  var i,e,out=[],hits=0;
  if(q){
    for(i=0;i<D.e.length&&hits<80;i++){
      e=D.e[i];
      if(e.t.indexOf(q)>=0){ out.push(mutRow(e)); hits++; }
    }
    return out.length? '<div class="card">'+out.join('')+'</div>' : '<div class="note">مفيش نتيجة لـ «'+esc(q)+'» في المتشابهات.</div>';
  }
  var h='<div class="card">';
  for(i=0;i<D.surahs.length;i++){
    var s=D.surahs[i];
    h+='<a class="row" href="#/mut/'+s.n+'"><span class="ic" style="font-size:12px;font-family:var(--font-num)">'+arNum(s.n)+'</span>'+
       '<span><span class="t">سورة '+esc(s.name)+'</span><span class="s">'+arNum(s.c)+' موضع</span></span><span class="chev">‹</span></a>';
  }
  return h+'</div>';
}
function viewMut(n){
  if(n&&(!isFinite(n)||n<1||n>114)){ location.hash='#/mut'; return; }
  navBar('more');
  appEl.innerHTML=topbar('المتشابهات','أسرار التكرار — الكرماني',{back:true})+'<div class="note">بجيب المتشابهات…</div>';
  mutData().then(function(D){
    if(n){
      var i,rows='',cnt=0,nm=MUT_NAMES[n]||'';
      for(i=0;i<D.e.length;i++){ if(D.e[i].s===n){ rows+=mutRow(D.e[i]); cnt++; } }
      var h=topbar('سورة '+esc(nm),arNum(cnt)+' موضع متشابه',{back:true});
      h+='<div class="card">'+(rows||'<div class="small">مفيش مواضع مسجّلة للسورة دي في الكتاب.</div>')+'</div>';
      h+='<div class="note">المصدر: «أسرار التكرار في القرآن» المسمى «البرهان في توجيه متشابه القرآن» لأبي القاسم الكرماني (ت نحو ٥٠٥هـ)، والنص كما هو بترقيم المصنف.</div>';
      h+='<div class="readerbar"><a class="btn ghost" href="#/mut">كل السور</a></div>';
      appEl.innerHTML=h;
      return;
    }
    var html=topbar('المتشابهات','أسرار التكرار — الكرماني',{back:true});
    html+='<div class="card" style="padding:10px 12px"><input id="mtq" type="search" placeholder="دوّر في المتشابهات… كلمة أو آية" style="width:100%;border:0;background:transparent;color:var(--ink);font-family:inherit;font-size:var(--fs-14);outline:none"></div>';
    html+='<div id="mtlist">'+mutList(D,'')+'</div>';
    html+='<div class="note">'+arNum(D.meta.count)+' موضع متشابه من «أسرار التكرار في القرآن» للكرماني (ت نحو ٥٠٥هـ).</div>';
    appEl.innerHTML=html;
    var q=document.getElementById('mtq');
    if(q) q.addEventListener('input',function(){
      var L=document.getElementById('mtlist');
      if(L) L.innerHTML=mutList(D,this.value.trim());
    });
  }).catch(function(){
    appEl.innerHTML=topbar('المتشابهات','',{back:true})+'<div class="note">مش قادر أجيب المتشابهات دلوقتي — محتاج اتصال بالإنترنت أول مرة.</div>';
  });
}

/* ============================ مواضع القرآن (فهرس الآيات) ============================ */
/* بحث بالكلمة الكاملة داخل نص المصحف — مش بحث بجذر */
var MAWI=null, MAWBUILD=null;
var MAW_C={'ا':'(?:[اأإآٱ]|و\u0670)','ه':'(?:و?[هة])','ي':'[يى]','و':'[وؤ]'};
function mawNorm(t){
  return String(t)
    .replace(/و\u0670/g,'ا')
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g,'')
    .replace(/وة/g,'اه')
    .replace(/[\u0671أإآ]/g,'ا')
    .replace(/ى/g,'ي').replace(/ة/g,'ه')
    .replace(/ؤ/g,'و').replace(/ئ/g,'ي').replace(/ء/g,'')
    .replace(/[^\u0621-\u064A]/g,' ')
    .replace(/\s+/g,' ').trim();
}
function mawToks(t){ var n=mawNorm(t); return n? n.split(' '):[]; }
function mawReWord(w){
  var o='',i;
  for(i=0;i<w.length;i++) o+=(MAW_C[w.charAt(i)]||w.charAt(i))+'[\\u0610-\\u061A\\u064B-\\u065F\\u0670\\u06D6-\\u06ED]*';
  return o;
}
function mawBuild(){
  if(MAWI) return Promise.resolve(MAWI);
  if(MAWBUILD) return MAWBUILD;
  MAWBUILD=qmeta().then(function(Q){
    var ps=[],i;
    for(i=1;i<=Q.parts.length;i++) ps.push(qpart(i));
    return Promise.all(ps).then(function(parts){
      var idx=[],p,arr,ay,s,a,sid;
      for(p=0;p<parts.length;p++){
        arr=parts[p]||[]; sid=Q.parts[p][0];
        for(s=0;s<arr.length;s++){
          ay=arr[s]||[];
          for(a=0;a<ay.length;a++){
            idx.push({s:sid+s,a:a+1,t:ay[a],kt:mawToks(ay[a])});
          }
        }
      }
      MAWI=idx; return idx;
    });
  }).catch(function(e){ MAWBUILD=null; throw e; });
  return MAWBUILD;
}
function mawFind(idx,qt,prefix){
  var out=[],i,j,z,kt,ok;
  for(i=0;i<idx.length;i++){
    kt=idx[i].kt;
    for(j=0;j+qt.length<=kt.length;j++){
      ok=true;
      for(z=0;z<qt.length;z++){
        if(prefix? kt[j+z].indexOf(qt[z])!==0 : kt[j+z]!==qt[z]){ ok=false; break; }
      }
      if(ok){ out.push(idx[i]); break; }
    }
  }
  return out;
}
function mawSnippet(t,q){
  var MAX=300, words=mawToks(q), m=null;
  if(words.length){
    try{ m=new RegExp(words.map(mawReWord).join('[\\s\\u060C\\u061B]*'),'i').exec(t); }catch(e){ m=null; }
  }
  if(!m) return esc(t.length>MAX? t.slice(0,MAX)+'…' : t);
  var st=m.index, en=m.index+m[0].length;
  if(t.length<=MAX){
    return esc(t.slice(0,st))+'<span style="color:var(--gold-ink);font-weight:700">'+esc(t.slice(st,en))+'</span>'+esc(t.slice(en));
  }
  var from=Math.max(0,st-110), to=Math.min(t.length,en+110);
  return (from>0?'… ':'')+esc(t.slice(from,st))+'<span style="color:var(--gold-ink);font-weight:700">'+esc(t.slice(st,en))+'</span>'+esc(t.slice(en,to))+(to<t.length?' …':'');
}
function mawCard(o,q,nm){
  var name=nm[o.s-1]||('سورة '+o.s);
  return '<a href="#/quran/'+o.s+'~'+o.a+'" style="display:block;padding:12px 0;border-bottom:1px solid var(--line);text-decoration:none;color:inherit">'+
    '<div style="font-size:var(--fs-15);line-height:2.1;color:var(--ink)">'+mawSnippet(o.t,q)+'</div>'+
    '<div style="font-size:11px;color:var(--ink-3);margin-top:6px">سورة '+esc(name)+' · آية '+arNum(o.a)+' · اضغط تفتحها في مكانها</div>'+
    '</a>';
}
function mawResults(D,q,nm){
  var qt=mawToks(q);
  if(!qt.length) return '<div class="note">اكتب كلمة أو أكتر من كلمة عشان أدوّر لك على الآيات.</div>';
  var res=mawFind(D,qt,false), pre=false;
  if(!res.length){ res=mawFind(D,qt,true); pre=true; }
  if(!res.length) return '<div class="note">مفيش آية فيها «'+esc(q)+'» — البحث بالكلمة الكاملة زي ما هي مكتوبة.</div>';
  var CAP=200, shown=res.slice(0,CAP), h='', i;
  h+='<div class="note" style="margin:0 0 8px">'+arNum(res.length)+' آية فيها «'+esc(q)+'»'+
     (pre?' — دي نتائج ببداية الكلمة':'')+
     (res.length>CAP?' — ببيّن أول '+arNum(CAP)+' بس، ضيّق البحث شوية':'')+'</div>';
  h+='<div class="card">';
  for(i=0;i<shown.length;i++) h+=mawCard(shown[i],q,nm);
  return h+'</div>';
}
function viewMaw(){
  navBar('more');
  appEl.innerHTML=topbar('مواضع القرآن','فهرس كلمات المصحف',{back:true})+'<div class="note">بجهّز فهرس الآيات…</div>';
  Promise.all([mawBuild(),qmeta()]).then(function(r){
    var D=r[0], Q=r[1], nm=[], i;
    for(i=0;i<Q.meta.length;i++) nm.push(Q.meta[i].name);
    var h=topbar('مواضع القرآن','فهرس كلمات المصحف',{back:true});
    h+='<div class="card" style="padding:10px 12px"><input id="mwq" type="search" placeholder="اكتب كلمة أو عبارة… مثال: الرحمن" style="width:100%;border:0;background:transparent;color:var(--ink);font-family:inherit;font-size:var(--fs-14);outline:none"></div>';
    h+='<div id="mwres"><div class="note">اكتب كلمة أو أكتر من كلمة عشان أدوّر لك على الآيات.</div></div>';
    h+='<div class="note">'+arNum(D.length)+' آية في المصحف. البحث بالكلمة الكاملة زي ما هي مكتوبة (بيتجاهل التشكيل وصور الألف والتاء المربوطة) — مش بحث بجذر الكلمة. الترتيب على ترتيب المصحف.</div>';
    appEl.innerHTML=h;
    var q=document.getElementById('mwq'), tmr=null;
    function run(){
      var box=document.getElementById('mwres');
      if(box) box.innerHTML=mawResults(D,q.value,nm);
    }
    if(q) q.addEventListener('input',function(){ clearTimeout(tmr); tmr=setTimeout(run,220); });
  }).catch(function(){
    appEl.innerHTML=topbar('مواضع القرآن','',{back:true})+'<div class="note">مش قادر أجهّز الفهرس دلوقتي — محتاج اتصال بالإنترنت أول مرة.</div>';
  });
}

/* ============================ الراوتر ============================ */
var timers=[];
function stopTimers(){ for(var i=0;i<timers.length;i++) clearInterval(timers[i]); timers=[]; try{ heroStop(); }catch(e){} try{ asStop(true); }catch(e){} }
/* ============================ v113: بحث القرآن · الانتقال السريع · التمرير التلقائي ============================ */
/* تطبيع النص: نشيل التشكيل وعلامات الوقف والتطويل، ونوحّد الهمزات والألف
   والألف المقصورة والتاء المربوطة، عشان البحث يشتغل مهما كتب المستخدم. */
var DIAC_CLS='[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]';
function qnormMap(txt){
  var out='', map=[], i, c, nx;
  txt=String(txt==null?'':txt);
  for(i=0;i<txt.length;i++){
    c=txt.charAt(i);
    if(new RegExp(DIAC_CLS).test(c)) continue;
    if(c==='\u0622'||c==='\u0623'||c==='\u0625'||c==='\u0671') c='\u0627';
    else if(c==='\u0649'||c==='\u0626') c='\u064A';
    else if(c==='\u0624') c='\u0648';
    else if(c==='\u0629') c='\u0647';
    /* همزة على ألف في الرسم العثماني: القرءان/الءاخرة/ءامنوا — نشيل الهمزة
       لما جنبها ألف، ونسيبها في شيء/سوء عشان ما توسّعش النتائج على الفاضي */
    if(c==='\u0621'){
      var j=i+1; while(j<txt.length && new RegExp(DIAC_CLS).test(txt.charAt(j))) j++;
      nx=txt.charAt(j);
      if(nx==='\u0627'||nx==='\u0622'||nx==='\u0623'||nx==='\u0625'||nx==='\u0671'||nx==='\u064A'||out.charAt(out.length-1)==='\u0627') continue;
    }
    if(/\s/.test(c)){ if(out.charAt(out.length-1)===' ') continue; c=' '; }
    out+=c; map.push(i);
  }
  /* رسم عثماني مختلف عن الكتابة العادية: نوحّد الطرفين (نص المصحف وكلمة البحث)
     على صورة واحدة، مع الحفاظ على خريطة المواضع عشان التظليل يفضل صح.
     الصلوة→الصلاة، الزكوة→الزكاة، الحيوة→الحياة، الكتٰب→الكتاب،
     العٰلمين→العالمين، إبرٰهيم→إبراهيم، السمٰوت→السماوات… */
  var REPL=[
    ['صلوات','صلات'],['صلوت','صلات'],['صلوه','صلاه'],
    ['زكوات','زكات'],['زكوت','زكات'],['زكوه','زكاه'],
    ['حيوت','حيات'],['حيوه','حياه'],
    ['نجوت','نجات'],['نجوه','نجاه'],
    ['غدوت','غدات'],['غدوه','غداه'],
    ['مشكوت','مشكات'],['مشكوه','مشكاه'],
    ['منوت','منات'],['منوه','مناه'],
    ['ربوا','ربا'],
    ['سموت','سماوات'],
    ['كتاب','كتب'],['عالمين','علمين'],['مالك','ملك'],['صراط','صرط'],
    ['ابراهيم','ابرهيم'],['اسحاق','اسحق'],['اسماعيل','اسمعيل'],
    ['اسراييل','اسريل'],['اسريل','اسريل'],
    ['هارون','هرون'],['سليمان','سليمن'],['لقمان','لقمن'],['عمران','عمرن'],
    ['شيطان','شيطن'],['انسان','انسن'],['ايات','ايت'],
    ['قيام','قيم'],['توراه','توريه'],['بينات','بينت'],['جنات','جنت'],
    ['سلام','سلم'],['كلام','كلم'],['طعام','طعم'],['شراب','شرب'],
    ['حساب','حسب'],['جهاد','جهد'],['بلاد','بلد'],['عباده','عبده'],
    ['صالح','صلح']
  ];
  for(var r=0;r<REPL.length;r++){
    var from=REPL[r][0], to=REPL[r][1], at;
    if(from===to) continue;
    while((at=out.indexOf(from))>-1){
      var nm=[], k;
      for(k=0;k<to.length;k++){
        if(k===0) nm.push(map[at]);
        else if(k===to.length-1) nm.push(map[at+from.length-1]);
        else nm.push(map[Math.min(at+from.length-1, at+k)]);
      }
      out=out.slice(0,at)+to+out.slice(at+from.length);
      map=map.slice(0,at).concat(nm,map.slice(at+from.length));
    }
  }
  return {n:out, m:map};
}
function qnorm(txt){ return qnormMap(txt).n; }
var QALL=null, QALL_P=null;
function qloadAll(){
  if(QALL) return Promise.resolve(QALL);
  if(QALL_P) return QALL_P;
  QALL_P=qmeta().then(function(m){
    var jobs=[], p;
    for(p=1;p<=m.parts.length;p++) jobs.push(qpart(p));
    return Promise.all(jobs).then(function(parts){
      var out=[], i, j, part, arr, norm;
      for(i=0;i<m.meta.length;i++){
        part=partOf(i+1); arr=parts[part-1][(i+1)-m.parts[part-1][0]];
        norm=[];
        for(j=0;j<arr.length;j++) norm.push(qnorm(arr[j]));
        out.push({s:i+1, name:m.meta[i].name, ay:arr, norm:norm});
      }
      QALL=out; return out;
    });
  }).catch(function(e){ QALL_P=null; throw e; });
  return QALL_P;
}
function qterms(q,mode){
  var nq=qnorm(q).trim();
  if(!nq) return [];
  if(mode==='phrase') return [nq];
  return nq.split(' ').filter(function(w){ return w.length>0; });
}
function qsearchRun(q,mode,cap){
  var terms=qterms(q,mode), raw=String(q||'').trim(), res=[], i, j, k, hit, t;
  if(!terms.length) return res;
  for(i=0;i<QALL.length;i++){
    var S0=QALL[i];
    for(j=0;j<S0.ay.length;j++){
      t=S0.norm[j];
      if(mode==='exact') hit = raw.length>1 && S0.ay[j].indexOf(raw)>-1;
      else if(mode==='phrase') hit = t.indexOf(terms[0])>-1;
      else { hit=true; for(k=0;k<terms.length;k++){ if(t.indexOf(terms[k])===-1){ hit=false; break; } } }
      if(hit){ res.push({s:S0.s, name:S0.name, a:j+1, txt:S0.ay[j]}); if(res.length>=(cap||200)) return res; }
    }
  }
  return res;
}
function qMarkAyah(raw,terms,mode){
  if(mode==='exact'){
    var q=String(terms.join(' ')||''), pos=0, out='';
    if(!q) return esc(raw);
    var at;
    while((at=raw.indexOf(q,pos))>-1 && pos<raw.length){
      out+=esc(raw.slice(pos,at))+'<mark>'+esc(raw.slice(at,at+q.length))+'</mark>';
      pos=at+q.length;
    }
    return out+esc(raw.slice(pos));
  }
  var M=qnormMap(raw), n=M.n, ranges=[], i, at2, from;
  for(i=0;i<terms.length;i++){
    from=0;
    while(terms[i] && (at2=n.indexOf(terms[i],from))>-1){
      ranges.push([M.m[at2], M.m[at2+terms[i].length-1]+1]);
      from=at2+terms[i].length;
      if(ranges.length>30) break;
    }
  }
  if(!ranges.length) return esc(raw);
  ranges.sort(function(x,y){ return x[0]-y[0]; });
  var merged=[], cur=ranges[0];
  for(i=1;i<ranges.length;i++){ if(ranges[i][0]<=cur[1]) cur[1]=Math.max(cur[1],ranges[i][1]); else { merged.push(cur); cur=ranges[i]; } }
  merged.push(cur);
  var o=''; pos=0;
  for(i=0;i<merged.length;i++){ o+=esc(raw.slice(pos,merged[i][0]))+'<mark>'+esc(raw.slice(merged[i][0],merged[i][1]))+'</mark>'; pos=merged[i][1]; }
  return o+esc(raw.slice(pos));
}
var QS={q:'', mode:'words', n:0, cap:false}, QS_T=null;
var QS_MODES=[['words','بأي كلمات'],['phrase','عبارة متصلة'],['exact','مطابق بالتشكيل']];
var QS_HINT={
  words:'كل الكلمات اللي كتبتها موجودة في الآية، بأي ترتيب، ومن غير تشكيل.',
  phrase:'العبارة كاملة بنفس الترتيب ومتجاورة، ومن غير تشكيل.',
  exact:'مطابقة حرفية للنص العثماني — لازم تكتب التشكيل وطريقة الرسم زي ما هي في المصحف.'
};
function viewQSearch(){
  navBar('quran');
  var h=topbar('البحث في القرآن','٦٢٣٦ آية',{back:true});
  h+='<div class="search"><span>🔍</span><input id="qsq" placeholder="اكتب كلمة أو جزء من آية…" value="'+esc(QS.q)+'" inputmode="search" autocomplete="off"></div>';
  h+='<div class="qsch" id="qsmode">';
  for(var i=0;i<QS_MODES.length;i++)
    h+='<button data-act="qsmode" data-m="'+QS_MODES[i][0]+'"'+(QS.mode===QS_MODES[i][0]?' class="on"':'')+'>'+QS_MODES[i][1]+'</button>';
  h+='</div><div class="qshint" id="qshint">'+esc(QS_HINT[QS.mode])+'</div>';
  h+='<div class="qscount" id="qscount"></div><div id="qsres" class="qres"></div>';
  appEl.innerHTML=h;
  var inp=document.getElementById('qsq');
  inp.addEventListener('input',function(){ QS.q=inp.value; qsGo(280); });
  if(QS.q) qsGo(0);
}
function qsGo(delay){
  clearTimeout(QS_T);
  var box=document.getElementById('qsres');
  if(!QS.q.trim()){ if(box) box.innerHTML=''; var c0=document.getElementById('qscount'); if(c0) c0.textContent=''; return; }
  if(box) box.innerHTML='<div class="loader" style="padding:24px 0"><div class="spin"></div><div>بدوّر…</div></div>';
  QS_T=setTimeout(function(){
    qloadAll().then(function(){
      var res=qsearchRun(QS.q,QS.mode,200);
      var box2=document.getElementById('qsres'); if(!box2) return;
      var cnt=document.getElementById('qscount');
      if(cnt) cnt.textContent = res.length? (arNum(res.length)+(res.length>=200?'+':'')+' نتيجة') : '';
      if(!res.length){ box2.innerHTML='<div class="empty">مفيش نتائج. جرّب كلمة أقصر أو بدّل طريقة البحث.</div>'; return; }
      var terms=qterms(QS.q,QS.mode), out='';
      for(var i=0;i<res.length;i++){
        var r=res[i];
        out+='<a class="qrow qres-row" href="#/quran/'+r.s+'~'+r.a+'">'+
          '<span class="ic num num-tabular" dir="ltr">'+arNum(r.a)+'</span>'+
          '<span class="qres-t"><span class="t">سورة '+esc(r.name)+' · آية '+arNum(r.a)+'</span>'+
          '<span class="s qres-tx">'+qMarkAyah(r.txt,terms,QS.mode)+'</span></span></a>';
      }
      box2.innerHTML=out;
    }).catch(function(){
      var b=document.getElementById('qsres');
      if(b) b.innerHTML='<div class="empty">مش قادر أحمّل نص القرآن دلوقتي — محتاج اتصال بالإنترنت أول مرة.</div>';
    });
  },delay||0);
}

/* ---------------- الانتقال السريع (عجلة) ---------------- */
var GT={type:'surah', idx:0, rows:[], built:false};
var GT_TYPES=[['surah','سورة'],['juz','جزء'],['hizb','حزب'],['rub','ربع'],['page','صفحة']];
function pageOfVerseIn(PG,s,a){
  for(var i=0;i<PG.length;i++){
    var r=PG[i];
    if((r[1]<s||(r[1]===s&&r[2]<=a)) && (r[3]>s||(r[3]===s&&r[4]>=a))) return r[0];
  }
  return 1;
}
function gtBuild(type){
  return Promise.all([qmeta(),data('mushaf'),data('pages'),data('qnav')]).then(function(r){
    var Q=r[0], MSH=r[1], PG=r[2], QN=r[3], rows=[], i, it, s, a, pg;
    function sname(n){ return Q.meta[n-1]? Q.meta[n-1].name : ''; }
    if(type==='surah'){
      for(i=1;i<=114;i++) rows.push({label:arNum(i)+' · '+sname(i), href:'#/quran/'+i, key:i});
    } else if(type==='page'){
      for(i=1;i<=604;i++){ s=(PG[i-1]||[i,1,1])[1]; rows.push({label:'صفحة '+arNum(i)+' — '+sname(s), href:'#/mushaf/'+i, key:i}); }
    } else if(type==='juz'){
      for(i=0;i<MSH.juz.length;i++){ it=MSH.juz[i]; pg=pageOfVerseIn(PG,it[0],it[1]);
        rows.push({label:'الجزء '+arNum(it[2])+' — '+sname(it[0])+' '+arNum(it[1]), href:'#/mushaf/'+pg, key:it[2]}); }
    } else if(type==='hizb'){
      for(i=0;i<MSH.hizb.length;i++){ it=MSH.hizb[i]; pg=pageOfVerseIn(PG,it[0],it[1]);
        rows.push({label:'الحزب '+arNum(it[2])+' — '+sname(it[0])+' '+arNum(it[1]), href:'#/mushaf/'+pg, key:it[2]}); }
    } else {
      for(i=0;i<QN.rub.length;i++){ it=QN.rub[i]; pg=pageOfVerseIn(PG,it[0],it[1]);
        rows.push({label:'الربع '+arNum(i+1)+' — '+sname(it[0])+' '+arNum(it[1]), href:'#/mushaf/'+pg, key:i+1}); }
    }
    return rows;
  });
}
function viewGoto(){
  navBar('quran');
  var h=topbar('روح لموضع','سورة · جزء · حزب · ربع · صفحة',{back:true});
  h+='<div class="qsch" id="gtmode">';
  for(var i=0;i<GT_TYPES.length;i++)
    h+='<button data-act="gttype" data-t="'+GT_TYPES[i][0]+'"'+(GT.type===GT_TYPES[i][0]?' class="on"':'')+'>'+GT_TYPES[i][1]+'</button>';
  h+='</div><div class="gw"><div class="mid"></div><div class="list" id="gtlist"></div></div>';
  h+='<button class="btn wide" id="gtgo" data-act="gtopen" style="margin-top:14px">افتح الموضع</button>';
  h+='<div class="note">العجلة بتوصل لأي سورة أو جزء أو حزب أو ربع أو صفحة من الـ٦٠٤ صفحة. الجزء والحزب والربع بيفتحوا على أول صفحة فيها الموضع.</div>';
  appEl.innerHTML=h;
  gtLoad();
}
function gtLoad(){
  var list=document.getElementById('gtlist'); if(!list) return;
  list.innerHTML='<div class="loader" style="padding:24px 0"><div class="spin"></div><div>بجهّز القايمة…</div></div>';
  gtBuild(GT.type).then(function(rows){
    GT.rows=rows;
    if(GT.idx>=rows.length) GT.idx=0;
    var out='', i;
    for(i=0;i<rows.length;i++) out+='<div class="wi'+(i===GT.idx?' on':'')+'" data-i="'+i+'">'+esc(rows[i].label)+'</div>';
    list.innerHTML=out;
    list.scrollTop=GT.idx*56;
    if(!list.__bound){
      list.__bound=1;
      var t=null;
      list.addEventListener('scroll',function(){
        clearTimeout(t);
        t=setTimeout(function(){
          var i2=Math.round(list.scrollTop/56);
          if(i2<0) i2=0; if(i2>GT.rows.length-1) i2=GT.rows.length-1;
          gtSelect(i2,false);
        },110);
      },{passive:true});
      list.addEventListener('click',function(e){
        var w=e.target.closest('.wi'); if(!w) return;
        var i3=+w.getAttribute('data-i');
        list.scrollTo({top:i3*56,behavior:'smooth'});
        gtSelect(i3,true);
      });
    }
  }).catch(function(){
    var l=document.getElementById('gtlist');
    if(l) l.innerHTML='<div class="empty">مش قادر أحمّل بيانات المواضع دلوقتي.</div>';
  });
}
function gtSelect(i,scroll){
  GT.idx=i;
  var list=document.getElementById('gtlist'); if(!list) return;
  var on=list.querySelector('.wi.on'); if(on) on.classList.remove('on');
  var w=list.querySelector('.wi[data-i="'+i+'"]');
  if(w) w.classList.add('on');
  if(scroll) list.scrollTo({top:i*56,behavior:'smooth'});
}

/* ---------------- التمرير التلقائي ---------------- */
var AS={on:false, raf:0, last:0, lock:null};
var AS_STEPS=[0.6,1,1.8,3];
var AS_NAMES=['بطيء','عادي','سريع','أسرع'];
function asSpeed(){ var v=Number(S.asSpeed)||1; return v; }
function asLabel(){ var i=AS_STEPS.indexOf(asSpeed()); return AS_NAMES[i<0?1:i]; }
function asPaint(){
  var b=document.getElementById('asbtn'), sp=document.getElementById('assp');
  if(b){ b.textContent=AS.on?'إيقاف':'تمرير تلقائي'; if(AS.on) b.classList.add('on'); else b.classList.remove('on'); }
  if(sp){ sp.hidden=!AS.on; sp.textContent=asLabel(); }
}
function asStart(){
  if(AS.on) return;
  AS.on=true; AS.last=0;
  asPaint();
  if(navigator.wakeLock && navigator.wakeLock.request){
    navigator.wakeLock.request('screen').then(function(l){ AS.lock=l; }).catch(function(){});
  }
  AS.raf=requestAnimationFrame(asTick);
  toast('التمرير شغّال — المس الشاشة توقفه');
}
function asStop(quiet){
  if(!AS.on) return;
  AS.on=false;
  if(AS.raf) cancelAnimationFrame(AS.raf);
  AS.raf=0;
  if(AS.lock){ try{ AS.lock.release(); }catch(e){} AS.lock=null; }
  asPaint();
  if(!quiet) toast('وقفت التمرير');
}
function asTick(ts){
  if(!AS.on) return;
  if(!AS.last) AS.last=ts;
  var dt=Math.min(0.12,(ts-AS.last)/1000); AS.last=ts;
  var before=window.scrollY, max=document.documentElement.scrollHeight-window.innerHeight;
  /* بنجمّع الكسور: ١٨ بكسل/ثانية معناها أقل من بكسل في الفريم، ولو نادينا
     scrollBy بكسر كل فريم الشاشة ما بتتحركش خالص */
  AS.acc=(AS.acc||0)+18*asSpeed()*dt;
  var step=Math.floor(AS.acc);
  if(step>0){ AS.acc-=step; window.scrollBy(0,step); }
  if(window.scrollY>=max-2){ asStop(true); toast('وصلت لآخر الصفحة'); return; }
  if(window.scrollY===before && before>=max-2){ asStop(true); return; }
  AS.raf=requestAnimationFrame(asTick);
}
(function(){
  function maybeStop(e){
    if(!AS.on) return;
    if(e.target && e.target.closest && e.target.closest('#asbtn,#assp')) return;
    asStop();
  }
  ['wheel','touchstart','pointerdown'].forEach(function(ev){ window.addEventListener(ev,maybeStop,{passive:true}); });
})();
function asButton(){ return '<button data-act="autoscroll" id="asbtn">تمرير تلقائي</button><button data-act="asspeed" id="assp" hidden>'+asLabel()+'</button>'; }

function qJumpTo(a){
  var el=document.querySelector('.qtext .ayah[data-i="'+a+'"]');
  if(!el) return;
  try{ el.scrollIntoView({block:'center'}); }catch(e){}
  el.classList.add('jump');
  setTimeout(function(){ el.classList.remove('jump'); },2200);
}


/* ============================ اختيار المكان ============================ */
var REPORT_FORM_URL='https://forms.gle/8sZ3Xpf5XozsKNzL9'; /* نموذج بلاغ الأخطاء — من غير عرض بريد المالك */
function cityResultsHTML(P,term){
  term=normAr(term); if(!term) return '';
  var out='', shown=0;
  for(var i=0;i<P.length&&shown<30;i++) for(var j=0;j<P[i].groups.length&&shown<30;j++){
    var g=P[i].groups[j];
    for(var k=0;k<g.cities.length&&shown<30;k++){
      var c=g.cities[k];
      if(normAr(c.n).indexOf(term)>-1||normAr(g.g).indexOf(term)>-1||normAr(P[i].c).indexOf(term)>-1){
        shown++;
        out+='<button type="button" data-act="pickcity" data-country="'+esc(P[i].c)+'" data-gov="'+esc(g.g||'')+'" data-city="'+esc(c.n)+'"><b>'+esc(c.n)+'</b><span>'+esc(g.g?g.g+' · ':'')+esc(P[i].c)+'</span></button>';
      }
    }
  }
  return out||'<div class="note">مفيش مدينة بالاسم ده في القائمة — جرّب اسم المحافظة أو أقرب مدينة كبيرة.</div>';
}
function bindCitySearch(inputId,resultsId){
  var inp=document.getElementById(inputId), box=document.getElementById(resultsId);
  if(!inp||!box) return;
  inp.addEventListener('input',function(){
    var term=inp.value;
    if(!normAr(term)){ box.innerHTML=(resultsId==='locResults'?'<div class="note">لسه ما كتبتش حاجة — ابدأ الكتابة فوق، أو دوس «استخدم موقعي الحالي».</div>':''); return; }
    places().then(function(P){ if(document.getElementById(resultsId)===box) box.innerHTML=cityResultsHTML(P,term); });
  });
}
function openLocSheet(msg){
  sheetEl.hidden=false;
  sheetEl.innerHTML='<div class="sheet-in"><button class="sheet-x" data-act="closesheet" aria-label="إغلاق">'+IC.close+'</button>'+
    '<h4>حدّد مكانك</h4>'+
    '<p class="small">'+esc(msg||'المواقيت والقبلة بتتحسب على مدينتك. مش هنفترض مدينة مكانك.')+'</p>'+
    (hasPlace()?'<p class="small">مدينتك الحالية: <b>'+esc(placeName())+'</b>'+(place().gov?' · '+esc(place().gov):'')+'</p>':'')+
    '<div style="display:grid;gap:8px;margin:12px 0"><button class="btn wide" data-act="geoloc">استخدم موقعي الحالي</button></div>'+
    '<label class="small"><b>اختر مدينتك</b> <span class="muted">— اكتب أول حروف المدينة أو المحافظة وهتظهر النتائج تحت على طول</span><input id="locSearch" class="locsearch" type="search" placeholder="ابحث عن مدينة أو محافظة… مثال: التل الكبير" aria-label="بحث عن مدينة" style="margin-top:6px"></label>'+
    '<div id="locResults" class="locresults"><div class="note">لسه ما كتبتش حاجة — ابدأ الكتابة فوق، أو دوس «استخدم موقعي الحالي».</div></div>'+
    '<div class="note">الخصوصية: موقعك الحالي بيتحسب على جهازك وبنقرّبه لأقرب مدينة في قائمة التطبيق — الإحداثيات الدقيقة مش بتتبعت لخدمة خرائط ولا بتتحفظ. اللي بيتحفظ على جهازك هو اسم المدينة وإحداثياتها التقريبية من القائمة. لو فعّلت تنبيهات Push، المدينة والإحداثيات بتتبعت لخادم التنبيهات. <a href="#/privacy">سياسة الخصوصية</a></div>'+
    '<button class="btn ghost wide" style="margin-top:10px" data-act="loclater">'+(hasPlace()?'إلغاء — خليك على '+esc(placeName()):'لاحقًا — أكمل من غير مواقيت')+'</button></div>';
  bindCitySearch('locSearch','locResults');
  var inp=document.getElementById('locSearch'); if(inp) setTimeout(function(){ try{inp.focus();}catch(e){} },50);
}
function maybeLocSheet(){
  if(hasPlace()) return;
  try{ if(sessionStorage.getItem('deenna.locLater')==='1') return; }catch(e){}
  setTimeout(function(){ if(!hasPlace() && sheetEl.hidden) openLocSheet(); },350);
}
function pickCity(country,gov,city){
  places().then(function(P){
    var p=setPlace(P,country,gov,city);
    if(!p){ toast('مش لاقي المدينة دي'); return; }
    closeSheet(); toast('مدينتك: '+p.city);
    try{ if(window.DeennaPush&&window.DeennaPush.sync) window.DeennaPush.sync(); }catch(e){}
    route();
  });
}

/* ============================ الخصوصية والبلاغ ============================ */
function viewPrivacy(){
  navBar('more');
  var h=topbar('سياسة الخصوصية','آخر تحديث: ٢٩ ديسمبر ٢٠٢٦ · نسخة '+APP_VERSION,{back:true});
  h+='<div class="card privacy">'+
  '<p>ديننا تطبيق ويب من غير حسابات ومن غير إعلانات. الصفحة دي بتقول بوضوح إيه بيتحفظ على جهازك وإيه بيطلع بره وامتى.</p>'+
  '<h4>بيتحفظ على جهازك بس (localStorage)</h4><ul>'+
  '<li>إعداداتك: المدينة المختارة وإحداثياتها التقريبية من قائمة التطبيق، طريقة الحساب، المظهر، أحجام الخط، تعديل اليوم الهجري، واختيارات الأصوات.</li>'+
  '<li>تقدمك: آخر موضع قراءة، علامات الصفحات، عدّادات الأذكار والتسبيح، العادات والورد والمحاسبة والحفظ ونتائج المسابقات.</li>'+
  '<li>نسخة مؤقتة من ملفات محتوى التطبيق (أذكار، أماكن، فهرس سور…) عشان يشتغل أوفلاين، وتلاوات نزّلتها بنفسك.</li></ul>'+
  '<p>البيانات دي مش بتتبعت لنا. تقدر تنزّلها نسخة احتياطية أو تمسحها من الإعدادات، ومسح بيانات المتصفح بيمسحها كلها.</p>'+
  '<h4>الموقع الجغرافي</h4><p>زرار «استخدم موقعي الحالي» بيطلب إذن المتصفح، وبيقارن إحداثياتك بقائمة مدن التطبيق <b>على جهازك نفسه</b> ويختار أقرب مدينة. الإحداثيات الدقيقة مش بتتحفظ ومش بتتبعت لأي خدمة خرائط أو تحويل عكسي (reverse geocode).</p>'+
  '<h4>إيه بيطلع بره جهازك وامتى</h4><ul>'+
  '<li><b>تنبيهات Push (اختيارية):</b> لو فعّلتها من صفحة الصلاة، بيتبعت لخادم التنبيهات: اشتراك الإشعارات، المدينة والإحداثيات التقريبية وطريقة الحساب والمنطقة الزمنية، اختيارات التنبيه، قائمة أيام صيام قادمة، ومعلومات جهاز عامة (نوع المتصفح/النظام ومقاس الشاشة). ده لازم عشان التنبيه يوصلك في وقته. إقفال التنبيهات بيطلب حذف الاشتراك من الخادم.</li>'+
  '<li><b>نموذج الاقتراحات/الشكاوى:</b> نموذج Google خارجي؛ اللي تكتبه هناك بيخضع لسياسة خصوصية جوجل وبيوصل لصاحب التطبيق.</li>'+
  '<li><b>صفحة «اسأل»:</b> سؤالك بيتحط في رابط بحث بيفتح موقعًا خارجيًا (دار الإفتاء/إسلام ويب/ابن باز/ابن عثيمين أو بحث جوجل مقصور عليهم). ديننا مش بيحفظ السؤال.</li>'+
  '<li><b>المحتوى والصوت من الإنترنت:</b> التلاوات ونطق الكلمات والتفسير وبيانات التجويد بتتجاب من مصادرها (mp3quran وway2quran وQuran.com وAlQuran Cloud) فبتشوف الخوادم دي عنوان IP بتاعك زي أي موقع.</li>'+
  '<li><b>إحصائيات الزيارات:</b> الموقع بيستخدم Google Analytics لعدّ الزيارات بشكل إجمالي.</li></ul>'+
  '<h4>الأطفال</h4><p>التطبيق مش بيجمع بيانات شخصية من الأطفال ولا بيطلب حسابًا.</p>'+
  '<h4>التواصل</h4><p>لأي سؤال عن الخصوصية أو طلب حذف بيانات تنبيهات: <a href="#/report">صفحة بلّغ عن خطأ</a>.</p></div>';
  
  appEl.innerHTML=h;
}
function viewReport(){
  navBar('more');
  var h=topbar('بلّغ عن خطأ','تصحيحك بيفرق',{back:true});
  h+='<div class="card"><div class="card-h"><span class="dot"></span>لقيت خطأ؟</div>'+
     '<p class="small">خطأ في نص آية أو ذكر أو فتوى، مواقيت مدينة، اسم محافظة، أو مشكلة في التطبيق — ابعته وهنراجعه من مصدره الأصلي.</p>'+
     '<a class="btn wide" style="display:block;text-align:center;text-decoration:none;margin-top:12px" href="'+REPORT_FORM_URL+'" target="_blank" rel="noopener">افتح نموذج البلاغ</a>'+
     '<div class="note">النموذج خارجي على Google Forms وبيتقبل البلاغ من غير تسجيل دخول ومن غير بريد إلكتروني — تقدر تبلغ من غير ما تقول إنت مين. اللي تكتبه بيروح لجوجل وصاحب التطبيق. خانة التواصل اختيارية لو حابب رد. ما تكتبش بيانات حساسة مش لازمة للبلاغ.</div></div>';
  
  appEl.innerHTML=h;
}

/* ============================ نسخة احتياطية ============================ */
function backupKeys(){
  var out=[], i, k;
  for(i=0;i<localStorage.length;i++){ k=localStorage.key(i);
    if(k&&k.indexOf('deenna.')===0&&k.indexOf('deenna.d.')!==0&&k!=='deenna.push.id') out.push(k);
  }
  return out.sort();
}
function exportBackup(){
  var data={app:'deenna',version:2,exportedAt:new Date().toISOString(),data:{}};
  backupKeys().forEach(function(k){ try{ data.data[k]=JSON.parse(localStorage.getItem(k)); }catch(e){ data.data[k]=localStorage.getItem(k); } });
  var blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
  var a=document.createElement('a'); a.href=URL.createObjectURL(blob);
  a.download='deenna-backup-'+todayKey()+'.json';
  document.body.appendChild(a); a.click();
  setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); },1500);
  toast('النسخة الاحتياطية نزلت ✓');
}
function importBackup(file){
  var r=new FileReader();
  r.onload=function(){
    try{
      var j=JSON.parse(String(r.result||''));
      if(!j||j.app!=='deenna'||!j.data||typeof j.data!=='object') throw new Error('bad');
      if(!confirm('استيراد النسخة دي هيستبدل بيانات ديننا الحالية على الجهاز. أكمل؟')) return;
      backupKeys().forEach(function(k){ localStorage.removeItem(k); });
      Object.keys(j.data).forEach(function(k){
        if(k.indexOf('deenna.')!==0||k.indexOf('deenna.d.')===0||k==='deenna.push.id') return;
        localStorage.setItem(k, typeof j.data[k]==='string'?j.data[k]:JSON.stringify(j.data[k]));
      });
      toast('تم الاستيراد ✓');
      setTimeout(function(){ location.reload(); },600);
    }catch(e){ toast('الملف ده مش نسخة احتياطية صالحة من ديننا'); }
  };
  r.readAsText(file);
}
function hijriToGregorian(hd,hm,hy){
  /* بحث ثنائي على تقويم أم القرى في المتصفح نفسه */
  function hnumRaw(d){
    try{ var p=new Intl.DateTimeFormat('en-u-ca-islamic-umalqura',{day:'numeric',month:'numeric',year:'numeric'}).formatToParts(new Date(d.getFullYear(),d.getMonth(),d.getDate(),12));
      var o={}; p.forEach(function(x){o[x.type]=+x.value;}); return o; }catch(e){ return null; }
  }
  var target=hy*372+hm*31+hd;
  var lo=new Date(1900,0,1).getTime(), hi=new Date(2100,0,1).getTime();
  for(var i=0;i<60;i++){
    var mid=new Date(Math.floor((lo+hi)/2/86400000)*86400000);
    var h=hnumRaw(mid); if(!h) return null;
    var v=h.year*372+h.month*31+h.day;
    if(v===target) return mid;
    if(v<target) lo=mid.getTime()+86400000; else hi=mid.getTime()-86400000;
    if(hi<lo) break;
  }
  return null;
}

function viewQibla(){
  navBar('prayer');
  if(!hasPlace()){
    appEl.innerHTML=topbar('اتجاه القبلة','',{back:true})+
      '<div class="card"><div class="card-h"><span class="dot"></span>حدّد مكانك الأول</div>'+
      '<p class="small">زاوية القبلة بتتحسب من مدينتك، ومش هنفترض مدينة مكانك.</p>'+
      '<div style="display:grid;gap:8px;margin-top:12px"><button class="btn wide" data-act="geoloc">استخدم موقعي الحالي</button>'+
      '<button class="btn ghost wide" data-act="locsheet">اختر مدينتك</button></div></div>';
    maybeLocSheet();
    return;
  }
  appEl.innerHTML=topbar('اتجاه القبلة','من '+placeName(),{back:true})+'<div id="qv"><div class="loader"><div class="spin"></div><div>بحسب الزاوية…</div></div></div>';
  ptReady().then(function(PT){
    var p=place(), b=PT.qibla(p.lat,p.lon);
    window.__qibla=b;
    var box=document.getElementById('qv'); if(!box) return;
    box.innerHTML='<div class="card"><div class="card-h"><span class="dot"></span>اتجاه القبلة من '+esc(p.city)+'</div>'+
      '<div class="rose"><div class="dir" id="dir"><div class="nd">▲</div></div><div class="deg" id="qdeg">'+arNum(Math.round(b))+'°</div>'+
      '<div class="ka">الكعبة</div><div class="lbl" id="qlbl">'+esc(PT.cardinal(b))+' — من الشمال، في اتجاه عقارب الساعة</div></div>'+
      '<button class="btn ghost wide" data-act="compass">تشغيل البوصلة</button>'+
      '<div class="note">الزاوية محسوبة من إحداثيات '+esc(p.city)+' إلى الكعبة. لو شغّلت البوصلة، السهم بيلف مع حركة الموبايل. <a href="#/prayer">المواقيت والقبلة معًا</a></div></div>';
  }).catch(function(){
    var box=document.getElementById('qv');
    if(box) box.innerHTML='<div class="empty">مش قادر أحسب زاوية القبلة دلوقتي.</div>';
  });
}
function viewNotFound(h){
  navBar('more');
  appEl.innerHTML=topbar('الصفحة مش موجودة','',{back:true})+
    '<div class="card notfound"><div class="big num">٤٠٤</div>'+
    '<p class="small">الرابط ده مش بيودي لقسم في ديننا'+(h?' (<bdi dir="ltr">#/'+esc(h)+'</bdi>)':'')+'. يمكن اتكتب غلط أو القسم اتنقل.</p>'+
    '<div style="display:grid;gap:8px;margin-top:14px">'+
    '<a class="btn wide" href="#/home">الرئيسية</a>'+
    '<a class="btn ghost wide" href="#/more">كل الأقسام</a>'+
    '<a class="btn ghost wide" href="#/report">بلّغ عن رابط مكسور</a></div></div>';
}

/* الإضافات التسع موزعة على أقسامها الطبيعية — مفيش صفحة تجميع.
   الروابط القديمة #/roadmap/... بتتحول لمواضعها الجديدة. */
var FEATURES={
  tilawa:{t:'مساعد تدريب التلاوة',sub:'القرآن الكريم',nav:'quran',mod:'RoadmapA',fn:'tilawa'},
  'khatma-plan':{t:'خطة الحفظ والختمة',sub:'القرآن الكريم',nav:'quran',mod:'RoadmapA',fn:'plan'},
  'prophets-stories':{t:'قصص الأنبياء والسيرة',sub:'القصص والسيرة',nav:'more',mod:'RoadmapB',fn:'stories'},
  'tafsir-search':{t:'بحث القرآن والتفسير',sub:'القرآن الكريم',nav:'quran',mod:'RoadmapB',fn:'search'},
  'ramadan-calendar':{t:'تقويم رمضان',sub:'الصيام',nav:'more',mod:'RoadmapC',fn:'ramadan'},
  zakat:{t:'حاسبة الزكاة',sub:'المزيد',nav:'more',mod:'RoadmapC',fn:'zakat'},
  'duas-need':{t:'أدعية بالحاجة',sub:'الأدعية',nav:'more',mod:'RoadmapC',fn:'duas'},
  english:{t:'English',sub:'Deenna',nav:'more',mod:'RoadmapC',fn:'english'}
};
var LEGACY_ROADMAP={tilawa:'tilawa',plan:'khatma-plan',adhkar:'adhkar',stories:'prophets-stories',search:'tafsir-search',ramadan:'ramadan-calendar',zakat:'zakat',duas:'duas-need',english:'english'};
function viewFeature(key){
  var f=FEATURES[key]; if(!f) return viewNotFound(key);
  navBar(f.nav);
  appEl.innerHTML=topbar(f.t,f.sub,{back:true})+'<div id="feat-body"></div>';
  var el=document.getElementById('feat-body');
  var m=window[f.mod];
  if(m&&m[f.fn]) m[f.fn](el); else el.innerHTML='<div class="card">القسم ده لسه بيجهز.</div>';
}

function route(){
  var hh=(location.hash||'').replace(/^#\/?/,'');
  var pp=hh.split('/'), rr=pp[0]||'home', aa=pp[1]||'';
  if(curDoor!==null && !EXIT_OK && !(rr==='adhkar' && +aa===curDoor)){
    var back='#/adhkar/'+curDoor;
    SKIP_HASH=back;
    location.hash=back;
    askExit('#/'+(hh||'home'));
    return;
  }
  if(EXIT_OK){ EXIT_OK=false; curDoor=null; }
  if(SKIP_HASH===location.hash){ SKIP_HASH=null; return; }
  stopTimers(); closeSheet(); compassOn=false;
  if(!ADHAN_AUTO && !/^#?\/?settings/.test(location.hash||'')) adhanStopPreview();
  var h=(location.hash||'').replace(/^#\/?/,'');
  var p=h.split('/'), r=p[0]||'home', a=p[1]||'';
  window.scrollTo(0,0);
  if(r!=='quran') qaStop();
  if(r==='' || r==='home') return viewHome();
  if(r==='more') return viewMore();
  if(r==='daily') return viewDaily();
  if(r==='track' || r==='muhasaba') return viewMuhasaba();
  if(r==='hifz') return a==='tree'?viewHifzTree():(a==='test'?startHifzTest():viewHifz());
  if(r==='hifz2') return viewHifz22(a);
  if(r==='roadmap'){ location.hash='#/'+(LEGACY_ROADMAP[a]||'more'); return; }
  if(r==='adhkar-audio'){ location.hash='#/adhkar'; return; } /* قسم الأذكار الصوتية اتشال: الرابط القديم يروح للأذكار */
  if(FEATURES[r]) return viewFeature(r);
  if(r==='surahs') return viewSurahIndex22();
  if(r==='asbab') return viewAsbab(a?+a:0);
  if(r==='mut') return viewMut(a?+a:0);
  if(r==='maw') return viewMaw();
  if(r==='habits') return viewHabits();
  if(r==='stats') return viewStats();
  if(r==='ramadan') return viewRamadan();
  if(r==='wird') return a==='khamsa'?viewKhamsa():(a==='today'?viewWirdToday():viewWird());
  if(r==='nafs') return viewNafs();
  if(r==='izni'){ navBar('more'); if(window.DeennaIzni) return window.DeennaIzni.render(); return viewNotFound(h); }
  if(r==='dua') return viewDua();
  if(r==='quran') return a?viewSurah(a):viewQuran();
  if(r==='quran-scroll') return a?viewSurahScroll(a):viewQuran();
  if(r==='search') return viewQSearch();
  if(r==='goto') return viewGoto();
  if(r==='mushaf') return viewMushaf(a);
  if(r==='mushafs'||r==='mushaf-page'){ navBar('quran'); if(window.DeennaMushafs) return window.DeennaMushafs.render(); return viewNotFound(h); }
  if(r==='adhkar'){ if(a&&/-istidrak$/.test(a)) return viewDoor(parseInt(a,10),true); return a?viewDoor(a):viewAdhkar(); }
  if(r==='tasbih') return viewTasbih();
  if(r==='prayer') return viewPrayer();
  if(r==='qibla') return viewQibla();
  if(r==='learn') return a?viewLesson(a):viewLearn();
  if(r==='stories') return viewStories();
  if(r==='story') return viewStory(a);
  if(r==='seerah') return viewSeerah(a);
  if(r==='quiz') return a==='hifz'?startHifzTest():(a?startQuiz(a):viewQuiz());
  if(r==='fasting') return viewFasting();
  if(r==='kids'){ navBar('more'); if(window.DeennaKids) return window.DeennaKids.render(); return viewNotFound(h); }
  if(r==='women'){ navBar('more'); if(window.DeennaWomen) return window.DeennaWomen.render(); return viewNotFound(h); }
  if(r==='sheikhs') return viewSheikhs();
  if(r==='ask') return viewAsk();
  if(r==='course') return a?viewCourseLesson(a):viewCourse();
  if(r==='silsila') return a?viewSilsila(a):viewSilsilaIndex();
  if(r==='names') return viewNames();
  if(r==='riyad') return viewRiyad(a);
  if(r==='arbaeen') return a?viewHadith(a):viewArbaeen();
  if(r==='ruqya') return viewRuqya();
  if(r==='sources') return viewSources();
  if(r==='privacy') return viewPrivacy();
  if(r==='report') return viewReport();
  if(r==='settings') return viewSettings();
  if(r==='notifications') return viewNotifications();
  if(r==='baqara'){ navBar('quran'); if(window.DeennaV221) return window.DeennaV221.renderBaqara(); return viewNotFound(h); }
  if(r==='notebook'){ navBar('more'); if(window.DeennaV200) return a?window.DeennaV200.renderNoteEdit(a):window.DeennaV200.renderNotebook(); return viewNotFound(h); }
  if(r==='qada'){ navBar('more'); if(window.DeennaV200) return window.DeennaV200.renderQada(); return viewNotFound(h); }
  if(r==='favorites'){ navBar('more'); if(window.DeennaV200) return window.DeennaV200.renderFavorites(); return viewNotFound(h); }
  if(r==='money'){ navBar('more'); if(window.DeennaV200) return window.DeennaV200.renderMoney(); return viewNotFound(h); }
  if(r==='works') return viewWorks();
  if(r==='install'){ location.hash='#/settings'; return; }
  /* صفحات إضافات القرآن (deenna-quran-plus.js): مسجلة هنا عشان اللينك
     المباشر والـrefresh ما يطلعوش ٤٠٤. الملف الإضافي بيتحمّل بعدنا،
     فلو لسه ما وصلش بنستنى رسمه عند تحميله، ولو ما وصلش خالص
     (اتحجب/فشل) بنرجع لصفحة «مش موجودة» بصراحة بعد مهلة. */
  if(r==='quran-plus'||r==='tafsir-trans'||r==='reciters-all'||r==='radio'){
    navBar('quran');
    if(window.__QP&&window.__QP.render){ window.__QP.render(); return; }
    var qpHash=location.hash;
    setTimeout(function(){ if(location.hash===qpHash&&!(window.__QP&&window.__QP.render)) viewNotFound(h); },1500);
    return;
  }
  return viewNotFound(h);
}
function dhikrPaint(door,idx,c){
  var v=dhikrState(door,idx);
  var el=document.getElementById('dc-'+door+'-'+idx);
  var arc=document.getElementById('dr-'+door+'-'+idx);
  if(el) el.textContent=(v>=c?'✓':arNum(v));
  if(arc) arc.style.strokeDashoffset=(119.4*(1-(c?Math.min(1,v/c):0))).toFixed(1);
  var card=document.querySelector('.dh[data-door="'+door+'"][data-idx="'+idx+'"]');
  if(card) card.classList.toggle('done',v>=c);
  var btn=document.querySelector('.dhring[data-door="'+door+'"][data-idx="'+idx+'"]');
  if(btn) btn.classList.toggle('on',v>=c);
  var ctls=document.querySelectorAll('[data-act="dhundo"][data-door="'+door+'"][data-idx="'+idx+'"],[data-act="dhreset"][data-door="'+door+'"][data-idx="'+idx+'"]');
  for(var i=0;i<ctls.length;i++) ctls[i].disabled=!(v>0);
  var prog=document.querySelector('.doorbar .prog');
  if(prog){
    adhkarData().then(function(A){
      var d=null,j,done=0;
      for(j=0;j<A.length;j++) if(A[j].id===door) d=A[j];
      if(!d) return;
      var _ist=(curIstidrak===door), _o=_ist?istidrakOrder(d):d.items.map(function(_,j2){return j2;});
      for(j=0;j<_o.length;j++) if(dhikrState(door,_o[j])>=d.items[_o[j]].c) done++;
      curDoor=(done>=_o.length)?null:door;
      prog.innerHTML='خلصت <b class="num">'+arNum(done)+'</b> من <b class="num">'+arNum(_o.length)+'</b> ذكر'+(_ist?' في الاستدراك':' النهاردة');
    });
  }
}
function dhikrUndo(door,idx,c){
  var v=dhikrState(door,idx);
  if(v<=0) return;
  setDhikr(door,idx,v-1);
  if(curDoor===null) curDoor=door;
  dhikrPaint(door,idx,c);
  toast('رجعت عدّة — بقى '+arNum(v-1));
}
function dhikrResetOne(door,idx,c){
  if(dhikrState(door,idx)<=0) return;
  setDhikr(door,idx,0);
  if(curDoor===null) curDoor=door;
  dhikrPaint(door,idx,c);
  toast('اتصفّر عدّاد الذكر');
}
function dhikrResetAll(door){
  if(!confirm('تصفير عدّادات المجموعة دي كلها لليوم؟')) return;
  adhkarData().then(function(A){
    var d=null,j;
    for(j=0;j<A.length;j++) if(A[j].id===door) d=A[j];
    if(!d) return;
    var _ist=(curIstidrak===door);
    var _idx=_ist?istidrakOrder(d):d.items.map(function(_,j2){return j2;});
    for(j=0;j<_idx.length;j++) setDhikr(door,_idx[j],0);
    curDoor=door;
    viewDoor(door,_ist);
    toast('اتصفّرت المجموعة — ابدأ من جديد');
  });
}
function dhikrTap(door,idx,c){
  var v=dhikrState(door,idx);
  if(v>=c){ toast('خلصت الذكر ده ✓'); return; }
  curDoor=door;
  v=Math.min(c,v+1);
  setDhikr(door,idx,v);
  haptic(12);
  dhikrPaint(door,idx,c);
  if(v>=c){
    haptic([16,40,16]);
    var card=document.querySelector('.dh[data-door="'+door+'"][data-idx="'+idx+'"]');
    if(card) card.classList.add('done');
    var btn=document.querySelector('.dhring[data-door="'+door+'"][data-idx="'+idx+'"]');
    if(btn) btn.classList.add('on');
    toast('تمّ ✓');
    dhikrSetCheck(door);
  }
}
/* خلص كل أذكار المجموعة؟ نبارك له باسم المجموعة */
function dhikrSetCheck(door){
  adhkarData().then(function(A){
    var d=null, i, j;
    for(i=0;i<A.length;i++) if(A[i].id===door) d=A[i];
    if(!d) return;
    for(j=0;j<d.items.length;j++){ if(dhikrState(door,j)<d.items[j].c){
      if(curIstidrak===door && istidrakDone(d)){ curDoor=null; viewDoor(door,true); showSetDone('استدراك '+d.title); }
      else curDoor=door;
      return; } }
    curDoor=null;
    viewDoor(door,curIstidrak===door);
    showSetDone(d.title);
  });
}
function showSetDone(title){
  haptic([16,40,16,40,16]);
  sheetEl.hidden=false;
  sheetEl.innerHTML='<div class="sheet-in dhdone">'+
    '<div class="dd-mark">✓</div>'+
    '<div class="dd-t">أنهيت '+esc(title)+'</div>'+
    '<div class="dd-s">جزاكم الله خيرًا</div>'+
    '<button class="btn" data-act="closesheet" style="width:100%;margin-top:16px">تمام</button></div>';
}
/* خروج من مجموعة لسه ما خلصتش */
function installSteps(){
  var ua=navigator.userAgent||'';
  var ios=/iPad|iPhone|iPod/.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  if(ios) return ['افتح الصفحة في متصفح سفاري (مش من جوه كروم ولا فيسبوك).',
                  'اضغط زرار المشاركة (المربع اللي فيه سهم لفوق) في شريط سفاري تحت.',
                  'اختار «إضافة إلى الشاشة الرئيسية» وبعدين «إضافة».'];
  if(/Android/i.test(ua)) return ['افتح الصفحة في كروم.',
                  'اضغط قائمة النقط الثلاث ⋮ فوق على اليمين.',
                  'اختار «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية»، وبعدين «تثبيت».'];
  return ['في كروم على الكمبيوتر: اضغط أيقونة التثبيت الصغيرة في شريط العنوان.',
          'لو مش ظاهرة: القائمة ⋮ ← «حفظ ومشاركة» ← «تثبيت الصفحة».'];
}
function installHelp(){
  var s=installSteps(), out='';
  for(var i=0;i<s.length;i++) out+=arNum(i+1)+'. '+esc(s[i])+'<br>';
  sheetEl.hidden=false;
  sheetEl.innerHTML='<div class="sheet-in">'+
    '<div class="dd-t">تثبيت ديننا على الشاشة الرئيسية</div>'+
    '<div class="dd-s">'+out+'</div>'+
    '<div style="display:flex;gap:8px;margin-top:16px"><button class="btn" data-act="closesheet" style="flex:1">تمام</button></div>'+
    '</div>';
}
try{ window.__deennaInstall={help:installHelp,steps:installSteps,hasPrompt:function(){return !!deferredPrompt;}}; }catch(e){}
var exitRemainPos=null;
function askExit(target){
  var door=curDoor;
  adhkarData().then(function(A){
    var d=null,i;
    for(i=0;i<A.length;i++) if(A[i].id===door) d=A[i];
    /* v212: لو المجموعة خلصت فعلًا مفيش تحذير خروج */
    if(!d || doorAllDone(d)){ EXIT_OK=true; curDoor=null; location.hash=target; return; }
    var remain=doorRemainingPos(d);
    exitRemainPos=remain.length?remain[0]:null;
    sheetEl.hidden=false;
    sheetEl.innerHTML='<div class="sheet-in">'+
      '<div class="dd-t">متأكد إنك عايز تخرج؟</div>'+
      '<div class="dd-s">لسه باقي '+arNum(remain.length)+' ذكر ما خلصش في '+esc(d.title)+'. اللي عدّيته محفوظ، وتقدر ترجع تكمّل من نفس المكان.</div>'+
      '<div style="display:flex;gap:8px;margin-top:16px">'+
        '<button class="btn" data-act="exitok" data-href="'+esc(target)+'" style="flex:1">خروج</button>'+
        '<button class="btn ghost" data-act="exitremain" style="flex:1">أكمل الذكر الناقص</button>'+
      '</div></div>';
  }).catch(function(){ EXIT_OK=true; curDoor=null; location.hash=target; });
}
document.addEventListener('click',function(e){
  try{
    if(e.target.closest && (e.target.closest('[data-act]') || e.target.closest('a[href^="#/"]') || e.target.closest('.nav a') || e.target.closest('.hcard'))) tapSfx();
  }catch(_e){}
  var t=e.target.closest('[data-act]');
  if(t){
    var act=t.getAttribute('data-act');
    if(act==='back'){ if(window.deennaGoBack) deennaGoBack(); else location.hash='#/home'; return; }
    if(act==='autoscroll'){ AS.on?asStop():asStart(); return; }
    if(act==='asspeed'){ var si=AS_STEPS.indexOf(asSpeed()); S.asSpeed=AS_STEPS[(si+1)%AS_STEPS.length]; saveS(); asPaint(); toast('سرعة التمرير: '+asLabel()); return; }
    if(act==='qsmode'){ QS.mode=t.getAttribute('data-m'); var hi=document.getElementById('qshint'); if(hi) hi.textContent=QS_HINT[QS.mode];
      var bs=document.querySelectorAll('#qsmode button'); for(var bi=0;bi<bs.length;bi++){ if(bs[bi].getAttribute('data-m')===QS.mode) bs[bi].classList.add('on'); else bs[bi].classList.remove('on'); }
      if(QS.q) qsGo(0); return; }
    if(act==='gttype'){ GT.type=t.getAttribute('data-t'); GT.idx=0;
      var gb=document.querySelectorAll('#gtmode button'); for(var gi=0;gi<gb.length;gi++){ if(gb[gi].getAttribute('data-t')===GT.type) gb[gi].classList.add('on'); else gb[gi].classList.remove('on'); }
      gtLoad(); return; }
    if(act==='gtopen'){ if(!GT.rows.length) return; asStop(true); location.hash=GT.rows[GT.idx].href; return; }
    if(act==='go'){ location.hash=t.getAttribute('data-href'); return; }
    if(act==='closesheet'){ closeSheet(); return; }
    if(act==='qdl'){ dlSheet(+t.getAttribute('data-sid')); return; }
    if(act==='qdlgo'){ dlGo(+t.getAttribute('data-sid'),+t.getAttribute('data-bytes')); return; }
    if(act==='qdldel'){ dlDel(+t.getAttribute('data-sid')); return; }
    if(act==='qp'){ qaToggle(+t.getAttribute('data-sid')); return; }
    if(act==='qsheet'){ openReciterSheet(); return; }
    if(act==='qprec'){ setReciter(t.getAttribute('data-rid')); closeSheet(); return; }
    if(act==='qptoggle'){ qaToggle(QA.sid); return; }
    if(act==='qpstop'){ qaStop(); return; }
    if(act==='qpseek'){ qaSeek(e); return; }
    if(act==='sfx'){ S.sfx=(S.sfx!==true); saveS(); toast(S.sfx?'صوت النقر مفتوح':'صوت النقر مقفول'); if(S.sfx) tapSfx(); viewSettings(); return; }
    if(act==='hap'){ S.haptic=(S.haptic===false)?true:false; saveS(); toast(S.haptic?'الاهتزاز مفتوح':'الاهتزاز مقفول'); if(S.haptic) haptic(30); viewSettings(); return; }
    if(act==='kahf'){
      var kv=!kahfOn();
      try{ localStorage.setItem('deenna.kahf', kv?'1':'0'); }catch(e){}
      try{ if(window.DeennaPush && window.DeennaPush.sync) window.DeennaPush.sync(); }catch(e){}
      toast(kv?'تذكير الكهف مفتوح':'تذكير الكهف مقفول');
      viewSettings(); return;
    }
    if(act==='khadd'){
      var kk=khState(), kk1=t.getAttribute('data-k'), kk2=+t.getAttribute('data-v')||1;
      kk.c[kk1]=(kk.c[kk1]||0)+kk2; if(kk1==='quran') kk.qlast=kk2; khSave(); haptic(10); viewKhamsa(); return;
    }
    if(act==='khundo'){
      var ku=khState(), ku1=t.getAttribute('data-k');
      ku.c[ku1]=Math.max(0,(ku.c[ku1]||0)-(ku1==='quran'?(ku.qlast||1):1)); khSave(); viewKhamsa(); return;
    }
    if(act==='khqunit'){
      var kq=khState(); kq.qu=t.getAttribute('data-v'); khSave(); viewKhamsa(); return;
    }
    if(act==='khtarget'){
      var kt=khState(), kt1=t.getAttribute('data-k'), kt2=+t.getAttribute('data-v')||1;
      kt.t[kt1]=kt2; khSave(); toast('الهدف بقى '+arNum(kt2)); viewKhamsa(); return;
    }
    if(act==='wirdtap'){
      var k=t.getAttribute('data-k'), nn=+t.getAttribute('data-n');
      var d=P.wirdDay||{}; var vv=(d[k]||0);
      vv=(vv+1>nn)?0:vv+1;
      d[k]=vv;
      P.wirdDay=d; saveP();
      viewWirdToday(); return;
    }
    if(act==='qline'){ var v=(S.qline||3)+(+t.getAttribute('data-d'))*0.2; S.qline=Math.min(4,Math.max(2.2,Math.round(v*10)/10)); saveS(); applyTheme();
      if(location.hash.indexOf('settings')>-1) viewSettings(); return; }
    if(act==='qalign'){ S.qalign=(S.qalign==='justify')?'right':'justify'; saveS(); applyTheme();
      if(location.hash.indexOf('settings')>-1) viewSettings(); return; }
    if(act==='dhsize'){ S.dhsize=Math.min(28,Math.max(15,(S.dhsize||19)+(+t.getAttribute('data-d')))); saveS(); applyTheme();
      if(location.hash.indexOf('settings')>-1) viewSettings(); else if(location.hash.indexOf('adhkar')>-1) route(); return; }
    if(act==='pmset'){ var _pg=+t.getAttribute('data-page'); pmSet(_pg,+t.getAttribute('data-s'),+t.getAttribute('data-a')); haptic(12); toast('اتحفظت — «كمّل من هنا» هتلاقيها في الرئيسية'); route(); return; }
    if(act==='pmdel'){ pmDel(+t.getAttribute('data-page')); toast('شيلت العلامة'); route(); return; }
    if(act==='pmsethere'){
      var _ay=document.querySelectorAll('.qtext .ayah'), _pick=null, _q;
      for(_q=0;_q<_ay.length;_q++){ var _r=_ay[_q].getBoundingClientRect(); if(_r.bottom>90){ _pick=_ay[_q]; break; } }
      if(!_pick){ toast('مش لاقي مكان في الصفحة'); return; }
      var _s=+_pick.getAttribute('data-sid'), _a=+_pick.getAttribute('data-i');
      pageOfVerse(_s,_a).then(function(pp){ pmSet(pp,_s,_a); haptic(12); toast('اتحفظت صفحة '+arNum(pp)); route(); });
      return;
    }
    if(act==='mshstyle'){ S.msh=(t.getAttribute('data-v')==='plain'?'plain':'paper'); saveS();
      toast('شكل صفحة المصحف: '+(S.msh==='plain'?'عادي':'صفحة مصحف'));
      if(location.hash.indexOf('settings')>-1) viewSettings(); return; }
    if(act==='qsize'){ S.qsize=Math.min(34,Math.max(19,(isFinite(+S.qsize)?+S.qsize:26)+(+t.getAttribute('data-d'))*2)); saveS();
      var qt=document.getElementById('qt'); if(qt) qt.style.fontSize=S.qsize+'px'; else toast('حجم الخط: '+arNum(S.qsize));
      if(location.hash.indexOf('settings')>-1) viewSettings(); return; }
    if(act==='retry'){ route(); return; }
    if(act==='name'){ openName(t.getAttribute('data-i')); return; }
    if(act==='shareapp'){ shareApp(); return; }
    if(act==='notif-perm'){
      if(window.DeennaPush&&window.DeennaPush.enable){ window.DeennaPush.enable().then(function(){ viewNotifications(); },function(){ viewNotifications(); }); }
      else if('Notification' in window){ Notification.requestPermission().then(function(){ viewNotifications(); }); }
      return; }
    if(act==='notif-native'){ try{ if(window.DeennaNative&&DeennaNative.openSetup) DeennaNative.openSetup(); }catch(e){} return; }
    if(act==='notif-test'){ try{ if(window.__DHIKR) window.__DHIKR.fire(true); }catch(e){} return; }
    if(act==='notif-dhmins'){
      try{ var _d=dhikrSettings(); _d.mins=+t.getAttribute('data-v')||15;
        var _raw=JSON.parse(localStorage.getItem('deenna.dhikrReminders')||'{}')||{};
        _raw.on=_d.on; _raw.mins=_d.mins; _raw.quiet=_d.quiet; _raw.dnd=_d.dnd;
        localStorage.setItem('deenna.dhikrReminders',JSON.stringify(_raw)); }catch(e){}
      syncNotifBridge(); viewNotifications(); return; }
    if(act==='notif-toggle'){
      var _k=t.getAttribute('data-k');
      if(_k==='adhan'){ S.adhan=(S.adhan===false); saveS(); if(S.adhan===false) adhanStopPreview(); }
      else if(_k==='pre') flagSet('deenna.push.pre',!flagGet('deenna.push.pre',true));
      else if(_k==='morning') flagSet('deenna.push.morning',!flagGet('deenna.push.morning',true));
      else if(_k==='evening') flagSet('deenna.push.evening',!flagGet('deenna.push.evening',true));
      else if(_k==='friday') flagSet('deenna.friday.reminder',!flagGet('deenna.friday.reminder',true));
      else if(_k==='fasting') flagSet('deenna.push.fasting',!flagGet('deenna.push.fasting',true));
      else if(_k==='dhikr'||_k==='dhquiet'||_k==='dnd'){
        try{ var _dd=dhikrSettings();
          if(_k==='dhikr') _dd.on=!_dd.on; else if(_k==='dhquiet') _dd.quiet=!_dd.quiet; else _dd.dnd=!_dd.dnd;
          var _r2=JSON.parse(localStorage.getItem('deenna.dhikrReminders')||'{}')||{};
          _r2.on=_dd.on; _r2.mins=_dd.mins; _r2.quiet=_dd.quiet; _r2.dnd=_dd.dnd;
          localStorage.setItem('deenna.dhikrReminders',JSON.stringify(_r2));
          if(window.__DHIKR&&window.__DHIKR.set) window.__DHIKR.set(_dd);
        }catch(e){}
      }
      syncNotifBridge(); viewNotifications(); return; }
    if(act==='share'){ shareDhikr(+t.getAttribute('data-door'),+t.getAttribute('data-idx')); return; }
    if(act==='dhikr'){ dhikrTap(+t.getAttribute('data-door'),+t.getAttribute('data-idx'),+t.getAttribute('data-c')); return; }
    if(act==='dhundo'){ dhikrUndo(+t.getAttribute('data-door'),+t.getAttribute('data-idx'),+t.getAttribute('data-c')); return; }
    if(act==='dhreset'){ dhikrResetOne(+t.getAttribute('data-door'),+t.getAttribute('data-idx'),+t.getAttribute('data-c')); return; }
    if(act==='dhresetall'){ dhikrResetAll(+t.getAttribute('data-door')); return; }
    if(act==='exitok'){ EXIT_OK=true; closeSheet(); location.hash=(t.getAttribute('data-href')||'#/home'); return; }
    if(act==='exitremain'){ var _d=curDoor; closeSheet(); if(_d!==null){ if(exitRemainPos!==null) doorPos[_d]=exitRemainPos; viewDoor(_d); window.scrollTo(0,0); } return; }
    if(act==='tbpreset'){ return; }
    if(act==='tbadd'){
      var txt=prompt('اكتب الذكر اللي عايز تضيفه');
      if(txt===null) return;
      txt=(txt||'').trim(); if(!txt) return;
      var num=prompt('العدد المطلوب؟ (مثلاً 33 أو 100)', '33');
      if(num===null) return;
      var cnt=parseInt(num,10); if(!cnt||cnt<1) cnt=33; if(cnt>1000) cnt=1000;
      var arr=store.get('deenna.tbc',[]);
      if(arr.length>=8){ toast('الحد الأقصى ٨ أذكار'); return; }
      arr.push({t:txt.slice(0,80),n:cnt});
      store.set('deenna.tbc',arr);
      var c2=store.get('deenna.tb',{p:0,n:0}); c2.p=5+arr.length-1; c2.n=0; store.set('deenna.tb',c2);
      viewTasbih(); return;
    }
    if(act==='tbdel'){
      var j=+t.getAttribute('data-i');
      var arr2=store.get('deenna.tbc',[]);
      arr2.splice(j,1); store.set('deenna.tbc',arr2);
      var c3=store.get('deenna.tb',{p:0,n:0}); c3.p=0; c3.n=0; store.set('deenna.tb',c3);
      viewTasbih(); return;
    }
    if(act==='tbreset'){ store.set('deenna.tb',{p:store.get('deenna.tb',{p:0}).p,n:0}); viewTasbih(); return; }
    if(act==='vplay'){
      var box=document.getElementById('vbox'); if(!box) return;
      var id=box.getAttribute('data-yt');
      box.innerHTML='<div class="vframe"><iframe src="https://www.youtube-nocookie.com/embed/'+encodeURIComponent(id)+'?rel=0" '+
        'title="فيديو الدرس" loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" '+
        'allowfullscreen frameborder="0"></iframe></div>';
      return;
    }
    if(act==='sildone'){ silToggle(t.getAttribute('data-t'),t.getAttribute('data-v')); return; }
    if(act==='silnext'){ silOpenNext(t.getAttribute('data-t')); return; }
    if(act==='coursedone'){
      var cid=t.getAttribute('data-id'); var d=courseDone(); d[cid]=true; saveP();
      toast('تم ✓ الدرس اللي بعده اتفتح'); location.hash='#/course'; return;
    }
    if(act==='cq'){
      var box=t.parentNode; var okk=(+t.getAttribute('data-j'))===(+t.getAttribute('data-a'));
      quizSnd(okk);                    // الصوت الأول، وبعدين التلوين
      var ans=box.querySelector('.cqa');
      t.classList.add(okk?'right':'wrong');
      if(ans){ ans.hidden=false; }
      haptic(okk?[12,30,12]:18);
      return;
    }
    if(act==='asktopic'){ var qe=document.getElementById('askq'); if(qe){ qe.value=t.getAttribute('data-t'); qe.focus(); } return; }
    if(act==='askgo'){
      var q=askQuery();
      if(q.length<3){ toast('اكتب سؤالك الأول'); return; }
      var src=ASK_SRC[+t.getAttribute('data-i')];
      if(src) window.open(src.u(q),'_blank','noopener');
      return;
    }
    if(act==='calnav'){
      var st=hMonthStart(fastAnchor), step=+t.getAttribute('data-d');
      if(st){
        var nd;
        if(step>0){
          var h0=hnum(st), d=new Date(st);
          for(var k=0;k<32;k++){ d.setDate(d.getDate()+1); var hh=hnum(d); if(!hh||hh.m!==h0.m||hh.y!==h0.y) break; }
          nd=d;
        } else { nd=new Date(st.getFullYear(),st.getMonth(),st.getDate()-1); }
        fastAnchor=nd;
      }
      var w=document.getElementById('calwrap'); if(w) w.innerHTML=drawFastingCal();
      return;
    }
    if(act==='compass'){ startCompass(); return; }
    if(act==='refreshprayer'){ drawPrayer(); return; }
    if(act==='geoloc'){ useMyLocation(); return; }
    if(act==='locsheet'){ openLocSheet(); return; }
    if(act==='loclater'){ try{ sessionStorage.setItem('deenna.locLater','1'); }catch(e){} closeSheet(); return; }
    if(act==='pickcity'){ pickCity(t.getAttribute('data-country'),t.getAttribute('data-gov'),t.getAttribute('data-city')); return; }
    if(act==='hijriadj'){ S.hijriAdj=+t.getAttribute('data-v')||0; saveS(); toast('اليوم الهجري: '+hijriTxt()); route(); return; }
    if(act==='backup'){ exportBackup(); return; }
    if(act==='convg'){
      var gi=document.getElementById('convG'), go=document.getElementById('convGOut');
      if(gi&&gi.value&&go){ var pp=gi.value.split('-'); var gd=new Date(+pp[0],+pp[1]-1,+pp[2],12);
        go.textContent=arNum(gd.getDate())+'/'+arNum(gd.getMonth()+1)+'/'+arNum(gd.getFullYear())+' م = '+hijriTxt(gd)+(S.hijriAdj?' (بتعديلك الحالي)':''); }
      else if(go) go.textContent='اختار تاريخ ميلادي الأول.';
      return; }
    if(act==='convh'){
      var hd=+((document.getElementById('convHd')||{}).value), hm=+((document.getElementById('convHm')||{}).value), hy=+((document.getElementById('convHy')||{}).value);
      var ho=document.getElementById('convHOut');
      if(ho){ var res=(hd>=1&&hd<=30&&hm>=1&&hm<=12&&hy>=1300&&hy<=1600)?hijriToGregorian(hd,hm,hy):null;
        if(res){ var adj=new Date(res); adj.setDate(adj.getDate()-(S.hijriAdj||0));
          ho.textContent=arNum(hd)+'/'+arNum(hm)+'/'+arNum(hy)+' هـ = '+arNum(adj.getDate())+'/'+arNum(adj.getMonth()+1)+'/'+arNum(adj.getFullYear())+' م'+(S.hijriAdj?' (بتعديلك الحالي)':''); }
        else ho.textContent='اتأكد من اليوم والشهر والسنة الهجرية.'; }
      return; }
    if(act==='lcat'){ learnCat=t.getAttribute('data-c'); data('learn').then(function(L){
        var cs=document.querySelectorAll('#lchips .chip');
        for(var i=0;i<cs.length;i++) cs[i].classList.toggle('on',cs[i].getAttribute('data-c')===learnCat);
        drawLessons(L);
      }); return; }
    if(act==='stab'){ var q=t.getAttribute('data-t')==='q';
      var a1=document.getElementById('stab-q'), a2=document.getElementById('stab-s');
      if(a1) a1.classList.toggle('hide',!q); if(a2) a2.classList.toggle('hide',q);
      var bs=document.querySelectorAll('[data-act="stab"]');
      for(var i=0;i<bs.length;i++) bs[i].classList.toggle('on',bs[i]===t);
      return; }
    if(act==='tjtog'){
      if(S.tajweed){ S.tajweed=false; saveS(); viewSettings(); toast('ألوان التجويد مقفولة'); return; }
      toast('بننزّل بيانات التجويد…');
      tjLoad().then(function(){ S.tajweed=true; saveS(); viewSettings(); toast('ألوان التجويد اتفتحت ✓'); })
        .catch(function(){ S.tajweed=false; saveS(); viewSettings(); toast('مش قدرنا ننزّل بيانات التجويد — جرّب وانت متصل'); });
      return;
    }
    if(act==='ans'){ answer(+t.getAttribute('data-i')); return; }
    if(act==='nextq'){ QZ.i++; renderQuiz(); return; }
    if(act==='theme'){ S.theme=t.getAttribute('data-v')||'light'; saveS(); applyTheme(); viewSettings(); return; }
    if(act==='intro'){
      S.intro=(S.intro!==true); saveS();               // true = sound on
      if(S.intro){ introMarkDone(); }
      toast(S.intro?'صوت الافتتاح مفتوح':'صوت الافتتاح مقفول');
      viewSettings(); return;
    }
    if(act==='adprev'){ adhanPlayKey(t.getAttribute('data-k')); return; }
    if(act==='adhanstop'){ adhanStopPreview(); return; }
    if(act==='trk'){ muhToggle(trackDay(new Date()),t.getAttribute('data-k')); return; }
    if(act==='muh'){ muhToggle(t.getAttribute('data-d'),t.getAttribute('data-k')); return; }
    if(act==='naw'){ nawToggle(t.getAttribute('data-d'),t.getAttribute('data-k')); return; }
    if(act==='hab'){ habToggle(t.getAttribute('data-d'),t.getAttribute('data-k')); return; }
    if(act==='habadd'){ var hbi=document.getElementById('habNew'); habAdd(hbi?hbi.value:''); return; }
    if(act==='habdel'){ habDel(t.getAttribute('data-k')); return; }
    if(act==='muhday'){ muhDaySheet(t.getAttribute('data-d')); return; }
    if(act==='ramper'){
      var RP=ramStore(); var mm=RP.mode; var step=(mm==='pages')?1:5;
      var cur=(RP.per&&RP.per[mm])||20;
      cur=Math.max(step,Math.min(mm==='pages'?60:200,cur+(+t.getAttribute('data-d'))*step));
      RP.per=RP.per||{}; RP.per[mm]=cur; ramSave(RP); viewRamadan(); return;
    }
    if(act==='rammode'){ var RM=ramStore(); RM.mode=t.getAttribute('data-m'); ramSave(RM); viewRamadan(); return; }
    if(act==='ramdone'){ var RD=ramStore(); var rdi=ramInfo().day; if(RD.done[rdi]) delete RD.done[rdi]; else RD.done[rdi]=1;
      ramSave(RD); haptic(12); viewRamadan(); return; }
    if(act==='hfpre'){ var hi=+t.getAttribute('data-i'), hp=HIFZ_PRESETS[hi];
      var hb0=HIFZ_SEL||hifzGet()||{s1:78,a1:1,s2:114,a2:0,per:5};
      HIFZ_SEL={s1:hp[1],a1:1,s2:hp[2],a2:0,per:hb0.per||5,unit:hb0.unit||'ayah'}; hifzSetup(); return; }
    if(act==='hfper'){ var hb1=HIFZ_SEL||hifzGet()||{s1:78,a1:1,s2:114,a2:0,per:5};
      HIFZ_SEL={s1:hb1.s1,a1:hb1.a1||1,s2:hb1.s2,a2:hb1.a2||0,per:+t.getAttribute('data-n'),unit:t.getAttribute('data-u')||'ayah'}; hifzSetup(); return; }
    if(act==='hfstart'){ var hs=HIFZ_SEL||{s1:78,a1:1,s2:114,a2:0,per:5};
      var old=hifzGet();
      hifzSet({s1:hs.s1,a1:hs.a1||1,s2:hs.s2,a2:hs.a2||0,per:hs.per||5,unit:hs.unit||'ayah',
        done:(old&&old.done)||{}, rep:(old&&old.rep)||{}, log:(old&&old.log)||{}, start:(old&&old.start)||trackDay(new Date())});
      HIFZ_SEL=null; HIFZ_EXTRA=0; HIFZ_CONFIRM=0; viewHifz(); toast(old?'تم تعديل الخطة ✓':'بدأت الخطة ✓'); return; }
    if(act==='hfedit'){ HIFZ_SEL=null; HIFZ_CONFIRM=0; hifzSetup(hifzGet()); return; }
    if(act==='hfreset'){ if(!HIFZ_CONFIRM){ HIFZ_CONFIRM=1; hifzSetup(); return; } hifzClear(); return; }
    if(act==='hfundo'){ hifzUndo(); return; }
    if(act==='hfextra'){ HIFZ_EXTRA=1; viewHifz(); return; }
    if(act==='hfplay'){ hfPlay(+t.getAttribute('data-s'),+t.getAttribute('data-a'),t); return; }
    if(act==='hfsurah'){ location.hash='#/quran/'+t.getAttribute('data-s'); return; }
    if(act==='hfdone'){ hifzDone(t.getAttribute('data-k')); return; }
    if(act==='hfrep'){ hifzRep(t.getAttribute('data-k')); return; }
    if(act==='hfhide'){ var hk=t.getAttribute('data-k'), hb=document.getElementById('hf-'+hk.replace(':','-')); if(hb) hb.classList.add('hid'); return; }
    if(act==='hfshow'){ var hk2=t.getAttribute('data-k'), hb2=document.getElementById('hf-'+hk2.replace(':','-')); if(hb2) hb2.classList.remove('hid'); return; }
    if(act==='adpick'){ adhanStopPreview(); S.adhanPick=t.getAttribute('data-k'); saveS(); viewSettings(); toast('الأذان: '+adhanName(S.adhanPick)); return; }
    if(act==='adhtog'){
      S.adhan=(S.adhan===false); saveS();
      if(S.adhan===false){ adhanStopPreview(); toast('الأذان وقت الصلاة مقفول'); }
      else { adhanUnlock(); toast('الأذان وقت الصلاة مفتوح'); }
      viewSettings(); return;
    }
    if(act==='adhanresume'){ adhanResume(); return; }
    if(act==='qsnd'){
      S.qsnd=(S.qsnd===false); saveS();                 // true = sound on
      toast(S.qsnd!==false?'صوت الإجابات مفتوح':'صوت الإجابات مقفول');
      viewSettings(); return;
    }
    if(act==='apkpage'){
      window.open(UPTODOWN_URL,'_blank','noopener'); return;
    }
    if(act==='install'){
      if(deferredPrompt){ try{ deferredPrompt.prompt(); }catch(e){} deferredPrompt=null; return; }
      installHelp(); return;
    }
    if(act==='clear'){ if(confirm('متأكد إنك عايز تمسح المحفوظات؟')){ P={lastRead:null,tasbih:{},dhikr:{},quiz:{}}; saveP(); store.set('deenna.tb',{p:0,n:0}); store.set('deenna.silsila',{}); toast('اتمسحت'); } return; }
    return;
  }
  var wd=e.target.closest('.qtext .w, .msh-ln .w');
  if(wd){
    if(wd.closest('.msh-ln')) openWordSheet(+wd.getAttribute('data-sid'),+wd.getAttribute('data-i'),+wd.getAttribute('data-w'),wd.textContent);
    else waPlay(+wd.getAttribute('data-sid'),+wd.getAttribute('data-i'),+wd.getAttribute('data-w'),wd);
    return; }
  var ay=e.target.closest('.ayah');
  if(ay){ openAyah(+ay.getAttribute('data-sid'),+ay.getAttribute('data-i')); }
});
window.addEventListener('beforeinstallprompt',function(e){ e.preventDefault(); deferredPrompt=e;
  if(location.hash.indexOf('settings')>-1){ try{ viewSettings(); }catch(e2){} } });
window.addEventListener('appinstalled',function(){ deferredPrompt=null; try{ toast('ديننا اتثبت على الشاشة الرئيسية'); }catch(e){} });
window.addEventListener('online',function(){ toast('رجع الاتصال ✓'); });
window.addEventListener('offline',function(){ toast('مفيش إنترنت — التطبيق شغال من المحفوظ'); });
applyTheme();
bindIntro();
bindAdhan();
window.addEventListener('hashchange',route);
if('serviceWorker' in navigator){
  /* أول ما نسخة جديدة من الـ service worker تاخد التحكم، نعمل reload مرة واحدة
     عشان الصفحة تشتغل بأحدث app.js بدل ما تفضل على النسخة القديمة المحفوظة. */
  var swReloaded=false, swHadCtrl=!!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange',function(){
    if(!swHadCtrl){ swHadCtrl=true; return; }
    /* إعادة التحميل بس لما المستخدم يدوس «تحديث» (deenna-update.js)،
       مش لوحده في نص ما هو بيقرأ أو بيصلّي */
    var accepted=false;
    try{ accepted=!!sessionStorage.getItem('deenna.updateAccepted'); }catch(e){}
    if(!accepted) return;
    if(swReloaded) return;
    swReloaded=true;
    try{ location.reload(); }catch(e){}
  });
  /* نطلب من الـ service worker يصلّح أي ملف ناقص في الكاش. ده اللي بيخلّي
     التطبيق يرجع يشتغل أوفلاين حتى لو أول تحميل ما كملش. */
  var swRepair=function(){
    if(!navigator.onLine) return;
    var ctrl=navigator.serviceWorker.controller;
    if(ctrl){ try{ ctrl.postMessage({deenna:'repair'}); }catch(e){} }
  };
  window.addEventListener('load',function(){
    navigator.serviceWorker.register('sw.js').then(function(reg){
      if(navigator.onLine && reg.active){ try{ reg.active.postMessage({deenna:'repair'}); }catch(e){} }
    }).catch(function(){});
  });
  window.addEventListener('online',swRepair);
}
/* ديننا v2.2 — وضع الحفظ والتسميع: تكرار، إخفاء تدريجي، تسجيل ومقارنة،
   ورد حفظ يومي، تذكير مراجعة، بطاقات متشابهات. التسجيل على الجهاز فقط. */
(function(){
'use strict';
var SKEY='deenna.hifz22';
function st(){ try{return JSON.parse(localStorage.getItem(SKEY)||'{}')||{};}catch(e){return {};} }
function save(o){ try{localStorage.setItem(SKEY,JSON.stringify(o));}catch(e){} }
var cur={s:112,a:1,hide:0,rep:3,repDone:0,test:false,revealed:{}};
var rec={mr:null,chunks:[],url:null,stream:null,timer:null,sec:0};
var aud=null;
function today(){ var d=new Date(); return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate(); }
function esc2(t){ return (typeof esc==='function')?esc(t):String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;'); }
function num(n){ return (typeof arNum==='function')?arNum(n):String(n); }

window.viewHifz22=function(arg){
  navBar('more');
  var o=st(); if(o.s) cur.s=o.s; if(o.a) cur.a=o.a;
  if(arg && /^\d+-\d+$/.test(arg)){ var p=arg.split('-'); cur.s=+p[0]; cur.a=+p[1]; }
  cur.test=false; cur.hide=0; cur.repDone=0; cur.revealed={};
  render();
};
function render(){
  var o=st(), log=o.log||{}, t=log[today()]||{n:0};
  var goal=o.goal||5, streak=0, d=new Date();
  while(true){ var k=d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();
    if(log[k]&&log[k].n>0){streak++; d.setDate(d.getDate()-1);} else break; if(streak>365)break; }
  var due=revisionDue(o);
  var h=topbar('الحفظ والتسميع','كرر · اخفي · سجّل · قارن',{back:true});
  h+='<div class="hz22-hero"><div class="hz22-geo"></div><div class="hz22-hero-t">وِرد الحفظ اليومي</div>'+
     '<div class="hz22-hero-s">حفظت النهاردة '+num(t.n)+' من '+num(goal)+' آيات'+(streak?' · سلسلة '+num(streak)+' يوم':'')+'</div>'+
     '<div class="hz22-bar"><i style="width:'+Math.min(100,Math.round(t.n*100/Math.max(1,goal)))+'%"></i></div>'+
     '<div class="hz22-goal">هدف اليوم: '+[3,5,10].map(function(g){
        return '<button class="hz22-chip'+(goal===g?' on':'')+'" data-hz="goal" data-g="'+g+'">'+num(g)+' آيات</button>';}).join('')+'</div></div>';
  if(due.length){
    h+='<div class="card hz22-rev"><div class="card-h"><span class="dot"></span>مراجعة مستحقة النهاردة</div>'+
       due.slice(0,6).map(function(x){ return '<button class="hz22-chip" data-hz="goto" data-s="'+x.s+'" data-a="'+x.a+'">سورة '+esc2(x.name||x.s)+' · آية '+num(x.a)+'</button>'; }).join(' ')+
       '<div class="note">المراجعة بتتجدول بعد يوم، ثم ٣، ثم ٧، ثم ١٤ يوم من الحفظ.</div></div>';
  }
  h+='<div class="card"><div class="card-h"><span class="dot"></span>اختار الآية</div>'+
     '<div class="hz22-pick"><select id="hz-surah" aria-label="السورة"></select>'+
     '<select id="hz-ayah" aria-label="الآية"></select></div>'+
     '<div id="hz-ayah-box" class="hz22-ayah">لحظة…</div>'+
     '<div class="hz22-row">'+
       '<button class="btn gold" data-hz="play">▶ اسمع القارئ</button>'+
       '<button class="btn ghost" data-hz="repeat">كرر '+num(cur.rep)+' مرات</button>'+
       '<select id="hz-rep" aria-label="عدد التكرار">'+[1,3,5,10].map(function(n){
          return '<option value="'+n+'"'+(cur.rep===n?' selected':'')+'>'+num(n)+'×</option>';}).join('')+'</select>'+
     '</div><div class="note" id="hz-rep-note"></div>'+
     '<div class="hz22-row"><span class="hz22-lbl">الإخفاء التدريجي:</span>'+
       ['النص كامل','اخفي الربع','اخفي النص','اخفي الكل'].map(function(x,i){
         return '<button class="hz22-chip'+(cur.hide===i?' on':'')+'" data-hz="hide" data-h="'+i+'">'+x+'</button>';}).join('')+
     '</div><div class="note">اضغط على أي كلمة مخفية عشان تظهرها.</div></div>';
  h+='<div class="card"><div class="card-h"><span class="dot"></span>سجّل صوتك وقارن</div>'+
     '<div class="note">هنطلب إذن الميكروفون عشان تسجل صوتك، والتسجيل على جهازك بس، ومش بيتبعت لأي مكان. لو رفضت الإذن أو ما ظهرش: دوس علامة القفل جنب لينك الموقع، اختار الأذونات، فعّل الميكروفون «سماح»، وبعدين حدّث الصفحة وجرّب تاني. التصحيح التلقائي بالتجويد لسه قيد الدراسة عشان ما نقولش حكم غلط على التلاوة.</div>'+
     '<div class="hz22-row"><button class="btn gold" id="hz-rec" data-hz="rec">● ابدأ التسجيل</button>'+
     '<span id="hz-rec-t" class="num"></span></div>'+
     '<div id="hz-rec-box"></div>'+
     '<div class="hz22-row"><button class="btn ghost" data-hz="compare">قارن: القارئ ثم صوتي</button></div></div>';
  h+='<div class="card"><div class="card-h"><span class="dot"></span>اختبار التسميع</div>'+
     '<div class="note">هنخفي النص كله، سمّع من حفظك وسجّل، وبعدين اكشف النص وقيّم نفسك بصراحة.</div>'+
     '<div class="hz22-row"><button class="btn gold" data-hz="test">ابدأ التسميع (إخفاء النص)</button>'+
     '<button class="btn ghost" data-hz="reveal">اكشف النص</button></div>'+
     '<div class="hz22-row"><span class="hz22-lbl">تقييمي:</span>'+
       ['متقن','جيد','محتاج مراجعة'].map(function(x){return '<button class="hz22-chip" data-hz="grade" data-g="'+x+'">'+x+'</button>';}).join('')+
     '</div><div class="note" id="hz-grade-note"></div></div>';
  h+='<div class="card"><div class="card-h"><span class="dot"></span>بطاقات المتشابهات</div>'+
     '<div id="hz-mut" class="note">بجيب بطاقة من متشابهات السورة دي…</div>'+
     '<div class="hz22-row"><a class="btn ghost" href="#/mut/'+cur.s+'">كل متشابهات السورة</a>'+
     '<a class="btn ghost" href="#/hifz">خطة الحفظ الكاملة</a></div></div>';
  h+='<div class="card"><div class="card-h"><span class="dot"></span>تذكير المراجعة</div>'+
     '<div class="note">فعّل تنبيه يومي بوقت المراجعة. التنبيه بيشتغل والتطبيق مفتوح أو مثبّت على الشاشة الرئيسية؛ الإشعارات والتطبيق مقفول محتاجة نسخة المتجر.</div>'+
     '<div class="hz22-row"><input type="time" id="hz-rem-time" value="'+esc2(o.remTime||'20:00')+'">'+
     '<button class="btn ghost" data-hz="rem">'+(o.remOn?'التذكير مفعّل ✓':'فعّل التذكير')+'</button></div></div>';
  appEl.innerHTML=h;
  fillPickers(); loadAyah(); loadMut(); bind();
}
function revisionDue(o){
  var out=[], now=Date.now(), items=o.items||{};
  Object.keys(items).forEach(function(k){ var it=items[k];
    if(it && it.due && it.due<=now && !it.doneToday) out.push(it); });
  return out.sort(function(a,b){return a.due-b.due;});
}
function fillPickers(){
  qmeta().then(function(Q){
    var ss=document.getElementById('hz-surah'); if(!ss) return;
    ss.innerHTML=Q.meta.map(function(m,i){
      return '<option value="'+(i+1)+'"'+(cur.s===i+1?' selected':'')+'>'+num(i+1)+' · '+esc2(m.name)+'</option>';}).join('');
    fillAyahs(Q);
  }).catch(function(){});
}
function fillAyahs(Q){
  var sa=document.getElementById('hz-ayah'); if(!sa||!Q) return;
  var cnt=Q.meta[cur.s-1].count, out='';
  for(var i=1;i<=cnt;i++) out+='<option value="'+i+'"'+(cur.a===i?' selected':'')+'>آية '+num(i)+'</option>';
  sa.innerHTML=out;
}
function ayahHtml(text){
  var words=String(text||'').split(/\s+/).filter(Boolean);
  var hideN = cur.test? words.length : Math.round(words.length*[0,.25,.5,1][cur.hide]);
  return words.map(function(w,i){
    var hid = i>=words.length-hideN && !cur.revealed[i];
    return '<span class="hz22-w'+(hid?' hid':'')+'" data-hz="word" data-i="'+i+'">'+esc2(w)+'</span>';
  }).join(' ')+' <span class="an">'+num(cur.a)+'</span>';
}
function loadAyah(){
  surahText(cur.s).then(function(ay){
    var box=document.getElementById('hz-ayah-box'); if(!box) return;
    cur.text=(ay||[])[cur.a-1]||'';
    box.innerHTML=ayahHtml(cur.text);
  }).catch(function(){
    var box=document.getElementById('hz-ayah-box');
    if(box) box.textContent='مش قادر أحمّل الآية دلوقتي — محتاج اتصال أول مرة.';
  });
}
function loadMut(){
  var box=document.getElementById('hz-mut'); if(!box) return;
  if(typeof mutData!=='function'){ box.textContent='المتشابهات موجودة في قسم علوم القرآن.'; return; }
  mutData().then(function(D){
    var rows=(D.e||[]).filter(function(e){return e.s===cur.s;}).slice(0,3);
    if(!rows.length){ box.innerHTML='مفيش مواضع متشابهة مسجّلة للسورة دي في «أسرار التكرار» للكرماني.'; return; }
    box.innerHTML=rows.map(function(e){
      return '<div class="hz22-mutcard">'+esc2(e.t||e.text||e.q||'')+
        (e.a?'<div class="note">آية '+num(e.a)+'</div>':'')+'</div>';}).join('')+
        '<div class="note">المصدر: أسرار التكرار للكرماني.</div>';
  }).catch(function(){ box.textContent='مش قادر أجيب المتشابهات دلوقتي.'; });
}
function reciterUrl(){
  try{ return ayahAudioUrl(reciter().id,cur.s,cur.a); }catch(e){ return null; }
}
function playReciter(times,done){
  var url=reciterUrl();
  if(!url){ toast('القارئ الحالي مش متاح آية-آية، اختار عبد الباسط أو الحصري أو المنشاوي من القرآن'); if(done)done(); return; }
  if(aud){ aud.pause(); }
  aud=new Audio(url); var left=times;
  aud.addEventListener('ended',function(){
    left--; cur.repDone=times-left;
    var n=document.getElementById('hz-rep-note');
    if(n) n.textContent='خلصت '+num(cur.repDone)+' من '+num(times)+' تكرارات';
    if(left>0){ aud.currentTime=0; aud.play().catch(function(){}); }
    else if(done) done();
  });
  aud.play().catch(function(){ toast('مش قادر أشغّل الصوت دلوقتي'); });
}
function toggleRec(){
  var btn=document.getElementById('hz-rec');
  if(rec.mr && rec.mr.state==='recording'){ rec.mr.stop(); return; }
  if(!navigator.mediaDevices || !window.MediaRecorder){
    toast('التسجيل مش مدعوم في المتصفح ده'); return; }
  var _rb=document.getElementById('hz-rec-box'); if(_rb) _rb.innerHTML='<div class="note">هنطلب إذن الميكروفون عشان تسجل صوتك، والتسجيل على جهازك بس</div>';
  navigator.mediaDevices.getUserMedia({audio:true}).then(function(stream){
    rec.stream=stream; rec.chunks=[]; rec.sec=0;
    rec.mr=new MediaRecorder(stream);
    rec.mr.ondataavailable=function(e){ if(e.data.size) rec.chunks.push(e.data); };
    rec.mr.onstop=function(){
      clearInterval(rec.timer);
      stream.getTracks().forEach(function(t){t.stop();});
      if(rec.url) URL.revokeObjectURL(rec.url);
      rec.url=URL.createObjectURL(new Blob(rec.chunks,{type:rec.mr.mimeType||'audio/webm'}));
      if(btn) btn.textContent='● سجّل تاني';
      var box=document.getElementById('hz-rec-box');
      if(box) box.innerHTML='<div class="note">تسجيلك ('+num(rec.sec)+' ثانية):</div>'+
        '<audio controls playsinline src="'+rec.url+'" style="width:100%"></audio>';
    };
    rec.mr.start();
    if(btn) btn.textContent='■ وقّف التسجيل';
    rec.timer=setInterval(function(){ rec.sec++;
      var t=document.getElementById('hz-rec-t'); if(t) t.textContent=num(rec.sec)+' ث'; },1000);
  }).catch(function(){ toast('محتاج إذن الميكروفون عشان تسجّل. لو رفضت الإذن أو ما ظهرش: دوس علامة القفل جنب لينك الموقع، اختار الأذونات، فعّل الميكروفون «سماح»، وبعدين حدّث الصفحة وجرّب تاني.'); });
}
function grade(g){
  var o=st(); o.log=o.log||{}; o.items=o.items||{};
  var t=o.log[today()]||{n:0}; 
  var key=cur.s+':'+cur.a, it=o.items[key]||{s:cur.s,a:cur.a,stage:0};
  qmeta().then(function(Q){ it.name=Q.meta[cur.s-1].name; finish(); }).catch(finish);
  function finish(){
    if(g==='متقن'){ it.stage=Math.min(4,(it.stage||0)+1); t.n=(t.n||0)+1; }
    else if(g==='جيد'){ it.stage=Math.max(1,it.stage||1); }
    else { it.stage=0; }
    var days=[1,3,7,14,30][it.stage]||1;
    it.due=Date.now()+days*86400000; it.grade=g; it.at=Date.now();
    o.items[key]=it; o.log[today()]=t; o.s=cur.s; o.a=cur.a; save(o);
    var n=document.getElementById('hz-grade-note');
    if(n) n.textContent='اتسجل تقييمك «'+g+'» — المراجعة الجاية بعد '+num(days)+' يوم بإذن الله.';
    toast('ربنا يثبّت حفظك ✓');
  }
}
function bind(){
  var box=document.getElementById('hz-ayah-box');
  if(box) box.addEventListener('click',function(e){ var w=e.target.closest('.hz22-w'); if(w){ cur.revealed[+w.getAttribute('data-i')]=1; loadAyah(); } });
  appEl.querySelectorAll('[data-hz]').forEach(function(el){
    el.addEventListener('click',function(){
      var act=el.getAttribute('data-hz');
      if(act==='goal'){ var o=st(); o.goal=+el.getAttribute('data-g'); save(o); render(); }
      else if(act==='goto'){ cur.s=+el.getAttribute('data-s'); cur.a=+el.getAttribute('data-a');
        cur.hide=0; cur.test=false; render(); }
      else if(act==='play') playReciter(1);
      else if(act==='repeat'){ var r=document.getElementById('hz-rep');
        cur.rep=r?+r.value:3; playReciter(cur.rep); }
      else if(act==='hide'){ cur.hide=+el.getAttribute('data-h'); cur.test=false; cur.revealed={}; render(); }
      else if(act==='word'){ cur.revealed[+el.getAttribute('data-i')]=1; loadAyah(); }
      else if(act==='rec') toggleRec();
      else if(act==='compare'){
        if(!rec.url){ toast('سجّل صوتك الأول'); return; }
        playReciter(1,function(){ new Audio(rec.url).play().catch(function(){}); });
      }
      else if(act==='test'){ cur.test=true; cur.revealed={}; loadAyah();
        toast('النص مخفي — سمّع من حفظك'); }
      else if(act==='reveal'){ cur.test=false; cur.hide=0; cur.revealed={}; render(); }
      else if(act==='grade') grade(el.getAttribute('data-g'));
      else if(act==='rem'){
        var o2=st(), inp=document.getElementById('hz-rem-time');
        o2.remTime=inp?inp.value:'20:00'; o2.remOn=!o2.remOn; save(o2);
        if(o2.remOn && window.Notification && Notification.permission==='default')
          Notification.requestPermission().catch(function(){});
        toast(o2.remOn?'اتفعّل تذكير المراجعة الساعة '+o2.remTime:'اتقفل التذكير');
        render();
      }
    });
  });
  var ss=document.getElementById('hz-surah'), sa=document.getElementById('hz-ayah');
  if(ss) ss.addEventListener('change',function(){ cur.s=+ss.value; cur.a=1; cur.hide=0; cur.test=false;
    var o=st(); o.s=cur.s; o.a=1; save(o); render(); });
  if(sa) sa.addEventListener('change',function(){ cur.a=+sa.value; cur.hide=0; cur.test=false;
    var o=st(); o.a=cur.a; save(o); render(); });
}
/* تذكير مراجعة داخل التطبيق */
setInterval(function(){
  var o=st(); if(!o.remOn) return;
  var d=new Date(), hm=('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2);
  if(hm===o.remTime && o.remLast!==today()){
    o.remLast=today(); save(o);
    var due=revisionDue(o).length;
    var msg=due?('عندك '+num(due)+' آيات مراجعة مستحقة النهاردة'):'وقت ورد الحفظ والمراجعة';
    if(window.Notification && Notification.permission==='granted')
      try{ new Notification('ديننا — المراجعة',{body:msg}); }catch(e){}
    toast(msg);
  }
},30000);
})();

/* فهرس سور كلاسيكي — تنفيذ أصلي مستوحى من تطبيقات المصحف */
(function(){
'use strict';
var BK='deenna.bookmark22';
function bk(){ try{return JSON.parse(localStorage.getItem(BK)||'null');}catch(e){return null;} }
function kaaba(){return '<svg viewBox="0 0 40 34" class="hz22-ic" aria-hidden="true"><path d="M6 12 L20 5 L34 12 L34 29 L6 29 Z" fill="#20242a"/><path d="M6 12 L20 18 L34 12 L34 17 L20 23 L6 17 Z" fill="#c9a227"/><path d="M20 18 L20 29" stroke="#454b54" stroke-width="1.4"/></svg>';}
function dome(){return '<svg viewBox="0 0 40 34" class="hz22-ic" aria-hidden="true"><path d="M20 3 C25 8 29 11 29 17 L11 17 C11 11 15 8 20 3Z" fill="#1d8a5f"/><rect x="8" y="17" width="24" height="12" rx="2" fill="#e9e2cf"/><rect x="17" y="21" width="6" height="8" fill="#116149"/><circle cx="20" cy="3" r="1.8" fill="#c9a227"/></svg>';}
window.viewSurahIndex22=function(){
  navBar('quran');
  appEl.innerHTML=topbar('فهرس السور','اضغط الشريط الأحمر لحفظ علامتك',{back:true})+'<div class="note">بجيب الفهرس…</div>';
  Promise.all([qmeta(),data('pages')]).then(function(res){
    var Q=res[0],PG=res[1],pageOf={};
    PG.forEach(function(r){ if(!pageOf[r[1]]) pageOf[r[1]]=r[0]; });
    var b=bk();
    var h=topbar('فهرس السور','١١٤ سورة · مكية ومدنية · رقم الصفحة',{back:true});
    if(b) h+='<a class="hz22-continue" href="#/quran/'+b.s+'">🔖 كمّل من علامتك: سورة '+esc(b.name||b.s)+' · صفحة '+arNum(b.page||pageOf[b.s]||1)+'</a>';
    h+='<div class="hz22-index"><div class="hz22-ihead"><span>الصفحة</span><span>السورة</span><span>آياتها</span><span>رقمها</span></div>';
    Q.meta.forEach(function(m,i){
      var n=i+1, madani=(m.type==='مدنية'), marked=b&&b.s===n;
      h+='<div class="hz22-irow'+(marked?' marked':'')+'">'+
        '<a class="hz22-ipage num" href="#/mushaf/s'+n+'">'+arNum(pageOf[n]||1)+'</a>'+
        '<a class="hz22-iname" href="#/quran/'+n+'~1">'+esc(m.name)+'</a>'+
        '<span class="hz22-icount">'+(madani?dome():kaaba())+'<small>'+(madani?'مدنية':'مكية')+' · '+arNum(m.count)+'</small></span>'+
        '<span class="hz22-inum num">'+arNum(n)+'</span>'+
        '<button class="hz22-ribbon'+(marked?' on':'')+'" data-bk="'+n+'" data-name="'+esc(m.name)+'" data-page="'+(pageOf[n]||1)+'" aria-label="علامة سورة '+esc(m.name)+'"></button></div>';
    });
    h+='</div><div class="note">أيقونة الكعبة للسور المكية والقبة الخضراء للمدنية. العلامة بتتحفظ على جهازك.</div>';
    appEl.innerHTML=h;
    appEl.querySelectorAll('[data-bk]').forEach(function(el){
      el.addEventListener('click',function(){
        var cur=bk(), n=+el.getAttribute('data-bk');
        if(cur&&cur.s===n){ localStorage.removeItem(BK); toast('شيلت العلامة'); }
        else{ localStorage.setItem(BK,JSON.stringify({s:n,name:el.getAttribute('data-name'),page:+el.getAttribute('data-page'),at:Date.now()}));
          toast('اتحفظت علامتك عند سورة '+el.getAttribute('data-name')+' 🔖'); }
        viewSurahIndex22();
      });
    });
  }).catch(function(){ appEl.innerHTML=topbar('فهرس السور','',{back:true})+'<div class="note">مش قادر أجيب الفهرس دلوقتي.</div>'; });
};
})();

route();
})();
