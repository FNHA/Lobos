/* ===== REGLAS =====
   Lógica pura de la partida: no toca la pantalla. G es el estado completo (con los secretos) y solo vive en la tele.
   Fases (G.ph): reparto, noche, bruja, amanecer, caza, dia, voto, recuento, fin. */
const ROLES={
  lobo:{n:'Lobo',e:'🐺',team:'lobos',c:'#e0443e',d:'Cada noche la manada elige a quién devorar. De día, disimula. Ganáis cuando quedéis tantos lobos como vecinos.'},
  aldeano:{n:'Aldeano',e:'🌾',team:'pueblo',c:'#d9b45a',d:'No tienes poderes: tu arma es la palabra. Observa, pregunta y vota para echar a los lobos.'},
  vidente:{n:'Vidente',e:'🔮',team:'pueblo',c:'#a274ff',d:'Cada noche miras a una persona y descubres si es lobo o no. Cuidado con contarlo demasiado pronto.'},
  curandera:{n:'Curandera',e:'🌿',team:'pueblo',c:'#4fc58a',d:'Cada noche proteges a alguien del ataque de los lobos. Puedes protegerte a ti, pero nunca a la misma persona dos noches seguidas.'},
  cazador:{n:'Cazador',e:'🏹',team:'pueblo',c:'#d98a3d',d:'Si mueres, de noche o en la hoguera, disparas una última flecha y te llevas a alguien contigo.'},
  bruja:{n:'Bruja',e:'⚗️',team:'pueblo',c:'#38c6c1',d:'Tienes dos pociones de un solo uso: una salva a la víctima de los lobos y la otra mata a quien tú digas.'},
  bufon:{n:'Bufón',e:'🃏',team:'bufon',c:'#ff7ac3',d:'Vas por libre. Ganas tú solo si consigues que el pueblo te condene en la votación. Sé sospechoso, pero no demasiado.'}
};
const MINP=4,MAXP=12;
/* baraja recomendada según cuántos juegan */
function deckAuto(n){const s={lobo:n<7?1:n<10?2:3,vidente:1,curandera:n>=5?1:0,cazador:n>=6?1:0,bruja:n>=8?1:0,bufon:0};return s;}
function deckOf(n,o){const a=deckAuto(n);if(!o||!o.custom)return a;const d={};d.lobo=o.lobos>0?o.lobos:a.lobo;['vidente','curandera','cazador','bruja','bufon'].forEach(k=>d[k]=o[k]?1:0);return d;}
function deckErr(n,d){const sp=Object.values(d).reduce((a,b)=>a+b,0);
  if(n<MINP)return `Hacen falta al menos ${MINP} jugadores. Añade ${MINP-n} bot${MINP-n>1?'s':''} o espera a más móviles.`;
  if(sp>n)return `Hay ${sp} personajes para ${n} jugadores. Quita ${sp-n}.`;
  if(d.lobo*2>=n)return `Con ${d.lobo} lobos y ${n} jugadores los lobos ganarían sin jugar. Quita algún lobo.`;
  return '';}
const PACE={rapido:.65,normal:1,calma:1.6};
const T0={reparto:60,noche:60,bruja:40,amanecer:11,caza:35,dia:180,voto:50,recuento:12};
const NOW=()=>Date.now();
const live=G=>G.players.map((p,i)=>i).filter(i=>G.players[i].alive);
const isWolf=(G,i)=>G.players[i].role==='lobo';
const wolves=G=>live(G).filter(i=>isWolf(G,i));
const nm=(G,i)=>G.players[i]?G.players[i].name:'';
const hasRole=(G,r)=>G.players.some(p=>p.role===r);

