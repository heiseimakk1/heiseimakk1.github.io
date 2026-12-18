import asyncio,sys
from playwright.async_api import async_playwright
TAG=sys.argv[1]
UA="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1"
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--use-gl=swiftshader","--enable-webgl","--ignore-gpu-blocklist"])
        pg=await (await b.new_context(viewport={"width":390,"height":844},device_scale_factor=3,is_mobile=True,has_touch=True,user_agent=UA)).new_page();errs=[]
        pg.on("pageerror",lambda e:errs.append(str(e)[:200]))
        await pg.goto("http://127.0.0.1:8766/index.html");await pg.wait_for_timeout(9000)
        setup="()=>{const a=gen(),b=gen();a.ojiLook={v:1,outfit:'outfit.rumpled-suit',accessories:{wrist:'accessory.wristwatch'}};data.bag=[a,b];bag=data.bag;id=0;data.id=0;data.coins=300;data.starterBoutV1=1;data.wins=3;}"
        await pg.evaluate(setup)
        # win pose: fists up, watch near shoulder
        await pg.evaluate("()=>{foe=bag[1];won=true;drawn=false;reason='転倒';hits=3;peak=1;fightRewardSaved=true;result();age=2.0}");await pg.wait_for_timeout(1200)
        await pg.evaluate("()=>{age=2.0;boardVsResult()}");await pg.wait_for_timeout(100)
        await pg.screenshot(path=f"/home/claude/shots/w_{TAG}_win.png",clip={"x":60,"y":80,"width":270,"height":260})
        # profile full body via inspect, three spins
        for k,sp in enumerate([0,0.9,-0.9,2.6]):
            await pg.evaluate("(s)=>{list();rosterView=0;inspectMan();spin=s}",sp);await pg.wait_for_timeout(1300)
            await pg.screenshot(path=f"/home/claude/shots/w_{TAG}_ins{k}.png")
        print('errors',errs);await b.close()
asyncio.run(main())
