// Hand-off only: run the trusted local game, no remote scripts. Node 20+; no npm modules.
// This is a route smoke test using a stub DOM, not browser or visual verification.
const vm=require('vm'),fs=require('fs'),assert=require('assert').strict;
const noop=()=>{};
const D={};let mk=(o={})=>new Proxy(o,{get(a,k){if(k in a)return a[k]; if(k==='then')return;return noop}});
const ctx=mk({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createLinearGradient:()=>mk(),createRadialGradient:()=>mk(),measureText:()=>({width:20})});
const el=()=>mk({childNodes:[],nodeType:1,tagName:'DIV',classList:mk({contains:()=>true}),getContext:()=>ctx,style:mk(),querySelectorAll:q=>q==='.gc'?[el(),el(),el()]:[],querySelector:()=>el(),dataset:{},getBoundingClientRect:()=>({width:350,height:620,left:0,top:0}),animate:()=>mk(),getAnimations:()=>[],innerHTML:''});
const document=mk({createElement:el,body:el(),documentElement:el(),getElementById:k=>D[k]??=el(),querySelectorAll:q=>q==='.gc'?[el(),el(),el()]:[],querySelector:()=>el(),createTreeWalker:()=>mk(),hidden:false});
const box={assert,document,localStorage:mk({getItem:k=>k==='mado_tut'?'1':null}),navigator:{language:'ja'},Image:class{},NodeFilter:{},MutationObserver:class{observe(){}},CanvasRenderingContext2D:class{},performance,innerWidth:390,innerHeight:844,devicePixelRatio:1,matchMedia:()=>({matches:true}),requestAnimationFrame:noop,getComputedStyle:()=>mk({getPropertyValue:()=>2}),addEventListener:noop,setInterval:noop,setTimeout:noop,clearTimeout:noop,clearInterval:noop,console,location:{search:'',hostname:'localhost'},URLSearchParams,atob,fetch:async()=>({}),URL};
box.window=box;box.DAYARG=process.env.DAY;box.LAPARG=process.env.LAPS;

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
 initAudio=()=>{};I18.set('ja');loopJapanDay=()=>+(DAYARG||20261218);
  __step=(n)=>{let up=-10;for(let h=0;h<n&&['depart','run','arrive'].includes(mode);h++){  if(RN.holding&&time>up)release();  if(RN.onGround&&RN.on&&RN.on!==stationPlat&&!RN.crouch&&!RN.holding&&!RN.dead&&speed>12){   const p=RN.on,e=p.x+p.r,fx=camX+RN.x;   const future=plats.filter(q=>q!==p&&q.x+q.l>=e-6&&!q.wireHigh&&q.type!=='lightp').sort((a,b)=>a.x+a.l-b.x-b.l)[0];   const foot=future?future.x+future.l:Infinity,gap=foot-e,type=future?.v20Beat?.kind;   const from=surfY(p,p.r),to=future?surfY(future,future.l+Math.min(future.w/2,8)):from;   let lead=.125,length=.28;   if(type==='step'){lead=.110;length=.15}else if(type==='span'||gap>speed*.33){lead=.120;length=.40}   else if(type==='rise'||to+5<from){lead=.145;length=.36}else if(gap<speed*.24&&to>=from-2){lead=.105;length=.15}   const threat=peds.find(q=>!q.hit&&q.wx>fx+16&&q.wx<e-6);if(threat&&threat.wx-fx<18){lead=1000;length=.21}   if(e-fx<lead*speed+1){press();up=time+length}}  update(1/60);}}; __toStation=()=>{let g=0;while(['depart','run','arrive'].includes(mode)&&g++<40)__step(300);return mode}; 
 const air=(hold,dy)=>{let vy=-150,y=0,t=0,ht=0,dt=1/120;while(t<3){let g=(hold&&vy<0&&ht<.26)?320:760;if(vy<0&&hold)ht+=dt;const av=Math.abs(vy);if(av<55)g*=.4+.6*(av/55);vy=Math.min(vy+g*dt,240);y+=vy*dt;t+=dt;if(vy>0&&y>=dy)return t}return NaN};
 start(false,true);openMap();DEV.inv=true;const LAPS=+(LAPARG||1);
 console.log(['lap','sec','from','to','spd','secs','jumps','jps','narrow','minWinMs','p25WinMs','tight<80','impossible','maxSafeS','gimmicks'].join(','));
 for(let i=1;i<=30*LAPS;i++){
  if(i>1&&(i-1)%30===0)loopContinue();
  loopDepart();const spd=seg.spd,x0=secStart,x1=stopCam+HOME;
  const ok=q=>q.x>=x0-4&&q.x<x1&&!q.nors&&!q.pp&&!q.mv&&!q.wireHigh&&!q.hiRoute&&q.v30!=='low'&&q.r<1e4&&q.type!=='lightp';
  const L=plats.filter(ok).sort((a,b)=>(a.x+a.l)-(b.x+b.l));
  const wins=[];let narrow=0,imp=0,safe=0,run0=L[0]?L[0].x+L[0].l:0,maxSafe=0;
  for(const p of L)if(p.r-p.l<spd*.32&&p.type!=='st')narrow++;
  for(let k=0;k+1<L.length;k++){const A=L[k],B=L[k+1],ae=A.x+A.r,bl=B.x+B.l,g=bl-ae;
   if(g<v33MinJ(spd)-1){continue}
   if(g>spd*1.2){maxSafe=Math.max(maxSafe,ae-run0);run0=bl;continue}
   const fy=A.sl?surfY(A,A.r):A.top,ty=B.sl?surfY(B,B.l+4):B.top,dy=ty-fy;
   const Dh=air(1,dy)*spd,Dt=air(0,dy)*spd;
   // 踏み切り位置（足元の後ろ端 r.x）。離陸可能：A上〜端+コヨーテ。着地：前端が B左端を越え、後ろ端が B右端より手前。
   const RW=5,early=Math.max(A.x+A.l-RW,bl-RW-Dh),late=Math.min(ae+.08*spd*.5,B.x+B.r-Dt);
   const w=(late-early)/spd*1000;wins.push(w);if(w<0){imp++;console.error('IMP',run.loop.index+1,'u',((ae-x0)/(x1-x0)).toFixed(2),'gap',Math.round(g),'dy',Math.round(dy),'A',A.type,A.v30||'',Math.round(A.r-A.l),'B',B.type,B.v30||'',Math.round(B.r-B.l),'Dh',Math.round(Dh),'Dt',Math.round(Dt),'win',Math.round(w))}
   {const d=ae-run0;if(d>maxSafe){maxSafe=d;window.__ms=[run0,ae]}}run0=bl}
  maxSafe=Math.max(maxSafe,L.length?L.at(-1).x+L.at(-1).r-run0:0);
  if(maxSafe/spd>5&&window.__ms){const [m0,m1]=window.__ms;console.error('SAFE',run.loop.index+1,(maxSafe/spd).toFixed(1)+'s','u',((m0-x0)/(x1-x0)).toFixed(2),'-',((m1-x0)/(x1-x0)).toFixed(2),L.filter(p=>p.x+p.l>=m0-1&&p.x+p.r<=m1+1).map(p=>p.type+(p.v30?':'+p.v30:'')+'/'+((p.r-p.l)/spd).toFixed(1)).join(' '))}
  wins.sort((a,b)=>a-b);const secs=(x1-x0)/spd;
  console.log([Math.ceil(i/30),run.loop.index+1,SHASOU_YAMANOTE[run.loop.index][0],SHASOU_YAMANOTE[(run.loop.index+1)%30][0],Math.round(spd),secs.toFixed(0),wins.length,(wins.length/secs).toFixed(2),narrow,Math.round(wins[0]||0),Math.round(wins[Math.floor(wins.length/4)]||0),wins.filter(w=>w>=0&&w<80).length,imp,(maxSafe/spd).toFixed(1),(V30_HEIGHT[run.loop.index+1]||[]).map(h=>h[1]).join(' ')].join(','));
  lives=3;__toStation();lives=3;if(mode!=='station'){openMap()}
 }
};
vm.createContext(box);
vm.runInContext(src.slice(0,src.lastIndexOf('}'))+'\n;('+runTrial.toString()+')();\n}',box,{timeout:120000});

