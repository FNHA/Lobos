/* ===== TELE ===== menú, plaza, narración y anfitrión de los móviles ===== */
let G=null,ROOM=null;
const UI={modal:null,menu:null,cues:[],seq:null,off:null,solo:false},PAD={on:false,local:false,state:null};
const LOB={};/* pid -> {name,look,at} */
const put=(el,h)=>{if(el&&el.__h!==h){el.__h=h;el.innerHTML=h;}};
const plu=(n,a,b)=>n===1?a:b;
/* ---------- menú ---------- */
const DEFO={calma:1,revelar:1,fantasmas:1,ritmo:'normal',debate:180,custom:0,lobos:0,flechazo:0};
function menuInit(){let m=null;try{m=JSON.parse(localStorage.getItem('lobos-menu')||'null');}catch(e){}m=m||{};UI.menu={bots:m.bots==null?0:m.bots,lvl:m.lvl||2,opts:Object.assign({},DEFO,m.opts)};}
function menuSave(){try{localStorage.setItem('lobos-menu',JSON.stringify(UI.menu));}catch(e){}}
const phoneUp=pid=>pid==='local'||!!(ROOM&&ROOM.phones().some(p=>p.peer===pid));
/* ausente: lleva un rato sin dar señales (tras recargar la tele, los móviles tardan unos segundos en volver) */
const UP={},BOOT=Date.now();const away=pid=>{if(phoneUp(pid)){UP[pid]=Date.now();return false;}return Date.now()-(UP[pid]||BOOT)>12000;};
function lobSync(){if(!ROOM)return;ROOM.phones().forEach(p=>{const n=String(p.presence.name||'').trim().slice(0,14);if(!n)return;let L=LOB[p.peer];if(!L){if(Object.keys(LOB).length>=MAXP)return;const used=Object.values(LOB).map(x=>x.look);L=LOB[p.peer]={look:[...Array(12).keys()].find(i=>!used.includes(i)),t0:Date.now()};if(!G)play('tambor',.7);}const w=p.presence.look;if(Number.isInteger(w)&&w>=0&&w<12&&w!==L.look&&!Object.keys(LOB).some(k=>k!==p.peer&&LOB[k].look===w))L.look=w;L.name=n;L.at=Date.now();});
  Object.keys(LOB).forEach(k=>{if(!phoneUp(k)&&Date.now()-LOB[k].at>90000)delete LOB[k];});}
function roster(){const H=Object.keys(LOB).sort((a,b)=>LOB[a].t0-LOB[b].t0),seen={},pl=H.map(k=>{let n=LOB[k].name,q=2;while(seen[n.toLowerCase()])n=LOB[k].name+' '+q++;seen[n.toLowerCase()]=1;return {name:n,pid:k,ai:0,look:LOB[k].look,color:COLORS[LOB[k].look]};});
  const free=[...Array(12).keys()].filter(i=>!pl.some(p=>p.look===i)),nb=Math.min(UI.menu.bots,MAXP-pl.length);for(let i=0;i<nb;i++){const k=free[i];let n=BOTNAMES[k];while(seen[n.toLowerCase()])n+=' bot';pl.push({name:n,pid:null,ai:UI.menu.lvl,look:k,color:COLORS[k]});}return pl;}
function deckChips(n){const o=UI.menu.opts,d=deckOf(n,o),sp=Object.values(d).reduce((a,b)=>a+b,0);
  return `<div class="wolfn"><button class="mini" data-act="dw" data-d="-1">−</button><span>🐺 ${d.lobo} ${plu(d.lobo,'lobo','lobos')}</span><button class="mini" data-act="dw" data-d="1">+</button></div>
   <div class="deck">${['vidente','curandera','cazador','bruja','bufon'].map(k=>`<button class="rchip${d[k]?' on':''}" style="--rc:${ROLES[k].c}" data-act="dk" data-k="${k}" title="${ROLES[k].d}">${ROLES[k].e} ${ROLES[k].n}</button>`).join('')}<button class="rchip${o.flechazo?' on':''}" style="--rc:#ff5a7a" data-act="dk" data-k="flechazo" title="Dos personas al azar se enamoran: si una muere, la otra también.">💘 Flechazo</button></div>
   <p class="sub">${n>=sp?`Y ${n-sp} ${plu(n-sp,'aldeano','aldeanos')}. `:''}${o.custom?'<button class="lnk" data-act="drec">Volver a la baraja recomendada</button>':'Baraja recomendada para '+n+'.'}</p>`;}
