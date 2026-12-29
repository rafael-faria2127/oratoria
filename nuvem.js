/* Login Google + Firestore: usuarios/{uid}/partes/oratoria */
'use strict';
const FB={apiKey:'AIzaSyDIO55YRJNBz5513cVov6cXyLOM5uiB8cE',authDomain:'meu-treino-6b5ee.firebaseapp.com',projectId:'meu-treino-6b5ee',storageBucket:'meu-treino-6b5ee.firebasestorage.app',messagingSenderId:'658784412242',appId:'1:658784412242:web:2c5631e66b817dbf3d358b'};
const canon=v=>Array.isArray(v)?v.map(canon):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canon(v[k])])):v;
const txt=v=>JSON.stringify(canon(v));
/* junta dois conjuntos sem perder registros; exclusões vencem versões mais antigas */
window.juntar=(a,b)=>{a=arrumar(a);b=arrumar(b);const o=vazio(),del={...b.del};for(const[k,v]of Object.entries(a.del))del[k]=Math.max(v,del[k]||0);
 for(const l of ['sess','jogos','testes','diario','minhas','palavras','roteiros','apres']){const m=new Map(b[l].map(x=>[x.id,x]));for(const x of a[l]){const y=m.get(x.id);if(!y||x.t>=y.t)m.set(x.id,x)}o[l]=[...m.values()].filter(x=>!(del[x.id]>=x.t)).sort((x,y)=>x.t-y.t||(x.id<y.id?-1:1))}
 o.sess=o.sess.slice(-600);o.jogos=o.jogos.slice(-600);
 o.fav={...b.fav};for(const[k,v]of Object.entries(a.fav))if(!o.fav[k]||v.t>=o.fav[k].t)o.fav[k]=v;
 o.feitas={...b.feitas};for(const[k,v]of Object.entries(a.feitas))o.feitas[k]=Math.max(v,o.feitas[k]||0);for(const k of Object.keys(o.feitas))if(del['f:'+k]>=o.feitas[k])delete o.feitas[k];
 o.cfg=a.cfg.t>=b.cfg.t?a.cfg:b.cfg;o.del=del;return o};
let fapp=null,user=null,msg='',timer=null,unsub=null,serie=Promise.resolve(),carregando=false;
const ref=()=>fapp.firestore().collection('usuarios').doc(user.uid).collection('partes').doc('oratoria');
const agendar=ms=>{clearTimeout(timer);if(user)timer=setTimeout(()=>serie=serie.then(sync),ms)};
window.aoSalvar=()=>agendar(1500);
const redesenhar=()=>{if(location.hash==='#perfil'&&!$('#dlg').open)desenhar()};
async function sync(){if(!user||travado||!navigator.onLine)return;const u=user;
 try{const dono=localStorage.getItem(KEY+'-dono');
  if(dono&&dono!==u.uid){if(!confirm('Esta é outra conta Google. Juntar os dados deste aparelho com os dela?'))return fapp.auth().signOut()}
  localStorage.setItem(KEY+'-dono',u.uid);let junto;
  await fapp.firestore().runTransaction(async tx=>{const s=await tx.get(ref()),n=s.exists?arrumar(JSON.parse(s.data().j)):vazio();junto=juntar(S,n);if(!s.exists||txt(junto)!==txt(n))tx.set(ref(),{j:JSON.stringify(junto),t:Date.now()})});
  if(user!==u||travado)return;const antes=txt(S);S=juntar(S,junto);if(txt(S)!==antes){gravarLocal();if(!window.gravando&&!$('#dlg').open&&/^#?(inicio|progresso|perfil)?$/.test(location.hash))desenhar()}
  msg='Sincronizado às '+new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}
 catch(e){console.warn(e);msg=e.code==='permission-denied'?'A nuvem recusou o acesso (ver regras do Firebase).':'Não consegui enviar agora. Tudo está salvo no aparelho.'}redesenhar()}
const script=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>{s.remove();no()};document.head.appendChild(s)});
async function carregar(){if(fapp||carregando||!location.protocol.startsWith('http'))return;carregando=true;
 try{for(const m of ['app','auth','firestore'])if(!window.firebase?.[m])await script(`https://www.gstatic.com/firebasejs/13.5.1/firebase-${m}-compat.js`);
  fapp=firebase.apps.find(a=>a.name==='tribuna')||firebase.initializeApp(FB,'tribuna');
  fapp.auth().onAuthStateChanged(x=>{user=x;msg='';unsub?.();unsub=null;if(x){unsub=ref().onSnapshot(d=>{if(!d.metadata.hasPendingWrites&&d.exists)agendar(800)},()=>{});agendar(0)}redesenhar()})}catch(e){console.warn(e)}carregando=false}
window.caixaNuvem=()=>user?`<div class="card"><h3>${esc(user.email)}</h3><p class="mut peq">${esc(msg||'Sincronizando…')}</p><div class="acoes"><button class="b" id="sinc">Sincronizar agora</button><button class="b" id="sair">Sair da conta</button></div></div>`
 :`<div class="card"><h3>Sua conta</h3><p class="mut peq">Entre para ver os mesmos dados no celular e no PC.</p><button class="b pri" id="entrar">Entrar com Google</button></div>`;
document.addEventListener('click',e=>{const id=e.target.closest('button')?.id;
 if(id==='entrar'){if(!fapp){carregar();return toast('Sem conexão com o login. Tente de novo em instantes.')}const g=new firebase.auth.GoogleAuthProvider();g.setCustomParameters({prompt:'select_account'});fapp.auth().signInWithPopup(g).catch(x=>{if(!/popup-closed|cancelled-popup/.test(x.code||''))toast('Não foi possível entrar ('+(x.code||x.message)+').')})}
 else if(id==='sair'){if(confirm('Sair da conta? Os dados continuam neste aparelho.'))fapp.auth().signOut()}
 else if(id==='sinc')agendar(0)});
addEventListener('online',()=>{carregar();agendar(500)});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)agendar(500)});
/* partida */
if(temSenha()){travado=true;telaTrava()}else{S=arrumar(guardado());desenhar()}
carregar();
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js');
