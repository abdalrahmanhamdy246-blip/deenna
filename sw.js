/* ديننا — service worker */
const V='deenna-v46';
const SHELL=['./','index.html','app.css','app.js','fonts.js','manifest.webmanifest',
  'learn.json','fasting.json','hadith.json','daily.json','sheikhs.json','course.json','silsila.json','stories.json','seerah.json','quiz.json','adhkar.json','qmeta.json','t1.json','places.json','prayer.js','deenna-push.js','seerah-series.js','learn-refs.js','audio/salli-ala-nabi.mp3','audio/salli-ala-nabi.ogg','audio/sounds.js','audio/ad/naqsh-1.js','audio/ad/naqsh-2.js','audio/ad/naqsh-3.js','audio/ad/naqsh-4.js','audio/ad/haram-1.js','audio/ad/haram-2.js','audio/ad/haram-3.js','audio/ad/haram-4.js','audio/ad/haram-5.js','audio/ad/haram-6.js','audio/ad/haram-7.js','audio/ad/madinah-1.js','audio/ad/madinah-2.js','audio/ad/madinah-3.js','audio/ad/qatami-1.js','audio/ad/qatami-2.js','audio/ad/qatami-3.js','audio/ad/qatami-4.js','audio/ad/refaat-1.js','audio/ad/refaat-2.js','audio/ad/refaat-3.js','audio/ad/refaat-4.js','audio/ad/refaat-5.js','audio/ad/jazi-1.js','audio/ad/jazi-2.js','audio/ad/jazi-3.js','audio/ad/jazi-4.js','audio/ad/jazi-5.js','audio/ad/jazi-6.js'];
self.addEventListener('install',e=>{
  self.skipWaiting();
  // cache:'reload' — نتخطى كاش المتصفح (GitHub Pages بيخزّن ١٠ دقايق) عشان النسخة الجديدة تتحمّل فعلاً
  e.waitUntil(caches.open(V).then(c=>Promise.all(SHELL.map(u=>
    fetch(new Request(u,{cache:'reload'})).then(r=>{ if(r.ok) return c.put(u,r); }).catch(()=>{})
  ))));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V&&k.indexOf('deenna-audio')!==0).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET') return;
  const url=new URL(req.url);
  if(url.origin!==location.origin) return;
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
      const fb=await c.match('index.html');
      if(fb) return fb;
      throw err;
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
