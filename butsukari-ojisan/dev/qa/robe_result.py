import asyncio,sys
from playwright.async_api import async_playwright
TAG=sys.argv[1]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--use-gl=swiftshader","--enable-webgl","--ignore-gpu-blocklist"])
        pg=await (await b.new_context(viewport={"width":390,"height":844},device_scale_factor=3,is_mobile=True,has_touch=True,user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1")).new_page();errs=[]
        pg.on("pageerror",lambda e:errs.append(str(e)[:200]))
        await pg.goto("http://127.0.0.1:8766/index.html");await pg.wait_for_timeout(9000)
        for k in ['yukata','samue']:
            await pg.evaluate("(k)=>{const a=gen(),b=gen();a.ojiLook={v:1,outfit:'outfit.'+k};data.bag=[a,b];bag=data.bag;id=0;data.id=0;data.coins=300;data.starterBoutV1=1;data.wins=3;home();SLTutorial.homeFight();SLleague.random()}",k)
            await pg.wait_for_timeout(1500)
            await pg.evaluate("()=>{[...document.querySelectorAll('#ui button')].find(b=>/勝負開始/.test(b.textContent)).click()}");await pg.wait_for_timeout(700)
            await pg.evaluate("()=>{if(tutorialPause){SLTutorial.move?.(2);beginAfterGuide()} OjiWalkers.reset(true)}")
            await pg.wait_for_timeout(2500)
            await pg.screenshot(path=f"/home/claude/shots/rr_{TAG}_{k}_fight.png")
            for i in range(80):
                await pg.wait_for_timeout(250)
                if await pg.evaluate("()=>OjiWalkers.list().length>0"):break
            await pg.evaluate("()=>{const w=OjiWalkers.list()[0];if(!w)return;P.x=w.pose.x-.3;P.z=w.pose.z;P.vx=4;P.vz=0}")
            await pg.wait_for_timeout(7000)
            print(k,await pg.evaluate("()=>mode"));await pg.screenshot(path=f"/home/claude/shots/rr_{TAG}_{k}_result.png")
        print('errors',errs);await b.close()
asyncio.run(main())
