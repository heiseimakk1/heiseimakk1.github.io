import asyncio, json, sys
from playwright.async_api import async_playwright
PC=len(sys.argv)>1
SETUP="""()=>{const a=gen(),b=gen(),c=gen(); data.bag=[a,b,c]; bag=data.bag; id=0; data.id=0; data.coins=300; data.starterBoutV1=1; home(); return {men:men.length}}"""
ST="""()=>({mode,card:!!document.querySelector('.ojiFocusCard'),open:document.querySelector('.ojiFocusCard')?.dataset.open,fw:+(tankView.fw||0).toFixed(2),zoom:+tankView.zoom.toFixed(2),focus:roomInspect?roomInspect.i:null,id,footShown:!!document.querySelector('#ui .foot')?.offsetParent,fightLabel:document.querySelector('.ojiFocusFight')?.textContent})"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--use-gl=swiftshader","--enable-webgl","--ignore-gpu-blocklist"])
        args=dict(viewport={"width":1280,"height":800}) if PC else dict(viewport={"width":390,"height":844},device_scale_factor=2,is_mobile=True,has_touch=True,user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1")
        c=await b.new_context(**args); pg=await c.new_page(); errs=[]
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("http://127.0.0.1:8766/index.html"); await pg.wait_for_timeout(9000)
        print(await pg.evaluate(SETUP)); await pg.wait_for_timeout(2000)
        tag='pc' if PC else 'sp'
        await pg.screenshot(path=f"/home/claude/shots/f_{tag}0.png")
        await pg.evaluate("()=>roomTapTarget(men[1])"); await pg.wait_for_timeout(1800)
        await pg.screenshot(path=f"/home/claude/shots/f_{tag}1.png"); print('focus1',await pg.evaluate(ST))
        await pg.evaluate("()=>roomTapTarget(men[0])"); await pg.wait_for_timeout(1800)
        await pg.screenshot(path=f"/home/claude/shots/f_{tag}2.png"); print('focus0',await pg.evaluate(ST))
        await pg.locator('.ojiFocusToggle').click(); await pg.wait_for_timeout(700)
        await pg.screenshot(path=f"/home/claude/shots/f_{tag}3.png"); print('open',await pg.evaluate(ST))
        await pg.locator('.ojiFocusToggle').click(); await pg.wait_for_timeout(400)
        await pg.locator('.ojiFocusLeave').click(); await pg.wait_for_timeout(1800)
        await pg.screenshot(path=f"/home/claude/shots/f_{tag}4.png"); print('leave',await pg.evaluate(ST))
        # fight with a non-entrant
        await pg.evaluate("()=>roomTapTarget(men.find(a=>a.i!==id))"); await pg.wait_for_timeout(1200)
        who=await pg.evaluate("()=>roomInspect.i")
        await pg.locator('.ojiFocusFight').click(); await pg.wait_for_timeout(1500)
        print('fight',who,await pg.evaluate("()=>({mode,id,saved:JSON.parse(localStorage.ojisanV1||'{}').id})"))
        await pg.screenshot(path=f"/home/claude/shots/f_{tag}5.png")
        print('errors',errs or 0); await b.close()
asyncio.run(main())
