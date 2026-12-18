import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--use-gl=swiftshader","--enable-webgl","--ignore-gpu-blocklist"])
        c=await b.new_context(viewport={"width":390,"height":844},is_mobile=True,has_touch=True)
        pg=await c.new_page(); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("http://127.0.0.1:8766/index.html"); await pg.wait_for_timeout(9000)
        await pg.evaluate("()=>{const o=gen(); data.bag=[o]; bag=data.bag; id=0; data.id=0; data.coins=300; data.starterBoutV1=1; home(); SLTutorial.roomTour(); home();}")
        await pg.wait_for_timeout(500)
        shop=pg.locator('[data-oji-room-entry=shop]')
        await shop.click(); await pg.wait_for_timeout(1200)
        m1=await pg.evaluate("()=>mode")
        if m1=='home': await shop.click(); await pg.wait_for_timeout(1200)
        print('redraw first-tap->',m1,'final->',await pg.evaluate("()=>mode"),'tour left:',await pg.evaluate("()=>!!document.querySelector('.ojiTour')"))
        print('errors',errs or 0); await b.close()
asyncio.run(main())
