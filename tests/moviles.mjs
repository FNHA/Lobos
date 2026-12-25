// Tele + 5 móviles en Chrome de verdad, con cifrado. Local por defecto; en directo: URL=https://fnha.github.io/Lobos/ node moviles.mjs
import {chromium} from 'playwright';import {spawn} from 'child_process';import http from 'http';import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';
const here=path.dirname(fileURLToPath(import.meta.url)),LIVE=!!process.env.URL,BASE=process.env.URL||'http://127.0.0.1:8090/';
const err=[],ok=(t,b,x)=>{console.log(b?'✅':'❌',t,x?JSON.stringify(x):'');if(!b)err.push(t);};
let br,sv;if(!LIVE){br=spawn(process.execPath,[path.join(here,'broker.js'),'8888'],{stdio:'ignore'});const root=path.join(here,'../docs');
  sv=http.createServer((q,r)=>{let f=decodeURIComponent(q.url.split('?')[0]);if(f.endsWith('/'))f+='index.html';fs.readFile(path.join(root,f),(e,d)=>{r.writeHead(e?404:200,{'content-type':f.endsWith('.html')?'text/html':f.endsWith('.js')?'text/javascript':'application/octet-stream'});r.end(d||'');});}).listen(8090);await new Promise(r=>setTimeout(r,800));}
