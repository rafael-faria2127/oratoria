/* Tribuna: estado, segurança, navegação e telas */
'use strict';
const KEY='tribuna';
const $=(s,e=document)=>e.querySelector(s), $$=(s,e=document)=>[...e.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const dia=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const br=d=>d.split('-').reverse().join('/');
const sorteia=a=>a[Math.floor(Math.random()*a.length)];
const P={casa:'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10',mic:'M12 3a3 3 0 00-3 3v6a3 3 0 006 0V6a3 3 0 00-3-3zM5 11a7 7 0 0014 0M12 18v3',pessoas:'M9 11a4 4 0 100-8 4 4 0 000 8zM2 21a7 7 0 0114 0M16 4a4 4 0 010 7M18 14a7 7 0 014 7',livro:'M4 5a2 2 0 012-2h14v16H6a2 2 0 00-2 2zM4 21V5M8 7h8',graf:'M4 20V4M4 20h17M8 16v-4M12 16V8M16 16v-6M20 16V6',eu:'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0',volta:'M15 5l-7 7 7 7',seta:'M9 5l7 7-7 7',estrela:'M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2-5.500-3-5.500 3 1-6.2L3 9.6l6.2-.9z',check:'M5 12l5 5L20 7',lingua:'M4 5h16v10H9l-5 4zM8 10h8',cerebro:'M9 4a3 3 0 00-3 3 3 3 0 00-2 5 3 3 0 002 5 3 3 0 006 1V6a2 2 0 00-3-2zM15 4a3 3 0 013 3 3 3 0 012 5 3 3 0 01-2 5 3 3 0 01-6 1',raio:'M13 3L5 14h6l-1 7 8-11h-6z',cadeado:'M6 11h12v10H6zM8 11V8a4 4 0 018 0v3'};
const ic=n=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;
const vazio=()=>({v:1,sess:[],jogos:[],roteiros:[],apres:[],testes:[],diario:[],minhas:[],palavras:[],fav:{},feitas:{},del:{},cfg:{t:0,tema:'auto',min:130,max:170,vicios:'né, tipo, aí, então, assim, tá, mano, meio que'}});
const arrumar=o=>{const d=vazio();return Object.assign(d,o,{cfg:Object.assign(d.cfg,o&&o.cfg)})};
let S=vazio(), chave=null, sal=null, senha=null, fila=Promise.resolve(), travado=false, visto=Date.now();

/* ---------- senha: os dados ficam cifrados no aparelho (AES-GCM, chave vinda da senha) ---------- */
const b64=u=>{let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode(...u.subarray(i,i+0x8000));return btoa(s)};
const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const guardado=()=>{try{return JSON.parse(localStorage.getItem(KEY))}catch(e){return null}};
const temSenha=()=>!!(guardado()||{}).enc;
async function fazerChave(p,s){const base=await crypto.subtle.importKey('raw',new TextEncoder().encode(p),'PBKDF2',false,['deriveKey']);
return crypto.subtle.deriveKey({name:'PBKDF2',salt:s,iterations:310000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
function gravarLocal(){const falha=()=>toast('Não consegui salvar neste navegador. Não use aba anônima.');
 if(travado)return fila;
 if(!chave){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){falha()}return fila}
 const k=chave,s=sal,t=new TextEncoder().encode(JSON.stringify(S));
 fila=fila.then(async()=>{const iv=crypto.getRandomValues(new Uint8Array(12)),data=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},k,t));localStorage.setItem(KEY,JSON.stringify({enc:1,salt:b64(s),iv:b64(iv),data:b64(data)}))}).catch(falha);return fila}
const salvar=()=>{gravarLocal();window.aoSalvar?.()};
async function definirSenha(p){sal=crypto.getRandomValues(new Uint8Array(16));chave=await fazerChave(p,sal);senha=p;await gravarLocal()}
async function abrirCom(p){const o=guardado(),s=unb64(o.salt),k=await fazerChave(p,s),t=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(o.iv)},k,unb64(o.data));S=arrumar(JSON.parse(new TextDecoder().decode(t)));chave=k;sal=s;senha=p}
/* digital: a senha fica cifrada com uma chave que só a digital libera (WebAuthn PRF) */
const BIO=KEY+'_digital';
const bio=()=>{try{return JSON.parse(localStorage.getItem(BIO))}catch(e){return null}};
async function prf(id,s){const r=await navigator.credentials.get({publicKey:{challenge:crypto.getRandomValues(new Uint8Array(32)),rpId:location.hostname,allowCredentials:[{type:'public-key',id}],userVerification:'required',extensions:{prf:{eval:{first:s}}}}});
 const out=r.getClientExtensionResults().prf?.results?.first;if(!out)throw new Error('sem prf');return crypto.subtle.importKey('raw',out,'AES-GCM',false,['encrypt','decrypt'])}
