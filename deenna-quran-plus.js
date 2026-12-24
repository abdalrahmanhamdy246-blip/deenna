/* ديننا v176: إصلاح إذاعتي مكة والقاهرة (radiojar بيحوّل لـhttp فالمتصفح بيحجبه) + زر إيقاف لكل إذاعة. v175: تسجيل صفحات إضافات القرآن في الراوتر الرئيسي (لينك مباشر/refresh) + رسم فوري من غير تأخير */
(function(){
'use strict';
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function store(k,v){try{if(v===undefined)return JSON.parse(localStorage.getItem(k));localStorage.setItem(k,JSON.stringify(v))}catch(e){return null}}
function norm(t){return String(t||'').replace(/[ً-ٰٟ]/g,'').replace(/[إأآا]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/ؤ/g,'و').replace(/ئ/g,'ي').trim()}
function nowMsg(t){var el=document.getElementById('qp-now');if(el)el.textContent=t}
/* ===== تكبير الخط العام (كبار السن وضعاف البصر) ===== */
var BASE_FS={10:10,11:11,12:12,13:13,14:14,15:15,17:17,19:19,21:21,27:27,30:30};
function fontScale(){var v=+store('deenna.fontScale');if([100,115,130,150].indexOf(v)<0){var s=store('deenna.settings')||{};v=+s.fontScale;if([100,115,130,150].indexOf(v)>-1)store('deenna.fontScale',v)}return [100,115,130,150].indexOf(v)>-1?v:100}
function applyFontScale(){var f=fontScale()/100,r=document.documentElement.style;
  for(var k in BASE_FS)r.setProperty('--fs-'+k,Math.round(BASE_FS[k]*f)+'px');
  document.documentElement.setAttribute('data-fontscale',fontScale());}
function setFontScale(v){store('deenna.fontScale',v);applyFontScale();
  var el=document.getElementById('qp-fs-val');if(el)el.textContent=v+'٪';
  document.querySelectorAll('[data-qp-fs]').forEach(function(b){b.classList.toggle('on',+b.getAttribute('data-qp-fs')===v)});}
applyFontScale();

var TAFSIRS=[['ar.muyassar','التفسير الميسر — مجمع الملك فهد'],['ar.jalalayn','تفسير الجلالين'],['ar.waseet','التفسير الوسيط — طنطاوي'],['ar.baghawi','تفسير البغوي'],['ar.qurtubi','تفسير القرطبي'],['ar.miqbas','تنوير المقباس من تفسير ابن عباس']];
var TRANS=[['en.sahih','English — Saheeh International'],['en.pickthall','English — Pickthall'],['fr.hamidullah','Français — Hamidullah'],['ur.jalandhry','اردو — جالندھری'],['id.indonesian','Bahasa Indonesia'],['tr.diyanet','Türkçe — Diyanet'],['es.cortes','Español — Cortés'],['de.bubenheim','Deutsch — Bubenheim'],['bn.bengali','বাংলা'],['en.transliteration','نطق لاتيني (Transliteration)']];
var audio=null,hls=null,curUrl='',curLabel='';
function refreshBtns(){document.querySelectorAll('[data-qp-radio]').forEach(function(b){
  var on=b.getAttribute('data-qp-radio')===curUrl;
  b.textContent=on?'⏹ إيقاف':'▶ شغّل';b.setAttribute('aria-pressed',on?'true':'false');});}
function stopAudio(){if(hls){try{hls.destroy()}catch(e){}hls=null}
  if(audio){try{audio.pause();audio.removeAttribute('src');audio.load()}catch(e){}audio=null}
  curUrl='';curLabel='';refreshBtns();}
function loadHls(cb){if(window.Hls)return cb();
  var sc=document.createElement('script');sc.src='hls.light.min.js?v=1';
  sc.onload=cb;sc.onerror=function(){nowMsg('مش قادر أشغّل إذاعة مكة دلوقتي — اتأكد من الإنترنت وجرّب تاني')};
  document.head.appendChild(sc);}
function play(url,label){
  if(curUrl===url){stopAudio();nowMsg('');return} /* نفس الزر = إيقاف */
  stopAudio();curUrl=url;curLabel=label;refreshBtns();
  audio=new Audio();audio.preload='none';nowMsg('⏳ بيتصل… '+label);
  var mine=audio;
  audio.addEventListener('playing',function(){if(audio===mine)nowMsg('🔊 '+label)});
  audio.addEventListener('error',function(){if(audio===mine&&!hls){nowMsg('مش قادر أشغّل الصوت ده — جرّب تاني أو اختار غيره');stopAudio()}});
  audio.addEventListener('ended',function(){if(audio===mine){nowMsg('');stopAudio()}});
  var start=function(){if(audio!==mine)return;
    mine.play().catch(function(){if(audio===mine){nowMsg('مش قادر أشغّل الصوت دلوقتي — اتأكد من الإنترنت');stopAudio()}});};
  if(/\.m3u8($|\?)/.test(url)&&window.MediaSource){ /* كروم بيقول maybe على HLS بس التشغيل الفعلي مش مضمون في WebView */
    loadHls(function(){if(audio!==mine)return;
      if(!window.Hls||!Hls.isSupported()){nowMsg('المتصفح ده مش بيدعم بث إذاعة مكة');stopAudio();return}
      hls=new Hls({enableWorker:false});
      hls.on(Hls.Events.ERROR,function(ev,data){if(data&&data.fatal&&audio===mine){
        nowMsg('بث إذاعة مكة وقف — اضغط شغّل تاني');stopAudio();}});
      hls.loadSource(url);hls.attachMedia(mine);start();});
  }else{mine.src=url;start();}
}
var QP_STYLE='<style>'+
'.qp-radio-row{position:relative;overflow:hidden;display:flex;align-items:center;gap:13px;text-decoration:none;color:#fff!important;border:0!important;border-radius:22px;padding:18px 16px;margin:0 0 12px;box-shadow:0 14px 30px rgba(11,95,110,.38);background:radial-gradient(circle at 6% 10%,rgba(255,209,102,.5) 0 26px,transparent 27px),radial-gradient(circle at 94% 95%,rgba(255,255,255,.22) 0 46px,transparent 47px),linear-gradient(120deg,#0a7a52,#0e7490 52%,#123f35)}'+
'.qp-radio-ico{display:grid;place-items:center;width:60px;height:60px;flex:0 0 auto;border-radius:19px;background:rgba(255,255,255,.24);font-size:32px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.35)}'+
'.qp-radio-row .t{color:#fff;font-size:20px;font-weight:800}.qp-radio-row .s{color:rgba(255,255,255,.94);font-size:13px;line-height:1.6}'+
'.qp-live{display:inline-block;margin-top:7px;background:#ffd166;color:#4a2c00;font-size:11.5px;font-weight:800;border-radius:999px;padding:3px 10px}'+
'.qp-radio-row .chev{display:grid;place-items:center;width:36px;height:36px;flex:0 0 auto;margin-inline-start:auto;border-radius:50%;background:rgba(255,255,255,.24);color:#fff;font-size:21px}'+
'.qp-pin-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:0 0 14px}'+
'.qp-pin{position:relative;overflow:hidden;color:#fff;border-radius:24px;padding:18px 16px;box-shadow:0 14px 30px rgba(0,0,0,.30)}'+
'.qp-pin::after{content:"";position:absolute;width:118px;height:118px;border-radius:50%;background:rgba(255,255,255,.15);inset-inline-end:-42px;top:-54px;pointer-events:none}'+
'.qp-pin>*{position:relative;z-index:1}.qp-pin-makkah{background:linear-gradient(140deg,#0a7a52,#123f35)}.qp-pin-cairo{background:linear-gradient(140deg,#0877b8,#0e7490)}'+
'.qp-pin-ico{display:grid;place-items:center;width:56px;height:56px;border-radius:18px;background:rgba(255,255,255,.24);font-size:38px;line-height:1;margin-bottom:10px}'+
'.qp-pin b{display:block;font-size:18px;line-height:1.55;margin-bottom:5px}.qp-pin span{display:block;color:rgba(255,255,255,.93);font-size:13px;line-height:1.7;margin-bottom:12px}'+
'.qp-pin-btn{background:#ffd166!important;color:#4a2c00!important;border:0!important;font-weight:800;border-radius:999px!important;padding:11px 20px!important}'+
'@media(max-width:420px){.qp-pin-grid{grid-template-columns:1fr}}'+
'</style>';
function head(t,sub){return '<div class="card"><div class="card-h"><span class="dot"></span>'+esc(t)+'</div><div class="small">'+esc(sub)+'</div></div>'}
function app(){return document.getElementById('app')}

function viewHub(){
  app().innerHTML=QP_STYLE+head('القرآن الكريم — إضافات','إذاعات القرآن أولًا، وبعدها التفسير والترجمات وقرّاء أكثر وتكبير الخط لكبار السن.')+
  '<a class="qp-radio-row" href="#/radio"><span class="qp-radio-ico" aria-hidden="true">📻</span><span><span class="t">إذاعات القرآن</span><br><span class="s">إذاعة القرآن الكريم من مكة المكرمة والقاهرة، وإذاعات قرآن على مدار الساعة</span><br><span class="qp-live">🔴 بث مباشر — اضغط واسمع</span></span><span class="chev">‹</span></a>'+
  '<a class="row card" href="#/tafsir-trans" style="text-decoration:none;color:inherit"><span><span class="t">📖 التفسير والترجمات</span><br><span class="s">٦ تفاسير عربية وترجمات بلغات كتير، آية آية</span></span><span class="chev">‹</span></a>'+
  '<a class="row card" href="#/reciters-all" style="text-decoration:none;color:inherit"><span><span class="t">🎙️ كل القرّاء</span><br><span class="s">أكتر من ٢٠٠ قارئ من مكتبة mp3quran</span></span><span class="chev">‹</span></a>'+
  fontCard()+
  '<div class="note">المصحف الكامل بالتفسير الميسر موجود أصلًا في قسم القرآن ويشتغل أوفلاين. الإضافات دي محتاجة إنترنت لأنها بتتبث من مصادرها.</div>';
  bindFont();
}
function fontCard(){var cur=fontScale(),btns=[100,115,130,150].map(function(v){
  return '<button class="thbtn'+(v===cur?' on':'')+'" data-qp-fs="'+v+'" style="font-size:'+(13+v/10)+'px">'+v+'٪</button>'}).join('');
  return '<div class="card" id="qp-fontcard"><div class="card-h"><span class="dot"></span>حجم خط التطبيق</div>'+
  '<div class="small">تكبير خط التطبيق كله لتسهيل القراءة على كبار السن وضعاف البصر. الحالي: <b id="qp-fs-val">'+cur+'٪</b></div>'+
  '<div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap">'+btns+'</div>'+
  '<div class="small" style="margin-top:10px">نموذج: بسم الله الرحمن الرحيم — ده حجم الخط الحالي.</div></div>';}
function bindFont(){document.querySelectorAll('[data-qp-fs]').forEach(function(b){
  b.onclick=function(){setFontScale(+b.getAttribute('data-qp-fs'))}});}

function viewTafsir(){
  var opts=function(list){return list.map(function(x){return '<option value="'+x[0]+'">'+esc(x[1])+'</option>'}).join('')};
  app().innerHTML=head('التفسير والترجمات','اختار السورة والآية، وشوف التفسير أو الترجمة. المصدر: AlQuran Cloud (Islamic Network) — النصوص لأصحابها.')+
  '<div class="card"><label class="small">السورة (١–١١٤) <input id="qp-s" type="number" min="1" max="114" value="2" style="width:80px"></label> '+
  '<label class="small">الآية <input id="qp-a" type="number" min="1" value="255" style="width:80px"></label>'+
  '<div style="margin-top:12px"><label class="small">التفسير<br><select id="qp-taf" style="width:100%;padding:10px">'+opts(TAFSIRS)+'</select></label></div>'+
  '<div style="margin-top:12px"><label class="small">الترجمة<br><select id="qp-tr" style="width:100%;padding:10px">'+opts(TRANS)+'</select></label></div>'+
  '<button class="btn wide" id="qp-go" style="margin-top:14px">اعرض الآية</button><div id="qp-out" style="margin-top:14px"></div></div>';
  document.getElementById('qp-go').onclick=function(){
    var s=+document.getElementById('qp-s').value,a=+document.getElementById('qp-a').value;
    var out=document.getElementById('qp-out');
    if(!(s>=1&&s<=114)||!(a>=1)){out.innerHTML='اكتب رقم سورة من ١ لـ ١١٤ ورقم آية صحيح.';return}
    out.innerHTML='بجيب الآية…';
    var eds=['quran-uthmani',document.getElementById('qp-taf').value,document.getElementById('qp-tr').value];
    Promise.all(eds.map(function(e){return fetch('https://api.alquran.cloud/v1/ayah/'+s+':'+a+'/'+e).then(function(r){return r.json()}).catch(function(){return null})}))
    .then(function(rs){
      var t=function(i){return rs[i]&&rs[i].data&&typeof rs[i].data.text==='string'?rs[i].data.text:''};
      if(!t(0)){out.innerHTML='الآية دي مش موجودة في السورة دي — اتأكد من رقم السورة والآية وجرّب تاني.';return}
      out.innerHTML='<div style="font-family:var(--font-quran);font-size:26px;line-height:2.4;text-align:center">﴿'+esc(t(0))+'﴾</div>'+
       '<div class="small" style="margin-top:12px"><b>التفسير:</b><br>'+esc(t(1)||'مش متاح دلوقتي')+'</div>'+
       '<div class="small" dir="auto" style="margin-top:12px"><b>الترجمة:</b><br>'+esc(t(2)||'مش متاحة دلوقتي')+'</div>';
    }).catch(function(){out.innerHTML='مش قادر أوصل للمصدر — اتأكد من الإنترنت وجرّب تاني.'});
  };
}

var recCache=null;
function viewReciters(){
  app().innerHTML=head('كل القرّاء','مكتبة mp3quran.net — بث مباشر من مصدرها مع ذكر المصدر، من غير إعادة نشر للملفات.')+
  '<div class="card"><div class="search"><span>🔍</span><input id="qp-rq" placeholder="دوّر على قارئ بالاسم"></div>'+
  '<label class="small">رقم السورة <input id="qp-rs" type="number" min="1" max="114" value="36" style="width:80px"></label>'+
  '<div class="small" id="qp-now" style="margin:8px 0"></div><button class="btn ghost" id="qp-rstop">⏹ إيقاف</button><div id="qp-rlist">بجيب قائمة القرّاء…</div></div>';
  document.getElementById('qp-rstop').onclick=function(){stopAudio();nowMsg('')};
  function draw(list){
    var q=(document.getElementById('qp-rq').value||'').trim();
    var rows=list.filter(function(r){return !q||norm(r.name).indexOf(norm(q))>-1}).slice(0,300).map(function(r){
      var m=(r.moshaf||[])[0];if(!m)return '';
      var tot=m.surah_total||114;
      return '<div class="row"><span><span class="t">'+esc(r.name)+'</span><br><span class="s">'+esc(m.name||'')+(tot<114?' — متاح '+tot+' سورة':'')+'</span></span>'+
      '<button class="btn ghost" style="margin-inline-start:auto" data-qp-play="'+esc(m.server)+'" data-qp-surahs="'+esc(m.surah_list||'')+'" data-qp-name="'+esc(r.name)+'">'+'▶ اسمع</button></div>'}).join('');
    document.getElementById('qp-rlist').innerHTML='<div class="small">عدد القرّاء: '+list.length+'</div>'+(rows||'<div class="empty">مفيش قارئ بالاسم ده</div>');
    document.querySelectorAll('[data-qp-play]').forEach(function(b){b.onclick=function(){
      var s=+document.getElementById('qp-rs').value;
      if(!(s>=1&&s<=114)){nowMsg('اكتب رقم سورة من ١ لـ ١١٤');return}
      var avail=(b.getAttribute('data-qp-surahs')||'').split(',');
      if(avail.length>1&&avail.indexOf(String(s))<0){nowMsg('السورة دي مش متاحة عند '+b.getAttribute('data-qp-name')+' — جرّب سورة تانية أو قارئ تاني');return}
      play(b.getAttribute('data-qp-play')+String(s).padStart(3,'0')+'.mp3',b.getAttribute('data-qp-name')+' — سورة '+s);}});
  }
  function load(list){recCache=list;draw(list);
    document.getElementById('qp-rq').addEventListener('input',function(){draw(list)});}
  if(recCache)return load(recCache);
  fetch('https://www.mp3quran.net/api/v3/reciters?language=ar').then(function(r){return r.json()})
    .then(function(j){load(j.reciters||[])})
    .catch(function(){document.getElementById('qp-rlist').innerHTML='مش قادر أوصل لمكتبة القرّاء — محتاجة إنترنت.'});
}

var radioCache=null;
function viewRadio(){
  app().innerHTML=QP_STYLE+head('📻 إذاعات القرآن','إذاعة القرآن الكريم من مكة المكرمة والقاهرة أولًا، وبعدها إذاعات mp3quran.net على مدار الساعة.')+
  '<div class="card"><div class="search"><span>🔍</span><input id="qp-dq" placeholder="دوّر على إذاعة"></div>'+
  '<div class="small" id="qp-now" style="margin:8px 0"></div>'+
  '<button class="btn ghost" id="qp-stop">⏹ إيقاف البث</button><div id="qp-dlist">بجيب الإذاعات…</div><div class="small" id="qp-radio-note"></div></div>';
  document.getElementById('qp-stop').onclick=function(){stopAudio();document.getElementById('qp-now').textContent=''};
  document.getElementById('qp-dq').addEventListener('input',function(){draw(radioCache||[])});
  function draw(list){
    var q=(document.getElementById('qp-dq').value||'').trim();
    var pinned=[{name:'إذاعة القرآن الكريم من مكة المكرمة',url:'https://live.kwikmotion.com/sbrksaquranradiolive/ksaquranradio/playlist.m3u8'},
      {name:'إذاعة القرآن الكريم من القاهرة',url:'https://radio.xecod.com/station/quran-cairo'}];
    var rest=list.filter(function(r){return r.url.indexOf('radiojar.com')<0&&r.url.indexOf('radio.xecod.com')<0&&r.url.indexOf('kwikmotion.com')<0&&r.url.indexOf('translation_quran_Korean')<0 /* 401 عند الفحص 2026-12-23 */});
    var sorted=pinned.concat(rest);
    var match=function(r){return !q||norm(r.name).indexOf(norm(q))>-1};
    var pinHtml=pinned.filter(match).map(function(r){
      var haram=r.url.indexOf('kwikmotion.com')>-1;
      return '<div class="qp-pin '+(haram?'qp-pin-makkah':'qp-pin-cairo')+'"><span class="qp-pin-ico" aria-hidden="true">'+(haram?'🕋':'🇪🇬')+'</span>'+
      '<b>'+esc(r.name)+'</b><span>🔴 بث مباشر على مدار الساعة</span>'+
      '<button class="btn qp-pin-btn" data-qp-radio="'+esc(r.url)+'" data-qp-name="'+esc(r.name)+'">▶ شغّل</button></div>'}).join('');
    var rows=rest.filter(match).map(function(r){
      return '<div class="row"><span><span class="t">📻 '+esc(r.name)+'</span></span>'+
      '<button class="btn ghost" style="margin-inline-start:auto" data-qp-radio="'+esc(r.url)+'" data-qp-name="'+esc(r.name)+'">▶ شغّل</button></div>'}).join('');
    document.getElementById('qp-dlist').innerHTML='<div class="small" style="margin:10px 0">عدد الإذاعات: '+sorted.length+'</div>'+
      (pinHtml?'<div class="qp-pin-grid">'+pinHtml+'</div>':'')+
      (rows||(pinHtml?'':'<div class="empty">مفيش إذاعة بالاسم ده</div>'));
    document.querySelectorAll('[data-qp-radio]').forEach(function(b){b.onclick=function(){
      play(b.getAttribute('data-qp-radio'),b.getAttribute('data-qp-name'));}});refreshBtns();
  }
  if(radioCache)return draw(radioCache);
  draw([]); /* مكة والقاهرة باينين فورًا حتى قبل ما قائمة mp3quran توصل */
  fetch('https://www.mp3quran.net/api/v3/radios?language=ar').then(function(r){return r.json()})
    .then(function(j){radioCache=j.radios||[];draw(radioCache)})
    .catch(function(){var n=document.getElementById('qp-radio-note');if(n)n.textContent='مش قادر أوصل لباقي الإذاعات دلوقتي — مكة والقاهرة فوق شغالين من روابطهم المباشرة.'});
}

var ROUTES={'#/quran-plus':viewHub,'#/tafsir-trans':viewTafsir,'#/reciters-all':viewReciters,'#/radio':viewRadio};
var lastHash='',lastAt=0;
function maybeRoute(){var fn=ROUTES[location.hash];if(!fn)return;
  var now=Date.now();
  if(location.hash===lastHash&&now-lastAt<300)return; /* الراوتر الرئيسي واحنا ممكن ننادي في نفس اللحظة */
  lastHash=location.hash;lastAt=now;fn();}
window.addEventListener('hashchange',function(){if(!ROUTES[location.hash])stopAudio();maybeRoute();});
maybeRoute();
/* بطاقة في قسم القرآن + كارت الخط في الإعدادات */
new MutationObserver(function(){
  if(location.hash==='#/quran'&&!document.getElementById('qp-card')){
    var tools=[].slice.call(document.querySelectorAll('.sc-h')).filter(function(e){return e.textContent.indexOf('أدوات القرآن')>-1})[0];
    if(tools){
      var st=document.createElement('style');st.textContent=QP_STYLE.replace(/<\/?style>/g,'');document.head.appendChild(st);
      var rb=document.createElement('a');rb.id='qp-radio-card';rb.href='#/radio';rb.className='qp-radio-row';
      rb.innerHTML='<span class="qp-radio-ico" aria-hidden="true">📻</span><span><span class="t">إذاعات القرآن</span><br><span class="s">مكة المكرمة والقاهرة وإذاعات على مدار الساعة</span><br><span class="qp-live">🔴 بث مباشر — اضغط واسمع</span></span><span class="chev">‹</span>';
      tools.parentNode.insertBefore(rb,tools.nextSibling);
      var a=document.createElement('a');a.id='qp-card';a.href='#/quran-plus';
      a.className='row card';a.style.cssText='text-decoration:none;color:inherit';
      a.innerHTML='<span><span class="t">🕋 تفسير وترجمات وقرّاء القرآن</span><br><span class="s">٦ تفاسير وأكتر من ٢٠٠ قارئ وتكبير خط</span></span><span class="chev">‹</span>';
      rb.parentNode.insertBefore(a,rb.nextSibling);
    }
  }
  if(location.hash==='#/settings'&&!document.getElementById('qp-fontcard')&&app().children.length){
    var d=document.createElement('div');d.innerHTML=fontCard();app().appendChild(d.firstChild);bindFont();
  }
}).observe(document.body,{childList:true,subtree:true});
window.__QP={fontScale:fontScale,setFontScale:setFontScale,routes:Object.keys(ROUTES),render:maybeRoute};
})();
