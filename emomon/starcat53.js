/* エモモン 星猫種 · Native 96-unit sprite grid. */
(function (global) {
'use strict'
const SPRITE_PX=140, MODEL_PX=96
const {sin,cos,sqrt,PI,abs,max,min,hypot}=Math,TAU=2*PI
const clamp=(v,a=0,b=1)=>min(b,max(a,v))
const lerp=(x,y,f)=>x+(y-x)*f
const smooth=t=>t*t*(3-2*t)
const ramp=(t,lo,hi)=>smooth(clamp((t-lo)/(hi-lo)))
const span=(t,a,b,c,d)=>ramp(t,a,b)*(1-ramp(t,c,d))
const mix=(a,b,t)=>a.map((q,j)=>lerp(q,b[j],t))
const rgb=h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16))
const base=['211c42','fbf8f2','fffdf5','ff97a7','7fdde9','ffcc5c','ffc5bf','8998ac','594062','ef8eb3','afdbe6','ffffff',
            '262445','60547b','94d5ec','fff4d2','ffc3cb','bd688b','fff2e5','f8fbff',
            '4aabdc','70dcea','b6fbff','f2feff','258ac4','d7f6ff','7299fb','6f72cf',
            'ffc248','ffea88','fff6bf','de843e','ffffff','b6b8ff','c2ecff','ffa9c2',
            '7878bc','edc6fa','eee6ff','edb96a','c8ddff','77eff7','484161','fff1e5'].map(rgb)
const palettes=[
 ['fff2d8','fffdf2','ffafb8','f1cc95','dc9471','ffa4aa','ffde68','d77c22'],
 ['201f32','353758','e2a2ef','9382cc','b3a2e5','ff94bb','85ffe6','1998b0'],
 ['fff1ea','fffdf9','ff92a6','e59d70','ffc6b0','ff87a1','ffd161','83588e']
].map(set=>{const p=base.slice();[1,2,3,7,10,6,14,13].forEach((k,i)=>p[k]=rgb(set[i]));return p})
palettes.unshift(null,null,null)
// Flight feather, vane shadow, outside edge, silk stripe, inner down and tail tip.
;[['fffaf0','dfd3ea','be9cc5','fed374','fffdf4','fbdda6'],
  ['e9d9ff','bfa6f7','8a71d6','a6edf4','f7f5ff','c5b1ff'],
  ['fff7f3','ffd8e4','f795bd','ffaec9','ffffff','fff2ed']].forEach((q,k)=>{
 const p=palettes[k+3];p.push(...q.map(rgb))
 if(k===1){p[12]=rgb('181639');p[8]=rgb('27163c')}
})
const ID=[1,0,0,0,1,0,0,0,1]
palettes[4].push(...['50335f','a2548e','ffae82','f78a93'].map(rgb))
// B's display palette. Wing shades are separate from the fur and marking slots.
palettes[4].push(...['170c25','30172f','492344','623057','814571','ce85bf'].map(rgb))
palettes[5].push(...['efa96e','706476','ac8291','ffdfc4'].map(rgb))
function axis(yaw=0,nod=0,roll=0){
  // Columns of an orthonormal basis, world X is nose to tail and Y points down.
  const ca=cos(yaw),sa=sin(yaw),cb=cos(nod),sb=sin(nod),cc=cos(roll),sc=sin(roll)
  return [ca*cb,-sb,sa*cb, ca*sb*cc-sa*sc,cb*cc,sa*sb*cc+ca*sc, -ca*sb*sc-sa*cc,-cb*sc,ca*cc-sa*sb*sc]
}
function place([x,y,w],r){
 return (a,b,c)=>[x+r[0]*a+r[3]*b+r[6]*c,y+r[1]*a+r[4]*b+r[7]*c,w+r[2]*a+r[5]*b+r[8]*c]
}
function surface(cv,N=SPRITE_PX){
 if(cv.width!==N)cv.width=N
 if(cv.height!==N)cv.height=N
 const ctx=cv.getContext('2d'),im=ctx.createImageData(N,N)
 const columns=new Uint16Array(N),z=new Float32Array(N*N),mat=new Uint8Array(N*N),groups=new Uint8Array(N*N)
// Model coordinates stay on the original 96-unit grid. Sample the same surfaces
// at the centres of the requested pixels, including material and motion offsets.
const density33=N/MODEL_PX
const screen33=v=>(v+.5)*density33-.5
const model33=v=>(v+.5)/density33-.5
 const xy=Float64Array.from({length:N},(_,i)=>model33(i))
 let co,s,cp,sp,scale,C,g=0,clip=1e4,back,tint,outline
 const project=(x,y,w)=>{
  const depth=w*co-x*s
  return [48+scale*(co*x+s*w),50+scale*(cp*y+sp*depth),scale*(depth*cp-y*sp)]
 }
 function begin(id,A,mag,pitch,style){
  z.fill(-999);mat.fill(0);groups.fill(0);im.data.fill(0)
  s=sin(A);co=cos(A);cp=cos(pitch);sp=sin(pitch);scale=mag;C=palette53(id,style)
  g=0;clip=1e4
  back=[44,20,81];tint=[255,254,242]
  outline=[40,29,75]
 }
 // v47's rolled-head ray is expressed in a local X/Y/Z basis, also for the ear
 // and paw. The head's eyes and all other painted marks come from this same hit.
 function ball(x,y,w,a,b=a,e=a,m=1,faceInk113=null,R=ID){
  if(min(a,b,e)<.04)return
  const [X,Y,Z]=project(x,y,w)
  a*=scale;b*=scale;e*=scale
  const p0=R[0]*co+R[2]*s,p1=R[3]*co+R[5]*s,p2=R[6]*co+R[8]*s
  const h0=R[2]*co-R[0]*s,h1=R[5]*co-R[3]*s,h2=R[8]*co-R[6]*s
  const q0=cp*R[1]+sp*h0,q1=cp*R[4]+sp*h1,q2=cp*R[7]+sp*h2
  const lx=(cp*h0-sp*R[1])/a,ly=(cp*h1-sp*R[4])/b,lz=(cp*h2-sp*R[7])/e
  const qa=lx*lx+ly*ly+lz*lz
  const U=sqrt((p0*a)**2+(p1*b)**2+(p2*e)**2),V=sqrt((q0*a)**2+(q1*b)**2+(q2*e)**2)
  const ax0=p0/a,bx0=p1/b,cx0=p2/e,ay0=q0/a,by0=q1/b,cy0=q2/e
 const left=Math.max(1,Math.ceil(screen33(X-U))),right=Math.min(N-2,screen33(X+U))
 const top=Math.max(1,Math.ceil(screen33(Y-V))),bottom=Math.min(N-2,screen33(Y+V))
 for(let j=top;j<=bottom;j++)for(let i=left;i<=right;i++){
   const px=xy[i]-X,py=xy[j]-Y
   const u=px*ax0+py*ay0,v=px*bx0+py*by0,l=px*cx0+py*cy0
   const qb=u*lx+v*ly+l*lz,qc=u*u+v*v+l*l-1,D=qb*qb-qa*qc
   if(D<0)continue
   const depth=(Math.sqrt(D)-qb)/qa,f=Z+depth,t=j*N+i
   if(f<=z[t])continue
   const ax=u+lx*depth,ay=v+ly*depth,az=l+lz*depth
   if(((xy[j]-50)*cp-f*sp)>clip)continue
   const dye=faceInk113?faceInk113(ax,ay,az):m
   if(dye<0)continue
   z[t]=f;mat[t]=dye;groups[t]=g
  }
 }
 function tube(m,...pts){
 for(let i=1;i<pts.length;i++){
  const a=pts[i-1],b=pts[i],n=Math.max(1,Math.ceil(Math.hypot(...a.map((v,j)=>v-b[j]))*1.4))
  for(let j=0;j<=n;j++){
   const x=a[0]+(b[0]-a[0])*j/n,y=a[1]+(b[1]-a[1])*j/n,w=a[2]+(b[2]-a[2])*j/n,r=a[3]+(b[3]-a[3])*j/n
   ball(x,y,w,r,r,r,m)
   }
  }
 }
 function tri(a,b,h,m){
  const dA=a[2]*co-a[0]*s,dB=b[2]*co-b[0]*s,dH=h[2]*co-h[0]*s
  const x=48+scale*(co*a[0]+s*a[2]),y=50+scale*(cp*a[1]+sp*dA),D=scale*(dA*cp-a[1]*sp)
  const u=48+scale*(co*b[0]+s*b[2]),v=50+scale*(cp*b[1]+sp*dB),E=scale*(dB*cp-b[1]*sp)
  const l=48+scale*(co*h[0]+s*h[2]),k=50+scale*(cp*h[1]+sp*dH),F=scale*(dH*cp-h[1]*sp)
 let det=(v-k)*(x-l)+(l-u)*(y-k);if(Math.abs(det)<.01)return
 const left33=Math.max(1,Math.ceil(screen33(Math.min(x,u,l)))),right33=Math.min(N-2,screen33(Math.max(x,u,l)))
 if(left33>right33)return
 for(let row33=Math.max(1,Math.ceil(screen33(Math.min(y,v,k))));row33<=Math.min(N-2,screen33(Math.max(y,v,k)));row33++)
 for(let col33=left33;col33<=right33;col33++){
 const i=xy[col33],j=xy[row33]
 let f=((v-k)*(i-l)+(l-u)*(j-k))/det,g=((k-y)*(i-l)+(x-l)*(j-k))/det
 if(f<-.001||g<-.001||f+g>1.001)continue
   const t=row33*N+col33,p=f*D+g*E+(1-f-g)*F
   if(p>z[t]&&((j-50)*cp-p*sp)<=clip){z[t]=p;groups[t]=area()
    // The tiny stars, eyes and blush are ink in the same surface hit as the skin.
    // Interpolate head-local coordinates through the native depth-tested triangles.
    if(typeof m==='function'){
     const c=1-f-g
     mat[t]=m(a[3]*f+b[3]*g+h[3]*c,a[4]*f+b[4]*g+h[4]*c,a[5]*f+b[5]*g+h[5]*c)
    }else mat[t]=m}
  }
 }
 const area=()=>g

 function shade(flash,arena){
  let left=N,top=N,right=0,bottom=0,front=N
  columns.fill(0)
  const pix=im.data
for(let t=N;t<z.length-N;t++){
let f=z[t],l=z[t-1],u=z[t-N],b=z[t+N],rt=z[t+1],m=mat[t],a=1
if(f==-999){if(Math.max(l,u,b,rt)==-999)continue;m=0}
else if(m&&m!=11){
let grad=(l,r)=>Math.abs(l-f)>4?Math.abs(r-f)>4?0:r-f:Math.abs(r-f)>4?f-l:(r-l)*.5
let dx=grad(l,rt)*density33,dy=grad(u,b)*density33,light=(dx*.49+dy*.71+.49)/Math.hypot(dx,dy,1)
a=light>.93?1.5:light>.73?1.18:light>.28?1:light>-.13?.74:.5
if(Math.max(l,u)>f+3.8)a=.38
else if(Math.max(b,rt)>f+5)a=Math.min(.59,a)
else if(z[t-2*N-2]>f+4)a=Math.min(.76,a)
if((b===-999||rt===-999)&&a<1)a=.42
}
   let hue=C[m],op=255
   if(groups[t]===10){op=mat[t]===0?46:95;hue=outline}
   if(f===-999){
    const n=l!==-999?t-1:rt!==-999?t+1:u!==-999?t-N:t+N
    if(groups[n]===10)continue
    hue=outline
    if(groups[n]===9){hue=[246,167,76];op=204}
   }else if(groups[t]===11){
    a=.58+min(a,1.36)*.43
   }else if(m===0||m===8||m===11||m===12||m===13||m===14||m===17||m===42){
    a=1
   }else if(m===20||m===21||m===22||m===23||m===24||m===25||m===26||m===27||m===41){
    if(!groups[t]||groups[t]===8){a=.58+a*.43;op=m===22?198:m===23?242:216}
    else {if(a>1.28)hue=C[23];a=.28+.74*a}
   }else if(m>=28&&m<=31){a=.46+.56*a}
   else if(m===3||m===6||m===16){a=.76+.24*a}
   else a=.36+.64*a
   for(let j=0;j<3;j++)pix[t*4+j]=a<=1?hue[j]*a+(1-a)*back[j]:hue[j]+(a-1)*(tint[j]-hue[j])
   pix[t*4+3]=op
   if(flash>0)for(let ch=0;ch<3;ch++)pix[4*t+ch]+=(255-pix[4*t+ch])*flash
   // Decorations don't drag the ground pivot or the battle camera.
   const part=groups[t]
   if(part&&part!==10&&part!==9&&part!==7){
    const col=t%N,row=t/N|0
    if(col<left)left=col
    if(row<top)top=row
    if(col>=right)right=col+1
    bottom=row+1
    if(part<6){columns[col]=row+1;if(col<front)front=col}
   }
  }
  ctx.putImageData(im,0,0)
  // The arena adds its own contact shadow. Lower the pivot as the cat lands.
  const fall=arena.fall||0, floor=lerp(90,79,fall)*density33, lift=13*(1-fall)*density33
  cv.foot22={front, x:N*.5, y:floor-lift, lift, left:max(0,left-1), top:max(0,top-1),
    right:min(N,right+1), bottom:min(N,bottom+1), wide:36*density33, floating:lift>.5, columns}
  if(arena.shot53)cv.foot22.star53=[arena.shot53[0]*density33,arena.shot53[1]*density33,arena.projectile,arena.starTurn,C[28],C[29],C[31]]
 }
 return {begin,ball,tube,tri,project,shade,group:n=>g=n,clip:y=>clip=y*scale,depth:z,mat,groups,N,im}
}


