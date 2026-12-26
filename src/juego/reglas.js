/* ===== REGLAS =====
   Lógica pura de la partida: no toca la pantalla. G es el estado completo (con los secretos) y solo vive en la tele.
   Fases (G.ph): reparto, noche, bruja, amanecer, caza, suceso, dia, voto, recuento, defensa, juicio, fin. */
const ROLES={
  lobo:{n:'Lobo',e:'🐺',team:'lobos',c:'#e0443e',d:'Cada noche la manada elige a quién devorar. De día, disimula. Ganáis cuando quedéis tantos lobos como vecinos.',tip:'Acusa pronto y con calma. Si callas todo el día, se nota.'},
  alfa:{n:'Lobo alfa',e:'🩸',team:'lobos',c:'#b3122e',d:'Eres un lobo más, pero una vez por partida puedes morder en vez de matar: la víctima se convierte en lobo.',tip:'Muerde a quien nadie sospeche. Si lo protegen esa noche, no gastas el mordisco.'},
  aldeano:{n:'Aldeano',e:'🌾',team:'pueblo',c:'#d9b45a',d:'No tienes poderes: tu arma es la palabra. Observa, pregunta y vota para echar a los lobos.',tip:'Fíjate en quién vota a quién. Los lobos casi nunca se votan entre ellos.'},
  vidente:{n:'Vidente',e:'🔮',team:'pueblo',c:'#a274ff',d:'Cada noche miras a una persona y descubres si es lobo o no. Cuidado con contarlo demasiado pronto.',tip:'Si encuentras un lobo, intenta que lo voten sin decir cómo lo sabes.'},
  curandera:{n:'Curandera',e:'🌿',team:'pueblo',c:'#4fc58a',d:'Cada noche proteges a alguien del ataque de los lobos. Puedes protegerte a ti, pero nunca a la misma persona dos noches seguidas.',tip:'Piensa como un lobo: ¿a quién atacarías tú esta noche?'},
  vigia:{n:'Vigía',e:'🔭',team:'pueblo',c:'#5aa9ff',d:'Cada noche vigilas una casa. Por la mañana sabes si esa persona salió: los lobos salen, pero también la vidente, la curandera o la bruja.',tip:'Que alguien salga no prueba que sea lobo. Pregúntale dónde estuvo.'},
  cazador:{n:'Cazador',e:'🏹',team:'pueblo',c:'#d98a3d',d:'Si mueres, de noche o en la hoguera, disparas una última flecha y te llevas a alguien contigo.',tip:'Ten siempre un sospechoso en mente, por si te toca disparar.'},
  bruja:{n:'Bruja',e:'⚗️',team:'pueblo',c:'#38c6c1',d:'Tienes dos pociones de un solo uso: una salva a la víctima de los lobos y la otra mata a quien tú digas.',tip:'No gastes el veneno por una corazonada: espera a tener una buena pista.'},
  alcalde:{n:'Alcalde',e:'🎖️',team:'pueblo',c:'#e3c04b',d:'Tu voto vale doble. Nadie lo sabe hasta que se cuenta por primera vez.',tip:'En cuanto votes se sabrá, y los lobos irán a por ti. Elige bien el momento.'},
  gemelo:{n:'Gemelo',e:'👯',team:'pueblo',c:'#7fd0a8',d:'Sois dos y os conocéis: podéis fiaros por completo el uno del otro.',tip:'Defended vuestra inocencia por separado. Si os descubren, sois presa fácil.'},
  bufon:{n:'Bufón',e:'🃏',team:'bufon',c:'#ff7ac3',d:'Vas por libre. Ganas tú solo si consigues que el pueblo te condene en la votación. Sé sospechoso, pero no demasiado.',tip:'Contradícete un poco y defiéndete mal. Si se nota que lo buscas, no te votarán.'}
};
const RK=Object.keys(ROLES),SPEC=RK.filter(k=>k!=='lobo'&&k!=='aldeano');
const EVENTS={
  niebla:{n:'Niebla espesa',e:'🌫️',d:'Hoy nadie sabrá quién ha votado a quién.'},
  campana:{n:'Toque a rebato',e:'🔔',d:'No hay tiempo que perder: el debate de hoy dura la mitad.'},
  orden:{n:'Orden del rey',e:'📜',d:'Hoy está prohibido votar en blanco.'},
  huellas:{n:'Huellas en el barro',e:'🐾',d:''},
  sangre:{n:'Luna de sangre',e:'🌕',d:'La próxima noche cada lobo atacará por su cuenta.'},
  eclipse:{n:'Eclipse',e:'🌑',d:'La próxima noche los lobos no podrán atacar.'}
};
const MINP=4,MAXP=12;
/* barajas ya hechas. clasica: lo de siempre; completa: todos los personajes; caos: además bufón, flechazo y sucesos */
function deckAuto(n,kind){const W=n<7?1:n<10?2:3,s={};RK.forEach(k=>s[k]=0);
  if(!kind||kind==='clasica'||kind==='mia'){s.lobo=W;s.vidente=1;s.curandera=n>=5?1:0;s.cazador=n>=6?1:0;s.bruja=n>=8?1:0;delete s.aldeano;return s;}
  s.alfa=n>=8?1:0;s.lobo=W-s.alfa;let free=n-W-1;
  (kind==='caos'?['vidente','bufon','cazador','bruja','curandera','alcalde','vigia','gemelo']:['vidente','curandera','cazador','alcalde','bruja','vigia','gemelo']).forEach(k=>{const q=k==='gemelo'?2:1;if(k==='bufon'&&n<6)return;if(free>=q){s[k]=q;free-=q;}});
  delete s.aldeano;return s;}
