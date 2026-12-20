 
globalThis.ClashCinematic = (() => {
 const sat=x=>Math.max(0,Math.min(1,x)), colors=[0xff3c13,0xff8a25,0xffd078], rng=n=>{let f=Math.sin(n*12.9898+92.17)*43758.5453;return f-Math.floor(f)};
 let fx,impactId,shot,pulses=[],lastPress=-100,contact,prevKey,peak;
 const cap=210, count=cap*9;
 function setup(T,world){
  const pts=new Float32Array(count*3),alphas=new Float32Array(count),white=new Float32Array(count),ids=new Float32Array(count),idx=[];
  for(let j=0;j<cap;j++)for(let i=0;i<2;i++)for(let k=0;k<2;k++){const a=j*9+i*3+k;idx.push(a,a+1,a+3,a+1,a+4,a+3)}
  const g=new T.BufferGeometry();
  for(const [key,value,size] of [['position',pts,3],['auraA',alphas,1],['auraW',white,1],['auraSlot',ids,1],['normal',new Float32Array(count*3),3]]){
   g.setAttribute(key,new T.BufferAttribute(value,size).setUsage(T.DynamicDrawUsage));
  }
  g.setIndex(idx);
  const mat=new T.ShaderMaterial({depthTest:true,depthWrite:false,transparent:true,side:T.DoubleSide,
   uniforms:{c1:{value:new T.Color(colors[0])},c2:{value:new T.Color(colors[1])},c3:{value:new T.Color(colors[2])}},
   vertexShader:`attribute float auraA; attribute float auraW; attribute float auraSlot; varying float al,w,k; void main(){al=auraA;w=auraW;k=auraSlot;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
   fragmentShader:`uniform vec3 c1,c2,c3;varying float al,w,k;void main(){if(al<0.008)discard;gl_FragColor=vec4(mix(k<.5?c1:k<1.5?c2:c3,vec3(1.),w),al);
#include <colorspace_fragment>
}`});
  mat.color=new T.Color(0xffffff); mat.flatShading=true;
  const mesh=new T.Mesh(g,mat);mesh.frustumCulled=false;mesh.visible=false;
  mesh.userData.abilityAura=true;mesh.userData.abilityGroupRgb=colors;world.add(mesh);
  fx={mesh,pts,alphas,white,ids,g,bone:new T.Vector3(),eye:new T.Vector3(),n:new T.Vector3()};
 }
 function anchor(pawns,k){
  
  const r=.13, y=[];
  for(let j=0;j<2;j++){
   const pawn=pawns[j],target=j?-1:1;
   const part=pawn?.parts?.find(s=>s.j===-target);
   if(!part)return;
   y.push(part.arm.getWorldPosition(fx.bone).y+.15);
  }
  const shift=k.pos*.12;
  return {x:k.midX+k.x*shift,z:k.midZ+k.z*shift,y:Math.max(1.32,Math.min(1.57,(y[0]+y[1])*.5-r-.05))};
 }
 function bake(T,world,camera,pawns,k,f,time,calm){
  if(!k&&!f){if(fx)fx.mesh.visible=false;return}
  if(!fx)setup(T,world);
  if(k&&prevKey!==k){contact=null;peak=null;pulses=[];lastPress=-100;prevKey=k}
  if(k){
   contact=anchor(pawns,k)||{x:k.midX,z:k.midZ,y:1.56};
   const age=k.age;
   if(age>=.38&&lastPress!==k.pressAt){lastPress=k.pressAt;if(lastPress>=0)pulses.push({at:time,side:k.pressSide,seed:pulses.length+age*73,loc:{...contact},power:.76+Math.abs(k.pos)*.35})}
   if(k.pending&&!peak){peak={at:time,loc:{...contact}}}
  }
  if(f&&!k&&impactId!==f){
   impactId=f;
   const warm=contact??{x:f.x,z:f.z,y:1.57};
   shot={at:time,loc:{...warm},sideX:f.dx,sideZ:f.dz};
  }
  pulses=pulses.filter(q=>time-q.at<.49);
  const cam=fx.eye.copy(camera.position), instances=[];
  function particles(b,n,fin,dx,dz){
   const t=time-b.at; if(t<0)return;
   for(let i=0;i<n;i++){
    const s=rng(i*8.25+b.seed),g=rng(i*9.81+1+b.seed),q=rng(i*5.43+2+b.seed),r=rng(i*4.64+3+b.seed);
    const age=t-g*(fin?.026:.020),life=(fin?.24:.12)+q*(fin?.60:.28);
    if(age<0||age>life)continue;
    const a=s*Math.PI*2,velocity=(fin?4.25:.85)+g*(fin?15.4:3.05);
    const tox=cam.x-b.loc.x,toz=cam.z-b.loc.z,gap=Math.hypot(tox,toz)||1;
    const x=Math.cos(a)*velocity*(fin?.83:1.28)+(fin?dx*(5.9+r*5):dx*.34)+tox/gap*(fin?1.9:.55);
    const z=Math.sin(a)*velocity*(fin?.83:1.28)+(fin?dz*(5.9+r*5):dz*.34)+toz/gap*(fin?1.9:.55);
    const upward=(q-.24)*(fin?7.3:4.2);
    const drag=1.75+r*2.2,travel=(1-Math.exp(-drag*age))/drag;
    const ht=b.loc.y+upward*travel-3.42*age*age;
    if(ht<.064)continue;
    const trail=Math.min(age,(fin?.069:.036)+r*.071)*Math.exp(-age*.75);
    const past=(1-Math.exp(-drag*Math.max(0,age-trail)))/drag;
    const width=(.019+r*(fin?.052:.030))*(1-.73*age/life);
    const intensity=(.73+.26*r)*(1-age/life)**.69*(b.power??1);
    const front=(fin?.23:.13)+g*.18;const A=[b.loc.x+x*past+tox/gap*front,b.loc.y+upward*past-3.42*(age-trail)**2,b.loc.z+z*past+toz/gap*front],B=[b.loc.x+x*travel+tox/gap*front,ht,b.loc.z+z*travel+toz/gap*front];
    instances.push({A,B,w:width,intensity,r,group:i%9<5?0:i%9<7?1:2,d:(B[0]-cam.x)**2+(B[1]-cam.y)**2+(B[2]-cam.z)**2});
   }
  }
  if(!calm){
   for(const p of pulses)particles(p,38,false,k?.x??0,k?.z??0);
   if(f&&shot&&time-shot.at<.88)particles({...shot,at:f.t,seed:63},155,true,f.dx,f.dz);
  }
  if(f&&shot&&!calm){
   const age=time-f.t;
   if(age>=.01&&age<.29){
    const q=1-Math.exp(-age*11),fade=Math.exp(-age*11.0);
    const {x,z,y}=shot.loc,dx=f.dx,dz=f.dz,tx=cam.x-x,tz=cam.z-z,mag=Math.hypot(tx,tz)||1;
    for(let i=0;i<7;i++){
     const seed=rng(i*3.91+.1),spread=(i-3)*(.12+.14*q),up=(i-2)*(.08+.26*q),jd=.22+rng(i*17.2)*.25;
     const tip=(.38+seed*2.6)*q;
     const front=.31+jd;
     const A=[x+dx*(.08+q*.26)-dz*spread*.16+tx/mag*front,y+up*.19,z+dz*(.08+q*.26)+dx*spread*.16+tz/mag*front],
           B=[x+dx*tip-dz*spread+tx/mag*front,y+up+.10+seed*.57*q,z+dz*tip+dx*spread+tz/mag*front];
     instances.push({A,B,w:(.085+seed*.14)*(1-.60*q),intensity:fade*(.88+seed*.12),r:seed,group:i%3===0?2:1,d:(B[0]-cam.x)**2+(B[1]-cam.y)**2+(B[2]-cam.z)**2,plume:true});
    }
   }
  }
  if(instances.length>cap){
    const primary=instances.filter(m=>m.plume);
    const ordinary=instances.filter(m=>!m.plume).sort((a,b)=>b.intensity-a.intensity).slice(0,cap-primary.length);
    instances.length=0;instances.push(...ordinary,...primary);
  }
  instances.sort((a,b)=>b.d-a.d);
  const len=Math.min(cap,instances.length);
  for(let j=0;j<len;j++){
   const {A,B,w,intensity,r,group,plume}=instances[j];
   const {pts,alphas,white,ids,n}=fx;const dx=B[0]-A[0],dy=B[1]-A[1],dz=B[2]-A[2];
   n.set(dy*(cam.z-B[2])-dz*(cam.y-B[1]),dz*(cam.x-B[0])-dx*(cam.z-B[2]),dx*(cam.y-B[1])-dy*(cam.x-B[0])).normalize();
   for(let row=0;row<3;row++)for(let i=0;i<3;i++){
    const d=row*.5,k=j*9+row*3+i,ac=(i-1)*w*(row===0?.14:row===1?.8:.32);
    pts[k*3]=A[0]+dx*d+n.x*ac;pts[k*3+1]=A[1]+dy*d+n.y*ac;pts[k*3+2]=A[2]+dz*d+n.z*ac;
    alphas[k]=intensity*(i===1?1:plume?.11:.20)*(row===0?(plume?.42:.035):row===1?.82:plume?.28:1);
    white[k]=i===1?(plume?(row===1?.92:.45):row===2?(group===2?.79:.27):.09*r):0;ids[k]=group;
   }
  }
  fx.g.setDrawRange(0,len*24);for(const a of Object.values(fx.g.attributes))a.needsUpdate=true;
  fx.mesh.visible=len>0;
 }
 function floor(c,pos,k,f,time){
  if(!f||!shot)return;
  const t=time-shot.at;if(t<0||t>.85)return;
  const loc=shot.loc;const q=1-Math.exp(-t*4.6);
  c.save();
  const a=pos(loc.x,loc.z,.008), b=pos(loc.x+.4,loc.z,.008);const scale=Math.hypot(b[0]-a[0],b[1]-a[1])/.4;
  const glow=c.createRadialGradient(...a,2,...a,1.7*scale);
  glow.addColorStop(0,`rgba(255,136,60,${.44*(1-t/.85)**2})`);glow.addColorStop(1,'rgba(255,129,35,0)');
  c.fillStyle=glow;c.fillRect(a[0]-scale*2,a[1]-scale*2,scale*4,scale*4);
  for(let i=0;i<19;i++){
   const q0=(i*2.399),r=rng(i*3.4)*.65+.24,s=r*Math.min(1.24,q+.13);
   const [x,y]=pos(loc.x+Math.cos(q0)*s+q*.20,loc.z+Math.sin(q0)*s,.044+q*(.08+.3*rng(i*9.2)));
   const m=scale*(.13+q*.48)*(.65+rng(i)*.73),gr=c.createRadialGradient(x,y,1,x,y,m);
   gr.addColorStop(0,`rgba(77,67,57,${.25*Math.sin(Math.PI*sat(t/.85))})`);gr.addColorStop(1,'rgba(53,51,52,0)');
   c.fillStyle=gr;c.fillRect(x-m,y-m,m*2,m*2);
  }
  if(t<.52){
   const alpha=(1-t/.52)**1.5,radius=.18+4.15*q;
   c.beginPath();
   for(let i=0;i<=65;i++){
    const a=i/65*Math.PI*2,noise=1+.06*Math.sin(i*1.42)+.04*Math.sin(i*.81),r=radius*noise;
    const [x,y]=pos(loc.x+shot.sideX*q*.60+r*Math.cos(a),loc.z+shot.sideZ*q*.60+r*Math.sin(a),.021);
    if(i)c.lineTo(x,y);else c.moveTo(x,y);
   }
   c.globalCompositeOperation='screen';
   c.strokeStyle=`rgba(241,119,39,${.35*alpha})`; c.lineWidth=8;c.stroke();
   c.strokeStyle=`rgba(255,222,145,${.61*alpha})`;c.lineWidth=1.3;c.stroke();
  }
  c.restore();
 }
 function lens(c,pos,k,f,time,calm){
  if(calm)return;
  let loc,fade,size,hot,press,et=(f?time-f.t:-1);
  if(f&&shot&&et>=0&&et<.35){
   loc=shot.loc;fade=Math.exp(-et*9);hot=Math.exp(-et*18);size=1.32+8.6*Math.min(et,.13);
  }else if(k&&contact&&k.age>=.38){
   loc=contact;press=pulses.at(-1);const age=press?time-press.at:1;
   fade=.10+.17*Math.abs(k.pos)+.65*Math.exp(-age*26);hot=.07+.77*Math.exp(-age*25);size=.17+.13*Math.abs(k.pos)+.35*Math.exp(-age*15);
  }else return;
  const [x,y]=pos(loc.x,loc.z,loc.y),dx=pos(loc.x+.75,loc.z,loc.y),dz=pos(loc.x,loc.z+.75,loc.y);
  const r=Math.max(10,size*Math.max(Math.abs(x-dx[0]),Math.abs(x-dz[0]))/.75);
  c.save();
  if(f&&et<.26){
   const v=c.createRadialGradient(x,y,r*.32,x,y,r*2.5),a=.30*Math.exp(-et*5.9);
   v.addColorStop(0,'rgba(7,9,12,0)');v.addColorStop(1,`rgba(7,10,15,${a})`);
   c.fillStyle=v;c.fillRect(x-2.5*r,y-2.5*r,5*r,5*r);
  }
  c.globalCompositeOperation='screen';c.translate(x,y);c.scale(1,f?.55:.74);
  function wash(radius,stops){
   const g=c.createRadialGradient(0,0,0,0,0,radius);
   for(const [at,tone] of stops)g.addColorStop(at,tone);
   c.fillStyle=g;c.fillRect(-radius,-radius,2*radius,2*radius);
  }
  wash(r,[[0,`rgba(255,200,118,${.44*fade})`],[.32,`rgba(255,131,31,${.33*fade})`],[1,'rgba(232,92,24,0)']]);
  wash(r*.43,[[0,`rgba(255,251,219,${hot})`],[.35,`rgba(255,230,168,${.71*hot})`],[1,'rgba(255,193,63,0)']]);
  wash(r*.17,[[0,`rgba(255,255,251,${.80*hot})`],[1,'rgba(255,247,222,0)']]);
  c.restore();
 }
 
 const edgeStrokes=Array.from({length:40},(_,i)=>{
  const side=i<13?0:i<26?1:2, q=(i-(side===0?0:side===1?13:26))/(side===2?14:13);
  return [side,q+rng(92+i)*.05,rng(i+230),rng(i+379),rng(i+443)];
 });
 function frameLines(c,pos,k,a,b,w,h,calm){
  if(!k||calm||k.age<=0)return;
  const p=pos((a.x+b.x)/2,(a.z+b.z)/2,1.38);
  const x=Math.max(w*.32,Math.min(w*.68,p[0])),y=Math.max(h*.25,Math.min(h*.60,p[1]));
  const gain=sat(k.age*7), power=.76+.24*Math.min(1,Math.abs(k.pos));
  c.save();c.lineCap='butt';
  for(const [side,q,r,s,z] of edgeStrokes){
   
   const ex=side===0?-5:side===1?w+5:w*q,ey=side===2?-5:h*(.12+q*.54);
   if(side===2&&q>.23&&q<.77)continue;
   const phase=(k.age*(.85+r*.9)+s)%1, travel=.025+phase*.125;
   const end=Math.min(side===2?.22:.31,travel+.040+z*.13);
   const alpha=Math.sin(phase*Math.PI)*gain*power*(.23+z*.65);
   if(alpha<.025)continue;
   for(let ink=0;ink<2;ink++){
    c.globalAlpha=alpha*(ink?.92:.48);c.fillStyle=ink?'#f9f4e5':'#201c1a';
    const dx=x-ex,dy=y-ey,l=Math.hypot(dx,dy)||1;
    const thick=(.65+2.15*r+(ink?0:2.35))*Math.max(.85,Math.min(1.6,w/570));
    c.beginPath();c.moveTo(ex+dx*travel-dy*thick/l,ey+dy*travel+dx*thick/l);
    c.lineTo(ex+dx*travel+dy*thick/l,ey+dy*travel-dx*thick/l);
    c.lineTo(ex+dx*end,ey+dy*end);c.closePath();c.fill();
   }
  }
  c.restore();
 }
 function resetAfter(){if(fx)fx.mesh.visible=false}
 return {bake,floor,lens,frameLines,resetAfter}
})();