const BOTH=[-1,1]
// The tail and the limbs use the same tapered, depth-tested links as the game rig.
function curve(pts,t){
 const f=clamp(t)*(pts.length-1),i=Math.floor(f),u=f-i
 const a=pts[max(0,i-1)],b=pts[i],c=pts[min(i+1,pts.length-1)],d=pts[min(i+2,pts.length-1)]
 return b.map((v,m)=>v+.5*u*(c[m]-a[m]+u*(2*a[m]-5*v+4*c[m]-d[m]+u*(3*(v-c[m])+d[m]-a[m]))))
}
function sweep(r,pts,pigment,count=36,ink=null){
 for(let i=0;i<=count;i++){
  const t=i/count, [x,y,w,a,b=a,e=a]=curve(pts,t),m=typeof pigment==='function'?pigment(t):pigment
  const brush=ink?(u,v,l)=>ink(t,u,v,l,m):null
  r.ball(x,y,w,a,b,e,m,brush)
 }
}
function patch(r,a,b,c,d,m){r.tri(a,b,c,m);r.tri(b,c,d,m)}
function crystal(r,P,R,s,spin=0,thick=.19){
 const q=place(P,R),rim=(i,d)=>{
  const ang=spin+i*PI/5,len=s*(i%2?.51:1)
  return q(d*s*thick,-cos(ang)*len,sin(ang)*len)
 }
 for(let i=0;i<10;i++){
  for(const side of BOTH)r.tri(q(side*s*thick*1.85,0,0),rim(i,side*.37),rim(i+1,side*.37),[29,29,28,28,28,28,29,29,30,30][i])
  patch(r,rim(i,-.37),rim(i+1,-.37),rim(i,.37),rim(i+1,.37),31)
 }
}
function isStar(u,v,rad){
 const ang=(Math.atan2(u,-v)+TAU+.62832)%(TAU/5)-PI/5
 return hypot(u,v)*(cos(ang)+abs(sin(ang))*1.99)<rad
}
function dustPattern(x,y,w){
 const z=abs(w)
 for(const [a,b,d] of DUST){
  const u=abs(x-a),v=abs(y-b)
  if(z>4.17&&u+v<d)return d>1.41?29:48
 }
 if((x+z*1.96-23)**2+(y+10.86)**2<2.67)return 48
 return 1
}
const DUST=[[-1.3,-6.38,1.49],[2.36,-2.24,.84],[6.43,-5.38,.92],[7.72,-.16,1.97],[13.1,-1.52,.92],[-4.24,1.1,1.04],[1.14,2.83,1.35],[-6,-3.08,.85],[-.23,-10,.83],[4.95,-11,1.12]]
// One sculpted brow, nose bridge, cheek and chin surface. Light, lashes,
// pupils and the whisker dots are pigment on that surface, never eyeballs.
function starlitHead(r,p,t){
 const {head,turn,id,blink}=p,centre=place(head,turn),night=id===4,petal=id===5
 // Keep the muzzle within a shorter skull. The ears have their own length
 // and remain anchored inside the crown of the smaller head.
 const P=(x,y,z)=>centre(.764*x,.759*y,.769*z)
 const wide=night?.991:petal?1.014:1,close=petal?1:blink
 const apex=[[-12.51,1.4,.09,.09],[-12.19,1.35,3.74,4.37],[-10.65,1.11,6.86,8.18],
  [-8.49,.77,9.28,11.36],[-5.51,.35,10.87,13.19],[-2.21,.18,11.48,13.62],
  [.31,.11,11.46,13.84],[2.72,.07,11.79,14.68],[4.45,-.055,11.43,14.99],
  [6.34,-.29,10.73,13.86],[8.37,-.77,9.17,11.31],[9.82,-1.83,7.41,8.48],
  [10.92,-2.93,5.17,5.61],[11.38,-3.67,3.08,3.14],[11.56,-4.24,.1,.12]]
 const grin=petal?.95:p.smile
 const paint=(x,y,z)=>{
  const l=abs(z)
  if(x< -3.41){
   const dx=l-6.1*wide,dy=y-.78-.024*dx,hor=z>0?1:-1
   const s=dx/(night?3.41:3.36),h=dy/max(.26,(night?4.14:3.99)*(1-.93*close))
   if(close>.67){
    const arc=petal?1.35*s*s-.67:.73-1.08*s*s
    if(abs(s)<1.11&&abs(dy-arc)<.66+.22*(1-s*s))return 12
   }else if(abs(s)<1.29&&abs(h)<1.27){
    const side=s*hor,rr=s*s+h*h
    if(rr<1.02){
     const tx=side-.163*p.gaze[0]+.083*hor,ty=h-.16*p.gaze[1]+.01
     if((tx+.25)**2+(ty+.39)**2<.114||(tx-.31)**2+(ty-.31)**2<.016)return 11
     if(h<-.39||rr>.88&&h<.64||tx*tx/.312+(ty+.089)**2/.39<1)return 12
     if(h>.54&&abs(s)<.67&&rr<.88)return 14
     return rr>.93?8:13
    }
    if(dx>1.31&&dx<3.84&&abs(dy+1.52+.33*dx)<.52)return 12
   }
   if((l-9.09)**2/5.29+(y-4.71)**2/.98<1)return 6
   if(l>10.2&&l<13.8&&abs(y-5.92+.32*(l-10.1))<.38)return night?45:2
   if(l>11.26&&l<14.22&&abs(y-3.82-.13*(l-10.1))<.41)return night?46:7
   if(night){
    if(l*1.35+abs(y+6.33)<2.88)return y< -6.4?29:28
    if((l-5.14)**2+(y+6.06)**2<.79||(l-8.17)**2+(y+4.79)**2<.42)return 29
    if((l-10.53)**2+(y+3.79)**2<.33)return 48
    if(y< -6.2&&l>6.57&&x>-6.82)return dustPattern(x+5,y+.5,z)
   }
   const lip=(y-6.84)/max(.39,1.24+.89*grin-.77*blink)
   if(l<2.81&&abs(y-(5.61+.72*sin(l*1.14)))<.44)return 8
   if(l<1.81&&l*l/(1.82**2)+lip*lip<1.04&&grin>.12)return lip>.37?6:lip>0?17:8
   if((l-3.58)**2+(y-4.83)**2<.21||(l-4.43)**2+(y-5.38)**2<.22)return 7
   if((p.coat===1||night&&p.coat===0&&p.black53)&&y> -3.96&&l<.62+max(0,y+3.96)*(.305+.37*ramp(y,2,5)))return 2
   if(p.coat===2&&(l<1.12+max(0,y+3.6)*.31||y>4.58+max(0,l-4.4)*.2))return 2
   if(y>4.42+.235*l-.99*Math.exp(-((l-2.15)**2)/3.3))return 2
   if((l-6.1)**2/2.28+(y+3.84)**2/.25<1)return night?45:2
  }
  if(p.coat===2){
   if(z>1.81+.25*(y+3.9)&&y<2.64-.036*(z-8)**2+.31*x)return 60
   if(z< -3.1-.43*(y+3.51)&&y< -1.16+.16*x+.32*(-z-6))return 61
  }
  if(night&&x> -3.41&&y<-.12)return dustPattern(x*1.25,y*1.3,z)
  if(y>7.15-.116*abs(x)&&x>-.84)return 2
  return 1
 }
 r.group(3)
 for(const side of BOTH)skyEar(r,p,t,P,side)
 if(night)crescentHorns(r,P)
 r.group(4)
 let prev
 const arcs=46,tiers=34
 for(let j=0;j<=tiers;j++){
  const [y,x0,depth,breadth]=curve(apex,j/tiers),row=[]
  for(let i=0;i<arcs;i++){
   const ang=i*TAU/arcs,q=cos(ang),s=sin(ang),z=breadth*wide*s
   const bridge=q>0?.18*q*(1-q*q):0
   const muzzle=1.46*Math.exp(-((y-4.65)**2)/6.48-z*z/22.8)*max(0,q)
   const chin=.58*Math.exp(-((y-8.2)**2)/4.99-z*z/30)*max(0,q)
   const eyeIndent=.43*Math.exp(-((y-.55)**2)/15.4-(abs(z)-6.1)**2/18)*max(0,q)
   const x=x0-depth*(q+bridge)-muzzle-chin+eyeIndent
   row.push([...P(x,y,z),x,y,z])
  }
  if(prev)for(let k=0;k<arcs;k++){
   const next=(k+1)%arcs
   patch(r,prev[k],prev[next],row[k],row[next],paint)
  }
  prev=row
 }
 // Tufts follow the mass of the cheek and sweep back over it. The paired
 // locks are deliberately uneven in length; no cheek balls or visible seams.
 for(const h of BOTH){
  const tuft=(arr,m)=>sweep(r,arr.map(([x,y,z,b,k,w])=>[...P(x,y,z*h*wide),b*.764,k*.759,w*.769]),m,14)
  tuft([[-1.66,2.9,12.2,3.18,2.48,2.67],[.47,3.24,14.31,2.46,1.8,2.44],[2.58,2.72,16.27,1.26,1.13,1.69],[3.36,1.62,18.39,.18,.24,.18]],1)
  tuft([[-.67,5.36,11.9,3.28,2.25,2.49],[.58,5.72,13.44,2.71,1.74,2.12],[2.03,5.73,15.2,1.32,1.21,1.63],[3.18,5.11,17.17,.22,.28,.28]],petal?2:1)
  tuft([[-.44,7.41,9.4,2.21,1.66,2.35],[.23,7.88,11.36,2.09,1.34,1.74],[1.68,8.13,13.84,.26,.21,.21]],night?7:2)
  if(petal){
   tuft([[-1.53,3.17,11.64,3.31,3.04,2.67],[.71,3.84,14.98,2.89,2.41,2.52],[3.08,3.4,17.8,1.42,1.14,1.85],[4.26,2.22,20.56,.21,.19,.17]],2)
   tuft([[-2.21,6.29,10.41,3.11,2.51,2.52],[-.52,7.48,13.31,2.27,1.83,2.44],[2.37,8.54,15.84,1.38,.98,1.59],[3.87,8.04,18.61,.24,.21,.21]],2)
   tuft([[.74,7.71,8.81,2.42,2.03,2.53],[.76,9.66,11.32,1.91,1.8,1.84],[1.65,11.27,12.92,.22,.22,.23]],53)
  }
 }
 // The white fringe lifts from the forehead and curls back into it.
 if(!night){
  const lock=petal?[[1.03,-11.32,5.63,1.88],[-3.37,-11.87,3.28,2.09],[-7.32,-10.09,.17,2.12],[-9.11,-7.52,-3.36,1.64],[-9.86,-6.52,-5.94,.79],[-9.72,-6.84,-7.54,.16]]:
   [[.61,-11.86,4.55,1.92],[-3.08,-12.36,2.37,2.13],[-6.62,-10.9,-.98,2.06],[-8.89,-8.94,-3.07,1.77],[-10.23,-6.51,-2.42,1.46],[-10.58,-5.94,-.37,1.23],[-10.23,-6.97,1.42,.95],[-9.81,-8.23,.94,.66],[-10.02,-8.27,-.68,.27]]
  for(const z of [0,1])sweep(r,lock.map(([x,y,w,d])=>[...P(x-z*.49,y-z*.46,w),(d+(z?0:.34))*.769]),z?2:7,29)
 }
 r.group(5)
 // A barely raised rose nose has a dark lower edge. The smile itself was
 // painted into the muzzle surface, so it cannot separate in profile.
 r.ball(...P(-13.02,4.16,0),.644,.822,1.146,3,(a,b,c)=>b>.41?17:b<-.49?16:3,turn)
}
function skyEar(r,p,t,P,h){
 const {id,ears,q}=p,petal=id===5,night=id===4
 const twitch=sin(13*q+.31*h)*span(p.sec,.99,1.13,1.45,1.7)+.43*sin(19*q+.42*h)*span(p.sec,5.83,6.16,6.36,6.76)
 const bend=.62*twitch+.18*sin(q*4+h*.47)+ears
 const length=(petal?24.04:night?22.49:22.09)-1.86*bend
 const apex=(petal?16.68:night?15.68:15.04)+.54*bend+1.31
 // Both faces of the ear use the same outer rim. Its soft pink hollow and
 // the little tuft at the base are surface paint on the inner skin.
 let prev=null
 for(let j=0;j<=28;j++){
  const u=j/28,v=1-u,k=sin(PI*u)
  const Y=-5.1-length*u*1.237
  const outer=13.67*v*v+2*(15.63+.64*bend)*u*v+apex*u*u+.62*k
  const inner=2.17*v*v+2*4.39*u*v+(apex-.22)*u*u
  const W=.11+(outer-inner)*.5
  const wave=petal?1.19*sin(PI*1.55*u-.39)*u+.39*sin(5*q)*u:0
  const Z=h*(.5*(outer+inner)+wave)
  const X=.28-.94*k+(petal?8.74:night?5.03:4.54)*u**2.48+2.54*bend*u
  const D=.13+4.98*v**.84
  let row=[]
  for(let i=0;i<22;i++){
   const th=i*TAU/22,e=sin(th),f=cos(th),q0=e*h
   const hollow=max(0,f)**2*k*(1.99-.52*q0)
   row.push([...P(X-f*D+hollow+.38*e*e,Y,Z+e*W),u,q0,f])
  }
  const pigment=(u,q0,f)=>{
   if(f<.46||u<.115||u>.882||abs(q0+.04)>.762-.21*ramp(u,.56,.96))return petal?(u>.82?2:h>0?50:51):u>.79&&night?7:1
   if(u<.244+.138*max(0,cos(13*q0-.42))+.052*q0)return 2
   if(q0>.41&&u<.55||q0<-.45&&u>.51)return night?45:16
   if(q0<-.23&&u<.58)return night?46:6
   return 3
  }
  if(prev)for(let i=0;i<22;i++){
   const b=(i+1)%22
   patch(r,prev[i],prev[b],row[i],row[b],pigment)
  }
  prev=row
 }
}

