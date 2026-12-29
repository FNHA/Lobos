/* ===== TELE ===== menú, plaza, narración y anfitrión de los móviles ===== */
let G=null,ROOM=null;
const UI={modal:null,menu:null,cues:[],seq:null,off:null,solo:false},PAD={on:false,local:false,state:null};
const LOB={};/* pid -> {name,look,at} */
const put=(el,h)=>{if(el&&el.__h!==h){el.__h=h;el.innerHTML=h;}};
const plu=(n,a,b)=>n===1?a:b;
/* ---------- menú ---------- */
const DEFO={calma:1,revelar:1,fantasmas:1,ritmo:'normal',debate:180,baraja:'clasica',lobos:0,flechazo:0,sucesos:0,defensa:0};
function menuInit(){let m=null;try{m=JSON.parse(localStorage.getItem('lobos-menu')||'null');}catch(e){}m=m||{};UI.menu={bots:m.bots==null?0:m.bots,lvl:m.lvl||2,opts:Object.assign({},DEFO,m.opts),solo:Math.max(4,Math.min(12,m.solo||8))};if(UI.menu.opts.custom)UI.menu.opts.baraja='mia';delete UI.menu.opts.custom;}
function menuSave(){try{localStorage.setItem('lobos-menu',JSON.stringify(UI.menu));}catch(e){}}
const phoneUp=pid=>pid==='local'||!!(ROOM&&ROOM.phones().some(p=>p.peer===pid));
/* ausente: lleva un rato sin dar señales (tras recargar la tele, los móviles tardan unos segundos en volver) */
const UP={},BOOT=Date.now();const away=(pid,ms)=>{if(phoneUp(pid)){UP[pid]=Date.now();return false;}return Date.now()-(UP[pid]||BOOT)>(ms||12000);};
function lobSync(){if(!ROOM)return;ROOM.phones().forEach(p=>{const n=String(p.presence.name||'').trim().slice(0,14);if(!n)return;let L=LOB[p.peer];if(!L){if(Object.keys(LOB).length>=MAXP)return;const used=Object.values(LOB).map(x=>x.look);L=LOB[p.peer]={look:[...Array(12).keys()].find(i=>!used.includes(i)),t0:Date.now()};if(!G)play('tambor',.7);}const w=p.presence.look;if(Number.isInteger(w)&&w>=0&&w<12&&w!==L.look&&!Object.keys(LOB).some(k=>k!==p.peer&&LOB[k].look===w))L.look=w;L.name=n;L.at=Date.now();});
  Object.keys(LOB).forEach(k=>{if(!phoneUp(k)&&Date.now()-LOB[k].at>90000)delete LOB[k];});}
/* anfitrión: el primer móvil que entró; maneja la tele desde el sofá */
function setHost(k){UI.host=k;try{localStorage.setItem('lobos-host',k);}catch(e){}}
function hostPid(){if(UI.host===undefined)try{UI.host=localStorage.getItem('lobos-host');}catch(e){UI.host=null;}if(UI.host&&!away(UI.host,45000))return UI.host;const k=Object.keys(LOB).filter(p=>phoneUp(p)).sort((a,b)=>LOB[a].t0-LOB[b].t0)[0]||null;if(k)setHost(k);return k;}
function roster(){const H=Object.keys(LOB).sort((a,b)=>LOB[a].t0-LOB[b].t0),seen={},pl=H.map(k=>{let n=LOB[k].name,q=2;while(seen[n.toLowerCase()])n=LOB[k].name+' '+q++;seen[n.toLowerCase()]=1;return {name:n,pid:k,ai:0,look:LOB[k].look,color:COLORS[LOB[k].look]};});
  const free=[...Array(12).keys()].filter(i=>!pl.some(p=>p.look===i)),nb=Math.min(UI.menu.bots,MAXP-pl.length);for(let i=0;i<nb;i++){const k=free[i];let n=BOTNAMES[k];while(seen[n.toLowerCase()])n+=' bot';pl.push({name:n,pid:null,ai:UI.menu.lvl,look:k,color:COLORS[k]});}return pl;}
const PRE=[['clasica','Clásica'],['completa','Completa'],['caos','Caos'],['mia','A mi gusto']],PRED={clasica:'Lobos, vidente y poco más. Ideal para empezar.',completa:'Todos los personajes, con lobo alfa, alcalde, vigía y gemelos.',caos:'Con bufón, dos enamorados y un suceso casi cada día.',mia:'Elige tú los personajes.'};
const deckTxt=(d,n)=>{const sp=Object.values(d).reduce((a,b)=>a+b,0),al=n-sp;return RK.filter(k=>d[k]).map(k=>`${ROLES[k].e}${d[k]>1?' '+d[k]:''} ${k==='lobo'&&d[k]>1?'lobos':k==='gemelo'?'gemelos':ROLES[k].n.toLowerCase()}`).join(', ')+(al>0?`, 🌾${al>1?' '+al:''} ${plu(al,'aldeano','aldeanos')}`:'');};
function presets(){return `<div class="mline"><b>Baraja</b><span class="seg">${PRE.map(([v,l])=>`<button data-act="pre" data-v="${v}" class="${UI.menu.opts.baraja===v?'on':''}">${l}</button>`).join('')}</span></div>`;}
function deckChips(n){const o=UI.menu.opts,d=deckOf(n,o);
  return `${presets()}<p class="sub">${o.baraja==='mia'?'':PRED[o.baraja]+' '}Con ${n}: ${deckTxt(d,n)}.</p>
   <details class="more"${UI.det==='pers'?' open':''}><summary data-act="more" data-k="pers">🎭 Personajes y reglas extra</summary>
   <div class="wolfn"><button class="mini" data-act="dw" data-d="-1">−</button><span>🐺 ${deckWolves(d)} ${plu(deckWolves(d),'lobo','lobos')}</span><button class="mini" data-act="dw" data-d="1">+</button></div>
   <div class="deck">${SPEC.map(k=>`<button class="rchip${d[k]?' on':''}" style="--rc:${ROLES[k].c}" data-act="dk" data-k="${k}" title="${ROLES[k].d}">${ROLES[k].e} ${k==='gemelo'?'Gemelos':ROLES[k].n}</button>`).join('')}</div>
   <div class="deck ex">${[['flechazo','💘 Flechazo','#ff5a7a','Dos personas al azar se enamoran: si una muere, la otra también.'],['sucesos','🌩️ Sucesos','#8fb4ff','Algunas mañanas pasa algo: niebla, huellas, eclipse, luna de sangre…'],['defensa','⚖️ Última defensa','#ffb35a','El más votado se defiende y el pueblo decide: condena o perdón.']].map(([k,l,c,t])=>`<button class="rchip${o[k]?' on':''}" style="--rc:${c}" data-act="ex" data-k="${k}" title="${t}">${l}</button>`).join('')}</div></details>`;}