function deckOf(n,o){const kind=o&&(o.baraja||(o.custom?'mia':'clasica'));if(kind!=='mia')return deckAuto(n,kind);const a=deckAuto(n),d={};RK.forEach(k=>{if(k!=='aldeano')d[k]=o[k]?(k==='gemelo'?2:1):0;});d.lobo=o.lobos>0?o.lobos:a.lobo;return d;}
const deckWolves=d=>d.lobo+(d.alfa||0);
function deckErr(n,d){const sp=Object.values(d).reduce((a,b)=>a+b,0);
  if(n<MINP)return `Hacen falta al menos ${MINP} jugadores. Añade ${MINP-n} bot${MINP-n>1?'s':''} o espera a más móviles.`;
  if(sp>n)return `Hay ${sp} personajes para ${n} jugadores. Quita ${sp-n}.`;
  if(deckWolves(d)*2>=n)return `Con ${deckWolves(d)} lobos y ${n} jugadores los lobos ganarían sin jugar. Quita algún lobo.`;
  return '';}
const PACE={rapido:.65,normal:1,calma:1.6};
const T0={reparto:60,noche:60,bruja:40,amanecer:11,suceso:10,caza:35,dia:180,voto:50,recuento:12,defensa:30,juicio:35};
const TIMED=['amanecer','recuento','suceso'];
const NOW=()=>Date.now();
const live=G=>G.players.map((p,i)=>i).filter(i=>G.players[i].alive);
const wolfRole=r=>r==='lobo'||r==='alfa';
const isWolf=(G,i)=>wolfRole(G.players[i].role);
const wolves=G=>live(G).filter(i=>isWolf(G,i));
const nm=(G,i)=>G.players[i]?G.players[i].name:'';
const evOn=(G,k)=>!!(G.ev&&G.ev.k===k);
const twin=(G,i)=>G.players.findIndex((p,j)=>j!==i&&(p.role==='gemelo'||p.was==='gemelo')&&(G.players[i].role==='gemelo'||G.players[i].was==='gemelo'));

function newState(pl,o){
  const n=pl.length,d=deckOf(n,o),bag=[];Object.keys(d).forEach(k=>{for(let i=0;i<d[k];i++)bag.push(k);});while(bag.length<n)bag.push('aldeano');shuffle(bag);
  const G={v:2,id:rndId(8),game:GAME.id,phase:'play',ph:'reparto',day:0,n,opts:Object.assign({},o),deck:d,
    players:pl.map((p,i)=>({name:p.name,color:p.color,ai:p.ai||0,pid:p.pid||null,look:p.look!=null?p.look:i,role:bag[i],alive:true})),
    acts:{},ready:{},seer:{},vig:{},heal:{},pot:{life:true,death:true},bite:!!d.alfa,love:null,acc:{},say:[],hist:[],votes:[],last:null,rumor:null,nt:null,deaths:[],hunt:[],cand:null,round:1,ev:null,evs:[],trial:null,win:null,sus:{},claims:{}};
  if(o.flechazo){const a=shuffle(G.players.map((_,i)=>i));G.love=[a[0],a[1]];}
  G.players.forEach((p,i)=>{G.sus[i]=G.players.map((_,j)=>j===i?-99:Math.random()*.6);});
  setPh(G,'reparto');return G;}
function dur(G,ph){const base=ph==='dia'?(G.opts.debate||180)*(evOn(G,'campana')?.5:1):T0[ph];const k=ph==='dia'||TIMED.includes(ph)?1:PACE[G.opts.ritmo]||1;let s=base*k;if(ph==='recuento')s+=G.votes.length*.55;return Math.round(s);}
const BOTPH=['noche','bruja','caza','voto','juicio'];
function setPh(G,ph){G.ph=ph;G.acts={};G.ready={};G.t0=NOW();G.dur=dur(G,ph);G.end=G.t0+G.dur*1000;G.left=null;G.seq=(G.seq||0)+1;
  if(ph==='dia'){G.acc={};G.say=[];G.bs=null;}
  G.bt={};if(BOTPH.includes(ph))G.players.forEach((p,i)=>{if(p.ai)G.bt[i]=G.t0+(ph==='voto'||ph==='juicio'?2000+Math.random()*7000:3000+Math.random()*9000);});}

