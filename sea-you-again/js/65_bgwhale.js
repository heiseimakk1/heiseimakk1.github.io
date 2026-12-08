/* ---------- 一番奥の層を泳ぐ、巨大なクジラのシルエット（どの魚の影よりも薄い）
   右→左へ泳いで画面の外に消え、しばらくして左→右へ戻ってくる。これをくりかえす ---------- */
const BGW={x:0,dir:-1,st:'wait',wt:0,init:false,lt:0,L:190,g:null,pass:0};
/* めったに出会えない：最初は60〜120秒（プレイ時間）たってから現れる。1回通りすぎたら、40〜90秒あけて、逆向きに戻ってくる */
function bgWhale(a){
  const L=BGW.L,tm=performance.now()/1000,dt=Math.min(.1,Math.max(0,tm-BGW.lt));BGW.lt=tm;
  if(!BGW.init){BGW.init=true;BGW.wt=10}
  const lim=L*.55+90;
  if(BGW.st==='wait'){if(state==='play'){BGW.wt-=dt;if(BGW.wt<=0){BGW.st='swim';BGW.x=BGW.dir<0?W+lim:-lim}}return}
  BGW.x+=BGW.dir*dt*9;
  if((BGW.dir<0&&BGW.x<-lim)||(BGW.dir>0&&BGW.x>W+lim)){BGW.st='wait';BGW.wt=40+Math.random()*50;BGW.dir*=-1;return}
  const by=H*.55+Math.sin(tm*.05)*H*.03;/* 水面で見切れない深さ（画面の真ん中より少し下） */
  if(BGW.x<-L-60||BGW.x>W+L+60)return;/* 画面の外にいるあいだは、描かない（計算も省く） */
  const gw=L+70,gh=96,cx0=24,cy0=44;if(!BGW.g||BGW.g.length!==gw*gh){BGW.g=new Uint8Array(gw*gh);BGW.ok=0}const G=BGW.g;
  const tt=tm,D=BGW.dir;
  if(!BGW.ok||((BGW.fc=(BGW.fc||0)+1)&3)===0){BGW.ok=1;/* ゆっくりした体のうねりなので、形は4コマに1回だけ作り直す（軽量化） */
  G.fill(0);
  const prof=u=>{const b=u<.34?Math.pow(Math.sin(Math.PI/2*u/.34),.95):Math.pow(Math.cos(Math.PI/2*(u-.34)/.66),1.25);return Math.max(b,u>.5?.3:.03)};/* 尾の付け根も、しっかり太く残す */
  const yo=u=>Math.pow(u,2)*Math.sin(tt*.8-u*2.6)*7;
  for(let i=0;i<=L;i++){const u=i/L,hh=11.5*prof(u),y0=yo(u),top=y0-hh*.92,bot=y0+hh*(u<.3?1.05:.9);
    for(let y=Math.floor(top);y<=Math.ceil(bot);y++){const gx=cx0+i,gy=cy0+y;if(gx>=0&&gx<gw&&gy>=0&&gy<gh)G[gy*gw+gx]=1}}
  /* 多角形をすきまなくぬりつぶす（点が内側かどうかで判定） */
  const poly=pts=>{let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const p of pts){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1])}
    for(let y=Math.floor(y0);y<=Math.ceil(y1);y++)for(let x=Math.floor(x0);x<=Math.ceil(x1);x++){let ins=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const[xi,yi]=pts[i],[xj,yj]=pts[j];if((yi>y+.5)!==(yj>y+.5)&&(x+.5)<(xj-xi)*(y+.5-yi)/(yj-yi)+xi)ins=!ins}
      const gx=cx0+x,gy=cy0+y;if(ins&&gx>=0&&gx<gw&&gy>=0&&gy<gh)G[gy*gw+gx]=1}};
  /* 胸びれ：体の下から、後ろ下へのびる、なめらかな一枚 */
  {const f=u=>{const y=yo(u);return y},sw=Math.sin(tt*.8)*2,u0=.27;
   poly([[u0*L,f(u0)+7],[u0*L+10,f(u0)+9],[u0*L+22,f(u0)+17+sw],[u0*L+25,f(u0)+26+sw],[u0*L+15,f(u0)+23+sw],[u0*L+6,f(u0)+17]])}
  /* 尾びれ：細い付け根から、左右の羽根がすきまなく広がる */
  {const ey=yo(1);poly([[L-10.0,ey-3.1],[L-3.0,ey-6.3],[L+4.0,ey-15.4],[L+13.8,ey-21.0],[L+11.7,ey-10.5],[L+8.2,ey-3.5],[L+5.4,ey+0.0],[L+8.2,ey+3.5],[L+11.7,ey+10.5],[L+13.8,ey+21.0],[L+4.0,ey+15.4],[L-3.0,ey+6.3],[L-10.0,ey+3.1]])}
  }
  a.fillStyle='rgba(6,24,56,.13)';/* 背景とほとんど変わらない、ごくうすい影 */
  for(let gy=0;gy<gh;gy++){let run=-1;for(let gx=0;gx<=gw;gx++){const on=gx<gw&&G[gy*gw+gx];
    if(on&&run<0)run=gx;else if(!on&&run>=0){const sx=D<0?BGW.x+(run-cx0):BGW.x-(gx-cx0),y=by+(gy-cy0);a.fillRect(Math.round(sx),Math.round(y),gx-run,1);run=-1}}}
}
{const _sfd=startFishDraw;startFishDraw=function(a,li){if(li===0)bgWhale(a);return _sfd(a,li)}}
