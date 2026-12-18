/* Header illustration, scoped to the paid scout menu. No gameplay state. */
const scoutPackBoard=(()=>{
 let actors=null,plate=null,people=null,key='',due=0,tries=0,dirty=true
 const cover=typeof Image==='function'?new Image():null
 if(cover){cover.onload=()=>{dirty=true};cover.decoding='async';cover.src='sl-pack.webp'}
 const V=(x,y,z)=>new THREE.Vector3(x,y,z)
 const ink=(col,x1,y1,x2,y2,x3,y3,x4,y4)=>poly(col,0,x1,y1,x2,y2,x3,y3,x4,y4)
 const area=()=>document.createElement('canvas')
 function halo(x,y,s,mid,alpha=1){
  c.save();c.globalAlpha*=alpha
  const g=c.createRadialGradient(x,y,0,x,y,s)
  g.addColorStop(0,mid);g.addColorStop(1,'#00000000')
  rect(x-s,y-s,s*2,s*2,g);c.restore()
 }
 function panel(lo,h){
  const y=lo+h,wash=c.createLinearGradient(0,lo,0,y)
  wash.addColorStop(0,'#0b253955');wash.addColorStop(.66,'#0e305a99');wash.addColorStop(1,'#07192c00')
  rect(16,lo,W-32,h,wash)
  halo(210,lo+h*.42,h*.73,'#227fca9b')
  halo(91,lo+h*.46,h*.44,'#3f9fce63');halo(327,lo+h*.45,h*.45,'#648abd43')
  const v=lo+h*.24
  for(let i=-4;i<=4;i++){
   const x=210+i*28;line('#92d6ff2b',.7,x,v,210+i*91,y)
  }
  for(const f of [.33,.48,.67,.89])line('#6da8df1b',.83,27,lo+h*f,393,lo+h*f)
  const accent=c.createLinearGradient(16,y-12,400,lo+7)
  accent.addColorStop(0,'#40bcff00');accent.addColorStop(.42,'#4caaff29');accent.addColorStop(1,'#8ed4ff00')
  ink(accent,16,y-13,16,y-24,402,lo+1,402,lo+12)
  for(let z=0;z<6;z++){
   const x=49+z*4.1;rect(x,lo+h*.116,2.4,1.8,'#a8e2fa38')
   rect(W-x-2.4,lo+h*.116,2.4,1.8,'#a8e2fa38')
  }
 }
 function props(lo,h){
  const ph=Math.min(h*.897,181),pw=ph*1000/1536,cy=lo+h*.48,cx=210,a=-.027
  const at=(x,y)=>[cx+x*Math.cos(a)-y*Math.sin(a),cy+x*Math.sin(a)+y*Math.cos(a)]
  const contacts=[1,-1].map(s=>[
   {at:at(-s*pw*.507,-ph*.283),depth:.083,up:V(s*.65,.34,-.68),pole:V(-s*.58,-.44,-.61),rear:true,s},
   {at:at(-s*pw*.476,ph*.5+.6),depth:.446,up:V(s*.06,.98,.18),pole:V(-s*.34,-.43,.84),rx:.143,ry:.089}
  ])
  const k=Math.min(178,h*.853),roof=lo+h*.072,ground=roof+k*2.348,ax=Math.max(91,Math.min(106,210-pw*.5-k*.382))
  return {cx,cy,a,pw,ph,contacts,k,roof,ground,ax}
 }
 function pose(m,p){
  const left=m.o===actors[0],s=left?1:-1
  m.root.position.y=1.098
  m.chest.rotation.set(.048,.074*s,-.047*s)
  m.head.rotation.set(.022,-.27*s,.030*s)
  m.head.userData.expression?.(.24)
  m.body.updateMatrixWorld(true)
  const inv=m.chest.matrixWorld.clone().invert(),wide=1+Math.max(-.05,Math.min(.17,(m.o.kg-80)*.0028))
  for(const [i,grip] of p.contacts[left?0:1].entries()){
   // The former supporting arm takes the upper foil edge; its opposite arm
   // reaches in front of the shirt, open palm up under the lower corner.
   const j=i?-s:s,part=m.parts.find(it=>it.j===j),[x,y]=grip.at
   const p3=V((x-210)/p.k,(p.ground-y)/p.k,m.body.position.z+grip.depth)
   const q=m.chest.worldToLocal(p3),target=q.clone(),up=grip.up.clone().transformDirection(inv),pole=grip.pole.clone().transformDirection(inv)
   for(let k=0;k<4;k++){
    boardHand(m,part,target,pole,false,up)
    const palm=V(j*(.246*wide-.293),-.483,.006).applyQuaternion(part.lower.quaternion)
     .add(part.lower.position).applyQuaternion(part.arm.quaternion).add(part.arm.position)
    target.add(q).sub(palm)
   }
  }
 }
 function pouch(p){
  const {cx,cy,a,pw,ph}=p,x=-pw/2,y=-ph/2,pad=Math.max(2,pw*.041)
  move(cx,cy,a)
  c.shadowColor='#020c1be6';c.shadowBlur=17;c.shadowOffsetY=5
  ink('#283e56',x+3,y+2,x+pw+pad,y+3,x+pw+pad,y+ph-1,x+pad,y+ph+pad)
  c.shadowColor='transparent'
  const side=c.createLinearGradient(x+pw-2,0,x+pw+pad,0)
  side.addColorStop(0,'#102139');side.addColorStop(.55,'#709fbd');side.addColorStop(1,'#182f43')
  ink(side,x+pw-2,y+3,x+pw+pad,y+3,x+pw+pad,y+ph-1,x+pw-2,y+ph+pad)
  rect(x,y,pw,ph,'#16446e')
  if(cover&&(cover.naturalWidth||cover.width))c.drawImage(cover,x,y,pw,ph)
  const glaze=c.createLinearGradient(x,y,x+pw,y+ph*.42)
  glaze.addColorStop(0,'#e7f7ff36');glaze.addColorStop(.31,'#e6f9ff00');glaze.addColorStop(.73,'#eaf9ff00');glaze.addColorStop(1,'#ebf9ff26')
  rect(x,y,pw,ph,glaze)
  line('#c7edffa1',.82,x+.5,y+.5,x+pw-.5,y+.5,x+pw-.5,y+ph-.5)
  line('#d8f4ffa4',.57,x+.5,y+.8,x+.5,y+ph-.5,x+pw-.5,y+ph-.5)
  end()
 }
 function upperThumb(p,s,o){
  // Only the thumb crosses the foil plane. The full articulated hand and arm
  // are behind the pack; do not reveal a rectangular crop of the fingertips.
  const x=-s*p.pw*.5,y=-p.ph*.283,w=Math.min(10.5,p.k*.056),h=w*.63,skin=parseInt(Portrait.tone(o).slice(1),16);
  const tone=(f,d=0)=>'rgb('+[(skin>>>16)&255,(skin>>>8)&255,skin&255].map(v=>Math.max(0,Math.min(255,Math.round(v*f+d)))).join(',')+')';
  c.save();c.translate(p.cx,p.cy);c.rotate(p.a);c.translate(x,y);c.scale(s,1);
  c.beginPath();c.moveTo(-w*.19,-h*.32);c.bezierCurveTo(w*.17,-h*.52,w*.42,-h*.24,w*.76,-h*.08);
  c.bezierCurveTo(w*1.10,h*.07,w*1.19,h*.36,w*.98,h*.66);c.bezierCurveTo(w*.82,h*.98,w*.31,h*.62,w*.10,h*.60);
  c.quadraticCurveTo(-w*.16,h*.53,-w*.19,-h*.32);c.closePath();
  const glint=c.createLinearGradient(0,-h,0,h);
  glint.addColorStop(0,tone(1.20,12));glint.addColorStop(.46,tone(1.02,7));glint.addColorStop(1,tone(.72,1));
  c.fillStyle=glint;c.shadowColor='#142232a0';c.shadowBlur=2.3;c.shadowOffsetY=1.25;c.fill();
  c.shadowColor='transparent';c.lineWidth=.45;c.strokeStyle=tone(.62);c.stroke();
  c.beginPath();c.ellipse(w*.84,h*.32,w*.195,h*.22,.27,0,Math.PI*2);c.fillStyle=tone(1.12,13);c.fill();
  c.beginPath();c.moveTo(w*.35,h*.20);c.quadraticCurveTo(w*.40,h*.29,w*.41,h*.43);
  c.lineWidth=.48;c.strokeStyle=tone(.78);c.stroke();c.restore();
 }
 function repaint(lo,h){
  if(!actors)actors=[cast[0],cast[1]]
  if(!people)people=area();if(!plate)plate=area()
  const dh=Math.ceil(h*2)
  for(const a of [plate,people]){if(a.width!==840||a.height!==dh){a.width=840;a.height=dh}}
  const p=props(lo,h),save=c
  const prep=a=>{
   c=a.getContext('2d');c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,a.width,a.height)
   c.setTransform(2,0,0,2,0,-lo*2);c.save();c.beginPath();c.rect(16,lo,388,h);c.clip()
  }
  let loading=false
  try{
   prep(people)
   ringScene.studio([[actors[0],p.ax,.44,0,0,0,1,0,'',-.038],[actors[1],420-p.ax,-.44,0,0,0,1,0,'',.038]],
    p.k,p.ground,{yaw:0,elevation:0,perform:m=>{
     pose(m,p)
     m.body.traverse(v=>{
      if(v.isMesh&&v.material?.map&&!v.material.map.image)loading=true
     })
    }})
   c.restore()
   prep(plate)
   panel(lo,h)
   c.drawImage(people,0,lo,W,h)
   pouch(p)
   // Compositing the four palm areas only lets fingers overlap the foil;
   // forearms stay behind the pack instead of passing through to its front.
   for(const {at,rx,ry} of p.contacts.map(pair=>pair[1])){
    c.save();c.beginPath();c.ellipse(at[0],at[1],p.k*rx,p.k*ry,0,0,2*Math.PI);c.clip()
    c.drawImage(people,0,lo,W,h)
    c.restore()
   }
   for(let i=0;i<2;i++)upperThumb(p,p.contacts[i][0].s,actors[i]);
   const fade=c.createLinearGradient(0,lo,0,lo+h)
   fade.addColorStop(0,'#ffffff19');fade.addColorStop(.07,'#ffffffff')
   fade.addColorStop(.92,'#ffffffff');fade.addColorStop(1,'#ffffff00')
   c.globalCompositeOperation='destination-in';rect(16,lo,388,h,fade);c.restore()
  }finally{c=save}
  return loading
 }
 return function draw({lo,hi,x=0,w=W}){
  if(!Number.isFinite(lo+hi+x+w)||w<=0)return
  lo=Math.round(Math.max(0,lo));hi=Math.round(Math.min(H,hi))
  const destY=lo,band=hi-lo,scale=Math.min(1,w/W);
  if(scale<1){lo=0;hi=Math.round(Math.min(H,band/scale))}
  const h=hi-lo;if(h<65)return
  const width=plate?.width||840,now=performance.now(),next=[lo,hi,H,width].join('/')
  if(next!==key){key=next;tries=0;dirty=true}
  if(dirty||(tries&&tries<38&&now>=due)){
   dirty=false;const loading=repaint(lo,h)
   tries=loading?tries+1:0;due=now+145
  }
  if(plate){const y=destY+Math.max(0,(band-h*scale)/2);c.drawImage(plate,x,y,w,h*scale)}
 }
})()

