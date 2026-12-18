/* Original, rigged costume overlays. No third-party textures, new body or physics. */
globalThis.OjiSpecials=(()=>{
 const ids=['skin.dinosaur','skin.magic-girl','skin.baby','skin.shoulder-king'], kind=o=>ids.indexOf(o?.ojiLook?.skin)
 const styles=[5,2,3,0]
 const mats=new Map()
 function mat(T,key,color,shine=10,spec=0x171310,side=T.FrontSide){
  if(!mats.has(key))mats.set(key,new T.MeshPhongMaterial({color,shininess:shine,specular:spec,side}))
  return mats.get(key)
 }
 function cloth(T,o,n,old,style){
  let k=kind(o);if(k<0||n<2||!old?.color)return old
  let a=n===style+2,tone=[
   [0x37684e,0x34563e],[0xf7adcf,0xe3d9eb],[0x9ccee0,0xa9bfdc],[0xc19641,0x4e3920]
  ][k][a?0:1]
  const key='cloth'+k+a, existing=mats.get(key)
  if(existing)return existing
  const c=document.createElement('canvas');c.width=c.height=96
  const ctx=c.getContext('2d'), pix=ctx.createImageData(96,96),p=pix.data
  const R=tone>>16,G=(tone>>8)&255,B=tone&255
  for(let y=0;y<96;y++)for(let x=0;x<96;x++){
   let i=(96*y+x)*4,noise=(((Math.imul(x+297,1103515245)^Math.imul(y+415,69069))>>>19)%21-10)*.41
   const weave=((x%4===0)?2:0)-((y%3===0)?2:0)
   let sheen=k===3?12*Math.cos((x*.08+y*.11))+(x%16<2?10:0):k===2?(x%12<2&&y%12<2?12:0):k===1?4*Math.sin(y*.25):5*Math.cos(x*.31+y*.22)
   p[i]=R+noise+weave+sheen;p[i+1]=G+noise+weave+sheen*.82;p[i+2]=B+noise+weave+sheen*.62;p[i+3]=255
  }
  ctx.putImageData(pix,0,0)
  const map=new T.CanvasTexture(c);map.pixels=p;map.colorSpace=T.SRGBColorSpace
  const material=new T.MeshPhongMaterial({map,shininess:k===3?47:k===1?20:8,specular:k===3?0xb3803d:0x222024,side:old.side})
  mats.set(key,material);return material
 }
 function put(T,p,g,m,x,y,z,rx=0,ry=0,rz=0){const a=new T.Mesh(g,m);a.position.set(x,y,z);a.rotation.set(rx,ry,rz);p.add(a);a.userData.ojCostume=true;return a}
 function orb(T,p,m,x,y,z,w,h,d,n=16){let a=put(T,p,new T.SphereGeometry(1,n,10),m,x,y,z);a.scale.set(w,h,d);return a}
 function pipe(T,p,m,pts,r=.013,n=8){let curve=new T.CatmullRomCurve3(pts.map(s=>new T.Vector3(...s)));return put(T,p,new T.TubeGeometry(curve,Math.max(9,pts.length*3),r,n,false),m,0,0,0)}
 function ring(T,p,m,x,y,z,w,h,d,r=.012){let a=put(T,p,new T.TorusGeometry(1,r,7,30),m,x,y,z);a.scale.set(w,h,d);return a}
 function sweep(T,p,m,rings,steps=26){ // closed at narrow tip; higher segment density only in silhouette
  const b=[],uv=[],ix=[]
  for(let j=0;j<rings.length;j++)for(let i=0;i<=steps;i++){
   const [y,rx,rz,x=0,z=0,r=0]=rings[j],q=2*Math.PI*i/steps
   b.push(x+rx*Math.sin(q),y+r*Math.sin(q*12),z+rz*Math.cos(q));uv.push(i/steps,j/(rings.length-1))
   if(j&&i){const a=j*(steps+1)+i,d=a-(steps+1);ix.push(d-1,d,a-1,a-1,d,a)}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return put(T,p,g,m,0,0,0)
 }
 function shell(T,p,m,angles,x,y,z,w,h,r,s=1){
  const b=[],ix=[]
  for(let j=0;j<3;j++)for(let i=0;i<=32;i++){
   const a=angles[0]+(angles[1]-angles[0])*i/32, q=1-.065*j,th=1-.12*j
   b.push(x+w*q*Math.cos(a)*(1+(j===1?.026:0)*Math.cos(a*23)),y+h*th*Math.sin(a),z-r*j/s)
   if(j&&i){const v=j*33+i;ix.push(v-34,v-1,v-33,v-33,v-1,v)}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b,3));g.setIndex(ix);g.computeVertexNormals();const key=m.uuid+':double';if(!mats.has(key)){const x=m.clone();x.side=T.DoubleSide;mats.set(key,x)}return put(T,p,g,mats.get(key),0,0,0)
 }
 function bow(T,p,M,A,x,y,z,w,h,dir=1){
  for(let sign of [-1,1]){
   let a=orb(T,p,M,x+sign*w*.55,y,z,w*.56,h,.038);a.rotation.z=sign*.37
   let t=orb(T,p,A,x+sign*w*.38,y-h,z-dir*.005,w*.23,h*1.05,.018,10);t.rotation.z=sign*.28
  }
  orb(T,p,A,x,y,z+dir*.026,w*.19,h*.66,.028,12)
 }
 function dorsal(T,p,m,x,y,z,size){
  let g=new T.ConeGeometry(size*.48,size,6);return put(T,p,g,m,x,y,z,-1.32,0,Math.PI/6)
 }
 function lettering(T,p,content,x,y,z,w,h,a=0){
  const key='letter:'+content
  if(!mats.has(key)){
   let c=document.createElement('canvas');c.width=192;c.height=88
   const ctx=c.getContext('2d');const baby=content==='ばぶ'
   ctx.fillStyle=baby?'#91b9ca':'#9c7232';ctx.fillRect(0,0,192,88)
   ctx.fillStyle=baby?'#add4e2':'#b88739';ctx.fillRect(4,4,184,80);ctx.fillStyle=baby?'#285471':'#ffdf87'
   ctx.font='bold 55px "Noto Sans CJK JP",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(content,96,47)
   const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.pixels=ctx.getImageData(0,0,192,88).data
   mats.set(key,new T.MeshPhongMaterial({map,color:0xffffff,shininess:12}))
  }
  return put(T,p,new T.PlaneGeometry(w,h),mats.get(key),x,y,z,0,a)
 }
 function tintSleeves(T,m,n,old,g,rest,bones,weights){
  if(kind(m.o)!==0||n!==1)return old
  const clean=new T.Color(0x35694d),cuff=new T.Color(0x7d925b),out=new T.Color();
  const palette=new Float32Array(rest.length),display=new Float32Array(rest.length)
  for(let i=0;i<rest.length;i+=3){
   const y=rest[i+1];let arm=0,total=0;
   for(let k=i;k<i+3;k++){
    total+=weights[k];if([2,3,7,8].includes(bones[k]))arm+=weights[k]
   }
   const t=Math.max(0,Math.min(1,(y+.176)*77))*Math.min(1,2*arm/Math.max(1,total))
   out.copy(clean).lerp(cuff,Math.max(0,1-Math.abs(y+.145)/.025)*.72).lerp(old.color,1-t)
   palette.set([out.r,out.g,out.b],i);const h=out.getHex();display.set([(h>>16)/255,((h>>8)&255)/255,(h&255)/255],i)
  }
  const color=new T.BufferAttribute(palette,3);color.displayRgb=display;g.setAttribute('color',color)
  const key='dinosaur sleeves'
  if(!mats.has(key))mats.set(key,new T.MeshPhongMaterial({color:0xffffff,shininess:8,specular:0x12221c,vertexColors:true,side:T.DoubleSide}))
  return mats.get(key)
 }
 function fittedFront(T,m,piece){
  const k=kind(m.o);if(k!==0&&k!==1&&k!==2)return null
  const {rest,coords,sourceIx,bones,weights}=piece,local=[],bands=m.mini?8:12,sides=m.mini?22:34
  const wide=1+Math.max(-.05,Math.min(.26,(m.o.kg-80)*.003))+(m.o.shape===1?.11:0)
  const frontWeight=i=>{let v=0;for(let x=i;x<i+3;x++)if(bones[x]<2)v+=weights[x];return v}
  for(let t=0;t<sourceIx.length;t+=3){
   const a=sourceIx[t]*3,b=sourceIx[t+1]*3,c=sourceIx[t+2]*3
   if(Math.max(rest[a+2],rest[b+2],rest[c+2])<.08||Math.min(rest[a+1],rest[b+1],rest[c+1])>.79||Math.max(rest[a+1],rest[b+1],rest[c+1])<-.10||frontWeight(a)+frontWeight(b)+frontWeight(c)<260)continue
   const x=rest[a],y=rest[a+1],ux=rest[b]-x,uy=rest[b+1]-y,vx=rest[c]-x,vy=rest[c+1]-y,det=ux*vy-uy*vx
   if(Math.abs(det)>1e-6)local.push({a,b,c,x,y,ux,uy,vx,vy,det})
  }
  if(!local.length)return null
  const list=[],rgb=[],display=[],ix=[],color=new T.Color(),count=(bands+1)*(sides+1),values=new Float32Array(count*3)
  function anchor(x,y,offset){
   let best=null,depth=-Infinity,near=Infinity,nn=null
   for(const q of local){
    const dx=x-q.x,dy=y-q.y,u=(dx*q.vy-dy*q.vx)/q.det,v=(q.ux*dy-q.uy*dx)/q.det,w=1-u-v
    if(Math.min(u,v,w)>=-.0001){
     const z=rest[q.a+2]*w+rest[q.b+2]*u+rest[q.c+2]*v
     if(z>depth){best={q,u,v,w};depth=z}
    }else if(!best){
     for(const i of [q.a,q.b,q.c]){
      const cost=(x-rest[i])**2+(y-rest[i+1])**2-.001*rest[i+2]
      if(cost<near){near=cost;nn={q,u:+(i===q.b),v:+(i===q.c),w:+(i===q.a)}}
     }
    }
   }
   return {...(best??nn),offset}
  }
  if(k===1){
   const a0=anchor(0,.506,.0),a1=anchor(-.062,.506,0),a2=anchor(.062,.506,0),a3=anchor(0,.585,0),a4=anchor(0,.431,0);
   const parent=new T.Group();m.root.add(parent)
   const pink=mat(T,'rose',0xa83466,36,0x654155),ivory=mat(T,'lace',0xfdf1e9,18,0x433543);
   bow(T,parent,pink,ivory,0,0,0,.167*wide,.075)
   const mid=new T.Vector3(),l=new T.Vector3(),r=new T.Vector3(),top=new T.Vector3(),low=new T.Vector3(),z=new T.Vector3(0,0,1)
   const p=(o,{q,u,v,w})=>o.set(...[0,1,2].map(e=>coords[q.a+e]*w+coords[q.b+e]*u+coords[q.c+e]*v));
   return {update(){
    p(mid,a0);p(l,a1);p(r,a2);p(top,a3);p(low,a4);
    r.sub(l).cross(top.sub(low)).normalize();
    if(r.z<0)r.negate()
    if(r.lengthSq()<.1)r.copy(z)
    parent.position.copy(mid).addScaledVector(r,.024)
    parent.quaternion.setFromUnitVectors(z,r)
    parent.updateMatrixWorld(true)
   }}
  }
  for(let j=0;j<=bands;j++)for(let i=0;i<=sides;i++){
   const rho=Math.max(.004,j/bands),t=i/sides*Math.PI*2;
   const st=Math.sin(t),ct=Math.cos(t),x=ct*rho*wide*(k===0?.227:.178)*(k===2?.91-.12*st:1),
    y=(k===0?.251:.469)+rho*(st*(k===0?.316:.223)-(k===2?Math.max(0,.75-Math.abs(ct))*.067*Math.max(0,st):0))
   const bulge=k===0?.064:.033
   list.push(anchor(x,y,.020+bulge*(1-rho*rho)))
   const seam=rho>.89,dy=y-(k===0?.249:.470)
   let tone,threads=Math.sin(x*149+y*192)*4;
   if(k===0){
    const ridge=Math.max(0,1-Math.abs(Math.sin((y-.045)*Math.PI/.092))*2.7);
    tone=seam?[122,150,80]:[184-36*ridge,193-28*ridge,112-19*ridge]
   }else{
    const embroidered=(x*x+(dy+.012)**2<.031**2)&&Math.abs(Math.sin(Math.atan2(dy+.012,x)*2.5))>.27
    const snaps=Math.hypot(Math.abs(x)-.097,y-.604)<.014
    tone=seam?[219,159,151]:snaps?[182,156,124]:embroidered?[124,166,183]:[244,228,202]
   }
   const val=tone.map(q=>Math.max(0,Math.min(255,Math.round(q+threads))))
   color.setHex(val[0]*65536+val[1]*256+val[2]);rgb.push(color.r,color.g,color.b);display.push(...val.map(v=>v/255))
   if(i&&j){const q=j*(sides+1)+i,pr=q-sides-1;ix.push(pr-1,q-1,q,pr-1,q,pr)}
  }
  const geo=new T.BufferGeometry(),attr=new T.Float32BufferAttribute(rgb,3)
  attr.displayRgb=Float32Array.from(display);geo.setAttribute('color',attr)
  geo.setAttribute('position',new T.BufferAttribute(values,3).setUsage(T.DynamicDrawUsage));geo.setIndex(ix)
  const key='fitted costume '+k;
  if(!mats.has(key))mats.set(key,new T.MeshLambertMaterial({color:0xffffff,vertexColors:true,side:T.DoubleSide,flatShading:false}))
  const mesh=new T.Mesh(geo,mats.get(key));mesh.userData.wardrobeVertexPalette=true;mesh.frustumCulled=false;m.root.add(mesh)
  return {update(){
   for(let i=0;i<list.length;i++){
    const {q,u,v,w,offset}=list[i],{a,b,c}=q,n=i*3
    for(let z=0;z<3;z++)values[n+z]=coords[a+z]*w+coords[b+z]*u+coords[c+z]*v
    values[n+2]+=offset
   }
   geo.attributes.position.needsUpdate=true
   if(!m.mini||!geo.attributes.normal)geo.computeVertexNormals()
  }}
 }
 function decorate(T,m){
  const k=kind(m.o);if(k<0)return
  const {head,chest,root,parts}=m
  const wide=1+Math.max(-.05,Math.min(.18,(m.o.kg-80)*.003)),w=wide*(m.o.shape===1?1.16:m.o.shape===2?1.08:1)
  const D=(key,color,sh=12,sp=0x211a18)=>mat(T,key,color,sh,sp)
  if(k===0){
   const moss=D('moss',0x3b7654),net=D('net',0x75974e),pelt=D('pelt',0xb4b975),deep=D('deep',0x234732),teeth=D('tooth',0xded5a6)
   const cream=D('cream',0xf4dc96),dark=D('dark',0x1f2822)
   // The face window is open: the hood silhouette grows behind the ears and wraps above the brow.
   orb(T,head,deep,0,.019,-.086,.197,.250,.144)
   shell(T,head,moss,[-.47,Math.PI+.47],0,.019,.173,.181,.186,.070)
   orb(T,head,moss,0,.210,.109,.177,.093,.126)
   orb(T,head,net,0,.232,.161,.133,.050,.084)
   for(let i of [-1,1]){
    orb(T,head,cream,i*.112,.248,.17,.028,.031,.039)
    orb(T,head,dark,i*.117,.251,.199,.015,.018,.019,10)
    pipe(T,head,deep,[[i*.168,.08,.154],[i*.167,-.022,.146],[i*.139,-.124,.109]],.019)
    for(let j=0;j<3;j++)put(T,head,new T.ConeGeometry(.013,.035,7),teeth,i*(.044+j*.041),.164-j*.015,.207,Math.PI+j*.16)
   }
   // The belly is a fitted cloth panel bound to the actual torso, not a floating oval.
   const tail=new T.Group();tail.position.set(0,.12,-.210);root.add(tail)
   const spec=[[0,0,-.001,.150],[.03,-.002,-.136,.146],[.056,-.048,-.31,.117],[.07,-.088,-.49,.082],[.09,-.083,-.66,.052],[.09,-.039,-.805,.023],[.084,-.006,-.875,.004]]
   const r=spec.map(([x,y,z,v])=>[z,v,v,x,-y]).reverse();let tip=sweep(T,tail,moss,r,16);tip.rotation.x=Math.PI/2
   // Extend down from the neck toward the tail without magnifying the shoulder hit area.
   ;[[.68,-.204,.122],[.51,-.256,.169],[.35,-.249,.143]].forEach(([y,z,q])=>dorsal(T,chest,net,0,y,z,q))
   spec.slice(1,5).forEach(([x,y,z,v])=>dorsal(T,tail,net,x,y+v*.67,z,v*.92))
   m.specialMotion={kind:k,tail}
  }else if(k===1){
   const satin=D('satin',0xec85b0,34,0x6e3f62),rose=D('rose',0xa83466,36,0x654155),lace=D('lace',0xfdf1e9,18,0x433543),boot=D('boot',0xf9e8f2,39,0x755e72)
   sweep(T,root,satin,[[-.215,.416*w,.316,0,.013,.016],[-.176,.394*w,.289,0,.010,.018],[-.104,.347*w,.267,0,0,.015],[.001,.285*w,.231,0,0,.009],[.12,.248*w,.218,0,0,0]],m.mini?24:48)
   sweep(T,root,lace,[[-.253,.431*w,.333,0,.010,.018],[-.220,.422*w,.321,0,.010,.018],[-.204,.404*w,.304,0,.009,.017],[-.191,.399*w,.298]],m.mini?24:48)
   sweep(T,root,rose,[[.062,.254*w,.216],[.111,.253*w,.214],[.127,.247*w,.207]],32)
   for(const {arm,lower,ankle,j} of parts){
    orb(T,arm,satin,j*.015,-.088,0,.126*w,.144,.143)
    orb(T,arm,lace,j*.009,-.189,0,.108*w,.031,.114)
    sweep(T,ankle,boot,[[-.159,.002,.003,0,.044],[-.15,.102,.159,0,.038],[-.130,.116,.182,0,.049],[-.093,.115,.172,0,.040],[.063,.098,.111],[.205,.119,.110]],20)
    orb(T,ankle,rose,0,.201,0,.118,.025,.11)
    orb(T,lower,lace,0,-.335,.005,.060*w,.041,.080,13)
   }
   bow(T,head,rose,lace,-.067,.204,.071,.056,.034)
   bow(T,chest,rose,satin,0,.185,-.266-.13*(w-1),.211*w,.100,-1)
   m.specialMotion={kind:k}
  }else if(k===2){
   const milk=D('milk',0xecd9bf),baby=D('baby',0x85b2c6),edge=D('babyEdge',0xe8b3a7),stitch=D('babyStitch',0x6e8d9b),gum=D('gum',0xe08d78,23,0x4d2623)
   orb(T,head,baby,0,.036,-.099,.199,.25,.156)
   shell(T,head,edge,[-.40,Math.PI+.40],0,.023,.139,.180,.198,.072)
   pipe(T,head,milk,[[-.168,-.034,.137],[-.137,.147,.164],[0,.211,.175],[.137,.147,.164],[.168,-.034,.137]],.013)
   // Mouth is still the original character; this wearable sits in front of it, not merged with it.
   const pac=new T.Group();pac.position.set(0,-.105,.192);head.add(pac)
   orb(T,pac,gum,0,0,.012,.043,.027,.017)
   let h=put(T,pac,new T.TorusGeometry(.022,.005,8,18),milk,0,-.017,.039,.46)
   // Neck-tied bib now tracks the articulated bodice; no partial disc through the chest.
   for(const {leg,j} of parts)pipe(T,leg,stitch,[[j*.09,-.062,.128],[j*.04,-.087,.154],[-j*.08,-.1,.149]],.009)
   lettering(T,chest,'ばぶ',0,.450,-.277-.095*(w-1),.214,.095,Math.PI)
   m.specialMotion={kind:k,pac}
  }else{
   const metal=D('brass',0xd9ae50,76,0xe8c272),light=D('brassHighlight',0xffdb7b,114,0xffde9d),clothGold=mat(T,'goldWoven',0x997537,21,0x52301e,T.DoubleSide),shadow=D('suitLap',0x976326,43,0xf5b469)
   for(const {arm,j} of parts){
    const pad=orb(T,arm,metal,j*.037,-.011,-.025,.151*w,.106,.192)
    pad.rotation.z=j*.26
    pipe(T,arm,light,[[j*.066,.060,-.157],[j*.112,.065,-.046],[j*.108,.028,.110],[j*.065,-.006,.145]],.013)
    pipe(T,chest,shadow,[[j*.11,.655,.149],[j*.184,.603,.219],[j*.083,.370,.249],[j*.025,.280,.211]],.026)
    for(let q=0;q<3;q++)orb(T,chest,light,j*.088,.39-q*.084,.260+.045*(w-1),.014,.014,.013,10)
   }
   const cape=new T.Group();cape.position.set(0,.638,-.145);chest.add(cape)
   const rows=9, cols=12,b=[],ix=[],uv=[]
   for(let y=0;y<=rows;y++)for(let x=0;x<=cols;x++){
    let u=x/cols*2-1,v=y/rows
    b.push(u*w*(.237+.168*v),-v*.91-.04*u*u+v*.035*Math.cos(u*10),-.054-(.174+.056*u*u)*v+.024*Math.cos(u*11)*(1-.42*v));uv.push(x/cols,1-v)
    if(y&&x){let q=y*(cols+1)+x;ix.push(q-cols-2,q-cols-1,q-1,q-1,q-cols-1,q)}
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b,3));g.setIndex(ix);g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals()
   if(!clothGold.map){
    const c=document.createElement('canvas');c.width=128;c.height=96
    const z=c.getContext('2d'), pix=z.createImageData(128,96),a=pix.data
    for(let y=0;y<96;y++)for(let x=0;x<128;x++){
     const n=(y*128+x)*4, fold=22*Math.cos(x*.176+y*.007)+9*Math.cos(x*.3-y*.037), w=(x+y)%4===0?2:0,hem=y>90?20:0
     a[n]=163+fold+w+hem;a[n+1]=114+fold*.78+w+hem;a[n+2]=45+fold*.47+w+hem;a[n+3]=255
    }
    z.putImageData(pix,0,0);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.pixels=a;clothGold.color.set(0xffffff);clothGold.map=tex
   }
   put(T,cape,g,clothGold,0,0,0)
   pipe(T,cape,metal,[[-.23*w,-.026,-.067],[0,.008,-.049],[.23*w,-.026,-.067]],.016)
   pipe(T,cape,metal,[[-.40*w,-.94,-.27],[-.23*w,-.91,-.232],[0,-.88,-.212],[.23*w,-.91,-.232],[.40*w,-.94,-.27]],.012)
   lettering(T,cape,'肩王',0,-.31,-.169,.246,.114,Math.PI)
   m.specialMotion={kind:k,cape}
  }
  compact(T,m.body)
 }
 function compact(T,root){
  // Combine static pieces only when they share material AND the same pose joint.
  root.traverse(p=>{
   const buckets=new Map()
   for(const x of p.children)if(x.userData.ojCostume)(buckets.get(x.material)??(buckets.set(x.material,[]),buckets.get(x.material))).push(x)
   for(const [material,g] of buckets){
    if(g.length<2)continue
    let v=[],n=[],uv=[],ix=[],base=0, nm=new T.Matrix3(), temp=new T.Vector3()
    for(const x of g){
     x.updateMatrix();nm.getNormalMatrix(x.matrix)
     const {position:P,normal:N,uv:U}=x.geometry.attributes
     for(let i=0;i<P.count;i++){
      temp.fromBufferAttribute(P,i).applyMatrix4(x.matrix);v.push(temp.x,temp.y,temp.z)
      temp.fromBufferAttribute(N,i).applyNormalMatrix(nm);n.push(temp.x,temp.y,temp.z)
      uv.push(U?.getX(i)??0,U?.getY(i)??0)
     }
     const idx=x.geometry.index
     for(let i=0;i<(idx?.count??P.count);i++)ix.push(base+(idx?idx.getX(i):i))
     base+=P.count;x.removeFromParent();x.geometry.dispose()
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setAttribute('normal',new T.Float32BufferAttribute(n,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix);p.add(new T.Mesh(geo,material))
   }
  })
 }
 function pose(m,a,ko,t){
  const v=m.specialMotion;if(!v)return
  const drive=Math.min(1,Math.hypot(a?.vx||0,a?.vz||0)*.16), f=a?.fling?1:0, phase=a?.phase||t*1.23
  if(v.tail){v.tail.rotation.y=Math.sin(phase*1.18)*(.10+.28*drive+.11*f);v.tail.rotation.x=Math.sin(phase*.91)*(.063+.18*f)+.07*drive}
  if(v.pac)v.pac.rotation.x=Math.sin(phase*1.55)*(.04+.27*drive)
  if(v.cape){v.cape.rotation.x=-.24*drive-.19*f+Math.sin(phase*.66)*(.028+.055*drive);v.cape.rotation.z=Math.sin(phase*.82)*(.018+.044*drive)}
 }
 function particles(c,pos,a,t,calm){
  if(calm||!a?.o)return
  const k=kind(a.o), dt=t-(a.ultFx??-10),moving=Math.hypot(a.vx||0,a.vz||0)>1.9
  if((k!==1&&k!==2&&k!==3)||(k!==3&&(dt<0||dt>.52))||(k===3&&!moving))return
  const n=k===3?6:8,R=k===3?31:48
  const [x,y]=pos(a.x,a.z,k===3?.18:1.08)
  c.save()
  for(let i=0;i<n;i++){
   const ph=i*2.4,q=k===3?(t*2.4+i*2.7)%1:dt/.52
   const px=x+Math.cos(ph)*R*(.32+q),py=y+Math.sin(ph)*R*(.22+q)*.67-14*q
   c.globalAlpha=(1-q)*(k===3?.66:.91);c.fillStyle=k===3?(i%2?'#ffeec4':'#ebaf36'):k===2?(i%2?'#fff5be':'#a9dbff'):(i%2?'#fff2ed':'#ff8ac5')
   const m=3.2+(i%3)*.72;c.beginPath()
   if(k===1&&i%2===0){
    c.moveTo(px,py+m);c.bezierCurveTo(px-m*2,py,px-m,py-m*1.4,px,py-m*.35);c.bezierCurveTo(px+m,py-m*1.4,px+m*2,py,px,py+m)
   }else if(k===2&&i===3){
    c.roundRect?.(px-2,py-4,5,9,2);c.rect(px-1,py-7,3,3)
   }else{
    c.moveTo(px,py-m);c.lineTo(px+m*.27,py-m*.27);c.lineTo(px+m,py);c.lineTo(px+m*.26,py+m*.23);c.lineTo(px,py+m);c.lineTo(px-m*.27,py+m*.27);c.lineTo(px-m,py);c.lineTo(px-m*.27,py-m*.27)
   }
   c.closePath();c.fill()
  }
  c.restore()
 }
 function finishPose(m,s,loss=false){
  const k=kind(m.o),q=Math.min(1,Math.max(0,(s-.20)*2.2))
  if(k===3&&!loss){
   m.chest.rotation.y-=.52*q;m.chest.rotation.x+=.14*q;m.head.rotation.y+=.39*q
   m.parts[1].arm.rotation.z+=.43*q;m.parts[1].lower.rotation.x-=.29*q
  }else if(k===2&&loss){
   m.root.position.y-=.34*q;m.chest.rotation.x+=.14*q
   for(const p of m.parts){p.leg.rotation.x=-.96*q;p.knee.rotation.x=1.35*q;p.leg.rotation.z=p.j*.26*q;p.lower.rotation.x+=.17*q*Math.sin(s*18+p.j);p.arm.rotation.z=p.j*.30*q}
  }
 }
 return {ids,kind,base:o=>styles[kind(o)]??o.style,cloth,tintSleeves,fittedFront,decorate,pose,particles,finishPose}
})()
