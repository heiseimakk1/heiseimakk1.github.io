/* v83 impact frame for a decisive player knockdown (転倒 win).
   Three treatments to compare: comic (アメコミの1コマ), camera (3カメ), ink (列伝・墨と朱印).
   Presentation only: no inputs, saves, rewards, results or gameplay RNG. The art is
   built once per still from the real 3D render, then only drawn (no per-frame pixel work). */
globalThis.OjiFinish=(()=>{
 // comic/camera/ink: the first three ideas (on hold). kire/tame/yoin: GPT-direction samples,
 // a short blackout on the push, then a bright metal hit and the loser flies.
 const STYLES=['comic','camera','ink','kire','tame','yoin','hit'],DARKS=['kire','tame','yoin']
 let shot=null,style=pick(),pin=null
 function pick(){
  try{const q=new URLSearchParams(location.search).get('impact');if(STYLES.includes(q))return q}catch{}
  return 'hit' // v83: the three-step hit is the game's own; ?impact=comic etc. still shows the older samples
 }
 const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),mix=(a,b,k)=>a+(b-a)*k
 const smooth=(a,b,x)=>{const q=clamp((x-a)/(b-a),0,1);return q*q*(3-2*q)}
 const keys=['x','z','dx','dz','attackerX','attackerZ','targetX','targetZ']
 // hold: frozen contact. rate: tumble speed after the hold, easing to 1 from slow to slow+.35.
 // extra: added before the victory screen so the tumble gets the same simulated time as before
 //   (about 2.20s): hold-.122-.063 (the old slow start) plus the time lost to our own slow motion.
 // linger: last moment anything is drawn. back (camera): the wipe back to the live camera.
 const PLAN={
  comic:{hold:.40,rate:.5,slow:.5,extra:.35,linger:1.0},
  camera:{hold:.38,rate:.5,slow:.9,extra:.54,linger:1.12,back:1.0},
  ink:{hold:.38,rate:.5,slow:.5,extra:.33,linger:1.08},
  // dip: seconds at full speed after the hold so the loser is already in the air when the slow
  // motion starts. ramp: seconds to ease from rate back to 1. extra keeps the tumble's simulated
  // time at the old 2.195s (computed numerically from this same curve, scripts/extra.py).
  kire:{hold:.14,dip:0,rate:.75,slow:.26,ramp:.2,extra:.01,linger:1.25},
  tame:{hold:.32,dip:.10,rate:.45,slow:.78,ramp:.3,extra:.4,linger:1.65},
  yoin:{hold:.18,dip:.14,rate:.3,slow:.95,ramp:.45,extra:.573,linger:1.75},
  // hit: no camera move at all. A long hitstop on the decisive push, then a short slow start
  // like the old one; the effects themselves are drawn by OjiHits.
  hit:{hold:.26,rate:.5,slow:.26,ramp:.35,extra:.163,linger:.62}
 }
 const CALM={hold:.122,rate:1,slow:0,extra:0,linger:.25}
 const plan=()=>shot?.calm?CALM:PLAN[shot?.style]||CALM
 function start(value){
  if(shot||mode!=='ko'||!value||!keys.every(k=>Number.isFinite(value[k]))||Math.hypot(value.dx,value.dz)<.01)return false
  const length=Math.hypot(value.dx,value.dz),calm=!!prefersCalm()
  shot=Object.freeze({...value,dx:value.dx/length,dz:value.dz/length,calm,style,from:age,seed:(Math.abs(value.x*977+value.z*613)*1000|0)%9973})
  try{sound('finishC',calm?.67:.83)}catch{} // v102: トドメは C（ドゴォン→ヒューン）に決定
  if(!calm&&!DARKS.includes(style)&&style!=='hit')try{sound(style==='comic'?'finishPanel':style==='camera'?'finishCut':'finishBrush',.8)}catch{}
  if(!calm&&style==='tame')try{sound('finishCharge',.7)}catch{}
  cues.clear();pin=null;trail.length=0
  return true
 }
 const cues=new Set()
 function cue(name,level){if(cues.has(name))return;cues.add(name);try{sound(name,level)}catch{}}
 function reset(){shot=null;pin=null;cues.clear();trail.length=0}
 function ownsTumble(){return !!shot&&mode==='ko'}
 // true while a non-calm finish is still on screen: the arena hides its gauges and
 // achievement notices wait, so nothing lands on top of the still or the replay.
 function busy(){
  if(!shot||mode!=='ko'||shot.calm)return false
  return age-shot.from<=plan().linger
 }
 function pinned(W,H,y,dir){
  if(!pin||pin.W!==W||pin.H!==H)pin={W,H,y,dir}
  return pin
 }
 // game.js asks how long the loser stays frozen and how fast the tumble runs.
 function flight(elapsed){
  if(!shot||mode!=='ko')return null
  const p=plan(),at=Math.max(0,elapsed-shot.from)
  let rate=mix(p.rate,1,smooth(p.slow,p.slow+(p.ramp||.35),at))
  if(p.dip){const d0=p.hold+p.dip;rate=mix(1,rate,smooth(d0,d0+.06,at))}
  return {hold:p.hold,extra:p.extra,rate:shot.calm?1:rate}
 }
 // Camera: yaw is relative to the shoulder axis seen side-on; zoom multiplies the arena's
 // close framing; y places the contact on screen; w blends back to the live camera.
 const SIDE={yaw:0,elev:.2,zoom:1.55,y:.52,w:1}
 const CUTS=[
  {yaw:0,elev:.16,zoom:1.95,y:.50},
  {yaw:Math.PI*.5+.25,elev:.58,zoom:1.4,y:.5},
  {yaw:-.95,elev:.42,zoom:1.7,y:.56}
 ]
 function sample(elapsed,still){
  if(!shot||!Number.isFinite(elapsed)||elapsed<0)return null
  const p=plan(),at=Math.max(0,elapsed-shot.from),calm=still||shot.calm
  if(at>p.linger)return null
  const f={shot,at,style:shot.style,calm,hold:p.hold,phase:'follow',paper:false,cam:null,shake:0,key:null}
  if(calm)return f
  const frame=Math.floor(at*60)
  if(shot.style==='camera'){
   const cut=at<.16?0:at<.32?1:2,since=at-[0,.16,.32][cut]
   f.cut=cut;f.phase=at<p.hold?'hold':'follow';f.paper=at<p.hold
   // the slow third angle pulls back once the loser starts to fly, so the fall stays in frame;
   // after the bars close (p.back) the live camera is already in place when they open again
   if(at<p.back){f.cam={...CUTS[cut],w:1};if(cut===2)f.cam.zoom=mix(CUTS[2].zoom,.78,smooth(p.hold,p.hold+.3,at))}
   f.shake=since<.07?(1-since/.07)*(cut?2:3.5)*(frame%2?1:-1):0
   if(cut)cue('finishCut'+cut,.62)
   return f
  }
  if(DARKS.includes(shot.style))return darkSample(f,p,at,frame)
  if(shot.style==='hit'){f.phase=at<p.hold?'hold':'follow';return f} // no カキーン: the owner chose to drop it (12-17)
  f.phase=at<p.hold?'hold':'follow';f.paper=at<p.hold;f.key=f.paper?shot.style:null
  f.cam={...SIDE,zoom:mix(SIDE.zoom,1.15,smooth(p.hold,p.hold+.4,at)),w:1-smooth(p.hold+.2,p.hold+.7,at)}
  if(shot.style==='ink'){
   const slam=at-.075
   f.shake=slam>=0&&slam<.08?(1-slam/.08)*6*(frame%2?1:-1):0
   if(slam>=0)cue('finishStamp',.86)
  }else f.shake=at<.05?(1-at/.05)*4*(frame%2?1:-1):0
  return f
 }
 /* ---------- shared art helpers ---------- */
 let art=null // {key, comic/ink canvases built from the still}
 function rng(seed){let s=seed>>>0||1;return()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)}
 function canvas(w,h){const k=document.createElement('canvas');k.width=w;k.height=h;return k}
 // Dilate the figures' alpha into a solid outline (drawn once).
 function outline(figs,r,color){
  const k=canvas(figs.width,figs.height),g=k.getContext('2d')
  const steps=16
  for(let i=0;i<steps;i++){const a=i/steps*Math.PI*2;g.drawImage(figs,Math.cos(a)*r,Math.sin(a)*r)}
  g.drawImage(figs,0,0)
  g.globalCompositeOperation='source-in';g.fillStyle=color;g.fillRect(0,0,k.width,k.height)
  return k
 }
 function soft(src,w,h,k){
  const t=canvas(Math.max(1,Math.round(w/k)),Math.max(1,Math.round(h/k))),g=t.getContext('2d')
  g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(src,0,0,t.width,t.height)
  // back up through a middle size so the later flat shapes have smooth edges, not steps
  const m=canvas(Math.max(1,Math.round(w*2/k)),Math.max(1,Math.round(h*2/k))),mg=m.getContext('2d')
  mg.imageSmoothingEnabled=true;mg.imageSmoothingQuality='high';mg.drawImage(t,0,0,m.width,m.height);return m
 }
 function build(key,shot,plate,figs){
  if(art?.key===key&&art.shot===shot)return art
  const w=figs.width,h=figs.height,unit=w/420
  if(key==='comic'){
   // Flat cel colors: posterize a softened copy of the real render. Shadows stay a dark
   // shade of their own color (no black blots); the only black is the outline.
   const k=canvas(w,h),g=k.getContext('2d');g.imageSmoothingEnabled=true;g.drawImage(soft(figs,w,h,4.4*unit),0,0,w,h)
   const img=g.getImageData(0,0,w,h),d=img.data
   for(let i=0;i<d.length;i+=4){
    if(d[i+3]<8){d[i+3]=0;continue}
    const r=d[i],gg=d[i+1],b=d[i+2],l=(r*.3+gg*.59+b*.11)/255
    const q=l<.24?.24:l<.5?.47:.78,k=q/Math.max(.05,l),m=(r+gg+b)/3
    for(let j=0;j<3;j++){const v=(m+(d[i+j]-m)*1.2)*k;d[i+j]=clamp(Math.round(v/16)*16,0,255)}
    d[i+3]=255
   }
   g.putImageData(img,0,0)
   // cut back to the real silhouette: the softened copy spreads outward and would cover the
   // black outline and the red misregistration drawn under it
   g.globalCompositeOperation='destination-in';g.drawImage(figs,0,0);g.globalCompositeOperation='source-over'
   art={key,shot,figs:k,line:outline(figs,3.4*unit,'#141118'),ghost:outline(figs,0,'#e8395a')}
  }else{
   // Woodblock print: ink silhouettes with only skin in a warm tone; the station stays as a pale wash.
   const bg=canvas(w,h),fg=canvas(w,h),bgc=bg.getContext('2d'),fgc=fg.getContext('2d')
   bgc.imageSmoothingEnabled=fgc.imageSmoothingEnabled=true
   bgc.drawImage(soft(plate,w,h,5*unit),0,0,w,h);fgc.drawImage(soft(figs,w,h,9*unit),0,0,w,h)
   // skin is judged on a very soft copy so a face or a hand becomes one warm shape, not specks
   const B=bgc.getImageData(0,0,w,h),F=fgc.getImageData(0,0,w,h),bd=B.data,fd=F.data
   const paper=[238,226,196],wash=[210,190,150],mid=[134,98,64],inkc=[28,21,17]
   for(let i=0;i<bd.length;i+=4){
    const l=(bd[i]*.3+bd[i+1]*.59+bd[i+2]*.11)/255
    const c=l<.30?wash:paper
    bd[i]=c[0];bd[i+1]=c[1];bd[i+2]=c[2];bd[i+3]=255
    if(fd[i+3]<8){fd[i+3]=0;continue}
    const r=fd[i],g=fd[i+1],b=fd[i+2],lf=(r*.3+g*.59+b*.11)/255,skin=lf>.3&&r>g+8&&g>=b&&r-b>28&&r-b<160,q=skin?mid:inkc
    fd[i]=q[0];fd[i+1]=q[1];fd[i+2]=q[2];fd[i+3]=255
   }
   bgc.putImageData(B,0,0);fgc.putImageData(F,0,0)
   fgc.globalCompositeOperation='destination-in';fgc.drawImage(figs,0,0);fgc.globalCompositeOperation='source-over'
   art={key,shot,bg,figs:fg,line:outline(figs,3*unit,'#1c1511'),rim:outline(figs,8*unit,'#efe3c6')}
  }
  return art
 }
 function star(c,x,y,r1,r2,n,seed,rot=0){
  const rand=rng(seed);c.beginPath()
  const long=[Math.floor(rand()*n),Math.floor(rand()*n)]
  for(let i=0;i<n*2;i++){
   const a=rot+i/(n*2)*Math.PI*2+(rand()-.5)*.16
   let r=i%2?r1*(.84+rand()*.2):r2*(.78+rand()*.36)
   if(i%2===0&&long.includes(i/2))r*=1.32
   c.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r*.86)
  }
  c.closePath()
 }
 const GOTHIC='"Hiragino Sans","Hiragino Kaku Gothic ProN","Noto Sans CJK JP","Yu Gothic",sans-serif'
 const MINCHO='"Hiragino Mincho ProN","Yu Mincho","Noto Serif CJK JP",serif'
 // Hand-lettered sound: outer ink, white rim, red→yellow fill, thin ink line; each glyph tilted.
 function letters(c,text,x,y,size,angle,alpha,seed){
  const rand=rng(seed),chars=[...text],sizes=chars.map(ch=>/[ッっ]/.test(ch)?size*.62:size)
  const gap=size*.04,total=sizes.reduce((s,v)=>s+v*.94,0)-gap
  c.save();c.globalAlpha*=alpha;c.translate(x,y);c.rotate(angle);c.lineJoin='round';c.textAlign='center';c.textBaseline='alphabetic'
  let cx=-total/2
  const glyphs=chars.map((ch,i)=>{const s=sizes[i],g={ch,s,x:cx+s*.47,y:i===1?-size*.06:(i===chars.length-1&&s<size?-size*.02:0),r:(i-(chars.length-1)/2)*.11+(rand()-.5)*.08};cx+=s*.94;return g})
  const each=fn=>{for(const g of glyphs){c.save();c.translate(g.x,g.y);c.rotate(g.r);c.font='900 '+g.s+'px '+GOTHIC;fn(g);c.restore()}}
  // Layers across the whole word so rims join: block depth, outer ink, white rim, thin ink, color.
  // The color is fattened by its own stroke so a light system font still reads as heavy lettering.
  const by=g=>g.s*.36,fat=size*.085
  each(g=>{c.strokeStyle=c.fillStyle='#141118';c.lineWidth=fat+size*.36;for(let k=5;k>0;k--){c.strokeText(g.ch,k*size*.024,k*size*.026+by(g))}})
  each(g=>{c.strokeStyle='#141118';c.lineWidth=fat+size*.36;c.strokeText(g.ch,0,by(g))})
  each(g=>{c.strokeStyle='#fff8e8';c.lineWidth=fat+size*.22;c.strokeText(g.ch,0,by(g))})
  each(g=>{c.strokeStyle='#141118';c.lineWidth=fat+size*.075;c.strokeText(g.ch,0,by(g))})
  each(g=>{const grad=c.createLinearGradient(0,-g.s*.50,0,g.s*.36);grad.addColorStop(0,'#b8102a');grad.addColorStop(.36,'#e8341f');grad.addColorStop(.68,'#f78a1a');grad.addColorStop(1,'#ffe23a')
   c.fillStyle=c.strokeStyle=grad;c.lineWidth=fat;c.strokeText(g.ch,0,by(g));c.fillText(g.ch,0,by(g))})
  c.restore()
 }
 /* ---------- comic: one printed panel ---------- */
 let dots=null
 function dotPattern(c){
  if(dots)return dots
  const k=canvas(12,12),g=k.getContext('2d')
  g.fillStyle='#f3e4c2';g.fillRect(0,0,12,12);g.fillStyle='#ecc77a'
  for(const [x,y] of [[3,3],[9,9]]){g.beginPath();g.arc(x,y,2.1,0,Math.PI*2);g.fill()}
  return dots=c.createPattern(k,'repeat')
 }
 function panelPath(c,W,H,cy){
  const wide=W>H*1.1,top=wide?H*.07:clamp(cy-H*.31,H*.08,H*.4),bottom=wide?H*.93:clamp(cy+H*.27,H*.6,H*.9)
  c.beginPath();c.moveTo(12,top+10);c.lineTo(W-14,top-6);c.lineTo(W-10,bottom-8);c.lineTo(16,bottom+6);c.closePath()
  return {top,bottom}
 }
 function comic(c,W,H,f,a,x,y,ax,ay){
  const step=Math.floor(f.at*12),angle=Math.atan2(ay-y,ax-x),dir=Math.cos(angle)>=0?1:-1
  const s=step===0?1.12:step===1?.985:1
  c.save()
  c.fillStyle=dotPattern(c);c.fillRect(-8,-8,W+16,H+16)
  c.translate(W/2,y);c.scale(s,s);c.rotate(step===0?-.025:0);c.translate(-W/2,-y)
  const box=panelPath(c,W,H,y)
  c.save();c.clip()
  // flat sunburst from the contact, two colors only
  const R=Math.hypot(W,H)
  for(let i=0;i<22;i++){
   const a0=angle+i/22*Math.PI*2,a1=a0+Math.PI*2/22
   c.fillStyle=i%2?'#f2962c':'#d8392b';c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a0)*R,y+Math.sin(a0)*R);c.lineTo(x+Math.cos(a1)*R,y+Math.sin(a1)*R);c.closePath();c.fill()
  }
  c.fillStyle='#ffd84a';c.beginPath();c.ellipse(x,y,64,52,angle,0,Math.PI*2);c.fill()
  // white burst behind the contact, then the men with ink outline and a red plate slip
  c.fillStyle='#fffaf0';star(c,x+dir*6,y-4,46,96,15,f.shot.seed+step,angle);c.fill()
  c.strokeStyle='#141118';c.lineWidth=5;c.stroke()
  c.drawImage(a.line,0,0,W,H)
  c.drawImage(a.ghost,2.6,1.8,W,H)
  c.drawImage(a.figs,0,0,W,H)
  c.restore()
  panelPath(c,W,H,y)
  c.lineJoin='miter';c.strokeStyle='#fffaf0';c.lineWidth=11;c.stroke();c.strokeStyle='#141118';c.lineWidth=5;c.stroke()
  c.restore()
  const pop=step===0?.0:step===1?1.18:1
  // wide screens: the men fill the panel's height, so the word goes beside them, not over their heads
  const size=Math.min(80,W*.19,H*.21),wide=W>H*1.1,p=pinned(W,H,wide?H*.3:clamp(box.top+size*.95,size*.9,H*.4),dir)
  if(pop)letters(c,'ドンッ',W*.5-p.dir*W*(wide?.29:.06),p.y,size*pop,-.09*p.dir,1,f.shot.seed)
  return true
 }
 /* ---------- ink: woodblock still, one brush stroke, a vermilion seal ---------- */
 function brush(c,x,y,angle,len,width,alpha,seed){
  const rand=rng(seed)
  c.save();c.translate(x,y);c.rotate(angle);c.globalAlpha*=alpha;c.fillStyle='#1c1511'
  const tail=-len*.42,head=len*.58
  c.beginPath();c.moveTo(tail,0)
  c.quadraticCurveTo(tail*.3,-width*.42,head*.2,-width*.55);c.quadraticCurveTo(head*.7,-width*.62,head,-width*.2)
  c.lineTo(head+width*.5,-width*.08);c.lineTo(head*.96,width*.06);c.lineTo(head+width*.28,width*.24);c.lineTo(head*.9,width*.36)
  c.quadraticCurveTo(head*.4,width*.62,tail*.1,width*.3);c.quadraticCurveTo(tail*.6,width*.1,tail,0);c.fill()
  // dry-brush gaps: a few long paper streaks toward the tail, not dots
  c.fillStyle='#ece0c2'
  for(let i=0;i<3;i++){const yy=(rand()-.5)*width*.46,x0=tail*.9+rand()*len*.12;c.beginPath();c.moveTo(x0,yy);c.lineTo(x0+len*(.32+rand()*.2),yy+(rand()-.5)*3);c.lineTo(x0+len*.05,yy+2.2);c.closePath();c.fill()}
  c.restore()
 }
 function seal(c,x,y,size,rot,alpha,seed){
  const rand=rng(seed)
  c.save();c.translate(x,y);c.rotate(rot);c.globalAlpha*=alpha
  c.fillStyle='#c22f22';c.beginPath()
  const h=size/2,pts=[[-h,-h],[h,-h],[h,h],[-h,h]]
  for(let i=0;i<4;i++){const [x0,y0]=pts[i],[x1,y1]=pts[(i+1)%4];for(let k=0;k<5;k++){const q=k/5;c.lineTo(mix(x0,x1,q)+(rand()-.5)*2.4,mix(y0,y1,q)+(rand()-.5)*2.4)}}
  c.closePath();c.fill()
  c.strokeStyle='#f6ead6';c.lineWidth=size*.04;c.strokeRect(-h*.8,-h*.8,h*1.6,h*1.6)
  c.fillStyle='#f6ead6';c.textAlign='center';c.textBaseline='middle';c.font='900 '+(size*.36)+'px '+MINCHO
  c.fillText('決',0,-size*.19);c.fillText('着',0,size*.2)
  c.restore()
 }
 function sealSpot(W,H,y,dir){const s=Math.min(104,W*.25,H*.3);return [dir>0?Math.max(W*.24,s*.75):Math.min(W*.76,W-s*.75),clamp(y-H*.24,s*.7,H*.34)]}
 function ink(c,W,H,f,a,x,y,ax,ay){
  const step=Math.floor(f.at*12),angle=Math.atan2(ay-y,ax-x),dir=Math.cos(angle)>=0?1:-1
  c.save()
  c.drawImage(a.bg,-10,-10,W+20,H+20)
  // one big diagonal stroke behind the men; a paper rim keeps them apart from it
  const len=Math.min(W*.95,Math.max(H*.82,W*.55))*(step===0?.5:step===1?.88:1),tilt=dir>0?-.62:Math.PI+.62
  c.save();c.beginPath();c.rect(11,11,W-22,H-22);c.clip()
  brush(c,x+dir*Math.min(W*.14,H*.1),y-H*.07,tilt,len*1.12,Math.min(80,W*.2,H*.13),.96,f.shot.seed)
  c.restore()
  c.drawImage(a.rim,0,0,W,H)
  c.drawImage(a.line,0,0,W,H)
  c.drawImage(a.figs,0,0,W,H)
  // a thin rule frames the print
  c.strokeStyle='#1c1511';c.lineWidth=3;c.strokeRect(10,10,W-20,H-20)
  c.restore()
  sealDraw(c,W,H,f,y,dir)
  return true
 }
 function sealDraw(c,W,H,f,y,dir){
  const slam=f.at-.075
  if(slam<0)return
  const k=Math.floor(slam*12),s=k===0?1.5:k===1?.93:1
  const fade=f.phase==='follow'?1-smooth(f.hold+.25,PLAN.ink.linger,f.at):1
  if(fade<=0)return
  const p=pinned(W,H,y,dir),[sx,sy]=sealSpot(W,H,p.y,p.dir),size=Math.min(104,W*.25,H*.3)
  seal(c,sx,sy,size*s,-.1*p.dir,fade,f.shot.seed+7)
 }
 /* ---------- camera: three cuts, broadcast bars ---------- */
 function bars(c,W,H,f){
  const p=PLAN.camera,bh=H*.095
  if(f.at>=p.linger)return
  // closing (back-.08..back) and opening (back..linger) wipe hides the jump to the live camera
  // the bars stop short of each other: a thin strip stays open, so it reads as a shutter, not a blank frame
  const wipe=f.at<p.back?smooth(p.back-.08,p.back,f.at):1-smooth(p.back,p.linger,f.at),cover=bh+(H/2-Math.max(7,H*.018)-bh)*wipe
  c.save();c.fillStyle='#07090c';c.fillRect(-6,-6,W+12,cover+6);c.fillRect(-6,H-cover,W+12,cover+6)
  c.textBaseline='middle'
  if(f.at<p.back-.04){
   c.fillStyle='#ef3b2c';c.beginPath();c.arc(20,bh*.5+2,5,0,Math.PI*2);c.fill()
   c.font='700 15px '+GOTHIC;c.fillStyle='#ffd27a';c.textAlign='left'
   c.fillText(['1カメ','2カメ','3カメ'][f.cut]+(f.cut===2&&f.at>=p.hold?'　スロー':''),32,bh*.5+2)
  }
  if(f.at>=.32){
   // the caption rides the lower bar while it closes and fades as it opens
   const k=Math.floor((f.at-.32)*12),s=k===0?1.35:1,y=H-cover+bh*.5
   c.globalAlpha=f.at<p.back?1:1-smooth(p.back,p.linger,f.at)
   c.textAlign='center';c.font='900 '+(Math.min(34,bh*.48)*s)+'px '+MINCHO;c.fillStyle='#f6ead6'
   c.fillText('決　着',W/2,y+1)
   c.fillStyle='#ffd27a';c.fillRect(W/2-58,y+bh*.32,116,2)
  }
  c.restore()
 }
 function burstRing(c,x,y,at,angle){
  // the contact itself: two frames of a flat, solid shock shape, no dots
  if(at>.05)return
  const k=at<1/60?0:1,r=k?54:30
  c.save();c.translate(x,y);c.rotate(angle)
  c.fillStyle='#fff3d6';star(c,0,0,r*.45,r,9,11+k,0);c.fill()
  c.strokeStyle='#ff9b3a';c.lineWidth=3;c.stroke()
  c.restore()
 }
 /* ---------- GPT direction: blackout → flash and カキーン → the loser flies ---------- */
 // The blackout keeps the real men on screen, darkened, with a thin light edge, so the push
 // still reads. The flash is one flat shape (no dots or lines); the throw leaves one smooth trail.
 const trail=[]
 function loserBody(){
  try{const a=E.fling;if(!a||a.length<3)return null
   let x=0,y=0,z=0,n=a.length/3;for(let i=0;i<a.length;i+=3){x+=a[i];y+=a[i+1];z+=a[i+2]}
   return {x:x/n,y:y/n,z:z/n}}catch{return null}
 }
 function darkSample(f,p,at,frame){
  const st=f.style,after=at-p.hold
  f.phase=at<p.hold?'hold':'follow';f.paper=at<p.hold;f.key=f.paper?'dark':null
  // the camera stays on the side view and turns to follow the throw while he is in the air,
  // then eases back once he is well away (a quick swing here made the flight hard to follow)
  const L=after>0?loserBody():null,k=L?smooth(0,.45,after):0
  if(L){f.fx=mix(f.shot.x,L.x,.6*k);f.fz=mix(f.shot.z,L.z,.6*k)}
  const ret=st==='yoin'?[p.slow-.1,p.slow+.75]:st==='kire'?[p.hold+.45,p.hold+1.05]:[p.hold+.5,p.hold+1.1]
  f.cam={...SIDE,zoom:mix(1.45,st==='yoin'?1.0:1.1,smooth(0,.6,after)),w:1-smooth(ret[0],ret[1],at)}
  const kick=st==='tame'?7:st==='kire'?6:5
  f.shake=after>=0&&after<.12?(1-after/.12)*kick*(frame%2?1:-1):0
  if(after>=0){cue('finishKakin',.92);cue('finishWhoosh',.5)}
  return f
 }
 let dk=null
 function buildDark(shot,figs){
  if(dk?.shot===shot)return dk
  const w=figs.width,h=figs.height,unit=w/420
  const sf=canvas(w,h);sf.getContext('2d').drawImage(soft(figs,w,h,3*unit),0,0,w,h)
  const dim=canvas(w,h),g=dim.getContext('2d');g.drawImage(figs,0,0)
  g.globalCompositeOperation='source-atop';g.fillStyle='rgba(6,7,12,.5)';g.fillRect(0,0,w,h)
  // how tall the two men stand on screen, so the flash never covers them on a wide PC screen
  let tall=h
  try{const d=figs.getContext('2d').getImageData(0,0,w,h).data;let top=-1,bot=-1
   for(let y=0;y<h&&top<0;y+=2)for(let x=0;x<w;x+=4)if(d[(y*w+x)*4+3]>40){top=y;break}
   for(let y=h-1;y>=0&&bot<0;y-=2)for(let x=0;x<w;x+=4)if(d[(y*w+x)*4+3]>40){bot=y;break}
   if(top>=0&&bot>top)tall=bot-top}catch{}
  dk={shot,dim,rim:outline(figs,1.8*unit,'#fff4df'),glow:outline(sf,7*unit,'#ff9d45'),tall:tall/h}
  return dk
 }
 function flatBurst(c,x,y,r,angle,seed){
  c.fillStyle='#ffffff';star(c,x,y,r*.38,r,10,seed,angle);c.fill()
  c.lineJoin='round';c.strokeStyle='#ffb347';c.lineWidth=Math.max(2,r*.07);c.stroke()
  c.fillStyle='#fff6e0';c.beginPath();c.arc(x,y,r*.3,0,Math.PI*2);c.fill()
 }
 function dark(c,W,H,f,g,x,y,ax,ay){
  const p=plan(),a=buildDark(f.shot,g.figs),q=clamp(f.at/p.hold,0,1),angle=Math.atan2(ay-y,ax-x)
  const charge=f.style==='tame'?smooth(0,1,q):.55,push=f.style==='tame'?.07:.035
  c.save()
  c.fillStyle='#050608';c.fillRect(-8,-8,W+16,H+16)
  const R=Math.min(W,H)*.6,gr=c.createRadialGradient(x,y,0,x,y,R)
  gr.addColorStop(0,'rgba(150,84,42,'+(.16+.3*charge)+')');gr.addColorStop(1,'rgba(150,84,42,0)')
  c.fillStyle=gr;c.fillRect(-8,-8,W+16,H+16)
  const s=1+push*q;c.translate(x,y);c.scale(s,s);c.translate(-x,-y)
  c.globalAlpha=.25+.6*charge;c.drawImage(a.glow,0,0,W,H);c.globalAlpha=1
  c.drawImage(a.rim,0,0,W,H);c.drawImage(a.dim,0,0,W,H)
  c.restore()
  // the last two frames of the blackout: the flash opens on the contact
  const left=p.hold-f.at
  if(left<=1/30+1e-6)flatBurst(c,x,y,burstSize(W,H)*(left>1/60?.2:.3),angle,f.shot.seed)
  return true
 }
 function darkPost(c,W,H,f,x,y,ax,ay,at3){
  const p=plan(),after=f.at-p.hold,angle=Math.atan2(ay-y,ax-x),u=Math.min(W,H),b=burstSize(W,H)
  if(after<0)return
  // the trail: world points kept for a short time, projected with the live camera every frame
  const L=loserBody()
  // points are added only while he is first thrown; later, as he stretches out along his path,
  // a streak would touch his shoes and read as a jet
  if(L&&after<(f.style==='yoin'?p.linger:.3))trail.push({at:f.at,...L})
  const life=f.style==='kire'?.22:.32
  while(trail.length&&trail[0].at<f.at-life)trail.shift()
  const fade=1-smooth(p.linger-.35,p.linger,f.at)
  if(at3&&trail.length>2&&fade>0){
   // newest first; the whole body is skipped (half his size on screen and a little more),
   // so the streak starts behind him and never reads as a stick through his legs
   const all=trail.map(t=>at3(t.x,t.z,t.y)).reverse(),skip=bodyReach(at3,all[0])+u*.08,pts=[]
   let run=0
   for(let i=1;i<all.length;i++){
    const d=Math.hypot(all[i][0]-all[i-1][0],all[i][1]-all[i-1][1]),before=run;run+=d
    if(run<=skip)continue
    if(before<skip){const k=(skip-before)/d;pts.push([mix(all[i-1][0],all[i][0],k),mix(all[i-1][1],all[i][1],k)])}
    pts.push(all[i])
   }
   if(pts.length>2&&run-skip>u*.05){
    const k=tcan(W,H),g=k.getContext('2d');g.setTransform(2,0,0,2,0,0);g.clearRect(0,0,W,H);g.lineCap='round';g.lineJoin='round'
    for(const [col,wk] of [['#ffa552',1],['#fff8ec',.45]]){
     g.strokeStyle=col
     for(let i=1;i<pts.length;i++){const t=i/pts.length;g.lineWidth=Math.max(.6,u*.036*wk*(1-t)*Math.min(1,t*3.5+.15));g.beginPath();g.moveTo(...pts[i-1]);g.lineTo(...pts[i]);g.stroke()}
    }
    c.save();c.globalAlpha*=.85*fade;c.drawImage(k,0,0,W,H);c.restore()
   }
  }
  // one shock ring and the second frame of the flash at the contact
  if(after<.2){
   const e=smooth(0,.2,after)
   c.save();c.globalAlpha*=1-e;c.strokeStyle='#fff3dc';c.lineWidth=Math.max(1,9*(1-e))
   c.beginPath();c.arc(x,y,b*(.12+.5*e),0,Math.PI*2);c.stroke();c.restore()
  }
  if(after<1/60)flatBurst(c,x,y,b*.24,angle+.2,f.shot.seed+1)
 }
 // the flash scales with the men: full size on a phone, smaller where they stand small (PC)
 function burstSize(W,H){const u=Math.min(W,H);return dk?Math.min(u,H*dk.tall*1.15):u}
 // farthest a body point reaches from his middle on screen right now
 function bodyReach(at3,mid){
  try{const a=E.fling;let r=0
   for(let i=0;i<a.length;i+=3){const q=at3(a[i],a[i+2],a[i+1]);r=Math.max(r,Math.hypot(q[0]-mid[0],q[1]-mid[1]))}
   return r}catch{return 0}
 }
 let tk=null
 function tcan(W,H){if(!tk||tk.width!==W*2||tk.height!==H*2)tk=canvas(W*2,H*2);return tk}
 /* ---------- stage hooks ---------- */
 // Before the normal 3D frame: nothing (camera is set through f.cam).
 // paint: called after the 3D scene is composited. Returning true means the still replaced it.
 function paint(c,W,H,f,grab,x,y,ax,ay){
  if(!f||f.calm||!f.paper||f.style==='camera')return false
  const g=grab(f);if(!g)return false
  if(DARKS.includes(f.style))return dark(c,W,H,f,g,x,y,ax,ay)
  const a=build(f.key,f.shot,g.plate,g.figs)
  return f.style==='comic'?comic(c,W,H,f,a,x,y,ax,ay):ink(c,W,H,f,a,x,y,ax,ay)
 }
 // After the scene and its effects: lettering that lingers, bars, seal.
 function post(c,W,H,f,x,y,ax,ay,at3){
  if(!f)return
  if(f.calm){if(f.style!=='hit')trace(c,W,H,f,x,y,ax-x,ay-y);return}
  if(DARKS.includes(f.style)){darkPost(c,W,H,f,x,y,ax,ay,at3);return}
  if(f.style==='hit')return
  const angle=Math.atan2(ay-y,ax-x),dir=Math.cos(angle)>=0?1:-1
  if(f.style==='camera'){if(f.cut===0&&f.at<.05)burstRing(c,x,y,f.at,angle);bars(c,W,H,f);return}
  if(f.paper)return
  if(f.style==='comic'){
   const fade=1-smooth(f.hold+.12,PLAN.comic.linger,f.at)
   const size=Math.min(80,W*.19,H*.21),wide=W>H*1.1,p=pinned(W,H,clamp(H*.2,size*.9,H*.3),dir)
   if(fade>0)letters(c,'ドンッ',W*.5-p.dir*W*(wide?.29:.06),p.y-(f.at-f.hold)*26,size,-.09*p.dir,fade,f.shot.seed)
  }else sealDraw(c,W,H,f,y,dir)
 }
 function trace(c,w,h,f,x,y,dx,dy){
  const a=1-smooth(.02,.25,f.at)
  if(a<=0)return
  c.save();c.translate(x,y);c.rotate(Math.atan2(dy,dx));c.globalAlpha*=a*.72
  const rr=16+f.at*12
  c.strokeStyle='#e3b185';c.lineWidth=1.2;c.beginPath()
  c.arc(0,0,rr,Math.PI*(-.40),Math.PI*.40)
  c.moveTo(-rr*.66,rr*.56);c.arc(0,0,rr*.87,Math.PI*.78,Math.PI*1.30)
  c.stroke();c.restore()
 }
 return Object.freeze({start,reset,ownsTumble,busy,sample,flight,paint,post,
  get style(){return style},set style(v){if(STYLES.includes(v))style=v},styles:STYLES})
})()

