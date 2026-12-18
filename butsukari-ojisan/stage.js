// Orthographic arena. Both renderers consume the same meshes and camera.
const RING=6.975
const ringScene=(()=>{
const T=THREE,world=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,110)
const ground=document.createElement('canvas'),floorCtx=ground.getContext('2d'),layer=document.createElement('canvas')
let floorDisplay=ground,stationReady=false
let gl,software,depth,pixels,material=new Map(),geo={},pawns=[],side=0,angle=.36,elev=.96,scale=30,focusX=0,focusZ=0,overhead=false,ready=false
function group(parent,x=0,y=0,z=0){let obj=new T.Group();obj.position.set(x,y,z);parent.add(obj);return obj}
function model(parent,shape,x,y,z,w,h,d,col){
 if(!material.has(col))material.set(col,new T.MeshLambertMaterial({color:col,flatShading:true}))
 let obj=new T.Mesh(geo[shape],material.get(col));obj.scale.set(w,h,d);obj.position.set(x,y,z);parent.add(obj);return obj
}
const box=(...a)=>model(a.shift(),'box',...a),ball=(...a)=>model(a.shift(),'ball',...a),tube=(...a)=>model(a.shift(),'tube',...a)
function floorPlan(){
 ground.width=ground.height=2048
 const g=floorCtx;g.translate(1024,1024);g.scale(64,64)
 function slab(x,y,w,h,f){g.fillStyle=f;g.fillRect(x,y,w,h)}
 slab(-16,-16,32,32,'#474d50')
 for(let x=-16;x<16;x++)for(let y=-16;y<16;y++){
 let a=['#8d8b78','#969280','#838672','#8a8a79'][(x*x+y*y+3*x*y+2048)%4]
 slab(x+.012,y+.012,.977,.977,a);slab(x+.02,y+.02,.96,.02,'#bcad89')
 }
 for(let j=0;j<4;j++){
 g.rotate(Math.PI/2)
 slab(-16,-8.5,32,.74,'#816735')
 for(let i=0;i<40;i++){slab(-16+i*.8,-8.49,.78,.71,'#bb923f');for(let k=0;k<4;k++)slab(-15.93+i*.8,-8.4+k*.15,.65,.07,'#d8ae57')}
 slab(-16,-10.1,32,.32,'#30383e')
 slab(-16,-10.6,32,.46,'#8b8168')
 for(let i=0;i<64;i++)slab(-16+i*.5,-10.4,.28,.12,'#4c5357')
 for(let i=0;i<3;i++){g.beginPath();g.moveTo(-.44,-9.02-i*.23);g.lineTo(0,-9.18-i*.23);g.lineTo(.44,-9.02-i*.23);g.lineWidth=.09;g.strokeStyle='#a79f83';g.stroke()}
 }
 function circle(r,w,col){g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.lineWidth=w;g.strokeStyle=col;g.stroke()}
 circle(RING,.26,'#e2c7a5');circle(RING,.133,'#a9533d')
 circle(RING-.25,.035,'#713834')
 for(let i=0;i<120;i++){g.rotate(Math.PI/60);slab(-.022,-RING+.31,.044,i%5?.1:.26,i%5?'#747969':'#946155')}
 circle(1.25,.06,'#b8aa8c');circle(1.12,.025,'#b8aa8c')
 slab(-.44,-.065,.88,.13,'#cabd9f');slab(-.065,-.44,.13,.88,'#cabd9f')
 // Remove the two spawn stripes: the player now carries a real meter at this height.
}
let walls=[],posts=[],postPos=new T.Vector3(),stationBoxes=[]
 let matchVenue='standard',stationRoot,arenaRoot,arena
 function setMatchVenue(v){matchVenue=v==='underground'?'underground':'standard'}
 function revealVenue(still,viewAngle=angle,viewElev=elev){
  const pit=matchVenue==='underground'&&typeof SLunderground!=='undefined'
  if(pit&&!arena){
   arenaRoot=group(world)
   arena=SLunderground.create(T,arenaRoot,RING)
  }
  if(!pit)ensureStation()
  if(stationRoot)stationRoot.visible=!pit
  if(arenaRoot)arenaRoot.visible=pit
  if(pit){
   const pressure=clamp(Math.max(P?.impact||0,E?.impact||0)*2,0,1)
   arena.update(viewAngle,viewElev,t,still,pressure)
  }
  return pit
 }
const stationMeshes=[]
function stationSolid(kind,mesh){stationMeshes.push({kind,mesh});return mesh}
function bakeStationBoxes(){
 world.updateMatrixWorld(true)
 stationBoxes=stationMeshes.map(({kind,mesh})=>{
  const {min,max}=new T.Box3().setFromObject(mesh)
  return {kind,min,max}
 })
}
function station(){
 stationRoot=group(world)
 for(let i=0;i<4;i++){
 let base=group(stationRoot);base.rotation.y=i*Math.PI/2
 let east=i%2
 let wall=group(stationRoot,-Math.sin(i*PI/2)*14.3,0,-Math.cos(i*PI/2)*14.3);wall.rotation.y=i*PI/2;walls.push(wall)
 stationSolid('駅の外壁',box(wall,0,5,0,29,11,.23,'#3c484d'))
 for(let j=-7;j<=7;j++){
 box(wall,j*1.94,5.3,.14,1.84,8.8,.06,j%3?'#5e6a65':'#4e5a5b')
 box(wall,j*1.94,5.3,.18,.055,8.9,.08,'#506266')
 }
 for(let k=0;k<5;k++)box(wall,0,k*2.15+1,.25,29,.115,.24,'#323d43')
 box(wall,0,4.8,.39,29,.44,.28,'#232d33')
 box(wall,0,4.55,.41,29,.09,.31,'#e8d0a0')
 for(let j=-5;j<=5;j++){
  box(wall,j*2.66,4.66,.48,2.04,.035,.118,'#f9dda6')
  box(wall,j*2.66,4.36,.39,1.91,.044,.095,'#514939')
 }

 if(east){
 stationSolid('壁の厚い腰板',box(wall,0,1.85,1.27,24,3.7,1.38,'#526165'))
 for(let j=-5;j<=5;j++){box(wall,j*2.15,1.91,1.993,1.98,3.32,.1,'#344a52');box(wall,j*2.15,1.21,2.056,2,.18,.08,'#608578')}
 }
 if(!east){
 stationSolid('車両の側面',box(base,0,1.5,-12.75,26,3,2.45,'#758078'));box(base,0,3.04,-12.75,26,.14,2.53,'#929689')
 box(base,0,.87,-11.49,26,.32,.1,i?'#ab8551':'#598770')
 box(base,0,2.65,-11.42,26,.042,.017,'#a8a586')
 box(base,0,.35,-11.43,26,.039,.020,'#303539')

 for(let j=-4;j<=4;j++){let x=j*3
 box(base,x,1.91,-11.47,2.61,1.25,.16,'#1e2b33')
 box(base,x,1.94,-11.38,2.48,1.08,.04,'#2c4146')
 box(base,x,1.91,-11.32,.08,1.25,.06,'#748077')
 box(base,x,2.2,-11.36,2.25,.037,.021,'#c7b690')
 box(base,x,1.88,-11.35,1.98,.025,.018,'#7e9286').rotation.z=-.11
 if(j%2===0){box(base,x-.47,1.35,-11.285,.64,.42,.036,'#49514a');box(base,x+.44,1.37,-11.285,.62,.42,.036,'#494d41')}

 if(j%2){box(base,x,2.1,-12.42,2,2.05,2.08,'#6d786f');box(base,x,1.62,-11.37,.048,2.85,.08,'#465052')}
 else box(base,x,3.2,-12.58,1.9,.21,1.24,'#4b585a')
 }}
 for(let j=-3;j<=3;j++){
 let x=j*3
 stationSolid('ホームの防護柵',box(base,x,.54,-10.9,2.9,1.08,.29,'#99917e'));box(base,x,.65,-10.72,2.86,.14,.06,east?'#547272':'#778362')
 stationSolid('防護柵の笠木',box(base,x,1.09,-10.9,2.96,.08,.33,'#4f5a55'))
 if(j%2===0&&j!==0){
 let pole=group(base,x,0,-9.5);posts.push(pole)
 stationSolid('駅の柱',box(pole,0,1.63,0,.76,3.26,.74,'#b3a484'))
 stationSolid('駅の柱の台座',box(pole,0,.26,0,.86,.52,.84,'#535756'))
 box(pole,0,2.36,0,.78,.26,.76,'#597e74')
 box(pole,0,3.21,0,.98,.24,.98,'#68706a')
 box(pole,0,1.65,.38,.51,.75,.02,'#273c46')
 box(pole,0,1.68,.4,.35,.1,.03,'#d0ba87')
 box(pole,0,2.79,.382,.38,.08,.015,'#eac58b')
 box(pole,.27,1.77,.386,.025,1.56,.025,'#d5c6a6')

 }}
 if(east)for(let j of [-1,1]){
 let b=group(base,j*2,0,-9.6)
 for(let n=-1;n<=1;n++){stationSolid('駅の待合椅子の座面',box(b,n*.78,.47,0,.75,.18,.75,'#3a6564'));stationSolid('駅の待合椅子の背面',box(b,n*.78,.88,-.32,.75,.81,.14,'#4f7472')).rotation.x=-.15}
 for(let n of [-1,1])stationSolid('駅の待合椅子の脚',box(b,n*.85,.2,0,.1,.44,.58,'#243544'))
 }
 }
 // Get world-space volumes from those very meshes; camera cutaways, decals,
 // tactile paving, rails drawn in the floor, and lights never add colliders.
 bakeStationBoxes()
}
// Cross sections, from shoes to scalp, in local skeleton space.
function form(parent,col,levels,n=16,ex=.82,sculpt=null){
 let verts=[],indices=[],uv=[]
 for(let i=0;i<levels.length;i++){
 let [y,rx,rz,z0=0,x0=0]=levels[i]
 for(let k=0;k<n;k++){
 let a=k*2*PI/n,S=sin(a),C=cos(a)
 let x=x0+rx*Math.sign(S)*Math.pow(abs(S),ex),z=z0+rz*Math.sign(C)*Math.pow(abs(C),ex)
 if(sculpt){let result=sculpt(x,y,z,S,C,i);z=result[0];uv.push(result[1],result[2])}
 else uv.push(k/n,i/(levels.length-1))
 verts.push(x,y,z)
 if(i){let p=n*(i-1)+k,q=n*(i-1)+(k+1)%n;indices.push(p,q,p+n,p+n,q,q+n)}
 }}
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals()
 if(!material.has(col))material.set(col,new T.MeshLambertMaterial({color:col}))
 let obj=new T.Mesh(g,material.get(col));parent.add(obj);return obj
}
function seam(parent,col,pts,w){
 for(let i=1;i<pts.length;i++){
 let a=new T.Vector3(...pts[i-1]),b=new T.Vector3(...pts[i]),m=a.clone().lerp(b,.5)
 let s=tube(parent,m.x,m.y,m.z,w,a.distanceTo(b)+.003,w,col)
 s.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize())
 }}
function patch(parent,col,pts){
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts.flat(),3));let idx=[]
 for(let i=2;i<pts.length;i++)idx.push(0,i-1,i)
 g.setIndex(idx);g.computeVertexNormals()
 let key='patch'+col
 if(!material.has(key))material.set(key,new T.MeshLambertMaterial({color:col,side:T.DoubleSide}))
 let s=new T.Mesh(g,material.get(key));parent.add(s)
}
const catalog=[],loader=new T.TextureLoader()

/* Lazy cloth-specific color maps. Never mutate catalog textures: other players
   can share the same outfit but have independent selected swatches. */
const outfitMaps=new Map(),outfitPending=new Map(),outfitSource=new Map()
const wardrobeActive=new Map(),wardrobeIdle=new Map()
const clothKey=choice=>typeof choice==='object'?choice.id+'@'+choice.tone:choice
function holdWardrobe(m,n,id){
 const key=n+':'+clothKey(id)
 wardrobeIdle.delete(key)
 wardrobeActive.set(key,(wardrobeActive.get(key)||0)+1)
 m.wardrobeTextureKey=key
}
function releaseWardrobe(m){
 const key=m.wardrobeTextureKey
 if(!key)return
 m.wardrobeTextureKey=null
 const count=wardrobeActive.get(key)||0
 if(count>1){wardrobeActive.set(key,count-1);return}
 wardrobeActive.delete(key);wardrobeIdle.set(key,1)
 while(wardrobeIdle.size>5){
  const stale=wardrobeIdle.keys().next().value,material=outfitMaps.get(stale)
  wardrobeIdle.delete(stale);outfitMaps.delete(stale)
  if(!material)continue
  for(const [n,jobs] of outfitPending){
   const queued=jobs.filter(([tex])=>tex!==material.map)
   if(queued.length)outfitPending.set(n,queued);else outfitPending.delete(n)
  }
  material.map.dispose();material.dispose()
 }
}
function makeOutfitMap(n,source,texture,choice){
 try{
  let bmp=outfitSource.get(n)
  if(!bmp){
   const d=document.createElement('canvas');d.width=d.height=512
   const g=d.getContext('2d',{willReadFrequently:true});g.drawImage(source.image,0,0,512,512)
   bmp=g.getImageData(0,0,512,512)
   outfitSource.set(n,bmp)
  }
  const d=document.createElement('canvas');d.width=d.height=512
  const g=d.getContext('2d'),out=g.createImageData(512,512)
  out.data.set(bmp.data)
  if(typeof choice==='string'||typeof choice==='object'){
   const a=typeof choice==='object'?choice:null
   OjisanWardrobe.paint(out.data,512,512,n,a?a.id:choice,SLOutfit.mask,a?SLOutfit.palette(a.tone):null)
  }else SLOutfit.recolor(out.data,512,512,n-2,choice)
  g.putImageData(out,0,0)
  texture.image=d;if(!gl)texture.pixels=out.data;texture.needsUpdate=true
 }catch{texture.image=source.image;texture.pixels=source.pixels;texture.needsUpdate=true}
}
function outfitMapReady(n,source){
 const jobs=outfitPending.get(n);if(!jobs)return
 outfitPending.delete(n)
 for(const [texture,choice] of jobs)makeOutfitMap(n,source,texture,choice)
}
function outfitMaterial(n,mat,choice){
 const key=n+':'+clothKey(choice)
 if(outfitMaps.has(key))return outfitMaps.get(key)
 const base=mat.map,texture=new T.Texture()
 texture.colorSpace=T.SRGBColorSpace;texture.flipY=base.flipY
 const dyed=mat.clone();dyed.map=texture;outfitMaps.set(key,dyed)
 if(base.image)makeOutfitMap(n,base,texture,choice)
 else{const jobs=outfitPending.get(n)||[];jobs.push([texture,choice]);outfitPending.set(n,jobs)}
 return dyed
}


