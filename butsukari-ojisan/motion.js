// World-space articulated point-mass solver. Units match the floor grid.
const dynamics=(()=>{
 const V=THREE.Vector3,Q=THREE.Quaternion,M=THREE.Matrix4
 const down=new V(0,-1,0),up=new V(0,1,0),axes=['x','y','z']
 const at=(o,x=0,y=0,z=0)=>o.localToWorld(new V(x,y,z))
 function restsOnFloor(sim,p,r){return !sim.dropRadius||Math.hypot(p.x,p.z)<=sim.dropRadius&&p.y>=-r*.40}
 function launch(m,a,b,finish=false,solids=[],dropRadius=0,environment=null){
   m.body.updateMatrixWorld(true)
   const h=a.o.cm/170,pts=[at(m.root),at(m.chest,0,.74),at(m.head,0,.05)]
   for(let it of m.parts)pts.push(at(it.arm),at(it.lower),at(it.lower,0,-.48),at(it.leg),at(it.knee),at(it.ankle))
   let axis=new V(a.x-b.x,0,a.z-b.z).normalize(),side=new V(-axis.z,0,axis.x)
   let speed=Math.hypot(a.vx,a.vz),force=Math.min(14,Math.max(speed,a.knock||0)),lift=Math.min(5.7,.36*force+.12*speed)
   let sign=a.twist||.55
   let v=pts.map((p,i)=>{
    let y=p.y/h,arm=i==5||i==11,leg=i==8||i==14
    let vel=axis.clone().multiplyScalar((.26+.25*y)*force+.42)
    vel.addScaledVector(side,(i==5?1:i==11?-1:sign)*(.25+y*.32)+sign*y*.54)
    vel.y=lift+(arm?3.95:leg?-.88:0)+sign*(i>8?-.69:.69)
    if(arm){vel.addScaledVector(side,i==5?4.15:-3.95);vel.addScaledVector(axis,-3.2)}
    if(leg){vel.addScaledVector(side,i==8?1.6:-1.2);vel.addScaledVector(axis,i==8?1.12:-1.32)}
    if(i==2)vel.addScaledVector(axis,1.6)
    if(finish){
     vel.addScaledVector(axis,1.00+force*.095)
     vel.y+=arm?.24:.49
    }
    return vel
   })
   let radii=[.202,.203,.178,.142,.103,.086,.14,.129,.122,.142,.103,.086,.14,.129,.122]
   let inverse=[.09,.075,.19,.21,.41,.68,.14,.29,.42,.21,.41,.68,.14,.29,.42]
   let links=[]
   function link(i,j,lo=1,hi=lo,k=1){
     let l=pts[i].distanceTo(pts[j])
     links.push([i,j,l*lo,l*hi,k])
   }
   function range(i,j,lo,hi,k){links.push([i,j,lo*h,hi*h,k])}
   link(0,1);link(1,2);link(3,9);link(6,12)
   for(let i of [3,9]){
    link(i,0);link(i,1);link(i,2,.92,1.12,.65);link(i,i+1);link(i+1,i+2)
    link(i+3,0);link(i+3,1,.985,1.02);link(i+3,i+4);link(i+4,i+5)
    link(i,i+3,.96,1.05);link(i,i==3?12:6,.96,1.05)
    range(i,i+2,.34,.88,.58);range(i+3,i+5,.59,.995,.72)
    range(0,i+5,.55,1.11,.45);range(1,i+4,.81,1.32,.32)
    range(i+2,2,.32,1.34,.6);range(i+1,1,.35,.9,.62)
    range(i+2,0,.33,1.67,.7);range(i+1,0,.34,1.42,.45)
   }
   range(0,2,.99,1.12,.85);range(7,13,.26,.85,.52);range(8,14,.24,1.27,.45)
   range(5,11,.23,2.38,.35)
   return {pts,v,radii,inverse,links,sign,h,bounces:0,finish,solids,dropRadius,environment,wallCooldown:0,wallCue:null}
 }
 // Each point is small but may move across a thin seat in a single solve.
 // Sweep against an expanded box, then correct any initially overlapping pose.
 function fixtureContact(p,old,r,b){
  let enter=-Infinity,exit=Infinity,axis=null,face=0,embedded=true,finalInside=true
  for(const k of axes){
   const lo=b.min[k]-r,hi=b.max[k]+r,x=old[k],y=p[k],m=y-x
   if(Math.max(x,y)<lo||Math.min(x,y)>hi)return null
   if(x<lo||x>hi)embedded=false
   if(y<lo||y>hi)finalInside=false
   if(Math.abs(m)<1e-9)continue
   const t=m>0?(lo-x)/m:(hi-x)/m,u=m>0?(hi-x)/m:(lo-x)/m
   if(t>enter){enter=t;axis=k;face=m>0?-1:1}
   exit=Math.min(exit,u)
   if(enter>exit)return null
  }
  if(!embedded&&axis&&enter>=-1e-6&&enter<=1&&exit>=0){
   p[axis]=face<0?b.min[axis]-r-.00035:b.max[axis]+r+.00035
   return {axis,face}
  }
  if(!finalInside)return null
  let gap=Infinity
  for(const k of axes){
   const lo=b.min[k]-r,hi=b.max[k]+r
   // Ground can't be escaped by pushing a point under it.
   if((k!=='y'||lo>=r)&&p[k]-lo<gap){gap=p[k]-lo;axis=k;face=-1}
   if(hi-p[k]<gap){gap=hi-p[k];axis=k;face=1}
  }
  if(!axis)return null
  p[axis]=face<0?b.min[axis]-r-.00035:b.max[axis]+r+.00035
  return {axis,face}
 }
 function tick(sim,dt){
   if(!Number.isFinite(dt)||dt<=0)return
   let {pts,v,radii,inverse,links}=sim,delta=new V(),old=pts.map(p=>p.clone())
   const wall=sim.finish?new Int8Array(pts.length*2):null
   const propTop=new Float64Array(pts.length)
   let bodyWallKick=null,radialKick=null
   const pitWalls=sim.environment?new Array(pts.length):null
   if(wall)sim.wallCooldown=Math.max(0,sim.wallCooldown-dt)
   for(let i=0;i<pts.length;i++){
     v[i].y-=14.8*dt
     pts[i].addScaledVector(v[i],dt)
   }
   let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity
   for(let i=0;i<pts.length;i++){
    x0=Math.min(x0,old[i].x,pts[i].x);x1=Math.max(x1,old[i].x,pts[i].x)
    z0=Math.min(z0,old[i].z,pts[i].z);z1=Math.max(z1,old[i].z,pts[i].z)
   }
   const close=(sim.solids||[]).filter(b=>b.max.x>x0-1&&b.min.x<x1+1&&b.max.z>z0-1&&b.min.z<z1+1)
   for(let pass=0;pass<10;pass++){
    for(let [i,j,minL,maxL,k] of links){
     delta.subVectors(pts[j],pts[i])
     let l=Math.max(.00001,delta.length())
     if(l>=minL&&l<=maxL)continue
     delta.multiplyScalar((l-(l<minL?minL:maxL))*k/(l*(inverse[i]+inverse[j])))
     pts[i].addScaledVector(delta,inverse[i]);pts[j].addScaledVector(delta,-inverse[j])
    }
    for(let i=0;i<pts.length;i++){
      let p=pts[i],r=radii[i]
      if(restsOnFloor(sim,p,r))p.y=Math.max(p.y,r)
      for(const box of close){
       const hit=fixtureContact(p,old[i],r,box)
       if(!hit)continue
       const {axis,face}=hit
       if(axis==='y'){
        if(face>0)propTop[i]=p.y
       }else if(wall&&-face*v[i][axis]>1.65)wall[i*2+(axis==='x'?0:1)]=-face
      }
      if(pitWalls){
       const hit=sim.environment(p,old[i],r)
       if(hit?.ny>0)propTop[i]=p.y
       else if(hit){
        const incoming=-(v[i].x*hit.nx+v[i].z*hit.nz)
        if(incoming>1.65)pitWalls[i]={nx:hit.nx,nz:hit.nz,incoming}
       }
      }
      // A distant safety rail, not a substitute for nearby real geometry.
      if(!sim.dropRadius)for(const b of ['x','z']){
       const bound=13.83-r,s=Math.sign(p[b])
       if(Math.abs(p[b])>bound){
        p[b]=s*bound
        if(wall&&s*v[i][b]>1.65)wall[i*2+(b==='x'?0:1)]=s
       }
      }
    }
   }
   for(let i=0;i<pts.length;i++){
     let pre=v[i].y,px=v[i].x,pz=v[i].z
     v[i].subVectors(pts[i],old[i]).multiplyScalar(.998/dt)
     if(restsOnFloor(sim,pts[i],radii[i])&&pts[i].y<=radii[i]+.002||propTop[i]>0&&Math.abs(pts[i].y-propTop[i])<.005){
      let friction=Math.exp(-dt*(sim.finish?9.2:11))
      v[i].x*=friction;v[i].z*=friction
      if(pre< -1.2){v[i].y=-pre*(sim.finish?.27:.19);if(i<2&&pre< -2.7&&!sim.bounces++){sound(3)}}
      else v[i].y=Math.max(0,v[i].y)*.37
     }
     if(wall)for(const [column,axis,incoming] of [[0,'x',px],[1,'z',pz]]){
      const sign=wall[i*2+column]
      if(!sign)continue
      const energy=Math.abs(incoming)
      v[i][axis]=-sign*Math.min(8.8,energy*(i<3?.68:.54))
      if(energy>(i<3?2.8:5.10)&&pts[i].y>.34&&sim.wallCooldown<=0){
       const p=pts[i]
       sim.wallCooldown=.22
       bodyWallKick={axis,inward:-sign,kick:Math.min(5.8,energy*.46)}
       sim.wallCue={x:p.x,y:p.y,z:p.z,dx:axis==='x'?-sign:0,dz:axis==='z'?-sign:0,strength:energy}
      }
     }
     if(pitWalls?.[i]){
      const {nx,nz,incoming}=pitWalls[i],normal=nx*v[i].x+nz*v[i].z
      const rebound=Math.min(8.8,incoming*(i<3?.68:.54))-normal;
      v[i].x+=nx*rebound;v[i].z+=nz*rebound
      if(incoming>(i<3?2.8:5.10)&&pts[i].y>.34&&sim.wallCooldown<=0){
       const p=pts[i]
       sim.wallCooldown=.22
       radialKick={nx,nz,kick:Math.min(5.8,incoming*.46)}
       sim.wallCue={x:p.x,y:p.y,z:p.z,dx:nx,dz:nz,strength:incoming}
      }
     }
     v[i].clampLength(0,22)
   }
   if(radialKick){
    const {nx,nz,kick}=radialKick;
    for(const impulse of v){
     const speed=nx*impulse.x+nz*impulse.z
     if(speed<kick){impulse.x+=nx*(kick-speed)*.74;impulse.z+=nz*(kick-speed)*.74}
     impulse.clampLength(0,22)
    }
   }
   if(bodyWallKick){
    const {axis,inward,kick}=bodyWallKick
    for(const impulse of v){
     const speed=inward*impulse[axis]
     if(speed<kick)impulse[axis]+=inward*(kick-speed)*.74
     impulse.clampLength(0,22)
    }
   }
 }
 function snapshot(sim){return sim.pts.flatMap(p=>[p.x,p.y,p.z])}
 function apply(m,s){
   let pts=Array.from({length:15},(_,i)=>new V().fromArray(s,i*3))
   let y=pts[1].clone().sub(pts[0]).normalize(),x=pts[9].clone().sub(pts[3]).normalize(),z=new V().crossVectors(x,y).normalize()
   x.crossVectors(y,z).normalize()
   m.body.position.copy(pts[0]);m.body.rotation.set(0,0,0);m.body.scale.setScalar(m.o.cm/170)
   m.root.position.set(0,0,0);m.root.quaternion.setFromRotationMatrix(new M().makeBasis(x,y,z))
   m.chest.position.set(0,0,0);m.chest.rotation.set(0,0,0)
   m.head.position.set(0,1.025,.048) // New heads include the neck and collar transition.
   let inv=m.root.quaternion.clone().invert()
   function aim(node,i,j,base=down,extra=inv){
    let dir=pts[j].clone().sub(pts[i]).normalize().applyQuaternion(extra)
    node.quaternion.setFromUnitVectors(base,dir)
   }
   aim(m.head,1,2,up)
   for(let [k,it] of m.parts.entries()){
    let i=k?9:3
    aim(it.arm,i,i+1);aim(it.lower,i+1,i+2,down,it.arm.quaternion.clone().invert().multiply(inv))
    aim(it.leg,i+3,i+4);aim(it.knee,i+4,i+5,down,it.leg.quaternion.clone().invert().multiply(inv))
    it.ankle.rotation.set(.16,0,it.j*.16)
   }
 }
 return {launch,tick,snapshot,apply}
})()
