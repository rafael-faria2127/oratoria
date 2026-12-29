/* Entonação: analisa no próprio aparelho a melodia, o volume, as pausas e o final das frases */
'use strict';
const ENT={
 medir(x,sr){const passoR=Math.max(1,Math.floor(sr/8000)),y=new Float32Array(Math.floor(x.length/passoR));for(let i=0;i<y.length;i++){let s=0;for(let k=0;k<passoR;k++)s+=x[i*passoR+k];y[i]=s/passoR}
  const r=sr/passoR,jan=Math.round(r*.04),salto=Math.round(r*.02),minL=Math.floor(r/400),maxL=Math.ceil(r/70),F=[];
  for(let i=0;i+jan+maxL<y.length;i+=salto){let e=0;for(let k=0;k<jan;k++)e+=y[i+k]*y[i+k];F.push({i,rms:Math.sqrt(e/jan),f:0})}
  if(F.length<25)return null;const o=F.map(q=>q.rms).sort((a,b)=>a-b),lim=Math.max(o[Math.floor(o.length*.95)]*.12,.006),c=new Float32Array(maxL+1);
  for(const q of F){if(q.rms<=lim)continue;let melhor=0;for(let L=minL;L<=maxL;L++){let s=0,a=0,b=0;for(let k=0;k<jan;k++){const u=y[q.i+k],v=y[q.i+k+L];s+=u*v;a+=u*u;b+=v*v}c[L]=s/Math.sqrt(a*b||1);if(c[L]>melhor)melhor=c[L]}
   if(melhor<.6)continue;for(let L=minL+1;L<maxL;L++)if(c[L]>=melhor*.9&&c[L]>=c[L-1]&&c[L]>=c[L+1]){const d=c[L-1]-2*c[L]+c[L+1];q.f=r/(L+(d?.5*(c[L-1]-c[L+1])/d:0));break}}
  const comSom=F.filter(q=>q.f);if(comSom.length<20)return null;
  const hs=comSom.map(q=>q.f).sort((a,b)=>a-b),med=hs[hs.length>>1],st=f=>12*Math.log2(f/med);
  /* tira saltos de oitava */
  for(const q of comSom){const s=st(q.f);if(s>9)q.f/=2;else if(s<-9)q.f*=2}
  const S2=comSom.map(q=>st(q.f)).sort((a,b)=>a-b),pc=(a,p)=>a[Math.min(a.length-1,Math.floor(a.length*p))];
  const faixa=pc(S2,.9)-pc(S2,.1);
  const db=F.filter(q=>q.rms>lim).map(q=>20*Math.log10(q.rms)).sort((a,b)=>a-b),volume=pc(db,.9)-pc(db,.2);
  let ini=F.findIndex(q=>q.rms>lim),fim=F.length-1;while(fim>0&&F[fim].rms<=lim)fim--;
  const frases=[];let atual=[],silencio=0,pausas=0;
  for(let i=ini;i<=fim;i++){const q=F[i];if(q.rms<=lim){silencio++;if(silencio===18&&atual.length){frases.push(atual);atual=[];pausas++}}else{silencio=0;if(q.f)atual.push(st(q.f))}}
  if(atual.length)frases.push(atual);
  const m=a=>a.reduce((s,v)=>s+v,0)/a.length;let desce=0,sobe=0,reto=0;
  for(const fr of frases){if(fr.length<20)continue;const d=m(fr.slice(-10))-m(fr.slice(-35,-10));if(d<-1)desce++;else if(d>1)sobe++;else reto++}
  return {faixa,volume,pausas,desce,sobe,reto,dur:(fim-ini)*.02,curva:F.slice(ini,fim+1).map(q=>q.f&&q.rms>lim?st(q.f):null)}},
 dicas(m){const d=[];
  if(m.faixa<3)d.push(['al','Voz quase no mesmo tom. Escolha uma palavra importante em cada frase e suba a voz nela.']);
  else if(m.faixa<6)d.push(['','Há alguma variação de tom. Para prender mais, exagere um pouco nas perguntas e nas palavras principais.']);
  else d.push(['ok','Boa variação de tom: a fala não soa monótona.']);
  if(m.volume<6)d.push(['al','Volume muito parecido o tempo todo. Dê mais força à ideia principal.']);else d.push(['ok','O volume varia e ajuda a dar destaque.']);
  const n=m.desce+m.sobe+m.reto;
  if(n&&m.sobe>n/2)d.push(['al','A maioria das frases termina subindo, o que soa como dúvida. Em afirmações, desça a voz no final.']);
  else if(n&&m.desce>=n/2)d.push(['ok','Você desce a voz no fim das frases, o que passa segurança.']);
  else if(n)d.push(['','Os finais ficam retos. Marque o fim da ideia baixando um pouco a voz.']);
  if(m.dur>8&&!m.pausas)d.push(['al','Não houve pausa. Pare um instante entre uma ideia e outra.']);
  return d},
 grafico(c){const W=320,H=90,d=[];let aberto=false;c.forEach((v,i)=>{if(v===null){aberto=false;return}const x=(i/Math.max(1,c.length-1)*W).toFixed(1),y=(H/2-Math.max(-9,Math.min(9,v))*(H/2-4)/9).toFixed(1);d.push((aberto?'L':'M')+x+' '+y);aberto=true});
  return `<svg class="curva" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Desenho da melodia da sua voz"><path class="meio" d="M0 ${H/2}H${W}"/><path d="${d.join('')}"/></svg>`},
 async deUrl(url){const b=await(await fetch(url)).arrayBuffer(),ac=new AudioContext();try{const a=await ac.decodeAudioData(b);return this.medir(a.getChannelData(0),a.sampleRate)}finally{ac.close()}},
 cartao(m){if(!m)return '<p class="mut peq">Não deu para medir a entonação: fale por mais alguns segundos, perto do microfone e sem barulho.</p>';
  return `<h3>Sua entonação</h3>${this.grafico(m.curva)}<p class="mut peq">Linha alta é voz aguda, linha baixa é voz grave.</p><div class="grade"><div><span class="num">${Math.round(m.faixa)}</span><span class="mut peq">variação de tom (semitons)</span></div><div><span class="num">${m.pausas}</span><span class="mut peq">pausas</span></div><div><span class="num">${m.desce}/${m.desce+m.sobe+m.reto}</span><span class="mut peq">frases que terminam descendo</span></div></div>${this.dicas(m).map(([c,t])=>`<p class="${c}">${t}</p>`).join('')}<p class="mut peq">Estimativa feita no seu aparelho. Mede a melodia e o volume, não a emoção.</p>`}};
/* toda gravação própria que aparecer na tela ganha a análise */
function analisarTela(){for(const el of document.querySelectorAll('#tela audio[src^="blob:"],#tela video[controls][src^="blob:"]')){
 if(el.dataset.ent===el.src)continue;el.dataset.ent=el.src;el._ent?.remove();const url=el.src,d=el._ent=document.createElement('div');d.className='entonacao';d.innerHTML='<p class="mut peq">Analisando sua entonação…</p>';el.after(d);
 ENT.deUrl(url).then(m=>d.innerHTML=ENT.cartao(m)).catch(()=>d.innerHTML='<p class="mut peq">Este navegador não conseguiu analisar esta gravação.</p>')}}
new MutationObserver(analisarTela).observe(document.getElementById('tela'),{subtree:true,childList:true,attributes:true,attributeFilter:['src']});
