/* ---------- 裏設定：リヴァイアサンの正体は「ソウルイーター」。たくさんの魂をくらってきた化け物。
   ダメージを受けるたび、体から赤い魂が大量に飛び出して消える。鳴き声は少し高く、途切れ途切れ（くらっている感じ） ---------- */
BOSS.name='ソウルイーター';
const SOULS=[];
function soulEaterBurst(n,strong){
  if(!SP.length)return;
  for(let i=0;i<n;i++){const p=SP[Math.min(SP.length-1,(R()*Math.min(SP.length,150))|0)],nx=-p[3],ny=p[2],sd=R()<.5?-1:1,sp=.5+R()*(strong?2.4:1.4);
    SOULS.push({x:p[0]+nx*sd*R()*5,y:p[1]+ny*sd*R()*5,vx:nx*sd*sp+(R()-.5)*.8,vy:ny*sd*sp-.35-R()*.5+(R()-.5)*.8,l:1.1+R()*.9,m:1.1+R()*.9,ph:R()*6,sz:R()<.5?2:1})}}
/* 魂が外へ飛び出る音（宿主から魂が出るときと同じ泡の音）を、ずらして重ねる */
function soulEaterSfx(){if(typeof sfxOne!=='function')return;
  [[0,.8],[110,.65],[240,.55],[400,.45]].forEach(([d,v])=>setTimeout(()=>sfxOne('bub',v,{lp:3500,cd:.03,rate:1+Math.random()*.15}),d))}
/* 鳴き声：いつもより少し高く、途切れ途切れ */
function soulEaterCry(){try{if(!AC||!SFX.bus||!SFX.buf.dragon||muted)return;const n=AC.currentTime,s=AC.createBufferSource(),g=AC.createGain(),f=AC.createBiquadFilter();
  s.buffer=SFX.buf.dragon;s.playbackRate.value=1.28;f.type='lowpass';f.frequency.value=2600;s.connect(f).connect(g).connect(SFX.bus);
  g.gain.setValueAtTime(0,n);let tt=0;[[.16,.9],[.13,.8],[.2,.9],[.12,.7],[.24,.85]].forEach(([d,v])=>{g.gain.setTargetAtTime(v,n+tt,.012);tt+=d;g.gain.setTargetAtTime(0,n+tt,.015);tt+=.07+Math.random()*.05});
  s.start(0,Math.random()*.6);s.stop(n+tt+.1)}catch(e){}}
{const _bh=bossHit;bossHit=function(){const was=BOSS.mode;_bh.apply(this,arguments);
  if(was==='rage'||was==='down')return;
  try{soulEaterBurst(190,true);soulEaterSfx();soulEaterCry();SOULS.hit=1}catch(e){}}}
{const _u=update;update=function(dt){_u(dt);try{
  if(BOSS.on&&BOSS.hurt>.2&&state!=='title'){soulEaterBurst(BOSS.hurt>.7?4:2,false)}/* 傷を受けた直後は、しばらく魂が漏れ続ける */
  SOULS.hit=Math.max(0,(SOULS.hit||0)-dt*2.2);
  for(let i=SOULS.length-1;i>=0;i--){const s=SOULS[i];s.x+=s.vx;s.y+=s.vy;s.vx=s.vx*.975+Math.sin(t*3+s.ph)*.03;s.vy=s.vy*.975-.012;s.l-=dt*.75;if(s.l<=0)SOULS.splice(i,1)}
  if(SOULS.length>420)SOULS.splice(0,SOULS.length-420)}catch(e){}}}
{const _pd=pulseDraw;pulseDraw=function(){_pd();try{
  for(const s of SOULS){if(!vis(s.x,s.y,12))continue;const a=Math.min(1,s.l/s.m*1.4),c=a>.6?[255,150,120]:[255,60,48];
    eP(s.x,s.y,c,a);if(s.sz>1){eP(s.x+1,s.y,[255,90,70],a*.8);eP(s.x,s.y+1,[255,90,70],a*.8);eP(s.x+1,s.y+1,[255,60,48],a*.5)}for(let q=1;q<=3;q++)eP(s.x-s.vx*q*1.6,s.y-s.vy*q*1.6,[255,50,40],a*(.6-q*.14))}
  if(SOULS.length>0){let cx=0,cy=0,n=0;for(let i=0;i<SOULS.length;i+=6){cx+=SOULS[i].x;cy+=SOULS[i].y;n++}if(n)L(cx/n,cy/n,60+SOULS.length*.2,[255,60,45],Math.min(.4,.1+SOULS.length*.0012)+(SOULS.hit||0)*.25)}
}catch(e){}}}
