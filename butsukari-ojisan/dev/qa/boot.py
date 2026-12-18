import asyncio, sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=swiftshader","--enable-webgl","--ignore-gpu-blocklist"])
        errs=[]
        for name,ctxargs in [("iphone",dict(viewport={"width":390,"height":844},device_scale_factor=2,is_mobile=True,has_touch=True,user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1")),("pc",dict(viewport={"width":1280,"height":800}))]:
            c = await b.new_context(**ctxargs)
            pg = await c.new_page()
            pg.on("pageerror", lambda e,n=name: errs.append(f"{n} pageerror: {e}"))
            pg.on("console", lambda m,n=name: errs.append(f"{n} console.{m.type}: {m.text}") if m.type=="error" else None)
            await pg.goto("http://127.0.0.1:8765/index.html")
            for t in (2,8):
                await pg.wait_for_timeout(t*1000 if t==2 else 6000)
                await pg.screenshot(path=f"/home/claude/shots/{name}_{t}.png")
            await c.close()
        await b.close()
        print("\n".join(errs) or "no errors")
asyncio.run(main())
