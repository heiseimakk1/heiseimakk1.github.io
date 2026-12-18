import asyncio, sys
from playwright.async_api import async_playwright
PC=len(sys.argv)>1
SETUP="""()=>{const a=gen(),b=gen(),c=gen(); data.bag=[a,b,c]; bag=data.bag; id=0; data.id=0; data.coins=300; data.starterBoutV1=1; home(); return 1}"""
ST="""()=>({mode,card:!!document.querySelector('.ojiFocusCard'),zoom:+tankView.zoom.toFixed(2),focus:roomInspect?roomInspect.i:null,zoomBtns:!!document.querySelector('.ojiFocusZoom'),fight:(()=>{const b=document.querySelector('.ojiFocusFight');if(!b)return null;const r=b.getBoundingClientRect();return [Math.round(r.top),Math.round(r.bottom),innerHeight]})()})"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--use-gl=swiftshader","--enable-webgl","--ignore-gpu-blocklist"])
        args=dict(viewport={"width":1280,"height":800}) if PC else dict(viewport={"width":390,"height":844},device_scale_factor=2,is_mobile=True,has_touch=True,user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1")
        c=await b.new_context(**args); pg=await c.new_page(); errs=[]
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("http://127.0.0.1:8766/index.html"); await pg.wait_for_timeout(9000)
        await pg.evaluate(SETUP); await pg.wait_for_timeout(1500)
        tag='pc' if PC else 'sp'
        await pg.evaluate("()=>roomTapTarget(men[1])"); await pg.wait_for_timeout(2200)
        await pg.screenshot(path=f"/home/claude/shots/g_{tag}1.png"); print('focus',await pg.evaluate(ST))
        await pg.evaluate("()=>roomTapTarget(men[0])"); await pg.wait_for_timeout(2200)
        await pg.screenshot(path=f"/home/claude/shots/g_{tag}2.png"); print('switch',await pg.evaluate(ST))
        await pg.locator('.ojiFocusZoom button').nth(1).click(); await pg.wait_for_timeout(1500)
        await pg.screenshot(path=f"/home/claude/shots/g_{tag}3.png"); print('minus',await pg.evaluate(ST))
        for i in range(8):
            if not await pg.evaluate("()=>!!roomInspect"): break
            await pg.locator('.ojiFocusZoom button').nth(1).click(); await pg.wait_for_timeout(500)
        await pg.wait_for_timeout(1500); print('out',await pg.evaluate(ST))
        await pg.screenshot(path=f"/home/claude/shots/g_{tag}4.png")
        print('errors',errs or 0); await b.close()
asyncio.run(main())
