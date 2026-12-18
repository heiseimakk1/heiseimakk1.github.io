import asyncio, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--use-gl=swiftshader","--enable-webgl","--ignore-gpu-blocklist","--autoplay-policy=no-user-gesture-required"])
        c=await b.new_context(viewport={"width":390,"height":844},device_scale_factor=2,is_mobile=True,has_touch=True,user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1")
        pg=await c.new_page(); errs=[]
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("http://127.0.0.1:8766/index.html"); await pg.wait_for_timeout(9000)
        await pg.get_by_role("button",name="無料で10人を迎える").click()
        for t in range(12):
            await pg.wait_for_timeout(1000)
            st=await pg.evaluate("()=>({mode,btns:[...document.querySelectorAll('#ui button')].filter(b=>b.offsetParent).map(b=>b.textContent.trim()).slice(0,8)})")
            if 'スキップ ›' in st['btns']: break
        await pg.screenshot(path="/home/claude/shots/g_film.png"); print('film',st)
        await pg.get_by_role("button",name="スキップ ›").click(); await pg.wait_for_timeout(5000)
        st=await pg.evaluate("()=>({mode,bag:bag.length,pending:!!data.pending,btns:[...document.querySelectorAll('#ui button')].filter(b=>b.offsetParent).map(b=>b.textContent.trim()).slice(0,6)})")
        await pg.screenshot(path="/home/claude/shots/g_after5.png"); print('after',st)
        await pg.reload(); await pg.wait_for_timeout(8000)
        st=await pg.evaluate("()=>({mode,bag:bag.length,pending:!!data.pending})"); print('reload',st)
        print('errors',errs or 0); await b.close()
asyncio.run(main())
