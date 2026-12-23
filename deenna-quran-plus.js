/* ديننا v173 (معاينة): تفسير وترجمات + قرّاء mp3quran + إذاعات + تكبير خط عام */
(function(){
'use strict';
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function store(k,v){try{if(v===undefined)return JSON.parse(localStorage.getItem(k));localStorage.setItem(k,JSON.stringify(v))}catch(e){return null}}
/* ===== تكبير الخط العام (كبار السن وضعاف البصر) ===== */
var BASE_FS={10:10,11:11,12:12,13:13,14:14,15:15,17:17,19:19,21:21,27:27,30:30};
function fontScale(){var s=store('deenna.settings')||{};var v=+s.fontScale;return [100,115,130,150].indexOf(v)>-1?v:100}
function applyFontScale(){var f=fontScale()/100,r=document.documentElement.style;
  for(var k in BASE_FS)r.setProperty('--fs-'+k,Math.round(BASE_FS[k]*f)+'px');
  document.documentElement.setAttribute('data-fontscale',fontScale());}
function setFontScale(v){var s=store('deenna.settings')||{};s.fontScale=v;store('deenna.settings',s);applyFontScale();
  var el=document.getElementById('qp-fs-val');if(el)el.textContent=v+'٪';
  document.querySelectorAll('[data-qp-fs]').forEach(function(b){b.classList.toggle('on',+b.getAttribute('data-qp-fs')===v)});}
applyFontScale();

var TAFSIRS=[['ar.muyassar','التفسير الميسر — مجمع الملك فهد'],['ar.jalalayn','تفسير الجلالين'],['ar.waseet','التفسير الوسيط — طنطاوي'],['ar.baghawi','تفسير البغوي'],['ar.qurtubi','تفسير القرطبي'],['ar.miqbas','تنوير المقباس من تفسير ابن عباس']];
var TRANS=[['en.sahih','English — Saheeh International'],['en.pickthall','English — Pickthall'],['fr.hamidullah','Français — Hamidullah'],['ur.jalandhry','اردو — جالندھری'],['id.indonesian','Bahasa Indonesia'],['tr.diyanet','Türkçe — Diyanet'],['es.cortes','Español — Cortés'],['de.bubenheim','Deutsch — Bubenheim'],['bn.bengali','বাংলা'],['en.transliteration','نطق لاتيني (Transliteration)']];
var audio=null;
function stopAudio(){if(audio){try{audio.pause()}catch(e){}audio=null}}
function play(url,label){stopAudio();audio=new Audio(url);audio.play().catch(function(){alert('مش قادر أشغّل الصوت دلوقتي — اتأكد من الإنترنت')});
  var el=document.getElementById('qp-now');if(el)el.textContent='🔊 '+label;}
function head(t,sub){return '<div class="card"><div class="card-h"><span class="dot"></span>'+esc(t)+'</div><div class="small">'+esc(sub)+'</div></div>'}
function app(){return document.getElementById('app')}

function viewHub(){
  app().innerHTML=head('القرآن الكريم — إضافات','التفسير والترجمات، قرّاء أكثر، إذاعات القرآن والبث من الحرمين، وتكبير الخط لكبار السن.')+
  '<a class="row card" href="#/tafsir-trans" style="text-decoration:none;color:inherit"><span><span class="t">📖 التفسير والترجمات</span><br><span class="s">٦ تفاسير عربية وترجمات بلغات كتير، آية آية</span></span><span class="chev">‹</span></a>'+
  '<a class="row card" href="#/reciters-all" style="text-decoration:none;color:inherit"><span><span class="t">🎙️ كل القرّاء</span><br><span class="s">أكتر من ٢٠٠ قارئ من مكتبة mp3quran</span></span><span class="chev">‹</span></a>'+
  '<a class="row card" href="#/radio" style="text-decoration:none;color:inherit"><span><span class="t">📻 إذاعات القرآن والحرمين</span><br><span class="s">بث مباشر من مكة والمدينة وإذاعات قرآن</span></span><span class="chev">‹</span></a>'+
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
    var out=document.getElementById('qp-out');out.innerHTML='بجيب الآية…';
    var eds=['quran-uthmani',document.getElementById('qp-taf').value,document.getElementById('qp-tr').value];
    Promise.all(eds.map(function(e){return fetch('https://api.alquran.cloud/v1/ayah/'+s+':'+a+'/'+e).then(function(r){return r.json()})}))
    .then(function(rs){
      var t=function(i){return rs[i]&&rs[i].data?rs[i].data.text:''};
      out.innerHTML='<div style="font-family:var(--font-quran);font-size:26px;line-height:2.4;text-align:center">﴿'+esc(t(0))+'﴾</div>'+
      '<div class="small" style="margin-top:12px"><b>التفسير:</b><br>'+esc(t(1))+'</div>'+
      '<div class="small" dir="auto" style="margin-top:12px"><b>الترجمة:</b><br>'+esc(t(2))+'</div>';
    }).catch(function(){out.innerHTML='مش قادر أوصل للمصدر — اتأكد من الإنترنت وجرّب تاني.'});
  };
}

var recCache=null;
function viewReciters(){
  app().innerHTML=head('كل القرّاء','مكتبة mp3quran.net — بث مباشر من مصدرها مع ذكر المصدر، من غير إعادة نشر للملفات.')+
  '<div class="card"><div class="search"><span>🔍</span><input id="qp-rq" placeholder="دوّر على قارئ بالاسم"></div>'+
  '<label class="small">رقم السورة <input id="qp-rs" type="number" min="1" max="114" value="36" style="width:80px"></label>'+
  '<div class="small" id="qp-now" style="margin:8px 0"></div><div id="qp-rlist">بجيب قائمة القرّاء…</div></div>';
  function draw(list){
    var q=(document.getElementById('qp-rq').value||'').trim();
    var rows=list.filter(function(r){return !q||r.name.indexOf(q)>-1}).slice(0,300).map(function(r){
      var m=(r.moshaf||[])[0];if(!m)return '';
      return '<div class="row"><span><span class="t">'+esc(r.name)+'</span><br><span class="s">'+esc(m.name||'')+'</span></span>'+
      '<button class="btn ghost" style="margin-inline-start:auto" data-qp-play="'+esc(m.server)+'">'+'▶ اسمع</button></div>'}).join('');
    document.getElementById('qp-rlist').innerHTML='<div class="small">عدد القرّاء: '+list.length+'</div>'+(rows||'<div class="empty">مفيش قارئ بالاسم ده</div>');
    document.querySelectorAll('[data-qp-play]').forEach(function(b){b.onclick=function(){
      var s=+document.getElementById('qp-rs').value||1;
      play(b.getAttribute('data-qp-play')+String(s).padStart(3,'0')+'.mp3','سورة '+s);}});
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
  app().innerHTML=head('إذاعات القرآن والحرمين','بث مباشر من mp3quran.net — إذاعة مكة المكرمة والمدينة المنورة وإذاعات قرآن على مدار الساعة.')+
  '<div class="card"><div class="search"><span>🔍</span><input id="qp-dq" placeholder="دوّر على إذاعة"></div>'+
  '<div class="small" id="qp-now" style="margin:8px 0"></div>'+
  '<button class="btn ghost" id="qp-stop">⏹ إيقاف البث</button><div id="qp-dlist">بجيب الإذاعات…</div></div>';
  document.getElementById('qp-stop').onclick=function(){stopAudio();document.getElementById('qp-now').textContent=''};
  function draw(list){
    var q=(document.getElementById('qp-dq').value||'').trim();
    var sorted=list.slice().sort(function(x,y){var h=function(n){return /مكة|المدينة|الحرم/.test(n)?0:1};return h(x.name)-h(y.name)});
    var rows=sorted.filter(function(r){return !q||r.name.indexOf(q)>-1}).map(function(r){
      var haram=/مكة|المدينة|الحرم/.test(r.name);
      return '<div class="row"><span><span class="t">'+(haram?'🕋 ':'📻 ')+esc(r.name)+'</span></span>'+
      '<button class="btn ghost" style="margin-inline-start:auto" data-qp-radio="'+esc(r.url)+'" data-qp-name="'+esc(r.name)+'">▶ شغّل</button></div>'}).join('');
    document.getElementById('qp-dlist').innerHTML='<div class="small">عدد الإذاعات: '+list.length+'</div>'+(rows||'<div class="empty">مفيش إذاعة بالاسم ده</div>');
    document.querySelectorAll('[data-qp-radio]').forEach(function(b){b.onclick=function(){
      play(b.getAttribute('data-qp-radio'),b.getAttribute('data-qp-name'));}});
  }
  function load(list){radioCache=list;draw(list);
    document.getElementById('qp-dq').addEventListener('input',function(){draw(list)});}
  if(radioCache)return load(radioCache);
  fetch('https://www.mp3quran.net/api/v3/radios?language=ar').then(function(r){return r.json()})
    .then(function(j){load(j.radios||[])})
    .catch(function(){document.getElementById('qp-dlist').innerHTML='مش قادر أوصل للإذاعات — محتاجة إنترنت.'});
}

var ROUTES={'#/quran-plus':viewHub,'#/tafsir-trans':viewTafsir,'#/reciters-all':viewReciters,'#/radio':viewRadio};
function maybeRoute(){var fn=ROUTES[location.hash];if(fn)setTimeout(fn,60);}
window.addEventListener('hashchange',function(){if(!ROUTES[location.hash])stopAudio();maybeRoute();});
maybeRoute();
/* بطاقة في قسم القرآن + كارت الخط في الإعدادات */
new MutationObserver(function(){
  if(location.hash==='#/quran'&&!document.getElementById('qp-card')){
    var tools=[].slice.call(document.querySelectorAll('.sc-h')).filter(function(e){return e.textContent.indexOf('أدوات القرآن')>-1})[0];
    if(tools){var a=document.createElement('a');a.id='qp-card';a.href='#/quran-plus';
      a.className='row card';a.style.cssText='text-decoration:none;color:inherit';
      a.innerHTML='<span><span class="t">🕋 تفسير وترجمات وقرّاء وإذاعات الحرمين</span><br><span class="s">أكتر من ٢٠٠ قارئ وبث مباشر وتكبير خط</span></span><span class="chev">‹</span>';
      tools.parentNode.insertBefore(a,tools.nextSibling);}
  }
  if(location.hash==='#/settings'&&!document.getElementById('qp-fontcard')&&app().children.length){
    var d=document.createElement('div');d.innerHTML=fontCard();app().appendChild(d.firstChild);bindFont();
  }
}).observe(document.body,{childList:true,subtree:true});
window.__QP={fontScale:fontScale,setFontScale:setFontScale,routes:Object.keys(ROUTES)};
})();