function newState(pl,o){
  const n=pl.length,d=deckOf(n,o),bag=[];Object.keys(d).forEach(k=>{for(let i=0;i<d[k];i++)bag.push(k);});while(bag.length<n)bag.push('aldeano');shuffle(bag);
  const G={id:rndId(8),game:GAME.id,phase:'play',ph:'reparto',day:0,n,opts:Object.assign({},o),deck:d,
    players:pl.map((p,i)=>({name:p.name,color:p.color,ai:p.ai||0,pid:p.pid||null,look:p.look!=null?p.look:i,role:bag[i],alive:true})),
    acts:{},ready:{},seer:{},heal:{},pot:{life:true,death:true},love:null,acc:{},say:[],hist:[],votes:[],rumor:null,nt:null,deaths:[],hunt:[],cand:null,round:1,win:null,sus:{},claims:{},log:[]};
  if(o.flechazo){const a=shuffle(G.players.map((_,i)=>i));G.love=[a[0],a[1]];}
  G.players.forEach((p,i)=>{G.sus[i]=G.players.map((_,j)=>j===i?-99:Math.random()*.6);});
  setPh(G,'reparto');return G;}
function dur(G,ph){const base=ph==='dia'?(G.opts.debate||180):T0[ph];const k=ph==='dia'||ph==='amanecer'||ph==='recuento'?1:PACE[G.opts.ritmo]||1;let s=base*k;if(ph==='recuento')s+=G.votes.length*.55;return Math.round(s);}
function setPh(G,ph){G.ph=ph;G.acts={};G.ready={};G.t0=NOW();G.dur=dur(G,ph);G.end=G.t0+G.dur*1000;G.left=null;G.seq=(G.seq||0)+1;
  if(ph==='dia'){G.acc={};G.say=[];}
  G.bt={};if(ph==='noche'||ph==='bruja'||ph==='caza'||ph==='voto')G.players.forEach((p,i)=>{if(p.ai)G.bt[i]=G.t0+(ph==='voto'?2000+Math.random()*7000:3000+Math.random()*9000);});}

/* ---- qué se le pregunta a cada uno. Todos tienen siempre algo que tocar, para que nadie delate su papel ---- */
function ask(G,i){
  const p=G.players[i],A=G.acts[i]||{},L=live(G),oth=L.filter(j=>j!==i);if(!p)return null;
  const R=(t,h,c,x)=>({t,h,c,x:x||null,sel:A.t==null?null:A.t,lock:!!A.lock});
  if(G.ph==='caza'&&G.hunt[0]===i)return R('Tu última flecha','¿A quién te llevas contigo?',oth,'No disparar');
  if(!p.alive)return null;
  if(G.ph==='noche'){
    if(p.role==='lobo'){const c=L.filter(j=>!isWolf(G,j));
      if(G.calm)return R('Os reconocéis en la sombra','Esta noche no hay ataque. Marca a quién vigilaréis primero.',c);
      const q=R('¿A quién devoráis?',wolves(G).length>1?'Poneos de acuerdo: ves lo que marca la manada.':'Elige a tu víctima.',c);
      q.marks={};wolves(G).forEach(w=>{if(w!==i&&G.acts[w]&&G.acts[w].t>=0)q.marks[G.acts[w].t]=(q.marks[G.acts[w].t]||'')+'🐺';});return q;}
    if(p.role==='vidente'){const s=(G.seer[i]||[]).map(x=>x.p);const c=oth.filter(j=>!s.includes(j));return R('¿A quién quieres mirar?','Sabrás al momento si es lobo.',c.length?c:oth);}
    if(p.role==='curandera')return R('¿A quién proteges?',G.heal[i]!=null&&G.players[G.heal[i]].alive?`Anoche protegiste a ${nm(G,G.heal[i])}: hoy no puedes repetir.`:'Si los lobos van a por esa persona, vivirá.',L.filter(j=>j!==G.heal[i]));
    return R('¿De quién sospechas?','Con lo que digáis los vecinos saldrá el rumor de mañana.',oth);}
  if(G.ph==='bruja'){
    if(p.role==='bruja'){const v=G.nt.victim,q=R('¿Usas el veneno?',G.pot.death?'Toca a quien quieras envenenar, o guárdalo.':'Ya gastaste el veneno.',G.pot.death?oth:[],'No usar veneno');
      q.save={on:!!A.save,can:G.pot.life&&v>=0,txt:!G.pot.life?'Ya gastaste la poción de vida.':v>=0?`Los lobos han atacado a ${v===i?'ti':nm(G,v)}.`:'Los lobos no han atacado a nadie.'};return q;}
    return R('¿En quién confías más?','Tus vecinos hacen lo mismo ahora.',oth,'En nadie');}
  if(G.ph==='voto'){const c=(G.cand||L).filter(j=>j!==i);return R(G.round===2?'Desempate: ¿a quién condenas?':'¿A quién condenas?','El voto se verá en la tele al final.',c,'No votar a nadie');}
  return null;}
