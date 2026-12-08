/* ---------- 黄色いヒントの導魚：5分間ギミックを突破できないと、先を泳いで目的の場所へ誘導し、そこでつつく ----------
   ・「次にやること」を順番に調べて、まだ終わっていない最初のものを目的にする
   ・乗り移りが必要なら、その生き物（衰弱体）へ導く → 乗り移ったら、仕掛けの場所へ導く
   ・道は、地形の空いているところを幅優先で探して、プレーヤーの少し先を泳ぐ */
const HF={idle:0,on:false,fish:null,sig:'',sel:null,selT:-99,fT:-99,fld:null,regs:new Set(),force:false,rip:[]};
const HV={canyon:false,sq:false};
const HC_CS=6,HC_GW=Math.ceil(WW/HC_CS),HC_GH=Math.ceil(WH/HC_CS),HC_OPEN={};
function hfOpen(clr){if(HC_OPEN[clr])return HC_OPEN[clr];const a=new Uint8Array(HC_GW*HC_GH);
  for(let cy=0;cy<HC_GH;cy++)for(let cx=0;cx<HC_GW;cx++){const x=cx*HC_CS+3,y=cy*HC_CS+3;a[cy*HC_GW+cx]=(!solidM(x,y)&&!solidM(x+clr,y)&&!solidM(x-clr,y)&&!solidM(x,y+clr)&&!solidM(x,y-clr))?1:0}
  return HC_OPEN[clr]=a}
/* プレーヤーの位置から、空いているところ全体へ幅優先で広がる（扉や岩でふさがれた所は通れない）。tx,tyの近くはふさぎを無視 */
function hfFlood(sx,sy,clr,tx,ty){const op=hfOpen(clr),blk=new Uint8Array(HC_GW*HC_GH);
  for(const b of blocks){if(!b.on||b.r||b.pil)continue;/* まるいふさぎ（花の門・岩・運べる物）は目的そのものなので無視。扉などの四角いふさぎは通れない */let x0,y0,x1,y1;if(b.r){x0=b.x-b.r;x1=b.x+b.r;y0=b.y-b.r;y1=b.y+b.r}else{x0=b.x0+(b.ox||0);x1=b.x1+(b.ox||0);y0=b.y0+(b.oy||0);y1=b.y1+(b.oy||0)}
    for(let cy=Math.max(0,y0/HC_CS|0);cy<=Math.min(HC_GH-1,y1/HC_CS|0);cy++)for(let cx=Math.max(0,x0/HC_CS|0);cx<=Math.min(HC_GW-1,x1/HC_CS|0);cx++){const px=cx*HC_CS+3,py=cy*HC_CS+3;
      if(tx!==undefined&&Math.hypot(px-tx,py-ty)<70)continue;blk[cy*HC_GW+cx]=1}}
  const near=(x,y)=>{const cx=clamp(x/HC_CS|0,0,HC_GW-1),cy=clamp(y/HC_CS|0,0,HC_GH-1);for(let r=0;r<=5;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;const X=cx+dx,Y=cy+dy;if(X<0||Y<0||X>=HC_GW||Y>=HC_GH)continue;if(op[Y*HC_GW+X])return Y*HC_GW+X}return -1};
  const s=near(sx,sy);if(s<0)return null;const par=new Int32Array(HC_GW*HC_GH).fill(-1),q=new Int32Array(HC_GW*HC_GH);let h=0,tl=0;q[tl++]=s;par[s]=s;
  const D=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
  while(h<tl){const c=q[h++],cx=c%HC_GW,cy=(c/HC_GW)|0;for(const[dx,dy]of D){const X=cx+dx,Y=cy+dy;if(X<0||Y<0||X>=HC_GW||Y>=HC_GH)continue;const n=Y*HC_GW+X;if(par[n]>=0||!op[n]||blk[n])continue;
    if(dx&&dy&&(!op[cy*HC_GW+X]||!op[Y*HC_GW+cx]))continue;par[n]=c;q[tl++]=n}}
  return{par,s,near}}
