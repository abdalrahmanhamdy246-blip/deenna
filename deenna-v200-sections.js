/* ديننا v200 — مفكرتي + قضاء الصلوات الفائتة + المفضلة + أموالي
   كل البيانات على الجهاز فقط (localStorage)، من غير أي مشاركة أو إرسال. */
(function(){
'use strict';
var appEl=document.getElementById('app');
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function arNum(n){return String(n).replace(/[0-9]/g,function(d){return '٠١٢٣٤٥٦٧٨٩'[d];});}
function toast(msg){var t=document.getElementById('toast');if(!t)return;t.innerHTML='<span>'+esc(msg)+'</span>';t.hidden=false;clearTimeout(toast._t);toast._t=setTimeout(function(){t.hidden=true;},2100);}
function topbar(title,sub){return '<div class="topbar"><button class="iconbtn" data-act="back" aria-label="رجوع">›</button><div class="brand" style="margin-inline-start:6px"><span><span class="bt">'+esc(title)+'</span>'+(sub?'<span class="bs">'+esc(sub)+'</span>':'')+'</span></div><div class="spacer"></div><button class="iconbtn" data-act="go" data-href="#/settings" aria-label="الإعدادات">⚙️</button></div>';}
var QUIET='<div class="quiet"><div class="line">لا تنسوني من صالح دعائكم</div><div class="sig">أخوكم عبدالرحمن حمدي</div></div>';
function load(k,d){ try{ var v=JSON.parse(localStorage.getItem(k)||'null'); return v==null?d:v; }catch(e){ return d; } }
function save(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} }
function uid(){ return Date.now().toString(36)+Math.random().toString(36).slice(2,7); }
function fmtDate(ts){ try{ return new Date(ts).toLocaleDateString('ar-EG',{weekday:'long',day:'numeric',month:'long',year:'numeric'}); }catch(e){ return ''; } }
function num(n){ return arNum(String(Math.round(n*100)/100)); }

/* ================= المفضلة ================= */
var FAV_KEY='deenna.favorites';
function favs(){ var f=load(FAV_KEY,[]); return Array.isArray(f)?f:[]; }
function isFav(href){ return favs().some(function(f){return f.href===href;}); }
function toggleFav(item){
  var f=favs(), i=f.findIndex(function(x){return x.href===item.href;});
  if(i>-1){ f.splice(i,1); save(FAV_KEY,f); toast('اتشالت من المفضلة'); return false; }
  item.ts=Date.now(); f.unshift(item); save(FAV_KEY,f); toast('اتضافت للمفضلة ❤️'); return true;
}
function heartBtn(item,cls){
  var on=isFav(item.href);
  return '<button type="button" class="fav-heart'+(on?' on':'')+(cls?' '+cls:'')+'" data-fav="'+esc(JSON.stringify(item))+'" aria-label="'+(on?'شيل من المفضلة':'ضيف للمفضلة')+'" aria-pressed="'+on+'">'+(on?'❤️':'🤍')+'</button>';
}
document.addEventListener('click',function(e){
  var b=e.target.closest?e.target.closest('[data-fav]'):null;
  if(!b) return;
  e.preventDefault(); e.stopPropagation();
  var item; try{ item=JSON.parse(b.getAttribute('data-fav')); }catch(err){ return; }
  var on=toggleFav(item);
  b.classList.toggle('on',on); b.textContent=on?'❤️':'🤍';
  b.setAttribute('aria-pressed',on);
  if(location.hash.indexOf('#/favorites')===0) renderFavorites();
},true);
/* تزيين الروابط المناسبة بقلب: كروت الأقسام والرئيسية والسور والأذكار */
function decorateFavs(){
  var links=document.querySelectorAll('a.seccard,a.hcard,a.qrow,a.surahrow,a.adhcard');
  links.forEach(function(a){
    if(a.querySelector('.fav-heart')) return;
    var href=a.getAttribute('href')||'';
    if(href.indexOf('#/')!==0) return;
    if(href==='#/favorites'||href==='#/more'||href==='#/home') return;
    var t=a.querySelector('.st,.qt,b'); var title=t?t.textContent.trim():'';
    if(!title) return;
    var s=a.querySelector('.ss,.qs,i'); var sub=s?s.textContent.trim():'';
    var kind=href.indexOf('#/quran/')===0?'سورة':(href.indexOf('#/adhkar/')===0?'ذكر':(href.indexOf('#/izni')===0?'عِظني':(href.indexOf('#/radio')===0?'إذاعة':'قسم')));
    a.style.position='relative';
    var wrap=document.createElement('span');
    wrap.innerHTML=heartBtn({href:href,title:title,sub:sub,kind:kind},'fav-float');
    a.appendChild(wrap.firstChild);
  });
}
var obsT=null;
function watchFavs(){
  if(!window.MutationObserver||!appEl) return;
  new MutationObserver(function(){ clearTimeout(obsT); obsT=setTimeout(decorateFavs,60); })
    .observe(appEl,{childList:true,subtree:false});
}
function renderFavorites(){
  var f=favs();
  var h=topbar('المفضلة','كل اللي علّمته بقلب في مكان واحد');
  if(!f.length){
    h+='<div class="card fav-empty"><div class="fav-empty-ic">🤍</div><b>لسه مفيش حاجة في المفضلة</b>'+
       '<p>دوس القلب 🤍 اللي على أي قسم أو سورة أو ذكر، وهيتجمع هنا على طول عشان توصله بضغطة واحدة.</p>'+
       '<a class="btn" href="#/more" style="text-decoration:none">شوف الأقسام</a></div>';
  } else {
    h+='<div class="note">عندك '+arNum(f.length)+' في المفضلة — محفوظة على جهازك بس.</div>';
    h+=f.map(function(x){
      return '<div class="fav-row"><a class="fav-main" href="'+esc(x.href)+'"><span class="fav-kind">'+esc(x.kind||'قسم')+'</span>'+
        '<span class="fav-txt"><b>'+esc(x.title)+'</b>'+(x.sub?'<i>'+esc(x.sub)+'</i>':'')+'</span><span class="chev">‹</span></a>'+
        heartBtn(x)+'</div>';
    }).join('');
  }
  appEl.innerHTML=h+QUIET;
}

/* ================= مفكرتي ================= */
var NB_KEY='deenna.notebook';
function notes(){ var n=load(NB_KEY,[]); return Array.isArray(n)?n:[]; }
function renderNotebook(){
  var list=notes().slice().sort(function(a,b){return (b.upd||b.ts)-(a.upd||a.ts);});
  var h=topbar('مفكرتي','تدويناتك محفوظة على جهازك بس');
  h+='<div class="nb-cover"><div class="nb-rings" aria-hidden="true">'+'<i></i>'.repeat(7)+'</div>'+
     '<div class="nb-cover-in"><div class="nb-title">مفكرتي</div>'+
     '<p>'+(list.length?('عندك '+arNum(list.length)+' تدوينة'):'مفكرة فاضية مستنية أول كلمة منك')+'</p>'+
     '<a class="btn nb-new" href="#/notebook/new">✍️ تدوينة جديدة</a></div></div>';
  if(list.length){
    h+='<label class="search nb-search"><span aria-hidden="true">🔍</span><input id="nb-q" type="search" placeholder="دوّر في تدويناتك…" aria-label="بحث في مفكرتي"></label>'+
       '<div id="nb-list"></div>';
  }
  appEl.innerHTML=h+QUIET;
  var box=document.getElementById('nb-list'), q=document.getElementById('nb-q');
  function draw(){
    if(!box) return;
    var s=(q&&q.value||'').trim();
    var hits=list.filter(function(n){ return !s||(n.title+' '+n.body).indexOf(s)>-1; });
    box.innerHTML=hits.length?hits.map(function(n){
      return '<a class="nb-page" href="#/notebook/'+n.id+'"><span class="nb-page-rings" aria-hidden="true">'+'<i></i>'.repeat(5)+'</span>'+
        '<span class="nb-page-in"><b>'+esc(n.title||'من غير عنوان')+'</b>'+
        '<span class="nb-snip">'+esc((n.body||'').slice(0,110))+'</span>'+
        '<i>'+fmtDate(n.upd||n.ts)+'</i></span></a>';
    }).join(''):'<div class="note">مفيش تدوينة بالكلمة دي.</div>';
  }
  if(q) q.addEventListener('input',draw);
  draw();
}
function renderNoteEdit(id){
  var list=notes(), note=id&&id!=='new'?list.find(function(n){return n.id===id;}):null;
  if(id&&id!=='new'&&!note){ location.hash='#/notebook'; return; }
  var h=topbar(note?'تدوينة':'تدوينة جديدة','اكتب براحتك — بتتحفظ على جهازك');
  h+='<div class="nb-paper"><div class="nb-rings" aria-hidden="true">'+'<i></i>'.repeat(9)+'</div>'+
     '<div class="nb-paper-in">'+
     '<input id="nb-title" class="nb-in-title" type="text" placeholder="العنوان…" value="'+esc(note?note.title:'')+'" aria-label="عنوان التدوينة">'+
     '<div class="nb-date">'+fmtDate(note?(note.upd||note.ts):Date.now())+'</div>'+
     '<textarea id="nb-body" class="nb-in-body" placeholder="اكتب هنا… فكرة، دعاء، خاطرة، أي حاجة على قلبك" aria-label="نص التدوينة">'+esc(note?note.body:'')+'</textarea>'+
     '</div></div>'+
     '<div class="nb-actions"><button class="btn" id="nb-save">💾 احفظ التدوينة</button>'+
     (note?'<button class="btn ghost nb-del" id="nb-del">🗑️ احذف</button>':'')+'</div>';
  appEl.innerHTML=h+QUIET;
  document.getElementById('nb-save').addEventListener('click',function(){
    var title=document.getElementById('nb-title').value.trim();
    var body=document.getElementById('nb-body').value.trim();
    if(!title&&!body){ toast('اكتب حاجة الأول'); return; }
    var all=notes();
    if(note){
      var i=all.findIndex(function(n){return n.id===note.id;});
      if(i>-1){ all[i].title=title; all[i].body=body; all[i].upd=Date.now(); }
    } else all.unshift({id:uid(),title:title,body:body,ts:Date.now(),upd:Date.now()});
    save(NB_KEY,all); toast('اتحفظت في مفكرتك 📓'); location.hash='#/notebook';
  });
  var del=document.getElementById('nb-del');
  if(del) del.addEventListener('click',function(){
    if(!confirm('تحذف التدوينة دي نهائيًا؟')) return;
    save(NB_KEY,notes().filter(function(n){return n.id!==note.id;}));
    toast('اتحذفت'); location.hash='#/notebook';
  });
}

/* ================= قضاء الصلوات الفائتة ================= */
var QADA_KEY='deenna.qada';
var PRAYERS=[['fajr','الفجر'],['dhuhr','الظهر'],['asr','العصر'],['maghrib','المغرب'],['isha','العشاء']];
function qada(){ var q=load(QADA_KEY,null); if(!q||typeof q!=='object') q={days:0,done:{},perDay:1};
  q.done=q.done||{}; PRAYERS.forEach(function(p){ q.done[p[0]]=+q.done[p[0]]||0; }); return q; }
function renderQada(){
  var q=qada();
  var total=q.days*5, done=PRAYERS.reduce(function(s,p){return s+Math.min(q.done[p[0]],q.days);},0);
  var pct=total?Math.min(100,Math.round(done/total*100)):0;
  var remainDays=q.days?Math.max(0,q.days-Math.min.apply(null,PRAYERS.map(function(p){return q.done[p[0]];}))):0;
  var h=topbar('قضاء الصلوات الفائتة','حاسبة ومتابعة على جهازك');
  h+='<div class="card qada-calc"><b class="qada-h">🧮 احسب اللي فاتك</b>'+
     '<div class="qada-tabs" role="tablist"><button type="button" class="qada-tab on" data-qmode="dates">بالتواريخ</button>'+
     '<button type="button" class="qada-tab" data-qmode="span">بعدد السنين والأيام</button></div>'+
     '<div id="qada-dates"><label class="qada-lab">من تاريخ<input type="date" id="q-from"></label>'+
     '<label class="qada-lab">لحد تاريخ<input type="date" id="q-to"></label></div>'+
     '<div id="qada-span" hidden><label class="qada-lab">عدد السنين<input type="number" id="q-years" min="0" inputmode="numeric" placeholder="٠"></label>'+
     '<label class="qada-lab">وعدد أيام زيادة<input type="number" id="q-days" min="0" inputmode="numeric" placeholder="٠"></label></div>'+
     '<button class="btn" id="q-calc" style="width:100%">احسب وابدأ المتابعة</button>'+
     '<div class="note" style="margin-top:10px">دي أداة حساب ومتابعة بس، مش فتوى. أحكام قضاء الصلوات الفائتة وترتيبها تُراجع فيها دار الإفتاء أو أهل العلم.</div></div>';
  if(q.days>0){
    h+='<div class="card qada-prog"><div class="qada-prog-top"><b>تقدمك في القضاء</b><span class="qada-pct">'+arNum(pct)+'٪</span></div>'+
       '<div class="wird-bar"><span style="width:'+pct+'%"></span></div>'+
       '<p>قضيت '+arNum(done)+' من '+arNum(total)+' صلاة ('+arNum(q.days)+' يوم × ٥ صلوات)'+
       (remainDays?' — ولسه قدامك '+arNum(remainDays)+' يوم كامل على الأقل':'')+'.</p>'+
       '<label class="qada-lab">ناوي تقضي كام يوم في اليوم؟<input type="number" id="q-perday" min="1" max="10" value="'+(q.perDay||1)+'"></label>'+
       '<p class="qada-eta" id="q-eta"></p>'+
       '<button class="btn" id="q-day" style="width:100%">✅ قضيت يوم كامل النهاردة (٥ صلوات)</button></div>';
    h+='<div class="card"><b class="qada-h">متابعة كل صلاة</b>'+PRAYERS.map(function(p){
      var d=Math.min(q.done[p[0]],q.days), left=q.days-d;
      return '<div class="qada-row"><span class="qada-name">'+p[1]+'</span>'+
        '<span class="qada-count">قضيت '+arNum(d)+' · باقي '+arNum(left)+'</span>'+
        '<span class="qada-btns"><button type="button" data-qdec="'+p[0]+'" aria-label="نقص '+p[1]+'">−</button>'+
        '<button type="button" data-qinc="'+p[0]+'" aria-label="زوّد '+p[1]+'">+</button></span></div>';
    }).join('')+
    '<button class="btn ghost" id="q-reset" style="width:100%;margin-top:10px">ابدأ حساب جديد من الصفر</button></div>';
  }
  appEl.innerHTML=h+QUIET;
  var mode='dates';
  appEl.querySelectorAll('[data-qmode]').forEach(function(b){ b.addEventListener('click',function(){
    mode=b.getAttribute('data-qmode');
    appEl.querySelectorAll('[data-qmode]').forEach(function(x){x.classList.toggle('on',x===b);});
    document.getElementById('qada-dates').hidden=mode!=='dates';
    document.getElementById('qada-span').hidden=mode!=='span';
  });});
  document.getElementById('q-calc').addEventListener('click',function(){
    var days=0;
    if(mode==='dates'){
      var f=document.getElementById('q-from').value, t=document.getElementById('q-to').value;
      if(!f||!t){ toast('اختار التاريخين الأول'); return; }
      days=Math.round((new Date(t)-new Date(f))/86400000)+1;
    } else {
      days=(+document.getElementById('q-years').value||0)*365+(+document.getElementById('q-days').value||0);
    }
    if(!(days>0)){ toast('المدة لازم تكون أكبر من صفر'); return; }
    if(q.days>0&&!confirm('ده هيبدّل حسابك الحالي ('+q.days+' يوم) بحساب جديد '+days+' يوم، والتقدم هيتصفّر. تكمل؟')) return;
    save(QADA_KEY,{days:days,done:{},perDay:q.perDay||1});
    toast('اتحسبت: '+arNum(days)+' يوم — ربنا يعينك ويتقبل'); renderQada();
  });
  function eta(){
    var el=document.getElementById('q-eta'); if(!el) return;
    var per=+document.getElementById('q-perday').value||1;
    var need=Math.ceil(remainDays/per);
    el.textContent=remainDays?('بمعدل '+arNum(per)+' يوم قضاء كل يوم، تخلص في حوالي '+arNum(need)+' يوم إن شاء الله.'):'خلصت كل الأيام — تقبل الله منك 🌿';
  }
  var pd=document.getElementById('q-perday');
  if(pd){ pd.addEventListener('change',function(){ var qq=qada(); qq.perDay=Math.max(1,+pd.value||1); save(QADA_KEY,qq); eta(); }); eta(); }
  var day=document.getElementById('q-day');
  if(day) day.addEventListener('click',function(){
    var qq=qada(); PRAYERS.forEach(function(p){ qq.done[p[0]]=Math.min(qq.days,qq.done[p[0]]+1); });
    save(QADA_KEY,qq); toast('تقبل الله — اتسجل يوم كامل ✅'); renderQada();
  });
  appEl.querySelectorAll('[data-qinc],[data-qdec]').forEach(function(b){ b.addEventListener('click',function(){
    var qq=qada(), k=b.getAttribute('data-qinc')||b.getAttribute('data-qdec');
    qq.done[k]=Math.max(0,Math.min(qq.days,qq.done[k]+(b.hasAttribute('data-qinc')?1:-1)));
    save(QADA_KEY,qq); renderQada();
  });});
  var rs=document.getElementById('q-reset');
  if(rs) rs.addEventListener('click',function(){
    if(!confirm('تصفّر حساب القضاء والتقدم كله؟')) return;
    save(QADA_KEY,{days:0,done:{},perDay:1}); renderQada();
  });
}

/* ================= أموالي ================= */
var MONEY_KEY='deenna.money';
var CATS=['راتب','شغل حر','بيت وأكل','مواصلات','فواتير','تعليم','صحة','صدقة وزكاة','هدايا','أخرى'];
function money(){ var m=load(MONEY_KEY,[]); return Array.isArray(m)?m:[]; }
function renderMoney(filter){
  filter=filter||'all';
  var list=money().slice().sort(function(a,b){return b.ts-a.ts;});
  var bal=list.reduce(function(s,x){return s+(x.type==='in'?x.amount:-x.amount);},0);
  var now=new Date(), mIn=0,mOut=0;
  list.forEach(function(x){ var d=new Date(x.ts);
    if(d.getFullYear()===now.getFullYear()&&d.getMonth()===now.getMonth()){ if(x.type==='in')mIn+=x.amount; else mOut+=x.amount; }});
  var h=topbar('أموالي','دخلك ومصروفك على جهازك بس');
  h+='<div class="money-hero"><div class="money-bal-lab">رصيدك الحالي</div>'+
     '<div class="money-bal">'+num(bal)+' <small>جنيه</small></div>'+
     '<div class="money-month"><span class="money-in">دخل الشهر: +'+num(mIn)+'</span><span class="money-out">مصروف الشهر: −'+num(mOut)+'</span></div>'+
     '<p class="money-priv">🔒 أموالك محفوظة على جهازك فقط، ومفيش أي مشاركة أو إرسال لأي حد.</p></div>';
  h+='<div class="card money-add"><b class="qada-h">➕ ضيف حركة</b>'+
     '<div class="qada-tabs"><button type="button" class="qada-tab on" data-mtype="in">دخل</button>'+
     '<button type="button" class="qada-tab" data-mtype="out">مصروف</button></div>'+
     '<label class="qada-lab">المبلغ (جنيه)<input type="number" id="m-amount" min="0" step="any" inputmode="decimal" placeholder="٠"></label>'+
     '<label class="qada-lab">التصنيف<select id="m-cat">'+CATS.map(function(c){return '<option>'+c+'</option>';}).join('')+'</select></label>'+
     '<label class="qada-lab">ملحوظة (اختياري)<input type="text" id="m-note" placeholder="مثال: درس خصوصي، خضار البيت…"></label>'+
     '<button class="btn" id="m-save" style="width:100%">احفظ الحركة</button></div>';
  h+='<div class="qada-tabs money-filter">'+[['all','الكل'],['in','الدخل'],['out','المصروف']].map(function(f){
      return '<button type="button" class="qada-tab'+(filter===f[0]?' on':'')+'" data-mfilter="'+f[0]+'">'+f[1]+'</button>';}).join('')+'</div>';
  var hits=list.filter(function(x){return filter==='all'||x.type===filter;});
  h+=hits.length?hits.map(function(x){
    return '<div class="money-row"><span class="money-ic '+(x.type==='in'?'in':'out')+'">'+(x.type==='in'?'⬇️':'⬆️')+'</span>'+
      '<span class="money-txt"><b>'+esc(x.cat)+(x.note?' — '+esc(x.note):'')+'</b><i>'+fmtDate(x.ts)+'</i></span>'+
      '<span class="money-amt '+(x.type==='in'?'in':'out')+'">'+(x.type==='in'?'+':'−')+num(x.amount)+'</span>'+
      '<button type="button" class="money-del" data-mdel="'+x.id+'" aria-label="احذف الحركة">🗑️</button></div>';
  }).join(''):'<div class="note">لسه مفيش حركات هنا — ضيف أول دخل أو مصروف من فوق.</div>';
  appEl.innerHTML=h+QUIET;
  var type='in';
  appEl.querySelectorAll('[data-mtype]').forEach(function(b){ b.addEventListener('click',function(){
    type=b.getAttribute('data-mtype');
    appEl.querySelectorAll('[data-mtype]').forEach(function(x){x.classList.toggle('on',x===b);});
  });});
  appEl.querySelectorAll('[data-mfilter]').forEach(function(b){ b.addEventListener('click',function(){
    renderMoney(b.getAttribute('data-mfilter'));
  });});
  document.getElementById('m-save').addEventListener('click',function(){
    var amt=+document.getElementById('m-amount').value;
    if(!(amt>0)){ toast('اكتب مبلغ أكبر من صفر'); return; }
    var all=money();
    all.unshift({id:uid(),type:type,amount:amt,cat:document.getElementById('m-cat').value,
      note:document.getElementById('m-note').value.trim(),ts:Date.now()});
    save(MONEY_KEY,all); toast('اتحفظت في أموالك 💰'); renderMoney(filter);
  });
  appEl.querySelectorAll('[data-mdel]').forEach(function(b){ b.addEventListener('click',function(){
    if(!confirm('تحذف الحركة دي؟')) return;
    save(MONEY_KEY,money().filter(function(x){return x.id!==b.getAttribute('data-mdel');}));
    renderMoney(filter);
  });});
}

window.DeennaV200={renderNotebook:renderNotebook,renderNoteEdit:renderNoteEdit,renderQada:renderQada,
  renderFavorites:renderFavorites,renderMoney:renderMoney,decorateFavs:decorateFavs};
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',watchFavs); else watchFavs();
})();
