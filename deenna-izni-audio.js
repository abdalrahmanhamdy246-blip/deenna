/* ديننا — عِظني الصوتية: ٥٦ مقطعًا، تحميل عند الطلب فقط، من دون precache. */
(function(){
'use strict';
var DATA=window.DeennaIzniAudioData||{categories:[],clips:[]};
var CLIPS=DATA.clips||[];
var CATS=DATA.categories||[];
var KEY='deenna.izni.audio.v1';
var state={query:'',cat:'الكل',speaker:'كل المشايخ',queue:CLIPS.map(function(c){return c.id})};
var saved=loadSaved();
var audio=new Audio();
audio.preload='none';
audio.playsInline=true;
var currentId=saved.lastId||null;
var pendingSeek=(saved.lastId&&saved.time>5)?saved.time:0;
var lastSaveAt=0;
var rerender=null;
var playerClosed=false;

function e(s){return typeof esc==='function'?esc(s):String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
function loadSaved(){
  try{var v=JSON.parse(localStorage.getItem(KEY)||'{}')||{};
    return {favs:Array.isArray(v.favs)?v.favs:[],lastId:v.lastId||null,time:+v.time||0,rate:+v.rate||1};
  }catch(x){return {favs:[],lastId:null,time:0,rate:1}}
}
function persist(){
  try{localStorage.setItem(KEY,JSON.stringify(saved))}catch(x){}
}
function clipById(id){for(var i=0;i<CLIPS.length;i++)if(CLIPS[i].id===id)return CLIPS[i];return null}
function currentClip(){return clipById(currentId)}
function fmt(sec){
  sec=Math.max(0,Math.round(+sec||0));
  var m=Math.floor(sec/60),s=sec%60;
  return m+':'+(s<10?'0':'')+s;
}
function downloadName(c){
  return c.id+'.m4a';
}
function downloadLink(c,cls,label){
  return '<a class="'+cls+'" href="'+e(c.src)+'" download="'+e(downloadName(c))+'" data-izni-audio-download="'+e(c.id)+'" aria-label="تنزيل على الهاتف: '+e(c.title)+'" title="تنزيل على الهاتف">'+label+'</a>';
}
function norm(s){
  return String(s||'').toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g,'')
    .replace(/[إأآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه')
    .replace(/\s+/g,' ').trim();
}
function speakers(){
  var seen={},out=[];
  CLIPS.forEach(function(c){if(!seen[c.speaker]){seen[c.speaker]=1;out.push(c.speaker)}});
  return out;
}
function filtered(){
  var q=norm(state.query);
  return CLIPS.filter(function(c){
    if(state.cat==='المحفوظة'&&saved.favs.indexOf(c.id)<0)return false;
    if(state.cat!=='الكل'&&state.cat!=='المحفوظة'&&c.category!==state.cat)return false;
    if(state.speaker!=='كل المشايخ'&&c.speaker!==state.speaker)return false;
    if(!q)return true;
    return norm(c.title+' '+c.speaker+' '+c.category+' '+(c.tags||[]).join(' ')).indexOf(q)>=0;
  });
}
function isFav(id){return saved.favs.indexOf(id)>=0}
function toggleFav(id){
  var i=saved.favs.indexOf(id);
  if(i>=0)saved.favs.splice(i,1);else saved.favs.push(id);
  persist();
  if(typeof toast==='function')toast(i>=0?'اتشال من المحفوظة':'اتحفظ في مقاطعك ★');
  refresh(false);
}
function savePosition(force){
  if(!currentId)return;
  var now=Date.now();
  if(!force&&now-lastSaveAt<4000)return;
  lastSaveAt=now;
  saved.lastId=currentId;
  saved.time=audio.ended?0:(audio.currentTime||0);
  saved.rate=audio.playbackRate||saved.rate||1;
  persist();
}
function setMediaSession(c){
  try{
    if(!('mediaSession' in navigator)||typeof MediaMetadata==='undefined')return;
    navigator.mediaSession.metadata=new MediaMetadata({title:c.title,artist:c.speaker,album:'عِظني — ديننا'});
    navigator.mediaSession.setActionHandler('play',function(){playCurrent()});
    navigator.mediaSession.setActionHandler('pause',function(){audio.pause();savePosition(true);refresh(false)});
    navigator.mediaSession.setActionHandler('previoustrack',function(){step(-1)});
    navigator.mediaSession.setActionHandler('nexttrack',function(){step(1)});
    navigator.mediaSession.setActionHandler('seekbackward',function(){seekBy(-15)});
    navigator.mediaSession.setActionHandler('seekforward',function(){seekBy(15)});
  }catch(x){}
}
function playClip(id,queueIds){
  var c=clipById(id);if(!c)return;
  playerClosed=false;
  if(queueIds&&queueIds.length)state.queue=queueIds.slice();
  if(currentId===id&&audio.src){
    if(audio.paused)playCurrent();else{audio.pause();savePosition(true);refresh(false)}
    return;
  }
  if(currentId&&currentId!==id)savePosition(true);
  currentId=id;
  pendingSeek=(saved.lastId===id&&saved.time>5&&saved.time<c.duration-5)?saved.time:0;
  audio.src=c.src;
  audio.preload='auto';
  audio.playbackRate=saved.rate||1;
  saved.lastId=id;persist();
  setMediaSession(c);
  refresh(false);
  playCurrent();
}
function playCurrent(){
  var c=currentClip();if(!c)return;
  if(!audio.src){playClip(c.id,state.queue);return}
  var p=audio.play();
  if(p&&p.catch)p.catch(function(){
    if(typeof toast==='function')toast('ما عرفتش أشغّل المقطع. اتأكد من النت وجرّب تاني');
    refresh(false);
  });
}
function seekBy(delta){
  if(!currentId)return;
  var d=isFinite(audio.duration)?audio.duration:(currentClip()||{}).duration||0;
  audio.currentTime=Math.max(0,Math.min(d||0,(audio.currentTime||0)+delta));
  savePosition(true);updatePlayer();
}
function step(dir){
  var ids=(state.queue&&state.queue.length)?state.queue:CLIPS.map(function(c){return c.id});
  var i=ids.indexOf(currentId);
  if(i<0){ids=CLIPS.map(function(c){return c.id});i=ids.indexOf(currentId)}
  var n=i+dir;
  if(n<0||n>=ids.length){
    if(typeof toast==='function')toast(dir>0?'ده آخر مقطع في القائمة':'ده أول مقطع في القائمة');
    return;
  }
  playClip(ids[n],ids);
}
function closePlayer(){
  savePosition(true);
  audio.pause();
  playerClosed=true;
  try{audio.removeAttribute('src');audio.load()}catch(x){}
  refresh(false);
}
function refresh(scrollTop){
  if(typeof rerender==='function')rerender(!!scrollTop);
}
function updatePlayer(){
  var c=currentClip();if(!c)return;
  var badge=document.getElementById('izniAudioBadge');
  if(badge)badge.textContent=audio.paused?'جاهز للتشغيل':'بيشتغل دلوقتي';
  var play=document.getElementById('izniAudioPlay');
  if(play){play.textContent=audio.paused?'▶':'❚❚';play.setAttribute('aria-label',audio.paused?'تشغيل':'إيقاف مؤقت')}
  var cur=document.getElementById('izniAudioCur');
  var dur=document.getElementById('izniAudioDur');
  var range=document.getElementById('izniAudioRange');
  var total=isFinite(audio.duration)&&audio.duration?audio.duration:c.duration;
  if(cur)cur.textContent=fmt(audio.currentTime||0);
  if(dur)dur.textContent=fmt(total);
  if(range&&document.activeElement!==range){
    range.max=String(Math.max(1,total));
    range.value=String(audio.currentTime||0);
  }
  document.querySelectorAll('[data-izni-audio-play]').forEach(function(b){
    var on=b.getAttribute('data-izni-audio-play')===currentId;
    b.textContent=on&&!audio.paused?'❚❚':'▶';
    b.setAttribute('aria-label',(on&&!audio.paused?'إيقاف مؤقت: ':'تشغيل: ')+(clipById(b.getAttribute('data-izni-audio-play'))||{}).title);
    var card=b.closest('[data-izni-audio-card]');
    if(card)card.classList.toggle('playing',on);
  });
}
audio.addEventListener('loadedmetadata',function(){
  if(pendingSeek>0&&pendingSeek<audio.duration-3){
    try{audio.currentTime=pendingSeek}catch(x){}
  }
  pendingSeek=0;updatePlayer();
});
audio.addEventListener('timeupdate',function(){updatePlayer();savePosition(false)});
audio.addEventListener('play',updatePlayer);
audio.addEventListener('pause',function(){savePosition(true);updatePlayer()});
audio.addEventListener('ended',function(){
  saved.time=0;persist();updatePlayer();
  var ids=state.queue||[],i=ids.indexOf(currentId);
  if(i>=0&&i<ids.length-1)playClip(ids[i+1],ids);
});
audio.addEventListener('error',function(){
  if(currentId&&typeof toast==='function')toast('المقطع ما اشتغلش. اتأكد من النت وجرّب تاني');
  updatePlayer();
});
window.addEventListener('beforeunload',function(){savePosition(true)});
document.addEventListener('visibilitychange',function(){if(document.hidden)savePosition(true)});
window.addEventListener('hashchange',function(){
  var route=(location.hash||'').replace(/^#\/?/,'').split('/')[0];
  if(route!=='izni'&&!audio.paused){audio.pause();savePosition(true)}
});

var style='<style>'+
'.izni-tabs{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:0 0 14px}'+
'.izni-tab{min-height:54px;border-radius:17px;border:1px solid var(--line);background:var(--surface);font:inherit;font-weight:900;cursor:pointer;padding:10px}'+
'.izni-tab.on{background:linear-gradient(140deg,#0a2e23,#1d6b4f);color:#f5d98b;border-color:#d4af70}'+
'.izni-audio-tools{background:var(--surface);border:1px solid var(--line);border-radius:22px;padding:14px;margin:0 0 14px;box-shadow:var(--card-shadow)}'+
'.izni-search{display:flex;align-items:center;gap:8px;border:1px solid var(--line);border-radius:15px;padding:0 12px;background:var(--surface-2,var(--surface));min-height:52px}'+
'.izni-search input{flex:1;min-width:0;border:0;outline:0;background:transparent;color:inherit;font:inherit;font-size:16px}'+
'.izni-filter-row{display:grid;grid-template-columns:1fr;gap:9px;margin-top:10px}'+
'.izni-filter-row label{font-weight:800;font-size:13px}'+
'.izni-filter-row select{width:100%;min-height:50px;border:1px solid var(--line);border-radius:14px;background:var(--surface);color:inherit;font:inherit;padding:9px 12px}'+
'.izni-count{font-weight:800;color:var(--gold-ink,#9a7b2d);margin:12px 2px 0}'+
'.izni-resume{display:flex;align-items:center;gap:12px;background:linear-gradient(145deg,rgba(212,175,112,.24),rgba(21,85,63,.12));border:1px solid #d4af70;border-radius:20px;padding:14px;margin:0 0 14px}'+
'.izni-resume div{flex:1;min-width:0}.izni-resume b{display:block;line-height:1.55}.izni-resume span{font-size:13px;color:var(--ink-2,inherit)}'+
'.izni-resume button{min-height:50px;border:0;border-radius:15px;background:#15553f;color:#fff;font:inherit;font-weight:900;padding:10px 16px;cursor:pointer}'+
'.izni-audio-card{display:flex;gap:12px;align-items:flex-start;background:var(--surface);border:1px solid var(--line);border-radius:20px;padding:14px;margin:0 0 11px;box-shadow:var(--card-shadow)}'+
'.izni-audio-card.playing{border:2px solid #d4af70;background:linear-gradient(150deg,rgba(212,175,112,.16),transparent 55%),var(--surface)}'+
'.izni-audio-main{flex:1;min-width:0}.izni-audio-main h4{margin:5px 0 6px;font-size:17px;line-height:1.55}'+
'.izni-audio-meta{font-size:13px;line-height:1.75;color:var(--ink-2,inherit)}'+
'.izni-audio-tags{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}.izni-audio-tags span{font-size:11.5px;font-weight:700;border:1px solid var(--line);border-radius:999px;padding:3px 8px;color:var(--ink-2,inherit)}'+
'.izni-audio-actions{display:flex;flex-direction:column;gap:8px}'+
'.izni-play-one{width:56px;height:56px;border-radius:50%;border:0;background:linear-gradient(145deg,#1d6b4f,#0a2e23);color:#f5d98b;font-size:20px;font-weight:900;cursor:pointer;box-shadow:0 8px 18px rgba(10,46,35,.28)}'+
'.izni-fav-one{width:56px;min-height:44px;border-radius:14px;border:1px solid var(--line);background:var(--surface);color:inherit;font-size:20px;cursor:pointer}'+
'.izni-download-one{width:56px;min-height:44px;border-radius:14px;border:1px solid #d4af70;background:rgba(212,175,112,.16);color:inherit;font-size:20px;font-weight:900;cursor:pointer;display:flex;align-items:center;justify-content:center;text-decoration:none;box-sizing:border-box}'+
'.izni-fav-one.on{background:#d4af70;color:#2a1e05;border-color:#d4af70}'+
'.izni-player{position:sticky;bottom:calc(var(--nav-h,74px) + var(--safe-bottom,0px) + 16px);z-index:40;color:#fff;background:linear-gradient(145deg,#08291f,#15553f);border:1px solid #d4af70;border-radius:24px;padding:15px;margin:18px 0 8px;box-shadow:0 18px 38px rgba(0,0,0,.34)}'+
'.izni-player-head{display:flex;align-items:center;justify-content:space-between;gap:10px}.izni-player-close{width:44px;height:44px;flex:0 0 44px;border-radius:50%;border:1px solid rgba(255,255,255,.35);background:rgba(255,255,255,.12);color:#fff;font:inherit;font-size:26px;line-height:1;font-weight:900;cursor:pointer}'+
'.izni-player h4{margin:3px 0 2px;font-size:17px;line-height:1.5}.izni-player .who{color:rgba(255,255,255,.82);font-size:13px}'+
'.izni-range-row{display:grid;grid-template-columns:44px 1fr 44px;align-items:center;gap:8px;margin:12px 0 8px;font-variant-numeric:tabular-nums;font-size:13px}'+
'.izni-range-row input{width:100%;accent-color:#d4af70;height:34px;cursor:pointer}'+
'.izni-controls{display:grid;grid-template-columns:repeat(5,1fr);gap:7px}'+
'.izni-controls button{min-height:52px;border-radius:15px;border:1px solid rgba(255,255,255,.24);background:rgba(255,255,255,.10);color:#fff;font:inherit;font-weight:900;cursor:pointer;padding:7px 3px}'+
'.izni-controls button.main{background:#d4af70;color:#2a1e05;border-color:#d4af70;font-size:21px}'+
'.izni-speed-row{display:flex;align-items:center;gap:8px;margin-top:10px}.izni-speed-row span{font-size:13px;font-weight:800}.izni-speed-row select{flex:1;min-height:46px;border-radius:13px;border:1px solid rgba(255,255,255,.28);background:#0a2e23;color:#fff;font:inherit;padding:8px}'+
'.izni-player-download{min-height:46px;border-radius:13px;border:1px solid #d4af70;background:#d4af70;color:#2a1e05;font:inherit;font-weight:900;padding:9px 12px;display:inline-flex;align-items:center;justify-content:center;text-decoration:none;white-space:nowrap}'+
'.izni-empty{background:var(--surface);border:1px solid var(--line);border-radius:20px;padding:22px;text-align:center;line-height:1.9}'+
'@media (max-width:380px){.izni-controls{grid-template-columns:repeat(3,1fr)}.izni-controls button{min-height:50px}.izni-audio-card{padding:12px}.izni-play-one{width:52px;height:52px}.izni-fav-one{width:52px}.izni-download-one{width:52px}}'+
'</style>';

function playerHtml(){
  var c=currentClip();
  if(!c||playerClosed)return '';
  var rate=saved.rate||1;
  var speeds=[0.75,1,1.25,1.5,1.75,2];
  return '<section class="izni-player" aria-label="مشغل عِظني الصوتي">'+
    '<div class="izni-player-head"><span class="izni-badge" id="izniAudioBadge">'+(audio.paused?'جاهز للتشغيل':'بيشتغل دلوقتي')+'</span><button type="button" class="izni-player-close" data-izni-audio-close aria-label="إغلاق المشغل" title="إغلاق المشغل">×</button></div>'+
    '<h4>'+e(c.title)+'</h4><div class="who">'+e(c.speaker)+' · '+e(c.category)+'</div>'+
    '<div class="izni-range-row"><span id="izniAudioCur">'+fmt(audio.currentTime||saved.time||0)+'</span>'+
    '<input id="izniAudioRange" type="range" min="0" max="'+c.duration+'" step="1" value="'+Math.round(audio.currentTime||0)+'" aria-label="موضع التشغيل">'+
    '<span id="izniAudioDur">'+fmt(c.duration)+'</span></div>'+
    '<div class="izni-controls">'+
      '<button type="button" data-izni-audio-prev>السابق</button>'+
      '<button type="button" data-izni-audio-back15 aria-label="رجوع ١٥ ثانية">−١٥ث</button>'+
      '<button type="button" class="main" id="izniAudioPlay" data-izni-audio-toggle aria-label="'+(audio.paused?'تشغيل':'إيقاف مؤقت')+'">'+(audio.paused?'▶':'❚❚')+'</button>'+
      '<button type="button" data-izni-audio-fwd15 aria-label="تقديم ١٥ ثانية">+١٥ث</button>'+
      '<button type="button" data-izni-audio-next>التالي</button>'+
    '</div>'+
    '<div class="izni-speed-row"><span>سرعة التشغيل</span><select id="izniAudioSpeed" aria-label="سرعة التشغيل">'+
      speeds.map(function(s){return '<option value="'+s+'"'+(Math.abs(rate-s)<0.01?' selected':'')+'>'+String(s).replace('.',',')+'×</option>'}).join('')+
    '</select>'+downloadLink(c,'izni-player-download','⬇ تنزيل')+'<button type="button" class="izni-fav-one'+(isFav(c.id)?' on':'')+'" data-izni-audio-fav="'+e(c.id)+'" aria-label="حفظ المقطع" aria-pressed="'+isFav(c.id)+'">'+(isFav(c.id)?'★':'☆')+'</button></div>'+
  '</section>';
}
function html(){
  var list=filtered();
  state.queue=list.map(function(c){return c.id});
  var resume=clipById(saved.lastId);
  var h=style;
  if(resume&&saved.time>5&&saved.time<resume.duration-5&&!audio.src){
    h+='<div class="izni-resume"><div><b>أكمل من حيث وقفت</b><span>'+e(resume.title)+' · عند '+fmt(saved.time)+' من '+fmt(resume.duration)+'</span></div>'+
       '<button type="button" data-izni-audio-resume="'+e(resume.id)+'">أكمل ▶</button></div>';
  }
  h+='<div class="izni-audio-tools">'+
    '<label class="izni-search"><span aria-hidden="true">⌕</span><input id="izniAudioSearch" type="search" inputmode="search" autocomplete="off" placeholder="ابحث بعنوان المقطع أو الشيخ أو الموضوع" value="'+e(state.query)+'" aria-label="بحث في المقاطع الصوتية"></label>'+
    '<div class="izni-filter-row"><label>الشيخ / المتحدث<select id="izniAudioSpeaker" aria-label="تصفية بحسب الشيخ">'+
      ['كل المشايخ'].concat(speakers()).map(function(s){return '<option value="'+e(s)+'"'+(state.speaker===s?' selected':'')+'>'+e(s)+'</option>'}).join('')+
    '</select></label></div>'+
    '<p class="izni-count" id="izniAudioCount">ظاهر '+list.length+' من '+CLIPS.length+' مقطعًا</p>'+
  '</div>';
  h+='<div class="izni-chips" aria-label="أبواب المقاطع">'+['الكل'].concat(CATS).concat(['المحفوظة']).map(function(cat){
    var n=cat==='الكل'?CLIPS.length:(cat==='المحفوظة'?saved.favs.length:CLIPS.filter(function(c){return c.category===cat}).length);
    return '<button type="button" class="izni-chip'+(state.cat===cat?' on':'')+'" data-izni-audio-cat="'+e(cat)+'">'+e(cat)+' ('+n+')</button>';
  }).join('')+'</div>';
  if(!list.length){
    h+='<div class="izni-empty"><b>مفيش مقاطع مطابقة.</b><br>جرّب كلمة بحث تانية أو غيّر الباب والشيخ.</div>';
  }else{
    h+='<div id="izniAudioList">'+list.map(function(c){
      var on=c.id===currentId;
      return '<article class="izni-audio-card'+(on?' playing':'')+'" data-izni-audio-card="'+e(c.id)+'">'+
        '<div class="izni-audio-main"><span class="izni-kind">'+e(c.category)+'</span>'+
        '<h4>'+e(c.title)+'</h4>'+
        '<div class="izni-audio-meta">'+e(c.speaker)+' · '+fmt(c.duration)+' دقيقة</div>'+
        ((c.tags&&c.tags.length)?'<div class="izni-audio-tags">'+c.tags.map(function(t){return '<span>'+e(t)+'</span>'}).join('')+'</div>':'')+
        '</div><div class="izni-audio-actions">'+
        '<button type="button" class="izni-play-one" data-izni-audio-play="'+e(c.id)+'" aria-label="تشغيل: '+e(c.title)+'">'+(on&&!audio.paused?'❚❚':'▶')+'</button>'+
        '<button type="button" class="izni-fav-one'+(isFav(c.id)?' on':'')+'" data-izni-audio-fav="'+e(c.id)+'" aria-label="حفظ: '+e(c.title)+'" aria-pressed="'+isFav(c.id)+'">'+(isFav(c.id)?'★':'☆')+'</button>'+downloadLink(c,'izni-download-one','⬇')+
        '</div></article>';
    }).join('')+'</div>';
  }
  h+=playerHtml();
  h+='<p class="izni-note">المقاطع منسوبة لأصحابها كما هو مكتوب على كل مقطع، وتُعرض للنفع والدعوة؛ ولو صاحب مقطع طلب تعديل النسبة أو الحذف، بلّغنا من صفحة «بلّغ عن خطأ». تقدر تنزّل أي مقطع على هاتفك بزر ⬇. المقاطع بتتحمّل عند التشغيل أو التنزيل فقط، وآخر موضع وسرعة التشغيل والمحفوظة بيتخزنوا على جهازك.</p>';
  return h;
}
function bind(onRerender){
  rerender=onRerender;
  var search=document.getElementById('izniAudioSearch');
  if(search){
    search.addEventListener('input',function(){
      state.query=search.value;
      var pos=search.selectionStart;
      refresh(false);
      var next=document.getElementById('izniAudioSearch');
      if(next){next.focus();try{next.setSelectionRange(pos,pos)}catch(x){}}
    });
  }
  var speaker=document.getElementById('izniAudioSpeaker');
  if(speaker)speaker.addEventListener('change',function(){state.speaker=speaker.value;refresh(false)});
  document.querySelectorAll('[data-izni-audio-cat]').forEach(function(b){
    b.onclick=function(){state.cat=b.getAttribute('data-izni-audio-cat');refresh(false)};
  });
  document.querySelectorAll('[data-izni-audio-play]').forEach(function(b){
    b.onclick=function(){playClip(b.getAttribute('data-izni-audio-play'),filtered().map(function(c){return c.id}))};
  });
  document.querySelectorAll('[data-izni-audio-fav]').forEach(function(b){
    b.onclick=function(){toggleFav(b.getAttribute('data-izni-audio-fav'))};
  });
  document.querySelectorAll('[data-izni-audio-download]').forEach(function(a){
    a.onclick=function(ev){
      if(window.DeennaNative){if(typeof toast==='function')toast('بدأ تنزيل المقطع على هاتفك ⬇');return}
      ev.preventDefault();
      if(typeof toast==='function')toast('بنجهّز المقطع للتنزيل ⬇');
      fetch(a.href).then(function(r){if(!r.ok)throw new Error('download');return r.blob()}).then(function(blob){
        var url=URL.createObjectURL(blob);
        var tmp=document.createElement('a');
        tmp.href=url;tmp.download=a.getAttribute('download')||'izni.m4a';
        document.body.appendChild(tmp);tmp.click();tmp.remove();
        setTimeout(function(){URL.revokeObjectURL(url)},4000);
        if(typeof toast==='function')toast('بدأ تنزيل المقطع على هاتفك ⬇');
      }).catch(function(){window.location.href=a.href});
    };
  });
  var resume=document.querySelector('[data-izni-audio-resume]');
  if(resume)resume.onclick=function(){playClip(resume.getAttribute('data-izni-audio-resume'),CLIPS.map(function(c){return c.id}))};
  var close=document.querySelector('[data-izni-audio-close]');if(close)close.onclick=function(){closePlayer()};
  var toggle=document.querySelector('[data-izni-audio-toggle]');
  if(toggle)toggle.onclick=function(){if(audio.paused)playCurrent();else{audio.pause();savePosition(true);refresh(false)}};
  var prev=document.querySelector('[data-izni-audio-prev]');if(prev)prev.onclick=function(){step(-1)};
  var next=document.querySelector('[data-izni-audio-next]');if(next)next.onclick=function(){step(1)};
  var back=document.querySelector('[data-izni-audio-back15]');if(back)back.onclick=function(){seekBy(-15)};
  var fwd=document.querySelector('[data-izni-audio-fwd15]');if(fwd)fwd.onclick=function(){seekBy(15)};
  var range=document.getElementById('izniAudioRange');
  if(range){
    range.addEventListener('input',function(){
      var cur=document.getElementById('izniAudioCur');if(cur)cur.textContent=fmt(+range.value);
    });
    range.addEventListener('change',function(){
      if(!audio.src&&currentId){pendingSeek=+range.value;playClip(currentId,state.queue);return}
      audio.currentTime=+range.value;savePosition(true);updatePlayer();
    });
  }
  var speed=document.getElementById('izniAudioSpeed');
  if(speed)speed.addEventListener('change',function(){
    saved.rate=+speed.value||1;audio.playbackRate=saved.rate;persist();
    if(typeof toast==='function')toast('سرعة التشغيل '+String(saved.rate).replace('.',',')+'×');
  });
  updatePlayer();
}
window.DeennaIzniAudio={
  html:html,bind:bind,clips:CLIPS,categories:CATS,
  state:function(){return {query:state.query,cat:state.cat,speaker:state.speaker,currentId:currentId,playerClosed:playerClosed,paused:audio.paused,currentTime:audio.currentTime,duration:audio.duration,rate:audio.playbackRate,queue:state.queue.slice(),saved:JSON.parse(JSON.stringify(saved))}},
  play:playClip,close:closePlayer,pause:function(){audio.pause();savePosition(true)},step:step,seekBy:seekBy
};
})();