async function criarDigital(p){const s=crypto.getRandomValues(new Uint8Array(32));
 const c=await navigator.credentials.create({publicKey:{challenge:crypto.getRandomValues(new Uint8Array(32)),rp:{name:'Tribuna',id:location.hostname},user:{id:crypto.getRandomValues(new Uint8Array(16)),name:'Tribuna',displayName:'Tribuna'},pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],authenticatorSelection:{authenticatorAttachment:'platform',userVerification:'required',residentKey:'preferred'},extensions:{prf:{}}}});
 if(!c.getClientExtensionResults().prf?.enabled)throw new Error('sem prf');
 const id=new Uint8Array(c.rawId),k=await prf(id,s),iv=crypto.getRandomValues(new Uint8Array(12)),data=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},k,new TextEncoder().encode(p)));
 localStorage.setItem(BIO,JSON.stringify({id:b64(id),s:b64(s),iv:b64(iv),data:b64(data)}))}
async function senhaDaDigital(){const o=bio(),k=await prf(unb64(o.id),unb64(o.s));return new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(o.iv)},k,unb64(o.data)))}
function bloquear(){if(!temSenha()||travado)return;window.pararTudo?.();travado=true;S=vazio();chave=sal=senha=null;$('#tela').innerHTML='';$('#dlg').close();telaTrava()}
function telaTrava(){const t=$('#trava');t.hidden=false;t.innerHTML=`<form>${ic('cadeado')}<h1>Tribuna</h1><input id="s" type="password" aria-label="Senha" placeholder="Sua senha" autocomplete="current-password"><button class="b pri">Entrar</button>${bio()?'<button type="button" class="b" id="dg">Entrar com a digital</button>':''}<button type="button" class="b perigo" id="esq">Esqueci a senha</button><p id="m" class="er" role="alert"></p></form>`;
 const abrir=async p=>{try{await abrirCom(p);travado=false;visto=Date.now();t.hidden=true;desenhar();window.aoSalvar?.()}catch(e){$('#m').textContent='Senha incorreta.'}};
 $('form',t).onsubmit=e=>{e.preventDefault();abrir($('#s').value)};
 $('#dg')&&($('#dg').onclick=async()=>{try{await abrir(await senhaDaDigital())}catch(e){$('#m').textContent='Não deu certo com a digital. Use a senha.'}});
 $('#esq').onclick=()=>{if(confirm('Sem a senha não há como abrir. Apagar os dados deste aparelho? O que está na sua conta Google ou em backup não é apagado.')){localStorage.removeItem(KEY);localStorage.removeItem(BIO);location.reload()}}}
['pointerdown','keydown'].forEach(e=>addEventListener(e,()=>visto=Date.now()));
setInterval(()=>{if(window.gravando)visto=Date.now();else if(Date.now()-visto>6e5)bloquear()},15000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-visto>6e5)bloquear()});

/* ---------- utilidades de tela ---------- */
let tt;function toast(m){const e=$('#toast');e.textContent=m;e.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>e.classList.remove('on'),2600)}
function janela(html,pronto){const d=$('#dlg');d.innerHTML=`<form>${html}<div class="acoes"><button class="b pri">Salvar</button><button type="button" class="b" data-fecha>Cancelar</button></div></form>`;$('[data-fecha]',d).onclick=()=>d.close();$('form',d).onsubmit=async e=>{e.preventDefault();if(await pronto(new FormData(e.target))!==false)d.close()};d.showModal()}
function apagar(lista,id){S[lista]=S[lista].filter(x=>x.id!==id);S.del[id]=Date.now();salvar()}
const lk=(h,icone,t,s,dir='seta')=>`<a class="item" href="#${h}">${ic(icone)}<div><b>${esc(t)}</b>${s?`<small>${esc(s)}</small>`:''}</div>${ic(dir)}</a>`;
const ocasioes=()=>[...C.ocasioes,...S.minhas];
const diasSet=()=>new Set([...S.sess,...S.jogos].map(x=>x.d));
function sequencia(){const s=diasSet(),d=new Date();if(!s.has(dia(d)))d.setDate(d.getDate()-1);let n=0;while(s.has(dia(d))){n++;d.setDate(d.getDate()-1)}return n}
const doDia=()=>{const o=C.ocasioes;return o[Math.floor((Date.now()-new Date().getTimezoneOffset()*6e4)/864e5*1)%o.length]};

