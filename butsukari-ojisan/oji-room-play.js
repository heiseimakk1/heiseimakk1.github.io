/* Inventory-backed room drawing, placement collision and ordinary visitor actions. */
const OjiRoomPlay=(()=>{
 const S=OjiShopStore
 const Stock='floor.old-stone',sc=32,defaultSpots=[[-107,-98],[-20,-105],[87,-99],[-103,-20],[21,-14],[105,-21],[-88,71],[24,51],[111,69],[-14,111]]
 const NoProps=Object.freeze([])
 let live=null,bank=null,straight=false,size=OjiRoomSize.get(),after=0,activeAnchors=[],solid=[],mapClock=0,draftCache=null,grid=null,floorLatest=null
 const marks=new Map(),nodes=new WeakMap(),floors=new Map()
 const spec=id=>OjiRoomEdit.spec(id)
 const color=(hex)=>new THREE.MeshPhongMaterial({color:hex,shininess:19})
 const foodName=id=>S.keyOf(id)?.name||''
 function openRoom(raw){return S.current(raw)}
 function actor(p,i,k,desc){const start=desc.compact?OjiRoomSize.compactSpawns[k]:defaultSpots[k].map(x=>x*desc.scale);return {o:p,i,x:start[0],z:start[1],y:0,u:0,v:0,w:0,dir:.9+k*.42,wait:1.6+(k%4)*.47,state:k%4,spin:0,tilt:0,walk:0,action:'',seat:-1,held:false,flinch:0,cool:0,bench:null,targetSeat:null,placing:0}}
 function actualPeople(bag,room,keep){
  if(room?.people===null||!Array.isArray(room?.people))return null
  const desc=OjiRoomSize.get(room)
  return S.roomIndices({bag},0,room).map((i,n)=>{const p=bag[i],old=keep.find(a=>a.i===i&&(a.o===p||a.o.shopPersonId&&a.o.shopPersonId===p.shopPersonId));if(old){old.o=p;return old}return actor(p,i,n,desc)})
 }
 function preview(room,current,bag,statues){
  // While editing the same inputs the pose array is shared and untouched; ephemeral room state never leaks into the draft.
  const key=JSON.stringify([room?.people,room?.size])
  if(draftCache?.key!==key||draftCache?.bag!==bag)draftCache={key,bag,people:actualPeople(bag,room,[])??current.map(a=>({...a,held:false,bench:null,roomLedge:null,furnitureUse:null,furnDeck:0,roomRestPose:null,tilt:0,y:0,walk:0,action:''}))}
  return {room,people:draftCache.people,statues}
 }
 function changed({keepActors=false}={}){live=null;marks.clear();after=t+1;draftCache=null;if(!keepActors){men=[];food=null;roomInspect=null}}
 function activate(raw){
  const room=openRoom(raw)
  const align=TankWorld.aligned(room,raw[S.NS]?.active??0),nextSize=OjiRoomSize.get(room),shrinking=nextSize.scale<size.scale
  if(live===room&&bank===raw[S.NS]?.statues&&straight===align)return
  if(press?.held||touches.size)clearTouch()
  const previous=TankWorld.caseSeats(straight,size),next=TankWorld.caseSeats(align,nextSize)
  live=room;bank=raw[S.NS]?.statues;straight=align;size=tankSize=nextSize;marks.clear();after=t+1;activeAnchors=[];solid=[]
  if(room&&!room.stock)for(const p of room.props){
   const d=spec(p.id);if(!d)continue
   const c=Math.round(Math.cos(p.turn*Math.PI*.5)),s=Math.round(Math.sin(p.turn*Math.PI*.5))
   if(d.height>0)solid.push({kind:foodName(p.id),x:p.x*S.GRID*sc,z:p.z*S.GRID*sc,hx:d.width*.5*sc,hz:d.depth*.5*sc,c,s,lo:0,top:d.height*sc,
    extentX:(Math.abs(c)*d.width+Math.abs(s)*d.depth)*.5*sc,extentZ:(Math.abs(s)*d.width+Math.abs(c)*d.depth)*.5*sc})
   for(const a of d.anchors){
    const action=d.behaviour,bed=action==='bed-sleep',seat=/sit|lounge|massage|bath/.test(action)&&a.y>.11
    const x=(p.x*S.GRID+a.x*c+a.z*s)*sc,z=(p.z*S.GRID-a.x*s+a.z*c)*sc
    const heading=Math.PI*.5-(a.face||0)-p.turn*Math.PI*.5
    activeAnchors.push({key:S.propKey(p)+'/'+a.id,x,z,cx:p.x*S.GRID*sc,cz:p.z*S.GRID*sc,
     top:a.y,dir:bed?Math.PI*.5-p.turn*Math.PI*.5:heading,action,seat,ground:!bed&&/gather|shade|watch|sleep/.test(action),kind:p.id,
     ...(bed?{bed:true,entries:[],layout:[d,p,a,c,s]}:{})})
   }
  }
  TankWorld.setSolids(room&&!room.stock?solid:null,straight,size)
  grid=null
  for(const q of activeAnchors){
   if(q.bed){bedEntry(q,...q.layout);delete q.layout;continue}
   const theta=q.seat?q.dir:Math.hypot(q.x-q.cx,q.z-q.cz)>1?Math.atan2(q.z-q.cz,q.x-q.cx):q.dir+Math.PI
   for(const rad of q.seat||q.action==='run'?[23,34,45,55,65]:[0,7,14,22,33]){
    for(const dir of [0,.46,-.46,.82,-.82,1.57,-1.57,Math.PI]){
     const x=q.x+Math.cos(theta+dir)*rad,z=q.z+Math.sin(theta+dir)*rad
     if(floorOK(x,z)){q.tx=x;q.tz=z;break}
     if(rad===0)break
    }
    if(q.tx!==undefined)break
   }
  }
  activeAnchors=activeAnchors.filter(q=>q.tx!==undefined)
  for(const a of men){
   if(a.roomEscape)restoreRoomEscape(a)
   release(a)
   if(a.bench?.room)a.bench=null
   else if(a.bench&&previous!==next){const k=previous.indexOf(a.bench.slot);if(previous.length!==next.length)a.bench=null;else if(k>=0)a.bench.slot=next[k]}
   if(a.targetSeat&&previous!==next){const k=previous.indexOf(a.targetSeat);if(previous.length!==next.length)a.targetSeat=null;else if(k>=0)a.targetSeat=next[k]}
   if(shrinking){
    if(a.roomLedge)releaseRoomLedge(a,false)
    if(a.roomHabit?.kind==='wall')TankWorld.stopHabit(a,t)
    if(!a.bench&&!floorOK(a.x,a.z)){
     const x=Math.min(size.x-12,Math.max(12-size.x,a.x)),z=Math.min(size.z-12,Math.max(12-size.z,a.z))
     const safe=(size.compact?OjiRoomSize.compactSpawns:defaultSpots.map(([x,z])=>[x*size.scale,z*size.scale])).find(([x,z])=>floorOK(x,z)&&!men.some(b=>b!==a&&Math.hypot(x-b.x,z-b.z)<30))
     const at=floorOK(x,z)?[x,z]:safe??[x,z]
     a.x=at[0];a.z=at[1]
    }
   }
  }
 }
 const floorOK=(x,z)=>TankWorld.floorSafe(x,z,tankSize)
 function segment(ax,az,bx,bz){
  const dx=bx-ax,dz=bz-az,n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/7))
  for(let k=1;k<=n;k++)if(!floorOK(ax+dx*k/n,az+dz*k/n))return false
  return true
 }
 function gridData(){
  if(grid)return grid
  const X=15,Z=17,W=20,points=Array.from({length:X*Z},(_,i)=>{
   const x=(i%X-7)*W,z=(Math.floor(i/X)-8)*W
   return floorOK(x,z)?{x,z,e:[]}:null
  })
  for(let i=0;i<points.length;i++){
   const p=points[i];if(!p)continue
   for(const j of [i+X,i-X,i+1,i-1,i+X+1,i+X-1,i-X+1,i-X-1]){
    const q=points[j]
    if(q&&Math.abs(p.x-q.x)<=W&&segment(p.x,p.z,q.x,q.z))p.e.push(j)
   }
  }
  return grid=points
 }
 function route(ax,az,bx,bz){
  if(segment(ax,az,bx,bz))return [[bx,bz]]
  const points=gridData()
  function link(x,z,to){
   let n=-1,d=45*45
   for(let i=0;i<points.length;i++){
    const p=points[i];if(!p)continue
    const r=(p.x-x)**2+(p.z-z)**2
    if(r<d&&(to?segment(p.x,p.z,x,z):segment(x,z,p.x,p.z))){n=i;d=r}
   }
   return n
  }
  const a=link(ax,az,false),b=link(bx,bz,true)
  if(a<0||b<0)return null
  const via=new Int16Array(points.length).fill(-2),queue=[a];via[a]=-1
  for(let k=0;k<queue.length&&via[b]===-2;k++)for(const j of points[queue[k]].e)if(via[j]===-2){via[j]=queue[k];queue.push(j)}
  if(via[b]===-2)return null
  const path=[[bx,bz]]
  for(let i=b;i>=0;i=via[i])path.push([points[i].x,points[i].z])
  path.reverse()
  const glide=[]
  for(let i=0;i<path.length;){
   let j=path.length-1
   while(j>i&&!segment(ax,az,...path[j]))j--
   glide.push(path[j]);[ax,az]=path[j];i=j+1
  }
  return glide
 }
 function reserveLiftBed(a,q){
  if(!q?.bed||!activeAnchors.includes(q)||!q.entries.length||food||busy(q,a))return false
  const landing=q.entries.find(([x,z])=>floorOK(x,z))
  if(!landing)return false
  const [entryX,entryZ]=landing
  a.furnitureUse={slot:q,entryX,entryZ,at:t,manual:{x:a.x,z:a.z,y:a.y,dir:a.dir},sleepEnd:11.8,end:t+21,k:0,path:[]}
  marks.set(q.key,a);a.y=a.v=a.u=a.w=a.spin=a.tilt=0;a.placing=0
  a.nextFurn=t+20;a.bedAfter=t+32
  return bedCycle(a,a.furnitureUse,t,0)
 }
 function bedEntry(q,d,p,a,c,s){
  const options=[]
  const halfX=d.width*.5,halfZ=d.depth*.5
  const sides=d.anchors.length>1?[Math.sign(a.x)]:[-1,1]
  // Only the outside flank of a double slot may be used; no crossing its other mattress lane.
  for(const sign of sides)options.push([sign*(halfX+.50),a.z])
  options.push([a.x,halfZ+.50])
  for(const [u,v] of options){
   const x=(p.x*S.GRID+u*c+v*s)*sc,z=(p.z*S.GRID-u*s+v*c)*sc
   if(floorOK(x,z))q.entries.push([x,z])
  }
  if(q.entries.length){q.tx=q.entries[0][0];q.tz=q.entries[0][1]}
 }
 const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
 function bedCycle(a,s,clock,dt){
  const q=s.slot
  if(s.at===null)return false
  const age=clock-s.at
  let frame=age
  // Feeding or other attention may interrupt any phase. Reverse the same motion from its
  // current progress rather than snapping to either surface.
  if(s.wake){
   frame=s.wake.frame-(clock-s.wake.clock)*1.42
  }else if(age>=s.sleepEnd){
   frame=2.00-(age-s.sleepEnd)*1.16
  }
  if(frame<=0&&(s.wake||age>=s.sleepEnd)){
   a.x=s.entryX;a.z=s.entryZ;release(a);a.wait=.7;a.state=2;return false
  }
  const mount=smooth(frame/.80),sit=smooth(frame/.80),lie=smooth((frame-1.10)/.88)
  const manual=s.manual&&age<.80&&!s.wake?s.manual:null
  const x0=manual?.x??s.entryX,z0=manual?.z??s.entryZ
  a.x=mount===1?q.x:x0+(q.x-x0)*mount;a.z=mount===1?q.z:z0+(q.z-z0)*mount
  a.furnDeck=manual?q.top+Math.max(0,manual.y/32-q.top)*(1-mount):q.top*mount
  a.dir=manual?manual.dir+Math.atan2(Math.sin(q.dir-manual.dir),Math.cos(q.dir-manual.dir))*mount:q.dir
  a.action='bedSleep'
  a.roomRestPose={furniture:true,bed:true,blend:sit,lie,p:age,quiet:!!roomMotion?.matches,surface:manual?a.furnDeck:q.top*smooth(mount/.49)}
  return true
 }
 function wakeBed(a,clock){
  const s=a.furnitureUse
  if(!s?.slot.bed)return false
  if(s.at===null){release(a);return false}
  if(s.manual&&clock-s.at<.80)return true
  if(!s.wake){
   const age=clock-s.at
   s.wake={clock,frame:Math.min(2,age>=s.sleepEnd?Math.max(0,2-(age-s.sleepEnd)*1.16):age)}
  }
  return true
 }
 function isBedActive(a){return !!a.furnitureUse?.slot.bed}
 function busy(q,a){
  return marks.has(q.key)&&marks.get(q.key)!==a||men.some(b=>b!==a&&(b.bench?.slot===q||q.key&&b.bench?.slot.key===q.key))
 }
 function roomSeats(stock){
  if(!live||live.stock)return size.id==='large'&&!straight?stock:TankWorld.caseSeats(straight,size)
  return activeAnchors.filter(a=>a.seat||a.bed)
 }
 function tick(f){
  if(f){if(marks.size)for(const a of men)if(!wakeBed(a,t))release(a);return}
  if(t<after||!activeAnchors.length)return
  after=t+1.15+(men.length%4)*.19
  for(const [key,a] of marks)if(!men.includes(a)||a.held||a.launched||a.roomLedge||(!a.furnitureUse&&!a.bench))marks.delete(key)
  const max=men.length>5?4:Math.min(2,men.length)
  if(marks.size>=max&&(!activeAnchors.some(q=>q.bed&&!marks.has(q.key))||marks.size>=max+1))return
  let best=null,r=Infinity;const beds=[]
  for(const a of men){
   if(a.furnitureUse||a.bench||a.roomHabit||a.roomLedge||a.roomEscape||a.held||a.roomFall||a.roomShoulder||a.launched||a.placing||a.y>1||a.chatUntil>t||a.nextFurn>t)continue
   for(const q of activeAnchors){
    if(busy(q,a)||marks.size>=max&&!q.bed)continue
    if(q.bed&&(press?.sel===a||a.roomSnack||a.rise>t||a.snackSlide||a.u||a.v||a.w||a.bedAfter>t))continue
    for(const [tx,tz] of q.entries||[[q.tx,q.tz]]){
     if(men.some(b=>b!==a&&b.furnitureUse&&Math.hypot((b.furnitureUse.entryX??b.furnitureUse.slot.tx)-tx,(b.furnitureUse.entryZ??b.furnitureUse.slot.tz)-tz)<21))continue
     const d=Math.hypot(a.x-tx,a.z-tz)+(a.i%10)*.71
     const dist=d-(q.bed?25:0)
     if(d>=170)continue
     if(q.bed){beds.push([dist,a,q,tx,tz]);continue}
     if(dist<r){best=[a,q,tx,tz,null];r=dist}
    }
   }
  }
  beds.sort((a,b)=>a[0]-b[0])
  for(const [dist,a,q,tx,tz] of beds){
   if(dist>=r)break
   const path=route(a.x,a.z,tx,tz)
   if(path){best=[a,q,tx,tz,path];break}
  }
  if(!best)return
  const [a,q,tx,tz,bedPath]=best,path=bedPath||route(a.x,a.z,tx,tz)
  if(!path){a.nextFurn=t+2.2;return}
  a.furnitureUse={slot:q,path,k:0,end:t+12,at:null,replan:t+1,...(q.bed?{entryX:tx,entryZ:tz}:{})};marks.set(q.key,a)
  a.nextFurn=t+19+(a.i%5)*2.1
  if(q.bed)a.bedAfter=t+31+(a.i%5)*4
 }
 function release(a){
  const s=a.furnitureUse
  if(!s)return
  if(marks.get(s.slot.key)===a)marks.delete(s.slot.key)
  if(a.furnDeck&&!a.held&&!a.launched&&!a.roomFall){
   if(!s.slot.bed){a.x=s.slot.tx;a.z=s.slot.tz}
   else if(!floorOK(a.x,a.z)&&floorOK(s.entryX,s.entryZ)){a.x=s.entryX;a.z=s.entryZ}
   // Rearranged furniture uses the ordinary room collision fallback if both
   // previous points are now covered. Never eject into a newly covered entry.
  }
  if(s.slot.bed&&a.action==='bedSleep')a.action=''
  a.furnDeck=0
  if(a.roomRestPose?.furniture)a.roomRestPose=null
  a.furnitureUse=null
 }
 function fixed(a){return !!(a.furnitureUse?.at!=null&&(a.furnDeck||a.furnitureUse.slot.ground))}
 function drive(a,dt){
  const s=a.furnitureUse;if(!s)return false
  if(s.end<t||a.held||a.launched||a.roomHabit||a.roomFall||a.roomShoulder){release(a);return false}
  const q=s.slot
  if(q.bed&&s.at!==null)return bedCycle(a,s,t,dt)
  if(s.at===null){
   if(t>=s.replan){
    s.replan=t+1.15
    const waypoint=s.path[s.k]
    if(waypoint&&!segment(a.x,a.z,...waypoint)){
     s.path=route(a.x,a.z,s.entryX??q.tx,s.entryZ??q.tz);s.k=0;if(!s.path){release(a);return false}
    }
   }
   while(s.k<s.path.length&&Math.hypot(a.x-s.path[s.k][0],a.z-s.path[s.k][1])<3.0)s.k++
   if(s.k<s.path.length){
    const [x,z]=s.path[s.k];a.walk=walkTank(a,x,z,dt,40)?.73:0;return true
   }
   if(q.bed){
    if(!floorOK(s.entryX,s.entryZ)){release(a);return false}
    // The same tested route converges to the precise approach point before mounting.
    if(Math.hypot(a.x-s.entryX,a.z-s.entryZ)>.46){walkTank(a,s.entryX,s.entryZ,dt,15);return true}
    const delta=Math.atan2(Math.sin(q.dir-a.dir),Math.cos(q.dir-a.dir))
    if(Math.abs(delta)>.075){a.dir+=delta*(1-Math.exp(-dt*14));return true}
    s.at=t;s.sleepEnd=10.8+(a.i%4)*1.31;s.end=t+21
    return bedCycle(a,s,t,dt)
   }
   s.at=t;s.end=t+3.9+(a.i%4)*.8
   if(q.seat){
    a.bench={room:true,slot:q,time:t,fromX:a.x,fromZ:a.z,fromDir:a.dir,blend:0,until:s.end}
    a.action='bench';return true
   }
  }
  turnTank(a,a.x+Math.cos(q.dir)*16,a.z+Math.sin(q.dir)*16,dt,9)
  if(q.ground){
   const p=t-s.at,u=Math.max(0,Math.min(1,p/.52,(s.end-t)/.53))
   const pose=a.roomRestPose??={furniture:true,side:a.i%2?-1:1}
   pose.blend=u*u*(3-2*u);pose.p=p;pose.quiet=!!roomMotion?.matches;a.action='floorSit'
  }else a.action='furn-'+q.action
  if(q.action==='run'){
   const u=Math.min(1,(t-s.at)*3.3)
   a.x=q.tx+(q.x-q.tx)*u;a.z=q.tz+(q.z-q.tz)*u;a.furnDeck=q.top*u;a.walk=.98
  }
  return true
 }
 function beforeBench(a){
  if(a.bench.room&&a.bench.until<t&&!a.bench.leave){
   a.bench.leave=true;a.bench.time=t;release(a)
  }
 }
 function extraFood(raw){
  return S.list.filter(x=>x.kind==='food'&&(x.id==='food.edamame'||x.method!=='starter'&&S.stock(raw,x.id))&&S.isReady(x.id))
 }
 function makeExtra(id){
  const data=id==='food.edamame'?OjiEdamame.meta:typeof OjiRoomFoodAssets!=='undefined'?OjiRoomFoodAssets.modes[id]:null
  if(!data)return null
  return {item:id,meta:data,radius:id==='food.beer-giant'?77:91}
 }
 // Non-solid easter egg: leave a walkable patch around the object.
 function coinFloor(x,z){
  if(!Number.isFinite(x)||!Number.isFinite(z)||!floorOK(x,z))return false
  for(const [dx,dz] of [[10,0],[-10,0],[0,10],[0,-10],[7,7],[-7,7],[7,-7],[-7,-7]])if(!floorOK(x+dx,z+dz))return false
  return true
 }
 function coinSite(room,people,meal,old){
  const patrons=people.filter(a=>Number.isInteger(a.o?.seed)&&a.y<1&&!a.held&&!a.placing&&!a.launched&&!a.roomEscape&&
   !a.roomLedge&&!a.bench&&!a.furnitureUse&&!a.roomFall&&!a.roomShoulder&&!a.roomHabit&&!a.roomRestPose&&
   !['air','eat','sideSleep','floorSit','squat','bedSleep','roomWave','pushup','situp'].includes(a.action)&&floorOK(a.x,a.z))
  const free=(x,z)=>coinFloor(x,z)&&(!meal||Math.hypot(x-(meal.x??0),z-(meal.z??0))>26)&&
   people.every(a=>a.roomEscape||a.held||Math.hypot(x-a.x,z-a.z)>21)
  for(const a of patrons)for(const distance of [27,35,44,54])for(const offset of [0,-.63,.63,-1.30,1.30,2.07,-2.07,Math.PI]){
   const dir=(a.dir||0)+Math.PI+offset,x=Math.round(a.x+Math.cos(dir)*distance),z=Math.round(a.z+Math.sin(dir)*distance)
   if(free(x,z))return {room,x,z,source:old?.source||(a.o.seed>>>0).toString(36)}
  }
  return null
 }
 // The ten-yen coin falls right behind a man who has just stood up from a yankee squat.
 function squatCoinSite(room,people,meal,a){
  const d=a?.squatDone;if(!d||!Number.isInteger(a.o?.seed))return null
  const free=(x,z)=>coinFloor(x,z)&&(!meal||Math.hypot(x-(meal.x??0),z-(meal.z??0))>26)&&
   people.every(b=>b===a||b.roomEscape||b.held||Math.hypot(x-b.x,z-b.z)>21)
  for(const distance of [5,10,15,21])for(const offset of [0,-.5,.5,-1.1,1.1]){
   const dir=(d.dir||0)+Math.PI+offset,x=Math.round(d.x+Math.cos(dir)*distance),z=Math.round(d.z+Math.sin(dir)*distance)
   if(free(x,z))return {room,x,z,source:(a.o.seed>>>0).toString(36)}
  }
  return null
 }
 function dropPoint(){
  if(!live||live.stock)return [0,14]
  const compact=!!size.compact
  for(const r of compact?[0,16,27,37,46]:[0,36,59,82,104])for(let i=0;i<(r?12:1);i++){
   const th=i*Math.PI/6,x=Math.cos(th)*r,z=14+Math.sin(th)*r
   if(!floorOK(x,z))continue
   let room=true
   const clear=compact?16:25
   for(let j=0;j<8;j++)if(!floorOK(x+clear*Math.cos(j*Math.PI/4),z+clear*Math.sin(j*Math.PI/4))){room=false;break}
   if(room)return [x,z]
  }
  return null
 }
 function react(a,f){
  if(!f?.item||a.action!=='eat'||a.lastFoodStamp===f.stamp)return
  const age=f.eatingFor,limit=OjiRoomArt.foods[f.item]?.portions??0
  if(f.item==='food.pizza-giant'&&(f.claimed||0)<limit&&t>=(f.nextPickup||f.placedAt+.56)){
   const phi=a.seat+.27,space=size.compact?Math.min(56,f.radius+9)+(a.i%3)*2:98+(a.i%3)*7
   const picks=[0,.34,-.34,.65,-.65,1.2,-1.2].map(turn=>[clamp(f.x+Math.cos(phi+turn)*space,-120,120),clamp(f.z+Math.sin(phi+turn)*space,-134,134)])
   const by=picks.find(([x,z])=>segment(a.x,a.z,x,z))
   a.roomSnack={kind:'pizza',until:t+2.8,x:by?.[0]??a.x,z:by?.[1]??a.z}
   f.claimed=(f.claimed||0)+1;f.nextPickup=t+.29;f.lastPickupAt=t
   a.lastFoodStamp=f.stamp
  }
  if(f.item==='food.beer-giant'&&(f.sips||0)<limit&&age>1.2+(a.i%4)*.41){
   f.sips=(f.sips||0)+1
   a.roomSnack={kind:'beer',until:t+6.8+(a.i%3)*.7,wave:a.i*.78};a.lastFoodStamp=f.stamp
  }
 }
 function beerBump(a,b,dist,need){
  if(dist<.1||dist>=need||a.held||b.held||a.bench||b.bench||a.roomHabit||b.roomHabit)return false
  const o=a.action==='tipsy'?a:b.action==='tipsy'?b:null,s=o?.roomSnack
  if(!s||s.bumped)return false
  s.bumped=true;const other=o===a?b:a
  o.dir+=o.i%2?.91:-.91;o.tilt+=.19*(o.i%2?1:-1)
  other.u+=(other.x-o.x)/dist*22;other.w+=(other.z-o.z)/dist*22
  sound('floor',.23)
  return true
 }
 function snack(a,dt,f){
  const s=a.roomSnack;if(!s)return false
  if(s.until<=t){a.roomSnack=null;return false}
  if(f&&s.kind==='beer'&&t<s.until-5)return false
  if(s.kind==='pizza'){
   a.walk=walkTank(a,s.x,s.z,dt,38)? .70:0;a.action='pizza';return true
  }
  a.action='tipsy'
  const phase=t*3.5+s.wave
  a.dir+=Math.sin(phase)*1.12*dt
  a.x+=Math.cos(a.dir)*dt*(18+7*Math.sin(phase));a.z+=Math.sin(a.dir)*dt*(18+7*Math.cos(phase))
  a.tilt+=.24*Math.sin(phase)*dt*7;a.walk=.57+.19*Math.sin(phase)
  if(!f&&!s.slipped&&t>s.until-2.3&&a.i%3===1){s.slipped=true;a.y=3;a.v=85;a.u=Math.cos(a.dir)*34;a.w=Math.sin(a.dir)*34;a.spin=.84}
  return true
 }
 function destroy(o){if(o){o.removeFromParent?.();if(o.userData?.dispose){o.userData.dispose();return}o.traverse?.(n=>{if(n.isMesh){n.geometry?.dispose?.();n.material?.dispose?.()}})}}
 function pruneFloors(){
  const ready=[...floors].filter(([,v])=>!v.pending&&v.map).sort(([,a],[,b])=>a.last-b.last)
  let evict=Math.max(0,ready.length-3)
  for(const [key,e] of ready){
   if(!evict)break
   if(key===floorLatest)continue
   e.map.dispose();floors.delete(key);evict--
  }
 }
 function floorTexture(id,cpu){
  floorLatest=id
  if(id===Stock||!id||typeof OjiRoomFloorAssets==='undefined')return null
  let e=floors.get(id)
  if(!e){
   if(typeof Image==='function'&&OjiShopManifest.floors?.includes(id)){
    e={map:null,pending:true,last:++mapClock};floors.set(id,e)
    const h=new Image()
    const settle=()=>{
     if(!e.pending)return
     try{Object.assign(e,h.width>0?OjiRoomFloorAssets.fromImage(THREE,id,h,{cpu}):OjiRoomFloorAssets.create(THREE,id,{size:384,cpu}))}
     catch{Object.assign(e,OjiRoomFloorAssets.create(THREE,id,{size:384,cpu}))}
     e.pending=false;pruneFloors()
     OjiRoomEdit.resized()
    }
    h.onload=h.onerror=settle;h.decoding='async';h.src='room-floors/'+id+'.webp'
   }else{
    e=OjiRoomFloorAssets.create(THREE,id,{size:384,cpu});if(!e)return null;floors.set(id,e)
   }
  }
  e.last=++mapClock
  pruneFloors()
  return e.map
 }
 function scene(diorama,f,config,cpu,statueModel){
  let stuff=nodes.get(diorama.root)
  const {room,statues}=config||{room:live,statues:bank}
  const use=config?config.aligned===true&&TankWorld.aligned(room,0):straight
  diorama.setBenches(use,room,!room||room.stock)
  if(!stuff&&!f?.item&&(!room||room.stock&&room.floor===Stock))return
  if(!stuff){
   const parent=new THREE.Group();diorama.root.add(parent);diorama.root.userData.custom=parent
   stuff={baseMap:diorama.deck.material.map,parent,closet:new Map(),meal:null,id:null}
   nodes.set(diorama.root,stuff)
  }
  const floor=room?.floor||Stock
  if(floor!==stuff.floor||stuff.waiting===floor&&floors.get(floor)?.map){
   stuff.floor=floor;const map=floorTexture(floor,cpu)
   stuff.waiting=map||floor===Stock?null:floor
   diorama.deck.material.map=map||stuff.baseMap;diorama.deck.material.needsUpdate=true
  }
  const revision=config?.revision??room,props=room&&!room.stock?room.props:NoProps
  if(revision!==stuff.revision||props!==stuff.props||statues!==stuff.statues){
  stuff.revision=revision;stuff.props=props;stuff.statues=statues
  const wanted=new Set(props.map(S.propKey))
  for(const [key,node] of stuff.closet)if(!wanted.has(key)){destroy(node);stuff.closet.delete(key)}
  for(const p of props){
   const key=S.propKey(p);let node=stuff.closet.get(key)
   if(!node){
    node=typeof OjiRoomArt!=='undefined'?OjiRoomArt.furnitureModel(THREE,p.id):null
    if(!node)continue
    if(p.person&&statues?.[p.person]?.person){
     const person=statues[p.person].person
     const figure=statueModel?.(person)
     destroy(node)
     if(!figure)continue
     node=figure
    }
    stuff.parent.add(node);stuff.closet.set(key,node)
   }
   node.position.set(p.x*S.GRID,.053,p.z*S.GRID);node.rotation.y=p.turn*Math.PI*.5
  }
  }
  const id=f?.item||null
  if(id!==stuff.id){
   if(stuff.meal)destroy(stuff.meal.object)
   stuff.id=id;stuff.meal=id==='food.edamame'?OjiEdamame.create(THREE):id&&typeof OjiRoomFoodAssets!=='undefined'?OjiRoomFoodAssets.create(THREE,id):null
   if(stuff.meal)stuff.parent.add(stuff.meal.object)
  }
  if(f&&id&&stuff.meal){
   const x=stuff.meal,part=Math.max(0,Math.min(1,f.left))
   x.object.position.set(f.x/sc,.058+f.y/sc,f.z/sc)
   x.object.scale.setScalar(f.roomFoodScale??1)
   x.object.rotation.y=.52+f.spin*f.y/230
   // Reposition only the visible portion count as the food is eaten.
   x.setRemaining?.(Math.ceil(x.portionCount*part))
  }
 }
 function avatar(m,a){
  const act=a.action||'',stamp=t*5.25+a.i
  const set=(rx,ry,rz,bend)=>{
   for(const limb of m.parts){limb.arm.rotation.x=rx;limb.arm.rotation.y=ry*limb.j;limb.arm.rotation.z=rz*limb.j;limb.lower.rotation.x=bend}
  }
  const group=act.startsWith('furn-')?act.slice(5):a.roomRestPose?.furniture?a.furnitureUse?.slot.action||'':''
  if(a.bench?.room&&a.bench.blend>.63){
   const s=a.bench.slot.action
   if(s==='sit-paper'){if(m.paper){m.paper.visible=true;globalThis.OjiPaperHold?.(m)}else{set(-.57,0,.19,-.94);m.head.rotation.x=.24}}
   else if(s==='sit-folded'){set(-.52,.32,.10,-1.15);m.head.rotation.x=.08}
   else if(s==='lounge'){set(-.20,.15,.49,-.62);m.chest.rotation.x=-.25;m.head.rotation.x=-.16+.12*Math.sin(stamp*.15);if((a.i%2)===0)m.head.rotation.z=.23}
   else if(s==='watch'){m.head.rotation.x=-.20;set(-.42,0,.12,-.62)}
   else if(s==='massage'){m.chest.rotation.z=.029*Math.sin(stamp*2);m.head.rotation.x=-.18}
   else if(s==='sit-executive'){m.parts[1].leg.rotation.z=-.18;m.parts[1].knee.rotation.y=.24;m.head.rotation.x=-.09}
   else if(s==='bath'||s==='sleep'){m.chest.rotation.x=-.14;m.head.rotation.x=.28}
  }
  if(group){
   if(group==='meet'||group==='gather'){set(-.48,0,.18,-.76+.27*Math.sin(stamp));m.head.rotation.y=.21*Math.sin(stamp*.54)}
   else if(group==='work'){set(-.55,0,.17,-.64+.21*Math.sin(stamp*1.8));m.head.rotation.x=.23}
   else if(group==='lift'){set(-.36,0,.28,-.88+.69*Math.sin(stamp));m.chest.rotation.x=.10}
   else if(group==='putt'){set(-.24,.18,.15,-.35);m.chest.rotation.x=.24;m.chest.rotation.y=.26*Math.sin(stamp*.82)}
   else if(group==='water'||group==='buy-drink'){m.parts[0].arm.rotation.x=-1.18+.25*Math.sin(stamp);m.parts[0].lower.rotation.x=-.95;m.head.rotation.x=.13}
   else if(group==='sleep'){m.chest.rotation.x=.34;m.head.rotation.x=.57+.12*Math.sin(stamp*.21);m.head.rotation.z=.19}
   else if(group==='watch'){m.head.rotation.x=-.17+.04*Math.sin(stamp*.26)}
   else if(group==='shade'){m.chest.rotation.x=-.21;m.head.rotation.z=.25}
   else if(group==='run'){m.head.rotation.x=.12;m.chest.rotation.x=.12}
  }
  if(!m.roomWedge&&act==='pizza'&&typeof OjiRoomFoodAssets!=='undefined'){
   m.roomWedge=OjiRoomFoodAssets.carry(THREE,'food.pizza-giant')
   if(m.roomWedge){m.roomWedge.position.set(0,-.405,.093);m.parts[0].lower.add(m.roomWedge)}
  }
  if(m.roomWedge)m.roomWedge.visible=act==='pizza'
  if(act==='pizza'){m.parts[0].arm.rotation.x=-.65;m.parts[0].lower.rotation.x=-1.1+.39*Math.sin(stamp);m.head.rotation.x=.18}
  if(act==='tipsy'&&!m.roomBlush){
   const g=new THREE.SphereGeometry(1,10,6),b=color(0xc37268)
   m.roomBlush=[-1,1].map(side=>{const x=new THREE.Mesh(g,b);x.position.set(side*.103,-.042,.143);x.scale.set(.033,.017,.013);m.head.add(x);return x})
  }
  if(m.roomBlush)for(const b of m.roomBlush)b.visible=act==='tipsy'
  if(act==='tipsy'){m.head.rotation.z+=Math.sin(stamp*.67)*.16;m.chest.rotation.x=-.07;m.parts[0].arm.rotation.z=.44;m.parts[1].arm.rotation.z=-.46}
  if(foldStage(act,a)){m.head.rotation.x+=.08*Math.sin(stamp*1.7)}
 }
 function foldStage(a,b){return a==='eat'&&food?.item==='food.ramen-giant'&&b.arrived}
 return Object.freeze({openRoom,actualPeople,preview,changed,activate,roomSeats,busy,tick,drive,isBedActive,reserveLiftBed,beforeBench,release,fixed,extraFood,makeExtra,dropPoint,coinFloor,coinSite,squatCoinSite,react,beerBump,snack,scene,avatar})
})()
