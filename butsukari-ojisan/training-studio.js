/* A portrait rail fixed to its own layout track; exercise display reads committed training only. */
const SLtraining=(()=>{
 const tau=2*Math.PI
 let observed=null,cached=null,ro=null,label='',shortMotion=false,painted='',keys=new Map(),faceLayer=null,faceKey='',faceSubject=null,anchor=0,pausing=null
 const smooth=(x)=>{const q=clamp(x,0,1);return q*q*(3-2*q)}
 function markup(o,log){
  shortMotion=typeof prefersCalm==='function'&&prefersCalm();label='';painted='';faceKey=''
  anchor=performance.now();pausing=document.hidden?anchor:null
  return '<aside class="trStageFrame" id="trStageFrame" aria-hidden="true">'+
   '<div class="trFilm"><small id="trFilmCount">SESSION 01 / 03</small><strong id="trFilmMove">'+train[log[0].i]+'</strong></div>'+
   '<p class="trAthlete">'+escapeFighter(o.name)+'</p></aside>'
 }
 document.addEventListener('visibilitychange',()=>{
  const now=performance.now()
  if(document.hidden){if(pausing===null)pausing=now}
  else if(pausing!==null){anchor+=now-pausing;pausing=null}
 })
 function elapsed(){
  return max(0,((pausing??performance.now())-anchor)*.001)
 }
 function report(html){
  return '<div class="foot" role="region" aria-label="訓練の内訳と合計" tabindex="0">'+html+'</div>'
 }
 // Short exercises before each result; users may still reveal all immediately.
 function reveals(){
  return shortMotion?[.26,1.04,1.82]:[.79,1.56,2.34]
 }
 function area(){
  const node=$('#trStageFrame')
  if(!node?.getBoundingClientRect)return null
  if(node!==observed){
   observed=node;cached=null
   if(typeof ResizeObserver==='function'){
    if(!ro)ro=new ResizeObserver(()=>{cached=null});else ro.disconnect()
    ro.observe(node);ro.observe(cv)
   }
  }
  const width=cv.clientWidth
  if(cached?.H===H&&cached?.width===width)return cached
  const frame=node.getBoundingClientRect(),surface=cv.getBoundingClientRect(),s=W/surface.width
  if(!Number.isFinite(s)||s<=0||!(frame.width>0&&frame.height>0))return null
  const x=(frame.left-surface.left)*s,y=(frame.top-surface.top)*s,w=frame.width*s,h=frame.height*s
  if(![x,y,w,h].every(Number.isFinite)||h<32)return null
  cached={x,y,w,h,H,width}
  return cached
 }
 function syncCopy(i,log){
  const k=String(i)+':'+log.map(v=>v.i).join('')
  if(label===k)return
  label=k
  const counter=$('#trFilmCount'),name=$('#trFilmMove')
  if(counter)counter.textContent=i<3?'SESSION 0'+(i+1)+' / 03':'SESSION 03 / 03'
  if(name)name.textContent=i<3?train[log[i].i]:'記録完了'
 }
 function rest(m){
  m.root.position.y=1.11
  m.root.rotation.set(0,0,0)
  m.chest.rotation.set(.022,.018,0)
  m.head.rotation.set(.006,-.014,0)
  m.head.userData.expression?.(0)
 }
 function sprint(m,s){
  const q=s/.495,wave=q*tau
  m.root.position.y=1.075+.022*cos(wave*2)
  m.chest.rotation.x=.224
  m.chest.rotation.y=.208*sin(wave)
  m.chest.rotation.z=.038*cos(wave)
  m.head.rotation.x=-.136
  m.head.rotation.y=-m.chest.rotation.y*.62
  m.head.userData.expression?.(.29)
  for(const p of m.parts){
   const f=(q+(p.j===1?.5:0))%1,g=f<.50?f/.50:(f-.50)/.50
   const dz=f<.5?.37-.72*g:-.35+.72*smooth(g)
   const air=f<.50?0:sin(PI*g)**1.34
   const drop=clamp(m.root.position.y-.13-.352*air,.50,.99)
   const fold=Math.acos(clamp((drop*drop+dz*dz-.518**2-.475**2)/(2*.518*.475),-1,1))
   p.leg.rotation.x=-Math.atan2(dz,drop)-Math.atan2(.475*sin(fold),.518+.475*cos(fold))
   p.leg.rotation.z=p.j*.085
   p.knee.rotation.x=fold
   p.ankle.rotation.x=-(p.leg.rotation.x+fold)+.19*air
   p.ankle.rotation.z=-p.leg.rotation.z
   p.arm.rotation.x=-.14-p.j*.84*cos(wave)
   p.arm.rotation.z=p.j*.13
   p.lower.rotation.x=-1.14+.21*p.j*cos(wave+.14)
   p.lower.rotation.y=p.j*.27
  }
 }
 function propMat(key){
  let mat=keys.get(key)
  if(!mat){mat=new THREE.MeshPhongMaterial({color:key,shininess:25});keys.set(key,mat)}
  return mat
 }
 function item(parent,g,key,x=0,y=0,z=0){
  const mesh=new THREE.Mesh(g,propMat(key))
  mesh.position.set(x,y,z);parent.add(mesh);return mesh
 }
 function weights(m){
  if(!m.trWeights)m.trWeights=m.parts.map(({lower,j})=>{
   const hand=new THREE.Group()
   hand.position.set(-.023*j,-.314,.028);hand.rotation.z=PI/2;lower.add(hand)
   item(hand,new THREE.CylinderGeometry(.026,.026,.230,7),0x526875)
   for(const sign of [-1,1]){
    item(hand,new THREE.CylinderGeometry(.113,.113,.071,6),0x202e3d,0,sign*.095,0)
    item(hand,new THREE.CylinderGeometry(.077,.077,.012,6),0x3b77a4,0,sign*.133,0)
   }
   return hand
  })
  for(const w of m.trWeights)w.visible=true
 }
 function refreshMeal(m){
  if(!m.trMeal){
   const tray=new THREE.Group(),chop=new THREE.Group()
   m.body.add(tray);m.parts[1].lower.add(chop)
   item(tray,new THREE.CylinderGeometry(.171,.091,.11,14),0xe7edf3)
   item(tray,new THREE.CylinderGeometry(.167,.167,.011,14),0xb24933,0,.041,0)
   item(tray,new THREE.CylinderGeometry(.147,.147,.008,14),0xca8b3f,0,.056,0)
   item(tray,new THREE.CylinderGeometry(.057,.057,.009,8),0xe5ba65,.04,.061,.023)
   chop.position.set(-.014,-.232,.052);chop.rotation.set(.57,.05,-.24)
   for(const i of [-1,1])item(chop,new THREE.CylinderGeometry(.007,.013,.31,5),0xd4ab6c,.018*i,-.068,0)
   m.trMeal={tray,chop,tmp:new THREE.Vector3()}
  }
  const {tray,chop,tmp}=m.trMeal
  const elbow=m.parts[0].lower
  m.body.updateWorldMatrix(true,true)
  tmp.set(.025,-.223,.017)
  elbow.localToWorld(tmp);m.body.worldToLocal(tmp)
  tray.position.copy(tmp);tray.position.x+=.071;tray.position.y+=.035;tray.position.z+=.02
  tray.rotation.x=-.12;tray.visible=chop.visible=true
 }
 function lift(m,s){
  // Crouch on the first beat, then drive elbows up together and release.
  const lower=smooth(s/.16)-smooth((s-.27)/.28),up=smooth((s-.12)/.25)-smooth((s-.47)/.40)
  m.root.position.y=1.105-.11*lower;m.chest.rotation.x=.08+.178*lower
  m.head.rotation.x=-.05-.07*lower-.078*up
  m.head.userData.expression?.(.2+.33*up)
  for(const p of m.parts){
   p.leg.rotation.x=-.23*lower;p.leg.rotation.z=p.j*.17
   p.knee.rotation.x=.55*lower;p.ankle.rotation.x=-.30*lower;p.ankle.rotation.z=-p.leg.rotation.z
   p.arm.rotation.x=.18-.61*up;p.arm.rotation.z=p.j*(.43+.97*up)
   p.lower.rotation.x=-.42-.54*lower+.07*up;p.lower.rotation.z=p.j*(.05+.14*up)
  }
  weights(m)
 }
 function balance(m,s){
  const lift=smooth(s/.26),sway=sin(s*8)
  m.root.position.y=1.108-.027*lift;m.root.rotation.z=.10*lift-.039*sway*lift
  m.chest.rotation.x=.08;m.chest.rotation.z=-.05*lift+.019*sway
  m.head.rotation.x=-.025;m.head.rotation.z=-m.root.rotation.z*.64
  m.body.position.x-=.054*lift
  for(const p of m.parts){
   const support=p.j<0
   p.leg.rotation.x=support?-.10*lift:-.75*lift
   p.leg.rotation.z=p.j*(support?.083:.23)*lift
   p.knee.rotation.x=(support?.22:1.01)*lift
   p.ankle.rotation.x=-(p.leg.rotation.x+p.knee.rotation.x)*.92
   p.ankle.rotation.z=-p.leg.rotation.z
   p.arm.rotation.x=-.25+.14*p.j*sway*lift;p.arm.rotation.z=p.j*(1.22+.22*p.j*sway*lift)
   p.lower.rotation.x=-.29-.14*lift
  }
 }
 function nourish(m,s){
  const bite=smooth(s/.34)-.43*smooth((s-.49)/.30)
  m.chest.rotation.x=.182+.10*bite;m.head.rotation.x=.016+.23*bite
  m.root.position.y=1.10-.03*bite
  for(const p of m.parts){
   p.leg.rotation.x=-.20;p.knee.rotation.x=.39;p.ankle.rotation.x=-.19
   p.arm.rotation.x=p.j===1?-.27-.94*bite:-.52
   p.arm.rotation.z=p.j*(p.j===1?.20:.25)
   p.lower.rotation.x=p.j===1?-1.14-.30*bite:-1.61
   if(p.j===-1)p.lower.rotation.z=.51
  }
  refreshMeal(m)
 }
 function halo(fx,where,px,now){
  if(!fx||prefersCalm())return
  const span=fx.kind===3?.66:.43,q=clamp((now-fx.at)/span,0,1),amp=fx.kind===3?1:.7
  if(q>=1)return
  const cy=where.y+where.h*.49,n=fx.kind===3?13:8
  c.save()
  for(let i=0;i<n;i++){
   const a=i*2.39996+q*.25,dist=(36+65*q)*(.9+.28*((i*7)%11)/10)
   const x=px+cos(a)*dist,y=cy+sin(a)*dist*.64-10*q,d=(1.05+(i%3)*.65)*(1-.47*q)
   if(abs(x-px)<where.h*.262&&abs(y-cy)<where.h*.35)continue
   c.globalAlpha=amp*(1-q)**1.43*(.6+(i%3)*.15)
   poly(i%3?'#ffda93':'#ffeeca',0,x-d*2,y,x,y-d*2.1,x+d*2,y,x,y+d*2.1)
  }
  c.restore()
 }
 function resetProps(m){
  if(m.trWeights)for(const prop of m.trWeights)prop.visible=false
  if(m.trMeal)m.trMeal.tray.visible=m.trMeal.chop.visible=false
 }
 function pinnedFace(o,a,px,k,base,guide,now){
  const {x,y,h}=a,span=guide+15-x
  const key=JSON.stringify([x,y,span,h,k,base,a.H,now<.35?0:now<1.15?1:2])
  if(!faceLayer)faceLayer=document.createElement('canvas')
  if(faceKey!==key||faceSubject!==o){
   faceKey=key;faceSubject=o
   const w=Math.ceil(span*2),n=Math.ceil(h*2),source=c
   if(faceLayer.width!==w||faceLayer.height!==n){faceLayer.width=w;faceLayer.height=n}
   const target=faceLayer.getContext('2d')
   target.setTransform(2,0,0,2,-x*2,-y*2)
   target.clearRect(x,y,w*.5,n*.5)
   let ready=false
   try{
    c=target
    ringScene.studio([[o,px,.086]],k,base,{yaw:0,elevation:0,perform:m=>{
     rest(m);resetProps(m)
     ready=!!m.head.children[0]?.material?.map?.image
    }})
   }finally{c=source}
   // On a cold start, don't freeze the undecoded white face into the portrait.
   if(!ready){faceKey='';return}
  }
  c.drawImage(faceLayer,x,y,faceLayer.width*.5,faceLayer.height*.5)
 }
 function draw(o,reveal,calm,now){
  const a=area()
  if(!a||!reveal?.log){boardBackdrop();return}
  const {x,y,w,h}=a,i=reveal.count,move=i<3?reveal.log[i].i:-1,begin=i>0?reveals()[i-1]:0
  const time=max(0,now-begin),animated=!calm&&move!==-1,s=calm?.37:time
  const liveFx=!calm&&reveal.fx&&now-reveal.fx.at<(reveal.fx.kind===3?.66:.43)
  const staticShot=!animated&&!liveFx
  const stillKey=JSON.stringify([x,y,w,h,i,calm,min(3,Math.floor(now/1.0))])
  // Let portrait textures settle on first paint; then keep the identical static frame on canvas.
  if(staticShot&&now>.32&&painted===stillKey&&faceKey&&faceSubject===o)return
  painted=staticShot?stillKey:''
  boardBackdrop()
  syncCopy(i,reveal.log)
  const px=x+w*.285,work=x+w*.769,bottom=y+h,guide=x+w*.58
  const k=min(286,h*1.22,w*.76),portraitBase=y+h*.508+k*2.14
  const activityK=min(69,(h-35)/2.52,w*.183),activityBase=bottom-h*.055
  c.save()
  c.beginPath();c.rect(x+1,y+1,w-2,h-2);c.clip()
  const bed=c.createLinearGradient(x,y,x+w,bottom)
  bed.addColorStop(0,'#173e55');bed.addColorStop(.53,'#0d2638');bed.addColorStop(1,'#091c2b')
  rect(x,y,w,h,bed)
  const light=c.createRadialGradient(px,y+h*.44,2,px,y+h*.44,h*.77)
  light.addColorStop(0,'#509ddd5c');light.addColorStop(.66,'#2f729426');light.addColorStop(1,'#3fa5d500')
  rect(x,y,w,h,light)
  for(let j=1;j<9;j++)line('#76b7e116',.76,x+w*j/9,y,x+w*j/9,bottom)
  for(let j=1;j<5;j++)line('#7cbce612',.75,x,y+h*j/5,x+w,y+h*j/5)
  const roll=move===1,phase=animated&&roll?time*89%28:0
  oval(work,activityBase+2,activityK*.76,2.7,'#040c16c8')
  line('#81bdd752',1.0,guide+12,activityBase+4,x+w-12,activityBase+4)
  if(roll)for(let u=-1;u<6;u++){
   const left=guide+16+u*28-phase
   if(left<guide+16||left+8>x+w-16)continue
   line('#81c3ef89',1.1,left,activityBase+8,left+7,activityBase+8)
  }
  line('#6693a954',.8,guide,y+h*.20,guide,bottom-h*.114)
  pinnedFace(o,a,px,k,portraitBase,guide,now)
  ringScene.studio([[o,work,roll?.94:move===2?.18:.37]],activityK,activityBase,
   {yaw:0,elevation:0,perform:m=>{
    rest(m);resetProps(m)
    if(move===1)sprint(m,s)
    else if(move===0)lift(m,s)
    else if(move===2)balance(m,s)
    else if(move===3)nourish(m,s)
   }})
  halo(reveal.fx,a,px,now)
  const lip=c.createLinearGradient(x,bottom-h*.18,x,bottom)
  lip.addColorStop(0,'#0b223000');lip.addColorStop(1,'#091e2dd1')
  rect(x,bottom-h*.18,w,h*.18,lip)
  line('#8fcbf585',1.0,x+8,y+17,x+8,y+8,x+17,y+8)
  c.restore()
 }
 return {markup,report,reveals,elapsed,draw}
})()
