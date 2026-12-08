/* ---------- 神殿の入口の部屋：「上へ行ける」と気づかせる光るサンゴ・植物 ----------
   上へ続く縦穴（x≈530）の壁と、その入口の天井に光るサンゴを生やし、穴の中を光の粒が上へ昇っていく */
const GF={items:[],ready:false};
function gfBuild(){if(GF.ready)return;GF.ready=true;const cols=[[255,130,170],[130,230,215],[255,190,120],[170,150,255]];let n=0;
  const add=(bx,by,nx,ny,len)=>{GF.items.push({bx,by,nx,ny,len,c:cols[(n++)%cols.length],ph:h2(bx*3,by*7)*6.28})};
  /* 縦穴の左右の壁：下ほどたくさん、上へ行くほどまばら */
  for(let y=4400;y>4130;y-=11+((h2(y,3)*7)|0)){
    let xl=null,xr=null;for(let x=530;x>480;x--)if(solidM(x,y)){xl=x;break}for(let x=530;x<580;x++)if(solidM(x,y)){xr=x;break}
    const k=(4400-y)/270,keep=h2(y*5,9)>k*.6;if(!keep)continue;
    if(xl!==null)add(xl+1,y,1,-.35,10+((h2(y,1)*8)|0));if(xr!==null)add(xr-1,y,-1,-.35,10+((h2(y,2)*8)|0))}
  /* 入口の部屋の天井（穴のふち）：垂れ下がる光るサンゴ */
  for(let x=470;x<=600;x+=9){const xx=x+((h2(x,5)*6)|0);if(xx>510&&xx<552)continue;let y=4440;for(;y>4330;y--)if(solidM(xx,y-1))break;if(y>4330&&!solidM(xx,y))add(xx,y,0,1,8+((h2(x,4)*8)|0))}}
function gfDraw(){gfBuild();if(!vis(530,4260,200))return;
  for(const f of GF.items){if(!vis(f.bx,f.by,16))continue;const g=.55+.45*Math.sin(t*1.1+f.ph);
    let x=f.bx,y=f.by;const px=-f.ny,py=f.nx;
    for(let i=0;i<f.len;i++){const s=i/f.len,sw=Math.sin(t*.9+f.ph+i*.5)*.5*s;x=f.bx+f.nx*i+px*sw;y=f.by+f.ny*i+py*sw;
      aP(x,y,[f.c[0]*.35,f.c[1]*.35,f.c[2]*.35]);eP(x,y,f.c,(.4+.5*s)*g);
      if(i>2&&i%3===0){for(const sd of[-1,1]){const bx=x+px*sd*2+f.nx*1,by=y+py*sd*2+f.ny*1;aP(bx,by,[f.c[0]*.35,f.c[1]*.35,f.c[2]*.35]);eP(bx,by,f.c,.5*g);eP(bx+px*sd+f.nx,by+py*sd+f.ny,[255,255,255],.35*g)}}}
    eP(x,y,[255,255,255],.7*g);L(x,y,18+f.len*1.5,f.c,.3*g)}
  /* 光の粒が縦穴を昇っていく */
  for(let k=0;k<7;k++){const u=((t*14+k*37)%250)/250,y=4410-u*250,x=530+Math.sin(t*.8+k*2.1)*10;eP(x,y,[170,255,235],.7*Math.sin(u*Math.PI));eP(x,y+1,[170,255,235],.3*Math.sin(u*Math.PI))}
  L(530,4380,60,[120,230,215],.16+.06*Math.sin(t*1.3))}
{const _gbl2=gardenBackLife;gardenBackLife=function(){try{gfDraw()}catch(e){}_gbl2()}}