function asset(n){
 if(catalog[n])return catalog[n]
 const [name,N,s]=wardrobe[n],buf=Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer
 let mat
 if(name){
 let map=loader.load(name+'.jpg',m=>{
 if(!gl){
  let a=document.createElement('canvas'),w=m.image.width
  a.width=a.height=w;let ctx=a.getContext('2d')
  ctx.drawImage(m.image,0,0)
  m.pixels=ctx.getImageData(0,0,w,w).data
 }
 outfitMapReady(n,m)
 })
 map.colorSpace=T.SRGBColorSpace
 mat=new T.MeshPhongMaterial({map,shininess:9,specular:0x101010,side:T.DoubleSide})
 }
 return catalog[n]={N,mat,pos:new Int16Array(buf,0,N*12),uv:Float32Array.from(new Int16Array(buf,24*N,2*N),x=>x/30000),bones:new Uint8Array(buf,N*28,N*3),weights:new Uint8Array(buf,N*31,N*3),ix:new Uint16Array(buf,N*34)}
}
// Build one simplified topology per asset for the small tank figures.
function miniature(n){
 const a=asset(n)
 if(a.low)return a.low
 let grid=new Map(),keep=[],remap=[],ix=[],step=n<2?240:n>=8?350:330
 for(let i=0;i<a.N;i++){
 let k=i*12,key=Math.round(a.pos[k]/step)+128*Math.round(a.pos[k+1]/step)+16384*Math.round(a.pos[k+2]/step)
 if(n>=2)key+=':'+Math.round(a.uv[2*i]*12)+':'+Math.round(a.uv[2*i+1]*12)
 if(!grid.has(key)){grid.set(key,keep.length);keep.push(i)}
 remap.push(grid.get(key))
 }
 for(let i=0;i<a.ix.length;i+=3){
 let x=remap[a.ix[i]],y=remap[a.ix[i+1]],z=remap[a.ix[i+2]]
 if(x!=y&&y!=z&&x!=z)ix.push(x,y,z)
 }
 let take=(v,d)=>{let b=new v.constructor(keep.length*d);keep.forEach((k,i)=>b.set(v.subarray(k*d,k*d+d),i*d));return b}
 return a.low={N:keep.length,mat:a.mat,pos:take(a.pos,12),uv:take(a.uv,2),bones:take(a.bones,3),weights:take(a.weights,3),ix:new Uint16Array(ix)}
}
// Color families per original wardrobe: neutral (zero), cool, warm and muted green.
const upperCloth=[
 [[.76,1.01,1.31],[1.24,.94,.70],[.95,1.17,.78]],
 [[.84,1.02,1.24],[1.23,.99,.71],[.91,1.18,.72]],
 [[.65,.81,1.06],[1.06,.87,.65],[.72,.93,.76]],
 [[.71,.98,1.16],[1.18,.84,.83],[.88,1.12,.72]],
 [[.74,.96,1.31],[1.28,.98,.70],[.79,1.19,.79]],
 [[.66,.86,1.13],[1.14,.80,.69],[.72,.96,.82]]
]
const topColorCache=new Map()
function clothVertexColors(n,variant,low,N,pos,bones,weights){
 const key=n+':'+variant+':'+Number(low)
 if(topColorCache.has(key))return topColorCache.get(key)
 const color=upperCloth[n-2]?.[variant-1]
 if(!color)return null
 const rgb=new Float32Array(N*3)
 for(let i=0;i<N;i++){
  const y=pos[i*12+1]*.0001,idx=i*3
  let armWeight=0,total=0
  for(let j=idx;j<idx+3;j++){
   const b=bones[j],weight=weights[j]
   total+=weight
   if(b===2||b===3||b===7||b===8)armWeight+=weight
  }
  const w=clamp((y-.055)/.16,0,1),a=clamp((armWeight/max(1,total)-.51)/.49,0,1)
  const mask=max(w*w*(3-2*w),a)
  for(let k=0;k<3;k++)rgb[idx+k]=1+(color[k]-1)*mask
 }
 const colors=new T.BufferAttribute(rgb,3)
 colors.displayRgb=Float32Array.from(rgb,value=>value**(1/2.2))
 topColorCache.set(key,colors)
 return colors
}
function bindMan(m,skin){
 const o=m.o,outfitId=o.ojiLook?.outfit,special=OjiSpecials.kind(o)>=0,outfit=special?null:OjisanWardrobe.get(outfitId),style=special?OjiSpecials.base(o):(outfit?.family??o.style),wide=1+clamp((o.kg-80)*.0028,-.05,.17),type=o.shape,amt=type?clamp(.76+((o.seed%20)-8)*.018,.55,1):0
 if(m.cup){
  // Bridge the curled digits to the palm with the thenar pad; both are parented to the same forearm.
  for(const {j,lower} of m.parts){
   const pad=new T.Mesh(geo.ball,dermis(skin))
   pad.position.set(j*(.252*wide-.293),-.488,.001)
   pad.scale.set(.075*wide,.084,.112*wide);lower.add(pad)
  }
 }
 let bones=[m.root,m.chest],orig=[[0,0,0],[0,0,0]]
 for(let {j,arm,lower,leg,knee,ankle} of m.parts){
 bones.push(arm,lower,leg,knee,ankle)
 orig.push([j*.293,.66,0],[j*.293,.258,0],[j*.148,0,0],[j*.148,-.518,0],[j*.148,-.993,0])
 }
 let matrices=bones.map(()=>new T.Matrix4()),inv=new T.Matrix4(),bindings=orig.map(([x,y,z])=>new T.Matrix4().makeTranslation(-x,-y,-z))
 let pieces=[+([1,2,5].includes(style)||!special&&!!outfit&&OjiRobe.active(outfitId)),2+style,[8,10,9,10,8,9][style]].map(n=>{
 let {N,mat,pos,uv,bones,weights,ix}=isTankMode()?miniature(n):asset(n),rest=new Float32Array(N*3),coords=new Float32Array(N*3),g=new T.BufferGeometry()
 for(let i=0;i<N;i++){
 let p=i*12,q=i*3
 for(let k=0;k<3;k++)rest[q+k]=(pos[p+k]*(1-amt)+pos[p+k+3*type]*amt)*.0001
 let y=rest[q+1],belly=type==1?Math.exp(-((y-.21)**2)/.095):0
 let bulk=type==2?.13*Math.exp(-((y-.57)**2)/.079):0
 // Curl the hand mesh for the isolated winner rig, leaving battle skinning unchanged.
 if(m.cup&&n<2&&y<-.165&&(bones[q]===8||bones[q]===3)){
  const side=Math.sign(rest[q]),x=abs(rest[q]),z=rest[q+2]
  // Fold fingers over the palm in the local forearm frame; tuck the thumb across the fold.
  const close=clamp((-y-.165)/.08,0,1),u=clamp((-y-.241)/(.160-.041*clamp((abs(z)-.021)/.054,0,1)),0,1)
  const thumb=clamp((.258-x)/.046,0,1)*clamp((z-.005)/.024,0,1)*(1-clamp((-y-.268)/.036,0,1))
  const bend=u*4.91,rad=clamp(x-.244+u*.042,.018,.062)
  let xx=u>0?.244+rad*cos(bend):x,yy=u>0?-.241-rad*sin(bend):y
  xx+=close*.011;xx+=thumb*(.221+.48*(x-.193)-xx)
  yy+=thumb*(-.231+(y+.228)*.68-yy)
  rest[q]=side*xx;rest[q+1]=yy;rest[q+2]=z*(1-.13*close)-thumb*.034

 }
 if(m.cup&&n===1&&y>.325&&y<.665&&abs(rest[q])>.165){
  const a=.21*sin(PI*(y-.325)/.34)
  rest[q]+=(Math.sign(rest[q])*.293-rest[q])*a;rest[q+2]*=1-a
 }
 rest[q]*=wide*(1+.13*belly+bulk);rest[q+2]*=wide*(1+.30*belly+bulk)
 if(rest[q+2]>0)rest[q+2]*=1+.21*belly
 if(outfit)OjiFit.deform(rest,q,outfitId,style,n,wide)
 }
 const dayVest=!special&&n===2+style&&outfitId==='outfit.day-drink'
 if(!special&&n<2&&outfitId==='outfit.day-drink'){
  // The vest's own bicep/elbow skin replaces the body's upper arm. The body's
  // copy is skinned partly to the chest, so in raised card poses it stayed
  // behind as a second shoulder slab. Keep the forearm below the elbow (overlapping the vest skin end) and the hand.
  const arm=v=>{const q=v*3;let b=bones[q],w=weights[q];for(let k=1;k<3;k++)if(weights[q+k]>w){w=weights[q+k];b=bones[q+k]}
   return b===2||b===7||(b===3||b===8)&&rest[q+1]>.10}
  const keep=[];for(let i=0;i<ix.length;i+=3)if(!arm(ix[i])&&!arm(ix[i+1])&&!arm(ix[i+2]))keep.push(ix[i],ix[i+1],ix[i+2])
  ix=ix.constructor.from(keep)
 }
 const robe=!special&&n===2+style&&OjiRobe.active(outfitId),hem=n===2+style?OjiHems.hems[outfitId]:null
 const sourceIx=ix;let cut=null
 if(hem||dayVest){
  cut=OjiHems.cut(rest,uv,ix,dayVest?.043:hem[0],dayVest)
  coords=cut.coords;uv=cut.uv;ix=cut.ix
  if(hem){const color=OjiHems.finish(T,m,skin,hem,form,wide);m.wardrobeCuff=OjiHems.createCuff(T,m.root,cut,color)}
 }
 g.setAttribute('position',new T.BufferAttribute(coords,3).setUsage(T.DynamicDrawUsage));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(new T.BufferAttribute(ix,1))
 if(!mat)mat=n<2&&outfitId==='outfit.taxi'?OjiFit.gloves(T,m,skin,rest,g):dermis(skin)
 const selected=SLOutfit.tone(o)
 if(outfit&&!robe&&n===2+style&&mat.map){const swatch=selected?{id:outfitId,tone:selected}:outfitId;mat=outfitMaterial(n,mat,swatch);holdWardrobe(m,n,swatch)}
 else if(!special&&!robe&&n===2+style&&selected&&mat.map){mat=outfitMaterial(n,mat,selected);holdWardrobe(m,n,selected)}
 else if(n===2+style&&Number.isInteger(o.upperWear)&&o.upperWear>0&&o.upperWear<4){
  const colors=clothVertexColors(n,o.upperWear,isTankMode(),N,pos,bones,weights)
  if(colors){
   g.setAttribute('color',colors)
   const key='upperCloth:' + n
   if(!material.has(key)){const dyed=mat.clone();dyed.vertexColors=true;material.set(key,dyed)}
   mat=material.get(key)
  }
 }
 if(special){g.deleteAttribute("color");mat=OjiSpecials.tintSleeves(T,m,n,OjiSpecials.cloth(T,o,n,mat,style),g,rest,bones,weights)}
 let mesh=new T.Mesh(g,mat);mesh.frustumCulled=false;m.root.add(mesh);if(robe)mesh.visible=false
 if(special&&g.attributes.color?.displayRgb)mesh.userData.wardrobeVertexPalette=true
 if(n>=8&&(special&&OjiSpecials.kind(o)===1||OjiSandals.fit(T,m,skin,outfitId)))mesh.visible=false
 return {g,bones,weights,rest,coords,n,cut,sourceIx}
 })
 if(outfit&&OjiRobe.active(outfitId)){
  const upper=OjiRobe.mount(T,m,skin,outfitId,form,wide),lower=OjiWrap.make(T,m,pieces[1],skin,form,wide,outfitId)
  m.wardrobeWrap={update(){upper.update();lower.update()},dispose(){upper.dispose();lower.dispose()}}
 }else if(outfitId==='outfit.day-drink'&&outfit)m.wardrobeFit=OjiDayDrink.attach(T,m,skin,wide,form)
 else if(outfit){m.wardrobeDetail=OjiSeams.build(T,pieces[1],outfitId,m.root,m.mini);OjiFit.dress(T,m,outfitId,wide,form,pieces[1])}
 if(special)m.costumeFront=OjiSpecials.fittedFront(T,m,pieces[1])
 OjiWristwear.attach(T,m,pieces);m.torsoWear=OjiTorsoWear.attach(T,m,pieces)
 m.skin=(measureFloor=false)=>{
 let contact=Infinity
 const floor=measureFloor?m.root.matrixWorld.elements:null
 m.head.userData.attach(m.head)
 inv.copy(m.root.matrixWorld).invert()
 for(let i=0;i<12;i++)matrices[i].multiplyMatrices(inv,bones[i].matrixWorld).multiply(bindings[i])
 for(let {g,bones,weights,rest,coords,cut} of pieces){
 for(let i=0;i<rest.length;i+=3){
 let x=rest[i],y=rest[i+1],z=rest[i+2],X=0,Y=0,Z=0,sum=0
 for(let j=i;j<i+3&&weights[j];j++){
 let w=weights[j],a=matrices[bones[j]].elements;sum+=w
 X+=w*(a[0]*x+a[4]*y+a[8]*z+a[12]);Y+=w*(a[1]*x+a[5]*y+a[9]*z+a[13]);Z+=w*(a[2]*x+a[6]*y+a[10]*z+a[14])
 }
 coords[i]=X/sum;coords[i+1]=Y/sum;coords[i+2]=Z/sum
  if(floor)contact=min(contact,floor[13]+floor[1]*coords[i]+floor[5]*coords[i+1]+floor[9]*coords[i+2])
 }
 if(cut){OjiHems.update(cut);m.wardrobeCuff?.update(coords)}
 g.attributes.position.needsUpdate=true
 if(m.mini&&!g.boundingSphere)g.boundingSphere=new T.Sphere(new T.Vector3(0,.18,.12),1.66)
 if(!isTankMode()||gl||!g.attributes.normal)g.computeVertexNormals()
 }
 m.wardrobeDetail?.update();m.wardrobeWrap?.update();m.wardrobeFit?.update?.(); m.torsoWear?.update();m.costumeFront?.update()
 if(floor)m.head.traverseVisible(mesh=>{
  if(!mesh.isMesh)return
  const e=mesh.matrixWorld.elements,b=mesh.geometry.attributes.position.array
  for(let i=0;i<b.length;i+=3)contact=min(contact,e[13]+e[1]*b[i]+e[5]*b[i+1]+e[9]*b[i+2])
 })
 return contact
 }
}
function makeMan(o,cup=mode==="victory"){
 let body=group(world),root=group(body,0,1.11),chest=group(root),head=group(chest,0,1.047),parts=[]
 let skin=Portrait.tone(o),knot=group(chest)
 head.scale.x=Portrait.slot(o)>=4?[1.007,.959,1.028,1][Portrait.slot(o)-4]*[1,1.022,.979,1.014][o.face]:[1,1.065,.94,1.035][o.face]
 humanHead(head,o,skin)
 for(let j of [-1,1]){
 let arm=group(chest,j*.293,.66),lower=group(arm,0,-.402),leg=group(root,j*.148,0),knee=group(leg,0,-.518),ankle=group(knee,0,-.475),shoe=group(ankle,0,.475)
 parts.push({arm,leg,knee,lower,j,ankle,shoe})
 }
 let m={mini:isTankMode(),cup,o,body,root,chest,head,parts,knot}
 retainCut(m,Portrait.mapKey(o))
 bindMan(m,skin);if(o.ojiLook)SLAppearance.body(chest,o,{box,seam});OjiSpecials.decorate(T,m);return m
}
const portraitMaps=new Map(),cutPending=new Map(),cutActive=new Map(),cutIdle=new Map()
const cutKey=i=>typeof i==='string'&&i.startsWith('cut:')
function retainCut(m,key){
 if(!cutKey(key))return
 cutIdle.delete(key);cutActive.set(key,(cutActive.get(key)||0)+1);m.ownedCutKey=key
}
function releaseCut(m){
 const key=m?.ownedCutKey;if(!key)return
 m.ownedCutKey=null
 const count=cutActive.get(key)||0
 if(count>1){cutActive.set(key,count-1);return}
 cutActive.delete(key);cutIdle.set(key,true)
 while(cutIdle.size>4){
  const stale=cutIdle.keys().next().value
  cutIdle.delete(stale);portraitMaps.get(stale)?.dispose();portraitMaps.delete(stale)
  const mat='portrait'+stale;material.get(mat)?.dispose();material.delete(mat)
  const base=stale.split(':')[1],waiting=cutPending.get(base)
  if(waiting){waiting.delete(stale);if(!waiting.size)cutPending.delete(base)}
 }
}
function paintCut(i,source){
 const map=portraitMaps.get(i)
 if(!map||!source.image)return
 try{
  const [,base,prior,kind,f]=i.split(':'),c=document.createElement('canvas')
  c.width=Math.min(576,source.image.width);c.height=Math.min(800,source.image.height)
  const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(source.image,0,0,c.width,c.height)
  const a=g.getImageData(0,0,c.width,c.height)
  Portrait.paintedHair(a.data,c.width,c.height,+prior,+kind,+f);g.putImageData(a,0,0)
  map.image=c;map.flipY=source.flipY
  if(!gl)map.pixels=a.data
  map.needsUpdate=true
 }catch{map.image=source.image;map.pixels=source.pixels;map.needsUpdate=true}
 faceArrived(map)
}
function faceTexture(i){
 if(portraitMaps.has(i))return portraitMaps.get(i)
 if(cutKey(i)){
  const base=i.split(':')[1]
  const raw=/^\d+$/.test(base)?Number(base):base
  const source=faceTexture(raw),map=new T.Texture()
  map.colorSpace=T.SRGBColorSpace;portraitMaps.set(i,map)
  if(source.image)paintCut(i,source)
  else{
   if(!cutPending.has(base))cutPending.set(base,new Set())
   cutPending.get(base).add(i)
  }
  return map
 }
 // v86: the face image is fetched by fetchFace, which retries after a failed
 // download. Until it arrives, the head and ears wear a plain skin colour
 // (see whenFace in humanHead) instead of an empty, black texture.
 const map=new T.Texture()
 map.colorSpace=T.SRGBColorSpace
 portraitMaps.set(i,map)
 fetchFace(i,map)
 return map
}
const faceImages=new T.ImageLoader(),faceJobs=new Map(),faceWaiters=new Map()
function faceArrived(map){
 const list=faceWaiters.get(map);if(!list)return
 faceWaiters.delete(map)
 for(const fn of list)try{fn()}catch{}
}
function whenFace(map,fn){
 if(map.image){fn();return}
 if(!faceWaiters.has(map))faceWaiters.set(map,[])
 faceWaiters.get(map).push(fn)
}
function fetchFace(i,map,again=false){
 let job=faceJobs.get(i)
 if(!job){job={tries:0,busy:false,timer:0};faceJobs.set(i,job)}
 if(map.image||job.busy)return
 if(job.timer){
  if(!again)return
  clearTimeout(job.timer);job.timer=0
 }
 if(again)job.tries=0
 job.busy=true
 faceImages.load((typeof i==='number'&&i>=10?'ear-'+(i-10):'portrait-'+i)+'.webp',img=>{
  job.busy=false
  if(portraitMaps.get(i)!==map)return
  map.image=img;map.needsUpdate=true
  if(!gl){
   let can=document.createElement('canvas')
   can.width=img.width;can.height=img.height
   let ctx=can.getContext('2d');ctx.drawImage(img,0,0);map.pixels=ctx.getImageData(0,0,img.width,img.height).data
  }else try{gl.initTexture(map)}catch{} // Upload now, not on the first frame of a movie.
  const waiting=cutPending.get(String(i))
  if(waiting){cutPending.delete(String(i));for(const k of waiting)paintCut(k,map)}
  faceArrived(map)
 },undefined,()=>{
  job.busy=false
  // A slow or dropped download is tried again: 0.4, 0.8, 1.6, 3.2, then every 4 s.
  if(++job.tries<=9)job.timer=setTimeout(()=>{job.timer=0;fetchFace(i,map)},Math.min(4000,200*2**job.tries))
 })
}
// v86: start every face a screen will need before it is shown (pack movie,
// match card). Resolves true once all are loaded, or false at the deadline;
// the screen goes on either way and a late face simply appears when ready.
function faceKeys(list){
 const keys=new Set()
 for(const o of list||[]){
  if(!o)continue
  try{
   const k=Portrait.mapKey(o)
   keys.add(cutKey(k)?(/^\d+$/.test(k.split(':')[1])?Number(k.split(':')[1]):k.split(':')[1]):k)
   keys.add(10+Portrait.slot(o))
  }catch{}
 }
 return [...keys]
}
function facesReady(list){return faceKeys(list).every(k=>portraitMaps.get(k)?.image)}
function prefaces(list,limit=1600){
 init()
 const keys=faceKeys(list)
 for(const k of keys){
  const map=faceTexture(k)
  if(!map.image)fetchFace(k,map,true)
 }
 // Also start the clothing pictures the same bodies wear (same pieces bindMan uses).
 for(const o of list||[])try{
  const style=OjiSpecials.kind(o)>=0?OjiSpecials.base(o):(OjisanWardrobe.get(o.ojiLook?.outfit)?.family??o.style)
  if(Number.isInteger(style)&&style>=0&&style<6)for(const n of [+[1,2,5].includes(style),2+style,[8,10,9,10,8,9][style]])asset(n)
 }catch{}
 const until=performance.now()+limit
 return new Promise(done=>{
  const check=()=>{
   if(keys.every(k=>portraitMaps.get(k)?.image))return done(true)
   if(performance.now()>=until)return done(false)
   setTimeout(check,40)
  }
  check()
 })
}
function dermis(skin){
 let key='dermis'+skin
 if(!material.has(key))material.set(key,new T.MeshPhongMaterial({color:skin,specular:0x15100d,shininess:21}))
 return material.get(key)
}
// v86: while a face or ear image is still on its way, show plain skin rather
// than a black head; the real image replaces it the moment it arrives.
function placeholderSkin(mat,map,skin){
 if(map.image)return
 mat.map=null;mat.color.set(skin||'#d8a98a')
 whenFace(map,()=>{mat.map=map;mat.color.set(0xffffff);mat.needsUpdate=true})
}
function humanHead(head,o,skin,smallPrint=false){
 const renderGl=OjiSpecials.kind(o)<0&&o.ojiLook?.accessories?.glasses?0:o.gl
 const mini=smallPrint||isTankMode(),normal=!mini&&mode!=='show'&&mode!=='profile'&&mode!=='list',i=Portrait.mapKey(o),key='portrait'+i
 if(!material.has(key)){
  const face=faceTexture(i)
  let mat=new T.MeshPhongMaterial({map:face,color:0xffffff,shininess:18,specular:0x131111})
  placeholderSkin(mat,face,skin)
  material.set(key,mat)
 }
 let obj=new T.Mesh(Portrait.mesh(T,o,mini,normal),material.get(key))
 head.add(obj)
 head.userData.attach=obj.geometry.userData.attach
 if(!mini)head.userData.expression=Portrait.expression(obj)
 for(let j of [-1,1]){
  // The cartilage folds around a concha; the lobe tucks under the cheek.
  let ear=group(head,([.132,.132,.132,.132,.142,.128,.137,.137][Portrait.slot(o)])*j,-.012,-.024)
  const N=mini?9:normal?13:20,rings=mini?[[0,.009],[.88,.022],[1,.011],[.71,-.006]]:[[0,.013],[.28,.012],[.44,.018],[.56,.017],[.68,.016],[.83,.023],[.94,.019],[1,.010],[.89,.000],[.42,-.010]]
  let ps=[],ix=[],uv=[]
  for(let k=0;k<rings.length;k++)for(let n=0;n<N;n++){
   let a=2*PI*n/N,[r,dep]=rings[k],u=sin(a),v=cos(a)
   let x=.82*dep+r*v*.004-r*u*.007,y=r*(v*.047+.004*u),z=r*(u*(.029+.004*v)-.011*v)
   uv.push(k>=rings.length-2?.018:.51+.47*r*u,k>=rings.length-2?.04:.5+.49*r*v)
   ps.push(...(SLAppearance.faceId(o)===12?SLAppearance.earPoint(x,y,z,j,r,v):[x*j,y,z]))
   if(k){let old=(k-1)*N+n,next=(k-1)*N+(n+1)%N;ix.push(old,next,old+N,old+N,next,next+N)}
  }
  let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(ps,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals()
  let km='ear'+Portrait.slot(o)
  if(!material.has(km)){
   const earMap=faceTexture(10+Portrait.slot(o)),earMat=new T.MeshPhongMaterial({map:earMap,side:T.DoubleSide,shininess:18,specular:0x0c0c0c})
   placeholderSkin(earMat,earMap,skin)
   material.set(km,earMat)
  }
  const em=new T.Mesh(g,material.get(km));ear.add(em)
  if(renderGl){
   let pts=[]
   for(let n=0;n<=16;n++){
    let a=n*PI/8,X=.057+.051*Math.sign(cos(a))*abs(cos(a))**(renderGl==1?1:.53)
    pts.push([j*X,.017+.031*Math.sign(sin(a))*abs(sin(a))**(renderGl==1?1:.61),.196-X*X*2.86])
   }
   seam(head,'#27292b',pts,.0042)
   seam(head,'#313335',[[.107*j,.022,.162],[.135*j,.024,.108],[.15*j,.031,.034],[.149*j,.042,-.032],[.14*j,.023,-.054]],.005)
  }
 }
 if(renderGl)seam(head,'#2a2b2a',[[-.008,.025,.195],[0,.028,.195],[.008,.025,.195]],.004)
 if(o.ojiLook)SLAppearance.decorate(T,head,renderGl===o.gl?o:{...o,gl:renderGl},{seam,ball,mini})
}
function cleanup(m){releaseCut(m);m.wardrobeGloves?.dispose();m.wardrobeFit?.dispose();m.wardrobeWrap?.dispose();m.wardrobeSandals?.dispose();m.wardrobeCuff?.dispose();m.wardrobeDetail?.dispose();releaseWardrobe(m);m.body.removeFromParent();m.body.traverse(part=>{if(part.isMesh&&!Object.values(geo).includes(part.geometry))part.geometry.dispose()})}
function animate(m,a,b,j,ko,pcShoulders=false){
 OjiSpecials.pose(m,a,ko,t)
 // Reset axes before applying the current pose, including a simulated fall.
 m.head.rotation.z=0
 for(let {arm,lower,leg,knee,ankle} of m.parts){
  arm.rotation.y=leg.rotation.y=ankle.rotation.y=0
  lower.rotation.set(0,0,0);knee.rotation.set(0,0,0)
 }
 let p=0,run=a.stagger>0||ko?0:min(1,hypot(a.vx,a.vz)*.25)
 const manualHold=typeof shoulderChargeView==='function'?shoulderChargeView(a):0
 let drive=a.pose||0,load=max(a.load||0,manualHold>0?.14+.39*manualHold:0),recoil=a.recoil||0,brace=a.guard?1:0
 const temper=(mode==='fight'||mode==='ko')&&rageActive(a)
 const stare=load*.93+drive+brace*.76+recoil*.75+(a.broken>0?.72:0)+(mode==="vs"?.78:mode==="fight"?.15:0)+(temper?.42:0)
 m.head.userData.expression?.(stare)
 let yaw=((mode==='fight')?.88:.61)*load-1.18*drive+.29*recoil
 let stride=sin(a.phase||0)*run*(1-.81*drive)-.29*load+.24*drive
 m.body.position.set(a.x,0,a.z);m.body.scale.set(1,m.o.cm/170,1)
 // v95: no light bands on the floor any more, so the bodies keep their own colours.
 m.body.rotation.y=Math.atan2(b.x-a.x,b.z-a.z)
 if(m.root.userData.roomExercise){m.root.position.z=0;m.root.userData.roomExercise=false}
 m.root.position.y=1.11-.135*load-.085*drive-.13*brace-.04*run+.018*cos((a.phase||0)*2)*run+.005*sin(t*3+j)-p*.81
 m.root.rotation.x=0
 m.root.rotation.y=-stride*.13+.105*load-.155*drive
 m.root.rotation.z=p*.32
 m.chest.rotation.order='ZXY'
 m.chest.rotation.x=.04+((mode==='fight')?.269:.16)*load+.246*drive-.24*recoil+.19*brace+.12*run*(1-drive)
 m.chest.rotation.y=yaw+stride*.21
 m.chest.rotation.z=.045*stride+.09*drive
 m.chest.position.y=0;m.chest.position.z=.058*drive-.059*load
 m.head.rotation.order='YXZ'
 m.head.rotation.x=-.055-m.chest.rotation.x*.29+.17*load+.09*drive+.065*min(1,stare)
 m.head.rotation.y=-yaw*.82
 m.head.position.x=-.066*drive;m.head.position.y=1.025-.025*drive
 m.head.position.z=.048+.007*drive
 m.knot.rotation.z=sin((a.phase||0)*1.5)*run*.2
 for(let {arm,leg,knee,lower,j,ankle} of m.parts){
 arm.rotation.x=j*stride*.74-(brace*.61)+j*.29*load+(j==1?.71:.09)*drive+.23*p
 arm.rotation.z=j*((m.o.shape==1?.19:.11)+p*1.56+.16*recoil+.075*drive)
 arm.position.y=.66+(j==1?.026:-.013)*drive
 arm.position.x=j*(.293+.026*drive)
 lower.rotation.x=-.24-run*.65*(1-drive)-.32*drive-.61*brace-.43*load
 leg.rotation.x=-j*stride*.68-.29*load-.38*brace-.31*drive-j*.15*drive
 leg.rotation.z=j*(.048+(brace+load)*.24+p*.39)
 knee.rotation.x=max(0,j*stride)*.74+.77*brace+.78*load+.58*drive
 ankle.rotation.x=-(knee.rotation.x+leg.rotation.x)*.94+max(0,j*stride)*.19
 ankle.rotation.z=-leg.rotation.z*.96
 }
 // Directional dodge gait: push off, place the leading foot, then bring the other shoe in.
 // This is only visual. The existing hitbox, dodge duration and movement direction are unchanged.
 if(a.evadePose>0&&a.stagger<=0&&!a.fling&&!a.down&&!a.broken&&!ko&&!a.guard&&!a.attack&&!(a.wind>.012)){
  const u=clamp(1-a.evadePose/.30,0,1),lateral=-Math.sign(a.evadeSide||0)
  const lead=lateral||1,left=clamp((u-.08)/.55,0,1),right=clamp((u-.46)/.51,0,1)
  const smooth=x=>x*x*(3-2*x),spread=smooth(left)-smooth(right)
  const push=sin(PI*clamp(u/.36,0,1)),place=sin(PI*left),follow=sin(PI*right)
  const land=sin(PI*clamp((u-.50)/.33,0,1)),blend=clamp(min(u+.06,1-u)*7,0,1)
  const mix=(a,b)=>a+(b-a)*blend
  m.root.position.y-=.061*push+.039*land
  m.root.rotation.z-=lateral*(.165*spread+.049*push)
  m.chest.rotation.x+=lateral?.028*push:-.085*spread
  m.chest.rotation.z+=lateral*.085*spread
  for(const {arm,leg,knee,lower,ankle,j} of m.parts){
   const first=j===lead,lift=first?place:follow
   const pitch=lateral?(first?-.07-.12*place:.065-.13*push+.17*follow):(first?.06+.41*spread-.033*place:-.095*push+.24*follow)
   const roll=j*.048+lateral*(first?.42*spread:-.15*push+.17*follow)
   leg.rotation.x=mix(leg.rotation.x,pitch);leg.rotation.z=mix(leg.rotation.z,roll)
   knee.rotation.x=mix(knee.rotation.x,.13+.47*lift+(first?.16*land:.13*push))
   ankle.rotation.x=mix(ankle.rotation.x,-.95*(leg.rotation.x+knee.rotation.x)+.13*lift)
   ankle.rotation.z=mix(ankle.rotation.z,-leg.rotation.z*.94)
   arm.rotation.x+=j*lead*(.16*spread+.12*follow);arm.rotation.z+=j*.11*push;lower.rotation.x-=.14*spread
  }
 }
 // A supporting shoe stays planted while the free leg makes a recovery step.
 if(a.stagger>0&&!a.fling){
  let u=a.recover,s=clamp(a.knock/10,.07,1.18),envelope=Math.sin(PI*Math.pow(u,.61)),catching=clamp((u-.44)*3.6,0,1)*Math.sin(PI*u)
  let steps=a.stepCount
  let slide=1-Math.exp(-3.6*a.duration),progress=(1-Math.exp(-u*3.6*a.duration))/slide
  let phase=progress*(steps+1),stride=steps?sin(phase*PI):0
  let total=a.knock*slide/3.6
  let lag=Math.sin(PI*clamp((u-.065)*1.52,0,1)),roll=a.twist*s
  m.chest.rotation.x+=s*(-.43*lag+.36*catching)
  m.root.rotation.z+=roll*envelope*.39
  m.chest.rotation.y+=roll*envelope*.62
  m.head.rotation.x+=s*(.25*lag-.12*catching)
  m.root.position.y-=s*.17*envelope
  for(let {arm,leg,knee,lower,j,ankle} of m.parts){
   let swing=Math.max(0,j*stride),lift=swing*.59
   arm.rotation.z+=j*(1.13+j*.25)*s*envelope
   arm.rotation.x+=s*envelope*(-.83+j*.64)+.32*stride*j
   lower.rotation.x-=.35*s*envelope
   // Alternate planted foot targets in the floor frame. Fold the knee to reach the ankle.
   let cycle=Math.floor(phase),lead=j==1?0:1,travel=total*progress
   let last=cycle-1-((cycle-1-lead+4)%2),next=last+2
   let f=clamp(phase-next,0,1),mix=f*f*(3-2*f)
   let stepAt=n=>n<0?0:Math.min(1,(n+1.38)/(steps+1))
   let landing=(stepAt(last)*(1-mix)+stepAt(next)*mix)*total
   let dz=clamp(travel-landing,-.54,.54)*Math.min(1,steps)
   let drop=clamp(m.root.position.y-.11-.145*sin(f*PI)*min(1,steps),.52,.993)
   let flex=Math.acos(clamp((drop*drop+dz*dz-.518*.518-.475*.475)/(2*.518*.475),-1,1))
   let blend=clamp(u*12,0,1)*clamp((1-u)*9,0,1)
   leg.rotation.x+=(-Math.atan2(dz,drop)-Math.atan2(.475*sin(flex),.518+.475*cos(flex))-leg.rotation.x)*blend
   knee.rotation.x+=(flex-knee.rotation.x)*blend
   leg.rotation.z=j*(.06+.16*s*envelope)
   ankle.rotation.x=-leg.rotation.x-knee.rotation.x+.23*swing
   ankle.rotation.z=-leg.rotation.z-m.root.rotation.z
  }
 }
 m.chest.position.y=0
 if(temper&&!a.fling){
  const take=clamp(a.load+.42*drive,.12,1)
  m.chest.rotation.x+=a.rageSwing?.21*take:.036
  m.chest.rotation.y+=a.rageSwing?.30*take:.042*sin(a.phase*.62)
  m.head.rotation.x+=a.rageSwing?.135*take:.045
  if(a.rageSwing)m.root.position.y-=.061*take
 }
 if((mode==='fight'||mode==='ko')&&!a.broken&&!a.fling&&a.ultLeft>0){
  // Body cues distinguish the techniques even without the optional particles.
  const kind=a.ultKind,k=clamp(a.load+.25*drive,0,1),bracePose=a.guard?1:0
  const beat=1-clamp((t-a.ultFx-.09)/.33,0,1)
  if(kind===0&&a.ultIsAttack){
   m.root.position.y-=.105*k;m.root.rotation.y+=.15*k
   m.chest.rotation.x+=.24*k;m.chest.rotation.y+=.24*k
   for(const it of m.parts){it.arm.rotation.z*=.64;it.lower.rotation.x-=.34*k}
  }else if(kind===1&&bracePose){
   m.root.position.y-=.07;m.chest.rotation.y+=.39;m.chest.rotation.x-=.12
   for(const it of m.parts){it.arm.rotation.z=it.j*(it.j===1?.31:.13);it.lower.rotation.x-=it.j===1?.59:.34}
  }else if(kind===2){
   const inhale=.014*(1+Math.sin(t*2.8))
   m.chest.position.y=inhale+.025*beat;m.chest.rotation.z+=.017
   if(!drive&&!load&&!a.guard){
    m.chest.rotation.x-=.30*beat
    m.head.rotation.x-=.14*beat+.04+inhale
    for(const it of m.parts){it.arm.rotation.z+=it.j*(.24+.1*it.j)*beat;it.lower.rotation.x-=.24*beat}
   }
  }else if(kind===3&&a.dash>0){
   m.root.rotation.z+=.19*a.side;m.chest.rotation.z+=.33*a.side;m.head.rotation.z-=.147*a.side
  }else if(kind===4){
   m.root.position.y-=.105+.115*beat;m.chest.rotation.x+=.15+.19*beat
   for(const it of m.parts){
    it.leg.rotation.z+=it.j*(.14+.09*beat);it.leg.rotation.x-=.16*beat
    it.knee.rotation.x+=.19+.39*beat;it.ankle.rotation.x-=.18*beat
    it.arm.rotation.z+=it.j*(.09+.12*beat);it.lower.rotation.x-=.21*beat
   }
  }else if(kind===5&&a.ultIsAttack){
   const second=a.ultStep===2
   m.chest.rotation.z+=(second?-.21:.12)*k
   m.root.rotation.y+=(second?-.22:.11)*k
   if(second){
    m.chest.rotation.y+=.36*load-.56*drive
    m.chest.rotation.x+=.18*drive
   }
  }
 }
 const shoulderBeat=mode==='fight'&&!a.fling&&(clash||stopForClashImpact())
 if(shoulderBeat){
  const pulse=clash ? .5+.5*sin(clash.age*13+j*.7) : .52
  const winner=!clash&&(clashImpact.lead===(j?'E':'P'))
  const loser=!clash&&!winner,lean=.105+.090*pulse+(winner?.15:loser?-.19:0)
  m.root.position.y-=.113+.033*pulse;m.chest.rotation.x+=lean
  m.chest.rotation.y+=(j?-.22:.22)+.035*sin((clash?.age||0)*7+j)+(winner?.115:0)
  // Lean through the ribs and legs, keeping the neck seated over the collar.
  m.head.rotation.x=clamp(m.head.rotation.x-.053-.025*pulse+(loser?.05:0),-.17,.20)
  m.chest.position.z+=clash?.055+.016*pulse:0
  m.head.position.x*=.72
  m.head.position.z-=.027+.013*pulse
  m.head.position.y+=.010
  const towardCamera=Math.atan2(camera.position.x-a.x,camera.position.z-a.z)
  const chestYaw=m.body.rotation.y+m.root.rotation.y+m.chest.rotation.y
  const glance=Math.atan2(sin(towardCamera-chestYaw),cos(towardCamera-chestYaw))
  m.head.rotation.y=pcShoulders?clamp(glance*.87,-.73,.73):
   clamp(m.head.rotation.y*.38+clamp(glance,-.30,.30)*.62,-.30,.30)
  if(pcShoulders)m.head.rotation.x-=.048
  m.head.rotation.z=clamp(m.head.rotation.z*.35,-.10,.10)
  m.head.userData.expression?.(.86+.17*pulse)
  if(loser)m.chest.rotation.z+=.145
  for(const it of m.parts){
   const front=it.j===(j?1:-1)
   it.arm.rotation.z+=it.j*.10;it.arm.rotation.x-=front?.14:.28
   it.lower.rotation.x-=front?.35:.58
   it.leg.rotation.x+=front?-.24:-.11
   it.knee.rotation.x+=(front?.42:.29)+.11*pulse
   it.ankle.rotation.x-=front?.18:.13
  }
 }
 if(a.broken>0&&!a.fling&&!a.down){
  // Weight falls onto the near knee, with the hand hanging rather than sticking out.
  const dip=clamp(a.broken/.45,0,1)*clamp((1.15-a.broken)*6,0,1)
  m.root.position.y-=.325*dip;m.root.rotation.z+=.24*dip
  m.chest.rotation.x+=.36*dip;m.chest.rotation.y+=.17*dip
  m.head.rotation.x+=.238*dip
  for(const {arm,leg,knee,ankle,lower,j} of m.parts){
    leg.rotation.x-=.56*dip
    leg.rotation.z+=(j===1?.20:-.064)*dip
    knee.rotation.x+=(j===1?1.34:.73)*dip
    ankle.rotation.x-=.29*dip
    arm.rotation.x-=(j===1?.36:.09)*dip
    lower.rotation.x-=(j===1?.82:.23)*dip
  }
 }
 if(a.fling)dynamics.apply(m,a.fling)
}
// Depth-buffered triangle renderer for browsers without WebGL.
const view=new T.Matrix4(),matrix=new T.Matrix4(),vertices=new Float32Array(50000),shades=new Float32Array(50000),normalMatrix=new T.Matrix3()
let pickBuffer,activePick=false,pickW=0,pickH=0
function cpuDraw(){
 const picking=mode==='home'&&activePick

 let width=layer.width,height=layer.height,buf=pixels.data
 depth.fill(Infinity);buf.fill(0)
 if(picking){if(pickW!==width||pickH!==height){pickW=width;pickH=height;pickBuffer=new Int16Array(width*height)};pickBuffer.fill(-1)}
 view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
 const paintMesh=o=>{
 if(!o.isMesh)return
 const depthOnly=!!o.userData.arenaDepthOnly
 let g=o.geometry,arr=g.attributes.position.array,ix=g.index.array,col=o.material.color
 const translucent=o.userData.softShadow

 matrix.multiplyMatrices(view,o.matrixWorld)
 let e=matrix.elements
 let cx=(1+e[12])*width/2,cy=(1-e[13])*height/2
 let sx=(Math.abs(e[0])+Math.abs(e[4])+Math.abs(e[8]))*width*.25,sy=(Math.abs(e[1])+Math.abs(e[5])+Math.abs(e[9]))*height*.25
 if(o.frustumCulled&&(cx< -sx||cy< -sy||cx>width+sx||cy>height+sy))return

 let smooth=!o.material.flatShading&&mode!='home'
 let normals=g.attributes.normal.array,ne=normalMatrix.getNormalMatrix(o.matrixWorld).elements
 for(let i=0;i<arr.length;i+=3){
 if(smooth){
 let a=normals[i],b=normals[i+1],d=normals[i+2],nx=ne[0]*a+ne[3]*b+ne[6]*d,ny=ne[1]*a+ne[4]*b+ne[7]*d,nz=ne[2]*a+ne[5]*b+ne[8]*d,il=1/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1)
 shades[i]=.64+.46*max(0,(-.58*nx+.72*ny+.51*nz)*il)+.27*max(0,(.78*nx+.35*ny-.48*nz)*il)
 }
 let x=arr[i],y=arr[i+1],z=arr[i+2]
 vertices[i]=cx+(e[0]*x+e[4]*y+e[8]*z)*width*.5
 vertices[i+1]=cy-(e[1]*x+e[5]*y+e[9]*z)*height*.5
 vertices[i+2]=e[2]*x+e[6]*y+e[10]*z+e[14]
 }
 let ancestor=o;while(ancestor.parent!==world)ancestor=ancestor.parent;let pid=ancestor.userData.personSlot??-1;let shade=ancestor.userData.shade||1;let base=col.getHex(),tex=o.material.map?.pixels,tw=o.material.map?.image?.width,th=o.material.map?.image?.height,uv=g.attributes.uv?.array,dye=g.attributes.color?.displayRgb
 for(let k=0;k<ix.length;k+=3){
 let a=ix[k]*3,b=ix[k+1]*3,d=ix[k+2]*3
 let x=vertices[a],y=vertices[a+1],z=vertices[a+2],ux=vertices[b]-x,uy=vertices[b+1]-y,uz=vertices[b+2]-z,vx=vertices[d]-x,vy=vertices[d+1]-y,vz=vertices[d+2]-z,det=ux*vy-uy*vx
 if(Math.abs(det)<.001||det>0&&o.material.side!==T.DoubleSide)continue
 let left=max(0,Math.ceil(x+min(0,ux,vx))),right=min(width-1,Math.floor(x+max(0,ux,vx))),top=max(0,Math.ceil(y+min(0,uy,vy))),bottom=min(height-1,Math.floor(y+max(0,uy,vy)))
 if(left>right||top>bottom)continue
 let nx=(uy*vz-uz*vy)*55*width*scale/W,ny=(uz*vx-ux*vz)*55*width*scale/W
 let lum=.75+.34*(-nx*.5-ny*.75-det*.54)/Math.sqrt(nx*nx+ny*ny+det*det)
 if(tex)lum=.92+lum*.12;if(o.material.side===T.DoubleSide)lum=.97;lum*=shade
 let palette=(o.userData.arenaVertexPalette||o.userData.wardrobeVertexPalette)&&dye
 let rr=(palette?255*dye[a]:base>>16)*lum,gg=(palette?255*dye[a+1]:(base>>8)&255)*lum,bb=(palette?255*dye[a+2]:base&255)*lum
 for(let j=top;j<=bottom;j++){
 let u=((left-x)*vy-(j-y)*vx)/det,v=((j-y)*ux-(left-x)*uy)/det
 for(let i=left;i<=right;i++,u+=vy/det,v-=uy/det){
 if(u<-.00001||v<-.00001||u+v>1.00001)continue
 let h=z+uz*u+vz*v,p=j*width+i
 if(h<depth[p]){
 if(depthOnly){depth[p]=h;continue}
 let q=p*4
 if(!translucent){depth[p]=h;if(picking)pickBuffer[p]=pid}
 if(tex){
 let m=ix[k]*2,n=ix[k+1]*2,l=ix[k+2]*2
 let U=uv[m]*(1-u-v)+uv[n]*u+uv[l]*v,V=uv[m+1]*(1-u-v)+uv[n+1]*u+uv[l+1]*v
 let off=4*(clamp(U*tw|0,0,tw-1)+clamp((1-V)*th|0,0,th-1)*tw),light=smooth?(.19+.86*(shades[a]+u*(shades[b]-shades[a])+v*(shades[d]-shades[a])))*shade:lum
 if(translucent){
  const f=o.material.opacity*tex[off+3]/255
  if(f>.004&&buf[q+3]>0){buf[q]=buf[q]*(1-f)+tex[off]*f;buf[q+1]=buf[q+1]*(1-f)+tex[off+1]*f;buf[q+2]=buf[q+2]*(1-f)+tex[off+2]*f}
  continue
 }
 if(dye){
  const w=1-u-v
  for(let channel=0;channel<3;channel++)buf[q+channel]=tex[off+channel]*light*(dye[a+channel]*w+dye[b+channel]*u+dye[d+channel]*v)
 }else{buf[q]=tex[off]*light;buf[q+1]=tex[off+1]*light;buf[q+2]=tex[off+2]*light}
 }else{let mult=smooth&&o.material.side!==T.DoubleSide?(.17+.83*(shades[a]+u*(shades[b]-shades[a])+v*(shades[d]-shades[a]))*shade/lum):1

 buf[q]=rr*mult;buf[q+1]=gg*mult;buf[q+2]=bb*mult}buf[q+3]=255}
 }
 }
 }
 }
 if(picking&&diorama){
  diorama.root.traverseVisible(paintMesh)
  for(const m of front)m.body.traverseVisible(paintMesh)
 }else if(arenaRoot?.visible&&arena?.floorMask){
  const mask=arena.floorMask
  paintMesh(mask)
  world.traverseVisible(mesh=>{if(mesh!==mask)paintMesh(mesh)})
 }else world.traverseVisible(paintMesh)
 software.putImageData(pixels,0,0)
}
function init(){
 if(ready)return
 ready=true
 geo.box=new T.BoxGeometry(1,1,1);geo.ball=new T.SphereGeometry(.5,10,7);geo.tube=new T.CylinderGeometry(.5,.5,1,10)
 let rim=new T.DirectionalLight(0xbddcff,1.18);rim.position.set(6,4,-6);world.add(rim);let sky=new T.HemisphereLight(0xe6f1ff,0xc1af9a,1.62),sun=new T.DirectionalLight(0xffecd3,2.42)
 sun.position.set(-4,9,4);world.add(sky,sun)
 // v84: on a phone in 「端末に合わせる」, skip the 4x edge smoothing pass (MSAA);
 // it is one of the costliest parts of each 3D frame on phone GPUs.
 let aa=true;try{aa=!(OjiOptions.get().quality==='auto'&&typeof OjiDesk!=='undefined'&&!OjiDesk.large())}catch{}
 try{let ctx=layer.getContext('webgl2',{alpha:true,antialias:aa});if(ctx)gl=new T.WebGLRenderer({canvas:layer,context:ctx,alpha:true,antialias:aa})}catch{}
 if(!gl)software=layer.getContext('2d')
}
function ensureStation(){
 if(stationReady)return
 floorPlan();station();stationReady=true
 // v95: the floor is finished at once (no late swap during a bout). The slow per-pixel
 // pass with the diagonal light bands, grain and scratches is retired.
 ageFloor()
}
// v96: 通行人. Their models are made when they first appear and stay hidden otherwise.
let walkerPawns=[]
function reset(){
 init()
 if(matchVenue!=='underground'||typeof SLunderground==='undefined')ensureStation()
 if(diorama)diorama.root.visible=false
 for(let p of pawns)cleanup(p)
 pawns=[makeMan(P.o),makeMan(E.o)]
 for(const m of walkerPawns)if(m)cleanup(m)
 walkerPawns=[]
 focusX=focusZ=0;scale=26;angle=.29;elev=.98
}
const topOfHead=new T.Vector3(),projectedHair=new T.Vector3()
const clashInk=document.createElement('canvas')
let lastGaugeData=null,inkFor=null,inkCtx=null,finishInkPoint=null
function rimTone(n){return n<=STANCE_DANGER?'red':n<66?'yellow':'green'}
function barDye(n,bright=false){
 // Preserve the exact danger thresholds and symmetric depletion; only the paint is new.
 let a,b,q
 if(n<=STANCE_DANGER){a=bright?[245,120,107]:[165,55,60];b=bright?[255,166,122]:[200,81,63];q=clamp(n/STANCE_DANGER,0,1)}
 else if(n<64){a=bright?[255,167,116]:[195,80,63];b=bright?[253,219,139]:[180,135,68];q=(n-STANCE_DANGER)/(64-STANCE_DANGER)}
 else{a=bright?[113,183,237]:[29,92,166];b=bright?[144,220,251]:[37,133,210];q=clamp((n-64)/36,0,1)}
 return 'rgb('+a.map((v,i)=>Math.round(v+(b[i]-v)*q)).join(',')+')'
}
function barClip(width,h,tip){
 c.beginPath();c.moveTo(-width+tip,-h);c.lineTo(width-tip,-h);c.lineTo(width,0);c.lineTo(width-tip,h);c.lineTo(-width+tip,h);c.lineTo(-width,0);c.closePath()
}
function stanceBar(a,x,y,half,isEnemy){
 const red=a.bal<=STANCE_DANGER,broken=a.broken>0||a.down,hh=isEnemy?3.4:4.6,wing=half*clamp(a.bal/100,0,1),echo=half*clamp(a.bruise/100,0,1)
 const notch=half*STANCE_DANGER/100
 const elapsed=t-(a.meterHitAt??-50), impact=elapsed>=0&&elapsed<.30, hit=impact?1-elapsed/.30:0
 const beforeWing=impact?half*clamp(a.meterWas/100,0,1):wing
 move(x,y)
 barClip(half+6,hh+4.8,4.3);c.fillStyle='#081a2aef';c.fill()
 c.strokeStyle=a.guard?(isEnemy?'#ffb39ae8':'#aee2ffe8'):broken?'#fc9d80e4':red?'#d78774ce':'#739fbbcf';c.lineWidth=isEnemy?.83:1.05;c.stroke()
 const track=c.createLinearGradient(0,-hh-1,0,hh+1)
 track.addColorStop(0,'#102532');track.addColorStop(.5,'#213d54');track.addColorStop(1,'#2b4457')
 barClip(half+1,hh+.75,2.5);c.fillStyle=track;c.fill()
 if(echo-wing>1.22){barClip(echo,hh-.26,min(2.6,echo*.17));c.fillStyle=broken?'#ffac7c57':'#a8d0ed64';c.fill()}
 if(impact&&beforeWing-wing>.14){
  // Shows only the portion actually chipped, not the swing or old silhouette.
  const brightness=(a.meterGuarded?.56:.68)*hit
  c.save();c.globalAlpha=brightness
  for(const side of [-1,1]){
   const xx=side*(wing+beforeWing)*.5
   line('#f1b17b',hh*1.47,side*wing,0,side*beforeWing,0)
   line(a.meterGuarded?'#fff1bc':'#ffd8ad',1.2,xx,-hh+1.25,xx,hh-1.25)
  }
  c.restore()
 }

 if(wing>.1){
  const fill=c.createLinearGradient(0,-hh,0,hh)
  fill.addColorStop(0,barDye(a.bal,true));fill.addColorStop(.46,barDye(a.bal,true));fill.addColorStop(1,barDye(a.bal))
  barClip(wing,hh-.47,min(2.7,wing*.26));c.fillStyle=fill;c.fill()
  line(red?'#fff1ce6c':'#d4f3ffc1',.72,-max(0,wing-3.5),-hh+1.08,max(0,wing-3.5),-hh+1.08)
 }
 for(const side of [-1,1]){
  const n=notch*side,x1=(half+3)*side
  // The two small bright cuts indicate actual chip or block; no printed values.
  if(impact&&beforeWing-wing>.14){
   const end1=side*clamp(wing,2,half)
   c.save();c.globalAlpha=.89*hit
   const accent=a.meterGuarded?'#ffe0a3':'#ffb281'
   line('#372821',2.65,end1,-hh-2,end1,-hh-6)
   line(accent,1.34,end1,-hh-2,end1,-hh-6)
   line('#372821',2.65,end1,hh+2,end1,hh+6)
   line(accent,1.34,end1,hh+2,end1,hh+6)
   c.restore()
  }
  // Two etched danger thresholds, no printed values or arrow-shaped labels.
  line(red?'#f8c38dd9':'#83adcbce',.89,n,-hh-3.11,n,-hh+.33)
  line(red?'#f8c38dd9':'#83adcbce',.78,n,hh+2.8,n,hh+.49)
  line('#a7cce579',.94,x1,0,x1-side*1.7,0)
  if(!isEnemy){
   line('#9dc9e944',.66,side*8,hh+2.8,side*(notch-2),hh+2.8)
   line('#a5c7e358',.76,side*(notch+4),hh+2.8,side*(half-1),hh+2.8)
  }
 }
 // Fixed origin and independent graduated marks make the two moving edges legible.
 for(let i=-4;i<=4;i++){
  if(i===0)continue
  const tick=half*i/5
  line('#0b1c30a6',.67,tick,hh-2.5,tick,hh-.63)
 }
 line(broken?'#f4bb9f':'#e5f5ff',isEnemy?.98:1.37,0,-hh-2.39,0,hh+2.42)
 if(broken)for(let k=-3;k<=3;k++)line('#ffc3944f',.65,k*2.1-1.3,hh-.24,k*2.1+1.1,-hh+.24)
 end()
 return {mid:x,y,outer:[x-half-6,x+half+6],fill:[x-wing,x+wing],value:a.bal,color:rimTone(a.bal),readingOnly:true,hitCue:hit,guarded:Boolean(impact&&a.meterGuarded)}
}
function desktopEnemyPosture(){
 if(H/W>=.70||!OjiDesk.large())return null
 // Keep the opponent below the clock, names and optional tournament strip.
 // Canvas screen-space; independent of camera, stance, opponent and render scale.
 return {x:W*.5,y:Math.max(H*.20,fightHudLimit+15),k:50}
}
function postureMarks(ko,pos=null){
 lastGaugeData=null
 if(clash||ko&&(age>.33||globalThis.OjiFinish?.busy?.()))return
 const cap=pawns[1].head
 cap.getWorldPosition(topOfHead)
 // Consider the top and the front of the skull; a top camera projects the top differently than the shoulders.
 projectedHair.copy(topOfHead)
 topOfHead.y+=.253
 projectedHair.y+=.12;projectedHair.z-=.17;projectedHair.project(camera);topOfHead.project(camera)
 let offset=overhead?16:13,topmost=min(projectedHair.y*-1,topOfHead.y*-1)
 const fixed=desktopEnemyPosture()
 const y=fixed?.y??clamp(H*(1+topmost)*.5-offset,max(87,fightHudLimit+13),H-106)
 const k=fixed?.k??clamp(scale*.62+24,42,54),pad=k+9
 const x=fixed?.x??clamp(W*(1+topOfHead.x)*.5,pad,W-pad)
 // The player's lower lane is unchanged; only mobile tracks the opponent's head.
 const by=playerMeterY||H*.925
 if(!ko){
  // Text does not change the conserved numbers or the geometry of either bar.
  rect(49,by-7,48,14,'#0b1e2ce8');txt('体幹',74,by+.3,11,'#e1f3ff',0)
 }
 let info={player:stanceBar(P,W*.5,by,103,false),enemy:null,top:H*(1+topmost)*.5,headX:W*(1+topOfHead.x)*.5,sample:0}
 if(!E.fling)info.enemy=stanceBar(E,x,y,k,true)
 // v79: screen span of both fighters so the first-fight guide can keep its panel off them.
 if(pos)info.bodies=[P,E].map(o=>{const [hx,hy]=pos(o.x,o.z,2.11),[fx,fy]=pos(o.x,o.z,0);return {x:(hx+fx)*.5,top:min(hy,fy),bottom:max(hy,fy)}})
 lastGaugeData=info
}
function quietGrade(ctx){
 // Grade the scene only, never the HUD. Amber at the edge of the pools of station light.
 let edge=ctx.createRadialGradient(210,H*.54,Math.min(146,H*.21),212,H*.51,Math.max(H*.68,299))
 edge.addColorStop(0,'#161f2000');edge.addColorStop(.57,'#121c2125');edge.addColorStop(1,'#090f17ca')
 rect(0,0,W,H,edge)
 let bottom=ctx.createLinearGradient(0,H*.71,0,H)
 bottom.addColorStop(0,'#0b131900');bottom.addColorStop(1,'#090c13b8')
 rect(0,H*.71,W,H*.29,bottom)
 let glare=ctx.createLinearGradient(0,0,0,H*.31)
 glare.addColorStop(0,'#18222267');glare.addColorStop(1,'#121a1c00')
 rect(0,0,W,H*.31,glare)
}
function rageMark(x,y,r,angle,strength){
 c.save();c.translate(x,y);c.rotate(angle);c.lineCap='round'
 c.globalAlpha=strength
 for(let m=0;m<4;m++){
  c.rotate(PI*.5)
  c.beginPath();c.moveTo(-r*.54,-r*.24);c.quadraticCurveTo(-r*.30,-r*.27,-r*.25,-r*.55)
  c.strokeStyle='#4a1b1b';c.lineWidth=3.3;c.stroke()
  c.strokeStyle='#ff5144';c.lineWidth=2.02;c.stroke()
  c.globalAlpha=strength*.93
 }
 c.restore()
}
function temperVis(a,pos,quiet){
 if(!a||a.fling||a.down)return
 const awake=rageActive(a),birth=t-(a.rageFx??-50)
 if(!awake)return
 const [hx,hy]=pos(a.x,a.z,2.11),[cx,cy]=pos(a.x,a.z,1.56)
 const q=clamp(birth,0,1)
 const facing=a===P?E:P,dx=facing.x-a.x,dz=facing.z-a.z
 const [u,v]=pos(a.x+dx*.10,a.z+dz*.10,2.11)
 const sign=u<hx?-1:1
 if(awake){
  // Local warm bloom on the upper body, not a red floor ring or a screen tint.
  // The permanent perk does not blink; reduced motion keeps one steady mark.
  const permanent=a.specialty===1,first=!permanent?clamp(1-q/.38,0,1):0
  const bodyShade=c.createRadialGradient(cx,cy+8,5,cx,cy+10,34+7*first)
  bodyShade.addColorStop(0,'rgba(255,76,64,'+(.13+.115*first)+')')
  bodyShade.addColorStop(.62,'rgba(239,60,47,'+(.105+.06*first)+')')
  bodyShade.addColorStop(1,'rgba(228,48,39,0)')
  c.save();c.fillStyle=bodyShade
  c.beginPath();c.ellipse(cx,cy+10,29+6*first,37+8*first,0,0,PI*2);c.fill();c.restore()
  if(!clash&&!stopForClashImpact()){
   const firstY=hy+1
   if(quiet||permanent){
    rageMark(hx-sign*26,firstY+2,13.0,sign*-.16,.84)
   }else{
    const stage=(t*1.82+a.o.seed*.11)%1,mix=.5-.5*cos(stage*PI*2)
    rageMark(hx-sign*(26+4*mix),firstY-2*mix,12.2+2.9*mix,sign*-.16,.71+.18*mix)
    if(first>.10||mix<.47)rageMark(hx+sign*22,firstY+16,9.15+first,.14*sign,.35+.42*max(first,1-mix))
   }
  }
  if(!quiet&&q<.52){
   const p=q/.52
   for(let i=0;i<3;i++)oval(hx+sign*(9+13*p+i*4),hy+7-10*p+i*2,1.8+i+3*p,1.7+i*.42+2*p,'rgba(255,212,174,'+((1-p)*(.30-i*.05))+')')
  }
 }
}
function actVis(a,pos,quiet){
 const kind=a.ultKind,hue=ultimates[kind]?.color
 if(!hue)return
 const [x,y]=pos(a.x,a.z,1.39),[floorX,floorY]=pos(a.x,a.z,.09),elapsed=t-a.ultFx,held=a.ultLeft>0
 if(!held&&(elapsed>.68||elapsed<0))return
 if(quiet&&elapsed>.22)return
 const q=clamp(elapsed/.56,0,1),m=quiet?.56:1
 c.save()
 const setAlpha=f=>c.globalAlpha=clamp(f*m,0,1)
 if(kind===0){
  if(a.ultIsAttack&&a.dash>0||elapsed<.58){
   setAlpha(.38*(1-q)+.17)
   for(let i=0;i<7;i++){
    const d=(i-3.0)*7+q*15
    line(hue,1.2+.7*(i%2),x+d,y+21+q*20,x+d+Math.sign(a.vx)*(.9+q)*24,y+6-q*12)
   }
  }
 }else if(kind===1){
  if(a.ultReturned&&elapsed<.63&&!held){
   setAlpha(.67*(1-q));const r=12+39*q
   for(let i=0;i<5;i++){let a1=i*1.37;line(hue,1.8*(1-q)+.6,x+Math.cos(a1)*r,y+Math.sin(a1)*r*.56,x+Math.cos(a1)*(r+10),y+Math.sin(a1)*(r+10)*.56)}
  }else if(held){
   setAlpha(.31+.19*Math.sin(min(1,elapsed*5)*PI))
   line(hue,1.36,x-15,y+14,x-8,y+3,x+8,y+3,x+13,y+13)
  }
 }else if(kind===2){
  if(held){
   const a1=(t*.73)%1;setAlpha(.23+.33*(1-a1))
   for(let i=0;i<4;i++){const xx=x-12+i*8+(i%2)*3,dy=(a1+i*.23)%1;line(hue,1.3,xx,y+18-38*dy,xx+1.74,y+12-38*dy)}
   if(elapsed<.42){
    const u=clamp(elapsed/.42,0,1)
    for(const dir of [-1,1]){
     const ox=x+dir*(14+8*u),oy=y+13-33*u
     setAlpha(.61*(1-u));line('#1f302d',3.6,ox-dir*4,oy+10,ox,oy,ox+dir*3,oy-9)
     setAlpha(.9*(1-u));line(hue,1.6,ox-dir*4,oy+10,ox,oy,ox+dir*3,oy-9)
    }
   }
  }
 }else if(kind===3){
  setAlpha(.45*(1-q)+.09)
  for(let i=0;i<4;i++){const dx=a.side*(i+1)*(5+q*10);line(hue,1.35-.16*i,x-dx,y+9+i*3,x-dx-a.side*(17+q*15),y+13+i*3)}
 }else if(kind===4){
  if(held){
   const u=clamp(elapsed/.48,0,1)
   for(const dir of [-1,1]){
    const x1=floorX+dir*(14+4*u), y1=floorY+7
    setAlpha(.34+.54*(1-u));line('#281e1b',3.8,x1-dir*3,y1,x1+dir*11,y1+2,x1+dir*16,y1+8)
    setAlpha(.35+.55*(1-u));line(hue,1.3,x1-dir*3,y1,x1+dir*11,y1+2,x1+dir*16,y1+8)
   }
  }
 }else if(kind===5){
  setAlpha(.28+.25*(1-q))
  const active=a.ultStep>1?2:1
  for(let i=0;i<active;i++){
   const off=i?-14:11,y0=y+(i?5:2)
   line(hue,1.64,x+off+7,y0-11,x+off,y0+10)
  }
 }
 c.restore()
}
function guardFloor(a,i){
 if(!a.guard||a.broken>0||a.down||a.fling)return
 const rgb=i?'248,102,83':'117,208,244'
 c.save()
 for(const [r,alpha,w] of [[.82,.57,.043],[.705,.34,.025]]){
  c.strokeStyle='rgba('+rgb+','+alpha+')';c.lineWidth=w
  c.beginPath();c.arc(a.x,a.z,r,0,2*PI);c.stroke()
 }
 c.restore()
}
function guardRise(a,i,pos,quiet){
 if(!a.guard||a.broken>0||a.down||a.fling)return
 const rgb=i?'250,115,93':'133,222,252',edge=i?'#ffc1a8':'#d5f5ff'
 const origin=clamp(1-(t-(a.guardBorn??t-1))/.21,0,1),opening=quiet?min(origin,.52):origin
 for(let n=0;n<(quiet?4:6);n++){
  const theta=(n+.07)*PI/3
  const dx=.775*cos(theta),dz=.775*sin(theta)
  const h=.61+.48*opening+.15*(.5+.5*sin((quiet?0:t)*6+n*.9))
  const [x,y]=pos(a.x+dx,a.z+dz,.025),[x2,y2]=pos(a.x+dx*.89,a.z+dz*.89,h)
  const g=c.createLinearGradient(x,y,x2,y2)
  g.addColorStop(0,'rgba('+rgb+','+(.25+.16*opening)+')')
  g.addColorStop(.26,'rgba('+rgb+','+(.20+.21*opening)+')')
  g.addColorStop(.66,'rgba('+rgb+','+(.095+.2*opening)+')')
  g.addColorStop(1,'rgba('+rgb+',0)')
  const w=3.35+2.5*opening
  c.fillStyle=g;c.beginPath();c.moveTo(x-w,y);c.lineTo(x+w,y);c.lineTo(x2+1.55,y2);c.lineTo(x2-1.4,y2);c.closePath();c.fill()
  line(edge,(quiet?.72:.86),x-2.4,y,x+2.3,y)
  if(opening>.08){
   c.save();c.globalAlpha=.52*opening
   line(edge,1.2,x,y,x+(x2-x)*.55,y+(y2-y)*.55)
   c.restore()
  }
 }
}
function localStrike(pos,quiet){
 if(!hitFx)return
 const f=hitFx,elapsed=t-f.t,mutual=f.kind==='mutual'||f.kind==='clash',guarded=f.kind==='guard'
 const life=mutual?.285:.22,q=clamp(elapsed/life,0,1)
 if(elapsed<0||elapsed>life)return
 const [x,y]=pos(f.x,f.z,1.52),[nextX,nextY]=pos(f.x+f.dx*.24,f.z+f.dz*.24,1.52)
 const axis=Math.atan2(nextY-y,nextX-x),radius=mutual?29:21
 if(guarded){
  // The bent brace sends the luminous edge and short chips back toward the attacker.
  const back=axis+(f.deflected>0?PI:0),color=f.deflected<0?'#86dafe':'#ffad86',s=(quiet?.79:1)
  const w=(9+q*19)*s,h=(11+q*12)*s
  c.save();c.translate(x,y);c.rotate(back);c.globalAlpha=(1-q)**1.25
  c.lineJoin='round';c.lineCap='round'
  c.beginPath();c.moveTo(-w*.15,-h);c.quadraticCurveTo(w*.78,0,-w*.15,h)
  c.lineWidth=5.2*(1-q)*s+.7;c.strokeStyle=color;c.stroke()
  c.lineWidth=(2.1-1.25*q)*s;c.strokeStyle='#fff8df';c.stroke()
  for(let i=0;i<(quiet?3:5);i++){
   const k=i/(quiet?2:4)*2-1,xx=w*(.62+q*.9)*(1-.38*Math.abs(k)),yy=k*h*(.53+.68*q)
   line(i%2===0?'#fff8df':color,1.6-1.05*q,xx,yy,xx+6.5*(1-q)*s,yy+k*2.5*s)
  }
  c.restore()
  return
 }
 const r=(5+q*radius)*(quiet?.76:1),alpha=(1-q)*(quiet?.80:1)
 const hue=guarded?'#ecc186':mutual?'#ffcb7e':'#f8d5a0'
 c.save()
 c.globalAlpha=alpha
 if(!quiet&&q<.53){
  const arm=(mutual?15:11)*(1-.58*q),ux=cos(axis)*arm,uy=sin(axis)*arm
  const vx=-sin(axis)*arm*.29,vy=cos(axis)*arm*.29
  poly('#fce7bf',0,x+ux,y+uy,x+vx,y+vy,x-ux*.68,y-uy*.68,x-vx,y-vy)
 }
 const rays=quiet?5:mutual?11:guarded?6:8
 for(let i=0;i<rays;i++){
  const n=i*2.399+axis
  const weight=(.62+.38*((i*7)%11)/10),ry=sin(n)*.82,rx=cos(n)
  const a1=r*weight,len=(mutual?10:7)*(1-q*.68)*(i%3===1?.56:1)
  line(i%3===0?'#fff5d9':hue,Math.max(.65,2.05*(1-q)),x+rx*a1,y+ry*a1,x+rx*(a1+len),y+ry*(a1+len))
 }
 c.restore()
}

