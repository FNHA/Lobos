/* ===== MÓVIL (mando) ===== dibuja lo que la tele le manda; no conoce ningún secreto ajeno ===== */
function padInit(){const m=/^#j=([a-z0-9]+)\.([A-Za-z0-9_-]+)/.exec(location.hash);if(!m)return false;
  PAD.on=true;document.body.classList.add('padmode');try{PAD.name=localStorage.getItem('lobos-nombre')||'';}catch(e){}
  ROOM=relayRoom(false,m[1],m[2],{net:padRender});ROOM.on('state',({data})=>padRecv(data));ROOM.on('kick',()=>{PAD.out=true;ROOM.presence({name:null});padRender();});
  try{const l=localStorage.getItem('lobos-look');PAD.look=l==null?null:+l;}catch(e){}if(PAD.name)ROOM.presence({name:PAD.name,look:PAD.look});padRender();
  const wl=()=>{try{if(navigator.wakeLock&&!document.hidden)navigator.wakeLock.request('screen').catch(()=>{});}catch(e){}};document.addEventListener('visibilitychange',()=>{if(!document.hidden){wl();ROOM.retry();}});addEventListener('click',wl,{once:true});return true;}
/* recibe el estado, venga de la tele o de esta misma pantalla (modo solo): al cambiar de pregunta se limpia lo pendiente */
function padTake(d){const o=PAD.state;PAD.state=d;PAD.at=Date.now();if(d&&d.k==='game'){const k=d.seq+'|'+(d.ask?d.ask.t:'')+(d.ph==='reparto');if(PAD.key!==k){PAD.key=k;PAD.pick=null;PAD.sent=null;PAD.top=true;if((d.ask&&!d.ask.lock)||d.ph==='reparto'||d.ph==='dia'||d.tri===d.me){try{navigator.vibrate&&navigator.vibrate([60,60,60]);}catch(e){}beep();}}
    if(PAD.sent&&Date.now()-PAD.sent>2500)PAD.sent=null;if(d.ask&&d.ask.lock)PAD.sent=null;if(o&&o.id!==d.id){PAD.see=false;PAD.gh=false;PAD.nts=null;}}else PAD.key=null;}
function padRecv(d){padTake(d);padRender();}
function padSend(c){if(PAD.state&&PAD.state.k==='game')c.q=PAD.state.seq;if(PAD.local){onCmd('local',c);return;}ROOM.emit('cmd',c);try{navigator.vibrate&&navigator.vibrate(12);}catch(e){}}
function padAct(a,t){const S=PAD.state;switch(a){
    case 'p_join':{const n=($('#pname')||{}).value;const v=String(n||'').trim().slice(0,14);if(!v){toast('Escribe tu nombre');return;}PAD.name=v;PAD.edit=false;PAD.out=false;try{localStorage.setItem('lobos-nombre',v);}catch(e){}ROOM.presence({name:v,look:PAD.look});break;}
    case 'p_look':PAD.look=+t.dataset.i;try{localStorage.setItem('lobos-look',PAD.look);}catch(e){}ROOM.presence({look:PAD.look});break;
    case 'p_edit':PAD.edit=true;break;
    case 'p_sel':if(S.ask&&!S.ask.lock){S.ask.sel=+t.dataset.t;padSend({a:'sel',t:+t.dataset.t});}break;
    case 'p_save':if(S.ask&&S.ask.save&&!S.ask.lock){S.ask.save.on=!S.ask.save.on;padSend({a:'save'});}break;
    case 'p_lock':if(PAD.sent)break;{const n=PAD.sent=Date.now();padSend({a:'lock',t:S.ask.sel});setTimeout(()=>{if(PAD.sent===n){PAD.sent=null;PAD.local&&G?render():padRender();}},2700);}break;
    case 'p_ok':S.ok=!S.ok;padSend({a:'ok'});break;
    case 'p_tk':PAD.pick=PAD.pick===+t.dataset.t?null:+t.dataset.t;break;
    case 'p_say':padSend({a:'say',k:t.dataset.k,t:PAD.pick});PAD.pick=null;if(!PAD.local)toast('📺 Dicho en la plaza',1200);break;
    case 'p_claim':padSend({a:'claim',i:+t.dataset.i});break;
    case 'p_emo':PAD.emo=!PAD.emo;break;
    case 'p_e':padSend({a:'emo',e:t.dataset.e});PAD.emo=false;break;
    case 'p_gh':PAD.gh=!PAD.gh;break;
    case 'p_note':{const N=notes(S),j=t.dataset.i;N[j]=((N[j]||0)+1)%4;try{localStorage.setItem('lobos-notas',JSON.stringify({id:S.id,n:N}));}catch(e){}break;}
    case 'p_nt':PAD.nt=!PAD.nt;break;
    case 'p_hm':PAD.hm=!PAD.hm;break;
    case 'p_host':if(t.dataset.k==='exit'&&!PAD.ex){PAD.ex=Date.now();setTimeout(()=>{PAD.ex=0;padRender();},3500);break;}PAD.ex=0;padSend({a:'host',k:t.dataset.k,d:t.dataset.d,v:t.dataset.v});break;
    case 'p_rules':UI.rules=true;if(PAD.on)padRules();else render();return;
    case 'p_retry':ROOM.retry();break;}
  if(PAD.local&&G){render();}else padRender();}