/* ---- qué se le pregunta a cada uno. Todos tienen siempre algo que tocar, para que nadie delate su papel ---- */
function ask(G,i){
  const p=G.players[i],A=G.acts[i]||{},L=live(G),oth=L.filter(j=>j!==i);if(!p)return null;
  const R=(t,h,c,x)=>({t,h,c,x:x||null,sel:A.t==null?null:A.t,lock:!!A.lock});
  if(G.ph==='caza'&&G.hunt[0]===i)return R('Tu última flecha','¿A quién te llevas contigo?',oth,'No disparar');
  if(!p.alive)return null;
  if(G.ph==='noche'){
    if(isWolf(G,i)){const c=L.filter(j=>!isWolf(G,j));
      if(G.calm)return R('Os reconocéis en la sombra','Esta noche no hay ataque. Marca a quién vigilaréis primero.',c);
      const q=R('¿A quién devoráis?',G.sangre?'Luna de sangre: cada lobo ataca a quien marque.':wolves(G).length>1?'Poneos de acuerdo: ves lo que marca la manada.':'Elige a tu víctima.',c);
      q.marks={};wolves(G).forEach(w=>{if(w!==i&&G.acts[w]&&G.acts[w].t>=0)q.marks[G.acts[w].t]=(q.marks[G.acts[w].t]||'')+'🐺';});
      if(p.role==='alfa')q.save={on:!!A.save,can:!!G.bite,txt:G.bite?'Una vez por partida puedes morder en vez de matar.':'Ya has usado tu mordisco.',yes:'🩸 La víctima se volverá lobo',no:'Tocar para morder'};
      return q;}
    if(p.role==='vidente'){const s=(G.seer[i]||[]).map(x=>x.p);const c=oth.filter(j=>!s.includes(j));return R('¿A quién quieres mirar?','Sabrás al momento si es lobo.',c.length?c:oth);}
    if(p.role==='vigia')return R('¿Qué casa vigilas?','Por la mañana sabrás si esa persona salió.',oth);
    if(p.role==='curandera')return R('¿A quién proteges?',G.heal[i]!=null&&G.players[G.heal[i]].alive?`Anoche protegiste a ${nm(G,G.heal[i])}: hoy no puedes repetir.`:'Si los lobos van a por esa persona, vivirá.',L.filter(j=>j!==G.heal[i]));
    return R('¿De quién sospechas?','Con lo que digáis los vecinos saldrá el rumor de mañana.',oth);}
  if(G.ph==='bruja'){
    if(p.role==='bruja'){const v=G.nt.victim,q=R('¿Usas el veneno?',G.pot.death?'Toca a quien quieras envenenar, o guárdalo.':'Ya gastaste el veneno.',G.pot.death?oth:[],'No usar veneno');
      q.save={on:!!A.save,can:G.pot.life&&v>=0,txt:!G.pot.life?'Ya gastaste la poción de vida.':v>=0?`Los lobos han atacado a ${v===i?'ti':nm(G,v)}.`:'Los lobos no han atacado a nadie.',yes:'✅ Vas a salvarle',no:'Tocar para salvar'};return q;}
    return R('¿En quién confías más?','Tus vecinos hacen lo mismo ahora.',oth,'En nadie');}
  if(G.ph==='voto'){const c=(G.cand||L).filter(j=>j!==i),ob=evOn(G,'orden');return R(G.round===2?'Desempate: ¿a quién condenas?':'¿A quién condenas?',(evOn(G,'niebla')?'Con esta niebla, nadie sabrá a quién has votado.':'El voto se verá en la tele al final.')+(ob?' Hoy hay que votar a alguien.':''),c,ob&&c.length?null:'No votar a nadie');}
  if(G.ph==='juicio'&&i!==G.trial)return Object.assign(R(`¿Condenáis a ${nm(G,G.trial)}?`,'Decide la mayoría. Si hay empate, gana el perdón.',[G.trial],'🕊️ Perdonar'),{cl:'🔥 Condenar'});
  return null;}
function doSel(G,i,t){const q=ask(G,i);if(!q||q.lock)return false;t=+t;if(!(q.c.includes(t)||(t===-1&&q.x)))return false;(G.acts[i]=G.acts[i]||{}).t=t;return true;}
function doSave(G,i){const q=ask(G,i);if(!q||q.lock||!q.save||!q.save.can)return false;const a=G.acts[i]=G.acts[i]||{};a.save=!a.save;return true;}
function doLock(G,i){const q=ask(G,i);if(!q||q.lock)return false;const a=G.acts[i]=G.acts[i]||{};if(a.t==null){if(q.x)a.t=-1;else return false;}
  a.lock=true;
  if(G.ph==='noche'&&G.players[i].role==='vidente')(G.seer[i]=G.seer[i]||[]).push({p:a.t,w:isWolf(G,a.t),d:G.day});
  if(G.ph==='caza')hunterShot(G,i);
  return true;}

/* ---- noche ---- */
function startNight(G){G.day++;G.eclipse=!!G.calmNext;G.calm=(G.day===1&&!!G.opts.calma)||G.eclipse;G.sangre=!!G.bloodNext&&!G.calm;G.calmNext=G.bloodNext=false;G.nt=null;G.deaths=[];G.rumor=null;G.ev=null;G.trial=null;G.outs=[];setPh(G,'noche');}
function tally(list,w){const c={};list.forEach((t,k)=>{if(t!=null&&t>=0)c[t]=(c[t]||0)+(w?w[k]:1);});let m=0;Object.values(c).forEach(v=>{if(v>m)m=v;});return {c,m,top:Object.keys(c).filter(k=>c[k]===m).map(Number)};}
function endNight(G){
  const act=i=>G.acts[i],WL=wolves(G),W=WL.map(i=>act(i)&&act(i).t),t=tally(W);
  const victim=G.calm||!t.top.length?-1:t.top[rnd(t.top.length)];
  const extra=G.sangre?[...new Set(W.filter(x=>x!=null&&x>=0&&x!==victim))]:[];
  let healed=-1;G.vigT={};live(G).forEach(i=>{const p=G.players[i],a=act(i),ok=a&&a.lock&&a.t>=0;
    if(p.role==='curandera'){if(ok){healed=a.t;G.heal[i]=a.t;if(a.t!==i)G.outs.push(i);}else G.heal[i]=null;}
    if(p.role==='vidente'&&ok)G.outs.push(i);if(p.role==='vigia'&&ok)G.vigT[i]=a.t;});
  if(!G.calm)G.outs.push(...WL);
  const r=tally(live(G).filter(i=>!isWolf(G,i)&&!['vidente','curandera','vigia'].includes(G.players[i].role)).map(i=>act(i)&&act(i).t));
  if(r.top.length&&(r.m>1||Object.keys(r.c).length>1))G.rumor=r.top[rnd(r.top.length)];
  G.nt={victim,extra,healed,poison:-1,saved:false,bitten:-1};
  const al=WL.find(i=>G.players[i].role==='alfa');if(al!=null&&G.bite&&victim>=0&&act(al)&&act(al).save&&act(al).lock)G.nt.bite=al;
  const seen=live(G).filter(i=>G.players[i].role==='vidente').map(i=>(G.seer[i]||[]).find(x=>x.d===G.day)).filter(Boolean);
  if(seen.length)G.nt.seen=seen[0];
  const wi=G.players.findIndex(p=>p.role==='bruja'||p.was==='bruja');
  /* si las cartas no se enseñan al morir (o el alfa ha podido morder), el turno de la bruja se finge aunque ya no esté */
  if(!G.calm&&wi>=0&&(G.players[wi].alive||!G.opts.revelar))setPh(G,'bruja');else dawn(G);}