function clashPressure(pos,calm){
 const a=clash,ux=a.x,uz=a.z,[x,y]=pos(a.midX,a.midZ,1.59)
 const [xf,yf]=pos(a.midX+.30*ux,a.midZ+.30*uz,1.59)
 const axis=Math.atan2(yf-y,xf-x)
 const p=clamp((a.age-a.pressAt)/.34,0,1)
 const tension=.18+.56*abs(a.pos)+.19*(1-p)
 c.save();c.translate(x,y);c.rotate(axis)
 // Small, opposing crescents stay at the shoulder line, well clear of the portraits.
 const ab=calm?.47:1
 for(let i=0;i<2;i++){
  const q=calm?.43:(a.age*(1.35+i*.26)+i*.52)%1
  const lift=9+q*(15+5*i),r=11+q*(23+4*i)
  c.globalAlpha=(.68+tension*.34)*(1-q)*ab
  for(const dir of [-1,1]){
   c.beginPath();c.moveTo(dir*r, -lift)
   c.bezierCurveTo(dir*(r+5),-lift*.43,dir*(r+4),lift*.36,dir*(r-4),lift)
   c.strokeStyle='#3a2b2a';c.lineWidth=2.9;c.stroke()
   c.strokeStyle=dir===1?'#ffcf92':'#ffe8ca';c.lineWidth=1.44;c.stroke()
  }
 }
 // A stroke from the real press (not input that was rejected). No large flicker.
 if(p<1&&!calm){
  const sign=a.pressSide||1,alpha=(1-p)*(.48+.25*tension)
  c.globalAlpha=.35*alpha
  oval(sign*(4+17*p),0,17+22*p,4.5+5*p,'#e7c493')
  c.globalAlpha=alpha
  for(let j=-2;j<=2;j++){
   const xx=sign*(10+24*p+abs(j)*3.4), yy=j*(4.3+3*p)
   line('#272325',2.7,xx-sign*6,yy*.5,xx+sign*(9-3*p),yy)
   line(j===0?'#ffe8bf':'#eaba86',j===0?1.76:1.08,xx-sign*6,yy*.5,xx+sign*(9-3*p),yy)
  }
  if(p<.68){
   c.globalAlpha=(1-p/.68)*.72
   for(let n=0;n<7;n++){
    const dir=n%2?-1:1,jitter=(n*9%13)*.073
    const vx=dir*(5+26*p)*(1+jitter),vy=(n-3)*(3+2.7*p)
    line(n%3===0?'#fff0d5':'#f6bc87',n%2?1.05:1.8,vx,vy,vx+dir*(4-3*p),vy*.92)
   }
  }
 }
 c.restore()
}
const finishPlate=document.createElement('canvas'),finishFigs=document.createElement('canvas')
let finishFor=null
function grabFinish(f){
 if(finishFor===f.shot)return {plate:finishPlate,figs:finishFigs}
 const w=Math.min(840,layer.width),h=Math.max(1,Math.round(layer.height*w/layer.width))
 finishPlate.width=w;finishPlate.height=h;finishPlate.getContext('2d').drawImage(cv,0,0,w,h)
 const only=new Set(pawns.map(o=>o.body)),saved=[]
 for(const o of world.children)if(o.visible&&!o.isLight&&!only.has(o)){saved.push(o);o.visible=false}
 try{
  if(gl)gl.render(world,camera);else cpuDraw()
  finishFigs.width=w;finishFigs.height=h
  const g=finishFigs.getContext('2d',{willReadFrequently:true});g.clearRect(0,0,w,h);g.drawImage(layer,0,0,w,h)
 }finally{for(const o of saved)o.visible=true}
 finishFor=f.shot;return {plate:finishPlate,figs:finishFigs}
}
function captureClashInk(f,w,h,x,y,finish=false){
 if(inkFor===f&&clashInk.width===w&&clashInk.height===h)return true
 const only=new Set(pawns.map(o=>o.body)),saved=[]
 for(const o of world.children)if(o.visible&&!o.isLight&&!only.has(o)){saved.push(o);o.visible=false}
 try{
  if(clashInk.width!==w||clashInk.height!==h){clashInk.width=w;clashInk.height=h}
  inkCtx=inkCtx||clashInk.getContext('2d');if(!inkCtx)return false
  if(gl)gl.render(world,camera);else cpuDraw()
  inkCtx.setTransform(1,0,0,1,0,0);inkCtx.clearRect(0,0,w,h)
  inkCtx.globalCompositeOperation='source-over';inkCtx.drawImage(layer,0,0,w,h)
  inkCtx.globalCompositeOperation='source-in';inkCtx.fillStyle=finish?'#130f12':'#131719';inkCtx.fillRect(0,0,w,h)
  if(!finish){
   inkCtx.setTransform(w/W,0,0,h/H,x*w/W,(y-14)*h/H);inkCtx.scale(1,1.04)
   const falloff=inkCtx.createRadialGradient(0,0,20,0,0,109)
   falloff.addColorStop(0,'#ffffff');falloff.addColorStop(.53,'#ffffffe1');falloff.addColorStop(1,'#ffffff00')
   inkCtx.globalCompositeOperation='destination-in';inkCtx.fillStyle=falloff;inkCtx.fillRect(-W,-H,W*2,H*2)
  }
  inkCtx.setTransform(1,0,0,1,0,0);inkCtx.globalCompositeOperation='source-over';inkFor=f;return true
 }finally{for(const o of saved)o.visible=true}
}
function clashFinisher(pos,calm,w,h){
 const f=clashImpact,et=t-f.t,life=calm?.22:.33
 if(et<0||et>life)return
 const [x,y]=pos(f.x,f.z,1.59),[x1,y1]=pos(f.x+.31*f.dx,f.z+.31*f.dz,1.59)
 const axis=Math.atan2(y1-y,x1-x)
 // Tapered local ink and a cached mask of the actual 3D shoulders, not screen inversion.
 // The black/white frame is one shot; the rest is a dissipating ripple.
 if(!calm&&et<.060){
  captureClashInk(f,w,h,x,y)
  const alpha=1-clamp((et-.035)/.025,0,1)
  c.save()
  const ink=c.createRadialGradient(x,y-2,9,x,y-2,103)
  ink.addColorStop(0,'#edece2');ink.addColorStop(.53,'#afb4a8b2');ink.addColorStop(1,'#767b7300')
  c.globalAlpha=.59*alpha;rect(x-115,y-115,230,230,ink)
  c.globalAlpha=.94*alpha;c.drawImage(clashInk,0,0,W,H);c.restore()
  c.save();c.translate(x,y);c.rotate(axis);c.globalAlpha=.9*alpha
  poly('#212628',0,-45,7,-14,-3,7,-3,33,-27,27,-6,65,-10,26,5,11,5,-13,20,-8,9)
  poly('#efede1',0,-31,6,-12,-1,8,-1,32,-24,19,-3,56,-8,23,3,10,3,-11,16,-4,5)
  for(let i=0;i<6;i++){
   const yy=(i-2.5)*9.4,from=(i%2?-26:30)
   line(i%2?'#1d2225':'#f1eee3',i%2?1.64:.95,from,yy*.48,from+(i%2?-1:1)*(17+abs(i-2)*7),yy)
  }
  c.restore()
 }
 const q=et/life,z=calm?.54:1
 c.save();c.translate(x,y);c.rotate(axis)
 const speed=9+q*35*z
 for(let k=0;k<(calm?1:2);k++){
  const rr=speed+4+k*6
  const off=rr*(.55+k*.32), yy=rr*(.43+k*.12)
  c.globalAlpha=(1-q)**1.18*(k?.46:.71)*z
  c.beginPath();c.moveTo(off-10,-yy);c.quadraticCurveTo(off+rr*.50,-yy*.40,off+5,yy*.72)
  c.lineWidth=k?2.6:4.1;c.strokeStyle='#242223';c.stroke()
  c.lineWidth=k?1.05:1.55;c.strokeStyle=k?'#e7c79d':'#fff5d8';c.stroke()
 }
 if(!calm){
  for(let i=0;i<10;i++){
   const b=(i-4.5)*.165,r=14+q*(65+(i*11%19))
   const xx=r*cos(b),yy=r*sin(b)*.61
   c.globalAlpha=(1-q)**1.3*(i%2?.62:.83)
   line(i%3===0?'#fcf2d7':'#e3b88c',i%3===0?1.5:1.03,xx-9*(1-q),yy*.81,xx,yy)
  }
 }
 c.restore()
}
function chargedShoulderVis(a,pos,quiet){
 const held=shoulderChargeView(a)
 if(!held)return
 const q=clamp((held-.16)/.84,0,1),grow=q*q*(3-2*q)
 const [x,y]=pos(a.x,a.z,.016),r=clamp(scale*.89,29,63),flat=clamp(sin(elev),.21,1)
 c.save();c.translate(x,y);c.scale(1,flat)
 // The rim gives the destination; a filled disc grows outwards and brightens under the shoes.
 c.beginPath();c.arc(0,0,r,0,PI*2)
 c.strokeStyle='rgba(248,195,100,'+(.50+.39*q)+')';c.lineWidth=1.65+1.10*q;c.stroke()
 const fillR=r*(.091+.908*grow),g=c.createRadialGradient(0,0,0,0,0,fillR)
 g.addColorStop(0,'rgba(255,228,138,'+(.48+.24*q)+')')
 g.addColorStop(.73,'rgba(238,172,65,'+(.31+.25*q)+')')
 g.addColorStop(1,'rgba(255,211,97,'+(.29+.37*q)+')')
 c.beginPath();c.arc(0,0,fillR,0,PI*2);c.fillStyle=g;c.fill()
 const outer=c.createRadialGradient(0,0,r*.98,0,0,r*1.22)
 outer.addColorStop(0,'rgba(255,203,82,'+(.08+.21*q)+')');outer.addColorStop(1,'rgba(255,176,43,0)')
 c.beginPath();c.arc(0,0,r*1.22,0,PI*2);c.fillStyle=outer;c.fill()
 if(q>=.999&&!quiet){
  c.beginPath();c.arc(0,0,r+3.4,0,PI*2);c.strokeStyle='#ffe9a3ac';c.lineWidth=1.1;c.stroke()
 }
 c.restore()
}
// One actual animated-body silhouette per clean dodge, composed at a small size.
const dodgeInk=document.createElement('canvas')
let dodgeInkCtx=null,dodgeInkPose=null
function captureDodgeInk(cue,pos,w,h){
 if(dodgeInkPose?.at===cue.at&&dodgeInkPose.i===cue.i)return
 const actor=pawns[cue.i]?.body
 if(!actor?.visible)return
 const saved=[]
 for(const node of world.children)if(node.visible&&!node.isLight&&node!==actor){saved.push(node);node.visible=false}
 try{
  const inkW=Math.min(w,224),inkH=Math.max(1,round(h*inkW/w))
  if(dodgeInk.width!==inkW||dodgeInk.height!==inkH){dodgeInk.width=inkW;dodgeInk.height=inkH}
  dodgeInkCtx=dodgeInkCtx||dodgeInk.getContext('2d')
  if(gl)gl.render(world,camera);else cpuDraw()
  dodgeInkCtx.setTransform(1,0,0,1,0,0);dodgeInkCtx.clearRect(0,0,inkW,inkH)
  dodgeInkCtx.globalCompositeOperation='source-over';dodgeInkCtx.drawImage(layer,0,0,inkW,inkH)
  dodgeInkCtx.globalCompositeOperation='source-in';dodgeInkCtx.fillStyle='#84d6f5';dodgeInkCtx.fillRect(0,0,inkW,inkH)
  dodgeInkCtx.globalCompositeOperation='source-over'
  const {a}=cue,[x,y]=pos(a.x,a.z,1.03),[tx,ty]=pos(a.x+(a.vx||0)*.08,a.z+(a.vz||0)*.08,1.03),span=hypot(tx-x,ty-y)||1
  dodgeInkPose={at:cue.at,i:cue.i,x,y,worldX:a.x,worldZ:a.z,dx:(tx-x)/span,dy:(ty-y)/span}
 }finally{for(const node of saved)node.visible=true}
}
function drawJustDodge(cue,pos){
 const q=clamp(cue.elapsed/cue.life,0,1),fade=(1-q)**1.18,head=pos(cue.a.x,cue.a.z,1.05)
 const x=clamp(head[0],W*.18,W*.82),y=clamp(head[1],H*.18,H*.82)
 c.save()
 if(!cue.calm){
  // Two light zoomed samples on the perimeter only. No extra full-scene renders.
  c.save();c.beginPath();c.rect(-4,0,W+8,H);c.ellipse(x,y,W*.40,H*.35,0,0,2*PI);c.clip('evenodd')
  for(const [z,a] of [[1.030,.19],[1.061,.09]]){
   c.globalAlpha=a*fade;c.drawImage(layer,x*(1-z),y*(1-z),W*z,H*z)
  }
  c.restore()
 }
 const veil=c.createRadialGradient(x,y,W*.19,x,y,hypot(W,H)*.53)
 veil.addColorStop(0,'rgba(3,11,21,0)')
 veil.addColorStop(.43,'rgba(3,11,21,'+(cue.calm?.035:.095)*fade+')')
 veil.addColorStop(1,'rgba(3,11,21,'+(cue.calm?.14:.39)*fade+')')
 c.fillStyle=veil;c.fillRect(-4,0,W+8,H)
 const ghost=dodgeInkPose
 if(!cue.calm&&ghost&&ghost.at===cue.at&&ghost.i===cue.i&&cue.elapsed>.016){
  const [gx,gy]=pos(ghost.worldX,ghost.worldZ,1.03),lag=3+q*10
  c.globalAlpha=.36*fade*min(1,cue.elapsed/.045)
  c.globalCompositeOperation='screen'
  c.drawImage(dodgeInk,gx-ghost.x-ghost.dx*lag,gy-ghost.y-ghost.dy*lag,W,H)
  if(cue.elapsed>.05){
   c.globalAlpha=.12*fade
   c.drawImage(dodgeInk,gx-ghost.x-ghost.dx*(lag+7),gy-ghost.y-ghost.dy*(lag+4),W,H)
  }
 }
 c.restore()
}
function knockoutImpactVis(pos,calm){
 const fall=tumble
 if(!fall)return
 const release=age-FINISH_FLIGHT.hold
 if(release>=0&&release<.245&&!globalThis.OjiFinish?.ownsTumble?.()){
  const u=release/.245,[x,y]=pos(fall.burstX,fall.burstZ,1.13),rr=(9+34*u)*(calm?.66:1)
  c.save();c.globalAlpha=(1-u)**1.4*(calm?.48:.83)
  c.strokeStyle='#ffd4a0';c.lineWidth=(calm?1.25:2.3)*(1-.60*u)
  c.beginPath();c.ellipse(x,y,rr,rr*.56,-.17,0,PI*2);c.stroke()
  if(!calm)for(let j=0;j<6;j++){
   const p=j*2.399,px=cos(p),py=sin(p)*.74,len=8*(1-u)
   line(j%2?'#f0af6e':'#fff1d0',1.25,x+px*rr,y+py*rr,x+px*(rr+len),y+py*(rr+len))
  }
  c.restore()
 }
 const f=fall.wallFx,elapsed=t-(f?.t??-10)
 if(!f||elapsed<0||elapsed>.29)return
 const k=elapsed/.29,[x,y]=pos(f.x,f.z,max(.14,f.y)),[tx,ty]=pos(f.x+f.dx*.4,f.z+f.dz*.4,max(.14,f.y))
 const angle=Math.atan2(ty-y,tx-x)
 c.save();c.globalAlpha=(1-k)**1.4;c.translate(x,y);c.rotate(angle)
 for(let i=0;i<(calm?3:7);i++){
  const side=i-3,x2=6+21*k+(i%2)*3,y2=side*(1+k*4.6)
  line(i%2?'#fcc18a':'#fff0dc',1.3*(1-.55*k),x2,y2,x2+6*(1-k),y2+side*.74)
 }
 c.restore()
}
function tutorBackdrop(){
 // Add a dark wash to the arena, then repaint only the already frozen actors.
 // Keep all normal foreground compositing and both genuine meters untouched.
 c.save();c.fillStyle='#06111eb8';c.fillRect(-6,0,W+12,H);c.restore()
 const actors=new Set(pawns.map(m=>m.body)),others=[]
 for(const node of world.children)if(node.visible&&!node.isLight&&!actors.has(node)){others.push(node);node.visible=false}
 try{if(gl)gl.render(world,camera);else cpuDraw();c.drawImage(layer,0,0,W,H)}
 finally{for(const node of others)node.visible=true}
}
// Project the posed head and real hair/hat meshes into the orthographic basis.
// This is a small two-actor subset, not a full-scene traversal or DOM measurement.
function desktopShoulderFit(models,a,b,v,u,x,z,w,h,cup){
 let l=Infinity,r=-Infinity,t=Infinity,d=-Infinity
 for(const m of models){
  m.head.updateWorldMatrix(true,true)
  m.head.traverseVisible(mesh=>{
   const p=mesh.isMesh&&mesh.geometry.attributes.position,e=mesh.matrixWorld.elements
   if(!p)return
   const rx=a*e[0]+b*e[2],ry=a*e[4]+b*e[6],rz=a*e[8]+b*e[10]
   const ro=a*(e[12]-x)+b*(e[14]-z)
   const dx=(a*e[2]-b*e[0])*v-u*e[1],dy=(a*e[6]-b*e[4])*v-u*e[5],dz=(a*e[10]-b*e[8])*v-u*e[9]
   const dd=(a*(e[14]-z)-b*(e[12]-x))*v-u*e[13]
   for(let i=0;i<p.count;i++){
    const px=p.getX(i),py=p.getY(i),pz=p.getZ(i)
    const xx=ro+rx*px+ry*py+rz*pz,yy=dd+dx*px+dy*py+dz*pz
    l=Math.min(l,xx);r=Math.max(r,xx);t=Math.min(t,yy);d=Math.max(d,yy)
   }
  })
 }
 if(!Number.isFinite(l+r+t+d))return null
 const top=h*(cup?.195:.180),bottom=h*.460
 const zoom=Math.min(h*.53,(bottom-top)/(d-t+.040),w*.84/(r-l+.06))
 const shift=clamp((l+r)*.5,-.35,.35)
 return {viewScale:zoom,y:(top+bottom-(d+t)*zoom)*.5,x:x+a*shift,z:z+b*shift}
}
let courtSafe=null
function desktopCourtRails(){
 const hud=ui.querySelector?.('.boutHUD')
 if(!hud)return []
 if(courtSafe?.node===hud&&courtSafe.h===H)return courtSafe.rails
 const r=cv.getBoundingClientRect(),rails=[]
 if(r.width>0&&r.height>0){
  const children=hud.querySelectorAll?.('.fighterPlaque,.roundTitle,.cupFightLabel')
  for(const node of children?.length?children:[hud]){
   const b=node.getBoundingClientRect()
   if(b.width>0&&b.height>0)rails.push([(b.left-r.left)*W/r.width,(b.right-r.left)*W/r.width,(b.bottom-r.top)*H/r.height])
  }
 }
 courtSafe={node:hud,h:H,rails};return rails
}
function draw(d,ko){
 if(diorama)diorama.root.visible=false
 // Only the new scene has a more conservative render scale. Controls and the standard arena are untouched.
 const isPit=matchVenue==='underground'&&typeof SLunderground!=='undefined'
 const ratio=OjiOptions.renderRatio(isPit?(gl?1.65:.88):(gl?2:1.25),!!gl),w=Math.round(W*ratio),h=round(H*ratio)
 const still=typeof prefersCalm==='function'&&prefersCalm()
 const finish=ko?globalThis.OjiFinish?.sample?.(age,still):null
 if(layer.width!=w||layer.height!=h){
 if(gl)gl.setSize(w,h,false)
 else{layer.width=w;layer.height=h;pixels=software.createImageData(w,h);depth=new Float32Array(w*h)}
 }
 const hitHold=!!(globalThis.OjiHits?.on&&finish&&finish.phase==='hold'),hitE=globalThis.OjiHits?.on&&finish&&finish.phase!=='hold'&&finish.at-finish.hold<.2?1-Math.exp(-d*14):1,A0=angle,E0=elev,X0=focusX,Z0=focusZ
 let flying=P.fling||E.fling,D=hypot(P.x-E.x,P.z-E.z),close=overhead?0:flying?1:clamp((4.7-D)/3.4,0,1),aim=Math.atan2(E.x-P.x,P.z-E.z)+.36+.74*close,k=hitHold?0:1-Math.exp(-d*9)
 angle+=Math.atan2(sin(aim-angle),cos(aim-angle))*k
 let all=overhead||(!ko&&age<.65)
 elev+=((overhead?Math.PI/2: .78-.42*close)-elev)*k
 scale+=((all?26.6:clamp((H*.57)/(D+3.7),27,68+close*36))-scale)*k
 focusX+=((all?0:(P.x+E.x)*.5)-focusX)*k;focusZ+=((all?0:(P.z+E.z)*.5)-focusZ)*k
 if(flying&&!overhead&&!hitHold){
 let target=min(113,362/(D+3.25))
 scale=min(360/(D+2.45),scale+(target-scale)*k)
 angle=aim;elev=.32
 focusX=(P.x+E.x)*.5;focusZ=(P.z+E.z)*.5
 let track=clamp((D-2.7)/3,0,1)
 focusX+=(flying[0]-focusX)*track*.9;focusZ+=(flying[2]-focusZ)*track*.9
 scale+=(min(86,H/8.8)-scale)*track
 elev+=.17*track
 if(hitE<1){angle=A0+Math.atan2(sin(angle-A0),cos(angle-A0))*hitE;elev=E0+(elev-E0)*hitE;focusX=X0+(focusX-X0)*hitE;focusZ=Z0+(focusZ-Z0)*hitE}
 }
 const frameShoulders=clash?{x:clash.midX,z:clash.midZ,dx:clash.x,dz:clash.z}:stopForClashImpact()&&clashImpact?
  {x:clashImpact.x,z:clashImpact.z,dx:clashImpact.camX,dz:clashImpact.camZ}:null
 const pcShoulders=!!(frameShoulders&&!ko&&!still&&H<W*.88&&OjiDesk.large())
 if(frameShoulders&&!ko&&!still&&!pcShoulders){
  angle=Math.atan2(frameShoulders.dz,frameShoulders.dx)+.035
  elev=.257;scale=clamp(H*.236,130,188);focusX=frameShoulders.x;focusZ=frameShoulders.z;close=.85
 }
 // In the printed impact, put the shoulder axis across frame instead of stacking the men in depth.
 // Ease back to the arena's own camera without committing this view to persistent camera state.
 const cam=finish&&!finish.calm&&!overhead&&!pcShoulders?finish.cam:null,bias=cam?clamp(cam.w,0,1):0
 const strikeAngle=bias?Math.atan2(finish.shot.dz,finish.shot.dx)+.08+cam.yaw:angle
 // PC keeps its normal arena camera tracking in the background; the
 // temporary shot must not leave a too-large zoom after the impact hold.
 const cameraAngle=pcShoulders?Math.atan2(frameShoulders.dz,frameShoulders.dx)+.035:angle+Math.atan2(sin(strikeAngle-angle),cos(strikeAngle-angle))*bias
 const cameraElev=pcShoulders?.213:elev+((cam?cam.elev:elev)-elev)*bias, a=cos(cameraAngle),b=sin(cameraAngle),v=sin(cameraElev),u=cos(cameraElev)
 const centerScale=Math.min(120,H*.305,420/(D+2.88));let viewScale=bias?
  scale+(Math.min(centerScale*cam.zoom,H*.68/2.7)-scale)*bias:scale
 const naturalY=H*(frameShoulders&&!still&&!ko?clamp(.233+(scale*2.12)/H,.65,.79):.49+.14*close)
 let y=naturalY+((cam?H*cam.y+1.51*u*viewScale:naturalY)-naturalY)*bias
 const pit=pcShoulders?revealVenue(still,cameraAngle,cameraElev):revealVenue(still)
 for(let wall of walls){let camSide=-b*wall.position.x+a*wall.position.z;wall.visible=camSide<0}
 for(let obj of posts){let q=obj.getWorldPosition(postPos);obj.visible=cameraElev>.61||(-q.x*b+q.z*a)<0}
 // Y rotation and orthographic projection preserve a single metric in X and Z.
 const emphasis=finish?bias:0
 let shotX=pcShoulders?frameShoulders.x:emphasis?focusX+((finish.fx??finish.shot.x)-focusX)*emphasis:focusX
 let shotZ=pcShoulders?frameShoulders.z:emphasis?focusZ+((finish.fz??finish.shot.z)-focusZ)*emphasis:focusZ
 function placePawn(j,o){
 let pawn=pawns[j]
 // Only the captured silhouette gets a pose emphasis, never an actor or hitbox mutation.
 const paper=finish&&finish.phase!=='follow'
 const art=paper?(j?{...o,recoil:max(.68,o.recoil||0)}:{...o,pose:max(.67,o.pose||0)}):o
 animate(pawn,art,j?P:E,j,ko,pcShoulders)
 {const jt=globalThis.OjiHits?.jolt?.(o,t,still);if(jt){pawn.body.position.x+=jt[0];pawn.body.position.z+=jt[1]}}
 {const H=globalThis.OjiHits;if(H?.react){const r=H.react(o,t,still);H.paint(pawn,j,r);if(r){pawn.body.scale.y*=r[0];pawn.body.scale.x*=r[1];pawn.body.scale.z*=r[1]}}}
 if(pit&&o.pitFall){
 const f=o.pitFall,tilt=clamp(f.time*1.62,0,.8)
 pawn.root.rotation.x+=tilt*.63;pawn.root.rotation.z+=(j?-1:1)*tilt*.42
 for(const {arm,j:s} of pawn.parts){arm.rotation.z+=s*tilt*.58;arm.rotation.x+=tilt*.45}
 }
 if(!o.fling){
 let sole=10
 for(let {shoe} of pawn.parts){
 shoe.updateWorldMatrix(true,false)
 let e=shoe.matrixWorld.elements
 sole=min(sole,e[13]-.584*e[5]+.081*e[9]-.203*abs(e[9])-.105*abs(e[1]))
 }
 pawn.body.position.y-=sole+(pit?o.pitFall?.depth||0:0)
 }
 }
 if(pcShoulders){
  // Give head turn its final camera direction before measuring the posed mesh.
  camera.position.set(shotX-b*u*42,v*42,shotZ+a*u*42)
  for(const [j,o] of [P,E].entries()){
   placePawn(j,o);const m=pawns[j]
   // A modest film-only shoulder separation makes the two expression planes
   // readable, even if a very short actor tucks under a tall actor's collar.
   // Actors, contact/FX origins and ground anchors remain unchanged.
   const edge=j?.095:-.095
   m.body.position.x+=a*edge;m.body.position.z+=b*edge
   m.body.updateWorldMatrix(true,true);m.skin()
  }
  const framing=desktopShoulderFit(pawns,a,b,v,u,shotX,shotZ,W,H,pit)
  if(framing){viewScale=framing.viewScale;y=framing.y;shotX=framing.x;shotZ=framing.z}
 }
 let projectionScale=viewScale,projectionY=y
 const wideDesk=H/W<.70&&OjiDesk.large()
 if(wideDesk&&finish&&!finish.calm&&!overhead){
  // A printed or tumbling head is framed from the standing anatomy or
  // the solver's live head point. Do not pull the camera under a pit fall.
  const heads=[P,E].filter(o=>!o.pitFall).map(o=>o.fling?[o.fling[6],o.fling[7],o.fling[8],.32]:
   [o.x,2.39*Math.max(1,o.o.cm/176),o.z,.28])
  if(heads.length){
   let roof=-Infinity,low=Infinity,extent=.001
   for(const [x,h,z,r] of heads){
    const depth=((z-shotZ)*a-(x-shotX)*b)*v
    roof=Math.max(roof,(h+r)*u-depth+.21*v)
    low=Math.min(low,(h-r)*u-depth-.21*v)
    extent=Math.max(extent,Math.abs(a*(x-shotX)+b*(z-shotZ))+.31)
   }
   const gap=H*.067
   projectionScale=Math.min(viewScale,W*.448/extent,(H-2*gap)/Math.max(.01,roof-low), (H*.86-gap)/Math.max(.01,roof))
   projectionY=clamp(y,gap+roof*projectionScale,H-gap+low*projectionScale)
   projectionScale+=(viewScale-projectionScale)*bias;projectionY+=(y-projectionY)*bias
  }
 }else if(wideDesk&&mode==='fight'&&!ko&&!overhead&&!frameShoulders&&!tutorialPause){
  // Keep live faces below the actual plaque that could cover them. The
  // rectangle is cached per HUD node/scene size (not read every animation frame).
  const dock=desktopEnemyPosture()
  const rails=desktopCourtRails().slice()
  if(dock&&!E.fling)rails.push([dock.x-dock.k-6,dock.x+dock.k+6,dock.y+10])
  let required=y
  for(const o of [P,E]){
   if(o.pitFall||o.fling||o.down)continue
   const x=o.x-shotX,z=o.z-shotZ,side=210+(a*x+b*z)*viewScale
   const cap=(2.65*Math.max(1,o.o.cm/182))*u-(a*z-b*x)*v+.18*v
   for(const [from,to,bottom] of rails){
    const d=Math.max(from-side,side-to,0),q=clamp(1-d/Math.max(1,viewScale*.42),0,1)
    required=Math.max(required,y+Math.max(0,bottom+4+cap*viewScale-y)*q*q*(3-2*q))
   }
  }
  projectionY=Math.min(H*.82,required)
 }
 {if(globalThis.OjiHits?.on){const L=globalThis.__ojiLens||(globalThis.__ojiLens={})
  // keep the framing of the last fight frame while the finish holds, then let the game's own view take over slowly
  if(!ko){L.s=projectionScale;L.y=projectionY;L.x=shotX;L.z=shotZ;L.w=1}
  else if(L.s){const w=hitHold?1:(L.w=(L.w??1)*Math.exp(-d*5));if(w>.002){projectionScale=L.s+(projectionScale-L.s)*(1-w);projectionY=L.y+(projectionY-L.y)*(1-w);shotX=L.x+(shotX-L.x)*(1-w);shotZ=L.z+(shotZ-L.z)*(1-w)}}}}
 {const hs=globalThis.OjiHits?.shake?.(t,still);if(hs){projectionY+=hs[1];shotX-=a*hs[0]/projectionScale;shotZ-=b*hs[0]/projectionScale}}
 camera.left=-210/projectionScale;camera.right=-camera.left;camera.top=projectionY/projectionScale;camera.bottom=(projectionY-H)/projectionScale
 camera.position.set(shotX-b*u*42,v*42,shotZ+a*u*42)
 camera.up.set(b*v,u,-a*v);camera.lookAt(shotX,0,shotZ);camera.updateProjectionMatrix();camera.updateMatrixWorld()
 function pos(x,z,height=0){x-=shotX;z-=shotZ;return [210+(a*x+b*z)*projectionScale,projectionY+((a*z-b*x)*v-height*u)*projectionScale]}
 const center=finish?pos(finish.shot.x,finish.shot.z,1.51):null
 const ahead=finish?pos(finish.shot.x+.45*finish.shot.dx,finish.shot.z+.45*finish.shot.dz,1.51):null
 move((freeze>0&&!still&&!globalThis.OjiHits?.on?Math.sin(t*92)*2.7*clamp(freeze/.085,0,1):0)+(finish?.shake||0),0)
 rect(-6,0,432,H,pit?'#101821':'#242d30')
 c.save();c.translate(210,projectionY);c.transform(a*projectionScale,-b*v*projectionScale,b*projectionScale,a*v*projectionScale,0,0);c.translate(-shotX,-shotZ)
 c.fillStyle=pit?'#141c25':'#303a3f';c.fillRect(-65,-65,130,130)
 if(pit)c.drawImage(arena.floor,-8,-8,16,16);else c.drawImage(floorDisplay,-16,-16,32,32)
 if(!clash){guardFloor(P,0);guardFloor(E,1)}
 for(let [j,o] of [P,E].entries()){
 if(!pcShoulders)placePawn(j,o)
 // A small soft contact shadow anchors each pair of shoes. No projected
 // limb shapes; a tumbling fighter only gets a weaker oval under the body.
 const m=o.fling,step=m?clamp(m[1],0,2.5):0
 const sx=m?m[0]:o.x,sz=m?m[2]:o.z,rr=m?.61+.10*step:.54
 if(pit&&hypot(sx,sz)>=RING)continue
 c.save();c.translate(sx,sz);c.scale(1,.80)
 const shadow=c.createRadialGradient(0,0,0,0,0,rr)
 const shadowAlpha=m?.24-.054*step:.31
 shadow.addColorStop(0,'rgba(17,22,26,'+shadowAlpha+')')
 shadow.addColorStop(.51,'rgba(17,22,26,'+(shadowAlpha*.52)+')')
 shadow.addColorStop(1,'rgba(17,22,26,0)')
 c.fillStyle=shadow;c.beginPath();c.arc(0,0,rr,0,PI*2);c.fill();c.restore()
 }
 {
  const walk=!pit&&!pcShoulders&&typeof OjiWalkers!=='undefined'?OjiWalkers.list():[]
  // One model per passer-by, found by person (not by place in the list) so nobody is rebuilt mid-bout.
  const present=typeof OjiWalkers!=='undefined'?OjiWalkers.list():[]
  for(let k=walkerPawns.length-1;k>=0;k--)if(!present.some(wk=>wk.o===walkerPawns[k].walkerOf)){cleanup(walkerPawns[k]);walkerPawns.splice(k,1)}
  for(const wk of walk){
   let m=walkerPawns.find(v=>v.walkerOf===wk.o)
   if(!m){m=makeMan(wk.o,false);m.walkerOf=wk.o;walkerPawns.push(m)}
   animate(m,wk.pose,wk.ahead,0,false,false)
   m.body.visible=true
   if(wk.fall>0){
    // Knocked over (or sent flying): tip away from the fighter and drop to the floor.
    const q=wk.fall*wk.fall*(3-2*wk.fall),turn=m.body.rotation.y,lx=wk.dirX*cos(turn)-wk.dirZ*sin(turn),lz=wk.dirX*sin(turn)+wk.dirZ*cos(turn)
    m.root.rotation.x+=lz*q*1.45;m.root.rotation.z-=lx*q*1.45
    m.body.position.y=wk.y+(1-q)*0-.0+q*(wk.y>0?0:-.62)
    for(const {arm,j:s} of m.parts){arm.rotation.z+=s*q*.9;arm.rotation.x-=q*.5}
   }else{
    let sole=10
    for(let {shoe} of m.parts){shoe.updateWorldMatrix(true,false);let e=shoe.matrixWorld.elements;sole=min(sole,e[13]-.584*e[5]+.081*e[9]-.203*abs(e[9])-.105*abs(e[1]))}
    m.body.position.y-=sole
   }
   const rr=.5
   c.save();c.translate(wk.pose.x,wk.pose.z);c.scale(1,.80)
   const shadow=c.createRadialGradient(0,0,0,0,0,rr)
   shadow.addColorStop(0,'rgba(17,22,26,.29)');shadow.addColorStop(.51,'rgba(17,22,26,.15)');shadow.addColorStop(1,'rgba(17,22,26,0)')
   c.fillStyle=shadow;c.beginPath();c.arc(0,0,rr,0,PI*2);c.fill();c.restore()
  }
 }
 end()
 if(!ko&&!clash&&mode==='fight')chargedShoulderVis(P,pos,still)
 if(!ko&&globalThis.SLCombatFx?.active?.())globalThis.SLCombatFx.drawGround(c,pos,{t,still})
 world.updateMatrixWorld()
 for(let m of [...pawns,...front,...walkerPawns])if(m&&m.body.visible&&(!pcShoulders||!pawns.includes(m)))m.skin()
 const dodge=!ko&&typeof justDodgeCue==='function'?justDodgeCue():null
 if(dodge&&!dodge.calm)captureDodgeInk(dodge,pos,w,h)
 if(gl)gl.render(world,camera);else cpuDraw()
 // Passers-by belong to this view only; every other 3D view starts without them.
 for(const m of walkerPawns)if(m)m.body.visible=false
 c.drawImage(layer,0,0,W,H)
 quietGrade(c)
 if(finish?.paper&&globalThis.OjiFinish?.paint){
  try{if(globalThis.OjiFinish.paint(c,W,H,finish,grabFinish,center[0],center[1],ahead[0],ahead[1])){end();return}}
  catch{/* Keep the normal arena frame if capture or runtime rendering is unavailable. */}
 }
 if(!ko&&mode==='fight'&&tutorialPause)tutorBackdrop()
 if(dodge)drawJustDodge(dodge,pos)
 if(globalThis.SLCombatFx?.active?.())globalThis.SLCombatFx.draw(c,pos,{t,ko,still,w:W,h:H})
 for(const [i,o] of [P,E].entries()){
  if(!globalThis.OjiFinish?.busy?.())temperVis(o,pos,still);actVis(o,pos,still);OjiSpecials.particles(c,pos,o,t,still)
  if(!clash)guardRise(o,i,pos,still)
 }
 if(clash){if(clash.age>=CLASH.intro)clashPressure(pos,still)}
 else if(!globalThis.OjiFinish?.ownsTumble?.()){if(!(globalThis.OjiHits?.on&&hitFx&&hitFx.kind!=='guard'))localStrike(pos,still);if(mode==='fight'&&clashImpact)clashFinisher(pos,still,w,h)}
 if(ko)knockoutImpactVis(pos,still)
 if(finish)globalThis.OjiFinish.post?.(c,W,H,finish,center[0],center[1],ahead[0],ahead[1],pos)
 if(globalThis.OjiHits?.on&&!clash){globalThis.OjiHits.draw(c,pos,t,still);globalThis.OjiHits.flash(c,W,H,t,still)}
 if(ko&&age<.85&&!still){
  let loser=P.fling?P:E.fling?E:null
  if(loser){
   const q=clamp(age/.85,0,1),[x,y]=pos(loser.x,loser.z,.12)
   for(let n=0;n<5;n++){const spread=q*(4+n*4);oval(x+sin(n*3.4)*spread,y+cos(n*2.12)*spread*.56+2*q,2.3+2.4*q,1.3+q*1.45,'rgba(197,188,168,'+((1-q)*.34)+')')}
  }
 }
 end()
 postureMarks(ko,pos)
}
function ageFloor(){
 // Cheap, one-shot version of the old aged floor: the same overall light falloff (bright
 // centre, darker rim) and the four rim shadows, drawn with gradients instead of per pixel.
 const g=floorCtx
 if(!g)return
 g.setTransform(1,0,0,1,0,0) // floorPlan() leaves its own scale behind
 g.save();g.globalCompositeOperation='multiply'
 const fall=g.createRadialGradient(1024,1024,0,1024,1024,1024)
 fall.addColorStop(0,'rgb(230,230,236)');fall.addColorStop(.75,'rgb(160,160,168)');fall.addColorStop(1,'rgb(145,145,153)')
 g.fillStyle=fall;g.fillRect(0,0,2048,2048);g.restore()
 for(let i=0;i<4;i++){
  g.save();g.translate(1024,1024);g.rotate(i*PI/2)
  let shadow=g.createLinearGradient(0,-698,0,-545);shadow.addColorStop(0,'#142026b5');shadow.addColorStop(1,'#182b3100')
  g.fillStyle=shadow;g.fillRect(-705,-698,1410,153);g.restore()
 }
 floorDisplay=ground
}
const isTankMode=()=>mode==='home'||mode==='oji-room-edit'
let front=[],studioReady=false,diorama=null,lastTank=null,tankOptions=null
function peopleReady(items,cup=mode==="victory"){
 if(front[0]?.mini!==isTankMode()||front[0]?.cup!==cup||front.length!==items.length||items.some((it,j)=>it[0]!==front[j].o)){
  for(let m of front)cleanup(m)
  front=items.map(it=>makeMan(it[0],cup))
 }
}

