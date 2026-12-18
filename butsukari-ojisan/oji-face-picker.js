/* Visually screened face–portrait pairs for new character generation only. */
const SLFacePicking=(()=>{
 const table=Object.freeze({
  'face.f01':[7,0,0], 'face.f02':[1,4,0], 'face.f03':[6,6,0], 'face.f04':[2,3,1],
  'face.f05':[4,6,0], 'face.f06':[0,0,0], 'face.f07':[6,7,0], 'face.f08':[4,6,0], 'face.f09':[6,0,0],
  'face.f10':[4,1,0], 'face.f11':[4,6,0], 'face.f12':[5,6,0], 'face.f13':[7,3,0], 'face.f14':[3,5,0],
  'face.f15':[7,7,0], 'face.f16':[5,6,0], 'face.f17':[7,3,0], 'face.f18':[2,3,1],
  'face.f19':[4,3,0], 'face.f20':[1,4,0]
 })
 const ids=Object.freeze(Object.keys(table));
 function resolve(face){
  if(!Object.hasOwn(table,face))return null;
  const [slot,hair,wh]=table[face];
  return {slot,hair,wh,identity:slot>=4?slot:null,canBeard:[0,1,4,5].includes(slot)};
 }
 // Pass an existing, unsigned stable random word. This does not reroll or alter old characters.
 function pick(word){return ids[(word>>>0)%ids.length]}
 return Object.freeze({ids,resolve,pick});
})()
if(typeof module!=='undefined'&&module.exports)module.exports=SLFacePicking