const seg=(id,vals)=>`<span class="seg">${vals.map(([v,l])=>`<button data-act="op" data-id="${id}" data-v="${v}" class="${String(UI.menu.opts[id])===String(v)?'on':''}">${l}</button>`).join('')}</span>`;
function qrOf(text){try{const q=qrcode(0,'L');q.addData(text);q.make();const n=q.getModuleCount();let d='';for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(q.isDark(r,c))d+=`M${c+3},${r+3}h1v1h-1z`;return `<svg viewBox="0 0 ${n+6} ${n+6}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;}catch(e){return '';}}
function qrStatus(){if(navigator.onLine===false)return '📴 Sin internet: los móviles no pueden conectarse';if(!NET.links.some(x=>x==='up'))return '⏳ Conectando…';return NET.phones?`✅ ${NET.phones} ${plu(NET.phones,'móvil conectado','móviles conectados')}`:'✅ Listo: escanead el código';}
const WEB=/^https?:/.test(location.protocol)&&(!!window.__BUILD||!!window.__MQTT);
function menuHTML(){const pl=roster(),n=pl.length,m=UI.menu,err=deckErr(n,deckOf(Math.max(n,MINP),m.opts))||deckErr(n,deckOf(n,m.opts)),sv=hasSave();
  return `<div class="mleft card"><h1>Lobos y<br>Aldeanos</h1>${UI.det?'':`<p class="lead">${GAME.sub}</p>`}
   <div class="mline"><b>🤖 Bots</b><span class="step"><button class="mini" data-act="bot" data-d="-1">−</button><b>${m.bots}</b><button class="mini" data-act="bot" data-d="1">+</button></span><span class="seg">${[[1,'fácil'],[2,'medio'],[3,'difícil']].map(([v,l])=>`<button data-act="lvl" data-v="${v}" class="${m.lvl===v?'on':''}">${l}</button>`).join('')}</span></div>
   ${deckChips(Math.max(n,MINP))}
   <details class="more"${UI.det==='opc'?' open':''}><summary data-act="more" data-k="opc">⚙️ Tiempos y opciones</summary>
   <div class="mline"><b>Debate</b>${seg('debate',[[120,'2 min'],[180,'3 min'],[300,'5 min'],[600,'10 min']])}</div>
   <div class="mline"><b>Ritmo</b>${seg('ritmo',[['rapido','rápido'],['normal','normal'],['calma','con calma']])}</div>
   <div class="mline"><b>Primera noche</b>${seg('calma',[[1,'sin ataque'],[0,'con ataque']])}</div>
   <div class="mline"><b>Al morir</b>${seg('revelar',[[1,'se ve la carta'],[0,'queda en secreto']])}</div>
   <div class="mline"><b>Los muertos</b>${seg('fantasmas',[[1,'lo ven todo'],[0,'no ven nada']])}</div></details></div>
  <div class="mgo"><button class="btn pri big" data-act="start"${err?' disabled':''}>🌙 Empezar con ${n}</button>${err?`<p class="err">${err}</p>`:''}<div class="row">${sv?'<button class="btn" data-act="continue">↩ Continuar</button>':''}<button class="btn" data-act="solo">🎮 Jugar solo</button><button class="btn" data-act="rules">❓ Reglas</button></div><div id="offl">${typeof offHTML==='function'?offHTML():''}</div></div>
  <div class="mqr card">${WEB?`<h3>📱 Entrad con el móvil</h3><div class="qrbox">${qrOf(joinURL())}</div><p id="qrst">${qrStatus()}</p>`:'<h3>📱 Con amigos</h3><p>En esta versión no se pueden conectar móviles. Para jugar juntos hace falta la web publicada.</p><p>Aquí puedes probarlo solo, contra bots.</p>'}</div>`;}
/* menú en vertical (alguien lo abre en el teléfono sin tele) */
function menuPor(){const m=UI.menu,sv=hasSave(),n=m.solo;return `<h1>Lobos y Aldeanos</h1><div class="card pc"><p>${GAME.sub}</p>${sv?'<button class="btn pri big" data-act="continue">↩ Continuar la partida</button>':''}<button class="btn big${sv?'':' pri'}" data-act="solo">🎮 Jugar solo contra ${n-1} bots</button>
  <div class="mline mc"><b>Jugadores</b><span class="step"><button class="mini" data-act="sn" data-d="-1">−</button><b>${n}</b><button class="mini" data-act="sn" data-d="1">+</button></span></div>
  <div class="mline mc"><b>Bots</b><span class="seg">${[[1,'fácil'],[2,'medio'],[3,'difícil']].map(([v,l])=>`<button data-act="lvl" data-v="${v}" class="${m.lvl===v?'on':''}">${l}</button>`).join('')}</span></div></div>
  <div class="card pq">${deckChips(n)}</div><div class="card pc"><h3>📺 Con amigos</h3><p>${WEB?'Abre esta página en el ordenador conectado a la tele. Saldrá un código QR y cada uno entra con su móvil.':'Hace falta la web publicada, abierta en la tele.'}</p></div><button class="btn big" data-act="rules">❓ Reglas y personajes</button>`;}
/* ---------- partida ---------- */
function newGame(pl){G=newState(pl,UI.menu.opts);UI.modal=null;UI.seq=null;UI.story=false;changed();}
function hasSave(){try{const s=JSON.parse(localStorage.getItem(KEY())||'null');return s&&s.v===2&&s.phase==='play'&&s.ph?s:null;}catch(e){return null;}}
function save(){if(!G)return;try{if(G.phase==='over')localStorage.removeItem(KEY());else localStorage.setItem(KEY(),JSON.stringify(G));}catch(e){}}
function resume(s){G=s;UI.modal=null;UI.seq=null;PAD.local=G.players.some(p=>p.pid==='local');if(G.end){const l=G.left!=null?G.left/1000:G.dur;G.t0=NOW()-(G.dur-l)*1000;G.end=NOW()+l*1000;G.left=null;Object.keys(G.bt||{}).forEach(k=>G.bt[k]=NOW()+2000+Math.random()*6000);}G.bs=null;changed();}
function changed(){save();phaseFx();render();pushState();}
const el=()=>G.left!=null?G.dur-G.left/1000:(NOW()-G.t0)/1000;
const VT=.55,cntAt=()=>1.6+G.votes.length*VT+1.1;
/* la tele cuenta las muertes con suspense: hasta entonces nadie, tampoco los móviles, lo ve */
function hidden(i){if(!G.deaths.some(d=>d.p===i))return false;if(G.ph==='amanecer')return el()<(G.isShot?2:3.4);if(G.ph==='recuento')return el()<cntAt();return false;}
const humansOut=()=>G&&G.phase==='play'&&G.players.some(p=>!p.ai)&&!G.players.some((p,i)=>!p.ai&&(p.alive||G.hunt.includes(i)));
const posOf=i=>{const s=spots(G.players.length)[i];return {x:s.x,y:s.y-70*s.s};};
const seenAlive=i=>G.players[i].alive||hidden(i);
const shownRole=i=>G.phase==='over'||(!seenAlive(i)&&(G.opts.revelar))||(G.ph==='recuento'&&G.res.out===i&&G.res.role==='bufon'&&!hidden(i))?G.players[i].role:null;
const cn=i=>`<b style="color:${shade(G.players[i].color,.35)}">${esc(nm(G,i))}</b>`;
const era=i=>G.opts.revelar?` Era ${ROLES[G.players[i].role].n.toLowerCase()}${G.players[i].bitDay?' (antes, '+ROLES[G.players[i].was].n.toLowerCase()+')':''} ${ROLES[G.players[i].role].e}`:'';
const rolVoz=i=>{const r=G.players[i].role;if(G.opts.revelar&&r!=='cazador'&&r!=='bufon')say('rol_'+(wolfRole(r)?'lobo':r));};
/* lo que pasa en la tele al cambiar de fase: voz, sonidos y momentos programados */
function phaseFx(){if(!G||UI.seq===G.seq)return;UI.seq=G.seq;const C=[],D=G.deaths||[],ph=G.ph;UI.tick=0;const at=(t,f)=>C.push([t,f]),love=D.some(d=>d.why==='amor');
  const souls=()=>D.forEach((d,k)=>setTimeout(()=>{const p=posOf(d.p);if(d.why==='veneno')fxAdd('veneno',p);if(d.why==='amor')fxAdd('corazon',p);fxAdd('alma',p);},k*350+500));
  if(ph==='reparto')at(.4,()=>say('intro'));
  if(ph==='noche'){if(!G.eclipse)play(G.day%2?'lobo1':'lobo2',.6);at(1.8,()=>G.eclipse?say('nocheeclipse'):G.calm?say('noche0'):G.sangre?say('nochesangre'):sayOne('noche',5));}
  if(ph==='bruja'){play('caldero',.55);at(.6,()=>say('bruja'));}
  if(ph==='amanecer'){if(G.isShot){const s=G.shot;at(1.5,()=>{if(s.t>=0){const a=posOf(s.by),b=posOf(s.t);fxAdd('flecha',{x:a.x,y:a.y,x2:b.x,y2:b.y});}});at(2,()=>{play('golpe',.9);souls();});if(D.length)at(3.6,()=>rolVoz(D[0].p));}
    else if(!D.length){at(.3,()=>play('s_alivio',.6));at(1,()=>sayOne('nadie',3));}
    else{at(.5,()=>D.length>1&&!love?say('varios'):sayOne('muerte',4));at(3.35,()=>{play('golpe',.9);play('s_muerte',.55);play('cuervos',.5);if(D.some(d=>d.why==='lobos'))fxAdd('garra');fxAdd('cuervos');souls();});if(D.length===1)at(5.1,()=>rolVoz(D[0].p));}
    if(love)at(6.4,()=>say('amor'));}
  if(ph==='suceso'){play('s_suceso',.7);const k=G.ev.k;if(k==='sangre'||k==='niebla')play('trueno',.6);if(k==='sangre')fxAdd('rayo');at(1,()=>say('ev_'+k));}
  if(ph==='caza')at(.2,()=>{play('rumor',.7);say('cazador');});
  if(ph==='dia'){const L=live(G).length;at(.5,()=>L<=4&&!UI.few?(UI.few=1,say('pocos')):sayOne('debate',4));}
  if(ph==='voto'){play('metal',.7);at(.7,()=>G.round===2?say('empate'):sayOne('voto',2));}
  if(ph==='defensa'){play('tambor',.7);at(.3,()=>say('defensa'));}
  if(ph==='juicio'){play('metal',.6);at(.4,()=>say('juicio'));}
  if(ph==='recuento'){const r=G.res;if(!evOn(G,'niebla')||r.final)G.votes.forEach((v,k)=>at(1.6+k*VT,()=>play('tambor',.55)));at(cntAt(),()=>{if(r.tie||r.trial){play('metal',.6);return;}if(r.out<0){say(r.final?'perdon':'absuelto');play('s_alivio',.5);return;}play('golpe',1);play('s_muerte',.45);fxAdd('llama',{x:posOf(r.out).x,y:posOf(r.out).y+50});souls();const w=wolfRole(r.role);
      UI.cues.push([el()+1.3,()=>r.role==='bufon'?0:!G.opts.revelar?say('oculto'):sayOne(w?'lobo':'inocente',2)]);if(!w&&!love)UI.cues.push([el()+4.4,()=>rolVoz(r.out)]);if(love)UI.cues.push([el()+5.2,()=>say('amor')]);});}
  if(ph==='fin'){const t=G.win.team;UI.few=0;at(.2,()=>play({pueblo:'s_pueblo',lobos:'s_lobos',amor:'s_amor',bufon:'s_bufon',nadie:'s_muerte'}[t],.8));at(1.6,()=>{if(t==='lobos')play('lobo2',.6);say(t==='bufon'?'bufon':'gana'+t);});
    if(t==='pueblo')at(.4,()=>fxAdd('fuegos'));if(t==='bufon'||t==='pueblo')at(.6,()=>fxAdd('confeti'));if(t==='amor')at(.4,()=>G.win.who.forEach(i=>fxAdd('corazon',Object.assign({d:7000},posOf(i)))));score();}
  UI.cues=C;[2.05,3.5,cntAt()+.05].forEach(t=>UI.cues.push([t,()=>pushState()]));}
function tick(){if(!G||UI.modal==='menu')return;
  if(G.phase==='play'&&!UI.modal){const s=G.seq;let ch=false;/* cámara rápida cuando ya no queda ninguna persona viva */const tb=G.turbo&&humansOut()&&G.left==null&&el()>({noche:1.6,bruja:.6,amanecer:5,dia:1.4,voto:.8,recuento:cntAt()+2.2,suceso:3,defensa:1,juicio:.8,caza:1}[G.ph]||1);try{if(tb)stepRules(G,()=>false,true);if(tb&&G.seq===s&&TIMED.includes(G.ph))advance(G);if(!tb)ch=stepRules(G,i=>!phoneUp(G.players[i].pid),window.__fast);}catch(e){console.error(e);}if(G.seq!==s){changed();}else if(ch){save();pushState();}}
  if(window.__fast)return;
  const t=el();UI.cues=UI.cues.filter(c=>{if(t>=c[0]&&G.left==null){try{c[1]();}catch(e){console.error(e);}return false;}return true;});
  const l=secs(G);if(l!=null&&l<=5&&l>0&&G.left==null&&['noche','bruja','voto','caza','dia','juicio'].includes(G.ph)&&UI.tick!==Math.ceil(l)){UI.tick=Math.ceil(l);if(UI.tick===5)play('reloj',.6);}
  render();}
setInterval(tick,window.__fast?3:200);
/* marcador entre partidas (solo personas) */
function score(){if(UI.scored===G.id)return;UI.scored=G.id;let M={};try{M=JSON.parse(localStorage.getItem('lobos-marcador')||'{}');}catch(e){}G.players.forEach((p,i)=>{if(p.ai)return;const r=M[p.name]=M[p.name]||{w:0,g:0};r.g++;if(G.win.who.includes(i))r.w++;});UI.mark=M;try{localStorage.setItem('lobos-marcador',JSON.stringify(M));}catch(e){}}
/* ---------- texto grande ---------- */
const banner=()=>{const b=bannerTxt();if(!PAD.local)return b;const f=x=>x.replace('Mirad vuestra carta','Mira tu carta').replace('Cada uno en su móvil, y sin que nadie más la vea.','Mantén pulsada la carta y descubre quién eres.').replace(' Contestad todos en el móvil.',' Elige con calma.').replace('Votad en el móvil.','Vota.').replace('Los demás, contestad también.','Tú, contesta también.').replace('Hablad, acusad y defendeos.','Acusa, pregunta y defiéndete.');return b.map(f);};
function bannerTxt(){const t=el(),D=G.deaths||[],ph=G.ph;
  const why={lobos:'ha caído en las garras de los lobos.',veneno:'ha muerto envenenado.',amor:'ha muerto de amor.',flecha:'recibe la última flecha.'};
  if(ph==='reparto')return ['Mirad vuestra carta','Cada uno en su móvil, y sin que nadie más la vea.'];
  if(ph==='noche')return [`Noche ${G.day}`,(G.eclipse?'Eclipse: los lobos no pueden atacar.':G.calm?'Los lobos se reconocen, pero hoy no atacan.':G.sangre?'Luna de sangre: cada lobo caza por su cuenta.':'Los lobos eligen víctima.')+' Contestad todos en el móvil.'];
  if(ph==='suceso'){const E=EVENTS[G.ev.k];return [`${E.e} ${E.n}`,evTxt()];}
  if(ph==='defensa')return ['La defensa',`${cn(G.trial)} tiene la palabra. Los demás, silencio.`];
  if(ph==='juicio')return ['El juicio',`¿Condena o perdón para ${cn(G.trial)}? Votad en el móvil.`];
  if(ph==='bruja')return ['El caldero hierve','La bruja decide. Los demás, contestad también.'];
  if(ph==='amanecer'){if(G.isShot){const s=G.shot;return ['La última flecha',t<2?`${cn(s.by)} tensa el arco…`:s.t<0?`${cn(s.by)} baja el arco y no dispara.`:D.map(d=>`${cn(d.p)} ${why[d.why]}${era(d.p)}`).join('<br>')];}
    if(!D.length)return ['Amanece','Esta noche no ha muerto nadie.'];return ['Amanece',t<3.4?'Falta alguien en la plaza…':D.map(d=>`${cn(d.p)} ${d.why==='veneno'?'ha amanecido sin vida.':why[d.why]}${era(d.p)}`).join('<br>')];}
  if(ph==='caza')return ['Un último disparo',`${cn(G.hunt[0])} era quien cazaba. Elige en su móvil a quién se lleva.`];
  if(ph==='dia')return [`Día ${G.day}`,(G.rumor!=null&&G.players[G.rumor].alive?`Rumor del pueblo: algo raro pasa con ${cn(G.rumor)}. `:'')+(G.ev?`${EVENTS[G.ev.k].e} ${G.ev.k==='huellas'?evTxt():EVENTS[G.ev.k].n+'.'} `:'')+(G.ev&&G.ev.k==='huellas'?'':'Hablad, acusad y defendeos.')];
  if(ph==='voto')return [G.round===2?'Desempate':'Votación',G.round===2?`Entre ${G.cand.map(cn).join(' y ')}.`:'¿A quién condena el pueblo? Votad en el móvil.'];
  if(ph==='recuento'){const r=G.res;if(t<cntAt())return r.final?['Veredicto','Veamos qué decide el pueblo…']:['Recuento',evOn(G,'niebla')?'La niebla esconde los votos…':'Veamos quién ha votado a quién…'];if(r.trial)return ['Al estrado',`${cn(r.out)} es la persona más votada. Que se defienda.`];if(r.final&&r.out<0)return ['Perdón',`${cn(r.acc)} se salva: ${r.si} a favor de condenar, ${r.no} de perdonar.`];if(r.tie)return ['Empate',`Entre ${r.cand.map(cn).join(' y ')}. Se vota otra vez.`];if(r.out<0)return ['Sin condena',r.why==='blanco'?'El voto en blanco pesa más que las acusaciones.':r.why==='empate'?'Nuevo empate. Hoy nadie va a la hoguera.':'Nadie va a la hoguera.'];
    return [r.role==='bufon'?'¡Era el bufón!':'Sentencia',`El pueblo condena a ${cn(r.out)}.${era(r.out)}`+D.slice(1).map(d=>`<br>${cn(d.p)} ${why[d.why]}${era(d.p)}`).join('')];}
  if(ph==='fin'){const w=G.win;return [{pueblo:'Gana el pueblo',lobos:'Ganan los lobos',bufon:'Gana el bufón',amor:'Gana el amor',nadie:'No queda nadie'}[w.team],w.who.length?w.who.map(cn).join(', '):'El viento cruza una aldea vacía.'];}
  return ['',''];}
const evTxt=()=>G.ev.k==='huellas'?`Entre ${cn(G.ev.who[0])}, ${cn(G.ev.who[1])} y ${cn(G.ev.who[2])} hay al menos un lobo.`:EVENTS[G.ev.k].d;
function story(){const L=[];const T=a=>a.map(d=>nm(G,d.p)+({veneno:' (veneno)',amor:' (de amor)',flecha:' (flecha)'}[d.why]||'')).join(', ');
  G.hist.forEach(h=>{if(h.k==='noche'){const n=h.n,b=[];if(h.ecl)b.push('con el eclipse, los lobos no atacan');else if(h.calm)b.push('los lobos no atacan');else if(n.victim>=0)b.push(`los lobos van a por <b>${esc(nm(G,n.victim))}</b>`);else b.push('los lobos no se deciden');if(n.extra&&n.extra.length)b.push(`y también a por ${n.extra.map(v=>esc(nm(G,v))).join(' y ')}`);if(n.bitten>=0)b.push(`<b>el lobo alfa muerde a ${esc(nm(G,n.bitten))}, que se vuelve lobo</b>`);if(n.healed>=0&&!h.calm)b.push(`la curandera protege a ${esc(nm(G,n.healed))}${n.healed===n.victim?' <b>¡y acierta!</b>':''}`);if(n.seen)b.push(`la vidente mira a ${esc(nm(G,n.seen.p))} (${n.seen.w?'lobo':'no es lobo'})`);if(n.saved)b.push('la bruja salva a la víctima');if(n.poison>=0)b.push(`la bruja envenena a ${esc(nm(G,n.poison))}`);L.push(`<li><b>🌙 Noche ${h.d}:</b> ${b.join('; ')}. ${h.deaths.length?(h.deaths.length>1?'Mueren ':'Muere ')+esc(T(h.deaths))+'.':'No muere nadie.'}</li>`);}
    else if(h.k==='suceso')L.push(`<li><b>${EVENTS[h.ev.k].e} ${EVENTS[h.ev.k].n}.</b></li>`);
    else if(h.k==='juicio')L.push(`<li><b>⚖️ Juicio:</b> ${h.out>=0?`condenan a <b>${esc(nm(G,h.acc))}</b> (${ROLES[G.players[h.acc].role].n.toLowerCase()})${h.deaths.length>1?'. También cae '+esc(T(h.deaths.slice(1))):''}`:`perdonan a <b>${esc(nm(G,h.acc))}</b> (${ROLES[G.players[h.acc].role].n.toLowerCase()})`}, ${h.si} a ${h.no}.</li>`);
    else if(h.k==='flecha')L.push(`<li><b>🏹</b> ${esc(nm(G,h.by))} ${h.deaths.length?'dispara: cae '+esc(T(h.deaths)):'no dispara'}.</li>`);
    else L.push(`<li><b>☀️ Día ${h.d}:</b> ${h.tie?'empate en la votación':h.trial?`el más votado es <b>${esc(nm(G,h.out))}</b>`:h.out>=0?`el pueblo condena a <b>${esc(nm(G,h.out))}</b> (${ROLES[G.players[h.out].role].n.toLowerCase()})${h.deaths.length>1?'. También cae '+esc(T(h.deaths.slice(1))):''}`:'nadie es condenado'}.</li>`);});return L.join('');}
function awards(){const H=G.players.map(()=>[0,0]),R=G.players.map(()=>0);G.hist.forEach(h=>{if(h.k==='voto')h.votes.forEach(v=>{if(v.t>=0){H[v.v][1]++;if(isWolf(G,v.t))H[v.v][0]++;R[v.t]++;}});});const o=[];
  const a=G.players.map((p,i)=>i).filter(i=>!(isWolf(G,i)&&!G.players[i].bitDay)&&H[i][0]).sort((x,y)=>H[y][0]-H[x][0]||H[x][1]-H[y][1])[0];if(a!=null)o.push(`👃 <b>Mejor olfato:</b> ${cn(a)}, ${H[a][0]} ${plu(H[a][0],'voto','votos')} a lobos`);
  const lw=G.players.map((p,i)=>i).filter(i=>isWolf(G,i)&&!G.players[i].bitDay&&(G.win.team==='lobos'||G.players[i].alive)).sort((x,y)=>R[x]-R[y])[0];if(lw!=null&&G.hist.some(h=>h.k==='voto'))o.push(`🎭 <b>Mejor mentiroso:</b> ${cn(lw)}, ${R[lw]?`solo ${R[lw]} ${plu(R[lw],'voto','votos')} en contra`:'ni un voto en contra'}`);
  const f1=G.hist.flatMap(h=>h.deaths||[])[0];if(f1&&f1.why!=='pueblo')o.push(`🪦 <b>Mala suerte:</b> ${cn(f1.p)}, la primera víctima`);
  const m=Math.max(...R);if(m>1)o.push(`🎯 <b>El más señalado:</b> ${cn(R.indexOf(m))}, ${m} votos en contra`);return o;}
/* ---------- dibujo de la plaza ---------- */
function spots(n){return Array.from({length:n},(_,k)=>{const t=n===1?.5:k/(n-1),a=Math.sin(Math.PI*t),two=n>9&&k%2;let x=95+t*1090,y=632-146*Math.pow(a,.8)+(two?-30:0);if(Math.abs(x-640)<70&&n%2)y-=12;return {x,y,s:(n>9?.78:.9)+(y-480)/160*.2};});}
function render(){if(PAD.on)return;fit();const menu=UI.modal==='menu'||!G,pl=menu?roster():G.players,n=pl.length,S=spots(n);
  document.body.classList.toggle('inmenu',menu);const mpor=menu&&innerWidth<innerHeight;document.body.classList.toggle('solo',PAD.local&&!menu||mpor);
  put($('#menu'),menu&&!mpor?menuHTML():'');
  const F=$('#figs');while(F.children.length>n)F.lastChild.remove();while(F.children.length<n){const d=document.createElement('div');d.className='vec';d.innerHTML='<div class="bub"></div><div class="bdg"></div><div class="fg"></div><div class="nm"></div>';F.appendChild(d);}
  ESC.spots=S;const t=menu?0:el(),ph=menu?'':G.ph,cnt={},fog=ph==='recuento'&&evOn(G,'niebla')&&!G.res.final,sh=ph==='recuento'?(fog?(t>=cntAt()-.6?99:0):Math.max(0,Math.floor((t-1.6)/VT)+1)):0,jui={};
  if(ph==='recuento')G.votes.slice(0,sh).forEach(v=>{if(G.res.final){jui[v.v]=v.t>=0?1:v.t===-1?0:null;return;}if(v.t>=0)cnt[v.t]=(cnt[v.t]||0)+(v.w||1);});
  if(ph==='dia')live(G).forEach(i=>{const a=G.acc[i];if(a!=null&&G.players[a].alive)cnt[a]=(cnt[a]||0)+1;});
  pl.forEach((p,i)=>{const d=F.children[i],s=S[i],al=menu||seenAlive(i),r=menu?null:shownRole(i),win=!menu&&G.phase==='over'&&G.win.who.includes(i);
    const st=`left:${s.x.toFixed(1)}px;top:${s.y.toFixed(1)}px;--s:${s.s.toFixed(3)};--c:${p.color};--nw:${Math.max(74,Math.min(150,1090/Math.max(1,n-1)-8)).toFixed(0)}px;z-index:${Math.round(s.y)}`;if(d.__s!==st){d.__s=st;d.style.cssText=st;}
    const cl='vec'+(i%2?' up':'')+(al?'':' dead')+(win?' win':'')+(ph==='voto'&&G.cand&&!G.cand.includes(i)?' dim':'')+(ph==='recuento'&&t>=cntAt()&&G.res.out===i&&!G.res.trial?' hit':'')+(ph==='caza'&&G.hunt[0]===i||(ph==='defensa'||ph==='juicio')&&G.trial===i?' hunt':'')+(ph==='defensa'&&G.trial!==i?' dim':'');if(d.className!==cl)d.className=cl;
    put(d.children[2],!al&&!(G.phase==='over')?tombSVG():figSVG(p.look,p.color,{role:r}));
    const lw=Math.max(...p.name.split(' ').map(q=>q.length)),fs=Math.min(21,(n>9?190:215)/lw);put(d.children[3],`<span${fs<21?` style="font-size:${fs.toFixed(1)}px"`:''}>${esc(p.name)}</span>${r?`<small style="--rc:${ROLES[r].c}">${ROLES[r].e} ${ROLES[r].n}${p.bitDay?' 🩸':''}</small>`:menu?`<small>${p.ai?'🤖 bot':'📱 listo'}</small>`:''}${menu&&p.pid&&p.pid===hostPid()?'<em title="Anfitrión: maneja la tele desde su móvil">👑</em>':''}${menu&&p.pid?`<button class="kick" data-act="kick" data-p="${p.pid}" title="Quitar">✕</button>${p.pid!==hostPid()?`<button class="kick cro" data-act="crown" data-p="${p.pid}" title="Darle el mando">👑</button>`:''}`:''}`);
    let b='';if(!menu){if(cnt[i])b+=`<i class="cnt">${ph==='dia'?'👉':'🗳️'} ${cnt[i]}</i>`;if(jui[i]!=null)b+=jui[i]?'<i class="cnt">🔥 condena</i>':'<i class="ok">🕊️ perdón</i>';if(al&&(ph==='voto'||ph==='juicio')&&G.acts[i]&&G.acts[i].lock)b+='<i class="ok">✓</i>';if(al&&ph==='dia'&&!p.ai&&G.ready[i])b+='<i class="ok">✋</i>';if(!p.ai&&G.phase==='play'&&away(p.pid))b+='<i class="nof">📵</i>';if(G.phase==='over'&&G.love&&G.love.includes(i))b+='<i>💘</i>';}put(d.children[1],b);
    let bu='';if(ph==='dia'||ph==='defensa'){const q=G.say.slice(-4).filter(x=>x.p===i).pop();if(q&&q.at>=G.t0-50&&NOW()-q.at<6500)bu=`<div class="b-${q.k}">${esc(q.x)}</div>`;}put(d.children[0],bu);d.classList.toggle('talk',!!bu);});
  /* flechas de voto */
  let sv='';if(ph==='recuento'&&!fog&&!G.res.final)G.votes.slice(0,sh).forEach(v=>{if(v.t<0)return;const a=S[v.v],b=S[v.t],y1=a.y-95*a.s,y2=b.y-105*b.s,mx=(a.x+b.x)/2,my=Math.min(y1,y2)-60-Math.abs(a.x-b.x)*.12;sv+=`<path d="M${a.x} ${y1}Q${mx} ${my} ${b.x} ${y2}" stroke="${pl[v.v].color}"${v.w>1?' style="stroke-width:11"':''} marker-end="url(#ar${v.v})"/><marker id="ar${v.v}" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4.5" markerHeight="4.5" orient="auto"><path d="M0 0 10 5 0 10Z" fill="${pl[v.v].color}" stroke="none"/></marker>`;});put($('#vt'),sv);
  const H=$('#hud');H.hidden=menu;if(!menu){const [a,b]=banner();put($('#ban'),`<h2${a.length>17?' class="lg"':''}>${a}</h2><p><span>${b}</span></p>`);const l=secs(G);
    const T=$('#clk');T.textContent=l==null||TIMED.includes(ph)?'':(G.left!=null?'⏸ ':'')+fmtT(Math.ceil(l));T.className=l!=null&&l<=10?'t2':l!=null&&l<=30?'t1':'';
    const need0=need(G).length,H0=G.players.filter((p,i)=>ph==='reparto'?!p.ai:p.alive&&(ph!=='dia'||!p.ai)&&!(ph==='juicio'&&i===G.trial)).length;
    put($('#stat'),['reparto','noche','bruja','voto','dia','juicio'].includes(ph)&&H0?`<div class="bar"><i style="width:${(100*(H0-need0)/H0).toFixed(0)}%"></i></div><span>${{reparto:'Han visto su carta',noche:'Han contestado',bruja:'Han contestado',voto:'Han votado',juicio:'Han votado',dia:'Listos para votar'}[ph]}: ${H0-need0} de ${H0}</span>`:'');
    put($('#hb'),(ph==='dia'?'<button class="btn" data-act="plus">+1 min</button><button class="btn pri" data-act="next">🗳️ Votar ya</button>':ph==='fin'?'':humansOut()&&!G.turbo?'<button class="btn pri" data-act="turbo">⏩ Ver el final rápido</button>':`<button class="btn" data-act="next">⏭ ${ph==='reparto'?'Empezar ya':'Seguir'}</button>`)+(ph==='fin'||TIMED.includes(ph)?'':`<button class="btn" data-act="pause">${G.left!=null?'▶ Reanudar':'⏸ Pausa'}</button>`));
    put($('#mazo'),ph==='fin'?'':mazo());$('#niebla').classList.toggle('on',evOn(G,'niebla')&&ph!=='fin');put($('#fin'),G.phase==='over'?finHTML():'');}else{put($('#mazo'),'');$('#niebla').classList.remove('on');}
  put($('#top'),`${menu?'':'<button class="ib" data-act="menu" title="Volver al menú">☰</button>'}<button class="ib" data-act="rules" title="Reglas">❓</button><button class="ib${SND.voz?'':' offi'}" data-act="voz" title="Narrador">🗣️</button><button class="ib${SND.mus?'':' offi'}" data-act="mus" title="Música">🎵</button><button class="ib${SND.on?'':' offi'}" data-act="snd" title="Sonido">${SND.on?'🔊':'🔇'}</button>${WEB&&!menu?'<button class="ib" data-act="qr" title="Unir móviles">📱</button>':''}<button class="ib" data-act="full" title="Pantalla completa">⛶</button>`);
  const M=$('#modal'),mo=UI.modal==='menu'?null:UI.modal;put(M,UI.rules?rulesHTML():mo==='qr'?`<div class="card panel"><h2>📱 Volver a entrar</h2><div class="qrbox big">${qrOf(joinURL())}</div><p>Quien haya perdido la conexión puede recuperar su sitio.</p><button class="btn" data-act="close">Cerrar</button></div>`:mo==='exit'?'<div class="card panel"><h2>¿Salir al menú?</h2><p>La partida se guarda y podréis continuarla.</p><div class="row"><button class="btn pri" data-act="exit">Salir</button><button class="btn" data-act="close">Seguir jugando</button></div></div>':'');M.className=UI.rules||mo?'on':'';
  if(PAD.local&&!menu){padTake(JSON.parse(JSON.stringify(snapshot('local'))));padRender();}else put($('#pad'),mpor?menuPor():'');}
/* cartas repartidas, siempre a la vista: las que ya se han descubierto se apagan */
function mazo(){const d=G.deck,out={};if(G.opts.revelar)G.players.forEach((p,i)=>{if(!seenAlive(i)){const r=p.bitDay?p.was:p.role;out[r]=(out[r]||0)+1;}});const al=G.n-Object.values(d).reduce((a,b)=>a+b,0);return RK.map(k=>[k,k==='aldeano'?al:d[k]||0]).filter(x=>x[1]>0).map(([k,q])=>{const v=Math.max(0,q-(out[k]||0));return `<span class="${v?'':'x'}" title="${ROLES[k].n}">${ROLES[k].e}${q>1?`<b>${v}</b>`:''}</span>`;}).join('')+(G.opts.flechazo?'<span title="Flechazo">💘</span>':'');}
function rulesHTML(){return `<div class="card panel rules"><h2>Cómo se juega</h2>${G&&G.deck?`<p class="ingame"><b>En esta partida:</b> ${deckTxt(G.deck,G.n)}${G.opts.flechazo?', 💘 flechazo':''}.</p>`:''}<ul>${GAME.rules.map(r=>`<li>${r}</li>`).join('')}</ul><h3>Personajes</h3><div class="rgrid">${Object.keys(ROLES).map((k,i)=>`<div style="--rc:${ROLES[k].c}">${faceSVG(i%12,COLORS[i%12],k)}<p><b>${ROLES[k].e} ${ROLES[k].n}</b><br>${ROLES[k].d}</p></div>`).join('')}<div style="--rc:#ff5a7a"><span class="bigh">💘</span><p><b>Flechazo</b><br>Dos personas al azar se enamoran. Si una muere, la otra también. Si son lobo y vecino, ganan juntos al quedarse solos.</p></div></div><h3>Sucesos</h3><ul>${Object.keys(EVENTS).map(k=>`<li><b>${EVENTS[k].e} ${EVENTS[k].n}.</b> ${EVENTS[k].d||'La tele señala a tres vecinos: al menos uno es lobo.'}</li>`).join('')}</ul><p class="credits">${GAME.credits}</p><button class="btn pri" data-act="close">Cerrar</button></div>`;}
function finHTML(){const A=awards(),M=UI.mark||{},ks=Object.keys(M).filter(k=>G.players.some(p=>p.name===k&&!p.ai)).sort((a,b)=>M[b].w-M[a].w);
  return `<div class="row"><button class="btn pri big" data-act="again">🔁 Otra partida</button><button class="btn" data-act="story">📜 ${UI.story?'Cerrar':'Qué pasó de verdad'}</button><button class="btn" data-act="exit">☰ Menú</button></div>${UI.story?`<div class="card story"><ul>${story()}</ul></div>`:`<div class="aw">${A.map(a=>`<span>${a}</span>`).join('')}${ks.length?`<span>🏆 <b>Victorias:</b> ${ks.map(k=>`${esc(k)} ${M[k].w}/${M[k].g}`).join(' · ')}</span>`:''}</div>`}`;}
function fit(){const s=$('#stage'),W=innerWidth,H=innerHeight,por=W<H,solo=PAD.local&&G&&UI.modal!=='menu'||por&&(!G||UI.modal==='menu');let w=W,h=H,x=W/2,y=H/2;if(solo){if(por){h=W*9/16;y=h/2;}else{w=W-Math.min(380,W*.36);x=w/2;}}const k=Math.min(w/1280,h/720);const t=`translate(-50%,-50%) scale(${k.toFixed(4)})`;if(s.__t!==t+x+y){s.__t=t+x+y;s.style.transform=t;s.style.left=x+'px';s.style.top=y+'px';document.documentElement.style.setProperty('--sh',(720*k)+'px');}
  document.body.classList.toggle('por',por);}
addEventListener('resize',()=>{if(!PAD.on)render();});
/* ---------- botones de la tele ---------- */
document.addEventListener('click',e=>{const t=e.target.closest('[data-act]');if(!t||t.disabled)return;const a=t.dataset.act;if(a==='more'){e.preventDefault();UI.det=UI.det===t.dataset.k?'':t.dataset.k;render();return;}
  if(a[0]==='p'&&a[1]==='_'){padAct(a,t);return;}if(PAD.on){if(a==='close'){UI.rules=false;padRules();}return;}act(a,t.dataset);});
function act(a,D){const t={dataset:D},m=UI.menu;
  switch(a){
    case 'bot':m.bots=Math.max(0,Math.min(MAXP-Object.keys(LOB).length,m.bots+ +t.dataset.d));menuSave();break;
    case 'lvl':m.lvl=+t.dataset.v;menuSave();break;
    case 'op':{const v=t.dataset.v;m.opts[t.dataset.id]=isNaN(+v)?v:+v;menuSave();break;}
    case 'pre':{const o=m.opts,v=t.dataset.v;if(v==='mia'&&o.baraja!=='mia')toMine();else{o.baraja=v;if(v==='caos')o.flechazo=o.sucesos=1;else if(v!=='mia')o.flechazo=o.sucesos=0;}if(v==='mia')UI.det='pers';menuSave();break;}
    case 'ex':m.opts[t.dataset.k]=m.opts[t.dataset.k]?0:1;menuSave();break;
    case 'sn':m.solo=Math.max(4,Math.min(12,m.solo+ +t.dataset.d));menuSave();break;
    case 'crown':setHost(t.dataset.p);lobbyAll();break;
    case 'turbo':G.turbo=1;break;
    case 'dk':case 'dw':{toMine();const o=m.opts;if(a==='dw')o.lobos=Math.max(1,Math.min(5,o.lobos+ +t.dataset.d));else o[t.dataset.k]=o[t.dataset.k]?0:1;menuSave();break;}
    case 'kick':if(UI.host===t.dataset.p){UI.host=null;UP[t.dataset.p]=1;}if(ROOM)ROOM.emitTo(t.dataset.p,'kick',1);delete LOB[t.dataset.p];break;
    case 'start':{const pl=roster().filter(p=>p.ai||phoneUp(p.pid));const er=deckErr(pl.length,deckOf(pl.length,m.opts));if(er){toast(er);break;}PAD.local=false;newGame(pl);break;}
    case 'solo':{const lk=m.slook==null?6:m.slook,N=m.solo,pl=[{name:'Tú',pid:'local',ai:0,look:lk,color:COLORS[lk]}];shuffle([...Array(12).keys()].filter(i=>i!==lk)).slice(0,N-1).forEach(i=>pl.push({name:BOTNAMES[i],ai:m.lvl,look:i,color:COLORS[i]}));const er=deckErr(N,deckOf(N,m.opts));if(er){toast(er);break;}PAD.local=true;newGame(shuffle(pl));break;}
    case 'continue':{const s=hasSave();if(s)resume(s);break;}
    case 'again':{const L=PAD.local?null:roster().filter(p=>p.ai||phoneUp(p.pid));const pl=PAD.local||!L.length?G.players.map(p=>({name:p.name,pid:p.pid,ai:p.ai,look:p.look,color:p.color})):L;const er=deckErr(pl.length,deckOf(pl.length,m.opts));if(er){toast(er);UI.modal='menu';G=null;lobbyAll();break;}newGame(pl);break;}
    case 'story':UI.story=!UI.story;break;
    case 'menu':UI.modal='exit';if(G&&G.phase==='over'){UI.modal='menu';G=null;hush();lobbyAll();}break;
    case 'exit':if(G&&G.phase!=='over'){if(G.end&&G.left==null)pause(G);save();}UI.modal='menu';G=null;PAD.local=false;hush();lobbyAll();break;
    case 'rules':UI.rules=true;break;
    case 'close':UI.rules=false;if(UI.modal!=='menu')UI.modal=null;break;
    case 'qr':UI.modal='qr';break;
    case 'plus':addTime(G,60);pushState();break;
    case 'pause':pause(G);pushState();break;
    case 'next':{if(!G||G.phase!=='play')break;if((G.ph==='amanecer'&&el()<(G.isShot?2.5:4))||(G.ph==='recuento'&&el()<cntAt()+.5))break;if(NOW()-(UI.nx||0)<700)break;UI.nx=NOW();if(G.left!=null)G.left=null;G.end=NOW()-1;stepRules(G,()=>false);changed();break;}
    case 'mus':SND.mus=!SND.mus;try{localStorage.setItem('lobos-mus',SND.mus?'1':'0');}catch(x){}ambTick();break;
    case 'snd':SND.on=!SND.on;try{localStorage.setItem('lobos-snd',SND.on?'1':'0');}catch(x){}if(!SND.on)hush();break;
    case 'voz':SND.voz=!SND.voz;try{localStorage.setItem('lobos-voz',SND.voz?'1':'0');}catch(x){}if(!SND.voz)hush();toast(SND.voz?'🗣️ Narrador activado':'🗣️ Narrador apagado: el texto sigue en pantalla');break;
    case 'full':try{document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>toast('Este navegador no deja poner la pantalla completa aquí'));}catch(x){toast('Este navegador no deja poner la pantalla completa aquí');}break;
    case 'install':{const ev=UI.instEv;if(ev){UI.instEv=null;ev.prompt();}break;}
  }render();}
