import asyncio
from playwright.async_api import async_playwright
UA="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1"
async def run(p,tag,vp,mobile=True):
    b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--use-gl=swiftshader","--enable-webgl","--ignore-gpu-blocklist"])
    kw=dict(viewport=vp)
    if mobile:kw.update(device_scale_factor=2,is_mobile=True,has_touch=True,user_agent=UA)
    pg=await (await b.new_context(**kw)).new_page();errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e)[:200]))
    S=lambda n:pg.screenshot(path=f"/home/claude/shots/hv_{tag}_{n}.png")
    await pg.goto("http://127.0.0.1:8766/index.html");await pg.wait_for_timeout(9000)
    await pg.evaluate("()=>{const l=[];for(let i=0;i<5;i++)l.push(gen());data.bag=l;bag=data.bag;id=0;data.id=0;data.coins=300;data.starterBoutV1=1;data.wins=3;localStorage.setItem('ojiRoomSpaceNoteV1','1');const S=OjiShopStore,p=S.prepare(data),d=p.next,NS=S.NS,st=d[NS],i=st.active,rooms=st.rooms.slice();rooms[i]={...rooms[i],size:'medium',sizes:3,people:d.bag.slice(0,4).map(o=>o.shopPersonId)};data={...d,[NS]:{...st,rooms}};bag=data.bag;save();home()}")
    await pg.wait_for_timeout(2000);await S('home')
    await pg.locator('.ojiHomeRosterFighter').click();await pg.wait_for_timeout(2200);await S('focusEntrant')
    print(tag,'entrant focus',await pg.evaluate("()=>({inspect:roomInspect?.i,id,corner:document.querySelector('.ojiFocusBattle')?.textContent})"))
    await pg.evaluate("()=>roomFocusEnter(men.find(a=>a.i===2))");await pg.wait_for_timeout(1500);await S('focus2')
    print(tag,'other',await pg.evaluate("()=>({inspect:roomInspect?.i,corner:document.querySelector('.ojiFocusBattle')?.textContent})"))
    await pg.locator('.ojiFocusBattle').click();await pg.wait_for_timeout(1200);await S('made2')
    print(tag,'made',await pg.evaluate("()=>({id,saved:JSON.parse(localStorage.ojisanV1).id,corner:document.querySelector('.ojiFocusBattle')?.textContent,line:document.querySelector('.ojiHomeRosterFighter strong')?.textContent,name:bag[2].name})"))
    await pg.evaluate("()=>roomFocusExit()");await pg.wait_for_timeout(600)
    await pg.locator('.ojiHomeRosterOpen').click();await pg.wait_for_timeout(1000)
    print(tag,'open list',await pg.evaluate("()=>mode"),'errors',errs)
    await b.close()
async def main():
    async with async_playwright() as p:
        await run(p,'sp',{"width":390,"height":844});await run(p,'x',{"width":393,"height":562});await run(p,'pc',{"width":1280,"height":800},False)
asyncio.run(main())
