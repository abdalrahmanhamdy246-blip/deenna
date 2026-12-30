/* ديننا v195 معاينة: تذكيرات ذكر دوّارة + الصلاة على النبي ﷺ + «لا تنسى وردك».
   الويب/PWA: تشتغل والتطبيق مفتوح، وإشعار نظام لو الإذن ممنوح والمتصفح داعم.
   والتطبيق مقفول تمامًا محتاجة الغلاف الأندرويد الأصلي (انظر ANDROID-DHIKR-REMINDERS-ar.md). */
(function(){
'use strict';
var KEY='deenna.dhikrReminders';
var ADHKAR=['سبحان الله وبحمده','لا إله إلا الله','الله أكبر','أستغفر الله العظيم وأتوب إليه',
 'لا حول ولا قوة إلا بالله','سبحان الله والحمد لله ولا إله إلا الله والله أكبر',
 'اللهم إنك عفو تحب العفو فاعف عني','رضيت بالله ربًا وبالإسلام دينًا وبمحمد ﷺ نبيًا',
 'حسبنا الله ونعم الوكيل','اللهم أعني على ذكرك وشكرك وحسن عبادتك'];
var SALAWAT='اللهم صلِّ وسلِّم وبارك على نبينا محمد ﷺ';
function load(){try{var s=JSON.parse(localStorage.getItem(KEY))||{};return{on:s.on!==false,mins:[15,30,60].indexOf(+s.mins)>-1?+s.mins:15,quiet:s.quiet!==false,idx:+s.idx||0,last:+s.last||0}}catch(e){return{on:true,mins:15,quiet:true,idx:0,last:0}}}
function save(s){try{localStorage.setItem(KEY,JSON.stringify(s))}catch(e){}
  try{if(window.DeennaAndroid&&DeennaAndroid.setDhikrReminders)DeennaAndroid.setDhikrReminders(JSON.stringify({on:s.on,mins:s.mins,quiet:s.quiet}))}catch(e){}}
var S=load(),timer=null;
function inQuiet(){if(!S.quiet)return false;var h=new Date().getHours();return h>=23||h<6}
function banner(title,body){
  var old=document.getElementById('dhikr-banner');if(old)old.remove();
  var d=document.createElement('div');d.id='dhikr-banner';d.setAttribute('role','status');
  d.style.cssText='position:fixed;inset-inline:14px;bottom:96px;z-index:9999;background:linear-gradient(150deg,#0e4a38,#082e23);color:#f5f1e8;border:2px solid #d4af70;border-radius:20px;padding:14px 16px;box-shadow:0 16px 36px rgba(0,0,0,.4);font-family:inherit';
  d.innerHTML='<button aria-label="إغلاق" style="float:left;background:none;border:0;color:#e7c87a;font-size:20px;cursor:pointer">×</button>'
    +'<div style="font-weight:800;color:#ffd98a;margin-bottom:4px"></div><div style="line-height:1.8"></div>'
    +'<a href="#/wird/today" style="color:#ffd98a;font-weight:700">افتح وردك اليومي ›</a>';
  d.children[1].textContent=title;d.children[2].textContent=body;
  d.querySelector('button').onclick=function(){d.remove()};
  document.body.appendChild(d);
  setTimeout(function(){if(d.parentNode)d.remove()},12000);
}
function notify(title,body){
  banner(title,body);
  try{
    if('Notification' in window&&Notification.permission==='granted'){
      if(navigator.serviceWorker&&navigator.serviceWorker.ready)
        navigator.serviceWorker.ready.then(function(r){r.showNotification(title,{body:body,icon:'deenna-icon-192.png',tag:'deenna-dhikr',renotify:true})}).catch(function(){new Notification(title,{body:body})});
      else new Notification(title,{body:body});
    }
  }catch(e){}
}
function fire(force){
  if(!force&&(!S.on||inQuiet()))return null;
  var dhikr=ADHKAR[S.idx%ADHKAR.length];
  var wird=(S.idx%4===3)?' — ولا تنسى وردك اليومي 📿':'';
  S.idx++;S.last=Date.now();save(S);
  notify('🌿 تذكير بالذكر',dhikr+'\n'+SALAWAT+wird);
  return dhikr;
}
function schedule(){
  if(timer)clearInterval(timer);timer=null;
  if(!S.on)return;
  timer=setInterval(function(){
    if(Date.now()-S.last>=S.mins*60000-5000)fire(false);
  },20000);
}
function card(){
  var perm=('Notification' in window)?Notification.permission:'unsupported';
  var permTxt=perm==='granted'?'إشعارات النظام مفعّلة ✅':perm==='denied'?'إشعارات النظام محظورة من المتصفح — التذكير هيظهر جوه التطبيق بس':'لسه ما فعّلتش إشعارات النظام';
  return '<div class="card" id="dhikr-card"><div class="card-h"><span class="dot"></span>📿 تذكيرات الذكر</div>'
   +'<div class="small">تذكير دوّار بذكر مختلف كل مرة مع الصلاة على النبي ﷺ، وكل رابع تذكير فيه «لا تنسى وردك». الافتراضي كل ١٥ دقيقة.</div>'
   +'<label class="small" style="display:flex;gap:8px;align-items:center;margin-top:12px"><input type="checkbox" id="dh-on" '+(S.on?'checked':'')+'> تفعيل التذكيرات</label>'
   +'<div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap" role="group" aria-label="فترة التذكير">'
   +[15,30,60].map(function(m){return '<button class="thbtn'+(S.mins===m?' on':'')+'" data-dh-mins="'+m+'">كل '+m+' دقيقة</button>'}).join('')+'</div>'
   +'<label class="small" style="display:flex;gap:8px;align-items:center;margin-top:12px"><input type="checkbox" id="dh-quiet" '+(S.quiet?'checked':'')+'> هدوء بالليل (١١ مساءً – ٦ صباحًا)</label>'
   +'<div class="small" style="margin-top:10px">'+permTxt+'</div>'
   +'<div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">'
   +(perm==='default'?'<button class="btn" id="dh-perm">فعّل إشعارات النظام</button>':'')
   +'<button class="btn ghost" id="dh-test">جرّب تذكير دلوقتي</button></div>'
   +'<div class="small" style="margin-top:10px">ملحوظة صريحة: من المتصفح التذكير بيشتغل والتطبيق مفتوح، وإشعار النظام حسب دعم المتصفح. عشان يشتغل والتطبيق مقفول بعد التنزيل من Uptodown، محتاج تحديث الغلاف الأندرويد الأصلي — لسه ما اتبنى ولا اترفع.</div></div>';
}
function bind(){
  var on=document.getElementById('dh-on');if(!on)return;
  on.onchange=function(){S.on=on.checked;save(S);schedule()};
  document.getElementById('dh-quiet').onchange=function(e){S.quiet=e.target.checked;save(S)};
  document.querySelectorAll('[data-dh-mins]').forEach(function(b){b.onclick=function(){
    S.mins=+b.getAttribute('data-dh-mins');save(S);schedule();
    document.querySelectorAll('[data-dh-mins]').forEach(function(x){x.classList.toggle('on',x===b)});}});
  var perm=document.getElementById('dh-perm');
  if(perm)perm.onclick=function(){Notification.requestPermission().then(function(){
    var c=document.getElementById('dhikr-card');if(c){var d=document.createElement('div');d.innerHTML=card();c.replaceWith(d.firstChild);bind()}})};
  document.getElementById('dh-test').onclick=function(){fire(true)};
}
new MutationObserver(function(){
  if(location.hash==='#/settings'&&!document.getElementById('dhikr-card')){
    var app=document.getElementById('app');if(!app||!app.children.length)return;
    var d=document.createElement('div');d.innerHTML=card();app.appendChild(d.firstChild);bind();
  }
}).observe(document.body,{childList:true,subtree:true});
schedule();
window.__DHIKR={fire:fire,settings:function(){return JSON.parse(JSON.stringify(S))},adhkar:ADHKAR.slice(),salawat:SALAWAT};
})();
