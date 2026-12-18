import asyncio, json, sys
from playwright.async_api import async_playwright
PORT=int(sys.argv[1]); TAG=sys.argv[2]; EXTRA=sys.argv[3] if len(sys.argv)>3 else ''
SETUP="""()=>{const o=gen(); o.xp=0; o.used=0; data.bag=[o]; bag=data.bag; id=0; data.id=0; data.coins=300; data.starterBoutV1=1; home(); return mode}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--use-gl=swiftshader","--enable-webgl","--ignore-gpu-blocklist"])
        c=await b.new_context(viewport={"width":390,"height":844},device_scale_factor=2,is_mobile=True,has_touch=True,user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1")
        pg=await c.new_page(); errs=[]
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(f"http://127.0.0.1:{PORT}/index.html"); await pg.wait_for_timeout(9000)
        print(await pg.evaluate(SETUP)); await pg.wait_for_timeout(2500)
        await pg.screenshot(path=f"/home/claude/shots/{TAG}_home.png")
        if EXTRA:
            for i,step in enumerate(json.loads(EXTRA)):
                if step.startswith('click:'): await pg.locator(step[6:]).first.click()
                else: print(await pg.evaluate(step))
                await pg.wait_for_timeout(900)
                await pg.screenshot(path=f"/home/claude/shots/{TAG}_s{i}.png")
        print('errors',errs or 0)
        await b.close()
asyncio.run(main())