/* ---------- gráficos ---------- */
function barras(){const d=new Date(),v=[];for(let i=13;i>=0;i--){const x=new Date(d);x.setDate(d.getDate()-i);const k=dia(x);v.push([x.getDate(),S.sess.filter(s=>s.d===k).length+S.jogos.filter(s=>s.d===k).length])}
 const m=Math.max(3,...v.map(x=>x[1]));return `<svg class="graf" viewBox="0 0 336 110" role="img" aria-label="Treinos por dia nos últimos 14 dias">${v.map((x,i)=>{const h=x[1]/m*76;return `<rect x="${i*24+4}" y="${88-h}" width="16" height="${Math.max(h,2)}" rx="4" fill="var(${x[1]?'--pri':'--linha'})"/><text x="${i*24+12}" y="104" text-anchor="middle">${x[0]}</text>`}).join('')}</svg>`}
function linha(v,rotulo){if(v.length<2)return `<p class="mut peq">O gráfico de ${rotulo} aparece depois de 2 treinos com análise.</p>`;
 const min=Math.min(...v),max=Math.max(...v),f=max-min||1,p=v.map((x,i)=>[20+i*(300/(v.length-1)),80-(x-min)/f*60]);
 return `<svg class="graf" viewBox="0 0 340 100" role="img" aria-label="Evolução de ${rotulo}: de ${v[0]} a ${v.at(-1)}"><polyline fill="none" stroke="var(--pri)" stroke-width="2.500" points="${p.join(' ')}"/>${p.map(q=>`<circle cx="${q[0]}" cy="${q[1]}" r="3" fill="var(--pri)"/>`).join('')}<text x="20" y="96">mín. ${min} · máx. ${max} · último ${v.at(-1)}</text></svg>`}

/* ---------- telas ---------- */
const T={};
T.inicio=()=>{const o=doDia(),hoje=dia(),feitoHoje=diasSet().has(hoje),passos=[];
 if(!S.testes.length)passos.push(lk('teste','check','Fazer a autoavaliação','2 minutos para marcar o ponto de partida'));
 if(!S.sess.length)passos.push(lk('gravar','mic','Gravar sua primeira fala','1 minuto se apresentando'));
 else if(!feitoHoje)passos.push(lk('gravar','mic','Treinar hoje','Mantenha a sequência'));
 passos.push(lk('rotina','lingua','Rotina de dicção',C.minutosRotina+' minutos: aquecimento, sons e trava-línguas'),lk('improviso','raio','Improviso','Um tema sorteado e 1 minuto para falar'));
 return `<div class="card heroi"><p class="mut peq">Situação do dia · ${esc(o.categoria)}</p><h2 style="margin-top:0">${esc(o.titulo)}</h2><p class="mut">${esc(o.contexto)}</p><a class="b" href="#ocasiao/${o.id}">Praticar agora</a></div>
 <div class="grade"><div class="card"><span class="num">${sequencia()}</span><span class="mut peq">dias seguidos</span></div><div class="card"><span class="num">${S.sess.length+S.jogos.length}</span><span class="mut peq">treinos feitos</span></div><div class="card"><span class="num">${Object.keys(S.feitas).length}<small class="mut peq"> / ${ocasioes().length}</small></span><span class="mut peq">situações praticadas</span></div></div>
 <div class="card"><h3>Últimos 14 dias</h3>${barras()}</div><h2>Próximos passos</h2><div class="lista">${passos.join('')}</div>`};
