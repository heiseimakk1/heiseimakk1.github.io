import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--use-gl=swiftshader","--enable-webgl","--ignore-gpu-blocklist"])
        pg=await (await b.new_context(viewport={"width":390,"height":844},device_scale_factor=3,is_mobile=True,has_touch=True,user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1")).new_page();errs=[]
        pg.on("pageerror",lambda e:errs.append(str(e)[:200]))
        await pg.goto("http://127.0.0.1:8766/index.html");await pg.wait_for_timeout(9000)
        for k in ['yukata','samue','market']:
            r=await pg.evaluate("""(k)=>{const a=gen();a.ojiLook={v:1,outfit:'outfit.'+k};data.bag=[a,gen()];bag=data.bag;id=0;data.id=0;data.coins=99999;data.starterBoutV1=1;data.wins=3;home();OjiShop.wardrobe(0);return JSON.stringify(OjiShopStore.personLook(bag[0]))}""",k)
            await pg.wait_for_timeout(2500)
            fb=pg.locator('.ojiWearFrames button')
            await pg.wait_for_timeout(300)
            await pg.screenshot(path=f"/home/claude/shots/rg_{k}.png");print(k,r)
        print('errors',errs)
        await b.close()
asyncio.run(main())