function endWitch(G){const wi=live(G).find(i=>G.players[i].role==='bruja');if(wi!=null){const a=G.acts[wi]||{};
    if(a.lock){if(a.save&&G.pot.life&&G.nt.victim>=0){G.pot.life=false;G.nt.saved=true;}if(a.t>=0&&G.pot.death){G.pot.death=false;G.nt.poison=a.t;}if(G.nt.saved||G.nt.poison>=0)G.outs.push(wi);}}
  dawn(G);}
function kill(G,i,why,out){if(!G.players[i]||!G.players[i].alive)return;G.players[i].alive=false;G.players[i].diedDay=G.day;out.push({p:i,why});if(G.players[i].role==='cazador')G.hunt.push(i);
  if(G.love&&G.love.includes(i)){const o=G.love[0]===i?G.love[1]:G.love[0];kill(G,o,'amor',out);}}
function dawn(G){const n=G.nt,D=[];
  Object.keys(G.vigT||{}).forEach(i=>(G.vig[i]=G.vig[i]||[]).push({p:G.vigT[i],s:G.outs.includes(G.vigT[i]),d:G.day}));
  if(n.victim>=0&&!n.saved&&n.victim!==n.healed){
    if(n.bite!=null&&!isWolf(G,n.victim)){const p=G.players[n.victim];p.was=p.role;p.role='lobo';p.bitDay=G.day;G.bite=false;n.bitten=n.victim;}
    else kill(G,n.victim,'lobos',D);}
  (n.extra||[]).forEach(v=>{if(v!==n.healed)kill(G,v,'lobos',D);});
  if(n.poison>=0)kill(G,n.poison,'veneno',D);
  G.deaths=D;G.hist.push({k:'noche',d:G.day,calm:G.calm,ecl:G.eclipse,blood:G.sangre,n,deaths:D.slice()});learn(G,D);G.after='dia';setPh(G,'amanecer');}
function afterDeaths(G){if(!wolves(G).length)G.hunt=[];if(checkWin(G)&&!G.hunt.length)return;if(G.hunt.length){if(live(G).length){setPh(G,'caza');return;}G.hunt=[];if(checkWin(G))return;}
  if(G.after==='dia'){if(pickEvent(G))setPh(G,'suceso');else setPh(G,'dia');}else startNight(G);}
function hunterShot(G,i){const a=G.acts[i],D=[];G.hunt.shift();if(a&&a.t>=0)kill(G,a.t,'flecha',D);G.hist.push({k:'flecha',d:G.day,by:i,deaths:D.slice()});G.deaths=D;G.shot={by:i,t:a?a.t:-1};learn(G,D);setPh(G,'amanecer');G.isShot=true;}
/* sucesos: ayudan un poco al bando que va perdiendo */
function pickEvent(G){G.ev=null;if(!G.opts.sucesos||G.day<2||Math.random()>.7)return false;const L=live(G),W=wolves(G),n=L.length;
  let c=['niebla','campana','orden'];if(n>=6)c.push('huellas','huellas');if(W.length>1&&W.length*4<=n)c.push('sangre');if(W.length*3>=n)c.push('eclipse','eclipse');
  c=c.filter(k=>!G.evs.includes(k));if(!c.length)return false;const k=c[rnd(c.length)];G.evs.push(k);G.ev={k};
  if(k==='huellas'){const w=W[rnd(W.length)],o=shuffle(L.filter(i=>!isWolf(G,i))).slice(0,2);G.ev.who=shuffle([w,...o]);G.players.forEach((p,b)=>{if(p.ai)G.ev.who.forEach(j=>{if(j!==b)G.sus[b][j]+=1.1;});});}
  if(k==='sangre')G.bloodNext=true;if(k==='eclipse')G.calmNext=true;G.hist.push({k:'suceso',d:G.day,ev:G.ev});return true;}

/* ---- día, votación y juicio ---- */
const weight=(G,i)=>G.players[i].role==='alcalde'?2:1;
function startVote(G,cand){G.cand=cand||null;G.round=cand?2:1;setPh(G,'voto');}
function endVote(G){
  const V=live(G).map(i=>({v:i,t:G.acts[i]&&G.acts[i].lock?G.acts[i].t:-1,w:weight(G,i)}));const t=tally(V.map(x=>x.t),V.map(x=>x.w)),blank=V.filter(x=>x.t<0).reduce((a,x)=>a+x.w,0);
  G.votes=V;G.last={votes:V,out:-1,wolf:null};G.deaths=[];G.res={out:-1,tie:false};
  if(!t.top.length||(blank>t.m&&!evOn(G,'orden')))G.res.why='blanco';
  else if(t.top.length>1){if(G.round===1){G.res.tie=true;G.res.cand=t.top;}else G.res.why='empate';}
  else if(G.opts.defensa&&V.length>2){G.res.out=t.top[0];G.res.trial=true;G.trial=t.top[0];}
  else execute(G,t.top[0]);
  G.hist.push({k:'voto',d:G.day,votes:V,fog:evOn(G,'niebla'),out:G.res.out,tie:G.res.tie,trial:!!G.res.trial,deaths:G.deaths.slice()});learnVotes(G,V);learn(G,G.deaths);
  G.after='noche';setPh(G,'recuento');}
function execute(G,i){G.res.out=i;G.res.role=G.players[i].role;const D=[];kill(G,i,'pueblo',D);G.deaths=D;if(G.last){G.last.out=i;G.last.wolf=isWolf(G,i);}}
function endTrial(G){const V=live(G).filter(i=>i!==G.trial).map(i=>({v:i,t:G.acts[i]&&G.acts[i].lock?(G.acts[i].t>=0?G.trial:-1):-2,w:weight(G,i)})),s=f=>V.filter(f).reduce((a,x)=>a+x.w,0),si=s(x=>x.t>=0),no=s(x=>x.t===-1);
  G.votes=V;G.deaths=[];G.res={out:-1,final:true,acc:G.trial,si,no,why:'perdon'};if(si>no)execute(G,G.trial);
  G.hist.push({k:'juicio',d:G.day,acc:G.trial,si,no,votes:V,out:G.res.out,deaths:G.deaths.slice()});learn(G,G.deaths);G.after='noche';setPh(G,'recuento');}
