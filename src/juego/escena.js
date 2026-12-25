/* ===== LA ALDEA =====
   Tres pinturas de fondo (noche, día y ocaso) hechas una vez y mezcladas; en cada fotograma solo se mueven luna, niebla, estrellas, fuego y humo. */
const ESC={d:0,o:0,td:0,to:0,blood:0,tb:0,P:[],on:false};
const PAL={
  noche:{sky:['#070b1e','#14214a','#33447a','#5b5f8f'],m:['#26325e','#1a2449','#111936'],pine:'#0a1024',gr:['#1c2b2f','#0b1417'],path:'#33393a',wall:['#4a4353','#3a3445'],roof:'#1f1a2b',beam:'#241d2a',win:'#ffc45a',lit:1},
  dia:{sky:['#5da3d8','#92c6e4','#f3d9b0','#fbe7c8'],m:['#8fa9c4','#6f92a0','#4f7a6c'],pine:'#2d5a44',gr:['#7da35a','#4d7a3e'],path:'#d2b686',wall:['#ead9b8','#cdb58d'],roof:'#a4523a',beam:'#6d4527',win:'#4a5a68',lit:0},
  ocaso:{sky:['#2a1c4e','#7a2f5e','#e0633f','#ffb35a'],m:['#6b3a62','#4a294f','#301d3d'],pine:'#1d1430',gr:['#5a4334','#2c211f'],path:'#8a654a',wall:['#a97a63','#7d5650'],roof:'#4a2430',beam:'#39202a',win:'#ffd27a',lit:1}};
