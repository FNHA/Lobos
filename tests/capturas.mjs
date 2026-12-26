// Capturas para revisar a mano (tele y modo solo). Uso: node capturas.mjs
import {chromium} from 'playwright';import http from 'http';import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.join(here,'../docs');
const sv=http.createServer((q,r)=>{let f=q.url.split('?')[0];if(f.endsWith('/'))f+='index.html';fs.readFile(path.join(root,f),(e,d)=>{r.writeHead(e?404:200,{'content-type':f.endsWith('html')?'text/html':f.endsWith('js')?'text/javascript':'application/octet-stream'});r.end(d||'');});}).listen(8091);
const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox']});
const err=[];const nueva=async(w,h)=>{const c=await b.newContext({viewport:{width:w,height:h},serviceWorkers:'block'});const p=await c.newPage();p.on('pageerror',e=>err.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/WebSocket|ERR_|404/.test(m.text()))err.push(m.text());});await p.addInitScript("window.__MQTT=['ws://127.0.0.1:1'];window.__snap=1");await p.goto('http://127.0.0.1:8091/');await p.waitForTimeout(900);return p;};
const s=(p,n)=>p.screenshot({path:path.join(here,n+'.jpg'),type:'jpeg',quality:82});
const tv=await nueva(1280,720);for(let i=0;i<10;i++)await tv.click('[data-act=bot][data-d="1"]');await tv.click('[data-act=pre][data-v=completa]');await tv.waitForTimeout(200);await s(tv,'t01_menu');
await tv.click('summary[data-k=pers]');await tv.waitForTimeout(150);await s(tv,'t02_personajes');await tv.click('summary[data-k=opc]');await tv.waitForTimeout(150);await s(tv,'t03_opciones');
await tv.click('[data-act=pre][data-v=caos]');await tv.evaluate(()=>{window.__UI.menu.opts.defensa=1;window.__UI.menu.opts.flechazo=0;});await tv.click('[data-act=start]');await tv.waitForTimeout(700);await s(tv,'t04_reparto');
/* coloca la partida en una situación concreta; ms = tiempo transcurrido en la fase */
const ir=async(q,ms,x)=>{await tv.evaluate(([q,ms,x])=>{const G=window.__G(),R=window.__R,pueblo=()=>R.live(G).filter(i=>!R.isWolf(G,i)&&!['cazador','bufon'].includes(G.players[i].role)),votar=()=>{let k=0;const ph=G.ph;while(G.ph===ph&&k++<30)R.stepRules(G,()=>false,true);};G.left=null;G.hunt=[];G.turbo=0;
    if(q==='noche')R.startNight(G);if(q==='sangre'){G.bloodNext=true;R.startNight(G);}if(q==='eclipse'){G.calmNext=true;R.startNight(G);}
    if(q==='amanecer'){const v=pueblo()[0];G.outs=[];G.nt={victim:v,healed:-1,poison:pueblo()[2],bitten:-1};R.dawn(G);}
    if(q==='flecha'){const L=R.live(G);G.shot={by:L[0],t:L[5]};G.deaths=[{p:L[5],why:'flecha'}];G.players[L[5]].alive=false;R.setPh(G,'amanecer');G.isShot=true;}
    if(q==='suceso'){const L=R.live(G);G.ev={k:x,who:[L[0],L[2],L[4]]};R.setPh(G,'suceso');}
    if(q==='dia'){R.setPh(G,'dia');const L=R.live(G);['acusa','vidente','confia','pregunta'].forEach((k,i)=>R.doSay(G,L[i*2%L.length],k,L[(i*2+3)%L.length]));}
    if(q==='voto'){G.ev=x?{k:x}:null;R.startVote(G);}
    if(q==='recuento'){G.ev=x?{k:x}:null;G.opts.defensa=0;R.startVote(G);votar();}
    if(q==='defensa'){G.trial=R.live(G)[3];R.setPh(G,'defensa');}if(q==='juicio'){G.trial=R.live(G)[3];R.setPh(G,'juicio');}if(q==='veredicto'){G.trial=R.live(G)[3];R.setPh(G,'juicio');votar();}
    if(q==='fin'){G.opts.defensa=0;let k=0;while(G.phase==='play'&&k++<900)R.stepRules(G,()=>false,true);}
    G.t0-=ms;if(G.end)G.end-=ms;R.changed();},[q,ms,x]);await tv.waitForTimeout(q==='fin'?2600:900);};
await ir('noche',2000);await s(tv,'t05_noche');await ir('sangre',2000);await s(tv,'t06_sangre');await ir('eclipse',2000);await s(tv,'t07_eclipse');await ir('amanecer',3000);await s(tv,'t08_garra');await tv.waitForTimeout(700);await s(tv,'t09_almas');
await ir('flecha',1300);await s(tv,'t10_flecha');await ir('suceso',500,'huellas');await s(tv,'t11_huellas');await ir('dia',1500);await s(tv,'t12_dia');await ir('voto',500,'niebla');await s(tv,'t13_niebla');await ir('defensa',2000);await s(tv,'t14_defensa');await ir('veredicto',8000);await s(tv,'t15_veredicto');await ir('recuento',8500);await s(tv,'t16_recuento');
await ir('fin',0);await s(tv,'t17_fin');await tv.click('[data-act=story]');await tv.waitForTimeout(200);await s(tv,'t18_historia');await tv.click('[data-act=rules]');await tv.waitForTimeout(200);await s(tv,'t19_reglas');
const so=await nueva(1366,768);await so.click('[data-act=solo]');await so.waitForTimeout(500);await so.dispatchEvent('.hold','pointerdown');await so.waitForTimeout(200);await s(so,'s1_solo');
const mo=await nueva(390,844);await s(mo,'m0_menu');await mo.click('#pad [data-act=solo]');await mo.waitForTimeout(400);await s(mo,'m1_solo');
console.log(err.length?'❌ '+err.join('\n'):'✅ sin errores en consola');await b.close();sv.close();
