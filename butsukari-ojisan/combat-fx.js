/* Broadcast-style visual cues layered on the existing 3D arena; no gameplay reads or writes. */
globalThis.SLCombatFx=(()=>{
 'use strict'
 const maxSlots=10, tau=2*Math.PI, art=globalThis.SLAbilityArt
 const slots=Array.from({length:maxSlots},()=>({active:false,id:'',kind:'',side:0,t:0,x:0,z:0,dx:0,dz:1,d:0,span:0,phase:'',family:'',color:'',seed:0,priority:0}))
 const palettes={step:'#88d7ff',drive:'#f1c487',brace:'#a4c9e3',focus:'#9fe2d0',heat:'#f4ac8f',clock:'#d6c9ef',social:'#d4dce9'}
 const passive=Object.freeze([
  '', 'heat','step','clock','drive','drive','drive','drive','heat','brace','brace','brace','brace','step','step',
  'step','step','step','step','step','step','focus','focus','clock','heat','heat','focus','social','clock','focus','brace'
 ])
 const castTop=Object.freeze({
  U07:{family:'step',color:'#fae2b8',dur:.76},U08:{family:'drive',color:'#f0bc85',dur:.74},
  U09:{family:'brace',color:'#bfdcee',dur:.68},U10:{family:'heat',color:'#f3ad93',dur:.92},
  U11:{family:'step',color:'#b4e5ff',dur:.70},U12:{family:'drive',color:'#eac586',dur:.84},
  U13:{family:'step',color:'#b3d6ff',dur:.70},U14:{family:'brace',color:'#9bdded',dur:.79},
  U15:{family:'focus',color:'#f7d387',dur:.86}
 })
 const glyphCache=new Map()
 const nextPassive=[-10,-10], nextChime=[-10,-10], nextImpact=[-10,-10]
 const shards=[[.47,.08,.75],[.83,.4,.44],[.19,.84,.8],[-.56,.63,.44],[-.77,.13,.67],[-.57,-.54,.41],[.04,-.88,.64],[.7,-.66,.38],[.98,-.08,.55],[-.94,-.38,.47],[.32,.51,.38],[-.25,-.6,.52]]
 let active=0
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,x)=>a+(b-a)*x,E=x=>1-(1-clamp(x,0,1))**3,B=x=>clamp(x,0,1)
 function clear(){for(const s of slots)s.active=false;active=0;nextPassive.fill(-10);nextChime.fill(-10);nextImpact.fill(-10)}
 function drop(s){if(s.active){s.active=false;active--}}
 function choose(t,priority){
  let lowest=null
  for(const s of slots){
   if(s.active&&t-s.t>s.d+.025)drop(s)
   if(!s.active)return s
   if(!lowest||s.priority<lowest.priority||s.priority===lowest.priority&&s.t<lowest.t)lowest=s
  }
  return lowest?.priority<=priority?lowest:null
 }
 function soundCue(s,silent){
  if(silent||typeof sound!=='function')return
  const i=s.side
  if(s.phase==='cast'){
   if(s.t<nextChime[i])return
   nextChime[i]=s.t+.30
   sound(s.family==='heat'||s.family==='drive'?'ultCueBright':'ultCueClear',i?.58:.79)
  }else if(s.phase==='finish'){
   if(s.t<nextImpact[i])return
   nextImpact[i]=s.t+.14
   sound(s.id==='U14'?'ultCueBrace':'ultCueImpact',i?.59:.80)
  }else if(s.kind==='passive'){
   if(s.t<nextPassive[i]||s.id==='P20'||s.id==='P27')return
   nextPassive[i]=s.t+1.14
   sound(s.family==='focus'?'abilityRecharge':'abilityPassive',i?.18:.28)
  }else if(s.id==='U07'||s.id==='U11'){
   sound('abilitySlip',i?.32:.46)
  }
 }
 function cue(o){
  if(!o||o.legacy||!Number.isFinite(o.t)||!Number.isFinite(o.x)||!Number.isFinite(o.z))return false
  const isUltra=o.kind==='ultra',isPassive=o.kind==='passive', side=o.side==='enemy'?1:0,i=Number(String(o.id).slice(1))
  if((!isUltra&&!isPassive)||!art?.path(o.id)||o.id[0]!== (isUltra?'U':'P'))return false
  const spec=castTop[o.id], phase=isPassive?'trigger':o.phase
  if(isUltra&&(!spec||!['cast','trigger','finish'].includes(phase))||isPassive&&(!passive[i]||o.phase!=='trigger'))return false
  // Ignore duplicate callbacks from the same fixed-step contact in a single rendered frame.
  for(const s of slots)if(s.active&&s.id===o.id&&s.side===side&&s.phase===phase&&o.t-s.t<.055&&o.t>=s.t)return false
  if(phase==='finish'){
   for(const s of slots)if(s.active&&s.id===o.id&&s.side===side&&s.phase==='trigger')s.d=Math.min(s.d,Math.max(.10,o.t-s.t+.092))
  }
  const p=isPassive?0:phase==='finish'?3:phase==='trigger'?2:1, at=choose(o.t,p)
  if(!at)return false
  const dirx=Number.isFinite(o.dx)?o.dx:0,dirz=Number.isFinite(o.dz)?o.dz:1,norm=Math.hypot(dirx,dirz)||1
  const span=Number.isFinite(o.span)?clamp(o.span,.12,1.36):.46
  const family=isPassive?passive[i]:spec.family
  at.id=o.id;at.kind=o.kind;at.side=side;at.t=o.t;at.x=o.x;at.z=o.z
  at.dx=dirx/norm;at.dz=dirz/norm;at.span=span
  at.phase=phase;at.family=family;at.priority=p
  at.color=isPassive?palettes[family]:(/^#[a-f0-9]{6}$/i.test(o.color||'')?o.color:spec.color)
  at.d=isPassive?(o.id==='P27'?clamp(span,.37,.70):.46):phase==='cast'?spec.dur:phase==='finish'?.58:clamp(span+.20,.52,.96)
  at.seed=(i*29+side*17)%shards.length
  if(!at.active){at.active=true;active++}
  soundCue(at,Boolean(o.silent))
  return true
 }
 function begin(c,col,w){c.beginPath();c.strokeStyle=col;c.lineWidth=w}
 function path(c,col,w,...p){begin(c,col,w);c.moveTo(p[0],p[1]);for(let n=2;n<p.length;n+=2)c.lineTo(p[n],p[n+1]);c.stroke()}
 function ring(c,col,w,r,start=-Math.PI,end=Math.PI,sy=1){begin(c,col,w);c.ellipse(0,0,r,r*sy,0,start,end);c.stroke()}
 function badge(c,x,y,r,col,alpha,body='#112430',w=1.08){
  c.globalAlpha=alpha;c.beginPath()
  c.moveTo(x-r,y-r*.59);c.lineTo(x-r*.64,y-r);c.lineTo(x+r*.62,y-r);c.lineTo(x+r,y-r*.62)
  c.lineTo(x+r,y+r*.58);c.lineTo(x+r*.62,y+r);c.lineTo(x-r*.66,y+r);c.lineTo(x-r,y+r*.65);c.closePath()
  c.fillStyle=body;c.fill();c.strokeStyle=col;c.lineWidth=w;c.stroke()
 }
 function glyph(c,id,x,y,l,col,a){
  if(!Number.isFinite(l)||l<=0)return
  // v100: ult and passive badges use the shared solid icons (same as the menus).
  const uni=/^U/.test(id)?'ult':/^P/.test(id)?'passive':null,raw=uni&&globalThis.OjiIcons?.raw(uni)
  let p=glyphCache.get(uni||id)
  if(!p&&typeof Path2D==='function'){
   try{p=new Path2D(raw?raw[1]:art.path(id));glyphCache.set(uni||id,p)}catch{}
  }
  c.save();c.globalAlpha=a;c.translate(x,y)
  if(p&&raw){const z=+raw[0].split(' ')[2];c.scale(l*1.1/z,l*1.1/z);c.translate(-z/2,-z/2);c.fillStyle=col;c.fill(p,'evenodd')}
  else if(p){c.scale(l/24,l/24);c.translate(-12,-12);c.strokeStyle=col;c.lineWidth=1.66;c.stroke(p)}
  else path(c,col,1.3,-l*.24,0,0,-l*.22,l*.24,0,0,l*.22,-l*.24,0)
  c.restore()
 }
 function angleAt(pos,s,h=0){
  const [x,y]=pos(s.x,s.z,h),[dx,dy]=pos(s.x+s.dx*.68,s.z+s.dz*.68,h)
  return Math.atan2(dy-y,dx-x)
 }
 function floorLine(c,pos,s,l0,l1,v=0,h=0,col=s.color,w=1){
  const x=s.x-s.dz*v,z=s.z+s.dx*v,a=pos(x+s.dx*l0,z+s.dz*l0,h),b=pos(x+s.dx*l1,z+s.dz*l1,h)
  path(c,col,w,a[0],a[1],b[0],b[1])
 }
 function arrow(c,pos,s,len,beta,col,w){
  const a=pos(s.x+s.dx*len,s.z+s.dz*len,.04)
  const b=pos(s.x+s.dx*(len-beta)+s.dz*beta*.58,s.z+s.dz*(len-beta)-s.dx*beta*.58,.04)
  const d=pos(s.x+s.dx*(len-beta)-s.dz*beta*.58,s.z+s.dz*(len-beta)+s.dx*beta*.58,.04)
  path(c,col,w,b[0],b[1],a[0],a[1],d[0],d[1])
 }
 function groundOne(c,pos,s,p,still){
  if(s.kind!=='ultra'||s.phase!=='trigger'||(s.id!=='U13'&&s.id!=='U15'))return
  c.save()
  const a=still?.68:Math.min(.94,.42+Math.min(1,p/.15)*.52)*(1-B((p-.71)/.29))
  c.globalAlpha=a*.66
  if(s.id==='U13'){
   // The ABI supplies the already committed direction. This graphics never steers it.
   floorLine(c,pos,s,.57,3.08,0,.034,'#0a1c2b',5.5)
   floorLine(c,pos,s,.57,3.08,0,.034,s.color,2.25)
   arrow(c,pos,s,3.08,.43,'#0a1c2b',5.25)
   arrow(c,pos,s,3.08,.43,'#e8f4ff',2.1)
   if(!still){
    c.globalAlpha*=.56
    for(let i=0;i<3;i++)arrow(c,pos,s,.96+i*.53+.12*E(p),.17,s.color,1.2)
   }
  }else{
   // Draw both edges in arena units so the band reads as a distance, not a radius.
   const q=(l,w)=>pos(s.x+s.dx*l-s.dz*w,s.z+s.dz*l+s.dx*w,.028)
   const a=q(2.4,-.34),b=q(3.0,-.34),d=q(3.0,.34),f=q(2.4,.34)
   c.globalAlpha*=.52;c.fillStyle=s.color;c.beginPath();c.moveTo(...a);c.lineTo(...b);c.lineTo(...d);c.lineTo(...f);c.closePath();c.fill()
   c.globalAlpha=still?.74:.92
   path(c,'#101d28',4,...a,...b,...d,...f,...a)
   path(c,s.color,1.7,...a,...b,...d,...f,...a)
   for(const f of [2.4,2.6,2.8,3.0]){
    const q1=q(f,-.22),q2=q(f,.22);path(c,'#fbf1cc',1.1,...q1,...q2)
   }
   c.globalAlpha*=.5
   floorLine(c,pos,s,.9,2.4,0,.037,s.color,1.2)
  }
  c.restore()
 }
 function drawGround(c,pos,{t,ko=false,still=false}={}){
  if(!active||ko||!Number.isFinite(t))return
  for(const s of slots)if(s.active&&t>=s.t&&t-s.t<s.d)groundOne(c,pos,s,(t-s.t)/s.d,still)
 }
 function cardPaper(c,x,y,w,h,spin,col,a,stamped=false){
  c.save();c.translate(x,y);c.rotate(spin);c.globalAlpha=a
  c.beginPath();c.moveTo(-w*.5,-h*.5);c.lineTo(w*.20,-h*.5);c.lineTo(w*.50,-h*.24);c.lineTo(w*.50,h*.5)
  c.lineTo(-w*.50,h*.5);c.closePath();c.fillStyle='#263447';c.fill();c.strokeStyle=col;c.lineWidth=1.5;c.stroke()
  path(c,col,1,w*.20,-h*.50,w*.20,-h*.25,w*.50,-h*.25)
  for(let j=0;j<2;j++)path(c,col,1,-w*.28,h*(.02+j*.20),w*(.17-j*.026),h*(.02+j*.20))
  if(stamped){
   c.translate(w*.12,h*.24);c.rotate(-.18)
   c.strokeStyle='#f69b85';c.lineWidth=1.1;c.strokeRect(-w*.22,-h*.11,w*.44,h*.22)
  }
  c.restore()
 }
 function headEcho(c,x,y,u,f,a,young=false,facing=1){
  c.save();c.translate(x,y);c.scale(u*facing,u);c.globalAlpha=a
  begin(c,f,1.42)
  if(young){
   c.moveTo(-8,9);c.lineTo(-6,4);c.quadraticCurveTo(-10,0,-9,-6);c.lineTo(-7,-6);c.lineTo(-8,-10)
   c.quadraticCurveTo(-3,-16,4,-12);c.lineTo(7,-9);c.lineTo(8,-3);c.lineTo(12,0);c.lineTo(9,1);c.lineTo(7,5);c.lineTo(3,6);c.lineTo(2,10);c.lineTo(9,13);c.lineTo(11,17)
   c.moveTo(4,-4);c.lineTo(6,-4)
  }else{
   c.moveTo(-14,12);c.quadraticCurveTo(-12,5,-6,4);c.lineTo(-5,1);c.quadraticCurveTo(-10,-1,-9,-7);c.quadraticCurveTo(-8,-14,-1,-14);c.quadraticCurveTo(6,-14,8,-8);c.lineTo(10,-3)
   c.lineTo(7,0);c.lineTo(7,3);c.lineTo(14,7);c.lineTo(16,12)
  }
  c.stroke();c.restore()
 }
 function trace(c,x,y,e,p,still,r,col){
  const steps=still?4:shards.length, travel=still?.40:E(p),alpha=1-B(p)
  c.save();c.translate(x,y)
  c.globalAlpha=(still?.37:.65)*alpha;begin(c,col,still?1.22:1.08)
  for(let i=0;i<steps;i++){
   const v=shards[(i+e.seed)%shards.length],dx=v[0],dy=v[1],w=(.26+.65*travel)*r
   c.moveTo(dx*w,dy*w*.72)
   c.lineTo(dx*(w+v[2]*(12-7*travel)),dy*(w+v[2]*(12-7*travel))*.72)
  }
  c.stroke()
  if(!still){
   c.globalAlpha=.40*alpha;c.fillStyle='#fff0d3';c.beginPath()
   for(let i=0;i<5;i++){const v=shards[(i*2+e.seed)%shards.length],u=r*(.25+travel*.86),q=v[0]*u,h=v[1]*u*.67
    c.moveTo(q,h-2);c.lineTo(q+1.65,h);c.lineTo(q,h+2);c.lineTo(q-1.65,h);c.closePath()
   }
   c.fill()
  }
  c.restore()
 }
 function rail(c,e,x,y,l,p,m,col){
  c.save();c.translate(x,y)
  const k=E(p),a=(1-B(p))*m
  c.globalAlpha=.54*a
  if(e.family==='step'){
   path(c,col,1.2,-l*.95,5,-l*.60,-3,-l*.28,-3)
   path(c,col,1.2,l*.48,4,l*.76,-5,l*.95,-5)
  }else if(e.family==='brace'){
   path(c,col,1.5,-l*.69,-5,-l*.94,.8,-l*.77,8,-l*.46,8)
   path(c,col,1.5,l*.69,-5,l*.94,.8,l*.77,8,l*.46,8)
  }else if(e.family==='focus'||e.family==='clock'){
   c.translate(0,-4*k);for(const d of [-1,1])path(c,col,1.26,d*l*.68,8,d*l*.67,-3,d*l*.45,-7)
  }else{
   path(c,col,1.45,-l*.84+3,-1,-l*.67,6,-l*.54,3)
   path(c,col,1.45,l*.84-3,-1,l*.67,6,l*.54,3)
  }
  c.restore()
 }
 function burst(c,s,x,y,p,still,sc,theta){
  c.save();c.translate(x,y);c.rotate(theta)
  const col=s.color,k=E(p),a=1-B(p),fan=s.id!=='U14',r=sc*(.42+k*.74)
  c.globalAlpha=a*(still?.48:.74);ring(c,col,still?1.45:2.1,r,-Math.PI*.84,Math.PI*.84,.50)
  c.globalAlpha=a*.56;ring(c,'#f6f2e9',1.08,r*.67,-Math.PI*.72,Math.PI*.70,.53)
  if(fan){
   c.globalAlpha=a*(still?.47:.82)
   path(c,'#fff0d7',2.0,-9,0,-2,-3,5,1,10,-1)
   c.globalAlpha=a*.52
   path(c,col,1.4,-r*.68,-5,-r*.48,-12,-r*.70,-20)
   if(!still)path(c,col,1.5,r*.40,7,r*.60,11,r*.78,14)
  }else{
   c.globalAlpha=a*.70
   for(const q of [-1,1])path(c,col,1.45,q*5,-r*.54,q*14,-r*.26,q*13,r*.33,q*5,r*.54)
  }
  c.restore()
  trace(c,x,y,s,p,still,sc*.85,s.color)
 }
 function special(c,pos,s,x,y,groundX,groundY,p,still,sc,theta){
  const side=s.side===0?1:-1,d=s.phase,fade=(1-B((p-.49)/.51)),k=still?.4:E(p),col=s.color, xs=Math.cos(theta),ys=Math.sin(theta),f=(Math.abs(xs)<.25?side:Math.sign(xs))
  if(s.id==='U07'&&d==='trigger'){
   const o=xs*.22*sc
   badge(c,x-o,y-sc*.14-k*12,11,col,.80*fade)
   glyph(c,'U07',x-o,y-sc*.14-k*12,15,col,.98*fade)
   c.globalAlpha=.60*fade
   path(c,col,1.8,groundX+xs*sc*.05,groundY+2,groundX-xs*(sc*.34+k*3),groundY-ys*sc*.54)
   c.globalAlpha=1
  }else if(s.id==='U08'&&d==='trigger'){
   c.globalAlpha=.71*fade
   const l=still?12:15+4*k
   path(c,col,2.1,x-f*l*.55,y+3,x,y+9,x+f*l*.55,y+3)
   path(c,col,1.1,x-f*l*.39,y+11,x,y+14,x+f*l*.44,y+11)
   c.globalAlpha=1
  }else if(s.id==='U09'&&d==='finish'){
   cardPaper(c,x-f*(17+12*k),y-16-k*8,16,20,-.22*f,col,.90*fade,true)
   if(!still)cardPaper(c,x+f*(24+6*k),y-12-k*8,12,16,.24*f,col,.48*fade,true)
  }else if(s.id==='U10'&&(d==='trigger'||d==='finish')){
   const n=still?1:d==='finish'?3:2
   for(let i=0;i<n;i++){
    const j=i-(n-1)*.5
    cardPaper(c,x+j*(22+16*k),y-(13+(1-Math.abs(j)*.24)*15*k),16+Math.max(0,1-Math.abs(j))*7,25,-j*.38+k*.18,col,(d==='finish'?.87:.62)*fade, d==='finish')
   }
  }else if(s.id==='U11'&&d==='trigger'){
   const n=still?1:3
   for(let j=0;j<n;j++){
    const where=clamp(.19+j*.20-k*.44,.02,.8)*sc,lit=fade*(.43-j*.087)
    headEcho(c,x-xs*where,y-ys*where-sc*.19,still?.83:1.20-j*.11,col,lit,false,f)
   }
   c.globalAlpha=.51*fade
   path(c,col,1.5,groundX,groundY,groundX-xs*sc*.51,groundY-ys*sc*.51,groundX-xs*sc*.48+ys*7,groundY-ys*sc*.48-xs*7)
   c.globalAlpha=1
  }else if(s.id==='U12'&&(d==='trigger'||d==='cast')){
   headEcho(c,x-f*(sc*.45+k*6),y-sc*.43-k*4,1.28,col,.57*fade,true,f)
   c.globalAlpha=.48*fade
   path(c,'#fff1c9',1.5,x+f*12,y-sc*.21,x+f*17,y-sc*.31,x+f*30,y-sc*.33)
   c.globalAlpha=1
  }else if(s.id==='U14'&&(d==='trigger'||d==='cast')){
   c.save();c.translate(x+f*17,y+4);c.rotate(theta)
   c.globalAlpha=.60*fade
   path(c,col,1.65,sc*.46,-18-k*6,sc*.13,-18-k*6,0,-7,-12,-7)
   path(c,col,1.55,sc*.57,-5,sc*.27,-5,5,6,-13,6)
   if(!still)path(c,col,1.24,sc*.49,10,sc*.20,10,1,19,-9,19)
   c.restore()
  }
 }
 function draw(c,pos,{t,ko=false,still=false,w=420,h=900}={}){
  if(!active||!Number.isFinite(t))return
  for(const s of slots){
   if(!s.active)continue
   const d=t-s.t
   if(d>s.d){drop(s);continue}
   if(d<0||ko&&s.phase!=='finish')continue
   const p=B(d/s.d),power=still?.73:1,xy=1-B((p-.35)/.65),size=26
   const [x,y]=pos(s.x,s.z,1.24),[fx,fy]=pos(s.x,s.z,.045),[wx,wy]=pos(s.x+1,s.z,.045)
   const scale=clamp(Math.hypot(fx-wx,fy-wy)*.49,25,57)
   const a=angleAt(pos,s,1.24),dir=s.side?1:-1
   if(!Number.isFinite(x+y+fx+fy)||x<-92||y<-105||x>w+92||y>h+85)continue
   c.save();c.lineCap='round';c.lineJoin='round'
   if(s.kind==='passive'){
    const dim=still?0:E(p)*5,offset=dir*(25+size*.07),bx=clamp(x+offset,18,w-18),by=clamp(y-size*.80-dim,46,h-72)
    badge(c,bx,by,11.3,s.color,.77*xy,'#102635',1.05)
    glyph(c,s.id,bx,by,14.7,s.color,xy*.95)
    rail(c,s,bx,by+17,19,p,.54*power,s.color)
   }else if(s.phase==='finish'){
    burst(c,s,x,y,p,still,scale,a)
    special(c,pos,s,x,y,fx,fy,p,still,scale,a)
   }else{
    if(s.phase==='cast'){
     const u=still?0:E(p),bx=clamp(x+dir*(29+scale*.17),18,w-18),by=clamp(y-29-u*5,50,h-72)
     badge(c,bx,by,14.8+Math.min(2.2,scale*.039),s.color,.90*xy)
     glyph(c,s.id,bx,by,22,s.color,xy)
     c.globalAlpha=.57*xy*power
     path(c,'#ecf3ee',1.45,bx+dir*11,by-17,bx+dir*16,by-17,bx+dir*20,by-13)
     c.globalAlpha=1
     rail(c,s,x,y+9,scale,p,power,s.color)
     if(!still&&p<.64)trace(c,bx,by,s,p/.64,false,23,s.color)
    }else{
     rail(c,s,x,y+3,scale,p,power,s.color)
     if(!still&&s.id!=='U07'&&s.id!=='U11')trace(c,x,y,s,p,false,29,s.color)
    }
    special(c,pos,s,x,y,fx,fy,p,still,scale,a)
   }
   c.restore()
  }
 }
 return Object.freeze({cue,draw,drawGround,clear,maxSlots,active:()=>active})
})()