function afterCount(G){if(G.res.tie){startVote(G,G.res.cand);return;}if(G.res.trial){setPh(G,'defensa');return;}
  if(G.res.out>=0&&G.res.role==='bufon'){finish(G,'bufon',[G.res.out]);return;}
  afterDeaths(G);}
function checkWin(G){const L=live(G),W=wolves(G),all=f=>G.players.map((p,i)=>i).filter(f);
  if(!L.length){if(!G.hunt.length)finish(G,'nadie',[]);return true;}
  if(G.love&&L.length===2&&G.love.every(i=>G.players[i].alive)&&isWolf(G,G.love[0])!==isWolf(G,G.love[1])){if(!G.hunt.length)finish(G,'amor',G.love.slice());return true;}
  if(!W.length){if(!G.hunt.length)finish(G,'pueblo',all(i=>ROLES[G.players[i].role].team==='pueblo'));return true;}
  if(W.length*2>=L.length){if(!G.hunt.length)finish(G,'lobos',all(i=>isWolf(G,i)));return true;}
  return false;}
function finish(G,team,who){G.win={team,who};G.phase='over';G.ev=null;setPh(G,'fin');G.end=null;}

/* ---- paso del tiempo: devuelve true si ha cambiado algo ---- */
function need(G){ /* quién falta por actuar en esta fase */
  if(G.ph==='reparto')return G.players.map((p,i)=>i).filter(i=>!G.players[i].ai&&!G.ready[i]);
  if(G.ph==='caza')return G.hunt.slice(0,1);
  if(G.ph==='dia')return live(G).filter(i=>!G.players[i].ai&&!G.ready[i]);
  if(G.ph==='defensa')return [G.trial].filter(i=>!G.players[i].ai&&!G.ready[i]);
  if(['noche','bruja','voto','juicio'].includes(G.ph))return live(G).filter(i=>!(G.ph==='juicio'&&i===G.trial)&&!(G.acts[i]&&G.acts[i].lock));
  return [];}
function advance(G){switch(G.ph){
    case 'reparto':startNight(G);break;case 'noche':endNight(G);break;case 'bruja':endWitch(G);break;
    case 'amanecer':G.isShot=false;afterDeaths(G);break;case 'suceso':setPh(G,'dia');break;
    case 'caza':{const i=G.hunt[0];G.acts[i]={t:-1,lock:true};hunterShot(G,i);break;}
    case 'dia':startVote(G);break;case 'voto':endVote(G);break;case 'recuento':afterCount(G);break;
    case 'defensa':setPh(G,'juicio');break;case 'juicio':endTrial(G);break;default:return false;}return true;}
const MINT={reparto:1500,noche:9000,bruja:7000,caza:0,dia:12000,voto:3500,defensa:9000,juicio:3000};
/* off(i): el móvil de i está desconectado */
function stepRules(G,off,fast){if(G.phase!=='play'||G.left!=null)return false;const t=NOW(),el=t-G.t0;let ch=false,jump=false;
  Object.keys(G.bt||{}).forEach(k=>{const i=+k;if(!jump&&G.players[i].ai&&(fast||t>=G.bt[i])&&(G.players[i].alive||G.ph==='caza')){if(!(G.acts[i]&&G.acts[i].lock)&&ask(G,i)){const s=G.seq;
      /* los lobos bot esperan a que marque un lobo humano */
      if(!fast&&G.ph==='noche'&&isWolf(G,i)&&el<G.dur*700&&wolves(G).some(w=>!G.players[w].ai&&!off(w)&&!(G.acts[w]&&G.acts[w].lock)))return;
      botAct(G,i);ch=true;if(G.seq!==s)jump=true;}}});if(jump)return true;
  if(G.ph==='dia'||G.ph==='defensa')ch=botTalk(G,fast)||ch;
  if(t>=G.end){if(BOTPH.includes(G.ph))live(G).concat(G.ph==='caza'?G.hunt.slice(0,1):[]).forEach(i=>{const a=G.acts[i];if(a&&a.t!=null&&!a.lock)doLock(G,i);});if(NOW()>=G.end)advance(G);return true;}
  if(!TIMED.includes(G.ph)||fast){const min=fast?0:MINT[G.ph]||0;
    let N=need(G);if(el>G.dur*500)N=N.filter(i=>G.players[i].ai||!off(i));
    /* debate: basta con que casi todos los humanos vivos estén listos; sin humanos vivos, un rato de charla */
    if(G.ph==='dia'){const H=live(G).filter(i=>!G.players[i].ai);if(!H.length){if(fast||el>26000){advance(G);return true;}return ch;}const need1=Math.ceil(H.length*2/3);if(fast||(H.length-N.length>=need1&&el>=min)){advance(G);return true;}return ch;}
    if(!N.length&&(el>=min)){advance(G);return true;}}
  return ch;}
function addTime(G,s){if(G.end){if(G.left!=null)G.left+=s*1000;else G.end+=s*1000;G.dur+=s;}}
function pause(G){if(!G.end)return;if(G.left==null){G.left=Math.max(1000,G.end-NOW());G.pt=NOW();}else{const d=G.left,q=NOW()-(G.pt||NOW());G.t0=NOW()-(G.dur*1000-d);G.end=NOW()+d;G.left=null;Object.keys(G.bt||{}).forEach(k=>G.bt[k]+=q);if(G.bs)G.bs.q.forEach(x=>x[1]+=q);}}
const secs=G=>G.end==null?null:Math.max(0,(G.left!=null?G.left:G.end-NOW())/1000);