function rng(s){return ()=>{s=(s*16807)%2147483647;return (s-1)/2147483646;};}
function paintBg(W,H,k){const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),p=PAL[k],R=rng(77);x.scale(W/1280,H/720);
  let g=x.createLinearGradient(0,0,0,430);p.sky.forEach((q,i)=>g.addColorStop(i/3,q));x.fillStyle=g;x.fillRect(0,0,1280,440);
  if(k==='noche')for(let i=0;i<230;i++){const y=R()*330;x.globalAlpha=(.25+R()*.75)*(1-y/420);x.fillStyle=R()<.15?'#ffe7c0':'#dfe8ff';const s=R()<.08?1.9:.6+R()*.8;x.beginPath();x.arc(R()*1280,y,s,0,7);x.fill();}
  x.globalAlpha=1;
  /* nubes */
  {const cc=document.createElement('canvas');cc.width=W;cc.height=H;const y=cc.getContext('2d');y.scale(W/1280,H/720);y.fillStyle=k==='noche'?'#7887be':k==='dia'?'#ffffff':'#ff9d78';for(let i=0;i<8;i++){const cx=(i+.2+R()*.7)*165,cy=60+R()*180,w=70+R()*110;y.save();y.beginPath();y.rect(cx-w*1.4,cy-90,w*2.8,103);y.clip();y.beginPath();y.ellipse(cx,cy+8,w*1.15,9,0,0,7);y.fill();for(let j=0;j<7;j++){const u=j/6-.5;y.beginPath();y.arc(cx+u*w*1.5,cy+4-(1-4*u*u)*w*.07,(1-1.5*Math.abs(u))*w*.2+6+R()*5,0,7);y.fill();}y.restore();}x.globalAlpha=k==='noche'?.1:k==='dia'?.6:.22;x.drawImage(cc,0,0,1280,720);x.globalAlpha=1;}
  if(k==='dia'){g=x.createRadialGradient(250,250,10,250,250,260);g.addColorStop(0,'rgba(255,250,220,1)');g.addColorStop(.12,'rgba(255,240,190,.85)');g.addColorStop(1,'rgba(255,230,170,0)');x.fillStyle=g;x.fillRect(0,0,640,520);}
  if(k==='ocaso'){g=x.createRadialGradient(980,360,10,980,360,330);g.addColorStop(0,'#fff0b0');g.addColorStop(.12,'rgba(255,190,90,.9)');g.addColorStop(1,'rgba(255,120,60,0)');x.fillStyle=g;x.fillRect(600,0,680,460);}
  /* montes */
  [[300,95,.006,3],[338,62,.011,9],[372,40,.02,21]].forEach(([b,a,f,s],i)=>{x.fillStyle=p.m[i];x.beginPath();x.moveTo(0,460);for(let q=0;q<=1280;q+=6){const y=b-a*(.5+.5*Math.sin(q*f+s))*(.7+.3*Math.sin(q*f*2.7+s*2))-6*Math.sin(q*f*9+s);x.lineTo(q,y);}x.lineTo(1280,460);x.fill();
    g=x.createLinearGradient(0,b-20,0,b+70);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(1,k==='noche'?'rgba(120,140,200,.16)':'rgba(255,235,210,.26)');x.fillStyle=g;x.fillRect(0,b-20,1280,90);});
  /* bosque */
  const pine=(px,py,h,col)=>{x.fillStyle=col;x.beginPath();x.moveTo(px,py-h);const n=5;for(let i=1;i<=n;i++){const y=py-h+h*i/n,w=h*.26*i/n;x.lineTo(px+w,y);if(i<n)x.lineTo(px+w*.55,y-h*.03);}for(let i=n;i>=1;i--){const y=py-h+h*i/n,w=h*.26*i/n;if(i<n)x.lineTo(px-w*.55,y-h*.03);x.lineTo(px-w,y);}x.closePath();x.fill();};
  for(let i=0;i<120;i++){const px=R()*1280;pine(px,414+R()*8,34+R()*46,shade(p.pine,k==='dia'?.12*R():.05*R()));}
  /* suelo */
  g=x.createLinearGradient(0,396,0,720);g.addColorStop(0,p.gr[0]);g.addColorStop(1,p.gr[1]);x.fillStyle=g;x.beginPath();x.moveTo(0,412);x.bezierCurveTo(300,392,900,396,1280,410);x.lineTo(1280,720);x.lineTo(0,720);x.fill();
  /* plaza de tierra */
  g=x.createRadialGradient(640,560,60,640,560,520);g.addColorStop(0,p.path);g.addColorStop(.7,p.path);g.addColorStop(1,'rgba(0,0,0,0)');x.save();x.translate(640,575);x.scale(1,.3);x.translate(-640,-560);x.globalAlpha=.75;x.fillStyle=g;x.beginPath();x.arc(640,560,560,0,7);x.fill();x.restore();
  for(let i=0;i<900;i++){const px=R()*1280,py=430+R()*290;x.globalAlpha=.1+R()*.16;x.fillStyle=R()<.5?'#000':'#fff';x.beginPath();x.ellipse(px,py,1+R()*4,.6+R()*1.4,0,0,7);x.fill();}x.globalAlpha=1;
  x.strokeStyle=shade(p.gr[0],k==='dia'?-.2:.1);x.lineWidth=1.4;for(let i=0;i<520;i++){const px=R()*1280,py=430+R()*285;if(Math.hypot((px-640)/500,(py-575)/115)<1)continue;const h=4+R()*8*(py/600);x.beginPath();x.moveTo(px,py);x.quadraticCurveTo(px+R()*3,py-h*.6,px+(R()-.5)*7,py-h);x.stroke();}
  /* casas */
  const house=(hx,hy,w,h,s,front)=>{const a=p.wall[0],b=p.wall[1];x.save();x.translate(hx,hy);x.scale(s,s);
    x.fillStyle='rgba(0,0,0,.28)';x.beginPath();x.ellipse(w*.55,2,w*.85,9,0,0,7);x.fill();
    x.fillStyle=a;x.fillRect(0,-h,w,h);x.fillStyle=b;x.fillRect(w,-h,w*.42,h);
    x.fillStyle=a;x.beginPath();x.moveTo(0,-h);x.lineTo(w/2,-h-w*.55);x.lineTo(w,-h);x.fill();
    /* tejado */
    x.fillStyle=p.roof;x.beginPath();x.moveTo(w/2,-h-w*.62);x.lineTo(w*1.5-w*.08,-h-w*.62);x.lineTo(w*1.42+10,-h+6);x.lineTo(w+7,-h+6);x.closePath();x.fill();
    x.strokeStyle=shade(p.roof,-.3);x.lineWidth=1;for(let i=1;i<6;i++){const u=i/6;x.beginPath();x.moveTo(w/2+(w/2+7)*u,-h-w*.62+(w*.62+6)*u);x.lineTo(w*1.42+10*u,-h-w*.62+(w*.62+6)*u);x.stroke();}
    x.strokeStyle=shade(p.roof,-.15);x.lineWidth=7;x.lineCap='round';x.beginPath();x.moveTo(-7,-h+6);x.lineTo(w/2,-h-w*.62);x.lineTo(w+7,-h+6);x.stroke();
    /* entramado */
    x.strokeStyle=p.beam;x.lineWidth=4;x.lineCap='butt';x.beginPath();[[2,0,2,-h],[w-2,0,w-2,-h],[0,-h,w,-h],[0,-h*.48,w,-h*.48],[w/2,-h,w/2,-h-w*.5],[2,-h*.48,w*.24,-h],[w-2,-h*.48,w*.76,-h],[w*1.42-2,0,w*1.42-2,-h]].forEach(q=>{x.moveTo(q[0],q[1]);x.lineTo(q[2],q[3]);});x.stroke();
    const win=(a,b,ww,hh)=>{if(p.lit){const gg=x.createRadialGradient(a+ww/2,b+hh/2,2,a+ww/2,b+hh/2,34);gg.addColorStop(0,'rgba(255,180,70,.55)');gg.addColorStop(1,'rgba(255,160,60,0)');x.fillStyle=gg;x.fillRect(a-34,b-34,ww+68,hh+68);}x.fillStyle=p.win;x.fillRect(a,b,ww,hh);x.strokeStyle=p.beam;x.lineWidth=2.4;x.strokeRect(a,b,ww,hh);x.beginPath();x.moveTo(a+ww/2,b);x.lineTo(a+ww/2,b+hh);x.moveTo(a,b+hh/2);x.lineTo(a+ww,b+hh/2);x.stroke();};
    win(w*.14,-h*.86,w*.2,h*.26);win(w*.66,-h*.86,w*.2,h*.26);win(w*1.12,-h*.62,w*.16,h*.24);win(w*.43,-h-w*.2,w*.14,w*.14);
    x.fillStyle=p.beam;x.beginPath();x.moveTo(w*.38,0);x.lineTo(w*.38,-h*.34);x.quadraticCurveTo(w*.5,-h*.5,w*.62,-h*.34);x.lineTo(w*.62,0);x.fill();x.fillStyle='#d9a13f';x.beginPath();x.arc(w*.58,-h*.18,1.6,0,7);x.fill();
    x.fillStyle=shade(p.wall[1],-.3);x.fillRect(w*1.08,-h-w*.86,w*.13,w*.34);x.restore();};
  /* iglesia */
  x.save();x.translate(612,424);x.fillStyle=p.wall[1];x.fillRect(-20,-118,40,118);x.fillStyle=p.wall[0];x.fillRect(-20,-118,24,118);x.fillStyle=p.roof;x.beginPath();x.moveTo(-26,-116);x.lineTo(0,-186);x.lineTo(26,-116);x.fill();x.fillStyle=p.beam;x.beginPath();x.arc(0,-92,8,Math.PI,0);x.lineTo(8,-74);x.lineTo(-8,-74);x.fill();x.fillStyle='#d9a13f';x.beginPath();x.arc(0,-80,4.6,Math.PI,0);x.lineTo(6,-76);x.lineTo(-6,-76);x.fill();x.strokeStyle='#d9a13f';x.lineWidth=2.5;x.beginPath();x.moveTo(0,-186);x.lineTo(0,-204);x.moveTo(-5,-198);x.lineTo(5,-198);x.stroke();
  x.fillStyle=p.wall[0];x.fillRect(20,-52,82,52);x.fillStyle=p.roof;x.beginPath();x.moveTo(14,-50);x.lineTo(34,-82);x.lineTo(100,-82);x.lineTo(110,-50);x.fill();x.fillStyle=p.win;[34,56,78].forEach(q=>{x.beginPath();x.arc(q+5,-30,5,Math.PI,0);x.lineTo(q+10,-14);x.lineTo(q,-14);x.fill();});x.restore();
  house(30,470,92,76,1.12);house(205,440,84,66,.92);house(372,428,76,58,.8);house(792,428,80,60,.82);house(935,440,84,70,.95);house(1095,474,96,78,1.12);
  for(let i=0;i<7;i++){pine([-6,184,346,770,920,1086,1282][i],[486,452,436,432,446,476,492][i],[190,110,84,80,112,130,200][i],p.pine);}
  /* viñeta */
  g=x.createRadialGradient(640,430,330,640,400,850);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,k==='dia'?'rgba(40,20,0,.28)':'rgba(0,0,10,.62)');x.fillStyle=g;x.fillRect(0,0,1280,720);
  return c;}
