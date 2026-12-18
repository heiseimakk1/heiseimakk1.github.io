/* Preserve the authored cloth and trim it at an exact local-y hem plane. */
const OjiHems=(()=>{
 const hems=Object.freeze({'outfit.mall':[-.719,0x727b69],'outfit.aloha':[-.464,0xc4bca4]});
 function cut(rest,uv,ix,level,keepBelow=false){
  const split=new Map(),edges=[],stitch=[],out=[],uvNew=[...uv],base=rest.length/3;
  const y=i=>rest[3*i+1];
  function intersect(a,b){
   if(a>b)[a,b]=[b,a];
   const k=a+':'+b,old=split.get(k);if(old!==undefined)return old;
   const r=(level-y(a))/(y(b)-y(a)),j=base+edges.length;
   edges.push([a,b,r]);split.set(k,j);
   uvNew.push(uv[2*a]+r*(uv[2*b]-uv[2*a]),uv[2*a+1]+r*(uv[2*b+1]-uv[2*a+1]));
   return j;
  }
  for(let i=0;i<ix.length;i+=3){
   const v=[ix[i],ix[i+1],ix[i+2]],a=[],seam=[];
   for(let j=0;j<3;j++){
    const p=v[j],q=v[(j+1)%3],kp=keepBelow?y(p)<=level:y(p)>=level,kq=keepBelow?y(q)<=level:y(q)>=level;
    if(kp)a.push(p);if(kp!==kq){const r=intersect(p,q);a.push(r);seam.push(r)}
   }
   for(let j=1;j+1<a.length;j++)out.push(a[0],a[j],a[j+1]);
   if(seam.length===2)stitch.push(seam);
  }
  return {edges,base,stitch,uv:Float32Array.from(uvNew),ix:Uint16Array.from(out),coords:new Float32Array((base+edges.length)*3)};
 }
 function finish(T,m,skin,h,form,wide){
  const top=h[0]+.518+.049,k=.55+.45*wide;
  for(const {knee,j} of m.parts){
   const levels=[[-.462,.057*k,.051*k,.009,-j*.008],[-.402,.064*k,.059*k,-.002,-j*.002],[-.32,.076*k,.071*k,-.037,-j*.006],[-.23,.085*k,.078*k,-.029,-j*.006],[-.12,.088*k,.087*k,-.009,-j*.003],[-.033,.086*k,.089*k,.019,0], [.15,.087*k,.097*k,.018,0]];
   let end=levels.findIndex(a=>a[0]>=top);
   if(end<1)end=1;
   const a=levels[end-1],b=levels[end],q=(top-a[0])/(b[0]-a[0]);
   const cap=a.map((v,i)=>v+q*(b[i]-v));cap[1]*=.89;cap[2]*=.89;
   form(knee,skin,[...levels.slice(0,end),cap],m.mini?11:16,.91);
  }
  return h[1];
 }
 function createCuff(T,root,data,color){
  const pos=new Float32Array(data.stitch.length*4*3),g=new T.BufferGeometry(),ind=[];
  for(let i=0;i<data.stitch.length;i++){const b=i*4;ind.push(b,b+1,b+2,b+1,b+3,b+2)}
  g.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));g.setIndex(ind);
  const material=new T.MeshLambertMaterial({color,side:T.DoubleSide,flatShading:true}),mesh=new T.Mesh(g,material);
  mesh.frustumCulled=false;root.add(mesh);
  return {update(coords){
   for(let i=0;i<data.stitch.length;i++){
    const [a,b]=data.stitch[i];
    for(let j=0;j<4;j++){
     const k=(j%2?b:a)*3,l=i*12+j*3,x=coords[k],y=coords[k+1],z=coords[k+2],leg=Math.sign(x||1)*.148;
     pos[l]=j<2?x:x*.93+leg*.07;pos[l+1]=j<2?y+.002:y-.030;pos[l+2]=j<2?z:z*.93;
    }
   }
   g.attributes.position.needsUpdate=true;g.computeVertexNormals();
  },dispose(){material.dispose()}};
 }
 function update(c){
  for(let i=0;i<c.edges.length;i++){
   const [a,b,x]=c.edges[i],z=(c.base+i)*3;
   for(let j=0;j<3;j++)c.coords[z+j]=c.coords[3*a+j]+x*(c.coords[3*b+j]-c.coords[3*a+j]);
  }
 }
 return Object.freeze({hems,cut,finish,createCuff,update});
})();