T.treinar=()=>`<div class="lista duas">${[['gravar','mic','Gravar e analisar','Ritmo, pausas e vícios de linguagem'],['rotina','check','Rotina de dicção',C.minutosRotina+' minutos por dia'],['travas','lingua','Trava-línguas',C.travas.length+' em 3 níveis'],['palavras','lingua','Palavras difíceis',(C.palavras.length+S.palavras.length)+' com sílabas'],['exercicios','raio','Exercícios de articulação',C.exercicios.length+' exercícios'],['improviso','raio','Improviso',C.temas.length+' temas'],['memoria','cerebro','Jogos de memória',C.jogos.length+' treinos'],['ocasioes','pessoas','Simular uma situação',ocasioes().length+' situações']].map(x=>lk(...x)).join('')}</div>`;
let filtro={q:'',c:'Todas'};
T.ocasioes=()=>{const cats=['Todas','Favoritas',...new Set(ocasioes().map(o=>o.categoria))];
 return `<input id="busca" type="search" placeholder="Buscar: entrevista, velório, cobrança…" aria-label="Buscar situação" value="${esc(filtro.q)}"><div class="chips">${cats.map(c=>`<button class="chip" data-cat="${esc(c)}" aria-pressed="${filtro.c===c}">${esc(c)}</button>`).join('')}</div><p class="mut peq" id="qt"></p><div class="lista duas" id="res"></div><div class="acoes"><button class="b" data-a="nova">Criar minha situação</button></div>`};
const sem=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function filtrar(){const q=sem(filtro.q),r=ocasioes().filter(o=>(filtro.c==='Todas'||(filtro.c==='Favoritas'?S.fav[o.id]?.v:o.categoria===filtro.c))&&sem(o.titulo+' '+o.contexto).includes(q));
 $('#qt').textContent=r.length+' situações';$('#res').innerHTML=r.map(o=>lk('ocasiao/'+o.id,S.feitas[o.id]?'check':S.fav[o.id]?.v?'estrela':'pessoas',o.titulo,o.categoria+(S.feitas[o.id]?' · praticada':''))).join('')||'<p class="mut">Nada encontrado. Tente outra palavra ou crie a sua situação.</p>'}
const bloco=(t,a)=>a?.length?`<div class="card"><h3>${t}</h3><ul>${a.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`:'';
T.ocasiao=id=>{const o=ocasioes().find(x=>x.id===id);if(!o)return '<p>Situação não encontrada.</p>';
 return `<p class="mut peq">${esc(o.categoria)}</p><h2 style="margin-top:0">${esc(o.titulo)}</h2><p>${esc(o.contexto)}</p>${bloco('Como se portar',o.como_se_portar)}${bloco('O que dizer',o.o_que_dizer)}${bloco('Evite',o.evite)}${o.postura?`<div class="card"><h3>Postura e voz</h3><p>${esc(o.postura)}</p></div>`:''}<div class="card"><h3>Treino</h3><p>${esc(o.treino)}</p><div class="acoes"><a class="b pri" href="#gravar/o/${o.id}">${ic('mic')}Praticar em voz alta</a><a class="b" href="#camera/o/${o.id}">${ic('video')}Praticar filmando</a></div></div>
 <div class="acoes"><button class="b" data-a="fav" data-id="${o.id}">${ic('estrela')}${S.fav[o.id]?.v?'Tirar dos favoritos':'Favoritar'}</button><button class="b" data-a="feita" data-id="${o.id}">${ic('check')}${S.feitas[o.id]?'Desmarcar':'Já pratiquei'}</button>${S.minhas.some(x=>x.id===id)?`<button class="b" data-a="editar" data-id="${id}">Editar</button><button class="b perigo" data-a="excluir" data-l="minhas" data-id="${id}">Excluir</button>`:''}</div>`};
