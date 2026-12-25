// Capturas para revisar a mano (tele, solo y móvil vertical). Uso: node capturas.mjs
import {chromium} from 'playwright';import http from 'http';import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.join(here,'../docs');
const sv=http.createServer((q,r)=>{let f=q.url.split('?')[0];if(f.endsWith('/'))f+='index.html';fs.readFile(path.join(root,f),(e,d)=>{r.writeHead(e?404:200,{'content-type':f.endsWith('html')?'text/html':f.endsWith('js')?'text/javascript':'application/octet-stream'});r.end(d||'');});}).listen(8091);
const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox']});
const err=[];const nueva=async(w,h)=>{const c=await b.newContext({viewport:{width:w,height:h},serviceWorkers:'block'});const p=await c.newPage();p.on('pageerror',e=>err.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/WebSocket|ERR_|404/.test(m.text()))err.push(m.text());});await p.addInitScript("window.__MQTT=['ws://127.0.0.1:1'];window.__snap=1");await p.goto('http://127.0.0.1:8091/');await p.waitForTimeout(900);return p;};
const s=(p,n)=>p.screenshot({path:path.join(here,n+'.jpg'),type:'jpeg',quality:82});
const tv=await nueva(1280,720);await tv.click('[data-act=bot][data-d="1"]');for(let i=0;i<8;i++)await tv.click('[data-act=bot][data-d="1"]');await tv.waitForTimeout(200);await s(tv,'t1_menu');
await tv.click('summary');await tv.waitForTimeout(150);await s(tv,'t1b_menu');
await tv.click('[data-act=start]');await tv.waitForTimeout(500);
const ir=async(ph,ms,mod)=>{await tv.evaluate(([ph,ms,mod])=>{const G=window.__G(),R=window.__R;if(ph==='amanecer'){G.day=2;const v=R.live(G).find(i=>G.players[i].role==='aldeano');G.nt={victim:v,healed:-1,poison:-1};R.dawn(G);G.rumor=3;}else if(ph==='noche')R.startNight(G);else if(ph==='recuento'){R.setPh(G,'voto');let k=0;while(G.ph==='voto'&&k++<20)R.stepRules(G,()=>false,true);}else R.setPh(G,ph);if(mod==='ini')R.pause(G);if(ph==='dia'){R.live(G).slice(0,4).forEach((i,k)=>R.doSay(G,i,['acusa','vidente','confia','acusa'][k],R.live(G)[(k+3)%6]));}G.t0-=ms;G.end&&(G.end-=ms);R.changed();},[ph,ms,mod]);await tv.waitForTimeout(400);};
await ir('noche',2000);await s(tv,'t2_noche');await ir('amanecer',4000);await s(tv,'t3_amanecer');await ir('dia',1500);await s(tv,'t4_dia');await ir('voto',500);await s(tv,'t5_voto');await ir('recuento',9000);await s(tv,'t6_recuento');
await tv.evaluate(()=>{const G=window.__G(),R=window.__R;let k=0;while(G.phase==='play'&&k++<900)R.stepRules(G,()=>false,true);R.changed();});await tv.waitForTimeout(500);await s(tv,'t7_fin');await tv.click('[data-act=story]');await tv.waitForTimeout(200);await s(tv,'t8_historia');
await tv.click('[data-act=rules]');await tv.waitForTimeout(200);await s(tv,'t9_reglas');
const so=await nueva(1366,768);await so.click('[data-act=solo]');await so.waitForTimeout(500);await so.dispatchEvent('.hold','pointerdown');await so.waitForTimeout(200);await s(so,'s1_solo');
const mo=await nueva(390,844);await s(mo,'m0_menu');await mo.evaluate(()=>document.querySelector('[data-act=solo]').click());await mo.waitForTimeout(400);await s(mo,'m1_solo');
console.log(err.length?'❌ '+err.join('\n'):'✅ sin errores en consola');await b.close();sv.close();