function studio(items,k,baseline,shot=null){
 init()
 peopleReady(items,mode==="victory"||!!shot?.cardGrip)
 for(let node of world.children)if(!node.isLight)node.visible=false
 let ratio=OjiOptions.renderRatio(mode=='home'?1:gl?2:1.5,!!gl),w=round(W*ratio),h=round(H*ratio)
 if(layer.width!=w||layer.height!=h){
 if(gl)gl.setSize(w,h,false)
 else{layer.width=w;layer.height=h;pixels=software.createImageData(w,h);depth=new Float32Array(w*h)}
 }
 let old=scale;scale=k
 camera.left=-210/k;camera.right=210/k;camera.top=baseline/k;camera.bottom=(baseline-H)/k
 if(shot?.perform)camera.position.set(42*sin(shot.yaw),shot.elevation,42*cos(shot.yaw))
 else camera.position.set(0,0,42)
 camera.up.set(0,1,0);camera.lookAt(0,0,0);camera.updateProjectionMatrix();camera.updateMatrixWorld()
 items.forEach(([o,x,turn,pose=0,load=0,walk=0,size=1,dip=0,state='',lean=0],i)=>{
 let m=front[i];m.body.visible=true
 animate(m,{phase:t*10,vx:walk*4,vz:0,x:0,z:0,pose,load},{x:0,z:1},i,false)
 m.body.scale.setScalar(size)
 m.body.position.set((x-210)/k,dip,i*2)
 m.body.rotation.order='ZXY';m.body.rotation.x=mode=='home'?.29:0;m.body.rotation.z=lean
 if(mode==='home')animateTankBody(m,state)

 m.body.rotation.y=turn
 m.head.rotation.x+=.08
 m.head.rotation.y-=turn*.23*(abs(turn)<1?1:0)
 if(shot?.perform)shot.perform(m)
 })
 world.updateMatrixWorld()
 for(let m of [...pawns,...front])if(m.body.visible)m.skin()
 if(gl)gl.render(world,camera);else cpuDraw()
 c.drawImage(layer,0,0,W,H);scale=old
 for(let node of world.children)node.visible=true
 for(let m of front)m.body.visible=false
}


 // Targets for independently rigged legs/ankles, calculated once. The shin
 // folds back toward the opposite knee; the shoes remain flat and staggered.
 const restingDown=new T.Vector3(0,-1,0),restAxisY=new T.Vector3(0,1,0)
 const restBone=(x,y,z)=>new T.Quaternion().setFromUnitVectors(restingDown,new T.Vector3(x,y,z).normalize())
 const seatedLegs=[-1,1].map(j=>{
  const thigh=restBone(j*.78,-.23,j<0?.58:.53),shin=restBone(-j*.95,-.22,j<0?.27:.44)
  return [thigh,thigh.clone().invert().multiply(shin),shin.clone().invert().multiply(new T.Quaternion().setFromAxisAngle(restAxisY,-j*.93))]
 })
 // Yankee squat: thighs splayed forward, shins near vertical, heels flat, elbows resting on the knees.
 const squatLegs=[-1,1].map(j=>{
  const thigh=restBone(j*.62,.10,.78),shin=restBone(j*.10,-1,-.30)
  return [thigh,thigh.clone().invert().multiply(shin),shin.clone().invert().multiply(new T.Quaternion().setFromAxisAngle(restAxisY,-j*.42))]
 })
 const squatArms=[-1,1].map(j=>{
  const upper=restBone(j*.20,-.62,.76),fore=restBone(-j*.12,-.70,.70)
  return [upper,upper.clone().invert().multiply(fore)]
 })
 const sleepingArms=[-1,1].map(j=>[true,false].map(low=>{
  const upper=restBone(low?-j*.12:j*.12,low?.76:-.54,low?.59:.74)
  const fore=restBone(low?-j*.30:-j*.55,low?.80:.61,low?-.45:.55)
  return [upper,upper.clone().invert().multiply(fore)]
 }))
 const roomExerciseKeys=new Set(['pushup','situp'])
 const roomExRig={v0:new T.Vector3(),v1:new T.Vector3(),v2:new T.Vector3(),v3:new T.Vector3(),v4:new T.Vector3(),v5:new T.Vector3(),
  axis:new T.Vector3(0,-1,0),xAxis:new T.Vector3(1,0,0),q0:new T.Quaternion(),q1:new T.Quaternion(),q2:new T.Quaternion(),im:new T.Matrix4()}
 function roomExercisePose(m,p){
  const {v0:target,v1:dir,v2:pole,v3:upper,v4:lower,v5:rotated,axis,xAxis,q0,q1,q2,im}=roomExRig
  const B=p.blend,C=p.motion,push=p.exercise==='pushup',turn=push?1.505+.085*C:-1.518+.89*C
  const padding=m.o.shape===1?.066:m.o.shape===2?.024:0
  m.root.position.y+=((push?.701-(.383-padding)*C:.205+.075*C+padding*(1-C))-m.root.position.y)*B-.17*Math.sin(Math.PI*B)
  m.root.userData.roomExercise=true;m.root.position.z=(push?.005+.162*C:-.196+.030*C)*B
  m.root.rotation.x+=(turn-m.root.rotation.x)*B**1.34;m.root.rotation.z*=1-B;m.root.rotation.y*=1-B
  m.chest.position.z*=1-B
  m.chest.rotation.x+=((push?.035+.016*C:.07+.211*C)-m.chest.rotation.x)*B
  m.chest.rotation.y*=1-B;m.chest.rotation.z*=1-B
  m.head.rotation.x+=((push?-.17:.035+.185*C)-m.head.rotation.x)*B;m.head.rotation.z*=1-B
  m.root.updateMatrix();m.chest.updateMatrix()
  function aim(a,b,x,y,z,root,xx,yy,zz,l1,l2){
   im.copy(m.root.matrix);if(root!==m.root)im.multiply(root.matrix);im.invert()
   target.set(x,y,z).applyMatrix4(im)
   dir.copy(target).sub(a.position)
   const d=Math.max(.08,Math.min(l1+l2-.003,dir.length()))
   dir.normalize()
   pole.set(xx,yy,zz);pole.addScaledVector(dir,-pole.dot(dir)).normalize()
   const along=(l1*l1-l2*l2+d*d)/(2*d),span=Math.sqrt(Math.max(0,l1*l1-along*along))
   upper.copy(dir).multiplyScalar(along).addScaledVector(pole,span)
   const u=Math.max(.01,upper.length())
   q0.setFromUnitVectors(axis,upper.multiplyScalar(1/u))
   lower.copy(dir).multiplyScalar(d).addScaledVector(upper,-u).normalize()
   q2.copy(q0).invert();rotated.copy(lower).applyQuaternion(q2)
   q1.setFromUnitVectors(axis,rotated)
   a.quaternion.slerp(q0,B);b.quaternion.slerp(q1,B)
  }
  for(const {j,arm,lower:fore,leg,knee,ankle} of m.parts){
   aim(leg,knee,j*(push?.160:.213),push?.125:.145,push?-.786:.566,m.root,j*.15,0,1,.518,.475)
   // Counter-rotate feet so the sole stays on the ground rather than pointing with the shin.
   q2.copy(m.root.quaternion).multiply(leg.quaternion).multiply(knee.quaternion).invert()
   q0.setFromAxisAngle(xAxis,push?-.87:0);q2.multiply(q0);ankle.quaternion.slerp(q2,B)
   if(push){
    aim(arm,fore,j*.405,.125,.735,m.chest,j*.76,-.38,.21,.402,.436)
   }else{
    target.set(-j*.095,.609,.218+(j===-1?.05:0)).applyMatrix4(m.chest.matrix).applyMatrix4(m.root.matrix)
    aim(arm,fore,target.x,target.y,target.z,m.chest,j*.62,-.31,.69,.402,.423)
   }
  }
 }
 // v102: on the floor the foot follows the shin (no forced flat foot), so the sock no longer pokes out
 const floorFoot=new T.Quaternion()
 function animateRoomHabit(m,state,p){
  const u=p.blend,breath=p.quiet?0:sin(t*2.45+(m.o.seed||0))
  if(state==='roomWave'){
   const u=p.blend,w=p.waving
   m.chest.rotation.x-=u*.036;m.chest.rotation.z+=u*p.side*(.046+.017*w)
   m.head.rotation.x-=u*.077;m.head.rotation.z+=u*p.side*.044
   for(const {j,arm,lower} of m.parts){
    if(j!==p.side){
     arm.rotation.z+=j*u*.11;lower.rotation.x-=u*.10;continue
    }
    arm.rotation.x+=u*(-.39-arm.rotation.x)
    arm.rotation.z+=u*(j*(1.22+.080*w)-arm.rotation.z)
    arm.rotation.y+=j*u*.14
    lower.rotation.x+=u*(-.55-lower.rotation.x)
    lower.rotation.z+=u*(j*(1.53+.36*w)-lower.rotation.z)
   }
   return
  }
  if(state==='wallAsk'){
   const hit=max(p.w1,p.w2),drive=(p.quiet?.022:.043)*hit
   m.chest.rotation.x+=u*(.105+drive*.10)
   m.chest.rotation.y+=u*.13*(p.w1-p.w2)
   m.body.position.x+=sin(m.body.rotation.y)*drive
   m.body.position.z+=cos(m.body.rotation.y)*drive
   m.head.rotation.x+=u*(-.17+.026*breath)
   m.head.rotation.y+=u*.054*sin(p.p*2.1)
   for(const it of m.parts){
    const tap=it.j<0?p.w1:p.w2
    it.arm.rotation.x+=u*(-1.34-.28*tap-it.arm.rotation.x)
    it.arm.rotation.z+=u*(it.j*(.19-.14*tap)-it.arm.rotation.z)
    it.arm.rotation.y+=u*it.j*(.22-.14*tap)
    it.lower.rotation.x+=u*(-1.14+.86*tap-it.lower.rotation.x)
    it.leg.rotation.x+=u*it.j*.081
    it.knee.rotation.x+=u*.073
   }
   return
  }
  if(state==='squat'){
   const k=(m.o.seed||0),look=p.quiet?0:sin(t*.47+k)
   m.root.position.y-=.70*u
   m.chest.rotation.x+=u*(.30+.02*breath-m.chest.rotation.x)
   m.head.rotation.x+=u*(-.26-m.head.rotation.x)
   m.head.rotation.y+=u*(.42*look-m.head.rotation.y)
   for(let i=0;i<2;i++){
    const it=m.parts[i]
    it.leg.quaternion.slerp(squatLegs[i][0],u);it.knee.quaternion.slerp(squatLegs[i][1],u);it.ankle.quaternion.slerp(squatLegs[i][2],u)
    it.arm.quaternion.slerp(squatArms[i][0],u);it.lower.quaternion.slerp(squatArms[i][1],u)
   }
   return
  }
  const sleep=state==='sideSleep',lie=sleep?p.lie:0
  const mix=(a,b,v=u)=>a+(b-a)*v
  // The standing → crouch → side and side → crouch → stand transition is
  // deliberately separate from a projectile tumble. Neither gets the other's rig.
  const crouch=u*(1-lie)
  m.root.position.y-=.65*crouch+.024*u
  m.chest.rotation.x=mix(m.chest.rotation.x,.162+.022*breath,u)
  m.chest.rotation.z-=lie*p.side*.062
  m.head.rotation.x=mix(m.head.rotation.x,.108+.031*breath,u)
  m.head.rotation.y=mix(m.head.rotation.y,sleep?.19*p.side:.109*sin(t*.79+(m.o.seed||0)),u)
  m.head.rotation.z+=lie*p.side*.048
  for(let i=0;i<2;i++){
   const it=m.parts[i],j=it.j
   it.leg.quaternion.slerp(seatedLegs[i][0],crouch)
   it.knee.quaternion.slerp(seatedLegs[i][1],crouch)
   it.ankle.quaternion.slerp(floorFoot,crouch)
   it.arm.rotation.z=mix(it.arm.rotation.z,j*.39,crouch)
   it.arm.rotation.x=mix(it.arm.rotation.x,-.47,crouch)
   it.lower.rotation.x=mix(it.lower.rotation.x,-.94,crouch)
   if(!sleep)continue
   const supporting=j===-p.side,q=sleepingArms[i][supporting?0:1]
   it.arm.quaternion.slerp(q[0],lie);it.lower.quaternion.slerp(q[1],lie)
   it.leg.rotation.x=mix(it.leg.rotation.x,supporting?-.61:-.75,lie)
   it.leg.rotation.z=mix(it.leg.rotation.z,j*.115,lie)
   it.leg.rotation.y=mix(it.leg.rotation.y,j*.063,lie)
   it.knee.rotation.x=mix(it.knee.rotation.x,supporting?.98:1.11,lie)
   it.knee.rotation.z=mix(it.knee.rotation.z,j*.045,lie)
   it.ankle.rotation.x=mix(it.ankle.rotation.x,-.16,lie)
   it.ankle.rotation.y=mix(it.ankle.rotation.y,j*.11,lie)
   it.ankle.rotation.z=mix(it.ankle.rotation.z,-j*.094,lie)
  }
 }