function sprite(n,f){const c=document.createElement('canvas');c.width=c.height=n;f(c.getContext('2d'),n);return c;}
function radial(n,stops){return sprite(n,(x,n)=>{const g=x.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2);stops.forEach(([a,b])=>g.addColorStop(a,b));x.fillStyle=g;x.fillRect(0,0,n,n);});}
function moonSprite(a,b){return sprite(260,(x,n)=>{let g=x.createRadialGradient(130,130,40,130,130,130);g.addColorStop(0,b);g.addColorStop(1,'rgba(0,0,0,0)');x.globalAlpha=.5;x.fillStyle=g;x.fillRect(0,0,n,n);x.globalAlpha=1;g=x.createRadialGradient(116,112,8,130,130,52);g.addColorStop(0,'#fffdf2');g.addColorStop(1,a);x.fillStyle=g;x.beginPath();x.arc(130,130,50,0,7);x.fill();
  const R=rng(5);for(let i=0;i<15;i++){const r=R()*40,t=R()*7;x.globalAlpha=.1+R()*.12;x.fillStyle='#4a4a70';x.beginPath();x.arc(130+Math.cos(t)*r,130+Math.sin(t)*r,2+R()*9,0,7);x.fill();}});}
function escInit(){const cv=$('#cv');if(!cv)return;const size=()=>{const r=cv.getBoundingClientRect(),s=Math.min(1600,Math.max(640,Math.round(r.width*Math.min(1.5,window.devicePixelRatio||1))));if(ESC.W&&Math.abs(ESC.W-s)<120)return;ESC.W=cv.width=s;ESC.H=cv.height=Math.round(s*9/16);['noche','dia','ocaso'].forEach(k=>ESC[k]=paintBg(ESC.W,ESC.H,k));escDraw(performance.now());};
  try{ESC.x=cv.getContext('2d',{alpha:false});if(!ESC.x)return;ESC.luna=moonSprite('#cfd8f2','#8fa8ff');ESC.lunar=moonSprite('#e2543c','#ff4a30');ESC.glow=radial(256,[[0,'rgba(255,170,70,.75)'],[.35,'rgba(255,120,40,.28)'],[1,'rgba(255,90,20,0)']]);ESC.fl=radial(64,[[0,'rgba(255,240,170,1)'],[.3,'rgba(255,170,60,.9)'],[.7,'rgba(230,70,20,.45)'],[1,'rgba(180,30,0,0)']]);ESC.fog=radial(256,[[0,'rgba(190,205,240,.22)'],[1,'rgba(190,205,240,0)']]);ESC.sm=radial(64,[[0,'rgba(170,170,185,.2)'],[1,'rgba(170,170,185,0)']]);size();ESC.on=true;}catch(e){console.warn(e);return;}
  let rz=null;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(size,300);});
  let last=0;const loop=t=>{requestAnimationFrame(loop);if(t-last<31||document.hidden)return;last=t;escDraw(t);};requestAnimationFrame(loop);}
