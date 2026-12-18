import asyncio
from playwright.async_api import async_playwright
UA="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1"
async def run(p,tag,vp,mobile=True):
    b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--use-gl=swiftshader","--enable-webgl","--ignore-gpu-blocklist"])
    kw=dict(viewport=vp)
    if mobile:kw.update(device_scale_factor=2,is_mobile=True,has_touch=True,user_agent=UA)
    pg=await (await b.new_context(**kw)).new_page();errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e)[:200]))
    await pg.goto("http://127.0.0.1:8766/index.html");await pg.wait_for_timeout(9000)
    await pg.evaluate("()=>{const l=[];for(let i=0;i<3;i++)l.push(gen());data.bag=l;bag=data.bag;id=0;data.id=0;data.coins=300;data.starterBoutV1=1;data.wins=3;list();rosterPick(1);rosterPick(1)}")
    await pg.wait_for_timeout(1500)
    print(tag,await pg.evaluate("""()=>{const d=document.querySelector('.ojiProfileLookCorner').getBoundingClientRect(),c=document.querySelector('#ui .foot.profileDeck').getBoundingClientRect();return {mode,dress:[d.left,d.top,d.right,d.bottom].map(Math.round),deckTop:Math.round(c.top),vw:innerWidth,btns:[...document.querySelectorAll('.profileDeck .row button')].map(b=>b.innerText.replace(/\\s+/g,' '))}}"""))
    await pg.screenshot(path=f"/home/claude/shots/pf_{tag}.png")
    await pg.locator('.ojiProfileLookCorner button').click();await pg.wait_for_timeout(1200)
    print(tag,'wardrobe',await pg.evaluate("()=>({mode,who:document.querySelector('.ojiWearActor select')?.selectedOptions?.[0]?.textContent,want:bag[1].name})"),errs)
    await b.close()
async def main():
    async with async_playwright() as p:
        await run(p,'sp',{"width":390,"height":844});await run(p,'x',{"width":393,"height":562});await run(p,'pc',{"width":1280,"height":800},False)
asyncio.run(main())
