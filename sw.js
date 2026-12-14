/* ديننا — service worker */
const V='deenna-v10';
const SHELL=['./','index.html','app.css','app.js','fonts.js','manifest.webmanifest',
  'learn.json','fasting.json','sheikhs.json','course.json','stories.json','seerah.json','quiz.json','adhkar.json','qmeta.json','t1.json','places.json','prayer.js','audio/salli-ala-nabi.mp3','audio/salli-ala-nabi.ogg'];
self.addEventListener('install',e=>{
  self.skipWaiting();
  e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL).catch(()=>{})));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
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