function poseGlassLedge(m,a,size){
 const s=a.roomLedge,phase=roomMotion?.matches?0:sin((t-s.at)*4.2),blend=clamp((t-s.at)/.65,0,1)
 m.head.rotation.x=-.20
 const {nx,nz}=s.wall,reach=(nx?size.paneX:size.paneZ)-.018
 for(const {arm,lower,j,leg,knee} of m.parts){
  leg.rotation.x=-.20+j*.19*phase;leg.rotation.z=j*.18;knee.rotation.x=.49+j*.17*phase
  arm.parent.updateWorldMatrix(true,false)
  const target=new T.Vector3(nx?nx*reach:a.x/32+nz*j*.28,(size.paneY??paneHeight)-.022,nz?nz*reach:a.z/32-nx*j*.28)
  arm.parent.worldToLocal(target)
  const off=target.sub(arm.position),dist=clamp(off.length(),.07,.770)
  if(!off.lengthSq())continue
  const axis=off.normalize(),bend=new T.Vector3(j*.18,-1,-.56)
  bend.addScaledVector(axis,-bend.dot(axis)).normalize()
  const upper=.402,fore=.388,mid=(dist*dist+upper*upper-fore*fore)/(dist*2)
  const elbow=axis.clone().multiplyScalar(mid).addScaledVector(bend,Math.sqrt(max(0,upper*upper-mid*mid)))
  const rot=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,-1,0),elbow.clone().normalize())
  arm.quaternion.slerp(rot,blend)
  const next=axis.multiplyScalar(dist).sub(elbow).normalize().applyQuaternion(rot.clone().invert())
  lower.quaternion.slerp(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,-1,0),next),blend)
 }
}
// Both palms grip the outer edges of the open newspaper; a slow page sway keeps it alive.
function holdPaper(m){
 const k=(m.o.seed||0)*.7,sway=sin(t*.9+k)*.025
 m.paper.rotation.z=sway*.6;m.head.rotation.x=.2;m.head.rotation.y=sway*1.4
 for(const it of m.parts){
  it.arm.rotation.set(-.55+sway*it.j*.3,0,it.j*.06);it.lower.rotation.set(-1.85,0,0)
 }
}
globalThis.OjiPaperHold=holdPaper
// Breakdance battle poses (OjiRoomDance). d.p is seconds into the current move.
const danceTmp=new THREE.Vector3(),danceAt=new THREE.Vector3()
function danceKeep(m,part){
 // Spin moves rotate around a body part (shoulders, head), not the hip pivot.
 m.body.updateMatrixWorld(true);part.getWorldPosition(danceTmp)
 m.body.parent.worldToLocal(danceTmp)
 m.body.position.x+=danceAt.x-danceTmp.x;m.body.position.z+=danceAt.z-danceTmp.z
}
function poseDance(m,state,d){
 const p=d.p||0,k=d.seed||0,beat=p*Math.PI*2*2.1+k,u=clamp(p/.3,0,1),e=u*u*(3-2*u)
 const sb=sin(beat),bounce=.5-.5*cos(beat*2)
 if(state==='danceToprock'||state==='danceWait'){
  const big=state==='danceToprock'?1:.35
  m.root.position.y-=(.05+.09*bounce)*big
  m.chest.rotation.x=.12*big+.05*bounce;m.chest.rotation.y=.42*sb*big
  m.head.rotation.x=-.08;m.head.rotation.y=-.3*sb*big
  for(const it of m.parts){
   const step=it.j*sb
   if(state==='danceWait'){
    // Hands on hips, nodding to the beat while the rival dances.
    it.arm.rotation.x=.18;it.arm.rotation.z=it.j*.62;it.lower.rotation.x=-.35;it.lower.rotation.z=-it.j*1.25
   }else{
    // Top rock: the front arm crosses the chest on each step, the other swings back and out.
    const f=max(0,step),b=max(0,-step)
    it.arm.rotation.x=-.25-.8*f+.35*b;it.arm.rotation.z=it.j*(.3+.3*b-.15*f);it.arm.rotation.y=-it.j*.55*f;it.lower.rotation.x=-.7-.5*f
   }
   it.leg.rotation.x=-.5*max(0,step)*big;it.leg.rotation.z=it.j*(.06+.14*max(0,-step)*big)
   it.knee.rotation.x=(.35*bounce+.75*max(0,step))*big
   it.ankle.rotation.x=-(it.knee.rotation.x+it.leg.rotation.x)*.9
  }
  return
 }
 if(state==='danceCheer'||state==='danceCheerBig'){
  const big=state==='danceCheerBig',q=beat*(big?1.35:1)
  m.root.position.y-=.06*(.5-.5*cos(q*2))
  m.chest.rotation.x=-.06;m.head.rotation.x=-.18
  for(const it of m.parts){
   const pump=max(0,sin(q+(it.j>0?0:PI)))
   if(big){it.arm.rotation.x=-.2;it.arm.rotation.z=it.j*(2.55+.25*sin(q*2));it.lower.rotation.x=-.25*pump}
   else{it.arm.rotation.x=-.3-.3*pump;it.arm.rotation.z=it.j*(1.35+1.15*pump);it.lower.rotation.x=-1.1+.9*pump}
   it.knee.rotation.x=.18*(.5-.5*cos(q*2));it.ankle.rotation.x=-it.knee.rotation.x*.9
  }
  return
 }
 danceAt.copy(m.body.position)
 if(state==='danceFootwork'){
  // Six-step: crouched, one hand on the floor, legs sweeping round while the body turns.
  const turn=p*1.55
  m.body.rotation.y+=turn
  m.root.position.y-=.62*e;m.root.rotation.x=.25*e
  m.chest.rotation.x=.75*e;m.head.rotation.x=-.55*e
  for(const it of m.parts){
   const ph=beat*.9+(it.j>0?0:PI),sw=sin(ph)
   const plant=it.j===(sin(beat*.45)>0?1:-1)
   it.arm.rotation.x=(plant?.05:-.6)*e;it.arm.rotation.z=it.j*(plant?.35:.9)*e;it.lower.rotation.x=(plant?-.05:-.8)*e
   it.leg.rotation.x=(-.9*max(0,sw)-.2)*e;it.leg.rotation.z=it.j*(.25+.45*max(0,cos(ph)))*e
   it.knee.rotation.x=(1.6-1.0*max(0,sw))*e;it.ankle.rotation.x=-.4*e
  }
  danceKeep(m,m.root)
  return
 }
 if(state==='danceWindmill'){
  // On the back and shoulders, legs in a wide V, body circling round the shoulders.
  const spin=p<.3?0:(p-.3)*5.2+(p-.3)*(p-.3)*.6
  m.body.rotation.y+=spin
  m.root.rotation.x=-1.38*e;m.root.rotation.z=.55*sin(spin)*e
  m.chest.rotation.x=-.12*e;m.head.rotation.x=.25*e
  for(const it of m.parts){
   it.arm.rotation.x=-.4*e;it.arm.rotation.z=it.j*1.15*e;it.lower.rotation.x=-.2*e
   it.leg.rotation.x=(-.35-.25*sin(spin+it.j))*e;it.leg.rotation.z=it.j*.78*e
   it.knee.rotation.x=.08*e;it.ankle.rotation.x=.3*e
  }
  danceKeep(m,m.chest)
  return
 }
 if(state==='danceHeadspin'||state==='danceFreeze'){
  // Headspin speeds up, then the freeze holds it upside down before he springs up and points at the sky.
  const free=state==='danceFreeze',hold=free?clamp((p-1.25)/.45,0,1):0,stand=hold*hold*(3-2*hold)
  const spin=free?0:p<.35?0:(p-.35)*7+(p-.35)*(p-.35)*3.2
  const flip=(free?1:e)*(1-stand)
  m.root.rotation.x=PI*flip;m.root.rotation.y=spin;m.root.rotation.z=free?.18*flip:0
  m.chest.rotation.x=(free?-.18*(1-stand):-.05)*flip+(-.14)*stand
  m.head.rotation.x=.2*flip-.2*stand
  for(const it of m.parts){
   const left=it.j<0
   it.arm.rotation.x=(free?-.2:-.35)*flip;it.arm.rotation.z=it.j*(free?(left?.9:1.5):1.1)*flip;it.lower.rotation.x=-.4*flip
   it.leg.rotation.x=(free&&left?-.9:-.1)*flip;it.leg.rotation.z=it.j*(free?(left?.25:.7):.55)*flip
   it.knee.rotation.x=(free&&left?1.1:.05)*flip
   if(stand>0){
    // Finishing pose: right arm straight up to the sky, left fist on the hip, chin up.
    if(it.j>0){it.arm.rotation.x+=-.35*stand;it.arm.rotation.z+=2.75*stand;it.lower.rotation.x+=-.05*stand}
    else{it.arm.rotation.x+=.1*stand;it.arm.rotation.z+=-.55*stand;it.lower.rotation.x+=-1.6*stand;it.lower.rotation.z=.6*stand}
    it.leg.rotation.z+=it.j*.12*stand
   }
  }
  if(!stand)danceKeep(m,m.head)
  return
 }
}
function animateTankBody(m,state,visitor=null){
 if(state==='roomEscapeClimb'&&visitor?.roomEscape){
  const q=clamp((t-visitor.roomEscape.at)/1.34,0,1),u=sin(q*Math.PI)
  m.head.rotation.x=-.17*u;m.chest.rotation.x=.36*u
  for(const it of m.parts){
   it.arm.rotation.x=-(1.15+it.j*.16)*u;it.arm.rotation.z=it.j*(.26+.34*u);it.lower.rotation.x=-.78*u
   it.leg.rotation.x=(-.46-it.j*.19)*u;it.knee.rotation.x=(.71-it.j*.17)*u
  }
 }
 if(visitor?.roomRestPose?.exercise&&roomExerciseKeys.has(state))roomExercisePose(m,visitor.roomRestPose)
 if(!m.prop){
 m.prop=group(m.chest,0,.39,.49)
 box(m.prop,0,.03,0,.52,.34,.038,'#1e2734')
 box(m.prop,0,-.14,-.144,.52,.03,.31,'#aeb4ba')
 // Open newspaper held up at chest height; each page hinges on the spine so its outer edge meets a palm.
 m.paper=group(m.chest,0,.70,.64);m.paper.rotation.x=.34
 for(let j of [-1,1]){
  const leaf=group(m.paper);leaf.rotation.y=j*.3
  box(leaf,.165*j,0,0,.33,.43,.014,'#f3ead9')
  box(leaf,.165*j,.165,-.009,.27,.05,.004,'#3a3a3a')
  box(leaf,(.165-.065)*j,.06,-.009,.12,.1,.004,'#8b8f94')
  for(const y of [-.04,-.1,-.16])box(leaf,.165*j,y,-.009,.27,.022,.004,'#a7a39a')
  for(const [y,h,c] of [[.15,.07,'#3a3a3a'],[.02,.022,'#a7a39a'],[-.08,.022,'#a7a39a']])box(leaf,.165*j,y,.009,.27,h,.004,c)
 }
 }
 m.prop.visible=state=='work';m.paper.visible=state=='read'
 if(visitor?.roomDance&&String(state||'').startsWith('dance')){poseDance(m,state,visitor.roomDance);return}
 if(visitor?.roomRestPose?.bed&&state==='bedSleep'){
  const p=visitor.roomRestPose,u=p.blend,l=p.lie,bench=u*(1-l),breath=p.quiet?0:sin(p.p*2.13+(m.o.seed||0))
  // Hip pivot remains on the assigned lane. Flat +Z feet / −Z head are local
  // to the bed, with a small knee bend so leather shoes never touch the footboard.
  m.root.position.y+=u*(.32-m.root.position.y)
  m.root.rotation.x=-1.553*l+.007*breath*l
  m.root.rotation.y=0;m.root.rotation.z=0
  m.chest.rotation.set(.08*bench+.009*breath*l,0,0)
  m.head.rotation.set(-.09*l+.10*bench,.07*l,0)
  for(let i=0;i<2;i++){
   const j=m.parts[i].j,{leg,knee,ankle,arm,lower}=m.parts[i]
   leg.quaternion.slerp(seatedLegs[i][0],bench)
   knee.quaternion.slerp(seatedLegs[i][1],bench)
   ankle.quaternion.slerp(seatedLegs[i][2],bench)
   leg.rotation.x+=(.23-leg.rotation.x)*l
   knee.rotation.x+=(-.39-knee.rotation.x)*l
   ankle.rotation.x+=(.16-ankle.rotation.x)*l
   arm.rotation.x+=(-.24-arm.rotation.x)*u
   arm.rotation.z+=(j*.13-arm.rotation.z)*l
   lower.rotation.x+=(-.61-lower.rotation.x)*u
  }
  return
 }
 if(visitor?.roomRestPose&&(state==='floorSit'||state==='squat'||state==='sideSleep'||state==='wallAsk'||state==='roomWave')){
  animateRoomHabit(m,state,visitor.roomRestPose);return
 }
 if(state=='air')for(let it of m.parts){it.arm.rotation.z=it.j*(2.2+.34*sin(t*11));it.leg.rotation.z=.4*it.j}
 if(state==='carry'){
  const wave=sin(t*6+m.o.seed)
  m.head.rotation.x=.133;m.chest.rotation.x=-.06
  for(const it of m.parts){
   it.arm.rotation.z=it.j*(1.41+.12*wave);it.arm.rotation.x=-.18
   it.lower.rotation.x=-.57;it.leg.rotation.x=.16*it.j*wave-.21;it.knee.rotation.x=.42
   it.ankle.rotation.x=-.11
  }
 }
 if(state==='bench'&&visitor?.bench){
  const q=visitor.bench,u=q.blend,h=m.body.scale.y,breath=sin(t*2.1+m.o.seed)
  // Keep the hips on the same slats across height and wardrobe variations.
  const hip=q.slot.top+.10*h,heel=.059+.113*h
  const kneeAngle=-Math.acos(clamp((hip-heel-.475*h)/(.518*h),-.35,.24))
  m.root.position.y+=((hip-.059)/h-m.root.position.y)*u
  m.chest.rotation.x=(.10+.024*breath)*u;m.head.rotation.x=(-.07+.044*breath)*u
  m.head.rotation.y=.18*sin(t*.94+m.o.seed)*u
  for(const it of m.parts){
   it.leg.rotation.x=kneeAngle*u;it.leg.rotation.z=it.j*.07*u
   it.knee.rotation.x=(-kneeAngle-.085)*u;it.ankle.rotation.x=.085*u;it.ankle.rotation.z=-it.leg.rotation.z
   it.arm.rotation.x=-.27*u;it.arm.rotation.z=it.j*(.36-.2*u);it.lower.rotation.x=-.83*u
  }
 }
 if(state==='roomShoulder'&&visitor?.roomPose){
  const p=visitor.roomPose,s=p.side
  m.root.position.y-=.087*p.wind+.07*p.drive+.082*p.brace
  m.chest.rotation.x+=.126*p.drive-.082*p.brace
  m.chest.rotation.y+=s*(.28*p.drive-.21*p.brace-.119*p.wind)
  m.chest.rotation.z+=s*(.21*p.drive-.29*p.brace)
  m.head.rotation.x+=.09*p.brace-.078*p.drive
  m.head.rotation.y-=s*(.19+.15*p.drive)
  m.head.userData.expression?.(.49+.41*p.drive)
  for(const limb of m.parts){
   const active=limb.j===s,amount=active?p.drive:p.brace
   limb.arm.rotation.x=-.25-.38*amount-.27*p.wind
   limb.lower.rotation.x=-.65-.37*amount+.23*p.wind
   limb.arm.rotation.z=limb.j*(.235+.39*p.brace+.14*p.drive)
   limb.leg.rotation.z=limb.j*(.061+.10*p.drive+.11*p.brace)
   limb.leg.rotation.x=-(active?.16:.069)*amount
   limb.knee.rotation.x=.135+.17*p.wind+.21*p.brace
  }
 }
 if(state==='roomFall'&&visitor?.roomFall){
  const side=Math.sign(visitor.tilt)||1,amt=Math.min(1,Math.abs(visitor.tilt)*.87)
  m.chest.rotation.x=.12+.11*amt;m.head.rotation.x=.135*amt
  m.head.userData.expression?.(.54*amt)
  for(const it of m.parts){
   it.arm.rotation.z=it.j*(.48+amt*(it.j===side?.68:.24))
   it.arm.rotation.x=-.33-.28*amt;it.lower.rotation.x=-.32-.43*amt
   it.leg.rotation.x=(it.j===side?-.40:.21)*amt
   it.leg.rotation.z=it.j*(.087+.08*amt);it.knee.rotation.x=(it.j===side?.53:.27)*amt
  }
 }

 if(state==='rest'){
  m.chest.rotation.x=.065;m.head.rotation.x=.048+.056*Math.sin(t*1.5+m.o.seed)
  for(const limb of m.parts){limb.arm.rotation.x=.012;limb.lower.rotation.x=-.43;limb.arm.rotation.z=limb.j*.06}
 }
 const beat=t*5+m.o.seed
 if(state==='talk'||state==='mad'){
  const angry=state==='mad'
  m.head.rotation.x=(angry?.085:.035)+.1*sin(beat)
  m.chest.rotation.x+=angry?.16:.027
  for(const it of m.parts)if(it.j===1||angry){
    it.arm.rotation.x=-.52+.25*sin(beat);it.lower.rotation.x=-1.07+.22*sin(beat+.25)
    it.arm.rotation.z=it.j*(angry?.62:.26)
  }
 }
 if(state==='doze'){m.chest.rotation.x=.17+.036*sin(beat*.4);m.head.rotation.x=.38+.074*cos(beat*.4)}
 if(state==='stretch'){
  for(const it of m.parts){it.arm.rotation.z=it.j*(1.92+1.05*sin(beat*.46));it.lower.rotation.x=-.31}
  m.chest.rotation.z=.17*cos(beat*.46);m.head.rotation.x=-.18
 }
 if(state==='recover'){
  const r=Math.abs(m.body.rotation.z)
  m.root.position.y-=.098;m.head.rotation.x=.14
  for(const it of m.parts){it.knee.rotation.x=.57;it.leg.rotation.x=-.29;it.arm.rotation.z=it.j*(.68+.09*min(3,r))}
 }
 if(m.paper.visible)holdPaper(m)
 else if(m.prop.visible||state=='eat'){m.head.rotation.x=.28;for(let it of m.parts){it.arm.rotation.x=-.58;it.lower.rotation.x=state=='eat'?-1.4+sin(t*7)*.46:-.95}}
 if(state==='eat'){
  const trying=Math.sin(t*9+(m.o.seed||0)*.33)
  m.chest.rotation.x=.272+.067*trying;m.head.rotation.x=.295+.08*trying
  for(const it of m.parts){
   it.arm.rotation.x=-.68-.115*trying
   it.lower.rotation.x=-1.16+it.j*.18+.31*trying
  }
 }
}
function tankAtmosphere(){
 bg('#1b252b','#928875')
 let halo=c.createRadialGradient(96,H*.21,12,100,H*.31,H*.82)
 halo.addColorStop(0,'#e0c8a189');halo.addColorStop(.42,'#b9ad8640');halo.addColorStop(1,'#131e2c54')
 rect(0,0,W,H,halo)
 const skirt=c.createLinearGradient(0,H*.61,0,H)
 skirt.addColorStop(0,'#72706700');skirt.addColorStop(.35,'#625748ab');skirt.addColorStop(1,'#302d319a')
 rect(0,H*.61,W,H*.39,skirt)
 // The room beyond the case is defocused, not a second sky inside the glass.
 for(let i=0;i<5;i++){
  const w=35+i*17,x=55*i+17,f=c.createLinearGradient(x,0,x+w,0)
  f.addColorStop(0,'#0e1b2600');f.addColorStop(.40,'#e0d1b911');f.addColorStop(.92,'#e9edce09');f.addColorStop(1,'#f4dca400')
  rect(x,0,w,H*.53,f)
 }
 const ash=c.createRadialGradient(218,H*.689,5,211,H*.719,W*.52)
 ash.addColorStop(0,'#0b141975');ash.addColorStop(1,'#161a2300');rect(0,H*.56,W,H*.44,ash)
}
const trialVector=new T.Vector3(),tankPickRay=new T.Raycaster(),tankUV=new T.Vector2()
const caseRings=Object.fromEntries(OjiRoomSize.choices.map(({id,paneX:x,paneZ:z})=>[id,[[-x,-z],[x,-z],[x,z],[-x,z]]]))
const compactCaseRing=(()=>{const {paneX:x,paneZ:z}=OjiRoomSize.get({size:"small",starterCompact:1});return [[-x,-z],[x,-z],[x,z],[-x,z]]})()
const paneHeight=5.19
let roomCoinPick=null
function roomCoinHit(x,y){
 const p=roomCoinPick
 if(!p||mode!=='home')return 0
 if(x===null&&y===null)return p.token
 return ((x-p.x)*(x-p.x)+(y-p.y)*(y-p.y))<=p.r*p.r?p.token:0
}
function tankScreen(x,y,z){
 trialVector.set(x,y,z).project(camera)
 return [W*(1+trialVector.x)*.5,H*(1-trialVector.y)*.5,trialVector.z]
}
function edgeGlints(rear,az,size){
 const caseRing=size.compact?compactCaseRing:caseRings[size.id]
 const cosA=Math.cos(az),sinA=Math.sin(az)
 const point=(corner,y)=>tankScreen(corner[0],y,corner[1]).slice(0,2)
 const lerp=(a,b,u)=>[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u]
 for(let i=0;i<caseRing.length;i++){
  const a=caseRing[i],b=caseRing[(i+1)%4],cant=((a[0]+b[0])*sinA+(a[1]+b[1])*cosA)*.5
  if((cant<.0001)!==rear)continue
  const a0=point(a,.08),b0=point(b,.08),a1=point(a,size.paneY??paneHeight),b1=point(b,size.paneY??paneHeight)
  const illusion=rear?'#cdddb616':'#e2f3df13'
  poly(illusion,0,...a0,...b0,...b1,...a1)
  if(cant>1.29&&!rear){
   let band=c.createLinearGradient(a1[0],a1[1],b0[0],b0[1])
   band.addColorStop(0,'#e6f2e862');band.addColorStop(.37,'#e9f0d62b');band.addColorStop(1,'#f0f6e002')
   poly(band,0,...lerp(a1,b1,.13),...lerp(a1,b1,.185),...lerp(a0,b0,.045),...lerp(a0,b0,.010))
   poly('#f5f7e721',0,...lerp(a1,b1,.186),...lerp(a1,b1,.198),...lerp(a0,b0,.069),...lerp(a0,b0,.059))
   poly('#edffd012',0,...lerp(a1,b1,.76),...lerp(a1,b1,.84),...lerp(a0,b0,.66),...lerp(a0,b0,.643))
  }
  line(rear?'#c2dcce30':'#c4ddd79b',rear?1.08:1.45,...a0,...a1,...b1)
  line(rear?'#233e4059':'#dbe4d260',.87,a0[0]+1.75,a0[1]-.5,a1[0]+1.75,a1[1],b1[0]+1.75,b1[1])
  if(!rear){
   line('#dbe8d566',.9,...a0,...b0)
   line('#1a292c25',.9,a0[0],a0[1]+2,b0[0],b0[1]+1.8)
  }
 }
}
// Match the warm brass of the front plate. The mark and label work without colour.
function displayTag(x,y,text,active=true){
 const pc=mode==='home'&&OjiDesk.large(),w=text==='座る'?46:pc?53:68,half=w*.5,h=pc?19:23
 let at=clamp(x,half+5,W-half-5),best=Infinity
 // Prefer an offset label to covering the face of a visitor in the next seat.
 for(const offset of [0,x<W*.5?-36:36,x<W*.5?36:-36]){
  const test=clamp(x+offset,half+5,W-half-5)
  let cost=abs(test-x)*.05
  for(const m of front){
   const v=m.head.getWorldPosition(trialVector),[qx,qy]=tankScreen(v.x,v.y,v.z)
   if(abs(qy-y+18)<21&&abs(qx-test)<half+11)cost+=half+11-abs(qx-test)
  }
  if(cost<best){at=test;best=cost}
  if(cost===0)break
 }
 const style=active?'#1463d5':'#b3efd4'
 if(x<1||x>W-1||y<64||y>H*.855)return
 const top=y-h-8
 c.save();c.lineJoin='round';c.beginPath()
 c.moveTo(at-half+5,top);c.lineTo(at+half-5,top);c.quadraticCurveTo(at+half,top,at+half,top+5)
 c.lineTo(at+half,top+h-5);c.quadraticCurveTo(at+half,top+h,at+half-5,top+h)
 const tip=clamp(x,at-half+9,at+half-9)
 c.lineTo(tip+4,top+h);c.lineTo(x,y-1);c.lineTo(tip-4,top+h)
 c.lineTo(at-half+5,top+h);c.quadraticCurveTo(at-half,top+h,at-half,top+h-5)
 c.lineTo(at-half,top+5);c.quadraticCurveTo(at-half,top,at-half+5,top);c.closePath()
 c.fillStyle=style;c.fill();c.strokeStyle='#172331';c.lineWidth=1.5;c.stroke()
 if(active){
  line('#ffffff',pc?1.32:1.75,at-half+6,top+(pc?h*.52:12),at-half+(pc?9:10),top+(pc?h*.69:16),at-half+(pc?14:17),top+(pc?h*.35:8))
  txt(text,at+(pc?5:8),top+h*.51,pc?11:14,'#ffffff',0)
 }else txt(text,at,top+h*.51,14,'#14202a',0)
 c.restore()
}
function landingHalo(x,y,z,rad,elev,col){
 const [cx,cy]=tankScreen(x,y,z)
 c.beginPath();c.ellipse(cx,cy,rad,rad*sin(elev),0,0,2*PI)
 c.strokeStyle='#19252ad1';c.lineWidth=3.8;c.stroke();c.strokeStyle=col;c.lineWidth=1.9;c.stroke()
}
let roomMark=null
function tankMarkHit(x,y){
 return mode==='home'&&roomMark&&Math.abs(x-roomMark.x)<19&&Math.abs(y-roomMark.y)<17?roomMark.actor:null
}
function noticeTank(m,a,stalled){
 const stamp=a.noticeAt
 if(!Number.isFinite(stamp)||a.held||a.placing||a.launched||a.roomFall||a.roomShoulder||a.snackSlide)return 0
 const age=t-stamp
 if(age<0||age>.97)return 0
 const waking=a.action==='sideSleep'||a.action==='bedSleep'
 const quiet=typeof roomMotion!=='undefined'&&roomMotion?.matches
 const bend=Math.min(1,age/.16,(.97-age)/.30)
 const blend=bend*bend*(3-2*bend)
 if(waking){
  // A sleepy glance doesn't interrupt the nap or turn the sleeper into a diner.
  m.head.rotation.x+=.07*blend
  m.head.rotation.y+=.10*blend
  return 0
 }
 const face=Math.atan2(camera.position.x-a.x/32,camera.position.z-a.z/32)
 const delta=Math.atan2(sin(face-m.body.rotation.y),cos(face-m.body.rotation.y))
 const sway=stalled?.16:.89
 if(!stalled)m.body.rotation.y+=delta*sway*blend
 m.head.rotation.y+=clamp(delta*(1-sway*blend),-.67,.67)*blend
 m.head.rotation.x-=clamp(Math.atan2(camera.position.y-1.9,Math.hypot(camera.position.x-a.x/32,camera.position.z-a.z/32)),.27,.70)*.79*blend
 m.chest.rotation.x-=.042*blend
 if(stalled||quiet)return 0
 const q=clamp((age-.015)/.34,0,1),hop=sin(PI*q)**1.2
 for(const limb of m.parts){
  limb.knee.rotation.x+=.16*hop
  limb.arm.rotation.z+=limb.j*.14*hop
 }
 return .248*hop
}
function roomStatue(person){
 if(!person?.shopPersonId||!globalThis.OjiChampionStatue)return null
 const proof={...person,personId:person.shopPersonId}
 const m=makeMan({...person})
 try{return OjiChampionStatue.factory(T,m,proof)}finally{cleanup(m)}
}
// Desktop framing is visual only. The same simulation dimensions, projected picking
// and user zoom are used; a rotation does not pump the zoom. Off-screen furniture previews stay unchanged.
function frameDeskAquarium(size,height,zoom,elev){
 const y=(size.paneY??paneHeight),s=size.scale,nominal=-.25,tilt=.73
 const topDepth=2*s*(5.43*Math.abs(Math.sin(nominal))+6.06*Math.cos(nominal))
 const envelope=(y+.56)*Math.cos(tilt)+topDepth*Math.sin(tilt)
 const k=height*.614/Math.max(1,envelope)*zoom
 const centerY=height*.418+((y-.54)*.5-1.08)*Math.cos(elev)*k
 return {k,centerY}
}
let focusHeadY=NaN
function vivarium(people,f,index,orbit,focused=null,roomPreview=null){
 init()
 if(!diorama){diorama=TankWorld.create();world.add(diorama.root)}
 const size=OjiRoomSize.get(roomPreview?roomPreview.room:OjiRoomPlay.openRoom(data)),s=size.scale
 const az=orbit.az,elev=orbit.elev,scale0=scale,sa=Math.sin(az),ca=Math.cos(az),ce=Math.cos(elev),se=Math.sin(elev)
 const desk=!roomPreview&&mode==='home'&&OjiDesk.large()?frameDeskAquarium(size,H,orbit.zoom,elev):null
 const band=roomPreview?.viewBand,fit=band&&band.bottom-band.top>66
 const k=fit?min((W-(roomPreview.zoomed?7:22))/(2*s*(5.43*abs(ca)+6.06*abs(sa))),
   (band.bottom-band.top-15)/(2*s*(5.43*abs(sa)+6.06*abs(ca))*se+(size.compact?size.paneY+.56:5.75)*ce)):desk?.k??Math.min(30,H*.044,s>1?(W-12)/(2*(s*(5.43*abs(ca)+6.06*abs(sa))+1.25)):1/0)*orbit.zoom // v90: the wider large room is framed to the phone's width; other sizes as before
 // v93: おじ観察モード. The camera can look at one person (fx,fz) instead of the room's
 // centre; fw blends between the two so entering and leaving glide.
 const fx=roomPreview?0:orbit.fx||0,fz=roomPreview?0:orbit.fz||0,fw=roomPreview?0:clamp(orbit.fw||0,0,1)
 const centerY=(fit?(band.top+band.bottom)*.5+(2.325-(size.compact?.61:0)-1.08)*ce*k:desk?.centerY??H*.49)*(1-fw)+H*(desk?.5:.24)*fw
 // v94: close up, the camera aims at the face (head height from the last frame).
 const lookY=1.08*(1-fw)+(Number.isFinite(focusHeadY)&&focused?focusHeadY-.12:1.08)*fw
 const centerX=W*(.5*(1-fw)+(desk?.36:.5)*fw)
 scale=k
 c.save();c.lineJoin='round'
 tankAtmosphere()
 camera.left=-centerX/k;camera.right=(W-centerX)/k;camera.top=centerY/k;camera.bottom=(centerY-H)/k
 camera.position.set(fx+sa*ce*35,se*35+lookY,fz+ca*ce*35)
 camera.up.set(-sa*se,ce,-ca*se)
 camera.lookAt(fx,lookY,fz);camera.updateProjectionMatrix();camera.updateMatrixWorld()
 const ratio=OjiOptions.renderRatio(gl?1.75:1.15,!!gl),w=Math.round(W*ratio),h=Math.round(H*ratio)
 if(layer.width!==w||layer.height!==h){if(gl)gl.setSize(w,h,false);else{layer.width=w;layer.height=h;pixels=software.createImageData(w,h);depth=new Float32Array(w*h)}}
 let items=people.map(a=>[a.o])
 peopleReady(items)
 for(const obj of world.children)if(!obj.isLight)obj.visible=false
 diorama.root.visible=true
 diorama.setFood(f);diorama.setShadows(people,f);diorama.setScuffle(people,t)
 OjiRoomPlay.scene(diorama,f,roomPreview,!gl,roomStatue)
 const finding=!roomPreview&&mode==='home'?roomCoinLive.view():null
 const roomCoin=finding&&Number.isFinite(finding.fall)&&prefersCalm()?{...finding,fall:undefined}:finding
 OjiRoomCoin.render(T,diorama.root,roomCoin,az)
 roomCoinPick=null
 if(roomCoin&&!Number.isFinite(roomCoin.coin)&&!Number.isFinite(roomCoin.fall)){
  const [x,y]=tankScreen(roomCoin.x/32,.24,roomCoin.z/32)
  if(x>11&&x<W-11&&y>75&&y<H*.86)roomCoinPick={x,y,r:clamp(k*.38,9,14),token:roomCoin.token}
 }
 if(!roomPreview&&mode==='home')roomCoinMark(roomCoinPick?.x,roomCoinPick?.y,roomCoinPick?.token)
 lastTank=people;tankOptions={az,elev,k}
 for(let i=0;i<front.length;i++){
  let m=front[i],a=people[i],fly=a.action==='air',walk=a.walk||0
  m.body.visible=true
  m.body.userData.personSlot=i
  animate(m,{phase:t*(7.7+walk),x:a.x/32,z:a.z/32,vx:walk*3.9,vz:0,guard:false},{x:a.x/32+Math.cos(a.dir),z:a.z/32+Math.sin(a.dir)},i,false)
  m.body.rotation.order='YXZ'
  m.body.rotation.y=Math.atan2(Math.cos(a.dir),Math.sin(a.dir))
  m.body.rotation.x=fly?.04:0;m.body.rotation.z=(a.held?Math.sin(t*9)*.14:0)+a.tilt
  const pose=a.roomRestPose,resting=pose&&(a.action==='sideSleep'||a.action==='floorSit'||a.action==='squat'||a.action==='bedSleep'||roomExerciseKeys.has(a.action))
  if(a.action==='sideSleep'&&pose)m.body.rotation.z+=pose.side*(1.552+.016*(pose.quiet?0:sin(t*1.87)))*pose.lie
  animateTankBody(m,a.action,a);OjiRoomPlay.avatar(m,a)
  const noticeY=noticeTank(m,a,!!(resting||a.bench||a.action==='eat'||a.roomHabit))
  let sole=0
  if(!fly&&!a.bench&&!resting){sole=100;for(const {shoe} of m.parts){
   shoe.updateWorldMatrix(true,false)
   const e=shoe.matrixWorld.elements
   sole=min(sole,e[13]-.584*e[5]+.081*e[9]-.203*abs(e[9])-.105*abs(e[1]))
  }}
  // Rotate around the torso in flight, rather than swinging the head below the floor.
  const roll=m.body.rotation.z,center=m.root.position.y*m.body.scale.y,offset=center*sin(roll)
  m.body.position.x+=offset*cos(m.body.rotation.y)
  m.body.position.z-=offset*sin(m.body.rotation.y)
  const shift=center*(1-cos(roll))-(a.action==='roomFall'?.916*abs(sin(roll))**1.84:0)
  m.body.position.y=.059+a.y/32+(a.furnDeck||0)+noticeY+(resting?0:fly||a.bench||a.held?shift:abs(roll)>.08?max(-sole,shift):-sole)
 if(a.roomLedge&&a.action==='glassLedge')poseGlassLedge(m,a,size)
 }
 world.updateMatrixWorld(true)
 for(let i=0;i<front.length;i++){
  const m=front[i],a=people[i],grounded=String(a.action||'').startsWith('dance')||a.action==='sideSleep'||a.action==='floorSit'||a.action==='squat'||a.action==='bedSleep'||roomExerciseKeys.has(a.action)
  const low=m.skin(grounded)
  if(grounded&&Number.isFinite(low)){
   m.body.position.y+=.061+(a.roomRestPose?.bed?a.roomRestPose.surface:0)-low
   m.body.updateMatrixWorld(true)
  }
 }
 edgeGlints(true,az,size)
 activePick=true
 if(gl)gl.render(world,camera);else cpuDraw()
 c.drawImage(layer,0,0,W,H)
 frontGlassWithEscape(people,az,size,k)
 const who=people.findIndex(a=>a.i===index)
 roomMark=null
 for(let i=0;i<people.length;i++){
  const a=people[i],target=a.held&&a.targetSeat
  if(i!==who&&a!==focused&&!a.held&&a.action!=='mad'&&a.action!=='sideSleep'&&a.action!=='bedSleep'&&a.action!=='wallAsk')continue
  const v=front[i].head.getWorldPosition(trialVector)
  if(a===focused)focusHeadY=v.y
  const [x,hairY]=tankScreen(v.x,v.y,v.z),y=hairY-max(9,k*.265)
  if(a.held){
   const returning=a.roomEscape?.returnPoint
   if(returning)landingHalo(returning[0]/32,.067,returning[1]/32,.50*k,elev,'#99dcf6')
   else if(target)landingHalo(target.x/32,target.top+.03,target.z/32,.50*k,elev,'#99dcf6')
   else if(!a.roomEscape)landingHalo(a.x/32,.066,a.z/32,.50*k,elev,'#ffda8e')
  }
  // The badge would sit on a dancer's body once he is upside down, so it rests during a dance battle.
  // v93: the entrant is marked by a small blue chevron instead of the 出場中 label.
  if(!target&&i===who&&!a.roomDance&&x>10&&x<W-10&&y>70){
   const r=clamp(k*.2,5.2,8.4),top=y-4-r*1.15
   c.save();c.beginPath();c.moveTo(x-r,top);c.lineTo(x+r,top);c.lineTo(x,top+r*1.15);c.closePath()
   c.lineJoin='round';c.strokeStyle='#0b1c2a';c.lineWidth=2.4;c.stroke();c.fillStyle='#79c8ff';c.fill();c.restore()
  }
  // v93: the old inspect triangle is retired; the observing camera and card show the choice.
  if(false&&a===focused&&!a.held&&!a.placing&&!a.launched&&x>16&&x<W-16&&y>80&&y<H*.83){
   // A pale, independent triangle means inspect, not the blue active-player badge.
   const top=y-(i===who?43:13),r=clamp(k*.235,6.2,9.6)
   c.save();c.beginPath();c.moveTo(x-r,top);c.lineTo(x+r,top);c.lineTo(x,top+r*1.23);c.closePath()
   c.strokeStyle='#132431';c.lineWidth=2.35;c.stroke();c.fillStyle='#ffe1a0';c.fill();c.restore()
   roomMark={actor:a,x,y:top+r*.5}
  }
  const p=a.roomRestPose
  if((a.action==='sideSleep'||a.action==='bedSleep')&&p?.lie>.84&&x>12&&x<W-22&&hairY>85&&hairY<H*.86){
   // A tiny neutral cue, stationary in reduced-motion. Physical pose is readable without it.
   const away=x>W-60?-1:1,drift=p.quiet?0:sin(t*2.1+i*.84)*1.8,drop=i===who?10:21
   txt('z',x+away*11,hairY-drop+drift,11,'#faf1d9',0)
   txt('z',x+away*17,hairY-drop-7+drift,8,'#eee5cb',0)
  }
  if(a.action==='wallAsk'&&p&&p.hit>=0&&!p.quiet&&t-p.stamp<.135){
   const joint=front[i].parts[p.hit%2].lower
   const v=trialVector.set(0,-.46,.047)
   v.applyMatrix4(joint.matrixWorld)
   const [ex,ey]=tankScreen(v.x,v.y,v.z)
   c.save();c.globalAlpha=clamp(1-(t-p.stamp)/.135,0,1)
   line('#fff6c3',1.4,ex-2,ey-4,ex-7,ey-8)
   line('#fdfcf1',1.1,ex+3,ey-4,ex+7,ey-9);c.restore()
  }
  if(a.action==='mad'&&x>5&&x<W-5&&y>83){
   const dx=x>W-42?-1:1
   move(x+dx*(max(7,k*.18)+10),hairY-4,.14*sin(t*12),1+.095*sin(t*10))
   for(let j=0;j<4;j++){
    c.rotate(PI*.5)
    line('#fff6d2',3.8,2,7,2.7,3.1,7,2);line('#c04425',2.2,2,7,2.7,3.1,7,2)
   }
   end()
  }
 }
 c.restore();scale=scale0
 diorama.root.visible=false
 for(const obj of world.children)if(obj!==diorama.root)obj.visible=true
 for(const m of front)m.body.visible=false
}
function frontGlassWithEscape(people,az,size,k){
 // A 2D perimeter overlay cannot depth-test against a person already outside.
 // Remove only that close figure's projected capsule from the overlay; the 3D pass is unchanged.
 const aSin=Math.sin(az),aCos=Math.cos(az),wx=size.paneX*32,wz=size.paneZ*32
 const i=people.findIndex(a=>a.roomEscape&&(
  Math.abs(a.x)>wx+1&&Math.sign(a.x)*aSin>.10||Math.abs(a.z)>wz+1&&Math.sign(a.z)*aCos>.10))
 if(i<0||!front[i]){edgeGlints(false,az,size);return}
 const m=front[i],body=m.body.position,head=m.head.getWorldPosition(projectedHair)
 const [hx,headY]=tankScreen(head.x,head.y,head.z),[fx,footY]=tankScreen(body.x,body.y,body.z)
 const x=(hx+fx)*.5,y=(headY+footY)*.5,w=Math.max(3,k*(.60+Math.max(0,(m.o.kg-88))*.0017))
 const h=Math.max(w,Math.abs(footY-headY)*.59+k*.25)
 if(!Number.isFinite(x+y+w+h)){edgeGlints(false,az,size);return}
 c.save();c.beginPath();c.rect(-4,-4,W+8,H+8)
 c.ellipse(x,y,w,h,0,0,2*Math.PI);c.clip('evenodd')
 edgeGlints(false,az,size);c.restore()
}
function visibleTankHit(x,y){
 if(mode!=='home'||!lastTank||!diorama||!tankOptions||x<0||x>=W||y<0||y>=H)return null
 if(!gl&&activePick&&pickBuffer&&pickH>0){
  const u=Math.floor(x*pickW/W),v=Math.floor(y*pickH/H)
  const item=pickBuffer[u+v*pickW]
  return item>=0?lastTank[item]:null
 }
 // The closest intersection with the actual animated meshes wins on a GPU device.
 tankUV.set(2*x/W-1,1-2*y/H);tankPickRay.setFromCamera(tankUV,camera)
 let nearest=Infinity,selected=null
 for(let i=0;i<front.length;i++){
  const model=front[i],actor=lastTank[i],body=model.body
  const feet=body.position,ray=tankPickRay.ray
  const relaxed=String(actor.action||'').startsWith('dance')||actor.action==='sideSleep'||actor.action==='floorSit'||actor.action==='squat'||actor.action==='bedSleep'||roomExerciseKeys.has(actor.action)
  if(ray.distanceSqToPoint(new T.Vector3(feet.x,relaxed?.62:feet.y+1.1,feet.z))>(relaxed?3.55:1.38))continue
  const hits=tankPickRay.intersectObject(body,true)
  if(hits.length&&hits[0].distance<nearest){nearest=hits[0].distance;selected=actor}
 }
 if(!selected)return null
 const propHit=tankPickRay.intersectObjects([diorama.decor,diorama.food,diorama.stage,diorama.exterior,...(diorama.root.userData.custom?[diorama.root.userData.custom]:[])],true).find(h=>{
  for(let o=h.object;o&&o!==diorama.root;o=o.parent)if(!o.visible)return false
  return true
 })
 return propHit&&propHit.distance+.0001<nearest?null:selected
}

