/* Card camera and anticipation. Driven by the existing score clock.
   Does not write receipts, generate contestants, or schedule any audio. */
const SLDeal=(()=>{
 const sat=x=>Math.max(0,Math.min(1,x)), mix=(a,b,t)=>a+(b-a)*t
 const ramp=(a,b,x)=>{const v=sat((x-a)/(b-a));return v*v*(3-2*v)}
 // A compressed release after the beat; the ten photographic endings are unchanged.
 const settle=[.241,.214,.258,.201,.235,.263,.329,.235,.333,.265]
 const pushes=[.065,.085,.146,.187,.224]
 function timing(entry,at,r,pose){
  // v87: the pose motion now runs in the last settle[pose] seconds before the
  // beat, so the final pose locks exactly on the beat (= impact, where the
  // reveal, the camera snap, the flash and the audio accent already are).
  const eps=.00001,d=at-entry.impact,before=d < -eps,S=settle[pose]
  const v=d+S,winding=v < -eps,lead=Math.max(.06,entry.impact-entry.start-S)
  const phase=sat(1+v/lead)
  // Fast to first read; still moving at the end even when the chart gives it three beats.
  const press=.75*(1-(1-phase)**2)+.25*phase
  // Accelerate into the final pose and stop on the beat itself.
  const x=sat(v/S)**1.9
  const trigger=winding?0:1-(1-x)**2.34
  const finish=winding?0:1-ramp(.029/S,1,x)
  const charge=winding?press:finish
  // Shoulder pose: the delivery peaks on the beat, then a short follow-through.
  const preload=pose===2?.76*charge*(1-ramp(-.062,.012,d)):0
  const impact=pose===2&&d>=-.062?(.30+.70*ramp(-.062,0,d))*(1-ramp(.011,.165,d)):0
  const after=Math.max(0,d)
  const snap=before?1:.84*(1-ramp(0,.106,after))-.154*ramp(.030,.106,after)*(1-ramp(.11,.234,after))
  const z=pushes[r]*(before?press:snap)
  // Portrait moves most. The card itself moves only a little, to keep type under the HUD.
  return {pose,charge,press,poster:trigger,preload,impact,z,lens:1+z,frame:1+z*.16}
 }
 const V=(x,y,z)=>new THREE.Vector3(x,y,z)
 // Entry keys for each of the ten silhouettes. Targets are chest-space, where
 // foot placement and real bend lengths still come from the existing body rig.
 const styles=[
 // aim yaw, pelvis drop, lean X, twist Y, lean Z, forearm targets, stance
  [-.23,.055,.083,.166,.10,[-.33,.13,.155],[.34,.20,.116],.11,.06], // hand on waist: plant then open
  [ .19,.046,.110,-.23,-.06,[-.44,.13,.24],[.06,.33,.35],.072,.065], // adjust lapel: elbow first
  [ .21,.000,.000,.000,.00,null,null,0,0], // true shoulder windup is native to the 3D rig
  [-.10,.038,.108,-.098,-.07,[-.100,.677,.382],[.185,.586,.382],.088,.09], // shy: hands bunch before chin
  [ .06,.092,.115,.05,.024,[-.643,.462,.197],[.643,.472,.197],.15,.10], // double biceps: sweep out, then up
  [ .13,.105,.099,.17,.16,[-.66,.44,.145],[.64,.432,.17],.13,.12], // one-legged letter: dip then open
  [ .31,.112,.186,.42,-.135,[.42,.475,.349],[.372,.61,.304],.16,.11], // golf: coil low, opposite shoulder
  [ .15,.134,.17,-.28,.108,[.128,.37,.43],[.234,.442,.32],.178,.18], // baseball: knees bend, hands load
  [-.25,.061,.085,-.34,-.11,[-.35,.102,.09],[.29,.27,.138],.12,.085], // profile: look left, then turn
  [-.15,.111,.16,.28,-.18,[-.36,.196,.255],[.006,.466,.391],.117,.14] // manga: palm sweeps across and up
 ]
 function wind(o,m,cue){
  if(!cue||cue.charge<=0)return
  const w=cue.charge,n=cue.pose,[yaw,sink,pitch,coil,tilt,left,right,stance,bend]=styles[n]
  const mirror=n<=1?((o.seed||0)%2?1:-1):1
  m.body.rotation.y+=yaw*w*mirror
  if(n===2)return // load/impact in SLprint.figure, not duplicated here
  const outer=cue.poster,hipShift=((n===5||n===8)?.052:.025)*mirror
  m.body.position.x+=hipShift*w
  m.root.position.y-=sink*w
  m.root.rotation.y-=coil*.39*w*mirror
  m.chest.rotation.x+=pitch*w
  m.chest.rotation.y+=coil*w*mirror
  m.chest.rotation.z+=tilt*w*mirror
  m.head.rotation.x+=(n===8?-.046:.085)*w
  m.head.rotation.y-=coil*(n===8?1.30:.85)*w*mirror
  for(const p of m.parts){
   const j=p.j,s=j*mirror,aim=s<0?left:right
   const stepSide=n===5||n===6||n===7?(s<0?.86:1.19):1
   const leg=-bend*w*stepSide,knee=(bend+sink*1.15)*2.1*w*stepSide
   p.leg.rotation.x+=leg;p.leg.rotation.z+=j*stance*w
   p.knee.rotation.x+=knee
   p.ankle.rotation.x-=(knee+leg)*.94;p.ankle.rotation.z-=j*stance*w*.96
   const a=p.arm.quaternion.clone(),b=p.lower.quaternion.clone()
   const tight=o.shape===1?.045:0
   const grip=SLPostures.grip(n)
   boardHand(m,p,V(aim[0]*mirror,aim[1],aim[2]+tight),V((n===3?.31:.81)*j,-.735,.308),grip)
   // Arm arcs join the existing portrait pose smoothly, with no extra hands or props.
   const sway=w*(1-.12*outer)
   p.arm.quaternion.slerp(a,1-sway);p.lower.quaternion.slerp(b,1-sway)
  }
 }
 function linkedSwing(o,m,cue){
  const n=cue.pose,u=cue.poster
  if((n!==6&&n!==7)||u<=0||u>=1)return
  const golf=n===6,tight=o.shape===1?.043:0,wide=1+Math.max(-.05,Math.min(.17,(o.kg-80)*.0028))
  // Keep the empty grip together the whole way, rather than interpolating the
  // two arms independently. Hands follow a single curved imaginary shaft.
  const lift=Math.sin(Math.PI*u),from=golf?V(.396,.5425,.3265):V(.181,.406,.375)
  const to=golf?V(-.3895,.9315,.096):V(.3575,.713,.2905)
  const center=from.lerp(to,u)
  center.y+=lift*(golf?-.218:.016);center.z+=lift*(golf?.193:.035)+tight
  const axis=(golf?V(-.048,.135,-.045):V(.106,.072,-.110))
   .lerp(golf?V(-.103,.031,.138):V(.081,.126,-.067),u).normalize()
  const d=mix(golf?.152:.166,golf?.175:.164,u)
  const blend=1-ramp(.84,1,u)
  for(const p of m.parts){
   const j=p.j,r=j>0
   const target=center.clone().addScaledVector(axis,d*.5*j)
   const pole=golf
    ?V(j*.69,-.44,.72).lerp(r?V(-.17,-.34,.99):V(-.70,-.63,.18),u)
    :V(j*.30,-.72,.45).lerp(r?V(1,-.02,-.345):V(-.55,-.493,.56),u)
   const inward=golf?
    (r?V(-.17,.55,-.69):V(.32,-.66,-.33)).lerp(r?V(-.32,.78,-.31):V(.36,-.87,-.23),u):
    (r?V(-.41,-.22,.73):V(.25,.04,-1))
   const upper=p.arm.quaternion.clone(),low=p.lower.quaternion.clone()
   const aim=target.clone()
   for(let i=0;i<3;i++){
    boardHand(m,p,aim,pole,true,inward)
    const hand=V(j*(.252*wide-.293),-.488,.001).applyQuaternion(p.lower.quaternion)
     .add(p.lower.position).applyQuaternion(p.arm.quaternion).add(p.arm.position)
    aim.add(target).sub(hand)
   }
   p.arm.quaternion.slerp(upper,1-blend);p.lower.quaternion.slerp(low,1-blend)
  }
 }
 return {timing,wind,linkedSwing}
})()

