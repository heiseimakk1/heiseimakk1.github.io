 
globalThis.OjiAbilityStateFx=(()=>{
 let marked=new WeakMap(),casts=new WeakMap(),flames=[],trails=new WeakMap();
 const tau=Math.PI*2, pi=Math.PI, c01=x=>Math.max(0,Math.min(1,x));
 const rgb=(s,a)=>'rgba('+s+','+c01(a)+')', wave=(n)=>n-Math.floor(n), palettes={
  red:['255,57,39','255,146,53','255,226,155'],
  blue:['54,109,255','128,192,255','231,249,255'],
  green:['54,255,133','143,255,174','232,255,195'],
  violet:['138,49,249','210,110,255','245,212,255'],
  down:['240,153,145','240,153,145','242,175,159']
 };
 function clear(){marked=new WeakMap();casts=new WeakMap();flames=[];trails=new WeakMap()}
 function cast(a,t){if(a)casts.set(a,t)}
 function mark(a,kind,t,life){if(a)marked.set(a,{kind,t,life})}
 function kind(a,t){
  if(!a||a.down||a.pitFall)return null;
  if(a.ultKind===1&&a.ultLeft>0)return {kind:'counter',t:a.ultFx,life:1.45};
  if(a.ultKind===2&&a.ultLeft>0)return {kind:'blue',t:a.ultFx,life:5.3};
  if(a.ultKind===4&&a.ultLeft>0)return {kind:'blue',t:a.ultFx,life:10};
  if(a.ultKind===5&&a.ultiNext)return {kind:'red',t:a.ultArmedAt,life:1e6};
  if(a.ultKind===11&&a.ultLeft>5)return {kind:'violet',t:a.ultFx,life:10};
  if(a.ultKind===11&&a.ultLeft>0)return {kind:'downPurple',t:a.ultFx+10,life:5};
  const m=marked.get(a);return m&&t-m.t<m.life?m:null;
 }
 
 function fire(a,t){
  const last=flames.find(x=>x.a===a);
  if(last?.t===t)return;
  flames=flames.filter(x=>x.a!==a&&t-x.t<.44);
  flames.push({a,t,x:a.x,z:a.z});
 }
 function drawFire(c,pos,t,still){
  if(!flames.length)return;
  for(let j=flames.length-1;j>=0;j--)if(t-flames[j].t>=.44)flames.splice(j,1);
  for(const f of flames){
   const dt=Math.max(0,t-f.t),u=c01(dt/.44),ease=1-(1-u)**3, fade=c01((dt+.018)*20)*(1-u)**1.28;
   const [x,y]=pos(f.x,f.z,.025),[,body]=pos(f.x,f.z,1.75),h=Math.max(16,y-body);
   const r=h*(.14+.63*ease),flat=r*.27,glow='255,91,26',gold='255,189,55',hot='255,239,156';
   c.save();c.globalCompositeOperation='screen';
   for(let m=0;m<(still?1:2);m++){
    c.beginPath();const sc=1-m*.16;
    for(let j=0;j<=32;j++){const p=j/32*tau,rr=1+.067*Math.sin(p*9-u*11);
     const ax=x+Math.cos(p)*r*sc*rr,ay=y+Math.sin(p)*flat*sc*rr;
     j?c.lineTo(ax,ay):c.moveTo(ax,ay)}
    if(!still){c.strokeStyle=rgb(glow,fade*(.80-m*.39));c.lineWidth=4.6-m*2.0;c.stroke();}
    c.strokeStyle=rgb(m?gold:hot,fade*(.94-m*.36));c.lineWidth=1.15;c.stroke()
   }
   for(let j=0;j<(still?6:18);j++){
    const p=j/(still?6:18)*tau,ci=Math.cos(p),si=Math.sin(p),jx=x+ci*r,jy=y+si*flat;
    const q=(j*13%19)/19,ht=h*(.062+.21*q)*(1-u*.43),w=h*(.016+.027*q),bend=ci*(w*2.7)+Math.sin(j*2.39)*2.4;
    c.beginPath();c.moveTo(jx-w,jy);c.quadraticCurveTo(jx+w*.40+bend*.19,jy-ht*.63,jx+bend,jy-ht);c.quadraticCurveTo(jx+w*.80+bend*.54,jy-ht*.40,jx+w,jy);
    c.closePath();c.fillStyle=rgb(j%3?glow:gold,fade*(.50+.39*q));c.fill();
    c.beginPath();c.moveTo(jx,jy-1);c.quadraticCurveTo(jx+bend*.18,jy-ht*.44,jx+bend*.74,jy-ht*.78);c.strokeStyle=rgb(j%3?gold:hot,fade*.84);c.lineWidth=still?.75:1.25;c.stroke()
   }
   c.restore();
  }
 }
 function trail(a,t){
  const speed=Math.hypot(a.vx,a.vz);
  if(speed<2.9)return;
  let pts=trails.get(a);
  if(!pts){pts=[];trails.set(a,pts)}
  const last=pts.at(-1);
  if(last&&(t-last.t<.029||Math.hypot(a.x-last.x,a.z-last.z)<.10))return;
  pts.push({x:a.x,z:a.z,t,dx:a.vx/speed,dz:a.vz/speed});if(pts.length>5)pts.shift();
 }
 function drawTrail(c,pos,a,t,still){
  const pts=trails.get(a);if(!pts?.length)return;
  c.save();c.globalCompositeOperation='screen';
  for(const p of pts){const age=t-p.t;if(age<0||age>=.14)continue;
   const alpha=(1-age/.14)**1.2;
   for(const side of still?[0]:[-1,1]){
    const x=p.x-p.dz*.19*side,z=p.z+p.dx*.19*side;
    const [x0,y0]=pos(x-p.dx*.31,z-p.dz*.31,.63),[x1,y1]=pos(x,z,.78);
    c.lineCap='round';c.lineWidth=3.8;c.strokeStyle=rgb('255,143,34',alpha*.53);
    c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke();
    c.lineWidth=1.3;c.strokeStyle=rgb('255,246,169',alpha*.93);c.stroke();
   }
  }
  c.restore();
 }
 function draw(c,pos,a,t,still,layer){
  if(!a||a.down||a.pitFall)return;
  if(layer==='hud'){drawTrail(c,pos,a,t,still);return}
  const m=kind(a,t),at=casts.get(a),imp=t-at;
  if(layer==='ground'&&!(imp>=0&&imp<.46)||layer==='hud')return;
  const [x,y]=pos(a.x,a.z,.025),[,head]=pos(a.x,a.z,1.75),h=Math.max(16,y-head);
  c.save();
  const ring=(rad,s,alpha,w)=>{c.strokeStyle=rgb(s,alpha);c.lineWidth=w;c.beginPath();c.ellipse(x,y,rad,rad*.29,0,0,tau);c.stroke()};
  const stroke=(points,s,al,w)=>{if(points.length<2)return;c.strokeStyle=rgb(s,al);c.lineWidth=w;c.beginPath();for(let i=0;i<points.length;i++)i?c.lineTo(...points[i]):c.moveTo(...points[i]);c.stroke()};
  if(layer==='ground'&&imp>=0&&imp<.46){
   const p=imp/.46,r=h*(.16+.62*(1-(1-p)**3)),a0=(1-p)**1.4;
   c.globalCompositeOperation='screen';ring(r,'245,255,233',a0*.91,still?1.0:2.6);
   if(!still)ring(r*.80,'255,209,142',a0*.71,1.1);
   if(!still&&imp<.13){c.fillStyle=rgb('255,244,200',(1-imp/.13)**2*.81);c.beginPath();c.ellipse(x,y,6+13*p,3+5*p,0,0,tau);c.fill()}
  }
  if(!m||layer==='ground'){c.restore();return}
  const age=t-m.t,life=m.life,fade=c01(age*12+.15)*c01((life-age)*6);
  c.restore()
 }
 return {clear,cast,mark,kind,trail,fire,drawFire,draw};
})();
