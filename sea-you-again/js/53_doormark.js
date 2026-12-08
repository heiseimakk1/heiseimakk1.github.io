/* ---------- 扉のひし形のしるし：お供えをすると光る ----------
   石扉(TD)・左の扉(D1)：台座にお供えをすると光る。電気の扉(D2)：開くと光る。ボスの扉(D3)は3つのランプがあるので、そのまま。 */
function doorMarkDraw(){for(const k of['TD','D1','D2']){const d=G.doors[k];if(!d||!vis((d.x0+d.x1)/2,(d.y0+d.y1)/2,60))continue;
  const o=Math.min(1,d.open||0);if(o>=1)continue;const W=d.x1-d.x0,Hh=d.y1-d.y0,vert=Hh>=W,L2=vert?Hh:W,m=L2/2,sf=o*m,
    sk=G.sockets.find(s=>s.door===k),lit=sk?sk.filled:o>0,pul=.8+.2*Math.sin(t*3),
    a=Math.min(4,Math.floor((Math.min(W,Hh)-2)/2)),b=Math.min(9,a*2+1),bb=b*.42;
  if(k==='D2'){/* 電気の扉：結晶ではなく、ほかの電気ギミックと同じ雷のマーク */
    if(o<.3){const mx=Math.round((d.x0+d.x1)/2),my=Math.round((d.y0+d.y1)/2),fa=1-o/.3,P=[[1,-4],[0,-3],[0,-2],[-1,-1],[0,-1],[1,0],[0,1],[0,2],[-1,3]];
      for(const[a,b]of P)for(let q=0;q<4;q++){const px=mx+a*2+(q&1),py=my+b*2+(q>>1);aP(px,py,[60,64,80]);eP(px,py,lit?[200,248,255]:[130,185,235],(lit?.95:.55+.2*Math.sin(t*2.4))*fa)}
      L(mx,my,lit?30:18,[170,235,255],(lit?.35:.18)*fa)}continue}
  for(let y=d.y0;y<d.y1;y++)for(let x=d.x0;x<d.x1;x++){const p=vert?y-d.y0:x-d.x0;let sp;if(p<m){sp=p+sf;if(sp>=m)continue}else{sp=p-sf;if(sp<m)continue}
    if(Math.abs(sp-m)<1)continue;/* 真ん中の割れ目は扉の線のまま */
    const sx=vert?x-d.x0:sp,sy=vert?sp:y-d.y0,lx=vert?sx-W/2+.5:sp-m+.5,ly=vert?sp-m+.5:sy-Hh/2+.5,al=Math.abs(ly);if(al>b)continue;
    /* 結晶：まん中は太く、上下がとがる六角の柱 */
    const wid=al<=bb?a:a*(b-al)/(b-bb);if(Math.abs(lx)>wid+.3)continue;
    const rim=Math.abs(lx)>wid-.7||al>b-1,left=lx<-.2,mid=Math.abs(lx)<.6;
    if(rim)aP(x,y,lit?[90,150,146]:[205,210,212]);
    else{aP(x,y,lit?(left?[150,230,220]:[96,190,180]):(left?[30,32,34]:[14,15,16]));
      if(lit)eP(x,y,mid?[235,255,250]:left?[190,255,240]:[120,235,215],(mid?1:.8)*pul*(1-o));}}
  if(lit){const mx=(d.x0+d.x1)/2,my=(d.y0+d.y1)/2;L(mx,my,30,[150,255,230],.5*pul*(1-o))}}}
/* 扉・ランプは生き物より奥の層に描く */
{const _gbl=gardenBackLife;gardenBackLife=function(){try{doorsDraw();if(typeof doorMarkDraw==='function')doorMarkDraw();if(typeof lampDraw==='function')lampDraw()}catch(e){}_gbl()}}