// Market cards use a small render of the original 3D heads once per bout.
function fighterHeads(a,b){
 if(pawns.length!==2||pawns.some(m=>!portraitMaps.get(Portrait.mapKey(m.o))?.image))return false
 const old=camera.clone(),oldNodes=world.children.map(node=>[node,node.visible]),w=224,h=100
 const faces=pawns.map((m,j)=>{
  const head=m.head.clone(true)
  head.position.set(j?.31:-.31,0,0);head.rotation.set(-.025,j?-.49:.49,0)
  head.visible=true;world.add(head)
  return head
 })
 for(const [node] of oldNodes)if(!node.isLight)node.visible=false
 try{
  camera.left=-.62;camera.right=.62;camera.top=.255;camera.bottom=-.30
  camera.position.set(0,0,42);camera.up.set(0,1,0);camera.lookAt(0,0,0);camera.updateProjectionMatrix();camera.updateMatrixWorld()
  if(gl)gl.setSize(w,h,false)
  else{layer.width=w;layer.height=h;pixels=software.createImageData(w,h);depth=new Float32Array(w*h)}
  world.updateMatrixWorld()
  if(gl)gl.render(world,camera);else cpuDraw()
  for(const [j,d] of [a,b].entries()){
   const ctx=d.getContext('2d');ctx.clearRect(0,0,d.width,d.height)
   // The combat HUD needs a face, not the model's full neck. The 3D figure is unchanged.
   ctx.drawImage(layer,112*j+11,0,90,80,0,0,d.width,d.height)
   d.classList?.add('faceReady')
  }
  return true
 }finally{
  camera.copy(old);camera.updateMatrixWorld()
  for(const f of faces)f.removeFromParent()
  for(const [node,v] of oldNodes)node.visible=v
 }
}
// Compact fifty-card contact print: the same real head, ears, hair and fit,
 // rendered in a tiny buffer. There is no H-dependent full-body crop.
 function recruitMiniPortrait(o,target){
  init()
  const map=faceTexture(Portrait.mapKey(o))
  if(!map.image||!gl&&!map.pixels)return false
  const w=target.width,h=target.height,g=target.getContext('2d')
  if(!g||w<10||h<10)return false
  const old=camera.clone(),prior=activePick,vis=world.children.map(n=>[n,n.visible])
  let head=null
  try{
   for(const [node] of vis)node.visible=!!node.isLight // v90: a plain group has no isLight; undefined counts as visible
   activePick=false
   head=group(world);head.rotation.set(-.078,-.37,.016,'YXZ')
   const slot=Portrait.slot(o)
   head.scale.x=slot>=4?[1.007,.959,1.028,1][slot-4]*[1,1.022,.979,1.014][o.face]:[1,1.065,.94,1.035][o.face]
   humanHead(head,o,Portrait.tone(o),true)
   const height=.586,width=height*w/h
   camera.left=-width*.5;camera.right=width*.5;camera.top=.290;camera.bottom=camera.top-height
   camera.position.set(0,0,42);camera.up.set(0,1,0);camera.lookAt(0,0,0);camera.updateProjectionMatrix();camera.updateMatrixWorld()
   world.updateMatrixWorld()
   if(gl){gl.setSize(w,h,false);gl.render(world,camera)}
   else{
    if(layer.width!==w||layer.height!==h){layer.width=w;layer.height=h;pixels=software.createImageData(w,h);depth=new Float32Array(w*h)}
    cpuDraw()
   }
   g.clearRect(0,0,w,h);g.drawImage(layer,0,0,w,h)
   // Paper vignette: soften the last few pixels of the neck, not the face.
   g.save();g.globalCompositeOperation='destination-in'
   const edge=g.createLinearGradient(0,h*.79,0,h*.99)
   edge.addColorStop(0,'#fff');edge.addColorStop(1,'#ffffff00')
   g.fillStyle=edge;g.fillRect(0,0,w,h);g.restore()
   return true
  }finally{
   if(head){head.removeFromParent();head.traverse(m=>{if(m.isMesh&&!Object.values(geo).includes(m.geometry))m.geometry.dispose()})}
   activePick=prior
   camera.copy(old);camera.updateProjectionMatrix();camera.updateMatrixWorld()
   for(const [node,visible] of vis)node.visible=visible
  }
}
// Read-only pose capture for the collector card: once per visible model,
// independent of matchup/player HUDs. The paint target is only 196×256.
function cardPrintPortrait(o,target){
 const m=front[0],tex=portraitMaps.get(Portrait.mapKey(o))
 if(!m||m.o!==o||!tex?.image||(!gl&&!tex.pixels))return false
 const old=camera.clone(),s=new T.Vector3(),vis=world.children.map(n=>[n,n.visible])
 for(const [n] of vis)n.visible=n.isLight||n===m.body
 m.head.getWorldPosition(s)
 const viewH=.90,viewW=viewH*target.width/target.height
 try{
  camera.left=s.x-viewW*.50;camera.right=s.x+viewW*.50
  camera.top=s.y+.263;camera.bottom=camera.top-viewH
  camera.position.set(0,0,42);camera.up.set(0,1,0);camera.lookAt(0,0,0);camera.updateProjectionMatrix();camera.updateMatrixWorld()
  const w=target.width,h=target.height
  if(gl){gl.setSize(w,h,false);gl.render(world,camera)}
  else{layer.width=w;layer.height=h;pixels=software.createImageData(w,h);depth=new Float32Array(w*h);cpuDraw()}
  const g=target.getContext('2d');g.clearRect(0,0,w,h);g.drawImage(layer,0,0,w,h)
  return true
 }finally{
  camera.copy(old);camera.updateProjectionMatrix();camera.updateMatrixWorld()
  for(const [n,value] of vis)n.visible=value
 }
}

