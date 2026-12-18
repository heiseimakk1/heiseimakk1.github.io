import asyncio
from playwright.async_api import async_playwright
SETUP="""()=>{const a=gen(),b=gen(); data.bag=[a,b]; bag=data.bag; id=0; data.id=0; data.coins=99999; data.starterBoutV1=1;
 OjiShop.avail(); const S=OjiShopStore; let d=S.awards(data,{legacy:true}).next;
 for(const o of S.list.filter(o=>['outfit','accessory'].includes(o.kind)&&o.method==='shop'&&S.isReady(o.id)).slice(0,8)){const p=S.buy(d,o.id);if(p.ok)d=p.next}
 commit(d);data=d;bag=data.bag; home(); OjiShop.wardrobe(0); return 1}"""
DOTS="()=>({tiles:[...document.querySelectorAll('.ojiWearTile .ojiWearDot')].map(n=>n.closest('button').dataset.item),tabs:[...document.querySelectorAll('.ojiWearTabs button')].filter(b=>b.querySelector('.ojiWearDot')).map(b=>b.dataset.cat)})"
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--use-gl=swiftshader","--enable-webgl","--ignore-gpu-blocklist"])
        c=await b.new_context(viewport={"width":390,"height":844},device_scale_factor=2,is_mobile=True,has_touch=True,user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1")
        pg=await c.new_page(); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("http://127.0.0.1:8766/index.html"); await pg.wait_for_timeout(9000)
        await pg.evaluate(SETUP); await pg.wait_for_timeout(800)
        print('baseline',await pg.evaluate(DOTS))
        # buy a new outfit and a skin through the shop and come back
        await pg.evaluate("""()=>{const S=OjiShopStore;const o=S.list.find(x=>x.kind==='outfit'&&x.method==='shop'&&S.isReady(x.id)&&!S.stock(data,x.id));window.__new=o.id;
          OjiShop.open('outfit');OjiShop.pick(o.id);OjiShop.ask();OjiShop.confirm();OjiShop.back();OjiShop.back()}"""); await pg.wait_for_timeout(700)
        print('after buy',await pg.evaluate(DOTS),await pg.evaluate("()=>window.__new"))
        await pg.screenshot(path="/home/claude/shots/v95_dot.png")
        await pg.evaluate("()=>OjiShop.tryOn(window.__new)"); await pg.wait_for_timeout(500)
        print('after try',await pg.evaluate(DOTS))
        await pg.reload(); await pg.wait_for_timeout(9000)
        await pg.evaluate("()=>{home();OjiShop.wardrobe(0)}"); await pg.wait_for_timeout(800)
        print('after reload',await pg.evaluate(DOTS))
        # drag to turn, then tap to change framing
        v=await pg.locator('.ojiWearView').bounding_box()
        cx,cy=v['x']+v['width']/2,v['y']+v['height']/2
        await pg.mouse.move(cx,cy); await pg.mouse.down(); await pg.mouse.move(cx+120,cy,steps=10); await pg.mouse.up(); await pg.wait_for_timeout(700)
        await pg.screenshot(path="/home/claude/shots/v95_spin.png")
        st="()=>({frame:[...document.querySelectorAll('.ojiWearFrames button')].find(b=>b.getAttribute('aria-pressed')==='true')?.textContent,hint:!!document.querySelector('.ojiWearSpinHint')})"
        print('after drag',await pg.evaluate(st))
        await pg.mouse.click(cx,cy); await pg.wait_for_timeout(500)
        print('after tap',await pg.evaluate(st))
        print('errors',errs or 0); await b.close()
asyncio.run(main())
