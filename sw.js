/* ديننا — service worker */
const V='deenna-v227';
const SHELL=['./','index.html','deenna-icon-192.png','deenna-icon-512.png','deenna-icon-maskable-512.png','deenna-touch-180.png','app.css','home119.css','mushaf1.css','improve.css','noor220.css','v221.css','v222.css','v223.css','v225.css','v226.css','v227.css','deenna-logo.png','app152.js','roadmap-a.js','roadmap-b.js','roadmap-c.js','deenna-back.js','deenna-account.js','deenna-quran-plus.js','img/reciters/makkah.jpg','img/reciters/cairo.jpg','img/reciters/alafasy.jpg','img/reciters/sudais.jpg','img/reciters/maher.jpg','img/reciters/ibrahim-alakhdar.jpg','img/reciters/abu-bakr-alshatri.jpg','img/reciters/ahmad-alajmy.jpg','img/reciters/ahmad-alhawashi.jpg','img/reciters/ahmad-nueina.jpg','img/reciters/akram-alalaqmi.jpg','img/reciters/idris-abkar.jpg','img/reciters/alzain-mohammad.jpg','img/reciters/tawfiq-alsayegh.jpg','img/reciters/aloyoun-alkoshi.jpg','img/reciters/jamal-shaker.jpg','img/reciters/khaled-alqahtani.jpg','img/reciters/saad-alghamdi.jpg','img/reciters/saud-alshuraim.jpg','img/reciters/abdulbasit-abdulsamad.jpg','img/reciters/abdulrasheed-soufi.jpg','img/reciters/ali-alhuthaifi.jpg','img/reciters/ali-jaber.jpg','img/reciters/fares-abbad.jpg','img/reciters/yasser-aldosari.jpg','img/reciters/mohammad-altablawi.jpg','img/reciters/mohammad-alluhaidan.jpg','img/reciters/mohammad-ayyoub.jpg','img/reciters/mohammad-jibreel.jpg','img/reciters/alminshawi.jpg','img/reciters/alhussary.jpg','img/reciters/mahmoud-ali-albanna.jpg','img/reciters/mustafa-ismail.jpg','img/reciters/khaled-aljaleel.jpg','img/reciters/bandar-balila.jpg','img/reciters/badr-alturki.jpg','img/reciters/hazza-albalushi.jpg','img/reciters/nasser-alqatami.jpg','img/reciters/ahmad-taleb-bin-humaid.jpg','img/prayers/fajr.jpg','img/prayers/dhuhr.jpg','img/prayers/asr.jpg','img/prayers/maghrib.jpg','img/prayers/isha.jpg','deenna-women.js','deenna-mushafs.js','deenna-kids.js','deenna-izni-audio-data.js','deenna-izni-audio.js','deenna-izni.js','deenna-dhikr-reminders.js','deenna-v200-sections.js','deenna-v221.js','deenna-update.js','tafi.html','fonts.js','deenna-manifest.webmanifest',
  'learn.json','fasting.json','hadith.json','daily.json','sheikhs.json','course.json','silsila.json','stories.json','seerah.json','quiz.json','adhkar.json','qmeta.json','qnav.json','pages.json','nafs.json','dua.json','wird.json','mushaf.json','lines.json','pagejuz.json','t1.json','t2.json','q1.json','q2.json','q3.json','q4.json','q5.json','q6.json','q7.json','q8.json','places.json','riyad/index.json','arbaeen.json','ruqya.json','names.json','asbab.json','muta.json','prayer.js','deenna-push.js','seerah-series.js','learn-refs.js','audio/salli-ala-nabi.mp3','audio/salli-ala-nabi.ogg','audio/sounds.js','audio/ad/madinah-1.js','audio/ad/madinah-2.js','audio/ad/madinah-3.js','audio/ad/makkah-1.js','audio/ad/makkah-2.js','audio/ad/makkah-3.js','audio/ad/makkah-4.js','audio/ad/makkah-5.js','audio/ad/makkah-6.js','audio/ad/makkah-7.js','audio/ad/makkah-8.js','audio/ad/makkah-9.js','audio/ad/makkah-10.js','audio/ad/beautiful-1.js','audio/ad/beautiful-2.js','audio/ad/beautiful-3.js','audio/ad/beautiful-4.js','audio/ad/beautiful-5.js','audio/ad/beautiful-6.js','audio/ad/beautiful-7.js','audio/ad/beautiful-8.js','audio/ad/aaqib-1.js','audio/ad/aaqib-2.js','audio/ad/aaqib-3.js','audio/ad/aaqib-4.js','audio/ad/makkah2-1.js','audio/ad/makkah2-2.js','audio/ad/makkah2-3.js','audio/ad/makkah2-4.js','audio/ad/makkah2-5.js','audio/ad/makkah2-6.js','audio/ad/makkah2-7.js','audio/ad/makkah2-8.js','audio/ad/qatami-1.js','audio/ad/qatami-2.js','audio/ad/qatami-3.js','audio/ad/qatami-4.js','audio/ad/qatami-5.js','audio/ad/naqshbandi-1.js','audio/ad/naqshbandi-2.js','audio/ad/naqshbandi-3.js','audio/ad/naqshbandi-4.js','audio/ad/naqshbandi-5.js','audio/ad/alafasy-1.js','audio/ad/alafasy-2.js','audio/ad/alafasy-3.js','audio/ad/alafasy-4.js','audio/ad/alafasy-5.js','audio/ad/alafasy-6.js','audio/ad/alafasy-7.js','audio/ad/alafasy-8.js','audio/ad/nafees-1.js','audio/ad/nafees-2.js','audio/ad/nafees-3.js','audio/ad/nafees-4.js','audio/ad/nafees-5.js','audio/ad/nafees-6.js','audio/ad/nafees-7.js','audio/ad/ozcan-1.js','audio/ad/ozcan-2.js','audio/ad/ozcan-3.js','audio/ad/ozcan-4.js','audio/ad/ozcan-5.js','audio/ad/ozcan-6.js','audio/ad/ozcan-7.js','audio/ad/ozcan-8.js','audio/ad/zahrani-1.js','audio/ad/zahrani-2.js','audio/ad/zahrani-3.js','audio/ad/zahrani-4.js','audio/ad/zahrani-5.js'];

