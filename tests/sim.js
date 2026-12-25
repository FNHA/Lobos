// Miles de partidas con las reglas reales, comprobando reglas, secretos y equilibrio. Uso: node sim.js [partidas por mesa]
const {JSDOM}=require('jsdom'),fs=require('fs'),path=require('path'),assert=require('assert');
const html=fs.readFileSync(path.join(__dirname,'../docs/index.html'),'utf8');
const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://prueba.local/',beforeParse(w){w.__MQTT=[];w.__noesc=true;w.__fast=true;w.TextEncoder=require('util').TextEncoder;w.TextDecoder=require('util').TextDecoder;w.setInterval=()=>0;w.console.error=(...a)=>{throw new Error(a.join(' '));};}});
const w=dom.window,R=w.__R;let fallos=0;
const base={calma:1,revelar:1,fantasmas:1,ritmo:'normal',debate:180,custom:0,flechazo:0};
const mesa=(n,ais)=>Array.from({length:n},(_,i)=>({name:'J'+i,pid:ais[i%ais.length]?null:'h'+i,ai:ais[i%ais.length],look:i,color:R.COLORS[i]}));
const pick=a=>a[Math.floor(Math.random()*a.length)];
function jugar(n,o,ais){const G=R.newState(mesa(n,ais),Object.assign({},base,o));R.setG(G);let pasos=0,pot={l:0,d:0},prev=null;
  const tot=G.players.length,d=G.deck;assert.equal(tot,n);Object.keys(d).forEach(k=>assert.equal(G.players.filter(p=>p.role===k).length,d[k]));
  while(G.phase==='play'){assert(++pasos<4000,'partida sin fin en '+G.ph);
    const vivos0=R.live(G).length;
    G.players.forEach((p,i)=>{if(p.ai)return;if(G.ph==='reparto'||G.ph==='dia'&&p.alive){if(G.ph==='dia'&&Math.random()<.5)R.doSay(G,i,pick(['acusa','confia','vidente']),pick(R.live(G)));G.ready[i]=true;return;}
      const q=R.ask(G,i);if(!q||q.lock)return;assert(p.alive||G.ph==='caza');assert(!q.c.includes(i)||p.role==='curandera','puede elegirse a sí mismo');q.c.forEach(j=>assert(G.players[j].alive));
      if(p.role==='lobo'&&G.ph==='noche')q.c.forEach(j=>assert(G.players[j].role!=='lobo'));if(p.role==='curandera'&&G.ph==='noche'&&G.heal[i]!=null)assert(!q.c.includes(G.heal[i]));
      assert(!R.doSel(G,i,99));if(q.save&&q.save.can&&Math.random()<.5)R.doSave(G,i);const t=q.x&&(Math.random()<.2||!q.c.length)?-1:pick(q.c);assert(R.doSel(G,i,t));assert(R.doLock(G,i));});
    if(o.fantasmas!==0&&Math.random()<.2)secretos(G);
    if(G.phase==='play'&&!G.players.every(p=>p.ai)&&Math.random()<.02){R.pause(G);assert(!R.stepRules(G,()=>false,true));R.pause(G);}
    if(Math.random()<.05)G.end=Date.now()-1;/* se acaba el tiempo */
    R.stepRules(G,()=>false,true);assert(R.live(G).length<=vivos0);}
  const h=G.hist,noches=h.filter(x=>x.k==='noche');
  if(o.calma!==0)assert.equal(noches[0].deaths.length,0);
  assert(noches.filter(x=>x.n.saved).length<=1);assert(noches.filter(x=>x.n.poison>=0).length<=1);
  noches.forEach(x=>{if(x.n.victim>=0&&x.n.victim===x.n.healed&&x.n.poison!==x.n.victim)assert(!x.deaths.some(q=>q.p===x.n.victim&&q.why==='lobos'));});
  const L=R.live(G),W=R.wolves(G),t=G.win.team;if(t==='pueblo')assert.equal(W.length,0);if(t==='lobos')assert(W.length*2>=L.length&&W.length);if(t==='amor')assert(L.length===2);if(t==='bufon')assert(h[h.length-1].out===G.win.who[0]&&G.players[G.win.who[0]].role==='bufon');if(t==='nadie')assert.equal(L.length,0);
  if(G.love&&L.includes(G.love[0])!==L.includes(G.love[1]))throw new Error('un enamorado sobrevive al otro');
  return G;}
/* ningún móvil recibe cartas que no le tocan */
function secretos(G){const X=JSON.stringify;G.players.forEach((p,i)=>{if(!p.pid)return;const S=R.snapshot(p.pid);if(S.over||S.dead)return;
  S.p.forEach((q,j)=>{if(!q.r||j===i)return;const pub=!G.players[j].alive&&G.opts.revelar,man=p.role==='lobo'&&G.players[j].role==='lobo',buf=G.ph==='recuento'&&G.res.out===j;assert(pub||man||buf,`filtra la carta de ${j} a ${i} (${p.role}) en ${G.ph}`);});
  if(p.role!=='vidente')assert.equal(S.seen.length,0);if(p.role!=='bruja'){assert(!S.pot);assert(!S.ask||!S.ask.save);}if(p.role!=='lobo')assert(!S.ask||!S.ask.marks);
  assert(!/"(sus|nt|hist|acts|claims)":/.test(X(S)));});
  const X2=R.snapshot('extraño');assert(X2.me===-1&&!X2.role&&!X2.ask);if(!G.opts.revelar&&G.ph!=='recuento'&&G.phase!=='over')assert(X2.p.every(q=>!q.r));}
const N=+process.argv[2]||300;
for(const [tit,o,ais] of [['bots medios',{},[2]],['bots difíciles',{},[3]],['humanos al azar',{},[0]],['mezcla',{},[0,2,3,1]]])for(const n of [4,5,6,7,8,9,10,11,12]){const c={};let dias=0;for(let k=0;k<N;k++){try{const G=jugar(n,o,ais);c[G.win.team]=(c[G.win.team]||0)+1;dias+=G.day;}catch(e){fallos++;if(fallos<6)console.log('❌',tit,n,e.stack.split('\n').slice(0,4).join(' | '));}}console.log(tit.padEnd(16),String(n).padStart(2),'lobos ganan',(100*(c.lobos||0)/N).toFixed(0)+'%','· días',(dias/N).toFixed(1));}
let k=0;for(const rev of [0,1])for(const cal of [0,1])for(const fle of [0,1])for(const buf of [0,1])for(const n of [6,8,12])for(const l of [1,2])for(let r=0;r<Math.ceil(N/20);r++){k++;try{jugar(n,{revelar:rev,calma:cal,flechazo:fle,fantasmas:r%2,custom:1,lobos:l,vidente:1,curandera:1,cazador:1,bruja:1,bufon:n>6||l<2?buf:0},pick([[0],[2],[0,3]]));}catch(e){fallos++;if(fallos<12)console.log('❌ variantes',rev,cal,fle,buf,n,e.stack.split('\n').slice(0,4).join(' | '));}}
console.log(k,'partidas con variantes');console.log(fallos?`❌ ${fallos} fallos`:'✅ todas correctas');process.exit(fallos?1:0);
