/* ===== SONIDO ===== ambientes en bucle, golpes y narrador grabado. El móvil solo hace un aviso corto. */
const SND={ctx:null,on:true,voz:true},BUF={},LOOP={};
try{SND.on=localStorage.getItem('lobos-snd')!=='0';SND.voz=localStorage.getItem('lobos-voz')!=='0';}catch(e){}
function sndUnlock(){if(SND.ctx){if(SND.ctx.state!=='running')SND.ctx.resume();return;}try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;SND.ctx=new C();const c=SND.ctx;SND.g=c.createGain();SND.amb=c.createGain();SND.amb.connect(SND.g);const L=c.createDynamicsCompressor();L.threshold.value=-8;L.ratio.value=8;SND.g.connect(L);L.connect(c.destination);SND.g.gain.value=SND.on?1:0;try{if(navigator.audioSession)navigator.audioSession.type='playback';}catch(e){}if(c.state!=='running')c.resume();if(!PAD.on)sndLoad();}catch(e){}}
['pointerdown','touchend','keydown'].forEach(k=>addEventListener(k,()=>{if(!SND.ctx||SND.ctx.state!=='running')sndUnlock();},true));
/* bucle sin salto: el final se funde con el principio */
function seamless(b){const C=SND.ctx,f=Math.floor(b.sampleRate*1.6),n=b.length-f;if(n<f*2)return b;const o=C.createBuffer(b.numberOfChannels,n,b.sampleRate);for(let c=0;c<b.numberOfChannels;c++){const s=b.getChannelData(c),d=o.getChannelData(c);d.set(s.subarray(0,n));for(let i=0;i<f;i++){const u=i/f;d[i]=s[i]*Math.sqrt(u)+s[n+i]*Math.sqrt(1-u);}}return o;}
function sndLoad(){const F=window.__SND;if(!F||typeof fetch==='undefined')return;const get=u=>u.startsWith('data:')?Promise.resolve(Uint8Array.from(atob(u.slice(u.indexOf(',')+1)),c=>c.charCodeAt(0)).buffer):fetch(u).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer();});
  Object.keys(F).forEach(k=>get(F[k]).then(b=>SND.ctx.decodeAudioData(b)).then(b=>{BUF[k]=k.startsWith('l_')?seamless(b):b;if(SND.want===k){SND.want=null;if(Date.now()-SND.wantAt<2500)say(k.slice(2));}}).catch(()=>{}));}
function play(k,v){const C=SND.ctx,b=BUF[k];if(!C||!b||!SND.on)return null;const s=C.createBufferSource(),g=C.createGain();s.buffer=b;g.gain.value=v==null?1:v;s.connect(g);g.connect(SND.g);s.start();return s;}
let VOZ=null;
function say(k){if(PAD.on||!SND.voz||!SND.on||window.__fast)return;const n='v_'+k;if(!BUF[n]){SND.want=n;SND.wantAt=Date.now();return;}hush();VOZ=play(n,1.15);if(!VOZ)return;const me=VOZ,C=SND.ctx;SND.amb.gain.setTargetAtTime(.35,C.currentTime,.2);VOZ.onended=()=>{if(VOZ===me){VOZ=null;SND.amb.gain.setTargetAtTime(1,C.currentTime,.7);}};}
function hush(){if(VOZ){try{VOZ.onended=null;VOZ.stop();}catch(e){}VOZ=null;if(SND.ctx)SND.amb.gain.setTargetAtTime(1,SND.ctx.currentTime,.5);}}
const sayOne=(a,b)=>say(a+(1+rnd(b)));
function ambTick(){const C=SND.ctx;if(!C||PAD.on)return;const ph=G?G.ph:'menu',day=ESC.td>0,W={l_noche:day?0:.8,l_dia:day?.75:0,l_fuego:.55};
  Object.keys(W).forEach(k=>{if(!BUF[k])return;if(!LOOP[k]){const s=C.createBufferSource(),g=C.createGain();s.buffer=BUF[k];s.loop=true;g.gain.value=0;s.connect(g);g.connect(SND.amb);s.start();LOOP[k]=g;}LOOP[k].gain.setTargetAtTime(document.hidden?0:W[k],C.currentTime,1.2);});
  SND.g.gain.setTargetAtTime(SND.on?1:0,C.currentTime,.05);if((ph==='noche'||ph==='bruja')&&Math.random()<.02)play('buho',.5);}
setInterval(()=>{try{ambTick();}catch(e){}},700);
function beep(){const C=SND.ctx;if(!C||C.state!=='running')return;[[660,0],[990,.12]].forEach(([f,t])=>{const o=C.createOscillator(),g=C.createGain(),a=C.currentTime+t;o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(0,a);g.gain.linearRampToValueAtTime(.22,a+.01);g.gain.exponentialRampToValueAtTime(.001,a+.22);o.connect(g);g.connect(C.destination);o.start(a);o.stop(a+.25);});}