/* الملفات اللي من غيرها التطبيق مش بيفتح خالص — لو دي ناقصة يبقى الكاش مش جاهز */
const CORE=['./','index.html','deenna-icon-192.png','deenna-icon-512.png','deenna-icon-maskable-512.png','deenna-touch-180.png','app.css','app152.js','roadmap-a.js','roadmap-b.js','roadmap-c.js','deenna-back.js','deenna-account.js','deenna-quran-plus.js','deenna-women.js','deenna-mushafs.js','deenna-kids.js','deenna-izni-audio-data.js','deenna-izni-audio.js','deenna-izni.js','deenna-update.js','fonts.js','prayer.js'];

/* نحمّل قايمة ملفات لكاش واحد. بنرجّع اللي فشل بدل ما نبلعه،
   عشان نقدر نصلّح الناقص بعد كده بدل ما التطبيق يفضل مكسور أوفلاين. */
async function putAll(c, list, reload){
  const failed=[];
  await Promise.all(list.map(async u=>{
    try{
      const r=await fetch(new Request(u, reload?{cache:'reload'}:{}));
      if(r && r.ok) await c.put(u, r);
      else failed.push(u);
    }catch(err){ failed.push(u); }
  }));
  return failed;
}

async function missingIn(c, list){
  const miss=[];
  for(const u of list){
    let hit=null;
    try{ hit=await c.match(u,{ignoreSearch:true}); }catch(e){}
    if(!hit) miss.push(u);
  }
  return miss;
}

/* التصليح: أي ملف ناقص في الكاش الحالي بنحاول نجيبه تاني.
   بيشتغل بعد التحديث، وكل مرة التطبيق يتفتح وهو متصل بالنت. */
async function repair(){
  const c=await caches.open(V);
  const miss=await missingIn(c, SHELL);
  if(!miss.length) return {ok:true, fixed:0, left:0};
  const failed=await putAll(c, miss, false);
  const left=await missingIn(c, miss);
  return {ok:left.length===0, fixed:miss.length-failed.length, left:left.length};
}

async function complete(){
  const c=await caches.open(V);
  const miss=await missingIn(c, CORE);
  return miss.length===0;
}

/* نمسح النسخ القديمة بس لما النسخة الجديدة تبقى كاملة،
   عشان ما نسيبهوش من غير أي كاش شغّال. */
async function cleanup(){
  if(!(await complete())) return;
  const ks=await caches.keys();
  await Promise.all(ks.filter(k=>k!==V && k.indexOf('deenna-audio')!==0 && k.indexOf('deenna-tj')!==0).map(k=>caches.delete(k)));
}

self.addEventListener('install',e=>{
  /* من غير skipWaiting: النسخة الجديدة تستنّى لحد ما المستخدم يدوس «تحديث»
     (أو يقفل التطبيق خالص)، عشان التحديث يحصل بدوسة واحدة واضحة */
  // cache:'reload' — نتخطى كاش المتصفح (GitHub Pages بيخزّن ١٠ دقايق) عشان النسخة الجديدة تتحمّل فعلاً
  e.waitUntil(caches.open(V).then(c=>putAll(c, SHELL, true)));
});

self.addEventListener('activate',e=>{
  e.waitUntil((async()=>{
    try{ await repair(); }catch(err){}
    try{ await cleanup(); }catch(err){}
    try{ await self.clients.claim(); }catch(err){}
  })());
});

