/* ---------- 神殿：ボス前の部屋の右側を封鎖して「格子の窓」にし、ボスの扉の3つのランプが外から見えるようにする ----------
   ・右側の部分は、下の入口の部屋から縦穴で入れる行き止まり（格子の向こうに扉とランプが見える）
   ・3つ目の祭壇に石を捧げると、カメラが扉へ移り、ランプが3つ順に灯ってから扉が開く */
const LAMP={n:0,on:false,t:0,fired:false,lv:[0,0,0],xs:[352,370,388],y:3976};
/* 左の壁（石のかべ）はなくした。右の壁（x470〜477）は上の隙間と下を埋めて、天井から床まで通れないようにする */
for(let y=3990;y<4100;y++)for(let x=470;x<=477;x++)M[y*WW+x]=1;
/* 右側の部分へ、入口の部屋の天井から縦穴を掘る */
carveT([[530,4092],[530,4404]],24,3);

function lampDraw(){const d=G.doors.D3;if(!d)return;const o=Math.min(1,d.open||0),pul=.5+.5*Math.sin(t*1.6);
  /* 扉の3つのひし形ランプ */
  if(o<.3&&vis(370,LAMP.y,70)){
    const lit3=o>0||LAMP.n>=3;
    for(let i=0;i<3;i++){const x=LAMP.xs[i],y=LAMP.y,k=lit3?1:LAMP.lv[i];
      for(let dy=-7;dy<=7;dy++){const hw=Math.round(5*(1-Math.abs(dy)/7)),edge0=Math.abs(dy)===7;
        for(let dx=-hw-1;dx<=hw+1;dx++){const rim=Math.abs(dx)>=hw||Math.abs(dy)>=6;
          if(Math.abs(dx)>hw+1)continue;
          if(rim){aP(x+dx,y+dy,[142,152,154])}
          else{const c=k>0?[Math.min(255,40+k*180),Math.min(255,52+k*200),Math.min(255,60+k*190)]:[24,32,38];aP(x+dx,y+dy,c);
            eP(x+dx,y+dy,[170,255,235],k>0?(.5+.5*k)*(1-Math.abs(dy)/9):.14+.1*pul)}}}
      if(k>0)L(x,y,30+k*10,[150,255,230],.34*k*(1-o*3));else L(x,y,26,[110,200,190],.12+.08*pul)}}}


/* ムービー：カメラが扉へ寄り、ランプが順に灯り、そのあと扉が開く */
const _od=openDoor;
{openDoor=function(id){
  const d=G.doors.D3;if(id!=='D3'||!d||d.open>0||LAMP.on)return _od(id);
  LAMP.on=true;LAMP.t=0;LAMP.fired=false;
  if(state==='play'&&!DC.on){DC.on=true;DC.t=0;DC.id='D3';DC.x=370;DC.y=3978;state='doorcam';joy.on=false;joy.x=joy.y=0;jel.style.opacity=0}}}
{const _up=update;update=function(dt){_up(dt);
  const d=G.doors.D3;
  if(d&&d.open>0&&LAMP.n<3){LAMP.n=3}
  /* 3つの扉（石扉・左の扉・電気の扉）が開くたびに、ひし形が1つずつ灯る */
  {let c=0;for(const k of['TD','D1','D2']){const e=G.doors[k];if(e&&e.open>0)c++}
   if(LAMP.pc===undefined)LAMP.pc=c;
   else if(c>LAMP.pc&&!LAMP.on){const i=Math.min(2,c-1);tone([660,880,1175][i],1.6,.05,'sine');tone([660,880,1175][i]*1.5,1.2,.02,'triangle')}
   LAMP.pc=c;if(!LAMP.on&&c>LAMP.n)LAMP.n=Math.min(3,c)}
  if(!LAMP.on){for(let i=0;i<3;i++)LAMP.lv[i]=Math.min(1,LAMP.lv[i]+(LAMP.n>i?dt*2.5:0));return}
  LAMP.t+=dt;
  for(let i=0;i<3;i++){const at=.7+i*.95;if(LAMP.t>=at&&LAMP.n<=i){LAMP.n=i+1;
      tone([660,880,1175][i],1.6,.05,'sine');tone([660,880,1175][i]*1.5,1.2,.02,'triangle');flash=Math.max(flash,.12);flc=[170,255,235];shake=Math.max(shake,1.5)}
    if(LAMP.n>i)LAMP.lv[i]=Math.min(1,LAMP.lv[i]+dt*3)}
  if(!LAMP.fired&&LAMP.t>3.5){LAMP.fired=true;chime();flash=Math.max(flash,.3);flc=[200,255,240];_od('D3')}}}
