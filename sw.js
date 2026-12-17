const V='bible-v9';
const FILES=['./','index.html','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png'];

self.addEventListener('install',e=>{
  e.waitUntil(
    caches.open(V)
      .then(c=>c.addAll(FILES))
      .then(()=>self.skipWaiting())
  );
});

self.addEventListener('activate',e=>{
  e.waitUntil(
    caches.keys()
      .then(keys=>Promise.all(keys.filter(k=>k!==V).map(k=>caches.delete(k))))
      .then(()=>self.clients.claim())
  );
});

self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET') return;

  const url=new URL(e.request.url);
  // Только свой origin
  if(url.origin!==self.location.origin) return;

  // Навигация (открытие с иконки / адресной строки) — сначала кэш
  if(e.request.mode==='navigate'){
    e.respondWith(
      caches.match('index.html')
        .then(r=>r||caches.match('./')||fetch(e.request))
        .catch(()=>caches.match('index.html'))
    );
    return;
  }

  // Остальные файлы: кэш → сеть → обновление кэша
  e.respondWith(
    caches.match(e.request).then(cached=>{
      const fetched=fetch(e.request).then(res=>{
        if(res&&res.ok){
          const clone=res.clone();
          caches.open(V).then(c=>c.put(e.request,clone));
        }
        return res;
      }).catch(()=>cached);
      return cached||fetched;
    })
  );
});