function hfPath(fl,tx,ty){if(!fl)return null;const e=fl.near(tx,ty);if(e<0||fl.par[e]<0)return null;const pts=[];let c=e,g=0;while(g++<4000){pts.push([(c%HC_GW)*HC_CS+3,((c/HC_GW)|0)*HC_CS+3]);if(c===fl.s)break;c=fl.par[c]}pts.reverse();return pts}

/* --- 次にやること（ゲームの進む順）。終わったものは飛ばす --- */
const hfAb=a=>h=>!!(h&&HD[h.kind]&&HD[h.kind].ab===a),hfKindAb=a=>k=>!!(HD[k]&&HD[k].ab===a);
const hfOrb=i=>G.objs.filter(o=>o.kind==='orb')[i],hfSock=id=>G.sockets.find(s=>s.door===id);
function hfCarry(orbI,doorId){return{id:'carry-'+doorId,done:()=>{const s=hfSock(doorId);return !s||s.filled},
  need:h=>{const o=hfOrb(orbI);return !!(h&&o&&(h.held===o||canCarry(h,o)))},kinds:k=>{const o=hfOrb(orbI);return !!o&&canCarry({kind:k},o)},
  pos:()=>{const o=hfOrb(orbI),s=hfSock(doorId);if(!o||!s)return null;return(host&&host.held===o)?[s.x,s.y]:[o.x,o.y]}}}
function hfObjs(){const sub=G.objs.find(o=>o.kind==='sub'),bol=G.objs.find(o=>o.kind==='boulder'&&!o.dead);
  return[
  {id:'rock0',gate:()=>true,done:()=>!G.breaks[0].b.on,need:hfAb('bash'),kinds:hfKindAb('bash'),pos:()=>[G.breaks[0].x,G.breaks[0].y]},
  {id:'gate0',done:()=>G.gates[0].open>0,need:hfAb('light'),kinds:hfKindAb('light'),pos:()=>[G.gates[0].x,G.gates[0].y]},
  {id:'gate1',done:()=>G.gates[1].open>0,need:hfAb('light'),kinds:hfKindAb('light'),pos:()=>[G.gates[1].x,G.gates[1].y]},
  {id:'rock1',done:()=>!G.breaks[1].b.on,need:hfAb('bash'),kinds:hfKindAb('bash'),pos:()=>[G.breaks[1].x,G.breaks[1].y]},
  {id:'canyon',done:()=>HV.canyon,need:hfAb('dash'),kinds:hfKindAb('dash'),pos:()=>[1905,3460]},
  {id:'pillars',done:()=>G.pillars.every(p=>p.lit>0),need:hfAb('shock'),kinds:hfKindAb('shock'),pos:()=>{const l=G.pillars.filter(p=>!(p.lit>0)),P=host||soul;l.sort((a,b)=>Math.hypot(a.x-P.x,a.y-P.y)-Math.hypot(b.x-P.x,b.y-P.y));return l[0]?[l[0].x,l[0].y-10]:null}},
  hfCarry(0,'TD'),
  {id:'conduit',done:()=>G.conduit>0,need:hfAb('shock'),kinds:hfKindAb('shock'),pos:()=>[72,4420]},
  sub?{id:'sub',done:()=>Math.hypot(sub.x-1745,sub.y-4556)>40,need:h=>!!(h&&canCarry(h,sub)),kinds:k=>canCarry({kind:k},sub),pos:()=>[sub.x,sub.y]}:null,
  hfCarry(2,'D1'),
  bol?{id:'boulder',done:()=>bol.dead||Math.hypot(bol.x-HF.bol0x,bol.y-HF.bol0y)>30,need:h=>!!(h&&canCarry(h,bol)),kinds:k=>canCarry({kind:k},bol),pos:()=>[bol.x,bol.y]}:null,
  hfCarry(1,'D3'),
  {id:'squeeze',opt:1,clr:2,done:()=>HV.sq,need:h=>!!(h&&h.kind==='minnow'),kinds:k=>k==='minnow',pos:()=>[850,3668]}
  ].filter(Boolean)}

