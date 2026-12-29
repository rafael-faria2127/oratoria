/* Gravação, análise, dicção, improviso e jogos */
'use strict';
let timers=[], rec=null, mr=null, fluxo=null, actx=null, raf=0, ultimoAudio=null;
const depois=(ms,f)=>timers.push(setTimeout(f,ms)), cada=(ms,f)=>timers.push(setInterval(f,ms));
function soltarMic(){cancelAnimationFrame(raf);fluxo?.getTracks().forEach(t=>t.stop());fluxo=null;actx?.close().catch(()=>{});actx=null}
window.pararTudo=()=>{timers.forEach(t=>{clearTimeout(t);clearInterval(t)});timers=[];window.gravando=false;
 if(rec){rec.onend=rec.onresult=rec.onerror=null;try{rec.abort()}catch(e){}rec=null}
 if(mr){mr.onstop=null;try{mr.stop()}catch(e){}mr=null}soltarMic()};
const SR=window.SpeechRecognition||window.webkitSpeechRecognition, android=/Android/i.test(navigator.userAgent);
const limpa=s=>sem(String(s)).replace(/[^a-z0-9 ]+/g,' ').replace(/\s+/g,' ').trim();
/* quantas palavras do alvo apareceram, na ordem (maior subsequência comum) */
function acerto(alvo,dito){const a=limpa(alvo).split(' '),b=limpa(dito).split(' '),m=Array(b.length+1).fill(0);for(const x of a){let diag=0;for(let j=1;j<=b.length;j++){const t=m[j];m[j]=x===b[j-1]?diag+1:Math.max(m[j],m[j-1]);diag=t}}return Math.round(m[b.length]/a.length*100)}
/* os vícios são comparados com acento: “tá” é diferente de “ta” */
function contarVicios(txt){const t=' '+txt.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'  ')+' ',r={};for(const v of S.cfg.vicios.split(',').map(x=>x.trim().toLowerCase()).filter(Boolean)){const n=t.split(' '+v.replace(/\s+/g,'  ')+' ').length-1;if(n)r[v]=n}return r}
const alvoDe=(t,i)=>{if(t==='o'){const o=ocasioes().find(x=>x.id===i);return o&&{nome:o.titulo,texto:o.treino,ocasiao:o.id}}
 if(t==='t'){const x=C.travas[+i];return x&&{nome:'Trava-língua',texto:x.texto,ler:1}}
 if(t==='p'){const x=[...C.palavras,...S.palavras][+i];return x&&{nome:x.palavra,texto:x.frase||x.palavra,ler:1}}
 if(t==='f'){const x=C.frases[+i];return x&&{nome:'Frase de treino',texto:x,ler:1}}
 if(t==='i'){const x=C.temas[+i];return x&&{nome:'Improviso',texto:x}}
 return{nome:'Fala livre',texto:'Apresente-se em 1 minuto: quem você é, o que faz e o que quer.'}};
T.gravar=(t,i)=>{const a=alvoDe(t,i)||alvoDe();return `<div class="card"><p class="mut peq">${esc(a.nome)}</p><p class="${a.ler?'frase':''}">${esc(a.texto)}</p></div>
 <label for="modo">Como treinar</label><select id="modo">${SR?'<option value="texto">Analisar texto (ritmo e vícios)</option>':''}<option value="audio">Gravar áudio (ouvir e medir pausas)</option>${SR&&!android?'<option value="ambos">Os dois</option>':''}<option value="tempo">Só cronômetro, sem microfone</option></select>
 <p class="mut peq">${SR?'“Analisar texto” envia o áudio ao reconhecimento de voz do navegador (no Chrome, do Google) e precisa de internet.':'Este navegador não transcreve a fala. No Chrome a análise de texto aparece.'}</p>
 <div class="relogio" id="rel">0:00</div><div class="nivel" aria-hidden="true"><i id="nv"></i></div>
 <div class="acoes" style="justify-content:center"><button class="b pri" id="ini">${ic('mic')}Começar</button><button class="b" id="fim" hidden>Parar e analisar</button><button class="b" id="eh" hidden>Marcar “éé/hum”</button></div>
 <p id="parcial" class="mut" aria-live="polite"></p><div id="res"></div>`};
