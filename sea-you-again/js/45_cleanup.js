/* ---------- 後片付け：岩を取り除いたあとの宙に浮く海藻を消す／撃破後はクラゲを出さない ---------- */
/* ① 海藻・草・ウミウチワのつけ根が、いまの地形の上にないものは消す（昔そこにあった岩の上に生えていたもの） */
{const sup=(x,y,off)=>{for(let k=0;k<=7;k++)if(solidM(x,y-off+k))return true;return false};
  const clean=(a,off)=>{for(let i=a.length-1;i>=0;i--){const f=a[i];if(f.hang||f.sea)continue;
    if(!(sup(f.x,f.y,0)||(off&&sup(f.x,f.y,off))||(off&&sup(f.x,f.y,off-4))))a.splice(i,1)}};
  clean(FK,0);clean(GRASS,0);clean(FANS,0);clean(FGK,20);
  if(typeof kelps!=='undefined')clean(kelps,0)}
/* ② 撃破後（ムービーのあと）は、見えていないクラゲから順に消していく。エリアを行き来しても戻らない */
{const _bj=bgJellyDraw;bgJellyDraw=function(c,l){if(BOSS.done&&!escaping&&state==='play')return;_bj(c,l)}}
{const _u=update;update=function(dt){_u(dt);
  if(!(BOSS.done&&!escaping&&state==='play'))return;
  const off=(x,y)=>!vis(x,y,90);
  for(let i=jellies.length-1;i>=0;i--)if(off(jellies[i].x,jellies[i].y))jellies.splice(i,1);
  for(let i=G.hazards.length-1;i>=0;i--)if(off(G.hazards[i].x,G.hazards[i].y))G.hazards.splice(i,1);
  for(let i=AMB.length-1;i>=0;i--){const a=AMB[i];if((a.kind==='atolla'||a.kind==='phantom'||a.kind==='magna'||a.kind==='larv')&&off(a.x,a.y))AMB.splice(i,1)}
  for(let i=frails.length-1;i>=0;i--){const c=frails[i];if(c.kind==='ejelly'&&!c.isWhale&&!c.key&&off(c.x,c.y))frails.splice(i,1)}
  for(let i=G.pods.length-1;i>=0;i--)if(G.pods[i].kind==='ejelly')G.pods.splice(i,1);
  for(let i=beasts.length-1;i>=0;i--)if(beasts[i].kind==='ejelly'&&off(beasts[i].x,beasts[i].y))beasts.splice(i,1)}}
{const _u1=update;update=function(dt){_u1(dt);if(BOSS.done&&state==='play'){for(let i=beasts.length-1;i>=0;i--)if(beasts[i].kind==='coel'&&!vis(beasts[i].x,beasts[i].y,90))beasts.splice(i,1)}}}
/* ③ 魂のとき：死体に近づくと、やさしく吸い寄せられる（乗り移りのエイムアシスト）。壁をはさむ相手には効かない */
{const _u2=update;update=function(dt){_u2(dt);
  if(state!=='play'||!soul.on||host||possCd>0)return;
  let tg=null,td=1e9;for(const c of frails){if(!c.ok)continue;const R=c.kind==='whale'?80:44,d=Math.hypot(c.x-soul.x,c.y-soul.y);if(d<R&&d<td){td=d;tg=c}}
  if(!tg||td<2)return;
  const dx=tg.x-soul.x,dy=tg.y-soul.y;for(let k=1;k<6;k++)if(solid(soul.x+dx*k/6,soul.y+dy*k/6))return;
  const R=tg.kind==='whale'?80:44,s=Math.sqrt(1-td/R)*.11*dt*60;soul.vx+=dx/td*s;soul.vy+=dy/td*s;soul.vx*=.985;soul.vy*=.985}}
