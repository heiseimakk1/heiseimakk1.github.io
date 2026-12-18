/* Dynamic lower yukata envelope, with an asymmetric overlap and higher rear slit. */
const OjiWrap=(()=>{
 const tint=(m,base,light=0,amount=1)=>{
  const p=SLOutfit.palette(SLOutfit.tone(m.o));return p?p.map((x,i)=>Math.round(base[i]*(1-amount)+amount*(x+light))):base
 }
 const hex=rgb=>rgb.reduce((n,x)=>n*256+Math.max(0,Math.min(255,Math.round(x))),0)
 function collar(T,m,piece,id='outfit.yukata'){
  const {rest,coords,bones,weights}=piece,hiVis=id==='outfit.security',n=hiVis?(m.mini?16:26):(m.mini?9:17),k=hiVis?(m.mini?13:21):(m.mini?8:14), anchors=[],count=(n+1)*(k+1),p=new Float32Array(count*3),rgb=new Float32Array(count*3),lin=new Float32Array(count*3),ix=[],color=new T.Color();
  for(let j=0;j<=k;j++)for(let i=0;i<=n;i++){
   const u=i/n,v=j/k,z=j*(n+1)+i,vest=id==='outfit.security',base=vest?.44:.455,x=(u-.5)*(base-.16*v*v),top=(id==='outfit.tech-black'?.704:.56)+Math.abs(2*u-1)*.18,low=id==='outfit.yukata'?.175:.026,y=low+(top-low)*v;
   let nearest=[];
   for(let b=0;b<rest.length;b+=3){
    if(rest[b+2]<.05||weights[b]&&[2,3,7,8].includes(bones[b]))continue;
    const d=(rest[b]-x)**2*1.24+(rest[b+1]-y)**2;
    if(nearest.length===4&&d>=nearest[3][0])continue;
    nearest.push([d,b]);nearest.sort((a,b)=>a[0]-b[0]);nearest.length=Math.min(4,nearest.length);
   }
   if(!nearest.length)nearest=[[0,0]];
   const sum=nearest.reduce((s,[d])=>s+1/(.001+d),0);
   anchors.push([x,y,nearest.map(([d,b])=>[b,1/(.001+d)/sum])]);
   const skin=id==='outfit.tech-black'?tint(m,[35,38,42],-9,.91):id==='outfit.samue'?tint(m,[54,75,90],-4,.95):id==='outfit.security'?[42,54,69]:id==='outfit.taxi'?[58,50,62]:tint(m,[142,159,167],4,.98);
   const edge=Math.abs(2*u-1)<.96&&v>.88,
   fold=Math.abs(x-(.122-.23*(1-v)))<.034||Math.abs(x-(-.124+.242*(1-v)))<.030,
   stripe=Math.sin((x+.6)*149+v*.8),shade=(edge?17:0)+(fold&&!['outfit.taxi','outfit.security'].includes(id)?-28:0)+stripe*(id==='outfit.taxi'?2:5),
   rail=Math.min(Math.abs(u-.18)/.096,Math.abs(u-.82)/.096,Math.abs(v-.46)/.059),
   reflect=vest?Math.max(0,Math.min(1,(1.16-rail)*2.6)):0,
   val=skin.map((q,z)=>Math.min(255,Math.max(0,Math.round(q*(1-reflect)+[211,239,38][z]*reflect+(id==='outfit.tech-black'?stripe*.44:shade*(1-reflect*.8))))));
   color.setHex(val[0]*65536+val[1]*256+val[2]);lin.set([color.r,color.g,color.b],z*3);rgb.set(val.map(q=>q/255),z*3);
   if(i&&j){const a=z,b=z-1,c=z-n-1,d=c-1;ix.push(a,b,c,b,d,c)}
  }
  const g=new T.BufferGeometry(),a=new T.BufferAttribute(lin,3),mat=new T.MeshLambertMaterial({color:0xffffff,side:T.DoubleSide,vertexColors:true,flatShading:true}),mesh=new T.Mesh(g,mat);
  a.displayRgb=rgb;mesh.userData.wardrobeVertexPalette=true;mesh.frustumCulled=false;m.root.add(mesh);g.setIndex(ix);
  g.setAttribute('color',a);g.setAttribute('position',new T.BufferAttribute(p,3).setUsage(T.DynamicDrawUsage));
  return {update(){
   for(let i=0;i<anchors.length;i++){
    const [x,y,entries]=anchors[i];let dx=0,dy=0,dz=0;
    for(const [a,w] of entries){dx+=(coords[a]-rest[a])*w;dy+=(coords[a+1]-rest[a+1])*w;dz+=coords[a+2]*w;}
    p.set([x+dx,y+dy,dz+.043*(1-.35*Math.abs(2*(i%(n+1))/n-1))],i*3);
   }
   g.attributes.position.needsUpdate=true;if(!m.mini||!g.attributes.normal)g.computeVertexNormals();
  },dispose(){mat.dispose()}};
 }
 function make(T,m,piece,skin,form,wide,id){
  const monk=id==='outfit.samue',drop=monk?1.062:1.038;
  const {rest,coords,bones,weights}=piece,n=m.mini?20:32,k=m.mini?9:17,R=[],p=new Float32Array((n+1)*(k+1)*3),lin=new Float32Array(p.length),srgb=new Float32Array(p.length),ix=[],col=new T.Color();
  const base=tint(m,monk?[43,57,72]:[152,171,185],-8,.93),obi=monk?[39,43,55]:[52,76,93];
  for(let row=0;row<=k;row++){
   const q=row/k,y=.187-q*drop,L=[];
   for(let i=0;i<rest.length;i+=3)if(Math.abs(rest[i+1]-y)<.079&&!(i%6)){
    let use=true;for(let e=i;e<i+3&&weights[e];e++)if([2,3,7,8].includes(bones[e])&&weights[e]>.24)use=false;
    if(use)L.push(i);
   }
   R.push(L);
   for(let j=0;j<=n;j++){
    const phase=Math.sin(j/n*2*Math.PI),side=Math.cos(j/n*2*Math.PI),seam=j===Math.round(n*.28),drift=Math.sin(row*.32+j*1.7)*.8;
    const edge=row===k?-10:0,stripe=(monk?(j%5===0?4:-2):(j%4===0?8:j%4===1?-2:0))+Math.sin(row*.55+j*.83)*1.4;
    const shade=q<(monk?.11:.17)?obi.map(x=>x+(row===0?13:stripe*.39)):base.map(x=>x+edge+stripe+drift+(seam?-20:0)+(monk?(phase>.64&&side<.2?5:0):0));
    const rgb=shade.map(x=>Math.max(0,Math.min(255,Math.round(x))));
    col.setHex(rgb[0]*65536+rgb[1]*256+rgb[2]);
    const a=(row*(n+1)+j)*3;
    lin.set([col.r,col.g,col.b],a);srgb.set(rgb.map(x=>x/255),a);
    if(row&&j){
     const z=row*(n+1)+j,b=z-1,c=z-n-1,d=c-1;ix.push(z,b,c,b,d,c);
    }
   }
  }
  const g=new T.BufferGeometry(),attr=new T.BufferAttribute(lin,3);attr.displayRgb=srgb;
  const mat=new T.MeshLambertMaterial({color:0xffffff,side:T.DoubleSide,vertexColors:true,flatShading:true});
  const mesh=new T.Mesh(g,mat);mesh.userData.wardrobeVertexPalette=true;mesh.frustumCulled=false;m.root.add(mesh);
  g.setIndex(ix);g.setAttribute('color',attr);g.setAttribute('position',new T.BufferAttribute(p,3).setUsage(T.DynamicDrawUsage));
  for(const {knee,j} of m.parts)
   form(knee,skin,[[-.46,.060,.059,0,-j*.007],[-.375,.073,.065,-.02,-j*.006],[-.29,.082,.076,-.035,-j*.005],[-.225,.088,.081,-.02,0]],m.mini?11:16,.88);
  const rows=new Float32Array((k+1)*5),v=new T.Vector3(),bulk=(m.o.shape===1?.038:m.o.shape===2?.025:0)*wide;
  return {update(){
   // Actual upper wrap is separate; no shirt, zipper or undershirt is sampled into it.
   for(let row=0;row<=k;row++){
    const q=row/k,L=R[row];
    let left=.30,right=-.30,near=-.12,far=.12,y=0;
    for(const z of L){left=Math.min(left,coords[z]);right=Math.max(right,coords[z]);near=Math.max(near,coords[z+2]);far=Math.min(far,coords[z+2]);y+=coords[z+1];}
    y=L.length?y/L.length:.187-q*drop;
    rows.set([Math.max(.177,(right-left)*.53)+.014+.017*q,Math.max(.114,(near-far)*.54)+.014+.024*q,(left+right)*.5,(near+far)*.5,y],row*5);
   }
   function smooth(row,n){
    return .12*rows[Math.max(0,row-2)*5+n]+.22*rows[Math.max(0,row-1)*5+n]+.32*rows[row*5+n]+.22*rows[Math.min(k,row+1)*5+n]+.12*rows[Math.min(k,row+2)*5+n];
   }
   for(let row=0;row<=k;row++){
    const q=row/k,rx=smooth(row,0),rz=smooth(row,1),cx=smooth(row,2),cz=smooth(row,3),y=smooth(row,4);
    for(let j=0;j<=n;j++){
      const a=j/ n*2*Math.PI,c=Math.cos(a),s=Math.sin(a),nearFront=Math.max(0,s),fold=.006*Math.sin(a*7+.7)+.006*q*Math.sin(a*11+q*1.1);
      const seam=j===Math.round(n*.27),swirl=(monk?.028:.008)*q,volume=(monk?.030:0)+swirl,trim=nearFront>.95?Math.max(0,q-.81)*(monk?.18:.24):0,z=(row*(n+1)+j)*3;
      p[z]=cx+Math.sign(c)*Math.abs(c)**.86*(rx+fold+volume);
      p[z+1]=y+trim+.012*q*q*Math.sin(a*5);
      p[z+2]=cz+Math.sign(s)*Math.abs(s)**.86*(rz+fold+volume*.78)+(seam?.014:0);
      if(q<.42){
       const u=q/.42,w=u*u*(3-2*u),fit=.025*nearFront;
       v.set(Math.sign(c)*Math.abs(c)**.82*(.275*wide+bulk+fit*.18),.249-q*.96,Math.sign(s)*Math.abs(s)**.86*(.164*wide+bulk*.88+fit)+.005).applyMatrix4(m.chest.matrix);
       p[z]=p[z]*w+v.x*(1-w);p[z+1]=p[z+1]*w+v.y*(1-w);p[z+2]=p[z+2]*w+v.z*(1-w);
      }
    }
   }
   g.attributes.position.needsUpdate=true;if(!m.mini||!g.attributes.normal)g.computeVertexNormals();
  },dispose(){mat.dispose()}};
 }
 return Object.freeze({make,surface:collar,tint,hex});
})();

