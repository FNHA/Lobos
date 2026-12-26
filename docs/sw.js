/* copia sin conexión del juego */
const V='a3fb8d38',ID='lobos',CACHE=ID+'-'+V,FILES=["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-mask.png", "a/buho.17c2b8aa.mp3", "a/caldero.eeb26129.mp3", "a/cuervos.94398058.mp3", "a/golpe.8d928bb8.mp3", "a/l_dia.d0746f0e.mp3", "a/l_fuego.744d9797.mp3", "a/l_noche.42917c93.mp3", "a/l_viento.576120c3.mp3", "a/lobo1.928e106a.mp3", "a/lobo2.2df6034b.mp3", "a/m_dia.c9e8376f.mp3", "a/m_noche.80de7e32.mp3", "a/m_voto.0e152d18.mp3", "a/metal.1c47ccac.mp3", "a/reloj.2447ebfc.mp3", "a/rumor.6662eafe.mp3", "a/s_alivio.e6b1c61e.mp3", "a/s_amor.c4ba743f.mp3", "a/s_bufon.8825ce70.mp3", "a/s_lobos.153192ca.mp3", "a/s_muerte.cba8cdeb.mp3", "a/s_pueblo.996611bb.mp3", "a/s_suceso.5306a3cc.mp3", "a/tambor.e8054522.mp3", "a/trueno.cb278005.mp3", "a/v_absuelto.da1c0406.mp3", "a/v_amor.1781ec77.mp3", "a/v_bruja.98936bca.mp3", "a/v_bufon.867fcea5.mp3", "a/v_cazador.efa6875f.mp3", "a/v_debate1.8c37e9a0.mp3", "a/v_debate2.b014c119.mp3", "a/v_debate3.a445ec12.mp3", "a/v_debate4.5ea32302.mp3", "a/v_defensa.66bfc243.mp3", "a/v_empate.9fa4f07d.mp3", "a/v_ev_campana.798aa9fe.mp3", "a/v_ev_eclipse.1278a6be.mp3", "a/v_ev_huellas.a5ce7eb1.mp3", "a/v_ev_niebla.c106f3ae.mp3", "a/v_ev_orden.2138ed12.mp3", "a/v_ev_sangre.aed31377.mp3", "a/v_ganaamor.c730a622.mp3", "a/v_ganalobos.23fa5a73.mp3", "a/v_gananadie.39a15b88.mp3", "a/v_ganapueblo.5134bd69.mp3", "a/v_inocente1.b8ff8ea9.mp3", "a/v_inocente2.9e9640d0.mp3", "a/v_intro.dc387aa3.mp3", "a/v_juicio.3d139226.mp3", "a/v_lobo1.499bb310.mp3", "a/v_lobo2.99af4c13.mp3", "a/v_muerte1.770e2277.mp3", "a/v_muerte2.4663fa8d.mp3", "a/v_muerte3.8deaec69.mp3", "a/v_muerte4.720ce46d.mp3", "a/v_nadie1.86ddbe22.mp3", "a/v_nadie2.26fbc6df.mp3", "a/v_nadie3.fa3ffe56.mp3", "a/v_noche0.85345018.mp3", "a/v_noche1.29659f5d.mp3", "a/v_noche2.272fd342.mp3", "a/v_noche3.fe85a789.mp3", "a/v_noche4.ade0091f.mp3", "a/v_noche5.308d797b.mp3", "a/v_nocheeclipse.b0f7a503.mp3", "a/v_nochesangre.d6c088ed.mp3", "a/v_oculto.971c1796.mp3", "a/v_perdon.33b03a88.mp3", "a/v_pocos.79cccd6a.mp3", "a/v_rol_alcalde.6372a2c4.mp3", "a/v_rol_aldeano.c629ff5d.mp3", "a/v_rol_bruja.06114f6e.mp3", "a/v_rol_curandera.2596c716.mp3", "a/v_rol_gemelo.da78a0fa.mp3", "a/v_rol_lobo.e931be36.mp3", "a/v_rol_vidente.3a8000b7.mp3", "a/v_rol_vigia.05beee0a.mp3", "a/v_varios.9ba24a9a.mp3", "a/v_voto1.e646aac9.mp3", "a/v_voto2.fdc82dae.mp3"];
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
