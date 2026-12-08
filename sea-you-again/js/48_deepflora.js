/* ---------- 深海（湖より下）の植物を増やす／タイトルの光る木の色違いを鯨骨の庭に ---------- */
const DF={items:[],trees:[],ready:false};
const DFC=[[150,255,215],[255,170,225],[255,215,140],[160,200,255],[200,170,255],[170,255,160]];
function dfClearUp(x,y,max){for(let k=4;k<max;k+=3)if(solidM(x,y-k))return k;return max}
function dfRegion(x0,x1,y0,y1,n,types){
  for(let k=0;k<n;k++){const p=pick(ups,y0,y1,x0,x1);if(!p)continue;
    const typ=types[(R()*types.length)|0],up=dfClearUp(p[0],p[1],160);if(up<24)continue;
    if(typeof inHall==='function'&&inHall(p[0],p[1]))continue;
    const c=DFC[(R()*DFC.length)|0],c2=DFC[(R()*DFC.length)|0];
    const it={x:p[0],y:p[1],typ,ph:R()*6,c,c2,L:Math.min(up-6,typ==='ribbon'?50+R()*80:typ==='lamp'?26+R()*40:14+R()*16),sw:.6+R()*.8};
    if(typ==='lamp'){it.br=[];const nb=2+(R()*3|0);for(let i=0;i<nb;i++)it.br.push({at:.35+R()*.5,side:i%2?1:-1,len:8+R()*12,ph:R()*6,c:DFC[(R()*DFC.length)|0]})}
    if(typ==='fil'){it.n=9+(R()*8|0);it.st=Array.from({length:it.n},(_,i)=>({a:-Math.PI/2+(i/(it.n-1)-.5)*2.2+(R()-.5)*.2,l:it.L*(.6+R()*.6),ph:R()*6,c:R()<.5?c:c2}))}
    DF.items.push(it)}}
/* 光る木（タイトルの木の色違い）の形：同じ作り方で枝分かれ */
function dfTree(x,y,pal,sc){const nodes=[];(function br(ang,len,dep,par){const nd={ang,len,dep,par,ph:R()*6,x:0,y:0};nodes.push(nd);
  if(dep<6){const n=dep<1?2:R()<.55?2:3;for(let k=0;k<n;k++)br(ang+(k-(n-1)/2)*.62+(R()-.5)*.5,len*(.66+R()*.12),dep+1,nd)}
  else{nd.tip=true;nd.orb=R()<.8;nd.th=3+R()*8;nd.oc=pal.orb[(R()*pal.orb.length)|0]}})(-Math.PI/2,34*sc,0,null);
  return{x,y,nodes,pal,sc}}
function dfClutter(x,y){let s=0;const add=(a,w)=>{for(const o of a)if(o&&Math.hypot(o.x-x,o.y-y)<70)s+=w};
  add(frails,3);add(beasts,3);add(AMB,2);add(jellies,2);add(G.hazards,2);add(G.pods,2);
  if(typeof BONE_TOP!=='undefined')for(let i=0;i<BONE_TOP.length;i+=3){const b=BONE_TOP[i];if(Math.abs(b[0]-x)<90&&Math.abs(b[1]-y)<90)s+=1}
  if(G.objs)for(const o of G.objs)if(Math.abs(o.x-x)<170&&Math.abs(o.y-y)<120)s+=40
  for(const c of crys)if(Math.hypot(c.x-x,c.y-y)<50)s+=2;return s}
