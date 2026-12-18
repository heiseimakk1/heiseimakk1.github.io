import asyncio
from playwright.async_api import async_playwright
UA="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1"
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--use-gl=swiftshader","--enable-webgl","--ignore-gpu-blocklist"])
        pg=await (await b.new_context(viewport={"width":390,"height":844},device_scale_factor=2,is_mobile=True,has_touch=True,user_agent=UA)).new_page();errs=[]
        pg.on("pageerror",lambda e:errs.append(str(e)[:200]))
        await pg.goto("http://127.0.0.1:8766/index.html");await pg.wait_for_timeout(9000)
        await pg.evaluate("()=>{const l=[];for(let i=0;i<3;i++)l.push(gen());data.bag=l;bag=data.bag;id=1;data.id=1;data.coins=5000;data.starterBoutV1=1;data.wins=3;const S=OjiShopStore,p=S.prepare(data),d=p.next,NS=S.NS,st=d[NS],i=st.active,rooms=st.rooms.slice();rooms[i]={...rooms[i],size:'medium',sizes:3,people:d.bag.slice(0,2).map(o=>o.shopPersonId)};data={...d,[NS]:{...st,rooms}};bag=data.bag;localStorage.setItem('ojiRoomSpaceNoteV1','1');save();scout()}")
        await pg.wait_for_timeout(1200)
        before=await pg.evaluate("()=>({id,entrant:bag[id].name,room:[...boardRoomRosterState().people].length})")
        print('before',before)
        await pg.evaluate("()=>drawBatch(1)");await pg.wait_for_timeout(2500)
        print('pending',await pg.evaluate("()=>({mode,pending:!!data.pending,id})"))
        # skip the movie to the receipt
        for i in range(12):
            m=await pg.evaluate("()=>mode")
            print(i,m,await pg.evaluate("()=>[...document.querySelectorAll('#ui button')].map(b=>b.textContent.trim().slice(0,12)).filter(Boolean).join('|')"))
            ok=await pg.evaluate("()=>{const b=[...document.querySelectorAll('#ui button')].find(b=>/^戻る$/.test(b.textContent.trim()));if(b){b.click();return true}return false}")
            if ok:break
            await pg.evaluate("()=>{const b=[...document.querySelectorAll('#ui button')].find(b=>/スキップ|次へ|閉じる/.test(b.textContent));b&&b.click();SLpack.finish?.()}")
            await pg.wait_for_timeout(900)
        await pg.wait_for_timeout(1500)
        print('after back',await pg.evaluate("()=>({mode,pending:!!data.pending,id,entrant:bag[id].name})"))
        await pg.evaluate("()=>home()");await pg.wait_for_timeout(1500)
        print('after',await pg.evaluate("()=>({mode,id,entrant:bag[id].name,bag:bag.length,room:[...boardRoomRosterState().people].length,note:document.querySelector('.ojiRoomNote')?.innerText.replace(/\\s+/g,' ')})"))
        await pg.screenshot(path="/home/claude/shots/pk_after.png")
        print('errors',errs);await b.close()
asyncio.run(main())