function padRules(){const M=$('#modal');put(M,UI.rules?rulesHTML():'');M.className=UI.rules?'on':'';}
/* la carta solo se ve mientras se mantiene el dedo encima */
addEventListener('pointerdown',e=>{if(e.target.closest&&e.target.closest('.hold')){PAD.see=true;document.body.classList.add('see');}},true);
['pointerup','pointercancel','blur'].forEach(k=>addEventListener(k,()=>{if(PAD.see){PAD.see=false;PAD.seenOnce=PAD.state&&PAD.state.id;document.body.classList.remove('see');setTimeout(()=>PAD.local&&G?render():padRender(),30);}},true));
addEventListener('contextmenu',e=>{if(e.target.closest&&e.target.closest('.hold'))e.preventDefault();});
/* cuaderno privado: solo se guarda en este móvil */
const NOTE=['','😇','🤔','🐺'];
function notes(S){if(PAD.nts)return PAD.nts;let q=null;try{q=JSON.parse(localStorage.getItem('lobos-notas')||'null');}catch(e){}return PAD.nts=q&&q.id===S.id?q.n:{};}
function padNotes(S){const N=notes(S);return `<button class="btn fold" data-act="p_nt">📝 Mis notas ${PAD.nt?'▴':'▾'}</button>${PAD.nt?`<div class="card pq"><p class="sub">Toca para marcar: 😇 de fiar, 🤔 dudoso, 🐺 lobo. Solo lo ves tú.</p><div class="pg nts">${S.p.map((q,j)=>j===S.me?'':`<button class="pp${q.a?'':' x'}" data-act="p_note" data-i="${j}" style="--c:${q.c}">${faceSVG(q.l,q.c)}<span>${esc(q.n)}</span><i>${NOTE[N[j]||0]||'·'}</i></button>`).join('')}</div></div>`:''}`;}
/* mando del anfitrión */
const hb=(k,l,c,x)=>`<button class="btn${c?' '+c:''}" data-act="p_host" data-k="${k}"${x||''}>${l}</button>`;
function hostLobby(H,n){return `<div class="card pc host"><h3>👑 Mandas tú en la tele</h3><div class="mline mc"><b>Bots</b><span class="step"><button class="mini" data-act="p_host" data-k="bot" data-d="-1">−</button><b>${H.bots}</b><button class="mini" data-act="p_host" data-k="bot" data-d="1">+</button></span></div>
  <div class="mline mc"><span class="seg">${PRE.slice(0,3).map(([v,l])=>`<button data-act="p_host" data-k="pre" data-v="${v}" class="${H.pre===v?'on':''}">${l}</button>`).join('')}</span></div>${H.err?`<p class="sub">${H.err}</p>`:''}${hb('start',`🌙 Empezar con ${n}`,'pri big',H.err?' disabled':'')}${H.sv?hb('continue','↩ Continuar la de antes'):''}</div>`;}
function hostGame(S){const L=S.over?hb('again','🔁 Otra partida','pri')+hb('exit','☰ Menú'):hb('pause',S.paused?'▶ Reanudar':'⏸ Pausa')+(S.ph==='dia'?hb('plus','+1 min')+hb('next','🗳️ Votar ya'):hb('next','⏭ Seguir'))+(S.out&&!S.turbo?hb('turbo','⏩ Final rápido','pri'):'')+hb('exit',PAD.ex?'¿Seguro? Toca otra vez':'☰ Menú');
  return S.over?`<div class="hbtn">${L}</div>`:`<button class="btn fold" data-act="p_hm">👑 Mando de la tele ${PAD.hm?'▴':'▾'}</button>${PAD.hm?`<div class="hbtn">${L}</div>`:''}`;}