function formOcasiao(o={}){const c=(n,r,v,ta)=>`<label for="${n}">${r}</label>${ta?`<textarea id="${n}" name="${n}">${esc(v||'')}</textarea>`:`<input id="${n}" name="${n}" value="${esc(v||'')}" required>`}`;
 janela(`<h2 style="margin-top:0">${o.id?'Editar':'Nova'} situação</h2>${c('titulo','Título',o.titulo)}${c('contexto','O que acontece',o.contexto)}${c('dizer','O que dizer (uma frase por linha)',o.o_que_dizer?.join('\n'),1)}${c('portar','Como se portar (um por linha)',o.como_se_portar?.join('\n'),1)}`,f=>{const l=n=>f.get(n).split('\n').map(x=>x.trim()).filter(Boolean),n={id:o.id||'m'+uid(),t:Date.now(),categoria:'Minhas',titulo:f.get('titulo'),contexto:f.get('contexto'),o_que_dizer:l('dizer'),como_se_portar:l('portar'),evite:[],treino:'Fale em voz alta como se estivesse nessa situação.'};S.minhas=[...S.minhas.filter(x=>x.id!==n.id),n];salvar();desenhar();toast('Salvo')})}
/* biblioteca */
T.biblioteca=()=>`<div class="lista duas">${Object.entries(C.lib).map(([k,v])=>lk('lib/'+k,v.icone,v.nome,v.itens.length+' itens')).join('')}${lk('vocab','livro','Vocabulário',C.vocab.length+' palavras')}${lk('trocas','lingua','Troque isto por aquilo',C.trocas.length+' trocas')}${lk('fontes','livro','Referências',C.fontes.length+' fontes pesquisadas')}</div>`;
const R={para_que:'Para que serve',quando:'Quando usar',ideia:'A ideia',passos:'Passo a passo',como_usar:'Como usar',exemplo:'Exemplo',exercicio:'Exercício',erro_comum:'Erro comum',limite_etico:'Limite ético',evidencia:'Força da evidência'};
T.lib=k=>{const l=C.lib[k];return l?`<h2 style="margin-top:0">${l.nome}</h2>${l.aviso?`<p class="mut peq">${esc(l.aviso)}</p>`:''}<input type="search" data-filtra placeholder="Buscar" aria-label="Buscar">${l.itens.map(i=>`<details class="card filtravel"><summary>${esc(i.nome)}${i.categoria?` <span class="mut peq">${esc(i.categoria)}</span>`:''}</summary>${Object.entries(R).filter(([c])=>i[c]).map(([c,r])=>Array.isArray(i[c])?`<h3>${r}</h3><ol>${i[c].map(x=>`<li>${esc(x)}</li>`).join('')}</ol>`:`<h3>${r}</h3><p>${esc(i[c])}</p>`).join('')}</details>`).join('')}`:''};
T.vocab=()=>`<input type="search" data-filtra placeholder="Buscar palavra" aria-label="Buscar palavra">${C.vocab.map(v=>`<div class="card filtravel"><b>${esc(v.palavra)}</b>: ${esc(v.significado)}<p class="mut">${esc(v.frase)}</p></div>`).join('')}`;
T.trocas=()=>`<input type="search" data-filtra placeholder="Buscar" aria-label="Buscar">${C.trocas.map(v=>`<div class="card filtravel"><p class="mut">Em vez de: ${esc(v.em_vez_de)}</p><b>Diga: ${esc(v.diga)}</b></div>`).join('')}`;
T.fontes=()=>`<p class="mut peq">Os textos do app foram escritos com base em pesquisa e em conhecimento geral; nem todo item vem de uma fonte específica.</p><ul>${C.fontes.map(f=>`<li><a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.titulo)}</a></li>`).join('')}</ul>`;
/* progresso */
const ITENS=['Começo uma conversa sem travar','Falo em público sem o nervosismo me atrapalhar','Organizo a ideia antes de falar','Pronuncio com clareza as palavras difíceis','Evito “né”, “tipo” e “aí” em excesso','Escuto até o fim antes de responder','Olho nos olhos com naturalidade','Digo “não” com educação e firmeza','Lembro nomes e o que ia dizer','Explico um assunto difícil de forma simples'];
T.teste=()=>`<p class="mut">De 1 (quase nunca) a 5 (quase sempre). É uma autoavaliação do próprio app, não um teste clínico. Refaça a cada 30 dias.</p><form id="fteste">${ITENS.map((q,i)=>`<fieldset class="card" style="margin:0 0 12px"><legend class="peq"><b>${i+1}. ${q}</b></legend><div class="radios">${[1,2,3,4,5].map(n=>`<label><input type="radio" name="q${i}" value="${n}" required><span>${n}</span></label>`).join('')}</div></fieldset>`).join('')}<button class="b pri">Ver resultado</button></form>`;
T.progresso=()=>{const a=S.sess.filter(s=>s.ppm).sort((x,y)=>x.t-y.t).slice(-20),u=S.testes.slice().sort((x,y)=>x.t-y.t);
 return `<div class="card"><h3>Treinos por dia</h3>${barras()}</div><div class="card"><h3>Palavras por minuto</h3>${linha(a.map(s=>s.ppm),'ritmo')}<p class="mut peq">Meta ajustável: ${S.cfg.min} a ${S.cfg.max}.</p></div><div class="card"><h3>Vícios por minuto</h3>${linha(a.map(s=>s.vpm),'vícios')}</div>
 <div class="card"><h3>Autoavaliação</h3>${u.length?`<span class="num">${u.at(-1).n}<small class="mut peq"> / 50</small></span><p class="mut peq">Ponto mais fraco: ${esc(ITENS[u.at(-1).r.indexOf(Math.min(...u.at(-1).r))])}</p>${u.length>1?linha(u.map(x=>x.n),'autoavaliação'):''}`:'<p class="mut">Ainda não feita.</p>'}<a class="b" href="#teste">Fazer agora</a></div>
 <h2>Diário de comunicação</h2><p class="mut peq">Anote como foi uma conversa real.</p><button class="b" data-a="diario">Nova anotação</button><div class="lista" style="margin-top:12px">${S.diario.slice().sort((x,y)=>y.t-x.t).map(x=>`<div class="card"><p class="mut peq">${br(x.d)}</p><p>${esc(x.txt)}</p><button class="b" data-a="diario" data-id="${x.id}">Editar</button> <button class="b perigo" data-a="excluir" data-l="diario" data-id="${x.id}">Excluir</button></div>`).join('')||'<p class="mut">Sem anotações ainda.</p>'}</div>
 <h2>Histórico de falas</h2><div class="lista">${S.sess.slice().sort((x,y)=>y.t-x.t).slice(0,40).map(s=>`<div class="card"><b>${esc(s.alvo)}</b><p class="mut peq">${br(s.d)} · ${s.dur} s${s.ppm?` · ${s.ppm} ppm · ${s.vic} vícios`:''}${s.nota?` · nota ${s.nota}/5`:''}</p><button class="b perigo" data-a="excluir" data-l="sess" data-id="${s.id}">Excluir</button></div>`).join('')||'<p class="mut">Grave sua primeira fala em Treinar.</p>'}</div>`};