async function iniciar(alvo){const modo=$('#modo').value;let texto='',eh=0,niveis=[],falhou='';ultimoAudio=null;$('#res').innerHTML='';$('#parcial').textContent='';$('#ini').disabled=true;
 if(modo==='audio'||modo==='ambos'){const rota=location.hash;try{fluxo=await navigator.mediaDevices.getUserMedia({audio:{autoGainControl:false}})}catch(e){$('#ini')&&($('#ini').disabled=false);return toast('Não consegui usar o microfone. Libere a permissão no navegador.')}
  if(location.hash!==rota||travado){soltarMic();return}
  const partes=[];mr=new MediaRecorder(fluxo);mr.ondataavailable=e=>e.data.size&&partes.push(e.data);mr.partes=partes;mr.start(500);
  actx=new AudioContext();const an=actx.createAnalyser();an.fftSize=1024;actx.createMediaStreamSource(fluxo).connect(an);const buf=new Float32Array(1024);let ult=0;
  const medir=ts=>{an.getFloatTimeDomainData(buf);const r=Math.sqrt(buf.reduce((s,v)=>s+v*v,0)/1024);if(ts-ult>=100){niveis.push(r);ult=ts;$('#nv').style.width=Math.min(100,r*600)+'%'}raf=requestAnimationFrame(medir)};raf=requestAnimationFrame(medir)}
 if(modo==='texto'||modo==='ambos'){const ligaRec=()=>{rec=new SR();rec.lang='pt-BR';rec.interimResults=true;rec.continuous=!android;
   rec.onresult=e=>{let p='';for(let k=e.resultIndex;k<e.results.length;k++){const r=e.results[k];if(r.isFinal)texto+=' '+r[0].transcript;else p+=r[0].transcript}$('#parcial').textContent=(texto+' '+p).trim()};
   rec.onerror=e=>{if(!['no-speech','aborted'].includes(e.error)){falhou=e.error;toast(e.error==='network'?'Sem internet para analisar o texto.':'O reconhecimento de voz falhou ('+e.error+').')}};
   rec.onend=()=>{if(window.gravando&&!falhou)depois(150,ligaRec)};try{rec.start()}catch(e){}};window.gravando=true;ligaRec()}
 window.gravando=true;const t0=Date.now(),seg=()=>(Date.now()-t0)/1000;
 cada(250,()=>{const s=Math.floor(seg());$('#rel').textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0')});
 $('#ini').hidden=true;$('#fim').hidden=false;$('#eh').hidden=false;$('#modo').disabled=true;
 $('#eh').onclick=()=>{eh++;toast('Marcado: '+eh)};
 $('#fim').onclick=async()=>{const dur=Math.max(1,Math.round(seg()));$('#fim').hidden=true;$('#eh').hidden=true;window.gravando=false;
  if(rec){await new Promise(ok=>{const r=rec;r.onend=ok;setTimeout(ok,1500);r.stop()});rec=null}
  if(mr){const m=mr;await new Promise(ok=>{m.onstop=ok;m.stop()});ultimoAudio=new Blob(m.partes,{type:m.mimeType});mr=null}
  soltarMic();timers.forEach(clearInterval);if(!$('#res'))return;resultado(alvo,dur,texto.trim(),eh,niveis,modo);$('#ini').hidden=false;$('#ini').disabled=false;$('#modo').disabled=false}}
/* pausa = 0,5 s ou mais abaixo de um limite relativo ao seu próprio volume */
function pausas(n){if(n.length<20)return null;const o=[...n].sort((a,b)=>a-b),lim=Math.max(o[Math.floor(n.length*.95)]*.12,.008);let i=n.findIndex(x=>x>lim),f=n.length-1;while(f>0&&n[f]<=lim)f--;if(i<0)return null;let q=0,longas=0,t=0;for(;i<=f;i++){if(n[i]<=lim)t++;else{if(t>=5){q++;if(t>=20)longas++}t=0}}return{q,longas}}
function resultado(alvo,dur,texto,eh,niveis,modo){const np=texto?texto.split(/\s+/).length:0,v=contarVicios(texto),vic=Object.values(v).reduce((a,b)=>a+b,0)+eh,ppm=np&&dur>=5&&!alvo.ler?Math.round(np/dur*60):0,pz=pausas(niveis),dicas=[];
 if(ppm>S.cfg.max)dicas.push('Ritmo acima da meta: faça uma pausa ao fim de cada ideia.');else if(ppm&&ppm<S.cfg.min)dicas.push('Ritmo abaixo da meta: ensaie a abertura para ganhar fluência.');
 const top=Object.entries(v).sort((a,b)=>b[1]-a[1])[0];if(top&&top[1]>1)dicas.push(`“${top[0]}” apareceu ${top[1]} vezes. Troque por silêncio.`);
 if(pz&&!pz.q&&dur>20)dicas.push('Quase não houve pausas. Respire entre as frases.');
 const ac=alvo.ler&&texto?acerto(alvo.texto,texto):null;if(ac!==null&&ac<80)dicas.push('Volte devagar, separando as sílabas, e só depois acelere.');
 const card=(n,r)=>`<div class="card"><span class="num">${n}</span><span class="mut peq">${r}</span></div>`;
 $('#res').innerHTML=`<h2>Resultado (estimativa)</h2>${modo==='texto'&&!texto?'<p class="al">Nada foi reconhecido. Confira o microfone e a internet.</p>':''}<div class="grade">${card(dur+' s','duração')}${ppm?card(ppm,'palavras por minuto'):''}${texto||eh?card(vic,'vícios'):''}${pz?card(pz.q,`pausas (${pz.longas} longas)`):''}${ac!==null?card(ac+'%','do texto reconhecido'):''}</div>
 ${dicas.length?`<div class="card">${dicas.slice(0,2).map(d=>`<p>${esc(d)}</p>`).join('')}</div>`:''}${texto?`<details class="card"><summary>Ver o que foi reconhecido</summary><p>${esc(texto)}</p></details>`:''}
 ${ultimoAudio?`<div class="card"><h3>Ouça sua fala</h3><audio controls style="width:100%"></audio><p class="mut peq">O áudio não é salvo. Baixe se quiser guardar.</p><a class="b" id="baixa">Baixar áudio</a></div>`:''}
 <div class="card"><h3>Como você se saiu?</h3><div class="radios">${[1,2,3,4,5].map(n=>`<label><input type="radio" name="nota" value="${n}"><span>${n}</span></label>`).join('')}</div><div class="acoes"><button class="b pri" id="guarda">Salvar treino</button></div></div>`;
 if(ultimoAudio){const u=URL.createObjectURL(ultimoAudio);$('#res audio').src=u;$('#baixa').href=u;$('#baixa').download='fala-'+dia()+(ultimoAudio.type.includes('mp4')?'.m4a':'.webm')}
 $('#guarda').onclick=e=>{S.sess.push({id:uid(),t:Date.now(),d:dia(),alvo:alvo.nome,dur,ppm,vic,vpm:Math.round(vic/dur*600)/10,nota:+($('[name=nota]:checked')?.value||0)});S.sess=S.sess.slice(-600);if(alvo.ocasiao){S.feitas[alvo.ocasiao]=Date.now();delete S.del['f:'+alvo.ocasiao]}salvar();e.target.disabled=true;toast('Treino salvo')};
 $('#res').scrollIntoView({behavior:'smooth'})}
/* ---------- dicção ---------- */
const passos=a=>`<ol>${a.map(x=>`<li>${esc(x)}</li>`).join('')}</ol>`;
T.rotina=()=>`<p class="mut">Siga na ordem. Toque em cada etapa para ver como fazer.</p>${C.rotina.map((r,i)=>`<details class="card"><summary>${i+1}. ${esc(r.etapa)} · ${r.minutos} min</summary>${r.exercicios.map(n=>{const e=C.exercicios.find(x=>x.nome===n);return `<h3>${esc(n)}</h3>${e?passos(e.passos):''}`}).join('')}</details>`).join('')}<div class="card"><h3>Método para sons difíceis</h3><ul>${C.metodo.map(x=>`<li>${esc(x.replace(/^\d+\.\s*/,''))}</li>`).join('')}</ul></div><div class="acoes"><button class="b pri" id="conclui">Concluí a rotina hoje</button></div>`;
T.exercicios=()=>`${C.exercicios.map(e=>`<details class="card"><summary>${esc(e.nome)} <span class="mut peq">${esc(e.som)} · ${e.minutos} min</span></summary>${passos(e.passos)}</details>`).join('')}<h2>Frases para treinar</h2><div class="lista">${C.frases.map((f,i)=>lk('gravar/f/'+i,'mic',f,'')).join('')}</div>`;
T.travas=(n='1')=>`<div class="chips">${[1,2,3].map(x=>`<a class="chip" style="display:grid;place-items:center;text-decoration:none" aria-pressed="${+n===x}" href="#travas/${x}">${['Fácil','Médio','Difícil'][x-1]}</a>`).join('')}</div><div class="lista">${C.travas.map((t,i)=>t.nivel===+n?lk('gravar/t/'+i,'mic',t.texto,t.som):'').join('')}</div>`;
T.palavras=()=>`<input type="search" data-filtra placeholder="Buscar palavra ou som (pr, lh…)" aria-label="Buscar palavra"><div class="acoes"><button class="b" id="addp">Adicionar palavra que me trava</button></div><div class="lista duas">${[...C.palavras,...S.palavras].map((p,i)=>`<div class="filtravel">${lk('gravar/p/'+i,'mic',p.palavra,[p.silabas,p.som].filter(Boolean).join(' · '))}${p.id?`<button class="b perigo" data-a="excluir" data-l="palavras" data-id="${p.id}">Excluir ${esc(p.palavra)}</button>`:''}</div>`).reverse().join('')}</div>`;
/* ---------- improviso ---------- */
T.improviso=()=>{const i=Math.floor(Math.random()*C.temas.length),e=sorteia(C.lib.ideias.itens);return `<div class="card"><p class="mut peq">Seu tema</p><p class="frase">${esc(C.temas[i])}</p></div><div class="card"><h3>Use a estrutura ${esc(e.nome)}</h3>${passos(e.passos)}</div><div class="relogio" id="rel">0:30</div><p class="mut" style="text-align:center">30 segundos para pensar</p><div class="acoes" style="justify-content:center"><a class="b pri" href="#gravar/i/${i}">${ic('mic')}Falar agora</a><button class="b" id="pensar">Contar 30 s</button><button class="b" id="outro">Outro tema</button></div>`};
/* ---------- memória ---------- */
T.memoria=()=>`<p class="mut peq">${esc(C.avisoMemoria)}</p><div class="lista">${C.jogos.map((j,i)=>lk('jogo/'+i,'cerebro',j.nome,j.regras)).join('')}</div>`;
T.jogo=i=>{const j=C.jogos[+i];return j?`<div class="card"><h3>${esc(j.nome)}</h3><p class="mut">${esc(j.regras)}</p></div><div id="arena"><button class="b pri" id="joga">Começar</button></div>`:''};
function fimJogo(j,pts,max,extra=''){S.jogos.push({id:uid(),t:Date.now(),d:dia(),nome:j.nome,pts,max});S.jogos=S.jogos.slice(-600);salvar();$('#arena').innerHTML=`<div class="card"><span class="num">${pts} / ${max}</span><p>${extra}</p><button class="b pri" id="joga">Jogar de novo</button></div>`;$('#joga').onclick=()=>jogar(j)}
function mostrar(html,seg,depoisF){const A=$('#arena');let s=seg;A.innerHTML=`<div class="card">${html}<div class="relogio" id="cd">${s}</div><button class="b" id="pula">Já decorei</button></div>`;let fez=false;const vai=()=>{if(fez)return;fez=true;clearInterval(k);depoisF()},k=setInterval(()=>{s--;$('#cd')&&($('#cd').textContent=s);if(s<=0)vai()},1000);timers.push(k);$('#pula').onclick=vai}
function perguntar(campos,corrigir){$('#arena').innerHTML=`<form class="card">${campos}<div class="acoes"><button class="b pri">Conferir</button></div></form>`;$('#arena form').onsubmit=e=>{e.preventDefault();corrigir(new FormData(e.target))}}
const entrada=(n,r)=>`<label for="${n}">${r}</label><input id="${n}" name="${n}" autocomplete="off">`;
const marcas=a=>`<div class="checks">${a.map((x,i)=>`<label><input type="checkbox" name="c${i}">${esc(x)}</label>`).join('')}</div>`;
const lembrados=(f,itens,texto)=>{const t=' '+limpa(texto)+' ';return itens.filter(x=>t.includes(' '+limpa(x)+' ')).length};
function jogar(j){const n=j.nome,d=j.dados,A=$('#arena');
 if(n.startsWith('Palácio')){const x=sorteia(d);mostrar(`<ol>${x.lugares.map((l,i)=>`<li>${esc(l)}: <b>${esc(x.itens[i])}</b></li>`).join('')}</ol>`,30,()=>perguntar(x.lugares.map((l,i)=>entrada('r'+i,l)).join(''),f=>fimJogo(j,x.itens.filter((v,i)=>limpa(f.get('r'+i))===limpa(v)).length,x.itens.length,'Era: '+esc(x.itens.join(', ')))))}
 else if(n.startsWith('Span')){let nv=0;const rodada=()=>{const p=d[nv].split(',');let k=0;const passo=()=>{if(k<p.length){A.innerHTML=`<div class="card"><p class="frase">${esc(p[k++])}</p></div>`;depois(1100,passo)}else perguntar(entrada('r','Digite as palavras na ordem'),f=>{if(limpa(f.get('r'))===limpa(p.join(' '))&&nv<d.length-1){nv++;toast('Certo! Subindo de nível');rodada()}else{const ok=limpa(f.get('r'))===limpa(p.join(' '));fimJogo(j,ok?nv+1:nv,d.length,'Era: '+esc(p.join(', ')))}})};passo()};rodada()}
 else if(n.startsWith('Agrupe')){const x=sorteia(d),todos=Object.values(x.grupos).flat();mostrar(Object.entries(x.grupos).map(([g,v])=>`<h3>${esc(g)}</h3><p>${esc(v.join(', '))}</p>`).join(''),30,()=>perguntar('<label for="r">Escreva tudo o que lembrar</label><textarea id="r" name="r"></textarea>',f=>fimJogo(j,lembrados(f,todos,f.get('r')),todos.length,'Era: '+esc(todos.join(', ')))))}
 else if(n.startsWith('Nomes')){const x=[...d].sort(()=>Math.random()-.5).slice(0,4);mostrar(x.map(p=>`<p><b>${esc(p.nome)}</b>: ${esc(p.profissao)}, ${esc(p.detalhe)}</p>`).join(''),32,()=>mostrar('<p>Espere um pouco antes de responder.</p>',10,()=>perguntar(x.map((p,i)=>entrada('r'+i,`Quem é ${p.profissao} e ${p.detalhe}?`)).join(''),f=>fimJogo(j,x.filter((p,i)=>limpa(f.get('r'+i))===limpa(p.nome)).length,x.length,'Eram: '+esc(x.map(p=>p.nome).join(', '))))))}
 else if(n.startsWith('Ouça')){const x=sorteia(d);mostrar(`<p>${esc(x.texto)}</p>`,45,()=>perguntar('<p>Reconte em voz alta. Depois marque o que você disse:</p>'+marcas(x.detalhes),f=>fimJogo(j,[...f.keys()].length,x.detalhes.length)))}
 else if(n.startsWith('Roteiro')){const x=sorteia(d);mostrar(`<h3>${esc(x.tema)}</h3><ol>${x.chaves.map(c=>`<li>${esc(c)}</li>`).join('')}</ol>`,30,()=>mostrar(`<p>Fale 1 minuto sobre <b>${esc(x.tema)}</b>, na ordem.</p>`,60,()=>perguntar('<p>Quais tópicos você lembrou?</p>'+marcas(x.chaves),f=>fimJogo(j,[...f.keys()].length,x.chaves.length))))}
 else if(n.startsWith('Branco')){const tema=sorteia(d.temas),quando=12+Math.floor(Math.random()*20);mostrar(`<p>Fale em voz alta sobre <b>${esc(tema)}</b>. A qualquer momento vem um “branco”.</p>`,quando,()=>mostrar(`<p class="al"><b>Branco!</b> Saída: ${esc(sorteia(d.saidas))}</p>`,20,()=>perguntar(marcas(['Retomei em até 5 segundos']),f=>fimJogo(j,[...f.keys()].length,1))))}
 else if(n.startsWith('Acrônimo')){const x=sorteia(d);mostrar(`<h3>${esc(x.sigla)}</h3><ol>${x.passos.map(c=>`<li>${esc(c)}</li>`).join('')}</ol>`,20,()=>mostrar(`<p>Responda em voz alta: <b>${esc(x.tema)}</b></p>`,60,()=>perguntar('<p>Quais passos você usou?</p>'+marcas(x.passos),f=>fimJogo(j,[...f.keys()].length,x.passos.length))))}
 else{const x=sorteia(d),inv=[...x].reverse();mostrar(`<p class="frase">${esc(x.join(', '))}</p>`,20,()=>perguntar(entrada('r','Digite de trás para frente'),f=>{const p=limpa(f.get('r')).split(' ');fimJogo(j,inv.filter((v,i)=>p[i]===limpa(v)).length,inv.length,'Era: '+esc(inv.join(', ')))}))}}
window.ligar=(r,a)=>{
 if(r==='gravar'){const al=alvoDe(...a)||alvoDe();$('#ini').onclick=()=>{if($('#modo').value==='audio'||$('#modo').value==='ambos'){}iniciar(al)}}
 if(r==='rotina')$('#conclui').onclick=e=>{S.jogos.push({id:uid(),t:Date.now(),d:dia(),nome:'Rotina de dicção',pts:1,max:1});salvar();e.target.disabled=true;toast('Rotina registrada')};
 if(r==='palavras')$('#addp').onclick=()=>janela('<h2 style="margin-top:0">Palavra que me trava</h2><label for="pa">Palavra</label><input id="pa" name="p" required><label for="si">Sílabas (opcional)</label><input id="si" name="s" placeholder="pa-ra-le-le-pí-pe-do"><label for="fr">Frase para treinar (opcional)</label><input id="fr" name="f">',f=>{S.palavras.push({id:uid(),t:Date.now(),palavra:f.get('p'),silabas:f.get('s'),frase:f.get('f')});salvar();desenhar()});
 if(r==='improviso'){$('#outro').onclick=desenhar;$('#pensar').onclick=e=>{e.target.disabled=true;let s=30;cada(1000,()=>{if(s>0)$('#rel').textContent='0:'+String(--s).padStart(2,'0')})}}
 if(r==='jogo')$('#joga').onclick=()=>jogar(C.jogos[+a[0]])};