/* v83 sample "hit" (?impact=hit): the contact itself, in three steps, with the camera left alone.
   小ダメ (small) / 大ダメ (big) / トドメ (finish, someone goes down). Built from the way fighting
   games sell a hit: a freeze on contact (hitstop) that grows with the hit, the one who is hit
   shaking inside that freeze and the shake tapering off, a hit mark at the contact, and a screen
   shake that only the bigger hits get and that grows step by step. All shapes and sounds are our
   own. Presentation only: the result of a contact is decided before this runs. */
globalThis.OjiHits=(()=>{
 let on=false
 on=true;let vfx=true;try{const q=new URLSearchParams(location.search).get('impact');if(q){on=q==='hit'||q==='vfx';vfx=q==='vfx'}}catch{}
 const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),mix=(a,b,k)=>a+(b-a)*k
 const smooth=(a,b,x)=>{const q=clamp((x-a)/(b-a),0,1);return q*q*(3-2*q)}
 // freeze: hitstop in seconds (small keeps the game's own). shake: screen px at the start, seconds.
 // jolt: how far the one who is hit shakes (m) and for how long. spark: hit mark radius (m), life.
 const TIER=[
  {name:'small',freeze:0,shake:[1.8,.10],jolt:[.022,.07],spark:[.30,.13],spikes:6,shards:4,ring:0,smoke:0,color:'#ffbd45'},
  {name:'big',freeze:.11,shake:[4.6,.20],jolt:[.045,.12],spark:[.44,.19],spikes:8,shards:8,ring:1,smoke:.34,color:'#ff8a2a'},
  {name:'finish',freeze:.12,shake:[9.5,.36],jolt:[.07,.26],spark:[.5,.22],spikes:10,shards:8,ring:2,smoke:1.1,color:'#ff5a26'}
 ]
// VFX by vinish.dev (https://vinish.dev/free-vfx), CC BY 4.0. 8x8 sheets, 64 frames, made for 30 fps.
 // size: drawn cell width in metres. last: frames played (the long faint tail is cut). fps: how fast we play the 64 frames. spin: turn along the push.
 const SHEET=[
  {file:'vfx/punch_impact_sheet.webp',name:'Punch Impact',size:1.7,fps:60,last:26,spin:true,blend:'source-over',alpha:1},
  {file:'vfx/impact_ring_sheet.webp',name:'Hit Flash and Impact Ring',size:2.2,fps:48,last:28,spin:false,blend:'source-over',alpha:1},
  {file:'vfx/critical_hit_sheet.webp',name:'Critical Hit Burst',size:2.9,fps:40,last:34,spin:false,blend:'source-over',alpha:1}
 ]
 // v84: sheets hold only the rows that are played (same pixels, WebP) and are
 // fetched when a fight first draws, not while the game boots.
 let img=[]
 function warm(){if(img.length||typeof Image==='undefined')return;img=SHEET.map(o=>{const i=new Image();i.decoding='async';i.src=o.file;i.decode?.().catch(()=>{});return i})}
 const ready=k=>{if(!vfx)return false;warm();return !!(img[k]&&img[k].complete&&img[k].naturalWidth>0)}
 // the one who is hit: white flash, squash into the floor, spring back (own code, after particlefx "Hit Squash")
 // squash: how much shorter on contact. hold: seconds held squashed. d/w: spring damping and speed. white: flash, seconds.
 const REACT=[
  {squash:.10,hold:.035,d:15,w:32,white:[.55,.05,.06]},
  {squash:.18,hold:.11,d:11,w:25,white:[.7,.11,.08]},
  {squash:.26,hold:.12,d:8,w:20,white:[1,.13,.12]}
 ]
const BIG=5.6 // presentation line only: a full dash lands about 6.7-7.4, a light bump about 4.5-5.2 (game.js numbers untouched)
 let hits=[],puffs=[],last=null
 function rng(seed){let s=seed>>>0||1;return()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)}
 function tierOf(v){return v.down?2:v.intense>=BIG||v.broken?1:0}
 // game.js calls this on every contact that is not a guard. Returns the hitstop to use.
 function hit(v,base){
  if(!on||!v||!Number.isFinite(v.x)||!Number.isFinite(v.t))return base
  const k=tierOf(v),T=TIER[k],l=Math.hypot(v.dx,v.dz)||1
  const h={tier:k,x:v.x,z:v.z,dx:v.dx/l,dz:v.dz/l,t:v.t,victim:v.victim,seed:(Math.abs(v.x*977+v.z*613)*1000|0)%9973+1,calm:!!(typeof prefersCalm==='function'&&prefersCalm())}
  hits.push(h);if(hits.length>4)hits.shift();last=h
  if(k===1)try{sound('hitBig',.85)}catch{}
  if(k===2)try{sound('hitBig',1);sound('hit',1)}catch{}
  return Math.max(base,T.freeze)
 }
 function reset(){hits=[];puffs=[];last=null;flashU[0].value=flashU[1].value=0;for(const f of fmat.values())try{f.dispose()}catch{};fmat.clear()}
 // screen shake [dx,dy] in px, strongest hit wins; tapers off (Sakurai: shake less and less)
 function shake(t,still){
  if(!on||still)return null
  let x=0,y=0
  for(const h of hits){
   const T=TIER[h.tier],[A,life]=T.shake,at=t-h.t
   if(h.calm||at<0||at>life)continue
   const f=Math.floor(at*60),r=rng(h.seed*31+f),k=(1-at/life)**1.6
   // mostly sideways, the first frame kicks along the push
   const sx=(f%2?1:-1)*(.75+.25*r())*A*k,sy=(r()*2-1)*A*.42*k
   if(Math.abs(sx)>Math.abs(x)){x=sx;y=sy}
  }
  return x||y?[x,y]:null
 }
 // the one who is hit shakes inside the freeze, in world metres along the push
 function jolt(o,t,still){
  if(!on||still||!o)return null
  for(let i=hits.length-1;i>=0;i--){
   const h=hits[i];if(h.victim!==o||h.calm)continue
   const T=TIER[h.tier],[A,life]=T.jolt,at=t-h.t
   if(at<0||at>life)continue
   const f=Math.floor(at*60),k=(1-at/life)**1.3*(f%2?1:-1)
   return [h.dx*A*k,h.dz*A*k]
  }
  return null
 }
 function react(o,t,still){
  if(!on||!vfx||!o)return null
  for(let i=hits.length-1;i>=0;i--){
   const h=hits[i];if(h.victim!==o)continue
   const R=REACT[h.tier],at=t-h.t;if(at<0)continue
   const [W,wh,wf]=R.white
   let white=at<wh?W:at<wh+wf?W*(1-(at-wh)/wf):0
   if(h.calm||still)white*=.45
   let sy=1
   if(!h.calm&&!still){
    if(at<R.hold)sy=1-R.squash*smooth(0,.02,at)
    else{const u=at-R.hold,e=Math.exp(-u*R.d);if(e>.01)sy=1-R.squash*e*Math.cos(u*R.w)}
   }
   if(white<=0&&sy===1)return null
   return [sy,1/Math.sqrt(sy),white]
  }
  return null
 }
 // white flash without touching the shared materials: each pawn gets its own copies only while it flashes
 const flashU=[{value:0},{value:0}],fmat=new Map()
 function flashOf(m,j){
  if(!m||Array.isArray(m)||!m.clone)return m
  const key=m.uuid+'|'+j;let f=fmat.get(key)
  if(!f){f=m.clone();const u=flashU[j];f.userData={...f.userData,ojiFlashOf:m}
   f.onBeforeCompile=sh=>{sh.uniforms.uOjiFlash=u;sh.fragmentShader='uniform float uOjiFlash;\n'+sh.fragmentShader.replace('#include <dithering_fragment>','#include <dithering_fragment>\n gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(1.,.985,.95),uOjiFlash);')}
   f.customProgramCacheKey=()=>'ojiFlash';fmat.set(key,f)}
  return f
 }
 function paint(pawn,j,r){
  if(!pawn||!pawn.body||j>1)return
  const w=r?r[2]:0;flashU[j].value=w
  if(!w&&!pawn.body.userData.ojiFlash)return
  pawn.body.userData.ojiFlash=w>0
  pawn.body.traverse(ch=>{if(!ch.isMesh)return;const cur=ch.material,base=cur?.userData?.ojiFlashOf||cur;ch.material=w>0?flashOf(base,j):base})
 }
 function sprite(c,h,x,y,m,angle,at){
  const S=SHEET[h.tier],im=img[h.tier],f=Math.floor(at*S.fps);if(f<0||f>=S.last)return false
  const tail=Math.min(1,(S.last-f)/8)
  const cw=im.naturalWidth/8,ch=cw,sx=(f%8)*cw,sy=Math.floor(f/8)*ch,D=m*S.size
  c.save();c.translate(x,y);if(S.spin)c.rotate(angle)
  c.globalCompositeOperation=S.blend;c.globalAlpha=S.alpha*tail
  c.drawImage(im,sx,sy,cw,ch,-D/2,-D/2,D,D);c.restore();return true
 }
 function centre(o){
  try{const a=o.fling;if(a&&a.length>=3){let x=0,y=0,z=0,n=a.length/3;for(let i=0;i<a.length;i+=3){x+=a[i];y+=a[i+1];z+=a[i+2]}return {x:x/n,y:y/n,z:z/n,air:true}}
   return {x:o.x,y:.22,z:o.z,air:false}}catch{return null}
 }
 function star(c,n,r1,r2,stretch,seed){
  const r=rng(seed);c.beginPath()
  for(let i=0;i<n*2;i++){
   const a=i/(n*2)*Math.PI*2,rr=i%2?r1:r2*(i%4===0?1:.78)*(.9+.2*r())
   c.lineTo(Math.cos(a)*rr*stretch,Math.sin(a)*rr)
  }
  c.closePath()
 }
 function draw(c,pos,t,still){
  if(vfx)warm()
  if(!on)return
  for(const h of hits){
   const T=TIER[h.tier],at=t-h.t,calm=still||h.calm
   const hy=h.tier===2?1.3:1.42,[x,y]=pos(h.x,h.z,hy),top=pos(h.x,h.z,hy+1),m=Math.max(8,y-top[1])
   const [nx,ny]=pos(h.x+h.dx*.3,h.z+h.dz*.3,hy),angle=Math.atan2(ny-y,nx-x)
   const [R0,life]=T.spark,R=R0*m*(calm?.7:1)
   // smoke: dust kicked up by a big hit, a trail of puffs behind a thrown loser
   if(!calm&&T.smoke&&at>.04&&at<T.smoke&&h.victim){
    const p=centre(h.victim),key=Math.floor(at*30)
    if(p&&h.puff!==key){h.puff=key;const r=rng(h.seed+key*13);puffs.push({t,x:p.x-h.dx*.18+(r()-.5)*.14,y:(p.air?p.y:.18)+(r()-.5)*.1,z:p.z-h.dz*.18+(r()-.5)*.14,big:h.tier,s:.8+.5*r()})}
    // finish: speed lines trail behind the one sent flying
    if(p&&p.air&&h.tier===2&&at-(h.airAt??=at)<.34){const [vx,vy]=pos(p.x,p.z,p.air?p.y:.9),[bx,by]=pos(p.x-h.dx,p.z-h.dz,p.air?p.y:.9),bl=Math.hypot(bx-vx,by-vy)||1,ux=(bx-vx)/bl,uy=(by-vy)/bl,sc=pos(p.x,p.z,(p.air?p.y:.9)+1),mm=Math.max(8,vy-sc[1]),fade=(1-smooth(.16,.34,at-h.airAt))*smooth(0,.03,at-h.airAt),rr=rng(h.seed*3)
     c.save();c.globalAlpha=.85*fade
     for(let i=0;i<5;i++){const off=(i-2)*mm*.13+(rr()-.5)*mm*.05,st=mm*(.28+.12*rr()),ln=mm*(.42+.36*rr()),w=mm*.035,ox=-uy*off,oy=ux*off,sx=vx+ux*st+ox,sy=vy+uy*st+oy
      c.beginPath();c.moveTo(sx-uy*w,sy+ux*w);c.lineTo(sx+ux*ln,sy+uy*ln);c.lineTo(sx+uy*w,sy-ux*w);c.closePath();c.fillStyle=i%2?'#fff3d8':'#ffd9a8';c.fill()}
     c.restore()}
   }
   if(ready(h.tier)){if(at>=0&&at<SHEET[h.tier].last/SHEET[h.tier].fps)sprite(c,h,x,y,m,angle,at);continue}
   if(at<0||at>life+.25)continue
   const q=clamp(at/life,0,1)
   c.save();c.translate(x,y)
   // first frame of a big hit or the finish: one plain flash disc (no dots, no pattern)
   if(!calm&&h.tier&&at<1/60){c.globalAlpha=h.tier===2?.5:.38;c.fillStyle='#fff8ea';c.beginPath();c.arc(0,0,R*.95,0,Math.PI*2);c.fill()}
   // the finish: a short bright ring that opens twice (contact, then a beat later)
   if(T.ring&&!calm){
    for(let j=0;j<T.ring;j++){
     const e=smooth(0,.24,at-j*.07)
     if(at-j*.07<0||e>=1)continue
     c.globalAlpha=(1-e)*.95;c.lineWidth=Math.max(1,R*.13*(1-e))
     c.strokeStyle=j?T.color:'#fff2d8';c.beginPath();c.ellipse(0,0,R*(.55+1.5*e),R*(.55+1.5*e)*.82,angle,0,Math.PI*2);c.stroke()
    }
   }
   if(q<1){
    // hit mark: a pointed star, stretched along the push, dark edge first so it reads on any floor
    const pop=q<.16?mix(.55,1.15,q/.16):mix(1.15,.62,(q-.16)/.84),a=q<.55?1:1-(q-.55)/.45
    c.rotate(angle);c.globalAlpha=a;c.lineJoin='round'
    star(c,T.spikes,R*.34*pop,R*pop,1.3,h.seed)
    c.lineWidth=Math.max(2,R*.16);c.strokeStyle='#2a1912';c.stroke()
    c.fillStyle=T.color;c.fill()
    star(c,T.spikes,R*.22*pop,R*.66*pop,1.3,h.seed+7)
    c.fillStyle='#fff6df';c.fill()
    // shards fly out, most of them the way the loser is pushed
    const r=rng(h.seed*7)
    for(let i=0;q<.62&&i<(calm?Math.min(3,T.shards):T.shards);i++){
     const fw=i<T.shards*.65,ang=(fw?0:Math.PI)+(r()-.5)*(fw?1.5:2.2),d=R*(.55+1.9*smooth(0,1,q)),len=R*(.42+.3*r())*(1-q*.75),w=Math.max(1.2,R*.09*(1-q*.6))
     const cx=Math.cos(ang),cy=Math.sin(ang)
     c.beginPath();c.moveTo(cx*d-cy*w,cy*d+cx*w);c.lineTo(cx*(d+len),cy*(d+len));c.lineTo(cx*d+cy*w,cy*d-cx*w);c.closePath()
     c.fillStyle=i%2?'#fff3d0':T.color;c.fill()
    }
   }
   c.restore()
  }
  // puffs: plain rounds that grow and fade; the newest ones are skipped so none sits on the body
  if(puffs.length){
   const keep=[]
   for(const p of puffs){
    const e=(t-p.t)/(p.big===2?.55:.42)
    if(e>=1)continue
    keep.push(p)
    if(e<.12)continue
    const [px,py]=pos(p.x,p.z,p.y),top=pos(p.x,p.z,p.y+1),m=Math.max(8,py-top[1]),r=m*(p.big===2?.16:.11)*(p.s||1)*(1+1.2*e)
    const g=c.createRadialGradient(px,py,0,px,py,r);g.addColorStop(0,'rgba(222,212,196,.9)');g.addColorStop(.55,'rgba(205,194,178,.55)');g.addColorStop(1,'rgba(205,194,178,0)')
    c.save();c.globalAlpha=(1-e)**1.2*.55;c.translate(px,py);c.scale(1,.45);c.translate(-px,-py);c.fillStyle=g;c.beginPath();c.arc(px,py,r,0,Math.PI*2);c.fill();c.restore()
   }
   puffs=keep
  }
  hits=hits.filter(h=>t-h.t<Math.max(TIER[h.tier].smoke,TIER[h.tier].spark[1]+.3,TIER[h.tier].shake[1],ready(h.tier)?SHEET[h.tier].last/SHEET[h.tier].fps:0,REACT[h.tier].hold+(h.tier===2?.7:.5)))
 }
 // a moment of white for the finish only (two frames, gentle); off when motion is reduced
 function flash(c,W,H,t,still){
  if(!on||still||!last||last.tier!==2||last.calm)return
  const at=t-last.t;if(at<0||at>=2/60)return
  c.save();c.globalAlpha=at<1/60?.32:.14;c.fillStyle='#fffaf0';c.fillRect(-10,-10,W+20,H+20);c.restore()
 }
 return Object.freeze({get on(){return on},get vfx(){return vfx},hit,reset,shake,jolt,react,paint,draw,flash,tierOf,TIER,SHEET,REACT})
})()