function doSel(G,i,t){const q=ask(G,i);if(!q||q.lock)return false;t=+t;if(!(q.c.includes(t)||(t===-1&&q.x)))return false;(G.acts[i]=G.acts[i]||{}).t=t;return true;}
function doSave(G,i){const q=ask(G,i);if(!q||q.lock||!q.save||!q.save.can)return false;const a=G.acts[i]=G.acts[i]||{};a.save=!a.save;return true;}
function doLock(G,i){const q=ask(G,i);if(!q||q.lock)return false;const a=G.acts[i]=G.acts[i]||{};if(a.t==null){if(q.x)a.t=-1;else return false;}
  a.lock=true;
  if(G.ph==='noche'&&G.players[i].role==='vidente')(G.seer[i]=G.seer[i]||[]).push({p:a.t,w:isWolf(G,a.t),d:G.day});
  if(G.ph==='caza')hunterShot(G,i);
  return true;}

/* ---- noche ---- */
function startNight(G){G.day++;G.calm=G.day===1&&!!G.opts.calma;G.nt=null;G.deaths=[];G.rumor=null;setPh(G,'noche');}
function tally(list){const c={};list.forEach(t=>{if(t!=null&&t>=0)c[t]=(c[t]||0)+1;});let m=0;Object.values(c).forEach(v=>{if(v>m)m=v;});return {c,m,top:Object.keys(c).filter(k=>c[k]===m).map(Number)};}
function endNight(G){
  const W=wolves(G).map(i=>G.acts[i]&&G.acts[i].t),t=tally(W);
  const victim=G.calm||!t.top.length?-1:t.top[rnd(t.top.length)];
  let healed=-1;live(G).forEach(i=>{const p=G.players[i];if(p.role==='curandera'){const a=G.acts[i];if(a&&a.lock&&a.t>=0){healed=a.t;G.heal[i]=a.t;}else G.heal[i]=null;}});
  const r=tally(live(G).filter(i=>['aldeano','cazador','bruja','bufon'].includes(G.players[i].role)).map(i=>G.acts[i]&&G.acts[i].t));
  if(r.top.length&&(r.m>1||Object.keys(r.c).length>1))G.rumor=r.top[rnd(r.top.length)];
  G.nt={victim,healed,poison:-1,saved:false};
  const seen=live(G).filter(i=>G.players[i].role==='vidente').map(i=>(G.seer[i]||[]).find(x=>x.d===G.day)).filter(Boolean);
  if(seen.length)G.nt.seen=seen[0];
  const wi=G.players.findIndex(p=>p.role==='bruja');
  /* si las cartas no se enseñan al morir, el turno de la bruja se finge aunque ya no esté */
  if(!G.calm&&wi>=0&&(G.players[wi].alive||!G.opts.revelar))setPh(G,'bruja');else dawn(G);}
function endWitch(G){const wi=live(G).find(i=>G.players[i].role==='bruja');if(wi!=null){const a=G.acts[wi]||{};
    if(a.lock){if(a.save&&G.pot.life&&G.nt.victim>=0){G.pot.life=false;G.nt.saved=true;}if(a.t>=0&&G.pot.death){G.pot.death=false;G.nt.poison=a.t;}}}
  dawn(G);}
function kill(G,i,why,out){if(!G.players[i]||!G.players[i].alive)return;G.players[i].alive=false;G.players[i].diedDay=G.day;out.push({p:i,why});if(G.players[i].role==='cazador')G.hunt.push(i);
  if(G.love&&G.love.includes(i)){const o=G.love[0]===i?G.love[1]:G.love[0];kill(G,o,'amor',out);}}
function dawn(G){const n=G.nt,D=[];if(n.victim>=0&&!n.saved&&n.victim!==n.healed)kill(G,n.victim,'lobos',D);if(n.poison>=0)kill(G,n.poison,'veneno',D);
  G.deaths=D;G.hist.push({k:'noche',d:G.day,calm:G.calm,n,deaths:D.slice()});learn(G,D);G.after='dia';setPh(G,'amanecer');}