// A twelve-second conversation. The star moves first. Eye, ear and wrist
// cues are tracked at different delays. Coordinates are local to the kitten,
// not to the screen, and all appearances of the trailing point use one joint.
// All three use the same hanging rig. Only the invitation, the two chases
// and the brief truce change tempo. This clock and its slope join at 12 s.
function playTime(s,id){
 if(id===3)return s-.54*span(s,0,2.82,4.96,7.46)-.32*span(s,7.5,9.62,10.87,12)
 if(id===4)return s+.83*span(s,0,2.47,4.16,6.5)+.67*span(s,6.55,8.55,10.3,12)
 return s+.36*span(s,0,1.64,2.36,3.92)-.63*span(s,4.12,6.09,8.44,10.74)
}
function gameBeat(id,s){
 const beat=(a,b,c,d)=>span(s,a,b,c,d)
 if(id===3){
  // Come back on the last beat. The paws wait for the star rather than
  // moving the star as if it were tied to a wrist.
  const offer=beat(9.12,9.75,10.04,10.68)
  const startle=beat(10.09,10.4,10.52,11.24)
  return {give:offer,away:startle,
   left:beat(9.38,10.01,10.51,11.25),right:beat(9.51,10.18,10.44,11.18)}
 }
 if(id===4){
  const glance=beat(.35,.86,1.01,1.36)+beat(5.24,5.56,5.63,6.1)
  const flit=beat(1.03,1.41,1.53,1.99)+beat(5.64,6,6.19,6.51)
  return {give:glance,away:flit,left:beat(.79,1.24,1.38,1.88)+beat(5.51,5.88,6,6.44),right:0}
 }
 const one=beat(.14,.75,.89,1.19),two=beat(1.16,1.62,1.74,2.04)
 return {give:one,away:two,left:beat(.47,1.03,1.09,1.52),right:beat(1.36,1.91,1.94,2.57)}
}

function playCues(t,id){
 const sec=playTime(((t%12)+12)%12,id),a=TAU*sec/12
 const cue=(A,B,C,D)=>span(sec,A,B,C,D)
 const invite=cue(.59,1.38,1.84,2.41)
 const hop=cue(1.9,2.35,2.56,3.14)
 const near=cue(2.62,3.44,3.61,3.97)
 const flick=cue(3.58,3.94,4.05,4.69)
 const arc=cue(5.43,6.37,7.39,8.11)
 const skip=cue(6.14,6.95,7.19,7.58)
 const lift=cue(7.65,8.14,8.38,9.09)
 const returnToNose=cue(8.84,9.69,10.11,10.98)
 const tip=cue(10.24,10.6,10.73,11.04)
 const trick=cue(4.14,4.51,4.56,5.02)
 const sweep=cue(7.07,7.39,7.58,7.97)
 // In the two chases the star brakes, tilts toward the oncoming wrist
 // and escapes on a different depth plane just before the paw unfurls.
 const drift=.81*sin(2*a+.62)+.62*cos(5*a-.27)
 const swirl=1.08*sin(a*3+1.15)+.47*sin(a*7-.16)
 const X=-31.44+drift+5.9*invite-3.07*hop+4.51*near-1.92*flick+3.1*trick+6.27*arc-3.21*skip-1.48*lift+5.52*returnToNose-3.82*sweep
 const Y=-1.67+swirl-1.51*invite-8.41*hop+9.68*near-5.18*flick+12.73*trick+13.38*arc+5.51*skip-9.23*lift+.89*returnToNose+1.53*tip
 const Z=-13.31+.83*sin(4*a+.2)+.44*invite-2.44*hop+2.35*near-2.69*flick+12.19*trick+1.92*arc+16.94*skip-3.27*lift+.78*returnToNose-2.58*sweep
 const spin=.125*sin(3*a+.2)+.208*cos(5*a)-.33*invite+.69*hop-.56*near+.34*flick-.19*arc+.39*skip-.67*lift+.36*tip

 const game=gameBeat(id,sec)
 let turn=spin
 let point=[X,Y,Z]
 if(id===3){
  point=mix(point,[-29.88,7.14,-4.32],game.give)
  point=mix(point,[-32.7,-6.6,-14.68],game.away)
  turn+=.33*game.give-.61*game.away
 }else if(id===4){
  point=mix(point,[-29.22,7.81,-8.07],game.give)
  point=mix(point,[-35.14,-5.84,-15.31],game.away)
  turn+=.8*(game.give-game.away)
 }else{
  // A bounce between the two paws passes below the chin in depth.
  point=mix(point,[-28.87,7.44,-10.07],game.give)
  point=mix(point,[-28.64,10.63,3.28],game.away)
  turn+=.48*game.give-.54*game.away
 }
 // First feint, then a single bat with the far paw. At the moment of
 // impact the upper point of the star meets the underside of the toes.
 const hit=3.846
 const before=span(sec,3.08,3.702,hit,hit+.192),after=span(sec,hit,hit+.192,4.153,4.645)
 const contact=contactTimes[id]
 const moveToPaw=before+after
 if(moveToPaw>0){
  const landed=contact.point
  const target=[landed[0]-5.15*after,landed[1]+4.74*after,landed[2]-4.36*after]
  const rebound=span(sec,3.64,hit,hit,4.13)
  target[1]+=3.41*(1-rebound)
  point=mix(point,target,moveToPaw)
  turn=lerp(turn,-.051+1.161*after+.177*(1-rebound),moveToPaw)
 }
 // The orbit lives in scene space. The kitten follows on a separate
 // clock. Express the leading star in the kitten's local coordinates.
 const orbit=ramp(sec,5.88,8.64)
 const cat=ramp(sec,6.16,8.98)
 const lap=span(sec,5.43,5.88,8.98,9.35)
 const lead=clamp((orbit-cat)*5.5)
 if(lap>0){
  const theta=TAU*(orbit-cat),a=TAU*orbit
  const rx=-31.26,rz=-13.72
  const track=[rx*cos(theta)+rz*sin(theta),-2.4+12.15*sin(a)+2.28*cos(a),rz*cos(theta)-rx*sin(theta)]
  point=mix(point,track,lap)
  turn=lerp(turn,.12,lap)
 }
 turn+=TAU*(ramp(sec,1.88,2.79)+2*orbit+(id===4?ramp(sec,1.03,1.75):0))

 return {orbit,cat,lap,lead,beat:sec,X:point[0],Y:point[1],Z:point[2],spin:turn,invite,hop,near,flick,arc,skip,lift,returnToNose,tip,game}
}

// During a gesture the star sets the rhythm. Paws follow it after a short
// delay, then release; each cue vanishes before returning to the idle loop.
function chosenGame(id,u){
 const b=(a,z,c,d)=>span(u,a,z,c,d)
 if(id===3)return {give:b(.18,.49,.51,.84),away:0,left:0,right:0,
  beat:b(1.48,2.02,3.83,4.24)*sin((u-1.48)*TAU/1.71)}
 if(id===4)return {
  give:b(.39,.77,.86,1.17)+b(1.16,1.474,1.56,1.81)+b(1.83,2.12,2.2,2.51),
  away:b(.91,1.17,1.22,1.42)+b(1.62,1.83,1.87,2.06)+b(2.25,2.48,2.58,2.94),
  left:b(.74,1,1.057,1.256)+b(1.397,1.669,1.715,1.921)+b(2.05,2.329,2.39,2.59),right:0,beat:0
 }
 return {
  give:b(.04,.28,.35,.69)+b(1.64,1.91,1.99,2.35),
  away:b(.76,1.1,1.16,1.59),
  left:b(.196,.465,.545,.808)+b(1.76,2.12,2.19,2.56),
  right:b(.94,1.28,1.38,1.75),beat:0
 }
}

