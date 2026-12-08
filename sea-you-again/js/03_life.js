/* ---------- 生き物と植物 ---------- */
const PAL={cy:[110,235,255],bl:[120,170,255],vi:[175,125,255],pk:[255,130,210],gr:[120,255,200],am:[255,190,110],rd:[255,110,90]};
const kelps=[];for(let k=0;k<14;k++){const p=pick(ups,190,560);if(p)kelps.push({x:p[0],y:p[1],len:16+R()*26,ph:R()*6,c:[60+R()*25,96+R()*30,58]})}
const bulbs=[];for(let k=0;k<38;k++){const p=pick(ups,820,2470);if(p)bulbs.push({x:p[0],y:p[1],len:12+R()*34,ph:R()*6,c:[PAL.gr,PAL.cy,PAL.pk,PAL.vi][(R()*4)|0]})}
const anems=[];for(let k=0;k<30;k++){const p=pick(ups,680,2470);if(p){const n=5+(R()*4|0);anems.push({x:p[0],y:p[1],ph:R()*6,c:[PAL.pk,PAL.am,PAL.gr,PAL.vi][(R()*4)|0],t:Array.from({length:n},(_,i)=>({a:-Math.PI/2+(i/(n-1)-.5)*2.2,l:5+R()*6}))})}}
/* 光るきのこ（スプライトを事前に作る） */
function sprite(fn,sz){const px=[];for(let y=-sz;y<=sz;y++)for(let x=-sz;x<=sz;x++){const c=fn(x,y);if(c)px.push(x,y,c[0],c[1],c[2])}return px}
const mushs=[];for(let k=0;k<26;k++){const p=pick(ups,1600,2470);if(!p)continue;const rx=2+R()*4.5,ry=1.5+R()*2.5,sh=2+R()*6,c=[PAL.cy,PAL.gr,PAL.am,PAL.pk][(R()*4)|0];const spots=new Set();for(let i=0;i<rx;i++)spots.add(((R()*rx*2-rx)|0)+','+(-(sh+R()*ry)|0));
  mushs.push({x:p[0],y:p[1],ph:R()*6,r:rx,c,px:sprite((x,y)=>{if(y<=0&&y>-sh&&Math.abs(x)<=(rx>4?1:0))return mix(c,[255,255,255],.2).map(v=>v*.28);const cy=y+sh;if(cy<=0&&cy>=-ry-1){const e=(x/rx)**2+(cy/(ry+.5))**2;if(e<=1){if(spots.has(x+','+y))return[255,255,255];return cy===0?c.map(v=>v*.35):e>.6?c.map(v=>v*.95):c.map(v=>v*.6)}}return null},14)})}
/* 結晶 */
function crystal(base,col){const map=new Map(),n=3+(R()*4|0),pa=base+Math.PI/2;
  for(let k=0;k<n;k++){const a=base+(R()-.5)*1.4,L=5+R()*13,w=1.2+R()*1.8,o=(R()-.5)*8,bx=Math.cos(pa)*o-Math.cos(a)*2,by=Math.sin(pa)*o-Math.sin(a)*2,dx=Math.cos(a),dy=Math.sin(a);
    for(let y=-22;y<=22;y++)for(let x=-22;x<=22;x++){const u=(x-bx)*dx+(y-by)*dy,v=-(x-bx)*dy+(y-by)*dx;if(u<0||u>L)continue;const wl=u<L-w*1.6?w:w*(L-u)/(w*1.6);if(Math.abs(v)>wl)continue;
      let s=v<0?1:.5;if(Math.abs(v)>wl-.9)s=1.25;if(u>L-2.5)s*=1.3;if(Math.abs(v)<.6&&(u|0)%4===0)s*=1.15;map.set(x+','+y,s)}}
  const px=[];for(const[k,s]of map){const[x,y]=k.split(',').map(Number),c=s>1.2?mix(col,[255,255,255],.45):col.map(v=>v*s*.8);px.push(x,y,c[0],c[1],c[2])}return px}
const crys=[];
const addCry=(p,a)=>{if(!p)return;const col=[[150,110,255],[90,210,255],[205,140,255],[110,255,230]][(R()*4)|0];crys.push({x:p[0],y:p[1],a,ph:R()*6,col,px:crystal(a,col)})};
for(let k=0;k<9;k++)addCry(pick(sL,1000,2470),0);
for(let k=0;k<9;k++)addCry(pick(sR,1000,2470),Math.PI);
for(let k=0;k<7;k++)addCry(pick(ups,1760,2470),-Math.PI/2);
/* 光る苔と、岩の中の光る筋 */
const flat=(B,y0,y1)=>{const o=[];for(let i=y0>>6;i<=Math.min(B.length-1,y1>>6);i++)for(const p of B[i])if(p[1]>=y0&&p[1]<=y1)o.push(p);return o};
const moss=[];for(const p of flat(ups,860,2490))if(R()<.2)moss.push([p[0],p[1],R()*6,R()<.7?PAL.cy:PAL.gr]);
for(const p of flat(sL,1100,2490).concat(flat(sR,1100,2490)))if(R()<.06)moss.push([p[0],p[1],R()*6,PAL.vi]);
const veins=[];for(let k=0;k<22;k++){const s=pick(edge,1150,2480);if(!s)continue;const pts=[];let x=s[0],y=s[1];const c=R()<.55?PAL.am:PAL.cy;
  for(let i=0;i<22;i++){pts.push([x,y]);const dirs=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]].filter(([dx,dy])=>{const q=(y+dy)*WW+x+dx;return M[q]&&DT[q]>=1&&DT[q]<=4});if(!dirs.length)break;const d=dirs[(R()*dirs.length)|0];x+=d[0];y+=d[1]}
  veins.push({pts,c,ph:R()*6})}
