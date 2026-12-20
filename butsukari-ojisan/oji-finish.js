globalThis.OjiFinish=(()=>{
 const style='hit'
 let shot=null
 const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),mix=(a,b,k)=>a+(b-a)*k
 const smooth=(a,b,x)=>{const q=clamp((x-a)/(b-a),0,1);return q*q*(3-2*q)}
 const keys=['x','z','dx','dz','attackerX','attackerZ','targetX','targetZ']
 const PLAN={
  hit:{hold:.26,rate:.5,slow:.26,ramp:.35,extra:.163,linger:.62}
 }
 const CALM={hold:.122,rate:1,slow:0,extra:0,linger:.25}
 const plan=()=>shot?.calm?CALM:PLAN[shot?.style]||CALM
 function start(value){
  if(shot||mode!=='ko'||!value||!keys.every(k=>Number.isFinite(value[k]))||Math.hypot(value.dx,value.dz)<.01)return false
  const length=Math.hypot(value.dx,value.dz),calm=!!prefersCalm()
  shot=Object.freeze({...value,dx:value.dx/length,dz:value.dz/length,calm,style,from:age,seed:(Math.abs(value.x*977+value.z*613)*1000|0)%9973})
  try{sound('finishC',calm?.67:.83)}catch{} 
  return true
 }
 function reset(){shot=null}
 function ownsTumble(){return !!shot&&mode==='ko'}
 
 
 function busy(){
  if(!shot||mode!=='ko'||shot.calm)return false
  return age-shot.from<=plan().linger
 }
 function flight(elapsed){
  if(!shot||mode!=='ko')return null
  const p=plan(),at=Math.max(0,elapsed-shot.from)
  let rate=mix(p.rate,1,smooth(p.slow,p.slow+(p.ramp||.35),at))
  if(p.dip){const d0=p.hold+p.dip;rate=mix(1,rate,smooth(d0,d0+.06,at))}
  return {hold:p.hold,extra:p.extra,rate:shot.calm?1:rate}
 }
 function sample(elapsed,still){
  if(!shot||!Number.isFinite(elapsed)||elapsed<0)return null
  const p=plan(),at=Math.max(0,elapsed-shot.from),calm=still||shot.calm
  if(at>p.linger)return null
  const f={shot,at,style:shot.style,calm,hold:p.hold,phase:'follow',paper:false,cam:null,shake:0,key:null}
  if(calm)return f
  if(shot.style==='hit'){f.phase=at<p.hold?'hold':'follow';return f} 
 }
 return Object.freeze({start,reset,ownsTumble,busy,sample,flight,get style(){return style}})
})()