/* pasa la baraja actual a «a mi gusto» para poder tocarla */
function toMine(){const o=UI.menu.opts;if(o.baraja==='mia'&&o.lobos)return;const n=innerWidth<innerHeight?UI.menu.solo:Math.max(MINP,roster().length),d=deckOf(n,o.baraja==='mia'?{}:o);SPEC.forEach(k=>o[k]=d[k]?1:0);o.lobos=d.lobo;o.baraja='mia';}
/* ---------- anfitrión: a cada móvil, solo lo suyo ---------- */
const seatOf=pid=>G?G.players.findIndex(p=>p.pid===pid):-1;
function snapshot(pid){const i=seatOf(pid),p=G.players[i];
  const dead=i>=0&&!seenAlive(i),K=i>=0?knows(G,i):{},[bt,bs]=banner();if(i>=0&&!p.alive&&!dead)G.players.forEach((q,j)=>{if(j!==i&&K[j]&&!(isWolf(G,i)&&isWolf(G,j)))delete K[j];});
  G.players.forEach((q,j)=>{if(!q.alive&&seenAlive(j)&&j!==i&&!(p&&isWolf(G,i)&&isWolf(G,j)))delete K[j];const r=shownRole(j);if(r)K[j]=r;});
  const S={k:'game',id:G.id,seq:G.seq,ph:G.ph,day:G.day,bt,bs,me:i,p:G.players.map((q,j)=>({n:q.name,c:q.color,l:q.look,a:seenAlive(j)?1:0,r:K[j]||null})),left:secs(G),paused:G.left!=null,over:G.phase==='over'};
  if(i<0){S.free=G.phase==='play'?G.players.map((q,j)=>j).filter(j=>!G.players[j].ai&&away(G.players[j].pid)):[];return S;}
  S.role=p.role;S.love=G.love&&G.love.includes(i)?(G.love[0]===i?G.love[1]:G.love[0]):null;S.seen=(G.seer[i]||[]).map(x=>[x.p,x.w?1:0]);S.dead=dead;S.ok=!!G.ready[i];S.vig=(G.vig[i]||[]).map(x=>[x.p,x.s?1:0,x.d]);if(p.bitDay)S.bit=ROLES[p.was].n.toLowerCase();if(p.role==='bruja')S.pot=G.pot;
  if(S.ph==='defensa')S.tri=G.trial;S.alfa=!!(G.deck.alfa&&G.day>1);S.host=pid!=='local'&&pid===hostPid();S.out=humansOut();S.turbo=!!G.turbo;
  S.ask=ask(G,i);if(G.ph==='dia'&&!dead){S.talk=live(G).filter(j=>j!==i);S.acc=G.acc[i]==null?null:G.acc[i];}
  if(S.over)S.won=G.win.who.includes(i);return S;}
