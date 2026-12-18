import asyncio,sys,json
from playwright.async_api import async_playwright
TAG=sys.argv[1]; CFG=sys.argv[2] if len(sys.argv)>2 else ''
OUTFITS=['rumpled-suit']
TIMES=[0.6,0.9,1.15,1.45,1.75,2.05]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--use-gl=swiftshader","--enable-webgl","--ignore-gpu-blocklist"])
        pg=await (await b.new_context(viewport={"width":390,"height":844},device_scale_factor=2,is_mobile=True,has_touch=True,user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1")).new_page();errs=[]
        pg.on("pageerror",lambda e:errs.append(str(e)[:200]))
        await pg.goto("http://127.0.0.1:8766/index.html");await pg.wait_for_timeout(9000)
        if CFG:await pg.evaluate("(c)=>Object.assign(BOARD_CHEER,JSON.parse(c))",CFG)
        for k in OUTFITS:
          for w in ['win','lose']:
            await pg.evaluate("""([k,w])=>{const a=gen(),b=gen();a.ojiLook={v:1,outfit:'outfit.'+k};data.bag=[a,b];bag=data.bag;id=0;data.id=0;data.coins=300;data.starterBoutV1=1;data.wins=3;
              foe=b;won=w==='win';drawn=false;reason='転倒';hits=3;peak=1;fightRewardSaved=true;result();window.__freeze=true}""",[k,w])
            await pg.wait_for_timeout(900)
            for t in TIMES:
                await pg.evaluate("(t)=>{age=t;boardVsResult()}",t)
                await pg.wait_for_timeout(60)
                await pg.screenshot(path=f"/home/claude/shots/ps_{TAG}_{k}_{w}_{t}.png",clip={"x":0,"y":70,"width":390,"height":300})
        print('errors',errs);await b.close()
asyncio.run(main())
