/* Projected garment details; positions follow the exact three weighted cloth vertices. */
const OjiSeams=(()=>{
// Two shoe treads after a short walk, not an abstract logo. The tiny
// heel gaps are real cloth openings between the printed tread islands.
function walkSole(cx,cy,heading,mirror,s,ink){
 const parts=[
  [[-.034,.039],[-.028,.065],[-.012,.075],[.008,.077],[.029,.067],[.038,.052],[.037,.033],[.025,.022],[-.025,.021]],
  [[-.029,.013],[.028,.014],[.020,.000],[-.022,-.003]],
  [[-.022,-.013],[.019,-.014],[.016,-.036],[.007,-.045],[-.008,-.043],[-.018,-.035]]
 ]
 const a=Math.cos(heading),b=Math.sin(heading)
 return parts.map(r=>['poly',r.map(([x,y])=>[cx+s*(mirror*x*a-y*b),cy+s*(mirror*x*b+y*a)]),ink])
}
const recipes={
  'knit-check':[['poly',[[-.214,.632],[-.114,.677],[-.005,.522],[.113,.677],[.222,.632],[.245,.184],[.147,.023],[-.158,.023],[-.243,.161]],'#5a4939'],['poly',[[-.110,.658],[-.075,.644],[.016,.507],[-.021,.515]],'#8b6a48'],['poly',[[.106,.658],[.072,.644],[-.023,.513],[.014,.501]],'#9e7650'],['box',-.19,.071,.192,.111,'#786047']],
  'fishing':[['box',-.205,.337,-.101,.476,'#8c8668'],['box',.104,.336,.206,.471,'#8c8668'],['box',-.233,.136,-.089,.264,'#736f50'],['box',.088,.133,.233,.261,'#736f50'],['box',-.215,.253,-.094,.270,'#aba37a'],['box',.093,.252,.215,.270,'#aba37a'],['button',.152,.258,.011,'#6c5c44']],
  'hiking':[['poly',[[-.213,.763],[-.135,.763],[-.088,.535],[-.145,.211],[-.211,.193],[-.157,.499]],'#303f38'],['poly',[[.137,.764],[.212,.761],[.162,.496],[.211,.196],[.144,.214],[.092,.533]],'#334b41'],['box',-.143,.402,.145,.438,'#465148'],['box',-.031,.399,.031,.444,'#272f2b'],['box',-.019,.412,.019,.432,'#788478'],['box',-.006,.053,.008,.621,'#532c26']],
  'leather':[['poly',[[-.179,.700],[-.087,.662],[.020,.404],[-.064,.385],[-.184,.544]],'#45414a'],['box',.023,.061,.039,.532,'#a39c91'],['box',.146,.317,.220,.337,'#b5ab9c'],['box',-.221,.27,-.141,.289,'#aea291']],
  'racecourse':[['poly',[[-.22,.631],[-.129,.687],[-.007,.588],[.123,.685],[.227,.627],[.173,.485],[-.163,.486]],'#6f443b'],['box',-.011,.062,.010,.523,'#3c3333'],['box',-.186,.094,.195,.134,'#523b39'],['box',.091,.319,.180,.342,'#b38469']],
  'gym-teacher':[
  ['box',-.245,.101,.244,.132,'#6b7e76'],
  ['box',-.009,.129,.014,.620,'#4c6262'],['box',-.001,.135,.006,.604,'#9dad9f'],
  ['poly',[[-.133,.717],[-.020,.667],[-.074,.588],[-.162,.664]],'#677d76'],
  ['poly',[[.132,.715],[.021,.667],[.080,.593],[.163,.669]],'#677d76'],
  ['box',-.218,.365,-.081,.505,'#506763'],['box',-.210,.372,-.088,.486,'#788f86'],
  ['box',-.217,.474,-.079,.511,'#9cad96'],['button',-.148,.477,.012,'#58605a'],
  ['box',.082,.363,.221,.504,'#516b67'],['box',.087,.370,.213,.485,'#79908a'],
  ['box',.085,.478,.217,.514,'#98aa9a'],['button',.151,.481,.012,'#58605a'],
  ['box',.104,.543,.204,.566,'#b6baa0'],
  ['box',-.233,.199,-.112,.221,'#576d68'],['box',.116,.199,.232,.221,'#576d68']
 ],
  'samue':[['poly',[[-.190,.693],[-.147,.724],[.168,.345],[.145,.311]],'#7b94a1'],['poly',[[.194,.696],[.150,.728],[-.227,.204],[-.177,.216]],'#526e85'],['box',-.187,.188,-.047,.212,'#8198a0']],
  'sauna':[],
 'elite-stripe':[['box',.168,.433,.225,.451,'#889abd'],['poly',[[.174,.445],[.183,.477],[.198,.460],[.213,.482],[.227,.445]],'#e6edf0']],
 'coolbiz':[['box',.131,.395,.239,.506,'#c1d1d8'],['box',.135,.404,.234,.500,'#dae5e7'],['box',.157,.473,.170,.555,'#233550'],['box',.158,.541,.169,.549,'#d0ad74'],['poly',[[-.119,.710],[-.025,.673],[-.075,.592],[-.186,.682]],'#eff4f2'],['poly',[[.119,.710],[.025,.673],[.075,.592],[.186,.682]],'#eff4f2']],
 'walking':[...walkSole(-.056,.507,.17,-1,.96,'#ccd9af'),...walkSole(.056,.564,-.14,1,1,'#dce3bd')],
 'golf':[['poly',[[-.136,.720],[-.068,.729],[-.010,.664],[-.077,.614],[-.137,.675]],'#722e48'],['poly',[[.136,.720],[.068,.729],[.010,.664],[.077,.614],[.137,.675]],'#722e48'],['poly',[[-.136,.720],[-.07,.732],[-.037,.694],[-.090,.709]],'#a75a72'],['poly',[[.136,.720],[.070,.732],[.037,.694],[.090,.709]],'#a75a72'],['box',-.012,.500,.012,.664,'#71334b'],['button',.002,.593,.007,'#c4ac9d'],['button',.002,.539,.007,'#c4ac9d']],
 'yukata':[['poly',[[-.15,.668],[.13,.679],[.17,.230],[-.17,.230]],'#98abb7'],['poly',[[-.157,.711],[-.114,.743],[.251,.242],[.205,.236]],'#9fabba'],['poly',[[.158,.710],[.114,.744],[-.250,.242],[-.205,.228]],'#c6ced2'],['poly',[[.114,.717],[.095,.693],[-.244,.223],[-.211,.238]],'#6b8396']],
 'aloha':[['poly',[[-.106,.716],[-.024,.667],[-.070,.607],[-.160,.677]],'#306b65'],['poly',[[.106,.716],[.024,.667],[.070,.607],[.160,.677]],'#306b65'],['box',-.012,.325,.012,.651,'#34796c'],['button',0,.391,.007,'#d6c79e'],['button',0,.483,.007,'#d6c79e'],['button',0,.576,.007,'#d6c79e']],
 'weekend-polo':[['poly',[[-.103,.718],[-.018,.668],[-.070,.608],[-.158,.677]],'#426483'],['poly',[[.103,.718],[.018,.668],[.070,.608],[.158,.677]],'#426483'],['box',-.013,.565,.013,.649,'#486b86'],['button',0,.605,.008,'#b9c2bd']],
 'showa-double':[['poly',[[.015,.52],[.107,.64],[.156,.48],[.10,.075],[.025,.058]],'#5e3c3d'],['button',-.071,.183,.022,'#b39255'],['button',.077,.183,.022,'#b39255'],['button',-.071,.286,.022,'#b39255'],['button',.077,.286,.022,'#b39255'],['button',-.071,.389,.022,'#b39255'],['button',.077,.389,.022,'#b39255']],
 'station-office':[['poly',[[-.13,.694],[.003,.373],[.023,.373],[-.111,.701]],'#ac5140'],['poly',[[.112,.699],[.01,.387],[.026,.375],[.131,.695]],'#c26049'],['box',-.045,.278,.070,.389,'#303b46'],['box',-.037,.286,.062,.379,'#e7ece7'],['box',-.027,.329,.003,.364,'#577184'],['box',.009,.339,.054,.345,'#687780'],['box',.009,.351,.054,.356,'#526879']],
 'market':[['poly',[[-.235,.097],[.235,.097],[.199,-.338],[-.201,-.338]],'#364744'],['box',-.223,.059,.223,.092,'#85978e'],['box',-.141,-.218,.130,-.109,'#243835'],['box',-.138,-.123,.127,-.109,'#869c8b']],
 'ramen-shop':[['poly',[[-.235,.106],[.235,.106],[.185,-.325],[-.190,-.325]],'#536c6e'],['box',-.223,.082,.223,.108,'#7f9893'],['box',-.139,-.187,.139,-.086,'#4b5f5d'],['box',-.134,-.101,.134,-.092,'#93aaa3']],
 'security':[],
 'foreman':[['poly',[[-.191,.657],[-.142,.655],[-.101,.114],[-.161,.117]],'#cc8d42'],['poly',[[.189,.657],[.145,.654],[.127,.116],[.182,.118]],'#cc8d42'],['box',-.179,.251,.176,.279,'#dda660'],['box',-.210,.050,.210,.107,'#584738'],['box',-.051,.031,.051,.117,'#b59c61'],['box',-.033,.047,.033,.100,'#5c4b34'],['box',.131,.108,.202,.226,'#674b30']],
 'workshop':[['box',.079,.420,.190,.483,'#5c6d5e'],['box',.084,.426,.186,.478,'#bcc3a1'],['box',.091,.444,.175,.451,'#687745'],['box',.091,.457,.160,.464,'#5b6c49']],
 'taxi':[['button',-.021,.123,.014,'#a7916c'],['button',-.012,.220,.012,'#9f8d78'],['box',.151,.447,.225,.489,'#45414d'],['box',.160,.460,.214,.477,'#bfaa75']],
 'chef':[['poly',[[-.100,.719],[-.049,.683],[.036,.581],[-.014,.559]],'#e7e5cf'],['poly',[[.104,.691],[.158,.710],[.036,.563],[-.004,.580]],'#e2dfcd'],['poly',[[-.188,.665],[.151,.665],[.079,.13],[-.243,.13]],'#dfe0d4'],['button',.060,.171,.014,'#545049'],['button',-.105,.171,.014,'#545049'],['button',.087,.259,.014,'#545049'],['button',-.093,.259,.014,'#545049'],['button',.112,.347,.014,'#545049'],['button',-.082,.347,.014,'#545049'],['button',.139,.435,.014,'#545049'],['button',-.065,.435,.014,'#545049']],
};
function polygon(row){
 if(row[0]==='poly')return row;
 if(row[0]==='button'){const [,cx,cy,r,col]=row;return ['poly',Array.from({length:9},(_,i)=>[cx+Math.cos(i*2*Math.PI/9)*r,cy+Math.sin(i*2*Math.PI/9)*r]),col]}
 const [,l,b,r,t,col]=row;return ['poly',[[l,b],[r,b],[r,t],[l,t]],col];
}
function apron(T,piece,id,root,mini){
 const {rest,coords}=piece,market=id==='outfit.market',main=market?[56,75,67]:[70,94,96];
 const X=mini?10:20,Y=mini?11:21,v=new Float32Array((X+1)*(Y+1)*3),rgb=new Float32Array(v.length),lin=new Float32Array(v.length),ix=[];
 function nearest(x,y){let p=0,cost=Infinity;for(let i=0;i<rest.length;i+=3){
  const z=rest[i+2],dx=rest[i]-x,dy=rest[i+1]-y;if(z<.06)continue;
  const c=dx*dx*1.25+dy*dy*.8-z*.014;
  if(c<cost){cost=c;p=i;}
 }return p}
 const L=nearest(-.200,.105),R=nearest(.200,.105),A=nearest(-.138,-.34),B=nearest(.138,-.34);
 const paint=new T.Color();
 for(let j=0;j<=Y;j++)for(let i=0;i<=X;i++){
  const q=i/X,r=j/Y,p=(j*(X+1)+i)*3;
  const pocket=q>.24&&q<.76&&r>.48&&r<.77;
  const stitch=(i===1||i===X-1||j===Y-1)?10:0;
  const trim=r<=.08?29:(pocket?(r<.54?17:-10):0);
  const tone=trim+stitch+3*Math.sin(i*1.8)*Math.cos(j*2.4);
  const bytes=main.map(x=>Math.max(0,Math.min(255,Math.round(x+tone))));
  paint.setHex(bytes[0]*65536+bytes[1]*256+bytes[2]);
  rgb.set(bytes.map(x=>x/255),p);lin.set([paint.r,paint.g,paint.b],p);
  if(i&&j){const a=j*(X+1)+i,b=a-1,c=a-X-1,d=c-1;ix.push(a,b,c,b,d,c)}
 }
 const g=new T.BufferGeometry(),colors=new T.BufferAttribute(lin,3);colors.displayRgb=rgb;
 g.setAttribute('position',new T.BufferAttribute(v,3).setUsage(T.DynamicDrawUsage));g.setAttribute('color',colors);g.setIndex(ix);
 const mat=new T.MeshLambertMaterial({color:0xffffff,flatShading:true,side:T.DoubleSide,vertexColors:true});
 const mesh=new T.Mesh(g,mat);mesh.userData.wardrobeVertexPalette=true;mesh.frustumCulled=false;root.add(mesh);
 return {update(){
  const front=Math.max(coords[L+2],coords[R+2]),hip=(coords[L]+coords[R])*.5,y0=(coords[L+1]+coords[R+1])*.5;
  const k=Math.max(.36,Math.abs(coords[L]-coords[R])+.041);
  for(let j=0;j<=Y;j++)for(let i=0;i<=X;i++){
   const q=i/X,r=j/Y,x=q-.5,p=(j*(X+1)+i)*3;
   const knee=coords[A+2]*(1-q)+coords[B+2]*q;
   v[p]=hip+x*k*(1-r*.115);v[p+1]=y0-.455*r+.016*Math.cos(x*3.14)*r*r;
   v[p+2]=Math.max(front+.018-.030*r,knee+.033)+.023*Math.cos(x*2.6)+r*.018*Math.sin(x*33)
  }
  g.attributes.position.needsUpdate=true;if(!mini||!g.attributes.normal)g.computeVertexNormals();
 },dispose(){mat.dispose()},vertices:v.length/3};
}
function build(T,piece,id,root,mini){
 if(id==='outfit.market'||id==='outfit.ramen-shop')return apron(T,piece,id,root,mini);
 if(id==='outfit.knit-check')return null;
 const recipe=recipes[id?.slice(7)];if(!recipe)return null;
 const {rest,coords,g}=piece,ix=g.index.array;
 // Restrict candidates to the small front-body crop once. Ring geometry and faces are not touched.
 const source=[];
 for(let i=0;i<ix.length;i+=3){
  const a=ix[i]*3,b=ix[i+1]*3,c=ix[i+2]*3;
  if(Math.max(a,b,c)>=rest.length)continue; // Separate exact hem vertices are not source anchors.
  if(Math.max(rest[a+2],rest[b+2],rest[c+2])<.06||
     Math.min(rest[a+1],rest[b+1],rest[c+1])>.85||
     Math.max(rest[a+1],rest[b+1],rest[c+1])<-.45)continue;
  const ax=rest[a],ay=rest[a+1],u=rest[b]-ax,v=rest[b+1]-ay,w=rest[c]-ax,z=rest[c+1]-ay,den=u*z-v*w;
  if(Math.abs(den)<1e-7)continue;
  source.push({a,b,c,ax,ay,u,v,w,z,den});
 }
 function solve(x,y,lift,bridge=true){
  let near=null,zbest=.015;
  for(const e of source){
   const dx=x-e.ax,dy=y-e.ay,b=(dx*e.z-dy*e.w)/e.den,c=(e.u*dy-e.v*dx)/e.den,a=1-b-c;
   if(Math.min(a,b,c)<-.00001)continue;
   const z=rest[e.a+2]*a+rest[e.b+2]*b+rest[e.c+2]*c;
   if(z>zbest){zbest=z;near={e,a,b,c,lift};}
  }
  if(!near&&bridge&&(id==='outfit.market'||id==='outfit.ramen-shop')&&y<.03){
   for(const gap of [.057,.094,.15]){
    const a=solve(x-gap,y,lift+.015,false),b=solve(x+gap,y,lift+.015,false);
    if(a&&b)return {blend:[a,b]};
   }
  }
  return near;
 }
 const shades=[],rgb=[],anchors=[],ti=[],tint=new T.Color();
 function drawTri(p,q,r,col,num){
  function mix(a,b,k){return [a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k]}
  const grid=[];
  for(let i=0;i<=num;i++){
   const a=mix(p,q,i/num),b=mix(p,r,i/num),now=[];
   for(let j=0;j<=i;j++){const v=mix(a,b,i?j/i:0);now.push(solve(v[0],v[1],.005+col*.00055))}
   grid.push(now);
  }
  function face(a,b,c){
   if(!a||!b||!c)return;
   const out=anchors.length;anchors.push(a,b,c);ti.push(out,out+1,out+2);
   for(let i=0;i<3;i++){shades.push(tint.r,tint.g,tint.b);rgb.push(tint.getHex()>>16&255,tint.getHex()>>8&255,tint.getHex()&255);}
  }
  for(let i=1;i<=num;i++)for(let j=0;j<i;j++){
   face(grid[i-1][j],grid[i][j],grid[i][j+1]);
   if(j+1<i)face(grid[i-1][j],grid[i][j+1],grid[i-1][j+1]);
  }
 }
 recipe.forEach((row,c)=>{
  const [,ps,hex]=polygon(row);tint.set(hex);
  for(let i=1;i+1<ps.length;i++){
   const a=ps[0],b=ps[i],d=ps[i+1],span=Math.max(Math.hypot(a[0]-b[0],a[1]-b[1]),Math.hypot(a[0]-d[0],a[1]-d[1]));
   drawTri(a,b,d,c,Math.min(mini?5:11,Math.max(1,Math.ceil(span/(mini?.057:.039)))));
  }
 });
 if(!anchors.length)return null;
 const values=new Float32Array(anchors.length*3),geo=new T.BufferGeometry(),colors=new T.Float32BufferAttribute(shades,3);
 colors.displayRgb=Float32Array.from(rgb,x=>x/255);
 geo.setAttribute('position',new T.BufferAttribute(values,3).setUsage(T.DynamicDrawUsage));
 geo.setIndex(ti);geo.setAttribute('color',colors);
 const mat=new T.MeshLambertMaterial({color:0xffffff,side:T.DoubleSide,vertexColors:true,flatShading:true});
 const mesh=new T.Mesh(geo,mat);mesh.userData.wardrobeVertexPalette=true;mesh.frustumCulled=false;root.add(mesh);
 return {update(now){
  function vertex(sample,at,weight){
   if(sample.blend){for(const e of sample.blend)vertex(e,at,weight*.5);return;}
   const {e,a,b,c,lift}=sample,{a:x,b:y,c:z,den}=e;
   const nx=(coords[y+1]-coords[x+1])*(coords[z+2]-coords[x+2])-(coords[y+2]-coords[x+2])*(coords[z+1]-coords[x+1]);
   const ny=(coords[y+2]-coords[x+2])*(coords[z]-coords[x])-(coords[y]-coords[x])*(coords[z+2]-coords[x+2]);
   const nz=(coords[y]-coords[x])*(coords[z+1]-coords[x+1])-(coords[y+1]-coords[x+1])*(coords[z]-coords[x]);
   const bias=Math.sign(den)*lift/(Math.hypot(nx,ny,nz)||1);
   values[at]+=(coords[x]*a+coords[y]*b+coords[z]*c+nx*bias)*weight;
   values[at+1]+=(coords[x+1]*a+coords[y+1]*b+coords[z+1]*c+ny*bias)*weight;
   values[at+2]+=(coords[x+2]*a+coords[y+2]*b+coords[z+2]*c+nz*bias)*weight;
  }
  values.fill(0);for(let i=0;i<anchors.length;i++)vertex(anchors[i],i*3,1);
  geo.attributes.position.needsUpdate=true;if(!mini||!geo.attributes.normal)geo.computeVertexNormals();
 },dispose(){mat.dispose()},vertices:anchors.length};
}
return Object.freeze({build,recipes:Object.freeze(Object.keys(recipes))});
})();

