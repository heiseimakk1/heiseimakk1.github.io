/* Local aquarium easter egg. No external assets or extra storage keys. */
const OjiRoomCoin=(()=>{
 'use strict'
 const key='ojiRoomCoinV1', amount=10, interval=[2880,4320], checkpoint=60, retry=30
 const integer=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b
 const exactly=(x,fields)=>!!x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===fields.length&&fields.every(k=>Object.hasOwn(x,k))
 const validPoint=p=>exactly(p,['room','x','z','source'])&&integer(p.room,0,2)&&integer(p.x,-160,160)&&integer(p.z,-160,160)&&typeof p.source==='string'&&/^[0-9a-z]{1,7}$/.test(p.source)
 function valid(value){
  if(value===undefined)return true
  if(!exactly(value,['v','elapsed','wait','seq','drop'])||value.v!==1||
   !integer(value.wait,...interval)||!integer(value.elapsed,0,value.wait)||!integer(value.seq,0,Number.MAX_SAFE_INTEGER))return false
  return value.drop===null||value.elapsed===value.wait&&value.seq>0&&validPoint(value.drop)
 }
 const max=(x,a,b)=>Math.min(b,Math.max(a,x))
 function create({read,write,eligible,site,here,show,clock,rand=Math.random,award,lock}){
  let base, initialized=false, state=null, time=null, active=false, run=0, next=0, probingAt=0, claiming=false, fx=null, birth=null
  const delay=()=>Math.floor(interval[0]+max(rand(),0,.9999999)*(interval[1]-interval[0]+1))
  function pull(){
   const saved=read()?.[key]
   if(!initialized||saved!==base){
    base=saved;initialized=true
    state=valid(saved)&&saved?{...saved}:valid(saved)?{v:1,elapsed:0,wait:delay(),seq:0,drop:null}:null
    run=state?.elapsed||0;time=null;active=false;next=0;probingAt=0;fx=null;birth=null
   }
   return state
  }
  function store(s,quiet,delta=0){
   if(!valid(s)||!write(s,quiet,delta))return false
   base=read()?.[key]
   state=s
   return true
  }
  function flush(now=clock()){
   if(!pull()||state.drop||claiming||Math.floor(run)<=state.elapsed||read()?.pending||!read()?.bag?.length)return false
   next=now+checkpoint*1000
   return store({...state,elapsed:Math.floor(run)},true)
  }
  function tick(now,enabled){
   if(!Number.isFinite(now))return
   const s=pull(), can=Boolean(enabled&&s&&eligible())
   const diff=time===null?0:now-time
   if(can&&active&&diff>0&&diff<=400&&!s.drop)run=Math.min(s.wait,run+diff*.001)
   time=now;active=can
   if(!can||claiming)return
   if(fx&&now>=fx.until)fx=null
   if(s.drop){
    if(now>=probingAt&&!here(s.drop)){
     probingAt=now+1300
     const p=site(s.drop)
     if(validPoint(p)&&!store({...s,drop:p},true))probingAt=now+retry*1000
    }
    return
   }
   if(run>=s.wait&&now>=probingAt&&s.seq<Number.MAX_SAFE_INTEGER){
    probingAt=now+1300
    const p=site(null)
    if(validPoint(p)){
     if(store({...s,elapsed:s.wait,seq:s.seq+1,drop:p},true)){birth={token:s.seq+1,from:now};return}
     probingAt=next=now+retry*1000
    }
   }else if(run-s.elapsed>=checkpoint&&now>=next)flush(now)
  }
  function suspend(){time=null;active=false}
  function pickable(){
   const s=pull()
   return s?.drop&&here(s.drop)?{token:s.seq,...s.drop}:null
  }
  function pickup(token){
   if(claiming||!eligible()||pickable()?.token!==token)return false
   claiming=true
   function collect(){
    try{
     const p=pickable(),s=state
     if(!eligible()||!p||p.token!==token||!integer(read()?.coins,0,Number.MAX_SAFE_INTEGER-amount))return false
     const fresh={...s,elapsed:0,wait:delay(),drop:null}
     if(!store(fresh,false,amount))return false
     run=0;time=null;active=false;next=0;probingAt=0
     const now=clock();fx={...p,from:now,until:now+910}
     award(fx);return true
    }finally{claiming=false}
   }
   try{
    if(!lock)return collect()
    const p=lock(collect)
    if(p?.catch)return p.catch(()=>{claiming=false;return false})
    return p
   }catch{claiming=false;return false}
  }
  function view(now=clock()){
   const p=pickable();if(p)return birth?.token===p.token&&now-birth.from<380?{...p,fall:max((now-birth.from)/380,0,1)}:p
   return fx&&now<fx.until&&show(fx)?{...fx,coin:max((now-fx.from)/910,0,1)}:null
  }
  return Object.freeze({tick,flush,suspend,pickup,view,token:()=>pickable()?.token??0})
 }
 const props=new WeakMap()
 function prop(T,root){
  let p=props.get(root)
  if(p)return p
  const node=new T.Group(),brown=new T.Group(),coin=new T.Group()
  node.visible=false;root.add(node);node.add(brown,coin)
  const umber=new T.MeshPhongMaterial({color:0x745041,shininess:5}),light=new T.MeshPhongMaterial({color:0x936c53,shininess:9}),
   copper=new T.MeshPhongMaterial({color:0xcf9665,shininess:31,specular:0x4a3524}),rim=new T.MeshPhongMaterial({color:0xa66a46,shininess:25}),
   ink=new T.MeshPhongMaterial({color:0x885236,shininess:17})
  const g=new T.IcosahedronGeometry(1,1),pos=g.attributes.position
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),f=1+.09*Math.sin(x*7+y*11+z*13);pos.setXYZ(i,x*f,Math.max(-.53,y*f),z*f)
  }
  g.setIndex(Array.from({length:pos.count},(_,i)=>i));g.computeVertexNormals()
  const a=new T.Mesh(g,umber);a.position.y=.11;a.scale.set(.32,.23,.26);a.rotation.y=.57;brown.add(a)
  const b=new T.Mesh(g,light);b.position.set(.11,.14,.071);b.scale.set(.17,.18,.16);b.rotation.y=-.29;brown.add(b)
  const disc=new T.Mesh(new T.CylinderGeometry(.32,.32,.044,32),copper);disc.rotation.x=Math.PI*.5;coin.add(disc)
  const trim=new T.Mesh(new T.TorusGeometry(.274,.014,5,24),rim);trim.position.z=.026;coin.add(trim)
  const one=new T.Mesh(new T.BoxGeometry(.028,.197,.016),ink);one.position.set(-.083,0,.027);coin.add(one)
  const top=new T.Mesh(new T.BoxGeometry(.074,.025,.016),ink);top.rotation.z=.61;top.position.set(-.101,.071,.028);coin.add(top)
  const zero=new T.Mesh(new T.TorusGeometry(.061,.014,5,18),ink);zero.scale.y=1.5;zero.position.set(.068,0,.028);coin.add(zero)
  p={node,brown,coin};props.set(root,p);return p
 }
 function render(T,root,s,az){
  if(!s){const old=props.get(root);if(old)old.node.visible=false;return}
  const {node,brown,coin}=prop(T,root),revealed=Number.isFinite(s.coin)
  node.visible=true;brown.visible=!revealed;coin.visible=revealed
  const fall=s.fall
  const y=Number.isFinite(fall)?fall<.77?.62*(1-(fall/.77)**2):.045*Math.sin((fall-.77)/.23*Math.PI):0
  node.position.set(s.x/32,.066+y,s.z/32)
  brown.rotation.z=Number.isFinite(fall)?-.24*Math.sin(fall*Math.PI):0
  if(revealed){const q=s.coin;coin.position.y=.24+.35*Math.sin(q*Math.PI*.83);coin.rotation.set(-.14,az-.32*Math.sin(q*Math.PI*2),.14)}
 }
 return Object.freeze({key,amount,valid,create,render})
})()
