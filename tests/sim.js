// Miles de partidas con las reglas reales, comprobando reglas, secretos y equilibrio. Uso: node sim.js [partidas por mesa]
const {JSDOM}=require('jsdom'),fs=require('fs'),path=require('path'),assert=require('assert');
const html=fs.readFileSync(path.join(__dirname,'../docs/index.html'),'utf8');
const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://prueba.local/',beforeParse(w){w.__MQTT=[];w.__noesc=true;w.__fast=true;w.TextEncoder=require('util').TextEncoder;w.TextDecoder=require('util').TextDecoder;w.setInterval=()=>0;w.console.error=(...a)=>{throw new Error(a.join(' '));};}});
const w=dom.window,R=w.__R;let fallos=0;
const base={calma:1,revelar:1,fantasmas:1,ritmo:'normal',debate:180,baraja:'clasica',flechazo:0,sucesos:0,defensa:0};
const mesa=(n,ais)=>Array.from({length:n},(_,i)=>({name:'J'+i,pid:ais[i%ais.length]?null:'h'+i,ai:ais[i%ais.length],look:i,color:R.COLORS[i]}));
const pick=a=>a[Math.floor(Math.random()*a.length)],visto={};
function jugar(n,o,ais){o=Object.assign({},base,o);const G=R.newState(mesa(n,ais),o);R.setG(G);let pasos=0;const d=G.deck;
  assert.equal(G.players.length,n);Object.keys(d).forEach(k=>assert.equal(G.players.filter(p=>p.role===k).length,d[k]));
  while(G.phase==='play'){assert(++pasos<4000,'partida sin fin en '+G.ph);const vivos0=R.live(G).length;visto[G.ph]=(visto[G.ph]||0)+1;if(G.ev)visto[G.ev.k]=1;
    G.players.forEach((p,i)=>{if(p.ai)return;if(G.ph==='reparto'||(G.ph==='dia'||G.ph==='defensa')&&p.alive){if(G.ph==='dia'&&Math.random()<.5)R.doSay(G,i,pick(['acusa','confia','vidente','pregunta','niega','dice']),pick(R.live(G)));G.ready[i]=true;return;}
      const q=R.ask(G,i);if(!q||q.lock)return;assert(p.alive||G.ph==='caza');assert(!q.c.includes(i)||p.role==='curandera','puede elegirse a sí mismo');q.c.forEach(j=>assert(G.players[j].alive));
      if(G.ph==='voto'&&G.ev&&G.ev.k==='orden'){assert(!q.x);assert(!R.doSel(G,i,-1));}
      if(G.ph==='juicio')assert(i!==G.trial&&q.c.length===1&&q.c[0]===G.trial);
      if(R.isWolf(G,i)&&G.ph==='noche')q.c.forEach(j=>assert(!R.isWolf(G,j)));if(p.role==='curandera'&&G.ph==='noche'&&G.heal[i]!=null)assert(!q.c.includes(G.heal[i]));
      assert(!R.doSel(G,i,99));if(q.save&&q.save.can&&Math.random()<.5)R.doSave(G,i);const t=q.x&&(Math.random()<.2||!q.c.length)?-1:pick(q.c);assert(R.doSel(G,i,t));assert(R.doLock(G,i));});
    if(Math.random()<.2)secretos(G);
    if(G.phase==='play'&&!G.players.every(p=>p.ai)&&Math.random()<.02){R.pause(G);assert(!R.stepRules(G,()=>false,true));R.pause(G);}
    if(Math.random()<.05)G.end=Date.now()-1;/* se acaba el tiempo */
    R.stepRules(G,()=>false,true);assert(R.live(G).length<=vivos0);}
  const h=G.hist,noches=h.filter(x=>x.k==='noche');
  if(o.calma)assert.equal(noches[0].deaths.length,0);noches.forEach(x=>{if(x.ecl)assert(!x.deaths.some(q=>q.why==='lobos'));if(x.blood)visto.sangre2=1;if(x.n.bitten>=0)visto.mordisco=(visto.mordisco||0)+1;});
  assert(noches.filter(x=>x.n.saved).length<=1);assert(noches.filter(x=>x.n.poison>=0).length<=1);assert(noches.filter(x=>x.n.bitten>=0).length<=(d.alfa?1:0));
  noches.forEach(x=>{if(x.n.victim>=0&&x.n.victim===x.n.healed)assert(!x.deaths.some(q=>q.p===x.n.victim&&q.why==='lobos'));if(x.n.bitten>=0)assert(!x.deaths.some(q=>q.p===x.n.bitten&&q.why==='lobos'));});
  if(o.defensa)h.filter(x=>x.k==='voto').forEach(x=>assert.equal(x.deaths.length===0||x.votes.length<=2,true));
  h.filter(x=>x.k==='juicio').forEach(x=>{assert.equal(x.out>=0,x.si>x.no);assert(!x.votes.some(v=>v.v===x.acc));});
  const L=R.live(G),W=R.wolves(G),t=G.win.team;if(t==='pueblo')assert.equal(W.length,0);if(t==='lobos')assert(W.length*2>=L.length&&W.length);if(t==='amor')assert(L.length===2);if(t==='bufon')assert(h[h.length-1].out===G.win.who[0]&&G.players[G.win.who[0]].role==='bufon');if(t==='nadie')assert.equal(L.length,0);
  if(G.love&&L.includes(G.love[0])!==L.includes(G.love[1]))throw new Error('un enamorado sobrevive al otro');
  G.say.forEach(s=>assert(!s.x.includes('{}')&&!/undefined/.test(s.x)));
  return G;}
