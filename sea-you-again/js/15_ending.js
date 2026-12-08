/* ---------- エンディング：クジラで海面へ、潜水士を背に乗せて朝日の方へ ---------- */
const EN={t:0,sc:0,cx:0,cy:0,dawn:0,carry:false,endShown:false};let dawn=0;
function startEnding(){state='ending';EN.t=0;EN.sc=0;escaping=false;soul.timed=false;$('abil').classList.remove('on');$('hud').style.opacity=0;
  host.wake=0;host.ang=-Math.PI/2+.2;flash=1;flc=[255,255,255];shake=6;EN.cx=host.x;EN.cy=host.y;
  /* 下から小さな魚が泳いできて、クジラと並んで泳ぐ */COMP.on=true;COMP.x=host.x-14;COMP.y=host.y+150;COMP.vx=0;COMP.vy=0;COMP.dir=1}
function fadeTo(v,s){const f=$('fade');f.style.transition=`opacity ${s}s`;f.style.opacity=v}
function music(){if(!AC)return;const n=AC.currentTime+.1,ch=[[261.6,329.6,392],[220,261.6,329.6],[174.6,220,261.6],[196,246.9,293.7],[261.6,329.6,392],[220,277.2,329.6],[174.6,220,293.7],[196,246.9,392]],mel=[659,587,523,587,659,784,659,587,523,494,523,587,523,440,392,523];
  ch.forEach((c,i)=>c.forEach(f=>{const o=AC.createOscillator(),g=AC.createGain();o.type='triangle';o.frequency.value=f/2;g.gain.setValueAtTime(0,n+i*3);g.gain.linearRampToValueAtTime(.035,n+i*3+1);g.gain.linearRampToValueAtTime(0,n+i*3+3.2);o.connect(g).connect(master);o.start(n+i*3);o.stop(n+i*3+3.4)}));
  mel.forEach((f,i)=>{const o=AC.createOscillator(),g=AC.createGain(),s=n+3+i*1.5;o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(0,s);g.gain.linearRampToValueAtTime(.045,s+.08);g.gain.exponentialRampToValueAtTime(.0001,s+1.6);o.connect(g).connect(master);o.start(s);o.stop(s+1.7)})}
function endingUpdate(dt){if(state!=='ending')return;EN.t+=dt;const k=EN.t,h=host;h.wake=Math.min(1,k/2);if(!EN.wh&&k>.6){EN.wh=1;sfxWhale(.7,0)}
  if(EN.sc===0){// 目覚めて、湖の面をくぐって上へ
    const tx=RIFT_X,ty=LAKE_Y-200;h.vx+=(tx-h.x)*.0008;h.vy+=k>1.5?-.035:0;h.vx*=.97;h.vy*=.97;h.x+=h.vx;h.y+=h.vy;h.ang+=((-Math.PI/2+.15)-h.ang)*.05;EN.cx=h.x;EN.cy=h.y-30;
    if(h.y<LAKE_Y&&!EN.lk){EN.lk=1;sfxBlop(.6);if(typeof lakeDisturb==='function')lakeDisturb(h.x,1.8)}
    if(k>7&&!EN.f1){EN.f1=1;fadeTo(1,1.2)}
    if(k>8.4){EN.sc=1;EN.t0=k;h.x=(LWa[1000]+RWa[1000])/2;h.y=1000;h.vx=0;h.vy=-1.4;camX=clamp(h.x-W/2,0,WW-W);camY=h.y-H*.5;fadeTo(0,1.5)}}
  else if(EN.sc===1){// 薄明の青を上へ
    const yy=Math.max(0,Math.min(PRO_H-1,h.y|0)),mx=(LWa[yy]+RWa[yy])/2;h.vx+=(clamp(mx,60,240)-h.x)*.002;h.vx*=.95;h.vy+=(-1.5-h.vy)*.05;h.x+=h.vx;h.y+=h.vy;h.ang+=(Math.atan2(h.vy,h.vx)-h.ang)*.05;EN.cx=h.x;EN.cy=h.y-20;
    if(k-EN.t0>7.5&&!EN.f2){EN.f2=1;fadeTo(1,1.2)}
    if(k-EN.t0>9){EN.sc=2;EN.t0=k;h.x=40;h.y=200;h.vx=.6;h.vy=-.5;h.ang=-.4;CORPSE.x=150;EN.cx=170;EN.cy=40;camX=clamp(EN.cx-W/2,0,WW-W);camY=EN.cy-H*.5;fadeTo(0,2.5);music()}}
  else if(EN.sc===2){// 海面：夜明け。そっと持ち上げて、朝日の方へ
    const s=k-EN.t0;dawn=Math.min(1,s/14);
    if(!EN.carry){const tx=CORPSE.x-6,ty=surf(CORPSE.x)+20;h.vx+=(tx-h.x)*.0012;h.vy+=(ty-h.y)*.0012;h.vx*=.96;h.vy*=.96;h.ang+=(Math.atan2(h.vy,h.vx)*.5-h.ang)*.03;if(Math.hypot(tx-h.x,ty-h.y)<6&&s>6){EN.carry=true}}
    else{h.vx+=(.2-h.vx)*.01;const ty=surf(h.x)+17;h.vy+=(ty-h.y)*.02;h.vy*=.9;h.ang+=((surf(h.x+20)-surf(h.x-20))/40-h.ang)*.05}
    h.x+=h.vx;h.y+=h.vy;
    if(EN.carry){const c=Math.cos(h.ang),sn=Math.sin(h.ang);CORPSE.x=h.x+c*4+sn*19;CORPSE.y=h.y+sn*4-c*19;CORPSE.ang=h.ang}
    EN.cx=150+Math.max(0,Math.min(h.x-150,(s-10)*4));EN.cy=30;
    if(s>27&&!EN.endShown){EN.endShown=true;$('end').style.opacity=1;try{sfxWhale(.85,0)}catch(e){}}}}