function floatPose(id,t,u,scene='gesture'){
 const anim=scene==='gesture'?u:-1
 const sec=((t%12)+12)%12,q=TAU*sec/12,a=q*3+(id-3)*.58
 const beat=playTime(sec,id)
 const own=u<0?0:scene==='defeat'?ramp(u,0,.47):span(u,0,.48,sceneTime(id,scene)-.54,sceneTime(id,scene))
 const m=1-own
 const see=playCues(t-.095,id),follow=playCues(t-.211,id)
 const pulse=(a,b,c,d)=>m*span(beat,a,b,c,d)
 const chase1=pulse(3.12,3.67,4.02,4.5),chase2=pulse(4.12,4.55,4.81,5.44)
 const chase3=0,chase4=0
 const lean=chase1,lowCatch=.87*chase2
 const paw=pulse(3.445,3.81,3.89,4.39)
 const second=pulse(4.43,4.805,4.92,5.5)
 const prepL=pulse(3.02,3.34,3.42,3.68)
 const prepR=pulse(4.044,4.27,4.38,4.61)
 const shy=pulse(9.41,10.04,10.42,11.31)
 // The chest rises first. The centre of mass swings underneath it,
 // with the knees and ankles following rather than snapping at the top.
 const liftPhase=a-.31
 const rise=delay=>2.21*sin(liftPhase-delay)+.46*sin(2*q+.4-.67*delay)
 const swayPhase=2*q-.77+(id-3)*.29
 const drift=lerp(.71*sin(a-.3)+.31*sin(2*q+.4),rise(0),m)+1.37*lowCatch+.55*lean-.76*m*follow.hop
 const free=m*(1-.77*max(lean,lowCatch))
 const swingX=free*(.041*sin(swayPhase)+.015*sin(3*q+.21))
 const swingZ=free*(.061*sin(swayPhase-.45)+.012*cos(3*q))
 const inertia=(delay,side=0)=>(rise(delay+side*.04)-rise(0))*free
 const p={id,u,a,scene,beat,x:-.34+.45*sin(q*2)-1.28*lean-1.18*lowCatch,y:drift,w:.38*sin(2*q),bob:drift,
  blink:max(span(sec,1.78,1.859,1.94,2.09),span(sec,5.34,5.427,5.468,5.58),span(sec,9.95,10.076,10.16,10.308)),
  transfer:0,tuck:0,fan:0,run:0,leap:0,hop:0,low:0,step:0,stride:0,smile:.64+.24*m*follow.invite+.23*lean,
  ears:.03*sin(a-.8)+m*(.67*see.invite-.16*see.hop+.44*follow.flick+.55*follow.lift)+.82*shy,
  nod:-.164+.032*sin(a-.49)+m*(.185*follow.hop-.165*follow.near+.12*follow.flick-.219*follow.arc-.169*chase2+.185*follow.lift)+.115*shy,
  yaw:-.155+.024*sin(2*q)+m*(.174*follow.invite+.247*follow.near+.083*follow.arc-.135*follow.skip+.064*chase2+.091*follow.lift+.195*follow.returnToNose),
  roll:.052+.044*sin(2*q+.24)+m*(.092*follow.hop-.103*follow.arc+.122*follow.lift)-.1*shy,
  gaze:[m*(-.37-.58*see.invite-.51*see.hop+.97*see.skip+.6*chase2-.39*see.near-.74*see.lift),m*(.15-1.15*see.hop+.73*see.near+.9*see.arc-.92*see.lift)],
  play:playCues(t,id),own,paw,second,shy,lean,lowCatch,sec,q,prepL,prepR,chase1,chase2,chase3,chase4}
 if(anim>=0){
  if(u>.12)p.blink*=1-span(u,.12,.29,studies[id].duration-.49,studies[id].duration-.23)
  if(id===3){
   p.transfer=span(u,.24,1.33,4.12,5.23)
   p.tuck=span(u,.58,1.62,4.01,5.03)
   p.blink=max(p.blink,span(u,1.19,1.62,4.04,4.54))
   p.roll+=.085*p.tuck
   p.nod+=.254*p.tuck-.117*span(u,.17,.43,.62,.95)
   p.ears+=.99*p.tuck
   p.yaw-=.1*p.tuck
   p.low=1.12*p.tuck
  }else if(id===4){
   p.fan=span(u,.36,.94,2.34,3.16)
   p.run=span(u,.28,.65,2.47,2.99)
   p.stride=(u-.2)*TAU*1.51
   p.low=2.07*span(u,.01,.23,.3,.56)+1.36*span(u,2.66,2.82,2.9,3.22)
   p.x+=1.54*span(u,.05,.21,.31,.52)-2.47*p.run
   p.hop=1.4*p.run*(.65+.63*cos(p.stride+.33))
   p.ears+=1.03*p.run
   p.nod-=.078*p.run
   p.roll+=.055*p.run*sin(p.stride)
   p.smile=lerp(p.smile,.84,p.run)
   p.blink=max(p.blink,span(u,.08,.2,.29,.47))
  }else{
   p.x+=1.05*span(u,.01,.2,.26,.44)-2.31*span(u,.37,2.92,3.04,3.62)
   p.low=2.43*span(u,.04,.21,.28,.49)
   const bounds=[.33,1.16,2.04,2.96]
   for(let k=0;k<3;k++){
    const f=clamp((u-bounds[k])/(bounds[k+1]-bounds[k]))
    const h=sin(PI*f)**2
    if(h>1e-6){
     p.step=k
     p.leap=h
     p.hop=4.42*h
     p.roll+=.07*h*(k===1?-1:1)
     p.nod-=.12*sin(f*TAU)*h
    }
    p.low+=1.91*span(u,bounds[k+1]-.19,bounds[k+1],bounds[k+1]+.04,bounds[k+1]+.26)
   }
   p.smile=span(u,.54,.92,2.69,2.9)
   p.ears+=.99*p.leap
  }
 }
 if(scene!=='gesture')battlePose(p)
 const {run,tuck,leap,stride,low,hop}=p
 p.y+=low-hop
 const {x,y,w}=p
 const dip=.55*sin(a+.07)
 // The trunk hangs under the shoulder girdle. Only the upper neck inclines.
 p.shoulder=[x-1.06-2.48*run-.87*lean-.84*lowCatch,y-8.78+dip*.48+1.56*tuck+.32*lean+.55*lowCatch,w-.62*lean+.35*lowCatch]
 p.pelvis=[x+3.12+.33*sin(a-.75)+6.63*run-1.06*tuck+.82*(lean+lowCatch),
  y+11.61+.44*cos(a+.14)-1.88*tuck+.66*leap-2.31*run-.61*low,w+.42*sin(a-.82)]
 p.head=[x-9.38-.27*sin(q*2+.43)-.77*tuck-1.56*run-.7*lean-.81*lowCatch+.25*shy,
   y-12.35+.39*sin(a+.43)+2.66*tuck+.23*run*cos(stride)+.7*leap+.67*lean+.99*lowCatch-.43*shy,
   w-.53*tuck+.26*sin(2*q)-1.12*lean+1.1*lowCatch]
 const pivot=place(p.shoulder,axis(0,swingX,-swingZ))
 const move=(v)=>pivot(v[0]-p.shoulder[0],v[1]-p.shoulder[1],v[2]-p.shoulder[2])
 p.centreHip=p.pelvis
 p.pelvis=move(p.pelvis)
 p.pelvis[1]+=inertia(.22)
 p.head=move(p.head)
 p.head[1]+=inertia(.06)
 p.roll-=.74*swingZ
 // Y increases downward on this rig. Track with a damped neck and
 // let the eyes lead it. Aim above the muzzle, not at the crown.
 const pitchTarget=Math.atan2(follow.Y+.32*p.y-p.head[1]-5.34,max(10,p.head[0]-follow.X))
 p.nod=lerp(p.nod,clamp(.48*pitchTarget-.125,-.2,.32)+.021*sin(a-.12),m)
 p.nod+=.34*swingX
 const game=p.play.game
 const aGame=chosenGame(id,anim)
 p.game=aGame
 p.tap=[m*game.left+aGame.left,m*game.right+aGame.right]
 const lead=m*(see.game.give+see.game.away)
 const glance=m*(follow.game.give+follow.game.away)
 const watch=chosenGame(id,anim-.085)
 const attend=chosenGame(id,anim-.176)
 if(id===3){
  p.ears+=.21*m*follow.game.give
  p.smile=lerp(p.smile,.08,tuck)
  p.gaze[0]=lerp(p.gaze[0],.24,lead)
  p.gaze[1]+=m*.64*see.game.give-.58*watch.give+.54*p.transfer
  p.nod+=.031*p.game.beat
 }else if(id===4){
  p.ears+=.3*m*follow.game.give
  p.gaze[0]+=.48*lead-.46*own+.61*watch.give
  p.gaze[1]+=.84*m*(see.game.give-see.game.away)+.8*watch.give-.9*watch.away
  p.yaw+=.055*glance+.096*attend.give-.064*attend.away
  p.nod+=.18*attend.give-.11*attend.away
 }else{
  // Her smiling eyes stay curved. The tilt of her chin follows the bounce.
  const swap=m*(follow.game.give-follow.game.away)+attend.give-attend.away
  p.roll+=.103*swap
  p.yaw-=.156*swap
  p.nod+=.184*(attend.give+attend.away)
  p.ears+=.28*glance
 }


 // Look first, then follow with a short neck movement and hold the new pose.
 const quick=f=>m*(span(beat,1.985+f,2.105+f,2.43,2.76)-span(beat,3.565+f,3.721+f,3.98,4.34))
 const turnCue=quick(.055)
 p.yaw+=.132*turnCue
 p.nod-=.128*turnCue
 p.roll-=.091*turnCue
 p.gaze[0]-=.45*quick(0)
 p.gaze[1]-=.59*quick(0)
 p.ears+=.41*turnCue
 if(follow.lap>0){
  const look=-Math.atan2(follow.Z-p.head[2],max(10,p.head[0]-follow.X))
  p.yaw=lerp(p.yaw,clamp(.7*look,-.48,.36),m*follow.lap)
  p.roll+=m*follow.lap*(.09+.096*sin(TAU*follow.orbit))
  p.nod=lerp(p.nod,clamp(.48*pitchTarget-.095,-.29,.38),m*follow.lap)
  p.gaze[0]=lerp(p.gaze[0],clamp(.061*(see.Z-p.head[2]),-.92,.98),m*see.lap)
  p.gaze[1]=lerp(p.gaze[1],clamp(.064*(see.Y+.5),-.98,.98),m*see.lap)
 }
 if(scene!=='gesture')battleTilt(p)


 p.turn=axis(p.yaw,p.nod,p.roll)
 p.move=move
 p.inertia=inertia
 p.free=free
 p.swayPhase=swayPhase
 p.liftPhase=liftPhase
 p.legs=[]
 for(const h of BOTH)for(const front of [true,false])p.legs.push(floatingPaw(p,h,front))
 return p
}
function floatingPaw(p,h,front){
 const {a,q,id,x,y,w,u,tuck,transfer,run,stride,step,leap,paw,second}=p
 const wave=sin(a-.86+h*.4-(front?0:.73)),swing=cos(2*q+h*.53)
 const lead=h*(step===1?-1:1),cycle=h*(front?1:-1)*sin(stride)
 const joint=front?p.shoulder:p.pelvis
 const at=(i,j,k)=>[joint[0]+i,joint[1]+j,joint[2]+h*k]
 const pt=(i,j,k)=>[x+i,y+j,w+h*k]
 let top,knee,wrist,end,tilt,roll,splay=0,claw=0
 if(front){
  const wrap=p.scene==='defeat'?p.transfer:p.scene==='gesture'&&id===3?span(u,.6,1.26,4.03,4.84):0
  const reach=h<0?paw:second
  const recoil=h<0?p.prepL:p.prepR
  const cross=h<0?second:paw
  const raised=h<0?p.chase4:p.chase2
  const weight=reach+.16*cross
  // The scapula slides when the kitten reaches; the elbow opens before
  // the wrist rolls. The far paw gathers rather than mirroring the swat.
  top=at(-2.42-1.38*weight,2.6+.31*weight,5.22+.32*reach)
  const flex=sin(reach*PI)
  end=pt(-10.44+1.02*h+.6*wave-2.41*leap-1.74*lead*leap+run*(2.14+6.96*cycle),
    10.34+1.23*h+.67*swing+1.28*leap*lead+.69*leap+run*(-1.21-1.61*h*cos(stride)-2.69*abs(cycle)),
    5.37+.41*swing+.17*wave+.97*run)
  end[0]+=.96*cross+1.26*recoil
  end[1]-=3.46*recoil+1.27*cross
  end[2]+=h*(1.55*recoil+1.05*cross)
  const goal=pt(h<0?-21.42-.77*raised:-21.05,(h<0?3.51:8.26)-2.04*raised, h<0?8.24+1.08*raised:3.61)
  end=mix(end,goal,reach)
  end[1]+=flex*(p.sec<6?1.26:-1.23)
  end[2]+=h*.68*flex
  if(wrap>0){
   end=mix(end,[x-18.62,y+8.09+.14*h,w+h*6.38],wrap)
   end[0]-=sin(PI*wrap)*2.18
   end[1]+=sin(PI*wrap)*.76
  }
  knee=pt(-3.59+.32*h+run*(1.64*cycle-1.11)-3.55*wrap-1.52*leap-6.33*reach-.62*cross+.21*recoil,
   1.17+.42*wave+.33*h+1.46*wrap+.68*leap-.46*recoil-1.09*reach+.67*h*reach,6.23+.38*swing+2.58*wrap+1.42*recoil+.68*reach)
  tilt=1.12+.14*wave-.24*run*cycle-.15*leap+.54*recoil
  tilt=lerp(tilt,h<0?-.225-.27*raised:.137-.19*raised,reach)
  tilt=lerp(tilt,.3,wrap)
  roll=h*(.14+.17*recoil-.14*reach-.94*wrap)
  splay=.036*h+.168*reach*h-.2*reach-.32*h*wrap
  wrist=mix(knee,end,.674)
  wrist[0]+=-.5-.84*wrap-.25*flex-.52*recoil
  wrist[1]+=.39+.72*wrap+.33*wave-.78*reach-.83*recoil
  wrist[2]+=h*(.76*wrap+.42*recoil-.35)
  claw=0
  const tap=p.tap[h<0?0:1]
  if(tap>0){
   // Move the end of the paw first, then open the elbow and roll the wrist.
   // Measured from the chest, all targets remain in the original limb span.
   const cuddle=id===3,fast=id===4
   const target=cuddle?pt(-17.52,6.43+h*.39,6.77):fast?pt(-20.36-1.53*run,3.47,8.69):pt(-18.01+1.05*h,6.82+1.92*h,6.46)
   const arch=sin(PI*tap)
   end=mix(end,target,tap)
   end[1]+=1.12*arch
   knee=mix(knee,pt(cuddle?-6.82:fast?-10.48:-8.22,cuddle?1.8:fast?-.44:1.06,8.11),tap)
   const jointLine=mix(knee,end,.645)
   jointLine[1]+=1.05+.38*arch
   jointLine[2]+=h*(cuddle?.38:-.48)
   const swing=max(tap,.68*arch)
   wrist=mix(wrist,jointLine,swing)
   tilt=lerp(tilt,cuddle?.26:fast?-.22:.02,tap)
   splay=lerp(splay,(cuddle?-.47:fast?.14:-.07)*h,tap)
   roll=lerp(roll,(cuddle?-.77:fast?.24:-.19)*h,tap)
  }

 }else{
  // Rounded thigh gives way to the stifle in front, then the tibia folds
  // back to the hock. A longer metatarsus ends in a small digitigrade paw.
  top=at(-.47,-.41,3.97)
  const kick=(h<0?p.second:p.paw)
  knee=pt(-.44+.78*h+.41*wave-2.54*tuck+3.27*run+2.47*cycle*run,
   16.65+.52*swing-3.64*tuck-2.33*leap-3.22*run-.58*kick,5.42+.17*wave+.52*tuck)
  wrist=pt(5.89+1.09*h-6.62*tuck+run*(6.75+4.54*cycle)+1.47*leap+.51*wave+1.37*kick,
   22.49+.63*h+.32*swing-4.16*tuck-2.75*leap+run*(-1.81*h*cos(stride)-5.23),5.32+.51*tuck)
  end=pt(2.61+1.45*h+.53*wave+run*(8.68+7.19*cycle)-7.29*tuck+(1.81-2.15*lead)*leap+1.79*kick,
    28.26+.89*h+.59*swing-5.42*tuck-(3.16+2.39*lead)*leap+run*(-7.22-2.05*h*cos(stride)-1.47*abs(cycle))-.98*kick,
    5.23+.16*swing+.46*tuck+.53*run)
  tilt=.91+.136*wave-.22*tuck+.45*cycle*run-.23*leap+.33*kick
  roll=h*(-.21+.08*wave)
  splay=.132*h
 }
 if(p.scene==='attack'){
  const curl=p.compact,thrust=p.thrust
  const pull=(a,b,c)=>mix(mix(a,b,curl),c,thrust)
  if(front){
   knee=pull(knee,pt(-5.94,.4,6.28),pt(-10.8,1.17,6.35))
   wrist=pull(wrist,pt(-9,2.52,5.78),pt(-15.08,1.4,6.06))
   end=pull(end,pt(-11.21,2.77,4.97),pt(-18.46,1.04,6.36))
   tilt=lerp(lerp(tilt,.37,curl),-.22,thrust)
   roll+=.23*curl*h
  }else{
   knee=pull(knee,pt(-3.86,10.55,5.72),pt(4.37,16.91,5.26))
   wrist=pull(wrist,pt(1.32,15.54,5.31),pt(11.47,20.68,5.47))
   end=pull(end,pt(-5.67,16.32,5.14),pt(12.86,25.81,5.8))
   tilt=lerp(tilt,.29,curl)
  }
 }
 const settle=(joint,delay,amp)=>{
  const v=p.move(joint)
  v[1]+=p.inertia(delay,h)
  const follow=p.free*amp
  v[0]+=follow*(sin(p.liftPhase-delay-.13+.16*h)+(front?1:1.14)*(sin(p.swayPhase-.78*delay)-sin(p.swayPhase)))
  v[2]+=follow*(.35*h*cos(p.liftPhase-delay)+.77*(sin(p.swayPhase-.48-delay)-sin(p.swayPhase-.48)))
  return v
 }
 knee=settle(knee,front?.19:.32,front?.24:.37)
 wrist=settle(wrist,front?.37:.51,front?.53:.73)
 end=settle(end,front?.52:.65,front?.84:1.02)
 tilt+=p.free*(front?.105:.117)*cos(p.liftPhase-(front?.52:.65)+h*.12)
 roll+=p.free*.075*sin(p.swayPhase-.81)
 return {top,knee,wrist,end,side:h,front,tilt,roll,claw,splay}
}