/* التطبيق بيطلب تصليح لما يفتح وهو متصل */
self.addEventListener('message',e=>{
  const d=e.data||{};
  if(d.deenna==='skipWaiting'){ self.skipWaiting(); return; }
  if(d.deenna==='repair'){
    e.waitUntil((async()=>{
      let r={ok:false};
      try{ r=await repair(); }catch(err){}
      try{ await cleanup(); }catch(err){}
      try{
        const list=await self.clients.matchAll({type:'window',includeUncontrolled:true});
        list.forEach(cl=>{ try{ cl.postMessage({deenna:'repaired', ok:r.ok, left:r.left||0}); }catch(err){} });
      }catch(err){}
    })());
  }
});

self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET') return;
  const url=new URL(req.url);
  if(url.origin!==location.origin) return;
  /* مقاطع عِظني: تحميل عند الطلب فقط، من دون precache أو تخزين تلقائي،
     وترك طلبات Range للمتصفح عشان القفز في المشغل يشتغل صح. */
  if(url.pathname.indexOf('/audio/izni/')>=0) return;
  /* فحص النسخة لازم يقرأ السيرفر نفسه، مش الكاش */
  if(/\/version\.json$/.test(url.pathname)) return;
  const isNav=req.mode==='navigate';
  e.respondWith((async()=>{
    const c=await caches.open(V);
    const hit=await c.match(req,{ignoreSearch:true});
    if(hit){
      // stale-while-revalidate for data files, cache-first for the shell
      if(/\.json$/.test(url.pathname)){
        fetch(req).then(r=>{ if(r.ok) c.put(req,r.clone()); }).catch(()=>{});
      }
      return hit;
    }
    try{
      const r=await fetch(req);
      if(r.ok && r.type==='basic') c.put(req,r.clone());
      return r;
    }catch(err){
      /* مش في الكاش الحالي والنت واقع: نشوف أي كاش قديم قبل ما نستسلم */
      try{ const old=await caches.match(req,{ignoreSearch:true}); if(old) return old; }catch(e2){}
      if(isNav){
        try{
          const fb=(await c.match('index.html',{ignoreSearch:true}))||(await c.match('./',{ignoreSearch:true}));
          if(fb) return fb;
        }catch(e3){}
      }
      /* مهم: مانرجّعش HTML مكان ملف جافاسكريبت أو بيانات —
         ده بيوقّع التطبيق كله بدل ما يعطّل جزء واحد */
      return new Response('', {status:503, statusText:'offline'});
    }
  })());
});

/* ديننا — Web Push: الجزء اللي بيتضاف في آخر sw.js
   (وبعدها غيّر V في أول sw.js من 'deenna-v7' لـ 'deenna-v8' عشان التحديث يشتغل) */
var PUSH_API = 'https://deenna-push.deenna-push.workers.dev';

self.addEventListener('push', function (e) {
  var d = { title: 'ديننا', body: '' };
  try { d = e.data ? e.data.json() : d; } catch (err) { try { d.body = e.data.text(); } catch (e2) {} }
  e.waitUntil((async function () {
    try {
    await self.registration.showNotification(d.title || 'ديننا', {
      body: d.body || '',
      tag: d.tag || undefined,
      renotify: d.tag ? true : undefined,
      dir: 'rtl',
      lang: 'ar',
      icon: 'deenna-icon-192.png',
      badge: 'deenna-icon-192.png',
      vibrate: d.prayer ? [200,100,200,100,400] : [150],
      requireInteraction: !!d.prayer,
      timestamp: Date.now(),
      data: { url: d.url || './' },
    });
    } catch (err) {}
    if (d.prayer) {
      var list = await clients.matchAll({ type: 'window', includeUncontrolled: true });
      list.forEach(function (c) { try { c.postMessage({ deenna: 'adhan', prayer: d.prayer }); } catch (err) {} });
    }
  })());
});

self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var rel = (e.notification.data && e.notification.data.url) || './';
  var url = new URL(rel, self.registration.scope).href;
  e.waitUntil((async function () {
    var list = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (var i = 0; i < list.length; i++) {
      if (list[i].url.indexOf(self.registration.scope) === 0) {
        await list[i].focus();
        try { list[i].postMessage({ deenna: 'open', url: rel }); } catch (err) {}
        return;
      }
    }
    await clients.openWindow(url);
  })());
});

/* المتصفح غيّر الاشتراك لوحده؟ نطلب من التطبيق يحدّث الاشتراك عند أول فتح */
self.addEventListener('pushsubscriptionchange', function (e) {
  e.waitUntil((async function () {
    var list = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    list.forEach(function (c) { try { c.postMessage({ deenna: 'resubscribe' }); } catch (err) {} });
  })());
});