/* 謎の木 */
const tree=[];const TX=214,TY=topAt(214);
(function br(ang,len,dep,par){const nd={ang,len,dep,par,ph:R()*6,x:0,y:0};tree.push(nd);
  if(dep<6){const n=dep<1?2:R()<.55?2:3;for(let k=0;k<n;k++)br(ang+(k-(n-1)/2)*.62+(R()-.5)*.5,len*(.66+R()*.12),dep+1,nd)}
  else{nd.tip=true;nd.orb=R()<.75;nd.th=3+R()*8;nd.oc=[[200,255,255],[150,230,255],[255,190,240],[210,200,255]][(R()*4)|0]}})(-Math.PI/2,34,0,null);
const spores=Array.from({length:44},()=>({x:0,y:-999,v:0,l:0}));
/* クラゲ */
function jelly(x,y,s,col,nt,tl){return{x,y,hx:x,hy:y,s,col,vx:0,vy:0,ph:R()*6,sp:.8+R()*.6,c:0,g:1,nt,tent:Array.from({length:nt},()=>Array.from({length:tl},(_,i)=>({x,y:y+i*1.5})))}}
const jellies=[];
for(let k=0;k<7;k++){const[x,y]=freeSpot(50,250,260,880);jellies.push(jelly(x,y,4+R()*2.5,[PAL.cy,[180,205,255],PAL.pk][k%3],5,9+(R()*5|0)))}
for(let k=0;k<8;k++){const[x,y]=freeSpot(70,230,960,1700);jellies.push(jelly(x,y,5+R()*3,[PAL.vi,PAL.bl,PAL.pk,PAL.cy][k%4],6,12+(R()*6|0)))}
for(let k=0;k<3;k++){const[x,y]=freeSpot(40,260,1850,2280);jellies.push(jelly(x,y,6+R()*3,[PAL.pk,PAL.cy,PAL.vi][k],6,14))}
jellies.push(jelly(120,2040,16,[150,232,255],11,34));
const combs=[];for(let k=0;k<5;k++){const[x,y]=freeSpot(60,240,380,1500);combs.push({x,y,hx:x,hy:y,rx:2.5+R()*1.5,ry:5.5+R()*3,ph:R()*6})}
/* 魚の群れ */
function school(x,y,n,kind){return{hx:x,hy:y,cx:x,cy:y,kind,ph:R()*6,f:Array.from({length:n},(_,i)=>({x:x+(R()-.5)*30,y:y+(R()-.5)*20,vx:R()-.5,vy:0,o:R()*6,r:4+R()*14,bl:R()*6}))}}
const schools=[school(176,118,24,'s'),school(112,320,16,'s'),school(150,660,12,'l'),school(120,930,10,'l'),school(180,1180,12,'l'),school(140,1460,10,'l'),school(150,1960,9,'l')];
/* 管クラゲ（長い光の列） */
const siphs=[{hx:150,hy:1080,ph:0},{hx:150,hy:1600,ph:3}].map(s=>({...s,n:Array.from({length:40},(_,i)=>({x:s.hx-i*2,y:s.hy}))}));
/* チョウチンアンコウ */
const anglers=[{x:118,y:1380},{x:190,y:1880}].map(a=>({...a,hx:a.x,hy:a.y,vx:0,vy:0,dir:1,mouth:0,cd:0,ph:R()*6,tilt:0,col:[214,255,170],glow:1}));
/* 弱ったチョウチンアンコウ（魂が入れる生き物＝赤く鈍い光） */
const weak={x:84,y:1000,vx:0,vy:0,dir:1,mouth:.3,tilt:.18,ph:1,col:[210,52,40],glow:.5,on:true};
{for(let y=950;y<1080;y++)if(M[y*WW+84]&&!M[(y-1)*WW+84]){weak.y=y-7;break}}
const SOULC=[190,236,255];
/* 近づくと光るシダ */
const ferns=[];for(let k=0;k<40;k++){const p=pick(ups,420,2470);if(p)ferns.push({x:p[0],y:p[1],L:9+R()*14,g:0,ph:R()*6,c:[[130,255,210],[255,214,130],[255,150,220],[150,205,255]][k%4],note:[523,587,659,784,880,1047][k%6],lit:false})}

/* 泡の噴き出し口 */
const VENTS=[[200,560,3],[620,1400,5],[1400,2300,4],[2380,2480,6]];
/* 粒子 */
const snow=Array.from({length:150},()=>({x:R()*WW,y:R()*400,z:R()}));
const plank=Array.from({length:230},()=>({x:R()*WW,y:R()*400,f:0,ph:R()*6}));
const trail=[];const bubbles=[];

