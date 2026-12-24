/* ديننا v180: مصاحف إضافية — مصحف المدينة المطبوع ومصحف التجويد الملون، فاتح وداكن.
   الصفحات صور ٦٠٤ صفحة بتقسيم مصحف المدينة، مولّدة من خطوط KFGQPC V4
   (مجمع الملك فهد) عبر المكتبة القرآنية الشاملة QUL، ومستضافة مفتوحة عند
   SakinaDevGroup على GitHub. النص لم يُعدّل. المصحف الأصلي في التطبيق
   (نص أوفلاين بشكل القراءة الداكن) لم يُلمس. */
(function(){
'use strict';
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function ar(n){return String(n).replace(/\d/g,function(d){return '٠١٢٣٤٥٦٧٨٩'[d]})}
function store(k,v){try{if(v===undefined)return JSON.parse(localStorage.getItem(k));localStorage.setItem(k,JSON.stringify(v))}catch(e){return null}}
function app(){return document.getElementById('app')}
var REPO={madani:'mushaf-madani-cdn',tajweed:'mushaf-tajweed-cdn'};
var TYPES={
 madani:{name:'مصحف المدينة المطبوع',desc:'صفحات مصحف المدينة زي المطبوع بالظبط، ٦٠٤ صفحة و١٥ سطر، حفص عن عاصم، من غير ألوان تجويد.'},
 tajweed:{name:'مصحف التجويد الملون',desc:'نفس صفحات مصحف المدينة، بس أحكام التجويد ملونة عشان تساعدك في التلاوة والتعلم.'}
};
var THEMES={light:'فاتح — ورق أبيض',dark:'داكن — مريح للعين بالليل'};
function urls(type,theme,page){
 return ['https://raw.githubusercontent.com/SakinaDevGroup/'+REPO[type]+'/main/'+theme+'/p'+page+'.png',
         'https://cdn.jsdelivr.net/gh/SakinaDevGroup/'+REPO[type]+'@main/'+theme+'/p'+page+'.png'];
}
function lastPage(){var p=+store('deenna.mushafPage');return p>=1&&p<=604?p:1}
function head(t,sub){return '<div class="card"><div class="card-h"><span class="dot"></span>'+esc(t)+'</div><div class="small">'+esc(sub)+'</div></div>'}
var SRC='<div class="note">المصدر: خطوط مصحف مجمع الملك فهد لطباعة المصحف الشريف (KFGQPC V4) عبر المكتبة القرآنية الشاملة QUL، والصفحات مولّدة ومستضافة مفتوحة عند SakinaDevGroup على GitHub من غير تعديل في النص. الصفحات المصورة محتاجة إنترنت أول مرة، ومصحف التطبيق الأصلي النصي شغال أوفلاين زي ما هو.</div>';

function viewList(){
 var p=lastPage(),h=head('المصاحف','اختار المصحف اللي يريحك. كلهم بتقسيم مصحف المدينة ٦٠٤ صفحة، وهنفتح على آخر صفحة وقفت عندها (صفحة '+ar(p)+').');
 h+='<a class="row card" href="#/mushaf/'+p+'" style="text-decoration:none;color:inherit"><span><span class="t">📖 مصحف ديننا الأصلي</span><br><span class="s">نص أوفلاين بشكل القراءة الداكن، مع تفسير الآيات ونطق الكلمات — زي ما هو من غير تغيير</span></span><span class="chev">‹</span></a>';
 ['madani','tajweed'].forEach(function(type){
  ['light','dark'].forEach(function(theme){
   h+='<a class="row card" href="#/mushaf-page/'+type+'-'+theme+'/'+p+'" style="text-decoration:none;color:inherit;align-items:center">'+
     '<img src="'+urls(type,theme,1)[0]+'" alt="" loading="lazy" style="width:52px;height:104px;object-fit:cover;border-radius:8px;border:1px solid rgba(128,128,128,.35);flex:none" onerror="this.onerror=null;this.src=\''+urls(type,theme,1)[1]+'\'">'+
     '<span><span class="t">'+(type==='tajweed'?'🎨 ':'🕌 ')+TYPES[type].name+' — '+THEMES[theme]+'</span><br><span class="s">'+TYPES[type].desc+'</span></span><span class="chev">‹</span></a>';
  });
 });
 h+=SRC;
 app().innerHTML=h;
}

var surahCache=null;
function loadSurahs(cb){
 if(surahCache)return cb(surahCache);
 Promise.all([fetch('qmeta.json').then(function(r){return r.json()}),fetch('pages.json').then(function(r){return r.json()})])
 .then(function(rs){
  var meta=rs[0].meta,pages=rs[1],start={};
  pages.forEach(function(row){for(var s=row[1];s<=row[3];s++){if(!start[s])start[s]=row[0]}}); /* السورة ممكن تبدأ في نص الصفحة */
  start[1]=1;
  surahCache=meta.map(function(m){return {n:m.n,name:m.name,page:start[m.n]||1}});
  cb(surahCache);
 }).catch(function(){cb(null)});
}

function viewPage(kind,page){
 var parts=kind.split('-'),type=parts[0],theme=parts[1];
 if(!TYPES[type]||!THEMES[theme]){location.hash='#/mushafs';return}
 page=Math.min(604,Math.max(1,+page||1));
 store('deenna.mushafPage',page);
 var u=urls(type,theme,page);
 function navBtn(label,pg,dis){return dis?'<span class="btn ghost" style="opacity:.4;text-align:center">'+label+'</span>':
   '<a class="btn ghost" style="text-align:center;text-decoration:none" href="#/mushaf-page/'+kind+'/'+pg+'">'+label+'</a>'}
 function swBtn(label,k,on){return '<a class="btn '+(on?'':'ghost')+'" style="text-align:center;text-decoration:none;flex:1" href="#/mushaf-page/'+k+'/'+page+'">'+label+'</a>'}
 var h=head(TYPES[type].name+' — '+THEMES[theme],'صفحة '+ar(page)+' من ٦٠٤ · حفص عن عاصم');
 h+='<div style="display:flex;gap:8px;margin-bottom:8px">'+
    swBtn('مصحف المدينة','madani-'+theme,type==='madani')+swBtn('التجويد الملون','tajweed-'+theme,type==='tajweed')+'</div>';
 h+='<div style="display:flex;gap:8px;margin-bottom:12px">'+
    swBtn('☀️ فاتح',type+'-light',theme==='light')+swBtn('🌙 داكن',type+'-dark',theme==='dark')+'</div>';
 h+='<div class="card" style="padding:10px"><div class="small" id="mf-msg">⏳ بنجيب الصفحة…</div>'+
    '<div id="mf-wrap" style="overflow:auto;border-radius:10px"><img id="mf-img" alt="صفحة '+ar(page)+' من '+esc(TYPES[type].name)+'" '+
    'style="width:100%;height:auto;display:block" src="'+u[0]+'"></div>'+
    '<div style="display:flex;gap:8px;margin-top:10px">'+
    '<button class="btn ghost" id="mf-zoom" style="flex:1">🔍 تكبير</button>'+
    '<a class="btn ghost" style="flex:1;text-align:center;text-decoration:none" href="#/mushafs">كل المصاحف</a></div></div>';
 h+='<div style="display:flex;gap:8px;margin:12px 0">'+
    navBtn('‹ الصفحة اللي قبلها',page-1,page<=1)+
    '<span style="align-self:center" class="small">'+ar(page)+' / ٦٠٤</span>'+
    navBtn('الصفحة اللي بعدها ›',page+1,page>=604)+'</div>';
 h+='<div class="card"><label class="small">روح لصفحة (١–٦٠٤) <input id="mf-pg" type="number" min="1" max="604" value="'+page+'" style="width:90px"></label> '+
    '<button class="btn" id="mf-go">روح</button>'+
    '<div style="margin-top:12px"><label class="small">أو روح لسورة<br><select id="mf-surah" style="width:100%;padding:10px"><option value="">بنجهز فهرس السور…</option></select></label></div></div>';
 h+=SRC;
 app().innerHTML=h;
 var img=document.getElementById('mf-img'),msg=document.getElementById('mf-msg'),tried=0;
 img.onload=function(){msg.textContent='';};
 img.onerror=function(){tried++;
   if(tried<u.length){img.src=u[tried];}
   else{msg.innerHTML='مش قادر أجيب الصفحة دي دلوقتي — اتأكد من الإنترنت وجرّب تاني، أو افتح مصحف ديننا الأصلي الأوفلاين.';img.style.display='none';}};
 if(img.complete&&img.naturalWidth)msg.textContent='';
 [page-1,page+1].forEach(function(pg){if(pg>=1&&pg<=604){var i=new Image();i.src=urls(type,theme,pg)[0];}});
 var zoom=false;
 document.getElementById('mf-zoom').onclick=function(){zoom=!zoom;
   img.style.width=zoom?'200%':'100%';this.textContent=zoom?'🔍 تصغير':'🔍 تكبير';};
 document.getElementById('mf-go').onclick=function(){
   var v=+document.getElementById('mf-pg').value;
   if(v>=1&&v<=604)location.hash='#/mushaf-page/'+kind+'/'+v;};
 loadSurahs(function(list){
   var sel=document.getElementById('mf-surah');if(!sel)return;
   if(!list){sel.innerHTML='<option value="">الفهرس مش متاح دلوقتي</option>';return}
   sel.innerHTML='<option value="">اختار سورة…</option>'+list.map(function(s){
     return '<option value="'+s.page+'">'+ar(s.n)+' — سورة '+esc(s.name)+' · صفحة '+ar(s.page)+'</option>'}).join('');
   sel.onchange=function(){if(sel.value)location.hash='#/mushaf-page/'+kind+'/'+sel.value;};
 });
}

function render(){
 var h=(location.hash||'').replace(/^#\/?/,'').split('/');
 if(h[0]==='mushafs')return viewList();
 if(h[0]==='mushaf-page')return viewPage(h[1]||'madani-light',h[2]||lastPage());
}
window.DeennaMushafs={render:render,urls:urls};
if(/^#\/(mushafs|mushaf-page)(\/|$)/.test(location.hash))render();
})();