const init=LIVE?'':"window.__MQTT=['ws://127.0.0.1:8888'];",b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox']});
const Z=ms=>new Promise(r=>setTimeout(r,ms)),until=async(f,ms=20000)=>{const t=Date.now();while(Date.now()-t<ms){try{if(await f())return true;}catch(e){}await Z(150);}return false;};
const foto=(p,n)=>p.screenshot({path:path.join(here,n+'.jpg'),type:'jpeg',quality:82}),N=5,NOM=['Ana','Luis','Marta','Iván','Eva'];
try{const tc=await b.newContext({viewport:{width:1280,height:720}}),tv=await tc.newPage();await tv.addInitScript(init);tv.on('pageerror',e=>err.push('tele: '+e.message));await tv.goto(BASE);await Z(1200);
  const join=await tv.evaluate(()=>window.__JOIN()),hash=join.slice(join.indexOf('#')),P=[];
  const abre=async(c,k)=>{const p=await c.newPage();await p.addInitScript(init);p.on('pageerror',e=>err.push('móvil '+k+': '+e.message));await p.goto(BASE+hash);return p;};
  for(let k=0;k<N;k++){const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});const p=await abre(c,k);P.push(p);await p.waitForSelector('#pname',{timeout:25000});await p.fill('#pname',NOM[k]);await p.click('[data-act=p_join]');await p.waitForSelector('.lk',{timeout:8000});}
  ok('5 móviles entran con su nombre',await until(()=>tv.evaluate(()=>document.querySelectorAll('.vec').length===5)));
  await P[1].click('[data-act=p_look][data-i="9"]');ok('elegir aspecto',await until(()=>P[1].evaluate(()=>window.__PADSTATE().me.l===9)));await foto(P[1],'p1_lobby');
  for(let i=0;i<3;i++)await tv.click('[data-act=bot][data-d="1"]');await foto(tv,'t10_lobby');await tv.click('[data-act=start]');
  ok('llega la carta a todos',await until(async()=>{for(const p of P)if(!(await p.$('.hold')))return false;return true;}));
  const est=async()=>{const S=[];for(const p of P)S.push(await p.evaluate(()=>window.__PADSTATE()));return S;};
  const real=await tv.evaluate(()=>window.__G().players.map(p=>p.role));let S=await est();
  ok('cada uno ve su carta y ninguna ajena que no deba',S.every(s=>s.role===real[s.me]&&s.p.every((q,j)=>!q.r||j===s.me||(s.role==='lobo'&&q.r==='lobo'))));
  ok('la carta está tapada',await P[0].evaluate(()=>getComputedStyle(document.querySelector('.cfront')).visibility==='hidden'));
  await P[0].dispatchEvent('.hold','pointerdown');ok('se ve al mantener pulsado',await P[0].evaluate(()=>getComputedStyle(document.querySelector('.cfront')).visibility==='visible'));await foto(P[0],'p2_carta');await P[0].evaluate(()=>dispatchEvent(new Event('pointerup')));await Z(80);
  for(const p of P)await p.click('[data-act=p_ok]');ok('empieza la noche',await until(()=>tv.evaluate(()=>window.__G().ph==='noche'),12000));
  let reload=false,vis={},pausa=false;const t0=Date.now();
  while(Date.now()-t0<420000){const g=await tv.evaluate(()=>{const G=window.__G();return {ph:G.ph,day:G.day,over:G.phase==='over'};});if(g.over)break;
    if(g.ph==='noche'&&g.day===2&&!reload){reload=true;const id=await tv.evaluate(()=>window.__G().id);await tv.reload();await Z(1200);await tv.click('[data-act=continue]');ok('recargar la tele y continuar',await until(()=>tv.evaluate(i=>window.__G()&&window.__G().id===i,id)));
      await P[2].close();P[2]=await abre(await b.newContext({viewport:{width:390,height:844}}),2);const q=await until(async()=>!!(await P[2].$('[data-act=p_claim]')),45000);ok('otro móvil puede recuperar el sitio perdido',q);if(q){ok('solo se ofrece el sitio perdido, no el de los conectados',(await P[2].$$('[data-act=p_claim]')).length===1&&/Marta/.test(await P[2].innerText('[data-act=p_claim]')));await P[2].click('[data-act=p_claim]');ok('y vuelve a su asiento',await until(()=>P[2].evaluate(()=>window.__PADSTATE().me>=0)));}}
    if(g.ph==='dia'&&!pausa){pausa=true;await tv.click('[data-act=pause]');ok('pausa visible en el móvil',await until(async()=>/Pausa/.test(await P[0].innerText('#pad'))));await tv.click('[data-act=pause]');
      const tk=await P[0].waitForSelector('[data-act=p_tk]',{timeout:4000}).catch(()=>null);if(!tk)ok('acusar desde el móvil',false);if(tk){await tk.click();await P[0].click('[data-k=acusa]');ok('la acusación sale en la tele',await until(()=>tv.evaluate(()=>!!document.querySelector('.bub div'))));}await P[0].click('[data-act=p_emo]');await P[0].click('[data-act=p_e]');ok('la reacción sale en la tele',await until(()=>tv.evaluate(()=>!!document.querySelector('.emo'))));await foto(tv,'t11_dia');}
    if(['amanecer','recuento'].includes(g.ph)){await tv.click('[data-act=next]',{timeout:500}).catch(()=>{});}
    for(let k=0;k<N;k++){const p=P[k];try{const s=await p.evaluate(()=>{const s=window.__PADSTATE();return s.k==='game'?{ph:s.ph,ask:s.ask&&!s.ask.lock?s.ask.t:null,ok:s.ok,dead:s.dead,role:s.role}:{};});const key=s.ph+'_'+(s.dead?'muerto':s.role);
        if(s.ask){const c=await p.$$('[data-act=p_sel]');if(c.length)await c[Math.floor(Math.random()*c.length)].click({timeout:800});if(!vis[key]){vis[key]=1;await foto(p,'q_'+key);}await p.click('[data-act=p_lock]:not([disabled])',{timeout:800});}
        else if(s.ph==='dia'&&!s.ok&&!s.dead){if(!vis[key]){vis[key]=1;await foto(p,'q_'+key);}await p.click('[data-act=p_ok]',{timeout:800});}else if(s.dead&&!vis[key]){vis[key]=1;await foto(p,'q_'+key);}}catch(e){}}
    await Z(200);}
  const f=await tv.evaluate(()=>({f:window.__G().phase,w:window.__G().win,d:window.__G().day}));ok('partida completa desde los móviles',f.f==='over',f);await Z(1500);await foto(P[0],'p3_fin');ok('todos siguen en su sitio al acabar',(await est()).every(s=>s.me>=0&&s.over));await foto(tv,'t12_fin');
  if(f.f==='over'){await tv.click('[data-act=again]');ok('revancha: vuelven a repartirse cartas',await until(async()=>/carta/.test(await P[1].innerText('#pad'))&&await tv.evaluate(()=>window.__G().ph==='reparto')));}
}catch(e){err.push('excepción: '+e.message);}
await b.close();if(br)br.kill();if(sv)sv.close();console.log(err.length?'❌ '+err.join('\n'):'✅ tele y móviles funcionan');process.exit(err.length?1:0);