const pBtn=(S,j,act,on,mk)=>`<button class="pp${on?' on':''}" data-act="${act}" data-t="${j}" style="--c:${S.p[j].c}">${faceSVG(S.p[j].l,S.p[j].c)}<span>${esc(S.p[j].n)}</span>${mk||notes(S)[j]?`<i>${mk||''}${NOTE[notes(S)[j]||0]}</i>`:''}</button>`;
function padCard(S){const r=ROLES[S.role],me=S.p[S.me],L=[];if(S.bit)L.push(`🩸 <b>Te han mordido.</b> Antes eras ${S.bit}; ahora eres lobo y ganas con la manada.`);if(S.role==='gemelo'){const w=S.p.find((q,j)=>j!==S.me&&q.r==='gemelo');if(w)L.push(`👯 Tu gemelo es <b>${esc(w.n)}</b>`);}if(wolfRole(S.role)){const w=S.p.filter((q,j)=>j!==S.me&&wolfRole(q.r));L.push(w.length?`Tu manada: <b>${w.map(q=>esc(q.n)).join(', ')}</b>`:'Eres el único lobo.');}
  S.seen.forEach(([j,w])=>L.push(`🔮 ${esc(S.p[j].n)}: <b>${w?'es lobo':'no es lobo'}</b>`));S.vig.forEach(([j,s,d])=>L.push(`🔭 Noche ${d}: ${esc(S.p[j].n)} <b>${s?'salió de casa':'no salió'}</b>`));if(S.pot)L.push(`Pociones: vida ${S.pot.life?'✅':'gastada'}, veneno ${S.pot.death?'✅':'gastado'}`);if(S.love!=null)L.push(`💘 Estás enamorado de <b>${esc(S.p[S.love].n)}</b>. Si uno muere, el otro también.`);
  return `<div class="hold" style="--rc:${r.c}"><div class="cback"><span>🌙</span><b>Mantén pulsado para ver tu carta</b><small>Que no mire nadie</small></div><div class="cfront">${figSVG(me.l,me.c,{role:S.role})}<div><h2>${r.n}</h2><p>${r.d}</p>${L.map(x=>`<p class="k">${x}</p>`).join('')}${S.ph==='reparto'?`<p class="tip">💡 ${r.tip}</p>`:''}</div></div></div>`;}