T.perfil=()=>`${window.caixaNuvem?.()||''}<div class="card"><h3>Senha e digital</h3><p class="mut peq">Com senha, os dados ficam cifrados neste aparelho. O app bloqueia ao fechar, atualizar ou após 10 minutos sem uso.</p><div class="acoes">${temSenha()?`<button class="b pri" data-a="trancar">Bloquear agora</button><button class="b" data-a="digital">${bio()?'Desativar digital':'Ativar digital'}</button><button class="b perigo" data-a="semsenha">Remover senha</button>`:'<button class="b pri" data-a="criarsenha">Criar senha</button>'}</div></div>
 <div class="card"><h3>Ajustes</h3><label for="tema">Aparência</label><select id="tema" data-cfg="tema">${[['auto','Automática'],['claro','Clara'],['escuro','Escura']].map(([v,r])=>`<option value="${v}"${S.cfg.tema===v?' selected':''}>${r}</option>`).join('')}</select><label for="mi">Ritmo mínimo (palavras por minuto)</label><input id="mi" type="number" data-cfg="min" value="${S.cfg.min}"><label for="ma">Ritmo máximo</label><input id="ma" type="number" data-cfg="max" value="${S.cfg.max}"><label for="vi">Meus vícios de linguagem (separados por vírgula)</label><textarea id="vi" data-cfg="vicios">${esc(S.cfg.vicios)}</textarea></div>
 <div class="card"><h3>Backup</h3><p class="mut peq">O arquivo exportado não é cifrado: guarde em lugar seguro.</p><div class="acoes"><button class="b" data-a="exportar">Exportar</button><label class="b" style="margin:0">Importar<input type="file" id="arq" accept=".json" hidden></label></div></div>
 <div class="lista">${lk('ajuda','livro','Ajuda','Como usar o app')}</div>`;
