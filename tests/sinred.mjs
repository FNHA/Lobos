// Copia sin conexión: guardar, apagar el servidor, recargar y jugar. Uso: node sinred.mjs
import {chromium} from 'playwright';import http from 'http';import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'../docs');let on=true;
const sv=http.createServer((q,r)=>{if(!on){q.socket.destroy();return;}let f=q.url.split('?')[0];if(f.endsWith('/'))f+='index.html';fs.readFile(path.join(root,f),(e,d)=>{r.writeHead(e?404:200,{'content-type':f.endsWith('html')?'text/html':f.endsWith('js')?'text/javascript':f.endsWith('mp3')?'audio/mpeg':'application/octet-stream'});r.end(d||'');});}).listen(8092);
const b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']}),p=await b.newPage();let mal=0;const ok=(t,x,d)=>{console.log(x?'✅':'❌',t,d||'');if(!x)mal++;};
await p.goto('http://127.0.0.1:8092/');await p.waitForFunction(()=>window.__UI.off&&window.__UI.off.ready,null,{timeout:40000}).then(()=>ok('copia guardada',true),()=>ok('copia guardada',false));
on=false;await p.reload();await p.click('[data-act=solo]');await p.waitForTimeout(4000);const n=await p.evaluate(()=>[Object.keys(window.__SND0).length,Object.keys(window.__SND).length]);
ok('sin servidor: se abre y se juega',await p.evaluate(()=>window.__G().ph==='reparto'));ok('sonidos y voz cargados sin red',n[0]===n[1],n.join('/'));await b.close();sv.close();process.exit(mal?1:0);