function afterDeaths(G){if(!wolves(G).length)G.hunt=[];if(checkWin(G)&&!G.hunt.length)return;if(G.hunt.length){if(live(G).length){setPh(G,'caza');return;}G.hunt=[];if(checkWin(G))return;}
  if(G.after==='dia')setPh(G,'dia');else startNight(G);}
function hunterShot(G,i){const a=G.acts[i],D=[];G.hunt.shift();if(a&&a.t>=0)kill(G,a.t,'flecha',D);G.hist.push({k:'flecha',d:G.day,by:i,deaths:D.slice()});G.deaths=D;G.shot={by:i,t:a?a.t:-1};learn(G,D);setPh(G,'amanecer');G.isShot=true;}

/* ---- día y votación ---- */
function startVote(G,cand){G.cand=cand||null;G.round=cand?2:1;setPh(G,'voto');}
function endVote(G){
  const V=live(G).map(i=>({v:i,t:G.acts[i]&&G.acts[i].lock?G.acts[i].t:-1}));const t=tally(V.map(x=>x.t)),blank=V.filter(x=>x.t<0).length;
  G.votes=V;G.tal=t.c;G.deaths=[];G.res={out:-1,tie:false};
  if(!t.top.length||blank>t.m)G.res.why='blanco';
  else if(t.top.length>1){if(G.round===1){G.res.tie=true;G.res.cand=t.top;}else G.res.why='empate';}
  else{G.res.out=t.top[0];G.res.role=G.players[t.top[0]].role;const D=[];kill(G,t.top[0],'pueblo',D);G.deaths=D;}
  G.hist.push({k:'voto',d:G.day,votes:V,out:G.res.out,tie:G.res.tie,deaths:G.deaths.slice()});learnVotes(G,V);learn(G,G.deaths);
  G.after='noche';setPh(G,'recuento');}
function afterCount(G){if(G.res.tie){startVote(G,G.res.cand);return;}
  if(G.res.out>=0&&G.res.role==='bufon'){finish(G,'bufon',[G.res.out]);return;}
  afterDeaths(G);}
function checkWin(G){const L=live(G),W=wolves(G);
  if(!L.length){if(!G.hunt.length)finish(G,'nadie',[]);return true;}
  if(G.love&&L.length===2&&G.love.every(i=>G.players[i].alive)&&G.players[G.love[0]].role!==G.players[G.love[1]].role&&W.length===1){if(!G.hunt.length)finish(G,'amor',G.love.slice());return true;}
  if(!W.length){if(!G.hunt.length)finish(G,'pueblo',G.players.map((p,i)=>i).filter(i=>ROLES[G.players[i].role].team==='pueblo'));return true;}
  if(W.length*2>=L.length){if(!G.hunt.length)finish(G,'lobos',G.players.map((p,i)=>i).filter(i=>isWolf(G,i)));return true;}
  return false;}
function finish(G,team,who){G.win={team,who};G.phase='over';setPh(G,'fin');G.end=null;}

/* ---- paso del tiempo: devuelve true si ha cambiado algo ---- */
function need(G){ /* quién falta por actuar en esta fase */
  if(G.ph==='reparto')return G.players.map((p,i)=>i).filter(i=>!G.players[i].ai&&!G.ready[i]);
  if(G.ph==='caza')return G.hunt.slice(0,1);
  if(G.ph==='dia')return live(G).filter(i=>!G.players[i].ai&&!G.ready[i]);
  if(['noche','bruja','voto'].includes(G.ph))return live(G).filter(i=>!(G.acts[i]&&G.acts[i].lock));
  return [];}
function advance(G){switch(G.ph){
    case 'reparto':startNight(G);break;case 'noche':endNight(G);break;case 'bruja':endWitch(G);break;
    case 'amanecer':G.isShot=false;afterDeaths(G);break;
    case 'caza':{const i=G.hunt[0];G.acts[i]={t:-1,lock:true};hunterShot(G,i);break;}
    case 'dia':startVote(G);break;case 'voto':endVote(G);break;case 'recuento':afterCount(G);break;default:return false;}return true;}
