/* Stone tournament pit. The playable disk and moat stay open; the visible walls and
   terraces also receive post-ring-out articulated contacts. */
const SLunderground=(()=>{
 const TAU=Math.PI*2, V=(r,a,y)=>[Math.sin(a)*r,y,Math.cos(a)*r]
 const SIZE=1024, TILE=64
 // The physics profile is also the source of the rendered steps; no collider closes the moat.
 const STEPS=Object.freeze([9.62,10.32,11.62,12.94,15.78]),LEVELS=Object.freeze([.18,.58,1.10,1.63]);
 const APRON=-3.8,STONE=15.75,WALL_TOP=6.38,ARCH_CROWN=4.61,BAYS=72,TURN=TAU/BAYS,EPS=.00036;
 const portalBay=(n,i)=>(n===0||n===4)&&i>=2&&i<=6;
 const angleOf=(x,z)=>(Math.atan2(x,z)+TAU)%TAU;
 function inPortal(a,margin=0){
  for(const n of [0,4])if(a>(n*9+2)*TURN+margin&&a<(n*9+7)*TURN-margin)return true
  return false
 }
 // Broad phase uses six analytic surfaces, not meshes, rays or visual culling.
 // A contact is resolved against the first boundary crossed by the swept sphere.
 function contact(p,old,r){
  const ox=old.x,oy=old.y,oz=old.z,dx=p.x-ox,dy=p.y-oy,dz=p.z-oz;
  if(!Number.isFinite(dx+dy+dz+ox+oy+oz+r)||r<=0||
     Math.max(ox*ox+oz*oz,p.x*p.x+p.z*p.z)<(STEPS[0]-r-EPS)**2)return null;
  const R0=Math.hypot(ox,oz),R1=Math.hypot(p.x,p.z),a=dx*dx+dz*dz,b=ox*dx+oz*dz;
  let best=null;
  function next(t,nx,ny,nz,kind,surface){
   if(t<-.00001||t>1.00001||best&&t>=best.t)return
   best={t:Math.min(1,Math.max(0,t)),nx,ny,nz,kind,surface}
  }
  function radial(R,low,high,kind,mask){
   const edge=R-r;
   if(Math.max(R0,R1)<edge||Math.max(oy,p.y)<low-r||Math.min(oy,p.y)>high+r)return;
   let u;
   if(R0>=edge&&R0<=R+r+.045&&R1>=edge&&b>=-.00001)u=0;
   else{
    const c=ox*ox+oz*oz-edge*edge,disc=b*b-a*c;
    if(a<1e-12||disc<0)return;
    u=(-b+Math.sqrt(disc))/a;
   }
   if(u<-.00001||u>1.00001||best&&u>=best.t)return;
   const y=oy+dy*u;
   if(y<low-r||y>high+r)return;
   const x=ox+u*dx,z=oz+u*dz,Rh=Math.hypot(x,z);
   if(Rh<.0001||mask&&mask(angleOf(x,z),y,r))return;
   next(u,-x/Rh,0,-z/Rh,kind,edge);
  }
  function tread(lo,hi,height,kind){
   const top=height+r;
   if(dy>-.0000001||oy<top-.0008||p.y>top+.00001)return;
   const u=(top-oy)/dy,x=ox+u*dx,z=oz+u*dz,h=Math.hypot(x,z);
   if(h<lo-r||h>hi+r)return;
   next(u,0,1,0,kind,top);
  }
  for(let i=0;i<LEVELS.length;i++){
   radial(STEPS[i],i?LEVELS[i-1]:APRON,LEVELS[i],i?'riser':'apron');
   tread(STEPS[i],STEPS[i+1],LEVELS[i],'stand');
  }
  radial(STONE,1.62,WALL_TOP,'wall',(angle,y,r)=>y+r<ARCH_CROWN&&inPortal(angle,Math.asin(Math.min(.9,r/STONE))));
  if(!best)return null;
  const {t,nx,ny,nz,surface}=best;
  if(ny){
   const i=LEVELS.findIndex(h=>Math.abs(h+r-surface)<1e-7);
   if(i>=0&&(R1<STEPS[i]-r||R1>STEPS[i+1]+r)){p.x=ox+dx*t;p.z=oz+dz*t}
   p.y=surface;
  }else{
   // Keep the full tangential move if still in front of the same contact. No square-box corner normals.
   const angleRadius=Math.hypot(ox+dx*t,oz+dz*t);
   if(R1>surface||angleRadius>surface){p.x=-nx*(surface-EPS);p.z=-nz*(surface-EPS)}
  }
  return best
 }


 function disk(radius){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=SIZE
  const g=canvas.getContext('2d')
  g.translate(SIZE/2,SIZE/2);g.scale(TILE,TILE)
  const circle=(r)=>{g.beginPath();g.arc(0,0,r,0,TAU)}
  circle(radius);g.clip()
  const lamp=g.createRadialGradient(-.8,-1.35,.05,-.45,-.75,10.9)
  for(const [s,c] of [[0,'#555b5c'],[.48,'#3b474c'],[.78,'#303a42'],[1,'#242e38']])lamp.addColorStop(s,c)
  g.fillStyle=lamp;g.fillRect(-8,-8,16,16)
  let rng=178739, rnd=()=>((rng=Math.imul(rng,1664525)+1013904223>>>0)/4294967296)
  // Fairly quiet, large slabs make the far edge and the fighters move clearly.
  for(let x=-5;x<=5;x++)for(let z=-5;z<=5;z++){
   const u=x*1.56+(z%2)*.48-.47,v=z*1.39-.19,b=rnd()
   g.fillStyle=b>.5?'rgba(196,208,200,'+(.02+(b-.5)*.10)+')':'rgba(1,11,19,'+(.018+(.5-b)*.10)+')'
   g.fillRect(u,v,1.537,1.366)
   g.fillStyle='rgba(7,15,22,.30)';g.fillRect(u,v,1.56,.018);g.fillRect(u,v,.018,1.39)
   g.fillStyle='rgba(199,202,176,.10)';g.fillRect(u+.026,v+.032,1.50,.010)
  }
  for(let i=0;i<1850;i++){
   let x=rnd()*14-7,y=rnd()*14-7,sz=.008+rnd()*.027
   g.fillStyle=rnd()<.55?'#16232e3d':'#9a9b8136';g.fillRect(x,y,sz*(1+rnd()),sz)
  }
  function ring(r,w,c){circle(r);g.lineWidth=w;g.strokeStyle=c;g.stroke()}
  ring(radius-.055,.115,'#171d24');ring(radius-.173,.135,'#b29460')
  ring(radius-.305,.024,'#d4b884');ring(radius-.465,.021,'#232a32')
  for(let j=0;j<96;j++){
   g.save();g.rotate(j*TAU/96)
   g.fillStyle=j%8===0?'#d0b583':'#8f7753';g.fillRect(-.027,-radius+.55,.054,j%8===0?.177:.092)
   g.fillStyle='#574c39';g.fillRect(.053,-radius+.128,.02,.112)
   g.restore()
  }
  g.save();g.globalAlpha=.51
  ring(1.045,.037,'#a99a77');ring(1.13,.017,'#2a3338')
  g.fillStyle='#acab8c';g.fillRect(-.31,-.027,.62,.054);g.fillRect(-.027,-.31,.054,.62);g.restore()
  return canvas
 }
 function create(T,root,radius){
  const raw=new Map(),all=[],sectors=[]
  const tint=new T.Color()
  const material=new T.MeshLambertMaterial({color:0xffffff,vertexColors:true,flatShading:true,side:T.DoubleSide})
  const batch=()=>new Map()
  function tri(dst,col,a,b,c){
   if(!dst.has(col))dst.set(col,[])
   dst.get(col).push(...a,...b,...c)
  }
  function quad(dst,col,a,b,c,d){tri(dst,col,a,b,c);tri(dst,col,a,c,d)}
  const p=(a,r,y)=>V(r,a,y)
  const arc=(dst,col,r0,r1,a,b,y0,y1)=>quad(dst,col,p(a,r0,y0),p(b,r0,y0),p(b,r1,y1),p(a,r1,y1))
  const box=(dst,col,x,y,z,w,h,d,a=0,sideCol=null)=>{
   let s=Math.sin(a),c=Math.cos(a),corner=(u,v,q)=>[x+c*u+s*q,y+v,z-s*u+c*q]
   let A=corner(-w/2,0,-d/2),B=corner(w/2,0,-d/2),C=corner(w/2,0,d/2),D=corner(-w/2,0,d/2)
   let E=corner(-w/2,h,-d/2),F=corner(w/2,h,-d/2),G=corner(w/2,h,d/2),H=corner(-w/2,h,d/2)
   quad(dst,sideCol||col,A,B,F,E);quad(dst,col,B,C,G,F);quad(dst,col,C,D,H,G)
   quad(dst,col,D,A,E,H);quad(dst,col,E,F,G,H)
  }
  function mesh(dst,parent){
   const size=[...dst.values()].reduce((n,points)=>n+points.length,0)
   if(!size)return
   const vertices=new Float32Array(size),linear=new Float32Array(size),display=new Float32Array(size)
   const ids=new (size/3>65535?Uint32Array:Uint16Array)(size/3)
   let i=0
   for(const [color,points] of dst){
    vertices.set(points,i)
    const rgb=parseInt(color.slice(1),16),r=(rgb>>>16)/255,g=(rgb>>8&255)/255,b=(rgb&255)/255
    tint.set(color)
    for(const end=i+points.length;i<end;i+=3){
     ids[i/3]=i/3;linear[i]=tint.r;linear[i+1]=tint.g;linear[i+2]=tint.b
     display[i]=r;display[i+1]=g;display[i+2]=b
    }
   }
   const geo=new T.BufferGeometry(),tones=new T.BufferAttribute(linear,3)
   tones.displayRgb=display
   geo.setAttribute('position',new T.BufferAttribute(vertices,3));geo.setAttribute('color',tones);geo.setIndex(new T.BufferAttribute(ids,1));geo.computeVertexNormals()
   const part=new T.Mesh(geo,material);part.frustumCulled=false;part.userData.arenaVertexPalette=true;parent.add(part);all.push(part)
  }
  function round(parent,col,R,Y0,Y1,N=80,otherR=R){
   for(let i=0;i<N;i++)arc(parent,col,R,otherR,i*TAU/N,(i+1)*TAU/N,Y0,Y1)
  }
  // No mesh cap: the clipped floor texture and the guard/shadow overlays at y=0
  // remain exposed while this shell makes the drop genuinely deep.
  round(raw,'#343c44',radius,-.04,-.305,112)
  round(raw,'#565248',radius-.007,-.30,-.395,112)
  round(raw,'#242c34',radius-.019,-.39,-1.45,112)
  round(raw,'#191f28',radius-.019,-1.45,-2.55,112)
  round(raw,'#111720',radius-.019,-2.55,-4.00,112)
  round(raw,'#0d121a',radius-.019,-4,-8.2,80,radius-.42)
  for(let i=0;i<36;i++){
   let a=i*TAU/36,b=a+.012
   arc(raw,'#687079',radius+.0005,radius+.0005,a,b,-.085,-.23)
   if(i%3===0)arc(raw,'#2e3840',radius-.017,radius-.017,a,a+.05,-.4,-2.2)
  }
  // The dark below the arena is open; no floor, and no ropes or barriers.
  // Rails survive in the upper spectator walkway, ending at the tunnel mouths.
  for(let n=0;n<8;n++){
   const center=(n+.5)*TAU/8, offset=TAU/16, start=center-offset,end=center+offset
   const sector=new T.Group(),scenery=batch(),bodies=batch(),waveA=batch(),waveB=batch()
   const arched=(n===0||n===4),seed=n*131+19
   root.add(sector)
   for(let i=0;i<9;i++){
    const a=start+i*(end-start)/9,b=start+(i+1)*(end-start)/9
    const floorY=LEVELS,rr=STEPS
    for(let j=0;j<4;j++){
     arc(scenery,j%2?'#38444b':'#313c45',rr[j],rr[j+1],a,b,floorY[j],floorY[j])
     if(j>0)arc(scenery,'#232d36',rr[j],rr[j],a,b,floorY[j-1],floorY[j])
     if(j<3)arc(scenery,'#647075',rr[j]+.045,rr[j]+.112,a,b,floorY[j]+.01,floorY[j]+.01)
    }
    arc(scenery,'#25313b',STEPS[0],STEPS[0],a,b,APRON,LEVELS[0])
    arc(scenery,'#58646a',9.62,9.77,a,b,.183,.183)
    arc(scenery,'#3f504e',9.66,9.66,a,b,-.05,.15)
    const mouth=portalBay(n,i)
    if(!mouth){
     arc(scenery,'#2d3b41',STONE,STONE,a,b,1.62,3.04)
     arc(scenery,'#45605e',STONE,STONE,a,b,3.04,3.37)
     arc(scenery,i%2?'#61716d':'#596962',STONE,STONE,a,b,3.37,ARCH_CROWN)
    }
    arc(scenery,'#243139',STONE,STONE,a,b,ARCH_CROWN,WALL_TOP)
    arc(scenery,'#111a23',16.03,14.20,a,b,6.38,6.38)
    if(i%3!==0){
     arc(scenery,'#35454b',15.71,15.71,a,b,3.70,3.727)
     arc(scenery,'#35454b',15.71,15.71,a,b,4.12,4.145)
    }
   }
   let [x,,z]=p(start+.039,15.45,0)
   box(scenery,'#394b4f',x,1.63,z,.31,4.6,.41,start+.039,'#25363d')
   box(scenery,'#64726d',x,4.62,z,.43,.10,.53,start+.039)
   ;[x,,z]=p(center,13.88,0)
   box(scenery,'#222d35',x,4.98,z,1.74,.15,.27,center)
   box(scenery,n%2?'#c6cbb4':'#d1c19f',x,4.943,z,1.57,.037,.13,center)
   let [x2,,z2]=p(center,14.70,0)
   box(scenery,'#414c4e',x2,5.198,z2,2.16,.079,.099,center)
   if(arched){
    const cy=3.26,rl=15.53,cs=Math.cos(center),sn=Math.sin(center)
    const sv=(u,y,d)=>[sn*d+u*cs,y,cs*d-u*sn]
    const aw=2.67,ah=1.28,bottom=1.66,gap=.26
    for(let i=0;i<14;i++){
     let q=i*Math.PI/14,r=(i+1)*Math.PI/14
     let o=(f,out)=>sv((aw+out)*Math.cos(f),cy+(ah+out)*Math.sin(f),rl)
     quad(scenery,i%3?'#394b4c':'#586766',o(q,0),o(r,0),o(r,gap),o(q,gap))
     tri(scenery,'#111c26',sv(0,cy,rl+.09),o(r,.018),o(q,.018))
    }
    quad(scenery,'#111c26',sv(-aw,bottom,rl+.09),sv(aw,bottom,rl+.09),sv(aw,cy,rl+.09),sv(-aw,cy,rl+.09))
    for(const j of [-1,1]){
     const v=sv(j*(aw+gap/2),bottom,rl)
     box(scenery,'#394b4c',v[0],v[1],v[2],gap,1.62,.19,center)
     const p=sv(j*.69,1.683,14.93)
     box(scenery,'#758280',p[0],p[1],p[2],.090,.057,1.22,center)
    }
    for(let j=0;j<7;j++){
     const q=sv(0,1.643,14.35+j*.242)
     box(scenery,'#272b2e',q[0],q[1],q[2],2.09,.037,.094,center)
    }
    const q=sv(1.79,2.42,rl-.04)
    box(scenery,'#273038',q[0],q[1],q[2],.229,.51,.206,center)
    box(scenery,'#ba6c4f',q[0]-sn*.114,q[1]+.282,q[2]-cs*.114,.084,.088,.027,center)
   }
   const dye=['#25323d','#2c3944','#32424d','#3d4b50','#4d4e4a']
   for(let r=0;r<3;r++)for(let j=0;j<14;j++){
    if((j+r*3+n)%7===0||arched&&r===2&&j>4&&j<9)continue
    const a=start+((j+.52+(r%2)*.25)/14)*(end-start),rad=[10.14,11.29,12.72][r],ground=[.194,.594,1.114][r]
    const h=.49+((j*41+r*23+seed)%21)/100,w=.23+((j*17+r*27+seed)%9)/100
    const col=dye[(j*3+r*7+n)%dye.length],c=Math.cos(a),s=Math.sin(a)
    const q=(u,y)=>[s*rad+c*u,ground+y,c*rad-s*u]
    // Shoulder and head have one silhouette, not a row of speculative face textures.
    quad(bodies,col,q(-w*.54,0),q(w*.52,0),q(w*.47,h*.62),q(-w*.46,h*.65))
    const px=((j+r+n)%4-1.5)*.016
    for(let k=0;k<7;k++){
     const t=k*TAU/7,u=(k+1)*TAU/7
     tri(bodies,col,q(px,h*.82),q(px+Math.cos(t)*w*.27,h*.82+Math.sin(t)*h*.19),q(px+Math.cos(u)*w*.27,h*.82+Math.sin(u)*h*.19))
    }
    if((j*13+r*5+n)%6===1||r===0&&(j+n)%3===0){
     const jolt=(j+r+n)%2===0?waveA:waveB,sgn=(r+j)%2===0?1:-1
     quad(jolt,col,q(sgn*w*.33,h*.44),q(sgn*w*.50,h*.55),q(sgn*w*.86,h*.90),q(sgn*w*.69,h*.98))
     quad(jolt,col,q(sgn*w*.69,h*.98),q(sgn*w*.88,h*.92),q(sgn*w*1.03,h*1.12),q(sgn*w*.89,h*1.17))
     if(j%4===0)quad(jolt,col,q(-sgn*w*.31,h*.52),q(-sgn*w*.48,h*.57),q(-sgn*w*.88,h*1.01),q(-sgn*w*.67,h*1.04))
    }
   }
   mesh(scenery,sector);mesh(bodies,sector)
   const g1=new T.Group(),g2=new T.Group();sector.add(g1,g2);mesh(waveA,g1);mesh(waveB,g2)
   sectors.push([sector,center,g1,g2])
  }
  mesh(raw,root)
  const floor=disk(radius)
  // The floor is painted on the 2D stage with its contact shadows. This fully aligned
  // 3D disc writes only depth: the far wall below the floor must not cover that paint.
  const floorMask=new T.Mesh(new T.CircleGeometry(radius,128),new T.MeshBasicMaterial({colorWrite:false,depthWrite:true,side:T.DoubleSide}))
  floorMask.rotation.x=-Math.PI/2;floorMask.position.y=-.001;floorMask.renderOrder=-1000
  floorMask.frustumCulled=false;floorMask.userData.arenaDepthOnly=true;root.add(floorMask)
  return {floor,floorMask,update(angle,elev,clock,calm,energy=0){
   for(const [g,a,g1,g2] of sectors){
    // Camera-side cutaway reveals the moat instead of putting seats over the active fighters.
    g.visible=Math.cos(a+angle)<(elev>1.05?.65:.22)
    if(!g.visible)continue
    const u=calm?0:Math.max(0,.36+energy*.64)
    g1.position.y=u*.045*Math.sin(clock*3.2+a*4)
    g2.position.y=u*.052*Math.sin(clock*2.5-a*5+1.99)
   }
  },meshCount:all.length,triangles:all.reduce((n,o)=>n+o.geometry.index.count/3,0)}
 }
 // Match-time support matches the radius of the top floor; wall contacts above remain for finish ragdolls.
 const dropGravity=15.8,margin=.055,decisionDepth=1.19;
 function beginFall(actor,radius){
  if(actor.pitFall)return true;
  const R=Math.hypot(actor.x,actor.z);
  if(!Number.isFinite(R)||R<=radius+margin)return false;
  const nx=actor.x/R,nz=actor.z/R,radial=actor.vx*nx+actor.vz*nz;
  const tx=actor.vx-radial*nx,tz=actor.vz-radial*nz,drift=Math.max(.48,Math.min(5.1,radial));
  actor.pitFall={depth:0,time:0,nx,nz,vx:nx*drift+tx*.24,vz:nz*drift+tz*.24};
  actor.guard=false;actor.charge=actor.load=actor.wind=actor.dash=0;actor.attack=actor.rageSwing=false;
  return true;
 }
 function stepFall(actor,dt){
  const f=actor.pitFall;if(!f)return;
  const h=Math.max(0,Math.min(.050,dt));if(!h)return;
  f.time+=h;f.depth=Math.min(5.15,.5*dropGravity*f.time*f.time);
  if(f.depth<5.15){actor.x+=f.vx*h;actor.z+=f.vz*h;}
 }
 function dropPair(p,e,radius,dt){
  let entering=false;
  for(const a of [p,e]){
   if(!a.pitFall&&beginFall(a,radius))entering=true;
   stepFall(a,dt);
  }
  const active=!!(p.pitFall||e.pitFall),outP=(p.pitFall?.depth||0)>=decisionDepth,outE=(e.pitFall?.depth||0)>=decisionDepth;
  return {active,entering,outP,outE,pending:active&&!outP&&!outE};
 }
 return {create,contact,dropPair,stepFall}
})()