/* ===== BOTS: solo usan lo que su personaje sabe y lo que se ha dicho o visto en público ===== */
const pickW=a=>{const s=a.reduce((x,y)=>x+y[1],0);let r=Math.random()*s;for(const [k,w] of a){r-=w;if(r<=0)return k;}return a.length?a[a.length-1][0]:-1;};
const inLove=(G,a,b)=>!!(G.love&&a!==b&&G.love.includes(a)&&G.love.includes(b));
function susp(G,b,j){const p=G.players[b];if(j===b)return -99;if(inLove(G,b,j))return -50;let s=G.sus[b][j];
  if(isWolf(G,b)&&isWolf(G,j))s=-30;if(p.role==='gemelo'&&twin(G,b)===j)s=-25;if(p.role==='vidente'){const x=(G.seer[b]||[]).find(y=>y.p===j);if(x)s=x.w?40:-20;}
  if(p.role==='vigia'&&!G.claims[j]){const o=(G.vig[b]||[]).filter(y=>y.p===j);o.forEach(y=>s+=y.s?1.1:-.5);}return s;}
const noise=(G,b)=>[0,2.2,1,.35][G.players[b].ai]*(Math.random()-.5);
const mostSus=(G,b,c)=>c.map(j=>[j,susp(G,b,j)+noise(G,b)]).sort((x,y)=>y[1]-x[1])[0];
const accN=(G,j)=>live(G).filter(k=>G.acc[k]===j).length;
function botAct(G,b){const q=ask(G,b),p=G.players[b],lv=p.ai;if(!q)return;let t=-1;const c=q.c;
  if(G.ph==='noche'){
    if(isWolf(G,b)){const mate=wolves(G).filter(w=>w!==b&&G.acts[w]&&G.acts[w].t>=0).sort((x,y)=>G.players[x].ai-G.players[y].ai)[0];
      const c2=c.filter(j=>!inLove(G,b,j));const cc=c2.length?c2:c;
      const val=j=>1+(lv>1&&G.claims[j]?6*lv:0)+(lv>1&&G.mayor===j?4*lv:0)+(lv>1&&isWolf(G,G.acc[j]!=null?G.acc[j]:b)&&G.acc[j]!=null?2.2*lv:0)+(lv>1&&G.last&&G.last.votes.some(x=>x.v===j&&x.t>=0&&isWolf(G,x.t))?1.4*lv:0)+(lv>1&&G.last&&G.last.votes.filter(x=>x.t===j).length>1?-.8:0);
      if(mate!=null&&!G.sangre&&cc.includes(G.acts[mate].t)&&Math.random()<.9)t=G.acts[mate].t;
      else t=pickW((G.sangre&&mate!=null&&cc.length>1?cc.filter(j=>j!==G.acts[mate].t):cc).map(j=>[j,val(j)]));
      if(q.save&&q.save.can&&Math.random()<(G.day>=3?.6:.3)&&!G.claims[t])(G.acts[b]=G.acts[b]||{}).save=true;}
    else if(p.role==='curandera')t=pickW(c.map(j=>[j,1+(j===b?1.5:0)+(G.claims[j]?3:0)+(G.mayor===j?2:0)+(susp(G,b,j)<-1?1.5:0)]));
    else if(p.role==='vigia'){const s=(G.vig[b]||[]).map(x=>x.p);const m=mostSus(G,b,c.filter(j=>!s.includes(j)).length?c.filter(j=>!s.includes(j)):c);t=m?m[0]:-1;}
    else t=(mostSus(G,b,c)||[-1])[0];}
  else if(G.ph==='bruja'){if(p.role==='bruja'){if(q.save.can&&(G.nt.victim===b||G.claims[G.nt.victim]||G.mayor===G.nt.victim||Math.random()<.55))(G.acts[b]=G.acts[b]||{}).save=true;
      const m=c.length?mostSus(G,b,c):null;if(m&&m[1]>3.2)t=m[0];}
    else{const m=c.map(j=>[j,susp(G,b,j)]).sort((x,y)=>x[1]-y[1])[0];if(m)t=m[0];}}
  else if(G.ph==='caza'){const m=mostSus(G,b,c);if(m&&(m[1]>.3||Math.random()<.6))t=m[0];}
  else if(G.ph==='juicio'){const a=G.trial,s=susp(G,b,a),V=(G.last&&G.last.votes)||[],mine=V.find(x=>x.v===b);
    const bad=isWolf(G,b)?!isWolf(G,a)||Math.random()<.25:p.role==='bufon'?Math.random()<.5:s+noise(G,b)*.6+(mine&&mine.t===a?.9:0)>.75+(G.claims[a]?.9:0);t=bad&&!inLove(G,a,b)?a:-1;}
  else if(G.ph==='voto'){
    if(p.role==='bufon')t=c[rnd(c.length)];
    else{const s=c.map(j=>{const n=accN(G,j);return [j,isWolf(G,b)?(isWolf(G,j)?(n>live(G).length*.55?1:-9):n*(1.1+.25*lv)+G.sus[b][j]*.4+noise(G,b)):susp(G,b,j)+n*(lv>1?.45:.8)+noise(G,b)];}).sort((x,y)=>y[1]-x[1]);
      if(s[0]&&s[0][1]>-8)t=s[0][0];}}
  if(t==null||!(c.includes(t)||(t===-1&&q.x)))t=c.length&&!q.x?c[rnd(c.length)]:-1;
  doSel(G,b,t);doLock(G,b);}
