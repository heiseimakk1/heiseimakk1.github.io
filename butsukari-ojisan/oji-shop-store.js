/* Inventory and room design. Pure operations; the existing game supplies the single commit. */
const OjiShopStore=(()=>{
 'use strict'
 const NS='ojiShopV1', cupKey='shoulderCircuitV1', list=OjiShopDraft.entries, catalog=OjiShopDraft.catalog
 const own=(obj,key)=>obj!=null&&Object.hasOwn(obj,key), obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)
 const int=(x,a,b)=>Number.isSafeInteger(x)&&x>=a&&x<=b, person=x=>typeof x==='string'&&/^p\.[a-z0-9]{1,10}$/.test(x)
 const clean=(x,n)=>Array.from(String(x??'').replace(/[\x00-\x1f\x7f]/g,' ').trim()).slice(0,n).join('')
 const ranks=['D','C','B','A','S','SS'], slots=['glasses','hat','beard','body','wrist','waist']
 const ready=new Set(), GRID=.52, WIDTH=9, DEPTH=10, MAX_PLACED=14, MAX_MEN=10
 const keyOf=x=>typeof x==='string'&&own(catalog,x)?catalog[x]:null
 const isPos=n=>int(n,0,Number.MAX_SAFE_INTEGER)
 const layout=i=>({name:'第'+(i+1)+'展示室',floor:'floor.old-stone',stock:true,props:[],people:null})
 // v82: the second and third display cases start unregistered (no furniture). The player registers one by choosing a house (tank) size.
 const blank=i=>({...layout(i),stock:false,unset:1})
 const empty=()=>({v:1,next:1,owned:{},active:0,rooms:[layout(0),blank(1),blank(2)],statues:{},legacyChecked:false,legacyMissing:false})
 // An older save whose 2nd/3rd case was never touched (standard furniture, standard name, nobody chosen, not in use) is treated as unregistered.
 const untouched=(r,i,active)=>i>0&&i!==active&&r.unset===undefined&&r.stock===true&&r.props.length===0&&r.people===null&&r.name===layout(i).name&&r.floor==='floor.old-stone'&&r.starterCompact===undefined
 const ok=(next,value)=>({ok:true,next,value})
 const bad=why=>({ok:false,why})
 const isCoord=n=>int(n,-DEPTH,DEPTH)
 const itemKind=(x,k)=>keyOf(x)?.kind===k
 function canonicalRoom(s){
  return obj(s)&&typeof s.name==='string'&&clean(s.name,18)===s.name&&s.name&&itemKind(s.floor,'floor')&&typeof s.stock==='boolean'&&OjiRoomSize.valid(s)&&
   Array.isArray(s.props)&&s.props.length<=MAX_PLACED&&s.props.every(p=>obj(p)&&itemKind(p.id,'furniture')&&isCoord(p.x)&&isCoord(p.z)&&int(p.turn,0,3)&&
    (p.id==='prop.shoulder-king-statue'?person(p.person):p.person===undefined))&&
   (s.people===null||Array.isArray(s.people)&&s.people.length<=OjiRoomSize.get(s).cap&&s.people.every(person)&&new Set(s.people).size===s.people.length)&&
   (s.unset===undefined||s.unset===1&&s.stock===false&&s.props.length===0&&s.people===null&&s.starterCompact===undefined)
 }
 function goodShop(s){
  return obj(s)&&s.v===1&&int(s.next,1,0xfffffffc)&&obj(s.owned)&&obj(s.statues)&&int(s.active,0,2)&&Array.isArray(s.rooms)&&s.rooms.length===3&&s.rooms.every((r,i)=>canonicalRoom(r)&&(i===0?r.unset===undefined:r.starterCompact===undefined))&&s.rooms[s.active].unset===undefined&&
    typeof s.legacyChecked==='boolean'&&typeof s.legacyMissing==='boolean'
 }
 function prepare(raw){
  if(!obj(raw)||!Array.isArray(raw.bag)||raw.bag.some(o=>!obj(o)))return bad('save')
  const old=raw[NS]
  if(old!==undefined&&!goodShop(old))return bad('shopVersion')
  let s=old||empty(),dirty=!old
  if(old&&s.rooms.some((r,i)=>untouched(r,i,s.active))){s={...s,rooms:s.rooms.map((r,i)=>untouched(r,i,s.active)?{...r,stock:false,unset:1}:r)};dirty=true}
  const seen=new Set();let seq=s.next
  for(const p of raw.bag){
   if(p.shopPersonId===undefined)continue
   if(!person(p.shopPersonId)||seen.has(p.shopPersonId))return bad('identity')
   seen.add(p.shopPersonId)
  }
  const nextBag=raw.bag.map(p=>{
   if(p.shopPersonId!==undefined)return p
   let id
   do{if(seq>=0xfffffffc)return null;id='p.'+(seq++).toString(36)}while(seen.has(id)||own(s.statues,id))
   seen.add(id);dirty=true;return {...p,shopPersonId:id}
  })
  if(nextBag.includes(null))return bad('identity')
  return ok(dirty?{...raw,bag:nextBag,[NS]:{...s,next:seq}}:raw)
 }
 function isCup(o){
  return obj(o)&&o.v===1&&isPos(o.serial)&&int(o.unlocked,0,5)&&Array.isArray(o.titles)&&o.titles.length===6&&o.titles.every(isPos)
 }
 function appearanceSnapshot(p){
  if(!obj(p)||!person(p.shopPersonId)||typeof p.name!=='string'||!Number.isFinite(p.cm)||!Number.isFinite(p.kg)||!int(p.shape,0,3)||!int(p.style,0,5)||['hair','gl','wh','face','gray','tone','seed'].some(k=>!Number.isFinite(p[k])))return null
  const copy={name:clean(p.name,40),shopPersonId:p.shopPersonId}
  for(const k of ['shape','style','seed','age','cm','kg','face','identity','tone','gray','hair','gl','wh','eye','tie','suit','outfitTone','upperWear'])if(Number.isFinite(p[k]))copy[k]=p[k]
  const lk=personLook(p)
  // The statue takes the actual decoupled face/hair and ordinary outfit at the win.
  if(lk.v===1){
   copy.ojiLook={v:1}
   for(const k of ['face','hair','outfit','initialOutfit'])if(typeof lk[k]==='string'&&/^[a-z0-9.-]{2,77}$/.test(lk[k]))copy.ojiLook[k]=lk[k]
   if(obj(lk.accessories))copy.ojiLook.accessories=Object.fromEntries(slots.filter(k=>itemKind(lk.accessories[k],'accessory')).map(k=>[k,lk.accessories[k]]))
  }
  const surgery=typeof OjiSurgeryStore!=='undefined'?OjiSurgeryStore.recipe(p):null
  if(surgery)copy[OjiSurgeryStore.KEY]={...surgery}
  return copy
 }
 function awards(raw,{witness=null,legacy=false}={}){
  const p=prepare(raw);if(!p.ok)return p
  const b=p.next,s=b[NS],v=b[cupKey]
  if(v!==undefined&&!isCup(v))return ok(b)
  let owned=s.owned,statues=s.statues,seen=s.legacyChecked,missing=s.legacyMissing
  if(v)for(const o of list)if(o.method==='rank'&&!o.personalized&&v.titles[ranks.indexOf(o.rank)]>0&&!own(owned,o.id))owned={...owned,[o.id]:'rank'}
  const r=v?.run
  const certain=r?.status==='won'&&r.rank===5&&r.serial===v.serial&&v.titles[5]>0&&
   (r.format==='league4'?typeof SLRoundRobin!=='undefined'&&SLRoundRobin.valid(r)&&SLRoundRobin.winner(r)===0:
    r.format===undefined&&r.round===2&&r.winners?.[2]?.[0]===0)
  if(legacy&&!seen&&v?.titles[5]>0){
   seen=true
   const live=int(r?.player,0,b.bag.length-1)&&b.bag[r.player]
   if(certain&&live?.name===r.entrant?.name&&(Number(live.xp)||0)>=Number(r.entrant?.xp)&&
      (r.entrant?.shopPersonId===undefined||r.entrant.shopPersonId===live.shopPersonId)){
    const portrait=appearanceSnapshot(live)
    if(portrait&&!own(statues,live.shopPersonId))statues={...statues,[live.shopPersonId]:{person:portrait,serial:r.serial}}
    missing=!portrait||v.titles[5]>1
   }else missing=true
  }
  if(certain&&int(witness,0,b.bag.length-1)&&r.player===witness){
   const live=b.bag[witness],portrait=live.name===r.entrant?.name&&appearanceSnapshot(live)
   if(portrait&&!own(statues,live.shopPersonId))statues={...statues,[live.shopPersonId]:{person:portrait,serial:r.serial}}
   if(!seen){seen=true;missing=v.titles[5]>1}
  }
  if(owned===s.owned&&statues===s.statues&&seen===s.legacyChecked&&missing===s.legacyMissing)return ok(b)
  return ok({...b,[NS]:{...s,owned,statues,legacyChecked:seen,legacyMissing:missing}})
 }
 // Older paid/local unlocks grant the same size account-wide; no old room is rewritten.
 function tankUnlocked(raw,target){
  if(!OjiRoomSize.has(target))return false
  if(target==='small')return true
  const s=raw?.[NS]
  return !!(s&&(own(s.owned,'tank.'+target)||Array.isArray(s.rooms)&&s.rooms.some(room=>OjiRoomSize.unlocked(room,target))))
 }
 function isReady(id){const a=keyOf(id);return !!(a&&(a.method==='starter'||a.kind==='tank'||ready.has(id)))}
 function acceptAssets(ids){for(const id of ids)if(keyOf(id))ready.add(id)}
 function stock(raw,id,personId){
  const a=keyOf(id),s=raw?.[NS];if(!a||!s)return false
  if(a.kind==='tank')return tankUnlocked(raw,a.tankSize)
  if(a.method==='starter'||a.startOwned)return true
  return a.personalized?person(personId)&&own(s.statues,personId):own(s.owned,id)
 }
 function buy(raw,id){
  const item=keyOf(id)
  if(!item||item.method!=='shop')return bad('notForSale')
  if(item.kind==='tank'&&raw?.pending)return bad('pending')
  if(!isReady(id))return bad('asset')
  const p=awards(raw,{legacy:true});if(!p.ok)return p
  const b=p.next,s=b[NS]
  if(stock(b,id))return bad('owned')
  if(!isPos(b.coins)||b.coins<item.price)return bad('coins')
  return ok({...b,coins:b.coins-item.price,[NS]:{...s,owned:{...s.owned,[id]:'shop'}}},item)
 }
 function personLook(o){return obj(o?.ojiLook)&&o.ojiLook.v===1?o.ojiLook:{}}
 function wearing(o,id){
  const a=keyOf(id),lk=personLook(o)
  return a?.kind==='outfit'?lk.outfit===id&&!lk.skin:a?.kind==='skin'?lk.skin===id:a?.kind==='accessory'?lk.accessories?.[a.slot]===id:false
 }
 function tryLook(o,id){
  const item=keyOf(id),lk={...personLook(o),v:1}
  if(!item){
   delete lk.skin
   if(obj(lk.initialAccessories))lk.accessories={...lk.initialAccessories};else delete lk.accessories
   if(itemKind(lk.initialOutfit,'outfit'))lk.outfit=lk.initialOutfit;else delete lk.outfit
  }else if(item.kind==='outfit'){lk.outfit=id;delete lk.skin}
  else if(item.kind==='skin')lk.skin=id
  else if(item.kind==='accessory')lk.accessories={...(obj(lk.accessories)?lk.accessories:{}),[item.slot]:id}
  else return o
  return {...o,ojiLook:lk}
 }
 function compatible(o,id){
  const item=keyOf(id),lk=personLook(o)
  if(!item||item.kind!=='accessory')return true
  if(lk.skin&&lk.skin!=='skin.none')return false
  if(item.slot==='hat'&&typeof SLAppearance!=='undefined'){
   if(id==='accessory.headband')return SLAppearance.canHeadband(o)
   if(id==='accessory.beanie'||id==='accessory.work-cap')return SLAppearance.canCrown(o)
  }
  if(item.slot==='beard'&&typeof SLFacePicking!=='undefined'){
   const p=SLFacePicking.resolve(typeof OjiSurgeryStore==='undefined'?lk.face:OjiSurgeryStore.face(o))
   if(p)return p.canBeard
   if([2,6,7].includes(o.identity)||o.wh)return false
  }
  return true
 }
 function takeOff(o,slot){
  const lk=personLook(o)
  if(!slots.includes(slot)||!own(lk.accessories,slot))return o
  const accessories={...lk.accessories};delete accessories[slot]
  return {...o,ojiLook:{...lk,accessories}}
 }
 function equip(raw,index,id,removeSlot=null){
  const p=awards(raw,{legacy:true});if(!p.ok)return p
  const b=p.next,o=b.bag[index],item=keyOf(id)
  if(!int(index,0,b.bag.length-1)||!o)return bad('identity')
  if(own(o,'ojiLook')&&personLook(o).v!==1)return bad('lookVersion')
  if(id!==null&&(!['outfit','skin','accessory'].includes(item?.kind)||!isReady(id)))return bad('asset')
  if(id!==null&&!stock(b,id)&&personLook(o).initialOutfit!==id&&personLook(o).initialAccessories?.[item.slot]!==id)return bad('notOwned')
  if(id!==null&&!compatible(o,id))return bad('fit')
  const changed=removeSlot?takeOff(o,removeSlot):tryLook(o,id)
  const nextBag=b.bag.slice();nextBag[index]=changed
  return ok({...b,bag:nextBag},changed)
 }
 function removeSold(next){
  if(next[NS]===undefined)return next
  if(!goodShop(next[NS]))return next
  const s=next[NS],left=new Set(next.bag.map(p=>p.shopPersonId))
  const rooms=s.rooms.map(preset=>{
   if(!preset.people)return preset
   const people=preset.people.filter(key=>left.has(key))
   return people.length===preset.people.length?preset:{...preset,people}
  })
  return rooms.some((r,i)=>r!==s.rooms[i])?{...next,[NS]:{...s,rooms}}:next
 }
 const roomBounds={x:WIDTH*GRID,z:DEPTH*.98*GRID}
 function dimension(p,spec){
  const d=spec?.(p.id,p.person)??null
  if(!d||!Number.isFinite(d.width)||!Number.isFinite(d.depth)||d.width<=0||d.depth<=0)return null
  return {x:p.x*GRID,z:p.z*GRID,hx:(p.turn%2?d.depth:d.width)*.5,hz:(p.turn%2?d.width:d.depth)*.5}
 }
 const overlaps=(a,b,g)=>Math.abs(a.x-b.x)<a.hx+b.hx+g&&Math.abs(a.z-b.z)<a.hz+b.hz+g
 const propKey=p=>p.person?p.id+'@'+p.person:p.id
 function fits(p,others,spec,room){
  const scale=OjiRoomSize.get(room).scale
  if(!isCoord(p.x)||!isCoord(p.z)||!int(p.turn,0,3))return 'outside'
  const a=dimension(p,spec);if(!a)return 'asset'
  if(Math.abs(a.x)+a.hx>roomBounds.x*scale-.27||Math.abs(a.z)+a.hz>roomBounds.z*scale-.27)return 'outside'
  if(others.some(q=>{const b=dimension(q,spec);return b&&overlaps(a,b,.055)}))return 'overlap'
  // Keep a walkable cross-room component with a body-sized clearance. Decorations
  // at walking height can opt out of blocking the walk grid, but not placement overlaps.
  const solids=others.concat(p).filter(q=>spec?.(q.id,q.person)?.block!==false).map(q=>dimension(q,spec)).filter(Boolean)
  const free=new Set(),hx=Math.floor(7*scale),hz=Math.floor(8*scale),w=hx*2+1,h=hz*2+1
  for(let z=-hz;z<=hz;z++)for(let x=-hx;x<=hx;x++)if(!solids.some(a=>Math.abs(x*GRID-a.x)<a.hx+.28&&Math.abs(z*GRID-a.z)<a.hz+.28))free.add((z+hz)*w+x+hx)
  let greatest=0,hasPass=false
  for(const start of free){
   const stack=[start];let n=0,sides=0;free.delete(start)
   while(stack.length){
    const i=stack.pop(),x=i%w,z=(i-x)/w;n++
    if(x===0)sides|=1;if(x===w-1)sides|=2;if(z===0)sides|=4;if(z===h-1)sides|=8
    for(const j of [x?i-1:-1,x<w-1?i+1:-1,z?i-w:-1,z<h-1?i+w:-1]){
     if(!free.has(j))continue;free.delete(j);stack.push(j)
    }
   }
   if((sides&3)===3&&(sides&12)===12){hasPass=true;greatest=Math.max(n,greatest)}
  }
  return hasPass&&greatest>=Math.ceil(124*w*h/255)?'':'blocked'
 }
 const RoomResize=Symbol('room-resize')
 function saveRoom(raw,index,room,spec,{activate=true,sizeToken}={}){
  const p=awards(raw,{legacy:true});if(!p.ok)return p
  const b=p.next,s=b[NS]
  if(!int(index,0,2)||!obj(room))return bad('room')
  const stored=s.rooms[index],fresh=stored.unset===1,size=room.size===undefined?stored.size:room.size
  // Registering an unregistered case: any house size the player owns may be chosen; no other change of size happens here.
  if(fresh&&!tankUnlocked(b,OjiRoomSize.get(size).id))return bad('lockedSize')
  if(!fresh&&size!==undefined&&!OjiRoomSize.unlocked(stored,size))return bad('lockedSize')
  const sizes=fresh&&stored.sizes!==undefined?stored.sizes|OjiRoomSize.get(size).bit:stored.sizes
  if(!fresh&&OjiRoomSize.get(size).id!==OjiRoomSize.get(stored).id&&sizeToken!==RoomResize)return bad('resizeRequired')
  room={...room,size,sizes,starterCompact:stored.starterCompact};delete room.unset
  if(room.people?.length>OjiRoomSize.get(room).cap)return bad('occupancy')
  if(!canonicalRoom(room))return bad('room')
  if(!stock(b,room.floor)||!isReady(room.floor))return bad('notOwned')
  const people=new Set(b.bag.map(o=>o.shopPersonId))
  if(room.people?.some(key=>!people.has(key)))return bad('identity')
  const props=[]
  for(const x of room.props){
   if(!stock(b,x.id,x.person)||!isReady(x.id))return bad('notOwned')
   if(props.some(q=>propKey(q)===propKey(x)))return bad('owned')
   const why=fits(x,props,spec,room);if(why)return bad(why)
   props.push({...x})
  }
  if(room.stock&&props.length)return bad('room')
  const rooms=s.rooms.slice();rooms[index]={name:room.name, floor:room.floor, props, stock:room.stock, people:room.people?.slice()??null,
   ...(size!==undefined?{size}:{}),...(sizes!==undefined?{sizes}:{}),...(stored.starterCompact===1?{starterCompact:1}:{})}
  const next={...b,[NS]:{...s,rooms,active:activate?index:s.active}}
  const selected=selectEntrant(next,int(next.id,0,next.bag.length-1)?next.id:0)
  return selected.ok?{...ok(selected.next,selected.next[NS].rooms[index]),evicted:selected.evicted}:next.bag.length?selected:ok(next,rooms[index])
 }
 // Only the brand-new first opened receipt calls this helper. Older saves keep the original large room.
 function newRooms(raw){
  const prep=prepare(raw);if(!prep.ok)return raw
  const s=prep.next[NS];if(s.rooms.some((r,i)=>r.name!==layout(i).name||r.floor!=='floor.old-stone'||(i===0?!r.stock:r.unset!==1)||r.props.length||r.people!==null||r.size!==undefined||r.sizes!==undefined))return raw
  return {...prep.next,[NS]:{...s,rooms:s.rooms.map((r,i)=>({...r,size:'small',sizes:1,...(i===0?{starterCompact:1}:{})}))}}
 }
 // Pure quote/transaction: validate before constructing a single commit, including any room draft.
 function resize(raw,index,target,spec,{room,implicitCount,activate=false}={}){
  const fail=(why,price=0)=>({ok:false,next:raw,price,why})
  if(!int(index,0,2)||!OjiRoomSize.has(target))return fail('room')
  const base=awards(raw,{legacy:true});if(!base.ok)return fail(base.why)
  const p=base.next,s=p[NS],previous=s.rooms[index],choice=OjiRoomSize.get(target),draft=room??previous
  if(previous.unset===1)return fail('unset')
  if(!tankUnlocked(p,target))return fail('lockedSize',choice.price)
  if(!obj(draft)||!Array.isArray(draft.props))return fail('room')
  const count=draft.people===null?
   Math.max(0,Number.isSafeInteger(implicitCount)?implicitCount:Math.min(OjiRoomSize.get(previous).cap,p.bag.length)):draft.people?.length
  if(!Number.isSafeInteger(count)||count>choice.cap)return fail('occupancy')
  const rooms=s.rooms.slice(),sizes=OjiRoomSize.mask(previous)|choice.bit
  rooms[index]={...previous,sizes}
  const enriched={...p,[NS]:{...s,rooms}}
  const checked=saveRoom(enriched,index,{...draft,size:target},spec,{activate,sizeToken:RoomResize})
  if(!checked.ok)return fail(checked.why)
  return {ok:true,next:checked.next,price:0,why:'',value:checked.value}
 }
 function activate(raw,index){
  const p=awards(raw,{legacy:true});if(!p.ok)return p
  if(!int(index,0,2))return bad('room')
  const b=p.next,s=b[NS]
  if(s.rooms[index].unset===1)return bad('unset')
  const next=s.active===index?b:{...b,[NS]:{...s,active:index}},selected=selectEntrant(next,next.id)
  return selected.ok?{...ok(selected.next,selected.next[NS].rooms[index]),evicted:selected.evicted}:b.bag.length?selected:ok(next,s.rooms[index])
 }
 // Resolve the actual residents once for the live room and the registry.
 // Only the normalizer below adds the selected entrant; this reads the actual stored list or auto group.
 function roomIndices(raw,index=raw?.id,room=current(raw)){
  const bag=raw?.bag??[],cap=OjiRoomSize.get(room).cap
  if(Array.isArray(room?.people)){
   const positions=new Map(bag.map((o,i)=>[o.shopPersonId,i]))
   return room.people.map(k=>positions.get(k)).filter(i=>Number.isInteger(i)).slice(0,cap)
  }
  const id=Number.isInteger(index)&&bag[index]?index:0,last=raw?.lastTen
  const start=cap<10?Math.min(id-id%cap,Math.max(0,bag.length-cap)):
   Number.isInteger(last)&&last>=0&&last+10<=bag.length&&id>=last&&id<last+10?last:Math.min(id-id%10,Math.max(0,bag.length-10))
  return Array.from({length:Math.max(0,Math.min(cap,bag.length-start))},(_,j)=>start+j)
 }
 function roomPeople(raw,index=raw?.id){
  return roomIndices(raw,index).map(i=>raw.bag[i].shopPersonId).filter(person)
 }
 // Resolve the same logical occupants for registry, live aquarium and saves.
 // Implicit groups remain implicit if they already hold the same people.
 function roomView(raw,index=raw?.id,previous=index,room=current(raw)){
  const bag=raw?.bag??[],old=int(previous,0,bag.length-1)?previous:index
  const indices=roomIndices(raw,old,room)
  let evicted=-1
  if(!int(index,0,bag.length-1))return {room,indices,evicted}
  const cap=OjiRoomSize.get(room).cap
  if(!indices.includes(index)){
   if(indices.length>=cap){
    const slot=indices.includes(old)?indices.indexOf(old):indices.length-1
    evicted=indices[slot];indices[slot]=index
   }else indices.push(index)
  }
  if(!room)return {room,indices,evicted}
  const existing=roomIndices(raw,index,room)
  if(indices.length===existing.length&&indices.every((v,i)=>existing[i]===v))return {room,indices,evicted}
  const keys=indices.map(i=>bag[i]?.shopPersonId)
  return {room:keys.every(person)?{...room,people:keys}:room,indices,evicted}
 }
 function selectEntrant(raw,index,previous=raw?.id){
  if(raw?.pending)return bad('pending')
  const p=prepare(raw);if(!p.ok)return p
  const b=p.next,s=b[NS]
  if(!int(index,0,b.bag.length-1))return bad('identity')
  const current=s.rooms[s.active],view=roomView(b,index,previous,current),rooms=s.rooms
  if(view.room!==current){const nextRooms=rooms.slice();nextRooms[s.active]=view.room
   return {ok:true,next:{...b,id:index,[NS]:{...s,rooms:nextRooms}},evicted:view.evicted}
  }
  return {ok:true,next:b.id===index?b:{...b,id:index},evicted:view.evicted}
 }
 // This seeds exactly one unopened starter room, in the existing first-bout
 // transaction. Older or deliberately edited rooms are strictly untouched.
 function seedStarterRoom(raw,player,receipt){
  const s=raw?.[NS],room=current(raw),bag=raw?.bag
  if(receipt?.starterLesson!==1||receipt.first!==0||receipt.count!==10||
     !Array.isArray(bag)||bag.length!==10||!int(player,0,bag.length-1)||
     s?.active!==0||room?.starterCompact!==1||room.size!=='small'||room.people!==null)return raw
  const display=[bag[player]?.shopPersonId,bag[(player+1)%bag.length]?.shopPersonId]
  if(!display.every(person)||display[0]===display[1])return raw
  return {...raw,[NS]:{...s,rooms:[{...room,people:display},...s.rooms.slice(1)]}}
 }
 function toggleRoomPerson(raw,index,fighter){
  if(raw?.pending)return bad('pending')
  const p=prepare(raw);if(!p.ok)return p
  const b=p.next,s=b[NS],room=s.rooms[s.active],target=b.bag[index]?.shopPersonId
  if(!int(index,0,b.bag.length-1)||!target)return bad('identity')
  if(index===fighter)return bad('entrantResident')
  const view=roomView(b,fighter),people=view.indices.map(i=>b.bag[i].shopPersonId),at=people.indexOf(target)
  if(at>=0)people.splice(at,1)
  else{
   if(people.length>=OjiRoomSize.get(room).cap)return bad('occupancy')
   people.push(target)
  }
  // Commit residence membership only. No furniture validation/reflow, no overwrite of fighter index.
  const rooms=s.rooms.slice();rooms[s.active]={...room,people}
  return {...ok({...b,[NS]:{...s,rooms}},rooms[s.active]),evicted:view.evicted}
 }
 function current(raw){const s=raw?.[NS];return goodShop(s)?s.rooms[s.active]:null}
 return Object.freeze({NS,GRID,WIDTH,DEPTH,MAX_PLACED,ranks,slots,list,catalog,keyOf,clean,goodShop,prepare,awards,stock,buy,tankUnlocked,isReady,acceptAssets,personLook,wearing,tryLook,compatible,equip,removeSold,layout,blank,dimension,fits,propKey,saveRoom,newRooms,resize,activate,current,roomIndices,roomPeople,roomView,selectEntrant,seedStarterRoom,toggleRoomPerson,appearanceSnapshot})
})()
