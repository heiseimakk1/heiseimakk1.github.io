import asyncio, sys
from playwright.async_api import async_playwright
WHO=sys.argv[1] if len(sys.argv)>1 else 'P'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--use-gl=swiftshader","--enable-webgl","--ignore-gpu-blocklist"])
        pg=await (await b.new_context(viewport={"width":390,"height":844},device_scale_factor=2,is_mobile=True,has_touch=True,user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1")).new_page(); errs=[]
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("http://127.0.0.1:8766/index.html"); await pg.wait_for_timeout(9000)
        await pg.evaluate("()=>{const a=gen(),b=gen(); data.bag=[a,b]; bag=data.bag; id=0; data.id=0; data.coins=300; data.starterBoutV1=1; data.wins=3; home(); SLTutorial.homeFight(); SLleague.random()}")
        await pg.wait_for_timeout(1200)
        await pg.evaluate("()=>{[...document.querySelectorAll('#ui button')].find(b=>/勝負開始/.test(b.textContent)).click()}"); await pg.wait_for_timeout(600)
        print('lesson',await pg.evaluate("()=>({mode,tutorialPause,walk:OjiWalkers.active()})"))
        await pg.evaluate("()=>{if(tutorialPause){SLTutorial.move?.(2);beginAfterGuide()} OjiWalkers.reset(true)}")
        seen=False
        for i in range(26):
            for _ in range(4):
                await pg.wait_for_timeout(250)
                await pg.evaluate("()=>{if(mode==='fight'){P.x=1.2;P.z=1.6;P.vx=P.vz=0;P.bal=100;E.x=-1.2;E.z=-1.6;E.vx=E.vz=0;E.bal=100;E.wait=2;ai=2}}")
            st=await pg.evaluate("()=>({mode,n:OjiWalkers.list().length,w:OjiWalkers.list().map(w=>[+w.pose.x.toFixed(1),+w.pose.z.toFixed(1),w.state]),P:[+P.x.toFixed(1),+P.z.toFixed(1)],E:[+E.x.toFixed(1),+E.z.toFixed(1)]})")
            if st['mode']!='fight': print('ended early',st); break
            if st['n'] and not seen:
                seen=True; print('spawn at',i,st)
            if st['n'] and abs(st['w'][0][0])<4.5 and abs(st['w'][0][1])<4.5:
                await pg.screenshot(path=f"/home/claude/shots/walk_{WHO}_a.png"); print('near',st); break
        # force a touch
        await pg.evaluate("(who)=>{const w=OjiWalkers.list()[0];if(!w)return;const f=who==='P'?P:E;f.x=w.pose.x-.3;f.z=w.pose.z;f.vx=who==='P'?4:.5;window.__w=w;f.vz=0}",WHO)
        for q in range(5):
            await pg.wait_for_timeout(120); await pg.screenshot(path=f"/home/claude/shots/walk_{WHO}_s{q}.png",type='jpeg')
        print('walker',await pg.evaluate("()=>OjiWalkers.list().map(w=>({hit:+w.hit.toFixed(2),fall:+w.fall.toFixed(2),fly:w.fly,y:+w.y.toFixed(2),x:+w.pose.x.toFixed(1),z:+w.pose.z.toFixed(1)}))"))
        await pg.screenshot(path=f"/home/claude/shots/walk_{WHO}_b.png")
        print('after touch',await pg.evaluate("()=>({mode,won,reason,foul:walkerFoul===P?'P':walkerFoul===E?'E':null})"))
        await pg.wait_for_timeout(900); await pg.screenshot(path=f"/home/claude/shots/walk_{WHO}_c.png")
        await pg.wait_for_timeout(4500); await pg.screenshot(path=f"/home/claude/shots/walk_{WHO}_d.png")
        print('end',await pg.evaluate("()=>({mode,won,reason,verdict:document.querySelector('.verdict')?.innerText.replace(/\\s+/g,' ')})"))
        print('errors',errs or 0); await b.close()
asyncio.run(main())