/* lo que se dice en la plaza. k: acusa, confia, vidente (dice haber visto que t es lobo), vigia, pregunta, niega o dice */
const SAY={acusa:['Sospecho de {}.','Yo miraría a {}.','{} no me da buena espina.','Para mí es {}.','Me juego la cena a que es {}.','¿Nadie más desconfía de {}?'],
  confia:['Me fío de {}.','{} parece de los nuestros.','Pongo la mano en el fuego por {}.','A {} dejadle en paz.'],
  vidente:['Soy la vidente: ¡{} es lobo!','Lo he visto en mi bola: ¡{} es lobo!'],vigia:['Vigilo por las noches: {} salió de casa.','Anoche vi salir a {}. ¿Adónde ibas?'],
  pregunta:['¿Y tú qué dices, {}?','{}, ¿de quién sospechas?'],niega:['Os equivocáis de persona.','Yo no he sido, lo juro.','Mirad hacia otro lado, que aquí no hay lobo.','Si me echáis, mañana seréis uno menos.'],dice:['Aún no lo tengo claro.','No quiero acusar sin pruebas.','Prefiero escuchar un poco más.']};
function doSay(G,i,k,t,txt){t=+t;const P=G.players;if((G.ph!=='dia'&&!(G.ph==='defensa'&&i===G.trial))||!P[i]||!P[i].alive||!SAY[k])return false;const noT=k==='niega'||k==='dice';
  if(!noT&&(!P[t]||!P[t].alive||t===i))return false;
  const last=G.say.filter(s=>s.p===i).pop();if(last&&NOW()-last.at<1200&&!window.__fast)return false;
  const L=SAY[k];G.say.push({p:i,k,t:noT?-1:t,at:NOW(),x:(txt||L[rnd(L.length)]).replace('{}',nm(G,t))});if(G.say.length>40)G.say.shift();
  if(k==='confia'){if(G.acc[i]===t)delete G.acc[i];}else if(k==='acusa'||k==='vidente'||k==='vigia')G.acc[i]=t;
  if(k==='vidente'){G.claims[i]=(G.claims[i]||[]).concat(t);}
  live(G).forEach(b=>{if(!P[b].ai||b===i)return;const trust=Math.max(.15,Math.min(1.3,1-susp(G,b,i)*.22)),S=G.sus[b];
    if(k==='acusa')S[t]+=.45*trust;else if(k==='confia')S[t]-=.35*trust;else if(k==='vigia')S[t]+=.7*trust;else if(k==='niega')S[i]-=.2;
    else if(k==='vidente'){if(P[b].role==='vidente')S[i]+=9;else{const other=Object.keys(G.claims).some(j=>+j!==i&&P[j].alive);S[t]+=other?.8:1.5*trust;S[i]+=other?.7:-.4;}}
    if(t===b&&(k==='acusa'||k==='vidente'||k==='vigia'))S[i]+=.6;});
  /* un bot aludido contesta */
  if(!noT&&P[t].ai&&G.bs&&!window.__fast&&k!=='confia'&&(k==='pregunta'||Math.random()<[0,.35,.6,.75][P[t].ai])&&!G.bs.q.some(x=>x[0]===t&&x[2]))G.bs.q.push([t,NOW()+1500+Math.random()*1600,{by:i,k}]);
  return true;}
function botTalk(G,fast){
  if(!G.bs||G.bs.seq!==G.seq){G.bs={seq:G.seq,q:[],r:0};let t=NOW()+(G.ph==='defensa'?1800:4500);if(G.ph==='defensa'){if(G.players[G.trial].ai)G.bs.q.push([G.trial,t,{def:1}]);}else shuffle(live(G).filter(i=>G.players[i].ai)).forEach(b=>{G.bs.q.push([b,t]);t+=2600+Math.random()*2600;});}
  const Q=G.bs.q;let ch=false;Q.sort((a,b)=>a[1]-b[1]);
  while(Q.length&&(fast||NOW()>=Q[0][1])){const x=Q.shift();if(G.players[x[0]].alive){botSpeak(G,x[0],x[2]);ch=true;}if(!fast)break;}
  /* si el debate sigue, los bots vuelven a hablar de vez en cuando */
  if(!fast&&G.ph==='dia'&&!Q.length&&G.bs.r<4&&G.end-NOW()>15000){G.bs.r++;let t=NOW()+5000;const B=shuffle(live(G).filter(i=>G.players[i].ai));B.slice(0,Math.ceil(B.length/2)).forEach(b=>{Q.push([b,t+=4500+Math.random()*5000]);});}
  return ch;}
/* motivos para desconfiar de t: siempre hechos que todos han podido ver */
function reasons(G,b,t){const r=[],l=G.last,v=l&&l.votes&&!l.fog?l.votes.find(x=>x.v===t):null;
  if(G.acc[t]===b)r.push('{} me acusa para despistar.');
  if(v&&l.out>=0&&l.wolf===false&&v.t===l.out&&G.opts.revelar)r.push('Ayer {} votó contra un inocente.');
  if(v&&v.t===-1)r.push('Ayer {} no quiso votar a nadie. Raro.');
  if(v&&v.t===b)r.push('Ayer {} votó contra mí. ¿Por qué?');
  if(G.claims[t]&&Object.keys(G.claims).some(j=>+j!==t))r.push('Hay más de una vidente. Para mí miente {}.');
  if(G.rumor===t)r.push('El rumor del pueblo señala a {}, y yo me lo creo.');
  if(evOn(G,'huellas')&&G.ev.who.includes(t))r.push('Las huellas llevan a casa de {}.');
  if(accN(G,t)>1)r.push('Somos varios los que pensamos en {}.');
  if(G.say.length>6&&!G.say.some(s=>s.p===t))r.push('{} no ha dicho ni palabra hoy.');
  return r;}
