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
        # pure logic run: fighters stand still in the walkers' way; 600 simulated seconds
        print(await pg.evaluate("""()=>{ if(tutorialPause){SLTutorial.move?.(2);beginAfterGuide()} OjiWalkers.reset(true)
          const A={x:.8,z:.6,vx:0,vz:0,down:false},B={x:-1.1,z:-.9,vx:0,vz:0,down:false}
          let min=9,fouls=0,spawned=0,waits=0,maxAlive=0,seen=new Set()
          for(let i=0;i<36000;i++){const f=OjiWalkers.step(1/60,A,B,true);if(f){fouls++}
            for(const w of OjiWalkers.list()){if(!seen.has(w)){seen.add(w);spawned++} if(w.state!=='walk')waits++; if(!w.hit)min=Math.min(min,Math.hypot(w.pose.x-A.x,w.pose.z-A.z),Math.hypot(w.pose.x-B.x,w.pose.z-B.z))}
            maxAlive=Math.max(maxAlive,OjiWalkers.list().length)}
          return JSON.stringify({spawned,fouls,min:+min.toFixed(2),detourFrames:waits,maxAlive})}"""))
        # AI steering: a dash aimed straight at a walker gets bent
        print(await pg.evaluate("""()=>{OjiWalkers.reset(true);const A={x:9,z:9,vx:0,vz:0},B={x:9,z:-9,vx:0,vz:0};for(let i=0;i<900&&!OjiWalkers.list().length;i++)OjiWalkers.step(1/30,A,B,true)
          const w=OjiWalkers.list()[0];if(!w)return 'no walker';const a={x:w.pose.x-2,z:w.pose.z,vx:5,vz:0};const bent=OjiWalkers.steer(a,.57)
          const end=[a.x+a.vx*.57,a.z+a.vz*.57];let gap=9;for(let k=0;k<=20;k++){const q=k/20;gap=Math.min(gap,Math.hypot(a.x+a.vx*.57*q-w.pose.x,a.z+a.vz*.57*q-w.pose.z))}
          return JSON.stringify({bent,v:[+a.vx.toFixed(2),+a.vz.toFixed(2)],closest:+gap.toFixed(2)})}"""))
        print('errors',errs or 0); await b.close()
asyncio.run(main())
