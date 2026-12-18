import asyncio, json
from playwright.async_api import async_playwright
SETUP="""()=>{const o=gen(); data.bag=[o]; bag=data.bag; id=0; data.id=0; data.coins=300; data.starterBoutV1=1; home(); SLTutorial.roomTour(); return mode}"""
ST="""()=>({mode,drawer:!!document.querySelector('dialog.ojiRightDrawer'),tour:!!document.querySelector('.ojiTour'),title:document.querySelector('#ojiTourTitle')?.textContent})"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--use-gl=swiftshader","--enable-webgl","--ignore-gpu-blocklist"])
        c=await b.new_context(viewport={"width":390,"height":844},device_scale_factor=2,is_mobile=True,has_touch=True,user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1")
        pg=await c.new_page(); errs=[]
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("http://127.0.0.1:8766/index.html"); await pg.wait_for_timeout(9000)
        await pg.evaluate(SETUP); await pg.wait_for_timeout(1500)
        for i in range(9):
            await pg.screenshot(path=f"/home/claude/shots/t{i}.png"); print(i,await pg.evaluate(ST))
            if i==3:  # try pressing the real shop button underneath: must be held
                await pg.mouse.click(262,567); await pg.wait_for_timeout(500); print('  blocked-shop?',await pg.evaluate(ST))
            if i==5:
                await pg.locator('[data-oji-tour-hit]').click(); await pg.wait_for_timeout(900); continue
            if i==6:  # try tapping the backdrop to close the menu: must be held
                await pg.mouse.click(40,400); await pg.wait_for_timeout(500); print('  blocked-backdrop?',await pg.evaluate(ST))
            nxt=pg.locator('[data-oji-tour-card] .ojiTourNext')
            await nxt.click(); await pg.wait_for_timeout(700)
        print('end',await pg.evaluate(ST))
        await pg.screenshot(path="/home/claude/shots/t_end.png")
        # skip run
        await pg.evaluate("()=>SLTutorial.roomTour()"); await pg.wait_for_timeout(500)
        await pg.locator('.ojiTourSkip').click(); await pg.wait_for_timeout(500); print('skip',await pg.evaluate(ST))
        await pg.mouse.click(262,567); await pg.wait_for_timeout(800); print('shop-after-skip',await pg.evaluate("()=>mode"))
        print('errors',errs or 0); await b.close()
asyncio.run(main())
