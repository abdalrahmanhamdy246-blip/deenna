/* ديننا — تطبيق ويب يعمل من المتصفح ويُثبَّت على الشاشة الرئيسية */
(function(){
'use strict';

/* ============================ أدوات ============================ */
var appEl = document.getElementById('app');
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
function haptic(ms){ try{ if(navigator.vibrate) navigator.vibrate(ms||12); }catch(e){} }

/* ============================ حالة ============================ */
var S = store.get('deenna.settings', { theme:'light', qsize:26, city:'assiut' });
var P = store.get('deenna.progress', { lastRead:null, tasbih:{}, dhikr:{}, quiz:{} });
function saveS(){ store.set('deenna.settings', S); }
function saveP(){ store.set('deenna.progress', P); }
function applyTheme(){ document.documentElement.setAttribute('data-theme', S.theme==='dark'?'dark':'light');
  var m=document.querySelector('meta[name="theme-color"]'); if(m) m.setAttribute('content', S.theme==='dark'?'#0a1310':'#0f4635'); }

/* ============================ بيانات ============================ */
var DCACHE = {};
function data(name){
  if(DCACHE[name]) return Promise.resolve(DCACHE[name]);
  return fetch(name+'.json').then(function(r){
    if(!r.ok) throw new Error('http '+r.status);
    return r.json();
  }).then(function(j){ DCACHE[name]=j; return j; });
}
function loader(txt){
  appEl.innerHTML='<div class="loader"><div class="spin"></div><div>'+esc(txt||'جاري التحميل…')+'</div></div>';
}
function fail(){
  appEl.innerHTML='<div class="empty">مش قادر أحمّل البيانات دلوقتي.<br><span class="tiny">اتأكد من الاتصال بالإنترنت، وبعد أول فتح هيشتغل أوفلاين.</span></div>';
}

/* ============================ طبقة بيانات القرآن ============================ */
var QM=null, QP={};
function qmeta(){ return QM? Promise.resolve(QM) : data('qmeta').then(function(j){ QM=j; return j; }); }
function partOf(sid){ for(var i=0;i<QM.parts.length;i++){ if(sid>=QM.parts[i][0] && sid<=QM.parts[i][1]) return i+1; } return 1; }
function qpart(p){ if(QP[p]) return Promise.resolve(QP[p]); return data('q'+p).then(function(a){ QP[p]=a; return a; }); }
function surahText(sid){ return qmeta().then(function(m){ var p=partOf(sid); return qpart(p).then(function(arr){ return arr[sid-m.parts[p-1][0]]; }); }); }
function globalAyah(m,sid,idx){ var g=0; for(var i=0;i<sid-1;i++) g+=m.meta[i].count; return g+idx; }
function tafsirFor(sid,idx){
  return qmeta().then(function(m){
    var g=globalAyah(m,sid,idx), tp=(sid<=77)?1:2;
    function fromApi(){
      return fetch('https://api.alquran.cloud/v1/ayah/'+g+'/ar.muyassar').then(function(r){ return r.json(); })
        .then(function(j){ return (j && j.data && j.data.text) || ''; });
    }
    return data('t'+tp).then(function(o){ return o[String(g)] || fromApi(); }).catch(fromApi);
  });
}

/* ============================ الأماكن والمواقيت ============================ */
var PLACES=null;
function places(){ return PLACES? Promise.resolve(PLACES) : data('places').then(function(j){ PLACES=j; return j; }); }
var DEFAULT_PLACE={gov:'أسيوط', city:'أسيوط', lat:27.1809, lon:31.1837};
function place(){ return (S.place && S.place.lat)? S.place : DEFAULT_PLACE; }
function placeName(){ return place().city; }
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
  var p=place();
  return ptReady().then(function(PT){
    var t=PT.prayerTimes(new Date(), p.lat, p.lon, methodKey());
    if(t){ t.lat=p.lat; t.lon=p.lon; t.method=methodKey(); }
    return t;
  });
}

/* ============================ أيقونات ============================ */
var IC = {
  home:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 11.2 12 4l8 7.2V20a1 1 0 0 1-1 1h-4.6v-6H9.6v6H5a1 1 0 0 1-1-1z" stroke-linejoin="round"/></svg>',
  more:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/></svg>',
  quran:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v15H6.5A2.5 2.5 0 0 0 4 20.5z" stroke-linejoin="round"/><path d="M8 7h7M8 10.5h5"/></svg>',
  adhkar:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="3.2"/><path d="M12 3v2.4M12 18.6V21M3 12h2.4M18.6 12H21M5.6 5.6l1.7 1.7M16.7 16.7l1.7 1.7M18.4 5.6l-1.7 1.7M7.3 16.7l-1.7 1.7" stroke-linecap="round"/></svg>',
  prayer:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 3.5c2.2 2.6 3.3 4.6 3.3 6.2a3.3 3.3 0 0 1-6.6 0c0-1.6 1.1-3.6 3.3-6.2z" stroke-linejoin="round"/><path d="M4 20.5h16M6.5 17.5h11" stroke-linecap="round"/></svg>',
  learn:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 4 3 8.3l9 4.3 9-4.3z" stroke-linejoin="round"/><path d="M7 10.6v4.6c0 1.6 2.2 2.8 5 2.8s5-1.2 5-2.8v-4.6"/></svg>',
  stories:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 6.5C10.4 5.2 8.2 4.6 5 4.6v13c3.2 0 5.4.6 7 1.9 1.6-1.3 3.8-1.9 7-1.9v-13c-3.2 0-5.4.6-7 1.9z" stroke-linejoin="round"/><path d="M12 6.5v13"/></svg>',
  quiz:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M8 4h8v3H8z" stroke-linejoin="round"/><path d="M8 5.5H6.5A1.5 1.5 0 0 0 5 7v12a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19V7a1.5 1.5 0 0 0-1.5-1.5H16" stroke-linejoin="round"/><path d="M9 12.5h6M9 16h4" stroke-linecap="round"/></svg>',
  gear:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="3"/><path d="M19.4 14.5a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2v.2a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0-1.2-2.9H3a2 2 0 1 1 0-4h.2a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 2.9-1.2V3a2 2 0 1 1 4 0v.2a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0 1.2 2.9H21a2 2 0 1 1 0 4h-.2a1.7 1.7 0 0 0-1.4 1.4z" stroke-linejoin="round"/></svg>',
  back:'›', chev:'‹', close:'✕'
};

/* ============================ إطار الصفحة ============================ */
var LOGO='data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAyNCIgaGVpZ2h0PSIxMDI0IiB2aWV3Qm94PSIwIDAgMTAyNCAxMDI0IiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPgo8ZGVmcz4KICA8bGluZWFyR3JhZGllbnQgaWQ9ImJnYSIgeDE9IjAiIHkxPSIwIiB4Mj0iMSIgeTI9IjEiPgogICAgPHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjMUM1RjREIi8+PHN0b3Agb2Zmc2V0PSIuNDUiIHN0b3AtY29sb3I9IiMxMjNGMzUiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiMwQjI0MjIiLz4KICA8L2xpbmVhckdyYWRpZW50PgogIDxsaW5lYXJHcmFkaWVudCBpZD0iZ2RhIiB4MT0iMCIgeTE9IjAiIHgyPSIwIiB5Mj0iMSI+CiAgICA8c3RvcCBvZmZzZXQ9IjAiIHN0b3AtY29sb3I9IiNFQkQzQTMiLz48c3RvcCBvZmZzZXQ9Ii41IiBzdG9wLWNvbG9yPSIjRDRBRjcwIi8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjQjk4RjRDIi8+CiAgPC9saW5lYXJHcmFkaWVudD4KICA8bGluZWFyR3JhZGllbnQgaWQ9InBnYSIgeDE9IjAiIHkxPSIwIiB4Mj0iMCIgeTI9IjEiPgogICAgPHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjRkZGRkZGIi8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjRUZFOURDIi8+CiAgPC9saW5lYXJHcmFkaWVudD4KICA8cmFkaWFsR3JhZGllbnQgaWQ9ImdsYSIgY3g9Ii41IiBjeT0iLjUiIHI9Ii41Ij4KICAgIDxzdG9wIG9mZnNldD0iMCIgc3RvcC1jb2xvcj0iI0Q0QUY3MCIgc3RvcC1vcGFjaXR5PSIuMzQiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiNENEFGNzAiIHN0b3Atb3BhY2l0eT0iMCIvPgogIDwvcmFkaWFsR3JhZGllbnQ+CiAgPHBhdHRlcm4gaWQ9InBhdGEiIHdpZHRoPSIyNTYiIGhlaWdodD0iMjU2IiBwYXR0ZXJuVW5pdHM9InVzZXJTcGFjZU9uVXNlIj4KICAgIDxnIGZpbGw9Im5vbmUiIHN0cm9rZT0iI0Q0QUY3MCIgc3Ryb2tlLXdpZHRoPSIyLjIiIG9wYWNpdHk9Ii4xMyI+CiAgICAgIDxyZWN0IHg9IjQ4IiB5PSI0OCIgd2lkdGg9IjE2MCIgaGVpZ2h0PSIxNjAiLz4KICAgICAgPHJlY3QgeD0iNDgiIHk9IjQ4IiB3aWR0aD0iMTYwIiBoZWlnaHQ9IjE2MCIgdHJhbnNmb3JtPSJyb3RhdGUoNDUgMTI4IDEyOCkiLz4KICAgIDwvZz4KICA8L3BhdHRlcm4+CiAgPG1hc2sgaWQ9ImNyYSI+CiAgICA8cmVjdCB3aWR0aD0iMTAyNCIgaGVpZ2h0PSIxMDI0IiBmaWxsPSIjMDAwIi8+CiAgICA8Y2lyY2xlIGN4PSI1MTIiIGN5PSIzNjgiIHI9Ijg0IiBmaWxsPSIjZmZmIi8+CiAgICA8Y2lyY2xlIGN4PSI1MzQiIGN5PSIzNDgiIHI9IjcwIiBmaWxsPSIjMDAwIi8+CiAgPC9tYXNrPgo8L2RlZnM+CjxyZWN0IHdpZHRoPSIxMDI0IiBoZWlnaHQ9IjEwMjQiIHJ4PSIyMjgiIGZpbGw9InVybCgjYmdhKSIvPgo8cmVjdCB3aWR0aD0iMTAyNCIgaGVpZ2h0PSIxMDI0IiByeD0iMjI4IiBmaWxsPSJ1cmwoI3BhdGEpIi8+CjxjaXJjbGUgY3g9IjMwMCIgY3k9IjI0MCIgcj0iMzMwIiBmaWxsPSJ1cmwoI2dsYSkiLz4KPGc+CiAgPHJlY3Qgd2lkdGg9IjEwMjQiIGhlaWdodD0iMTAyNCIgZmlsbD0idXJsKCNnZGEpIiBtYXNrPSJ1cmwoI2NyYSkiLz4KICA8cGF0aCBkPSJNNTEyIDYwNCBDIDQ0OCA1NzAgMzUwIDU1OCAyNTAgNTY2IEwyNTAgNzMwIEMgMzUwIDcyMiA0NDggNzQwIDUxMiA3ODYgWiIgZmlsbD0idXJsKCNwZ2EpIi8+CiAgPHBhdGggZD0iTTUxMiA2MDQgQyA1NzYgNTcwIDY3NCA1NTggNzc0IDU2NiBMNzc0IDczMCBDIDY3NCA3MjIgNTc2IDc0MCA1MTIgNzg2IFoiIGZpbGw9InVybCgjcGdhKSIvPgogIDxwYXRoIGQ9Ik01MTIgNjA0IFYgNzg2IiBzdHJva2U9InVybCgjZ2RhKSIgc3Ryb2tlLXdpZHRoPSIxMCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+CiAgPHBhdGggZD0iTTI5MiA2MDYgQyAzNTIgNTk4IDQyNCA2MDYgNDY2IDYyNCIgc3Ryb2tlPSIjMTIzRjM1IiBzdHJva2Utb3BhY2l0eT0iLjE0IiBzdHJva2Utd2lkdGg9IjciIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgZmlsbD0ibm9uZSIvPgogIDxwYXRoIGQ9Ik03MzIgNjA2IEMgNjcyIDU5OCA2MDAgNjA2IDU1OCA2MjQiIHN0cm9rZT0iIzEyM0YzNSIgc3Ryb2tlLW9wYWNpdHk9Ii4xNCIgc3Ryb2tlLXdpZHRoPSI3IiBzdHJva2UtbGluZWNhcD0icm91bmQiIGZpbGw9Im5vbmUiLz4KPC9nPgo8L3N2Zz4=';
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
  var items=[
    ['#/home','home','الرئيسية'],['#/quran','quran','القرآن'],['#/adhkar','adhkar','الأذكار'],
    ['#/prayer','prayer','الصلاة'],['#/more','more','المزيد']
  ];
  var h='<div class="nav-inner">';
  for(var i=0;i<items.length;i++){
    var it=items[i];
    h+='<a href="'+it[0]+'" class="'+(active===it[1]?'on':'')+'">'+IC[it[1]]+'<span>'+it[2]+'</span></a>';
  }
  h+='</div>';
  navEl.innerHTML=h;
}
var QUIET='<div class="quiet"><div class="line">لا تنسوني من صالح دعائكم</div><div class="sig">أخوكم عبدالرحمن حمدي</div></div>';

