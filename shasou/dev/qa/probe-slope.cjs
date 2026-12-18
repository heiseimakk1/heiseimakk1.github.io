// Hand-off only: run the trusted local game, no remote scripts. Node 20+; no npm modules.
// This is a route smoke test using a stub DOM, not browser or visual verification.
const vm=require('vm'),fs=require('fs'),assert=require('assert').strict;
const noop=()=>{};
const D={};let mk=(o={})=>new Proxy(o,{get(a,k){if(k in a)return a[k]; if(k==='then')return;return noop}});
const ctx=mk({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createLinearGradient:()=>mk(),createRadialGradient:()=>mk(),measureText:()=>({width:20})});
const el=()=>mk({childNodes:[],nodeType:1,tagName:'DIV',classList:mk({contains:()=>true}),getContext:()=>ctx,style:mk(),querySelectorAll:q=>q==='.gc'?[el(),el(),el()]:[],querySelector:()=>el(),dataset:{},getBoundingClientRect:()=>({width:350,height:620,left:0,top:0}),animate:()=>mk(),getAnimations:()=>[],innerHTML:''});
const document=mk({createElement:el,body:el(),documentElement:el(),getElementById:k=>D[k]??=el(),querySelectorAll:q=>q==='.gc'?[el(),el(),el()]:[],querySelector:()=>el(),createTreeWalker:()=>mk(),hidden:false});
const box={assert,document,localStorage:mk({getItem:k=>k==='mado_tut'?'1':null}),navigator:{language:'ja'},Image:class{},NodeFilter:{},MutationObserver:class{observe(){}},CanvasRenderingContext2D:class{},performance,innerWidth:390,innerHeight:844,devicePixelRatio:1,matchMedia:()=>({matches:true}),requestAnimationFrame:noop,getComputedStyle:()=>mk({getPropertyValue:()=>2}),addEventListener:noop,setInterval:noop,setTimeout:noop,clearTimeout:noop,clearInterval:noop,console,location:{search:'',hostname:'localhost'},URLSearchParams,atob,fetch:async()=>({}),URL};
box.window=box;box.SECARG=process.env.SEC;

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
 initAudio=()=>{};I18.set('ja');loopJapanDay=()=>20261218;
 start(false,true);openMap();DEV.inv=true;
 for(let i=1;i<+(SECARG||9);i++){loopDepart();let g=0;while(mode!=='station'&&g++<9000){if(RN.dead){} update(1/60)}}
 loopDepart();
 const sls=plats.filter(q=>q.sl==='lean'&&q.slope).sort((a,b)=>a.x-b.x);console.log('slopes',sls.length);
 for(const q of sls){camX=q.x+4-RN.x;RN.on=q;RN.onGround=true;RN.dead=false;RN.vy=0;RN.y=surfY(q,RN.x+2-(q.x-camX));mode='run';speed=seg.spd;
  let res='?';for(let f=0;f<240;f++){update(1/60);if(!RN.onGround){res='AIR at lx '+Math.round(camX+RN.x-q.x)+' of '+q.w;break}if(RN.on!==q){res='moved to '+RN.on.type+' y'+Math.round(RN.y);break}}console.log(res)}
};
vm.createContext(box);
vm.runInContext(src.slice(0,src.lastIndexOf('}'))+'\n;('+runTrial.toString()+')();\n}',box,{timeout:120000});

