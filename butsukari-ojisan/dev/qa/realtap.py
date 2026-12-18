import asyncio
from playwright.async_api import async_playwright
SETUP="""()=>{const a=gen(),b=gen(),c=gen(); data.bag=[a,b,c]; bag=data.bag; id=0; data.id=0; data.coins=300; data.starterBoutV1=1; home(); return 1}"""
FIND="""(want)=>{const r=cv.getBoundingClientRect();
 for(let gy=60;gy<H;gy+=6)for(let gx=6;gx<W;gx+=6){const s=ringScene.tankHit(gx,gy);if(s&&(want==null||s.i!==want))return {i:s.i,cx:r.left+gx*r.width/W,cy:r.top+gy*r.height/H}}
 return null}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--use-gl=swiftshader","--enable-webgl","--ignore-gpu-blocklist"])
        c=await b.new_context(viewport={"width":390,"height":844},device_scale_factor=2,is_mobile=True,has_touch=True,user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1")
        pg=await c.new_page(); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("http://127.0.0.1:8766/index.html"); await pg.wait_for_timeout(9000)
        await pg.evaluate(SETUP); await pg.wait_for_timeout(1500)
        await pg.evaluate("()=>{for(const a of men){a.state=2;a.wait=99}}")
        h=await pg.evaluate(FIND,None); print('hit',h)
        await pg.mouse.click(h['cx'],h['cy']); await pg.wait_for_timeout(1500)
        print('tap1',await pg.evaluate("()=>({focus:roomInspect?.i,card:!!document.querySelector('.ojiFocusCard')})"))
        h2=await pg.evaluate(FIND,h['i']); print('hit2',h2)
        await pg.mouse.click(h2['cx'],h2['cy']); await pg.wait_for_timeout(1500)
        print('tap2',await pg.evaluate("()=>({focus:roomInspect?.i,card:!!document.querySelector('.ojiFocusCard')})"))
        await pg.screenshot(path="/home/claude/shots/realtap.png")
        # swipe to rotate while focused
        az=await pg.evaluate("()=>tankView.az")
        await pg.mouse.move(200,300); await pg.mouse.down(); await pg.mouse.move(120,300,steps=8); await pg.mouse.up(); await pg.wait_for_timeout(600)
        print('rotate', az, '->', await pg.evaluate("()=>tankView.az"), 'focus kept', await pg.evaluate("()=>roomInspect?.i"))
        print('errors',errs or 0); await b.close()
asyncio.run(main())
