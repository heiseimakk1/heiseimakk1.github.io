/* SL pack print + foil + player-card cinematography. Logical stage width: 420. */
const SLprint=(()=>{
 let cover=null,plate=null
 if(typeof Image!=='undefined'){cover=new Image();cover.src='sl-pack.webp'}
 const sat=x=>Math.max(0,Math.min(1,x))
 const step=(a,b,x)=>{const u=sat((x-a)/(b-a));return u*u*(3-2*u)}
 const fade=(col,a)=>col+Math.round(255*sat(a)).toString(16).padStart(2,'0')
 function gradient(l,points){points.forEach((q,i)=>l.addColorStop(i/(points.length-1),q));return l}
 const linear=(x,y,u,v,...s)=>gradient(c.createLinearGradient(x,y,u,v),s)
 function lit(x,y,r,col,alpha,sy=1){
  if(alpha<.001||r<1)return
  c.save();c.translate(x,y);c.scale(1,sy)
  const q=c.createRadialGradient(0,0,0,0,0,r)
  q.addColorStop(0,fade(col,alpha));q.addColorStop(.39,fade(col,alpha*.51));q.addColorStop(1,fade(col,0))
  rect(-r,-r,2*r,2*r,q);c.restore()
 }
 function type(text,x,y,size,col,align='center',limit=360,weight=800,latin=false){
  c.save();c.textAlign=align;c.textBaseline='middle'
  c.font=weight+' '+size+'px '+(latin?'Arial,Helvetica,sans-serif':'"Hiragino Kaku Gothic ProN","Noto Sans CJK JP","Yu Gothic",sans-serif')
  c.fillStyle=col;c.fillText(text,x,y,limit);c.restore()
 }
 function star(x,y,s,co,spin=.1){
  c.save();c.translate(x,y);c.rotate(spin)
  poly(co,0,0,-s,1.03*s*.16,-s*.14,s*.77,0,s*.16,s*.14,0,s,-s*.15,s*.15,-s*.77,0,-s*.16,-s*.14)
  c.restore()
 }
 function sheen(x,y,w,h,at,strength){
  if(at<0||at>1||strength<.01)return
  const a=x-w*.89+w*2.41*at,b=w*.43
  const v=linear(a,y,a+b,y+h*.12,'#c6f4ff00','#c3f6ff0d','#fbffff55','#fcf9ff14','#d9fbff10','#ffffff00')
  c.save();c.globalAlpha*=strength
  rect(x,y,w,h,v)
  c.restore()
 }
 function rail(x,y,w,h,cut=11){
  c.beginPath();c.moveTo(x+cut,y);c.lineTo(x+w,y);c.lineTo(x+w,y+h-cut);c.lineTo(x+w-cut,y+h);c.lineTo(x,y+h);c.lineTo(x,y+cut);c.closePath()
 }
 function badge(x,y,tier,unit){
  c.save();c.translate(x,y);c.scale(unit,unit);c.lineWidth=1.7;c.strokeStyle='#08131f'
  if(tier===0)oval(0,0,4.6,4.6,'#08131f')
  if(tier===1){
   c.beginPath();c.moveTo(0,-6);c.lineTo(5,-4);c.lineTo(5,.4);c.quadraticCurveTo(5,3.3,0,6.3);c.quadraticCurveTo(-5,3.3,-5,.4);c.lineTo(-5,-4);c.closePath();c.stroke()
   line('#08131f',1.15,-2,0,-.5,1.5,2.4,-1.5)
  }
  if(tier===2)poly('#08131f',0,0,-6,5,0,0,6,-5,0)
  if(tier===3)star(0,0,7,'#08131f',0)
  if(tier===4){
   const p=[];for(let j=0;j<16;j++){let a=j*Math.PI/8,r=j%2===0?7:4.6;p.push(r*Math.cos(a),r*Math.sin(a))}
   poly('#08131f',0,...p)
  }
  c.restore()
 }
 function zone(){
  const {lo,hi}=boardViewport.read(H)
  return {lo,hi,mid:(hi+lo)*.5,room:Math.max(30,hi-lo)}
 }
 function measure(z){
  const {lo,mid,room}=zone()
  const start=Math.min(278,(room-50)/1.536)
  const w=Math.max(22,start+(343-start)*z),h=w*1.536
  const y=(mid-start*.768)*(1-z)+(lo+room*.353-h*.089)*z
  return {w,h,y,x:210-w/2,rip:y+h*.089,lo,mid,room}
 }
 const split=.089,prism=['#957fff','#80c6ff','#7effe3','#fff3c6','#ffb08d','#ff96d8']
 function polygon(p,ink,stroke=null,width=1){
  c.beginPath();c.moveTo(p[0][0],p[0][1]);for(let j=1;j<p.length;j++)c.lineTo(p[j][0],p[j][1]);c.closePath()
  if(ink){c.fillStyle=ink;c.fill()}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
 }
 function edge(p,col,w=1){
  if(p.length<2)return
  c.beginPath();c.moveTo(p[0][0],p[0][1]);for(let j=1;j<p.length;j++)c.lineTo(p[j][0],p[j][1])
  c.strokeStyle=col;c.lineWidth=w;c.stroke()
 }
 const P=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
 function camera(m,slideX,slideY,yaw,pitch,roll){
  const {w,h,y}=m,K=920,cx=210+slideX,cy=y+h/2+slideY
  const cp=Math.cos(pitch),sp=Math.sin(pitch),ca=Math.cos(yaw),sa=Math.sin(yaw),cr=Math.cos(roll),sr=Math.sin(roll)
  return (u,v,z=1)=>{
   const soft=.973+.027*Math.sin(v*Math.PI)
   const thickness=w*(.047+.034*Math.sin(Math.PI*v))*z
   const X=u*w*.5*soft,Y=(v-.5)*h*1.015
   const yp=Y*cp+thickness*sp,zp=-Y*sp+thickness*cp
   const xp=X*ca+zp*sa,depth=-X*sa+zp*ca,lens=K/(K-depth)
   return [cx+(xp*cr-yp*sr)*lens,cy+(xp*sr+yp*cr)*lens,depth]
  }
 }
 function texture(a,b,d,n,t,dt){
  const Q=(p,cx,cy)=>[p[0]+1.16*(p[0]-cx)/Math.max(1,Math.hypot(p[0]-cx,p[1]-cy)),p[1]+1.16*(p[1]-cy)/Math.max(1,Math.hypot(p[0]-cx,p[1]-cy))]
  const paint=(tri,ax,ay,bx,by,x,y)=>{
   const mx=tri.reduce((s,p)=>s+p[0],0)/3,my=tri.reduce((s,p)=>s+p[1],0)/3
   c.save();polygon(tri.map(p=>Q(p,mx,my)));c.clip()
   c.transform(ax,ay,bx,by,x,y)
   const y0=Math.max(0,t-.0016),y1=Math.min(1,t+dt+.0016)
   // Each triangle samples beyond the visible side edge; the common
   // projected silhouette trims it back. No alternating navy subpixels.
   const v=(y0-t)/dt,h=(y1-y0)/dt,src=y0*cover.height,sh=(y1-y0)*cover.height
   const bleed=.02,strip=Math.max(1,Math.round(cover.width*.012))
   c.drawImage(cover,0,src,cover.width,sh,0,v,1,h)
   c.drawImage(cover,0,src,strip,sh,-bleed,v,bleed+.003,h)
   c.drawImage(cover,cover.width-strip,src,strip,sh,.997,v,bleed+.003,h)
   c.restore()
  }
  paint([a,b,d],b[0]-a[0],b[1]-a[1],d[0]-a[0],d[1]-a[1],a[0],a[1])
  paint([d,b,n],n[0]-d[0],n[1]-d[1],n[0]-b[0],n[1]-b[1],d[0]-n[0]+b[0],d[1]-n[1]+b[1])
 }
 function rows(a,b){
  return [a,...[.034,split,.149,.295,.455,.645,.795,.942,.981].filter(p=>p>a+.001&&p<b-.001),b]
 }
 function face(m,p,a,b,shine,shade){
  const slice=rows(a,b)
  const lf=slice.map(v=>p(-1,v)),rf=slice.map(v=>p(1,v))
  const ready=cover&&cover.width>0&&cover.height>0&&cover.complete!==false
  const hue=a<split?linear(0,lf[0][1],0,lf.at(-1)[1]+1,'#697e95','#90a5bb','#15304d'):'#203c5b'
  c.save();polygon([...lf,...rf.slice().reverse()],hue);c.clip()
  if(ready){
   for(let j=0;j<slice.length-1;j++)texture(lf[j],rf[j],lf[j+1],rf[j+1],slice[j],slice[j+1]-slice[j])
  }else{
   rect(0,m.y-140,420,m.h+300,linear(20,m.y,400,m.y+m.h,'#88abd2','#1e437c','#0a1834'))
   type('ぶつかりおじさん',210,m.y+m.h*.76,m.w*.101,'#ffffff','center',m.w*.96)
  }
  const {x,y,w,h}=m
  rect(x-60,y-h*.5,w+120,h*1.9,linear(x-15,y,x+w+11,y,
   fade('#030814',.11+Math.max(0,shade)*.17),'#00183200','#000b2721',fade('#02081a',.19+Math.max(0,-shade)*.16)))
  const glow=x-w*.98+(w*2.3)*shine
  rect(x-64,y-.55*h,w+128,h*2.4,linear(glow,y,glow+w*.54,y+h*.16,
   '#f3fbff00','#edfafd0a','#f7eeff38','#ffffff51','#c8e8ff0d','#eff9ff00'))
  c.restore()
  edge(lf,'#c0e7fd9b',1.04);edge(rf,'#92b5da7d',.94)
 }
 function spine(m,p,sign,from,to,bright){
  const s=rows(from,to),w=m.w
  const a=s.map(v=>p(sign,v,1)),b=s.map(v=>p(sign,v,-1))
  const q=p(sign,(from+to)/2),r=p(sign,(from+to)/2,-1)
  if(a[0][0]===b[0][0]&&a[0][1]===b[0][1])return
  polygon([...a,...b.slice().reverse()],linear(q[0],q[1],r[0],r[1],
   bright?'#b3d4eb':'#355879',bright?'#538db0':'#1d416b','#07132e','#4b728f'),'#213858',.55)
  edge(s.map(v=>p(sign,v,.18)),bright?'#d7f7ffc7':'#78a4c29e',.94)
  for(let v=from+.017;v<to-.01;v+=Math.max(.017,5/w)){
   const d=p(sign,v,1),r=p(sign,v,-.56)
   edge([d,r],v%2>.05?'#03224339':'#a5d9f135',.70)
  }
 }
 function seal(m,p,v,a=1){
  const q=[p(-1,v,-1),p(1,v,-1),p(1,v,1),p(-1,v,1)]
  const u=P(q[0],q[1],.5),w=P(q[3],q[2],.5)
  polygon(q,linear(u[0],u[1],w[0],w[1],fade('#d1eff8',a),fade('#35567b',a),fade('#9ec9da',a),fade('#365079',a),fade('#e9faff',a)))
  for(let j=0;j<42;j++){
   const t=j/41,u=P(q[0],q[1],t),v=P(q[3],q[2],t)
   edge([u,v],fade(j%3?'#162948':'#ffffff',a*(j%3?.25:.38)),.66)
  }
  edge([q[0],q[1]],fade('#bde7ff',.83*a),1.08);edge([q[3],q[2]],fade('#edf9ff',a),1.1)
 }
 function studioLights(lo,mid,span,a,col='#68bcff'){
  lit(210,mid,267,col,.21*a,Math.min(1.39,span/340))
  for(const side of [-1,1]){
   const x=210+side*221,v=210+side*78
   poly(fade(col,.051*a),0,x,lo,x-side*19,lo,v-side*158,mid+span*.5,v,mid+span*.5)
   line(fade(col,.25*a),.7,x,lo,v-side*64,mid+span*.5)
  }
 }
 function seam(p,time,prog,dir,calm,light=1){
  const a=p(-.98,split,1.027),b=p(.98,split,1.027)
  const u=prog>0?(dir===1?prog:1-prog):calm?.5:.5-.47*Math.cos(time*2.5)
  const x=P(a,b,u),m=P(a,b,Math.max(0,u-.32)),n=P(a,b,Math.min(1,u+.19))
  edge([a,b],fade('#123650',.50*light),4.3)
  edge([a,b],fade('#9cdcf5',.62*light),1.3)
  if(prog>0)edge([dir>0?a:b,x],fade('#f7feff',.89*light),2)
  if(calm)return
  const k=linear(m[0],m[1],n[0],n[1],fade('#a1e7ff',.05*light),fade('#89ddff',.37*light),fade('#fbffff',.98*light),fade('#80ddff',.07*light))
  edge([a,b],k,4.2)
  lit(x[0],x[1],14, '#d5fbff',.52*light,.51)
 }
 function whole(m,p,shine,shade){
  spine(m,p,-1,0,1,shade>-.01);spine(m,p,1,0,1,shade<-.01)
  seal(m,p,0,.93);seal(m,p,1,.78)
  face(m,p,0,1,shine,shade)
 }
 function pouch(angle,lift,z,progress,dir,time,calm,starter=false){
  const m=measure(z),{w,h,y,lo,mid,room}=m
  const yaw=calm?.24-.055*z:.32-.17*z+angle*.78*(1-z)+.129*Math.sin(time*1.25)*(1-z)
  const tilt=calm?.113+.143*z:.116+.145*z+lift*.69*(1-z)+.067*Math.cos(time*1.24)*(1-z)
  const roll=.014+.048*angle*(1-z),bob=calm?0:2.8*Math.sin(time*1.9)*(1-z)
  const p=camera(m,0,bob,yaw,tilt,roll)
  studioLights(lo,mid,room,1)
  oval(212,y+h+16,w*.45,6,'#02091196')
  lit(210,y+h+11,w*.66,'#53b5e1',.22,.088)
  c.save();c.beginPath();c.rect(0,lo-3,420,room+9);c.clip()
  c.save();c.shadowColor='#051022d6';c.shadowBlur=22;c.shadowOffsetY=11
  const outer=rows(0,1)
  polygon([...outer.map(y=>p(-1,y)),...outer.slice().reverse().map(y=>p(1,y))],'#243c58')
  c.restore()
  whole(m,p,calm?.59:(time*.27+.37*angle-.31*lift+40)%1,yaw)
  if(starter||z>.62){
   const u=step(.62,1,z)
   c.save();c.globalAlpha*=starter?1:u
   const y=P(p(-1,split),p(1,split),.5)[1]
   c.save();c.globalAlpha*=starter?u:1
   rect(0,y+7,420,room,linear(0,y+8,0,lo+room*.92,'#05172400','#0517244a','#051724cf'))
   c.restore()
   seam(p,time,progress,dir,calm)
   c.restore()
  }
  c.restore()
 }
 function openingRear(m,p,energy,prismatic){
  const back=[p(-1,split,-1),p(1,split,-1)]
  const front=[p(-1,split,1),p(1,split,1)]
  const bt=P(back[0],back[1],.5),ft=P(front[0],front[1],.5)
  const seamMetal=linear(bt[0],bt[1]-10,ft[0],ft[1]+2,'#3d6492','#789bba','#112643','#071323')
  polygon([p(-1,1,-1),p(-1,split,-1),p(1,split,-1),p(1,1,-1)],'#0b1d39')
  spine(m,p,-1,split,1,true);spine(m,p,1,split,1,false)
  polygon([back[0],back[1],front[1],front[0]],seamMetal)
  c.save();polygon([back[0],back[1],front[1],front[0]]);c.clip()
  const color=prismatic?'#d9e8ff':'#eff6fb'
  const L=linear(bt[0],bt[1]-2,bt[0],ft[1]+6,'#030e28',fade(color,.56*energy),fade('#ffffff',.94*energy),fade(prismatic?'#6eadfb':'#f5f8fa',.67*energy),'#061323')
  rect(0,bt[1]-34,420,96,L)
  for(let j=0;j<8;j++){
   const a=.22+j*.046,u=P(back[0],back[1],a),v=P(front[0],front[1],a+.034)
   edge([u,v],fade(prismatic?prism[j%6]:'#f5f8fa',energy*(.08+.03*(j%4))),2.3)
  }
  c.restore()
  edge(back,'#91bed7',1.35)
  edge([P(back[0],front[0],.2),P(back[1],front[1],.2)],fade('#ecf8ff',.52+.44*energy),.94)
  return [P(back[0],front[0],.38),P(back[1],front[1],.38)]
 }
 function spill(m,lip,energy,peak,time){
  const prismatic=peak>=2
  if(energy<.003)return
  const mid=P(lip[0],lip[1],.5)
  c.save()
  // The rays are seen through the top aperture. This layer goes behind the
  // cards and behind the front wrap, so it cannot paint over the printed face.
  const beam=m.room*(prismatic?.38+.078*Math.min(peak,3):.374)
  c.globalCompositeOperation='screen'
  for(let j=0;j<8;j++){
   const f=.046+j*.122,g=f+.082+(j%3)*.013,x=P(lip[0],lip[1],f),z=P(lip[0],lip[1],g)
   const u=(j-3.5)*30+Math.sin(time*2.1+j)*6,spread=31+11*(j%3)
   const hue=prismatic?prism[j%prism.length]:'#f3f6fa',top=x[1]-beam*(.59+(j%4)*.081)
   const amp=energy*(.119+.041*(j%3))*(.87+.13*Math.sin(j*1.91+time*10))
   const topA=[x[0]+u-spread,top-16],topB=[z[0]+u+spread,top]
   // Feather each shaft across its own width, rather than projecting
   // hard-edged polygons or putting white on the packet front.
   for(let layer=0;layer<4;layer++){
    const k=layer*.12,a=P(x,z,k),b=P(x,z,1-k),p=P(topA,topB,k),q=P(topA,topB,1-k)
    polygon([a,b,q,p],linear(a[0],a[1],p[0],p[1],
     fade('#fcffff',amp*.83),fade(hue,amp*(.64+layer*.12)),fade(hue,amp*.13),fade(hue,0)))
   }
  }
  lit(mid[0],mid[1]-8,m.w*.60,prismatic?'#e2d7ff':'#f7fafc',energy*.33,.27)
  lit(mid[0],mid[1]-6,m.w*.45,'#ffffff',energy*.71,.080)
  for(let j=0;j<19;j++){
   const at=sat((time-.072-j*.011)/.77)
   if(at===0||at===1)continue
   const x=mid[0]+m.w*((j*.137)%1-.5)*(.39+at*.67),dy=(m.room*.10+(j*11)%101)*at
   const r=(2+(j*7)%5)*Math.sin(Math.PI*at)
   star(x,mid[1]-dy,r,fade(j%3===0&&prismatic?prism[j%6]:'#f6f9fc',energy*.58),at+j)
  }
  c.restore()
 }
 // v84: cards leave the pack one at a time, a little apart, and each keeps
 // rising off the top. CUE0 = first card, CUES = spread of the rest, FLY =
 // how long one card takes (all as a share of the opening).
 const CUE0=.12,CUES=.50,FLY=.17
 function cascadeCount(time,count,span=1.2){
  if(count<=0)return 0
  const u=clamp(time/Math.max(.01,span),0,1)
  if(u<CUE0)return 0
  return count===1?1:Math.min(count,1+Math.floor((u-CUE0)*(count-1)/CUES+1e-6))
 }
 function stackCard(x,y,w,h,rank,top){
  const key=boardRanks[rank]?.key||'#9fc4d5',l=x-w*.5,t=y-h*.5
  rail(l+1.4,t+2,w,h,6);c.fillStyle='#65849a';c.fill()
  rail(l,t,w,h,6);c.fillStyle=top?'#eaf6f9':'#b6cbd6';c.fill();c.strokeStyle=key;c.lineWidth=.9;c.stroke()
  if(top){
   rect(l+w*.080,t+h*.074,w*.84,h*.852,'#e4f1f5')
   rect(l+w*.11,t+h*.82,w*.78,h*.038,key)
   polygon([[x,y-h*.19],[x+w*.135,y],[x,y+h*.19],[x-w*.135,y]],'#b8d5e2',key,1.15)
  }
 }
 function burst(time,ranks,dir,calm,span=1.2){
  const m=measure(1),{lo,mid,room}=m,count=ranks.length,u=clamp(time/Math.max(.01,span),0,1)
  const peak=Math.max(...ranks),prismatic=peak>=2
  studioLights(lo,mid,room,1)
  c.save();c.beginPath();c.rect(0,lo-6,420,room+12);c.clip()
  const tear=step(0,.13,u),open=step(.08,.28,u),fall=step(.37,.91,u)
  const p=camera(m,0,calm?0:room*fall*.97,.145-.065*open,.26+.21*open,.014)
  if(calm){
   if(u<.20){whole(m,p,.54,.12);seam(p,time,tear,dir,true)}
   else{
    const w=Math.min(183,room*.53),h=w*1.43,n=Math.min(count,5)
    for(let i=0;i<n;i++)stackCard(210+(i-(n-1)*.5)*1.9,mid-(i-(n-1)*.5)*1.1,w,h,ranks[Math.floor(i*count/n)],i===n-1)
   }
   c.restore();return
  }
  if(open<=0){whole(m,p,.49,.12);seam(p,time,tear,dir,false)}
  else{
   const strength=(prismatic?.46:.37)*(1-step(.40,.59,u)),lip=openingRear(m,p,strength,prismatic)
   const mouth=P(lip[0],lip[1],.505)
   const baseW=Math.min(236,room*.62),baseH=baseW*1.396
   const drawn=cascadeCount(time,count,span),layers=[]
   const startY=Math.min(lo+room+.30*baseH,mouth[1]+.16*baseH),endY=lo-baseH*.62
   for(let i=0;i<drawn;i++){
    const f=count===1?0:i/(count-1),t=(u-(CUE0+CUES*f))/FLY
    if(t<0||t>=1)continue
    // Straight up and away, picking up speed; the next card follows a beat later.
    const y=startY+(endY-startY)*(.7*t+.3*t*t)
    if(y+baseH*.5<lo-7)continue
    const side=i%2?-1:1,grow=.86+.14*step(0,.38,t)
    const x=210+side*(5+3*((i*7)%3))*(1-.5*t)
    const tilt=side*(.042-.026*t)
    layers.push([x,y,baseW*grow,baseH*grow,ranks[i],tilt])
   }
   // Newest card in front, so every new card is seen as it comes out.
   for(const [x,y,w,h,r,tilt] of layers){
    c.save();c.translate(x,y);c.rotate(tilt);stackCard(0,0,w,h,r,true);c.restore()
   }
   // Hold the card opaque until it goes past the paper opening, then switch.
   // A single light veil, not a full-field strobe.
   const veil=.22*step(.82,.952,u)*(1-step(.952,1,u))
   if(veil>.001)rect(0,lo-6,420,room+12,fade('#fff8e5',veil))
   if(fall<.995){
    const a=p(-1,split,1),b=p(1,split,1)
    face(m,p,split,1,.42,.10);edge([a,b],'#374e65',1.18)
   }
   if(u<.5){
    // Keep the printed crimp visible as one continuous layer through the
    // split. Until it moves away it masks the dark cavity behind the card.
    const t=step(.08,.5,u),slide=m.w*.125*t*dir,up=m.room*.67*t
    const lid=(x,v,z=1)=>{const q=p(x,v,z);return [q[0]+slide,q[1]-up+2.4*x*t,q[2]]}
    if(lid(0,split)[1]>lo-20){
     seal(m,lid,0,.93);face(m,lid,0,split,.49,.12)
     const a=lid(-1,split),b=lid(1,split)
     edge([a,b],'#9fb7ce',1.12)
    }
   }
  }
  c.restore()
 }
 function rapidCard(o,item,at,stamp,quiet){
  const {mid,room}=zone(),r=o.rank,key=boardRanks[r]?.key||'#a4bacd'
  const w=Math.min(210,room*.545),h=w*201/124,x=210-w*.5,y=mid-h*.5
  const faceUp=at>=item.impact-.00001,delta=Math.max(0,at-item.impact)
  const lead=Math.max(.023,item.impact-item.start)
  const scale=quiet?1:.042+.958*(faceUp?step(0,r>=2?.083:.029,delta):Math.cos(sat((at-item.start)/lead)*Math.PI*.5))
  const beat=r<2||!faceUp?0:quiet?.66:1-.74*step(.11,[0,0,.22,.29,.42][r],delta)
  if(r>=2&&faceUp){
   lit(210,mid,w*.96,key,.31*beat,1.43)
   for(let j=0;j<r-1;j++){
    const ring=.13+j*.067+(quiet?0:step(0,.39,delta)*.09)
    const hue=r===4?prism[(j*2+1)%6]:j? '#fff3d5':key
    c.save();c.strokeStyle=fade(hue,beat*(.42-.055*j));c.lineWidth=1.5-j*.22
    c.beginPath();c.ellipse(210,mid,w*(.63+ring),h*(.54+ring*.46),j*.12-.1,0,Math.PI*2);c.stroke();c.restore()
   }
   for(let j=0;j<4+(r-2)*4;j++){
    const a=(j+.25)*2.39996,spread=(quiet?.144:Math.min(delta,.40))
    const xx=210+Math.cos(a)*w*(.65+spread*.4),yy=mid+Math.sin(a)*h*(.47+spread*.11)
    const chroma=r===4?prism[j%6]:j%2?'#fff8e7':key
    star(xx,yy,3.15+(j%3)*1.7,fade(chroma,.78*beat),a*.13)
   }
  }
  c.save();c.translate(210,mid);c.scale(scale,1);c.translate(-210,-mid)
  if(faceUp&&stamp){
   rail(x-1,y-1,w+2,h+2,8)
   c.fillStyle=key;c.fill()
   c.drawImage(stamp,x,y,w,h)
   if(r>=2&&!quiet){
    c.save();rail(x,y,w,h,7);c.clip();sheen(x,y,w,h,sat(delta/(.28+.04*r)),.72*beat);c.restore()
   }
  }else{
   stackCard(210,mid,w,h,r,true)
  }
  c.restore()
 }
 // v84: the card figure was rebuilt in 3D on every frame even when nothing on
 // it moved. Reuse the last picture while every input is the same; the only
 // free motion (a sub-pixel breath) still refreshes ten times a second.
 let memoO=null,memoKey='',memoAt=-1e9
 const q=v=>typeof v==='number'?Math.round(v*1000):v
 function figure(o,k,ground,turn,pose,load,x,lean,inShadow,bake=false,poster=0,dealing=null){
  if(!plate)plate=document.createElement('canvas')
  if(plate.width!==840||plate.height!==H*2){plate.width=840;plate.height=H*2;memoO=null}
  const key=[H,k,ground,turn,pose,load,x,lean,inShadow?1:0,bake?1:0,poster,
   dealing?[dealing.pose,dealing.charge,dealing.press,dealing.poster,dealing.preload,dealing.impact,dealing.z].map(q).join(','):'-'].map(q).join('|')
  const now=typeof performance!=='undefined'?performance.now():Date.now()
  if(memoO===o&&memoKey===key&&now-memoAt<100)return plate
  memoO=o;memoKey=key;memoAt=now
  const main=c,g=plate.getContext('2d')
  g.setTransform(2,0,0,2,0,0);g.clearRect(0,0,W,H)
  const shot=dealing?{yaw:0,elevation:0,cardGrip:SLPostures.grip(dealing.pose),
   perform:m=>{SLDeal.wind(o,m,dealing);if(poster>0){SLCardArt.pose(o,m,poster);SLDeal.linkedSwing(o,m,dealing)}}}:
   poster>0?{yaw:0,elevation:0,cardGrip:SLPostures.grip(SLCardArt.poseKey(o)),
   perform:m=>SLCardArt.pose(o,m,poster)}:null
  try{
   c=g;ringScene.studio([[o,x,turn,pose,load,0,1,0,'',lean]],k,ground,shot)
  }finally{c=main}
  if(bake)SLCardArt.capture(o,plate,x,ground,k)
  if(inShadow){
   g.save();g.globalCompositeOperation='source-in'
   if(dealing){
    const a=g.createLinearGradient(0,ground-k*2.2,W*.76,ground-k*.36)
    a.addColorStop(0,'#153a58');a.addColorStop(.4,'#07182c');a.addColorStop(1,'#020b1b')
    g.fillStyle=a
   }else g.fillStyle='#031123'
   g.fillRect(0,0,W,H);g.restore()
  }
  return plate
 }
 function crystal(x,y,s,color,a,r){
  if(s<.13||a<.002)return
  c.save();c.translate(x,y);c.rotate(r)
  const X=s*.64,Y=s
  poly(fade(color,a*.92),0,0,-Y,X,-Y*.16,X*.56,Y*.56,0,Y,-X,Y*.38,-X,-Y*.17)
  poly(fade('#ffffff',a),0,0,-Y,X,-Y*.16,0,Y,-X*.22,Y*.14)
  poly(fade('#f0fbff',a*.43),0,-X,-Y*.17,-X*.13,-Y*.057,0,Y,-X,Y*.38)
  c.restore()
 }
 // v87: one soft back-light, two wing glows, broad light shafts (SSR+), and a
 // few twinkles. No thin bursting lines. Everything starts on the beat.
 function backFlash(x,y,w,h,t,rank,key,wait){
  if(rank<2)return
  const row=rank-2,a=t>=0?(1-step(.03,.62,t)):0
  const anticip=wait&&t<0?step(-.30,0,t):0
  if(!a&&!anticip)return
  const cx=x+w*.5,cy=y+h*.42
  c.save();c.globalCompositeOperation='screen'
  // The silhouette's back-light swells into the beat.
  if(anticip>0)lit(cx,cy,w*(.62+.1*row),key,anticip*anticip*.34,1.25)
  if(a>0){
   const p=1-(1-sat(t/.5))**3,ur=rank===4
   lit(cx,cy,w*(.80+row*.12+p*.18),key,a*(.40+.06*row),1.18)
   for(const s of [-1,1])lit(cx+s*w*(.50+p*.13),cy-h*.04,w*(.30+row*.05),ur?prism[s>0?0:4]:key,a*.52,1.6)
   if(rank>=3){
    const n=ur?8:6,len=h*(.74+.24*p),half=.07,rot=.21+t*.32
    for(let i=0;i<n;i++){
     const ang=rot+i*Math.PI*2/n,col=ur?prism[i%6]:key
     const q=c.createRadialGradient(cx,cy,w*.16,cx,cy,len)
     q.addColorStop(0,fade(col,a*.34));q.addColorStop(.55,fade(col,a*.12));q.addColorStop(1,fade(col,0))
     c.beginPath();c.moveTo(cx,cy);c.arc(cx,cy,len,ang-half,ang+half);c.closePath();c.fillStyle=q;c.fill()
    }
   }
   const m=rank+1
   for(const s of [-1,1])for(let j=0;j<m;j++){
    const life=sat((t-j*.045)/.55)
    if(life<=0||life>=1)continue
    const tw=Math.sin(Math.PI*life)*(.72+.28*Math.sin(t*23+j*2.1))
    const px=cx+s*w*(.56+(j%3)*.07+life*.05),py=y+h*((j*.29+(s>0?.17:.41))%.86+.07)-life*h*.03
    star(px,py,(4.2+(j*5)%5)*tw,fade(j%2?key:'#fffdf4',tw*.92),.0)
   }
  }
  c.restore()
 }
 // v87: bloom + lens glint + one soft shockwave (+ one fine ring from SR) +
 // a little rising foil dust. Replaces the many radial line streaks.
 function medalFlash(x,y,w,h,t,rank,key){
  const dur=.64+rank*.06
  if(t<0||t>=dur)return
  const cx=x+w*.615,cy=y+h*.353,ur=rank===4
  const p=1-step(.004,.11+rank*.015,t)
  c.save();c.globalCompositeOperation='screen'
  lit(cx,cy,w*(.20+rank*.07),key,p*(.30+.10*rank),.72)
  lit(cx,cy,w*(.08+rank*.025),'#ffffff',p*.9,.62)
  if(t<.34&&rank>=1){
   const g=1-step(0,.34,t),L=w*(.30+rank*.10)*(.55+.45*step(0,.07,t))
   c.fillStyle=linear(cx-L,cy,cx+L,cy,fade(key,0),fade(ur?prism[1]:key,g*.55),fade('#ffffff',g*.95),fade(ur?prism[5]:key,g*.55),fade(key,0))
   c.beginPath();c.ellipse(cx,cy,L,1.4+rank*.55,0,0,Math.PI*2);c.fill()
  }
  if(t<.34)star(cx,cy,w*(.05+.016*rank)*(1-step(0,.34,t)),fade('#ffffff',1-step(0,.34,t)),0)
  if(rank>=1){
   const d=sat(t/(.42+rank*.04)),e=1-(1-d)**3,R=w*(.07+.60*e),th=w*(.016+.009*rank)*(1-d*.5)
   const al=(1-d)**1.7*(.46+.1*rank)
   if(al>.004){
    c.save();c.translate(cx,cy);c.scale(1,.8)
    const q=c.createRadialGradient(0,0,Math.max(0,R-th),0,0,R+th)
    if(ur){q.addColorStop(0,fade(prism[0],0));q.addColorStop(.3,fade(prism[1],al));q.addColorStop(.5,fade(prism[3],al));q.addColorStop(.7,fade(prism[5],al));q.addColorStop(1,fade(prism[4],0))}
    else{q.addColorStop(0,fade(key,0));q.addColorStop(.5,fade(key,al));q.addColorStop(.62,fade('#ffffff',al*.6));q.addColorStop(1,fade(key,0))}
    c.fillStyle=q;c.beginPath();c.arc(0,0,R+th,0,Math.PI*2);c.fill()
    if(rank>=2){
     const d2=sat((t-.05)/(.38+rank*.04)),R2=w*(.05+.70*(1-(1-d2)**3))
     if(d2>0&&d2<1){c.strokeStyle=fade('#fffaf0',(1-d2)*.75);c.lineWidth=(1-d2)*1.6+.3;c.beginPath();c.arc(0,0,R2,0,Math.PI*2);c.stroke()}
    }
    c.restore()
   }
  }
  const n=[3,6,9,12,15][rank]
  for(let j=0;j<n;j++){
   const s=t-(j%3)*.03
   if(s<0)continue
   const a=sat(s/(.50+.05*rank)),tw=Math.sin(Math.PI*a)*(.7+.3*Math.sin(s*21+j*1.7)),ang=j*2.399+.23
   const out=1-(1-a)**3,radial=w*(.10+out*(.36+rank*.05))*(.62+(j*11%19)*.03)
   const px=cx+Math.cos(ang)*radial,py=cy+Math.sin(ang)*radial*.86-a*h*.07
   if(py<y+h*.345&&Math.abs(px-210)<w*.172)continue
   const color=ur?prism[(j*7)%6]:j%3===0?'#fffaf0':key
   if(rank>=3&&j%4===0)crystal(px,py,(6+j%4)*(1-a)*(.9+rank*.15),color,tw,ang+s*2.5)
   else{
    const sz=(4.4+(j*13%6))*tw*(.85+rank*.15)
    if(rank>=2&&j%3===1)lit(px,py,sz*1.8,color,tw*.45)
    star(px,py,sz,fade(color,tw),s*1.4+ang)
   }
  }
  c.restore()
 }
 // v87: the card edge catches the light on the beat (one stroke).
 function rimFlash(x,y,w,h,t,rank,key,size){
  if(rank<1||t<0||t>.34)return
  const g=(1-step(0,.34,t))*(.35+.14*rank)
  c.save();c.globalCompositeOperation='screen';rail(x,y,w,h,10*size)
  // SR and up: a short light wash over the whole card on the beat.
  if(rank>=2&&t<.12){c.fillStyle=fade('#fff6e8',(1-step(0,.12,t))*(.10+.05*rank));c.fill()}
  c.strokeStyle=fade(rank===4?'#fff3e6':key,g);c.lineWidth=(1.4+rank*.55)*size*2;c.stroke();c.restore()
 }
 function cardRect(){
  const {mid,room}=zone(),{C}=SLCardArt
  const s=Math.min(1,Math.max(.08,(room-15)/C.h)),w=C.w*s,h=C.h*s
  return {x:210-w*.5,y:mid-h*.5,w,h}
 }
 function player(o,entry,at,total,drag,calm,still=false,turn=0,foil=0,held=null){
  const {lo,mid,room}=zone()
  const r=o.rank,rank=boardRanks[r],delta=Math.abs(at-entry.impact)<.00001?0:at-entry.impact,shown=still||delta>=0
  const quiet=calm||still,col=shown?rank.key:'#93acf0'
  const size=Math.min(1,Math.max(.08,(room-15)/468))
  const {C}=SLCardArt,w=C.w*size,h=C.h*size,x=210-w*.5,y=mid-h*.5
  const cue=quiet?null:SLDeal.timing(entry,at,r,SLCardArt.poseKey(o))
  const fly=quiet?1:step(0,.113,at-entry.start),load=cue?.preload??0
  const strike=cue?.impact??0
  const kick=quiet||!shown||r<2?0:(1-step(.009,.21,delta))*[0,0,4.35,6.05,7.20][r]
  const angle=still?foil:calm?-.46:clamp(drag/108+(shown?.78*step(.003,.41,delta)-.55:0),-1,1)
  // Zoom the real stage model around the chest before the hit; snap back to
  // full body on the accent. Keep the paper title/score outside the close-up.
  const z=cue?.z??0,floor=y+(C.floor+(C.floor-147)*z)*size
  const focus=x+(C.frontX+strike*15.5-load*7.5)*size
  const k=131*size*(cue?.lens??1),turnBody=still?turn+.18:quiet?.19:.21+load*.11+strike*.03
  const poster=cue?.poster??1
  const art=figure(o,k,floor,turnBody,.99*strike,.93*load,focus,-.062*strike,!shown,true,shown||cue?poster:0,cue)
  studioLights(lo,mid,room,1,col)
  lit(210,mid,w*.88,col,shown?.26:.17+(cue?.press??0)*.095,1.4)
  if(!quiet)backFlash(x,y,w,h,delta,r,shown?col:'#9fc8ff',!shown)
  c.save();c.translate((1-fly)*77+drag+Math.cos(delta*74)*kick,(1-fly)*10+Math.sin(delta*96)*kick*.62)
  if(!quiet){
   c.translate(210,mid);c.rotate((1-fly)*.066+drag*.00084+kick*Math.sin(delta*68)*.0014);c.scale((.945+.055*fly)*cue.frame,(.945+.055*fly)*cue.frame);c.translate(-210,-mid)
  }
  if(still&&held?.canvas){
   // A dedicated, transparent, device-independent card plane. Native
   // perspective transforms this one finished print (art, type, frame), while
   // the main stage, hit target, and surrounding controls do not move.
   c.restore()
   const g=held.canvas.getContext('2d')
   if(g){
    const artX=held.canvas.width/w,artY=held.canvas.height/h
    g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,held.canvas.width,held.canvas.height)
    const main=c
    try{
     c=g;c.setTransform(artX,0,0,artY,-x*artX,-y*artY)
     printCard(x,y,w,h,size,art,o,r,entry.i,total,shown,angle,at,calm,held.sweep)
    }finally{c=main}
   }
   return
  }
  // Physical outer edge and paper relief, separated from the interactive shine.
  c.save();c.translate(2.6*size,4.5*size);rail(x,y,w,h,10*size)
  c.shadowColor='#00050da4';c.shadowBlur=14*size;c.shadowOffsetY=7*size;c.fillStyle='#071424';c.fill();c.restore()
  printCard(x,y,w,h,size,art,o,r,entry.i,total,shown,angle,at,calm)
  if(!quiet&&shown)medalFlash(x+size*(C.frontX-157)*.49,y,w,h,delta,r,col)
  if(!quiet&&shown)rimFlash(x,y,w,h,delta,r,col,size)
  c.restore()
 }
 function printCard(x,y,w,h,size,art,o,r,i,total,shown,angle,at,calm,sweep=0){
  c.save();rail(x,y,w,h,10*size);c.clip()
  c.save();c.translate(x,y);c.scale(size,size)
  SLCardArt.back(c,o,r,angle,at,shown,calm,sweep);c.restore()
  c.drawImage(art,0,0,W,H)
  c.save();c.translate(x,y);c.scale(size,size)
  SLCardArt.face(c,o,r,i,total,shown,angle);c.restore()
  c.restore()
 }
 function photo(o,goal){
  const bottom=Math.min(H-15,H*.5+139)
  const portrait=figure(o,131,bottom,.20,0,0,210,0,false,true,1)
  SLCardArt.thumbnail(o,goal,portrait,[2*(210-151),2*(bottom-332),604,692])
 }

 function release(){if(plate)plate.width=plate.height=1;plate=null;memoO=null;SLCardArt.release()}
 return {measure,pouch,burst,cascadeCount,rapidCard,player,photo,release,cardRect}
})()