// One neutral bust of the same actor with their actual wardrobe material.
 // The room's actors, current poses, selection and camera are never edited.
 function roomProfilePortrait(o,canvas,standalone=false){
  const source=front.find(m=>m.o===o)
  if((!standalone&&!source?.head)||!o||!canvas?.getContext)return false
  if(standalone)init()
  const key=Portrait.mapKey(o),tex=standalone?faceTexture(key):portraitMaps.get(key)
  // A one-shot print must wait for both skin maps. The main arena can
  // repaint later, but a cold unloaded ear map here would stay bright white.
  const mats=standalone?[tex,faceTexture(10+Portrait.slot(o))]:[tex]
  if(standalone){
   const special=OjiSpecials.kind(o)>=0
   const style=special?OjiSpecials.base(o):(OjisanWardrobe.get(o.ojiLook?.outfit)?.family??o.style)
   // This bust never includes the pants. Prime the same upper-body atlas
   // bindMan uses, so the snapshot will not freeze an unloaded white shirt.
   const cloth=Number.isInteger(style)?asset(2+style).mat?.map:null
   if(cloth)mats.push(cloth)
  }
  if(mats.some(x=>!x?.image||(!gl&&(!software||!x.pixels))))return false
  const g=canvas.getContext('2d');if(!g)return false
  const oldCamera=camera.clone(),priorW=layer.width,priorH=layer.height,priorPixels=pixels,priorDepth=depth,priorPick=activePick
  const nodes=world.children.map(node=>[node,node.visible]),w=canvas.width,h=canvas.height
  let bust=null
  try{
   for(const [node] of nodes)if(!node.isLight)node.visible=false
   activePick=false
   bust=makeMan(o,false)
   const facing=standalone?.matchSide,matchBust=facing===1||facing===-1
   bust.body.visible=true;bust.body.position.set(0,0,0);bust.body.rotation.set(0,matchBust?facing*.49:.14,0)
   bust.head.rotation.set(-.031,matchBust?-facing*.095:.075,0)
   for(const {j,arm,lower} of bust.parts){
    arm.rotation.set(.035,-j*.03,j*.105);lower.rotation.x=-.045
   }
   world.updateMatrixWorld(true);bust.skin()
   const head=bust.head.getWorldPosition(new T.Vector3())
   const height=matchBust?.82:.975,wide=height*w/h
   camera.left=head.x-wide*.5;camera.right=head.x+wide*.5
   camera.top=head.y+(matchBust?.293:.272);camera.bottom=camera.top-height
   camera.position.set(0,0,42);camera.up.set(0,1,0);camera.lookAt(0,0,0);camera.updateProjectionMatrix();camera.updateMatrixWorld()
   if(gl){gl.setSize(w,h,false);gl.render(world,camera)}
   else{layer.width=w;layer.height=h;pixels=software.createImageData(w,h);depth=new Float32Array(w*h);cpuDraw()}
   g.clearRect(0,0,w,h);g.drawImage(layer,0,0,w,h);return true
  }finally{
   if(bust)cleanup(bust)
   activePick=priorPick
   camera.copy(oldCamera);camera.updateProjectionMatrix();camera.updateMatrixWorld()
   for(const [node,v] of nodes)node.visible=v
   if(gl)gl.setSize(priorW,priorH,false)
   else{layer.width=priorW;layer.height=priorH;pixels=priorPixels;depth=priorDepth}
  }
 }

return {prefaces,facesReady,studio,draw,reset,setMatchVenue,vivarium,fighterHeads,cardPrintPortrait,recruitMiniPortrait,roomProfilePortrait,tankHit:visibleTankHit,tankMarkHit,roomCoinHit,tankScreen,tankOptions:()=>tankOptions,gaugeProof:()=>lastGaugeData,launch(a,finish=false){
 let j=a===P?0:1,b=j?P:E,m=pawns[j]
 animate(m,a,b,j,false)
 const pit=matchVenue==='underground'&&typeof SLunderground!=='undefined'
 return dynamics.launch(m,a,b,finish,pit?[]:stationBoxes,pit&&finish?RING:0,pit&&finish?SLunderground.contact:null)
},toggle(){overhead=!overhead;return this.label()},label(){return overhead?'斜め視点':'真上視点'}}
})()

