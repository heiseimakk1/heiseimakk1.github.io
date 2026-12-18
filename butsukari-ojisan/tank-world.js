// A dry collector's diorama. All opaque pieces share the actors' camera and depth buffer.
const TankWorld=(()=>{
 const T=THREE,pi=Math.PI
 const shade=(css,color=0xffffff)=>new T.MeshPhongMaterial({color,shininess:css, specular:0x191a16})
 const cast=(color)=>new T.MeshLambertMaterial({color})
 const seed=(n)=>()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
 const rand=seed(28416)
 const sphere=new T.SphereGeometry(1,11,7),block=new T.BoxGeometry(1,1,1),pipe=new T.CylinderGeometry(1,1,1,12)
 const panel=new T.PlaneGeometry(1,1)
 function applyUV(geo) {
  if(!geo.index)geo.setIndex(Array.from({length:geo.attributes.position.count},(_,i)=>i))
  return geo
 }
 function g(parent,x=0,y=0,z=0){let a=new T.Group();a.position.set(x,y,z);parent.add(a);return a}
 function mesh(parent,geo,mat,x,y,z,a=1,b=a,c=a){
  let m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(a,b,c);parent.add(m);return m
 }
 const box=(p,m,x,y,z,w,h,d)=>mesh(p,block,m,x,y,z,w,h,d)
 const orb=(p,m,x,y,z,w,h,d)=>mesh(p,sphere,m,x,y,z,w,h,d)
 const tube=(p,m,x,y,z,w,h,d=w)=>mesh(p,pipe,m,x,y,z,w,h,d)
 function beam(p,m,a,b,r){
  const m0=new T.Vector3(...a),m1=new T.Vector3(...b),v=m1.clone().sub(m0)
  let o=tube(p,m,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,v.length())
  o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o
 }
 function colorSeed(a){return Math.min(255,Math.max(0,Math.floor(a)))}
 function texture(w,h,fn){
  const img=document.createElement('canvas');img.width=w;img.height=h
  const ctx=img.getContext('2d');fn(ctx,w,h)
  const map=new T.CanvasTexture(img);map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4;map.pixels=ctx.getImageData(0,0,w,h).data
  return map
 }
 function oak(){
  const noise=seed(62431)
  return texture(384,160,(c,w,h)=>{
   const d=c.createImageData(w,h),a=d.data
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const q=4*(x+w*y),u=x/w,v=y/h
    const knotD=Math.hypot((u-.64)*.07,(v-.39)*1.67)
    let fiber=2.4*Math.sin(5*x/w+y*.35+2*Math.sin(.009*x+1.4*Math.cos(y*.13)))
    fiber+=1.24*Math.sin(.041*x+.91*y)+6*Math.sin(12*y/h+.43*Math.sin(u*2.1))
    fiber+=Math.sin(knotD*160)*12*Math.exp(-knotD*12)*(Math.sin((u-.64)*4)**2)
    const dark=Math.sin(y*.75+u*2)>.80?-3:0,n=(noise()-.5)*4
    a[q]=colorSeed(100+fiber*2+dark+n);a[q+1]=colorSeed(72+fiber*1.79+dark+n);a[q+2]=colorSeed(54+fiber*1.29+dark+n);a[q+3]=255
   } c.putImageData(d,0,0)
  })
 }
 function stone(){
  const noise=seed(9441)
  return texture(576,642,(c,w,h)=>{
   const d=c.createImageData(w,h),a=d.data
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=x/w,v=y/h,q=4*(x+w*y),cx=(x+36*(Math.floor(y/80)%2))%72,cy=y%80
    const seam=cx<1.8||cy<1.7,edge=Math.min(u,1-u,v,1-v),dark=14*Math.max(0,1-edge*13)
    const f=5*Math.sin(Math.floor((x+36*(Math.floor(y/80)%2))/72)*7.4+Math.floor(y/80)*8.7)+4.2*Math.sin(x*.013+Math.cos(y*.015)*3)
    const sun=Math.max(0,1-Math.abs(.72-(u+v*.57)))*20
    const fine=(noise()-.5)*10+(noise()<.023?-10:0)
    a[q]=colorSeed(162+dark*-1+f+sun+fine-(seam?49:0))
    a[q+1]=colorSeed(153-dark+f+sun*.87+fine-(seam?45:0))
    a[q+2]=colorSeed(137-dark+f+sun*.63+fine-(seam?40:0));a[q+3]=255
   }
   c.putImageData(d,0,0)
   for(let i=0;i<3840;i++){
    const x=noise()*w,y=noise()*h,r=.2+noise()**2*2
    c.fillStyle=noise()<.6?'#4c54421a':'#ffe8c33d'
    c.fillRect(x,y,r*(.5+noise()),r*.68)
   }
   let gr=c.createRadialGradient(w*.353,h*.38,37,w*.353,h*.38,w*.74)
   gr.addColorStop(0,'#fff9dc18');gr.addColorStop(.5,'#a3a07f00');gr.addColorStop(1,'#503e2b36')
   c.fillStyle=gr;c.fillRect(0,0,w,h)
  })
 }
 function paper(withTint){
  const noise=seed(77)
  return texture(224,224,(c,w,h)=>{
   c.fillStyle=withTint?'#855c35':'#e8d7ae';c.fillRect(0,0,w,h)
   for(let i=0;i<4200;i++){
    c.fillStyle=withTint?(i%4?'#cb8c4950':'#44291c83'):(i%3?'#fff4d462':'#ccb18a80')
    c.beginPath();c.ellipse(noise()*w,noise()*h, .24+noise()*2.9,.24+noise()*1.8,noise()*pi,0,2*pi);c.fill()
   }
  })
 }
 function shadowMap(){return texture(64,64,(c,w,h)=>{
  let a=c.createRadialGradient(32,32,2,32,32,31)
  a.addColorStop(0,'rgba(44,37,23,.74)');a.addColorStop(.32,'rgba(53,44,27,.44)');a.addColorStop(1,'rgba(55,45,24,0)')
  c.fillStyle=a;c.fillRect(0,0,w,h)
 })}
 function indexed(part,n=6,dist=.16){
  let k=new T.BoxGeometry(2,2,2,n,n,n),p=k.attributes.position
  for(let i=0;i<p.count;i++){
   let x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.min(1-dist,Math.max(-1+dist,x)),b=Math.min(1-dist,Math.max(-1+dist,y)),c=Math.min(1-dist,Math.max(-1+dist,z))
   let dx=x-a,dy=y-b,dz=z-c,len=Math.hypot(dx,dy,dz)||1
   p.setXYZ(i,a+dx*dist/len,b+dy*dist/len,c+dz*dist/len)
  }
  k.computeVertexNormals();return k
 }
 const rounded=indexed(null,6,.21),miniRound=indexed(null,3,.24)
 function merge(parent,geo,mat,poses){
  const p=[],n=[],u=[],i=[],v=new T.Vector3(),e=new T.Euler(),q=new T.Quaternion(),m=new T.Matrix4(),matrix=new T.Matrix3(),offset=new T.Vector3(),sk=new T.Vector3()
  const a=geo.attributes.position,b=geo.attributes.normal,c=geo.attributes.uv
  for(let [px,py,pz,sx,sy,sz,rx=0,ry=0,rz=0] of poses){
   const shift=p.length/3
   e.set(rx,ry,rz);q.setFromEuler(e);offset.set(px,py,pz);sk.set(sx,sy,sz)
   m.compose(offset,q,sk);matrix.getNormalMatrix(m)
   for(let j=0;j<a.count;j++){
    v.fromBufferAttribute(a,j).applyMatrix4(m);p.push(v.x,v.y,v.z)
    v.fromBufferAttribute(b,j).applyNormalMatrix(matrix);n.push(v.x,v.y,v.z)
    if(c)u.push(c.getX(j),c.getY(j));else u.push(0,0)
   }
   const x=geo.index?.array
   if(x)for(let j=0;j<x.length;j++)i.push(shift+x[j]);else for(let j=0;j<a.count;j++)i.push(shift+j)
  }
  const out=new T.BufferGeometry()
  out.setAttribute('position',new T.Float32BufferAttribute(p,3));out.setAttribute('normal',new T.Float32BufferAttribute(n,3));out.setAttribute('uv',new T.Float32BufferAttribute(u,2));out.setIndex(i);out.computeBoundingSphere()
  return mesh(parent,out,mat,0,0,0)
 }
 function pottery(pts,n=36){return new T.LatheGeometry(pts.map(([r,y])=>new T.Vector2(r,y)),n)}
 function platter(root,ceramic,r=1.8){
  const out=pottery([[0,.025],[r*.86,.025],[r*.95,.04],[r,.102],[r*.989,.135],[r*.956,.142],[r*.91,.081],[r*.82,.070],[0,.070]])
  return mesh(root,out,ceramic,0,0,0)
 }
 // Paint, pickup and seating all use these same two inward-facing benches.
 // v90: the built-in furniture stands on the room editor's grid (0.52 steps) at right angles,
 // inside the editor's bounds, so nothing shows a layout that normal play could not make.
 const GRID=.52,stockGrid={large:{bench:[8,8],pot:[8,-8],planter:[5,-9]},medium:{bench:[6,5],pot:[5,-6],planter:[2,-6]},small:{bench:[4,3],pot:[4,-3],planter:[2,-5]}}
 const benchesOf=id=>[-1,1].map(side=>({x:side*stockGrid[id].bench[0]*GRID,z:stockGrid[id].bench[1]*GRID,yaw:-side*pi/2,seatTop:.465}))
 const benches=benchesOf('large')
 const benchLayouts=[benches,benches]
 const scaledLayout=(set,id)=>benchesOf(id)
 const dims=OjiRoomSize.choices
 const seatLayout=(set,s)=>scaledLayout(set,s).flatMap(b=>[-.54,.54].map(u=>Object.freeze({
  x:32*(b.x+u*Math.cos(b.yaw)+.048*Math.sin(b.yaw)),
  z:32*(b.z-u*Math.sin(b.yaw)+.048*Math.cos(b.yaw)),dir:pi/2-b.yaw,top:b.seatTop
 })))
 const bySize=(factory)=>Object.fromEntries(dims.map(a=>[a.id,benchLayouts.map(set=>factory(set,a.id))]))
 const seats=bySize(seatLayout)
 const starterDecor=Object.freeze([
  // v90: grid cells the room editor itself accepts for all three together
  // (checked with OjiShopStore.fits, including the walkable path across the room).
  {id:'prop.pipe-chair',x:-2*.52,z:-3*.52,yaw:0,hx:.37,hz:.435,h:.62},
  {id:'prop.plant',x:2*.52,z:-3*.52,yaw:0,r:.36,h:.56},
  {id:'cactus',x:3*.52,z:0,yaw:0,r:.258,h:.39}
 ].map(Object.freeze))
 const starterSeats=Object.freeze([Object.freeze({
  x:32*(starterDecor[0].x+.045*Math.sin(starterDecor[0].yaw)),
  z:32*(starterDecor[0].z+.045*Math.cos(starterDecor[0].yaw)),
  dir:pi/2-starterDecor[0].yaw,top:.642
 })])
 const starterSolids=Object.freeze(starterDecor.map(({id,x,z,yaw,hx,hz,h,r})=>Object.freeze({
  kind:id==='cactus'?'サボテン':id==='prop.plant'?'植木鉢':'椅子',x:x*32,z:z*32,top:h*32,
  ...(r?{r:r*32}:{hx:hx*32,hz:hz*32,c:Math.cos(yaw),s:Math.sin(yaw),lo:0})
 })))
 function placeStarterDecor(parent){
  for(const {id,x,z,yaw} of starterDecor){
   const spot=g(parent,x,.053,z);spot.rotation.y=yaw;spot.name=id
   if(id!=='cactus'){spot.add(OjiRoomArt.furnitureModel(T,id));continue}
   const clay=shade(20,0xb56e4f),edge=shade(26,0xda9873),soil=cast(0x46372e)
   const stem=shade(25,0x407357),tip=shade(24,0x598661),rib=cast(0x72a46b)
   mesh(spot,pottery([[0,0],[.173,0],[.229,.04],[.251,.302],[.257,.341],[.241,.362],[.204,.358],[.191,.312],[0,.307]],12),clay,0,0,0)
   mesh(spot,pottery([[.255,.319],[.258,.341],[.245,.355],[.220,.351]],12),edge,0,0,0)
   orb(spot,soil,0,.321,0,.222,.026,.222)
   orb(spot,stem,0,.636,0,.127,.332,.127)
   for(const [x,y,rz] of [[-.133,.633,-.62],[.137,.706,.54]]){
    const leaf=orb(spot,tip,x,y,0,.075,.168,.081);leaf.rotation.z=rz
   }
   for(let i=0;i<5;i++){
    const a=i*pi*.4,x=Math.cos(a),z=Math.sin(a)
    beam(spot,rib,[.10*x,.47,.10*z],[.125*x,.71,.125*z],.009)
    beam(spot,rib,[.125*x,.71,.125*z],[.092*x,.871,.092*z],.007)
   }
  }
 }
 const caseSeats=(straight=false,size)=>{const a=OjiRoomSize.get(size);return a.compact?starterSeats:seats[a.id][Number(straight===true)]}
 // Derive display only; don't migrate, rewrite, or rename any saved layout.
 function aligned(room,index=0){
  return !OjiRoomSize.get(room).compact&&index===0&&(room==null||room.stock===true&&room.name==='第1展示室'&&
   room.floor==='floor.old-stone'&&Array.isArray(room.props)&&room.props.length===0&&room.people===null)
 }
 const potsOf=id=>[-1,1].map(side=>({side,x:side*stockGrid[id].pot[0]*GRID,z:stockGrid[id].pot[1]*GRID,r:.56,top:.703}))
 const plantersOf=id=>[-1,1].map(side=>({x:side*stockGrid[id].planter[0]*GRID,z:stockGrid[id].planter[1]*GRID,hx:.72,hz:.37,top:.262}))
 const pots=potsOf('large'),planterBoxes=plantersOf('large')
 const stockSpot=(kind,i,id)=>(kind==='bench'?benchesOf(id):kind==='pot'?potsOf(id):plantersOf(id))[i]
 const roomSolids=bySize((set,s)=>[
  ...potsOf(s).map(p=>({kind:'植木鉢',x:p.x*32,z:p.z*32,r:p.r*32,top:p.top*32})),
  ...plantersOf(s).map(p=>({kind:'花のプランター',x:p.x*32,z:p.z*32,hx:p.hx*32,hz:p.hz*32,lo:0,top:p.top*32,c:1,s:0})),
  ...scaledLayout(set,s).flatMap(b=>{
   const c=Math.cos(b.yaw),s=Math.sin(b.yaw),x=b.x*32,z=b.z*32
   return [
    {kind:'ベンチの座面',x,z,c,s,hx:36.8,hz:9.3,lo:0,top:15},
    {kind:'ベンチの背もたれ',x:x-s*8.416,z:z-c*8.416,c,s,hx:36.8,hz:2.65,lo:15,top:29.1}
   ]
  })
 ])
 function garden(caseRoot,wood,black,beige){
  // Two benches in the same scale as the people (1.0 scene-unit ~= 43 cm).
  const chairNodes=[]
  for(const [n,spot] of benches.entries()){
   const bench=g(caseRoot,spot.x,0,spot.z)
   bench.rotation.y=spot.yaw;chairNodes.push(bench);bench.userData.stock=['bench',n]
   for(let i of [-1,1]){
    box(bench,black,i*.85,.26,0,.10,.52,.45)
    box(bench,black,i*.85,.02,0,.17,.08,.58)
    box(bench,black,i*.85,.52,-.228,.10,1.05,.088).rotation.x=-.07
   }
   for(let n=0;n<4;n++)mesh(bench,miniRound,wood,0,.43,(n-1.5)*.127,1.15,.035,.055)
   for(let n=0;n<3;n++)mesh(bench,miniRound,wood,0,.641+n*.111,-.263,1.15,.042,.032)
  }
  const clay=shade(13,0x936a4f),glaze=shade(42,0xb29475),dark=cast(0x484233),twig=cast(0x655741)
  const leafGeom=new T.SphereGeometry(1,7,4),leaves=[cast(0x344639),cast(0x586849),cast(0x6c7a52),cast(0x83915e)]
  for(const {side:j,x,z} of pots){
   const planter=g(caseRoot,x,0,z),random=seed(415+j*135);planter.userData.stock=['pot',j<0?0:1]
   mesh(planter,pottery([[0,0],[.37,0],[.43,.034],[.43,.085],[.55,.60],[.56,.682],[.535,.703],[.464,.679],[.459,.623],[.427,.492],[0,.49]],24),j===1?clay:glaze,0,0,0)
   orb(planter,dark,0,.631,0,.461,.037,.461)
   for(let b=0;b<7;b++){
    const a=b*2.399,h=.92+random()*.72,r=.17+random()*.38,X=Math.cos(a)*r,Z=Math.sin(a)*r
    beam(planter,twig,[0,.52,0],[X,h,Z],.017)
    for(let k=0;k<4;k++){
     let y=h*(.87+k*.115),rad=.1+.07*k,poses=[]
     for(let n=0;n<6;n++){
      let a1=2*pi*n/6+k*pi/3
      poses.push([X+Math.cos(a1)*rad,y+random()*.063,Z+Math.sin(a1)*rad,.126+.061*random(),.021+.013*random(),.07+.058*random(),.28*Math.sin(a1),-a1,-.44+.31*random()])
     }
     // Each group of thin solid leaves has one geometry. Branches are occluders, not painted cutouts.
     if(k===0)planter.userData.leaves=planter.userData.leaves||[[],[],[],[]]
     planter.userData.leaves[(b+k)%4].push(...poses)
    }
   }
   for(let i=0;i<4;i++)merge(planter,leafGeom,leaves[i],planter.userData.leaves[i])
  }
  // 花のプランター between the pots: the same model the room editor places, so it reads as flowers.
  for(const [n,{x,z}] of planterBoxes.entries()){
   const base=g(caseRoot,x,0,z);base.name='prop.flower-planter';base.userData.stock=['planter',n]
   base.add(OjiRoomArt.furnitureModel(T,'prop.flower-planter'))
  }
  return chairNodes
 }
 function rice(root,ceramic){
  const indigo=shade(47,0x394d53);platter(root,indigo,1.79)
  const hull=new T.Shape()
  hull.moveTo(-.89,.11);hull.quadraticCurveTo(-.99,.16,-.9,.36);hull.lineTo(-.30,1.38)
  hull.quadraticCurveTo(0,1.82,.32,1.39);hull.lineTo(.92,.33);hull.quadraticCurveTo(.99,.13,.76,.102);hull.closePath()
  let body=applyUV(new T.ExtrudeGeometry(hull,{steps:1,depth:.7,bevelEnabled:true,bevelThickness:.135,bevelSize:.142,bevelSegments:3,curveSegments:7}))
  body.translate(0,.136,-.35)
  const riceBulk=shade(11,0xffffff);riceBulk.map=paper(false);mesh(root,body,riceBulk,0,0,0)
  const noise=seed(19),grain=new T.SphereGeometry(1,6,3),cloud=[[],[],[]]
  for(let i=0;i<313;i++){
   const h=.24+1.31*noise(),w=.99-h*.51,x=(noise()*2-1)*w,y=h+.095,r=noise()
   if(y<.79&&Math.abs(x)<.38)continue
   let sign=i%2?1:-1,z=sign*(.435+Math.sin(y*2.8)*.031+.024*noise())
   cloud[i%3].push([x,y,z,.024+.014*r,.053+.012*r,.019+.011*r,noise()*.54,noise()*.25,(noise()-.5)*2.2])
   if(i%5===0)cloud[i%3].push([Math.sign(x)*(w+.008),y,sign*.29,.017+.01*r,.054,.024,0,0,x>.0?.50:-.50])
  }
  const grains=[0xfef1d4,0xe3d2a9,0xfff8de].map(col=>shade(13,col))
  cloud.forEach((positions,i)=>merge(root,grain,grains[i],positions))
  const nori=shade(36,0x213328),dry=shade(13,0x435343)
  mesh(root,rounded,nori,0,.463,0,.383,.313,.505)
  for(let j=0;j<39;j++){
   let x=(noise()-.5)*.62,y=.19+noise()*.56,z=(j%2?1:-1)*.504
   box(root,dry,x,y,z,.013+.067*noise(),.005+.023*noise(),.006).rotation.z=.34*(noise()-.5)
  }
 }
 function skewer(root,ceramic){
  platter(root,ceramic,1.92)
  const bamboo=shade(22,0xc38e55),fiber=shade(14,0x987043),gl=shade(57,0xffffff);gl.map=paper(true)
  const crisp1=shade(38,0x9b4a2d),crisp2=shade(33,0x542616),juice=shade(55,0xda9253)
  const spring=shade(31,0x739451),cut=shade(21,0xe2d495),noise=seed(2226)
  beam(root,bamboo,[-2.13,.31,.12],[2.15,.53,-.18],.046)
  beam(root,fiber,[1.79,.49,-.153],[2.18,.53,-.179],.023)
  const centers=[-1.35,-.68,0,.64,1.25]
  for(let i=0;i<5;i++){
   const x=centers[i],y=.369+i*.026,z=.115-i*.065
   const meat=gl.clone();meat.color.set([0xffecdb,0xeab89a,0xffdab8,0xdcb090,0xffcdaf][i])
   const a=[.245,.235,.273,.241,.231][i],h=[.262,.187,.291,.223,.294][i],w=[.33,.37,.35,.301,.36][i]
   const b=mesh(root,rounded,meat,x,y,z,a,h,w)
   b.rotation.set(.11+noise()*.25,(noise()-.5)*.31,(noise()-.5)*.34)
   orb(root,juice,x-.067,y+h*.85,z+.084,.126,.053,.124)
   for(let k=0;k<10;k++){
    const dx=(noise()-.5)*a*1.42,dz=(noise()-.5)*w*1.52
    orb(root,k%4===0?crisp2:crisp1,x+dx,y+h+-.027*noise(),z+dz,.017+noise()*.048,.011+noise()*.012,.024+noise()*.038)
   }
   if(i===0||i===2){
    const a=mesh(root,pipe,spring,x+.339,y+.013,z-.038,.249,.112,.237);a.rotation.z=pi/2
    mesh(root,pipe,cut,x+.394,y+.015,z-.044,.222,.020,.216).rotation.z=pi/2
   }
  }
 }
 function noodles(root,ceramic){
  platter(root,ceramic,1.90)
  const cobalt=shade(82,0x394653),lid=shade(52,0xeadcc5),stock=shade(128,0xb87840),oil=shade(98,0xe2a366)
  mesh(root,pottery([[0,.097],[.788,.097],[.81,.148],[.865,.224],[1.045,.356],[1.202,.61],[1.356,.79],[1.389,.828],[1.389,.867],[1.366,.884],[1.295,.872],[1.245,.71],[1.116,.48],[.823,.29],[0,.29]],48),cobalt,0,0,0)
  mesh(root,pottery([[1.330,.866],[1.371,.872],[1.374,.857],[1.337,.851],[1.206,.71],[1.157,.695]],48),lid,0,0,0)
  tube(root,stock,0,.739,0,1.281,.028)
  const random=seed(94)
  // Independent noodle loops rise out of the broth, instead of being a flat image.
  const nmat=shade(27,0xe0bd77),dmat=shade(23,0xbb915a)
  const waves=[]
  for(let j=0;j<26;j++){
   let pts=[],a=.69*random()+j*.98,rad=.37+random()*.52,ox=Math.cos(a)*.16,oz=Math.sin(a)*.19
   for(let k=0;k<44;k++){
    let u=k/43,a1=a+u*pi*2.94,r=rad*(.85+.15*Math.cos(u*16+a))
    pts.push(new T.Vector3(ox+Math.cos(a1)*r,.754+.062*Math.max(0,Math.sin(u*15+j)),oz+Math.sin(a1)*r))
   }
   const curve=new T.CatmullRomCurve3(pts),geo=new T.TubeGeometry(curve,33,.013+j%3*.003,4,false)
   waves.push({geo,mat:j%6===0?dmat:nmat})
  }
  for(let v of waves)mesh(root,v.geo,v.mat,0,0,0)
  const pork=shade(38,0xb8795a),fat=shade(27,0xe7b396),edge=shade(38,0x81513d)
  for(let j=0;j<3;j++){
   const a=g(root,-.65+.18*j,.823,.27+j*.16);a.rotation.x=-.17;a.rotation.z=.23
   tube(a,edge,0,0,0,.338,.11,.293);tube(a,pork,0,.068,0,.314,.066,.273)
   for(let k=0;k<10;k++){
    let a1=k/10*pi*2,r=.118+.096*k/10
    orb(a,fat,r*Math.cos(a1),.102,r*Math.sin(a1),.046+.023*random(),.006,.049).rotation.y=-a1
   }
  }
  const white=shade(35,0xefe0c3),eggGold=shade(24,0xd9902e),rawYolk=shade(18,0xf6ac45),sea=shade(17,0x283f35),green=shade(39,0x67a162),pale=shade(18,0xb8ce99)
  for(let j=0;j<2;j++){
   let a=g(root,.48+.36*j,.81,-.25-.27*j);a.rotation.x=.25;a.rotation.y=.31-.57*j
   orb(a,white,0,0,0,.244,.104,.376);orb(a,eggGold,.008,.099,.07,.131,.021,.161)
   orb(a,rawYolk,-.017,.122,.062,.081,.015,.114)
  }
  const s=mesh(root,rounded,sea,-.08,1.014,-1.10,.34,.36,.025);s.rotation.x=-.31;s.rotation.y=.27
  for(let j=0;j<44;j++){
   let a=random()*pi*2,r=Math.sqrt(random())*.55,x=.03+Math.cos(a)*r,z=-.07+Math.sin(a)*r
   let greenie=mesh(root,new T.TorusGeometry(.028+random()*.025,.009,4,9),j%3?green:pale,x,.822+random()*.039,z)
   greenie.rotation.x=-pi/2+random()*.41
  }
  for(let i=0;i<22;i++){
   let a=random()*pi*2,r=.93+random()*.24
   orb(root,oil,Math.cos(a)*r,.754,Math.sin(a)*r,.016+random()*.029,.003,.018+random()*.029)
  }
  const chop=shade(46,0xa67155)
  beam(root,chop,[1.31,.189,.92],[1.98,.221,-1.57],.027)
  beam(root,chop,[1.48,.189,.97],[2.17,.221,-1.49],.027)
 }
 // Gameplay units are 32 per scene unit. Strike only where a descending
 // serving sweeps through the head-height plane of a visitor actually under it.
 const snackRadii=[[46,43],[43,42],[48,46]]
 const limit=(x,lo,hi)=>Math.max(lo,Math.min(hi,x)),tau=2*Math.PI
 const ease=x=>x*x*(3-2*x)
 function shapeLocal(b,x,z){
  const dx=x-b.x,dz=z-b.z
  return b.r?[dx,dz]:[dx*b.c-dz*b.s,dx*b.s+dz*b.c]
 }
 function propsAt(b,y,r,x,z){
  // Footprint uses shoes/legs, not a full-height invisible cylinder.
  if(y>=b.top-.12||y+13<=((b.lo||0)-.13))return false
  const [u,v]=shapeLocal(b,x,z)
  if(b.r)return u*u+v*v<(b.r+r)*(b.r+r)
  // Radius rounds the corners of a box rather than sealing diagonal gaps.
  const a=Math.max(0,Math.abs(u)-b.hx),d=Math.max(0,Math.abs(v)-b.hz)
  return a*a+d*d<r*r
 }
 let customSolids=null,stockSolids=roomSolids.large[0]
 function setSolids(xs,straight=false,size){const a=OjiRoomSize.get(size);customSolids=xs;stockSolids=a.compact?starterSolids:roomSolids[a.id][Number(straight===true)]}
 const escapeDeckY=-.565,escapeShelf=.94,escapeReach=.57
 function escapeSpot(size,wall,x,z,slide=0){
  const {nx,nz}=wall;if(Math.abs(nx)+Math.abs(nz)!==1)return null
  // Stay on the brass shelf, clear of both the tank's pane and the shelf edge.
  const pad=32*escapeReach,w=size.paneX*32,d=size.paneZ*32
  const sx=nx?nx*(w+pad):limit(x+slide,-w+19,w-19)
  const sz=nz?nz*(d+pad):limit(z+slide,-d+19,d-19)
  return {x:sx,z:sz,y:(escapeDeckY-.059)*32,nx,nz}
 }
 function escapeFlight(s,age,size){
  const u=x=>ease(limit(x,0,1)),top=((size.paneY??5.19)+.092-.059)*32
  const rise=u(age/.46),cross=u((age-.46)/.37),fall=limit((age-.83)/.51,0,1)
  // Feet clear the pane before entering the exterior half-plane.
  return {x:s.x0+(s.x-s.x0)*cross,z:s.z0+(s.z-s.z0)*cross,
   y:age<.46?s.y0+(top-s.y0)*rise:top+(s.y-top)*fall*fall,
   phase:age<.46?'up':age<.83?'over':'down',done:age>=1.34}
 }
 function escapeReturnSpot(x,z,bounds,visitors,a,automatic=false){
  const px=bounds.paneX*32,pz=bounds.paneZ*32
  if(!automatic&&(Math.abs(x)>=px-1||Math.abs(z)>=pz-1))return null
  const ix=limit(x,12-bounds.x,bounds.x-12),iz=limit(z,12-bounds.z,bounds.z-12)
  const inside=(u,v,strict=true)=>floorSafe(u,v,bounds)&&(!strict||!visitors.some(b=>b!==a&&!b.held&&!b.roomEscape&&Math.hypot(u-b.x,v-b.z)<22))
  if(inside(ix,iz))return [ix,iz]
  for(const radius of automatic?[9,18,29,46,66,92]:[9,18,29,40])for(let j=0;j<12;j++){
   const ang=j*Math.PI/6,tx=ix+radius*Math.cos(ang),tz=iz+radius*Math.sin(ang)
   if(inside(tx,tz))return [tx,tz]
  }
  if(!automatic)return null
  // A legal editor layout always retains a walkway. Find it even if a moved bed covers
  // the old perch's inward line; avoid dropping anyone from the residents array.
  for(const strict of [true,false])for(let v=12-bounds.z;v<bounds.z-11;v+=8)for(let u=12-bounds.x;u<bounds.x-11;u+=8)if(inside(u,v,strict))return [u,v]
  return [ix,iz]
 }
 function floorSafe(x,z,bounds){
  if(Math.abs(x)>bounds.x-11||Math.abs(z)>bounds.z-11)return false
  return !(customSolids||stockSolids).some(b=>propsAt(b,0,12.8,x,z))
 }
 function pushProp(b,x,z,r,bounds,oldX,oldZ){
  const [u,v]=shapeLocal(b,x,z),choices=[]
  if(b.r){
   const h=Math.hypot(u,v),and=Math.atan2(h>.001?v:oldZ-b.z,h>.001?u:oldX-b.x),rr=b.r+r+.035
   for(const k of [0,.28,-.28,.58,-.58,.91,-.91,1.57,-1.57,2.3,-2.3,Math.PI]){
    const nu=Math.cos(and+k),nv=Math.sin(and+k)
    choices.push([b.x+nu*rr,b.z+nv*rr,nu,nv])
    if(k===0&&Math.abs(choices[0][0])<=bounds.x&&Math.abs(choices[0][1])<=bounds.z)return choices[0]
   }
  }else{
   const cu=limit(u,-b.hx,b.hx),cv=limit(v,-b.hz,b.hz),du=u-cu,dv=v-cv,len=Math.hypot(du,dv)
   const set=(x,z,nx,nz)=>choices.push([b.x+x*b.c+z*b.s,b.z-x*b.s+z*b.c,nx*b.c+nz*b.s,-nx*b.s+nz*b.c])
   if(len>.001)set(cu+du*(r+.035)/len,cv+dv*(r+.035)/len,du/len,dv/len)
   set(-b.hx-r-.035,v,-1,0);set(b.hx+r+.035,v,1,0)
   set(u,-b.hz-r-.035,0,-1);set(u,b.hz+r+.035,0,1)
  }
  let near=null,dd=Infinity
  for(const q of choices){
   const [a,b]=q
   if(Math.abs(a)>bounds.x+.001||Math.abs(b)>bounds.z+.001)continue
   const gap=(a-x)**2+(b-z)**2
   if(gap<dd){dd=gap;near=q}
  }
  return near
 }
 // Stride, placement and flight all sweep the very same solid footprints.
 // A carried man can go above them. Leaves, food and contact shadows stay soft.
 function roomContact(a,prev,bounds){
  const r=limit(10.1+((a.o?.kg||76)-76)*.05,8.6,11.8)
  const dx=a.x-prev.x,dz=a.z-prev.z,dy=a.y-prev.y
  let x=prev.x,z=prev.z,hit=null
  const steps=Math.max(1,Math.ceil(Math.max(Math.hypot(dx,dz)/4.4,Math.abs(dy)/7)))
  for(let i=1;i<=steps;i++){
   const y=prev.y+dy*i/steps,ox=x,oz=z
   x+=dx/steps;z+=dz/steps
   for(let pass=0;pass<3;pass++){
    let moved=false
    for(const b of (customSolids||stockSolids)){
     // This cheap bound avoids allocations in the center of the room.
     if(Math.abs(x-b.x)>(b.extentX===undefined?55:b.extentX+r)||Math.abs(z-b.z)>(b.extentZ===undefined?55:b.extentZ+r)||!propsAt(b,y,r,x,z))continue
     const near=pushProp(b,x,z,r,bounds,ox,oz)
     if(!near){x=ox;z=oz;continue}
     x=near[0];z=near[1];moved=true;hit={kind:b.kind,nx:near[2],nz:near[3]}
    }
    if(!moved)break
   }
  }
  a.x=x;a.z=z
  return hit
 }
 function hopAxis(ax,az,x,z,dist,bounds){
  const ang=Math.atan2(az,ax)
  for(const bend of [0,.48,-.48,.91,-.91,1.41,-1.41,Math.PI]){
   const u=Math.cos(ang+bend),w=Math.sin(ang+bend)
   let free=true
   for(const q of [.24,.53,.77,1]){
    if(!floorSafe(x+dist*u*q,z+dist*w*q,bounds)){free=false;break}
   }
   if(free)return [u,w]
  }
  return [0,0]
 }
 function snackContact(f,visitors,previousY,dt,t,quiet,bounds){
  if(f.impact){f.impact.age+=dt;return false}
  if(f.landed||!(f.v< -24)||!(f.y<previousY))return false
  const rad=snackRadii[f.n]
  if(!rad)return false
  let best=null
  for(const a of visitors){
   if(isInactive(a)||a.held||a.bench||a.placing||a.launched||a.snackSlide||a.y>2||Math.abs(a.v)>16)continue
   if(![a.x,a.y,a.z,a.u,a.v,a.w,a.dir].every(Number.isFinite))continue
   const kg=limit(a.o.kg||80,55,136)
   const x=a.x-f.x,z=a.z-f.z,h=limit(a.o.cm||170,145,198)
   // Half-widths are smaller than the plate rim. We do not use the wide
   // seat radius or screen coordinates (which are camera-angle dependent).
   const fit=f.roomFoodScale??1,rx=rad[0]*fit+2.3+(kg-80)*.022,rz=rad[1]*fit+2.3
   const depth=(x/rx)**2+(z/rz)**2
   const top=a.y+2.322*h/170*32
   if(depth>1||previousY<top-.035||f.y>top)continue
   const arrival=(previousY-top)/(previousY-f.y)
   if(!best||arrival<best.arrival-.018||Math.abs(arrival-best.arrival)<=.018&&depth<best.depth)best={actor:a,x,z,top,depth,arrival,kg}
  }
  if(!best)return false
  const {actor:a,x,z,top,depth,kg}=best,len=Math.hypot(x,z)
  const nx=len>3?x/len:Math.cos(a.dir),nz=len>3?z/len:Math.sin(a.dir)
  const soft=limit(1.06-depth*.23-(kg-80)*.0013,.71,1.09)
  const v=(128+22*soft),hvel=136+35*soft,long=hvel*(2*v/742+.035)
  const [u,w]=hopAxis(nx,nz,a.x,a.z,quiet?26:long,bounds)
  const flip=(u*Math.sin(a.dir)-w*Math.cos(a.dir))<0?-1:1
  f.impact={i:a.i,age:0,x:a.x,z:a.z,y:top,quiet,flip,at:t}
  // The bowl continues downward, and its original landing/meal logic owns
  // bounce/eating from there. Nothing here touches any saved player data.
  f.v*=.76
  a.chatUntil=0;a.partner=null;a.mad=0;a.arrived=false;a.walk=0;a.cool=t+1.78
  if(quiet){
   a.snackSlide={p:0,u,w,dist:19+5*soft}
   a.y=a.u=a.v=a.w=a.spin=a.tilt=0
  }else{
   a.snackSlide=null;a.launched=false;a.u=u*hvel;a.w=w*hvel;a.v=v;a.y=1.2
   a.tilt=flip*.104;a.spin=flip*1.08;a.action='air'
  }
  return true
 }
 function snackNudge(a,dt,bounds){
  const s=a.snackSlide
  if(!s)return false
  if(a.held||a.bench||a.placing||a.y>4||!Number.isFinite(a.x+a.z)){a.snackSlide=null;return false}
  const p=Math.min(1,s.p+dt/.26),travel=(ease(p)-ease(s.p))*s.dist
  s.p=p
  a.x=limit(a.x+s.u*travel,-bounds.x,bounds.x)
  a.z=limit(a.z+s.w*travel,-bounds.z,bounds.z);a.walk=.32;a.action='waitFood'
  if(p>=1)a.snackSlide=null
  return true
 }

 const clashBeats=[.275,.86,1.495]
 function whenFed(actors){
  for(const a of actors)if(a.roomShoulder){a.roomShoulder.stop=true;a.roomShoulder=null;a.roomPose=null;if(!a.held&&!a.bench&&!a.roomFall){a.y=0;a.tilt=0}}
 }
 function beginShoulder(a,b,t,quiet,bounds){
  if(a.held||b.held||a.bench||b.bench||a.placing||b.placing||a.launched||b.launched||
    a.roomShoulder||b.roomShoulder||a.roomFall||b.roomFall||a.snackSlide||b.snackSlide||
    !a.walk||!b.walk||a.y>1.8||b.y>1.8||(a.cool||0)>t||(b.cool||0)>t||
    (a.roomPairUntil?.[b.i]||0)>t||(b.roomPairUntil?.[a.i]||0)>t)return null
  const dx=b.x-a.x,dz=b.z-a.z,r=Math.hypot(dx,dz)
  if(r<17.6||r>39)return null
  const u=dx/r,w=dz/r,x=(a.x+b.x)*.5,z=(a.z+b.z)*.5
  // A crossing is natural only if the two actors are walking into the same lane.
  const opening=(Math.cos(a.dir)-Math.cos(b.dir))*u+(Math.sin(a.dir)-Math.sin(b.dir))*w
  if(opening<.17)return null
  const destination=18.6+limit((a.o.kg+b.o.kg-150)*.046,-1,4)
  if(!floorSafe(x-u*26,z-w*26,bounds)||!floorSafe(x+u*26,z+w*26,bounds))return null
  const s={a,b,start:t,duration:2.075,quiet,x,z,u,w,span:r,destination,stamp:-.9,hit:-1,stop:false}
  for(const [p,other] of [[a,b],[b,a]]){
   p.roomShoulder=s;p.partner=other;p.chatUntil=t+s.duration;p.mad=p.chatUntil
   p.roomPairUntil??={};p.roomPairUntil[other.i]=t+7.2
   p.cool=t+s.duration+1.35;p.wait=s.duration+.55;p.state=1
  }
  return s
 }
 function shoulderEnd(a,s,t,bounds){
  const sign=a===s.a?-1:1
  a.roomShoulder=null;a.roomPose=null;a.partner=null;a.chatUntil=a.mad=0
  if(a.held||a.bench||a.placing||a.roomFall||a.launched)return
  a.y=a.tilt=0;a.state=1;a.goalX=limit(a.x+s.u*sign*44,-bounds.x+22,bounds.x-22)
  a.goalZ=limit(a.z+s.w*sign*44,-bounds.z+22,bounds.z-22)
  a.wait=.95;a.cool=Math.max(a.cool||0,t+.82)
 }
 function shoulderStep(a,t,bounds){
  const s=a.roomShoulder
  if(!s)return 0
  const valid=p=>!p.held&&!p.bench&&!p.placing&&!p.roomFall&&!p.launched
  if(s.stop||!valid(s.a)||!valid(s.b)){
   s.stop=true;shoulderEnd(a,s,t,bounds);return 0
  }
  const p=t-s.start
  if(p>=s.duration){shoulderEnd(a,s,t,bounds);return 0}
  let hit=0
  for(let i=s.hit+1;i<clashBeats.length;i++){
   if(p>=clashBeats[i]){s.hit=i;s.stamp=t;hit=i+1}
   else break
  }
  const side=a===s.a?-1:1,turn=side<0?0:Math.PI
  let gap=s.span+((s.destination+10)-s.span)*ease(limit(p/.16,0,1)),middle=0,drive=0,brace=0,wind=0
  for(let i=0;i<clashBeats.length;i++){
   const d=p-clashBeats[i],inward=ease(limit((d+.113)/.108,0,1))*(1-ease(limit((d-.017)/.154,0,1)))
   const kick=ease(limit(d/.07,0,1))*(1-ease(limit((d-.083)/.215,0,1)))
   const pre=ease(limit((d+.234)/.120,0,1))*(1-ease(limit((d+.105)/.096,0,1)))
   const attacker=i%2===0?-1:1,lead=attacker===side
   gap-=inward*10;gap+=kick*9
   middle-=attacker*(inward*2.7+kick*3.65)
   if(lead){drive=Math.max(drive,inward);wind=Math.max(wind,pre)}
   else brace=Math.max(brace,Math.max(inward*.52,kick))
  }
  const pivot=Math.atan2(s.w,s.u)+turn+.99
  a.dir+=Math.atan2(Math.sin(pivot-a.dir),Math.cos(pivot-a.dir))*.39
  const dst=side*gap*.5+middle
  a.x=s.x+s.u*dst;a.z=s.z+s.w*dst
  const lean=s.quiet?.29:1
  a.tilt=side*(-.23*drive+.25*brace+.061*wind)*lean
  a.y=s.quiet?0:brace*1.11
  a.roomPose={drive:drive*lean,brace:brace*lean,wind:wind*lean,side}
  a.action='roomShoulder';a.walk=0
  return hit||-1
 }
 function roomTossCollision(projectile,visitors,prev,bounds,time,quiet){
  if(!projectile.launched||projectile.tossContact)return false
  const dx=projectile.x-prev.x,dz=projectile.z-prev.z,length=dx*dx+dz*dz
  if(length<.15||Math.hypot(projectile.u,projectile.w)<45)return false
  let best=null
  for(const a of visitors){
   if(a===projectile||isInactive(a)||a.held||a.bench||a.placing||a.roomFall||a.launched||a.snackSlide||a.y>4)continue
   if(!Number.isFinite(a.x+a.y+a.z))continue
   const j=((a.x-prev.x)*dx+(a.z-prev.z)*dz)/length
   if(j<0)continue
   const q=limit(j,0,1),x=prev.x+q*dx,z=prev.z+q*dz,y=prev.y+(projectile.y-prev.y)*q
   const thick=limit(20.5+(a.o.kg+projectile.o.kg-152)*.042,16,24.8)
   const top=2.29*limit(a.o.cm||170,145,198)/170*32+a.y
   if(Math.hypot(a.x-x,a.z-z)>thick||y>top+2||y+34<a.y)continue
   if(!best||q<best.q)best={a,x,z,q}
  }
  if(!best)return false
  const {a,x,z}=best
  const reach=quiet?15.5:21+(Math.min(400,Math.hypot(projectile.u,projectile.w)))*.03
  let nx=a.x-x,nz=a.z-z,mag=Math.hypot(nx,nz)
  if(mag<2.3){nx=dx;nz=dz;mag=Math.sqrt(length)}
  const [u,w]=hopAxis(nx/mag,nz/mag,a.x,a.z,reach+41,bounds)
  a.roomFall={start:time,u,w,dist:reach,move:0,quiet,heading:Math.atan2(w,u)+Math.PI/2,duration:quiet?.55:.98}
  if(a.roomShoulder)a.roomShoulder.stop=true
  stopHabit(a,time);a.chatUntil=0;a.partner=null;a.mad=0;a.wait=1.2;a.cool=time+2.14
  a.u=a.v=a.w=a.spin=0;a.launched=false
  projectile.tossContact=true;projectile.u*=.77;projectile.w*=.77
  return a
 }
 function roomFallStep(a,t,bounds){
  const s=a.roomFall
  if(!s)return false
  if(a.held||a.bench||a.placing){a.roomFall=null;a.tilt=0;return false}
  const p=limit((t-s.start)/s.duration,0,1),slide=ease(limit(p/.35,0,1)),d=(slide-s.move)*s.dist
  a.x=limit(a.x+s.u*d,-bounds.x,bounds.x);a.z=limit(a.z+s.w*d,-bounds.z,bounds.z);s.move=slide
  if(p>=1){
   a.roomFall=null;a.tilt=0;a.y=0;a.state=2;a.wait=.75;a.action='recover';return false
  }
  a.dir+=Math.atan2(Math.sin(s.heading-a.dir),Math.cos(s.heading-a.dir))*.5
  a.tilt=(s.quiet?.27:1.509)*ease(limit(p/.259,0,1))*(1-ease(limit((p-.59)/.40,0,1)))
  a.y=s.quiet?0:Math.sin(Math.PI*limit(p/.22,0,1))*2.21
  a.action='roomFall';a.walk=0
  return true
 }


 // Ambient only. These states never modify the owned athlete, feeding rewards or matches.
 const exerciseKind=k=>k==='pushup'||k==='situp'
 function exerciseSafe(a,bounds,others,dir){
  const fx=Math.cos(dir),fz=Math.sin(dir)
  for(const [ahead,side] of [[-38,0],[-23,-12],[-23,12],[0,-15],[0,0],[0,15],[22,-15],[22,15],[39,0]]){
   const x=a.x+fx*ahead-fz*side,z=a.z+fz*ahead+fx*side
   if(!floorSafe(x,z,bounds)||others.some(b=>b!==a&&b.y<6&&!b.held&&Math.hypot(x-b.x,z-b.z)<(b.roomHabit?25:20)))return false
  }
  return true
 }
 function exerciseStep(a,s,t,quiet){
  const p=t-s.started,time=s.kind==='pushup'?1.03:1.24,n=3,begin=.78,end=begin+n*time+ .29
  const easeIn=ease(limit(p/.76,0,1)),easeOut=ease(limit((s.until-t)/.91,0,1))
  const elapsed=limit((p-begin)/time,0,n),wave=.5-.5*Math.cos(elapsed*Math.PI*2)
  a.action=s.kind
  const v=a.roomRestPose??={exercise:s.kind,side:s.side};v.blend=Math.min(easeIn,easeOut);v.lie=v.blend
  v.motion=wave*(p>=end?0:1);v.p=p;v.quiet=quiet
  return -1
 }
 function waveBearing(a,orbit){
  const r=35*32*Math.cos(orbit?.elev??.73),az=orbit?.az??0
  return Math.atan2(Math.cos(az)*r-a.z,Math.sin(az)*r-a.x)
 }
 function waveStep(a,s,t,dt,quiet,orbit){
  const direction=waveBearing(a,orbit)
  a.dir+=Math.atan2(Math.sin(direction-a.dir),Math.cos(direction-a.dir))*(1-Math.exp(-dt*5.8))
  const p=t-s.started,left=s.until-t
  const blend=Math.min(ease(limit(p/.58,0,1)),ease(limit(left/.58,0,1)))
  const cycle=limit((p-.56)/1.69,0,1),envelope=ease(limit(cycle/.13,0,1))*ease(limit((1-cycle)/.14,0,1))
  const pose=a.roomRestPose??={side:s.side};pose.blend=blend;pose.p=p;pose.waving=(quiet?.55:1)*Math.sin(cycle*Math.PI*5.5)*envelope
  pose.quiet=quiet;a.action='roomWave';return -1
 }
 const pauseKinds=['sleep','sit','squat','wall','pushup','situp','wave'],wallBeats=[.48,1.21,1.69,2.43]
 const isInactive=a=>!!a.roomEscape||a.roomHabit?.kind==='sleep'||(a.furnitureUse?.slot?.bed===true&&a.roomRestPose?.lie>.43)
 function stopHabit(a,t,cool=2.8){
  if(!a.roomHabit)return
  a.roomHabit=null;a.roomRestPose=null;a.walk=0
  a.wait=.68;a.state=2;a.habitAfter=Math.max(a.habitAfter||0,t+cool)
 }
 function habitHomeSafe(a,bounds,others,kind,dir){
  if(!floorSafe(a.x,a.z,bounds))return false
  if(exerciseKind(kind))return exerciseSafe(a,bounds,others,dir)
  // The anchor is the hip, not the shoes. Keep a full side-lying footprint
  // clear of the display-case walls, bench slats and the central meal drop.
  const size=kind==='sleep'?39:kind==='squat'?15:23
  if(Math.hypot(a.x,a.z-14)<(kind==='sleep'?54:kind==='squat'?26:38))return false
  const fx=Math.cos(dir),fz=Math.sin(dir)
  for(const h of kind==='sleep'?[-size,-size*.55,size*.55,size]:[-size,size]){
   const x=a.x+fz*h,z=a.z-fx*h
   if(!floorSafe(x,z,bounds)||others.some(b=>b!==a&&Math.hypot(x-b.x,z-b.z)<(b.roomHabit?.kind==='sleep'?31:23)))return false
  }
  return true
 }
 function wallRoute(a,bounds,others,orbit){
  let best=null
  for(const q of [[1,0],[-1,0],[0,1],[0,-1]]){
   const [nx,nz]=q,axis=nx?'x':'z',scale=bounds.scale??1,pane=(nx?(bounds.paneX??5.29):(bounds.paneZ??5.9))*32
   const reach=Math.min(bounds[axis]-.55,pane-32.3)
   const x=nx?nx*reach:limit(a.x,-91*scale,91*scale),z=nz?nz*reach:limit(a.z,-99*scale,105*scale)
   const d=Math.hypot(x-a.x,z-a.z)
   const blocked=others.some(b=>b!==a&&Math.hypot(b.x-x,b.z-z)<26)
   if(d>133||blocked)continue
   let free=true
   for(const p of [.25,.55,.80]){
    const tx=a.x+p*(x-a.x),tz=a.z+p*(z-a.z)
    if(!floorSafe(limit(tx,-bounds.x+12,bounds.x-12),limit(tz,-bounds.z+12,bounds.z-12),bounds)){free=false;break}
   }
   if(!free)continue
   const toward=nx*Math.sin(orbit.az)+nz*Math.cos(orbit.az)
   // Prefer a visible pane only as a tiebreak. No camera moves are triggered.
   const cost=d-toward*12
   if(!best||cost<best.cost)best={x,z,nx,nz,targetAngle:Math.atan2(nz,nx),cost}
  }
  return best
 }
 function startHabit(a,kind,t,bounds,others,orbit,roll=.5){
  if(!pauseKinds.includes(kind)||a.held||a.bench||a.placing||a.y>.05||a.rise>t||
     a.launched||a.snackSlide||a.roomFall||a.roomShoulder||a.roomHabit||a.furnitureUse||
     a.chatUntil>t||a.cool>t||a.habitAfter>t||exerciseKind(kind)&&(a.roomSnack||a.roomLedge))return false
  let dir=a.dir,wall=null
  if(kind==='wave'){
   if(a.roomLedge||a.roomEscape||a.roomSnack||!floorSafe(a.x,a.z,bounds))return false
   dir=waveBearing(a,orbit)
  }else if(kind==='wall'){
   wall=wallRoute(a,bounds,others,orbit)
   if(!wall)return false
  }else{
   // Keep the initial turn small and choose only a safe, unoccupied footprint.
   let found=false
   for(const d of exerciseKind(kind)?[0,.37,-.37,.72,-.72,1.23,-1.23]:[0,.32,-.32,.61,-.61]){
    if(habitHomeSafe(a,bounds,others,kind,dir+d)){dir+=d;found=true;break}
   }
   if(!found)return false
  }
  a.roomHabit={kind,start:t,dir,side:((a.i+(a.o.seed||0)%3)%2?1:-1),wall,started:kind==='wall'?null:t,
   until:kind==='sleep'?t+10.2+roll*3.8:kind==='sit'?t+7.6+roll*3.6:kind==='squat'?t+9.4+roll*5.2:exerciseKind(kind)?t+(kind==='pushup'?5.10:5.76):kind==='wave'?t+2.93:t+7.6,hit:-1,stamp:-999}
  a.state=2;a.wait=1;a.walk=0
  return true
 }
 function habitStep(a,t,dt,quiet,roomMeasure=null,roomVisitors=[],orbit=null){
  const s=a.roomHabit
  if(!s)return 0
  if(a.held||a.bench||a.placing||a.launched||a.roomFall||a.snackSlide){stopHabit(a,t);return 0}
  if(t>=s.until){if(s.kind==='squat')a.squatDone={x:a.x,z:a.z,dir:a.dir,at:t}
   stopHabit(a,t,s.kind==='sleep'?13.9:s.kind==='sit'||s.kind==='squat'?8.8:exerciseKind(s.kind)?16.8:s.kind==='wave'?9.8:11.2);return 0}
  if(s.kind==='dance')return globalThis.OjiRoomDance?.step(a,s,t,dt)||(stopHabit(a,t),0)
  if(s.kind==='wave')return waveStep(a,s,t,dt,quiet,orbit)
  if(s.kind==='wall'&&s.started===null){
   const z=s.wall,d=Math.hypot(z.x-a.x,z.z-a.z)
   if(d>1.2){
    const walk=Math.min(d,41*dt),vx=z.x-a.x,vz=z.z-a.z,v=Math.atan2(vz,vx)
    a.x+=vx*walk/d;a.z+=vz*walk/d
    a.dir+=Math.atan2(Math.sin(v-a.dir),Math.cos(v-a.dir))*(1-Math.exp(-dt*11))
    a.walk=.70;return -1
   }
   a.x=z.x;a.z=z.z
   const angle=Math.atan2(Math.sin(z.targetAngle-a.dir),Math.cos(z.targetAngle-a.dir))
   a.dir+=angle*(1-Math.exp(-dt*16))
   if(Math.abs(angle)>.060)return -1
   s.started=t;s.until=t+3.46;a.dir=z.targetAngle
  }else if(s.kind!=='wall'){
   a.dir+=Math.atan2(Math.sin(s.dir-a.dir),Math.cos(s.dir-a.dir))*(1-Math.exp(-dt*6))
  }else a.dir=s.wall.targetAngle
  if(exerciseKind(s.kind)){
   if(roomMeasure&&!exerciseSafe(a,roomMeasure,roomVisitors,s.dir)){stopHabit(a,t,9);return 0}
   return exerciseStep(a,s,t,quiet)
  }
  const p=t-s.started,left=s.until-t
  const rise=s.kind==='wall'?.35:quiet?.48:.73,fade=s.kind==='wall'?.52:quiet?.41:.84
  const blend=Math.min(ease(limit(p/rise,0,1)),ease(limit(left/fade,0,1)))
  if(s.kind==='sleep'){
   const lie=Math.min(ease(limit((p-.18)/(quiet?.41:.77),0,1)),ease(limit((left-.17)/(quiet?.40:.81),0,1)))
   a.action='sideSleep';const pose=a.roomRestPose??={side:s.side};pose.blend=blend;pose.lie=lie;pose.p=p;pose.quiet=quiet
   return -1
  }
  if(s.kind==='squat'){
   a.action='squat';const pose=a.roomRestPose??={side:s.side};pose.blend=blend;pose.p=p;pose.quiet=quiet
   return -1
  }
  if(s.kind==='sit'){
   a.action='floorSit';const pose=a.roomRestPose??={side:s.side};pose.blend=blend;pose.p=p;pose.quiet=quiet
   return -1
  }
  let tap=0,w1=0,w2=0
  for(let i=0;i<wallBeats.length;i++){
   const d=p-wallBeats[i],impact=ease(limit((d+.163)/.162,0,1))*(1-ease(limit(d/.155,0,1)))
   if(i%2)w2=Math.max(w2,impact);else w1=Math.max(w1,impact)
   if(d>=0&&i>s.hit){s.hit=i;s.stamp=t;tap=i+1}
  }
  a.action='wallAsk';const pose=a.roomRestPose??={side:s.side};pose.blend=blend;pose.p=p;pose.w1=w1;pose.w2=w2;pose.quiet=quiet;pose.stamp=s.stamp;pose.hit=s.hit
  return tap||-1
 }


 function create(){
  const root=new T.Group(),scene=g(root),decor=g(scene),stage=g(scene),food=g(scene),ground=g(scene),exterior=g(scene)
  root.name='Dry display case'
  const wood=shade(24,0xffffff);wood.map=oak()
  const black=shade(37,0x31393b),gold=shade(70,0xa48960),ceramic=shade(53,0xcebf9e)
  const rim=shade(22,0x99846b),edge=shade(15,0x5d5143),shelfGeom=indexed(null,2,.035)
  exterior.name='Outside shelf'
  const outsideTop=mesh(exterior,shelfGeom,rim,0,escapeDeckY-.065,0,1,.065,1)
  const outsideEdging=mesh(exterior,shelfGeom,edge,0,escapeDeckY-.126,0,1,.024,1)
  function setExterior(size){
   outsideTop.scale.x=size.paneX+escapeShelf;outsideTop.scale.z=size.paneZ+escapeShelf
   outsideEdging.scale.x=outsideTop.scale.x+.007;outsideEdging.scale.z=outsideTop.scale.z+.007
  }
  setExterior(OjiRoomSize.get())
  const floor=shade(11,0xffffff);floor.map=stone()
  const shadow=new T.MeshBasicMaterial({color:0xffffff,map:shadowMap(),transparent:true,opacity:.7,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2})
  // Thin chromatic highlights occur at the actual glass edge, not across the room.
  mesh(stage,miniRound,black,0,-.296,0,5.36,.192,5.99)
  mesh(stage,miniRound,wood,0,-.185,0,5.414,.210,6.035)
  mesh(stage,miniRound,gold,0,.019,0,5.321,.023,5.926)
  const deck=mesh(stage,panel,floor,0,.052,0,10.4,11.6,1);deck.rotation.x=-pi/2
  for(let j of [-1,1])for(let k of [-1,1])mesh(stage,miniRound,black,j*4.72,-.515,k*5.37,.474,.092,.335)
  const badge=mesh(stage,miniRound,gold,0,-.19,6.016,1.19,.089,.065);badge.name='Brass maker’s plate'
  // Etched linear accents on the base, and a very small enamel badge.
  for(let j=-7;j<=7;j++)box(stage,black,j*.086,-.178,6.083,.032,.022,.005)
  const inlay=shade(18,0x7f827e)
  for(let j of [-1,1])for(let i=-1;i<=1;i++)box(stage,inlay,j*5.22,.052,i*2.7,.047,.012,1.87)
  ground.name='Soft contact shadows'
  const shades=[]
  for(let i=0;i<11;i++){
   const m=mesh(ground,panel,shadow.clone(),0,.057+i*.00011,0,1,1,1)
   m.rotation.x=-pi/2;m.userData.softShadow=true;shades.push(m)
  }
  const chairNodes=garden(decor,wood,black,ceramic)
  const centers=decor.children.map(obj=>[obj,obj.position.x,obj.position.z])
  const starter=g(scene);starter.name="はじめの部屋の家具";starter.visible=false
  let straight=false,currentSize=OjiRoomSize.get()
  function setBenches(value,size,stock=true){
   const use=value===true,next=OjiRoomSize.get(size)
   decor.visible=stock&&!next.compact;starter.visible=stock&&!!next.compact
   if(starter.visible&&!starter.children.length)placeStarterDecor(starter)
   if(use!==straight){straight=use;for(const [i,b] of benchLayouts[Number(use)].entries())chairNodes[i].rotation.y=b.yaw}
   if(currentSize!==next){
    currentSize=next;const scale=next.scale
    stage.scale.set(scale,1,scale);setExterior(next)
    // Keep furniture/planters the same real dimensions, move only their base origin.
    for(const [obj,x,z] of centers){const k=obj.userData.stock,at=k&&stockSpot(k[0],k[1],next.compact?'small':next.id);if(at){obj.position.x=at.x;obj.position.z=at.z}else{obj.position.x=x*scale;obj.position.z=z*scale}}
   }
  }
  const servings=[]
  for(let f of [skewer,rice,noodles]){
   const root=g(food);f(root,ceramic)
   const objects=root.children.slice(f===noodles?3:1),portion=g(root)
   for(const child of objects)portion.add(child)
   root.userData.portion=portion;root.visible=false;servings.push(root)
  }
  // A small physical puff at plate/head contact; no camera, scene flash,
  // hit-point effect, or repeated bounce. All pieces come from a fixed pool.
  const crumbs=g(scene),flakeGeo=applyUV(new T.OctahedronGeometry(1,0))
  crumbs.visible=false
  const flakeInk=[shade(24,0xffdf9f),shade(29,0xfff0bd),shade(19,0xf1a362)]
  const flakes=Array.from({length:8},(_,i)=>mesh(crumbs,flakeGeo,flakeInk[i%3],0,0,0,.057,.036,.047))
  function snackSpark(impact){
   crumbs.visible=!!impact&&!impact.quiet&&impact.age<.292
   if(!crumbs.visible)return
   const p=impact.age/.292
   crumbs.position.set(impact.x/32,.056+impact.y/32,impact.z/32)
   for(let j=0;j<flakes.length;j++){
    const n=flakes[j],ang=j*2.399+impact.flip*.34,dr=(.17+.77*p)*(.81+(j*7%9)*.059)
    n.position.set(Math.cos(ang)*dr,.055+.62*Math.sin(Math.PI*.82*p)*(1-j*.054),Math.sin(ang)*dr)
    n.rotation.set(ang+p*3.3,j*.31+p*2.7,ang)
    const s=(.066-(j%3)*.012)*(1-.88*p)
    n.scale.set(s*1.67,s*.69,s)
   }
  }

  const dust=g(scene),dustVox=applyUV(new T.OctahedronGeometry(1,0))
  const clashMaterial=[shade(43,0xffd582),shade(35,0xfaf1ca),shade(27,0xd77b36)]
  const dustDots=Array.from({length:7},(_,i)=>mesh(dust,dustVox,clashMaterial[i%3],0,0,0,.022,.022,.022))
  function setScuffle(people,t){
   const s=people.find(a=>a.roomShoulder?.a===a)?.roomShoulder
   const delta=s?t-s.stamp:1
   dust.visible=!!s&&!s.quiet&&delta>=0&&delta<.21&&s.hit>=0
   if(!dust.visible)return
   const p=delta/.21
   dust.position.set(s.x/32,1.715,s.z/32)
   dust.rotation.y=-Math.atan2(s.w,s.u)
   for(let i=0;i<dustDots.length;i++){
    const m=dustDots[i],a=i*2.399+s.hit*.74,k=(.13+p*.56)*(.72+i*.049)
    m.position.set(Math.cos(a)*k,Math.sin(a)*k+.18*p,((i%4)-1.5)*(.029+p*.053))
    m.rotation.set(a+s.hit,i*.35,p*2.12+i)
    const sz=(.070-i*.004)*(1-.91*p)
    m.scale.set(sz*1.64,sz*.65,sz*.71)
   }
  }

  const setFood=f=>{
   snackSpark(f?.impact)
   for(let i=0;i<3;i++)servings[i].visible=!!f&&!f.item&&i===f.n
   const v=f&&!f.item&&servings[f.n]
   if(v){
    v.position.set(f.x/32,.054+f.y/32,f.z/32)
    v.scale.setScalar(f.roomFoodScale??1)
    const m=f.impact,k=m&&!m.quiet?Math.max(0,1-m.age/.245):0
    v.rotation.x=k*.10;v.rotation.z=k*(m?.flip||0)*.125
    v.rotation.y=f.spin*(f.y>.3?f.y/240:0)+.55;v.userData.portion.scale.set(.54+.46*Math.max(0,f.left),.35+.65*Math.max(0,f.left),.54+.46*Math.max(0,f.left))}
  }
  const setShadows=(people,f)=>{
   for(let i=0;i<shades.length;i++){
    let a=people[i]||(i===10?f:null),v=shades[i];v.visible=!!a;if(!a)continue
    const dropped=i===10,exercise=a.roomRestPose?.exercise,lie=a.action==='sideSleep'||exercise?(a.roomRestPose?.lie||0):0,sat=a.action==='floorSit'||a.action==='squat'?(a.roomRestPose?.blend||0)*(a.action==='squat'?.6:1):0
    const sw=(dropped?3.7:1.26)+a.y/210+lie*1.21+sat*.21,d=.97+a.y/170+sat*.38
    v.rotation.order='YXZ';v.rotation.y=lie>.03?(exercise?0:Math.PI*.5)-a.dir:0
    const outer=a.roomEscape?.phase==='parked';if(outer)v.position.y=escapeDeckY+.005+i*.00011;else v.position.y=.057+i*.00011
    v.position.x=a.x/32-.09-a.y/255;v.position.z=a.z/32+.13+a.y/330
    v.scale.set(sw,dropped?2.65:d,1);v.material.opacity=(outer?.43:dropped?.48:.64)/(outer?1:1+a.y/67)*(a.roomRestPose?.bed?Math.max(.08,1-(a.roomRestPose.surface/.66)*.91):1)
   }
  }
  decor.name='Bench and planters';food.name='Meal';return {root,deck,decor,food,stage,exterior,setFood,setShadows,setScuffle,setBenches}
 }
 return {create,benches,aligned,caseSeats,setSolids,floorSafe,roomContact,snackContact,snackNudge,beginShoulder,shoulderStep,roomTossCollision,roomFallStep,whenFed,startHabit,stopHabit,habitStep,isInactive,escapeSpot,escapeFlight,escapeReturnSpot}
})()
