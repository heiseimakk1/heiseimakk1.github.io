/* Printed collector poses, 2027. Camera-facing +Z; joint targets below use
   each player's chest coordinates, not screen pixels. Sports stands mime the
   grip without equipment meshes. No simulation, outfit or save changes. */
const SLPostures=(()=>{
 const T=THREE,V=(x,y,z)=>new T.Vector3(x,y,z)
 const mix=(a,b,u)=>a+(b-a)*u
 const turn=(bone,xyz,u)=>{
  const q=new T.Quaternion().setFromEuler(new T.Euler(...xyz,bone.rotation.order))
  bone.quaternion.slerp(q,u)
 }
 const grip=(n)=>n===3||n===4||n===6||n===7
 function pose(n,o,m,u){
  const large=o.shape===1, pad=large?.043:0
  // Camera yaw, pelvis height, torso rotation, head rotation, print scale,
  // optical offset. The other 3 legacy poses remain in SLCardArt.
  let yaw=0,hip=1.073,chest,head,scale=1,offset=0
  switch(n){
   case 3: yaw=-.11;hip=1.073;chest=[.107,-.046,-.078];head=[.063,.225,-.222];break
   case 4: yaw=.018;hip=1.049;chest=[-.054,0,.007];head=[.037,0,0];break
   case 5: yaw=-.023;hip=1.082;chest=[.04,-.047,-.612];head=[.039,.038,-.113];scale=.861;offset=-.251;break
   case 6: yaw=-.318;hip=1.049;chest=[-.149,.092,.065];head=[-.044,1.08,.021];offset=-.072;break
   case 7: yaw=-.468;hip=.949;chest=[.141,.336,-.059];head=[-.049,-.975,.039];scale=.977;offset=-.094;break
   case 8: yaw=2.469;hip=1.055;chest=[.055,-.133,.075];head=[-.049,-1.057,-.058];break
   case 9: yaw=.29;hip=.968;chest=[-.235,-.606,.357];head=[-.129,.521,-.256];scale=1.025;offset=.041;break
   default:return
  }
  const k=mix(1,scale,u)
  m.body.scale.multiplyScalar(k)
  m.body.position.x+=offset*u*k
  m.body.rotation.y=mix(m.body.rotation.y,yaw,u)
  m.root.position.y=mix(m.root.position.y,hip,u)+(n===6?.100*u*(1-u):0)
  turn(m.chest,chest,u);turn(m.head,head,u)
  if(n===4||n===5||n===9)m.head.userData.expression?.(u*(n===5?.77:.52))
  for(const p of m.parts){
   const j=p.j,left=j<0
   let palm,pole,inward=null,leg=[0,0,j*.055],knee=[0,0,0],ankle=null
   switch(n){
    case 3: // Chin framed in two fists, one heel lifted behind.
     palm=V(j*.136,.831,.28+pad);pole=V(-j*.43,-1,.62)
     inward=V(-.38*j,.16,-.87)
     if(left){leg=[-.062,.14,.086];knee=[.112,0,0]}
     else{leg=[-.087,-.24,-.161];knee=[1.09,0,0];ankle=[-.301,-.127,.014]}
     break
    case 4: // Shoulders out, flex both biceps.
     palm=V(j*.427,1.150,.124);pole=V(j*1,.09,-.16)
     inward=V(-.21*j,-.1,-.92)
     leg=[-.106,j*.155,j*.211];knee=[.172,0,0];break
    case 5: // One-legged letter: straight arms, cocked torso, lifted outer knee.
     palm=V(j*1.124,.801,.044);pole=V(j*.12,.36,-.72)
     inward=V(0,-1,.04)
     if(left){leg=[-.13,.009,-1.598];knee=[.093,0,1.429];ankle=[.032,-.84,.10]}
     else{leg=[-.033,.049,-.099];knee=[.059,0,0]}
     break
    case 6: // Both wrists finish by the raised shoulder in an air swing.
     palm=left?V(-.338,.916,.027+pad):V(-.441,.947,.165+pad)
     pole=left?V(-.70,-.63,.18):V(-.17,-.34,.99)
     inward=left?V(.36,-.87,-.23):V(-.32,.78,-.31)
     if(left){leg=[.211,-.075,-.116];knee=[.72,0,0];ankle=[.148,.28,.096]}
     else{leg=[-.054,.56,.194];knee=[.084,0,0]}
     break
    case 7: // Loaded baseball stance. The far elbow is up, gaze past the lead shoulder.
     palm=left?V(.317,.65,.324+pad):V(.398,.776,.257+pad)
     pole=left?V(-.55,-.493,.56):V(1,-.02,-.345)
     inward=left?V(.26,.07,-1):V(-.42,-.24,.71)
     leg=[left?-.394:-.34,j*.285,j*(left?.465:.43)];knee=[left?.59:.693,0,0]
     break
    case 8: // Receding shoulders, chin turned back into a readable profile.
     if(left){palm=V(-.36-pad,-.151,.19);pole=V(-.54,-.51,-.74)}
     else{palm=V(.296+pad,.12,.118+pad);pole=V(.66,-.52,-.53)}
     leg=[left?-.315:.089,j*.091,j*(left?.116:.126)];knee=[left?.395:.127,0,0]
     break
    case 9: // An original S-line with a high wrist and the opposite hand on the waist.
     if(left){palm=V(-.274-pad,.111,.23+pad);pole=V(-.95,-.21,-.49)}
     else{palm=V(.237,1.102,.258);pole=V(.93,.09,.66);inward=V(-.66,.03,.68)}
     if(left){leg=[-.226,-.304,-.481];knee=[.428,0,0]}
     else{leg=[-.65,.25,.426];knee=[.805,0,0]}
     break
   }
   turn(p.leg,leg,u);turn(p.knee,knee,u)
   turn(p.ankle,ankle||[-leg[0]-knee[0],0,-leg[2]-knee[2]],u)
   const upper=p.arm.quaternion.clone(),lower=p.lower.quaternion.clone()
   const playing=n===6||n===7
   const wide=1+Math.max(-.05,Math.min(.17,(o.kg-80)*.0028))
   function knuckle(){
    return V(j*(.252*wide-.293),-.488,.001).applyQuaternion(p.lower.quaternion)
      .add(p.lower.position).applyQuaternion(p.arm.quaternion).add(p.arm.position)
   }
   // Air swing follow-through: the trailing shoulder rolls forward with the arm
   // crossing the chest, so the upper arm leaves through its short sleeve instead
   // of sinking into the chest and leaving the sleeve as an empty bump.
   if(n===6&&!left){p.arm.position.x=j*(.293-.03*u);p.arm.position.z=.1*u}
   boardHand(m,p,palm,pole,grip(n),inward)
   if(playing){
    // Correct the local curled hand offset so both hands stay on one
    // common grip for light and heavy builds, without scaling limb lengths.
    const aim=palm.clone()
    for(let i=0;i<2;i++){
     aim.add(palm).sub(knuckle())
     boardHand(m,p,aim,pole,true,inward)
    }
   }
   // Set both wrists slightly ahead of the body settling into the sports pose.
   const blend=playing?Math.max(0,1-u/.80):1-u
   p.arm.quaternion.slerp(upper,blend);p.lower.quaternion.slerp(lower,blend)
  }
 }
 return {pose,grip}
})()