function glimmer(r,x,y,w,d,yaw,m=30){
 if(d<.39)return
 const Q=place([x,y,w],axis(yaw))
 r.group(9)
 for(let h of BOTH){
  r.tri(Q(0,-d,0),Q(0,0,-.31*d),Q(0,0,.31*d),m)
  r.tri(Q(0,0,h*d*.84),Q(0,-d*.26,0),Q(0,d*.26,0),m)
  r.tri(Q(0,d,0),Q(0,0,-.31*d),Q(0,0,.31*d),m)
 }
}
function starDance(r,p,t,yaw){
 const {id,u,turn,head,tuck,transfer,fan}=p
 const eyeCam=yaw-PI/2
 lantern(r,p,t,yaw)
 tinyTrail(r,p,yaw)
 if(p.scene!=='gesture')return
 if(id===3){
  if(tuck>.54){
   for(let i=0;i<3;i++){
    const frac=((u+3-i*.5)%1.66)/1.66
    glimmer(r,-28+2.72*i+3.2*frac,-5-frac*12,13+(i%2)*3.7,1.83*tuck*sin(PI*frac),eyeCam)
   }
  }
 }else if(id===4&&fan>.01){
  for(let i=0;i<7;i++){
   const f=(u*1.51+i*.37)%1
   glimmer(r,18+f*23.38,(i%3-1)*(4+5*f)+3*cos(i)-f*5,5*sin(i*3.89)+7.94,fan*(1.11+(i%3)*.66)*sin(f*PI),eyeCam,i%2?29:34)
  }
 }else if(id===5&&u>=0){
  for(let i=0;i<3;i++){
   const start=[.29,1.12,2][i],life=[2.78,2.41,1.61][i],k=clamp((u-start)/life),a=span(u,start,start+.15,start+life-.51,start+life)
   if(a<.05)continue
   const lead=i%2?-1:1,sw=k**.9
   const x=[-1.88,-4.56,-6.78][i]+sw*32.55, y=32.06-[0,2.53,4.34][i]+2*sw, z=lead*(6.21+2.3*sw)
   r.group(9)
   crystal(r,[x,y,z],axis(eyeCam,-.65+.21*k,.12*lead),3.96*a,lead*k*.44,.17)
   for(let j=0;j<3;j++)r.ball(x-2.31+.4*abs(j-1),y-3.38+.75*abs(j-1),z+2.21*(j-1),.79*a,.94*a,.83*a,29)
   for(let j=0;j<3;j++){
    const q=clamp((k-j*.062)*1.44)
    glimmer(r,x+6.4*q+j*2,y+2.3-q*(6.54+j*2.1),z+lead*2.67*j,(1.8+.29*j)*a*sin(PI*q),eyeCam,j===1?34:30)
   }
  }
 }
}

function tinyTrail(r,p,yaw){
 const Q=yaw-PI/2
 const {id,lamp:L,beat,scene,u,own}=p
 // A single moving point struck once, not an emitter of star copies.
 const tap=span(beat,3.844,3.9,3.95,4.162)*(1-own)
 if(tap>.02){
  const k=ramp(beat,3.846,4.162)
  const P=contactTimes[id].point
  for(let i=0;i<3;i++)glimmer(r,P[0]-1.81-k*3.8,P[1]-4.86-(1+i)*2.11*k,P[2]+(i-1)*(2.64+3.87*k),tap*(i===1?2.32:1.53),Q,i===1?30:29)
 }
 if(scene==='attack'){
  const power=span(u,1.38,1.54,1.69,1.825)
  if(power>.02){
   // Long, continuous vanes behind the single projectile.
   r.group(9)
   for(const j of [-1,0,1]){
    const l=j?10.48:17.6
    const at=(f,y)=>[L[0]+3.52+l*f,L[1]+j*2.27+f*.96+y,L[2]+2.22+.68*l*f]
    r.tri(at(0,.87*power),at(0,-.87*power),at(1,0),j?28:30)
   }
  }
  return
 }
 if(scene==='defeat')return
 if(id===3){
   // A small breathing pair of lights beside the U-shaped tail.
   const vig=.83+.17*cos(p.a)
   const [x,y,z]=p.tailTip
   for(let j=0;j<2;j++){
    const light=(.5+.5*cos(p.q*5+.15+PI*j))*vig*(1-p.tuck)
    glimmer(r,x-4-j*3.8,y-3.86-3.57*j,z-3.45+3.14*j,2.24*light,Q,29)
   }
 }else if(id===4){
   const dash=(1-own)*(.48+.52*max(p.play.hop,p.play.game.away,p.play.flick,p.play.lap))+own*p.fan
   // Both lines are attached to the trailing end, not to the screen.
   const [x,y,z]=p.tailTip
   for(let j=0;j<2;j++){
    const v=(p.q*4/(2*PI)+j*.5)%1
    glimmer(r,x+(1-p.fan)*(1.35+v*2.13),y-3.23-6.42*v,z+1.11,2.72*dash*sin(PI*v),Q,47)
   }
 }else{
   // A small answering twinkle directly on the waving paw's star.
   for(const f of p.legs)if(f.front){
    const a=p.tap[f.side<0?0:1]
    glimmer(r,f.end[0]-.92,f.end[1]-2.47,f.end[2]+f.side*1.58,1.97*a,Q,30)
   }
 }
}
// A little five-point cushion. Three bevels on both sides keep the inner
// light, the broad amber rim and the rounded tips legible at sprite scale.
function goldenStar(r,pt,sz,spin,yaw,t){
 const Q=place(pt,axis(yaw-PI/2+.13*sin(t*TAU/3+spin),.07*sin(5*TAU*t/12)))
 const gon=Array.from({length:10},(_,i)=>{
  const a=spin+i*PI/5,d=i%2?.581:1.09
  return [-d*cos(a),d*sin(a)]
 })
 const rim=[]
 for(let i=0;i<10;i++){
  const a=gon[(i+9)%10],b=gon[i],c=gon[(i+1)%10],f=i%2?.21:.302
  const sa=mix(b,a,f),sc=mix(b,c,f)
  for(let j=0;j<=3;j++)rim.push(mix(mix(sa,b,j/3),mix(b,sc,j/3),j/3))
 }
 const N=rim.length
 for(const side of BOTH){
  const row=(x,y,w)=>Q(side*sz*x,sz*y,sz*w)
  let prev
  for(const [size,depth] of [[1,0],[.94,.137],[.73,.267],[.22,.359]]){
   const band=rim.map(([y,w])=>row(depth,size*y,size*w))
   for(let j=0;j<N;j++){
    const k=(j+1)%N,[y,w]=rim[j]
    const a=y+.45*w
    if(prev){
     const m=size>.9?(a<-.19?29:31):size>.5?(a<-.31?30:a<.35?29:28):a<-.21?29:28
     patch(r,prev[j],prev[k],band[j],band[k],m)
    }
    if(size<.3)r.tri(row(.37,0,0),band[j],band[k],28)
   }
   prev=band
  }
 }
 r.ball(...Q(-.32*sz,-.22*sz,-.13*sz),.092*sz,.13*sz,.14*sz,11)
}

function lantern(r,p,t,yaw){
 const {id,play:m,x,y,w,own,head:h,transfer,tuck,run,leap,a,q,u,scene,game:g}=p
 const approach=(m.invite+m.returnToNose)*(1-max(m.game.give,m.game.away))
 const rest=[m.X+.38*x+.23*approach,m.Y+.34*y-.34*approach+.71*m.invite,m.Z+.3*w-.81*approach]
 const hit=span(m.beat,3.51,3.81,3.88,4.13)
 rest[0]-=hit*.38*x
 rest[1]-=hit*.34*y
 rest[2]-=hit*.3*w
 const active=[h[0]-20.07-.52*sin(a*.82),h[1]+9.15+.81*sin(a+.81)-1.47*leap+1.54*run,w-14.57+.5*cos(a)-run*2.76]
 let turn=.19*sin(q*3+.3)+.14*transfer
 let goal=[x-19.67-.31*g.beat,y+8.32+.25*g.beat,w]
 let target=active
 if(scene==='gesture'){
  if(id===3){
   active[0]-=3.41*g.give
   active[1]-=4.53*g.give
   turn+=.73*g.give-.14*g.beat
  }else if(id===4){
   target=mix(target,[x-29.69,y+6.46,w-7.12],g.give)
   target=mix(target,[x-32.1,y-6.87,w-15.02],g.away)
   turn+=TAU*(ramp(u,.8,1.24)+ramp(u,1.5,1.93)+ramp(u,2.13,2.62))
  }else{
   target=mix(target,[x-28.21,y+9.05,w-8.94],g.give)
   target=mix(target,[x-27.59,y+11.18,w+2.38],g.away)
   target[1]+=6.28*span(u,2.02,2.44,2.82,3.29)-1.7*leap
   turn+=.54*g.give-.52*g.away+.36*leap
  }
 }else if(scene==='attack'){
  const away=ramp(u,1.401,1.85)
  const lift=span(u,.29,.58,1.176,1.436)
  const shot=u>1.9||p.relay||p.holdStar?0:away
  const dodge=span(u,.34,.667,.923,1.33)
  const curveOut=span(u,.714,.805,.936,1.047)
  const prep=span(u,.953,1.425,1.845,2.17)
  target=[x-29.6-4.64*lift+2.37*prep+4.43*curveOut-66*shot,y-.84+8.31*lift+15.07*dodge-4.44*shot,w-14.27-3.06*lift+6.14*prep-6.21*curveOut-48*shot]
  turn+=p.flip+TAU*away
  p.projectile=away
 }else{
  target=[x-29.14,y+1.86,w-12.54]
  turn=lerp(turn,.11,transfer)
 }
 const arc=mix(target,goal,transfer)
 arc[1]+=5.43*sin(PI*transfer)
 arc[0]-=2.35*sin(PI*transfer)
 const local=mix(rest,arc,own)
 const pt=scene==='defeat'?p.world(local):local
 p.lamp=pt;p.hold=local
 const spin=turn+(1-own)*Math.atan2(sin(m.spin-turn),cos(m.spin-turn))
 const weight=p.holdStar?1:p.relay&&u>=1.401&&u<2.02?0:scene==='attack'?1-ramp(u,1.714,1.872)+ramp(u,2.02,2.254):1
 p.starSize=weight*(6.04+.42*tuck+.33*(1-own)*(m.near+m.returnToNose))
 p.starTurn=spin
 if(p.relay&&u>=1.401&&u<1.85)p.shot53=r.project(...pt)
 if(p.starSize>.08){
  r.group(7)
  goldenStar(r,pt,p.starSize,spin,yaw,t)
 }
}

// Each tail starts at the upper rear of the hanging pelvis. The arc lags
// the hind legs. The small gold star is fixed to the very last joint.
function starTail(r,p,t,yaw){
 const {x,y,w,id,pelvis:H,tuck,fan,run,leap,a}=p
 const u=sin(a-.94),v=cos(2*p.q-.84),l=sin(4*p.q-1.23),lag=cos(a-.6)
 const root=(i,j,k,d)=>{
  const baseInfluence=1-ramp(j,11,31)
  const slip=baseInfluence*(1-ramp(i,14,29))
  return [x+i+slip*(H[0]-p.centreHip[0]-5.91+3.06*run),y+j+slip*2.83+leap*1.35+p.inertia(.57-.28*slip),w+k+slip*(H[2]-p.centreHip[2]),d]
 }
 const base=[H[0]+4.89,H[1]-.74,H[2]+.67,id===5?3.7:2.51]
 let tip
 r.group(6)
 if(id===3){
  const loose=[base,root(17.91,11.47,2.02,2.28),root(18.04,19.42+.41*v,3.62,2.05),
   root(20.83+.31*v,26.45+u,7.66,1.89),
   root(24.37,29.95+.93*u,11.62+.78*v,1.73),root(29.75+.69*u,30.28+.86*u,15.21+.38*v,1.58),
   root(34.13+.76*v,26.9+l,18.94+.69*u,1.47),root(35.21+.49*v,21.26+1.24*l,21.52+.58*u,1.37),
   root(34.78+.42*v,14.09+1.05*l,22.71+.91*u,1.28),root(32.62+.49*v,8.44+1.05*l,23.61+.61*u,1.22),
   root(28.87+.48*v,5.81+1.18*l,24.77+.79*u,1.11)]
  const curled=[base,root(16.43,11.82,2.26,2.25),root(16.36,18.83,5.21,2.06),
   root(15.65,24.61,9.41,1.98),root(11.26,28.25,12.82,1.82),
   root(5.72,29.61,14.15,1.75),root(.14,29.19,15.21,1.69),
   root(-5.63,27.97,15.88,1.62),root(-10.68,25.62,15.58,1.43),root(-14.71,22.11,14.42,1.29),root(-16.72,18.31+1.19*v,11.41,1.12)]
  const pts=loose.map((q,j)=>{
   const m=mix(q,curled[j],tuck)
   m[2]+=sin(tuck*PI)*j*.79
   return m
  })
  tailFlight(p,pts)
  sweep(r,pts,f=>f<.674?1:f<.701?47:f<.736?2:f<.773?47:f<.925?2:28,76)
  tip=pts.at(-1)
 }else if(id===4){
  for(const j of [0,-1,1]){
   if(j&&fan<.07)continue
   const pts=[base,root(17.26,10.67,3.2,2.17),root(16.93+v,17.6+.92*v,7.3,1.97),
    root(14.97+.65*v,23.14+u,11.47,1.87),root(18.83,27.44+.78*u,15.77+v,1.81),
    root(27.63+1.25*u,25.71+u,19.56+.45*v,1.72),
    root(30.82+.84*v,19.21+1.31*l,20.23+v,1.65),
    root(27.24+.86*v,13.76+u,18.47+u,1.62),root(21.75+v,8.19+u,15.33+u,1.55),
    root(21.69+v,2.41+u,15.3+u,1.49),root(24.4+v,2.15+l,21.12+v,1.35),
    root(28.72+v,3.56+1.07*l,25.71+v,1.06)]
   for(let k=1;k<pts.length;k++){
    const f=k/(pts.length-1)
    const th=PI*f,off=j*f
    const out=root(9.01+f*(28.66-2.82*abs(j)),10.36+6*sin(th)+off*10.07+2.74*f*sin(.57*p.stride+3.5*f)-.64*f,2.11+12.65*f+3.74*off,2.13-f*.95)
    pts[k]=mix(pts[k],out,fan)
    if(j)pts[k][3]*=fan*(.46+.33*f)
   }
   tailFlight(p,pts)
   sweep(r,pts,s=>j===1?45:j===-1?47:s<.12?1:s<.21?7:s<.62?1:s<.73?46:s<.9?45:29,56)
   if(!j)tip=pts.at(-1)
  }
 }else{
  // A broad silk plume. The underside rolls through the wave.
  const pts=[base,root(16.96,6.91,3.21,3.39),root(19.08,8.12+v,6.51,4.26),
   root(20.11+v,11.67+u,8.14,4.42),root(22.53+u,19.47+1.41*u,10.22+.74*l,4.43),
   root(26.77+u,24.42+1.63*u,13.21+l,4.91),
   root(32.12+lag,24.58+l,15.18+u,5.32),
   root(34.2+.84*lag,17.65+2.03*l,17.59+.85*v,5.27),
   root(30.32+.67*lag,10.27+1.9*l,18.27+.64*u,4.38),
   root(27.12+lag,5.68+1.9*l,24.64+.77*u,2.56),
   root(26.45+.87*lag,3.56+1.81*l,26.74+u,.72)]
  tailFlight(p,pts)
  plumeFringe(r,p,pts)
  sweep(r,pts,1,60,(s,q,b,n)=>{
   const fold=.42*sin(12*s+.68*l)-.25*n
   if(b>fold+.14||s>.84)return 2
   if(abs(b-fold)<.19)return 45
   if(s>.59&&s<.81&&b<-.31)return 51
   if(s<.55&&s>.11)return 50
   return 1
  })
  tip=pts.at(-1)
 }
 p.tailTip=tip.slice(0,3)
 goldenStar(r,p.tailTip,id===5?4.53:4.23,.17+.26*sin(a+.2),yaw,t)
}


