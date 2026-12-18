/* Standard outfits v1: six original skinned families, appearance-only. */
const OjisanWardrobe=(()=>{
const rows=[
 ['rumpled-suit',0,[51,56,61],'slub',[49,51,53]],
 ['elite-stripe',0,[42,54,75],'pinstripe',[38,48,65]],
 ['coolbiz',2,[210,222,231],'oxford',[54,62,75]],
 ['showa-double',0,[88,61,63],'chalk',[73,68,67]],
 ['tech-black',4,[36,37,40],'rib',[44,53,66]],
 ['knit-check',2,[162,151,115],'tartan',[69,64,63]],
 ['station-office',2,[175,189,203],'stripe',[69,66,66]],
 ['bubble',0,[84,66,111],'chalk',[71,56,85]],
 ['weekend-polo',5,[78,116,156],'rugby',[154,133,93]],
 ['mall',2,[148,148,144],'slub',[106,120,99]],
 ['day-drink',2,[224,220,206],'rib',[161,163,145],'stripe'],
 ['walking',5,[49,102,103],'track',[52,83,82]],
 ['golf',5,[175,84,111],'argyle',[143,136,114],'check'],
 ['fishing',4,[128,122,81],'canvas',[84,84,61]],
 ['hiking',4,[167,83,47],'panel',[52,69,85]],
 ['aloha',5,[46,131,119],'aloha',[196,188,165]],
 ['leather',4,[58,53,57],'leather',[60,83,112]],
 ['racecourse',4,[121,64,50],'slub',[77,76,75]],
 ['foreman',1,[98,124,142],'canvas',[99,109,117]],
 ['workshop',1,[106,128,116],'workshop',[86,93,82]],
 ['security',4,[47,60,92],'reflect',[45,57,78]],
 ['taxi',0,[105,71,85],'pinstripe',[62,62,75]],
 ['market',4,[69,93,67],'stripe',[68,67,53]],
 ['ramen-shop',2,[48,48,46],'canvas',[54,53,53]],
 ['chef',2,[214,210,196],'oxford',[48,48,49]],
 ['gym-teacher',4,[99,117,123],'canvas',[64,75,81],'canvas'],
 ['professor',4,[115,95,73],'tweed',[112,83,62],'cord'],
 ['samue',4,[49,75,96],'slub',[44,66,85]],
 ['sauna',5,[170,132,105],'stripe',[61,77,93],'canvas'],
 ['yukata',2,[174,188,198],'yukata',[137,141,153]],
];
const catalog=Object.freeze(Object.fromEntries(rows.map(([k,family,cloth,pattern,trouser,lowerPattern])=>['outfit.'+k,Object.freeze({family,cloth:Object.freeze(cloth),pattern,trouser:Object.freeze(trouser),lowerPattern})])));
const own=(x,k)=>Object.prototype.hasOwnProperty.call(x,k);
const wrap=catalog['outfit.yukata'],coat=Object.freeze({...wrap,family:4});
const get=id=>id==='outfit.yukata'&&typeof OjiWrap!=='undefined'?coat:typeof id==='string'&&own(catalog,id)?catalog[id]:null;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const ramp=(x,a,b)=>{const z=clamp((x-a)/(b-a),0,1);return z*z*(3-2*z)};
const f=x=>x-Math.floor(x);
const line=(x,w)=>1-ramp(Math.abs(f(x+.5)-.5),w,w+.047);
function motif(k,u,v){
 const x=u+Math.sin(v*20)*.002,y=v+Math.sin(u*19)*.001;
 const warp=1.1*Math.sin(x*521+y*4)*Math.cos(y*682);
 switch(k){
 case 'pinstripe':return [26*line(x*42,.024)+warp,0,0];
 case 'chalk':return [17*line(x*28,.05)+warp,0,0];
 case 'stripe':return [13*line(x*26,.14)+warp,0,0];
 case 'oxford':return [2.4*Math.sin(x*637)*Math.cos(y*514)+warp,0,0];
 case 'slub':return [2.8*Math.sin(x*78+y*13)+warp,1,0];
 case 'canvas':return [2.9*Math.sin(x*390+y*387)+warp,0,0];
 case 'rib':return [4.3*Math.sin(x*385)+warp,0,0];
 case 'cord':return [8.4*Math.sin(x*260)+warp,1,0];
 case 'tartan':{const xx=line(x*14,.24),yy=line(y*12,.21),grid=line(x*27,.065)+line(y*24,.065);return [-31*xx-22*yy+13*grid+warp,14*xx-9*yy,-8*xx+11*yy];}
 case 'check':return [16*(line(x*13,.10)+line(y*12,.10)) - 9*line(x*26,.16)*line(y*24,.16)+warp,3,0];
 case 'tweed':return [3.2*Math.sin((x*119+(f(y*88)<.5?y:-y)*43)*6.283)+1.8*line(y*88,.12)+warp,1,0];
 case 'rugby':return [(f(y*8)<.36?31:-10)+warp,3,1];
 case 'argyle':return [-15+24*line((x+y)*11,.17)+20*line((x-y)*11,.12)+warp,1,-4];
 case 'training-knit':return [2.4*Math.sin(x*223)*Math.cos(y*237)+warp,0,0];
 case 'track':return [22*line(x*6,.065)+warp,3,0];
 case 'leather':return [1.9*Math.sin(x*593+y*51)*Math.sin(y*433)+6*(Math.sin((x+y)*93)> .91)+warp,0,1];
 case 'panel':return [24*line(y*3,.17)+warp,9,0];
 case 'reflect':return [40*line(y*5,.12)+warp,13,0];
 case 'workshop':return [-21*ramp(Math.sin(x*34+y*39)*Math.cos(y*63),.59,.97)+warp,2,-2];
 case 'aloha':{const a=f(x*12+y*2)-.5,b=f(y*10)-.5,t=Math.atan2(a,b),rad=Math.hypot(a,b),flower=(1-ramp(rad,.13,.16+.081*Math.cos(t*5))),leaf=(1-ramp(Math.abs(a+b*.68+.24),.034,.064))*ramp(b,-.32,.12);return [76*flower+33*leaf+warp,-31*flower+14*leaf,8*flower];}
 case 'yukata':return [15*line(x*30,.09)+18*line((x+y)*6,.04)+warp,0,5];
 default:return [warp,0,0];
 }
}
const refs=[52,114,200,50,75,100];
function pants(style,u,v){
 switch(style){
 case 0:return ramp(v,.48,.58)*(1-ramp(u,.62,.69));
 case 1:return 0; // Work overalls are one continuous garment.
 case 2:return ramp(v,.417,.465)*(1-ramp(u,.68,.73));
 case 3:return (1-ramp(v,.385,.44))*(1-ramp(u,.57,.65));
 case 4:return ramp(v,.522,.552)*(1-ramp(u,.63,.69));
 case 5:return ramp(v,.45,.48)*(1-ramp(u,.69,.73));
 default:return 0;
 }
}
const knitVestUV=(()=>{const code=atob('/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/AQW/PzwGlgW/PyECg8GVAYHBgsG/PyIBhMGUAYTBvwQBvx0BhMKSAYTCpAOaA78dAYXBkgGEwqQHkge/HQKEwpABhcGlAYXCkAKFwb8dAoXBjwKEwqUBhsKNAobCvx4BhsGOAYXCpQKHwYsCh8G/HwGGwY0BhsGmAojCiAKIwb8fAobBjAGGwacBicKGAonBvx8Ch8GKAYbCpwGKwoMCi8G/HwKHwYkBh8KnAYzEi8K/IAGIwYgBh8GoAozBjcK/IAGJwYYBiMGoAprBvyACicGFAYnBqAKawb8gAorBgwKJwqcCmsG/IAKLwYIBisKnAprCvx4CjMGBAYzCpgKawr8eAo3CjMKmAZvCvx0CncKkApzCvxsDnsKjApzCvxoDoMKhAp7CvxgDocOfA57CvxcDo8OeAqDCvxUDpcOcAqHDvxMDp8OaAqPCvxIDqcOZAqTCvxACtMGRAqbCvwkBvNACqMGRA7Q90SrPBJoDmD3RKs8CnQKYPdEq/wk90in/CT7RKf8JPtEp/wk+0ij/CT7SKP8JPtIo/wk+0if/Cj7SJ/8KPtIn/wo+0if/Cj7SJ/8KPtIn/wo+0if/Cj7SJ/8KPtIn/wo+0if/Cj7SJ/8KPtEp/wo90Sn/ChbOmdEp/woE+ZEp/woHsAWSKb8/GRm/Pz8/Pz8/Pz8/Pz8/CAW/PyEEmAe/Px8EmwS/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/IgKhA6UCvz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/A=='),m=new Uint8Array(192*192);let i=0;
 for(let j=0;j<code.length;j++){const v=code.charCodeAt(j);m.fill(v&3,i,i+(v>>2));i+=v>>2}
 if(i!==m.length)throw Error('knit mesh UV mask');return m;})();
const trouserIslands=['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','/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v6mByoNJAnSDyYZEBXKFyQ/oA0QIyQ/nkEiQZ5DIEOaRSBDmkccRZpHHEeYRxxJlkkaSZRLGE2STRZPkE8SU45RDleMUwpXilkGV4pbBleKWwZVjFsIU45ZCFOQVwhTklUIUZRVCk+WUQxPllEMT5hPDE+YTw5NmE8OS5xNDkucSxJJnEsSSZ5JEkmeSRJHoEkURaJHFEWiRRZFokUWRaJFGEOkQxhDpEEaQ6RBHEGkQRxBpEEcQaRBHkGiPyBBoj8gQaI/IEGiPyBBoj8iP6Q9Ij+kPSI9pj0iPaY9Ij2mPSI9pj0iPaY9Ij2oOyI9qDsiPag7Ij2oOyI9qDsiPag7JDuoOyQ7qjkkO6o5JDmsOSQpvDkkEdYDChEIESgF/v4G','/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v6GBTgJPAe0DTQVKhGsEzIjEh+kGTJTagkqIzBTaFcuV2ZZLFdmWSxXZlksV2ZbKFtiXShbYl8mXWBfJGFeXyRhXmEiY1pjIGdYZR5nWGcabVRpFnFSaxRxUm0Qc1BxDHNOdwhzTncKc0x5CnFQdwxvUnUMb1J1DG1WcwxtWHEMbVhxDmtabw5rWm8OaV5tDmlebRBnYGkSZ2BpEmdiZxRlYmcUY2RnFGNmZRRjZmMYYWZjGGFoYRhhaGEaXWphGl1sXxpdbF0cXWxdHltuWx5bblseW25bHltuWSJZblkiWXBXIllwVyRXcFUmV3BVJldwVShVcFUoVXBVKFVwUypVcFMsVW5TLFVuUyxTcFMsU3BTLFNwUyxTclEuUXJRLlFyUS5RclEuUXJRLlFyUS5RdE8uUXRPLlF0Ty5RdE8uUXRPLlF0Ty5RdE8uUXZNLlF2TS5Rdk0uUXZNME92TTBPdk0wT3ZNME16SzA/iEswHxIDlEsyFbJHNgn+/v4a'].map(encoded=>{
 const b=atob(encoded),arr=new Uint8Array(160*160);let pos=0;
 for(let i=0;i<b.length;i++){const x=b.charCodeAt(i),n=x>>1;if(x&1)arr.fill(1,pos,pos+n);pos+=n}
 if(pos!==arr.length)throw Error('trouser UV mask');return arr
});
function paint(bytes,w,h,n,id,mask,swatch=null){
 const d=get(id);if(!d||n!==2+d.family)return false;
 const style=d.family,prior=style===5||style===2?new Uint8ClampedArray(bytes):bytes,
  track=id==='outfit.gym-teacher',sauna=id==='outfit.sauna',climb=id==='outfit.hiking';
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=(x+y*w)*4;let r=bytes[i],g=bytes[i+1],b=bytes[i+2];
  const u=(x+.5)/w,v=(y+.5)/h,
   customLower=track||sauna||id==='outfit.day-drink',
   Island=!customLower&&!!trouserIslands[style]?.[Math.floor(v*160)*160+Math.floor(u*160)],
   pane=track?ramp(v,.548,.566)*(1-ramp(u,.595,.615)):
    sauna?ramp(v,.402,.425)*(1-ramp(u,.786,.818)):customLower?pants(style,u,v):style===1?0:Number(Island),lower=pane>.5;
  // Restore blue textile under inherited orange piping on the upper atlas only.
  // Keep the original stock clothing and separately-authored outfit details unchanged.
  if(style===5&&id!=='outfit.gym-teacher'&&id!=='outfit.sauna'&&v<.401&&r>b+18&&r>g+9&&g>b+8){
   let sumR=0,sumG=0,sumB=0,count=0;
   for(const d of [3,6,10,16,24]){
    for(const [dx,dy] of [[d,0],[-d,0],[0,d],[0,-d],[d,d],[-d,d],[d,-d],[-d,-d]]){
     const X=x+dx,Y=y+dy;if(X<0||X>=w||Y<0||Y>=h||Y/h>=.404)continue;
     const q=(X+Y*w)*4,R=prior[q],G=prior[q+1],B=prior[q+2];
     if(B>R+23&&B>G+9){sumR+=R;sumG+=G;sumB+=B;count++}
    }
    if(count>=4)break;
   }
   if(count){r=sumR/count;g=sumG/count;b=sumB/count}
   else{r=37;g=70;b=114}
   bytes[i]=r;bytes[i+1]=g;bytes[i+2]=b;
  }
  // Only this protected chest-print ROI: inpaint logo using neighboring blue textile sampled outside the badge.
  if(id==='outfit.walking'){
   // The source shirt has a circular crest. Its blue outer ring evaded the
   // old warm-ink mask. Only this chest island receives complete textile inpaint.
   const rho=Math.hypot((u-.557)/.072,(v-.166)/.069);
   if(rho<1.035){
    const l=(Math.floor(w*.480)+y*w)*4,R=(Math.floor(w*.638)+y*w)*4;
    const t=ramp(u,.480,.638),a=1-ramp(rho,.877,1.035),
      co=k=>prior[l+k]*(1-t)+prior[R+k]*t;
    const fiber=Math.sin(x*1.949+y*.711)*.63+Math.sin(x*.38-y*1.69)*.34;
    r+=(co(0)+fiber-r)*a;g+=(co(1)+fiber-g)*a;b+=(co(2)+fiber-b)*a;
    bytes[i]=r;bytes[i+1]=g;bytes[i+2]=b;
   }
  }
  if(style===5&&id!=='outfit.walking'&&u>.490&&u<.729&&v>.090&&v<.282&&(r>b*.76||r>68&&g>b*.85)){
   const offset=(Math.floor(w*.475)+y*w)*4;
   r=.77*prior[offset]+.23*r;g=.77*prior[offset+1]+.23*g;b=.77*prior[offset+2]+.23*b;
   bytes[i]=r;bytes[i+1]=g;bytes[i+2]=b;
  }
  if(style===2){
   // Remove the inherited atlas brand only inside its three print islands;
   // reconstruct the underlying cloth value from local side/top/bottom edges.
   const roi=u>.440&&u<.622&&v>.126&&v<.205?[.440,.622,.126,.205]:u>.190&&u<.291&&v>.120&&v<.166?[.190,.291,.120,.166]:u>.733&&u<.757&&v>.153&&v<.181?[.733,.757,.153,.181]:null;
   if(roi){
    const [a,rgt,c,d]=roi,fx=(u-a)/(rgt-a),fy=(v-c)/(d-c),l=(y*w+Math.floor(w*a))*4,R=(y*w+Math.floor(w*rgt))*4,U=(Math.floor(h*c)*w+x)*4,V=(Math.floor(h*d)*w+x)*4;
    const reconstruct=k=>.63*(prior[l+k]*(1-fx)+prior[R+k]*fx)+.37*(prior[U+k]*(1-fy)+prior[V+k]*fy);
    const fader=Math.min(1,fx*10,(1-fx)*10,fy*10,(1-fy)*10);
    r+=(reconstruct(0)-r)*fader;g+=(reconstruct(1)-g)*fader;b+=(reconstruct(2)-b)*fader;
    bytes[i]=r;bytes[i+1]=g;bytes[i+2]=b;
   }
  }
  if(id==='outfit.knit-check'){
   const k=knitVestUV[Math.floor(v*192)*192+Math.floor(u*192)];
   if(k){
    const l=.2126*r+.7152*g+.0722*b,gain=clamp((l/195)**.78,.40,1.34);
    const grain=2.2*Math.sin(u*1127)*Math.cos(v*913)+1.8*Math.sin(v*767+u*23);
    const co=k===2?[116,91,57]:[91,75,52],alpha=k===2?.96:.98;
    bytes[i]=r+(co[0]*gain+grain-r)*alpha;bytes[i+1]=g+(co[1]*gain+grain-g)*alpha;bytes[i+2]=b+(co[2]*gain+grain-b)*alpha;
    continue;
   }
  }
  let l=(.2126*r+.7152*g+.0722*b);
  // Style 4 has old pinstripe sleeve islands; remove the warm print from the tracksuit/hiking jacket.
  if(!lower&&(track||climb)&&r>g*1.17&&r>b*1.08)l=.68*l+.32*(g+b)*.5;
  const accurate=track||sauna;
  // Cover complete sewn UV islands without leaking source denim at shadow/side seams.
  const ink=Island?1:lower?accurate?pane:pane*ramp(l,15,36)*(1-ramp(l,165,193))*.91:
    (track?ramp(l,5,15):climb?Math.max(mask(style,u,v,r,g,b),ramp(l,10,28)*.98):mask(style,u,v,r,g,b)*.96)*(1-pane);
  if(ink<.008)continue;
  const pal=lower?(track&&swatch?swatch.map((x,i)=>Math.round(x*[.86,.84,.82][i])):d.trouser):swatch||d.cloth;
  const gain=track?clamp(.93+(l-(lower?74:60))*(lower?.0045:.00325),.66,1.25):
   sauna&&lower?clamp(.94+(l-77)*.006,.60,1.31):clamp((l/(lower?(style===0?55:105):refs[style]))**.84,.33,1.57);
  const [a0,a1,a2]=motif(lower?d.lowerPattern:d.pattern,u,v);
  bytes[i]=r+(pal[0]*gain+a0*gain-r)*ink;
  bytes[i+1]=g+(pal[1]*gain+(a0+a1)*gain-g)*ink;
  bytes[i+2]=b+(pal[2]*gain+(a0+a2)*gain-b)*ink;
 }
 return true;
}
return Object.freeze({catalog,get,paint});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=OjisanWardrobe;