function accuse(G,b,t){const r=reasons(G,b,t);doSay(G,b,'acusa',t,r.length&&Math.random()<.35+.2*G.players[b].ai?r[rnd(r.length)]:null);}
function botSpeak(G,b,x){const p=G.players[b],W=isWolf(G,b),c=live(G).filter(j=>j!==b);if(!c.length)return;x=x||{};
  const seenW=p.role==='vidente'?(G.seer[b]||[]).filter(y=>y.w&&G.players[y.p].alive)[0]:null;
  if(x.def){if(seenW){doSay(G,b,'vidente',seenW.p);return;}doSay(G,b,'niega',-1,p.role==='bufon'?'Vale, quizá tengáis razón. ¿O no?':p.role==='vidente'?'¡No! Soy la vidente. Me necesitáis.':p.role==='cazador'?'Cuidado: si caigo, no caeré en soledad.':W&&p.ai===3&&Math.random()<.4?'¡No! Soy la vidente. Me necesitáis.':null);return;}
  if(x.k&&x.k!=='pregunta'){ /* responde a quien le acusa */
    if(seenW&&(x.by===seenW.p||Math.random()<.6)){doSay(G,b,'vidente',seenW.p);return;}
    if(x.k==='vidente'&&p.role==='vidente'){doSay(G,b,'acusa',x.by,'¡Mentira! La vidente soy yo. {} os engaña.');return;}
    if(x.k==='vigia'&&['vidente','curandera','bruja'].includes(p.role)){doSay(G,b,'niega',-1,'Salí, sí, pero para ayudar. No puedo decir más.');return;}
    if(c.includes(x.by)&&!inLove(G,b,x.by)&&!(W&&isWolf(G,x.by))&&susp(G,b,x.by)>.2&&Math.random()<.5){doSay(G,b,'acusa',x.by,['¿Yo? Qué casualidad que lo digas tú, {}.','Mucha prisa tiene {} por acusarme.'][rnd(2)]);return;}
    doSay(G,b,'niega',-1);return;}
  if(seenW&&Math.random()<(accN(G,b)?.8:[0,.4,.45,.55][p.ai])&&!(G.claims[b]||[]).includes(seenW.p)){doSay(G,b,'vidente',seenW.p);return;}
  if(p.role==='vigia'){const y=(G.vig[b]||[]).filter(z=>z.s&&z.d===G.day&&G.players[z.p].alive)[0];if(y&&!G.say.some(s=>s.p===b&&s.k==='vigia')&&Math.random()<.65){doSay(G,b,'vigia',y.p);return;}}
  if(W){const v=c.filter(j=>!isWolf(G,j)&&!inLove(G,b,j));if(!v.length){doSay(G,b,'dice',-1);return;}
    const cl=v.filter(j=>G.claims[j]);if(!x.k&&p.ai>1&&!G.claims[b]&&Math.random()<(cl.length?.45+p.ai*.12:G.day>1?.09*p.ai:0)){doSay(G,b,'vidente',(cl.length?cl:v)[0]);return;}
    const m=v.map(j=>[j,G.sus[b][j]+accN(G,j)*.6+(p.ai>1?reasons(G,b,j).length*.3:0)+Math.random()]).sort((x,y)=>y[1]-x[1])[0];if(Math.random()<.14&&v.length>1)doSay(G,b,'confia',m[0]);else accuse(G,b,m[0]);return;}
  if(p.role==='bufon'){doSay(G,b,Math.random()<.4&&G.day>1?'vidente':'acusa',c[rnd(c.length)]);return;}
  const good=c.map(j=>[j,susp(G,b,j)]).sort((x,y)=>x[1]-y[1])[0];
  if(!x.k&&good[1]<-1&&good[1]>-40&&Math.random()<.3){doSay(G,b,'confia',good[0]);return;}
  const m=mostSus(G,b,c);if(!m||(m[1]<.35&&Math.random()<.7)){if(!x.k&&Math.random()<.5)doSay(G,b,'pregunta',c[rnd(c.length)]);else doSay(G,b,'dice',-1);return;}accuse(G,b,m[0]);}
/* los bots aprenden de las cartas que se enseñan al morir y de lo que votó cada uno */
function learn(G,D){if(!G.opts.revelar)return;D.forEach(d=>{const w=isWolf(G,d.p),fog=evOn(G,'niebla');live(G).forEach(b=>{if(!G.players[b].ai)return;live(G).forEach(j=>{if(j===b)return;
      if(!fog&&G.ph!=='noche'&&G.ph!=='bruja'&&G.votes.some(x=>x.v===j&&x.t===d.p))G.sus[b][j]+=w?-1.1:.5;
      (G.claims[j]||[]).forEach(t=>{if(t===d.p)G.sus[b][j]+=w?-6:6;});});});
    if(G.claims[d.p]&&G.players[d.p].role==='vidente')G.claims[d.p].forEach(t=>{if(G.players[t].alive)live(G).forEach(b=>G.sus[b][t]+=8);});});}
function learnVotes(G,V){if(G.last)G.last.fog=evOn(G,'niebla');if(evOn(G,'niebla'))return;V.forEach(x=>{if(x.w>1&&x.t>=0)G.mayor=x.v;});live(G).forEach(b=>{if(!G.players[b].ai)return;V.forEach(x=>{if(x.t===b)G.sus[b][x.v]+=.5;if(x.w>1&&x.t>=0&&x.v!==b)G.sus[b][x.v]-=3;});});}

/* ---- lo que sabe cada uno (para su móvil) ---- */
function knows(G,i){const p=G.players[i],K={};G.players.forEach((q,j)=>{if(!q.alive&&G.opts.revelar)K[j]=q.role;});if(!p)return K;K[i]=p.role;
  if(isWolf(G,i))G.players.forEach((q,j)=>{if(isWolf(G,j))K[j]=q.role;});
  if(p.role==='gemelo'){const t=twin(G,i);if(t>=0&&!K[t])K[t]='gemelo';}
  if(G.phase==='over'||(!p.alive&&G.opts.fantasmas&&!G.hunt.includes(i)))G.players.forEach((q,j)=>K[j]=q.role);return K;}
