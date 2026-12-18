/* V36 room asset pack, independent from shop/economy integration.
   Three r160 + existing CPU renderer's displayRgb palette. All lengths in room world units. */
'use strict';
const OjiRoomArt=(()=>{
 const freeze=Object.freeze, tau=Math.PI*2;
 const P={iron:0x292e31,chrome:0x8c9693,edge:0xe2e2d2,leg:0x483329,oak:0xa26940,oakL:0xbe8354,oakD:0x74523a,
   green:0x455a49,leaf:0x687a47,cream:0xe9d4a7,clay:0x9a5441,black:0x232226,gray:0x57605c,rust:0xa75c46,red:0x9c3333,
   plum:0x5b3536,teal:0x335c60,offwhite:0xe3e1ce,gold:0xab852a,goldL:0xe4bf58,goldD:0x765526,stone:0x827e6a};
 const table={
  'prop.bed-single':[1.36,2.56,'bed-sleep',[[0,.662,.12]]],
  'prop.bed-double':[2.20,2.56,'bed-sleep',[[-.53,.662,.12],[.53,.662,.12]]],
  'prop.bench':[2.20,.84,'sit-paper',[[-.50,.57,-.04],[.50,.57,-.04]]],
  'prop.pipe-chair':[.74,.87,'sit-folded',[[0,.56,.06]]],
  'prop.sofa':[2.32,1.22,'lounge',[[-.48,.61,0],[.48,.61,0]]],
  'prop.low-table':[1.78,1.38,'gather',[[0,0,1.05],[0,0,-1.05],[1.16,0,0],[-1.16,0,0]]],
  'prop.kotatsu':[1.92,1.58,'sleep',[[0,0,1.10],[0,0,-1.10],[1.25,0,0]]],
  'prop.vending':[1.06,.83,'buy-drink',[[0,0,.95]]],
  'prop.tv':[1.36,.73,'watch',[[-.58,0,1.38],[0,0,1.55],[.58,0,1.38]]],
  'prop.office-desk':[1.78,1.11,'work',[[0,0,.88]]],
  'prop.dumbbell':[.85,.50,'lift',[[0,0,.65]]],
  'prop.treadmill':[.86,2.13,'run',[[0,.22,.36]]],
  'prop.golf-mat':[1.02,2.06,'putt',[[-.22,0,.62]]],
  'prop.plant':[.82,.82,'water',[[0,0,.81]]],
  'prop.cactus':[.52,.52,'water',[[0,0,.62]]],
  'prop.tree-pot':[1.12,1.12,'water',[[0,0,.98]]],
  'prop.flower-planter':[1.48,.78,'water',[[0,0,.76]]],
  'prop.cherry':[1.02,1.02,'shade',[[-.75,0,.74],[.75,0,.74]]],
  'prop.meeting':[2.38,1.21,'meet',[[.61,0,.98],[-.61,0,.98],[.61,0,-.98],[-.61,0,-.98]]],
  'prop.executive-chair':[1,1.07,'sit-executive',[[0,.65,.07]]],
  'prop.gold-toilet':[.80,1.17,'idle',[]],
  'prop.massage-chair':[1.18,1.42,'massage',[[0,.56,0]]],
  'prop.open-air-bath':[2.35,1.69,'bath',[[-.48,.3,0],[.48,.3,0]]],
  'prop.shoulder-king-statue':[.96,.87,'none',[]],
 };
 const colliderH={'bed-single':.69,'bed-double':.69,bench:.60,'pipe-chair':.58,sofa:.70,'low-table':.50,kotatsu:.65,vending:1.95,tv:1.20,'office-desk':.86,dumbbell:.25,treadmill:.27,'golf-mat':0,plant:.56,cactus:.39,'tree-pot':.70,'flower-planter':.26,cherry:.45,meeting:.88,'executive-chair':.74,'gold-toilet':.91,'massage-chair':.76,'open-air-bath':.52,'shoulder-king-statue':1.66};
 const sits=new Set(['sit-paper','sit-folded','lounge','sit-executive','massage']);
 const furniture=freeze(Object.fromEntries(Object.entries(table).map(([id,[width,depth,behaviour,positions]])=>{
  const anchors=freeze(positions.map(([x,y,z],i)=>freeze({id:i,x,y,z,face:sits.has(behaviour)||behaviour==='bed-sleep'?0:Math.atan2(-x,-z)})));
  return [id,freeze({id,width,depth,height:colliderH[id.slice(5)],behaviour,anchors,seatCount:anchors.length,renderFamily:id})]
 })));
 const foodOptions={
  'food.ramen-giant':['slurp-group',6,3.5,.90],
  'food.pizza-giant':['carry-slice',8,2.6,.81],
  'food.beer-giant':['stagger-cosmetic',4,3.2,.65],
  'food.taiyaki-giant':['tear-tail',5,2.5,.71],
  'food.sashimi-giant':['pick-sashimi',8,2.8,.88],
  'food.wagyu-giant':['cut-steak',5,3.4,.75],
 };
 const foods=freeze(Object.fromEntries(Object.entries(foodOptions).map(([id,[behaviour,portions,seconds,radius]])=>[id,freeze({id,behaviour,portions,seconds,radius,permanent:true,statDelta:0})])));
 function builder(T){
  const pos=[],nor=[],colors=[],display=[],indices=[];
  const mg=new T.Matrix4(),norm=new T.Matrix3(),vec=new T.Vector3(),c=new T.Color(),rot=new T.Quaternion(),eul=new T.Euler(),s=new T.Vector3(),t=new T.Vector3();
  function add(geo,color,x,y,z,a=1,b=1,d=1,rx=0,ry=0,rz=0,jitter=0){
   if(!geo.index)geo.setIndex(Array.from({length:geo.attributes.position.count},(_,i)=>i));
   eul.set(rx,ry,rz);rot.setFromEuler(eul);mg.compose(t.set(x,y,z),rot,s.set(a,b,d));norm.getNormalMatrix(mg);
   const off=pos.length/3,pp=geo.attributes.position,nn=geo.attributes.normal;
   for(let i=0;i<pp.count;i++){
    vec.fromBufferAttribute(pp,i).applyMatrix4(mg);pos.push(vec.x,vec.y,vec.z);
    vec.fromBufferAttribute(nn,i).applyMatrix3(norm).normalize();nor.push(vec.x,vec.y,vec.z);
    const f=jitter?1+Math.sin(i*1.713+x*19.23+z*9.41)*jitter:1;
    const rr=Math.min(255,((color>>16)&255)*f),gg=Math.min(255,((color>>8)&255)*f),bb=Math.min(255,(color&255)*f);
    c.setRGB(rr/255,gg/255,bb/255,T.SRGBColorSpace);
    colors.push(c.r,c.g,c.b);display.push(rr/255,gg/255,bb/255);
   }
   for(let i=0;i<geo.index.count;i++)indices.push(off+geo.index.array[i]);
  }
  // Cuboid surfaces with clipped side corners, carved bevel rings and hard face normals.
  function bevel(w,h,d,b){
   const g=new T.BufferGeometry(),v=[],ix=[];
   const rings=[];
   for(const [yy,inset] of [[-h/2,b],[-h/2+b,0],[h/2-b,0],[h/2,b]]){
    const X=w/2-inset,Z=d/2-inset,k=Math.min(b,X*.6,Z*.6);
    rings.push([[X-k,yy,Z],[-X+k,yy,Z],[-X,yy,Z-k],[-X,yy,-Z+k],[-X+k,yy,-Z],[X-k,yy,-Z],[X,yy,-Z+k],[X,yy,Z-k]]);
   }
   const q=(p)=>{const j=v.length/3;for(const x of p)v.push(...x);for(let i=1;i+1<p.length;i++)ix.push(j,j+i,j+i+1)};
   for(let j=0;j<3;j++)for(let i=0;i<8;i++){const k=(i+1)%8;q([rings[j][i],rings[j+1][i],rings[j+1][k],rings[j][k]]);}
   q(rings[0]);q([...rings[3]].reverse());
   g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(ix);g.computeVertexNormals();return g;
  }
  const sph=new T.SphereGeometry(1,10,6),iq=new T.IcosahedronGeometry(1,0),boxCache=new Map(),cylCache=new Map();
  const box=(x,y,z,w,h,d,k,b=.035,rx=0,ry=0,rz=0,j=.02)=>{
   b=Math.min(b,w*.25,h*.25,d*.25);const key=[w,h,d,b].join(':');
   if(!boxCache.has(key))boxCache.set(key,bevel(w,h,d,b));
   add(boxCache.get(key),k,x,y,z,1,1,1,rx,ry,rz,j);
  };
  const orb=(x,y,z,a,b,d,k,rx=0,ry=0,rz=0,facets=false)=>add(facets?iq:sph,k,x,y,z,a,b,d,rx,ry,rz,.033);
  function cyl(top,bottom,n){
   const k=top+':'+bottom+':'+n;
   if(!cylCache.has(k))cylCache.set(k,new T.CylinderGeometry(top,bottom,1,n,1,false));
   return cylCache.get(k);
  }
  const pipe=(x,y,z,r,h,k,n=10,rx=0,ry=0,rz=0,r2=r)=>add(cyl(r,r2,n),k,x,y,z,1,h,1,rx,ry,rz,.025);
  function beam(a,b,r,k,n=8){
   vec.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);const L=vec.length();
   if(L<=.001)return;
   rot.setFromUnitVectors(new T.Vector3(0,1,0),vec.normalize());eul.setFromQuaternion(rot);
   pipe((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,L,k,n,eul.x,eul.y,eul.z);
  }
  const ring=(x,y,z,r,t,k,n=14)=>add(new T.TorusGeometry(r,t,6,n),k,x,y,z,1,1,1,Math.PI/2,0,0,.025);
  const tri=(xyz,k)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz.flat(),3));g.setIndex([0,1,2]);g.computeVertexNormals();add(g,k,0,0,0);g.dispose();};
  function build(shine,name){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
   g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));
   const a=new T.Float32BufferAttribute(colors,3);a.displayRgb=Float32Array.from(display);g.setAttribute('color',a);g.setIndex(indices);g.computeBoundingSphere();
   const mat=new T.MeshPhongMaterial({color:0xffffff,vertexColors:true,shininess:shine,specular:shine>38?0x483b26:0x191614,flatShading:true,side:T.DoubleSide});
   const mesh=new T.Mesh(g,mat);mesh.name=name;mesh.frustumCulled=false;mesh.userData.arenaVertexPalette=true; // v36 CPU convention
   for(const g of [...boxCache.values(),...cylCache.values(),sph,iq])g.dispose();
   return mesh;
  }
  return {box,orb,pipe,beam,ring,tri,build};
 }
 function furnitureModel(T,id){
  if(!Object.hasOwn(furniture,id))throw Error('unknown furniture: '+id);
  const {box:B,orb:O,pipe:C,beam:L,ring:R,build}=builder(T);
  const legs=(w,d,y,h,r=.042,k=P.leg)=>{for(const x of [-w,w])for(const z of [-d,d])L([x*1.1,y,z*1.12],[x,y+h,z],r,k,6)};
  const grain=(ys,zs,xh,k)=>{for(let i=0;i<zs.length;i++){const z=zs[i];B(0,ys+i*.0004,z,xh*(.55+(i*73%37)/90),.004,.009,k,.002);}};
  let sheen=18;
  switch(id){
  case 'prop.bed-single':
  case 'prop.bed-double':{
   // Four-foot modern platform. Foot towards +Z; headboard/pillows towards -Z.
   const two=id==='prop.bed-double',w=furniture[id].width,matW=w-.095,mz=.032,wood=two?0x75533f:0xa6724b,woodL=two?0x98705a:0xc38d60;
   const linen=0xe7dfcf,linenDark=0xd7ccba,cover=two?0xaa7969:0x65847d,hem=two?0x855e53:0x486961,hLight=two?0xc39a84:0x8eaaa1;
   for(const dx of [-1,1])for(const z of [-.98,.98])B(dx*(w*.5-.18),.126,z,.113,.25,.11,two?0x4e3b31:0x795336,.018);
   B(0,.31,0,w-.035,.23,2.45,wood,.053);
   B(0,.427,0,w-.070,.053,2.425,woodL,.015);
   B(0,.541,mz,matW,.208,2.385,linenDark,.055);
   B(0,.626,mz,matW-.038,.038,2.349,linen,.012);
   B(0,.729,-1.232,w-.015,.664,.084,wood,.036);
   B(0,.855,-1.191,w-.17,.249,.024,two?0x88695b:0xb78a65,.011);
   B(0,.626,.398,matW-.026,.072,1.618,cover,.022);
   B(0,.589,1.202,matW-.038,.116,.087,hem,.018);
   for(const dx of [-1,1])B(dx*(matW*.5-.016),.591,.446,.062,.103,1.48,hem,.018);
   B(0,.644,-.391,matW-.051,.036,.103,hLight,.008);
   for(const x of two?[-.53,.53]:[0])B(x,.684,-.957,two?.69:.72,.083,.394,linen,.020,0,two?Math.sign(x)*.034:-.042,0,.014);
   break;
  }
  case 'prop.bench':
   for(const x of [-.87,.87]){
    L([x,.03,.33],[x,.58,.19],.045,P.iron);L([x,.03,-.33],[x,.58,-.17],.045,P.iron);L([x,.56,-.27],[x,1.14,-.46],.043,P.iron);
    L([x,.76,.20],[x,.89,-.36],.033,P.iron);
   }
   for(let i=0;i<4;i++){const z=-.25+i*.151;B(0,.58,z,2.2,.087,.142,i%2?P.oak:P.oakL,.023);grain(.626,[z-.037,z+.023],1.95,P.oakD);}
   for(let i=0;i<3;i++)B(0,.78+i*.15,-.34-i*.035,2.2,.137,.072,i===1?P.oakL:P.oak,.022,-.22);
   for(const x of [-.88,.88])for(const z of [-.25,.20])C(x,.631,z,.014,.014,P.chrome,6);
   break;
  case 'prop.pipe-chair':
   legs(.26,.24,.025,.51,.035,0x75807e);L([-.27,.5,-.26],[-.27,1.03,-.35],.033,P.chrome);L([.27,.5,-.26],[.27,1.03,-.35],.033,P.chrome);
   B(0,.55,.037,.61,.10,.62,P.teal,.053);B(0,.58,.045,.55,.06,.56,0x507471,.041);
   B(0,.94,-.34,.61,.26,.098,P.teal,.044,-.1);
   for(const x of [-.28,.28])B(x,.405,.15,.04,.025,.38,P.chrome,.007);
   break;
  case 'prop.sofa':
   legs(.92,.42,.028,.22,.056,P.leg);B(0,.27,0,2.15,.28,1.05,0x422a29,.09);
   for(const x of [-1,1]){O(x,.60,.003,.19,.27,.52,0x744842);B(x,.47,.013,.29,.41,.94,0x633934,.082);}
   for(const x of [-.49,.49]){
    B(x,.55,.10,.96,.225,.81,0x825b4d,.105);
    B(x,.84,-.36,.95,.48,.27,0x765047,.115,-.18);
    B(x,.642,.511,.77,.007,.016,0xc7a47f,.003);
    for(const q of [-.26,.25])O(x+q,.89,-.209,.026,.025,.012,0x543832);
   }
   break;
  case 'prop.low-table':
   legs(.59,.41,.025,.39,.065,P.leg);B(0,.45,0,1.78,.11,1.38,P.oakD,.085);B(0,.513,0,1.75,.033,1.35,P.oakL,.013);
   grain(.532,[-.38,-.15,.01,.27,.47],1.59,0x93643f);C(.46,.556,-.31,.087,.047,P.cream,12);R(.46,.581,-.31,.069,.008,P.oakD);
   break;
  case 'prop.kotatsu':
   legs(.69,.49,.024,.51,.072,P.leg);B(0,.51,0,1.87,.14,1.53,P.plum,.091);
   for(let j=0;j<5;j++)for(const sg of [-1,1]){
    B((j-2)*.343,.29,sg*.66,.358,.46,.106,j%2?0x783d3e:0x663740,.054,sg*.24);
    B(sg*.81,.28,(j-2)*.278,.101,.43,.294,j%2?0x783e40:0x663441,.046,0,0,-sg*.20);
   }
   B(0,.603,0,1.77,.084,1.35,P.oakL,.041);grain(.648,[-.44,-.25,.11,.31],1.64,P.oakD);O(.48,.69,-.33,.083,.053,.077,0xe98729);
   break;
  case 'prop.vending':
   B(0,.10,0,1.00,.16,.77,P.iron);B(0,1.0,0,1.03,1.88,.83,0xaf3332,.063);
   B(-.07,1.42,.419,.82,.63,.028,0xeff0d0,.008);B(-.068,.51,.429,.63,.19,.035,0x25292b,.01);
   for(let y of [1.24,1.47,1.68])for(let i=0;i<5;i++){const x=-.40+i*.163;C(x,y,.447,.027,.083,[0xc3653e,0x60826c,0x263e57,0xbc8f35,0x78898c][i],7);C(x,y+.051,.447,.022,.013,P.offwhite,7);B(x,y-.063,.455,.061,.018,.018,P.chrome,.003);}
   B(.405,.94,.437,.093,.21,.028,0x352826,.009);B(.406,.96,.459,.053,.019,.016,P.goldL,.004);
   break;
  case 'prop.tv':
   legs(.48,.23,0,.31,.036,P.leg);B(0,.35,0,1.36,.12,.71,P.oakD,.05);
   B(0,.82,0,1.12,.76,.50,0x493a2d,.083);B(-.076,.82,.252,.89,.61,.047,P.iron,.068);
   B(-.079,.83,.280,.78,.49,.036,0x263f43,.06);B(-.19,.92,.306,.44,.017,.014,0x496565,.006,0,0,-.12);
   for(let i=0;i<3;i++)C(.46,.92-i*.11,.284,.037,.018,P.chrome,8,Math.PI/2);
   L([-.12,1.19,-.09],[-.40,1.51,-.08],.013,P.chrome);L([.12,1.19,-.09],[.42,1.46,-.08],.013,P.chrome);
   break;
  case 'prop.office-desk':
   legs(.71,.46,.006,.79,.048,P.iron);B(0,.81,0,1.78,.10,1.10,P.oakL,.048);grain(.863,[-.42,-.21,.12,.32],1.62,P.oakD);
   B(.53,.48,-.02,.38,.56,.58,P.gray,.035);
   for(let y of [.37,.54,.69]){B(.53,y,.289,.34,.102,.025,0x7d877c,.006);B(.53,y+.012,.312,.125,.024,.026,P.iron,.006);}
   B(-.32,.89,-.29,.31,.045,.22,P.gray);B(-.32,1.05,-.32,.061,.28,.054,P.iron);
   B(-.32,1.24,-.31,.54,.36,.064,P.iron,.018);B(-.32,1.24,-.264,.48,.28,.022,0x517470,.013);B(-.33,.881,.11,.39,.025,.13,P.gray,.013);
   break;
  case 'prop.dumbbell':
   B(0,.018,0,.85,.028,.48,0x3b413e,.024);
   for(const z of [-.12,.13]){C(0,.15,z,.031,.52,P.chrome,10,0,0,Math.PI/2);
    for(const x of [-.255,.255]){C(x,.15,z,.125,.106,P.iron,8,0,0,Math.PI/2);C(x*1.22,.15,z,.052,.038,P.rust,10,0,0,Math.PI/2);}}
   break;
  case 'prop.treadmill':
   B(0,.13,.06,.86,.23,1.96,P.iron,.07);B(0,.252,.10,.66,.031,1.68,0x404240,.04);
   for(let k=-6;k<=6;k++)B(0,.269,k*.119,.61,.003,.009,0x535853,.001);
   for(const x of [-.32,.32]){L([x,.17,-.78],[x,1.09,-.96],.049,P.chrome);L([x,1.08,-.92],[x,.99,-.38],.039,P.iron);}
   B(0,1.10,-.92,.72,.095,.25,P.iron,.039,-.25);B(0,1.148,-.90,.35,.018,.104,0x558180,.012,-.22);B(.22,1.15,-.89,.074,.022,.044,P.red,.008);
   break;
  case 'prop.golf-mat':
   B(0,.033,0,1.02,.065,2.06,P.green,.062);
   B(0,.075,-.61,.83,.10,.57,0x556f45,.049,.14);C(.05,.139,-.72,.095,.020,0x242921,16);
   for(const q of [-1,1])B(q*.30,.069,.035,.018,.008,1.42,0x81966d,.004);
   O(-.17,.116,.49,.041,.041,.041,P.offwhite);
   L([-.35,.09,.61],[-.46,.66,.17],.012,P.chrome);B(-.35,.102,.62,.115,.045,.048,P.iron,.013);
   break;
  case 'prop.plant':
   C(0,.26,0,.31,.51,P.clay,11,0,0,0,.23);R(0,.52,0,.288,.034,P.rust);C(0,.497,0,.274,.015,0x44322a,11);
   for(let j=0;j<9;j++){const a=j*2.4,h=.82+j*.083,x=Math.cos(a)*(.15+j*.043),z=Math.sin(a)*(.15+j*.043);
    L([0,.45,0],[x,h,z],.015,P.green);
    O(x,h,z,.153,.065,.28,j%3?P.leaf:0x7e8a48,.24,a,.4,true);}
   break;
  case 'prop.cactus':
   C(0,.155,0,.25,.31,0xb56e4f,12,0,0,0,.19);R(0,.315,0,.236,.024,0xda9873,12);C(0,.312,0,.22,.014,0x46372e,12);
   O(0,.636,0,.127,.332,.127,0x407357);
   O(-.133,.633,0,.075,.168,.081,0x598661,0,0,-.62);O(.137,.706,0,.075,.168,.081,0x598661,0,0,.54);
   for(let i=0;i<5;i++){const a=i*Math.PI*.4,x=Math.cos(a),z=Math.sin(a);L([.10*x,.47,.10*z],[.125*x,.71,.125*z],.009,0x72a46b,5);L([.125*x,.71,.125*z],[.092*x,.871,.092*z],.007,0x72a46b,5);}
   break;
  case 'prop.tree-pot':{
   C(0,.34,0,.55,.66,0x936a4f,14,0,0,0,.40);R(0,.675,0,.52,.03,0xb29475,14);C(0,.664,0,.47,.016,0x484233,14);
   let r=7;const rnd=()=>(r=(r*16807)%2147483647)/2147483647,leafs=[0x344639,0x586849,0x6c7a52,0x83915e];
   for(let b=0;b<7;b++){const a=b*2.399,h=.92+rnd()*.72,d=.17+rnd()*.38,X=Math.cos(a)*d,Z=Math.sin(a)*d;
    L([0,.52,0],[X,h,Z],.017,0x655741,5);
    for(let k=0;k<3;k++){const q=a+k*2.1;O(X+Math.cos(q)*.11,h+.04+k*.06,Z+Math.sin(q)*.11,.2,.12,.18,leafs[(b+k)%4],.2,q,.3,true);}}
   break;}
  case 'prop.flower-planter':{
   // Long terracotta planter: dark soil inside a raised rim, leafy mounds and bright blooms so it reads as flowers.
   B(0,.125,0,1.40,.25,.70,0xa45f43,.03);
   for(const z of [-.36,.36])B(0,.262,z,1.48,.045,.07,0xc27a57,.014);
   for(const x of [-.71,.71])B(x,.262,0,.07,.045,.78,0xc27a57,.014);
   B(0,.244,0,1.36,.02,.66,0x46372e,.006);
   const blooms=[0xd8453a,0xf0c23c,0xf3efe2,0xe5799a];
   for(let i=0;i<5;i++)for(const z of [-.15,.15]){
    const x=(i-2)*.26+(z>0?.06:-.06),k=i*2+(z>0?1:0);
    O(x,.30,z,.15,.09,.14,k%3?P.green:P.leaf,0,k*.7,0,true);
    for(let f=0;f<3;f++){const a=k*1.3+f*2.1;O(x+Math.cos(a)*.075,.38+(f%2)*.03,z+Math.sin(a)*.065,.07,.036,.07,blooms[(k+f)%4],0,a,0,true);}
   }
   break;}
  case 'prop.cherry':
   C(0,.036,0,.51,.070,0x5d664d,12);L([-.1,.035,.06],[.02,1.41,-.08],.11,P.leg);
   for(let i=0;i<7;i++){const a=i*2.4,x=Math.cos(a)*(.36+i*.092),z=Math.sin(a)*(.36+i*.092),y=1.58+.14*Math.sin(i*1.4);
    L([0,1.01+i*.055,-.06],[x,y,z],.033,P.leg);
    O(x,y+.13,z,.50,.34,.44,[0xbb7373,0xd68f97,0xdca2a1][i%3],i*.37,a,0,true);
    O(x+.12,y+.30,z-.16,.36,.28,.39,[0xe2a9a4,0xdd9b9e,0xe7b4ab][i%3],a,0,0,true);}
   break;
  case 'prop.meeting':
   legs(.93,.44,.01,.76,.058,P.iron);B(0,.785,0,2.36,.13,1.2,P.leg,.095);B(0,.859,0,2.31,.031,1.15,P.oakL,.015);
   grain(.878,[-.31,-.12,.04,.22,.37],2.10,P.oakD);
   for(const x of [-.54,.54])for(const z of [-.28,.28]){B(x,.889,z,.24,.016,.16,P.offwhite,.004,0,x*z,0);B(x+.042,.907,z,.073,.012,.012,P.gray,.003);}
   B(0,.90,0,.23,.07,.13,P.gray,.015);
   break;
  case 'prop.executive-chair':
   for(let i=0;i<5;i++){const a=i*tau/5,x=Math.sin(a)*.43,z=Math.cos(a)*.43;L([0,.118,0],[x,.074,z],.045,P.iron);O(x,.068,z,.055,.047,.055,P.black);}
   C(0,.31,0,.057,.44,P.chrome,9);B(0,.59,.06,.86,.22,.75,0x443943,.092);
   B(0,1.03,-.23,.77,.88,.20,0x49404a,.093,-.16);
   B(0,1.33,-.19,.61,.24,.18,0x594b54,.069,-.16);
   for(const x of [-.43,.43]){C(x,.72,.12,.034,.30,P.iron);B(x,.87,.124,.135,.09,.54,P.plum,.043);}
   break;
  case 'prop.gold-toilet':
   sheen=70;C(0,.116,.04,.282,.23,P.goldD,12,0,0,0,.25);
   O(0,.37,.13,.34,.33,.46,P.gold);B(0,.74,-.36,.68,.65,.36,P.gold,.09);
   B(0,1.09,-.35,.72,.076,.39,P.goldL,.04);
   R(0,.695,.158,.285,.056,P.goldL,16);C(0,.652,.154,.225,.012,0x48361e,14);C(.211,.98,-.135,.028,.048,P.chrome,10,Math.PI/2);
   break;
  case 'prop.massage-chair':
   legs(.42,.55,.025,.17,.047,P.iron);B(0,.259,.02,1.12,.38,1.30,0x6c5546,.11);
   B(0,.58,.11,.72,.22,.69,0x9e775e,.11);B(0,1.01,-.35,.77,.92,.23,0x91735f,.112,-.27);
   B(0,.49,.55,.72,.31,.48,0x85664f,.091,-.42);
   for(const x of [-.43,.43]){O(x,.61,.12,.169,.25,.60,0x513d38);B(x,.74,.16,.22,.12,.43,0x9f795b,.051);}
   B(.46,.803,.13,.12,.023,.20,P.gray,.012);
   break;
  case 'prop.open-air-bath':
   B(0,.19,0,2.34,.36,1.69,0x595c50,.10);
   for(const side of [-1,1]){for(let i=0;i<7;i++)O((i-3)*.325,.412,side*.724,.206,.197,.18,i%2?P.stone:0x8d8b75,.31,i*.5,0,true);
    for(let j=0;j<4;j++)O(side*1.04,.417,(j-1.5)*.37,.187,.22,.232,j%2?P.stone:0xa29b7f,.12,j*.4,0,true);}
   B(0,.395,0,1.84,.031,1.10,0x5e8b86,.09);
   for(const [x,z] of [[-.47,.09],[.45,-.23],[.30,.24]])B(x,.413,z,.28,.004,.014,0x86a19a,.002);
   B(.82,.542,-.51,.47,.098,.29,P.oakD,.025);C(.82,.65,-.50,.103,.14,P.cream,9,0,0,0,.087);
   break;
  case 'prop.shoulder-king-statue':
   sheen=65;B(0,.10,0,.96,.20,.87,P.goldD,.06);B(0,.233,0,.83,.096,.75,P.gold,.041);B(0,.121,.442,.63,.114,.016,P.goldL,.015);
   // Real champion rig and name plate text belong to the snapshot-aware integration.
   break;
  }
  const mesh=build(sheen,id);mesh.userData.footprint=furniture[id];
  return mesh;
 }
 return {furniture,foods,furnitureModel,builder};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=OjiRoomArt;