const seg=(id,vals)=>`<span class="seg">${vals.map(([v,l])=>`<button data-act="op" data-id="${id}" data-v="${v}" class="${String(UI.menu.opts[id])===String(v)?'on':''}">${l}</button>`).join('')}</span>`;
function qrOf(text){try{const q=qrcode(0,'L');q.addData(text);q.make();const n=q.getModuleCount();let d='';for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(q.isDark(r,c))d+=`M${c+3},${r+3}h1v1h-1z`;return `<svg viewBox="0 0 ${n+6} ${n+6}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;}catch(e){return '';}}
function qrStatus(){if(navigator.onLine===false)return '📴 Sin internet: los móviles no pueden conectarse';if(!NET.links.some(x=>x==='up'))return '⏳ Conectando…';return NET.phones?`✅ ${NET.phones} ${plu(NET.phones,'móvil conectado','móviles conectados')}`:'✅ Listo: escanead el código';}
const WEB=/^https?:/.test(location.protocol)&&(!!window.__BUILD||!!window.__MQTT);
function menuHTML(){const pl=roster(),n=pl.length,m=UI.menu,err=deckErr(n,deckOf(Math.max(n,MINP),m.opts))||deckErr(n,deckOf(n,m.opts)),sv=hasSave();
  return `<div class="mleft card"><h1>Lobos y<br>Aldeanos</h1><p class="lead">${GAME.sub}</p>
   <div class="mline"><b>🤖 Bots</b><span class="step"><button class="mini" data-act="bot" data-d="-1">−</button><b>${m.bots}</b><button class="mini" data-act="bot" data-d="1">+</button></span><span class="seg">${[[1,'fácil'],[2,'medio'],[3,'difícil']].map(([v,l])=>`<button data-act="lvl" data-v="${v}" class="${m.lvl===v?'on':''}">${l}</button>`).join('')}</span></div>
   ${deckChips(Math.max(n,MINP))}
   <details class="more"${UI.more?' open':''}><summary data-act="more">⚙️ Más opciones</summary>
   <div class="mline"><b>Debate</b>${seg('debate',[[120,'2 min'],[180,'3 min'],[300,'5 min'],[600,'10 min']])}</div>
   <div class="mline"><b>Ritmo</b>${seg('ritmo',[['rapido','rápido'],['normal','normal'],['calma','con calma']])}</div>
   <div class="mline"><b>Primera noche</b>${seg('calma',[[1,'sin ataque'],[0,'con ataque']])}</div>
   <div class="mline"><b>Al morir</b>${seg('revelar',[[1,'se ve la carta'],[0,'queda en secreto']])}</div>
   <div class="mline"><b>Los muertos</b>${seg('fantasmas',[[1,'lo ven todo'],[0,'no ven nada']])}</div></details></div>
  <div class="mgo"><button class="btn pri big" data-act="start"${err?' disabled':''}>🌙 Empezar con ${n}</button>${err?`<p class="err">${err}</p>`:''}<div class="row">${sv?'<button class="btn" data-act="continue">↩ Continuar</button>':''}<button class="btn" data-act="solo">🎮 Probar solo con bots</button><button class="btn" data-act="rules">❓ Reglas</button></div><div id="offl">${typeof offHTML==='function'?offHTML():''}</div></div>
  <div class="mqr card">${WEB?`<h3>📱 Entrad con el móvil</h3><div class="qrbox">${qrOf(joinURL())}</div><p id="qrst">${qrStatus()}</p>`:'<h3>📱 Con amigos</h3><p>En esta versión no se pueden conectar móviles. Para jugar juntos hace falta la web publicada.</p><p>Aquí puedes probarlo solo, contra bots.</p>'}</div>`;}
/* menú en vertical (alguien lo abre en el teléfono sin tele) */
function menuPor(){const m=UI.menu,sv=hasSave();return `<h1>Lobos y Aldeanos</h1><div class="card pc"><p>${GAME.sub}</p><button class="btn pri big" data-act="solo">🎮 Jugar solo contra 7 bots</button>${sv?'<button class="btn big" data-act="continue">↩ Continuar</button>':''}<div class="mline" style="justify-content:center;margin-top:14px"><b>Bots</b><span class="seg">${[[1,'fácil'],[2,'medio'],[3,'difícil']].map(([v,l])=>`<button data-act="lvl" data-v="${v}" class="${m.lvl===v?'on':''}">${l}</button>`).join('')}</span></div></div><div class="card pc"><h3>📺 Con amigos</h3><p>${WEB?'Abre esta página en el ordenador conectado a la tele. Saldrá un código QR y cada uno entra con su móvil.':'Hace falta la web publicada, abierta en la tele.'}</p></div><button class="btn big" data-act="rules">❓ Reglas</button>`;}
/* ---------- partida ---------- */
function newGame(pl){G=newState(pl,UI.menu.opts);UI.modal=null;UI.seq=null;UI.story=false;changed();}
function hasSave(){try{const s=JSON.parse(localStorage.getItem(KEY())||'null');return s&&s.phase==='play'&&s.ph?s:null;}catch(e){return null;}}
function save(){if(!G)return;try{if(G.phase==='over')localStorage.removeItem(KEY());else localStorage.setItem(KEY(),JSON.stringify(G));}catch(e){}}
function resume(s){G=s;UI.modal=null;UI.seq=null;PAD.local=G.players.some(p=>p.pid==='local');if(G.end){const l=G.left!=null?G.left/1000:G.dur;G.t0=NOW()-(G.dur-l)*1000;G.end=NOW()+l*1000;G.left=null;Object.keys(G.bt||{}).forEach(k=>G.bt[k]=NOW()+2000+Math.random()*6000);}G.bs=null;changed();}
function changed(){save();phaseFx();render();pushState();}
const el=()=>G.left!=null?G.dur-G.left/1000:(NOW()-G.t0)/1000;
const VT=.55,cntAt=()=>1.6+G.votes.length*VT+1.1;
/* la tele cuenta las muertes con suspense: hasta entonces nadie, tampoco los móviles, lo ve */
function hidden(i){if(!G.deaths.some(d=>d.p===i))return false;if(G.ph==='amanecer')return el()<(G.isShot?2:3.4);if(G.ph==='recuento')return el()<cntAt();return false;}
const seenAlive=i=>G.players[i].alive||hidden(i);
const shownRole=i=>G.phase==='over'||(!seenAlive(i)&&(G.opts.revelar))||(G.ph==='recuento'&&G.res.out===i&&G.res.role==='bufon'&&!hidden(i))?G.players[i].role:null;
const cn=i=>`<b style="color:${shade(G.players[i].color,.35)}">${esc(nm(G,i))}</b>`;
const era=i=>G.opts.revelar?` Era ${ROLES[G.players[i].role].n.toLowerCase()} ${ROLES[G.players[i].role].e}`:'';
/* lo que pasa en la tele al cambiar de fase: voz, sonidos y momentos programados */
function phaseFx(){if(!G||UI.seq===G.seq)return;UI.seq=G.seq;const C=[],D=G.deaths||[],ph=G.ph;UI.tick=0;
  if(ph==='reparto')C.push([.4,()=>say('intro')]);
  if(ph==='noche'){play(G.day%2?'lobo1':'lobo2',.6);C.push([1.8,()=>G.calm?say('noche0'):sayOne('noche',3)]);}
  if(ph==='bruja')C.push([.6,()=>say('bruja')]);
  if(ph==='amanecer'){if(G.isShot)C.push([1.9,()=>play('golpe',.9)]);else if(!D.length)C.push([.7,()=>sayOne('nadie',2)]);else{C.push([.5,()=>D.length>1&&!D.some(d=>d.why==='amor')?say('varios'):sayOne('muerte',3)],[3.3,()=>play('golpe',.9)]);}
    if(D.some(d=>d.why==='amor'))C.push([6.4,()=>say('amor')]);}
  if(ph==='caza')C.push([.2,()=>{play('rumor',.7);say('cazador');}]);
  if(ph==='dia')C.push([.5,()=>sayOne('debate',3)]);
  if(ph==='voto'){play('metal',.7);C.push([.7,()=>G.round===2?say('empate'):sayOne('voto',2)]);}
  if(ph==='recuento'){G.votes.forEach((v,k)=>C.push([1.6+k*VT,()=>play('tambor',.55)]));C.push([cntAt(),()=>{const r=G.res;if(r.tie)return;if(r.out<0){say('absuelto');return;}play('golpe',1);UI.cues.push([el()+1.3,()=>r.role==='bufon'?0:!G.opts.revelar?say('oculto'):sayOne(r.role==='lobo'?'lobo':'inocente',2)]);if(D.some(d=>d.why==='amor'))UI.cues.push([el()+5.2,()=>say('amor')]);}]);}
  if(ph==='fin'){play('rumor',.8);const t=G.win.team;C.push([.8,()=>{if(t==='lobos')play('lobo2',.7);say(t==='bufon'?'bufon':'gana'+t);}]);score();}
  UI.cues=C;[2,3.5,cntAt()+.05].forEach(t=>UI.cues.push([t,()=>pushState()]));}
function tick(){if(!G||UI.modal==='menu')return;
  if(G.phase==='play'&&!UI.modal){const s=G.seq;let ch=false;try{ch=stepRules(G,i=>!phoneUp(G.players[i].pid),window.__fast);}catch(e){console.error(e);}if(G.seq!==s){changed();}else if(ch){save();pushState();}}
  if(window.__fast)return;
  const t=el();UI.cues=UI.cues.filter(c=>{if(t>=c[0]&&G.left==null){try{c[1]();}catch(e){console.error(e);}return false;}return true;});
  const l=secs(G);if(l!=null&&l<=5&&l>0&&G.left==null&&['noche','bruja','voto','caza','dia'].includes(G.ph)&&UI.tick!==Math.ceil(l)){UI.tick=Math.ceil(l);if(UI.tick===5)play('reloj',.6);}
  render();}
setInterval(tick,window.__fast?3:200);
/* marcador entre partidas (solo personas) */
function score(){if(UI.scored===G.id)return;UI.scored=G.id;let M={};try{M=JSON.parse(localStorage.getItem('lobos-marcador')||'{}');}catch(e){}G.players.forEach((p,i)=>{if(p.ai)return;const r=M[p.name]=M[p.name]||{w:0,g:0};r.g++;if(G.win.who.includes(i))r.w++;});UI.mark=M;try{localStorage.setItem('lobos-marcador',JSON.stringify(M));}catch(e){}}
/* ---------- texto grande ---------- */
function banner(){const t=el(),D=G.deaths||[],ph=G.ph;
  const why={lobos:'ha caído en las garras de los lobos.',veneno:'ha muerto envenenado.',amor:'ha muerto de amor.',flecha:'recibe la última flecha.'};
  if(ph==='reparto')return ['Mirad vuestra carta','Cada uno en su móvil, y sin que nadie más la vea.'];
  if(ph==='noche')return [`Noche ${G.day}`,G.calm?'Los lobos se reconocen, pero hoy no atacan. Contestad todos en el móvil.':'Los lobos eligen víctima. Contestad todos en el móvil.'];
  if(ph==='bruja')return ['El caldero hierve','La bruja decide. Los demás, contestad también.'];
  if(ph==='amanecer'){if(G.isShot){const s=G.shot;return ['La última flecha',t<2?`${cn(s.by)} tensa el arco…`:s.t<0?`${cn(s.by)} baja el arco y no dispara.`:D.map(d=>`${cn(d.p)} ${why[d.why]}${era(d.p)}`).join('<br>')];}
    if(!D.length)return ['Amanece','Esta noche no ha muerto nadie.'];return ['Amanece',t<3.4?'Falta alguien en la plaza…':D.map(d=>`${cn(d.p)} ${d.why==='veneno'?'ha amanecido sin vida.':why[d.why]}${era(d.p)}`).join('<br>')];}
  if(ph==='caza')return ['Un último disparo',`${cn(G.hunt[0])} era quien cazaba. Elige en su móvil a quién se lleva.`];
  if(ph==='dia')return [`Día ${G.day}`,(G.rumor!=null&&G.players[G.rumor].alive?`Rumor del pueblo: algo raro pasa con ${cn(G.rumor)}. `:'')+'Hablad, acusad y defendeos.'];
  if(ph==='voto')return [G.round===2?'Desempate':'Votación',G.round===2?`Entre ${G.cand.map(cn).join(' y ')}.`:'¿A quién condena el pueblo? Votad en el móvil.'];
  if(ph==='recuento'){if(t<cntAt())return ['Recuento','Veamos quién ha votado a quién…'];const r=G.res;if(r.tie)return ['Empate',`Entre ${r.cand.map(cn).join(' y ')}. Se vota otra vez.`];if(r.out<0)return ['Sin condena',r.why==='blanco'?'El voto en blanco pesa más que las acusaciones.':r.why==='empate'?'Nuevo empate. Hoy nadie va a la hoguera.':'Nadie va a la hoguera.'];
    return [r.role==='bufon'?'¡Era el bufón!':'Sentencia',`El pueblo condena a ${cn(r.out)}.${era(r.out)}`+D.slice(1).map(d=>`<br>${cn(d.p)} ${why[d.why]}${era(d.p)}`).join('')];}
  if(ph==='fin'){const w=G.win;return [{pueblo:'Gana el pueblo',lobos:'Ganan los lobos',bufon:'Gana el bufón',amor:'Gana el amor',nadie:'No queda nadie'}[w.team],w.who.length?w.who.map(cn).join(', '):'El viento cruza una aldea vacía.'];}
  return ['',''];}
function story(){const L=[];const T=a=>a.map(d=>nm(G,d.p)+({veneno:' (veneno)',amor:' (de amor)',flecha:' (flecha)'}[d.why]||'')).join(', ');
  G.hist.forEach(h=>{if(h.k==='noche'){const n=h.n,b=[];if(h.calm)b.push('los lobos no atacan');else if(n.victim>=0)b.push(`los lobos van a por <b>${esc(nm(G,n.victim))}</b>`);else b.push('los lobos no se deciden');if(n.healed>=0&&!h.calm)b.push(`la curandera protege a ${esc(nm(G,n.healed))}${n.healed===n.victim?' <b>¡y acierta!</b>':''}`);if(n.seen)b.push(`la vidente mira a ${esc(nm(G,n.seen.p))} (${n.seen.w?'lobo':'no es lobo'})`);if(n.saved)b.push('la bruja salva a la víctima');if(n.poison>=0)b.push(`la bruja envenena a ${esc(nm(G,n.poison))}`);L.push(`<li><b>🌙 Noche ${h.d}:</b> ${b.join('; ')}. ${h.deaths.length?'Muere '+esc(T(h.deaths))+'.':'No muere nadie.'}</li>`);}
    else if(h.k==='flecha')L.push(`<li><b>🏹</b> ${esc(nm(G,h.by))} ${h.deaths.length?'dispara: cae '+esc(T(h.deaths)):'no dispara'}.</li>`);
    else L.push(`<li><b>☀️ Día ${h.d}:</b> ${h.tie?'empate en la votación':h.out>=0?`el pueblo condena a <b>${esc(nm(G,h.out))}</b> (${ROLES[G.players[h.out].role].n.toLowerCase()})${h.deaths.length>1?'. También cae '+esc(T(h.deaths.slice(1))):''}`:'nadie es condenado'}.</li>`);});return L.join('');}
function awards(){const H=G.players.map(()=>[0,0]),R=G.players.map(()=>0);G.hist.forEach(h=>{if(h.k==='voto')h.votes.forEach(v=>{if(v.t>=0){H[v.v][1]++;if(isWolf(G,v.t))H[v.v][0]++;R[v.t]++;}});});const o=[];
  const a=G.players.map((p,i)=>i).filter(i=>!isWolf(G,i)&&H[i][0]).sort((x,y)=>H[y][0]-H[x][0]||H[x][1]-H[y][1])[0];if(a!=null)o.push(`👃 <b>Mejor olfato:</b> ${cn(a)}, ${H[a][0]} ${plu(H[a][0],'voto','votos')} a lobos`);
  const m=Math.max(...R);if(m>1)o.push(`🎯 <b>El más señalado:</b> ${cn(R.indexOf(m))}, ${m} votos en contra`);return o;}
/* ---------- dibujo de la plaza ---------- */
function spots(n){return Array.from({length:n},(_,k)=>{const t=n===1?.5:k/(n-1),a=Math.sin(Math.PI*t),two=n>9&&k%2;let x=95+t*1090,y=640-150*Math.pow(a,.8)+(two?-30:0);if(Math.abs(x-640)<70&&n%2)y-=12;return {x,y,s:(n>9?.78:.9)+(y-480)/160*.2};});}
function render(){if(PAD.on)return;fit();const menu=UI.modal==='menu'||!G,pl=menu?roster():G.players,n=pl.length,S=spots(n);
  document.body.classList.toggle('inmenu',menu);const mpor=menu&&innerWidth<innerHeight;document.body.classList.toggle('solo',PAD.local&&!menu||mpor);
  put($('#menu'),menu&&!mpor?menuHTML():'');
  const F=$('#figs');while(F.children.length>n)F.lastChild.remove();while(F.children.length<n){const d=document.createElement('div');d.className='vec';d.innerHTML='<div class="bub"></div><div class="bdg"></div><div class="fg"></div><div class="nm"></div>';F.appendChild(d);}
  const t=menu?0:el(),ph=menu?'':G.ph,cnt={},sh=ph==='recuento'?Math.max(0,Math.floor((t-1.6)/VT)+1):0;
  if(ph==='recuento')G.votes.slice(0,sh).forEach(v=>{if(v.t>=0)cnt[v.t]=(cnt[v.t]||0)+1;});
  if(ph==='dia')live(G).forEach(i=>{const a=G.acc[i];if(a!=null&&G.players[a].alive)cnt[a]=(cnt[a]||0)+1;});
  pl.forEach((p,i)=>{const d=F.children[i],s=S[i],al=menu||seenAlive(i),r=menu?null:shownRole(i),win=!menu&&G.phase==='over'&&G.win.who.includes(i);
    const st=`left:${s.x.toFixed(1)}px;top:${s.y.toFixed(1)}px;--s:${s.s.toFixed(3)};--c:${p.color};--nw:${Math.max(74,Math.min(150,1090/Math.max(1,n-1)-8)).toFixed(0)}px;z-index:${Math.round(s.y)}`;if(d.__s!==st){d.__s=st;d.style.cssText=st;}
    const cl='vec'+(i%2?' up':'')+(al?'':' dead')+(win?' win':'')+(ph==='voto'&&G.cand&&!G.cand.includes(i)?' dim':'')+(ph==='recuento'&&t>=cntAt()&&G.res.out===i?' hit':'')+(ph==='caza'&&G.hunt[0]===i?' hunt':'');if(d.className!==cl)d.className=cl;
    put(d.children[2],!al&&!(G.phase==='over')?tombSVG():figSVG(p.look,p.color,{role:r}));
    put(d.children[3],`<span>${esc(p.name)}</span>${r?`<small style="--rc:${ROLES[r].c}">${ROLES[r].e} ${ROLES[r].n}</small>`:menu?`<small>${p.ai?'🤖 bot':'📱 listo'}</small>`:''}${menu&&p.pid?`<button class="kick" data-act="kick" data-p="${p.pid}" title="Quitar">✕</button>`:''}`);
    let b='';if(!menu){if(cnt[i])b+=`<i class="cnt">${ph==='dia'?'👉':'🗳️'} ${cnt[i]}</i>`;if(al&&ph==='voto'&&G.acts[i]&&G.acts[i].lock)b+='<i class="ok">✓</i>';if(al&&ph==='dia'&&!p.ai&&G.ready[i])b+='<i class="ok">✋</i>';if(!p.ai&&G.phase==='play'&&away(p.pid))b+='<i class="nof">📵</i>';if(G.phase==='over'&&G.love&&G.love.includes(i))b+='<i>💘</i>';}put(d.children[1],b);
    let bu='';if(ph==='dia'){const q=G.say.slice(-4).filter(x=>x.p===i).pop();if(q&&NOW()-q.at<6500)bu=`<div class="b-${q.k}">${esc(q.x)}</div>`;}put(d.children[0],bu);});
  /* flechas de voto */
  let sv='';if(ph==='recuento')G.votes.slice(0,sh).forEach(v=>{if(v.t<0)return;const a=S[v.v],b=S[v.t],y1=a.y-95*a.s,y2=b.y-105*b.s,mx=(a.x+b.x)/2,my=Math.min(y1,y2)-60-Math.abs(a.x-b.x)*.12;sv+=`<path d="M${a.x} ${y1}Q${mx} ${my} ${b.x} ${y2}" stroke="${pl[v.v].color}" marker-end="url(#ar${v.v})"/><marker id="ar${v.v}" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4.5" markerHeight="4.5" orient="auto"><path d="M0 0 10 5 0 10Z" fill="${pl[v.v].color}" stroke="none"/></marker>`;});put($('#vt'),sv);
  const H=$('#hud');H.hidden=menu;if(!menu){const [a,b]=banner();put($('#ban'),`<h2>${a}</h2><p><span>${b}</span></p>`);const l=secs(G);
    const T=$('#clk');T.textContent=l==null||ph==='amanecer'||ph==='recuento'?'':(G.left!=null?'⏸ ':'')+fmtT(Math.ceil(l));T.className=l!=null&&l<=10?'t2':l!=null&&l<=30?'t1':'';
    const need0=need(G).length,H0=G.players.filter((p,i)=>ph==='reparto'?!p.ai:p.alive&&(ph!=='dia'||!p.ai)).length;
    put($('#stat'),['reparto','noche','bruja','voto','dia'].includes(ph)&&H0?`<div class="bar"><i style="width:${(100*(H0-need0)/H0).toFixed(0)}%"></i></div><span>${{reparto:'Han visto su carta',noche:'Han contestado',bruja:'Han contestado',voto:'Han votado',dia:'Listos para votar'}[ph]}: ${H0-need0} de ${H0}</span>`:'');
    put($('#hb'),(ph==='dia'?'<button class="btn" data-act="plus">+1 min</button><button class="btn pri" data-act="next">🗳️ Votar ya</button>':ph==='fin'?'':`<button class="btn" data-act="next">⏭ ${ph==='reparto'?'Empezar ya':'Seguir'}</button>`)+(ph==='fin'||ph==='amanecer'||ph==='recuento'?'':`<button class="btn" data-act="pause">${G.left!=null?'▶ Reanudar':'⏸ Pausa'}</button>`));
    put($('#fin'),G.phase==='over'?finHTML():'');}
  put($('#top'),`${menu?'':'<button class="ib" data-act="menu" title="Volver al menú">☰</button>'}<button class="ib" data-act="rules" title="Reglas">❓</button><button class="ib${SND.voz?'':' offi'}" data-act="voz" title="Narrador">🗣️</button><button class="ib${SND.on?'':' offi'}" data-act="snd" title="Sonido">${SND.on?'🔊':'🔇'}</button>${WEB&&!menu?'<button class="ib" data-act="qr" title="Unir móviles">📱</button>':''}<button class="ib" data-act="full" title="Pantalla completa">⛶</button>`);
  const M=$('#modal'),mo=UI.modal==='menu'?null:UI.modal;put(M,UI.rules?rulesHTML():mo==='qr'?`<div class="card panel"><h2>📱 Volver a entrar</h2><div class="qrbox big">${qrOf(joinURL())}</div><p>Quien haya perdido la conexión puede recuperar su sitio.</p><button class="btn" data-act="close">Cerrar</button></div>`:mo==='exit'?'<div class="card panel"><h2>¿Salir al menú?</h2><p>La partida se guarda y podréis continuarla.</p><div class="row"><button class="btn pri" data-act="exit">Salir</button><button class="btn" data-act="close">Seguir jugando</button></div></div>':'');M.className=UI.rules||mo?'on':'';
  if(PAD.local&&!menu){PAD.state=JSON.parse(JSON.stringify(snapshot('local')));padRender();}else put($('#pad'),mpor?menuPor():'');}
function rulesHTML(){return `<div class="card panel rules"><h2>Cómo se juega</h2><ul>${GAME.rules.map(r=>`<li>${r}</li>`).join('')}</ul><h3>Personajes</h3><div class="rgrid">${Object.keys(ROLES).map((k,i)=>`<div style="--rc:${ROLES[k].c}">${faceSVG(i,COLORS[i],k)}<p><b>${ROLES[k].e} ${ROLES[k].n}</b><br>${ROLES[k].d}</p></div>`).join('')}<div style="--rc:#ff5a7a"><span class="bigh">💘</span><p><b>Flechazo</b><br>Dos personas al azar se enamoran. Si una muere, la otra también. Si son lobo y vecino, ganan juntos al quedarse solos.</p></div></div><p class="credits">${GAME.credits}</p><button class="btn pri" data-act="close">Cerrar</button></div>`;}
function finHTML(){const A=awards(),M=UI.mark||{},ks=Object.keys(M).filter(k=>G.players.some(p=>p.name===k&&!p.ai)).sort((a,b)=>M[b].w-M[a].w);
  return `<div class="row"><button class="btn pri big" data-act="again">🔁 Otra partida</button><button class="btn" data-act="story">📜 ${UI.story?'Cerrar':'Qué pasó de verdad'}</button><button class="btn" data-act="exit">☰ Menú</button></div>${UI.story?`<div class="card story"><ul>${story()}</ul></div>`:`<div class="aw">${A.map(a=>`<span>${a}</span>`).join('')}${ks.length?`<span>🏆 <b>Victorias:</b> ${ks.map(k=>`${esc(k)} ${M[k].w}/${M[k].g}`).join(' · ')}</span>`:''}</div>`}`;}
function fit(){const s=$('#stage'),W=innerWidth,H=innerHeight,por=W<H,solo=PAD.local&&G&&UI.modal!=='menu'||por&&(!G||UI.modal==='menu');let w=W,h=H,x=W/2,y=H/2;if(solo){if(por){h=W*9/16;y=h/2;}else{w=W-Math.min(380,W*.36);x=w/2;}}const k=Math.min(w/1280,h/720);const t=`translate(-50%,-50%) scale(${k.toFixed(4)})`;if(s.__t!==t+x+y){s.__t=t+x+y;s.style.transform=t;s.style.left=x+'px';s.style.top=y+'px';document.documentElement.style.setProperty('--sh',(720*k)+'px');}
  document.body.classList.toggle('por',por);}
addEventListener('resize',()=>{if(!PAD.on)render();});
/* ---------- botones de la tele ---------- */
document.addEventListener('click',e=>{const t=e.target.closest('[data-act]');if(!t||t.disabled)return;const a=t.dataset.act,m=UI.menu;if(a==='more'){e.preventDefault();UI.more=!UI.more;render();return;}
  if(a[0]==='p'&&a[1]==='_'){padAct(a,t);return;}if(PAD.on){if(a==='close'){UI.rules=false;padRules();}return;}
  switch(a){
    case 'bot':m.bots=Math.max(0,Math.min(MAXP-Object.keys(LOB).length,m.bots+ +t.dataset.d));menuSave();break;
    case 'lvl':m.lvl=+t.dataset.v;menuSave();break;
    case 'op':{const v=t.dataset.v;m.opts[t.dataset.id]=isNaN(+v)?v:+v;menuSave();break;}
    case 'dk':case 'dw':{const n=Math.max(MINP,roster().length),o=m.opts;if(t.dataset.k==='flechazo'){o.flechazo=o.flechazo?0:1;menuSave();break;}if(!o.custom){const d=deckAuto(n);o.custom=1;o.lobos=d.lobo;['vidente','curandera','cazador','bruja','bufon'].forEach(k=>o[k]=d[k]);}if(a==='dw')o.lobos=Math.max(1,Math.min(5,(o.lobos||deckAuto(n).lobo)+ +t.dataset.d));else o[t.dataset.k]=o[t.dataset.k]?0:1;menuSave();break;}
    case 'drec':m.opts.custom=0;menuSave();break;
    case 'kick':if(ROOM)ROOM.emitTo(t.dataset.p,'kick',1);delete LOB[t.dataset.p];break;
    case 'start':{const pl=roster().filter(p=>p.ai||phoneUp(p.pid));const er=deckErr(pl.length,deckOf(pl.length,m.opts));if(er){toast(er);break;}PAD.local=false;newGame(pl);break;}
    case 'solo':{const nm0='Tú',lk=6,pl=[{name:nm0,pid:'local',ai:0,look:lk,color:COLORS[lk]}],o=[...Array(12).keys()].filter(i=>i!==lk);for(let i=0;i<7;i++)pl.push({name:BOTNAMES[o[i]],ai:m.lvl,look:o[i],color:COLORS[o[i]]});const er=deckErr(8,deckOf(8,m.opts));if(er)m.opts.custom=0;PAD.local=true;newGame(shuffle(pl));break;}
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
    case 'next':{if((G.ph==='amanecer'&&el()<(G.isShot?2.5:4))||(G.ph==='recuento'&&el()<cntAt()+.5))break;if(NOW()-(UI.nx||0)<700)break;UI.nx=NOW();if(G.left!=null)G.left=null;G.end=NOW()-1;stepRules(G,()=>false);changed();break;}
    case 'snd':SND.on=!SND.on;try{localStorage.setItem('lobos-snd',SND.on?'1':'0');}catch(x){}if(!SND.on)hush();break;
    case 'voz':SND.voz=!SND.voz;try{localStorage.setItem('lobos-voz',SND.voz?'1':'0');}catch(x){}if(!SND.voz)hush();toast(SND.voz?'🗣️ Narrador activado':'🗣️ Narrador apagado: el texto sigue en pantalla');break;
    case 'full':try{document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>toast('Este navegador no deja poner la pantalla completa aquí'));}catch(x){toast('Este navegador no deja poner la pantalla completa aquí');}break;
    case 'install':{const ev=UI.instEv;if(ev){UI.instEv=null;ev.prompt();}break;}
  }render();});
