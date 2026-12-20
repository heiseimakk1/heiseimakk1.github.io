 




const OjiWalkers=(()=>{
 'use strict'
 const EDGE=9.4,MAX=2,TOUCH=.62,KEEP=1.02
 let upcoming
 function plan(){
  const roll=rnd()
  upcoming=roll<.30?'woman':roll<.55?'student':roll<.85?'child':roll<.925?'young-man-01':'young-man-02'
  ringScene.warmWalker(upcoming)
 }
 let list=[],on=false,next=0,clockT=0,seed=1
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function person(kind){
  const o=gen(pick([0,3,4,5]),pick([0,3]))
  o.name='通行人';o.age=20+Math.floor(rnd()*9);o.gray=0;o.wh=0;o.walker=kind.id
  const spec=ringScene.walkerSpec(kind.id)
  if(spec)Object.assign(o,spec.portraitBase,{cm:spec.heightCm,gl:0,walkColors:{hair:Math.floor(rnd()*3),outfit:Math.floor(rnd()*(spec.outfitPalette?.length||1))}})
  return o
 }
 function reset(enabled){
  list=[];on=!!enabled;clockT=0;seed=(Date.now()^0x9e3779b9)>>>0
  next=5+rnd()*5
  if(on)plan()
 }
 function spawn(){
  const kind={id:ringScene.walkerSpec(upcoming)?upcoming:'man20',speed:1.25},a=rnd()*Math.PI*2,b=a+Math.PI+(rnd()-.5)*1.5
  const x=Math.cos(a)*EDGE,z=Math.sin(a)*EDGE,ex=Math.cos(b)*EDGE,ez=Math.sin(b)*EDGE,n=Math.hypot(ex-x,ez-z)||1
  const o=person(kind),pose=fighter(o,z)
  pose.x=x;pose.z=z
  list.push({kind,o,pose,ahead:{x,z},hx:(ex-x)/n,hz:(ez-z)/n,speed:kind.speed*(.9+rnd()*.25),state:'walk',timer:0,side:1,left:0,born:clockT,
   hit:0,vx:0,vz:0,y:0,vy:0,fall:0,fly:false,dirX:0,dirZ:0})
  if(typeof shout==='function')shout('通行人が来た　ぶつかると判定負け',1.3)
 }
 const others=(w,people)=>[...people,...list.filter(v=>v!==w&&!v.hit).map(v=>v.pose)]
 
 function blocker(w,people){
  let found=null,best=9
  for(const p of others(w,people)){
   const rx=p.x-w.pose.x,rz=p.z-w.pose.z,front=rx*w.hx+rz*w.hz,side=-rx*w.hz+rz*w.hx
   if(front>.1&&front<2.4&&Math.abs(side)<1.05&&front<best){best=front;found={side}}
  }
  return found
 }
 
 function free(w,x,z,people){
  for(const p of people)if(Math.hypot(p.x-x,p.z-z)<KEEP&&Math.hypot(p.x-x,p.z-z)<Math.hypot(p.x-w.pose.x,p.z-w.pose.z))return false
  return true
 }
 function move(w,dx,dz,d,people){
  const x=w.pose.x+dx*d,z=w.pose.z+dz*d
  if(!free(w,x,z,people)){w.pose.vx=w.pose.vz=0;return false}
  w.pose.x=x;w.pose.z=z;w.pose.vx=dx*1.6;w.pose.vz=dz*1.6;w.pose.phase+=d*(4.2+Math.hypot(dx,dz)*2.2)
  return true
 }
 function step(d,P,E,live){
  if(!on||!(d>0))return null
  const people=[P,E]
  clockT+=d
  if(live&&list.filter(w=>!w.hit).length<MAX&&clockT>=next){spawn();next=clockT+9+rnd()*8;plan()}
  let foul=null
  for(const w of list){
   const a=w.pose
   if(w.hit){
    w.hit+=d
    if(w.fly){
     a.x+=w.vx*d;a.z+=w.vz*d;w.y+=w.vy*d;w.vy-=11*d
     if(w.y<=0){w.y=0;w.vy=0;w.vx*=Math.exp(-d*9);w.vz*=Math.exp(-d*9)}
    }else{a.x+=w.vx*d;a.z+=w.vz*d;w.vx*=Math.exp(-d*6);w.vz*=Math.exp(-d*6)}
    w.fall=Math.min(1,w.fall+d*(w.fly?2.6:3.4));a.vx=a.vz=0
    continue
   }
   const block=blocker(w,people)
   if(w.state==='walk'){
    if(block){w.state='wait';w.timer=.5+rnd()*.25;w.side=block.side>=0?-1:1;a.vx=a.vz=0}
    else move(w,w.hx*w.speed,w.hz*w.speed,d,people)
   }else if(w.state==='wait'){
    a.vx=a.vz=0
    if((w.timer-=d)<=0){w.state='round';w.left=1.35}
   }else{
    
    const px=-w.hz*w.side,pz=w.hx*w.side,v=w.speed*.9
    
    const went=move(w,px*v+w.hx*v*.3,pz*v+w.hz*v*.3,d,people)||move(w,px*v,pz*v,d,people)||move(w,px*v*.7-w.hx*v*.5,pz*v*.7-w.hz*v*.5,d,people)
    if(went)w.stuck=0
    else if((w.stuck=(w.stuck||0)+d)>2.5){
     
     w.stuck=0;w.side=-w.side
     if((w.flips=(w.flips||0)+1)>=2){w.hx=-w.hx;w.hz=-w.hz;w.flips=0;w.state='walk'}
    }
    if(!block)w.state='walk'
   }
   w.ahead.x=a.x+w.hx;w.ahead.z=a.z+w.hz
   if(live&&!foul)for(const f of people){
    if(f.down||Math.hypot(f.x-a.x,f.z-a.z)>=TOUCH)continue
    
    const fv=Math.hypot(f.vx,f.vz),rx=a.x-f.x,rz=a.z-f.z,rn=Math.hypot(rx,rz)||1
    w.hit=.0001;w.fly=fv>2.6;w.dirX=rx/rn;w.dirZ=rz/rn
    const push=w.fly?Math.min(4.2,2.4+fv*.3):1.1
    w.vx=w.dirX*push;w.vz=w.dirZ*push;w.vy=w.fly?4.2:0
    foul=f;break
   }
  }
  list=list.filter(w=>w.hit?w.hit<6:!(Math.hypot(w.pose.x,w.pose.z)>EDGE+.3&&w.pose.x*w.hx+w.pose.z*w.hz>0))
  return foul
 }
 
 function steer(a,span=.5){
  if(!on)return false
  let bent=false
  for(const w of list){
   if(w.hit)continue
   const rx=w.pose.x-a.x,rz=w.pose.z-a.z,v=Math.hypot(a.vx,a.vz)
   if(v<.01)continue
   const ux=a.vx/v,uz=a.vz/v,along=Math.max(0,Math.min(v*span+.5,rx*ux+rz*uz)),cx=rx-ux*along,cz=rz-uz*along,gap=Math.hypot(cx,cz)
   if(gap>=1.25||rx*ux+rz*uz<-.2)continue
   
   const s=(-rx*uz+rz*ux)>=0?-1:1,px=-uz*s,pz=ux*s,keep=Math.max(0,Math.min(1,(gap-.35)/.9))
   a.vx=(ux*keep+px*(1-keep*.5))*v*.92;a.vz=(uz*keep+pz*(1-keep*.5))*v*.92
   bent=true
  }
  return bent
 }
 return Object.freeze({reset,step,steer,list:()=>on?list:[],active:()=>on})
})()