// The coat palette and the wing/lantern palette are separate. The motifs
// follow the head, breast and tail, even when the kitten somersaults.
function crescentHorns(r,P){
 for(const h of BOTH){
  const pts=[[-4.16,-9.07,4.26,3.13],[-5.31,-11.89,4.36,2.63],
    [-5.81,-14.84,4.44,1.82],[-4.92,-17.79,4.12,1.15],[-2.23,-20.16,3.56,.18]]
  const vertices=pts.map(([x,y,z,a])=>[...P(x,y,z*h),a*.756])
  sweep(r,vertices,f=>f<.29?50:f<.39?53:f<.76?51:52,21,(t,u,v,w,k)=>u<-.52&&w*h>.03&&t>.37?52:k)
 }
}
function plumeFringe(r,p,pts){
 const {q}=p
 for(const [k,h] of [[3,1],[4,-1],[6,1],[7,-1],[8,1]]){
  const b=pts[k],a=pts[k-1],c=pts[k+1],r0=b[3]
  const len=hypot(c[0]-a[0],c[1]-a[1])||1
  const X=(c[0]-a[0])/len,Y=(c[1]-a[1])/len
  const pt=(f,g,w,d)=>[b[0]+X*f-Y*g*h,b[1]+Y*f+X*g*h,b[2]+w,d]
  const light=sin(3*q-.41*k)
  sweep(r,[pt(-2.3,r0*.42,.4,1.84),pt(-.35,r0*.8,.58,1.98),pt(1.87,r0+.84,.84,1.49),pt(4.63+.32*light,r0+1.84+.45*light,1.01,.26)],k===4?50:k===7?51:2,12)
 }
}
function bibFringe(r,p,P){
 for(const h of BOTH){
  const L=(x,y,z,s)=>[...P(x,y,z*h),s]
  sweep(r,[L(-1.73,-.37,1.93,2.43),L(-3.83,1.57,3.56,2.32),L(-4.08,4.06,4.42,1.53),L(-4.71,6.46,5.55,.26)],h<0?2:53,14)
  sweep(r,[L(-1.07,-.16,3.09,2.53),L(-1.26,1.32,5.45,1.74),L(-2.57,2.19,7.77,.21)],2,12)
 }
 sweep(r,[[...P(-2,-1,0),2.82],[...P(-4.29,1.16,0),2.64],[...P(-4.57,4.73,0),1.85],[...P(-4.14,7.97,.43),.16]],2,18)
}
function flutter7(s,h){
 // Two doublets of intent: a pair when the star darts up and three
 // strokes on the return. The wrist turns ahead of the vanes.
 const burst=(at,count,dt)=>{
  const phase=(s-at)/dt
  if(phase<=0||phase>=count)return 0
  const e=span(phase,0,.31,count-.43,count)
  const a=phase*TAU
  return e*(sin(a+.11*h)-.118*sin(2*a+.1))
 }
 return burst(1.59,2,.573)+burst(7.31,3,.505)
}

// The whole wing is built in one small local frame. The rolled leading
// edge runs into the longest feather. Three progressively shorter plumes
// show below it, with the same silhouette on the reverse.
const angelRows=[
 // outward distance, centre of section, half height, half thickness
 [[.02,0,.05,.04],[.25,-.06,1.57,.91],[1.12,-.22,3.3,1.89],
  [2.68,-.42,4.57,2.82],[4.38,-.58,5.2,3.26],[6.24,-.75,5.23,3.39],
  [8.57,-1.26,4.5,3.03],[11.06,-1.91,3.51,2.18],[14.5,-2.11,2.82,1.75],
  [18.71,-1.78,2.44,1.37],[21.4,-1.56,2.05,1.09],[22.76,-1.58,1.29,.74],
  [23.19,-1.72,.54,.33],[23.29,-1.72,.033,.03]],
 [[4.32,1.18,.05,.06],[6.21,.82,1.16,1.23],[8.35,.48,2.78,2.13],
  [11.89,.62,2.64,2],[15.71,1.12,2.19,1.61],[18.45,1.52,1.74,1.19],
  [19.47,1.51,1.15,.74],[19.86,1.43,.38,.27],[19.9,1.43,.025,.03]],
 [[3.34,2.34,.03,.06],[4.41,2.31,1.25,1.39],[6.47,2.22,2.61,2.27],
  [9.59,2.43,2.83,1.99],[12.32,3.06,2.35,1.72],[14.84,3.59,1.78,1.16],
  [15.76,3.57,1.1,.75],[16.05,3.46,.48,.32],[16.12,3.42,.02,.03]],
 [[1.53,1.56,.03,.04],[2.44,2.25,1.43,1.13],[4.23,3.19,2.47,2.12],
  [6.43,4.21,2.46,1.94],[9.07,4.89,2.12,1.5],[10.86,5.23,1.53,1.04],
  [11.61,5.19,.86,.57],[11.81,5.09,.03,.034]]
]
// One tapering groove winds from the heart towards the feather seam.
// Use the same relief and pigment coordinates on the two sides.
function coilRelief(u,v){
 const x=u-5.16,y=v+.6
 const rho=hypot(x,y),a=Math.atan2(y,x)+4.29
 const th=clamp(a+TAU*Math.round(((rho-.21)/.486-a)/TAU),0,8.69)
 const q=.21+.486*th
 return hypot(q*cos(th-4.29)-x,q*sin(th-4.29)-y)
}
function angelMesh(){
 return angelRows.map((data,j)=>{
  const count=j?23:68,radial=j?14:40
  const rings=[]
  for(let i=0;i<=count;i++){
   const [u,m,b,d]=curve(data,i/count),ring=[]
   for(let k=0;k<radial;k++){
    const a=k*TAU/radial,co=cos(a),sn=sin(a),v=m+b*co
    const depth=sn*d
    const groove=j||u>10.2?6:coilRelief(u,v)
    const relief=(.37*ramp(groove,.01,.69)-.27)*ramp(abs(sn),.37,.79)
    ring.push([u,v,depth+(sn>0?relief:-relief),co])
   }
   rings.push(ring)
  }
  return rings
 })
}
const foldedVanes=angelMesh()
// The small devil's wings. Three scalloped panels share four curved ribs;
// u runs out from the shoulder, v points down, w gives the skin its camber.
function cometMesh(){
 const wrist=[10.98,-12.68]
 const fingers=[
  [[10.18,-5.31],[6.72,-2.72],[1.04,.31]],
  [[12.18,-7.44],[9.06,-.56],[9.23,4.03]],
  [[15.53,-9.26],[16.73,-3.67],[18.08,2.14]],
  [[18.87,-11.75],[24.96,-5.79],[26.67,.31]]
 ]
 const ribs=(i,t)=>{
  const [A,B,C]=fingers[i],a=1-t
  return wrist.map((u,j)=>a*a*a*u+3*t*a*(a*A[j]+t*B[j])+t*t*t*C[j])
 }
 const vertices=[],faces=[]
 function vertex(...a){vertices.push(a);return vertices.length-1}
 function bridge(prev,ring,paint,loop=false){
  if(!prev)return
  for(let j=0;j<ring.length-(loop?0:1);j++){
   const k=(j+1)%ring.length
   faces.push([prev[j],ring[j],prev[k],paint],[ring[j],prev[k],ring[k],paint])
  }
 }
 const step=16,across=12
 const scoop=[[1.18,-3.03],[-.36,-4.93],[-2.07,-4.07]]
 for(let i=0;i<3;i++){
  const paint=(s,t)=>{
   if(t>.954)return 54
   if(t>.897)return 55
   const arch=4*s*(1-s)
   const light=.12+.13*(1-s)+.56*arch+.24*t-.031*i
   return light<.19?55:light<.47?56:light<.81?57:58
  }
  let first
  for(const side of BOTH){
   let prev
   for(let j=0;j<=step;j++){
    const t=j/step,A=ribs(i,t),B=ribs(i+1,t),row=[]
    for(let l=0;l<=across;l++){
     const s=l/across,arch=4*s*(1-s),fold=arch**1.19*t*t*(i===0?1:t)
     const u=lerp(A[0],B[0],s)+fold*scoop[i][0]
     const v=lerp(A[1],B[1],s)+fold*scoop[i][1]
     const thick=lerp(.74,.08,t)+.91*arch*sin(PI*t)
     row.push(vertex(u,v,thick*side,s,t,1))
    }
    bridge(prev,row,paint)
    prev=row
   }
   if(first)bridge(first,prev,54)
   first=prev
  }
 }
 // Taper smoothly all the way to the three trailing tips. The inboard
 // rib ends in a short rounded base that hovers just clear of the fur.
 const enamel=(t,v,d)=>v>.28?54:d>.965?58:v<-.52?59:55
 const seam=(t,n,d)=>n>.46?54:d>.974&&t<.59?57:54
 for(let i=0;i<4;i++){
  let prev
  const outer=i===0||i===3
  for(let j=0;j<=step+2;j++){
   const t=min(j/step,1),[u,v]=ribs(i,t)
   const a=ribs(i,max(0,t-.01)),b=ribs(i,min(1,t+.01))
   const L=hypot(b[0]-a[0],b[1]-a[1])
   const dx=(b[0]-a[0])/L,dy=(b[1]-a[1])/L
   const radius=i===0?1.23-.29*t:lerp(outer?1.26:.74,.18,ramp(t,.53,1))
   const end=max(0,j-step)*PI/4
   const r=radius*cos(end),extra=(i===0?radius:.65)*sin(end),row=[]
   for(let l=0;l<12;l++){
    const arg=l*TAU/12,n=cos(arg),d=sin(arg)
    row.push(vertex(u+extra*dx-r*dy*n,v+extra*dy+r*dx*n,r*d*1.39,t,dx*n,abs(d)))
   }
   bridge(prev,row,outer?enamel:seam,true)
   prev=row
  }
 }
 // A swept tip carries the upper contour continuously beyond the joint.
 let prev
 for(let j=0;j<=8;j++){
  const t=j/8,row=[],radius=2.09*(1-t)**1.06+.08
  for(let k=0;k<12;k++){
   const a=TAU*k/12
   row.push(vertex(wrist[0]+.53-2.5*t*t+radius*cos(a),wrist[1]+1.35-6.4*t,1.34*radius*sin(a),t,cos(a),abs(sin(a))))
  }
  bridge(prev,row,(t,n,d)=>n>.36?54:n<-.51?59:d>.95?58:55,true)
  prev=row
 }
 return {vertices,faces}
}
const cometWing=cometMesh()


