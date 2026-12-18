import asyncio
from playwright.async_api import async_playwright
SETUP="""()=>{const a=gen(),b=gen(); data.bag=[a,b]; bag=data.bag; id=0; data.id=0; data.coins=99999; data.starterBoutV1=1;
 OjiShop.avail(); const S=OjiShopStore; let d=S.awards(data,{legacy:true}).next;
 for(const o of S.list.filter(o=>['outfit','accessory','skin'].includes(o.kind)&&o.method==='shop'&&S.isReady(o.id)&&o.id!=='skin.baby')){const p=S.buy(d,o.id);if(p.ok)d=p.next}
 commit(d);data=d;bag=data.bag; home(); OjiShop.wardrobe(0); return 1}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--use-gl=swiftshader","--enable-webgl","--ignore-gpu-blocklist"])
        pg=await (await b.new_context(viewport={"width":390,"height":844},is_mobile=True,has_touch=True)).new_page(); errs=[]
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("http://127.0.0.1:8766/index.html"); await pg.wait_for_timeout(9000)
        await pg.evaluate(SETUP); await pg.wait_for_timeout(800)
        # outfit then skin
        print('A',await pg.evaluate("""()=>{OjiShop.tryOn('outfit.aloha');OjiShop.tryOn('skin.dinosaur');OjiShop.wearCommit();return JSON.stringify(OjiShopStore.personLook(bag[0]))}"""))
        # back from skin to outfit + glasses
        print('B',await pg.evaluate("""()=>{OjiShop.tryOn('outfit.chef');const g=OjiShopStore.list.find(o=>o.slot==='glasses'&&OjiShopStore.stock(data,o.id));if(g)OjiShop.tryOn(g.id);OjiShop.wearCommit();return JSON.stringify(OjiShopStore.personLook(bag[0]))}"""))
        # buy in the shop and come back: the item shows up
        await pg.evaluate("()=>{OjiShop.wearTab('skin');OjiShop.open('skin')}"); await pg.wait_for_timeout(400)
        await pg.evaluate("()=>{OjiShop.pick('skin.baby');OjiShop.ask();OjiShop.confirm();OjiShop.back();OjiShop.back()}"); await pg.wait_for_timeout(600)
        print('C',await pg.evaluate("()=>({mode,baby:!!document.querySelector('.ojiWearTile[data-item=\"skin.baby\"]')})"))
        # unsaved try-on + switch actor
        await pg.evaluate("()=>{OjiShop.wearTab('outfit');OjiShop.tryOn('outfit.golf');OjiShop.actor('1')}"); await pg.wait_for_timeout(400)
        print('D1',await pg.evaluate("()=>({warn:document.querySelector('.ojiWearWarn')?.textContent,sel:document.querySelector('.ojiWearActor select').value})"))
        await pg.evaluate("()=>OjiShop.actor('1')"); await pg.wait_for_timeout(400)
        print('D2',await pg.evaluate("()=>({sel:document.querySelector('.ojiWearActor select').value,warn:!!document.querySelector('.ojiWearWarn')})"))
        # failed save shows the reason
        print('E',await pg.evaluate("""()=>{const NS=OjiShopStore.NS;OjiShop.tryOn('outfit.aloha');const d=structuredClone(data);delete d[NS].owned['outfit.aloha'];commit(d);data=d;bag=data.bag;OjiShop.wearCommit();return document.querySelector('.ojiWearWarn')?.textContent}"""))
        await pg.screenshot(path="/home/claude/shots/wfix.png")
        print('errors',errs or 0); await b.close()
asyncio.run(main())
