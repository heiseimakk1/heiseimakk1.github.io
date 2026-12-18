/* The native wrist joint, rest-surface fit, and one draw call per owned wrist accessory. */
const OjiWristwear=(()=>{
 const keys=new Set(['accessory.wristwatch','accessory.beads','accessory.wristband']),tau=Math.PI*2;
 let cachedMaterial=null;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function wristTriangles(pieces,j){
  const id=j<0?3:8,bands=[];
  for(const {rest,bones,weights,g} of pieces.slice(0,2)){
   const faces=g.index.array,L=rest.length,band=[];
   const on=k=>k<L&&Math.abs(rest[k]-j*.293)<.175&&(
    bones[k]===id&&weights[k]>116||bones[k+1]===id&&weights[k+1]>116||bones[k+2]===id&&weights[k+2]>116);
   for(let i=0;i<faces.length;i+=3){
    const a=faces[i]*3,b=faces[i+1]*3,c=faces[i+2]*3;
    if(Math.max(a,b,c)>=L||Math.min(rest[a+1],rest[b+1],rest[c+1])>-.080||Math.max(rest[a+1],rest[b+1],rest[c+1])<-.224)continue;
    if(on(a)||on(b)||on(c))band.push(a,b,c);
   }
   bands.push([rest,band]);
  }
  return bands;
 }
 function section(bands,j,y){
  const restY=y+.258,pts=[];
  for(const [rest,band] of bands){
   for(let i=0;i<band.length;i+=3){
    const a=band[i],b=band[i+1],c=band[i+2];
    if(Math.min(rest[a+1],rest[b+1],rest[c+1])>restY||Math.max(rest[a+1],rest[b+1],rest[c+1])<restY)continue;
    for(const [x,z] of [[a,b],[b,c],[c,a]]){
     const v=rest[x+1]-restY,w=rest[z+1]-restY;
     if(v*w>0||Math.abs(v-w)<1e-6)continue;
     const f=v/(v-w),u=rest[x]+f*(rest[z]-rest[x])-j*.293,d=rest[x+2]+f*(rest[z+2]-rest[x+2]);
     if(Math.abs(u)<.18&&Math.abs(d)<.155)pts.push([u,d]);
    }
   }
  }
  if(pts.length<3)return {cx:0,cz:0,rx:.055,rz:.063};
  const ax=Math.min(...pts.map(p=>p[0])),bx=Math.max(...pts.map(p=>p[0])),
   az=Math.min(...pts.map(p=>p[1])),bz=Math.max(...pts.map(p=>p[1])),
   cx=(ax+bx)*.5,cz=(az+bz)*.5,rx=Math.max(.030,(bx-ax)*.5),rz=Math.max(.030,(bz-az)*.5);
  const inflate=clamp(Math.max(...pts.map(p=>Math.hypot((p[0]-cx)/rx,(p[1]-cz)/rz))),1,1.14);
  return {cx,cz,rx:rx*inflate,rz:rz*inflate};
 }
 const selected=o=>keys.has(o?.ojiLook?.accessories?.wrist)&&(!o.ojiLook.skin||o.ojiLook.skin==='skin.none');
 function attach(T,m,pieces){
  if(!selected(m.o))return;const id=m.o.ojiLook.accessories.wrist;
  const side=-1,lower=m.parts.find(x=>x.j===side)?.lower;if(!lower)return;
  const baseY=id==='accessory.wristband'?-.386:-.406,N=m.mini?14:21,
   positions=[],colors=[],srgb=[],indices=[],fit=new Map(),color=new T.Color(),bands=wristTriangles(pieces,side);
  const get=y=>{if(!fit.has(y))fit.set(y,section(bands,side,y));return fit.get(y)};
  const rgbColor=(hex,amount=0)=>{if(Array.isArray(hex))return hex;return [hex>>16&255,hex>>8&255,hex&255].map(x=>clamp(x+amount,0,255))};
  function p(x,y,z,c){
   const k=positions.length/3,a=rgbColor(c);positions.push(x,y,z);color.setHex(a[0]*65536+a[1]*256+a[2]);colors.push(color.r,color.g,color.b);srgb.push(...a.map(n=>n/255));return k;
  }
  function quilt(prev,now,flip=false){
   for(let i=0;i<prev.length;i++){const j=(i+1)%prev.length,a=prev[i],b=prev[j],c=now[i],d=now[j];indices.push(...(flip?[a,c,b,b,c,d]:[a,b,c,b,d,c]))}
  }
  function ring(y,extra,col,role=0){
   const f=get(y),row=[];
   for(let i=0;i<N;i++){
    const t=tau*i/N,v=(Math.cos(i*4.21+role*2.6)*2.3+(i%3===0?6:-3)),a=rgbColor(col,Math.round(v));
    row.push(p(f.cx+(f.rx+extra)*Math.cos(t),y,f.cz+(f.rz+extra)*Math.sin(t),a));
   }
   return row;
  }
  function strap(rows){
   let last=null;for(const [j,[y,inset,col]] of rows.entries()){
    const now=ring(baseY+y,inset,col,j);if(last)quilt(last,now);last=now;
   }
   quilt(last,ring(baseY+rows[0][0],rows[0][1],rows[0][2]));
  }
  function orb(x,y,z,rx,ry,rz,ink,n=8,k=5){
   let last;
   for(let l=0;l<=k;l++){
    const a=Math.PI*l/k,s=Math.sin(a),row=[];
    for(let i=0;i<n;i++){
     const b=tau*i/n,light=Math.round(Math.sin(b+.8)*7+(l===1?13:l===k-1?-8:0));
     row.push(p(x+Math.cos(b)*s*rx,y+Math.cos(a)*ry,z+Math.sin(b)*s*rz,rgbColor(ink,light)));
    }
    if(last)quilt(last,row,true);last=row;
   }
  }
  if(id==='accessory.wristband'){
   strap([[-.040,.002,0x253b4a],[-.042,.008,0x315158],[-.036,.014,0x375b60],[-.017,.014,0x315158],[-.011,.015,0x4a7877],
    [.005,.015,0x4a7877],[.009,.015,0xf2e2b4],[.021,.015,0xe6d7a9],[.025,.015,0x507e79],[.036,.015,0x4a7877],[.043,.011,0x77a099],[.043,.002,0x37535e]]);
  }else if(id==='accessory.beads'){
   strap([[-.005,.003,0x3c2931],[-.006,.008,0x452e37],[.006,.008,0x452e37],[.005,.003,0x3c2931]]);
   const f=get(baseY),ct=m.mini?10:12,rg=.009,colors=[0x96544b,0xa45d4e,0x88473e,0x975648];
   for(let i=0;i<ct;i++){
    const t=tau*i/ct,rad=(i%3===1?.0147:.0167);
    orb(f.cx+(f.rx+rg)*Math.cos(t),baseY,f.cz+(f.rz+rg)*Math.sin(t),rad,rad*.98,rad,colors[i%4],m.mini?6:9,m.mini?3:5);
   }
   orb(f.cx+.014,baseY-.028,f.cz+f.rz+.012,.010,.019,.013,0x713e3b,6,3);
   orb(f.cx-.004,baseY-.030,f.cz+f.rz+.016,.008,.017,.011,0x683837,6,3);
  }else{
   // v102: a thicker, brighter metal band so the ring reads clearly around the wrist
   strap([[-.030,.004,0x39434d],[-.030,.014,0x8a96a1],[-.022,.019,0xb3bdc5],[-.010,.020,0xc8d0d6],
    [0,.020,0xccd4da],[.010,.020,0xc8d0d6],[.022,.019,0xb3bdc5],[.030,.014,0x8a96a1],[.030,.004,0x39434d]]);
   // v102: the dial sits on the back of the hand (behind and a little outward), not on the thumb side
   const f=get(baseY),nx=-.42,nz=-.91,tx=nz,tz=-nx,
    reach=1/Math.hypot(nx/f.rx,nz/f.rz)+.016,x0=f.cx+nx*reach,z0=f.cz+nz*reach;
   function face(x,y,z,c){return p(x0+tx*x+nx*z,baseY+y,z0+tz*x+nz*z,c)}
   function dial(rows){
    let last=null;const strips=m.mini?16:26;
    for(const [rx,ry,z,ink] of rows){
     const row=[];for(let i=0;i<strips;i++){
      const t=tau*i/strips,shade=Math.round(Math.cos(t-.97)*11);
      row.push(face(Math.cos(t)*rx,Math.sin(t)*ry,z,rgbColor(ink,shade)));
     }
     if(last)quilt(last,row);last=row;
    }
   }
   dial([[.031,.034,-.007,0x6a6961],[.041,.042,.003,0xa9a293],[.043,.044,.011,0xd2c6a8],
    [.037,.039,.018,0xb3aa95],[.031,.033,.018,0x6b7c80],[.029,.031,.016,0x18374a],[.001,.001,.016,0x18374a]]);
   function bar(ax,ay,bx,by,w,ink){
    const L=Math.hypot(bx-ax,by-ay),x=-(by-ay)/L*w,y=(bx-ax)/L*w,z=.019;
    const a=face(ax+x,ay+y,z,ink),b=face(ax-x,ay-y,z,ink),c=face(bx+x,by+y,z,ink),d=face(bx-x,by-y,z,ink);indices.push(a,b,c,b,d,c);
   }
   bar(0,0,.001,.018,.00135,0xf3d690);bar(0,0,.014,-.008,.00145,0xf3d690);
   if(!m.mini)for(let i=0;i<12;i++){
    const t=tau*i/12,co=Math.cos(t),si=Math.sin(t);bar(.025*co,.026*si,.027*co,.029*si,.0006,0xbdb798);
   }
   orb(x0+.046*tx,baseY-.001,z0+.046*tz+.009,.009,.008,.008,0x937c6d,7,4);
  }
  const geo=new T.BufferGeometry(),col=new T.Float32BufferAttribute(colors,3);col.displayRgb=Float32Array.from(srgb);
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('color',col);geo.setIndex(indices);geo.computeVertexNormals();
  cachedMaterial??=new T.MeshPhongMaterial({color:0xffffff,side:T.DoubleSide,shininess:12,specular:0x292b29,vertexColors:true});
  const mesh=new T.Mesh(geo,cachedMaterial);mesh.userData.wardrobeVertexPalette=true;mesh.name=id;mesh.userData.wristFit={side,baseY,samples:[...fit]};
  lower.add(mesh);return mesh;
 }
 return Object.freeze({attach,selected});
})();
/* V49 torso wearables. Cloth-space anchors reuse current skinned garment positions. */
const OjiTorsoWear=(()=>{
 const kinds=new Set(['gold-chain','shoulder-patch','sling-bag','belly-warmer','back-brace','waist-bag']),tau=2*Math.PI
 const {sin,cos,abs,hypot,max,min,PI}=Math
 const materials=new WeakMap(),extraTop=new Set(['outfit.tech-black','outfit.samue','outfit.security','outfit.taxi','outfit.yukata'])
 const clamp=(x,a,b)=>min(b,max(a,x)),smooth=(a,b,x)=>{let u=clamp((x-a)/(b-a),0,1);return u*u*(3-2*u)}
 function attach(T,m,pieces){
  const o=m.o,a=o.ojiLook?.accessories,ids=[a?.body,a?.waist].map(x=>typeof x==='string'?x.slice(10):'')
  if(o.ojiLook?.skin&&o.ojiLook.skin!=='skin.none'||!ids.some(x=>kinds.has(x)))return
  const cloth=pieces[1],mini=m.mini,ix=cloth.sourceIx,rest=cloth.rest,coords=cloth.coords
  const wide=1+clamp((o.kg-80)*.0028,-.05,.17),over=extraTop.has(o.ojiLook?.outfit)
  const score=new Float32Array(rest.length/3),byY=Array.from({length:16},()=>[]),upper=[],sample=new Map()
  for(let i=0;i<rest.length;i+=3){
   let w=0,z=0
   for(let k=i;k<i+3;k++){const q=cloth.weights[k];w+=q;if(cloth.bones[k]<2)z+=q}
   score[i/3]=w?z/w:0
  }
  const bucket=y=>clamp(Math.floor(y*15),0,15)
  for(let i=0;i<ix.length;i+=3){
   const a=ix[i]*3,b=ix[i+1]*3,c=ix[i+2]*3
   const high=max(rest[a+1],rest[b+1],rest[c+1]),low=min(rest[a+1],rest[b+1],rest[c+1])
   if(high<.11||low>.97)continue
   const w=score[a/3]+score[b/3]+score[c/3]
   if(w>1.19)for(let n=bucket(low),last=bucket(high);n<=last;n++)byY[n].push(a,b,c)
   if(high>.555&&low<.88&&min(rest[a],rest[b],rest[c])<-.128&&max(rest[a],rest[b],rest[c])>-.47)upper.push(a,b,c)
  }
  const yMid=.044
  function solve(tx,ty,dx,dy,dz,roof,key){
   if(sample.has(key))return sample.get(key)
   const faces=roof?upper:byY[bucket(ty)],axis=roof?2:1,limit=roof?.96:1
   let best=null,depth=-Infinity,miss=Infinity,near
   for(let i=0;i<faces.length;i+=3){
    const a=faces[i],b=faces[i+1],c=faces[i+2]
    const ax=roof?rest[a]:rest[a]*dz-rest[a+2]*dx,bx=roof?rest[b]:rest[b]*dz-rest[b+2]*dx,cx=roof?rest[c]:rest[c]*dz-rest[c+2]*dx
    const ay=rest[a+axis],by=rest[b+axis],cy=rest[c+axis]
    if(tx<min(ax,bx,cx)-.028||tx>max(ax,bx,cx)+.028||ty<min(ay,by,cy)-.028||ty>max(ay,by,cy)+.028)continue
    const p=bx-ax,q=by-ay,r=cx-ax,s=cy-ay,den=p*s-q*r
    if(abs(den)<1e-9)continue
    const u=(tx-ax),v=(ty-ay),bw=(u*s-v*r)/den,cw=(p*v-q*u)/den,aw=1-bw-cw
    const rad=(j)=>roof?rest[j+1]:rest[j]*dx+(rest[j+2]-yMid)*dz
    const d=rad(a)*aw+rad(b)*bw+rad(c)*cw
    if(d>limit||(!roof&&d<.025)||(roof&&d<.52))continue
    if(min(aw,bw,cw)>-1e-5){
     if(d>depth){depth=d;best={a,b,c,u:aw,v:bw,w:cw,roof,vector:[dx,dy,dz],restDepth:d}}
    }else{
     for(const [j,x,y] of [[a,ax,ay],[b,bx,by],[c,cx,cy]]){
      const d0=(x-tx)**2+(y-ty)**2-.0002*rad(j)
      if(d0<miss&&(!roof||rad(j)>.54)){miss=d0;near={a:j,b:j,c:j,u:1,v:0,w:0,roof,vector:[dx,dy,dz],restDepth:rad(j),miss:true}}
     }
    }
   }
   if(!best&&near)best=near
   // A blind ray through an open collar falls back to the chest transform.
   // v49 does not show duplicated bands or make a gameplay hit volume for the art.
   if(!best){
    let pt
    if(roof)pt=[tx,.729,ty]
    else pt=[dx*(.247*wide)+tx*dz,ty,yMid+dz*.183*wide-tx*dx]
    best={pt,vector:[dx,dy,dz],roof,miss:true}
   }
   sample.set(key,best);return best
  }
  function round(a,y){
   const s=sin(a),c=cos(a)
   return solve(-yMid*s,y,s,0,c,false,'r '+a.toFixed(4)+' '+y.toFixed(4))
  }
  function top(x,z){
   return solve(x,z,0,1,0,true,'t '+x.toFixed(4)+' '+z.toFixed(4))
  }
  const node=(s,lift,col,a=0,b=0)=>({s,lift,col,a,b})
  function build(id){
   if(!kinds.has(id))return null
   const V=[],I=[],linear=[],display=[],c=new T.Color(),sWest=.24*wide
   function add(p){
    c.setHex(p.col);linear.push(c.r,c.g,c.b);display.push((p.col>>16)/255,((p.col>>8)&255)/255,(p.col&255)/255)
    V.push(p);return V.length-1
   }
   function sheet(nx,ny,fn){
    const base=V.length;for(let y=0;y<=ny;y++)for(let x=0;x<=nx;x++){
     add(fn(x/nx,y/ny,x,y))
     if(x&&y){const d=base+y*(nx+1)+x;I.push(d,d-1,d-nx-1,d-1,d-nx-2,d-nx-1)}
    }
   }
   function ring(nx,levels,outline,shade){
    sheet(nx,levels.length-1,(u,v,j,k)=>{
     const rad=tau*u,lv=levels[k],h=outline(rad,k)
     return node(round(rad,h),lv[0],shade(k,j,rad))
    })
   }
   const rect=(l,r,b,t,depth,col,nx=1,ny=1)=>sheet(nx,ny,(u,v)=>node(round(l+(r-l)*u,b+(t-b)*v),depth,col))
   const makeBand=(low,high,colors,curve) => ring(mini?19:34,colors,
    (a,k)=>low+(high-low)*colors[k][1]+(curve?curve(a,colors[k][1]):0),
    (k,j,a)=>colors[k][2]+(id==='belly-warmer'&&j%3===1?0x090705:abs(sin(a))>.82?0x030304:0))
   if(id==='belly-warmer'){
    makeBand(.174,.353,[[ .032,0,0x78634e],[.047,.09,0xa18363],[.052,.58,0xb99568],[.051,.83,0xc5a176],[.054,.92,0xe2c29b],[.040,1,0xc3a377]])
   }
   if(id==='back-brace'){
    makeBand(.178,.352,[[ .033,0,0x2b383e],[.050,.10,0x4b575d],[.052,.85,0x556269],[.039,1,0x3b494f]],(a,u)=>max(0,-cos(a))*(u-.45)*.072)
    for(const sign of [-1,1])sheet(mini?4:9,1,(u,v)=>node(round((u-.5)*1.84,.205+u*sign*.098+(sign<0?.089:.009)+v*.032),.058,sign<0?0x2c3c4a:0x35465a))
    rect(-.19,.19,.218,.309,.065,0x708094,3,2)
    for(let n=0;n<3;n++)rect(-.125,.120,.236+n*.022,.241+n*.022,.070,0xa1aca9,3)
    for(let n=0;n<2;n++)rect(PI-.27+n*.46,PI-.20+n*.46,.180,.374,.059,0x849096,1,4)
   }
   if(id==='gold-chain'){
    const count=mini?14:24
    const neck=(p,side,lift,col)=>{
     const av=p*tau,py=.697-.163*max(0,cos(av))**.87+.008*max(0,-cos(av))
     return node(round(av+side*.038,py-side*.007),lift,col)
    }
    sheet(count,3,(u,v,j,k)=>neck(u,(v-.5)*2,[.016,.029,.032,.016][k],[0x8e5b28,0xc1863b,0xf2bf66,0xc89248][k]))
    if(!mini)for(let j=0;j<count;j+=2)sheet(1,1,(u,v)=>neck((j+.38+u*.46)/count,(v-.5)*1.45,.034,0xf9d388))
   }
   if(id==='shoulder-patch'){
    // Soft medical patch across the upper sleeve; corners are rounded into the underlying fabric.
    const cover=(u,v)=>{let x=(u-.5)*.133,z=(v-.5)*.137
      x*=1-.15*(abs(v-.5)*2)**5;z*=1-.13*(abs(u-.5)*2)**5
      return top(-.223*wide+x+z*.22,.072+z-x*.21)}
    sheet(mini?4:7,mini?4:6,(u,v)=>node(cover(u,v),.010,abs(u-.5)>.37||abs(v-.5)>.34?0x829674:0xb2c5a0))
    sheet(2,2,(u,v)=>node(cover(.72+u*.25,.07+v*.27),.015,0xdbe4b3))
    sheet(2,1,(u,v)=>node(cover(.20+u*.28,.49+v*.07),.017,0x4a756b))
    sheet(1,2,(u,v)=>node(cover(.304+u*.071,.35+v*.30),.018,0x4a756b))
   }
   function pouch(t,ym,tw,h,power,colors){
    const fn=(u,v,d,col)=>{
     const shell=(1-((u-.5)*2)**2)*(1-((v-.50)*2)**2)
     const widest=.91+.09*sin(v*PI),theta=t+(u-.5)*2*tw*widest
     const y=ym+(v-.5)*h*(.87+.13*sin(PI*u))-(u-.5)*(id==='sling-bag'?.041:.012)
     return node(round(theta,y),d+.044+power*max(0,shell)**.57,col)
    }
    // Front leather shell and two little side gussets close onto the cloth.
    for(const end of [0,1])sheet(1,mini?4:6,(u,v)=>fn(end,v,-.028+.031*u,colors[0]))
    for(const end of [0,1])sheet(mini?4:6,1,(u,v)=>fn(u,end,-.028+.031*v,colors[0]))
    // One continuous color on each curved front chamber avoids stepped triangular
    // colors in the software rasterizer. Shape and thick edge remain independent.
    sheet(mini?6:10,mini?4:6,(u,v)=>fn(u,v,.003,colors[1]))
    for(const [f,g,z,col] of [[.66,.71,.014,colors[0]],[.712,.752,.017,colors[3]]])
     sheet(mini?4:7,1,(u,v)=>fn(.14+u*.70,f+(g-f)*v,z,col))
    sheet(1,2,(u,v)=>fn(.70+u*.048,.55+v*.17,.024,colors[3]))
   }
   if(id==='waist-bag'){
    makeBand(.247,.302,[[ .026,0,0x403942],[.044,.12,0x51464c],[.042,.83,0x65545c],[.028,1,0x3f3841]])
    pouch(.19,.225,.54,.213,.084,[0x805440,0xaf7954,0xbe8e60,0xe2b984])
    rect(.71,.91,.258,.296,.052,0x494148,3)
    rect(.77,.84,.267,.287,.059,0xd6b278,2)
   }
   if(id==='sling-bag'){
    // A closed diagonal from the pouch across the front, over the opposite shoulder,
    // then down the back. There is no false horizontal waist strap.
    const path=[[0,.430],[.41,.345],[.80,.251],[1.32,.226],[1.86,.288],[2.43,.361],[2.94,.432],
     [3.47,.533],[3.99,.623],[4.53,.708],[4.88,.732],[5.20,.708],[5.57,.642],[5.95,.527],[tau,.430]]
    const height=(a)=>{let i=1;while(i<path.length-1&&path[i][0]<a)i++;
     const [l,u]=path[i-1],[r,v]=path[i],t=(a-l)/(r-l);return u+t*(v-u)}
    const colors=[[.021,0,0x806a50],[.037,.13,0xa88a63],[.036,.86,0xb99b72],[.022,1,0x6e5f50]]
    makeBand(0,.049,colors,(a)=>height(a))
    // Front loop closure and adjuster ride the same sewn belt as the bag.
    const buckle=-.59,y=height(buckle+tau)
    rect(buckle-.09,buckle+.09,y+.012,y+.049,.043,0x4b5047,3)
    rect(buckle-.052,buckle+.052,y+.025,y+.037,.048,0xc9aa77,2)
    pouch(.40,.281,.48,.304,.116,[0x344f51,0x678375,0x728d80,0xbda679])
   }
   if(!V.length)return null
   const g=new T.BufferGeometry(),values=new Float32Array(V.length*3),p=new T.BufferAttribute(values,3).setUsage(T.DynamicDrawUsage)
   const pal=new T.Float32BufferAttribute(linear,3);pal.displayRgb=new Float32Array(display)
   g.setAttribute('position',p);g.setAttribute('color',pal);g.setIndex(I)
   if(!materials.has(T))materials.set(T,new T.MeshLambertMaterial({color:0xffffff,vertexColors:true,side:T.DoubleSide,flatShading:true}))
   const mesh=new T.Mesh(g,materials.get(T));mesh.name='oji-torso-wear:'+id;mesh.userData.wardrobeVertexPalette=true;mesh.frustumCulled=false;m.root.add(mesh)
   return {mesh,points:V.length,update(){
    for(let i=0;i<V.length;i++){
     const {s,lift}=V[i],v=s.vector,ni=i*3
     if(s.pt){tmp.set(...s.pt).applyMatrix4(local);for(let j=0;j<3;j++)values[ni+j]=tmp.getComponent(j)+v[j]*lift;continue}
     // Original anchors keep barycentric weights. Offsets are only millimetric independent shell thickness.
     const {a,b,c,u,w}=s,vr=s.v
     let ox=v[0],oy=v[1],oz=v[2]
     if(a!==b){
      const ux=coords[b]-coords[a],uy=coords[b+1]-coords[a+1],uz=coords[b+2]-coords[a+2]
      const vx=coords[c]-coords[a],vy=coords[c+1]-coords[a+1],vz=coords[c+2]-coords[a+2]
      let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx
      const sign=nx*ox+ny*oy+nz*oz<0?-1:1,mag=hypot(nx,ny,nz)
      if(mag>1e-8){
       const fac=sign/mag;nx*=fac;ny*=fac;nz*=fac
       const al=nx*ox+ny*oy+nz*oz
       if(al>.24){ox=.52*ox+.48*nx;oy=.52*oy+.48*ny;oz=.52*oz+.48*nz}
      }
     }
     const y=rest[a+1]*u+rest[b+1]*vr+rest[c+1]*w
     const base=over&&!s.roof?(.038*smooth(.35,.88,oz))+(o.ojiLook.outfit==='outfit.yukata'&&y<.24?.029:0):0
     const dist=lift+base
     values[ni]=coords[a]*u+coords[b]*vr+coords[c]*w+ox*dist
     values[ni+1]=coords[a+1]*u+coords[b+1]*vr+coords[c+1]*w+oy*dist
     values[ni+2]=coords[a+2]*u+coords[b+2]*vr+coords[c+2]*w+oz*dist
    }
    p.needsUpdate=true;if(!mini||!g.attributes.normal)g.computeVertexNormals()
   }}
  }
  const tmp=new T.Vector3(),local=new T.Matrix4(),inv=new T.Matrix4(),models=ids.map(build).filter(Boolean)
  return {update(){inv.copy(m.root.matrixWorld).invert();local.multiplyMatrices(inv,m.chest.matrixWorld);for(const k of models)k.update()},models}
 }
 return Object.freeze({attach})
})();
