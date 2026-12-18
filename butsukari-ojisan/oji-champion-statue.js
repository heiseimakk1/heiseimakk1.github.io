/* Original statue renderer. Inputs must already be a *proved* frozen champion snapshot. */
globalThis.OjiChampionStatue=(()=>{
 const maps=new WeakMap(),mats=new Map()
 function texture(T,map){
  if(!map?.image||!map.image.width)return null
  if(maps.has(map))return maps.get(map)
  try{
   const c=document.createElement('canvas');c.width=192;c.height=192
   const a=c.getContext('2d',{willReadFrequently:true});a.drawImage(map.image,0,0,192,192)
   const d=a.getImageData(0,0,192,192),b=d.data
   for(let i=0;i<b.length;i+=4){
    const y=(b[i]*.24+b[i+1]*.56+b[i+2]*.20)/255,a=84*(y-.61)
    b[i]=184+a;b[i+1]=136+a;b[i+2]=54+a*.49;b[i+3]=255
   }
   a.putImageData(d,0,0);const m=new T.CanvasTexture(c);m.colorSpace=T.SRGBColorSpace;m.pixels=b;maps.set(map,m);return m
  }catch{return null}
 }
 function gold(T,source,head){
  const tex=texture(T,source?.map)
  const key=tex??(head?'goldFace':'goldBody')
  if(!mats.has(key))mats.set(key,new T.MeshPhongMaterial({map:tex,color:tex?0xffffff:head?0xc59443:0xbc8638,specular:0xffd889,shininess:87,side:T.FrontSide}))
  return mats.get(key)
 }
 function emblem(T,name){
  const c=document.createElement('canvas');c.width=384;c.height=104;const g=c.getContext('2d')
  const gr=g.createLinearGradient(0,0,384,104);gr.addColorStop(0,'#3e2a1a');gr.addColorStop(.46,'#816747');gr.addColorStop(1,'#4b301b')
  g.fillStyle=gr;g.fillRect(0,0,384,104);g.strokeStyle='#bb9c63';g.lineWidth=3;g.strokeRect(5,5,374,94)
  g.textAlign='center';g.textBaseline='middle';g.fillStyle='#dec38d';g.font='bold 17px "Noto Sans CJK JP",sans-serif';g.fillText('地下闘技大会　SS 制覇',192,25,345)
  g.fillStyle='#241a12';g.font='bold 39px "Noto Sans CJK JP",sans-serif';g.fillText(name,192,63,350)
  g.fillStyle='#ddc08d';g.globalAlpha=.64;g.fillText(name,192,61,350)
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.pixels=g.getImageData(0,0,384,104).data
  return new T.MeshPhongMaterial({map:tex,color:0xffffff,shininess:45,specular:0x755231})
 }
 function move(m){
  m.root.rotation.set(.035,-.17,-.014);m.root.position.y=1.055
  m.chest.rotation.set(.17,-.62,-.135);m.head.rotation.set(-.087,.52,.09)
  for(const p of m.parts){
   const j=p.j
   p.leg.rotation.set(j===1?-.17:.12,.16*j,.143*j)
   p.knee.rotation.set(j===1?.29:.20,0,0)
   p.ankle.rotation.x=-(p.leg.rotation.x+p.knee.rotation.x)
   p.arm.rotation.set(j===1?-.58:.32,.34*j,.23*j)
   p.lower.rotation.set(j===1?-.70:-.66,.16*j,0)
  }
 }
 function factory(T,m,source){
  if(!source||typeof source.personId!=='string'||!source.personId||!source.name?.trim()||!m?.body)return null
  // Verify the detached render rig really came from this snapshot, even for identical names.
  const appearance=['shape','style','hair','gl','wh','face','gray','tone','seed','cm','kg']
  if(m.o.name!==source.name||appearance.some(k=>!Number.isFinite(source[k])||m.o[k]!==source[k]))return null
  if(source.identity!==undefined&&source.identity!==m.o.identity)return null
  for(const k of ['face','hair'])if(source.ojiLook?.[k]!==m.o.ojiLook?.[k])return null
  if(JSON.stringify(source.ojiSurgeryV1??null)!==JSON.stringify(m.o.ojiSurgeryV1??null))return null
  const root=new T.Group(),cast=new T.Group(),plinth=new T.Group()
  root.add(cast,plinth)
  const name=Array.from(source.name.trim()).slice(0,18).join('')
  move(m);m.body.updateWorldMatrix(true,true);m.skin()
  const inv=m.body.matrixWorld.clone().invert(), getLocal=new T.Matrix4()
  const groupHeads=new Set();m.head.traverse(o=>groupHeads.add(o))
  m.body.traverse(x=>{
   if(!x.isMesh||!x.visible||!x.geometry.attributes.position||x.userData.ojCostume)return
   const g=x.geometry.clone()
   g.deleteAttribute('color');g.applyMatrix4(getLocal.multiplyMatrices(inv,x.matrixWorld))
   if(!g.attributes.normal)g.computeVertexNormals()
   const mesh=new T.Mesh(g,gold(T,x.material,groupHeads.has(x)))
   mesh.frustumCulled=true;cast.add(mesh)
  })
  // Uniform scaling preserves all reconstructed proportions; foot is set onto the plinth with no root simulation.
  const box=new T.Box3().setFromObject(cast)
  if(!Number.isFinite(box.min.y)||box.isEmpty())return null
  const s=.94
  cast.scale.setScalar(s);cast.position.y=.43-box.min.y*s
  const base=new T.MeshPhongMaterial({color:0x322b2a,shininess:19,specular:0x463734})
  const edge=new T.MeshPhongMaterial({color:0x8e5a27,shininess:68,specular:0xdcaa58})
  function block(w,h,d,y,m){const q=new T.Mesh(new T.BoxGeometry(w,h,d),m);q.position.y=y;plinth.add(q)}
  block(1.08,.115,.83,.059,base);block(1.02,.025,.78,.126,edge);block(.93,.248,.71,.262,base);block(.985,.045,.76,.411,edge)
  const badge=new T.Mesh(new T.PlaneGeometry(.69,.184),emblem(T,name));badge.position.set(0,.265,.358);plinth.add(badge)
  root.userData.ojStatue=true;root.userData.sourcePersonId=source.personId;root.userData.footprint=[1.10,.86]
  root.userData.dispose=()=>{root.traverse(x=>{if(x.isMesh)x.geometry.dispose()});badge.material.map.dispose();badge.material.dispose();base.dispose();edge.dispose()}
  return root
 }
 return {factory}
})()