function hfSig(){let n=0;for(const g of G.breaks)if(!g.b.on)n++;for(const g of G.gates)if(g.open>0)n++;for(const p of G.pillars)if(p.lit>0)n++;for(const k in G.doors)if(G.doors[k].open>0)n++;
  for(const s of G.sockets)if(s.filled)n+=2;if(G.conduit>0)n++;for(const o of G.objs)if(o.placed)n++;if(HV.canyon)n++;if(HV.sq)n++;return n+'/'+HF.regs.size}

/* いまの目的を決める（まだ終わっていない最初のもの）。道がつながっているものだけ */
function hfSelect(){const P=host||soul,list=hfObjs();if(HF.bol0x===undefined){const b=G.objs.find(o=>o.kind==='boulder'&&!o.dead);if(b){HF.bol0x=b.x;HF.bol0y=b.y}}
  const flAll={};const flood=clr=>flAll[clr]||(flAll[clr]=hfFlood(P.x,P.y,clr));
  for(const o of list){if(o.done())continue;if(o.opt&&!HF.allowOpt)continue;const clr=o.clr||4;
    let tg=null,kind='obj';
    if(o.need(host)){const p=o.pos();if(p)tg={x:p[0],y:p[1]}}
    else{let best=null,bd=1e9;for(const f of frails){if(!o.kinds(f.kind))continue;const d=Math.hypot(f.x-P.x,f.y-P.y);if(d<bd){bd=d;best=f}}if(best){tg={x:best.x,y:best.y,fr:best};kind='frail'}}
    if(!tg)continue;for(const c of(clr>2?[clr,2]:[clr])){const fl=flood(c),pt=hfPath(fl,tg.x,tg.y);if(pt)return{o,tg,clr:c,kind}}}
  return null}

