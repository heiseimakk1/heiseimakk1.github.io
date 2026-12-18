import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--use-gl=swiftshader","--enable-webgl","--ignore-gpu-blocklist"])
        pg=await (await b.new_context(viewport={"width":390,"height":844},is_mobile=True,has_touch=True)).new_page(); errs=[]
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("http://127.0.0.1:8766/index.html"); await pg.wait_for_timeout(9000)
        await pg.evaluate("()=>{const a=gen(),b=gen(); data.bag=[a,b]; bag=data.bag; id=0; data.id=0; data.coins=300; data.starterBoutV1=1; data.wins=3; home(); SLTutorial.homeFight(); SLleague.random()}")
        await pg.wait_for_timeout(1000)
        await pg.evaluate("()=>{[...document.querySelectorAll('#ui button')].find(b=>/勝負開始/.test(b.textContent)).click()}"); await pg.wait_for_timeout(500)
        await pg.evaluate("()=>{ if(tutorialPause){SLTutorial.move?.(2);beginAfterGuide()} OjiWalkers.reset(true);window.__seen=0;window.__min=9}")
        shot=False
        for i in range(110):
            await pg.wait_for_timeout(400)
            st=await pg.evaluate("()=>{if(mode==='fight'){P.bal=100;if(Math.hypot(P.x,P.z)>4){P.x*=.5;P.z*=.5}} const L=OjiWalkers.list();window.__seen=Math.max(window.__seen,L.length);for(const w of L)if(!w.hit)window.__min=Math.min(window.__min,Math.hypot(w.pose.x-E.x,w.pose.z-E.z));return {mode,clock,n:L.length,call}}")
            if st['n'] and not shot and i>20: shot=True; await pg.screenshot(path="/home/claude/shots/walk_live.png")
            if st['mode']!='fight': break
        print('live',await pg.evaluate("()=>({mode,reason,won,seen:window.__seen,minToE:+window.__min.toFixed(2),clock})"))
        print('errors',errs or 0); await b.close()
asyncio.run(main())
