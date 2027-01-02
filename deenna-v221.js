/* ديننا v221 — مفكرتي المميزة: مهام اليوم + تدوينات + ورد سورة البقرة
   كل البيانات على الجهاز فقط (localStorage). التدوينات القديمة deenna.notebook زي ما هي. */
(function(){
'use strict';
var appEl=document.getElementById('app');
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function arNum(n){return String(n).replace(/[0-9]/g,function(d){return '٠١٢٣٤٥٦٧٨٩'[d];});}
function toast(msg){var t=document.getElementById('toast');if(!t)return;t.innerHTML='<span>'+esc(msg)+'</span>';t.hidden=false;clearTimeout(toast._t);toast._t=setTimeout(function(){t.hidden=true;},2200);}
function topbar(title,sub){return '<div class="topbar"><button class="iconbtn" data-act="back" aria-label="رجوع">›</button><div class="brand" style="margin-inline-start:6px"><span><span class="bt">'+esc(title)+'</span>'+(sub?'<span class="bs">'+esc(sub)+'</span>':'')+'</span></div><div class="spacer"></div><button class="iconbtn" data-act="go" data-href="#/settings" aria-label="الإعدادات">⚙️</button></div>';}
function load(k,d){try{var v=JSON.parse(localStorage.getItem(k)||'null');return v==null?d:v;}catch(e){return d;}}
function save(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}
function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,7);}
function todayKey(d){d=d||new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function fmtDate(ts){try{return new Date(ts).toLocaleDateString('ar-EG',{weekday:'long',day:'numeric',month:'long'});}catch(e){return '';}}
function fmtTime(t){if(!t)return '';var p=t.split(':'),h=+p[0],m=p[1]||'00';var ap=h>=12?'م':'ص';h=h%12||12;return arNum(h)+':'+arNum(m)+' '+ap;}

/* ===== مهام اليوم ===== */
var TASK_KEY='deenna.tasks.v1';
var PRI={high:['مهمة','🔴'],mid:['عادية','🟡'],low:['خفيفة','🟢']};
function tasks(){var t=load(TASK_KEY,[]);return Array.isArray(t)?t:[];}
function ring(pct,label){
  var c=2*Math.PI*30, off=c*(1-Math.min(100,pct)/100);
  return '<div class="v221-ring" role="img" aria-label="'+esc(label)+'"><svg viewBox="0 0 72 72"><circle class="v221-ring-bg" cx="36" cy="36" r="30"/><circle class="v221-ring-fg" cx="36" cy="36" r="30" stroke-dasharray="'+c.toFixed(1)+'" stroke-dashoffset="'+off.toFixed(1)+'"/></svg><b>'+arNum(pct)+'٪</b></div>';
}
function taskRow(t,carried){
  return '<div class="v221-task'+(t.done?' done':'')+(carried?' carried':'')+'" data-task="'+t.id+'">'+
    '<button type="button" class="v221-check" data-tdone="'+t.id+'" aria-pressed="'+!!t.done+'" aria-label="'+(t.done?'رجّع المهمة':'علّم كمُنجزة')+': '+esc(t.title)+'">'+(t.done?'✓':'')+'</button>'+
    '<span class="v221-task-in"><b>'+esc(t.title)+'</b><i><span class="v221-pri '+t.pri+'">'+PRI[t.pri][1]+' '+PRI[t.pri][0]+'</span>'+
    (t.time?' · 🕐 '+fmtTime(t.time):'')+(carried?' · من يوم فات':'')+'</i></span>'+
    (carried?'<button type="button" class="v221-mini" data-tcarry="'+t.id+'">النهاردة</button>':'')+
    '<button type="button" class="v221-ic" data-tedit="'+t.id+'" aria-label="عدّل المهمة">✏️</button>'+
    '<button type="button" class="v221-ic" data-tdel="'+t.id+'" aria-label="احذف المهمة">🗑️</button></div>';
}
function baqaraState(){
  var b=load(BQ_KEY,null);
  if(!b||typeof b!=='object') b={planDays:7,pos:1,doneToday:0,doneDate:'',completions:0};
  b.planDays=[1,3,7,10,14,30].indexOf(+b.planDays)>-1?+b.planDays:7;
  b.pos=Math.max(1,Math.min(286,+b.pos||1));
  if(b.doneDate!==todayKey()){b.doneToday=0;b.doneDate=todayKey();}
  b.completions=+b.completions||0;
  return b;
}
function baqaraChunk(b){return Math.ceil(286/b.planDays);}
function baqaraCard(){
  var b=baqaraState(), chunk=baqaraChunk(b), end=Math.min(286,b.pos+chunk-1);
  var pct=Math.round((b.pos-1)/286*100);
  return '<a class="v221-bq-card" href="#/baqara"><span class="v221-bq-ic" aria-hidden="true"><svg viewBox="0 0 48 48"><path d="M24 10c-3-2.6-7.5-3.6-13-3v28c5.5-.6 10 .4 13 3 3-2.6 7.5-3.6 13-3V7c-5.5-.6-10 .4-13 3z" fill="#FFF6E0" stroke="#E8A33D" stroke-width="2.4"/><path d="M24 10v28" stroke="#E8A33D" stroke-width="2"/><path d="M15 15h5M15 20h5M28 15h5M28 20h5" stroke="#0C4A42" stroke-width="2" stroke-linecap="round"/></svg></span>'+
    '<span class="v221-bq-in"><b>ورد سورة البقرة</b><i>ورد النهاردة: من الآية '+arNum(b.pos)+' لحد '+arNum(end)+' · خلصت '+arNum(b.pos-1)+' من ٢٨٦ آية</i>'+
    '<span class="v221-bar"><span style="width:'+pct+'%"></span></span></span><span class="chev">‹</span></a>';
}
var editingId=null;
function renderNotebook(){
  var tk=todayKey(), all=tasks();
  var today=all.filter(function(t){return t.date===tk;});
  var carried=all.filter(function(t){return t.date<tk&&!t.done;});
  var doneN=today.filter(function(t){return t.done;}).length;
  var pct=today.length?Math.round(doneN/today.length*100):0;
  var notes=load('deenna.notebook',[]); if(!Array.isArray(notes))notes=[];
  notes=notes.slice().sort(function(a,b){return (b.upd||b.ts)-(a.upd||a.ts);});
  var h=topbar('مفكرتي','مهامك وتدويناتك — على جهازك بس');
  h+='<div class="v221-hero"><div class="v221-sun" aria-hidden="true"></div>'+
     '<div class="v221-hero-in"><div class="v221-hero-txt"><div class="v221-title">مفكرتي</div>'+
     '<p>'+fmtDate(Date.now())+'</p><p class="v221-hero-sub">'+
     (today.length?(doneN===today.length?'خلصت مهام النهاردة كلها 🌿':'خلصت '+arNum(doneN)+' من '+arNum(today.length)+' مهمة النهاردة'):'لسه مفيش مهام النهاردة — ضيف أول مهمة تحت')+
     '</p></div>'+ring(pct,'تقدم مهام اليوم '+pct+'٪')+'</div></div>';
  h+=baqaraCard();
  /* مهام اليوم */
  h+='<div class="card v221-card"><div class="v221-h"><b>✅ مهام اليوم</b><span>'+arNum(doneN)+'/'+arNum(today.length)+'</span></div>'+
     '<div class="v221-bar big"><span style="width:'+pct+'%"></span></div>'+
     '<form id="v221-add" class="v221-add"><input id="v221-title" type="text" placeholder="مهمة جديدة… مثال: أقرأ وردي" aria-label="عنوان المهمة" autocomplete="off">'+
     '<div class="v221-add-row"><div class="v221-pris" role="group" aria-label="الأولوية">'+
     ['high','mid','low'].map(function(p){return '<button type="button" class="v221-pri-btn'+(p==='mid'?' on':'')+'" data-pri="'+p+'">'+PRI[p][1]+' '+PRI[p][0]+'</button>';}).join('')+'</div>'+
     '<input id="v221-time" type="time" aria-label="وقت المهمة (اختياري)"></div>'+
     '<button class="btn" type="submit" id="v221-submit" style="width:100%">➕ ضيف المهمة</button></form>'+
     '<div class="v221-quick"><span>ضيف بسرعة:</span>'+['أذكار الصباح','أذكار المساء','ورد سورة البقرة','ورد القرآن','صلاة على النبي ﷺ'].map(function(q){return '<button type="button" class="v221-chip" data-quick="'+esc(q)+'">'+esc(q)+'</button>';}).join('')+'</div>';
  if(carried.length){
    h+='<div class="v221-carried-h"><b>⏳ مهام مترحّلة من أيام فاتت ('+arNum(carried.length)+')</b>'+
       '<button type="button" class="v221-mini" id="v221-carry-all">هاتها كلها النهاردة</button></div>'+
       carried.map(function(t){return taskRow(t,true);}).join('');
  }
  var sorted=today.slice().sort(function(a,b){
    if(a.done!==b.done)return a.done?1:-1;
    var pr={high:0,mid:1,low:2}; if(pr[a.pri]!==pr[b.pri])return pr[a.pri]-pr[b.pri];
    return (a.time||'99').localeCompare(b.time||'99')||a.ts-b.ts;});
  h+=sorted.length?sorted.map(function(t){return taskRow(t,false);}).join('')
    :'<div class="v221-empty">يومك لسه فاضي — اكتب مهمة واحدة صغيرة وابدأ بيها 🌱</div>';
  if(doneN) h+='<button type="button" class="btn ghost" id="v221-clear-done" style="width:100%;margin-top:10px">نضّف المُنجز من النهاردة ('+arNum(doneN)+')</button>';
  h+='</div>';
  /* التدوينات */
  h+='<div class="v221-h" style="margin:18px 2px 8px"><b>📓 تدويناتي</b><a class="btn nb-new" href="#/notebook/new" style="text-decoration:none">✍️ تدوينة جديدة</a></div>';
  if(notes.length){
    h+='<label class="search nb-search"><span aria-hidden="true">🔍</span><input id="nb-q" type="search" placeholder="دوّر في تدويناتك…" aria-label="بحث في مفكرتي"></label><div id="nb-list"></div>';
  } else h+='<div class="note">مفيش تدوينات لسه — فكرة، دعاء، خاطرة… اكتب أول واحدة.</div>';
  appEl.innerHTML=h;
  /* بحث التدوينات */
  var box=document.getElementById('nb-list'),q=document.getElementById('nb-q');
  function drawNotes(){
    if(!box)return; var s=(q&&q.value||'').trim();
    var hits=notes.filter(function(n){return !s||((n.title||'')+' '+(n.body||'')).indexOf(s)>-1;});
    box.innerHTML=hits.length?hits.map(function(n){
      return '<a class="nb-page" href="#/notebook/'+n.id+'"><span class="nb-page-rings" aria-hidden="true">'+'<i></i>'.repeat(5)+'</span>'+
        '<span class="nb-page-in"><b>'+esc(n.title||'من غير عنوان')+'</b><span class="nb-snip">'+esc((n.body||'').slice(0,110))+'</span><i>'+fmtDate(n.upd||n.ts)+'</i></span></a>';
    }).join(''):'<div class="note">مفيش تدوينة بالكلمة دي.</div>';
  }
  if(q)q.addEventListener('input',drawNotes); drawNotes();
  /* المهام */
  var pri='mid';
  appEl.querySelectorAll('[data-pri]').forEach(function(b){b.addEventListener('click',function(){
    pri=b.getAttribute('data-pri');
    appEl.querySelectorAll('[data-pri]').forEach(function(x){x.classList.toggle('on',x===b);});
  });});
  function setPri(p){pri=p;appEl.querySelectorAll('[data-pri]').forEach(function(x){x.classList.toggle('on',x.getAttribute('data-pri')===p);});}
  document.getElementById('v221-add').addEventListener('submit',function(e){
    e.preventDefault();
    var title=document.getElementById('v221-title').value.trim();
    if(!title){toast('اكتب المهمة الأول');return;}
    var time=document.getElementById('v221-time').value||'';
    var all2=tasks();
    if(editingId){
      var i=all2.findIndex(function(t){return t.id===editingId;});
      if(i>-1){all2[i].title=title;all2[i].pri=pri;all2[i].time=time;}
      editingId=null; toast('اتعدّلت المهمة ✏️');
    } else {
      all2.push({id:uid(),title:title,pri:pri,time:time,date:todayKey(),done:false,ts:Date.now()});
      toast('اتضافت لمهام النهاردة ✅');
    }
    save(TASK_KEY,all2); renderNotebook();
  });
  appEl.querySelectorAll('[data-quick]').forEach(function(b){b.addEventListener('click',function(){
    var all2=tasks();
    all2.push({id:uid(),title:b.getAttribute('data-quick'),pri:'mid',time:'',date:todayKey(),done:false,ts:Date.now()});
    save(TASK_KEY,all2); toast('اتضافت ✅'); renderNotebook();
  });});
  appEl.querySelectorAll('[data-tdone]').forEach(function(b){b.addEventListener('click',function(){
    var all2=tasks(),t=all2.find(function(x){return x.id===b.getAttribute('data-tdone');});
    if(!t)return; t.done=!t.done; t.doneAt=t.done?Date.now():0;
    if(t.done&&t.date<todayKey())t.date=todayKey();
    save(TASK_KEY,all2);
    if(t.done)toast('أحسنت — خلصتها 🌿');
    renderNotebook();
  });});
  appEl.querySelectorAll('[data-tdel]').forEach(function(b){b.addEventListener('click',function(){
    save(TASK_KEY,tasks().filter(function(x){return x.id!==b.getAttribute('data-tdel');}));
    toast('اتحذفت المهمة'); renderNotebook();
  });});
  appEl.querySelectorAll('[data-tcarry]').forEach(function(b){b.addEventListener('click',function(){
    var all2=tasks(),t=all2.find(function(x){return x.id===b.getAttribute('data-tcarry');});
    if(t){t.date=todayKey();save(TASK_KEY,all2);toast('بقت من مهام النهاردة');renderNotebook();}
  });});
  var ca=document.getElementById('v221-carry-all');
  if(ca)ca.addEventListener('click',function(){
    var all2=tasks(); all2.forEach(function(t){if(t.date<todayKey()&&!t.done)t.date=todayKey();});
    save(TASK_KEY,all2); toast('اترحّلت كلها لنهاردة'); renderNotebook();
  });
  appEl.querySelectorAll('[data-tedit]').forEach(function(b){b.addEventListener('click',function(){
    var t=tasks().find(function(x){return x.id===b.getAttribute('data-tedit');});
    if(!t)return; editingId=t.id;
    document.getElementById('v221-title').value=t.title;
    document.getElementById('v221-time').value=t.time||'';
    setPri(t.pri||'mid');
    document.getElementById('v221-submit').textContent='💾 احفظ التعديل';
    document.getElementById('v221-title').focus();
    window.scrollTo({top:0,behavior:'smooth'});
  });});
  var cd=document.getElementById('v221-clear-done');
  if(cd)cd.addEventListener('click',function(){
    save(TASK_KEY,tasks().filter(function(t){return !(t.date===todayKey()&&t.done);}));
    toast('اتنضّف المُنجز'); renderNotebook();
  });
}

/* ===== ورد سورة البقرة ===== */
var BQ_KEY='deenna.baqara.v1';
var PLANS=[[1,'يوم واحد'],[3,'٣ أيام'],[7,'أسبوع'],[10,'١٠ أيام'],[14,'أسبوعين'],[30,'شهر']];
function renderBaqara(){
  var b=baqaraState(), chunk=baqaraChunk(b);
  var end=Math.min(286,b.pos+chunk-1), dayN=Math.ceil(b.pos/chunk);
  var pct=Math.round((b.pos-1)/286*100);
  var todayGoal=end-b.pos+1;
  var h=topbar('ورد سورة البقرة','٢٨٦ آية على مهلك، يوم بيوم');
  h+='<div class="v221-hero bq"><div class="v221-sun" aria-hidden="true"></div><div class="v221-hero-in">'+
     '<div class="v221-hero-txt"><div class="v221-title">سورة البقرة</div>'+
     '<p class="v221-hero-sub">خلصت '+arNum(b.pos-1)+' من ٢٨٦ آية'+(b.completions?' · ختمتها '+arNum(b.completions)+' مرة 🌿':'')+'</p>'+
     '<p>ورد النهاردة (اليوم '+arNum(dayN)+' من '+arNum(b.planDays)+'): من الآية <b>'+arNum(b.pos)+'</b> لحد <b>'+arNum(end)+'</b></p></div>'+
     ring(pct,'تقدم ورد البقرة '+pct+'٪')+'</div></div>';
  h+='<div class="card v221-card"><div class="v221-h"><b>📖 ورد النهاردة</b><span>'+arNum(b.doneToday)+' آية النهاردة</span></div>'+
     '<div class="v221-bar big"><span style="width:'+pct+'%"></span></div>'+
     '<p class="v221-bq-note">هدف ورد النهاردة '+arNum(todayGoal)+' آية. افتح المصحف من آخر موضع وقفت عنده، ولما تخلص علّم هنا.</p>'+
     '<a class="btn" href="#/quran/2~'+b.pos+'" style="display:block;text-align:center;text-decoration:none">📖 افتح المصحف عند الآية '+arNum(b.pos)+'</a>'+
     '<div class="v221-bq-btns"><button type="button" class="btn ghost" data-bqadd="5">خلصت ٥ آيات</button>'+
     '<button type="button" class="btn ghost" data-bqadd="10">خلصت ١٠ آيات</button></div>'+
     '<button type="button" class="btn" id="bq-done" style="width:100%">✅ خلصت ورد النهاردة كله</button></div>';
  h+='<div class="card v221-card"><div class="v221-h"><b>🗓️ خطتك</b><span>كل يوم '+arNum(chunk)+' آية تقريبًا</span></div>'+
     '<div class="v221-plans">'+PLANS.map(function(p){
       return '<button type="button" class="v221-plan'+(b.planDays===p[0]?' on':'')+'" data-plan="'+p[0]+'">'+p[1]+'<i>'+arNum(Math.ceil(286/p[0]))+' آية/يوم</i></button>';
     }).join('')+'</div>'+
     '<div class="v221-days">'+Array.from({length:b.planDays},function(_,i){
       var s=i*chunk+1,e=Math.min(286,(i+1)*chunk);
       var st=b.pos>e?'done':(b.pos>=s?'now':'');
       return '<div class="v221-day '+st+'"><span>'+(st==='done'?'✓':arNum(i+1))+'</span><b>اليوم '+arNum(i+1)+'</b><i>الآية '+arNum(s)+' – '+arNum(e)+'</i></div>';
     }).join('')+'</div>'+
     '<button type="button" class="btn ghost" id="bq-reset" style="width:100%;margin-top:10px">ابدأ الورد من الأول</button></div>';
  appEl.innerHTML=h;
  function advance(n,msg){
    var bb=baqaraState(), ch=baqaraChunk(bb);
    var step=n==='all'?(Math.min(286,bb.pos+ch-1)-bb.pos+1):Math.min(n,286-bb.pos+1);
    bb.pos+=step; bb.doneToday+=step; bb.doneDate=todayKey();
    if(bb.pos>286){bb.completions++;bb.pos=1;save(BQ_KEY,bb);toast('ختمت سورة البقرة — تقبل الله 🌿');}
    else{save(BQ_KEY,bb);toast(msg);}
    renderBaqara();
  }
  appEl.querySelectorAll('[data-bqadd]').forEach(function(btn){btn.addEventListener('click',function(){
    advance(+btn.getAttribute('data-bqadd'),'اتسجل — كمّل على مهلك 🌿');
  });});
  document.getElementById('bq-done').addEventListener('click',function(){advance('all','خلصت ورد النهاردة — تقبل الله ✅');});
  appEl.querySelectorAll('[data-plan]').forEach(function(btn){btn.addEventListener('click',function(){
    var bb=baqaraState(); bb.planDays=+btn.getAttribute('data-plan'); save(BQ_KEY,bb);
    toast('بقت خطتك '+btn.textContent.trim().split('آية')[0]); renderBaqara();
  });});
  document.getElementById('bq-reset').addEventListener('click',function(){
    if(!confirm('تبدأ ورد سورة البقرة من الآية الأولى؟ تقدمك الحالي هيتصفّر.'))return;
    var bb=baqaraState(); bb.pos=1; bb.doneToday=0; save(BQ_KEY,bb); renderBaqara();
  });
}
window.DeennaV221={renderNotebook:renderNotebook,renderBaqara:renderBaqara};
if(window.DeennaV200)window.DeennaV200.renderNotebook=renderNotebook;
/* إصلاح رابط مباشر/refresh: app152 بينادي route() قبل تحميل ملفات الأقسام،
   فمفكرتي وقضاء والمفضلة وأموالي كانت تطلع ٤٠٤ عند الفتح المباشر. */
(function(){
  var h=(location.hash||'').replace(/^#\/?/,'').split('/');
  if(h[0]==='baqara')renderBaqara();
  else if(h[0]==='notebook'&&!h[1])renderNotebook();
  else if(window.DeennaV200&&h[0]==='qada')window.DeennaV200.renderQada();
  else if(window.DeennaV200&&h[0]==='favorites')window.DeennaV200.renderFavorites();
  else if(window.DeennaV200&&h[0]==='money')window.DeennaV200.renderMoney();
})();
})();
