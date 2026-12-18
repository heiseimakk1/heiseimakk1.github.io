/* Victory broadcast. The authoritative fight already committed the result.
   No scorekeeping, reward writes, random rolls or changes to the fight camera.
   The final E-major hit at 1.2s lights the lettering after the fist and nod. */
const SLvictory=(()=>{
 let at=0,actor=null
 const len=2.8
 function step(x){x=clamp(x,0,1);return x*x*(3-2*x)}
 function ease(s,a,b){return step((s-a)/(b-a))}
 function begin(){
  if(mode!=='ko'||!won||drawn||!fightRewardSaved||!me())return
  actor=me();at=performance.now()
  const skipBtn='<button id="victorySkip" aria-label="スキップ" style="position:absolute;right:4%;top:max(2.2cqh,calc(env(safe-area-inset-top,0px) + 7px));min-height:44px;min-width:80px;background:#09253ce6;color:#f0f9ff;border:1px solid #477593;border-radius:8px;padding:.4em .85em;box-shadow:none;font-size:clamp(13px,3.45cqw,16px)" onclick="SLvictory.skip()">スキップ</button>'
  start('victory','<span role="status" style="position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)">WIN　'+escapeFighter(actor.name)+'</span>'+skipBtn)
 }
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&mode==='victory')at=performance.now()-age*1000})
 function skip(){
  if(mode!=='victory')return
  actor=null
  result()
 }
 function body(m,s,yaw){
  // Left foot planted, shoulder winds, right elbow sends the knuckles up, then draws in.
  const seat=ease(s,.0,.23)-ease(s,.24,.56)
  const up=ease(s,.16,.68),pull=ease(s,.7,1.04),set=ease(s,1.07,1.32)
  const nod=ease(s,.77,1.01)-ease(s,1.01,1.26),breathe=.007*sin(s*4.1)
  const pump=up-.32*pull+.11*set
  m.root.position.y=1.092-.055*seat-.011*nod+breathe
  m.root.rotation.y=.068-.12*up
  m.chest.rotation.x=.035+.105*seat-.113*pump+.061*nod
  m.chest.rotation.y=.065+.18*seat-.22*up+.12*pull
  m.chest.rotation.z=-.045*seat+.071*up-.027*pull
  m.head.rotation.x=.036-.071*up+.305*nod-.043*set
  m.head.rotation.y=-m.chest.rotation.y*.78+.33*yaw
  m.head.rotation.z=-m.chest.rotation.z*.74
  if(!m.smile){
   const g=m.head.children[0].geometry,{position:xyz,uv}=g.attributes,pts=[]
   for(let k=0;k<uv.count;k++){
    const x=xyz.getX(k),y=xyz.getY(k),z=xyz.getZ(k)
    if(z<.08||abs(x)>.106||y<-.153||y>-.042)continue
    const lift=Math.exp(-(((abs(x)-.045)/.023)**2+((y+.096)/.028)**2))
    pts.push([k,uv.getX(k),uv.getY(k),Math.sign(x)*.007*lift,.028*lift])
   }
   m.smile=power=>{for(const [k,u,v,x,y] of pts)uv.setXY(k,u-x*power,v-y*power);uv.needsUpdate=true}
  }
  m.smile(.15+.85*up-.22*nod)
  for(const p of m.parts){
   const j=p.j,wide=m.o.shape===1?.125:0,h=j===1
   p.leg.rotation.z=j*(.169+wide*.5)
   p.leg.rotation.x=j*.117-.079-.217*seat-.048*nod
   p.knee.rotation.x=.174+.377*seat+.081*nod
   p.ankle.rotation.x=-(p.leg.rotation.x+p.knee.rotation.x)
   p.ankle.rotation.z=-p.leg.rotation.z
   p.arm.position.y=.66+(h?.046:0)*pump
   p.arm.rotation.x=h?-.23+.30*seat-1.43*pump:.034+.22*up-.17*pull
   p.arm.rotation.z=j*(h?.29+wide+.46*up-.092*pull:.29+wide+.13*pump)
   p.lower.rotation.x=h?-.67-.59*seat-.67*up-.35*pull+.075*set:-.57-.29*up
   p.lower.rotation.y=h?-.64*up:0
   p.lower.rotation.z=h?.085*up:-j*.014
  }
 }
 function backdrop(s,yaw,y,k,light,calm){
  bg('#071927','#09283f')
  const bulb=c.createRadialGradient(210,y-k*1.58,0,210,y-k*1.50,k*2.25)
  bulb.addColorStop(0,'#327db9');bulb.addColorStop(.39,'#185277');bulb.addColorStop(1,'#0c284100')
  rect(0,0,W,H,bulb)
  const base=y-k*.28
  for(let i=-8;i<=8;i++){
   const x=210+52*i+(yaw*92)%52
   line('#8ad3fc14',.75,x,0,x,base)
  }
  for(let j=0;j<12;j++)line('#8ad3fc0e',.8,0,base-j*52,W,base-j*52)
  // Start both beams just beyond the top, with clear side margins. The
  // sources sweep subtly with the camera without leaving the portrait crop.
  const high=-7,low=base+k*.09,drift=clamp(yaw,-1,1)*13
  for(const a of [-1,1]){
   const source=W*(a<0?.144:.856)+drift
   const bank=W*(a<0?.365:.635)+drift*.63
   const feather=c.createLinearGradient(0,high,0,low)
   feather.addColorStop(0,'#b5e6ff41')
   feather.addColorStop(.21,'#9ed8fe32')
   feather.addColorStop(.60,'#84cfff17')
   feather.addColorStop(1,'#84cfff00')
   poly(feather,0,source-8,high,source+8,high,bank+65,low,bank-65,low)
   const core=c.createLinearGradient(0,high,0,low)
   core.addColorStop(0,'#e1f5ff47')
   core.addColorStop(.19,'#c8edff2a')
   core.addColorStop(.62,'#a0d6ff0d')
   core.addColorStop(1,'#a0d6ff00')
   poly(core,0,source-2.8,high,source+2.8,high,bank+25,low,bank-25,low)
   const halo=c.createRadialGradient(source,0,.2,source,0,34)
   halo.addColorStop(0,'#e1f6ff6d');halo.addColorStop(.28,'#b0e5ff21');halo.addColorStop(1,'#8adcff00')
   rect(source-34,0,68,34,halo)
  }
  // A bank of stadium lamps and LED hoardings travels behind the athlete as the camera trucks.
  for(let i=-5;i<=5;i++){
   const x=210+136*sin(i*.81+yaw*1.1)*2.6,az=cos(i*.81+yaw*1.1)
   if(az<=0||x< -36||x>W+36)continue
   const py=base-k*(1.15+.32*az)
   move(x,py,.045*(x-210)/210,.75+.3*az)
   const pool=c.createRadialGradient(0,0,.1,0,0,57)
   pool.addColorStop(0,'#cdefff77');pool.addColorStop(1,'#77d7fe00')
   rect(-60,-60,120,120,pool)
   for(let u=-3;u<=3;u++)for(const v of [-1,1])rect(u*7-2.5,v*3.2-1.8,5,3.3,'#dbfaffdb')
   end()
  }
  rect(0,base-k*.395,W,k*.395,'#0a2338b8')
  for(let i=0;i<5;i++){
   const py=base-k*(.355-.061*i)
   line('#3a91bb33',.8,0,py,W,py)
   for(let n=-5;n<36;n++){
    const x=n*14-(yaw*143)%14,l=sin(i*15.13+n*24.7)
    if(l>.02)rect(x,py-1,l*6+2,1.5,l>.8?'#abe4ff7a':'#78c3ec4d')
   }
  }
  line('#98d8ffad',1.1,0,base-k*.066,W,base-k*.066)
  rect(0,base-1,W,H-base+1,grad('#3d9ec1','#061623',H))
  const floor=c.createLinearGradient(0,base,0,H)
  floor.addColorStop(0,'#8abdf536');floor.addColorStop(.42,'#29669f2e');floor.addColorStop(1,'#051724')
  rect(0,base,W,H-base,floor)
  for(let i=-3;i<=3;i++)line('#8cdef22a',1,210+i*54-yaw*45,base,210+i*215-yaw*180,H)
  for(const d of [1.19,.94,.71]){
   c.strokeStyle=d===.94?'#86d4f8c1':'#9ad2ff4d'
   c.lineWidth=d===.94?1.75:.8
   c.beginPath();c.ellipse(210,y,k*d,k*d*.155,0,0,2*PI);c.stroke()
  }
  const mist=c.createRadialGradient(210,y,0,210,y,k*.85)
  mist.addColorStop(0,'#e7f3ff33');mist.addColorStop(1,'#77c7ff00')
  move(210,y,0,1,.18);c.translate(-210,-y);rect(0,y-k,W,2*k,mist);end()
  oval(210,y+1,.54*k,.054*k,'#020a14ad')
  if(light>0&&!calm){
   for(let i=0;i<51;i++){
    const e=s-1.17-i%7*.034
    if(e<0||e>1.42)continue
    const side=i%2?1:-1
    const x=210+side*(44+(i*83%96)/2+e*(39+i*7%101)),py=y-k*(.34+e*(2.1+(i*3.13)%2.2)-1.4*e*e)
    if(x<0||x>W||py<0)continue
    move(x,py,i*.91+e*6)
    c.globalAlpha=.85*(1-e/1.44)
    rect(-1,-4,1.7+1.2*(i%2),5.6+2*sin(e*4+i),['#e1f8ff','#6acbff','#fac478'][i%3]);end()
   }
  }
 }
 function word(cy,k,q,calm){
  // A slash-cut broadcast wordmark, not dependent on the device's Latin font metrics.
  const rise=calm?1:ease(q,1.16,1.33),drift=calm?0:1-ease(q,1.24,1.46)
  move(210,cy+drift*3,0,k*(1+.06*drift))
  c.transform(1,0,-.203,1,0,0)
  c.translate(-138,-36)
  const forms=[
   [0,0,23,0,28,44,43,0,63,0,78,44,83,0,106,0,94,72,68,72,53,33,39,72,12,72],
   [115,0,140,0,140,72,115,72],
   [150,0,174,0,208,38,208,0,232,0,232,72,209,72,174,34,174,72,150,72],
  ]
  c.scale(276/232,1)
  const ice=c.createLinearGradient(0,0,0,72)
  ice.addColorStop(0,'#ffffff');ice.addColorStop(.57,'#e9faff');ice.addColorStop(1,'#9dd9ff')
  for(let i=0;i<3;i++){
   const p=forms[i]
   c.save()
   c.translate((i-1)*7*drift,0)
   c.globalAlpha=.54*(1-rise)*ease(q,1.03,1.15)
   line('#85bbd5',1.25,...p,p[0],p[1])
   c.globalAlpha=rise
   c.translate(0,4);poly('#0963b5',0,...p);c.translate(0,-4)
   poly(ice,0,...p);c.restore()
  }
  end()
 }
 function draw(paint=true){
  if(!actor){skip();return}
  const elapsed=max(age,(performance.now()-at)*.001)
  if(elapsed>=len){skip();return}
  if(!paint)return
  const calm=prefersCalm(),s=calm?1.82:elapsed
  const sweep=1-(1-clamp(s/2.79,0,1))**2.4
  const yaw=calm?.149:-.99+1.28*sweep
  const light=ease(s,1.14,1.33)
  const full=min((H*.568)/2.46,201),k=full*(.939+.061*sweep)
  const y=H*.827
  backdrop(s,yaw,y,k,light,calm)
  const button=ui.querySelector('#victorySkip'),bounds=button?.getBoundingClientRect()
  const box=bounds&&cv.getBoundingClientRect()
  const cap=box?.height?(bounds.bottom-box.top)*H/box.height+8:0
  const titleK=clamp(min(1.10,H*.105/72,(H*.246-cap)/80),.48,1.10)
  word(max(H*.176,min(H*.246-titleK*41,cap+titleK*36)),titleK,s,calm)
  ringScene.studio([[actor,210,0]],k,y,{yaw,elevation:-2.15+1.51*sweep,perform:m=>{body(m,s,yaw);OjiSpecials.finishPose(m,s,false)}})
  // Keep the athlete's name clear of the phone's bottom safe area.
  const yy=H*.878
  const who=String(actor.name||'')
  txt(who,210,yy,min(26,310/max(3,Array.from(who).length)),'#f0faff')
 }
 return {begin,skip,draw}
})()
