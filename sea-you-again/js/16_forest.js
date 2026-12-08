/* ---------- ゆらぎの森の作り込み ----------
   ソラユラギ（巨大な昆布）・ミドリクサの草原・ウミウチワ・光る胞子・手前の海藻の影 */
const FK=[],GRASS=[],FANS=[],SPORE=[],FGK=[];
for(let k=0;k<52;k++){const p=pick(ups,3170,3780,760,1320);if(!p)continue;let top=p[1];for(let y=p[1]-1;y>p[1]-200;y--){if(solidM(p[0],y)){top=y;break}top=y}
  const L=Math.max(30,Math.min(p[1]-top-6,60+R()*110));FK.push({x:p[0],y:p[1],L,ph:R()*6,sw:.6+R()*.8,hue:R(),bl:[]});
  const f=FK[FK.length-1];for(let i=6;i<L-2;i+=4+(R()*4|0))f.bl.push({i,side:f.bl.length%2?1:-1,len:6+R()*9,cur:.2+R()*.5,blad:R()<.6})}
for(let k=0;k<26;k++){const p=pick(ups,3800,4040,890,1300);if(!p)continue;let top=p[1];for(let y=p[1]-1;y>p[1]-120;y--){if(solidM(p[0],y)){top=y;break}top=y}
  const L=Math.max(16,Math.min(p[1]-top-4,30+R()*50));FK.push({x:p[0],y:p[1],L,ph:R()*6,sw:.6+R()*.8,hue:R(),bl:[]});const f=FK[FK.length-1];for(let i=6;i<L-2;i+=4+(R()*4|0))f.bl.push({i,side:f.bl.length%2?1:-1,len:5+R()*7,cur:.2+R()*.5,blad:R()<.6})}
for(let k=0;k<180;k++){const p=pick(ups,3800,4040,890,1300);if(p)GRASS.push({x:p[0],y:p[1],h:3+R()*8,ph:R()*6,c:R()})}
for(let k=0;k<420;k++){const p=pick(ups,3170,3780,740,1320);if(p)GRASS.push({x:p[0],y:p[1],h:3+R()*8,ph:R()*6,c:R()})}
for(let k=0;k<22;k++){const p=pick(ups,3170,3780,760,1320);if(p)FANS.push({x:p[0],y:p[1],r:8+R()*12,ph:R()*6,c:R()<.5?[255,150,200]:[140,255,220],br:[]})}
for(const fn of FANS){const gen=(x,y,a,l,d)=>{fn.br.push([x,y,x+Math.cos(a)*l,y+Math.sin(a)*l,d]);if(d<3){const nx=x+Math.cos(a)*l,ny=y+Math.sin(a)*l;gen(nx,ny,a-.35-R()*.2,l*.7,d+1);gen(nx,ny,a+.35+R()*.2,l*.7,d+1)}};gen(0,0,-Math.PI/2+(R()-.5)*.3,fn.r*.45,0)}
for(let k=0;k<60;k++)SPORE.push({x:760+R()*560,y:3200+R()*560,v:.05+R()*.1,ph:R()*6});
// 手前の海藻の影（画面の手前を横切る、大きくて暗いシルエット）
for(let k=0;k<34;k++){const p=pick(ups,3170,3790,740,1330);if(!p)continue;FGK.push({x:p[0],y:p[1]+20,L:90+R()*170,ph:R()*6,w:1.5+R()*1.5,lv:[],hang:false})}
for(let k=0;k<12;k++){const p=pick(ups,3800,4040,890,1300);if(p)FGK.push({x:p[0],y:p[1]+16,L:60+R()*80,ph:R()*6,w:1.4+R(),lv:[],hang:false})}
for(let k=0;k<10;k++){const x=760+R()*560,y=3170+R()*80;FGK.push({x,y,L:40+R()*70,ph:R()*6,w:1+R(),lv:[],hang:true})}
for(const f of FGK){for(let i=8;i<f.L;i+=5+(R()*5|0))f.lv.push({i,side:f.lv.length%2?1:-1,len:7+R()*12,cur:.3+R()*.6})}
// 海の底（序章）や淵にも少し
for(let k=0;k<10;k++){const p=pick(ups,1900,2480,0,900);if(p)FGK.push({x:p[0],y:p[1]+20,L:60+R()*90,ph:R()*6,w:1.4,lv:[],hang:false,seabed:true})}
for(const f of FGK)if(!f.lv.length)for(let i=8;i<f.L;i+=6+(R()*5|0))f.lv.push({i,side:f.lv.length%2?1:-1,len:6+R()*10,cur:.3+R()*.6});

