// timeline of shader compiles / texture uploads / long JS frames during play.  node tl.js '#hash' seconds [w h]
const {chromium}=require('playwright');
(async()=>{const hash=process.argv[2]||'#all';const dur=+(process.argv[3]||60)*1000;
const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:280,height:560},deviceScaleFactor:1,hasTouch:true,isMobile:true});const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push('C:'+m.text())});
await p.goto('http://localhost:8766/index.html'+hash);await p.waitForTimeout(7000);
await p.evaluate(async()=>__d.ev(await (await fetch('inst.js')).text()));
await p.touchscreen.tap(140,300);await p.waitForTimeout(5000);
await p.evaluate(()=>__d.ev("__ph='play'"));
const cdp=await p.context().newCDPSession(p);await cdp.send('Performance.enable');const M=async()=>{const m=(await cdp.send('Performance.getMetrics')).metrics;const o={};m.forEach(x=>o[x.name]=x.value);return o};const m0=await M();
const t0=Date.now();let i=0;const keys=['ArrowRight','ArrowUp','ArrowDown','ArrowRight',' ','ArrowLeft','d','a','w','ArrowRight'];
while(Date.now()-t0<dur){const k=keys[i++%keys.length];await p.keyboard.down(k);await p.waitForTimeout(120);await p.keyboard.up(k);await p.waitForTimeout(50);
 if(i%8==0)await p.evaluate(()=>{const c=[...document.querySelectorAll('.card')].find(c=>c.offsetParent);if(c)c.click();});}
const o=JSON.parse(await p.evaluate(()=>__d.ev("JSON.stringify({sh:__sh,js:__js,sum:__sum,ev:__ev,g:gT,st:state,lv:ant.lv,prog:renderer.info.programs.length,tex:renderer.info.memory.textures,frames:renderer.info.render.frame})")));
const m1=await M(),fr=o.sum[1];
console.log('gT',o.g.toFixed(1),o.st,'lv',o.lv,'programs',o.prog,'textures',o.tex,'playframes',fr);
console.log('per frame: js ms',(o.sum[0]/fr).toFixed(2),'layouts',((m1.LayoutCount-m0.LayoutCount)/fr).toFixed(2),'layout ms',((m1.LayoutDuration-m0.LayoutDuration)*1000/fr).toFixed(2),'style ms',((m1.RecalcStyleDuration-m0.RecalcStyleDuration)*1000/fr).toFixed(2),'heapMB',(m1.JSHeapUsedSize/1e6).toFixed(1));
console.log('long js frames (gT,ms):',JSON.stringify(o.js).slice(0,600));
const pl=o.ev.filter(e=>e[0]==='play');const by={};pl.forEach(e=>{by[e[2]]=(by[e[2]]||0)+1});console.log('mid-play events:',JSON.stringify(by));
console.log(pl.map(e=>e.slice(1).join(',')).join(' | ').slice(0,1500));
console.log(o.sh.join('\n'));if(errs.length)console.log('ERRORS',errs.slice(0,5));await b.close()})();
