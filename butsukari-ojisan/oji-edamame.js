/* Additional free starter. Does not touch legacy yakitori/onigiri/ramen slots. */
'use strict';
const OjiEdamame=(()=>{
 const id='food.edamame',meta=Object.freeze({id,kind:'food',name:'枝豆',method:'starter',price:null,permanent:true});
 const action=Object.freeze({action:'pinch-edamame',maxGuests:3,approach:.84,consumeEach:1,gestureSeconds:.82,staggerSeconds:0,prop:null,statDelta:0});
 function create(T,{art=typeof OjiRoomArt!=='undefined'?OjiRoomArt:null}={}){
  if(!art)throw Error('room art required');
  const base=art.builder(T),n=6,meshes=[];
  base.pipe(0,.043,0,.715,.072,0x70796c,14,0,0,0,.61);
  base.pipe(0,.080,0,.685,.026,0xacad92,14);
  base.ring(0,.095,0,.677,.019,0xd2c8aa,16);
  meshes.push(base.build(17,'edamame plate'));
  for(let i=0;i<n;i++){
   const b=art.builder(T),a=i*2*Math.PI/n+.21, r=.36, x=Math.cos(a)*r, z=Math.sin(a)*r;
   for(let j=0;j<2;j++){
    const h=.125+j*.035,u=a+.57+j*1.36,L=.17+j*.013;
    const q=(dx,dy,dz)=>[x+Math.cos(u)*dx-Math.sin(u)*dz,h+dy,z+Math.sin(u)*dx+Math.cos(u)*dz];
    const colors=[0x738d3e,0x88a54d,0x708c3f];
    b.orb(...q(-L*.40,0,.017),.077,.033,.056,colors[0],0,-u,0,true);
    b.orb(...q(0,.004,0),.078,.043,.061,colors[1],0,-u,0,true);
    b.orb(...q(L*.42,0,-.014),.077,.035,.057,colors[2],0,-u,0,true);
    b.beam(q(-L*.77,.013,.021),q(L*.78,.023,-.014),.009,0xa8b965,5);
    b.beam(q(L*.72,.006,-.009),q(L*1.11,.018,-.009),.011,0x60713a,5);
    if((i+j)%3===0)b.orb(...q(-.014,.043,.011),.010,.006,.007,0xe3dbb5,0,0,0,true);
   }
   meshes.push(b.build(16,'edamame two pods '+i));
  }
  // Bake to one mesh, one material. Prebuilt index views keep depletion visible in both renderers.
  const xyz=[],normal=[],rgb=[],screenRGB=[],idx=[],cut=[];
  for(const m of meshes){
   const g=m.geometry,o=xyz.length/3,p=g.attributes.position.array,norm=g.attributes.normal.array,c=g.attributes.color;
   xyz.push(...p);normal.push(...norm);rgb.push(...c.array);screenRGB.push(...c.displayRgb);
   for(const i of g.index.array)idx.push(o+i);
   cut.push(idx.length);g.dispose();
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geo.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
  const color=new T.Float32BufferAttribute(rgb,3);color.displayRgb=Float32Array.from(screenRGB);geo.setAttribute('color',color);
  const ix=Uint16Array.from(idx),slices=cut.map(end=>new T.BufferAttribute(ix.subarray(0,end),1));
  geo.setIndex(slices[n]);geo.computeBoundingSphere();
  const object=new T.Mesh(geo,meshes[0].material);for(let j=1;j<meshes.length;j++)meshes[j].material.dispose();
  object.userData.arenaVertexPalette=true;object.name=id;object.frustumCulled=false;
  let shown=n;
  function setRemaining(v){
   const k=Math.max(0,Math.min(n,Math.ceil(Number(v)||0)));
   if(k!==shown){shown=k;geo.setIndex(slices[k]);}
  }
  function dispose(){geo.dispose();object.material.dispose();}
  return {object,portionCount:n,action,setRemaining,dispose};
 }
 return {id,meta,action,create};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=OjiEdamame;
