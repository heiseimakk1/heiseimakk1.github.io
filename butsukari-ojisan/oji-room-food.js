/* Food displays. Interaction timings describe cosmetics, never character stats. */
'use strict';
const OjiRoomFoodAssets=(()=>{
 const TAU=2*Math.PI;
 const ink={black:0x292522,dish:0xc5b8a8,dishEdge:0xdcd3b5,blue:0x426478,soup:0xbb7435,oil:0xe9b761,
  noodle:0xedc885,red:0xc96047,brown:0x9e572d,char:0x46302b,roe:0xf18868,white:0xffedc9,
  green:0x60774d,lettuce:0x819857,amber:0xd98b26,amberDark:0xad6d25,amberPale:0xffcd67,foam:0xffefc4};
 const names=['food.ramen-giant','food.pizza-giant','food.beer-giant','food.taiyaki-giant','food.sashimi-giant','food.wagyu-giant'];
 const modes={
  'food.ramen-giant':{action:'slurp-group',maxGuests:6,approach:1.05,consumeEach:1,gestureSeconds:2.3,staggerSeconds:0,prop:null},
  'food.pizza-giant':{action:'carry-slice',maxGuests:3,approach:.88,consumeEach:1,gestureSeconds:1.15,staggerSeconds:0,prop:'pizza-wedge'},
  'food.beer-giant':{action:'sip-stagger',maxGuests:2,approach:.91,consumeEach:1,gestureSeconds:1.30,staggerSeconds:6.4,prop:null},
  'food.taiyaki-giant':{action:'tear-tail',maxGuests:3,approach:.89,consumeEach:1,gestureSeconds:1.2,staggerSeconds:0,prop:null},
  'food.sashimi-giant':{action:'pick-sashimi',maxGuests:4,approach:1.12,consumeEach:1,gestureSeconds:1.15,staggerSeconds:0,prop:null},
  'food.wagyu-giant':{action:'pick-steak',maxGuests:3,approach:.96,consumeEach:1,gestureSeconds:1.4,staggerSeconds:0,prop:null},
 };
 Object.values(modes).forEach(Object.freeze);Object.freeze(modes);
 const materials=typeof OjiRoomArt!=='undefined'?OjiRoomArt:null;
 function create(T,id,{art=materials}={}){
  if(!art||!names.includes(id))throw Error('unknown food: '+id);
  const root=new T.Group(),pieces=[],portion=art.foods[id].portions;
  root.name=id;
  const base=art.builder(T),p=Array.from({length:portion},()=>art.builder(T));
  const {box:B,orb:O,pipe:C,ring:R,beam:L,tri:F}=base;
  const at=(n,r,a)=>[r*Math.cos(a),n,r*Math.sin(a)];
  function plate(radius,edge=ink.blue){
   C(0,.042,0,radius*.92,.08,ink.dish,16,0,0,0,radius*.72);
   C(0,.091,0,radius*.83,.019,ink.dishEdge,16);
   R(0,.094,0,radius*.866,.038,edge,16);
  }
  function wedge(w,a,withPep=true){
   const {tri:f,beam:l,orb:o}=w, c=[0,.164,0],face=TAU/8*.97;
   for(let j=0;j<3;j++){
    const t0=a+face*j/3,t1=a+face*(j+1)/3,p0=at(.163,.759,t0),p1=at(.163,.759,t1);
    f([c,p1,p0],0xefc862);
    f([p0,p1,at(.102,.748,t1)],0xa86636);f([p0,at(.102,.748,t1),at(.102,.748,t0)],0xc27c44);
    l(at(.161,.73,t0),at(.161,.73,t1),.054,0xc28842,6);
   }
   if(withPep){
    for(let j=0;j<4;j++){
     const pos=at(.179,.29+j*.12,a+face*(.27+(j*37%5)*.12));
     o(...pos,.060,.016,.052,j%3?0xa94e42:0x6a733c,0,a,0,true);
    }
   }
  }
  switch(id){
  case 'food.ramen-giant':
   plate(.99);C(0,.33,0,.87,.55,0x383a3a,20,0,0,0,.49);R(0,.606,0,.844,.036,ink.dishEdge,20);
   R(0,.586,0,.832,.017,0xa24e46,18);C(0,.610,0,.779,.025,ink.soup,18);
   for(let i=0;i<6;i++){
    const h=p[i],a=i*TAU/6;
    for(let j=0;j<4;j++){
     const x0=Math.cos(a)*(.20+j*.043),z0=Math.sin(a)*(.20+j*.043);
     for(let k=0;k<4;k++){
      const mk=(n)=>[x0+Math.cos(a+n*.93)*(.11+j*.014),.580+.010*Math.sin(n),z0+Math.sin(a+n*.93)*(.10+j*.022)];
      h.beam(mk(k),mk(k+1),.019+j*.001,j%2?ink.noodle:ink.oil,4);
     }
    }
    const [x,,z]=at(0,.549,a+.15), [xt,,zt]=at(0,.60,a-.14);
    if(i%3===1){h.orb(x,.599,z,.113,.05,.087,ink.white,0,a+.08,0);h.orb(x,.642,z,.043,.011,.045,ink.oil,0,a,0);}
    else if(i%3===0){h.orb(x,.590,z,.116,.027,.155,ink.brown,.10,a,0);h.orb(x,.612,z,.075,.012,.108,ink.red,0,a,0);}
    else h.box(x,.628,z,.139,.243,.015,0x313f2b,.006,-.39,a,0);
    for(let l=0;l<3;l++)h.orb(xt+l*.019,.592,zt-l*.04,.031,.013,.016,ink.lettuce,0,a,0,true);
   }
   break;
  case 'food.pizza-giant':
   C(0,.045,0,.84,.07,0x8c674e,16,0,0,0,.80);R(0,.087,0,.805,.019,0xb28e64,18);
   for(let i=0;i<8;i++)wedge(p[i],i*TAU/8);
   break;
  case 'food.beer-giant':
   C(0,.083,0,.46,.16,0xc19358,14,0,0,0,.44);
   C(0,.385,0,.474,.61,ink.amber,14,0,0,0,.42);
   C(0,.675,0,.49,.035,ink.amberPale,14);
   for(let i=0;i<17;i++){
    const a=i*TAU/17,r=.402;C(Math.cos(a)*r,.363,Math.sin(a)*r,.014,.46,i%2?ink.amberPale:ink.amberDark,6);
   }
   for(let i=0;i<10;i++){
    const f=(j)=>[.438+.255*Math.sin(j*Math.PI/10),.388+.254*Math.cos(j*Math.PI/10),0];
    L(f(i),f(i+1),.051,i%2?ink.amberPale:0xe4bb78,8);
   }
   for(let i=0;i<4;i++){
    const a=i*TAU/4;
    p[i].orb(Math.cos(a)*.158,.702,Math.sin(a)*.158,.34,.078,.29,ink.foam,0,a,0,false);
   }
   for(const x of [-.16,-.09,.11,.18])B(x,.415,.413,.043,.157,.016,0xffd283,.007,0,0,-.06);
   break;
  case 'food.taiyaki-giant':
   plate(.93,ink.brown);
   for(let i=0;i<5;i++){
    const h=p[i],x=-.55+i*.258;
    h.orb(x,.172,0,.25,.075,i===0?.24:i===4?.201:.29,i%2?0xc78646:0xd29648,0,0,0,true);
    for(let z of [-.13,-.037,.05,.138])h.orb(x,.233-Math.abs(z)*.13,z,.017,.009,.052,0xab6833,0,.46,0,true);
    if(i===0){h.orb(x-.095,.23,.074,.039,.015,.032,ink.char);h.beam([x-.19,.196,-.044],[x-.13,.198,-.116],.012,ink.brown);}
    if(i===4){h.tri([[x,.173,0],[x+.25,.177,-.23],[x+.24,.175,.23]],0xca8845);h.beam([x+.08,.195,0],[x+.242,.184,.17],.012,ink.brown);}
   }
   break;
  case 'food.sashimi-giant':
   B(0,.106,0,1.73,.10,.68,0x7a4729,.064);O(0,.203,0,.87,.075,.42,0x9d643e);
   for(const z of [-.37,.37])L([-.78,.25,z],[.72,.24,z],.027,0xca8853);
   for(const x of [-.78,.78])O(x,.289,0,.17,.11,.19,0x966241,0,0,0,true);
   for(let i=0;i<8;i++){
    const h=p[i],x=-.61+i%4*.40,z=(i<4?-.138:.147);
    const col=[0xe17462,0xe8a07e,0xc65256,0xf0c191][i%4];
    h.box(x,.281,z,.248,.095,.157,col,.042,.21,.26,0);
    for(let j=0;j<3;j++)h.beam([x-.088+j*.065,.329,z-.061],[x-.052+j*.065,.335,z+.052],.005,i%4===2?0xd77571:0xf7dcb2,5);
    h.orb(x+.108,.259,z+.059,.091,.025,.064,ink.green,0,.6,0,true);
   }
   break;
  case 'food.wagyu-giant':
   plate(.91,0x454442);
   for(let i=0;i<5;i++){
    const h=p[i],x=-.51+i*.229,z=.08*Math.sin(i);
    h.box(x,.204,z,.26,.165,.62-i*.036,0x533a2f,.056,0,-.10,.032);
    h.box(x,.29,z,.227,.027,.54-i*.031,0x995e38,.033,0,-.10,.032);
    for(let j=0;j<4;j++)h.beam([x-.10,.302,z-.18+j*.10],[x+.09,.309,z-.165+j*.104],.008,0x462e26,5);
   }
   O(.58,.157,.26,.081,.04,.053,ink.green,0,0,0,true);O(.66,.17,.19,.075,.055,.048,0xa95239,0,0,0,true);
   break;
  }
  const parent=root;
  parent.add(base.build(id==='food.beer-giant'?40:22,id+' base'));
  p.forEach((b,i)=>{const m=b.build(id==='food.beer-giant'?38:22,id+' portion '+i);if(id==='food.ramen-giant')m.position.y=.069;parent.add(m);pieces.push(m);});
  let shown=portion;
  const setRemaining=(rem)=>{
   const n=Math.max(0,Math.min(portion,Math.ceil(Number(rem)||0)));
   if(n===shown)return;shown=n;
   for(let i=0;i<pieces.length;i++)pieces[i].visible=i<n;
  };
  return {object:parent,portionCount:portion,action:modes[id],setRemaining,pieces};
 }
 function carry(T,id,{art=materials}={}){
  if(id!=='food.pizza-giant'||!art)return null;
  const {tri:F,orb:O,beam:L,build}=art.builder(T);
  F([[0,.02,0],[.036,.02,.22],[-.087,.02,.20]],0xefc862);
  L([.036,.022,.22],[-.087,.022,.20],.023,0xb7743d,6);
  O(-.017,.027,.136,.021,.007,.019,0xa94e42,0,0,0,true);
  return build(16,'pizza carry wedge');
 }
 return {modes,create,carry};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=OjiRoomFoodAssets;