/* ============================ الرئيسية ============================ */
var PINSVG='<svg class="pin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11z"/><circle cx="12" cy="10" r="2.4"/></svg>';
function viewHome(){
  navBar('home');
  var q=[];
  if(P.lastRead){
    q.push('<a class="qrow" href="#/quran/'+P.lastRead.s+'"><span class="ic">'+IC.quran+'</span>'+
      '<span><span class="qt">تابع القراءة</span><span class="qs" id="lr"></span></span><span class="chev">‹</span></a>');
  }
  var _fr=fastRow(); if(_fr) q.unshift(_fr);
  q.push('<a class="qrow" href="#/adhkar/27"><span class="ic">'+IC.adhkar+'</span>'+
    '<span><span class="qt">أذكار الصباح والمساء</span><span class="qs">ورد اليوم من حصن المسلم</span></span><span class="chev">‹</span></a>');
  q.push('<a class="qrow" href="#/quiz/daily"><span class="ic">'+IC.quiz+'</span>'+
    '<span><span class="qt">تحدي اليوم</span><span class="qs">٧ أسئلة من أقسام التطبيق</span></span><span class="chev">‹</span></a>');
  var tiles=[
    ['#/quran','quran','القرآن الكريم','١١٤ سورة وتفسيرها'],
    ['#/adhkar','adhkar','الأذكار والتسبيح','حصن المسلم والعدّاد'],
    ['#/prayer','prayer','الصلاة والقبلة','المواقيت والاتجاه'],
    ['#/learn','learn','التعليم والفقه','فتاوى من دار الإفتاء'],
    ['#/stories','stories','القصص والسيرة','قصص القرآن ومحطات السيرة'],
    ['#/quiz','quiz','المسابقات','أسئلة ومراجعها'],
    ['#/ask','learn','اسأل','وصّل سؤالك لمصدر موثوق'],
    ['#/sheikhs','stories','الدعاة والمشايخ','مواقع وقنوات رسمية'],
    ['#/fasting','prayer','الصيام','أيام الصيام وفضلها']
  ];
  var th='';
  for(var i=0;i<tiles.length;i++){
    th+='<a class="tile" href="'+tiles[i][0]+'"><span class="ico">'+IC[tiles[i][1]]+'</span>'+
        '<span><b>'+tiles[i][2]+'</b><span>'+tiles[i][3]+'</span></span></a>';
  }
  appEl.innerHTML = topbar('ديننا','قرآن وأذكار ومواقيت') +
    '<div id="hero"></div>' +
    '<div class="quick">'+q.join('')+'</div>' +
    '<div class="section"><h3>الأقسام</h3></div><div class="tiles">'+th+'</div>' +
    QUIET;
  if(P.lastRead){
    qmeta().then(function(Q){
      var m=Q.meta[P.lastRead.s-1], e=document.getElementById('lr');
      if(e&&m) e.textContent='سورة '+m.name+' — من الآية '+arNum(P.lastRead.a||1);
    }).catch(function(){});
  }
  timesNow().then(function(t){
    renderHero(t);
    timers.push(setInterval(function(){ renderHero(t); }, 20000));
  }).catch(function(){
    var h=document.getElementById('hero');
    if(h) h.innerHTML='<div class="hero"><div class="pattern"></div><div class="top"><span class="label">المواقيت</span></div>'+
      '<div class="row"><span class="name">—</span></div></div>';
  });
}
function renderHero(t){
  if(!t) return;
  ptReady().then(function(PT){
    var nx=PT.nextPrayer(t), hj=PT.hijriDate();
    var parts=String(PT.fmtTime(nx.at)).split(' ');
    var tm=parts[0], per=parts[1]||'';
    var seq=['fajr','dhuhr','asr','maghrib','isha'];
    var idx=seq.indexOf(nx.key), prev=null;
    if(idx>0) prev=t[seq[idx-1]];
    var span = prev!=null ? (nx.at-prev) : 0;
    if(span<=0) span=1;
    var pct=Math.max(4,Math.min(100,Math.round((1-nx.remaining/span)*100)));
    var el=document.getElementById('hero');
    if(!el) return;
    el.innerHTML='<div class="hero"><div class="pattern"></div>'+
      '<div class="top"><span class="label">الصلاة القادمة</span><span class="chip">'+PINSVG+esc(placeName())+'</span></div>'+
      '<div class="row"><span class="name">'+nx.label+'</span><span class="time num">'+tm+' <small>'+per+'</small></span></div>'+
      '<div class="bar"><i style="width:'+pct+'%"></i></div>'+
      '<div class="foot"><span class="muted" style="color:rgba(245,241,232,.75)">بعد '+PT.fmtRemaining(nx.remaining)+(nx.tomorrow?' (بكرة)':'')+'</span>'+
      '<span class="muted" style="color:rgba(245,241,232,.75)">'+hj.day+' '+hj.month+' '+hj.year+' هـ</span></div></div>';
  });
}
function viewMore(){
  navBar('more');
  var rows=[
    ['#/learn','learn','تعلّم','الفقه والدروس'],
    ['#/stories','stories','القصص والسيرة','قصص القرآن ومحطات السيرة'],
    ['#/fasting','prayer','الصيام','أيام الصيام وفضلها ومواعيدها'],
    ['#/sheikhs','stories','الدعاة والمشايخ','مواقعهم وقنواتهم الرسمية'],
    ['#/ask','learn','اسأل','بنوصلك لمصدر مفتوح'],
    ['#/quiz','quiz','المسابقات','تحديات وأسئلة بمراجعها'],
    ['#/tasbih','adhkar','المسبحة','عدّاد تسبيح يشتغل أوفلاين'],
    ['#/sources','learn','المصادر','كل مصدر ومحتواه'],
    ['#/settings','more','الإعدادات','الشكل والمكان والبيانات']
  ];
  var h=topbar('المزيد','كل الأقسام والإعدادات');
  h+='<div class="card">';
  for(var i=0;i<rows.length;i++){
    h+='<a class="row" href="'+rows[i][0]+'"><span class="ic">'+IC[rows[i][1]]+'</span>'+
       '<span><span class="t">'+rows[i][2]+'</span><span class="s">'+rows[i][3]+'</span></span><span class="chev">‹</span></a>';
  }
  h+='</div>';
  h+=QUIET;
  h+='<div class="foot">ديننا · نسخة ١</div>';
  appEl.innerHTML=h;
}

