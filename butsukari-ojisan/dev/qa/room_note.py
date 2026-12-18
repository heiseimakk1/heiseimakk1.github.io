import asyncio
from playwright.async_api import async_playwright
UA="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1"
async def run(p,tag,vp):
    b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--use-gl=swiftshader","--enable-webgl","--ignore-gpu-blocklist"])
    pg=await (await b.new_context(viewport=vp,device_scale_factor=2,is_mobile=True,has_touch=True,user_agent=UA)).new_page();errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e)[:200]))
    await pg.goto("http://127.0.0.1:8766/index.html");await pg.wait_for_timeout(9000)
    await pg.evaluate("()=>{const l=[];for(let i=0;i<5;i++)l.push(gen());data.bag=l;bag=data.bag;id=0;data.id=0;data.coins=300;data.starterBoutV1=1;data.wins=3;localStorage.removeItem('ojiRoomSpaceNoteV1');const S=OjiShopStore,p=S.prepare(data),d=p.next,NS=S.NS,st=d[NS],i=st.active,rooms=st.rooms.slice();rooms[i]={...rooms[i],size:'small',sizes:1,people:d.bag.slice(0,2).map(o=>o.shopPersonId)};data={...d,[NS]:{...st,rooms}};bag=data.bag;home()}");await pg.wait_for_timeout(1500)
    print(tag,'small',await pg.evaluate("()=>({head:document.querySelector('.roomAnnounce')?.textContent,note:!!document.querySelector('.ojiRoomNote')})"))
    await pg.screenshot(path=f"/home/claude/shots/rn_{tag}_small.png")
    await pg.evaluate("""()=>{const S=OjiShopStore,p=S.prepare(data);const d=p.next,NS=S.NS,s=d[NS],i=s.active;const rooms=s.rooms.slice();rooms[i]={...rooms[i],size:'medium',sizes:(rooms[i].sizes??1)|2,people:d.bag.slice(0,2).map(o=>o.shopPersonId)};delete rooms[i].starterCompact;data={...d,[NS]:{...s,rooms}};bag=data.bag;list();}""");await pg.wait_for_timeout(600)
    await pg.evaluate("()=>home()");await pg.wait_for_timeout(1500)
    print(tag,'medium',await pg.evaluate("()=>({head:document.querySelector('.roomAnnounce')?.textContent,note:document.querySelector('.ojiRoomNote')?.innerText.replace(/\\s+/g,' ')})"))
    await pg.screenshot(path=f"/home/claude/shots/rn_{tag}_note.png")
    await pg.locator('.ojiRoomNote .ojiTourNext').click();await pg.wait_for_timeout(1000)
    print(tag,'after go',await pg.evaluate("()=>mode"))
    await pg.screenshot(path=f"/home/claude/shots/rn_{tag}_list.png")
    await pg.evaluate("()=>home()");await pg.wait_for_timeout(1200)
    print(tag,'again',await pg.evaluate("()=>!!document.querySelector('.ojiRoomNote')"),'errors',errs)
    await b.close()
async def main():
    async with async_playwright() as p:
        await run(p,'sp',{"width":390,"height":844});await run(p,'x',{"width":393,"height":562})
asyncio.run(main())
