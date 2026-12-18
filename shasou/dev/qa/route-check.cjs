// Hand-off only: run the trusted local game, no remote scripts. Node 20+; no npm modules.
// This is a route smoke test using a stub DOM, not browser or visual verification.
const vm=require('vm'),fs=require('fs'),assert=require('assert').strict;
const noop=()=>{};
const D={};let mk=(o={})=>new Proxy(o,{get(a,k){if(k in a)return a[k]; if(k==='then')return;return noop}});
const ctx=mk({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createLinearGradient:()=>mk(),createRadialGradient:()=>mk(),measureText:()=>({width:20})});
const el=()=>mk({childNodes:[],nodeType:1,tagName:'DIV',classList:mk({contains:()=>true}),getContext:()=>ctx,style:mk(),querySelectorAll:q=>q==='.gc'?[el(),el(),el()]:[],querySelector:()=>el(),dataset:{},getBoundingClientRect:()=>({width:350,height:620,left:0,top:0}),animate:()=>mk(),getAnimations:()=>[],innerHTML:''});
const document=mk({createElement:el,body:el(),documentElement:el(),getElementById:k=>D[k]??=el(),querySelectorAll:q=>q==='.gc'?[el(),el(),el()]:[],querySelector:()=>el(),createTreeWalker:()=>mk(),hidden:false});
const box={assert,document,localStorage:mk({getItem:k=>k==='mado_tut'?'1':null}),navigator:{language:'ja'},Image:class{},NodeFilter:{},MutationObserver:class{observe(){}},CanvasRenderingContext2D:class{},performance,innerWidth:390,innerHeight:844,devicePixelRatio:1,matchMedia:()=>({matches:true}),requestAnimationFrame:noop,getComputedStyle:()=>mk({getPropertyValue:()=>2}),addEventListener:noop,setInterval:noop,setTimeout:noop,clearTimeout:noop,clearInterval:noop,console,location:{search:'',hostname:'localhost'},URLSearchParams,atob,fetch:async()=>({}),URL};
box.window=box;box.WALLS=[0,0];box.DUMPS=process.env.DUMP||'';

