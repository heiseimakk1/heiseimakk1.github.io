import asyncio,sys
from playwright.async_api import async_playwright
UA="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1"
async def run(p,tag,vp,mobile):
    b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--use-gl=swiftshader","--enable-webgl","--ignore-gpu-blocklist"])
    kw=dict(viewport=vp)
    if mobile:kw.update(device_scale_factor=2,is_mobile=True,has_touch=True,user_agent=UA)
    pg=await (await b.new_context(**kw)).new_page();errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e)[:200]))
    S=lambda n:pg.screenshot(path=f"/home/claude/shots/c_{tag}_{n}.jpg",type='jpeg',quality=72)
    await pg.goto("http://127.0.0.1:8766/index.html");await pg.wait_for_timeout(9000)
    await pg.evaluate("()=>{const l=[];for(let i=0;i<4;i++)l.push(gen());data.bag=l;bag=data.bag;id=0;data.id=0;data.coins=1200;data.starterBoutV1=1;data.wins=3;home();SLTutorial.roomTour()}")
    await pg.wait_for_timeout(1200)
    for i in range(5):
        await pg.locator('[data-oji-tour-card] .ojiTourNext').click();await pg.wait_for_timeout(500)
    await pg.locator('[data-oji-tour-hit]').click();await pg.wait_for_timeout(1000)
    for i in range(3):
        await S(f"tour{i}")
        print(tag,'tour',i,await pg.evaluate("""()=>{const c=document.querySelector('[data-oji-tour-card]'),r=c.getBoundingClientRect();const l=[...document.querySelectorAll('.ojiTourLit')].map(n=>n.getBoundingClientRect());return {card:[Math.round(r.left),Math.round(r.top),Math.round(r.right),Math.round(r.bottom)],vw:innerWidth,vh:innerHeight,litBottom:Math.round(Math.max(...l.map(x=>x.bottom))),overlap:l.some(x=>x.bottom>r.top&&x.top<r.bottom)}}"""))
        await pg.locator('[data-oji-tour-card] .ojiTourNext').click();await pg.wait_for_timeout(700)
    print(tag,'tour closed',await pg.evaluate("()=>!document.querySelector('.ojiTour')&&!document.querySelector('[data-oji-tour-card]')"))
    await pg.evaluate("()=>{document.querySelector('dialog.ojiRightDrawer')?.close?.();home()}");await pg.wait_for_timeout(900)
    # observation card: longest text case
    await pg.evaluate("()=>{const a=men.find(a=>a.i===1)||men[0];roomFocusEnter(a)}");await pg.wait_for_timeout(1800)
    await S("focus")
    print(tag,'focus',await pg.evaluate("""()=>{const c=document.querySelector('.ojiFocusCard'),b=c.querySelector('.ojiFocusBody'),r=c.getBoundingClientRect();return {top:Math.round(r.top/innerHeight*100)+'%',clipped:b.scrollHeight>b.clientHeight+1,h3:getComputedStyle(c.querySelector('.profileSkillPanel h3')).display}}"""))
    await pg.evaluate("()=>{roomFocusExit?.();home();OjiShop.open?.()}");await pg.wait_for_timeout(800)
    print(tag,'mode',await pg.evaluate("()=>mode"))
    await pg.evaluate("()=>{if(mode!=='oji-shop'){scout?.()}}");await pg.wait_for_timeout(500)
    await browser_dummy(pg)
    ok=await pg.evaluate("()=>OjiSurgery.open()");await pg.wait_for_timeout(1500)
    print(tag,'surgery',ok,await pg.evaluate("()=>mode"));await S("surg_face")
    await pg.evaluate("()=>OjiSurgery.tab('parts')");await pg.wait_for_timeout(900);await S("surg_parts")
    await pg.evaluate("()=>OjiSurgery.tab('hair')");await pg.wait_for_timeout(600)
    await pg.locator('.ojiSurgeryChoices button').nth(2).click();await pg.wait_for_timeout(900)
    box=await pg.locator('.ojiSurgeryPortrait').bounding_box()
    await pg.mouse.move(box['x']+box['width']/2,box['y']+box['height']/2);await pg.mouse.down();await pg.mouse.move(box['x']+box['width']/2+90,box['y']+box['height']/2,steps=6);await pg.mouse.up();await pg.wait_for_timeout(1200)
    await S("surg_hair_drag")
    await pg.locator('#ojiSurgeryAsk').click();await pg.wait_for_timeout(700);await S("surg_confirm")
    await pg.locator('#ojiSurgeryConfirm').click();await pg.wait_for_timeout(900)
    print(tag,'bought',await pg.evaluate("()=>({coins:data.coins,note:document.querySelector('.ojiSurgeryNote')?.textContent})"),'errors',len(errs),errs[:2])
    await b.close()
async def browser_dummy(pg):
    m=await pg.evaluate("()=>mode")
    if m!='oji-shop':
        await pg.evaluate("()=>{home()}");await pg.wait_for_timeout(400)
        await pg.locator('[data-oji-room-entry=\"shop\"]').click();await pg.wait_for_timeout(900)
        await pg.get_by_role('button',name='用品店').first.click();await pg.wait_for_timeout(900)
        print('  via buttons ->',await pg.evaluate("()=>mode"))
async def main():
    async with async_playwright() as p:
        await run(p,'sp',{"width":390,"height":844},True)
        await run(p,'x',{"width":393,"height":562},True)
        await run(p,'pc',{"width":1280,"height":800},False)
asyncio.run(main())