let pushT=null;
function pushState(now){if(!ROOM||PAD.on)return;clearTimeout(pushT);const go=()=>{if(!G)return;ROOM.phones().forEach(p=>{try{ROOM.emitTo(p.peer,'state',snapshot(p.peer));}catch(e){console.error(e);}});};if(now)go();else pushT=setTimeout(go,60);}
function lobbyAll(){if(!ROOM||PAD.on||G)return;const pl=roster();ROOM.phones().forEach(p=>{const L=LOB[p.peer];ROOM.emitTo(p.peer,'state',{k:'lobby',me:L?{n:L.name,l:L.look,c:COLORS[L.look]}:null,p:pl.map(q=>({n:q.name,c:q.color,l:q.look})),host:p.peer===hostPid()?{bots:UI.menu.bots,pre:UI.menu.opts.baraja,err:(()=>{const q=roster().length;return deckErr(q,deckOf(q,UI.menu.opts));})(),sv:!!hasSave()}:null,full:!L&&Object.keys(LOB).length>=MAXP,busy:Object.values(LOB).map(x=>x.look)});});}
/* órdenes del anfitrión: las mismas que los botones de la tele, y solo estas */
const HOSTA=['start','continue','next','pause','plus','again','bot','pre','turbo','exit'];
function hostCmd(c){const k=c.k;if(!HOSTA.includes(k))return;const inMenu=UI.modal==='menu'||!G;if(['start','continue','bot','pre'].includes(k)!==inMenu)return;if(k==='bot'&&Math.abs(+c.d)!==1)return;if(k==='pre'&&!['clasica','completa','caos'].includes(c.v))return;if(k==='again'&&G.phase!=='over')return;if((k==='plus'&&G.ph!=='dia')||(k==='pause'&&!G.end))return;act(k,{d:c.d,v:c.v});if(G)pushState(true);else lobbyAll();}
function onCmd(pid,c){if(!c)return;if(c.a==='host'){if(pid===hostPid())hostCmd(c);return;}if(!G)return;let i=seatOf(pid),ch=false;
  if(c.a==='claim'&&i<0){const q=G.players[+c.i];if(q&&!q.ai&&away(q.pid)){delete LOB[q.pid];if(UI.host===q.pid)setHost(pid);q.pid=pid;toast(`📱 ${esc(q.name)} ha vuelto a entrar`);changed();}return;}
  if(i<0)return;
  if(c.a==='emo'){showEmo(i,c.e);return;}
  if(c.a==='idea'){if(G.phase==='over')IDEAS.recibe(GAME.title,c.t,G.players[i].name,G.id);return;}
  if(G.phase!=='play'||G.left!=null)return;if(c.q!==G.seq)return pushState();
  if(c.a==='ok'&&(G.ph==='reparto'||(G.ph==='dia'||G.ph==='defensa'&&i===G.trial)&&G.players[i].alive)){G.ready[i]=G.ph==='dia'?!G.ready[i]:true;ch=true;}
  else if(c.a==='sel')ch=doSel(G,i,c.t);
  else if(c.a==='save')ch=doSave(G,i);
  else if(c.a==='lock'){if(c.t!=null)doSel(G,i,c.t);ch=doLock(G,i);}
  else if(c.a==='say')ch=doSay(G,i,c.k,c.t);
  if(ch)changed();else pushState();}
