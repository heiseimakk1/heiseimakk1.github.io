const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:390,height:780},deviceScaleFactor:2,hasTouch:true,isMobile:true});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8766/index.html'+(process.argv[2]||''));await p.waitForTimeout(8000);
await p.evaluate(()=>__d.ev("SET.tutDone=true"));
await p.touchscreen.tap(195,400);await p.waitForTimeout(6000);
console.log("state",await p.evaluate(()=>__d.ev("state+String(picking)")));
// instrument
await p.evaluate(()=>__d.ev("renderer.info.autoReset=false"));
const cdp=await p.context().newCDPSession(p);await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:500});await cdp.send('Profiler.start');
// play: mash attacks via keyboard
const t0=Date.now();let i=0;const info=[];
while(Date.now()-t0<20000){const k=['ArrowRight','ArrowUp','ArrowDown','ArrowRight','d','ArrowRight'][i++%6];await p.keyboard.down(k);await p.waitForTimeout(90);await p.keyboard.up(k);await p.waitForTimeout(60);
 if(i%20==0){info.push(await p.evaluate(()=>__d.ev("(()=>{const r=renderer.info.render;const o={c:r.calls,t:r.triangles,f:r.frame,fx:FX.length,st:state,pk:!!picking,g:Math.round(gT)};renderer.info.reset();return o})()")));
  await p.evaluate(()=>{const c=document.querySelector('.card');if(c&&c.offsetParent)c.click()})}}
const {profile}=await cdp.send('Profiler.stop');
const self={};const tot=profile.timeDeltas.reduce((a,b)=>a+b,0);const idm={};profile.nodes.forEach(n=>idm[n.id]=n);
profile.samples.forEach((id,ix)=>{const n=idm[id],k=n.callFrame.functionName+':'+n.callFrame.lineNumber+(n.callFrame.url.includes('three')?'(three)':'');self[k]=(self[k]||0)+profile.timeDeltas[ix]});
const top=Object.entries(self).sort((a,b)=>b[1]-a[1]).slice(0,45).map(([k,v])=>k+' '+(v/tot*100).toFixed(1)+'%');
console.log(top.join('\n'));console.log(JSON.stringify(info.slice(0,10)));console.log(errs.slice(0,3));
await p.screenshot({path:'prof.jpg',type:'jpeg',quality:70});await b.close()})();