function escPhase(){let d=0,o=0;const ph=G?G.ph:'menu';if(['amanecer','dia','caza'].includes(ph))d=1;if(ph==='voto'||ph==='recuento')o=1;if(ph==='amanecer'&&G.after==='noche'||ph==='caza'&&G.after==='noche'){d=0;o=1;}if(ph==='fin'){d=G.win&&(G.win.team==='pueblo'||G.win.team==='amor')?1:0;}ESC.td=d;ESC.to=o;ESC.tb=G&&G.ph!=='reparto'?(G.win&&G.win.team==='lobos'?1:Math.max(0,(G.day-1)/5)):0;}
function escDraw(t){const x=ESC.x,W=ESC.W,H=ESC.H;if(!x||!ESC.noche)return;const S=W/1280,e=window.__snap?1:.035;escPhase();ESC.d+=(ESC.td-ESC.d)*e;ESC.o+=(ESC.to-ESC.o)*e;ESC.blood+=(ESC.tb-ESC.blood)*e;
  x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;x.drawImage(ESC.noche,0,0);const dn=1-Math.max(ESC.d,ESC.o);
  if(ESC.o>.01){x.globalAlpha=Math.min(1,ESC.o);x.drawImage(ESC.ocaso,0,0);}if(ESC.d>.01){x.globalAlpha=Math.min(1,ESC.d);x.drawImage(ESC.dia,0,0);}
  x.setTransform(S,0,0,S,0,0);
  if(dn>.02){const my=172+(1-dn)*160,mx=905;x.globalAlpha=dn;x.drawImage(ESC.luna,mx-120,my-120,240,240);if(ESC.blood>.02){x.globalAlpha=dn*Math.min(1,ESC.blood);x.drawImage(ESC.lunar,mx-120,my-120,240,240);}
    x.fillStyle='#fff';for(let i=0;i<14;i++){x.globalAlpha=dn*(.35+.35*Math.sin(t/500+i*1.9));x.fillRect((i*197)%1270,18+(i*83)%230,2,2);}}
  /* niebla */
  for(let i=0;i<6;i++){const w=560,px=((t*.008*(i%2?1:.6)+i*330)%(1280+w))-w;x.globalAlpha=(.35+.65*dn)*.75;x.drawImage(ESC.fog,px,372+i*9,w,90);}
  /* hoguera */
  const fx=640,fy=598,fk=.92+.08*Math.sin(t/90)+.05*Math.sin(t/37);x.globalCompositeOperation='lighter';x.globalAlpha=(.35+.6*Math.max(dn,ESC.o*.7))*fk;x.drawImage(ESC.glow,fx-430,fy-215,860,400);
  x.globalCompositeOperation='source-over';x.globalAlpha=1;x.fillStyle='#4b4640';for(let i=0;i<13;i++){const a=i/13*6.283;x.beginPath();x.ellipse(fx+Math.cos(a)*50,fy+8+Math.sin(a)*13,10,7,0,0,7);x.fill();}
  x.lineCap='round';[[-34,8,26,-8],[34,8,-26,-8],[-8,12,10,-16]].forEach(q=>{x.strokeStyle='#3b2416';x.lineWidth=11;x.beginPath();x.moveTo(fx+q[0],fy+q[1]);x.lineTo(fx+q[2],fy+q[3]);x.stroke();});
  while(ESC.P.length<44)ESC.P.push({u:Math.random(),s:Math.random(),v:.6+Math.random()*.7});x.globalCompositeOperation='lighter';
  ESC.P.forEach(p=>{p.u+=.026*p.v;if(p.u>1){p.u=0;p.s=Math.random();}const u=p.u,r=(1-u)*30*(.55+p.s*.6)+3,px=fx+(p.s-.5)*56*(1-u*.8)+Math.sin(t/170+p.s*9)*7*u,py=fy-4-u*96*(.6+p.s*.5);x.globalAlpha=(1-u)*.62;x.drawImage(ESC.fl,px-r,py-r*1.35,r*2,r*2.7);});
  for(let i=0;i<9;i++){const u=((t/2600)+i*.13)%1;x.globalAlpha=(1-u)*.9;x.fillStyle='#ffc36a';x.fillRect(fx+Math.sin(i*7+t/600)*46*u,fy-50-u*200,2.4,2.4);}
  x.globalCompositeOperation='source-over';for(let i=0;i<5;i++){const u=((t/6500)+i/5)%1,r=20+u*62;x.globalAlpha=(1-u)*.7;x.drawImage(ESC.sm,fx+Math.sin(u*4+i)*26-r+u*50,fy-90-u*230-r,r*2,r*2);}
  x.globalAlpha=1;}
