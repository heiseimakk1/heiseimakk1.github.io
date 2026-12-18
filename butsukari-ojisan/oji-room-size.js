/* One aquarium size descriptor shared by the actual scene, physics and staged saves.
   v90: the large (10-person) room is 15% wider and deeper (customer request); the others are unchanged. */
const OjiRoomSize=(()=>{
 const choices=Object.freeze([
  ['small','水槽(小)',.67,2,0,1],['medium','水槽(中)',.83,5,100,2],['large','水槽(大)',1.15,10,500,4]
 ].map(([id,label,scale,cap,price,bit])=>Object.freeze({id,label,scale,cap,price,bit,
  x:144*scale,z:158*scale,paneX:5.29*scale,paneZ:5.9*scale})));
 const by=Object.freeze(Object.fromEntries(choices.map(x=>[x.id,x])));
 const compactScale=by.small.scale*2/3
 const compact=Object.freeze({...by.small,starterCompact:1,compact:true,scale:compactScale,
  x:144*compactScale,z:158*compactScale,paneX:5.29*compactScale,paneZ:5.9*compactScale,paneY:3.70});
 const compactSpawns=Object.freeze([[-31,28],[31,36]].map(Object.freeze));
 const has=id=>typeof id==='string'&&Object.hasOwn(by,id);
 const get=room=>{const id=typeof room==='string'?room:(room?.size??room?.id);return has(id)?id==='small'&&room?.starterCompact===1?compact:by[id]:by.large};
 const mask=room=>room?.sizes===undefined?7:room.sizes;
 const unlocked=(room,target)=>has(target)&&!!(mask(room)&by[target].bit);
 function valid(room){
  return (room.starterCompact===undefined||room.starterCompact===1&&has(room.size))&&
   (room.size===undefined||has(room.size))&&
   (room.sizes===undefined||(Number.isInteger(room.sizes)&&room.sizes>=1&&room.sizes<=7&&!!(room.sizes&1)))&&
   unlocked(room,get(room).id);
 }
 return Object.freeze({choices,has,get,mask,unlocked,valid,compactSpawns});
})();

