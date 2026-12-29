const C='tribuna-v2',LOCAL=['./','index.html','estilo.css','conteudo.js','app.js','treino.js','video.js','nuvem.js','montserrat.woff2','manifest.webmanifest','icon-192.png','icon-512.png'];
const LIBS=['app','auth','firestore'].map(m=>`https://www.gstatic.com/firebasejs/13.5.1/firebase-${m}-compat.js`);
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(async c=>{await c.addAll(LOCAL);await Promise.allSettled(LIBS.map(u=>c.add(u)))}));self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('tribuna-')&&x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;const u=e.request.url;
if(LIBS.includes(u))return e.respondWith(caches.match(u).then(r=>r||fetch(e.request)));
if(new URL(u).origin!==location.origin)return;
e.respondWith(fetch(e.request).then(r=>{if(r.ok){const x=r.clone();caches.open(C).then(c=>c.put(e.request,x))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})))});
