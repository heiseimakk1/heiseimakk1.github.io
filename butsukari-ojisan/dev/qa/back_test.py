import asyncio,sys
from playwright.async_api import async_playwright
async def run(p,vp,mobile,tag):
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'])
    kw=dict(viewport=vp)
    if mobile:kw.update(device_scale_factor=2,is_mobile=True,has_touch=True,user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1")
    pg=await (await b.new_context(**kw)).new_page();errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)[:200]))
    await pg.goto('http://127.0.0.1:8766/index.html');await pg.wait_for_timeout(9000)
    await pg.evaluate("()=>{const a=gen(),b=gen();data.bag=[a,b];bag=data.bag;id=0;data.id=0;data.coins=300;data.starterBoutV1=1;data.wins=3;home()}")
    await pg.wait_for_timeout(800)
    await pg.evaluate("()=>{SLTutorial.homeFight();SLleague.random()}");await pg.wait_for_timeout(1500)
    print(tag,'vs?',await pg.evaluate("()=>mode"))
    await pg.screenshot(path=f'/home/claude/shots/bk_{tag}_vs.jpg',type='jpeg',quality=75)
    await pg.get_by_role('button',name='ウルト・スキルの詳細').first.click();await pg.wait_for_timeout(1200)
    print(tag,'tactics?',await pg.evaluate("()=>mode"))
    await pg.screenshot(path=f'/home/claude/shots/bk_{tag}_tac.jpg',type='jpeg',quality=75)
    await pg.locator('.ojiContextBack').first.click();await pg.wait_for_timeout(1200)
    print(tag,'back->',await pg.evaluate("()=>mode"))
    await pg.locator('.ojiContextBack').first.click();await pg.wait_for_timeout(1200)
    print(tag,'back->',await pg.evaluate("()=>mode"),'errors',len(errs),errs[:2])
    await b.close()
async def main():
    async with async_playwright() as p:
        await run(p,{"width":390,"height":844},True,'sp');await run(p,{"width":1280,"height":800},False,'pc')
asyncio.run(main())
