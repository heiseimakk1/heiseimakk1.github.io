import asyncio, sys, json
from playwright.async_api import async_playwright
PC=len(sys.argv)>1
SETUP="""()=>{const a=gen(),b=gen(); data.bag=[a,b]; bag=data.bag; id=0; data.id=0; data.coins=99999; data.starterBoutV1=1;
 OjiShop.avail(); const S=OjiShopStore; let d=S.awards(data,{legacy:true}).next;
 for(const o of S.list.filter(o=>['outfit','accessory'].includes(o.kind)&&o.method==='shop'&&S.isReady(o.id)).slice(0,14)){const p=S.buy(d,o.id);if(p.ok)d=p.next}
 commit(d);data=d;bag=data.bag; home(); OjiShop.wardrobe(0); return {mode,owned:Object.keys(d[S.NS].owned).length}}"""
ST="""()=>({mode,ok:!document.querySelector('.ojiWearOk')?.disabled,changes:document.querySelector('.ojiWearChanges')?.innerText.replace(/\\s+/g,' ').trim(),tiles:document.querySelectorAll('.ojiWearTile').length,frame:[...document.querySelectorAll('.ojiWearFrames button')].find(b=>b.getAttribute('aria-pressed')==='true')?.textContent,saved:JSON.stringify(OjiShopStore.personLook(bag[0]))})"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--use-gl=swiftshader","--enable-webgl","--ignore-gpu-blocklist"])
        args=dict(viewport={"width":1280,"height":800}) if PC else dict(viewport={"width":390,"height":844},device_scale_factor=2,is_mobile=True,has_touch=True,user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1")
        c=await b.new_context(**args); pg=await c.new_page(); errs=[]
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("http://127.0.0.1:8766/index.html"); await pg.wait_for_timeout(9000)
        print(await pg.evaluate(SETUP)); await pg.wait_for_timeout(1800)
        tag='pc' if PC else 'sp'
        await pg.screenshot(path=f"/home/claude/shots/w_{tag}0.png"); print('open',await pg.evaluate(ST))
        await pg.locator('.ojiWearTile:not(.on):not([disabled])').first.click(); await pg.wait_for_timeout(1500)
        await pg.screenshot(path=f"/home/claude/shots/w_{tag}1.png"); print('try outfit',await pg.evaluate(ST))
        await pg.locator('.ojiWearTabs button').nth(2).click(); await pg.wait_for_timeout(500)
        await pg.locator('.ojiWearSubs button').nth(1).click(); await pg.wait_for_timeout(500)
        t=pg.locator('.ojiWearTile[data-item]:not([disabled])')
        if await t.count(): await t.first.click(); await pg.wait_for_timeout(1500)
        await pg.screenshot(path=f"/home/claude/shots/w_{tag}2.png"); print('try glasses',await pg.evaluate(ST))
        cb=pg.locator('.ojiWearCompare'); box=await cb.bounding_box()
        await pg.mouse.move(box['x']+10,box['y']+10); await pg.mouse.down(); await pg.wait_for_timeout(900)
        await pg.screenshot(path=f"/home/claude/shots/w_{tag}3.png"); print('compare',await pg.evaluate("()=>OjiShop&&document.querySelector('.ojiWearCompare')?1:0"))
        await pg.mouse.up(); await pg.wait_for_timeout(300)
        await pg.locator('.ojiWearOk').click(); await pg.wait_for_timeout(1200)
        await pg.screenshot(path=f"/home/claude/shots/w_{tag}4.png"); print('commit',await pg.evaluate(ST))
        print('stored',await pg.evaluate("()=>JSON.stringify(JSON.parse(localStorage.ojisanV1).bag[0].ojiLook)"))
        # dirty + back twice
        await pg.locator('.ojiWearTabs button').nth(1).click(); await pg.wait_for_timeout(300)
        await pg.locator('.ojiWearTile:not(.on):not([disabled])[data-item]').first.click(); await pg.wait_for_timeout(500)
        await pg.locator('.ojiShopBack').click(); await pg.wait_for_timeout(500); print('back1',await pg.evaluate("()=>({mode,warn:!!document.querySelector('.ojiWearWarn')})"))
        await pg.locator('.ojiShopBack').click(); await pg.wait_for_timeout(1200); print('back2',await pg.evaluate("()=>({mode,focus:roomInspect?.i,look:JSON.stringify(OjiShopStore.personLook(bag[0]))})"))
        print('errors',errs or 0); await b.close()
asyncio.run(main())
