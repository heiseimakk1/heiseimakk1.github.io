import asyncio,sys
from playwright.async_api import async_playwright
UA="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1"
async def run(p,tag,vp,mobile):
    b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--use-gl=swiftshader","--enable-webgl","--ignore-gpu-blocklist"])
    kw=dict(viewport=vp)
    if mobile:kw.update(device_scale_factor=2,is_mobile=True,has_touch=True,user_agent=UA)
    pg=await (await b.new_context(**kw)).new_page();errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e)[:200]))
    await pg.goto("http://127.0.0.1:8766/index.html");await pg.wait_for_timeout(9000)
    await pg.evaluate("()=>{const a=gen(),b=gen();data.bag=[a,b];bag=data.bag;id=0;data.id=0;data.coins=300;data.starterBoutV1=1;data.wins=3;home();SLTutorial.homeFight();SLleague.random()}");await pg.wait_for_timeout(1500)
    await pg.evaluate("()=>{[...document.querySelectorAll('#ui button')].find(b=>/勝負開始/.test(b.textContent)).click()}");await pg.wait_for_timeout(700)
    await pg.evaluate("()=>{if(tutorialPause){SLTutorial.move?.(2);beginAfterGuide()}}");await pg.wait_for_timeout(1500)
    async def shot(n):
        await pg.evaluate("()=>{if(mode==='fight'){E.wait=9;P.bal=100;E.bal=100;P.x=0;P.z=1.2;E.x=0;E.z=-1.2;P.vx=P.vz=E.vx=E.vz=0}}")
        bb=await pg.locator('#ultraAction').bounding_box()
        await pg.screenshot(path=f"/home/claude/shots/ur_{tag}_{n}.png",clip={"x":max(0,bb['x']-80),"y":max(0,bb['y']-70),"width":bb['width']+120,"height":bb['height']+110})
    for n,v in [('0',0),('40',40),('85',85)]:
        await pg.evaluate("(v)=>{P.ult=v;P.ultLeft=0}",v);await pg.wait_for_timeout(450);await shot(n)
    await pg.evaluate("()=>{P.ult=100}");await pg.wait_for_function("()=>document.querySelector('#ultraAction').classList.contains('ultraFull')");await pg.wait_for_timeout(60);await shot('full_flash')
    print(tag,'flash class',await pg.evaluate("()=>document.querySelector('#ultraAction').className"))
    await pg.wait_for_timeout(1200);await shot('full_a')
    await pg.wait_for_timeout(500);await shot('full_b')
    ok=await pg.evaluate("()=>{E.x=P.x+3;E.z=P.z;return canUltra(P)}")
    await pg.evaluate("()=>useUltra()");await pg.wait_for_function("()=>document.querySelector('#ultraAction')?.classList.contains('ultraBurst')",timeout=5000);await shot('burst')
    print(tag,'canUltra',ok,'after',await pg.evaluate("()=>({ult:P.ult,cls:document.querySelector('#ultraAction').className})"))
    await pg.wait_for_timeout(900);await shot('after')
    await pg.screenshot(path=f"/home/claude/shots/ur_{tag}_whole.png")
    print(tag,'errors',errs);await b.close()
async def main():
    async with async_playwright() as p:
        await run(p,'sp',{"width":390,"height":844},True)
        await run(p,'x',{"width":393,"height":562},True)
        await run(p,'pc',{"width":1280,"height":800},False)
asyncio.run(main())