function hfEnd(){HF.on=false;if(HF.fish)HF.fish.hintLead=false;HF.sel=null;HF.gx=undefined}
function hfUpdate(dt){const P=host||soul;if(!P)return;
  HF.regs.add(regionAt(P.x,P.y));if(P.x>1880&&P.y>3400&&P.y<3580)HV.canyon=true;if(Math.hypot(P.x-850,P.y-3668)<70)HV.sq=true;
  HF.fT+=dt;if(HF.fT>1){HF.fT=0;const sg=hfSig();if(sg!==HF.sig){HF.sig=sg;HF.idle=0;HF.force=false;if(HF.on)hfEnd()}}
  if(state==='play'&&P.y>3000)HF.idle+=dt;
  if(!HF.on){if(HF.force||HF.idle>=300){HF.force=false;HF.allowOpt=HF.idle>=300;const s=ESC.f.length?hfSelect():null;/* 導魚を1匹も連れていないときは出さない */if(s){HF.on=true;HF.sel=s;HF.selT=t;HF.selT0=t;HF.on0=t;HF.gx=undefined;HF.fish=ESC.f[0];HF.fish.hintLead=true;HF.a=0;HF.fld=null;HF.fT2=-99;HF.idle=300}else HF.idle=240}return}
  if(state!=='play'&&state!=='doorcam')return;
  const F=HF.fish;if(!ESC.f.includes(F)){hfEnd();HF.idle=0;return}HF.a=Math.min(1,HF.a+dt*.8);
  /* 乗り移りの役目をはたしたら、ふつうの導魚にもどる。ずっと同じ目的で長引いたときも */
  if(HF.sel&&HF.sel.kind==='frail'&&HF.sel.o.need(host)||t-HF.on0>180){hfEnd();HF.idle=0;return}
  /* 目的を定期的に見直す（乗り移ったら、次の目的地へ切りかわる） */
  if(t-HF.selT>2.5){HF.selT=t;const s=hfSelect();if(!s){hfEnd();HF.idle=0;return}HF.sel=s}
  const s=HF.sel;if(!s)return;let tx=s.tg.x,ty=s.tg.y;if(s.tg.fr){tx=s.tg.fr.x;ty=s.tg.fr.y}
  if(t-HF.fT2>1.2||!HF.fld){HF.fT2=t;HF.fld=hfFlood(P.x,P.y,s.clr,tx,ty)}
  const pts=hfPath(HF.fld,tx,ty);let gx=tx,gy=ty,near=false;
  if(pts&&pts.length>1){/* 道すじに沿って、プレーヤーの50px先の点（なめらかに補間） */let rem=50,k=0;gx=pts[pts.length-1][0];gy=pts[pts.length-1][1];
    for(;k<pts.length-1;k++){const dx=pts[k+1][0]-pts[k][0],dy=pts[k+1][1]-pts[k][1],l=Math.hypot(dx,dy);if(rem<=l){gx=pts[k][0]+dx*rem/l;gy=pts[k][1]+dy*rem/l;break}rem-=l}
    near=(pts.length-1)*HC_CS<=54}else near=Math.hypot(P.x-tx,P.y-ty)<54;
  if(near){/* 目的の物をつつく：なめらかに近づいて、はなれる */const dx=tx-F.x,dy=ty-F.y,l=Math.hypot(dx,dy)||1,pk=.5-.5*Math.cos(t*5.2);gx=tx-dx/l*(11-9*pk);gy=ty-dy/l*(11-9*pk);if(Math.sin(t*5.2-1.57)>.97&&t-(HF.pk||0)>.25){HF.pk=t;HF.rip.push({x:tx,y:ty,t:0});tone(1319,.3,.04,'sine',1568)}}
  /* 目標点をゆっくり追わせてから、速度もなめらかに変える（カクカクしない） */
  if(HF.gx===undefined||HF.gt!==HF.selT0){HF.gx=F.x;HF.gy=F.y;HF.gt=HF.selT0}
  const ks=1-Math.pow(.02,dt);HF.gx+=(gx-HF.gx)*ks*(near?1.4:.9);HF.gy+=(gy-HF.gy)*ks*(near?1.4:.9);
  const ddx=HF.gx-F.x,ddy=HF.gy-F.y,dd=Math.hypot(ddx,ddy),sMax=near?3.4:2.8,want=Math.min(sMax,dd*.09),wx=dd>.01?ddx/dd*want:0,wy=dd>.01?ddy/dd*want:0,kv=1-Math.pow(.004,dt);
  F.vx+=(wx-F.vx)*kv;F.vy+=(wy-F.vy)*kv;
  F.x+=F.vx;F.y+=F.vy;
  for(const r of HF.rip)r.t+=dt;HF.rip=HF.rip.filter(r=>r.t<1)}

function hfDraw(){if(!HF.on||!HF.fish)return;const F=HF.fish;if(!vis(F.x,F.y,60))return;const al=HF.a||0,X=F.x,Y=F.y;
  L(X,Y,26+4*Math.sin(t*5),[255,205,70],.5*al);
  const q=(t%2.2)/2.2;for(let an=0;an<6.283;an+=.12)eP(X+Math.cos(an)*q*30,Y+Math.sin(an)*q*30,[255,220,100],.5*(1-q)*al);
  for(const r of HF.rip){const rad=r.t*26;for(let an=0;an<6.283;an+=.14)eP(r.x+Math.cos(an)*rad,r.y+Math.sin(an)*rad,[255,225,120],.8*(1-r.t))}}

{const _u=update;update=function(dt){_u(dt);try{hfUpdate(dt)}catch(e){if(!HF.err){HF.err=1;console.warn('[hint] '+e.message)}}}}
{const _e=escDraw;escDraw=function(){_e();try{hfDraw()}catch(e){}}}