T.ajuda=()=>[['Por onde começar','Faça a autoavaliação, grave 1 minuto se apresentando e siga a rotina de dicção alguns dias por semana.'],['Gravar e analisar','Permita o microfone. No celular, escolha “Analisar texto” para ver ritmo e vícios, ou “Gravar áudio” para se ouvir e medir pausas. A análise de texto usa o reconhecimento de voz do Google e precisa de internet.'],['O que os números significam','São estimativas. O reconhecimento corrige palavras pelo contexto e costuma ignorar “éé” e “hum”: use o botão de marcar. O app não mede confiança, carisma nem pronúncia fina.'],['Instalar no celular','No Chrome, toque nos três pontos e depois em “Adicionar à tela inicial” ou “Instalar app”.'],['Gravar vídeos','Em Treinar, abra Gravar vídeos. Escolha um roteiro, ligue a câmera e avance os tópicos. Baixe o vídeo antes de sair da tela, porque o app não guarda.'],['Apresentar sem papel','Cadastre os tópicos com palavras-chave e ensaie do nível 1 ao 5, em dias diferentes.'],['Celular e PC','Entre com a mesma conta Google nos dois em Perfil. Sem internet, tudo fica no aparelho e sincroniza depois.'],['Língua presa e travas','O app treina, mas não diagnostica nem trata.'],].map(([t,p])=>`<div class="card"><h3>${t}</h3><p>${p}</p></div>`).join('')+bloco('Quando procurar um profissional',C.profissional);

const NAV=[['inicio','casa','Início'],['treinar','mic','Treinar'],['ocasioes','pessoas','Situações'],['biblioteca','livro','Biblioteca'],['progresso','graf','Progresso']];
const PAI={ocasiao:'ocasioes',lib:'biblioteca',vocab:'biblioteca',trocas:'biblioteca',fontes:'biblioteca',gravar:'treinar',rotina:'treinar',travas:'treinar',palavras:'treinar',exercicios:'treinar',improviso:'treinar',memoria:'treinar',jogo:'treinar',teste:'progresso',perfil:'',ajuda:''};
const TIT={inicio:'Tribuna',treinar:'Treinar',ocasioes:'Situações',ocasiao:'Situação',biblioteca:'Biblioteca',lib:'Biblioteca',vocab:'Vocabulário',trocas:'Troque isto',fontes:'Referências',progresso:'Progresso',perfil:'Perfil',ajuda:'Ajuda',teste:'Autoavaliação',gravar:'Gravar e analisar',rotina:'Rotina de dicção',travas:'Trava-línguas',palavras:'Palavras difíceis',exercicios:'Exercícios',improviso:'Improviso',memoria:'Memória',jogo:'Memória'};
function desenhar(){if(travado)return;window.pararTudo?.();let[r,...a]=(location.hash.slice(1)||'inicio').split('/');if(!T[r])r='inicio';
 if(S.cfg.tema==='auto')delete document.documentElement.dataset.tema;else document.documentElement.dataset.tema=S.cfg.tema;
 const sub=r in PAI;
 $('#topo').innerHTML=`${sub?`<button class="ib" aria-label="Voltar" data-a="voltar">${ic('volta')}</button>`:''}<h1>${TIT[r]}</h1><a class="ib" href="#perfil" aria-label="Perfil, backup e ajuda">${ic('eu')}</a>`;
 $('#nav').innerHTML=NAV.map(([h,i,n])=>`<a href="#${h}"${(PAI[r]??r)===h?' aria-current="page"':''}><span>${ic(i)}</span>${n}</a>`).join('');
 const m=$('#tela');m.innerHTML=T[r](...a);m.style.animation='none';m.offsetHeight;m.style.animation='';
 if(r==='ocasioes')filtrar();window.ligar?.(r,a)}
