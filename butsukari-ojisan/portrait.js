/* Ojisan / identity-preserving portrait rig.
   The cap & intersecting sphere are replaced by a single closed, flow-mapped scalp.
   Shares maps among actors; no per-frame baking, particles or transparent hair cards. */
const Portrait=(()=>{
const {PI,sin,cos,abs,sqrt,exp,max,min}=Math, lim=t=>max(0,min(1,t))
function smooth(lo,hi,x){let a=lim((x-lo)/(hi-lo));return a*a*(3-2*a)}
const lerp=(a,b,x)=>a+(b-a)*x
const sq=x=>x*x,G=(x,s)=>exp(-sq(x/s))
const deg=u=>{let a=abs(u-.5);return Math.sign(u-.5)*(a<.3?a*4.6:1.38+(a-.3)*(PI-1.38)*5)}
const profile=[// y, side radius, face depth, back depth, nose
 [-.350,.086,.043,.073,0],[-.308,.087,.049,.085,0],[-.276,.086,.057,.092,0],
 [-.251,.085,.062,.098,0],[-.232,.085,.064,.102,0],[-.216,.085,.066,.103,0],
 [-.205,.086,.071,.104,0],[-.198,.086,.080,.105,0],[-.192,.087,.095,.106,0],
 [-.186,.088,.112,.107,0],[-.181,.089,.130,.108,0],[-.174,.09,.142,.109,0],
 [-.166,.094,.148,.111,0],[-.156,.098,.151,.113,0],[-.145,.103,.152,.115,0],[-.127,.114,.148,.119,.000],
 [-.112,.12,.152,.122,.000],[-.098,.127,.156,.128,0],[-.081,.130,.159,.138,0],
 [-.067,.132,.157,.146,.003],[-.058,.133,.157,.151,.019],
 [-.051,.134,.159,.155,.038],[-.042,.135,.159,.158,.043],[-.029,.136,.159,.162,.04],
 [-.014,.138,.158,.166,.035],[.000,.139,.155,.172,.030],
 [.018,.138,.155,.178,.021],[.033,.137,.156,.182,.013],[.045,.138,.16,.185,.009],
 [.055,.139,.164,.187,.005],[.066,.14,.166,.189,.001],[.082,.142,.163,.191,0],
 [.099,.142,.159,.190,0],[.115,.140,.154,.187,0],[.130,.136,.147,.181,0],
 [.145,.129,.138,.171,0],[.159,.120,.128,.159,0],[.173,.108,.113,.141,0],
 [.185,.093,.096,.123,0],[.196,.074,.073,.102,0],[.204,.053,.048,.077,0],
 [.209,.035,.028,.054,0],[.212,.017,.007,.033,0],[.213,0,-.012,.012,0]]
const skinBase=[[197,143,113],[204,151,121],[204,153,125],[185,131,101],[199,147,120],[181,128,100],[172,117,87],[202,150,121]]
function ownSlot(o){if(Number.isInteger(o.identity)&&o.identity>=4&&o.identity<=7)return o.identity;if(o.hair>=6&&o.hair<=8)return o.hair-5;return o.hair==1||o.hair==4?1:o.wh==1||o.hair==3?2:o.hair==5?3:0}
function baseStyle(o,f=null){
 const h=f?.hair??o.hair,n=f?.slot??ownSlot(o)
 if(n>=4)return [0,1,3,6,7].includes(h)?h:3
 if(h>=6&&h<=8)return h
 return n===1?(h===1?4:1):n===0&&h===2?5:n
}
const selected=o=>o?.ojiSurgeryV1&&typeof OjiSurgeryStore!=='undefined'?OjiSurgeryStore.featured(o):null
const haircut=o=>o?.ojiSurgeryV1&&typeof OjiSurgeryStore!=='undefined'?OjiSurgeryStore.hair(o):null
function slot(o){return selected(o)?.slot??ownSlot(o)}
function style(o){return haircut(o)?.[2]??baseStyle(o,selected(o))}
function mapKey(o){
 const f=slot(o),base=baseStyle(o,selected(o)),h=style(o)
 const red=f===4&&(o?.ojiSurgeryV1?OjiSurgeryStore.face(o):o.ojiLook?.face)==='face.f08'
 const original=red?'4-6-flush':f<4?base:f+'-'+base
 if(!haircut(o))return red&&base===6?'4-6-flush':f<4?base:f+'-'+base
 const from=red?6:base
 if(h===from)return original
 return f>=4&&!red?f+'-'+h:'cut:'+original+':'+from+':'+h+':'+f
}
function paintedHair(bytes,w,h,prior,kind,slot){
 const skin=skinBase[slot]||skinBase[0],pal=kind===7?[115,108,103]:kind===3?[50,42,37]:kind===1?[52,45,43]:[47,41,39]
 const angles=Array.from({length:w},(_,i)=>deg((i+.5)/w))
 for(let j=0;j<h;j++){
  const y=.213-(j+.5)/h*.563
  if(y<-.095)break
  for(let i=0;i<w;i++){
   const a=angles[i],u=abs(a),off=(j*w+i)*4
   if(u<1.04&&y<.097)continue // Never touch eyes, brows, nose or mouth.
   const hi=smooth(.10,.17,y),around=smooth(.97,1.46,u)
   const d0=hair(a,y,prior)[0],d1=hair(a,y,kind)[0]
   let remove=smooth(-.008,.016,d0)
   const darkness=1-smooth(66,115,(bytes[off]+bytes[off+1]+bytes[off+2])/3)
   remove=max(remove,hi*darkness*(.88+around*.12))
   const put=smooth(-.006,.017,d1)
   if(remove<.004&&put<.004)continue
   const glow=.72+.21*max(cos(a),0)+.13*hi
   const fiber=(sin(i*1.52+j*.39)+sin(i*.29-j*.08)*.57)*2.3
   const ridges=(sin(a*51+y*173)+sin(a*15-y*511)*.44)*(kind===3?1.2:4.4)
   const back=1-.26*smooth(.70,2.73,u)
   for(let q=0;q<3;q++){
    const skinLight=skin[q]*glow+(q===0?1:0)-.12*fiber
    const c=bytes[off+q],soft=c+(skinLight-c)*remove
    const tuft=(pal[q]+fiber+ridges+(kind===7?6:0))*back
    bytes[off+q]=soft+(tuft-soft)*put
   }
  }
 }
}
function tone(o) {let s=skinBase[slot(o)],t=[1,.946,1.053][o.tone]||1
 return '#'+s.map(c=>Math.floor(t*c).toString(16).padStart(2,'0')).join('')}
function hair(a,y,kind){
 if(kind===6)return [-1,0,0]
 const A=abs(a),bal=kind==1||kind==4,buzz=kind==3||kind==8,gray=kind==2||kind==7,c=cos(a),q=sin(a)
 const back=smooth(1.62,2.75,A)
 const m=kind==5?.027:gray?.017:buzz?.011:.001
 let entry=(gray?.146:buzz?.157:kind==5?.141:.132)+m*G(A-.55,.24)-.005*sin(a*3.2)-.013*G(a+.32,.2)*(kind==0?1:.1)
 if(kind==7)entry=.129+.022*G(A-.71,.295)+.014*sin(a*3.4)
 if(kind==8)entry=.115+.012*G(A-.69,.24)
 let lower=lerp(entry,.071-.011*G(A-.98,.18),smooth(.58,1.19,A))
 lower=lerp(lower,.027,smooth(.98,1.25,A))-.052*G(A-1.28,.117)+.014*G(A-1.59,.23)
 lower=lerp(lower,-.081-.010*cos(4*a)+.003*sin(7*a),smooth(1.67,2.47,A))
 let edge=.0023*sin(a*13)+.0014*sin(a*21)
 let d=y-lower+edge
 if(bal) {
  const ceiling=(kind==4?.144:.114)+.022*back-.038*G(A-1.16,.32)-.017*G(A-1.86,.61)
  const jaw=.17*(A-1.095)-max(0,y-.077)*.86
  d=min(d,ceiling-y+edge,jaw+.003*sin(y*92))
 }
 const fill=smooth(-.012,.023,d)
 const wide=(bal?.006:buzz?.004:gray?.014:kind==5?.01:.016)*fill
 const lift=wide*(bal?.64:buzz?.68:1.06+G(a-.15,.93)*.53)
 return [d,wide,lift]
}
function point(a,row,kind,f){
 const [y,rx,fz,bz,nose]=row,S=sin(a),C=cos(a),x=rx*S
 const bald=kind==1||kind==4||kind==6,thin=f==2,wide=f==1
 let j=G(y+.083,.09),skull=1+(wide?.037:thin?-.026:f==3?.024:0)*j
 let X=x*skull
 let z=-.012+C*(C>0?fz+.012:bz-.012)
 
 const xx=abs(x),front=max(C,0)
 // Facial contours: the additions are continuous at the ear, temple and nape.
 let deltaY=0
 if(f>=4){
  // jaw width, cheek volume, socket, nose bridge, alar, brow, jaw length, chin, neck
  const [jaw,jowl,orbit,bridge,alar,ridge,length,chin,neck]=[
   [.102,.055,-.003,-.011,.002,-.002,-.002,.003,.127],
   [-.095,-.046,.006,.009,-.005,.002,.012,.003,-.075],
   [.089,.031,.003,-.004,.008,.005,.003,.012,.12],
   [.059,.045,-.002,.009,.005,-.001,.008,.007,.037]][f-4]
  const lower=G(y+.122,.081),mid=G(y+.049,.051),cheek=G(xx-.079,.04)
  X*=1+jaw*lower+jowl*mid+neck*(1-smooth(-.243,-.155,y))
  // Broad faces taper under the jaw rather than meeting the cheek in a corner.
  let slope=G(y+.095,.036)
  X+=S*((f==4?.005:f==6?.004:.002)*G(y+.143,.029) - (f==5?0:.0035)*slope)
  deltaY=-length*G(y+.14,.083)*front
  z+=front*(.135*jowl*cheek*mid+.095*jaw*lower*cheek-orbit*G(xx-.057,.03)*G(y-.016,.017)+bridge*G(x,.022)*G(y+.039,.034)+alar*G(xx-.020,.015)*G(y+.045,.014)+ridge*G(xx-.051,.047)*G(y-.047,.018)+chin*lower*G(x,.052))
 }
 if(C>0){
  const eye=G(xx-.056,.033)*G(y-.019,.022)
  const lip=G(y+.103,.015)*G(x,.054)
  const cheek=G(xx-.075,.035)*G(y+.023,.033)
  const wing=G(xx-.023,.012)*G(y+.05,.011)
  z+=front*(nose*G(x,.021)+.015*wing-.013*eye+.007*cheek+.004*lip+.006*G(xx-.06,.065)*G(y-.052,.014))
 }
 // Bring the lower jaw forward. Under the ears taper into a full nape.
 const jaw=1-smooth(-.179,-.056,y)
 z+=jaw*(.011*(1-abs(C))+.003*max(-C,0))*smooth(-.209,-.158,y)
 const [,r,lift]=hair(a,y,kind),crown=smooth(.105,.213,y)
 const asym=sin(a*5+sin(y*62))*.054*(1-crown)
 X+=S*r*(1-crown)*(1+asym)
 z+=C*r*(1-crown)*(1+asym)
 return [X,y+deltaY+.011*G(y+.144,.062)*S*S+crown*lerp(lift*(1+(kind==0?.23:-.05)*S*(1-crown)),bald?0:kind==8?.012:kind==3?.004:kind==2?.016:.019,smooth(.167,.21,y)),z]
}
// Preserve identity: localized eyelids, brows and mouth contractions rather than a face swap.
function expression(mesh) {
 const g=mesh.geometry,uv=g.attributes.uv,xyz=g.attributes.position, controls=[]
 for(let k=0;k<uv.count;k++){
   const x=xyz.getX(k),a=abs(x),y=xyz.getY(k),z=xyz.getZ(k)
   if(a>.123||z<.071||y>.123||y<-.153)continue
   const lid=G(y-.027,.012)*G(a-.054,.032)
   const brow=G(y-.051,.018)*G(a-.049,.041)
   const lip=G(y+.099,.019)*G(a-.038,.018)
   const nostril=G(y+.042,.014)*G(a-.022,.014)
   const offset=.006*lid+(.011-(a-.041)*.274)*brow+.0076*lip
   const pinch=Math.sign(x)*(.0048*brow-.002*nostril)
   if(abs(offset)+abs(pinch)<.000065)continue
   controls.push([k,uv.getX(k),uv.getY(k),pinch/.656,offset/.563])
 }
 let was=-1
 return raw=>{
  const force=Math.round(lim(raw)*14)/14
  if(was===force)return
  was=force
  for(const [k,u,v,du,dv] of controls)uv.setXY(k,u+du*force,v+dv*force)
  uv.needsUpdate=true
 }
}
function mesh(T,o,small,normal=false){
 const count=small?20:normal?36:52, f=slot(o),kind=style(o),ps=[],ix=[],uv=[]
 const rows=small?profile.filter((r,i)=>!(i%2)||i==21||i==25||i===profile.length-1):normal?profile.filter((r,i)=>i%2===0||i>=12&&i<=31||i===profile.length-1):profile
 for(let r=0;r<rows.length;r++){
 const y=rows[r][0]
 for(let k=0;k<=count;k++){
   const u=k/count,a=deg(u),shape=point(a,rows[r],kind,f)
   const uu=.001+u*.998,vv=.001+.998*(y+.350)/.563,look=o.ojiLook||o.ojiSurgeryV1?SLAppearance:null
   ps.push(...(look?look.point(shape,a,y,o,kind):shape));uv.push(...(look?look.textureUV(uu,vv,a,y,o):[uu,vv]))
   if(r&&k){const i=(r-1)*(count+1)+k-1,j=i+count+1
   ix.push(i,i+1,j)
   if(r<rows.length-1)ix.push(j,i+1,j+1)}
 }}
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(ps,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals()
 const N=g.attributes.normal
 for(let r=0;r<rows.length;r++){let i=r*(count+1),v=new T.Vector3().fromBufferAttribute(N,i).add(new T.Vector3().fromBufferAttribute(N,i+count)).normalize();N.setXYZ(i,v.x,v.y,v.z);N.setXYZ(i+count,v.x,v.y,v.z)}
 for(let k=0;k<=count;k++){N.setXYZ((rows.length-1)*(count+1)+k,0,1,0)}
 let pos=g.attributes.position
 // Seamless skin from mandible to nape. The lower rings follow the shirt as the chin turns.
 const mobile=[],matrix=new T.Matrix4(),nm=new T.Matrix3()
 const resting=new T.Vector3(),nv=new T.Vector3()
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
  const k=1-smooth(-.304,-.15-.053*smooth(-.04,.107,z),y)
  if(k<.001)continue
  mobile.push([i,x,y,z,N.getX(i),N.getY(i),N.getZ(i),k])
 }
 g.userData.attach=head=>{
  matrix.copy(head.matrix).invert();nm.getNormalMatrix(matrix)
  for(const [i,x,y,z,nx,ny,nz,k] of mobile){
   resting.set(x*(o.shape==1?1.07:o.shape==2?1.02:1),y+1.025,z+.048).applyMatrix4(matrix)
   pos.setXYZ(i,lerp(x,resting.x,k),lerp(y,resting.y,k),lerp(z,resting.z,k))
   nv.set(nx,ny,nz).applyMatrix3(nm).normalize()
   N.setXYZ(i,lerp(nx,nv.x,k),lerp(ny,nv.y,k),lerp(nz,nv.z,k))
  }
  pos.needsUpdate=N.needsUpdate=true
 }
 return g
}
return {profile,baseStyle,paintedHair,expression,slot,style,mapKey,mesh,hair,point,deg,tone,skinBase}
})()
if(typeof module!=='undefined'&&module.exports)module.exports=Portrait