/* off(i): el móvil de i está desconectado */
function stepRules(G,off,fast){if(G.phase!=='play'||G.left!=null)return false;const t=NOW(),el=t-G.t0;let ch=false,jump=false;
  Object.keys(G.bt||{}).forEach(k=>{const i=+k;if(!jump&&G.players[i].ai&&(fast||t>=G.bt[i])&&(G.players[i].alive||G.ph==='caza')){if(!(G.acts[i]&&G.acts[i].lock)&&ask(G,i)){const s=G.seq;/* los lobos bot esperan a que marque un lobo humano */if(!fast&&G.ph==='noche'&&isWolf(G,i)&&el<G.dur*700&&wolves(G).some(w=>!G.players[w].ai&&!off(w)&&!(G.acts[w]&&G.acts[w].lock)))return;botAct(G,i);ch=true;if(G.seq!==s)jump=true;}}});if(jump)return true;
  if(G.ph==='dia')ch=botTalk(G,fast)||ch;
  if(t>=G.end){if(G.ph==='noche'||G.ph==='voto'||G.ph==='bruja'||G.ph==='caza')live(G).concat(G.ph==='caza'?G.hunt.slice(0,1):[]).forEach(i=>{const a=G.acts[i];if(a&&a.t!=null&&!a.lock)doLock(G,i);});if(NOW()>=G.end)advance(G);return true;}
  const timed=['amanecer','recuento'].includes(G.ph);
  if(!timed||fast){const min=fast?0:{reparto:1500,noche:9000,bruja:7000,caza:0,dia:12000,voto:3500}[G.ph]||0;
    let N=need(G);if(el>G.dur*500)N=N.filter(i=>G.players[i].ai||!off(i));
    /* debate: basta con que casi todos los humanos vivos estén listos; sin humanos vivos, un rato de charla */
    if(G.ph==='dia'){const H=live(G).filter(i=>!G.players[i].ai);if(!H.length){if(fast||el>22000){advance(G);return true;}return ch;}const need1=Math.ceil(H.length*2/3);if(fast||(H.length-N.length>=need1&&el>=min)){advance(G);return true;}return ch;}
    if(!N.length&&(el>=min)){advance(G);return true;}}
  return ch;}
function addTime(G,s){if(G.end){if(G.left!=null)G.left+=s*1000;else G.end+=s*1000;G.dur+=s;}}
function pause(G){if(!G.end)return;if(G.left==null)G.left=Math.max(1000,G.end-NOW());else{const d=G.left;G.t0=NOW()-(G.dur*1000-d);G.end=NOW()+d;G.left=null;Object.keys(G.bt||{}).forEach(k=>G.bt[k]=NOW()+1500+Math.random()*5000);}}
const secs=G=>G.end==null?null:Math.max(0,(G.left!=null?G.left:G.end-NOW())/1000);

/* ===== BOTS: solo usan lo que su personaje sabe y lo que se ha dicho en público ===== */
const pickW=a=>{const s=a.reduce((x,y)=>x+y[1],0);let r=Math.random()*s;for(const [k,w] of a){r-=w;if(r<=0)return k;}return a.length?a[a.length-1][0]:-1;};
function susp(G,b,j){const p=G.players[b];if(j===b)return -99;if(G.love&&G.love.includes(b)&&G.love.includes(j))return -50;let s=G.sus[b][j];
  if(p.role==='lobo'&&isWolf(G,j))s=-30;if(p.role==='vidente'){const x=(G.seer[b]||[]).find(y=>y.p===j);if(x)s=x.w?40:-20;}return s;}
