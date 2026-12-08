/* タイトル画面：背景が時間で切り替わる／ロゴの光で周りが照らされる */
const TT={i:0,x:150,y:2290,spots:[[150,2290],[200,1500],[110,1000]],t:0,sw:0};
{const logo=document.querySelector('#title h1 img');
 const _up=update;let hidA=null;update=function(dt){_up(dt);if(state!=='title'){if(hidA){for(const a of hidA)AMB.push(a);hidA=null}return}
  /* 背景のデメニギスが、ロゴの上で「横棒と光」に見えてしまうので、タイトル中だけ隠す */
  if(!hidA){hidA=AMB.filter(a=>a.kind==='barrel');for(const a of hidA)AMB.splice(AMB.indexOf(a),1)}
  /* 最初に、3つの場面を一度ずつ描いておく（岩などの絵を先に作っておくため） */
  if(!TT.warm){TT.warm=1;try{for(const sp of TT.spots){camX=sp[0]-W/2;camY=sp[1]-H*.5;render()}camX=TT.x-W/2;camY=TT.y-H*.5}catch(e){}}
  /* 波に揺られているように、カメラを上下左右ななめにゆっくり動かす */
  TT.w=(TT.w||0)+dt;{const w=TT.w;TT.sx=Math.sin(w*.5)*12+Math.sin(w*.21+2)*8+Math.sin(w*.33+4)*4;TT.sy=Math.sin(w*.42+1)*9+Math.sin(w*.17)*6+Math.sin(w*.33+4)*4}
  TT.t+=dt;
  if(!TT.sw&&TT.t>22){TT.sw=1;TT.t=0;const f=$('fade');if(f){f.style.transition='opacity 1.2s';f.style.opacity=1}
   /* 暗くなっている間に次の場面を描き終えてから、明るくする（読み込みの途中が見えないように） */
   setTimeout(()=>{if(state!=='title')return;TT.i=(TT.i+1)%TT.spots.length;TT.x=TT.spots[TT.i][0];TT.y=TT.spots[TT.i][1];camX=TT.x-W/2;camY=TT.y-H*.5;try{render();render()}catch(e){}
     setTimeout(()=>{if(state!=='title')return;const f2=$('fade');if(f2)f2.style.opacity=0;TT.sw=0;TT.t=0},900)},1300)}};
 TT.x=TT.spots[0][0];TT.y=TT.spots[0][1];
 /* ドットがにじまないよう、画面の点の整数倍の大きさにそろえる */
 const fit=()=>{if(!logo)return;const d=window.devicePixelRatio||1,avail=Math.min(innerWidth*.9,560)*.85,n=Math.max(1,Math.round(avail*d/260)),lw=260*n/d;logo.style.width=lw+'px';
  const st=document.querySelector('#title .tap img');if(st){const k=Math.max(2,Math.round(lw*.22*d/29));st.style.width=(29*k/d)+'px'}};fit();addEventListener('resize',fit);
 /* ロゴの光り具合（ゆっくり強まって、ゆっくり戻る） */
 const glow=()=>{try{const a=logo&&logo.getAnimations&&logo.getAnimations()[0];const ms=a?a.currentTime:performance.now();return .5-.5*Math.cos(ms/1000*Math.PI*2/14)}catch(e){return .5}};
 /* カメラの小数の位置ぶんだけ画面をずらして、カクカクせずなめらかに動かす（ドットの粗さに引っぱられないように） */
 let moved=false;
 const _pd=pulseDraw;pulseDraw=function(){_pd();
  if(moved){cv.style.transform='';moved=false}/* 画面のずらしは使わない：ゲーム中と同じ、ドットがくっきり動く見え方にそろえる */
if(state!=='title'||!logo)return;
  const r=logo.getBoundingClientRect(),c=cv.getBoundingClientRect();if(!r.width||!c.width)return;
  const g=glow(),k=W/c.width,lx=cx+(r.left+r.width/2-c.left)*k,ly=cy+(r.top+r.height/2-c.top)*k,hw=r.width*k*.5;
  /* 文字の周り：あんこうの明かりの7割ぐらいの強さで、広めに照らす */
  for(let i=-2;i<=2;i++)L(lx+i*hw*.42,ly,hw*.85,[120,195,255],.3+.1*g);
  L(lx,ly,hw*1.5,[90,160,240],.17+.07*g);
  /* 画面全体：ロゴの光が、遠くのものまでうっすら届く */
  L(cx+W/2,cy+H*.5,Math.max(W,H)*.8,[70,125,210],.2+.08*g);
  L(cx+W/2,ly,W*.95,[80,140,225],.14+.06*g)}}