function padHTML(){const S=PAD.state;
  if(!S){if(NET.err==='nocrypto')return '<div class="card pc"><h2>Navegador antiguo</h2><p>Este navegador no admite la conexión cifrada. Prueba con Chrome o Safari actualizados.</p></div>';
    return `<div class="card pc"><h2>${NET.err?'Buscando la tele…':'Conectando…'}</h2><p>${NET.err?'La tele no responde. Comprueba que tiene el juego abierto y que hay internet.':'Un momento.'}</p>${NET.err?'<button class="btn pri" data-act="p_retry">Reintentar</button>':''}</div>`;}
  if(S.k==='lobby'){const form=!S.me||PAD.edit||PAD.out;return `<h1>Lobos y Aldeanos</h1>${S.host&&S.me&&!form?hostLobby(S.host,S.p.length):''}${form?`<div class="card pc"><h2>¿Cómo te llamas?</h2>${S.full?'<p>La aldea está llena (12).</p>':`<input id="pname" maxlength="14" autocomplete="off" placeholder="Tu nombre" value="${esc(PAD.name||'')}"><button class="btn pri big" data-act="p_join">Entrar en la aldea</button>`}</div>`
      :`<div class="card pc mec" style="--c:${S.me.c}">${figSVG(S.me.l,S.me.c)}<h2>${esc(S.me.n)}</h2><p>Ya estás en la plaza. Espera a que empiece la partida en la tele.</p><button class="btn" data-act="p_edit">Cambiar nombre</button><h3 style="margin:16px 0 8px">Elige tu aspecto</h3><div class="lk">${LOOKS.map((q,i)=>`<button data-act="p_look" data-i="${i}" class="${i===S.me.l?'on':''}" style="--c:${COLORS[i]}"${S.busy.includes(i)&&i!==S.me.l?' disabled':''}>${faceSVG(i,COLORS[i])}</button>`).join('')}</div></div>`}
      <div class="card pc"><h3>En la aldea: ${S.p.length}</h3><p>${S.p.map(q=>esc(q.n)).join(', ')||'Nadie todavía'}</p></div>${tools(false)}`;}
  if(S.me<0)return `<h1>Lobos y Aldeanos</h1><div class="card pc"><h2>Hay una partida en marcha</h2><p>${S.free.length?'Si se te cortó la conexión, recupera tu sitio:':'Entrarás en la siguiente.'}</p>${S.free.map(j=>`<button class="pp wide" data-act="p_claim" data-i="${j}" style="--c:${S.p[j].c}">${faceSVG(S.p[j].l,S.p[j].c)}<span>Soy ${esc(S.p[j].n)}</span></button>`).join('')}</div>${!S.free.length&&!PAD.name?'<div class="card pc"><input id="pname" maxlength="14" placeholder="Tu nombre"><button class="btn pri" data-act="p_join">Apuntarme a la siguiente</button></div>':''}`;
  const me=S.p[S.me],Q=S.ask;let h=`<div class="ph0" style="--c:${me.c}">${faceSVG(me.l,me.c)}<b>${esc(me.n)}</b><span id="pclk"></span></div><div class="pban"><h2>${S.bt}</h2><p>${S.bs}</p></div>`;
  if(S.paused)h+='<div class="card pc"><h2>⏸ Pausa</h2><p>La partida sigue cuando la reanuden en la tele.</p></div>';
  else if(S.over)h+=`<div class="card pc"><h2>${S.won?'🏆 ¡Has ganado!':'Esta vez no'}</h2><p>Eras ${ROLES[S.role].n.toLowerCase()} ${ROLES[S.role].e}. ${PAD.local?'':'En la tele podéis ver qué pasó de verdad.'}</p></div>${PAD.local?`<button class="btn pri big" data-act="again">🔁 Otra partida</button><button class="btn big" data-act="menu">☰ Menú</button><div class="card story" style="width:auto;max-height:none;font-size:17px"><h3 style="margin-bottom:6px">Qué pasó de verdad</h3><ul>${story()}</ul></div>`:''}`;
  else if(S.ph==='reparto')h+=padCard(S)+`<button class="btn pri big" data-act="p_ok"${S.ok?' disabled':''}>${S.ok?'✅ Esperando a los demás':'He visto mi carta'}</button>`;
  else if(Q){const last=S.seen[S.seen.length-1];
    if(Q.lock)h+=`<div class="card pc"><h2>✅ Hecho</h2>${S.role==='vidente'&&S.ph==='noche'&&last?`<p>${esc(S.p[last[0]].n)} <b>${last[1]?'es lobo':'no es lobo'}</b>.</p>`:Q.cl?`<p>${Q.sel>=0?'Has votado condenar.':'Has votado perdonar.'}</p>`:Q.sel>=0&&Q.sel!=null?`<p>Has elegido a ${esc(S.p[Q.sel].n)}.</p>`:'<p>Has pasado.</p>'}<p class="sub">Esperando a los demás. Mira la tele.</p></div>`;
    else{h+=`<div class="card pq"><h2>${Q.t}</h2><p class="sub">${esc(Q.h)}</p>`;if(Q.save)h+=`<button class="sv${Q.save.on?' on':''}" data-act="p_save"${Q.save.can?'':' disabled'}>${esc(Q.save.txt)}${Q.save.can?`<b>${Q.save.on?Q.save.yes:Q.save.no}</b>`:''}</button>`;
      h+=Q.cl?`<button class="pp wide con${Q.sel===Q.c[0]?' on':''}" data-act="p_sel" data-t="${Q.c[0]}"><span>${Q.cl}</span></button>`:`<div class="pg">${Q.c.map(j=>pBtn(S,j,'p_sel',Q.sel===j,Q.marks&&Q.marks[j])).join('')}</div>`;h+=`${Q.x&&Q.c.length?`<button class="pp wide${Q.sel===-1?' on':''}" data-act="p_sel" data-t="-1"><span>${Q.x}</span></button>`:''}
      <button class="btn pri big" data-act="p_lock"${(Q.sel==null&&!(Q.save&&Q.x))||PAD.sent?' disabled':''}>${PAD.sent?'Enviando…':Q.sel==null&&!(Q.save&&Q.x)?'Elige a alguien':'Confirmar'}</button></div>`;}}
  else if(S.dead)h+=`<div class="card pc"><h2>👻 Has muerto</h2><p>Quédate a verlo, pero no digas nada.</p></div>`;
  else if(S.ph==='dia'){h+=`<div class="card pq"><p class="sub">Hablad en voz alta. Si quieres que conste en la tele (y que lo oigan los bots), toca a alguien.</p><div class="pg">${S.talk.map(j=>pBtn(S,j,'p_tk',PAD.pick===j,S.acc===j?'👉':'')).join('')}</div>${PAD.pick!=null&&S.talk.includes(PAD.pick)?`<div class="says"><button class="btn" data-act="p_say" data-k="acusa">👉 Sospecho de ${esc(S.p[PAD.pick].n)}</button><button class="btn" data-act="p_say" data-k="pregunta">❓ Preguntar a ${esc(S.p[PAD.pick].n)}</button><button class="btn" data-act="p_say" data-k="confia">🤝 Me fío de ${esc(S.p[PAD.pick].n)}</button><button class="btn" data-act="p_say" data-k="vidente">🔮 «Soy vidente y es lobo»</button></div>`:''}<button class="btn big${S.ok?'':' pri'}" data-act="p_ok">${S.ok?'✋ Listo. Tocar para seguir hablando':'🗳️ Listo para votar'}</button></div>`;}
  else if(S.ph==='defensa')h+=S.tri===S.me?`<div class="card pq"><h2>⚖️ Defiéndete</h2><p class="sub">Tienes la palabra: habla en voz alta y convence al pueblo.</p><div class="says"><button class="btn" data-act="p_say" data-k="niega">🙅 «Os equivocáis de persona»</button></div><button class="btn pri big" data-act="p_ok"${S.ok?' disabled':''}>He terminado</button></div>`:`<div class="card pc"><h2>🤫 Silencio</h2><p>${esc(S.p[S.tri].n)} se está defendiendo.</p></div>`;
  else if(S.ph==='juicio')h+='<div class="card pc"><h2>⚖️ Te están juzgando</h2><p>El pueblo decide ahora si te condena o te perdona.</p></div>';
  else h+=`<div class="card pc"><h2>📺 Mira la tele</h2>${S.ph==='amanecer'&&S.alfa?'<p>Y revisa tu carta: esta noche puede haber cambiado.</p>':''}</div>`;
  if(S.dead&&!S.over&&S.p.some((q,j)=>q.r&&q.a))h+=`<button class="btn" data-act="p_gh">${PAD.gh?'Ocultar las cartas':'👻 Ver todas las cartas'}</button>${PAD.gh?`<div class="card pc gh">${S.p.map(q=>`<div class="${q.a?'':'x'}">${esc(q.n)}<span>${q.r?ROLES[q.r].e+' '+ROLES[q.r].n:''}</span></div>`).join('')}</div>`:''}`;
  if(S.ph!=='reparto'&&!S.over&&!S.dead)h+=padCard(S);
  if(PAD.local&&S.out&&!S.over&&!S.turbo)h+='<button class="btn pri big" data-act="turbo">⏩ Ver el final rápido</button>';
  if(S.host)h+=hostGame(S);if(!S.over&&!S.dead)h+=padNotes(S);
  return h+tools(true);}