function wingPair(r,p,t,yaw,rings){
 const {id,tuck,run,leap,fan,q}=p
 const night=id===4,petal=id===5
 p.wingAnchors=[]
 p.beats=[]
 r.group(11)
 for(const h of BOTH){
  const drift=.26*sin(2*q+.3*h)
  const beat=flutter7(p.sec,h),flex=flutter7(p.sec-.068,h)
  const buff=.49*beat+.51*flex
  const [sx,sy,sz]=p.shoulder
  const si=sin(yaw),cc=cos(yaw),front=si*si,profile=cc*cc
  const bank=4*front*profile,near=cc*si*h
  const reach=near*2
  const [cx,cy]=r.project(...p.shoulder)
  const [,ty]=r.project(...p.tailTip)
  const edgeOn=profile*profile
  const tailLift=clamp(11.6-(ty-cy),0,9.15)*(.56*front**6+.165*bank)
  const handLift=h<0?(p.play.hop+p.play.lift+.37*p.play.flick)*(1-p.own):0
  const bend=.31+.79*profile+.4*reach+.117*front**4-.267*max(0,-reach)**2
  const cs=cos(bend),sn=sin(bend)
  const spanSize=night?.927:petal?.931:.94
  const pitch=(-.083+.256*front**4-.029*max(0,-reach))+.223*beat+.023*sin(q*2+.61*h)-.043*run+.042*tuck+.13*handLift
  const height=1.34-3.51*edgeOn+.74*front-1.11*tailLift
              -4.03*handLift*(1-front**4*.25)+3.87*h*cc*profile+1.72*reach
              +.31*p.inertia(.18,h)+.25*buff+.13*cos(2*q+.34*h)
  const base0=sx+8.41*profile+3.02*front-1.43*bank+2.14*reach+.11*drift
  const side0=sz+h*(10.92-3.62*profile-3.45*reach+.34*drift)
  // Work in the same inclined view as the body. A bank moves the two
  // shoulders in depth as well as height, so compensate for the tilt.
  const upScale=r.project(sx,sy+1,sz)[1]-cy
  const baseY=sy+(cy+height-r.project(base0,sy,side0)[1])/upScale
  const dx=cc*(base0-sx)+si*(side0-sz)
  const hx=si*h
  const side=hx>0?1:-1,d=cc>0?1:-1
  const move=place(p.head,p.turn)
  // Analytic envelope around the nape and cheek tufts. The wing banks
  // around this curve as a single volume, never sliding across the eyes.
  const buffer=1.87+.76*edgeOn+(.54+(petal?.19:0))*max(0,-reach)-.093*max(0,reach)+.658*front**6+.34*handLift,R=5.16
  function fit(sign){
   let edge=5
   function touch(point,rad){
    const [x,y]=r.project(...point)
    const dy=y-cy-height
    const l=rad+R+buffer
    if(abs(dy)<l)edge=max(edge,sign*(x-cx)+sqrt(l*l-dy*dy)-R)
   }
   // Follow the edge of the chest at the height of the rolled root.
   // Project the tangent of each cross-section, rather than wrapping a
   // sphere around the old wider shoulder. The feather frame is unchanged.
   // In profile the shoulder advances furthest on the running stroke.
   // At oblique angles allow for the different depths of the bib fur.
   const shoulderPad=(.975+1.15*run*profile)*max(0,h*cc)
   const bibPad=(.83+(petal?.09:0)-.38*tuck-.56*run)*max(0,reach)
   const depthPad=.09+shoulderPad+bibPad
   for(const [X,Y,Z,A,B] of rings){
    const d=sign/hypot(A*cc,B*si)
    touch([X+d*cc*A*A,Y,Z+d*si*B*B],depthPad)
   }

   touch(move(-.69,-.27,0),9.6)
   touch(move(-4.55,.27,0),6.19)
   for(const j of BOTH){
    touch(move(2.61,.24,j*5.14),6.27)
    touch(move(2.55,1.2,j*14.01),.34)
    touch(move(2.39,3.9,j*13.25),.31)
    touch(move(.65,3.69,j*10.72),2.16)
    touch(move(.38,-6.21,j*8.22),2.77)
    touch(move(.25,-10.71,j*9.44),2.59)
    touch(move(1.45,-13.81,j*10.83),2.34)
    touch(move(.54,-10.68,j*10.51),2.82)
   }
   return (edge+.18*h*cc*profile)*sign
  }
  const wash=ramp(abs(si),.41,.745)
  const turn=1-ramp(abs(si),.19,.44)
  // The nearer wing clears the shoulder throughout a full orbit. Only
  // the far wing can pass behind the silhouette on its way to profile.
  const shift=side===d ? fit(d)-dx : wash*(fit(side)-dx)+turn*(fit(d)-dx)
  const baseX=base0+cc*shift,baseZ=side0+si*shift
  // Drift above the shoulders after the kitten folds onto its side.
  const liftOff=p.fall||0
  const hover=([x,y,z])=>{
   if(!liftOff)return [x,y,z]
   const dx=x-baseX,dz=z-baseZ
   return [lerp(baseX,1+profile*(8.6+2.8*h),liftOff)+dx,
    lerp(baseY,-8.47+3.76*profile*h-.54*p.land,liftOff)+y-baseY,
    lerp(baseZ,h*9.12,liftOff)+dz]
  }
  p.wingAnchors.push(hover([baseX,baseY,baseZ]));p.beats.push(beat)
  if(night){
   // Use the same anchor, beat, camber and fall transform as the two
   // feathered individuals. Only the local sections change.
   // A soft return at the ends of the fingers lets the trailing
   // scallops clear Comet's raised tail on the downward stroke.
   const curl=ramp(-min(beat,flex),0,.96)
   const skin=cometWing.vertices.map(([u,v,w,l,m,n])=>{
    const tilt=pitch+ramp(u,3,23)*.143*(flex-beat)+.082*curl*ramp(u,3,16)
    const a=sin(tilt),b=cos(tilt),X=spanSize*(u-3.13)
    const spring=curl*ramp(u,6,16)*ramp(v,-5,2)
    const out=3.13+X*b+v*a-1.71*spring,up=v*b-X*a-.86*spring
    const depth=w+.004*(u-6.3)**2-.019*(v+1)**2
    const pos=[baseX+sn*out+cs*depth,baseY+up,baseZ+h*(cs*out-sn*depth)]
    return [...(liftOff?hover(pos):pos),l,m,n]
   })
   for(const [a,b,c,paint] of cometWing.faces)r.tri(skin[a],skin[b],skin[c],paint)
   continue
  }

  const hue=46

  function draw(row,j){
   const N=row[0].length
   const ink=(u,v,c)=>{
    if(j===0&&u<10.35){
     const arc=coilRelief(u,v)
     if(arc<.495)return hue
     if(arc<.73)return 45
    }
    const pos=u/angelRows[j].at(-1)[0]
    if(pos>(j?.913:.914)+.038*c)return c>.48?45:47
    if(c>.84)return 46
    if(c>.57)return 45
    if(c<-.38)return 48
    return 44
   }
   let prev
   for(const line of row){
    const u=line[0][0],f=ramp(u,3,23)
    const tilt=pitch+f*.143*(flex-beat)
    const a=sin(tilt),b=cos(tilt)
    const X=spanSize*(u-3.13),bowl=.004*(u-6.3)**2
    const ring=line.map(([s,v,w,c])=>{
     const out=3.13+X*b+v*a,up=v*b-X*a
     const depth=w+bowl-.032*(v+1)*(v+1)
     const vtx=[baseX+sn*out+cs*depth,baseY+up,baseZ+h*(cs*out-sn*depth)]
     return [...(liftOff?hover(vtx):vtx),s,v,c]
    })
    if(prev)for(let k=0;k<N;k++){
     const l=(k+1)%N
     patch(r,prev[k],ring[k],prev[l],ring[l],ink)
    }
    prev=ring
   }
  }
  for(let j=3;j>=0;j--)draw(foldedVanes[j],j)
 }
}
function flyingCat(r,p,t,yaw){
 const world=r
 const {id,x,y,w}=p
 r.group(10)
 const contact=p.scene==='defeat'?ramp(p.u,1.14,2.01):0
 if(!p.arena&&contact){
  // Lower the air gap beneath the kitten as the shoulder meets the ground.
  r.ball(x-.72-3.6*contact,40.32-12.59*contact,w+3.34*contact,11.41+6.36*contact,.31,6.4+2.95*contact,0,null,axis(.72*contact))
 }else if(!p.arena)r.ball(x-.72,40.32,w,11.41-.24*p.hop,.31,6.4-.08*p.hop,0)
 r=stageRig(world,p)
 starTail(r,p,t,yaw)
 const rings=trunkRings(p)
 wingPair(p.scene==="defeat"?world:r,p,t,yaw,rings)
 r.group(1)
 mantle(r,p,rings)
 for(const leg of p.legs)softLimb(r,p,leg)
 starlitHead(r,p,t)
 starDance(world,p,t,yaw)
}

// Each control ring belongs to the chest and hip line. Shape the breast
// and back separately so the shoulder blade doesn't form a second dome.
function trunkRings(p){
 const {pelvis:H,shoulder:S,id,run,tuck,a}=p
 const b=id===4?-.32:id===5?.15:.18
 const breath=.16*sin(a-.5)+.29*tuck
 const reach=.65*run
 const row=(f,dy,sternum,spine,halfZ)=>[
  lerp(S[0],H[0],f)+(spine-sternum)*.5,
  lerp(S[1],H[1],f)+dy,
  lerp(S[2],H[2],f),(sternum+spine)*.5,halfZ]
 return [
  row(0,-10.23,5.28,-4.94,.37),
  row(0,-8.48,7.15,-.07,3.22),
  row(0,-6.79,7.91,1.34,4.58),
  row(0,-4.81,7.18,2.31,5.52),
  row(0,-2.38,5.99,3.2+.4*b,6.28+.63*b),
  row(0,0,5.28+.7*b,4.08+.65*b,6.92+.8*b),
  row(.19,0,5.38+b,5.28+.84*b+.29*reach,7.11+b),
  row(.42,0,6.28+b-.7*breath,6.48+b+.46*reach,6.71+b),
  row(.64,0,6.78+b-breath,7.45+b+.35*reach,6.62+b),
  row(.83,0,7.06+b-.4*breath,7.64+b+.11*reach,7.08+b),
  row(1,0,7.13+b,7.13+b,7.23+b),
  row(1,2.75,6.63,6.27,6.83),
  row(1,4.63,5.46,4.56,5.23),
  row(1,6.01,3.04,1.92,2.69),
  row(1,6.35,.67,-.53,.09)]
}
function mantle(r,p,shape=trunkRings(p)){
 const {x,y,id,shoulder:S}=p

 let prev=[]
 const n=32,m=36
 for(let i=0;i<=m;i++){
  const v=i/m,f=(14*v-1)/13,[X,Y,Z,A,B]=curve(shape,v)
  const ring=[]
  for(let j=0;j<n;j++){
   const angle=j*TAU/n
   ring.push([X-A*cos(angle),Y,Z+B*sin(angle)])
  }
  if(i)for(let j=0;j<n;j++){
   const k=(j+1)%n,theta=(j+.5)*TAU/n
   let ink=1
   if(id===4)ink=dustPattern(.78*(ring[j][0]-x)-4,.81*(ring[j][1]-y),sin(theta)*9.5)
   if(cos(theta)>.52+.165*sin(9*f+.74)-.075*cos(6*theta)&&f>.16)ink=2
   if(p.coat===2&&ink!==2){
    if(cos(theta)<-.24&&f>.61+.052*sin(theta*2)&&f<.88+.06*cos(theta))ink=61
    if(sin(theta)>.29&&f>.39+.055*cos(4*theta)&&f<.67+.03*cos(4*theta))ink=60
    if(sin(theta)<-.34&&f>.18+.087*sin(theta*3)&&f<.48+.04*cos(theta))ink=60
   }
   patch(r,prev[j],prev[k],ring[j],ring[k],ink)
  }
  prev=ring
 }
 // Keep the short fur on the sternum within the breast line. It is
 // nestled behind the two existing forelegs, with no change to their rig.
 const bib=place([S[0]-2.68,S[1]+1.82,S[2]],axis(0,.15))
 r.ball(...bib(0,0,0),2.87,4.81,5.26,1,(u,b,n)=>b>-.19+.16*cos(n*9)&&u<.26?2:1,axis(0,.15))
 if(id===5)bibFringe(r,p,bib)
 for(const h of BOTH){
  const tuft=(pts,m)=>sweep(r,pts.map(([a,b,c,d])=>[...bib(a,b,c*h),d]),m,8)
  tuft([[-.52,-.61,3.47,1.8],[-1.17,.86,4.57,1.32],[-1.28,2.6,5.82,.18]],2)
  if(id===5)tuft([[-.64,-1.69,4.16,1.81],[-.92,-.55,5.74,1.34],[-1.47,-.41,7.91,.24]],2)
 }
}

function softLimb(r,p,g){
 const {top,knee,wrist,end,front,side}=g
 const {id}=p
 // A tube with a directed cross-section at each joint. Its end actually
 // enters the metapodial arch; there is no sphere representing the foot.
 const s=id===4?-.11:id===5?.12:0
 const section=(a,b,t,x,y,z,A,B)=>{const c=mix(a,b,t);return [c[0]+x,c[1]+y,c[2]+side*z,A+s,B+s]}
 const thigh=section.bind(null,top,knee),shin=section.bind(null,knee,wrist),shaft=section.bind(null,wrist,end)
 const profile=front?[
  thigh(-.18,0,0,-.49,1.41,1.6),thigh(.06,0,0,0,3.33,3.03),thigh(.48,.14,0,.1,3.06,2.71),
  thigh(.87,.28,0,.07,2.65,2.47),shin(.06,.23,0,0,2.53,2.33),shin(.41,-.07,-.11,.09,2.48,2.12),
  shin(.77,0,0,0,2.07,1.94),shaft(0,-.13,0,0,1.93,1.9),shaft(.42,-.1,0,0,2.05,2.13),
  shaft(.79,0,0,0,1.94,2.18),shaft(1,0,0,0,1.15,1.45)]:
 [thigh(-.61,.27,0,-.78,1.39,1.41),thigh(-.19,0,0,-.07,4.21,3.8),
  thigh(.18,-.36,.09,.21,4.87,3.95),thigh(.58,-.24,0,.36,4.35,3.55),
  thigh(.93,-.08,.06,.31,3.38,2.94),shin(.17,.13,-.13,.13,3.11,2.66),
  shin(.54,.26,-.41,.03,2.56,2.19),shin(.91,.15,0,0,1.97,1.84),
  shaft(.13,.35,.17,0,1.9,1.73),shaft(.49,.11,.09,.06,1.68,1.69),
  shaft(.85,0,0,0,1.94,2.19),shaft(1,0,0,0,1.25,1.67)]
 r.group(1)
 const steps=front?19:24,n=14
 let prev
 for(let j=0;j<=steps;j++){
  const t=j/steps,lo=curve(profile,max(0,t-.065)),hi=curve(profile,min(1,t+.065))
  const a=Math.atan2(hi[0]-lo[0],hi[1]-lo[1])
  const [x,y,z,A,B]=curve(profile,t)
  const ring=[]
  for(let i=0;i<n;i++){
   const q=i*TAU/n
   ring.push([x+A*cos(q)*cos(a),y-A*cos(q)*sin(a),z+B*sin(q)])
  }
  if(prev)for(let j=0;j<n;j++){
   const k=(j+1)%n
   const m=t>(front?.697:.82)+.043*cos(j*TAU/n*3)?2:
    id===4&&t<.42?dustPattern(j*1.3,10*t,side*4):1
   patch(r,prev[j],prev[k],ring[j],ring[k],m)
  }
  prev=ring
 }
 kittenFoot(r,p,g)
}