document.addEventListener('input',e=>{const t=e.target;if(t.id==='busca'){filtro.q=t.value;filtrar()}else if(t.matches('[data-filtra]'))$$('.filtravel').forEach(x=>x.hidden=!sem(x.textContent).includes(sem(t.value)))});
document.addEventListener('change',e=>{const t=e.target;if(t.dataset.cfg){const k=t.dataset.cfg;S.cfg[k]=k==='min'||k==='max'?+t.value||S.cfg[k]:t.value;S.cfg.t=Date.now();salvar();if(k==='tema')desenhar();toast('Salvo')}
 else if(t.id==='arq'&&t.files[0]){t.files[0].text().then(x=>{const o=JSON.parse(x);if(o.app!=='tribuna')throw 0;const agora=Date.now(),d=arrumar(o.dados);for(const l of ['sess','jogos','testes','diario','minhas','palavras','roteiros','apres'])for(const i of d[l]){delete d.del[i.id];delete S.del[i.id]}S=window.juntar(S,d);salvar();desenhar();toast('Backup importado')}).catch(()=>toast('Este arquivo não é um backup da Tribuna.'))}});
document.addEventListener('submit',e=>{if(e.target.id!=='fteste')return;e.preventDefault();const r=ITENS.map((_,i)=>+new FormData(e.target).get('q'+i));S.testes.push({id:uid(),t:Date.now(),d:dia(),r,n:r.reduce((a,b)=>a+b)});salvar();location.hash='progresso';toast('Resultado salvo')});
document.addEventListener('click',async e=>{const c=e.target.closest('[data-cat]');if(c){filtro.c=c.dataset.cat;$$('[data-cat]').forEach(x=>x.setAttribute('aria-pressed',x===c));return filtrar()}
 const b=e.target.closest('[data-a]');if(!b)return;const{a,id,l}=b.dataset;
 if(a==='voltar')history.length>1?history.back():location.hash='inicio';
 else if(a==='nova')formOcasiao();else if(a==='editar')formOcasiao(S.minhas.find(x=>x.id===id));
 else if(a==='fav'){S.fav[id]={v:S.fav[id]?.v?0:1,t:Date.now()};salvar();desenhar()}
 else if(a==='feita'){if(S.feitas[id]){delete S.feitas[id];S.del['f:'+id]=Date.now()}else{S.feitas[id]=Date.now();delete S.del['f:'+id]}salvar();desenhar()}
 else if(a==='excluir'){if(confirm('Excluir este registro?')){apagar(l,id);if(l==='minhas')location.hash='ocasioes';else if(l==='roteiros')location.hash='roteiros';else if(l==='apres')location.hash='apresentacoes';else desenhar();toast('Excluído')}}
 else if(a==='diario'){const x=S.diario.find(y=>y.id===id);janela(`<h2 style="margin-top:0">Anotação</h2><label for="tx">Como foi?</label><textarea id="tx" name="tx" required>${esc(x?.txt||'')}</textarea>`,f=>{const n={id:x?.id||uid(),d:x?.d||dia(),t:Date.now(),txt:f.get('tx')};S.diario=[...S.diario.filter(y=>y.id!==n.id),n];salvar();desenhar()})}
 else if(a==='criarsenha')janela('<h2 style="margin-top:0">Criar senha</h2><p class="mut peq">Sem ela não há como abrir os dados deste aparelho.</p><label for="p1">Senha (mínimo 6)</label><input id="p1" name="a" type="password" minlength="6" required autocomplete="new-password"><label for="p2">Repita</label><input id="p2" name="b" type="password" required autocomplete="new-password">',async f=>{if(f.get('a')!==f.get('b')){toast('As senhas não são iguais');return false}await definirSenha(f.get('a'));desenhar();toast('Senha criada')});
 else if(a==='trancar')bloquear();
 else if(a==='digital'){if(bio()){localStorage.removeItem(BIO);desenhar()}else try{await criarDigital(senha);desenhar();toast('Digital ativada')}catch(x){toast('Este navegador ou aparelho não permitiu a digital. A senha continua valendo.')}}
 else if(a==='semsenha'){if(confirm('Remover a senha deste aparelho?')){await fila;chave=sal=senha=null;localStorage.removeItem(BIO);gravarLocal();desenhar()}}
 else if(a==='exportar'){const u=URL.createObjectURL(new Blob([JSON.stringify({app:'tribuna',em:new Date().toISOString(),dados:S})],{type:'application/json'})),x=document.createElement('a');x.href=u;x.download=`tribuna-backup-${dia()}.json`;x.click();setTimeout(()=>URL.revokeObjectURL(u),5000)}});
addEventListener('hashchange',()=>{desenhar();scrollTo(0,0)});
