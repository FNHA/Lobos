/* copia sin conexión del juego */
const V='163e350e',ID='lobos',CACHE=ID+'-'+V,FILES=["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-mask.png", "a/buho.17c2b8aa.mp3", "a/golpe.8d928bb8.mp3", "a/l_dia.d0746f0e.mp3", "a/l_fuego.744d9797.mp3", "a/l_noche.42917c93.mp3", "a/lobo1.928e106a.mp3", "a/lobo2.2df6034b.mp3", "a/metal.1c47ccac.mp3", "a/reloj.2447ebfc.mp3", "a/rumor.6662eafe.mp3", "a/tambor.e8054522.mp3", "a/v_absuelto.7016c9bf.mp3", "a/v_amor.b7db235e.mp3", "a/v_bruja.0b9fc261.mp3", "a/v_bufon.903cffce.mp3", "a/v_cazador.0ab13f6a.mp3", "a/v_debate1.4c05a582.mp3", "a/v_debate2.8d6a85b4.mp3", "a/v_debate3.03e72617.mp3", "a/v_empate.106ce1b7.mp3", "a/v_ganaamor.7aeb8e45.mp3", "a/v_ganalobos.0cebd460.mp3", "a/v_gananadie.2530478c.mp3", "a/v_ganapueblo.9dd27272.mp3", "a/v_inocente1.7df867f6.mp3", "a/v_inocente2.11defdb4.mp3", "a/v_intro.bf4c2051.mp3", "a/v_lobo1.49b34149.mp3", "a/v_lobo2.1b9bf2af.mp3", "a/v_muerte1.a98c5b51.mp3", "a/v_muerte2.ce1c2a8b.mp3", "a/v_muerte3.976ae803.mp3", "a/v_nadie1.ae7e79b2.mp3", "a/v_nadie2.a4f7a86d.mp3", "a/v_noche0.cb6f6f88.mp3", "a/v_noche1.2934a044.mp3", "a/v_noche2.40097d12.mp3", "a/v_noche3.c7c3c3f0.mp3", "a/v_oculto.b9eddd1d.mp3", "a/v_varios.b1a4d837.mp3", "a/v_voto1.8b7c078c.mp3", "a/v_voto2.09926cb9.mp3"];
const tell=m=>self.clients.matchAll({includeUncontrolled:true,type:'window'}).then(cs=>cs.forEach(c=>c.postMessage(m)));
let busy=null;
const precache=()=>busy||(busy=(async()=>{
  const c=await caches.open(CACHE);let n=0,bad=0;const tot=FILES.length,todo=FILES.slice();
  const run=async()=>{while(todo.length){const f=todo.shift();try{if(!(await c.match(f))){let r=/^(\.\/|index\.html|manifest\.webmanifest|icon-)/.test(f)?null:await caches.match(f);if(!r){r=await fetch(f,{cache:'reload'});if(!r.ok)throw 0;}await c.put(f,r);}}catch(x){bad++;}n++;if(n%8===0||n===tot)tell({t:'swprog',n,tot});}};
  await Promise.all([run(),run(),run(),run()]);
  if(!bad){await c.put('ready.txt',new Response(V));tell({t:'swready',v:V});}else tell({t:'swfail',bad});
  busy=null;
})());
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(precache().catch(()=>{}));});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{const ks=await caches.keys();await Promise.all(ks.filter(k=>k.startsWith(ID+'-')&&k!==CACHE).map(k=>caches.delete(k)));await self.clients.claim();})());});
self.addEventListener('message',e=>{if(e.data!=='status')return;caches.open(CACHE).then(c=>c.match('ready.txt')).then(r=>{if(r)e.source&&e.source.postMessage({t:'swready',v:V});else if(self.navigator.onLine!==false)precache();});});
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;const u=new URL(req.url);if(u.origin!==location.origin)return;
  if(/version\.json$/.test(u.pathname))return;
  if(req.mode==='navigate'){e.respondWith((async()=>{
    try{const ctl=new AbortController();const to=setTimeout(()=>ctl.abort(),4000);const r=await fetch(req,{signal:ctl.signal});clearTimeout(to);return r;}
    catch(x){return (await caches.match('index.html',{ignoreSearch:true}))||(await caches.match('./',{ignoreSearch:true}))||Response.error();}})());return;}
  e.respondWith((async()=>{
    const hit=await caches.match(req)||await caches.match(req,{ignoreSearch:true});if(hit)return hit;
    try{const r=await fetch(req);if(r.ok&&/\/a\//.test(u.pathname)){const c=await caches.open(CACHE);c.put(req,r.clone());}return r;}catch(x){return Response.error();}})());
});
