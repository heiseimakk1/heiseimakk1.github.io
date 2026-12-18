/* Portrait variations; all textures and the base mesh are the game's own. */
const SLAppearance=(()=>{
const {sin,cos,exp,abs,max,min,PI}=Math
const g=(x,s)=>exp(-((x/s)**2))
const names=['温厚な部長顔','神経質顔','圧の強い顔','疲労困憊顔','恰幅のいい社長顔','昔イケメンだった顔','常に不満そうな顔','赤ら顔','日焼けした職人顔','童顔おじさん','面長・馬面','頬のたるんだブルドッグ顔','福耳顔','強面','インテリ顔','眠そうな顔','やたら爽やかな顔','人生を悟った顔','常にニヤついている顔','無の境地']
// mandible width, cheek depth, length, nose depth, brow height, lip corner, midface width.
const table=[
 [.10,.012,-.010,-.004,.004,.006,.04],[-.14,-.011,.023,.009,.009,-.003,-.07],
 [.17,.002,.008,.016,-.009,-.005,.01],[-.10,-.017,.019,.002,-.005,-.006,-.06],
 [.22,.024,-.012,.005,.004,.004,.11],[.02,.009,.013,.021,.006,.001,-.02],
 [.08,.005,.006,.006,-.001,-.012,.02],[.14,.016,-.006,-.006,-.003,.002,.08],
 [.12,-.005,.004,.006,-.007,-.001,-.01],[-.03,.014,-.028,-.013,.008,.009,.09],
 [-.17,-.006,.044,.021,-.003,-.003,-.06],[.25,.020,.016,-.002,-.008,-.007,.03],
 [.04,.009,.007,.002,.005,.004,.06],[.19,-.002,.004,.017,-.011,-.006,-.02],
 [-.15,-.003,.017,.015,.008,.001,-.04],[.03,.004,-.006,.003,-.010,-.001,.02],
 [-.05,.011,-.012,.010,.010,.012,.03],[.03,-.008,.009,.003,-.005,.003,-.015],
 [.07,.004,-.009,.006,.001,.012,.01],[-.03,-.003,.003,.001,.000,.000,-.04]]
const hairNames=['なでつけ','柔らかなうねり','寝癖','短い毛束','横分けの山']
const lookFace=o=>o?.ojiSurgeryV1&&typeof OjiSurgeryStore!=='undefined'?OjiSurgeryStore.face(o):o?.ojiLook?.face
const faceId=o=>{const f=lookFace(o);return /^face\.f(0[1-9]|1[0-9]|20)$/.test(f||'')?Number(f.slice(6))-1:-1}
const cut=o=>o?.ojiSurgeryV1&&typeof OjiSurgeryStore!=='undefined'?OjiSurgeryStore.hair(o):null
const styleId=o=>cut(o)?.[3]??(/^hair\.h0[1-5]$/.test(o?.ojiLook?.hair||'')?Number(o.ojiLook.hair.slice(6))-1:-1)
const surgery=o=>o?.ojiSurgeryV1&&typeof OjiSurgeryStore!=='undefined'?OjiSurgeryStore.recipe(o):null
function point(p,a,y,o,kind){
 const i=faceId(o),h=styleId(o),r=surgery(o)
 if(i<0&&h<0&&!r)return p
 let [x,yy,z]=p
 const f=max(0,cos(a)),ax=abs(x),aa=abs(a)
 if(i>=0){
  const [jaw,cheek,length,nose,brow,mouth,mid]=table[i]
  const j=g(y+.102,.071),m=g(y+.025,.067),corner=g(ax-.047,.026)
  x*=1+jaw*j+mid*m
  yy-=length*g(y+.134,.066)*(0.22+.78*f)
  yy+=f*(brow*g(y-.048,.024)*g(ax-.049,.038)+mouth*g(y+.102,.027)*corner)
  if(i===18)yy+=f*.009*g(y+.102,.025)*corner*(x>0?1:-.35)
  z+=f*(cheek*g(ax-.079,.051)*m+nose*g(x,.025)*g(y+.035,.050))
 }
 if(h>=0&&kind!==6){
  // Same flowing maps/hairline as the underlying rig. Surface changes stay inside existing hair.
  const cap=max(0,min(1,(y-.123)/.047))*max(0,min(1,(.212-y)/.029))
  const bal=kind===1||kind===4
  const lift=[-.010,.007*sin(a*8.2),.008*sin(a*11-y*88)+.007,.007*cos(a*4.3),.013*g(a-.37,.63)][h]
  yy+=cap*lift*(bal?.33:1);z+=cap*lift*.25*cos(a)
 }
 if(r){
  x*=1+(r.jaw||0)*.16*g(y+.118,.060)+(r.cheeks||0)*.075*g(y+.017,.050)*g(ax-.07,.071)
  z+=f*((r.nose||0)*.022*g(x,.027)*g(y+.036,.036)+(r.cheeks||0)*.013*g(ax-.077,.043)*g(y+.029,.046))
  z+=f*(r.eyes||0)*.003*g(ax-.056,.035)*g(y-.026,.021)
 }
 return [x,yy,z]
}
function textureUV(u,v,a,y,o){
 const i=faceId(o),r=surgery(o);if(i<0&&!r)return [u,v]
 const s=abs(a), front=g(a,1.02),eye=g(y-.019,.024),lip=g(y+.104,.024),brow=g(y-.061,.024)
 const core=table[i]||[0,0,0,0,0,0,0]
 // Shift landmarks softly, with no stretch outside the face rectangle.
 const sl= i===15?.10:i===9?-.07:i===13?.07:0
 const eyeSpread=core[6]*.24
 const coord=[min(.999,max(.001,u+(u-.5)*eyeSpread*eye*front)),min(.999,max(.001,v+(sl*(y-.019)*eye-core[4]*.60*brow-core[5]*.54*lip*g(s-.34,.28))*front/.563))]
 if(!r)return coord
 const band=max(0,cos(a)),eyeY=g(y-.024,.027),mouthY=g(y+.102,.037),browY=g(y-.051,.026),center=u-.5
 const du=-(r.mouth||0)*center*.32*mouthY*g(a,.63)*band
 const dv=(-(r.eyes||0)*(y-.022)*eyeY*.26*g(s-.47,.32)-(r.brows||0)*.008*browY*g(s-.43,.35))*band
 return [coord[0]+du,coord[1]+dv]
}
const lineMaterials=new Map()
function lineBatch(T,head,mini){
 const buckets=new Map(),n=mini?5:8,axis=new T.Vector3(0,1,0);
 function seam(_parent,col,points,r){
  if(!buckets.has(col))buckets.set(col,{ps:[],ns:[],is:[]});
  const {ps,ns,is}=buckets.get(col);
  for(let i=1;i<points.length;i++){
   const a=new T.Vector3(...points[i-1]), b=new T.Vector3(...points[i]);
   const d=b.clone().sub(a),len=d.length();if(len<1e-7)continue;
   d.divideScalar(len); const q=new T.Quaternion().setFromUnitVectors(axis,d),off=ps.length/3;
   a.addScaledVector(d,-.0015);b.addScaledVector(d,.0015);
   for(const p of [a,b])for(let k=0;k<n;k++){
    const t=k*2*PI/n,u=new T.Vector3(cos(t),0,sin(t)).applyQuaternion(q);
    ps.push(p.x+r*u.x,p.y+r*u.y,p.z+r*u.z);ns.push(u.x,u.y,u.z);
   }
   for(let k=0;k<n;k++){
    const l=off+k,m=off+(k+1)%n;is.push(l,l+n,m,m,l+n,m+n);
   }
   for(let k=1;k<n-1;k++)is.push(off,off+k,off+k+1,off+n,off+n+k+1,off+n+k);
  }
 }
 function flush(){
  for(const [col,{ps,ns,is}] of buckets){
   if(!is.length)continue;
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(ps,3));
   geo.setAttribute('normal',new T.Float32BufferAttribute(ns,3));geo.setIndex(is);
   if(!lineMaterials.has(col))lineMaterials.set(col,new T.MeshPhongMaterial({color:col,specular:0x101010,shininess:14,side:T.DoubleSide}));
   const obj=new T.Mesh(geo,lineMaterials.get(col));obj.name='oji-wearable-lines';head.add(obj);
  }
 }
 return {seam,flush}
}
function decorate(T,head,o,{ball,mini}){
 if(o?.ojiLook?.skin&&o.ojiLook.skin!=='skin.none')return
 const acc=o?.ojiLook?.accessories??{}
 if(!acc.glasses&&!acc.beard&&!acc.hat)return
 const {seam,flush}=lineBatch(T,head,mini), selected=[]
 if(acc.glasses==='accessory.glass-round')selected.push('silver-ring')
 if(acc.glasses==='accessory.glass-square')selected.push('square')
 if(acc.glasses==='accessory.glass-gold')selected.push('gold-ring')
 for(const f of ['oval','half-rim','browline','aviator'])if(acc.glasses==='accessory.glass-'+f)selected.push(f)
 if(['accessory.moustache','accessory.white-moustache','accessory.chin'].includes(acc.beard))selected.push(acc.beard.split('.')[1])
 if(acc.hat==='accessory.headband'&&canHeadband(o))selected.push('headband')
 if(['accessory.beanie','accessory.work-cap'].includes(acc.hat)&&canCrown(o))drawCrown(T,head,o,{seam,mini},acc.hat.split('.')[1])
 for(const k of selected)drawAccessory(head,o,{seam,ball,mini},k)
 flush()
 headwear({T,head,o,mini},acc.hat)
 newGlasses(T,head,o,{mini},acc.glasses)
}
const headwearIds=Object.freeze(['accessory.baseball','accessory.flat-cap','accessory.straw','accessory.visor','accessory.towel'])
function headwear({T,head,o,mini},id){
 if(!headwearIds.includes(id))return false
 const k=headwearIds.indexOf(id),palette=[['#487d85','#315b64','#cca377'],['#9c6e55','#744638','#b78865'],['#e3b46b','#a85d4b','#eec683'],['#9697bf','#7476a1','#c0c0d9'],['#dfb88d','#b88961','#edcda8']][k];
 const n=mini?18:28;
 const mesh=(samples,tri,col)=>{const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(samples.flat(),3));geo.setIndex(tri);geo.computeVertexNormals();if(!lineMaterials.has(col))lineMaterials.set(col,new T.MeshPhongMaterial({color:col,side:T.DoubleSide,shininess:9,specular:0x11100f}));const m=new T.Mesh(geo,lineMaterials.get(col));m.name='oji-extra-hat';head.add(m);return m};
 const wrap=a=>a>PI?a-2*PI:a;
 const at=(a,y,d=0)=>surface(o,wrap(a),y,d);
 function ring(steps,angle,ii,oo,col,cyclic=true){
  const p=[], ix=[];
  for(let j=0;j<(cyclic?steps:steps+1);j++){
   const a=angle(j/steps);p.push(ii(a),oo(a));
   if(j||cyclic){const i=(j+steps-1)%steps*2,q=j*2;if(cyclic||j>0)ix.push(i,q,i+1,q,q+1,i+1)}
  }
  return mesh(p,ix,col)
 }
 const circle=t=>t*2*PI;
 const base=(a)=>k===0?.098+.029*cos(a):k===1?.117+.023*cos(a):k===2?.103+.006*cos(a):k===3?.088+.019*cos(a):.064+.029*cos(a);
 function crown(a,t,outer=0){
  const l=base(a),y=l+(.205-l)*t,q=at(a,y,.012+.006*sin(t*PI)+outer);
  const rise=(k===0?.044:k===1?.002:.026)*t;
  const ledge=k===1?.036*sin(t*PI)*(.85+.15*cos(a)):0;
  const cyl=k===2?.018*sin(t*PI*.82):0;
  q[0]+=sin(a)*(ledge+cyl);q[2]+=cos(a)*(ledge+cyl)+(k===0?.012:k===1?.029:.002)*sin(t*PI)*max(0,cos(a));
  q[1]+=rise+(k===1?.015:k===2?.006:.017)*sin(t*PI);
  return q
 }
 // Open inner construction sits on the real model; the cloth brim is a different plane.
 if(k<=2){
  const p=[],ix=[],rs=mini?[0,.43,.73,1]:[0,.22,.43,.61,.79,.91,1];
  for(let j=0;j<rs.length;j++)for(let i=0;i<n;i++){
   p.push(crown(circle(i/n),rs[j]));
   if(j){const l=(j-1)*n+i,r=(j-1)*n+(i+1)%n;ix.push(l,l+n,r,r,l+n,r+n)}
  }
  const apex=p.length;p.push([k===1?.008:0,k===0?.258:k===1?.240:.253,k===1?-.025:-.008]);
  for(let i=0;i<n;i++)ix.push((rs.length-1)*n+i,apex,(rs.length-1)*n+(i+1)%n);
  mesh(p,ix,palette[0]);
  const y=a=>base(a)+.001;
  if(k===2)ring(n,circle,a=>crown(a,.018,.0045),a=>crown(a,.19,.0055),palette[1]);
  else ring(n,circle,a=>at(a,y(a)-.003,.014),a=>at(a,y(a)+.008,.019),palette[1]);
 }else{
  const y=a=>base(a), h=k===3?.031:.057;
  ring(n,circle,a=>at(a,y(a),.011),a=>at(a,y(a)+h,.019),palette[0]);
  ring(n,circle,a=>at(a,y(a)+.003,.013),a=>at(a,y(a)+.010,.016),palette[1]);
 }
 if(k<=3){
  const all=k===2, steps=all?n:mini?9:16;
  const angle=all?circle:t=>-1.17+t*2.34;
  const inner=a=>at(a,base(a)+.006,.014);
  const edge=a=>{const q=inner(a),c=max(0,cos(a*1.25)),rim=all?.092:k===0?.112:k===1?.069:.111,depth=all?rim:.012+rim*c;
   return [q[0]+sin(a)*depth*(all?1:.35),q[1]+(all?-.012+.006*cos(a):-.017-.022*c),q[2]+cos(a)*depth]};
  ring(steps,angle,inner,edge,k===2?palette[2]:palette[1],all);
  ring(steps,angle,edge,a=>{const p=edge(a);return [p[0],p[1]-.006,p[2]]},palette[0],all);
 }
 if(!mini&&k===0){
  const p=[crown(-.115,.49,.005),crown(0,.59,.006),crown(.115,.49,.005),crown(0,.40,.005)];
  mesh(p,[0,1,2,0,2,3],palette[2]);
 }
 if(k===4){
  // Loop sits outside the right occiput; two folded fabric tails follow the head.
  const q=at(1.55,.096,.025),[x,y,z]=q;
  ring(mini?4:7,t=>.24+t*1.36,a=>at(a,base(a)+.023-.012*a,.022),a=>at(a,base(a)+.038-.014*a,.024),palette[2],false);
  const p=[[x-.012,y,z+.019],[x+.017,y+.020,z+.013],[x+.026,y+.004,z-.014],[x+.008,y-.019,z-.017],[x+.033,y-.001,z-.002],
   [x+.010,y-.008,z+.003],[x+.030,y-.032,z+.010],[x+.025,y-.091,z+.008],[x+.008,y-.099,z-.004],[x+.005,y-.039,z-.010],
   [x+.013,y-.011,z-.008],[x+.025,y-.035,z-.023],[x+.019,y-.057,z-.045],[x+.004,y-.050,z-.041],[x+.005,y-.025,z-.017]];
  mesh(p,[0,1,4,1,2,4,2,3,4,3,0,4,5,6,7,5,7,9,7,8,9,10,11,12,10,12,14,12,13,14],palette[1]);
  mesh([p[0],p[1],p[4],p[3],p[5],p[7],p[8],p[9]],[0,1,2,0,2,3,4,5,7,5,6,7],palette[2]);
 }
 return true
}
/* OjiNewGlasses: four portrait-mounted shop wearables, independent of legacy rims. */
const newGlasses=(()=>{
 const K='accessory.glass-', names=['black','silver','read','tinted']
 const profiles=[
  {width:.044,height:.034,exp:.52,y:.025,r:.0060,col:0x282e35,metal:0x384452},
  {width:.042,height:.030,exp:.70,y:.028,r:.0036,col:0x889aa8,metal:0xa2bdcd},
  {width:.044,height:.022,exp:.64,y:.006,r:.0042,col:0x795045,metal:0x8d6755},
  {width:.045,height:.035,exp:.57,y:.024,r:.0056,col:0x303a4a,metal:0x465368}
 ]
 const mem=new WeakMap(),{PI,sin,cos,abs,sign}=Math
 function bucket(T){
  if(!mem.has(T))mem.set(T,new Map())
  return mem.get(T)
 }
 function data(T,kind,mini){
  const cache=bucket(T),key=kind+':'+mini;if(cache.has(key))return cache.get(key)
  const f=profiles[kind],V=T.Vector3, n=mini?14:22, radial=mini?4:6
  const rim={p:[],i:[]},detail={p:[],i:[]},lens={p:[],i:[],uv:[]}
  const front=x=>.208-2.05*x*x
  const rimPoint=(side,i)=>{
   const a=2*PI*i/n,C=cos(a),S=sin(a),upper=kind===2&&S>0
   const x=.057+f.width*sign(C)*abs(C)**f.exp*(upper?.95:1)
   const y=f.y+f.height*sign(S)*abs(S)**f.exp*(upper?.45:1)+(kind===1?.006*(x-.057)/f.width:0)
   return [x*side,y,front(x)]
  }
  function tube(to,points,r,closed=false){
   const base=to.p.length/3, v=points.map(p=>new V(...p)),N=v.length
   for(let j=0;j<N;j++){
    const a=v[Math.max(0,j-1)],b=v[Math.min(N-1,j+1)]
    const t=b.clone().sub(a).normalize()
    const ref=abs(t.z)>.86?new V(0,1,0):new V(0,0,1)
    const x=new V().crossVectors(t,ref).normalize(), y=new V().crossVectors(t,x).normalize()
    for(let k=0;k<radial;k++){
     const th=2*PI*k/radial, p=v[j].clone().addScaledVector(x,r*cos(th)).addScaledVector(y,r*sin(th))
     to.p.push(p.x,p.y,p.z)
     if(j){let a=base+(j-1)*radial+k,b=base+(j-1)*radial+(k+1)%radial
      to.i.push(a,b,a+radial,a+radial,b,b+radial)}
    }
   }
  }
  for(const side of [-1,1]){
   let p=Array.from({length:n+1},(_,i)=>rimPoint(side,i))
   tube(rim,p,f.r,true)
   let edge=p[0]
   tube(rim,[edge,[side*.117,f.y+.011,.157],[side*.146,.029,.054],[side*.148,.022,-.020],[side*.139,-.002,-.043]],f.r*.72)
   if(!mini){
    tube(detail,[[edge[0]-.008*side,edge[1]+.008,edge[2]+.002],[edge[0]+.010*side,edge[1]+.007,edge[2]-.009]],f.r*.45)
    if(kind===1)tube(detail,p.slice(Math.round(n*.14),Math.round(n*.39)+1),.00155)
   }
   if(kind===3){
    const base=lens.p.length/3
    lens.p.push(side*.057,f.y,front(.057)-.001);lens.uv.push(.5,.5)
    for(let i=0;i<=n;i++){
     const [x,y,z]=p[i];lens.p.push(x,y,z-.001);lens.uv.push(.5+.5*cos(2*PI*i/n),.5+.5*sin(2*PI*i/n))
     if(i)lens.i.push(base,base+i,base+i+1)
    }
   }
  }
  const cy=kind===2?.015:.032,bridgeWidth=.057-f.width+.004
  tube(rim,[[-bridgeWidth,cy-.002,.207],[0,cy+.009,.218],[bridgeWidth,cy-.002,.207]],f.r*.72)
  if(kind===1&&!mini)for(const side of [-1,1])tube(detail,[[side*.015,.025,.211],[side*.016,.015,.197]],.0029)
  const bake=({p,i,uv})=>{
   if(!i.length)return null
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   g.setIndex(i);g.computeVertexNormals()
   const d={p:g.attributes.position.array,n:g.attributes.normal.array,i:g.index.array,uv:g.attributes.uv?.array};g.dispose();return d
  }
  const make=(col,shine)=>new T.MeshPhongMaterial({color:col,specular:0x77879a,shininess:shine,side:T.DoubleSide})
  const materialKey='material-'+kind
  if(!cache.has(materialKey)){
   const a=[make(f.col,kind===1?95:36),make(f.metal,66)]
   if(kind===3){
    const pixels=new Uint8Array(8*8*4)
    for(let y=0;y<8;y++)for(let x=0;x<8;x++){
     const i=(y*8+x)*4,glint=Math.max(0,1-Math.abs(x*.62+y-.91)/5),n=12*glint
     pixels[i]=46+n;pixels[i+1]=66+n;pixels[i+2]=94+n;pixels[i+3]=205-45*glint
    }
    const map=new T.DataTexture(pixels,8,8);map.pixels=pixels;map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true
    a.push(new T.MeshPhongMaterial({map,color:0xffffff,transparent:true,opacity:.57,depthWrite:false,side:T.DoubleSide,shininess:75}))
   }
   cache.set(materialKey,a)
  }
  const value={mesh:[bake(rim),bake(detail),bake(lens)],materials:cache.get(materialKey)}
  cache.set(key,value);return value
 }
 function draw(T,head,o,{mini=false},id){
  const kind=typeof id==='string'&&id.startsWith(K)?names.indexOf(id.slice(K.length)):-1
  if(kind<0||o.gl||o?.ojiLook?.skin&&o.ojiLook.skin!=='skin.none')return false
  const recipe=data(T,kind,mini)
  for(const [i,d] of recipe.mesh.entries()){
   if(!d)continue
   // CPU arrays are shared. Independent wrappers are safe for existing rig cleanup.
   const g=new T.BufferGeometry(),at=(a,n)=>new T.BufferAttribute(a,n)
   g.setAttribute('position',at(d.p,3));g.setAttribute('normal',at(d.n,3));g.setIndex(at(d.i,1))
   if(d.uv)g.setAttribute('uv',at(d.uv,2))
   const m=new T.Mesh(g,recipe.materials[i]);m.name=i===2?'oji-wearable-lens':'oji-wearable-glasses'
   // Stage software alpha path: lens on already drawn face; does not write picking or depth.
   if(i===2)m.userData.softShadow=true
   head.add(m)
  }
  return true
 }
 return draw
})()
function canCrown(o){return (cut(o)?.[2]??o?.hair)===6&&[0,3].includes(styleId(o))&&Portrait.slot(o)>=4}
function drawCrown(T,head,o,{seam,mini},kind){
 const beanie=kind==='beanie', color=beanie?'#453e4a':'#4e5650', band=beanie?'#34303a':'#424942';
 const N=mini?20:32, lowers=(a)=>.078+.028*cos(a), sections=[0,.17,.38,.61,.79,.90,.96,1], pos=[],ix=[];
 for(let j=0;j<sections.length;j++)for(let k=0;k<N;k++){
  const a=2*PI*k/N,lo=lowers(a),t=sections[j],y=lo+(.212-lo)*t, p=surface(o,a,y,(beanie?.011:.010)*(1-t*.6));
  const z=p[2]+(!beanie?.029:0)*max(0,cos(a))*sin(t*PI);
  pos.push(p[0]*(1+.027*sin(t*PI)),p[1]+(beanie?.037:.020)*t,z-(beanie?.019*t:0))
  if(j){const l=(j-1)*N+k,r=(j-1)*N+(k+1)%N;ix.push(l,r,l+N,r,r+N,l+N)}
 }
 // An independent bound ribbon and, for the cap, a thin, bent peak.
 const mesh=(p,i,c)=>{const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setIndex(i);geo.computeVertexNormals();head.add(new T.Mesh(geo,new T.MeshPhongMaterial({color:c,side:T.DoubleSide,shininess:5})))};
 const apex=pos.length/3;pos.push(0,beanie?.251:.234,beanie?-.019:0);
 for(let k=0;k<N;k++)ix.push((sections.length-1)*N+k,(sections.length-1)*N+(k+1)%N,apex);
 mesh(pos,ix,color)
 const rim=[];for(let k=0;k<=N;k++){const a=k*2*PI/N;rim.push(surface(o,a,lowers(a)+.005,.013))}seam(head,band,rim,beanie?.016:.006)
 if(!beanie){const v=[],idx=[];const M=mini?8:14;for(let k=0;k<=M;k++){const a=-.93+1.86*k/M,p=surface(o,a,lowers(a)+.002,.016),f=max(0,cos(a*1.37));v.push(...p,p[0]*1.14,p[1]-.025-.014*f,p[2]+.011+.113*f);if(k){const q=k*2;idx.push(q-2,q,q-1,q-1,q,q+1)}}mesh(v,idx,'#333b37');const tip=[];for(let i=3;i<v.length;i+=6)tip.push([v[i],v[i+1],v[i+2]]);seam(head,'#49534c',tip,.0045)}
 if(!mini&&beanie)for(let k=0;k<22;k++){const a=k*2*PI/22;seam(head,'#514854',[.001,.009,.017].map(y=>surface(o,a,lowers(a)+y,.022-y*.09)),.0013)}
}
function earPoint(x,y,z,j,ring,v){
 // Leave the superior helix and root in place; rounded distal cartilage
 // bows toward camera just below the concha and drapes into the fuller lobe.
 const lobe=max(0,min(1,(.10-v)/.86))**.84
 const helix=g(v+.34,.39)*ring
 return [(x+(.014+.013*ring)*lobe+.0030*helix)*j,
   y-(.012+.011*ring)*lobe+.0020*helix,
   z*(1+.30*lobe)+.018*lobe+.002*helix]
}
function canHeadband(o){return [0,3].includes(styleId(o))&&[3,6,8].includes(cut(o)?.[2]??o?.hair)}
function surface(o,a,y,pad=0){
 const rows=Portrait.profile,kind=Portrait.style(o),f=Portrait.slot(o)
 let i=rows.findIndex(r=>r[0]>=y);i=max(1,i)
 const l=rows[i-1],r=rows[i],q=(y-l[0])/(r[0]-l[0])
 const row=l.map((p,j)=>p+(r[j]-p)*q)
 const p=point(Portrait.point(a,row,kind,f),a,y,o,kind)
 return [p[0]+sin(a)*pad,p[1],p[2]+cos(a)*pad]
}
function body(chest,o,{box,seam}){
 if(o?.ojiLook?.skin&&o.ojiLook.skin!=='skin.none'||o?.ojiLook?.accessories?.body!=='accessory.id-badge')return
 const bulk=o.shape===1?.048:o.shape===2?.024:0, z=.216+bulk,y=.541,x=.112
 // Small clipped staff ID, mounted where the original lapel faces the camera.
 box(chest,x,y,z,.077,.098,.016,'#273541')
 box(chest,x,y,z+.009,.064,.083,.006,'#dfd9cd')
 box(chest,x,y+.032,z+.014,.057,.016,.004,'#526e7f')
 box(chest,x-.015,y-.003,z+.014,.021,.031,.004,'#978172')
 for(let j=0;j<3;j++)box(chest,x+.013,y+.009-j*.011,z+.014,.019,.0026,.004,'#6d6b69')
 seam(chest,'#848789',[[x,y+.050,z],[x,y+.067,z+.001]],.009)
}
function drawAccessory(head,o,{seam,ball,mini},k){
 if(['silver-ring','gold-ring','square','oval','half-rim','browline','aviator'].includes(k)){
  if(o.gl)return // user-owned legacy frames win; never double stack.
  const forms={
   'silver-ring':[.041,.032,1,1,'#8d9ba4',.0035],
   'gold-ring':[.041,.031,.80,.90,'#b79963',.0041],
   square:[.043,.029,.42,.51,'#302d31',.0057],
   oval:[.044,.021,.90,1.0,'#744c38',.0044],
   'half-rim':[.044,.025,.55,.76,'#57697a',.0046],
   browline:[.044,.029,.61,.63,'#523e33',.0030],
   aviator:[.045,.032,.94,.82,'#817b70',.0030]
  }
  const [w,h,px,py,color,th]=forms[k],steps=mini?12:20,lift=(k==='aviator'?-.002:0)
  for(const j of [-1,1]){
   const line=n=>{
    const a=2*PI*n/steps,C=cos(a),S=sin(a),x=.056+w*Math.sign(C)*abs(C)**px*(k==='aviator'&&S<0?.80:1);
    return [j*x,.027+lift+h*Math.sign(S)*abs(S)**py*(k==='aviator'&&S>0?.78:1),.210-2.55*x*x];
   };
   const rim=Array.from({length:(k==='half-rim'?steps/2:steps)+1},(_,n)=>line(n));
   seam(head,color,rim,th)
   if(k==='browline')seam(head,'#3f3028',rim.slice(0,steps/2+1),.0061)
   if(!mini)seam(head,color,[[j*.10,.029,.184],[j*.137,.034,.074],[j*.147,.032,-.012]],.0038)
  }
  seam(head,color,[[-.013,.031,.207],[0,.038,.211],[.013,.031,.207]],.0030)
  if(k==='aviator')seam(head,color,[[-.018,.050,.207],[0,.055,.210],[.018,.050,.207]],.0029)
 }else if(k==='moustache'||k==='white-moustache'){
  const c=k==='white-moustache'?'#b3aba4':'#3d3030'
  for(const j of [-1,1])seam(head,c,[[.04,-.080],[.14,-.079],[.26,-.084],[.35,-.089]].map(([a,y])=>surface(o,a*j,y,.0045)),.008)
 }else if(k==='chin'){
  const p=surface(o,0,-.136,.003);ball(head,...p,.047,.047,.015,'#423632')
 }else if(k==='headband'){
  const pts=[],steps=mini?13:22
  for(let j=0;j<=steps;j++){
   const a=(j/steps)*2*PI
   pts.push(surface(o,a,.092+.012*cos(a),.0055))
  }
  seam(head,'#53444b',pts,.014)
 }
}
return Object.freeze({names:Object.freeze(names),hairNames:Object.freeze(hairNames),faceId,styleId,canHeadband,canCrown,point,earPoint,textureUV,decorate,body})
})()
if(typeof module!=='undefined'&&module.exports)module.exports=SLAppearance
