 



const OjiRoomDance=(()=>{
 'use strict'
 const CHECK=60,CHANCE=1/60,TURN=3.8,SPIN=3.4,FREEZE=2.9,GATHER=5.5
 const force=/[?&]dance=1\b/.test(globalThis.location?.search||'')
 let battle=null,watched=0,cool=force?3:30,forced=0
 
 const free=a=>(!a.roomHabit||a.roomHabit.kind!=='sleep'&&a.roomHabit.kind!=='dance'&&a.roomHabit.kind!=='wave')&&!a.held&&!a.bench&&!a.furnitureUse&&!a.roomLedge&&!a.roomEscape&&!a.roomFall&&
  !a.roomShoulder&&!a.launched&&!a.placing&&!a.roomSnack&&!(a.y>.5)&&a.action!=='air'
 const clampTo=(v,b)=>Math.max(-b,Math.min(b,v))
 function spotOK(x,z,bounds){return TankWorld.floorSafe(x,z,bounds)}
 
 function clear(x,z,r,bounds){
  if(!spotOK(x,z,bounds))return false
  for(let k=0;k<8;k++){const a=k*Math.PI/4;if(!spotOK(x+Math.cos(a)*r,z+Math.sin(a)*r,bounds))return false}
  return true
 }
 
 
 
 
 const BACK=11
 function plan(bounds,count,az=0){
  const small=bounds.x<90,spread=small?28:30,gap=small?52:56
  const vx=Math.sin(az),vz=Math.cos(az),ux=vz,uz=-vx,deg=Math.PI/180
  
  for(const room of small?[30,24,18]:[36,28,20])for(const [cx,cz] of [[0,6],[0,-12],[0,22],[-18,4],[18,4],[0,-28],[-30,-10],[30,-10],[-30,20],[30,20],[0,34]]){
   const A={x:cx-ux*spread,z:cz-uz*spread},B={x:cx+ux*spread,z:cz+uz*spread}
   if(!clear(A.x,A.z,room,bounds)||!clear(B.x,B.z,room,bounds))continue
   const ring=[]
   
   for(const th of [-90,-55,-125,-25,-155,0,180,25,155].map(a=>a*deg)){
    if(ring.length>=count)break
    for(const r of [1,1.12,1.24,.9]){
     const lu=Math.cos(th)*(spread+(small?30:52))*r,lv=Math.sin(th)*(small?40:64)*r
     const x=Math.round(clampTo(cx+ux*lu+vx*lv,bounds.x-12)),z=Math.round(clampTo(cz+uz*lu+vz*lv,bounds.z-12))
     if(spotOK(x,z,bounds)&&Math.hypot(x-A.x,z-A.z)>=gap&&Math.hypot(x-B.x,z-B.z)>=gap&&ring.every(q=>Math.hypot(q.x-x,q.z-z)>17)){ring.push({x,z});break}
    }
   }
   
   const back=(P,j)=>{const x=P.x+ux*BACK*j,z=P.z+uz*BACK*j;return spotOK(x,z,bounds)?{x,z}:{x:P.x,z:P.z}}
   A.back=back(A,-1);B.back=back(B,1)
   return {cx,cz,spread,ring,A,B}
  }
  return null
 }
 function begin(t,men,bounds){
  const pool=men.filter(free)
  if(pool.length<2)return false
  
  for(let i=pool.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]]}
  const [A,B]=pool,crowd=pool.slice(2,10),where=plan(bounds,crowd.length,typeof tankView!=='undefined'&&Number.isFinite(tankView.az)?tankView.az:0)
  if(!where)return false
  const seq=[[A,'danceToprock',TURN],[B,'danceToprock',TURN],[A,'danceFootwork',TURN],[B,'danceFootwork',TURN],
   [A,'danceWindmill',TURN],[B,'danceWindmill',TURN],[A,'danceHeadspin',SPIN],[A,'danceFreeze',FREEZE]]
  battle={at:t,ready:null,A,B,crowd:crowd.slice(0,where.ring.length),seq,where,end:null}
  const all=[A,B,...battle.crowd]
  all.forEach((a,i)=>{
   const spot=i===0?where.A:i===1?where.B:where.ring[i-2]
   if(a.roomHabit)TankWorld.stopHabit(a,t,0)
   a.roomHabit={kind:'dance',start:t,until:t+999,dir:a.dir,side:1,wall:null,started:t,hit:-1,stamp:-999}
   a.roomRestPose=null;a.state=2;a.wait=1;a.walk=0;a.chatUntil=0
   a.roomDance={role:i<2?'dancer':'crowd',tx:spot.x,tz:spot.z,arrived:false,p:0,seed:(a.o?.seed||i)%7}
  })
  if(typeof toast==='function')toast('ダンスバトルが始まった！')
  return true
 }
 function finish(t,why){
  if(!battle)return
  for(const a of [battle.A,battle.B,...battle.crowd]){
   a.roomDance=null
   if(a.roomHabit?.kind==='dance')TankWorld.stopHabit(a,t,why==='done'?9:4)
   a.action=''
  }
  battle=null;cool=force?12:90
 }
 
 function tick({t,dt,men,bounds,food,on}){
  if(battle){
   const all=[battle.A,battle.B,...battle.crowd]
   if(!on||food||all.some(a=>!men.includes(a)||a.roomHabit?.kind!=='dance'||!a.roomDance)){finish(t,'abort');return}
   const dancersIn=battle.A.roomDance.arrived&&battle.B.roomDance.arrived
   if(battle.ready===null&&dancersIn&&(all.every(a=>a.roomDance.arrived)||t-battle.at>GATHER+3))battle.ready=t
   if(battle.ready===null&&t-battle.at>GATHER+8){finish(t,'abort');return}
   if(battle.ready!==null){
    let left=t-battle.ready,turn=-1
    for(let i=0;i<battle.seq.length;i++){if(left<battle.seq[i][2]){turn=i;break}left-=battle.seq[i][2]}
    if(turn<0){finish(t,'done');return}
    battle.turn=turn;battle.left=left
   }
   return
  }
  if(!on||food||men.length<2){return}
  cool-=dt
  if(cool>0)return
  if(force&&forced<3){if(begin(t,men,bounds))forced++;else cool=1.5;return}
  watched+=dt
  if(watched<CHECK)return
  watched=0
  if(Math.random()<CHANCE&&!begin(t,men,bounds))cool=8
 }
 function face(a,x,z,dt,k=10){
  const v=Math.atan2(z-a.z,x-a.x)
  a.dir+=Math.atan2(Math.sin(v-a.dir),Math.cos(v-a.dir))*(1-Math.exp(-dt*k))
 }
 
 function step(a,s,t,dt){
  const d=a.roomDance
  if(!battle||!d)return 0
  if(!d.arrived){
   const dx=d.tx-a.x,dz=d.tz-a.z,dist=Math.hypot(dx,dz)
   
   if(dist>1.5&&!(dist<(d.role==='crowd'?6:3.5)&&t-battle.at>(d.role==='crowd'?2:4))){
    
    let vx=dx/dist,vz=dz/dist;const px=-vz,pz=vx
    for(const o of [battle.A,battle.B,...battle.crowd]){
     if(o===a||!o.roomDance)continue
     const R=!o.roomDance.arrived?20:o.roomDance.role==='crowd'?22:34
     if(Math.hypot(o.x-d.tx,o.z-d.tz)<R)continue
     const ox=a.x-o.x,oz=a.z-o.z,r=Math.hypot(ox,oz)
     if(r>=R||r<.01)continue
     const w=(R-r)/R,side=(ox*px+oz*pz)>=0?1:-1
     vx+=ox/r*w*.8+px*side*w*1.4;vz+=oz/r*w*.8+pz*side*w*1.4
    }
    const vl=Math.hypot(vx,vz)||1,walk=Math.min(dist,36*dt)
    a.x+=vx/vl*walk;a.z+=vz/vl*walk
    face(a,a.x+vx,a.z+vz,dt,11);a.walk=.75;a.action='';return -1
   }
   if(dist<=1.5){a.x=d.tx;a.z=d.tz}
   d.arrived=true
  }
  a.walk=0
  const w=battle.where,turn=battle.turn??-1,now=battle.seq[turn]
  if(d.role==='crowd'){
   const star=now?now[0]:null
   face(a,star?star.x:w.cx,star?star.z:w.cz,dt,6)
   
   a.action=turn===7?(battle.left<1.1?'danceWait':'danceCheerBig'):'danceCheer';d.p=t-battle.at
   return -1
  }
  const other=a===battle.A?battle.B:battle.A
  if(now&&now[0]===a){
   if(d.move!==now[1]){d.move=now[1];d.from=t;d.dir0=a.dir}
   d.p=t-d.from
   
   const mine=a===battle.A?w.A:w.B
   if(d.back>0&&mine.back){d.back=Math.max(0,d.back-dt*2.2);const q=d.back*d.back*(3-2*d.back);a.x=d.tx+(mine.back.x-d.tx)*q;a.z=d.tz+(mine.back.z-d.tz)*q}
   if(now[1]==='danceToprock'||now[1]==='danceFreeze')face(a,other.x,other.z,dt,8)
   a.action=now[1]
  }else{
   d.move=null;d.p=t-battle.at
   
   const spot=a===battle.A?w.A:w.B,floor=now&&now[0]===other&&now[1]!=='danceToprock'
   d.back=Math.max(0,Math.min(1,(d.back||0)+(floor?dt:-dt)*1.6))
   if(spot.back&&battle.ready!==null){const q=d.back*d.back*(3-2*d.back);a.x=d.tx+(spot.back.x-d.tx)*q;a.z=d.tz+(spot.back.z-d.tz)*q;a.walk=d.back>0&&d.back<1?.5:0}
   face(a,battle.ready===null?w.cx:other.x,battle.ready===null?w.cz:other.z,dt,8)
   a.action='danceWait'
  }
  return -1
 }
 return Object.freeze({tick,step,active:()=>!!battle,info:()=>battle&&{where:battle.where,spots:[battle.A,battle.B,...battle.crowd].map(a=>[Math.round(a.x),Math.round(a.z),a.roomDance?.arrived]),turn:battle.turn??-1,move:battle.seq[battle.turn]?.[1]||'gather',people:2+battle.crowd.length},start:(t,men,bounds)=>begin(t,men,bounds),stop:t=>finish(t,'abort'),forced:force})
})()
globalThis.OjiRoomDance=OjiRoomDance