/* ningún móvil recibe cartas que no le tocan */
function secretos(G){const X=JSON.stringify;G.players.forEach((p,i)=>{if(!p.pid)return;const S=R.snapshot(p.pid);if(S.over||S.dead)return;const yo=R.isWolf(G,i);
  S.p.forEach((q,j)=>{if(!q.r||j===i)return;const o=G.players[j],pub=!o.alive&&G.opts.revelar,man=yo&&R.isWolf(G,j),buf=G.ph==='recuento'&&G.res.out===j,gem=p.role==='gemelo'&&(o.role==='gemelo'||o.was==='gemelo')&&q.r==='gemelo';assert(pub||man||buf||gem,`filtra la carta de ${j} (${o.role}) a ${i} (${p.role}) en ${G.ph}`);});
  if(p.role!=='vidente'&&p.was!=='vidente')assert.equal(S.seen.length,0);if(p.role!=='bruja')assert(!S.pot);if(!['bruja','alfa'].includes(p.role))assert(!S.ask||!S.ask.save);if(!yo)assert(!S.ask||!S.ask.marks);if(p.role!=='vigia'&&p.was!=='vigia')assert(!(S.vig||[]).length);
  if(!(p.was&&p.bitDay))assert(!S.bit);
  assert(!/"(sus|nt|hist|acts|claims|outs|was|mayor)":/.test(X(S)));});
  const X2=R.snapshot('extraño');assert(X2.me===-1&&!X2.role&&!X2.ask);if(!G.opts.revelar&&G.ph!=='recuento'&&G.phase!=='over')assert(X2.p.every(q=>!q.r));}
const N=+process.argv[2]||300;
const F=(tit,o,ais)=>{let l=tit.padEnd(24);for(const n of [4,5,6,7,8,9,10,11,12]){const c={};for(let k=0;k<N;k++){try{const G=jugar(n,o,ais);c[G.win.team]=(c[G.win.team]||0)+1;}catch(e){fallos++;if(fallos<8)console.log('❌',tit,n,e.stack.split('\n').slice(0,4).join(' | '));}}l+=String(Math.round(100*(c.lobos||0)/N)).padStart(4)+(o.baraja==='caos'?'/'+Math.round(100*((c.bufon||0)+(c.amor||0))/N):'');}console.log(l);};
console.log('% que ganan los lobos'.padEnd(24)+[4,5,6,7,8,9,10,11,12].map(n=>String(n).padStart(4)).join(''));
F('clásica, bots medios',{},[2]);F('clásica, difíciles',{},[3]);F('clásica, mezcla',{},[0,2,3,1]);F('completa, medios',{baraja:'completa'},[2]);F('completa, difíciles',{baraja:'completa'},[3]);F('completa + sucesos',{baraja:'completa',sucesos:1},[2]);F('clásica + defensa',{defensa:1},[2]);F('caos (lobos/solos)',{baraja:'caos',sucesos:1,flechazo:1},[2]);
let k=0;const SP=['vidente','curandera','cazador','bruja','bufon','alfa','vigia','alcalde','gemelo'];for(let r=0;r<N*12;r++){const n=4+Math.floor(Math.random()*9),o={baraja:'mia',lobos:1+Math.floor(Math.random()*3),revelar:r%2,calma:r%3?1:0,flechazo:r%5?0:1,fantasmas:r%7?1:0,sucesos:r%4?1:0,defensa:r%3?0:1};SP.forEach(x=>o[x]=Math.random()<.5?1:0);if(R.deckErr(n,R.deckOf(n,o)))continue;k++;try{jugar(n,o,pick([[0],[2],[0,3],[1]]));}catch(e){fallos++;if(fallos<12)console.log('❌ variantes',JSON.stringify(o),n,e.stack.split('\n').slice(0,4).join(' | '));}}
console.log(k,'partidas con barajas al azar. Visto:',JSON.stringify(visto));console.log(fallos?`❌ ${fallos} fallos`:'✅ todas correctas');process.exit(fallos?1:0);
