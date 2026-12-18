import sys,asyncio
from playwright.async_api import async_playwright
async def main():
 async with async_playwright() as p:
  b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'])
  c=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148')
  pg=await c.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  await pg.goto('http://127.0.0.1:8766/index.html');await pg.wait_for_timeout(9000)
  await pg.evaluate("()=>{const l=[];for(let i=0;i<3;i++)l.push(gen());data.bag=l;bag=data.bag;id=0;data.id=0;data.starterBoutV1=1;data.wins=3;home()}")
  await pg.wait_for_timeout(800)
  await pg.evaluate("()=>{document.querySelector('.ojiDrawerKey,[aria-label*=メニュー]')?.click()}");await pg.wait_for_timeout(600)
  await pg.evaluate("()=>{[...document.querySelectorAll('.ojiRightDrawer button')].find(b=>b.textContent.includes('"+sys.argv[1]+"'))?.click()}");await pg.wait_for_timeout(700)
  info=await pg.evaluate("()=>{const b=document.querySelector('.ojiRightDrawer .ojiDrawerBody');if(!b)return 'nobody';const r=b.getBoundingClientRect();return {sh:b.scrollHeight,ch:b.clientHeight,top:b.scrollTop,r:[r.x,r.y,r.width,r.height]}}")
  print('before',info)
  cdp=await c.new_cdp_session(pg)
  r=info['r'];x=r[0]+r[2]/2;y=r[1]+r[3]*0.7
  for pt in [(x,y),(r[0]+30,y)]:
   await cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':pt[0],'y':pt[1]}]})
   for k in range(1,16):
    await cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':pt[0],'y':pt[1]-k*18}]});await pg.wait_for_timeout(16)
   await cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
   await pg.wait_for_timeout(500)
   print('after at',pt,await pg.evaluate("()=>document.querySelector('.ojiRightDrawer .ojiDrawerBody').scrollTop"))
  el=await pg.evaluate("(p)=>{const e=document.elementFromPoint(p[0],p[1]);return e.tagName+'.'+e.className+' ta='+getComputedStyle(e).touchAction}",[x,y])
  print('hit',el);print('errors',errs)
  await b.close()
asyncio.run(main())