/* ---------- anfitrión: a cada móvil, solo lo suyo ---------- */
const seatOf=pid=>G?G.players.findIndex(p=>p.pid===pid):-1;
function snapshot(pid){const i=seatOf(pid),p=G.players[i];
  const dead=i>=0&&!seenAlive(i),K=i>=0?knows(G,i):{},[bt,bs]=banner();if(i>=0&&!p.alive&&!dead)G.players.forEach((q,j)=>{if(j!==i&&K[j]&&!(p.role==='lobo'&&q.role==='lobo'))delete K[j];});
  G.players.forEach((q,j)=>{if(!q.alive&&seenAlive(j)&&j!==i&&!(p&&p.role==='lobo'&&q.role==='lobo'))delete K[j];const r=shownRole(j);if(r)K[j]=r;});
  const S={k:'game',id:G.id,seq:G.seq,ph:G.ph,day:G.day,bt,bs,me:i,p:G.players.map((q,j)=>({n:q.name,c:q.color,l:q.look,a:seenAlive(j)?1:0,r:K[j]||null})),left:secs(G),paused:G.left!=null,over:G.phase==='over'};
  if(i<0){S.free=G.phase==='play'?G.players.map((q,j)=>j).filter(j=>!G.players[j].ai&&away(G.players[j].pid)):[];return S;}
  S.role=p.role;S.love=G.love&&G.love.includes(i)?(G.love[0]===i?G.love[1]:G.love[0]):null;S.seen=(G.seer[i]||[]).map(x=>[x.p,x.w?1:0]);S.dead=dead;S.ok=!!G.ready[i];if(p.role==='bruja')S.pot=G.pot;
  S.ask=ask(G,i);if(G.ph==='dia'&&!dead){S.talk=live(G).filter(j=>j!==i);S.acc=G.acc[i]==null?null:G.acc[i];}
  if(S.over)S.won=G.win.who.includes(i);return S;}
