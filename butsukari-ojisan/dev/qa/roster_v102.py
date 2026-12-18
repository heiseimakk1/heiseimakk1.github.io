import asyncio
from playwright.async_api import async_playwright
UA="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1"
async def run(p,tag,vp,mobile=True):
    b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--use-gl=swiftshader","--enable-webgl","--ignore-gpu-blocklist"])
    kw=dict(viewport=vp)
    if mobile:kw.update(device_scale_factor=2,is_mobile=True,has_touch=True,user_agent=UA)
    pg=await (await b.new_context(**kw)).new_page();errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e)[:200]))
    S=lambda n:pg.screenshot(path=f"/home/claude/shots/rv_{tag}_{n}.png")
    await pg.goto("http://127.0.0.1:8766/index.html");await pg.wait_for_timeout(9000)
    await pg.evaluate("()=>{const l=[];for(let i=0;i<8;i++)l.push(gen());data.bag=l;bag=data.bag;id=0;data.id=0;data.coins=300;data.starterBoutV1=1;data.wins=3;const S=OjiShopStore,p=S.prepare(data),d=p.next,NS=S.NS,st=d[NS],i=st.active,rooms=st.rooms.slice();rooms[i]={...rooms[i],size:'medium',sizes:3,people:d.bag.slice(0,3).map(o=>o.shopPersonId)};data={...d,[NS]:{...st,rooms}};bag=data.bag;localStorage.setItem('ojisanRosterSortV1','arrival');rosterSort='arrival';save();list()}")
    await pg.wait_for_timeout(1500);await S('a')
    rows=pg.locator('[data-oji-fighter-select]')
    await rows.nth(4).click();await pg.wait_for_timeout(900);await S('b_view4')
    st=lambda:pg.evaluate("()=>({mode,id,view:rosterViewed(),badge:document.querySelector('.rosterAvatarBadge')?.textContent,set:document.querySelector('.rosterBattleSet')?.textContent,marks:[...document.querySelectorAll('.boardRoomResident')].map(e=>e.textContent).join(',')})")
    print(tag,'view4',await st())
    await pg.locator('[data-room-resident="4"]').click();await pg.wait_for_timeout(600)
    print(tag,'toggle4',await st())
    await pg.locator('.rosterBattleSet').click();await pg.wait_for_timeout(900);await S('c_entrant4')
    print(tag,'entrant4',await st())
    await rows.nth(2).click();await pg.wait_for_timeout(700)
    await rows.nth(2).click();await pg.wait_for_timeout(1200);await S('d_profile2')
    print(tag,'profile',await pg.evaluate("()=>({mode,name:document.querySelector('.profileNameRow h2')?.textContent,bagname:bag[2].name,entrant:id})"))
    await pg.evaluate("()=>list()");await pg.wait_for_timeout(900)
    print(tag,'back list view',await st())
    await pg.locator('.rosterSort select').select_option('room');await pg.wait_for_timeout(700);await S('e_room')
    print(tag,'room filter rows',await pg.evaluate("()=>document.querySelectorAll('.boardRosterEntry').length"))
    await pg.locator('.rosterSort select').select_option('arrival');await pg.wait_for_timeout(500)
    await pg.locator('.rosterDeck button', has_text='おじリウムへ').last.click();await pg.wait_for_timeout(900)
    print(tag,'home?',await pg.evaluate("()=>mode"),'errors',errs)
    await b.close()
async def main():
    async with async_playwright() as p:
        await run(p,'sp',{"width":390,"height":844});await run(p,'x',{"width":393,"height":562});await run(p,'pc',{"width":1280,"height":800},False)
asyncio.run(main())