function tools(g){return `<div class="ptools">${g?'<button class="btn" data-act="p_emo">💬 Reacción</button>':''}<button class="btn" data-act="p_rules">❓ Reglas</button></div>${g&&PAD.emo?`<div class="pemos">${EMOS.map(e=>`<button data-act="p_e" data-e="${e}">${e}</button>`).join('')}</div>`:''}`;}
function padRender(){if(!PAD.on&&!PAD.local)return;if(PAD.see)return;const a=document.activeElement;if(a&&a.id==='pname'&&PAD.state&&PAD.state.k==='lobby'&&!PAD.state.me&&PAD.lk==='f')return;PAD.lk=PAD.state&&PAD.state.k==='lobby'&&(!PAD.state.me||PAD.edit)?'f':'';put($('#pad'),padHTML());if(PAD.top){PAD.top=false;if(PAD.on)scrollTo(0,0);else $('#pad').scrollTop=0;}padClk();}
function padClk(){const e=$('#pclk'),S=PAD.state;if(!e||!S||S.k!=='game')return;const l=S.left==null||TIMED.includes(S.ph)?null:S.paused?S.left:Math.max(0,S.left-(PAD.local?0:(Date.now()-PAD.at)/1000));const t=l==null?'':fmtT(Math.ceil(l));if(e.textContent!==t)e.textContent=t;e.className=l!=null&&l<=10?'t2':'';}
setInterval(()=>{if(PAD.on)padClk();},500);