/* ============================ القرآن ============================ */
var qSearch='';
function viewQuran(){
  navBar('quran');
  loader('بجيب فهرس السور…');
  qmeta().then(function(Q){
    var h=topbar('ديننا','القرآن الكريم',{noGear:false});
    h+='<div class="search"><span>🔍</span><input id="qs" placeholder="دوّر على سورة بالاسم أو الرقم" value="'+esc(qSearch)+'" inputmode="text"></div>';
    h+='<div id="qlist"></div>';
    appEl.innerHTML=h;
    drawSurahList(Q);
    var inp=document.getElementById('qs');
    inp.addEventListener('input',function(){ qSearch=inp.value; drawSurahList(Q); });
  }).catch(fail);
}
function drawSurahList(Q){
  var list=document.getElementById('qlist'); if(!list) return;
  var term=qSearch.trim();
  var rows='';
  for(var i=0;i<Q.meta.length;i++){
    var m=Q.meta[i];
    if(term && m.name.indexOf(term)===-1 && String(m.n)!==term && arNum(m.n)!==term) continue;
    rows+='<a class="row" href="#/quran/'+m.n+'"><span class="ic" style="font-size:13px;font-weight:700">'+arNum(m.n)+'</span>'+
      '<span><span class="t">سورة '+esc(m.name)+'</span><br><span class="s">'+m.type+' · '+arNum(m.count)+' آية</span></span>'+
      '<span class="chev">‹</span></a>';
  }
  list.innerHTML = rows || '<div class="empty">مفيش سورة بالاسم ده</div>';
}
function viewSurah(n){
  navBar('quran');
  n=+n||1;
  qmeta().then(function(Q){
    var m=Q.meta[n-1]; if(!m){ location.hash='#/quran'; return; }
    P.lastRead={s:n,a:1}; saveP();
    return surahText(n).then(function(ay){
    var h=topbar('سورة '+m.name, m.type+' · '+arNum(m.count)+' آية',{back:true});
    h+='<div class="readerbar"><div class="b">'+
       '<button data-act="qsize" data-d="1" aria-label="تكبير">أ+</button>'+
       '<button data-act="qsize" data-d="-1" aria-label="تصغير">أ−</button></div>'+
       '<div class="tiny muted">اضغط على أي آية للتفسير</div></div>';
    if(n!==1 && n!==9) h+='<div class="bism">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>';
    h+='<div class="qtext" id="qt" style="font-size:'+S.qsize+'px">'+ayahSpans(ay,n,1,m.count)+'</div>';
    h+='<div class="note">النص بالرسم العثماني من مشروع تنزيل، والتفسير من «الميسر» لمجمع الملك فهد. <a href="#/sources">المصادر</a></div>';
    h+='<div class="readerbar" style="margin-top:16px"><a class="btn ghost" href="#/quran/'+Math.max(1,n-1)+'">السورة السابقة</a>'+
       '<a class="btn ghost" href="#/quran/'+Math.min(114,n+1)+'">السورة التالية</a></div>';
    appEl.innerHTML=h;
    });
  }).catch(fail);
}
function ayahSpans(ay,sid,from,to){
  var h='';
  for(var i=from-1;i<to;i++){
    h+='<span class="ayah" data-sid="'+sid+'" data-i="'+(i+1)+'">'+esc(ay[i])+
       ' <span class="an">'+arNum(i+1)+'</span></span> ';
  }
  return h;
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
function closeSheet(){ sheetEl.hidden=true; sheetEl.innerHTML=''; }

/* ============================ الأذكار ============================ */
function viewAdhkar(){
  navBar('adhkar');
  loader('بجيب الأذكار…');
  data('adhkar').then(function(A){
    var h=topbar('ديننا','الأذكار والتسبيح');
    h+='<a class="qrow" href="#/tasbih" style="margin-bottom:12px"><span class="ic" style="width:38px;height:38px;border-radius:11px;background:linear-gradient(145deg,#15553f,#0a2e23);display:grid;place-items:center;color:#e7c87a">'+IC.adhkar+'</span>'+
      '<span><span class="qt">المسبحة</span><br><span class="qs">عدّاد تسبيح يشتغل أوفلاين</span></span><span class="chev">‹</span></a>';
    var rows='';
    for(var i=0;i<A.length;i++){
      var d=A[i];
      rows+='<a class="row" href="#/adhkar/'+d.id+'"><span class="ic" style="font-size:12px">'+arNum(d.items.length)+'</span>'+
        '<span><span class="t">'+esc(d.title)+'</span><br><span class="s">'+arNum(d.items.length)+' ذكر</span></span>'+
        '<span class="chev">‹</span></a>';
    }
    h+='<div class="card">'+rows+'</div>';
    h+='<div class="note">الأذكار من كتاب «حصن المسلم من أذكار الكتاب والسنة» للشيخ سعيد بن علي بن وهف القحطاني، عن طريق موقعه الرسمي hisnmuslim.com.</div>';
    appEl.innerHTML=h;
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
function viewDoor(id){
  navBar('adhkar');
  id=+id;
  data('adhkar').then(function(A){
    var d=null;
    for(var i=0;i<A.length;i++) if(A[i].id===id) d=A[i];
    if(!d){ location.hash='#/adhkar'; return; }
    var h=topbar(d.title,'',{back:true});
    for(var j=0;j<d.items.length;j++){
      var it=d.items[j], done=dhikrState(id,j)>=it.c;
      h+='<div class="dh'+(done?' done':'')+'" data-door="'+id+'" data-idx="'+j+'" data-c="'+it.c+'">'+
        '<div class="txt">'+esc(it.t)+'</div>'+
        '<div class="ft"><span class="pill">'+arNum(it.c)+(it.c>1?' مرات':' مرة')+'</span>'+
        '<span class="cnt" id="dc-'+id+'-'+j+'">'+(done?'تم ✓':arNum(dhikrState(id,j))+' من '+arNum(it.c))+'</span>'+
        '<button class="do" data-act="dhikr" data-door="'+id+'" data-idx="'+j+'" data-c="'+it.c+'">'+(done?'تم ✓':'عدّ')+'</button></div></div>';
    }
    h+='<div class="note">من كتاب «حصن المسلم» — الشيخ سعيد بن علي بن وهف القحطاني (hisnmuslim.com). التكرار المذكور هو ما ورد في الكتاب.</div>';
    appEl.innerHTML=h;
  }).catch(fail);
}
function viewTasbih(){
  navBar('adhkar');
  var presets=[['سبحان الله',33],['الحمد لله',33],['الله أكبر',34],['لا إله إلا الله',100],['أستغفر الله',100]];
  var cur=store.get('deenna.tb',{p:0,n:0});
  var h=topbar('المسبحة','عدّاد تسبيح',{back:true});
  h+='<div class="tasbih"><div class="presets" id="pres">';
  for(var i=0;i<presets.length;i++){
    h+='<button data-act="tbpreset" data-i="'+i+'" class="'+(cur.p===i?'on':'')+'">'+presets[i][0]+'</button>';
  }
  h+='</div><div class="tb-ring" id="ring"><div><div class="n" id="tbn">'+arNum(cur.n)+'</div><div class="l" id="tbl">'+presets[cur.p][0]+' · من '+arNum(presets[cur.p][1])+'</div></div></div>';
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
function drawPrayer(){
  var box=document.getElementById('pv'); if(!box) return;
  box.innerHTML='<div class="loader"><div class="spin"></div><div>بحسب المواقيت…</div></div>';
  Promise.all([places(), timesNow(), ptReady()]).then(function(r){
    var P=r[0], t=r[1], PT=r[2], p=place();
    if(!t){ box.innerHTML='<div class="empty">مش قادر أحسب المواقيت لهذا الموقع.</div>'; return; }
    var nx=PT.nextPrayer(t);
    var govOpts='', i, j;
    for(i=0;i<P.length;i++) govOpts+='<option value="'+esc(P[i].gov)+'"'+(P[i].gov===p.gov?' selected':'')+'>'+esc(P[i].gov)+'</option>';
    var h='<div class="card"><div class="card-h"><span class="dot"></span>المكان</div>'+
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">'+
      '<select id="govSel" style="padding:11px;border-radius:12px;border:1px solid var(--line);background:var(--paper);color:var(--ink);font-family:inherit;font-size:15px">'+govOpts+'</select>'+
      '<select id="citySel" style="padding:11px;border-radius:12px;border:1px solid var(--line);background:var(--paper);color:var(--ink);font-family:inherit;font-size:15px"></select>'+
      '</div><button class="btn ghost wide" style="margin-top:8px" data-act="geoloc">استخدم موقعي الحالي</button></div>';
    h+='<div class="hero" style="margin-top:12px"><div class="hd"><div><div class="nx">الصلاة القادمة</div>'+
       '<div class="nn">'+nx.label+' '+PT.fmtTime(nx.at)+'</div><div class="cd">بعد '+PT.fmtRemaining(nx.remaining)+(nx.tomorrow?' (بكرة)':'')+'</div></div>'+
       '<div class="city">'+PINSVG+' '+esc(p.city)+'</div></div>'+
       '<div class="hijri">'+PT.hijriDate().day+' '+PT.hijriDate().month+' '+PT.hijriDate().year+' هـ · '+PT.gregorian()+'</div></div>';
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
    h+='<div class="card"><div class="card-h"><span class="dot"></span>طريقة الحساب</div><select id="methodSel" style="width:100%;padding:11px;border-radius:12px;border:1px solid var(--line);background:var(--paper);color:var(--ink);font-family:inherit;font-size:15px">';
    var mk=Object.keys(PT.METHODS);
    for(i=0;i<mk.length;i++) h+='<option value="'+mk[i]+'"'+(mk[i]===methodKey()?' selected':'')+'>'+esc(PT.METHODS[mk[i]].name)+'</option>';
    h+='</select><div class="note">المواقيت محسوبة على الجهاز نفسه — بتشتغل من غير إنترنت.</div></div>';
    box.innerHTML=h;
    window.__qibla=b;
    fillCities(P, p.gov, p.city);
    var gs=document.getElementById('govSel');
    if(gs) gs.addEventListener('change',function(){
      var first=null;
      for(var k2=0;k2<P.length;k2++) if(P[k2].gov===gs.value){ first=P[k2].cities[0]; break; }
      if(first){ S.place={gov:gs.value, city:first.name, lat:first.lat, lon:first.lon}; saveS(); drawPrayer(); }
    });
    var cs=document.getElementById('citySel');
    if(cs) cs.addEventListener('change',function(){
      var arr=cityList(P, gs.value);
      for(var k3=0;k3<arr.length;k3++) if(arr[k3].name===cs.value){ S.place={gov:gs.value, city:arr[k3].name, lat:arr[k3].lat, lon:arr[k3].lon}; saveS(); drawPrayer(); break; }
    });
    var ms=document.getElementById('methodSel');
    if(ms) ms.addEventListener('change',function(){ S.method=ms.value; saveS(); drawPrayer(); });
  }).catch(function(){
    box.innerHTML='<div class="empty">مش قادر أحسب المواقيت دلوقتي.</div>';
  });
}
function cityList(P,gov){ for(var i=0;i<P.length;i++) if(P[i].gov===gov) return P[i].cities; return []; }
function fillCities(P,gov,sel){
  var cs=document.getElementById('citySel'); if(!cs) return;
  var arr=cityList(P,gov), h='';
  for(var i=0;i<arr.length;i++) h+='<option value="'+esc(arr[i].name)+'"'+(arr[i].name===sel?' selected':'')+'>'+esc(arr[i].name)+'</option>';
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
(function(){
'use strict';

/* ============================ أدوات ============================ */
var appEl = document.getElementById('app');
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
function haptic(ms){ try{ if(navigator.vibrate) navigator.vibrate(ms||12); }catch(e){} }

/* ============================ حالة ============================ */
var S = store.get('deenna.settings', { theme:'light', qsize:26, city:'assiut' });
var P = store.get('deenna.progress', { lastRead:null, tasbih:{}, dhikr:{}, quiz:{} });
function saveS(){ store.set('deenna.settings', S); }
function saveP(){ store.set('deenna.progress', P); }
function applyTheme(){ document.documentElement.setAttribute('data-theme', S.theme==='dark'?'dark':'light');
  var m=document.querySelector('meta[name="theme-color"]'); if(m) m.setAttribute('content', S.theme==='dark'?'#0a1310':'#0f4635'); }

/* ============================ بيانات ============================ */
var DCACHE = {};
function data(name){
  if(DCACHE[name]) return Promise.resolve(DCACHE[name]);
  return fetch(name+'.json').then(function(r){
    if(!r.ok) throw new Error('http '+r.status);
    return r.json();
  }).then(function(j){ DCACHE[name]=j; return j; });
}
function loader(txt){
  appEl.innerHTML='<div class="loader"><div class="spin"></div><div>'+esc(txt||'جاري التحميل…')+'</div></div>';
}
function fail(){
  appEl.innerHTML='<div class="empty">مش قادر أحمّل البيانات دلوقتي.<br><span class="tiny">اتأكد من الاتصال بالإنترنت، وبعد أول فتح هيشتغل أوفلاين.</span></div>';
}

/* ============================ طبقة بيانات القرآن ============================ */
var QM=null, QP={};
function qmeta(){ return QM? Promise.resolve(QM) : data('qmeta').then(function(j){ QM=j; return j; }); }
function partOf(sid){ for(var i=0;i<QM.parts.length;i++){ if(sid>=QM.parts[i][0] && sid<=QM.parts[i][1]) return i+1; } return 1; }
function qpart(p){ if(QP[p]) return Promise.resolve(QP[p]); return data('q'+p).then(function(a){ QP[p]=a; return a; }); }
function surahText(sid){ return qmeta().then(function(m){ var p=partOf(sid); return qpart(p).then(function(arr){ return arr[sid-m.parts[p-1][0]]; }); }); }
function globalAyah(m,sid,idx){ var g=0; for(var i=0;i<sid-1;i++) g+=m.meta[i].count; return g+idx; }
function tafsirFor(sid,idx){
  return qmeta().then(function(m){
    var g=globalAyah(m,sid,idx), tp=(sid<=77)?1:2;
    function fromApi(){
      return fetch('https://api.alquran.cloud/v1/ayah/'+g+'/ar.muyassar').then(function(r){ return r.json(); })
        .then(function(j){ return (j && j.data && j.data.text) || ''; });
    }
    return data('t'+tp).then(function(o){ return o[String(g)] || fromApi(); }).catch(fromApi);
  });
}

/* ============================ الأماكن والمواقيت ============================ */
var PLACES=null;
function places(){ return PLACES? Promise.resolve(PLACES) : data('places').then(function(j){ PLACES=j; return j; }); }
var DEFAULT_PLACE={gov:'أسيوط', city:'أسيوط', lat:27.1809, lon:31.1837};
function place(){ return (S.place && S.place.lat)? S.place : DEFAULT_PLACE; }
function placeName(){ return place().city; }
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
  var p=place();
  return ptReady().then(function(PT){
    var t=PT.prayerTimes(new Date(), p.lat, p.lon, methodKey());
    if(t){ t.lat=p.lat; t.lon=p.lon; t.method=methodKey(); }
    return t;
  });
}

/* ============================ أيقونات ============================ */
var IC = {
  home:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 11.2 12 4l8 7.2V20a1 1 0 0 1-1 1h-4.6v-6H9.6v6H5a1 1 0 0 1-1-1z" stroke-linejoin="round"/></svg>',
  more:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/></svg>',
  quran:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v15H6.5A2.5 2.5 0 0 0 4 20.5z" stroke-linejoin="round"/><path d="M8 7h7M8 10.5h5"/></svg>',
  adhkar:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="3.2"/><path d="M12 3v2.4M12 18.6V21M3 12h2.4M18.6 12H21M5.6 5.6l1.7 1.7M16.7 16.7l1.7 1.7M18.4 5.6l-1.7 1.7M7.3 16.7l-1.7 1.7" stroke-linecap="round"/></svg>',
  prayer:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 3.5c2.2 2.6 3.3 4.6 3.3 6.2a3.3 3.3 0 0 1-6.6 0c0-1.6 1.1-3.6 3.3-6.2z" stroke-linejoin="round"/><path d="M4 20.5h16M6.5 17.5h11" stroke-linecap="round"/></svg>',
  learn:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 4 3 8.3l9 4.3 9-4.3z" stroke-linejoin="round"/><path d="M7 10.6v4.6c0 1.6 2.2 2.8 5 2.8s5-1.2 5-2.8v-4.6"/></svg>',
  stories:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 6.5C10.4 5.2 8.2 4.6 5 4.6v13c3.2 0 5.4.6 7 1.9 1.6-1.3 3.8-1.9 7-1.9v-13c-3.2 0-5.4.6-7 1.9z" stroke-linejoin="round"/><path d="M12 6.5v13"/></svg>',
  quiz:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M8 4h8v3H8z" stroke-linejoin="round"/><path d="M8 5.5H6.5A1.5 1.5 0 0 0 5 7v12a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19V7a1.5 1.5 0 0 0-1.5-1.5H16" stroke-linejoin="round"/><path d="M9 12.5h6M9 16h4" stroke-linecap="round"/></svg>',
  gear:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="3"/><path d="M19.4 14.5a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2v.2a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0-1.2-2.9H3a2 2 0 1 1 0-4h.2a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 2.9-1.2V3a2 2 0 1 1 4 0v.2a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0 1.2 2.9H21a2 2 0 1 1 0 4h-.2a1.7 1.7 0 0 0-1.4 1.4z" stroke-linejoin="round"/></svg>',
  back:'›', chev:'‹', close:'✕'
};

/* ============================ إطار الصفحة ============================ */
var LOGO='data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAyNCIgaGVpZ2h0PSIxMDI0IiB2aWV3Qm94PSIwIDAgMTAyNCAxMDI0IiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPgo8ZGVmcz4KICA8bGluZWFyR3JhZGllbnQgaWQ9ImJnYSIgeDE9IjAiIHkxPSIwIiB4Mj0iMSIgeTI9IjEiPgogICAgPHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjMUM1RjREIi8+PHN0b3Agb2Zmc2V0PSIuNDUiIHN0b3AtY29sb3I9IiMxMjNGMzUiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiMwQjI0MjIiLz4KICA8L2xpbmVhckdyYWRpZW50PgogIDxsaW5lYXJHcmFkaWVudCBpZD0iZ2RhIiB4MT0iMCIgeTE9IjAiIHgyPSIwIiB5Mj0iMSI+CiAgICA8c3RvcCBvZmZzZXQ9IjAiIHN0b3AtY29sb3I9IiNFQkQzQTMiLz48c3RvcCBvZmZzZXQ9Ii41IiBzdG9wLWNvbG9yPSIjRDRBRjcwIi8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjQjk4RjRDIi8+CiAgPC9saW5lYXJHcmFkaWVudD4KICA8bGluZWFyR3JhZGllbnQgaWQ9InBnYSIgeDE9IjAiIHkxPSIwIiB4Mj0iMCIgeTI9IjEiPgogICAgPHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjRkZGRkZGIi8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjRUZFOURDIi8+CiAgPC9saW5lYXJHcmFkaWVudD4KICA8cmFkaWFsR3JhZGllbnQgaWQ9ImdsYSIgY3g9Ii41IiBjeT0iLjUiIHI9Ii41Ij4KICAgIDxzdG9wIG9mZnNldD0iMCIgc3RvcC1jb2xvcj0iI0Q0QUY3MCIgc3RvcC1vcGFjaXR5PSIuMzQiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiNENEFGNzAiIHN0b3Atb3BhY2l0eT0iMCIvPgogIDwvcmFkaWFsR3JhZGllbnQ+CiAgPHBhdHRlcm4gaWQ9InBhdGEiIHdpZHRoPSIyNTYiIGhlaWdodD0iMjU2IiBwYXR0ZXJuVW5pdHM9InVzZXJTcGFjZU9uVXNlIj4KICAgIDxnIGZpbGw9Im5vbmUiIHN0cm9rZT0iI0Q0QUY3MCIgc3Ryb2tlLXdpZHRoPSIyLjIiIG9wYWNpdHk9Ii4xMyI+CiAgICAgIDxyZWN0IHg9IjQ4IiB5PSI0OCIgd2lkdGg9IjE2MCIgaGVpZ2h0PSIxNjAiLz4KICAgICAgPHJlY3QgeD0iNDgiIHk9IjQ4IiB3aWR0aD0iMTYwIiBoZWlnaHQ9IjE2MCIgdHJhbnNmb3JtPSJyb3RhdGUoNDUgMTI4IDEyOCkiLz4KICAgIDwvZz4KICA8L3BhdHRlcm4+CiAgPG1hc2sgaWQ9ImNyYSI+CiAgICA8cmVjdCB3aWR0aD0iMTAyNCIgaGVpZ2h0PSIxMDI0IiBmaWxsPSIjMDAwIi8+CiAgICA8Y2lyY2xlIGN4PSI1MTIiIGN5PSIzNjgiIHI9Ijg0IiBmaWxsPSIjZmZmIi8+CiAgICA8Y2lyY2xlIGN4PSI1MzQiIGN5PSIzNDgiIHI9IjcwIiBmaWxsPSIjMDAwIi8+CiAgPC9tYXNrPgo8L2RlZnM+CjxyZWN0IHdpZHRoPSIxMDI0IiBoZWlnaHQ9IjEwMjQiIHJ4PSIyMjgiIGZpbGw9InVybCgjYmdhKSIvPgo8cmVjdCB3aWR0aD0iMTAyNCIgaGVpZ2h0PSIxMDI0IiByeD0iMjI4IiBmaWxsPSJ1cmwoI3BhdGEpIi8+CjxjaXJjbGUgY3g9IjMwMCIgY3k9IjI0MCIgcj0iMzMwIiBmaWxsPSJ1cmwoI2dsYSkiLz4KPGc+CiAgPHJlY3Qgd2lkdGg9IjEwMjQiIGhlaWdodD0iMTAyNCIgZmlsbD0idXJsKCNnZGEpIiBtYXNrPSJ1cmwoI2NyYSkiLz4KICA8cGF0aCBkPSJNNTEyIDYwNCBDIDQ0OCA1NzAgMzUwIDU1OCAyNTAgNTY2IEwyNTAgNzMwIEMgMzUwIDcyMiA0NDggNzQwIDUxMiA3ODYgWiIgZmlsbD0idXJsKCNwZ2EpIi8+CiAgPHBhdGggZD0iTTUxMiA2MDQgQyA1NzYgNTcwIDY3NCA1NTggNzc0IDU2NiBMNzc0IDczMCBDIDY3NCA3MjIgNTc2IDc0MCA1MTIgNzg2IFoiIGZpbGw9InVybCgjcGdhKSIvPgogIDxwYXRoIGQ9Ik01MTIgNjA0IFYgNzg2IiBzdHJva2U9InVybCgjZ2RhKSIgc3Ryb2tlLXdpZHRoPSIxMCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+CiAgPHBhdGggZD0iTTI5MiA2MDYgQyAzNTIgNTk4IDQyNCA2MDYgNDY2IDYyNCIgc3Ryb2tlPSIjMTIzRjM1IiBzdHJva2Utb3BhY2l0eT0iLjE0IiBzdHJva2Utd2lkdGg9IjciIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgZmlsbD0ibm9uZSIvPgogIDxwYXRoIGQ9Ik03MzIgNjA2IEMgNjcyIDU5OCA2MDAgNjA2IDU1OCA2MjQiIHN0cm9rZT0iIzEyM0YzNSIgc3Ryb2tlLW9wYWNpdHk9Ii4xNCIgc3Ryb2tlLXdpZHRoPSI3IiBzdHJva2UtbGluZWNhcD0icm91bmQiIGZpbGw9Im5vbmUiLz4KPC9nPgo8L3N2Zz4=';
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
  var items=[
    ['#/home','home','الرئيسية'],['#/quran','quran','القرآن'],['#/adhkar','adhkar','الأذكار'],
    ['#/prayer','prayer','الصلاة'],['#/more','more','المزيد']
  ];
  var h='<div class="nav-inner">';
  for(var i=0;i<items.length;i++){
    var it=items[i];
    h+='<a href="'+it[0]+'" class="'+(active===it[1]?'on':'')+'">'+IC[it[1]]+'<span>'+it[2]+'</span></a>';
  }
  h+='</div>';
  navEl.innerHTML=h;
}
var QUIET='<div class="quiet"><div class="line">لا تنسوني من صالح دعائكم</div><div class="sig">أخوكم عبدالرحمن حمدي</div></div>';

/* ============================ الرئيسية ============================ */
var PINSVG='<svg class="pin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11z"/><circle cx="12" cy="10" r="2.4"/></svg>';
function viewHome(){
  navBar('home');
  var q=[];
  if(P.lastRead){
    q.push('<a class="qrow" href="#/quran/'+P.lastRead.s+'"><span class="ic">'+IC.quran+'</span>'+
      '<span><span class="qt">تابع القراءة</span><span class="qs" id="lr"></span></span><span class="chev">‹</span></a>');
  }
  var _fr=fastRow(); if(_fr) q.unshift(_fr);
  q.push('<a class="qrow" href="#/adhkar/27"><span class="ic">'+IC.adhkar+'</span>'+
    '<span><span class="qt">أذكار الصباح والمساء</span><span class="qs">ورد اليوم من حصن المسلم</span></span><span class="chev">‹</span></a>');
  q.push('<a class="qrow" href="#/quiz/daily"><span class="ic">'+IC.quiz+'</span>'+
    '<span><span class="qt">تحدي اليوم</span><span class="qs">٧ أسئلة من أقسام التطبيق</span></span><span class="chev">‹</span></a>');
  var tiles=[
    ['#/quran','quran','القرآن الكريم','١١٤ سورة وتفسيرها'],
    ['#/adhkar','adhkar','الأذكار والتسبيح','حصن المسلم والعدّاد'],
    ['#/prayer','prayer','الصلاة والقبلة','المواقيت والاتجاه'],
    ['#/learn','learn','التعليم والفقه','فتاوى من دار الإفتاء'],
    ['#/stories','stories','القصص والسيرة','قصص القرآن ومحطات السيرة'],
    ['#/quiz','quiz','المسابقات','أسئلة ومراجعها'],
    ['#/ask','learn','اسأل','وصّل سؤالك لمصدر موثوق'],
    ['#/sheikhs','stories','الدعاة والمشايخ','مواقع وقنوات رسمية'],
    ['#/fasting','prayer','الصيام','أيام الصيام وفضلها']
  ];
  var th='';
  for(var i=0;i<tiles.length;i++){
    th+='<a class="tile" href="'+tiles[i][0]+'"><span class="ico">'+IC[tiles[i][1]]+'</span>'+
        '<span><b>'+tiles[i][2]+'</b><span>'+tiles[i][3]+'</span></span></a>';
  }
  appEl.innerHTML = topbar('ديننا','قرآن وأذكار ومواقيت') +
    '<div id="hero"></div>' +
    '<div class="quick">'+q.join('')+'</div>' +
    '<div class="section"><h3>الأقسام</h3></div><div class="tiles">'+th+'</div>' +
    QUIET;
  if(P.lastRead){
    qmeta().then(function(Q){
      var m=Q.meta[P.lastRead.s-1], e=document.getElementById('lr');
      if(e&&m) e.textContent='سورة '+m.name+' — من الآية '+arNum(P.lastRead.a||1);
    }).catch(function(){});
  }
  timesNow().then(function(t){
    renderHero(t);
    timers.push(setInterval(function(){ renderHero(t); }, 20000));
  }).catch(function(){
    var h=document.getElementById('hero');
    if(h) h.innerHTML='<div class="hero"><div class="pattern"></div><div class="top"><span class="label">المواقيت</span></div>'+
      '<div class="row"><span class="name">—</span></div></div>';
  });
}
function renderHero(t){
  if(!t) return;
  ptReady().then(function(PT){
    var nx=PT.nextPrayer(t), hj=PT.hijriDate();
    var parts=String(PT.fmtTime(nx.at)).split(' ');
    var tm=parts[0], per=parts[1]||'';
    var seq=['fajr','dhuhr','asr','maghrib','isha'];
    var idx=seq.indexOf(nx.key), prev=null;
    if(idx>0) prev=t[seq[idx-1]];
    var span = prev!=null ? (nx.at-prev) : 0;
    if(span<=0) span=1;
    var pct=Math.max(4,Math.min(100,Math.round((1-nx.remaining/span)*100)));
    var el=document.getElementById('hero');
    if(!el) return;
    el.innerHTML='<div class="hero"><div class="pattern"></div>'+
      '<div class="top"><span class="label">الصلاة القادمة</span><span class="chip">'+PINSVG+esc(placeName())+'</span></div>'+
      '<div class="row"><span class="name">'+nx.label+'</span><span class="time num">'+tm+' <small>'+per+'</small></span></div>'+
      '<div class="bar"><i style="width:'+pct+'%"></i></div>'+
      '<div class="foot"><span class="muted" style="color:rgba(245,241,232,.75)">بعد '+PT.fmtRemaining(nx.remaining)+(nx.tomorrow?' (بكرة)':'')+'</span>'+
      '<span class="muted" style="color:rgba(245,241,232,.75)">'+hj.day+' '+hj.month+' '+hj.year+' هـ</span></div></div>';
  });
}
function viewMore(){
  navBar('more');
  var rows=[
    ['#/learn','learn','تعلّم','الفقه والدروس'],
    ['#/stories','stories','القصص والسيرة','قصص القرآن ومحطات السيرة'],
    ['#/fasting','prayer','الصيام','أيام الصيام وفضلها ومواعيدها'],
    ['#/sheikhs','stories','الدعاة والمشايخ','مواقعهم وقنواتهم الرسمية'],
    ['#/ask','learn','اسأل','بنوصلك لمصدر مفتوح'],
    ['#/quiz','quiz','المسابقات','تحديات وأسئلة بمراجعها'],
    ['#/tasbih','adhkar','المسبحة','عدّاد تسبيح يشتغل أوفلاين'],
    ['#/sources','learn','المصادر','كل مصدر ومحتواه'],
    ['#/settings','more','الإعدادات','الشكل والمكان والبيانات']
  ];
  var h=topbar('المزيد','كل الأقسام والإعدادات');
  h+='<div class="card">';
  for(var i=0;i<rows.length;i++){
    h+='<a class="row" href="'+rows[i][0]+'"><span class="ic">'+IC[rows[i][1]]+'</span>'+
       '<span><span class="t">'+rows[i][2]+'</span><span class="s">'+rows[i][3]+'</span></span><span class="chev">‹</span></a>';
  }
  h+='</div>';
  h+=QUIET;
  h+='<div class="foot">ديننا · نسخة ١</div>';
  appEl.innerHTML=h;
}

/* ============================ القرآن ============================ */
var qSearch='';
function viewQuran(){
  navBar('quran');
  loader('بجيب فهرس السور…');
  qmeta().then(function(Q){
    var h=topbar('ديننا','القرآن الكريم',{noGear:false});
    h+='<div class="search"><span>🔍</span><input id="qs" placeholder="دوّر على سورة بالاسم أو الرقم" value="'+esc(qSearch)+'" inputmode="text"></div>';
    h+='<div id="qlist"></div>';
    appEl.innerHTML=h;
    drawSurahList(Q);
    var inp=document.getElementById('qs');
    inp.addEventListener('input',function(){ qSearch=inp.value; drawSurahList(Q); });
  }).catch(fail);
}
function drawSurahList(Q){
  var list=document.getElementById('qlist'); if(!list) return;
(function(){
'use strict';

/* ============================ أدوات ============================ */
var appEl = document.getElementById('app');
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
function haptic(ms){ try{ if(navigator.vibrate) navigator.vibrate(ms||12); }catch(e){} }

/* ============================ حالة ============================ */
var S = store.get('deenna.settings', { theme:'light', qsize:26, city:'assiut' });
var P = store.get('deenna.progress', { lastRead:null, tasbih:{}, dhikr:{}, quiz:{} });
function saveS(){ store.set('deenna.settings', S); }
function saveP(){ store.set('deenna.progress', P); }
function applyTheme(){ document.documentElement.setAttribute('data-theme', S.theme==='dark'?'dark':'light');
  var m=document.querySelector('meta[name="theme-color"]'); if(m) m.setAttribute('content', S.theme==='dark'?'#0a1310':'#0f4635'); }

/* ============================ بيانات ============================ */
var DCACHE = {};
function data(name){
  if(DCACHE[name]) return Promise.resolve(DCACHE[name]);
  return fetch(name+'.json').then(function(r){
    if(!r.ok) throw new Error('http '+r.status);
    return r.json();
  }).then(function(j){ DCACHE[name]=j; return j; });
}
function loader(txt){
  appEl.innerHTML='<div class="loader"><div class="spin"></div><div>'+esc(txt||'جاري التحميل…')+'</div></div>';
}
function fail(){
  appEl.innerHTML='<div class="empty">مش قادر أحمّل البيانات دلوقتي.<br><span class="tiny">اتأكد من الاتصال بالإنترنت، وبعد أول فتح هيشتغل أوفلاين.</span></div>';
}

/* ============================ طبقة بيانات القرآن ============================ */
var QM=null, QP={};
function qmeta(){ return QM? Promise.resolve(QM) : data('qmeta').then(function(j){ QM=j; return j; }); }
function partOf(sid){ for(var i=0;i<QM.parts.length;i++){ if(sid>=QM.parts[i][0] && sid<=QM.parts[i][1]) return i+1; } return 1; }
function qpart(p){ if(QP[p]) return Promise.resolve(QP[p]); return data('q'+p).then(function(a){ QP[p]=a; return a; }); }
function surahText(sid){ return qmeta().then(function(m){ var p=partOf(sid); return qpart(p).then(function(arr){ return arr[sid-m.parts[p-1][0]]; }); }); }
function globalAyah(m,sid,idx){ var g=0; for(var i=0;i<sid-1;i++) g+=m.meta[i].count; return g+idx; }
function tafsirFor(sid,idx){
  return qmeta().then(function(m){
    var g=globalAyah(m,sid,idx), tp=(sid<=77)?1:2;
    function fromApi(){
      return fetch('https://api.alquran.cloud/v1/ayah/'+g+'/ar.muyassar').then(function(r){ return r.json(); })
        .then(function(j){ return (j && j.data && j.data.text) || ''; });
    }
    return data('t'+tp).then(function(o){ return o[String(g)] || fromApi(); }).catch(fromApi);
  });
}

/* ============================ الأماكن والمواقيت ============================ */
var PLACES=null;
function places(){ return PLACES? Promise.resolve(PLACES) : data('places').then(function(j){ PLACES=j; return j; }); }
var DEFAULT_PLACE={gov:'أسيوط', city:'أسيوط', lat:27.1809, lon:31.1837};
function place(){ return (S.place && S.place.lat)? S.place : DEFAULT_PLACE; }
function placeName(){ return place().city; }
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
  var p=place();
  return ptReady().then(function(PT){
    var t=PT.prayerTimes(new Date(), p.lat, p.lon, methodKey());
    if(t){ t.lat=p.lat; t.lon=p.lon; t.method=methodKey(); }
    return t;
  });
}

/* ============================ أيقونات ============================ */
var IC = {
  home:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 11.2 12 4l8 7.2V20a1 1 0 0 1-1 1h-4.6v-6H9.6v6H5a1 1 0 0 1-1-1z" stroke-linejoin="round"/></svg>',
  more:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/></svg>',
  quran:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v15H6.5A2.5 2.5 0 0 0 4 20.5z" stroke-linejoin="round"/><path d="M8 7h7M8 10.5h5"/></svg>',
  adhkar:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="3.2"/><path d="M12 3v2.4M12 18.6V21M3 12h2.4M18.6 12H21M5.6 5.6l1.7 1.7M16.7 16.7l1.7 1.7M18.4 5.6l-1.7 1.7M7.3 16.7l-1.7 1.7" stroke-linecap="round"/></svg>',
  prayer:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 3.5c2.2 2.6 3.3 4.6 3.3 6.2a3.3 3.3 0 0 1-6.6 0c0-1.6 1.1-3.6 3.3-6.2z" stroke-linejoin="round"/><path d="M4 20.5h16M6.5 17.5h11" stroke-linecap="round"/></svg>',
  learn:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 4 3 8.3l9 4.3 9-4.3z" stroke-linejoin="round"/><path d="M7 10.6v4.6c0 1.6 2.2 2.8 5 2.8s5-1.2 5-2.8v-4.6"/></svg>',
  stories:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 6.5C10.4 5.2 8.2 4.6 5 4.6v13c3.2 0 5.4.6 7 1.9 1.6-1.3 3.8-1.9 7-1.9v-13c-3.2 0-5.4.6-7 1.9z" stroke-linejoin="round"/><path d="M12 6.5v13"/></svg>',
  quiz:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M8 4h8v3H8z" stroke-linejoin="round"/><path d="M8 5.5H6.5A1.5 1.5 0 0 0 5 7v12a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19V7a1.5 1.5 0 0 0-1.5-1.5H16" stroke-linejoin="round"/><path d="M9 12.5h6M9 16h4" stroke-linecap="round"/></svg>',
  gear:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="3"/><path d="M19.4 14.5a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2v.2a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0-1.2-2.9H3a2 2 0 1 1 0-4h.2a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 2.9-1.2V3a2 2 0 1 1 4 0v.2a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0 1.2 2.9H21a2 2 0 1 1 0 4h-.2a1.7 1.7 0 0 0-1.4 1.4z" stroke-linejoin="round"/></svg>',
  back:'›', chev:'‹', close:'✕'
};

/* ============================ إطار الصفحة ============================ */
var LOGO='data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAyNCIgaGVpZ2h0PSIxMDI0IiB2aWV3Qm94PSIwIDAgMTAyNCAxMDI0IiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPgo8ZGVmcz4KICA8bGluZWFyR3JhZGllbnQgaWQ9ImJnYSIgeDE9IjAiIHkxPSIwIiB4Mj0iMSIgeTI9IjEiPgogICAgPHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjMUM1RjREIi8+PHN0b3Agb2Zmc2V0PSIuNDUiIHN0b3AtY29sb3I9IiMxMjNGMzUiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiMwQjI0MjIiLz4KICA8L2xpbmVhckdyYWRpZW50PgogIDxsaW5lYXJHcmFkaWVudCBpZD0iZ2RhIiB4MT0iMCIgeTE9IjAiIHgyPSIwIiB5Mj0iMSI+CiAgICA8c3RvcCBvZmZzZXQ9IjAiIHN0b3AtY29sb3I9IiNFQkQzQTMiLz48c3RvcCBvZmZzZXQ9Ii41IiBzdG9wLWNvbG9yPSIjRDRBRjcwIi8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjQjk4RjRDIi8+CiAgPC9saW5lYXJHcmFkaWVudD4KICA8bGluZWFyR3JhZGllbnQgaWQ9InBnYSIgeDE9IjAiIHkxPSIwIiB4Mj0iMCIgeTI9IjEiPgogICAgPHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjRkZGRkZGIi8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjRUZFOURDIi8+CiAgPC9saW5lYXJHcmFkaWVudD4KICA8cmFkaWFsR3JhZGllbnQgaWQ9ImdsYSIgY3g9Ii41IiBjeT0iLjUiIHI9Ii41Ij4KICAgIDxzdG9wIG9mZnNldD0iMCIgc3RvcC1jb2xvcj0iI0Q0QUY3MCIgc3RvcC1vcGFjaXR5PSIuMzQiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiNENEFGNzAiIHN0b3Atb3BhY2l0eT0iMCIvPgogIDwvcmFkaWFsR3JhZGllbnQ+CiAgPHBhdHRlcm4gaWQ9InBhdGEiIHdpZHRoPSIyNTYiIGhlaWdodD0iMjU2IiBwYXR0ZXJuVW5pdHM9InVzZXJTcGFjZU9uVXNlIj4KICAgIDxnIGZpbGw9Im5vbmUiIHN0cm9rZT0iI0Q0QUY3MCIgc3Ryb2tlLXdpZHRoPSIyLjIiIG9wYWNpdHk9Ii4xMyI+CiAgICAgIDxyZWN0IHg9IjQ4IiB5PSI0OCIgd2lkdGg9IjE2MCIgaGVpZ2h0PSIxNjAiLz4KICAgICAgPHJlY3QgeD0iNDgiIHk9IjQ4IiB3aWR0aD0iMTYwIiBoZWlnaHQ9IjE2MCIgdHJhbnNmb3JtPSJyb3RhdGUoNDUgMTI4IDEyOCkiLz4KICAgIDwvZz4KICA8L3BhdHRlcm4+CiAgPG1hc2sgaWQ9ImNyYSI+CiAgICA8cmVjdCB3aWR0aD0iMTAyNCIgaGVpZ2h0PSIxMDI0IiBmaWxsPSIjMDAwIi8+CiAgICA8Y2lyY2xlIGN4PSI1MTIiIGN5PSIzNjgiIHI9Ijg0IiBmaWxsPSIjZmZmIi8+CiAgICA8Y2lyY2xlIGN4PSI1MzQiIGN5PSIzNDgiIHI9IjcwIiBmaWxsPSIjMDAwIi8+CiAgPC9tYXNrPgo8L2RlZnM+CjxyZWN0IHdpZHRoPSIxMDI0IiBoZWlnaHQ9IjEwMjQiIHJ4PSIyMjgiIGZpbGw9InVybCgjYmdhKSIvPgo8cmVjdCB3aWR0aD0iMTAyNCIgaGVpZ2h0PSIxMDI0IiByeD0iMjI4IiBmaWxsPSJ1cmwoI3BhdGEpIi8+CjxjaXJjbGUgY3g9IjMwMCIgY3k9IjI0MCIgcj0iMzMwIiBmaWxsPSJ1cmwoI2dsYSkiLz4KPGc+CiAgPHJlY3Qgd2lkdGg9IjEwMjQiIGhlaWdodD0iMTAyNCIgZmlsbD0idXJsKCNnZGEpIiBtYXNrPSJ1cmwoI2NyYSkiLz4KICA8cGF0aCBkPSJNNTEyIDYwNCBDIDQ0OCA1NzAgMzUwIDU1OCAyNTAgNTY2IEwyNTAgNzMwIEMgMzUwIDcyMiA0NDggNzQwIDUxMiA3ODYgWiIgZmlsbD0idXJsKCNwZ2EpIi8+CiAgPHBhdGggZD0iTTUxMiA2MDQgQyA1NzYgNTcwIDY3NCA1NTggNzc0IDU2NiBMNzc0IDczMCBDIDY3NCA3MjIgNTc2IDc0MCA1MTIgNzg2IFoiIGZpbGw9InVybCgjcGdhKSIvPgogIDxwYXRoIGQ9Ik01MTIgNjA0IFYgNzg2IiBzdHJva2U9InVybCgjZ2RhKSIgc3Ryb2tlLXdpZHRoPSIxMCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+CiAgPHBhdGggZD0iTTI5MiA2MDYgQyAzNTIgNTk4IDQyNCA2MDYgNDY2IDYyNCIgc3Ryb2tlPSIjMTIzRjM1IiBzdHJva2Utb3BhY2l0eT0iLjE0IiBzdHJva2Utd2lkdGg9IjciIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgZmlsbD0ibm9uZSIvPgogIDxwYXRoIGQ9Ik03MzIgNjA2IEMgNjcyIDU5OCA2MDAgNjA2IDU1OCA2MjQiIHN0cm9rZT0iIzEyM0YzNSIgc3Ryb2tlLW9wYWNpdHk9Ii4xNCIgc3Ryb2tlLXdpZHRoPSI3IiBzdHJva2UtbGluZWNhcD0icm91bmQiIGZpbGw9Im5vbmUiLz4KPC9nPgo8L3N2Zz4=';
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
  var items=[
    ['#/home','home','الرئيسية'],['#/quran','quran','القرآن'],['#/adhkar','adhkar','الأذكار'],
    ['#/prayer','prayer','الصلاة'],['#/more','more','المزيد']
  ];
  var h='<div class="nav-inner">';
  for(var i=0;i<items.length;i++){
    var it=items[i];
    h+='<a href="'+it[0]+'" class="'+(active===it[1]?'on':'')+'">'+IC[it[1]]+'<span>'+it[2]+'</span></a>';
  }
  h+='</div>';
  navEl.innerHTML=h;
}
var QUIET='<div class="quiet"><div class="line">لا تنسوني من صالح دعائكم</div><div class="sig">أخوكم عبدالرحمن حمدي</div></div>';

/* ============================ الرئيسية ============================ */
var PINSVG='<svg class="pin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11z"/><circle cx="12" cy="10" r="2.4"/></svg>';
function viewHome(){
  navBar('home');
  var q=[];
  if(P.lastRead){
    q.push('<a class="qrow" href="#/quran/'+P.lastRead.s+'"><span class="ic">'+IC.quran+'</span>'+
      '<span><span class="qt">تابع القراءة</span><span class="qs" id="lr"></span></span><span class="chev">‹</span></a>');
  }
  var _fr=fastRow(); if(_fr) q.unshift(_fr);
  q.push('<a class="qrow" href="#/adhkar/27"><span class="ic">'+IC.adhkar+'</span>'+
    '<span><span class="qt">أذكار الصباح والمساء</span><span class="qs">ورد اليوم من حصن المسلم</span></span><span class="chev">‹</span></a>');
  q.push('<a class="qrow" href="#/quiz/daily"><span class="ic">'+IC.quiz+'</span>'+
    '<span><span class="qt">تحدي اليوم</span><span class="qs">٧ أسئلة من أقسام التطبيق</span></span><span class="chev">‹</span></a>');
  var tiles=[
    ['#/quran','quran','القرآن الكريم','١١٤ سورة وتفسيرها'],
    ['#/adhkar','adhkar','الأذكار والتسبيح','حصن المسلم والعدّاد'],
    ['#/prayer','prayer','الصلاة والقبلة','المواقيت والاتجاه'],
    ['#/learn','learn','التعليم والفقه','فتاوى من دار الإفتاء'],
    ['#/stories','stories','القصص والسيرة','قصص القرآن ومحطات السيرة'],
    ['#/quiz','quiz','المسابقات','أسئلة ومراجعها'],
    ['#/ask','learn','اسأل','وصّل سؤالك لمصدر موثوق'],
    ['#/sheikhs','stories','الدعاة والمشايخ','مواقع وقنوات رسمية'],
    ['#/fasting','prayer','الصيام','أيام الصيام وفضلها']
  ];
  var th='';
  for(var i=0;i<tiles.length;i++){
    th+='<a class="tile" href="'+tiles[i][0]+'"><span class="ico">'+IC[tiles[i][1]]+'</span>'+
        '<span><b>'+tiles[i][2]+'</b><span>'+tiles[i][3]+'</span></span></a>';
  }
  appEl.innerHTML = topbar('ديننا','قرآن وأذكار ومواقيت') +
    '<div id="hero"></div>' +
    '<div class="quick">'+q.join('')+'</div>' +
    '<div class="section"><h3>الأقسام</h3></div><div class="tiles">'+th+'</div>' +
    QUIET;
  if(P.lastRead){
    qmeta().then(function(Q){
      var m=Q.meta[P.lastRead.s-1], e=document.getElementById('lr');
      if(e&&m) e.textContent='سورة '+m.name+' — من الآية '+arNum(P.lastRead.a||1);
    }).catch(function(){});
  }
  timesNow().then(function(t){
    renderHero(t);
    timers.push(setInterval(function(){ renderHero(t); }, 20000));
  }).catch(function(){
    var h=document.getElementById('hero');
    if(h) h.innerHTML='<div class="hero"><div class="pattern"></div><div class="top"><span class="label">المواقيت</span></div>'+
      '<div class="row"><span class="name">—</span></div></div>';
  });
}
function renderHero(t){
  if(!t) return;
  ptReady().then(function(PT){
    var nx=PT.nextPrayer(t), hj=PT.hijriDate();
    var parts=String(PT.fmtTime(nx.at)).split(' ');
    var tm=parts[0], per=parts[1]||'';
    var seq=['fajr','dhuhr','asr','maghrib','isha'];
    var idx=seq.indexOf(nx.key), prev=null;
    if(idx>0) prev=t[seq[idx-1]];
    var span = prev!=null ? (nx.at-prev) : 0;
    if(span<=0) span=1;
    var pct=Math.max(4,Math.min(100,Math.round((1-nx.remaining/span)*100)));
    var el=document.getElementById('hero');
    if(!el) return;
    el.innerHTML='<div class="hero"><div class="pattern"></div>'+
      '<div class="top"><span class="label">الصلاة القادمة</span><span class="chip">'+PINSVG+esc(placeName())+'</span></div>'+
      '<div class="row"><span class="name">'+nx.label+'</span><span class="time num">'+tm+' <small>'+per+'</small></span></div>'+
      '<div class="bar"><i style="width:'+pct+'%"></i></div>'+
      '<div class="foot"><span class="muted" style="color:rgba(245,241,232,.75)">بعد '+PT.fmtRemaining(nx.remaining)+(nx.tomorrow?' (بكرة)':'')+'</span>'+
      '<span class="muted" style="color:rgba(245,241,232,.75)">'+hj.day+' '+hj.month+' '+hj.year+' هـ</span></div></div>';
  });
}
function viewMore(){
  navBar('more');
  var rows=[
    ['#/learn','learn','تعلّم','الفقه والدروس'],
    ['#/stories','stories','القصص والسيرة','قصص القرآن ومحطات السيرة'],
    ['#/fasting','prayer','الصيام','أيام الصيام وفضلها ومواعيدها'],
    ['#/sheikhs','stories','الدعاة والمشايخ','مواقعهم وقنواتهم الرسمية'],
    ['#/ask','learn','اسأل','بنوصلك لمصدر مفتوح'],
    ['#/quiz','quiz','المسابقات','تحديات وأسئلة بمراجعها'],
    ['#/tasbih','adhkar','المسبحة','عدّاد تسبيح يشتغل أوفلاين'],
    ['#/sources','learn','المصادر','كل مصدر ومحتواه'],
    ['#/settings','more','الإعدادات','الشكل والمكان والبيانات']
  ];
  var h=topbar('المزيد','كل الأقسام والإعدادات');
  h+='<div class="card">';
  for(var i=0;i<rows.length;i++){
    h+='<a class="row" href="'+rows[i][0]+'"><span class="ic">'+IC[rows[i][1]]+'</span>'+
       '<span><span class="t">'+rows[i][2]+'</span><span class="s">'+rows[i][3]+'</span></span><span class="chev">‹</span></a>';
  }
  h+='</div>';
  h+=QUIET;
  h+='<div class="foot">ديننا · نسخة ١</div>';
  appEl.innerHTML=h;
}

/* ============================ القرآن ============================ */
var qSearch='';
function viewQuran(){
  navBar('quran');
  loader('بجيب فهرس السور…');
  qmeta().then(function(Q){
    var h=topbar('ديننا','القرآن الكريم',{noGear:false});
    h+='<div class="search"><span>🔍</span><input id="qs" placeholder="دوّر على سورة بالاسم أو الرقم" value="'+esc(qSearch)+'" inputmode="text"></div>';
    h+='<div id="qlist"></div>';
    appEl.innerHTML=h;
    drawSurahList(Q);
    var inp=document.getElementById('qs');
    inp.addEventListener('input',function(){ qSearch=inp.value; drawSurahList(Q); });
  }).catch(fail);
}
function drawSurahList(Q){
  var list=document.getElementById('qlist'); if(!list) return;
  var term=qSearch.trim();
  var rows='';
  for(var i=0;i<Q.meta.length;i++){
    var m=Q.meta[i];
    if(term && m.name.indexOf(term)===-1 && String(m.n)!==term && arNum(m.n)!==term) continue;
    rows+='<a class="row" href="#/quran/'+m.n+'"><span class="ic" style="font-size:13px;font-weight:700">'+arNum(m.n)+'</span>'+
      '<span><span class="t">سورة '+esc(m.name)+'</span><br><span class="s">'+m.type+' · '+arNum(m.count)+' آية</span></span>'+
      '<span class="chev">‹</span></a>';
  }
  list.innerHTML = rows || '<div class="empty">مفيش سورة بالاسم ده</div>';
}
function viewSurah(n){
  navBar('quran');
  n=+n||1;
  qmeta().then(function(Q){
    var m=Q.meta[n-1]; if(!m){ location.hash='#/quran'; return; }
    P.lastRead={s:n,a:1}; saveP();
    return surahText(n).then(function(ay){
    var h=topbar('سورة '+m.name, m.type+' · '+arNum(m.count)+' آية',{back:true});
    h+='<div class="readerbar"><div class="b">'+
       '<button data-act="qsize" data-d="1" aria-label="تكبير">أ+</button>'+
       '<button data-act="qsize" data-d="-1" aria-label="تصغير">أ−</button></div>'+
       '<div class="tiny muted">اضغط على أي آية للتفسير</div></div>';
    if(n!==1 && n!==9) h+='<div class="bism">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>';
    h+='<div class="qtext" id="qt" style="font-size:'+S.qsize+'px">'+ayahSpans(ay,n,1,m.count)+'</div>';
    h+='<div class="note">النص بالرسم العثماني من مشروع تنزيل، والتفسير من «الميسر» لمجمع الملك فهد. <a href="#/sources">المصادر</a></div>';
    h+='<div class="readerbar" style="margin-top:16px"><a class="btn ghost" href="#/quran/'+Math.max(1,n-1)+'">السورة السابقة</a>'+
       '<a class="btn ghost" href="#/quran/'+Math.min(114,n+1)+'">السورة التالية</a></div>';
    appEl.innerHTML=h;
    });
  }).catch(fail);
}
function ayahSpans(ay,sid,from,to){
  var h='';
  for(var i=from-1;i<to;i++){
    h+='<span class="ayah" data-sid="'+sid+'" data-i="'+(i+1)+'">'+esc(ay[i])+
       ' <span class="an">'+arNum(i+1)+'</span></span> ';
  }
  return h;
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
function closeSheet(){ sheetEl.hidden=true; sheetEl.innerHTML=''; }

/* ============================ الأذكار ============================ */
function viewAdhkar(){
  navBar('adhkar');
  loader('بجيب الأذكار…');
  data('adhkar').then(function(A){
    var h=topbar('ديننا','الأذكار والتسبيح');
    h+='<a class="qrow" href="#/tasbih" style="margin-bottom:12px"><span class="ic" style="width:38px;height:38px;border-radius:11px;background:linear-gradient(145deg,#15553f,#0a2e23);display:grid;place-items:center;color:#e7c87a">'+IC.adhkar+'</span>'+
      '<span><span class="qt">المسبحة</span><br><span class="qs">عدّاد تسبيح يشتغل أوفلاين</span></span><span class="chev">‹</span></a>';
    var rows='';
    for(var i=0;i<A.length;i++){
      var d=A[i];
      rows+='<a class="row" href="#/adhkar/'+d.id+'"><span class="ic" style="font-size:12px">'+arNum(d.items.length)+'</span>'+
        '<span><span class="t">'+esc(d.title)+'</span><br><span class="s">'+arNum(d.items.length)+' ذكر</span></span>'+
        '<span class="chev">‹</span></a>';
    }
    h+='<div class="card">'+rows+'</div>';
    h+='<div class="note">الأذكار من كتاب «حصن المسلم من أذكار الكتاب والسنة» للشيخ سعيد بن علي بن وهف القحطاني، عن طريق موقعه الرسمي hisnmuslim.com.</div>';
    appEl.innerHTML=h;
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
function viewDoor(id){
  navBar('adhkar');
  id=+id;
  data('adhkar').then(function(A){
    var d=null;
    for(var i=0;i<A.length;i++) if(A[i].id===id) d=A[i];
    if(!d){ location.hash='#/adhkar'; return; }
    var h=topbar(d.title,'',{back:true});
    for(var j=0;j<d.items.length;j++){
      var it=d.items[j], done=dhikrState(id,j)>=it.c;
      h+='<div class="dh'+(done?' done':'')+'" data-door="'+id+'" data-idx="'+j+'" data-c="'+it.c+'">'+
        '<div class="txt">'+esc(it.t)+'</div>'+
        '<div class="ft"><span class="pill">'+arNum(it.c)+(it.c>1?' مرات':' مرة')+'</span>'+
        '<span class="cnt" id="dc-'+id+'-'+j+'">'+(done?'تم ✓':arNum(dhikrState(id,j))+' من '+arNum(it.c))+'</span>'+
        '<button class="do" data-act="dhikr" data-door="'+id+'" data-idx="'+j+'" data-c="'+it.c+'">'+(done?'تم ✓':'عدّ')+'</button></div></div>';
    }
    h+='<div class="note">من كتاب «حصن المسلم» — الشيخ سعيد بن علي بن وهف القحطاني (hisnmuslim.com). التكرار المذكور هو ما ورد في الكتاب.</div>';
    appEl.innerHTML=h;
  }).catch(fail);
}
function viewTasbih(){
  navBar('adhkar');
  var presets=[['سبحان الله',33],['الحمد لله',33],['الله أكبر',34],['لا إله إلا الله',100],['أستغفر الله',100]];
  var cur=store.get('deenna.tb',{p:0,n:0});
  var h=topbar('المسبحة','عدّاد تسبيح',{back:true});
  h+='<div class="tasbih"><div class="presets" id="pres">';
  for(var i=0;i<presets.length;i++){
    h+='<button data-act="tbpreset" data-i="'+i+'" class="'+(cur.p===i?'on':'')+'">'+presets[i][0]+'</button>';
  }
  h+='</div><div class="tb-ring" id="ring"><div><div class="n" id="tbn">'+arNum(cur.n)+'</div><div class="l" id="tbl">'+presets[cur.p][0]+' · من '+arNum(presets[cur.p][1])+'</div></div></div>';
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
function drawPrayer(){
  var box=document.getElementById('pv'); if(!box) return;
  box.innerHTML='<div class="loader"><div class="spin"></div><div>بحسب المواقيت…</div></div>';
  Promise.all([places(), timesNow(), ptReady()]).then(function(r){
    var P=r[0], t=r[1], PT=r[2], p=place();
    if(!t){ box.innerHTML='<div class="empty">مش قادر أحسب المواقيت لهذا الموقع.</div>'; return; }
    var nx=PT.nextPrayer(t);
    var govOpts='', i, j;
    for(i=0;i<P.length;i++) govOpts+='<option value="'+esc(P[i].gov)+'"'+(P[i].gov===p.gov?' selected':'')+'>'+esc(P[i].gov)+'</option>';
    var h='<div class="card"><div class="card-h"><span class="dot"></span>المكان</div>'+
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">'+
      '<select id="govSel" style="padding:11px;border-radius:12px;border:1px solid var(--line);background:var(--paper);color:var(--ink);font-family:inherit;font-size:15px">'+govOpts+'</select>'+
      '<select id="citySel" style="padding:11px;border-radius:12px;border:1px solid var(--line);background:var(--paper);color:var(--ink);font-family:inherit;font-size:15px"></select>'+
      '</div><button class="btn ghost wide" style="margin-top:8px" data-act="geoloc">استخدم موقعي الحالي</button></div>';
    h+='<div class="hero" style="margin-top:12px"><div class="hd"><div><div class="nx">الصلاة القادمة</div>'+
       '<div class="nn">'+nx.label+' '+PT.fmtTime(nx.at)+'</div><div class="cd">بعد '+PT.fmtRemaining(nx.remaining)+(nx.tomorrow?' (بكرة)':'')+'</div></div>'+
       '<div class="city">'+PINSVG+' '+esc(p.city)+'</div></div>'+
       '<div class="hijri">'+PT.hijriDate().day+' '+PT.hijriDate().month+' '+PT.hijriDate().year+' هـ · '+PT.gregorian()+'</div></div>';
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
    h+='<div class="card"><div class="card-h"><span class="dot"></span>طريقة الحساب</div><select id="methodSel" style="width:100%;padding:11px;border-radius:12px;border:1px solid var(--line);background:var(--paper);color:var(--ink);font-family:inherit;font-size:15px">';
    var mk=Object.keys(PT.METHODS);
    for(i=0;i<mk.length;i++) h+='<option value="'+mk[i]+'"'+(mk[i]===methodKey()?' selected':'')+'>'+esc(PT.METHODS[mk[i]].name)+'</option>';
    h+='</select><div class="note">المواقيت محسوبة على الجهاز نفسه — بتشتغل من غير إنترنت.</div></div>';
    box.innerHTML=h;
    window.__qibla=b;
    fillCities(P, p.gov, p.city);
    var gs=document.getElementById('govSel');
    if(gs) gs.addEventListener('change',function(){
      var first=null;
      for(var k2=0;k2<P.length;k2++) if(P[k2].gov===gs.value){ first=P[k2].cities[0]; break; }
      if(first){ S.place={gov:gs.value, city:first.name, lat:first.lat, lon:first.lon}; saveS(); drawPrayer(); }
    });
    var cs=document.getElementById('citySel');
    if(cs) cs.addEventListener('change',function(){
      var arr=cityList(P, gs.value);
      for(var k3=0;k3<arr.length;k3++) if(arr[k3].name===cs.value){ S.place={gov:gs.value, city:arr[k3].name, lat:arr[k3].lat, lon:arr[k3].lon}; saveS(); drawPrayer(); break; }
    });
    var ms=document.getElementById('methodSel');
    if(ms) ms.addEventListener('change',function(){ S.method=ms.value; saveS(); drawPrayer(); });
  }).catch(function(){
    box.innerHTML='<div class="empty">مش قادر أحسب المواقيت دلوقتي.</div>';
  });
}
function cityList(P,gov){ for(var i=0;i<P.length;i++) if(P[i].gov===gov) return P[i].cities; return []; }
function fillCities(P,gov,sel){
  var cs=document.getElementById('citySel'); if(!cs) return;
  var arr=cityList(P,gov), h='';
  for(var i=0;i<arr.length;i++) h+='<option value="'+esc(arr[i].name)+'"'+(arr[i].name===sel?' selected':'')+'>'+esc(arr[i].name)+'</option>';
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
    rows+='<a class="row" href="#/learn/'+l.id+'"><span class="ic" style="font-size:11px">'+esc(l.cat.slice(0,4))+'</span>'+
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
      h+='<div class="note">اضغط على أي آية تشوف تفسيرها من «الميسر».</div>';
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
      h+='<div class="note">الآيات هي أصل المحطة، وتفسير «الميسر» بيوضّح سياقها. اضغط على أي آية للتفسير.</div>';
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
    h+='<a class="qrow" href="#/quiz/daily" style="margin-bottom:12px"><span class="ic" style="width:38px;height:38px;border-radius:11px;background:linear-gradient(145deg,#15553f,#0a2e23);display:grid;place-items:center;color:#e7c87a">'+IC.quiz+'</span>'+
      '<span><span class="qt">تحدي اليوم</span><br><span class="qs">٧ أسئلة متغيرة كل يوم</span></span><span class="chev">‹</span></a>';
    for(i=0;i<TRACKS.length;i++){
      var t=TRACKS[i], b=best[t];
      h+='<a class="row" href="#/quiz/t'+i+'"><span class="ic" style="font-size:11px">'+arNum(i+1)+'</span>'+
        '<span><span class="t">'+t+'</span><br><span class="s">'+(b?('أفضل نتيجة: '+arNum(b.best)+' / '+arNum(b.total)):'لسه ما لعبتش')+'</span></span><span class="chev">‹</span></a>';
    }
    h+='<div class="card" style="margin-top:12px">'+'</div>';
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
      var ti=+String(kind).replace('t','');
      var tr=TRACKS[ti]||TRACKS[0];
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
  var opts=document.querySelectorAll('.opt');
  var ok=false;
  for(var k=0;k<q.opts.length;k++){
    if(k===i){ opts[k].classList.add(q.opts[k].ok?'ok':'bad'); }
    else if(q.opts[k].ok){ opts[k].classList.add('ok'); }
  }
  ok=q.opts[i].ok;
  if(ok){ s.score++; haptic(15); } else { haptic([12,50,12]); }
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
  navEl.innerHTML='';
  var h=topbar('المصادر','',{back:true});
  h+='<div class="card"><div class="card-h"><span class="dot"></span>القرآن والتفسير</div>'+
     '<div class="small">نص المصحف بالرسم العثماني من <b>مشروع تنزيل</b> (tanzil.net)، والتفسير من <b>«الميسر في تفسير القرآن الكريم»</b> — مجمع الملك فهد لطباعة المصحف الشريف، والاتنين عن طريق <b>AlQuran Cloud</b>.</div>'+
     '<div class="src"><a href="https://alquran.cloud" target="_blank" rel="noopener">alquran.cloud</a> · <a href="https://tanzil.net" target="_blank" rel="noopener">tanzil.net</a></div></div>';
  h+='<div class="card"><div class="card-h"><span class="dot"></span>الأذكار</div>'+
     '<div class="small">من كتاب <b>«حصن المسلم من أذكار الكتاب والسنة»</b> — د. سعيد بن علي بن وهف القحطاني، عن طريق الموقع الرسمي للكتاب.</div>'+
     '<div class="src"><a href="https://www.hisnmuslim.com" target="_blank" rel="noopener">hisnmuslim.com</a><br>عدد التكرار المذكور هو ما ورد في الكتاب نفسه. الكتاب المطبوع بيذكر تخريج كل ذكر؛ وده مش متاح في نسخة الموقع، فبنعرض اسم الكتاب والذكر بدل ما نكتب تخريج مش متأكدين منه.</div></div>';
  h+='<div class="card"><div class="card-h"><span class="dot"></span>الفقه والفتاوى</div>'+
     '<div class="small">كل فتوى أو درس في التطبيق منقول من مصدر مسمّى، ومكتوب معاه رقم الفتوى ولينك الأصل. المصادر: <b>دار الإفتاء المصرية</b>، و<b>إسلام ويب</b>، و<b>موقع الشيخ ابن باز</b>، و<b>موقع الشيخ ابن عثيمين</b>. ولما المذاهب تختلف بنسمّي المذهب صريح بدل ما نختار واحد من غير ما نقول.</div>'+
     '<div class="src"><a href="https://www.dar-alifta.org" target="_blank" rel="noopener">dar-alifta.org</a> · <a href="https://www.islamweb.net" target="_blank" rel="noopener">islamweb.net</a> · <a href="https://binbaz.org.sa" target="_blank" rel="noopener">binbaz.org.sa</a> · <a href="https://binothaimeen.net" target="_blank" rel="noopener">binothaimeen.net</a></div></div>';
  h+='<div class="card"><div class="card-h"><span class="dot"></span>مواقيت الصلاة والقبلة</div>'+
     '<div class="small">المواقيت بتتحسب على جهازك من إحداثيات المدينة نفسها (مش باسم المدينة)، بطريقة <b>الهيئة المصرية العامة للمساحة</b>، فبتشتغل من غير إنترنت. زاوية القبلة محسوبة هندسيًا من الإحداثيات إلى الكعبة.</div>'+
     '<div class="src">معادلات المواقيت معتمدة على حساب الشمس، والاختبارات اللي عملناها بتطابق مواقيت الهيئة المصرية للمدن المصرية.</div></div>';
  h+='<div class="card"><div class="card-h"><span class="dot"></span>القصص والسيرة</div>'+
     '<div class="small">القصص والمحطات معروضة بنصوص الآيات نفسها وتفسير «الميسر»، من غير أي سرد مكتوب من عندنا. التاريخ مكتوب بس لما يكون من مصدر مسمّى (تاريخ غزوة بدر من دار الإفتاء).</div></div>';
  h+='<div class="note">لو لقيت خطأ في نص آية أو ذكر أو فتوى، ده مش مقصود — كل النصوص منقولة من مصادرها، وأي تصحيح بيبدأ من المصدر الأصلي.</div>';
  appEl.innerHTML=h;
}
var deferredPrompt=null;
function viewSettings(){
  navEl.innerHTML='';
  var h=topbar('الإعدادات','',{back:true});
  h+='<div class="card"><div class="card-h"><span class="dot"></span>الشكل</div>'+
     '<div class="row"><span><span class="t">الوضع الليلي</span><br><span class="s">ألوان أهدأ للقراءة بالليل</span></span>'+
     '<button class="btn ghost" style="margin-inline-start:auto" data-act="theme">'+(S.theme==='dark'?'مفتوح':'مقفول')+'</button></div>'+
     '<div class="row"><span><span class="t">حجم خط القرآن</span><br><span class="s">'+arNum(S.qsize)+' بكسل</span></span>'+
     '<span style="margin-inline-start:auto;display:flex;gap:6px"><button class="iconbtn" data-act="qsize" data-d="1">+</button><button class="iconbtn" data-act="qsize" data-d="-1">−</button></span></div></div>';
  h+='<div class="card"><div class="card-h"><span class="dot"></span>المكان</div>'+
     '<div class="row"><span><span class="t">'+esc(placeName())+'</span><br><span class="s">'+esc(place().gov)+' — المواقيت والقبلة على إحداثيات المكان ده</span></span>'+
     '<a class="btn ghost" style="margin-inline-start:auto" href="#/prayer">تغيير</a></div></div>';
  h+='<div class="card"><div class="card-h"><span class="dot"></span>التثبيت</div>'+
     '<div class="small">ديننا بيشتغل من المتصفح وبيتثبّت على الشاشة الرئيسية زي أي تطبيق.</div>'+
     '<div class="src">أندرويد (كروم): القائمة ⋮ ← «التثبيت وإنشاء اختصار» ← «تثبيت».<br>آيفون (سفاري): زرار المشاركة ← «إضافة إلى الشاشة الرئيسية».</div>'+
     (deferredPrompt?'<div style="margin-top:10px"><button class="btn wide" data-act="install">ثبّت التطبيق دلوقتي</button></div>':'')+'</div>';
  h+='<div class="card"><div class="card-h"><span class="dot"></span>عن التطبيق</div>'+
     '<div class="small">ديننا — نسخة أولى (١). المحتوى: قرآن كامل يشتغل أوفلاين، أذكار حصن المسلم، مواقيت الصلاة والقبلة، دروس فقه من دار الإفتاء، قصص وسيرة بالآيات، ومسابقات.</div>'+
     '<div class="src"><a href="#/sources">صفحة المصادر</a> · <a href="#/install">طريقة التثبيت</a></div></div>';
  h+='<div class="card"><div class="card-h"><span class="dot"></span>البيانات</div>'+
     '<div class="row"><span><span class="t">مسح المحفوظات</span><br><span class="s">آخر موضع قراءة، عدّادات التسبيح، نتائج المسابقات</span></span>'+
     '<button class="btn ghost" style="margin-inline-start:auto" data-act="clear">مسح</button></div></div>';
  h+='<div class="foot">ديننا · صُنع ليكون معاك في كل يوم</div>';
  appEl.innerHTML=h;
}

function useMyLocation(){
  if(!navigator.geolocation){ toast('الجهاز مش بيدعم تحديد الموقع'); return; }
  toast('بجيب موقعك…');
  navigator.geolocation.getCurrentPosition(function(pos){
    places().then(function(P){
      var lat=pos.coords.latitude, lon=pos.coords.longitude, best=null, bd=1e9, i, j;
      for(i=0;i<P.length;i++) for(j=0;j<P[i].cities.length;j++){
        var c=P[i].cities[j], d=Math.abs(c.lat-lat)+Math.abs(c.lon-lon);
        if(d<bd){ bd=d; best={gov:P[i].gov, city:c.name, lat:c.lat, lon:c.lon}; }
      }
      if(best){ S.place=best; saveS(); toast('المكان: '+best.city); if(location.hash.indexOf('prayer')>-1) drawPrayer(); else viewPrayer(); }
    });
  },function(){ toast('مش قادر أجيب موقعك — اختار المدينة يدوي'); },{timeout:8000});
}


/* ============================ الصيام ============================ */
var WD_AR=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
var WD_SHORT=['أحد','اثن','ثلا','أرب','خمي','جمع','سبت'];
var FD=null, fastAnchor=new Date();
function fastingData(){ return FD? Promise.resolve(FD) : data('fasting').then(function(j){ FD=j; return j; }); }
function hnum(date){
  try{
    var d=new Date(date.getFullYear(),date.getMonth(),date.getDate(),12,0,0);
    var p=new Intl.DateTimeFormat('en-u-ca-islamic-umalqura',{day:'numeric',month:'numeric',year:'numeric'}).formatToParts(d);
    var o={}; for(var i=0;i<p.length;i++) o[p[i].type]=p[i].value;
    return {d:+o.day, m:+o.month, y:+o.year};
  }catch(e){ return null; }
}
function hMonthName(date){
  try{ return new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura',{month:'long'}).format(date); }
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
  return '<a class="qrow" href="#/fasting"><span class="ic">'+IC.prayer+'</span>'+
    '<span><span class="qt">'+esc(c.t)+'</span><span class="qs">'+esc(c.s)+'</span></span><span class="chev">‹</span></a>';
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
    body+='<div class="cd'+(c.tags.length?' fast':'')+(c.today?' today':'')+'">'+
      '<span class="dn">'+arNum(c.h.d)+'</span>'+
      (c.tags.length?'<span class="dt"></span>':'')+'</div>';
  }
  return '<div class="calhead"><button class="calbtn" data-act="calnav" data-d="-1" aria-label="الشهر السابق">›</button>'+
    '<div class="calmon">'+esc(hMonthName(start))+' '+arNum(h0.y)+' هـ</div>'+
    '<button class="calbtn" data-act="calnav" data-d="1" aria-label="الشهر التالي">‹</button></div>'+
    '<div class="cal">'+hd+body+'</div>';
}
function drawCalArrows(){}
function viewFasting(){
  navBar('more');
  loader('بجيب مواعيد الصيام…');
  fastingData().then(function(F){
    var c=fastCard();
    var h=topbar('الصيام','أيام الصيام وفضلها');
    if(c){
      h+='<div class="fastnow"><div class="ft">'+esc(c.t)+'</div><div class="fs">'+esc(c.s)+'</div></div>';
    }
    h+='<div class="section"><h3>شهر '+esc(hMonthName(hMonthStart(fastAnchor)||new Date()))+'</h3></div>';
    h+='<div class="card" id="calwrap">'+drawFastingCal()+'</div>';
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
    h+=QUIET;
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
         '<div class="sht">'+esc(s.text)+'</div><div class="shl">';
      for(var j=0;j<s.links.length;j++){
        h+='<a class="shlink" href="'+esc(s.links[j].url)+'" target="_blank" rel="noopener">'+esc(s.links[j].label)+' ↗</a>';
      }
      h+='</div></div>';
      var nx=SH.sheikhs[i+1];
      if(!nx || (nx.group && nx.group!==s.group)) h+='</div>';
    }
    h+=QUIET;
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
  h+='<div class="note">بعض المواقع مش بتقبل لينك فيه السؤال، فبنفتح جوجل مقصور على الموقع نفسه — النتيجة بتفضل من الموقع الرسمي.</div>';
  h+=QUIET;
  appEl.innerHTML=h;
}
function askQuery(){
  var e=document.getElementById('askq');
  return e? String(e.value||'').trim() : '';
}

/* ============================ الراوتر ============================ */
var timers=[];
function stopTimers(){ for(var i=0;i<timers.length;i++) clearInterval(timers[i]); timers=[]; }
function route(){
  stopTimers(); closeSheet(); compassOn=false;
  var h=(location.hash||'').replace(/^#\/?/,'');
  var p=h.split('/'), r=p[0]||'home', a=p[1]||'';
  window.scrollTo(0,0);
  if(r==='' || r==='home') return viewHome();
  if(r==='more') return viewMore();
  if(r==='quran') return a?viewSurah(a):viewQuran();
  if(r==='adhkar') return a?viewDoor(a):viewAdhkar();
  if(r==='tasbih') return viewTasbih();
  if(r==='prayer') return viewPrayer();
  if(r==='learn') return a?viewLesson(a):viewLearn();
  if(r==='stories') return viewStories();
  if(r==='story') return viewStory(a);
  if(r==='seerah') return viewSeerah(a);
  if(r==='quiz') return a?startQuiz(a):viewQuiz();
  if(r==='fasting') return viewFasting();
  if(r==='sheikhs') return viewSheikhs();
  if(r==='ask') return viewAsk();
  if(r==='sources') return viewSources();
  if(r==='settings') return viewSettings();
  if(r==='install'){ location.hash='#/settings'; return; }
  return viewHome();
}
function dhikrTap(door,idx,c){
  var v=dhikrState(door,idx)+1;
  if(v>c) v=c;
  setDhikr(door,idx,v);
  haptic(v>=c?[16,40,16]:10);
  var el=document.getElementById('dc-'+door+'-'+idx);
  var card=document.querySelector('.dh[data-door="'+door+'"][data-idx="'+idx+'"]');
  if(v>=c){
    if(el) el.textContent='تم ✓';
    if(card){ card.classList.add('done'); var b=card.querySelector('.do'); if(b) b.textContent='تم ✓'; }
    toast('تمّ العدد ✓');
  } else if(el){ el.textContent=arNum(v)+' من '+arNum(c); }
}
document.addEventListener('click',function(e){
  var t=e.target.closest('[data-act]');
  if(t){
    var act=t.getAttribute('data-act');
    if(act==='back'){ if(history.length>1) history.back(); else location.hash='#/home'; return; }
    if(act==='go'){ location.hash=t.getAttribute('data-href'); return; }
    if(act==='closesheet'){ closeSheet(); return; }
    if(act==='qsize'){ S.qsize=Math.min(34,Math.max(19,S.qsize+(+t.getAttribute('data-d'))*2)); saveS();
      var qt=document.getElementById('qt'); if(qt) qt.style.fontSize=S.qsize+'px'; else toast('حجم الخط: '+arNum(S.qsize));
      if(location.hash.indexOf('settings')>-1) viewSettings(); return; }
    if(act==='dhikr'){ dhikrTap(+t.getAttribute('data-door'),+t.getAttribute('data-idx'),+t.getAttribute('data-c')); return; }
    if(act==='tbpreset'){ return; }
    if(act==='tbreset'){ store.set('deenna.tb',{p:store.get('deenna.tb',{p:0}).p,n:0}); viewTasbih(); return; }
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
    if(act==='ans'){ answer(+t.getAttribute('data-i')); return; }
    if(act==='nextq'){ QZ.i++; renderQuiz(); return; }
    if(act==='theme'){ S.theme=S.theme==='dark'?'light':'dark'; saveS(); applyTheme(); viewSettings(); return; }
    if(act==='install'){ if(deferredPrompt){ deferredPrompt.prompt(); deferredPrompt=null; } return; }
    if(act==='clear'){ if(confirm('متأكد إنك عايز تمسح المحفوظات؟')){ P={lastRead:null,tasbih:{},dhikr:{},quiz:{}}; saveP(); store.set('deenna.tb',{p:0,n:0}); toast('اتمسحت'); } return; }
    return;
  }
  var ay=e.target.closest('.ayah');
  if(ay){ openAyah(+ay.getAttribute('data-sid'),+ay.getAttribute('data-i')); }
});
window.addEventListener('beforeinstallprompt',function(e){ e.preventDefault(); deferredPrompt=e; });
window.addEventListener('online',function(){ toast('رجع الاتصال ✓'); });
window.addEventListener('offline',function(){ toast('مفيش إنترنت — التطبيق شغال من المحفوظ'); });
applyTheme();
window.addEventListener('hashchange',route);
if('serviceWorker' in navigator){
  window.addEventListener('load',function(){ navigator.serviceWorker.register('sw.js').catch(function(){}); });
}
route();
})();