/* Rinser's yukata and temple working robe, independent cloth tailored to the same skeleton. */
const OjiRobe=(()=>{
 const tau=Math.PI*2, clamp=x=>Math.max(0,Math.min(1,x)), mix=(x,y,k)=>x+(y-x)*k;
 const active=id=>id==='outfit.yukata'||id==='outfit.samue';
 function mount(T,m,skin,id,form,wide){
  const monk=id==='outfit.samue', bulk=(m.o.shape===1||m.o.shape===2?(m.o.shape===1?.038:.025):0)*wide;
  const ink=OjiWrap.tint(m,monk?[44,59,76]:[161,180,191],0,.90);
  const edge=OjiWrap.tint(m,monk?[90,108,124]:[191,205,205],monk?20:33,.67);
  const inner=ink.map(v=>v*.63), root=m.chest, mats=[];
  function shell(parent,name,rows,course,style,side=T.DoubleSide){
   const P=[],RGB=[],linear=[],ix=[], c=new T.Color;
   for(let r=0;r<rows.length;r++)for(let i=0;i<=course;i++){
    const u=i/course,[x,y,z,C]=style(rows[r],u,i,r);
    P.push(x,y,z);
    const col=C.map(v=>Math.max(0,Math.min(255,Math.round(v))));
    c.setHex(OjiWrap.hex(col));linear.push(c.r,c.g,c.b); RGB.push(...col.map(v=>v/255));
    if(r&&i){
     const j=r*(course+1)+i,a=j-1,b=j-course-1,d=b-1;ix.push(j,a,b,a,d,b);
    }
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(ix);
   const color=new T.Float32BufferAttribute(linear,3);color.displayRgb=Float32Array.from(RGB);g.setAttribute('color',color);g.computeVertexNormals();
   const mat=new T.MeshLambertMaterial({vertexColors:true,color:0xffffff,side,flatShading:false}),mesh=new T.Mesh(g,mat);
   mesh.frustumCulled=false;mesh.name=name;mesh.userData.wardrobeVertexPalette=true;parent.add(mesh);mats.push(mat);return mesh;
  }
  const hem=monk?.065:.154;
  // y, lateral extent, forward/back extent, angular neckline opening from front.
  const hems=[[hem,.266,.152,0],[.251,.275,.163,0],[.407,.286,.161,0],[.535,.288,.157,0],
   [.630,.289,.148,.126],[.714,.302,.133,.302],[.788,.282,.115,.455],
   [.835,.220,.097,.547],[.872,.153,.086,.594],[.904,.119,.082,.62]];
  function point([y,w,d,split],a,puff=0){
   const sn=Math.sin(a),co=Math.cos(a),b=bulk*Math.exp(-((y-.29)**2)/.14);
   const off=.008*Math.sin(a*5+y*.58)+.004*Math.cos(a*11+y*1.9);
   return [Math.sign(sn)*Math.abs(sn)**.82*(w*wide+b+off+puff),
    y+.006*Math.sin(a*3)*clamp((.7-y)*3),
    Math.sign(co)*Math.abs(co)**.86*(d*wide+b*.88+off*.48+puff)+.005];
  }
  shell(root,'robe / real upper shell',hems,m.mini?30:46,(row,u,i,r)=>{
   const [y,,,a]=row,ang=a+(tau-a*2)*u,p=point(row,ang);
   const stripe=monk?.9*Math.sin(i*1.89+y*9):Math.sin(ang*19+y*.28)*6+((i+r)%6===0?4:0);
   return [...p,ink.map(v=>v+stripe+Math.cos(ang+1.18)*8)];
  });
  // Flesh is visible only in the actual V opening. It is not a printed or translucent shirt.
  const neo=[[.495,.125,.131],[.55,.137,.157],[.61,.140,.154],[.70,.136,.146],[.79,.123,.122],[.88,.111,.100],[.933,.108,.098],[.974,.103,.088]];
  const f=new T.Color(skin).getHex(),flesh=[(f>>16)&255,(f>>8)&255,f&255];
  shell(root,'robe / bare neck and top of chest',neo,m.mini?16:22,([y,rx,rz],u)=>{
   const a=tau*u;
   // Behind the neck the flesh ring is tucked inside the collar; only the front V shows.
   const co=Math.cos(a),back=co<0&&y<.91?.80:1;
   return [rx*Math.sin(a)*wide,y,(rz+.065*bulk)*co*back+.003,flesh.map(v=>v+Math.cos(a+.40)*6)];
  });
  // Separate material-backed folded lapels following the curved cloth on either side.
  for(const sign of [-1,1]){
   const rows=[...hems.slice(2)];
   shell(root,'robe / folded collar '+sign,rows,4,(row,u,i,r)=>{
    const [y,,,gap]=row, a=sign*(gap+.036+u*.17);
    let p=point(row,a,.009+.012*Math.sin(Math.PI*u));
    if(y<.58){p[0]+=sign*(.103*(.58-y)/(.58-.407))*(sign<0?-1:1);p[2]+=.008}
    if(r===0)p[1]-=sign*.031;
    return [...p,edge.map(v=>v+(u>.19&&u<.63?11:u>.86?-15:0)+(sign===1?2:-13))];
   });
  }
  const bends=[];
  for(const {arm,lower,j} of m.parts){
   const sleeve=monk?
    [[.103,.078,.096,-j*.060],[.017,.118,.116,-j*.038],[-.092,.142,.142,-j*.011],[-.223,.152,.138,.004],[-.348,.136,.117,j*.006],[-.403,.123,.109,j*.009]]:
    [[.075,.075,.089,-j*.051],[-.012,.098,.099,-j*.012],[-.118,.113,.102,.004],[-.232,.139,.114,j*.019],[-.333,.151,.120,j*.028],[-.402,.137,.106,j*.025]];
   const circum=m.mini?16:22;
   const shape=([y,rx,rz,cx],u,puff=0)=>{
    const a=tau*u,x=Math.cos(a),z=Math.sin(a);
    return [cx+Math.sign(x)*Math.abs(x)**.76*(rx*wide+puff),y+.008*Math.sin(a*3),Math.sign(z)*Math.abs(z)**.76*(rz*wide+puff)+.014];
   };
   const tube=shell(arm,'robe / sleeve '+j,sleeve,circum,(row,u,i)=>[...shape(row,u),ink.map(v=>v+Math.cos(tau*u+.44)*8+(!monk&&i%3===0?7:0))]);
   const end=sleeve.at(-1),cuff=[end,[end[0]-.016,end[1]-.010,end[2]-.009,end[3]],[end[0]+.012,end[1]*.84,end[2]*.82,end[3]]];
   const turned=shell(arm,'robe / turned cuff '+j,cuff,circum,(row,u,i,r)=>[...shape(row,u,.001), (r===2?inner:edge).map(v=>v+(r===0?-13:0))]);
   for(const mesh of [tube,turned])bends.push({arm,lower,mesh,rest:mesh.geometry.attributes.position.array.slice()});
   if(monk){
    const body=[ [.026,.096,.104,0],[-.036,.122,.107,0],[-.138,.117,.100,j*.010],[-.229,.103,.092,j*.008],[-.247,.093,.080,j*.008] ];
    shell(lower,'robe / temple sleeve outer turn '+j,body,circum,(row,u,i,r)=>[...shape(row,u), (r===4?edge:ink).map(v=>v+Math.cos(tau*u+.41)*5-(r===4?18:0))]);
   }
   const f=(y,r,rz,z=0)=>[y,r*wide*.93,rz*wide*.93,z,0];
   // v99: no hand-built forearm tube; the real bare-arm body (asset 1) shows below the sleeve and bends at the elbow.
  }
  if(monk){
   // A real indigo shoulder mantle, under the right arm and descending to the opposite hip.
   const rows=hems.slice(0,-1);
   shell(root,'robe / asymmetrical shoulder mantle',rows,m.mini?8:12,(row,u,i,r)=>{
    const y=row[0],f=clamp((y-.07)/.82),a=mix(.34,-.44,f),ac=mix(1.74,-.87,f);
    const v=mix(ac,a,u),p=point(row,v,.032+.008*Math.sin(u*Math.PI));
    p[2]+=.006;const grid=(u>.82?9:0)+(r%3===0?3:0);
    return [...p,[85+grid,79+grid,78+grid].map((x,k)=>Math.round(x*.73+ink[k]*.27))];
   });
   // The detached beads are intentionally avoided; only stitched sleeve and folded mantle surfaces.
  }
  // The sleeve tubes ride the upper arm; near the elbow they ease toward the
  // forearm so a bent elbow closes the opening instead of leaving a cut tube.
  // The yukata's wide sleeve is loose cloth: with a sharply bent elbow it keeps
  // hanging from the upper arm (blending into the forearm would fold it into
  // floating rings), and on a raised arm it slides toward the shoulder and
  // closes around the forearm instead of opening like a bell.
  const v=new T.Vector3(),w=new T.Vector3(),fore=new T.Matrix4();
  return {update(){
   for(const {arm,lower,mesh,rest} of bends){
    lower.updateMatrix();fore.copy(lower.matrix);
    let bend=1,lift=0;
    if(!monk){
     const q=lower.quaternion,ang=2*Math.acos(Math.min(1,Math.abs(q.w)));bend=clamp((2-ang)/.7);
     const E=arm.matrixWorld.elements,len=Math.hypot(E[4],E[5],E[6])||1;lift=clamp((-E[5]/len-.15)/.6);
    }
    const a=mesh.geometry.attributes.position;
    for(let i=0;i<rest.length;i+=3){
     let x=rest[i],y=rest[i+1],z=rest[i+2];
     if(lift){const g=lift*clamp((-y-.08)/.32),s=1-.45*g;x*=s;z=.014+(z-.014)*s;y+=.07*g}
     const t=Math.max(0,Math.min(1,(-rest[i+1]-.27)/.16)),e=.75*t*t*(3-2*t)*bend;
     if(!e&&!lift)continue
     v.set(x,y,z);if(e){w.set(x,y+.402,z).applyMatrix4(fore);v.lerp(w,e)}a.setXYZ(i/3,v.x,v.y,v.z)
    }
    a.needsUpdate=true;if(!m.mini||!mesh.geometry.attributes.normal)mesh.geometry.computeVertexNormals()
   }
  },dispose(){for(const mat of mats)mat.dispose()}};
 }
 return Object.freeze({active,mount});
})();

/* Day-drink keeps the player's original hands, shoes and trouser material.
   Rounded vest panels and continuous skin share the actual chest/elbow transforms. */
const OjiDayDrink=(()=>{
 function attach(T,m,skin,wide,form){
  const parent=m.chest,bulk=m.o.shape===1?.043:m.o.shape===2?.024:0,wide0=Math.min(1.19,wide);
  const wh=OjiWrap.tint(m,[224,220,206],0,.79),bound=wh.map(v=>v+9);
  const mat=new T.MeshLambertMaterial({color:0xffffff,side:T.DoubleSide,vertexColors:true,flatShading:false})
  const c=new T.Color(),n=m.mini?15:23;
  const rows=[
   [.037,.251,.151,Math.PI/2],[.083,.269,.178,Math.PI/2],[.189,.273,.173,Math.PI/2],
   [.333,.271,.155,Math.PI/2],[.438,.266,.149,Math.PI/2],[.516,.250,.142,1.18],
   [.600,.244,.142,1.02],[.676,.225,.128,1.0],[.748,.209,.113,1.07],
   [.794,.184,.100,1.15],[.827,.152,.078,1.25]
  ];
  function surface([y,wx,d,limit],a,depth=.0){
   const X=Math.sin(a),F=Math.cos(a),bell=bulk*Math.exp(-((y-.27)**2)/.12),ripple=.007*Math.sin(a*7-y*3.8)+.005*Math.sin(a*13+y*3);
   return [Math.sign(X)*Math.abs(X)**.80*(wx*wide0+bell+ripple+depth),
    y+.011*Math.sin(a*4)*Math.pow(Math.max(0,1-y/.827),2),
    Math.sign(F)*Math.abs(F)**.84*(d*wide0+bell*.79+ripple*.60+depth)+.013];
  }
  function make(name,rs,w,style){
   const v=[],colors=[],rgb=[],ix=[];
   for(let r=0;r<rs.length;r++)for(let j=0;j<=w;j++){
    const [x,y,z,col]=style(rs[r],j/w,j,r);v.push(x,y,z);
    const code=OjiWrap.hex(col);c.setHex(code);colors.push(c.r,c.g,c.b);
    rgb.push((code>>16)/255,(code>>8&255)/255,(code&255)/255);
    if(r&&j){const a=r*(w+1)+j,b=a-w-1;ix.push(a,a-1,b,a-1,b-1,b)}
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(ix);
   const color=new T.Float32BufferAttribute(colors,3);color.displayRgb=Float32Array.from(rgb);g.setAttribute('color',color);g.computeVertexNormals();
   const mesh=new T.Mesh(g,mat);mesh.name=name;mesh.frustumCulled=false;mesh.userData.wardrobeVertexPalette=true;parent.add(mesh);return mesh;
  }
  for(const side of [0,Math.PI]){
   make("vest / cotton panel",rows,n,(row,u,i,r)=>{
    // Lower front/back panels meet along their true side seam; the upper rings
    // narrow into a graded armhole instead of cutting across the moving arm.
    const a=side+(2*u-1)*row[3];const p=surface(row,a);
    if(r>=7)p[1]-=(1-Math.abs(2*u-1)**2)*(r-6)*.014*(side?0.51:1);
    const knit=(i%3===1?5:-2)+Math.cos(a+.9)*9+.78*Math.sin(r+i);
    return [...p,wh.map(v=>v+knit)];
   });
   for(const sign of [-1,1])make("vest / bound armhole",rows.slice(4),3,(r,u)=>{
    const a=side+sign*(r[3]-.073*u);
    return [...surface(r,a,.004+Math.sin(u*Math.PI)*.006),bound.map(v=>v-(u<.20?7:0))];
   });
  }
  for(const j of [-1,1]){
   make('vest / shoulder strap',[[.791,.130,.084],[.824,.141,.052],[.839,.146,0],[.815,.143,-.045],[.787,.135,-.073]],5,([y,x,z],u)=>{
    return [j*(x+(u-.40)*.076)*wide0,y-.012*u,z+ .01,bound.map(v=>v+(u>.2&&u<.81?3:-6))];
   });
  }
  // The skin under the straps and between the armholes is matching dermis,
  // never the old shirt atlas. It shrinks below the vest envelope; its chest rows
  // follow the vest's width and stay well inside it, so the knit ripple never lets
  // it poke through as a ragged patch under the neckline.
  form(parent,skin,[[.474,.124,.100,.011],[.538,.176*wide0,.125*wide0,.006],[.68,.185*wide0,.110*wide0,.013],[.778,.151*wide0,.088*wide0,.009],
    [.833,.117,.084,.005],[.905,.110,.094,.005],[.974,.105,.086,.009]],m.mini?13:19,.91);
  const skins=[];
  for(const {j,arm,lower} of m.parts){
   const fit=(y,x,z,cz=0,cx=0)=>[y,x*wide0,z*wide0,cz,cx*j];
   const fore=(.293*wide0-.293);
   const profile=[
    fit(-.680,.033,.035,0,fore),fit(-.635,.039,.040,.001,fore),fit(-.587,.043,.043,-.003,fore*.84),
    fit(-.525,.051,.048,-.007,fore*.65),fit(-.468,.055,.050,-.009,fore*.40),
    fit(-.411,.055,.057,-.010,fore*.24),fit(-.362,.063,.063,-.006,-.003),
    fit(-.290,.071,.070,-.002,-.005),fit(-.204,.078,.075,.003,-.010),fit(-.124,.091,.083,.006,-.023),
    fit(-.032,.093,.087,.003,-.038),fit(.046,.079,.077,-.004,-.054),fit(.101,.054,.064,-.008,-.073),
    fit(.137,.032,.040,-.008,-.098),fit(.152,.014,.021,-.008,-.113)
   ];
   const mesh=form(parent,skin,profile,m.mini?13:20,1);
   mesh.name='skin / continuous bicep and elbow '+j;mesh.frustumCulled=false;
   const attr=mesh.geometry.attributes.position,rest=attr.array.slice();
   skins.push({arm,lower,mesh,rest,fore:new T.Matrix4()});
  }
  const v=new T.Vector3(),w=new T.Vector3();
  return {update(){
   for(const {arm,lower,mesh,rest,fore} of skins){
    arm.updateMatrix();lower.updateMatrix();fore.multiplyMatrices(arm.matrix,lower.matrix);
    const a=mesh.geometry.attributes.position;
    for(let i=0;i<rest.length;i+=3){
     const x=rest[i],y=rest[i+1],z=rest[i+2],t=Math.min(1,Math.max(0,(-y-.310)/.226)),e=t*t*(3-2*t);
     v.set(x,y,z).applyMatrix4(arm.matrix);
     if(e){w.set(x,y+.402,z).applyMatrix4(fore);v.lerp(w,e)}
     a.setXYZ(i/3,v.x,v.y,v.z)
    }
    a.needsUpdate=true;if(!m.mini||!mesh.geometry.attributes.normal)mesh.geometry.computeVertexNormals()
   }
  },dispose(){mat.dispose()}};
 }
 return Object.freeze({attach});
})();

/* Fit-level details; source cloth retains shape keys and native skinning. */
const OjiFit=(()=>{
 const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
 const bell=(y,center,r)=>Math.exp(-((y-center)**2)/(r*r));
 function deform(rest,q,id,style,n,wide){
  if(n!==2+style)return;
  const y=rest[q+1],x=rest[q],z=rest[q+2];
  if(id==='outfit.bubble'&&y>.39&&Math.abs(x)>.155){
   const a=bell(y,.652,.123)*clamp((Math.abs(x)-.155)/.09);
   rest[q]+=Math.sign(x)*.042*a;rest[q+1]+=.038*a;rest[q+2]*=1+.09*a;
  }
  if(id==='outfit.gym-teacher'){
   if(y<-.08){
    const j=Math.sign(x),cx=j*.151*wide,fall=bell(y,-.46,.37)
    rest[q]=cx+(x-cx)*(1+.18*fall);rest[q+2]*=1+.12*fall
   }else if(y>.23&&Math.abs(x)>.16){
    const ease=bell(y,.57,.23);rest[q]+=Math.sign(x)*.024*ease;rest[q+2]*=1+.04*ease
   }
  }
  if(id==='outfit.foreman'&&y<-.05){
   const j=Math.sign(x),cx=j*.151*wide,fold=bell(y,-.43,.26),hem=bell(y,-.80,.12);
   rest[q]=cx+(x-cx)*(1+.33*fold-.18*hem);rest[q+2]*=1+.26*fold-.14*hem;
  }
  if((id==='outfit.tech-black'||id==='outfit.leather')&&y<-.27){
   const k=.155*Math.min(1,(-y-.25)*1.5),cx=Math.sign(x)*.149*wide;
   rest[q]=cx+(x-cx)*(1-k);rest[q+2]*=1-k*.68;
  }
 }
 function saunaTowel(T,m,piece,wide){
  // A single sewn ribbon bridges both front tails behind the neck.
  const {rest,bones,weights}=piece,front=(x,y)=>{
   const candidate=[]
   for(let i=0;i<rest.length;i+=3){
    if(rest[i+2]<.042||weights[i]&&[2,3,7,8].includes(bones[i]))continue
    const d=(x-rest[i])**2*1.5+(y-rest[i+1])**2
    if(candidate.length===4&&d>candidate[3][0])continue
    candidate.push([d,rest[i+2]]);candidate.sort((a,b)=>a[0]-b[0]);candidate.length=Math.min(4,candidate.length)
   }
   return candidate.length?candidate.reduce((s,q)=>s+q[1]/(.003+q[0]),0)/candidate.reduce((s,q)=>s+1/(.003+q[0]),0):.17*wide
  }
  const v=(x,y,z)=>new T.Vector3(x*wide,y,z)
  const p=(x,y,lift)=>v(x,y,front(x*wide,y)+lift)
  const curve=new T.CatmullRomCurve3([p(-.125,.328,.024),p(-.137,.463,.024),p(-.146,.644,.028),
   v(-.147,.788,.101),v(-.107,.827,-.060),v(0,.832,-.129),v(.107,.818,-.064),v(.145,.784,.106),
   p(.133,.635,.029),p(.150,.437,.030),p(.167,.238,.034)]);
  const N=m.mini?22:37,K=m.mini?5:8,geo=new T.BufferGeometry(),verts=[],raw=[],rgb=[],ix=[],col=new T.Color();
  for(let i=0;i<=N;i++){
   const t=i/N,pos=curve.getPoint(t),tang=curve.getTangent(t).normalize(),outside=new T.Vector3(pos.x*.45,pos.y>.755?.75:.03,pos.z).normalize();
   const side=tang.clone().cross(outside).normalize(),normal=side.clone().cross(tang).normalize(),width=(.093+.009*Math.sin(t*6.9)+.016*(1-Math.sin(t*Math.PI)))*wide;
   for(let j=0;j<=K;j++){
    const u=j/K,round=.011*Math.sin(u*Math.PI)+.0045*Math.sin(u*13+i*.56)*Math.sin(u*Math.PI);
    const q=pos.clone().addScaledVector(side,width*(u-.5)).addScaledVector(normal,round);
    verts.push(q.x,q.y,q.z);
    const sel=i===0||i===N-1?[121,158,159]:i===1||i===N-2?[171,197,191]:[217,224,211];
    const shade=7*Math.sin(u*10+i*.18)-((j===0||j===K)?13:0);
    const bytes=sel.map(c=>Math.max(0,Math.min(255,Math.round(c+shade))));
    col.setHex(OjiWrap.hex(bytes));raw.push(col.r,col.g,col.b);rgb.push(...bytes.map(c=>c/255));
    if(i&&j){const a=i*(K+1)+j;ix.push(a,a-1,a-K-1,a-1,a-K-2,a-K-1)}
   }
  }
  const colors=new T.Float32BufferAttribute(raw,3);colors.displayRgb=Float32Array.from(rgb);
  geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setAttribute('color',colors);geo.setIndex(ix);geo.computeVertexNormals();
  const mat=new T.MeshLambertMaterial({color:0xffffff,vertexColors:true,side:T.DoubleSide}),mesh=new T.Mesh(geo,mat);
  mesh.userData.wardrobeVertexPalette=true;m.chest.add(mesh);
  return {dispose(){geo.dispose();mat.dispose()}};
 }
 function dress(T,m,id,wide,form,piece){
  const over=['outfit.tech-black','outfit.security','outfit.taxi'].includes(id)?OjiWrap.surface(T,m,piece,id):null;
  if(over)m.wardrobeFit=over;
  if(id==='outfit.station-office')for(const {arm,j} of m.parts){
   const r=.084*wide;form(arm,0xb5c9d5,[[-.219,r*.89,r*.83,.008,-j*.021],[-.203,r*1.08,r*.97,.006,-j*.022],[-.178,r*1.08,r*1.04,.007,-j*.022],[-.168,r*.96,r*.94,.006,-j*.021]],m.mini?10:17,.90);
  }
  if(id==='outfit.tech-black'){
   form(m.chest,OjiWrap.hex(OjiWrap.tint(m,[32,35,38],-10,.91)),[[.744,.120*wide,.096,.007,0],[.790,.122*wide,.103,.006,0],[.854,.115*wide,.096,.005,0],[.912,.112*wide,.092,.004,0]],m.mini?11:19,.87);
   form(m.chest,OjiWrap.hex(OjiWrap.tint(m,[41,46,50],-6,.91)),[[.893,.115*wide,.095,.004,0],[.904,.114*wide,.094,.004,0],[.915,.111*wide,.091,.004,0]],m.mini?11:19,.87);
  }
  if(id==='outfit.sauna')m.wardrobeFit=saunaTowel(T,m,piece,wide);
  if(id==='outfit.hiking'){
   const slim=m.mini?10:18,w=wide;
   form(m.chest,0x38493f,[[.205,.10*w,.049,-.228,0],[.240,.163*w,.091,-.253,0],[.365,.174*w,.127,-.269,0],[.578,.176*w,.119,-.264,0],[.667,.140*w,.093,-.252,0],[.704,.092*w,.060,-.220,0]],slim,.72);
   form(m.chest,0x52665a,[[.497,.125*w,.020,-.371,0],[.519,.149*w,.029,-.374,0],[.615,.149*w,.025,-.360,0],[.650,.115*w,.016,-.343,0]],slim,.62);
   const hood=new T.Mesh(new T.TorusGeometry(.155,.041,m.mini?5:8,m.mini?14:23,Math.PI*1.48),new T.MeshLambertMaterial({color:0x8e472e,side:T.DoubleSide}));
   hood.position.set(0,.790,-.083);hood.rotation.set(1.26,0,-.74);hood.scale.set(1.13,.77,.75);m.chest.add(hood);
   m.wardrobeFit={dispose(){hood.material.dispose()}};
  }
  if(id==='outfit.bubble'&&!OjiWristwear.selected(m.o))for(const {lower,j} of m.parts)if(j===-1){
   form(lower,0xb69b69,[[-.334,.056*wide,.060,.001,0],[-.346,.058*wide,.062,.002,0],[-.372,.054*wide,.060,.001,0]],m.mini?11:18,.89);
   const lens=new T.Mesh(new T.CylinderGeometry(.041,.042,.012,m.mini?10:17),new T.MeshLambertMaterial({color:0xd6c289,side:T.DoubleSide}));
   lens.rotation.x=Math.PI*.5;lens.position.set(0,-.355,.060);lower.add(lens);
   m.wardrobeFit={dispose(){lens.material.dispose()}};
  }
  if(id==='outfit.fishing'||id==='outfit.market')for(const {knee,j} of m.parts){
   const col=id==='outfit.fishing'?0x525747:0x354036;
   form(knee,col,[[-.448,.086*wide,.096,.004,-j*.005],[-.361,.091*wide,.100,.003,-j*.008],[-.277,.108*wide,.109,-.016,-j*.006],[-.235,.109*wide,.108,-.014,-j*.006],[-.212,.107*wide,.108,-.014,-j*.006]],m.mini?11:19,.91);
   form(knee,0x737261,[[-.241,.109*wide,.111,-.014,-j*.006],[-.226,.111*wide,.112,-.014,-j*.006],[-.216,.109*wide,.109,-.014,-j*.006]],m.mini?11:19,.91);
  }
 }
 function gloves(T,m,skin,rest,g){
  const a=new T.Color(skin),b=new T.Color('#e2dfd3'),mix=a.clone(),n=rest.length,rgb=new Float32Array(n),lin=new Float32Array(n);
  for(let i=0;i<n;i+=3){
   const k=Math.abs(rest[i])>.15?clamp((-.150-rest[i+1])/.050):0;
   mix.copy(a).lerp(b,k);
   lin.set([mix.r,mix.g,mix.b],i);
   const c=mix.getHex();rgb.set([(c>>16&255)/255,(c>>8&255)/255,(c&255)/255],i);
  }
  const attr=new T.BufferAttribute(lin,3);attr.displayRgb=rgb;g.setAttribute('color',attr);
  const material=new T.MeshPhongMaterial({color:0xffffff,specular:0x191814,shininess:10,vertexColors:true});
  m.wardrobeGloves=material;return material;
 }
 return Object.freeze({deform,dress,gloves});
})();
