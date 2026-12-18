import asyncio, json
from playwright.async_api import async_playwright
SETUP="""()=>{
 const o=gen(); o.xp=3; o.used=0; data.bag=[o]; bag=data.bag; id=0; data.id=0;
 data.trainingInvite={id:0,level:lvl(o)};
 SLleague.resultNav=()=>row(btn('次の大会へ','SLleague.ranks()')+btn('おじリウムへ ›','home()','big'));
 won=true; drawn=false; hits=3; peak=0.6; reason='場外'; result();
 const pinned=[...document.querySelectorAll('#ui .foot>.row.nav:last-child button')].map(b=>b.textContent.trim());
 const all=[...document.querySelectorAll('#ui .foot button')].map(b=>b.textContent.trim());
 return {mode, invite:hasTrainingInvite(), pinned, all};
}"""
AFTER="""()=>{ skipTraining();
 const pinned=[...document.querySelectorAll('#ui .foot>.row.nav:last-child button')].map(b=>b.textContent.trim());
 return {mode, invite:hasTrainingInvite(), pinned};
}"""
async def run(b,port,tag,ctxargs,name):
    c=await b.new_context(**ctxargs); pg=await c.new_page(); errs=[]
    pg.on("pageerror", lambda e: errs.append(str(e)))
    await pg.goto(f"http://127.0.0.1:{port}/index.html"); await pg.wait_for_timeout(9000)
    r1=await pg.evaluate(SETUP); await pg.wait_for_timeout(800)
    await pg.screenshot(path=f"/home/claude/shots/{tag}_{name}_invite.png")
    r2=None
    if tag=='v91':
        r2=await pg.evaluate(AFTER); await pg.wait_for_timeout(600)
        await pg.screenshot(path=f"/home/claude/shots/{tag}_{name}_after.png")
    print(tag,name,json.dumps(r1,ensure_ascii=False),json.dumps(r2,ensure_ascii=False),'errors:',errs or 0)
    await c.close()
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--use-gl=swiftshader","--enable-webgl","--ignore-gpu-blocklist"])
        ip=dict(viewport={"width":390,"height":844},device_scale_factor=2,is_mobile=True,has_touch=True,user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1")
        pc=dict(viewport={"width":1280,"height":800})
        await run(b,8765,'v90',ip,'iphone')
        await run(b,8766,'v91',ip,'iphone')
        await run(b,8766,'v91',pc,'pc')
        await b.close()
asyncio.run(main())