const path=require('node:path');
const file=process.argv[2]||path.join(__dirname,'..','game','index.html');
const html=fs.readFileSync(file,'utf8');
const src=html.split('<script>')[1].split('</script>')[0];
new vm.Script(src);
box.QADAY=Number(process.argv[3]||20261216);
box.LANGQA=process.argv[4]||'ja';
box.COUNT=Number(process.argv[5]||1)*30;
assert(Number.isInteger(box.QADAY)&&box.QADAY>=20000101&&box.QADAY<21000101);
assert(['ja','en'].includes(box.LANGQA)&&[30,60].includes(box.COUNT));
const runTrial=function(){
 initAudio=()=>{};I18.set(LANGQA);loopJapanDay=()=>QADAY;
 start(false,true);openMap();DEV.inv=true;{const om=miss;miss=function(){if(!RN.dead&&mode!=='station'){misses++;if(DUMPS==='miss'){const fx=camX+RN.x,near=plats.filter(q=>q.x<fx+10&&q.x+q.w>fx-60).map(q=>q.type+(q.v30?':'+q.v30:'')).join(' ');console.log('  MISS',JSON.stringify(window.LJ),run.loop.index+1,((fx-secStart)/(stopCam-secStart)).toFixed(2),near)}}return om.apply(this,arguments)}}assert.equal(mode,'station');
 let elapsed=0;
 console.log(['lap','sec','from','to','spd','pairs','slit','jumpReq','avgW','longSafe','homeGap','misses','jumps','seconds'].join(','));
 for(let i=1;i<=COUNT;i++){
  if(i===31){assert.equal(run.loop.laps,1);assert.equal(run.loop.interval,true);loopContinue();assert.equal(run.loop.interval,false);assert.equal(run.loop.index,0);}
  const id=(i-1)%30+1;
  loopDepart();const bmiss=misses,g0=secStart,g1=stopCam;
  const base=plats.filter(p=>p.type!=='st'&&p.type!=='v12boom'&&p.type!=='roof'&&!p.wireHigh&&p.type!=='lightp'&&p.v11Tag!=='recovery'&&p.x+p.l>=g0+HOME&&p.x+p.l<stationPlat.x)
                 .sort((a,b)=>(a.x+a.l)-(b.x+b.l));
  assert(base.length>=2);
  {for(let k=0;k+1<base.length;k++){const a=base[k],b=base[k+1],h=b.x+b.l-a.x-a.r,dy=surfY(a,a.r)-surfY(b,b.l);if(Math.abs(h)<=1&&dy>=1&&dy<=9){WALLS[0]++;if(DUMPS==='w')console.error('W',id,a.type,a.sl||'',Math.round(a.top),Math.round(surfY(a,a.r)),'->',b.type,b.sl||'',Math.round(b.top),Math.round(surfY(b,b.l)),a.v33n?'n':'',b.v33n?'n':'');if(a.v33n||b.v33n)WALLS[1]++}}}
  const pairs=base.slice(1).map((p,k)=>{const a=base[k];return {hit:p.x+p.l-a.x-a.r,outer:p.x-a.x-a.w}});
  const gaps=pairs.map(p=>p.hit).sort((a,b)=>a-b);
  const counts=key=>pairs.filter(p=>p[key]<=12).length;
  const home=stationPlat.x+stationPlat.l-base.at(-1).x-base.at(-1).r;
  let h=0,up=-10,jumps=0;
  for(;h<4750&&['depart','run','arrive'].includes(mode);h++){
  if(RN.holding&&time>up)release();
  if (RN.onGround&&RN.on&&RN.on!==stationPlat&&!RN.crouch&&!RN.holding&&!RN.dead&&speed>12){
   const p=RN.on,e=p.x+p.r,fx=camX+RN.x;
   const future=plats.filter(q=>q!==p&&q.x+q.l>=e-6&&!q.wireHigh&&q.type!=='lightp').sort((a,b)=>a.x+a.l-b.x-b.l)[0];
   const foot=future?future.x+future.l:Infinity,gap=foot-e,type=future?.v20Beat?.kind;
   const from=surfY(p,p.r),to=future?surfY(future,future.l+Math.min(future.w/2,8)):from;
   let lead=.075,length=gap>speed*.50?.30:gap>speed*.38?.26:gap>speed*.30?.2:.12;
   if(to+4<from)length=Math.max(length,.26);
   if(gap<=1&&to+4<from){lead=.10}
   if(gap<=1&&to+4>=from)lead=-99;
   const threat=peds.find(q=>!q.hit&&q.wx>fx+16&&q.wx<e-6);
   if(threat&&threat.wx-fx<18){lead=1000;length=.21;}
   if(e-fx<lead*speed+1){press();up=time+length;jumps++;window.LJ={gap:Math.round(gap),dy:Math.round(to-from),spd:Math.round(speed),len:length,edge:Math.round(e-fx),fw:Math.round(future?future.r-future.l:0),nx:future?future.type:'',mj:v33MaxJ(seg.spd,to-from)};}
  }
  update(1/60);

  }
  assert.equal(mode,'station','arrival '+i);assert.equal(run.loop.index,i%30);assert.equal(run.loop.total,i);
  elapsed+=h;
  {const SL=Math.max(24,seg.spd*.30),slit=pairs.filter(p=>p.hit>0&&p.hit<SL).length,jr=pairs.filter(p=>p.hit>=SL).length,avgW=Math.round(base.reduce((a,p)=>a+(p.r-p.l),0)/base.length);
   let run0=base[0].x+base[0].l,ls=0,i0=0,best=null;for(let k=0;k<pairs.length;k++){if(pairs[k].hit>=SL){const d=base[k].x+base[k].r-run0;if(d>ls){ls=d;best=[i0,k]}run0=base[k+1].x+base[k+1].l;i0=k+1}}{const d=base.at(-1).x+base.at(-1).r-run0;if(d>ls){ls=d;best=[i0,base.length-1]}}
   if(DUMPS==='safe'&&best){const U=x=>((x-secStart)/(stopCam-secStart)).toFixed(2);console.log('  SAFE',id,(ls/seg.spd).toFixed(1)+'s','u',U(base[best[0]].x),'-',U(base[best[1]].x+base[best[1]].r),base.slice(best[0],best[1]+1).map(p=>p.type+(p.v30?':'+p.v30:'')+(p.laneK?':lane':'')+'/'+Math.round((p.r-p.l)/seg.spd*10)/10).join(' '))}
   if(DUMPS&&DUMPS.split(' ').includes(String(id))){const SLd=Math.max(24,seg.spd*.30);pairs.forEach((p,k)=>{if(p.hit>0&&p.hit<SLd){const a=base[k],b=base[k+1];console.log('  SLIT',id,Math.round(p.hit),a.type,a.v30||'',a.nors?'n':'',a.pp?'p':'',Math.round(a.top),'->',b.type,b.v30||'',b.nors?'n':'',b.pp?'p':'',Math.round(b.top),'u=',((a.x-secStart)/(stopCam-secStart)).toFixed(2))}})}
   console.log([1+Math.floor((i-1)/30),id,SHASOU_YAMANOTE[id-1][0],SHASOU_YAMANOTE[id%30][0],seg.spd,pairs.length,slit,jr,avgW,(ls/seg.spd).toFixed(1),home,misses-bmiss,jumps,(h/60).toFixed(1)].join(','))}
 }
 assert.equal(run.loop.laps,Math.floor(COUNT/30));assert.equal(run.loop.interval,true);
 
 console.error('WALLS',WALLS.join('/'));console.error('OK',LANGQA,QADAY,COUNT,'sections; misses',misses,'; elapsed',Math.round(elapsed/60),'seconds; no skills or items');
}
vm.createContext(box);
vm.runInContext(src.slice(0,src.lastIndexOf('}'))+'\n;('+runTrial.toString()+')();\n}',box,{timeout:120000});

