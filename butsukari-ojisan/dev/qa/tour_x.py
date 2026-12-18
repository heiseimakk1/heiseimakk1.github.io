import asyncio
from playwright.async_api import async_playwright
SETUP="""()=>{const L=[];for(let i=0;i<6;i++)L.push(gen()); data.bag=L; bag=data.bag; id=0; data.id=0; data.coins=1200; data.starterBoutV1=1; data.wins=3; commit(data); home(); return mode}"""
BT="()=>[...document.querySelectorAll('#ui button')].filter(b=>b.offsetParent).map(b=>(b.textContent.trim()||b.getAttribute('aria-label')||'').slice(0,14))"
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--use-gl=swiftshader","--enable-webgl","--ignore-gpu-blocklist"])
        pg=await (await b.new_context(viewport={"width":393,"height":562},device_scale_factor=2,is_mobile=True,has_touch=True,user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1")).new_page(); errs=[]
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("http://127.0.0.1:8766/index.html"); await pg.wait_for_timeout(9000)
        n=[0]
        async def shot(name):
            await pg.wait_for_timeout(1300); await pg.screenshot(path=f"/home/claude/shots/X_{n[0]:02d}_{name}.jpg",type='jpeg',quality=70); print(n[0],name,await pg.evaluate("()=>mode"),(await pg.evaluate(BT))[:14]); n[0]+=1
        async def ev(js):
            try: await pg.evaluate(js)
            except Exception as e: print('ERR',js[:50],str(e)[:120])
        await shot('title')
        await ev(SETUP); await shot('home')
        await ev("()=>OjiDrawer.open(document.querySelector('.ojiDrawerTrigger'))"); await shot('menu')
        for k in ['gift','login','achievement','settings','help','tutorial']:
            await ev(f"()=>document.querySelector('[data-oji-menu-item={k}]')?.click()"); await shot('menu_'+k)
            await ev("()=>{OjiDrawer.close(true,false);OjiDrawer.open(document.querySelector('.ojiDrawerTrigger'))}"); await pg.wait_for_timeout(300)
        await ev("()=>{OjiDrawer.close(true,false);home()}")
        await ev("()=>document.querySelector('[data-oji-room-entry=feed]')?.click()"); await shot('feed'); await ev("()=>home()")
        await ev("()=>document.querySelector('[data-oji-room-entry=room]')?.click()"); await shot('roomedit'); await ev("()=>home()")
        await ev("()=>document.querySelector('[data-oji-room-entry=shop]')?.click()"); await shot('shop')
        await ev("()=>OjiShop.open('outfit')"); await shot('shop_outfit'); await ev("()=>home()")
        await ev("()=>[...document.querySelectorAll('#ui .foot button')].find(b=>/名鑑/.test(b.textContent))?.click()"); await shot('roster')
        await ev("()=>document.querySelector('#ui .rosterRow,#ui [data-roster] button,#ui .scoutRow')?.click()"); await shot('roster_tap')
        await ev("()=>{home();profile&&profile()}"); await shot('profile')
        await ev("()=>{home();SLTutorial.homeFight()}"); await shot('fightmenu')
        await ev("()=>SLleague.random()"); await shot('vs')
        await ev("()=>{home();SLTutorial.homeFight();SLleague.ranks&&SLleague.ranks()}"); await shot('cup')
        await ev("()=>[...document.querySelectorAll('#ui button')].find(b=>/参加|出場|挑戦|エントリー/.test(b.textContent))?.click()"); await shot('cup2')
        print('errors',errs or 0); await b.close()
asyncio.run(main())