function dfInit(){if(DF.ready)return;DF.ready=true;
  /* 湖より下の各エリア：ゆらぎの森の外側・峡谷・迷路・嵐・庭・火山への道 */
  dfRegion(520,780,3180,3520,16,['ribbon','lamp','fil']);
  dfRegion(1330,2000,3200,3760,46,['ribbon','lamp','fil','fil']);
  dfRegion(800,1500,3800,4120,34,['ribbon','lamp','fil']);
  dfRegion(1700,2400,3650,4120,40,['ribbon','lamp','fil','fil']);
  dfRegion(820,1700,4300,4620,44,['lamp','fil','ribbon','fil']);
  dfRegion(1700,2300,4200,4620,24,['lamp','fil']);
  /* 光る木：鯨骨の庭の、ものが少ない所を選んで3本（金・緑・紫） */
  const pals=[{trunk:[255,200,140],pulse:[255,205,150],orb:[[255,190,120],[255,150,170],[255,230,165],[255,205,140]],halo:[255,195,140],core:[255,235,190]},
              {trunk:[150,255,170],pulse:[160,255,175],orb:[[170,255,170],[210,255,140],[120,255,200],[190,255,220]],halo:[150,255,180],core:[220,255,215]},
              {trunk:[190,150,255],pulse:[200,165,255],orb:[[200,160,255],[255,150,230],[160,190,255],[225,200,255]],halo:[180,150,255],core:[235,220,255]}];
  const cand=[];for(let k=0;k<260;k++){const p=pick(ups,4300,4620,780,1950);if(!p)continue;
    let ok=dfClearUp(p[0],p[1],150)>=130;for(const dx of[-60,-30,30,60])if(solidM(p[0]+dx,p[1]-30)||solidM(p[0]+dx,p[1]-80))ok=false;
    if(ok)cand.push({x:p[0],y:p[1],s:dfClutter(p[0],p[1])+R()*.5})}
  cand.sort((a,b)=>a.s-b.s);const chosen=[];for(const c of cand){if(chosen.length>=3)break;if(chosen.every(o=>Math.abs(o.x-c.x)>200))chosen.push(c)}
  chosen.sort((a,b)=>a.x-b.x).forEach((c,i)=>DF.trees.push(dfTree(c.x,c.y,pals[i],1)));/* 熱水域（火山）の植物は置かない */DF.items=DF.items.filter(i=>!inVolc(i.x,i.y));DF.trees=DF.trees.filter(i=>!inVolc(i.x,i.y))}
