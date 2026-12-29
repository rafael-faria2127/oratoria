const C='tribuna-v3',LOCAL=['./','index.html','estilo.css','conteudo.js','app.js','treino.js','video.js','pratica-dados.js','pratica.js','entonacao.js','nuvem.js','montserrat.woff2','manifest.webmanifest','icon-192.png','icon-512.png'];
const LIBS=['app','auth','firestore'].map(m=>`https://www.gstatic.com/firebasejs/13.5.1/firebase-${m}-compat.js`);
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(async c=>{await c.addAll(LOCAL);await Promise.allSettled(LIBS.map(u=>c.add(u)))}));self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('tribuna-')&&x!==C&&x!=='tribuna-audio').map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;const u=e.request.url;
if(LIBS.includes(u))return e.respondWith(caches.match(u).then(r=>r||fetch(e.request)));
if(new URL(u).origin!==location.origin)return;
if(/\/audio\/[\w-]+\.mp3$/.test(u))return e.respondWith(audio(e.request));
e.respondWith(fetch(e.request).then(r=>{if(r.ok){const x=r.clone();caches.open(C).then(c=>c.put(e.request,x))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})))});
/* áudios: guarda o arquivo inteiro e responde também aos pedidos por trecho */
async function audio(req){const c=await caches.open('tribuna-audio');let r=await c.match(req.url);
 if(!r){r=await fetch(req.url);if(r.status===200)await c.put(req.url,r.clone())}
 const m=/bytes=(\d+)-(\d*)/.exec(req.headers.get('range')||'');if(!m||r.status!==200)return r;
 const b=await r.arrayBuffer(),a=+m[1],z=m[2]?Math.min(+m[2],b.byteLength-1):b.byteLength-1;
 return new Response(b.slice(a,z+1),{status:206,headers:{'Content-Type':'audio/mpeg','Content-Range':`bytes ${a}-${z}/${b.byteLength}`,'Content-Length':z-a+1,'Accept-Ranges':'bytes'}})}