const KP=[0,0];/* 毎回あたらしい配列を作らない（軽量化） */
function kelpPt(f,i){const s=i/f.L,b=Math.sin(t*.55*f.sw+f.ph-s*2.2)*s*s*14+Math.sin(t*1.3+f.ph+i*.15)*s*2.2;KP[0]=f.x+b;KP[1]=f.y-i;return KP}
function forestDraw(){
  crackDraw();
  if(cx+W<720||cx>1420||cy+H<3140||cy>4060)return;
  // 草原
  for(const g of GRASS){if(!vis(g.x,g.y,12))continue;for(let b=-1;b<=1;b++){const h=g.h*(b===0?1:.7),c=g.c<.5?[60,120,90]:[86,140,96];for(let i=0;i<h;i++){const s=i/h,x=g.x+b*1.5+Math.sin(t*1.1+g.ph+b)*s*s*2.5;aP(x,g.y-1-i,i>h-2?[c[0]*1.3,c[1]*1.3,c[2]*1.2]:c)}}}
  // ウミウチワ
  for(const fn of FANS){if(!vis(fn.x,fn.y,30))continue;const sw=Math.sin(t*.7+fn.ph)*.06;for(const[x0,y0,x1,y1,d]of fn.br){const r0=Math.hypot(x0,y0),r1=Math.hypot(x1,y1),a0=Math.atan2(y0,x0)+sw*r0*.1,a1=Math.atan2(y1,x1)+sw*r1*.1;
    line(fn.x+Math.cos(a0)*r0,fn.y+Math.sin(a0)*r0,fn.x+Math.cos(a1)*r1,fn.y+Math.sin(a1)*r1,(x,y)=>aP(x,y,d<2?[120,70,100]:[150,90,120]));if(d===3){const px=fn.x+Math.cos(a1)*r1,py=fn.y+Math.sin(a1)*r1;eP(px,py,fn.c,.35+.35*Math.sin(t*2+x1+fn.ph))}}
    L(fn.x,fn.y-fn.r*.6,fn.r*2.4,fn.c,.12)}
  // ソラユラギ（巨大な昆布）
  for(const f of FK){if(!vis(f.x,f.y-f.L/2,f.L/2+30))continue;const stem=[46,96,70],stD=[30,70,52],bl=f.hue<.5?[70,140,96]:[94,140,78],blD=f.hue<.5?[44,100,70]:[66,100,54];
    for(let i=0;i<f.L;i++){const[x,y]=kelpPt(f,i);aP(x,y,stem);aP(x+1,y,stD)}
    for(const b of f.bl){const[bx,by]=kelpPt(f,b.i),wave=Math.sin(t*1.6+f.ph+b.i*.3)*.25;
      if(b.blad){aP(bx+b.side,by,[120,170,110]);eP(bx+b.side,by,[180,255,170],.12)}
      for(let j=1;j<=b.len;j++){const s=j/b.len,a=-Math.PI/2+b.side*(1.1-s*.4)+wave*s,x=bx+b.side*1+Math.cos(a)*j*.9,y=by+Math.sin(a)*j*.55+s*s*b.cur*6,w=Math.sin(Math.PI*Math.min(1,s*1.4))*1.6;
        for(let k=-w;k<=w;k+=.8)aP(x,y+k,k<0?bl:blD);if(j%3===0)aP(x,y,[110,170,120])}}
    const[tx,ty]=kelpPt(f,f.L);eP(tx,ty,[170,255,200],.25+.2*Math.sin(t*1.2+f.ph))}
  // 胞子
  for(const p of SPORE){p.y-=p.v;p.x+=Math.sin(t*.6+p.ph)*.08;if(p.y<3180){p.y=3780;p.x=760+R()*560}if(vis(p.x,p.y,4))eP(p.x,p.y,[170,255,190],.25+.25*Math.sin(t*2+p.ph))}}