// U goes out to the toes, V down through the pads and W across the paw.
// The carpus can roll without rotating the entire forelimb. Five digits
// in front, one of which sits up and back, and four on the hind paw.
function kittenFoot(r,p,g){
 const {end,front,side:h,tilt,roll,splay,claw}=g
 const R=axis(splay,tilt,roll),local=place(end,R)
 const F=front?1:.975,wide=front?1:.952
 const P=(u,v,b)=>local(-u*F,v*F,b*wide)
 const N=front?16:14
 const ring=(sections,n,paint)=>{
  let prev
  for(const [u,y,z,dy,dz] of sections){
   const row=[]
   for(let j=0;j<n;j++){
    const q=j*TAU/n,V=y+dy*cos(q),W=z+dz*sin(q)
    row.push([...P(u,V,W),u,V,W])
   }
   if(prev)for(let j=0;j<n;j++){
    const k=(j+1)%n
    patch(r,prev[j],prev[k],row[j],row[k],paint)
   }
   prev=row
  }
 }
 r.group(2)
 // A low wedge, narrow above the wrist and broad and slightly cupped at
 // the base of the toes. Pads are pigment on the sole, never on the back.
 ring([[-3.56,-.17,0,.32,.37],[-2.95,-.19,0,1.59,1.75],
   [-2.15,-.11,0,2.01,2.51],[-1.25,-.09,0,2.16,2.99],
   [-.23,-.06,0,2.16,3.48],[.93,-.15,0,1.96,3.58],[1.8,-.12,0,1.82,3.33],
   [2.19,.21,0,1.16,2.07],[2.5,.18,0,.08,.12]],N,(u,v,z)=>{
    if(v>.91&&u> -2.22&&u<.72){
     const a=(u+.72+.26*cos(3.64*z))**2/1.24+z*z/4.4
     if(a<1)return a<.73?6:16
    }
    if(p.id===5&&front&&v<-.75){
     if(isStar(z,u+.52,2.55))return 28
     if(isStar(z,u+.52,2.98))return 31
    }
    return 2
   })
 const tips=[]
 for(let d=0;d<4;d++){
  const b=d-1.5,outer=abs(b)>1
  const dc=b*(1.775+.18*claw),drop=outer?.17:0
  const len=(outer?3.31:3.93)+.19*claw-(b*h>0?.13:0)
  const paint=(u,v,z)=>{
   const w=(z-dc)/(outer?.67:.74)
   if(v>1.02&&w*w+(u-(len-1.15))**2/.71<1)return 16
   if(u>1.84&&v<-.57&&abs(z-dc)>.79&&abs(z)<2.46)return 7
   return 2
  }
  ring([[.29,-.62,.87*dc,.85,.66],[1.13,-.28,.93*dc,1.77-drop,1.09],
   [len*.51,-.079+drop,dc,1.96-drop,1.097],[len*.72,.08+drop,dc,1.79-drop,1.015],
   [len-.37,.31+drop,dc,1.25-drop,.871],[len,.39+drop,dc,.55,.47],
   [len+.065,.41+drop,dc,.035,.027]],10,paint)
  tips.push(P(len,.34+drop,dc))
  if(claw>.01){
   // A small curved nail emerges from the slit, never through the pad.
   const L=(outer?1.1:1.43)*claw
   ring([[len-.63,-.33+drop,dc,.48,.44],[len-.094,-.18+drop,dc,.36,.35],
     [len+.61*L,-.095+drop+.13*claw,dc,.31*claw,.255*claw],
     [len+L,.04+drop+.56*claw,dc,.048,.055]],7,(u,v,z)=>v>.18+drop?10:u<len-.01?7:15)
  }
 }
 g.tips=tips
 if(front){
  const z=-h*1.82
  ring([[-3.16,.32,z,.25,.28],[-2.61,.51,1.14*z,.79,.65],
    [-1.91,.75,1.22*z,.82,.62],[-1.39,.92,1.21*z,.15,.24]],8,2)
 }
}


const studies=[null,null,null,
 {name:'星だっこ',action:'星を抱いて眠る',duration:5.66,key:3.27},
 {name:'ほうき星',action:'三つ尾で駆ける',duration:3.3,key:1.42},
 {name:'星あし',action:'星を踏んで跳ぶ',duration:3.72,key:2.44}
]
const scenes=Object.freeze({attack:{title:'攻撃',duration:2.72},defeat:{title:'敗北',duration:3.36}})
const sceneTime=(id,scene)=>scenes[scene]?.duration??studies[id].duration
const contactTimes=[null,null,null,...[3,4,5].map(()=>({point:[-27,10,-9]}))]
function calibrateTap(){
 for(const id of [3,4,5]){
  let lo=2.6,hi=5.3
  for(let i=0;i<27;i++){
   const t=(lo+hi)/2
   if(playTime(t,id)<3.846)lo=t
   else hi=t
  }
  const p=floatPose(id,hi,-1),paw=p.legs[0]
  const pad=place(paw.end,axis(paw.splay,paw.tilt,paw.roll))(-3.03,1.34,.04)
  contactTimes[id]={point:[pad[0]-.12,pad[1]+5.77,pad[2]],sec:hi}
 }
}
const flipAt=t=>TAU*ramp(t,.368,1.414)
function battlePose(p){
 const {u,scene}=p
 if(scene==='attack'){
  p.compact=span(u,.08,.56,1.18,1.53)
  p.thrust=span(u,1.167,1.43,1.59,1.986)
  p.low=2.39*span(u,0,.193,.22,.442)
  p.ears+=p.compact*1.34
  p.blink=max(p.blink,span(u,.37,.563,.91,1.088))
  p.smile=lerp(p.smile,.94,p.thrust)
 }else{
  p.transfer=ramp(u,.235,1.06)
  p.tuck=ramp(u,.43,1.52)
  p.blink=max(p.blink,ramp(u,1.01,1.32))
  p.ears+=1.25*p.tuck
  p.smile=lerp(p.smile,.07,p.transfer)
 }
}
function battleTilt(p){
 const {u,scene}=p
 if(scene==='attack'){
  p.nod+=.29*p.compact-.13*p.thrust
  p.roll-=.11*p.compact
  p.gaze[0]-=.47*p.own
  p.gaze[1]+=.4*p.compact-.51*p.thrust
 }else{
  p.nod+=.28*p.transfer
  p.roll+=.11*p.transfer
  p.gaze[0]+=.24*p.transfer
  p.gaze[1]+=.62*p.transfer
 }
}
// The delayed tail is solved in polar coordinates in the plane of the flip.
// No tip cuts across the body or travels along a straight chord through the cat.
function tailFlight(p,points){
 if(p.scene==='gesture')return
 const {u,tuck}=p
 const attack=p.scene==='attack'
 const amount=attack?span(u,.04,.51,1.43,2.12):tuck
 if(amount<=0)return
 const b=points[0],first=Math.atan2(b[1],b[0])
 for(let k=1;k<points.length;k++){
  const v=points[k],f=k/(points.length-1)
  if(attack){
   const drag=flipAt(u)-flipAt(u-.243*f*(1+.07*(p.id-4)))
   const a=first-.67*f+.23*sin(PI*f)+drag
   const len=hypot(b[0],b[1])+18.44*(1-(1-f)**1.78)
   const rho=lerp(hypot(v[0],v[1]),len,amount)
   const theta=lerp(Math.atan2(v[1],v[0]),a,amount)
   v[0]=rho*cos(theta)
   v[1]=rho*sin(theta)
   v[2]=lerp(v[2],b[2]+10.74*f+2.58*sin(PI*f),amount)
  }else{
   const a=PI*f*1.155
   v[0]=lerp(v[0],b[0]+11.3*sin(a)-6.75*f,amount)
   v[1]=lerp(v[1],b[1]+10.82*(1-cos(a))+2.21*f,amount)
   v[2]=lerp(v[2],b[2]+3.12*sin(PI*f)+1.24*f+.44*sin(5.4*f),amount)
  }
 }
}
function composeFrame(B,V){
 const out=[]
 for(let j=0;j<9;j+=3)for(let k=0;k<3;k++)out.push(B[k]*V[j]+B[k+3]*V[j+1]+B[k+6]*V[j+2])
 return out
}
// Transform true joint meshes, surface ink coordinates and ellipsoid axes
// before depth testing. The light and the floor shadow stay in world space.
function stageRig(r,p){
 if(p.scene==='gesture')return r
 const {u}=p
 let mat,offset,slide
 if(p.scene==='attack'){
  const recoil=span(u,1.47,1.61,1.64,1.91)
  p.flip=flipAt(u)
  p.air=span(u,.21,.72,1.054,1.46)
  const dx=1.3*span(u,.05,.226,.249,.45)+4.95*span(u,.32,.64,1.192,1.445)-3.47*p.thrust+1.61*recoil
  offset=[dx,-3.06*p.air-1.95*p.thrust,0]
  mat=axis(0,p.flip,.118*sin(p.flip))
 }else{
  const fall=ramp(u,1.14,2.01),land=span(u,1.93,2.04,2.06,2.32)-.38*span(u,2.17,2.35,2.38,2.75)
  p.fall=fall
  p.land=land
  offset=[-1.17*fall,15.64*fall+.47*land,0]
  mat=axis(-.624*fall,-.117*fall+.055*land,1.514*fall+.08*land)
 }
 const move=place(offset,mat)
 p.offset=offset;p.rotation=mat
 p.world=v=>move(...v)
 const turn=v=>{const a=move(v[0],v[1],v[2]);if(v.length>3)a.push(v[3],v[4],v[5]);return a}
 return {
  group:r.group,project:r.project,
  ball(x,y,z,a,b=a,c=a,ink=1,paint=null,frame=ID){
   r.ball(...move(x,y,z),a,b,c,ink,paint,composeFrame(mat,frame))
  },
  tri(v,w,b,ink){r.tri(turn(v),turn(w),turn(b),ink)}
 }
}
function lineOfSight(p,t){
 let theta=-TAU*p.play.cat
 if(p.u<0||p.own===0)return theta
 if(p.own===1)return 0
 const edge=t-p.u+(p.u>.49?sceneTime(p.id,p.scene):0)
 const base=playTime(((edge%12)+12)%12,p.id)
 const anchor=ramp(base,6.16,8.98)
 // Return to the nearest full turn, including clips started mid-orbit.
 if(anchor>.5)theta+=TAU
 return theta*(1-p.own)
}


calibrateTap()

// Palette changes never write into the model's shared tables. Preserve the
// canonical creams, blue-black and calico, including the devil's horn ink.
const fur53=['201f32','fff2d8','ffcb65','eb7064','69cfba','a5cf7e','a59af2','7fc4ee','f3a1bf','d58b55'].map(rgb)
const swatch53=new Map()
function palette53(id,style){
 const {coat,c,d}=style,key=1000*id+100*coat+c*10+d
 if(swatch53.has(key))return swatch53.get(key)
 const a=palettes[id].slice(),white=rgb('fffdf4'),black=palettes[4],calico=palettes[5]
 if(c===0){
  a[1]=black[1];a[2]=black[2];a[7]=black[7];a[10]=black[10]
 }else if(c!==1||id===4){
  a[1]=fur53[c];a[2]=mix(a[1],white,.59)
  a[7]=mix(a[1],rgb('653b76'),.34);a[10]=mix(a[1],rgb('cf7596'),.4)
 }
 if(id===5&&c===0)a[12]=rgb('ffdfec') // the closed-eye crescent needs contrast on charcoal
 if(coat===1){
  // White-to-white must still have a readable parted hood and bib.
  if(c===1){a[1]=rgb('958399');a[7]=rgb('c3acc1')}
  a[2]=white
 }
 if(coat===2){
  if(id!==5||c!==1)a[2]=white
  a[60]=c===9?rgb('ebc784'):calico[50]
  a[61]=c===0?rgb('9b8297'):calico[51]
 }else if(id===5){
  a[50]=mix(a[1],a[7],.26);a[51]=mix(a[1],a[7],.61)
 }
 if(id===5&&c!==1){a[52]=mix(a[1],a[7],.76);a[53]=mix(a[1],a[2],.77)}
 if(d!==2){
  const glow=fur53[d]
  a[28]=glow;a[29]=mix(glow,white,.41);a[30]=mix(glow,white,.72)
  a[31]=mix(glow,rgb('6e385c'),.42)
 }
 swatch53.set(key,a)
 return a
}
const batches53=new WeakMap()
function draw(cv,N,yaw,style,frame,quiet){
 let r=batches53.get(cv)
 if(!r||r.N!==N||cv.width!==N||cv.height!==N){
  r=surface(cv,N)
  batches53.set(cv,r)
 }
 const id=3+style.kind,F=frame||{},mode=F.mode||0
 const progress=clamp(F.p||0),arena=!!F.arenaPose
 let scene='gesture',u=-1,t=F.t||0
 if(mode===3){
  scene='attack'
  // Synchronise the forward roll and the star with the single impact.
  const h=F.hit53||.63
  u=progress<h?1.85*progress/h:1.85+.87*(progress-h)/(1-h)
  t=u
 }else if(mode===5){
  scene='defeat'
  u=progress*scenes.defeat.duration
  t=min(u,2.94)
 }else if(mode===2&&!quiet){
  u=progress*studies[id].duration;t=u
 }else if(mode===4){
  t=.18+progress*.46
 }else if(quiet)t=.33
 if(quiet&&mode===3){t=0;scene='gesture';u=-1}
 const p=floatPose(id,t,u,scene)
 p.coat=style.coat;p.black53=style.c===0;p.arena=arena
 p.relay=!!(arena&&F.skill53===163)
 p.holdStar=!!(arena&&F.skill53!=null&&F.skill53!==163)
 const angle=yaw-lineOfSight(p,t)
 r.begin(id,angle,1,.251,style)
 flyingCat(r,p,t,angle)
 r.shade(F.flash22||0,p)
}
global.EmoStar53=Object.freeze({draw})
})(globalThis)

