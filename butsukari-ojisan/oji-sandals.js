const OjiSandals=(()=>{
 function vessel(T,parent,rings,color,segments=20){
  const p=[],idx=[];
  for(let j=0;j<rings.length;j++){
   const [z,x0,rx,y0,ry]=rings[j];
   for(let i=0;i<segments;i++){
    const a=2*Math.PI*i/segments;
    p.push(x0+Math.sign(Math.cos(a))*Math.abs(Math.cos(a))**.89*rx,y0+Math.sin(a)*ry,z);
    if(j){const k=j*segments+i,q=j*segments+(i+1)%segments;
      idx.push(k,q,k-segments,q,q-segments,k-segments);}
   }
  }
  const g=new T.BufferGeometry(),col=new T.MeshLambertMaterial({color,side:T.DoubleSide});
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();
  const mesh=new T.Mesh(g,col);mesh.frustumCulled=false;parent.add(mesh);return mesh;
 }
 function panel(T,parent,offset,rows,col,soft){
  const p=[],idx=[],count=7;
  for(let i=0;i<count;i++){
   const t=i/(count-1),x=-.077+t*.154,arch=-.064+.132*Math.sin(Math.PI*t)**.36;
   for(let j=0;j<2;j++)p.push(x,arch+soft*Math.sin(Math.PI*t),offset+rows[j]-.008*Math.cos(t*Math.PI));
   if(i){const a=i*2;idx.push(a-2,a-1,a,a-1,a+1,a)}
  }
  const g=new T.BufferGeometry(),m=new T.MeshLambertMaterial({color:col,side:T.DoubleSide});
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();
  const mesh=new T.Mesh(g,m);parent.add(mesh);mesh.frustumCulled=false;return mesh;
 }
 function fit(T,m,skin,id){
  const yukata=id==='outfit.yukata',zori=id==='outfit.samue';if(!yukata&&!zori&&id!=='outfit.mall')return false;
  const unique=[];
  for(const {ankle,j} of m.parts){
   const n=m.mini?11:20,x=j*.006;
   unique.push(vessel(T,ankle,[[-.090,x,.016,-.099,.009],[-.074,x,.058,-.099,.015],[-.040,x,.072,-.100,.017],[.085,0,.078,-.100,.017],[.17,-x,.085,-.099,.018],[.233,-x,.080,-.098,.017],[.267,-x,.055,-.097,.014],[.279,-x,.004,-.095,.006]],yukata?0x755233:zori?0x8c7d51:0x514737,n));
   unique.push(vessel(T,ankle,[[-.085,x,.015,-.057,.020],[-.064,x,.051,-.046,.049],[-.021,x,.060,-.020,.084],[.033,x,.063,-.023,.087],[.098,-x,.072,-.042,.068],[.172,-x,.078,-.052,.044],[.222,-x,.074,-.058,.030],[.255,-x*1.5,.046,-.058,.019],[.270,-x*1.8,.006,-.058,.011]],skin,n));
   unique.push(panel(T,ankle,.108,[-.019,.054],yukata?0x283740:0x403a33,-.001));
   unique.push(panel(T,ankle,.109,[.043,.048],yukata?0x758a8d:0xb5a087,.003));
   if(!yukata&&!zori)unique.push(panel(T,ankle,-.021,[-.028,.021],0x514945,.040));
   if(zori){unique.push(panel(T,ankle,.146,[-.015,.008],0x384353,-.012));}
   if(yukata){
    // Ryokan slippers: covered front and open heel, with visible lip and quiet fabric finish.
    unique.push(vessel(T,ankle,[[.100,-x,.070,-.054,.054],[.136,-x,.077,-.057,.063],[.183,-x,.087,-.062,.049],[.232,-x,.084,-.068,.039],[.265,-x,.060,-.072,.029],[.280,-x,.006,-.076,.016]],0x354c59,n));
    unique.push(panel(T,ankle,.113,[-.014,.004],0x8e9a90,.014));
   }
  }
  m.wardrobeSandals={dispose(){for(const mesh of unique)mesh.material.dispose()}};return true;
 }
 return Object.freeze({fit});
})();