/* 手前の影：出力画面に直接、暗いシルエットとして重ねる */
/* 根元から先の茎にも葉をつける（画面の外まで続く茎が、ただの線にならないように） */
for(const f of FGK){for(let i=-7;i>-400;i-=5+(R()*5|0))f.lv.push({i,side:f.lv.length%2?1:-1,len:7+R()*12,cur:.3+R()*.6})}
function fgPlants(ctx){const f=1.35,ox=cx+W/2,oy=cy+H/2;
  for(const k of FGK){const sx=(k.x-ox)*f+W/2,sy=(k.y-oy)*f+H/2,Ls=k.L*f;if(sx<-60||sx>W+60)continue;if(k.hang?(sy>H+10||sy+Ls<-10):(sy<-10||sy-Ls>H+10))continue;
    const reg=k.seabed?'rgba(3,6,14,':'rgba(3,10,9,',cen=Math.abs(sx-W/2)/(W/2);ctx.fillStyle=reg+(cen<.35&&!k.hang?.28+cen*.77:.55+.38*Math.min(1,cen))+')';const dir=k.hang?1:-1;
    const kL=k.L,kph=k.ph,t45=t*.45+kph,t11=t*1.1+kph;
    const i0=-((k.hang?Math.max(0,sy):Math.max(0,H-sy))/f+10),iMax=Math.min(kL,k.hang?(H+3-sy)/f:(sy+3)/f);/* 画面の外へ出た先は描かない */
    for(let i=i0;i<iMax;i+=.8){const ii=i>0?i:0,s2=ii/kL,x=sx+Math.sin(t45-s2*2)*s2*s2*18*f+Math.sin(t11+ii*.12)*s2*3,yy=sy+dir*i*f,w=k.w*f*(1-ii/kL*.5);ctx.fillRect(x-w/2,yy,w,1.3)}
    for(const l of k.lv){const ii=l.i>0?l.i:0,s2=ii/kL,by=sy+dir*l.i*f;if(by<-30||by>H+30)continue;const bx=sx+Math.sin(t45-s2*2)*s2*s2*18*f+Math.sin(t11+ii*.12)*s2*3,wv=Math.sin(t*1.3+kph+l.i*.2)*.3,len=l.len*f,a0=k.hang?Math.PI/2:-Math.PI/2,cu=l.cur*7*(k.hang?-1:1);
      for(let j=0;j<len;j+=.8){const s=j/len,a=a0+l.side*(1.15-s*.5)+wv*s,x=bx+Math.cos(a)*j,y=by+Math.sin(a)*j*.6+s*s*cu,w=Math.sin(Math.PI*Math.min(1,s*1.3))*2.2*f;ctx.fillRect(x-.5,y-w/2,1.2,w+.5)}}}}
/* 小魚だけが通れる細い隙間：光の点と、出入りする小さな魚で知らせる */
const CRACK=[[1096,3618],[1074,3624],[1052,3630],[1032,3636],[1032,3666],[975,3670],[950,3676],[930,3682]],CRP=[];for(let i=0;i<CRACK.length-1;i++){const[a,b]=CRACK[i],[c,d]=CRACK[i+1],n=Math.hypot(c-a,d-b)/4;for(let k=0;k<n;k++)CRP.push([a+(c-a)*k/n,b+(d-b)*k/n])}
const TINY=Array.from({length:14},(_,i)=>({s:i/14,v:(i%2?-1:1)*(.0035+(i*7%5)*.0009),dy:((i*5)%7-3)*.7,ph:i*1.7}));
for(let k=0;k<6;k++){const p=pick(ups,3630,3740,830,975);if(p)addCry(p,-Math.PI/2)}
function crackDraw(){if(!vis(1010,3650,80))return;
  L(900,3685,70,[150,255,220],.3)}
