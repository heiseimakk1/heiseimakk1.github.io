/* One full-case map avoids depending on repeatWrapping in v36 CPU fallback. */
'use strict';
const OjiRoomFloorAssets=(()=>{
 const tau=Math.PI*2, clamp=(v,l,h)=>Math.min(h,Math.max(l,v)), fp=v=>v-Math.floor(v);
 const defs=Object.freeze({
  'floor.grass':{base:0x617851,scale:1,roughness:.92},
  'floor.wood':{base:0xad7651,scale:1,roughness:.46},
  'floor.tatami':{base:0xacaa72,scale:1,roughness:.86},
  'floor.concrete':{base:0x9c9b8f,scale:1,roughness:.82},
  'floor.station-tile':{base:0xaca895,scale:1,roughness:.60},
  'floor.office-carpet':{base:0x566b70,scale:1,roughness:.96},
  'floor.red-carpet':{base:0x994650,scale:1,roughness:.88},
  'floor.marble':{base:0xd5c9bd,scale:1,roughness:.38},
  'floor.sand':{base:0xc7ac7b,scale:1,roughness:.91},
  'floor.dohyo':{base:0xb38d65,scale:1,roughness:.96}
 });
 const image=(id,size=512,seed=1307)=>{
  if(!Object.hasOwn(defs,id))throw Error('unknown floor ('+id+')');
  if(!Number.isInteger(size)||size<64||size>1024||size%64)throw Error('invalid floor size');
  const h=(x,y,s=0)=>{
   let v=Math.imul(x+487,0x1f3d5b79)^Math.imul(y+977,0x275b983f)^Math.imul(seed+s+89,0x165667b1);
   v=Math.imul(v^(v>>>16),0x7feb352d);v=Math.imul(v^(v>>>15),0x846ca68b);return ((v^(v>>>16))>>>0)/4294967296;
  };
  const norm=(x,n)=>(x%n+n)%n;
  const grid=(nx,ny,s)=>{
   const t=Float32Array.from({length:nx*ny},(_,i)=>h(i%nx,Math.floor(i/nx),s)-.5);
   return (u,v)=>{
    let x=u*nx,y=v*ny,ix=Math.floor(x),iy=Math.floor(y),a=x-ix,b=y-iy;
    a*=a*(3-2*a);b*=b*(3-2*b);
    const i0=norm(ix,nx),i1=norm(ix+1,nx),j0=norm(iy,ny)*nx,j1=norm(iy+1,ny)*nx;
    return (t[j0+i0]*(1-a)+t[j0+i1]*a)*(1-b)+(t[j1+i0]*(1-a)+t[j1+i1]*a)*b;
   };
  };
  const lumps=grid(8,9,11), crack=grid(20,23,26), detail=grid(64,64,34), filaments=grid(16,128,41);
  const rgb=defs[id].base, r0=rgb>>16,g0=rgb>>8&255,b0=rgb&255,a=new Uint8ClampedArray(4*size*size);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const u=(x+.5)/size,v=(y+.5)/size,i=4*(y*size+x);
   const c=lumps(u,v),q=crack(u,v),d=detail(u,v),n=h(x,y,67)-.5;
   let r=r0,g=g0,b=b0,l=0;
   if(id==='floor.grass'){
    const strands=Math.max(0,filaments(u+v*.31,v)*2)*8;
    l=24*c+11*q+18*d+9*n+strands;
    r+=12*q;g+=6*c;b-=11*d;
   }else if(id==='floor.wood'){
    const row=Math.floor(v*11), py=fp(v*11),shift=h(row,0,13)*.8;
    const col=Math.floor(u*4+shift),px=fp(u*4+shift);
    const grain=3.5*Math.sin(tau*(v*119+.6*Math.sin(u*6)+.45*Math.sin(u*13+row)));
    const core=h(row,col,51)-.5;
    const seam=py<.022||px<.021,lip=py<.042||px<.039;
    l=15*c+18*core+grain+11*filaments(u,v)+4*n+(seam?-27:lip?11:0);
    r+=9*core;b-=6*core;
   }else if(id==='floor.tatami'){
    const f=fp(u*3),edge=Math.min(f,1-f),s=fp(v*4),mat=h(Math.floor(u*3),Math.floor(v*4),92)-.5;
    if(edge<.038){
     r=37;g=53;b=45;l=4*c+7*n+3*Math.cos(tau*v*112)+5*Math.max(0,Math.cos(tau*v*48)*Math.cos(tau*u*139));
     if(edge>.029&&edge<.033)l+=9;
    }else{
     const p=v*size/3+.16*Math.sin(tau*u*12),weft=Math.sin(tau*p);
     l=10*c+4*q+15*filaments(u,v)+10*weft+8*mat+3*Math.cos(tau*u*92+Math.floor(p)*Math.PI)+4*n;
     if(s<.012)l-=25;r+=12*mat;b-=4*mat;
    }
   }else if(id==='floor.concrete'){
    l=20*c+9*q+12*d+14*n;
    r+=3*c;b-=3*c;
    if(n<-.45)l-=14;
    if(Math.abs(q+.067+v*.03)<.009&&u>.19&&v<.66)l-=11;
   }else if(id==='floor.station-tile'){
    const iu=Math.floor(u*12),j=Math.floor(v*13),du=Math.min(fp(u*12),1-fp(u*12)),dv=Math.min(fp(v*13),1-fp(v*13)),ed=Math.min(du,dv),noise=h(iu,j,71)-.5;
    l=8*c+17*noise+7*q+7*n+(ed<.028?-44:ed<.045?15:0);
    if(iu===8){
     r=177;g=138;b=57;
     const dot=Math.hypot(fp(u*60)-.5,fp(v*65)-.5);
     l+=dot<.24?(fp(u*60)<.5?15:-12):0;
    }
   }else if(id==='floor.office-carpet'){
    const stripe=Math.sin(tau*(Math.floor(u*12)%3)/3),sw=Math.round(v*8)*.19;
    l=13*c+14*q+18*n+7*Math.sin(tau*(u*107+sw))+9*stripe;
    if(Math.min(fp(u*8),fp(v*7))<.013)l-=9;
   }else if(id==='floor.red-carpet'){
    l=16*c+10*q+19*n+3*Math.sin(tau*(u*83+v*67));
    const edge=Math.min(u,1-u);if(edge>.070&&edge<.084){r=156;g=125;b=61;l+=6;}
    if(edge>.085&&edge<.09)l-=12;if(edge<.06){r-=15;g-=10;b-=8;}
   }else if(id==='floor.marble'){
    const flow=(u+v*.59)*10+c*1.3+q*.26,vein=Math.abs(Math.sin(flow)),fine=Math.abs(Math.sin(flow*2.41+.41));
    l=12*c+10*d+3*n-45*Math.exp(-vein*15)-14*Math.exp(-fine*19);
    g+=4*c;b+=5*c;
   }else if(id==='floor.sand'){
    l=22*c+8*q+18*d+12*n+5*Math.sin(tau*(v*21+c*.6+u*.13));
    if(n<-.47)l-=14;else if(n>.465)l+=17;
   }else if(id==='floor.dohyo'){
    const rad=Math.hypot((u-.5)*1.03,(v-.5)*1.15),band=Math.abs(rad-.304);
    l=19*c+8*q+10*d+11*n;
    if(band<.010){r=175;g=147;b=91;l+=16*Math.cos(450*Math.atan2(v-.5,u-.5))+4*n;}
    if(band<.014&&band>=.010)l-=20;
    if(Math.abs(v-.51)<.067&&(Math.abs(u-.445)<.006||Math.abs(u-.555)<.006)){r=222;g=204;b=167;}
   }
   a[i]=clamp(r+l,0,255);a[i+1]=clamp(g+l,0,255);a[i+2]=clamp(b+l,0,255);a[i+3]=255;
  }
  return a;
 };
 function create(T,id,{size=512,seed=1307,makeCanvas=document.createElement.bind(document,'canvas'),cpu=true}={}){
  const canvas=makeCanvas();canvas.width=canvas.height=size;const ctx=canvas.getContext('2d');
  const d=ctx.createImageData(size,size);d.data.set(image(id,size,seed));ctx.putImageData(d,0,0);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  if(cpu)map.pixels=d.data;
  return {map,estimatedResidentBytes:size*size*(cpu?4:0)+Math.round(size*size*4*4/3),id};
 }
 function fromImage(T,id,bitmap,{makeCanvas=document.createElement.bind(document,'canvas'),cpu=true}={}){
  if(!Object.hasOwn(defs,id)||!bitmap?.width||!bitmap?.height)throw Error('invalid baked floor');
  const w=bitmap.width,h=bitmap.height, map=new T.Texture(bitmap);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;map.needsUpdate=true;
  if(cpu){const c=makeCanvas();c.width=w;c.height=h;const ctx=c.getContext('2d');ctx.drawImage(bitmap,0,0,w,h);map.pixels=ctx.getImageData(0,0,w,h).data;}
  return {map,id,estimatedResidentBytes:w*h*(cpu?4:0)+Math.round(w*h*4*4/3)};
 }
 return {defs,image,create,fromImage};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=OjiRoomFloorAssets;