let pushT=null;
function pushState(now){if(!ROOM||PAD.on)return;clearTimeout(pushT);const go=()=>{if(!G)return;ROOM.phones().forEach(p=>{try{ROOM.emitTo(p.peer,'state',snapshot(p.peer));}catch(e){console.error(e);}});};if(now)go();else pushT=setTimeout(go,60);}
function lobbyAll(){if(!ROOM||PAD.on||G)return;const pl=roster();ROOM.phones().forEach(p=>{const L=LOB[p.peer];ROOM.emitTo(p.peer,'state',{k:'lobby',me:L?{n:L.name,l:L.look,c:COLORS[L.look]}:null,p:pl.map(q=>({n:q.name,c:q.color,l:q.look})),full:!L&&Object.keys(LOB).length>=MAXP,busy:Object.values(LOB).map(x=>x.look)});});}
function onCmd(pid,c){if(!c||!G)return;let i=seatOf(pid),ch=false;
  if(c.a==='claim'&&i<0){const q=G.players[+c.i];if(q&&!q.ai&&away(q.pid)){delete LOB[q.pid];q.pid=pid;toast(`📱 ${esc(q.name)} ha vuelto a entrar`);changed();}return;}
  if(i<0)return;
  if(c.a==='emo'){showEmo(i,c.e);return;}
  if(G.phase!=='play'||G.left!=null)return;if(c.q!==G.seq)return pushState();
  if(c.a==='ok'&&(G.ph==='reparto'||G.ph==='dia'&&G.players[i].alive)){G.ready[i]=G.ph==='dia'?!G.ready[i]:true;ch=true;}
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
function boot(){window.__PADSTATE=()=>PAD.state;window.__SND0=BUF;if(padInit())return;menuInit();UI.modal='menu';hostInit();render();if(!window.__noesc)escInit();
  window.__G=()=>G;window.__UI=UI;window.__ESC=ESC;window.__JOIN=()=>joinURL();window.__R={newState,stepRules,advance,ask,doSel,doLock,doSave,doSay,knows,deckOf,deckAuto,deckErr,live,wolves,snapshot,resume,setG:g=>{G=g;UI.modal=null;UI.seq=null;},changed,render,COLORS,BOTNAMES,pause,addTime,kill,dawn,startNight,setPh,onCmd};}
