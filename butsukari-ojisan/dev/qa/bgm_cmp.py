import asyncio
from playwright.async_api import async_playwright
JS='''async(k)=>{const c=new OfflineAudioContext(2,48000,48000);
const dec=async u=>{const b=await (await fetch(u)).arrayBuffer();return await c.decodeAudioData(b)};
const a=await dec('sl-'+k+'.mp3'),b=await dec('_bgmtest/sl-'+k+'.mp3');
const x=a.getChannelData(0),y=b.getChannelData(0);const N=Math.min(x.length,y.length,48000*6),s0=48000*1;
let best=-1e9,lag=0;for(let L=-2400;L<=2400;L++){let s=0;for(let i=s0;i<N-2400;i+=7)s+=x[i]*y[i+L];if(s>best){best=s;lag=L}}
let e=0,p=0;const M=Math.min(x.length,y.length)-Math.abs(lag)-10;for(let i=2400;i<M;i++){const d=x[i]-y[i+lag];e+=d*d;p+=x[i]*x[i]}
return {k,lenA:a.length,lenB:b.length,sr:a.sampleRate,lagSamples:lag,snrDb:+(10*Math.log10(p/e)).toFixed(1)}}'''
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        pg=await b.new_page();await pg.goto('http://127.0.0.1:8766/CREDITS.txt')
        for k in ['battle','menu','room','victory']:print(await pg.evaluate(JS,k))
        await b.close()
asyncio.run(main())