function dfStem(it,i){const s=i/it.L,b=Math.sin(t*.55*it.sw+it.ph-s*2.2)*s*s*(it.typ==='ribbon'?10:5)+Math.sin(t*1.3+it.ph+i*.15)*s*1.4;return[it.x+b,it.y-i]}
function dfDraw(){if(!DF.ready){if(typeof G==='undefined'||!ups||!ups.length)return;dfInit()}
  if(cy<3100)return;
  for(const it of DF.items){if(!vis(it.x,it.y-it.L/2,it.L/2+30))continue;const g=.6+.4*Math.sin(t*1.1+it.ph);
    if(it.typ==='ribbon'){const st=[38,84,78],stD=[26,60,58];for(let i=0;i<it.L;i++){const[x,y]=dfStem(it,i);aP(x,y,st);aP(x+1,y,stD);
        if(i>6&&i%5===0){const side=(i/5|0)%2?1:-1,len=5+((i*7)%6);for(let j=1;j<=len;j++){const a=-Math.PI/2+side*(1.1-j/len*.4)+Math.sin(t*1.6+it.ph+i)*.2;const lx=x+Math.cos(a)*j*.9,ly=y+Math.sin(a)*j*.55;aP(lx,ly,j>len-2?it.c:[56,110,96]);if(j>len-2)eP(lx,ly,it.c,.5*g)}}}
      const[tx,ty]=dfStem(it,it.L);eP(tx,ty,it.c,.7*g);L(tx,ty,14,it.c,.18*g)}
    else if(it.typ==='lamp'){for(let i=0;i<it.L;i++){const[x,y]=dfStem(it,i);aP(x,y,[58,52,78]);aP(x+1,y,[40,36,60]);if(i%6===0)eP(x,y,it.c,.14*g)}
      for(const b of it.br){const bi=(it.L*b.at)|0,[bx,by]=dfStem(it,bi);let px=bx,py=by;for(let j=1;j<=b.len;j++){const a=-Math.PI/2+b.side*(.9-j/b.len*.35)+Math.sin(t*.9+b.ph)*.12;px=bx+Math.cos(a)*j;py=by+Math.sin(a)*j*.8;aP(px,py,[58,52,78])}
        const gg=.55+.45*Math.sin(t*1.4+b.ph);eP(px,py,b.c,gg);eP(px,py-1,b.c,gg*.6);eP(px+1,py,b.c,gg*.4);eP(px-1,py,b.c,gg*.4);L(px,py,12,b.c,.22*gg)}
      const[tx,ty]=dfStem(it,it.L),gg=.6+.4*Math.sin(t*1.2+it.ph);eP(tx,ty,it.c2,gg);eP(tx,ty-1,it.c2,gg*.7);L(tx,ty,16,it.c2,.26*gg)}
    else{/* fil：光ファイバーのイソギンチャク。細い触手の先が色を変えながら光る */
      for(const s of it.st){const sw=Math.sin(t*.8+s.ph)*.22,a=s.a+sw;let px=it.x,py=it.y;const n=s.l|0;for(let j=1;j<=n;j++){const q=j/n,aa=a+Math.sin(t*1.2+s.ph+j*.15)*.06*q;px=it.x+Math.cos(aa)*j*.85;py=it.y+Math.sin(aa)*j*.85;if(py>it.y+1)break;aP(px,py,[44,48,70]);if(j%4===0)eP(px,py,s.c,.12+.1*q)}
        const gg=.5+.5*Math.sin(t*1.6+s.ph);eP(px,py,s.c,.5+.5*gg);eP(px,py-1,s.c,.3*gg)}
      L(it.x,it.y-it.L*.5,it.L*1.6,it.c,.14*g)}}
  /* 光る木 */
  for(const T of DF.trees){if(!vis(T.x,T.y-60,120))continue;const P=T.pal,tg=.7+.3*Math.sin(t*.4+T.x);let sx=0,sy=0,n=0;
    for(const nd of T.nodes){const a=nd.ang+Math.sin(t*.5+nd.ph)*.035*nd.dep,bx=nd.par?nd.par.x:T.x,by=nd.par?nd.par.y:T.y;nd.x=bx+Math.cos(a)*nd.len;nd.y=by+Math.sin(a)*nd.len;
      const w=Math.max(1,4.5-nd.dep*.8),d=nd.dep;
      line(bx,by,nd.x,nd.y,(x,y,s)=>{for(let o=-(w-1)/2;o<=(w-1)/2;o+=1)aP(x+o*Math.cos(a+1.57),y+o*Math.sin(a+1.57),o>0?[30,26,44]:[48,42,64]);
        if(d<5)eP(x,y,P.pulse,.1+.6*Math.pow(Math.max(0,Math.sin(t*1.2-(d+s)*1.1)),4))});
      if(nd.tip){sx+=nd.x;sy+=nd.y;n++;if(nd.orb){const ox=nd.x+Math.sin(t*.7+nd.ph)*1.2,oy=nd.y+nd.th;line(nd.x,nd.y,ox,oy,(x,y)=>eP(x,y,nd.oc,.12));const g=.55+.45*Math.sin(t*1.1+nd.ph);eP(ox,oy,nd.oc,g);eP(ox,oy+1,nd.oc,g*.8);eP(ox+1,oy,nd.oc,g*.4);eP(ox-1,oy+1,nd.oc,g*.3);if(nd.ph<.6)L(ox,oy,16,nd.oc,.2*g)}}}
    if(n){L(sx/n,sy/n+14,160,P.halo,.55*tg);L(sx/n,sy/n,70,P.core,.3*tg)}L(T.x,T.y-6,50,P.trunk,.4*tg);
    /* 胞子：ふわっと上へ */
    for(let k=0;k<5;k++){const ph=t*.12+k*1.7+T.x,q=ph%1;eP(T.x+Math.sin(ph*7+k)*40,T.y-30-q*110,P.pulse,Math.sin(q*Math.PI)*.6)}}}
{const _pd4=pulseDraw;pulseDraw=function(){_pd4();try{dfDraw()}catch(e){if(!DF.err){DF.err=1;console.log('df',e)}}}}