globalThis.OjiHits=(()=>{
 const on=true,vfx=true
 const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),mix=(a,b,k)=>a+(b-a)*k
 const smooth=(a,b,x)=>{const q=clamp((x-a)/(b-a),0,1);return q*q*(3-2*q)}
 
 
 const TIER=[
  {name:'small',freeze:0,shake:[1.8,.10],jolt:[.022,.07],spark:[.30,.13],spikes:6,shards:4,ring:0,smoke:0,color:'#ffbd45'},
  {name:'big',freeze:.11,shake:[4.6,.20],jolt:[.045,.12],spark:[.44,.19],spikes:8,shards:8,ring:1,smoke:.34,color:'#ff8a2a'},
  {name:'finish',freeze:.12,shake:[9.5,.36],jolt:[.07,.26],spark:[.5,.22],spikes:10,shards:8,ring:2,smoke:1.1,color:'#ff5a26'}
 ]
// VFX by vinish.dev (https://vinish.dev/free-vfx), CC BY 4.0. 8x8 sheets, 64 frames, made for 30 fps.
 
 const SHEET=[
  {file:'vfx/punch_impact_sheet.webp',name:'Punch Impact',size:1.7,fps:60,last:26,spin:true,blend:'source-over',alpha:1},
  {file:'vfx/impact_ring_sheet.webp',name:'Hit Flash and Impact Ring',size:2.2,fps:48,last:28,spin:false,blend:'source-over',alpha:1},
  {file:'vfx/critical_hit_sheet.webp',name:'Critical Hit Burst',size:2.9,fps:40,last:34,spin:false,blend:'source-over',alpha:1}
 ]
 
 
 let img=[]
 function warm(){if(img.length||typeof Image==='undefined')return;img=SHEET.map(o=>{const i=new Image();i.decoding='async';i.src=o.file;i.decode?.().catch(()=>{});return i})}
 const ready=k=>{if(!vfx)return false;warm();return !!(img[k]&&img[k].complete&&img[k].naturalWidth>0)}
 
 
 const REACT=[
  {squash:.10,hold:.035,d:15,w:32,white:[.55,.05,.06]},
  {squash:.18,hold:.11,d:11,w:25,white:[.7,.11,.08]},
  {squash:.26,hold:.12,d:8,w:20,white:[1,.13,.12]}
 ]
const BIG=5.6 
 let hits=[],puffs=[],last=null
 function rng(seed){let s=seed>>>0||1;return()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)}
 function tierOf(v){return v.down?2:v.intense>=BIG||v.broken?1:0}
 
 function hit(v,base){
  if(!on||!v||!Number.isFinite(v.x)||!Number.isFinite(v.t))return base
  const k=tierOf(v),T=TIER[k],l=Math.hypot(v.dx,v.dz)||1
  const h={tier:k,x:v.x,z:v.z,dx:v.dx/l,dz:v.dz/l,t:v.t,victim:v.victim,seed:(Math.abs(v.x*977+v.z*613)*1000|0)%9973+1,calm:!!(typeof prefersCalm==='function'&&prefersCalm())}
  hits.push(h);if(hits.length>4)hits.shift();last=h
  return Math.max(base,T.freeze)
 }
 function reset(){hits=[];puffs=[];last=null;flashU[0].value=flashU[1].value=0;for(const f of fmat.values())try{f.dispose()}catch{};fmat.clear()}
 
 function shake(t,still){
  if(!on||still)return null
  let x=0,y=0
  for(const h of hits){
   const T=TIER[h.tier],[A,life]=T.shake,at=t-h.t
   if(h.calm||at<0||at>life)continue
   const f=Math.floor(at*60),r=rng(h.seed*31+f),k=(1-at/life)**1.6
   
   const sx=(f%2?1:-1)*(.75+.25*r())*A*k,sy=(r()*2-1)*A*.42*k
   if(Math.abs(sx)>Math.abs(x)){x=sx;y=sy}
  }
  return x||y?[x,y]:null
 }
 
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
 
 
 const flashU=[{value:0},{value:0}],fmat=new Map(),noFlash={value:0}
 const flashKey=()=>'ojiFlash'
 function withFlash(m,u){
  m.onBeforeCompile=sh=>{sh.uniforms.uOjiFlash=u;sh.fragmentShader='uniform float uOjiFlash;\n'+sh.fragmentShader.replace('#include <dithering_fragment>','#include <dithering_fragment>\n gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(1.,.985,.95),uOjiFlash);')}
  m.customProgramCacheKey=flashKey
 }
 function prepare(root){
  if(!on||!vfx)return
  root.traverse(ch=>{
   const m=ch.isMesh&&ch.material
   if(!m||m.customProgramCacheKey===flashKey||!(m.isMeshLambertMaterial||m.isMeshPhongMaterial))return
   withFlash(m,noFlash)
   m.needsUpdate=true
  })
 }
 function flashOf(m,j){
  if(!m||Array.isArray(m)||!m.clone)return m
  const key=m.uuid+'|'+j;let f=fmat.get(key)
  if(!f){f=m.clone();f.userData={...f.userData,ojiFlashOf:m}
   withFlash(f,flashU[j]);fmat.set(key,f)}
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
   
   if(!calm&&T.smoke&&at>.04&&at<T.smoke&&h.victim){
    const p=centre(h.victim),key=Math.floor(at*30)
    if(p&&h.puff!==key){h.puff=key;const r=rng(h.seed+key*13);puffs.push({t,x:p.x-h.dx*.18+(r()-.5)*.14,y:(p.air?p.y:.18)+(r()-.5)*.1,z:p.z-h.dz*.18+(r()-.5)*.14,big:h.tier,s:.8+.5*r()})}
    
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
   
   if(!calm&&h.tier&&at<1/60){c.globalAlpha=h.tier===2?.5:.38;c.fillStyle='#fff8ea';c.beginPath();c.arc(0,0,R*.95,0,Math.PI*2);c.fill()}
   
   if(T.ring&&!calm){
    for(let j=0;j<T.ring;j++){
     const e=smooth(0,.24,at-j*.07)
     if(at-j*.07<0||e>=1)continue
     c.globalAlpha=(1-e)*.95;c.lineWidth=Math.max(1,R*.13*(1-e))
     c.strokeStyle=j?T.color:'#fff2d8';c.beginPath();c.ellipse(0,0,R*(.55+1.5*e),R*(.55+1.5*e)*.82,angle,0,Math.PI*2);c.stroke()
    }
   }
   if(q<1){
    
    const pop=q<.16?mix(.55,1.15,q/.16):mix(1.15,.62,(q-.16)/.84),a=q<.55?1:1-(q-.55)/.45
    c.rotate(angle);c.globalAlpha=a;c.lineJoin='round'
    star(c,T.spikes,R*.34*pop,R*pop,1.3,h.seed)
    c.lineWidth=Math.max(2,R*.16);c.strokeStyle='#2a1912';c.stroke()
    c.fillStyle=T.color;c.fill()
    star(c,T.spikes,R*.22*pop,R*.66*pop,1.3,h.seed+7)
    c.fillStyle='#fff6df';c.fill()
    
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
 
 function flash(c,W,H,t,still){
  if(!on||still||!last||last.tier!==2||last.calm)return
  const at=t-last.t;if(at<0||at>=2/60)return
  c.save();c.globalAlpha=at<1/60?.32:.14;c.fillStyle='#fffaf0';c.fillRect(-10,-10,W+20,H+20);c.restore()
 }
 return Object.freeze({get on(){return on},get vfx(){return vfx},hit,reset,shake,jolt,react,prepare,paint,draw,flash,tierOf,TIER,SHEET,REACT})
})()