const noise=(G,b)=>[0,2.2,1,.35][G.players[b].ai]*(Math.random()-.5);
const mostSus=(G,b,c)=>c.map(j=>[j,susp(G,b,j)+noise(G,b)]).sort((x,y)=>y[1]-x[1])[0];
function botAct(G,b){const q=ask(G,b),p=G.players[b],lv=p.ai;if(!q)return;let t=-1;const c=q.c;
  if(G.ph==='noche'){
    if(p.role==='lobo'){const mate=wolves(G).filter(w=>w!==b&&G.acts[w]&&G.acts[w].t>=0).sort((x,y)=>G.players[x].ai-G.players[y].ai)[0];
      const c2=c.filter(j=>!(G.love&&G.love.includes(b)&&G.love.includes(j)));const cc=c2.length?c2:c;
      if(mate!=null&&cc.includes(G.acts[mate].t)&&Math.random()<.9)t=G.acts[mate].t;
      else t=pickW(cc.map(j=>[j,1+(lv>1&&G.claims[j]?6*lv:0)+(lv>1?live(G).filter(w=>isWolf(G,w)&&G.acc[j]===w).length*2:0)]));}
    else if(p.role==='curandera')t=pickW(c.map(j=>[j,1+(j===b?1.5:0)+(G.claims[j]?3:0)+(susp(G,b,j)<-1?1.5:0)]));
    else t=(mostSus(G,b,c)||[-1])[0];}
  else if(G.ph==='bruja'){if(p.role==='bruja'){if(q.save.can&&(G.nt.victim===b||G.claims[G.nt.victim]||Math.random()<.55))(G.acts[b]=G.acts[b]||{}).save=true;
      const m=c.length?mostSus(G,b,c):null;if(m&&m[1]>3.2)t=m[0];}
    else{const m=c.map(j=>[j,susp(G,b,j)]).sort((x,y)=>x[1]-y[1])[0];if(m)t=m[0];}}
  else if(G.ph==='caza'){const m=mostSus(G,b,c);if(m&&(m[1]>.3||Math.random()<.6))t=m[0];}
  else if(G.ph==='voto'){
    if(p.role==='bufon')t=c[rnd(c.length)];
    else{const acc={};live(G).forEach(j=>{const a=G.acc[j];if(a!=null)acc[a]=(acc[a]||0)+1;});
      const s=c.map(j=>[j,p.role==='lobo'?(isWolf(G,j)?((acc[j]||0)>live(G).length*.55?1:-9):(acc[j]||0)*1.1+G.sus[b][j]*.4+noise(G,b)):susp(G,b,j)+(acc[j]||0)*(lv>1?.45:.8)+noise(G,b)]).sort((x,y)=>y[1]-x[1]);
      if(s[0]&&s[0][1]>-8)t=s[0][0];}}
  if(t==null||!(c.includes(t)||(t===-1&&q.x)))t=c.length&&!q.x?c[rnd(c.length)]:-1;
  doSel(G,b,t);doLock(G,b);}
/* lo que un jugador dice en la plaza: k = acusa, confia o vidente (dice haber visto que t es lobo) */
const SAY={acusa:['Sospecho de {}.','{} está muy callado, ¿no?','Yo miraría a {}.','{} no me da buena espina.','Para mí es {}.'],confia:['Me fío de {}.','{} parece de los nuestros.','Pongo la mano en el fuego por {}.'],vidente:['Soy la vidente: ¡{} es lobo!','Lo he visto en mi bola: ¡{} es lobo!']};
function doSay(G,i,k,t){t=+t;if(G.ph!=='dia'||!G.players[i]||!G.players[i].alive||!SAY[k]||!G.players[t]||!G.players[t].alive||t===i)return false;
  const last=G.say.filter(s=>s.p===i).pop();if(last&&NOW()-last.at<1200&&!window.__fast)return false;
  const L=SAY[k];G.say.push({p:i,k,t,at:NOW(),x:L[rnd(L.length)].replace('{}',nm(G,t))});if(G.say.length>40)G.say.shift();
  if(k==='confia'){if(G.acc[i]===t)delete G.acc[i];}else G.acc[i]=t;
  if(k==='vidente'){G.claims[i]=(G.claims[i]||[]).concat(t);}
  live(G).forEach(b=>{if(!G.players[b].ai||b===i)return;const trust=Math.max(.15,Math.min(1.3,1-susp(G,b,i)*.22)),real=G.players[b].role==='vidente';
    if(k==='acusa')G.sus[b][t]+=.45*trust;else if(k==='confia')G.sus[b][t]-=.35*trust;
    else if(real){G.sus[b][i]+=9;}else{const other=Object.keys(G.claims).some(j=>+j!==i&&G.players[j].alive);G.sus[b][t]+=other?.9:1.9*trust;G.sus[b][i]+=other?.9:-.6;}
    if(t===b)G.sus[b][i]+=.6;});
  return true;}
