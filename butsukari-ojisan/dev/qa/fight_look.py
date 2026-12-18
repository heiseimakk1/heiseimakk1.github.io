import asyncio, sys
from playwright.async_api import async_playwright
PC=len(sys.argv)>1
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--use-gl=swiftshader","--enable-webgl","--ignore-gpu-blocklist"])
        args=dict(viewport={"width":1280,"height":800}) if PC else dict(viewport={"width":390,"height":844},device_scale_factor=2,is_mobile=True,has_touch=True,user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1")
        pg=await (await b.new_context(**args)).new_page(); errs=[]
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("http://127.0.0.1:8766/index.html"); await pg.wait_for_timeout(9000)
        await pg.evaluate("()=>{const a=gen(),b=gen(); data.bag=[a,b]; bag=data.bag; id=0; data.id=0; data.coins=300; data.starterBoutV1=1; home(); SLTutorial.homeFight(); SLleague.random()}")
        await pg.wait_for_timeout(1500)
        print('vs',await pg.evaluate("()=>mode"), await pg.evaluate("()=>[...document.querySelectorAll('#ui button')].map(b=>b.textContent.trim()).filter(Boolean).slice(-4)"))
        await pg.evaluate("()=>{const b=document.querySelector('#ui .foot>.start')||[...document.querySelectorAll('#ui button')].find(b=>/勝負開始/.test(b.textContent));b&&b.click()}"); await pg.wait_for_timeout(500); print('mode',await pg.evaluate("()=>mode"))
        tag='pc' if PC else 'sp'
        for i,t in enumerate([2,6,12,20]):
            await pg.wait_for_timeout((t-(0 if i==0 else [2,6,12,20][i-1]))*1000)
            await pg.screenshot(path=f"/home/claude/shots/fight_{tag}_{t}_fix.png"); print(t,await pg.evaluate("()=>mode"))
        print('errors',errs or 0); await b.close()
asyncio.run(main())
