const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:1280,height:720}});const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('http://localhost:8766/index.html');await p.waitForTimeout(9000);await p.screenshot({path:'t1.jpg',type:'jpeg',quality:80});
await p.mouse.click(640,400);await p.waitForTimeout(3000);await p.keyboard.press('Space');await p.waitForTimeout(4000);await p.screenshot({path:'t2.jpg',type:'jpeg',quality:80});
console.log('errors:',errs.slice(0,6));await b.close()})();