function botTalk(G,fast){const B=live(G).filter(i=>G.players[i].ai);if(!G.bs||G.bs.seq!==G.seq){G.bs={seq:G.seq,q:[]};let t=NOW()+4500;shuffle(B.slice()).forEach(b=>{G.bs.q.push([b,t]);t+=2600+Math.random()*2600;});}
  let ch=false;while(G.bs.q.length&&(fast||NOW()>=G.bs.q[0][1])){const b=G.bs.q.shift()[0];if(G.players[b].alive){botSpeak(G,b);ch=true;}if(!fast)break;}return ch;}
function botSpeak(G,b){const p=G.players[b],c=live(G).filter(j=>j!==b);if(!c.length)return;
  if(p.role==='vidente'){const x=(G.seer[b]||[]).filter(y=>y.w&&G.players[y.p].alive)[0];if(x&&Math.random()<(p.ai>1?.8:.5)){doSay(G,b,'vidente',x.p);return;}}
  if(p.role==='lobo'){const v=c.filter(j=>!isWolf(G,j)&&!(G.love&&G.love.includes(b)&&G.love.includes(j)));if(!v.length)return;
    const cl=v.filter(j=>G.claims[j]);if(p.ai>1&&!G.claims[b]&&Math.random()<(cl.length?.35+p.ai*.1:G.day>1?.08*p.ai:0)){doSay(G,b,'vidente',(cl.length?cl:v)[0]);return;}
    const m=v.map(j=>[j,G.sus[b][j]+live(G).filter(k=>G.acc[k]===j).length*.6+Math.random()]).sort((x,y)=>y[1]-x[1])[0];doSay(G,b,Math.random()<.14&&v.length>1?'confia':'acusa',m[0]);return;}
  if(p.role==='bufon'){doSay(G,b,Math.random()<.4&&G.day>1?'vidente':'acusa',c[rnd(c.length)]);return;}
  const good=c.map(j=>[j,susp(G,b,j)]).sort((x,y)=>x[1]-y[1])[0];
  if(good[1]<-1&&good[1]>-40&&Math.random()<.35){doSay(G,b,'confia',good[0]);return;}
  const m=mostSus(G,b,c);doSay(G,b,'acusa',m[0]);}
/* los bots aprenden de las cartas que se enseñan al morir y de lo que votó cada uno */
function learn(G,D){if(!G.opts.revelar)return;D.forEach(d=>{const w=isWolf(G,d.p);live(G).forEach(b=>{if(!G.players[b].ai)return;live(G).forEach(j=>{if(j===b)return;
      const V=G.votes.filter(x=>x.v===j&&x.t===d.p).length&&G.ph!=='noche'&&G.ph!=='bruja';if(V)G.sus[b][j]+=w?-1.1:.5;
      (G.claims[j]||[]).forEach(t=>{if(t===d.p)G.sus[b][j]+=w?-6:6;});});});
    if(G.claims[d.p]&&G.players[d.p].role==='vidente')G.claims[d.p].forEach(t=>{if(G.players[t].alive)live(G).forEach(b=>G.sus[b][t]+=8);});});}
function learnVotes(G,V){live(G).forEach(b=>{if(!G.players[b].ai)return;V.forEach(x=>{if(x.t===b)G.sus[b][x.v]+=.5;});});}

/* ---- lo que sabe cada uno (para su móvil) ---- */
function knows(G,i){const p=G.players[i],K={};G.players.forEach((q,j)=>{if(!q.alive&&G.opts.revelar)K[j]=q.role;});if(!p)return K;K[i]=p.role;
  if(p.role==='lobo')G.players.forEach((q,j)=>{if(q.role==='lobo')K[j]='lobo';});
  if(G.phase==='over'||(!p.alive&&G.opts.fantasmas&&!G.hunt.includes(i)))G.players.forEach((q,j)=>K[j]=q.role);return K;}
