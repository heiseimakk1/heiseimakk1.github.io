import asyncio
from playwright.async_api import async_playwright
UA="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1"
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--use-gl=swiftshader","--enable-webgl","--ignore-gpu-blocklist"])
        pg=await (await b.new_context(viewport={"width":390,"height":844},device_scale_factor=2,is_mobile=True,has_touch=True,user_agent=UA)).new_page();errs=[]
        pg.on("pageerror",lambda e:errs.append(str(e)[:200]))
        S=lambda n:pg.screenshot(path=f"/home/claude/shots/ic_{n}.png")
        await pg.goto("http://127.0.0.1:8766/index.html");await pg.wait_for_timeout(9000)
        await pg.evaluate("()=>{const l=[];for(let i=0;i<3;i++)l.push(gen());data.bag=l;bag=data.bag;id=0;data.id=0;data.coins=300;data.starterBoutV1=1;data.wins=3;home()}");await pg.wait_for_timeout(1200)
        await pg.evaluate("()=>roomFocusEnter(men.find(a=>a.i===0))");await pg.wait_for_timeout(1800);await S('focus')
        await pg.evaluate("()=>{roomFocusExit?.();profile()}");await pg.wait_for_timeout(1200);await S('profile')
        await pg.evaluate("()=>list()");await pg.wait_for_timeout(1200);await S('list')
        await pg.evaluate("()=>{home();SLTutorial.homeFight();SLleague.random()}");await pg.wait_for_timeout(1500);await S('vs')
        await pg.evaluate("()=>{[...document.querySelectorAll('#ui button')].find(b=>/ウルト・スキルの詳細/.test(b.textContent)).click()}");await pg.wait_for_timeout(1000);await S('tactics')
        await pg.evaluate("()=>backFromTactics()");await pg.wait_for_timeout(900)
        await pg.evaluate("()=>{[...document.querySelectorAll('#ui button')].find(b=>/勝負開始/.test(b.textContent)).click()}");await pg.wait_for_timeout(700)
        await pg.evaluate("()=>{if(tutorialPause){SLTutorial.move?.(2);beginAfterGuide()}}");await pg.wait_for_timeout(2500);await S('fight')
        await pg.evaluate("()=>{P.ult=100;}");await pg.wait_for_timeout(600)
        d=pg.locator('#defenseAction');bb=await d.bounding_box()
        await pg.mouse.move(bb['x']+bb['width']/2,bb['y']+bb['height']/2);await pg.mouse.down();await pg.wait_for_timeout(700);await S('guardhold')
        print('hold',await pg.evaluate("()=>document.querySelector('#defenseAction')?.dataset.hold"))
        await pg.mouse.up()
        print('errors',errs);await b.close()
asyncio.run(main())
