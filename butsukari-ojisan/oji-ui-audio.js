/* Material-led UI cues. Original 32 kHz mono, no assets, no game RNG. */
const OjiUiAudio=(()=>{
 'use strict'
 const rate=32000,TAU=Math.PI*2;
 const events=Object.freeze(Object.fromEntries([
  ['uiBack','step',.082,.111],
  ['uiForward','step',.082,.117],
  ['uiGet','outcome',.155,.348],
  ['uiCoinAward','coinAward',.134,.316],
  ['uiDrawerOpen','drawer',.095,.143],
  ['uiDrawerClose','drawer',.095,.112],
  ['uiFold','focus',.048,.074],
  ['uiSelect','focus',.048,.056],
  ['uiConfirm','prompt',.095,.120],
  ['uiSuccess','outcome',.120,.254],
  ['uiReject','outcome',.240,.150],
  ['uiLevelUp','progress',.420,.535]
 ].map(([id,group,gap,span])=>[id,Object.freeze({id,group,gap,span})])));
 const has=k=>typeof k==='string'&&Object.hasOwn(events,k),runtime=new WeakMap(),cache=new Map()
 const clamp=(x,l,h)=>Math.min(h,Math.max(l,x));
 function admit(ctx,id,at){
  if(!has(id)||!Number.isFinite(at))return false;
  const e=events[id];
  let u=runtime.get(ctx);
  if(!u){u={groups:new Map(),last:new Map()};runtime.set(ctx,u)}
  const span=e.group==='outcome'?.120:e.gap;
  if(at-(u.groups.get(e.group)??-Infinity)<span||at-(u.last.get(id)??-Infinity)<e.gap)return false;
  u.groups.set(e.group,at);u.last.set(id,at);return true;
 }
 function mix(id){
  if(!has(id))return null;
  if(cache.has(id))return cache.get(id);
  const out=new Float32Array(Math.ceil(events[id].span*rate));let seed=0x7035b5;
  const t90=x=>clamp(x,0,1),fade=u=>u*u*(3-2*u);
  function layer(start,span,amount,fn,attack=.004,decay=1.7){
   const first=Math.round(rate*start),len=Math.min(out.length-first,Math.round(rate*span));
   for(let i=0;i<len;i++){
    const t=i/rate,u=i/Math.max(1,len-1),head=fade(t90(t/attack)),tail=(1-u)**decay;
    out[first+i]+=amount*head*tail*fn(t,u);
   }
  }
  function sine(start,span,initial,target,amount,h=.07,rise=.004,curve=1.9){
   let phase=0;
   layer(start,span,amount,(_,u)=>{
    phase+=TAU*(target+(initial-target)*(1-u)**3.6)/rate;
    return Math.sin(phase)+h*Math.sin(phase*2.011)+h*.21*Math.sin(phase*3.017);
   },rise,curve);
  }
  function grain(start,span,amount,lo,hi,rise=.005){
   let slow=0,fast=0;
   const f=1-Math.exp(-TAU*hi/rate),s=1-Math.exp(-TAU*lo/rate);
   layer(start,span,amount,t=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const n=seed/2147483648-1;
    slow+=s*(n-slow);fast+=f*(n-fast);
    return (fast-slow)*(.92+.08*Math.sin(t*954));
   },rise,2.2);
  }
  const vellum=(s,d,v)=>grain(s,d,v,650,4100,.010);
  const bevel=(s,f,d,v)=>{sine(s,d,f*1.03,f,v,.12,.004,2.1);sine(s+.007,d*.77,f*2.008,f*2,v*.19,.025,.006,2.6)};
  switch(id){
   case 'uiBack':
    grain(0,.038,.093,1200,4400,.006);sine(.005,.075,715,573,.086,.069,.006);
    sine(.031,.075,440,425,.085,.070,.009);break;
   case 'uiForward':
    grain(0,.047,.094,1460,4960,.006);sine(.003,.070,534,629,.075,.055,.005);
    bevel(.031,916,.078,.090);break;
   case 'uiGet':
    grain(0,.064,.062,1490,5120,.011);sine(.009,.190,292,262,.078,.094,.008);
    bevel(.016,783.99,.154,.127);bevel(.066,987.77,.148,.123);bevel(.122,1174.66,.219,.116);
    sine(.144,.191,1765,1760,.049,.032,.008);break;
   case 'uiCoinAward': {
    // Five closely spaced coin-on-coin strikes, then a soft metallic settle.
    // Non-harmonic plate modes + a small tactile contact, not a reward fanfare.
    const clicks=[[.003,932,.096,.090],[.046,1081,.088,.097],[.083,1259,.083,.104],
     [.115,1491,.084,.112],[.148,1779,.164,.125]];
    for(const [j,[s,f,d,v]] of clicks.entries()){
     grain(s,.028,.042+j*.004,1330+j*240,7410+j*370,.0018);
     sine(s+.002,d,f*1.020,f,v,.034,.0028,j===4?2.25:2.76);
     sine(s+.005,d*.68,f*2.407,f*2.392,v*.26,.018,.0024,3.22);
     sine(s+.006,d*.49,f*3.724,f*3.689,v*.112,.009,.0031,3.84);
    }
    sine(.151,.085,371,326,.043,.036,.006,3.1);
    sine(.168,.141,2703,2687,.031,.026,.009,2.6);
    break;
   }
   case 'uiDrawerOpen':
    vellum(0,.108,.102);sine(.003,.102,275,425,.109,.10,.013);bevel(.043,722,.083,.060);break;
   case 'uiDrawerClose':
    vellum(0,.071,.087);sine(.006,.081,486,295,.110,.078,.009);bevel(.036,301,.060,.047);break;
   case 'uiFold':
    grain(0,.027,.081,1040,4930,.0028);sine(.004,.052,676,450,.072,.061,.0038);
    grain(.025,.030,.061,840,3610,.003);sine(.026,.044,484,379,.065,.04,.004);break;
   case 'uiSelect':
    grain(0,.029,.066,1120,4700,.0022);sine(.001,.050,815,681,.084,.095,.0036);break;
   case 'uiConfirm':
    bevel(.003,578,.089,.114);bevel(.038,865,.071,.087);grain(.031,.049,.053,1120,3920,.005);break;
   case 'uiSuccess':
    grain(0,.065,.079,430,2830,.008);sine(.001,.127,199,137,.087,.106,.011);
    bevel(.040,661,.161,.115);bevel(.084,989,.156,.105);sine(.099,.142,1319,1318,.055,.033,.011);break;
   case 'uiReject':
    grain(0,.067,.073,561,2340,.008);sine(.007,.101,376,280,.114,.11,.011);
    sine(.051,.090,254,222,.053,.051,.013);break;
   case 'uiLevelUp':
    // Small warm brass motif, separate from the full win jingle.
    sine(.004,.223,251,220,.095,.13,.011);vellum(.017,.209,.076);
    for(const [j,f] of [440,554.365,659.255,880].entries())bevel(.049+j*.069,f,j===3?.270:.175,[.117,.111,.097,.102][j]);
    sine(.277,.212,1319,1318.51,.040,.045,.012);sine(.293,.229,1763,1760,.032,.048,.016);break;
  }
  for(let i=0;i<out.length;i++)out[i]=Math.tanh(out[i]*1.16)*.84;
  cache.set(id,out);return out;
 }
 return Object.freeze({rate,has,mix,admit,events});
})();

