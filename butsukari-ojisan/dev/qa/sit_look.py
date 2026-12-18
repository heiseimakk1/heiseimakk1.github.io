import asyncio,sys,json
from playwright.async_api import async_playwright
VARS=json.loads(sys.argv[1]);TAG=sys.argv[2]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--use-gl=swiftshader","--enable-webgl","--ignore-gpu-blocklist"])
        pg=await (await b.new_context(viewport={"width":390,"height":844},device_scale_factor=2,is_mobile=True,has_touch=True,user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1")).new_page();errs=[]
        pg.on("pageerror",lambda e:errs.append(str(e)[:200]))
        await pg.goto("http://127.0.0.1:8766/index.html");await pg.wait_for_timeout(9000)
        await pg.evaluate("()=>{const l=[];for(let i=0;i<2;i++)l.push(gen());l[0].ojiLook={v:1,outfit:'outfit.rumpled-suit'};data.bag=l;bag=data.bag;id=1;data.id=1;data.coins=300;data.starterBoutV1=1;data.wins=3;localStorage.setItem('ojiRoomSpaceNoteV1','1');home()}")
        await pg.wait_for_timeout(2500)
        await pg.evaluate("""()=>{const a=men.find(m=>m.i===0);window.__sit=a;globalThis.SIT_DEBUG=a}""")
        await pg.evaluate("()=>roomFocusEnter(window.__sit)");await pg.wait_for_timeout(2500)
        await pg.evaluate("()=>{document.querySelector('.ojiFocusCard').style.display='none'}")
        for k,v in enumerate(VARS):
            await pg.evaluate("(v)=>{globalThis.SIT_FOOT=v}",v);await pg.wait_for_timeout(700)
            await pg.screenshot(path=f"/home/claude/shots/sit_{TAG}_{k}.png",clip={"x":0,"y":150,"width":260,"height":200})
        print('errors',errs);await b.close()
asyncio.run(main())