function hostInit(){if(!WEB)return;const r=netRoom();const st=()=>{const e=$('#qrst');if(e)e.textContent=qrStatus();};
  ROOM=relayRoom(true,r.id,r.k,{net:st,peers:()=>{lobSync();render();if(G)pushState(true);else lobbyAll();},hello:()=>{if(G)pushState(true);else lobbyAll();},tick:()=>{lobSync();if(G)pushState(true);else{render();lobbyAll();}}});
  ROOM.on('cmd',({data,peer})=>onCmd(peer,data));}
const EMOS=['😂','😮','😡','👏','🤔','🐺','😇','🤫'];
function showEmo(i,e){if(!EMOS.includes(e))return;const S=spots(G.players.length)[i],d=document.createElement('div');d.className='emo';d.style.left=S.x+'px';d.style.top=(S.y-150)+'px';d.textContent=e;$('#fx').appendChild(d);setTimeout(()=>d.remove(),2600);}
/* ---------- arranque ---------- */
/* ideas de los jugadores al acabar: ver src/core/ideas.js */
function ideasInit(){if(PAD.on)IDEAS.movil({juego:GAME.title,fin:()=>PAD.state&&PAD.state.k==='game'&&PAD.state.over&&(PAD.state.id||1),envia:t=>padSend({a:'idea',t}),rapidas:GAME.ideas});
  else IDEAS.tele({juego:GAME.title,fin:()=>G&&G.phase==='over'&&G.id,salir:'[data-act="again"],[data-act="exit"],[data-act="menu"]',vuelve:b=>`[data-act="${b.dataset.act}"]`,moviles:()=>NET.phones,rapidas:GAME.ideas});}
function boot(){window.__PADSTATE=()=>PAD.state;window.__SND0=BUF;if(padInit()){ideasInit();return;}menuInit();ideasInit();UI.modal='menu';hostInit();render();if(!window.__noesc)escInit();
  window.__G=()=>G;window.__UI=UI;window.__ESC=ESC;window.__JOIN=()=>joinURL();window.__R={newState,stepRules,advance,ask,doSel,doLock,doSave,doSay,knows,deckOf,deckAuto,deckErr,deckWolves,live,wolves,isWolf,EVENTS,ROLES,pickEvent,startVote,endVote,snapshot,resume,setG:g=>{G=g;UI.modal=null;UI.seq=null;},changed,render,COLORS,BOTNAMES,pause,addTime,kill,dawn,startNight,setPh,onCmd};}
