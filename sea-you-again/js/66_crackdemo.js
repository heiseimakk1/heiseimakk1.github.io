/* ---------- 森の細い隙間（小魚だけが通れる）：入り口のそばにしばらくいると、導魚たちが隙間をくぐって奥へ入り、また出てくる ----------
   黄色いヒントとはべつ。光らせず、ふつうの導魚のまま見せるだけ（通れる場所だと気づいてもらうため） */
const CRD={t:0,on:false,cool:0,s:0,path:null,len:0,n:0};
function crdPath(){/* 入り口（右）→ 隙間 → 奥の小部屋（左） */
  const pts=CRACK.map(p=>[p[0],p[1]]);pts.push([905,3684]);pts.push([880,3680]);
  let l=0;const seg=[];for(let i=0;i<pts.length-1;i++){const d=Math.hypot(pts[i+1][0]-pts[i][0],pts[i+1][1]-pts[i][1]);seg.push(d);l+=d}
  CRD.path=pts;CRD.seg=seg;CRD.len=l}
function crdAt(s){/* 道のりsの位置（0〜len） */
  s=Math.max(0,Math.min(CRD.len,s));let i=0;while(i<CRD.seg.length-1&&s>CRD.seg[i]){s-=CRD.seg[i];i++}
  const a=CRD.path[i],b=CRD.path[i+1],k=CRD.seg[i]?s/CRD.seg[i]:0;return[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k]}
{const _e=escUpdate;escUpdate=function(dt){_e(dt);try{
  const P=host||soul;if(!P||!ESC.f.length||state!=='play'){CRD.t=0;if(CRD.on&&state!=='play')CRD.on=false;return}
  if(CRD.cool>0)CRD.cool-=dt;
  if(!CRD.on){
    if(CRD.cool>0||(typeof HF!=='undefined'&&HF.on))return;
    if(Math.hypot(P.x-1090,P.y-3622)<130)CRD.t+=dt;else CRD.t=Math.max(0,CRD.t-dt*2);
    if(CRD.t>7){if(!CRD.path)crdPath();CRD.on=true;CRD.s=0;CRD.n=Math.min(5,ESC.f.length);CRD.t=0}
    return}
  /* 実行中：プレーヤーが遠くへ行ったらやめる */
  if(Math.hypot(P.x-1090,P.y-3622)>260||(typeof HF!=='undefined'&&HF.on)){CRD.on=false;CRD.cool=40;return}
  CRD.s+=dt;const V=26,L=CRD.len,stay=2.5,T=L/V*2+stay;/* 行き・小部屋でひと休み・帰り */
  for(let i=0;i<CRD.n;i++){const f=ESC.f[i];if(!f)continue;const u=CRD.s-i*.7;if(u<0)continue;
    let s,dir;if(u<L/V){s=u*V;dir=-1}else if(u<L/V+stay){s=L;dir=-1}else{s=L-(u-L/V-stay)*V;dir=1}
    if(u>=T){continue}
    const[x,y]=crdAt(s),w=Math.sin(t*3+f.ph)*.6;f.x=x;f.y=y+w;f.vx=dir*(u>=L/V&&u<L/V+stay?.1:1.2);f.vy=0}
  if(CRD.s>CRD.n*.7+L/V*2+stay+.5){CRD.on=false;CRD.cool=75;for(let i=0;i<CRD.n;i++){const f=ESC.f[i];if(f){f.vx=f.vy=0}}}
}catch(e){}}}
