 
const SLRivalNames=(()=>{
 'use strict'
 const KEY='rivalDisplayV1'
 const surnames=[
  ['十文字','じゅうもんじ','JUMONJI'],['御手洗','みたらい','MITARAI'],
  ['獅子堂','ししどう','SHISHIDO'],['鬼塚','おにづか','ONIZUKA'],['不破','ふわ','FUWA'],
  ['早乙女','さおとめ','SAOTOME'],['桐生','きりゅう','KIRYU'],['大門','だいもん','DAIMON'],
  ['黒岩','くろいわ','KUROIWA'],['赤星','あかほし','AKAHOSHI'],['鷲尾','わしお','WASHIO'],
  ['風間','かざま','KAZAMA'],['龍崎','りゅうざき','RYUZAKI'],['神崎','かんざき','KANZAKI'],
  ['蜂須賀','はちすか','HACHISUKA'],['鶴見','つるみ','TSURUMI'],['諸星','もろほし','MOROHOSHI'],
  ['結城','ゆうき','YUKI'],['犬飼','いぬかい','INUKAI'],['花房','はなぶさ','HANABUSA'],
  ['一色','いっしき','ISSHIKI'],['大熊','おおくま','OKUMA'],['七海','ななみ','NANAMI'],
  ['敷島','しきしま','SHIKISHIMA'],['長宗我部','ちょうそかべ','CHOSOKABE'],['鷹野','たかの','TAKANO'],
  ['百瀬','ももせ','MOMOSE'],['椿','つばき','TSUBAKI'],['東雲','しののめ','SHINONOME'],
  ['真壁','まかべ','MAKABE'],['飛鳥','あすか','ASUKA'],['鴨川','かもがわ','KAMOGAWA'],
  ['四方','しかた','SHIKATA'],['権田','ごんだ','GONDA'],['鷺沢','さぎさわ','SAGISAWA'],
  ['葉山','はやま','HAYAMA'],['橘','たちばな','TACHIBANA'],['門脇','かどわき','KADOWAKI'],
  ['九条','くじょう','KUJO'],['天野','あまの','AMANO'],['小鳥遊','たかなし','TAKANASHI'],
  ['二階堂','にかいどう','NIKAIDO']
 ]
 const given=[
  ['隆一','りゅういち','RYUICHI'],['修','おさむ','OSAMU'],['栄一','えいいち','EIICHI'],
  ['浩二','こうじ','KOJI'],['和彦','かずひこ','KAZUHIKO'],['剛','つよし','TSUYOSHI'],
  ['健一','けんいち','KENICHI'],['久志','ひさし','HISASHI'],['孝之','たかゆき','TAKAYUKI'],
  ['誠','まこと','MAKOTO'],['昭夫','あきお','AKIO'],['弘志','ひろし','HIROSHI'],
  ['信夫','のぶお','NOBUO'],['茂','しげる','SHIGERU'],['亮','りょう','RYO'],
  ['守','まもる','MAMORU'],['文雄','ふみお','FUMIO'],['和夫','かずお','KAZUO'],
  ['誠司','せいじ','SEIJI'],['康司','こうじ','KOJI'],['俊夫','としお','TOSHIO'],
  ['哲也','てつや','TETSUYA'],['喜一','きいち','KIICHI'],['正樹','まさき','MASAKI'],
  ['隆彦','たかひこ','TAKAHIKO'],['武彦','たけひこ','TAKEHIKO'],['徹','とおる','TORU'],
  ['忠','ただし','TADASHI'],['徹也','てつや','TETSUYA'],['進','すすむ','SUSUMU']
 ]
 
 const puns=[
  [['薄井','うすい','USUI'],['茂','しげる','SHIGERU']],
  [['道尾','みちお','MICHIO'],['譲','ゆずる','YUZURU']],
  [['押切','おしきり','OSHIKIRI'],['勝','まさる','MASARU']],
  [['不動','ふどう','FUDO'],['守','まもる','MAMORU']]
 ]
 const fold=s=>String(s??'').trim().replace(/\s+/gu,' ')
 const mix=n=>{n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);return (n^(n>>>16))>>>0}
 const hash=s=>{let h=0x811c9dc5;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),0x01000193);return mix(h)}
 const pack=(a,b)=>({v:1,n:a[0]+' '+b[0],y:a[1]+' '+b[1],r:[a[2],b[2]]})
 function read(o){
  const n=o?.[KEY]
  return n?.v===1&&typeof n.n==='string'&&/^[\p{Script=Han}々]{1,5} [\p{Script=Han}々]{1,4}$/u.test(n.n)&&
   typeof n.y==='string'&&/^[ぁ-ゖー]{1,12} [ぁ-ゖー]{1,12}$/u.test(n.y)&&
   Array.isArray(n.r)&&n.r.length===2&&n.r.every(x=>typeof x==='string'&&/^[A-Z]{1,20}$/.test(x))?n:null
 }
 function name(o){return read(o)?.n??o?.name??''}
 function reading(o){return read(o)?.y??''}
 function latin(o){const n=read(o);return n?{surname:n.r[0],given:n.r[1]}:null}
 function withReading(o){
  const n=read(o),txt=escapeFighter(name(o))
  return n?'<ruby class="rivalNameRuby">'+txt+'<rt>'+escapeFighter(n.y)+'</rt></ruby>':txt
 }
 function reserve(list=[]){return new Set(list.map(o=>fold(name(o))))}
 function assign(o,context,used=reserve()){
  if(!o||read(o)){if(o)used.add(fold(name(o)));return o}
  
  const original=fold(o.name),base=hash(JSON.stringify([context,original,o.seed,o.age,o.cm,o.kg,o.style,o.face,o.s]))
  const chance=mix(base^0xb491a53d)/4294967296, [N,M]=[surnames.length,given.length]
  let result=null
  if(chance<.04){
   const start=mix(base^0xcd2b89f1)%puns.length
   for(let i=0;i<puns.length&&!result;i++){const p=pack(...puns[(start+i)%puns.length]);if(!used.has(p.n))result=p}
  }
  if(!result&&(chance<.48||used.has(original))){
   const start=mix(base^0x6f012a94)%(N*M)
   for(let i=0;i<N*M&&!result;i++){
    const j=(start+i)%(N*M),p=pack(surnames[Math.floor(j/M)],given[j%M])
    if(!used.has(p.n))result=p
   }
  }
  if(result)o[KEY]=result
  used.add(fold(name(o)))
  return o
 }
 return Object.freeze({KEY,read,name,reading,latin,withReading,reserve,assign})
})()
