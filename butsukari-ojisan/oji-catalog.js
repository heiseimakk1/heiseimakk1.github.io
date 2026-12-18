/* No side effects. Draft: catalog contains asset intentions, not shippable availability. */
'use strict';
const OjiShopDraft = (()=>{
 const NS='ojiShopV1',LEAGUE='shoulderCircuitV1';
 const K=['furniture','floor','food','outfit','accessory','skin','tank'];
 const keyOK=x=>typeof x==='string'&&/^[a-z0-9][a-z0-9._-]{0,77}$/.test(x);
 const posInt=n=>Number.isSafeInteger(n)&&n>0;
 const coin=n=>Number.isSafeInteger(n)&&n>=0;
 const rankKeys=['D','C','B','A','S','SS'];
 const freeze=o=>Object.freeze(o);
 const entries=[];
 const item=(kind,id,name,method,price,meta={})=>{
  if(!K.includes(kind)||!keyOK(id)||typeof name!=='string'||
      (method==='shop'?!posInt(price):price!==null))throw Error('bad catalog item: '+id);
  entries.push(freeze({id,kind,name,method,price,assetFamily:id,ready:false,...meta}));
 };
 const defaults=[['food.yakitori','焼き鳥',0],['food.onigiri','おにぎり',1],['food.ramen','ラーメン',2]];
 for(const [id,name,legacyIndex] of defaults)item('food',id,name,'starter',null,{legacyIndex});
 item('food','food.edamame','枝豆','starter',null,{effect:'snack-pods'});
 item('floor','floor.old-stone','既存の石床','starter',null,{assetFamily:null});
 const foods=[
  ['ramen-giant','巨大ラーメン',120,'slurp-group'],
  ['pizza-giant','巨大ピザ',150,'carry-slice'],
  ['beer-giant','巨大生ビール',220,'stagger-cosmetic'],
 ];
 for(const [k,n,c,e] of foods)item('food','food.'+k,n,'shop',c,{effect:e,permanent:true});
 for(const [size,label,cap,price] of [['small','水槽(小)',2,null],['medium','水槽(中)',5,100],['large','水槽(大)',10,500]])
  item('tank','tank.'+size,label,price===null?'starter':'shop',price,{tankSize:size,capacity:cap,assetFamily:null});
 const floors=[
  ['grass','芝生',320],['wood','フローリング',350],['tatami','畳',430],['concrete','コンクリート',350],
  ['station-tile','駅構内のタイル',420],['office-carpet','オフィスカーペット',480],['red-carpet','赤い絨毯',650],['marble','大理石',780],
  ['sand','砂浜',530],['dohyo','土俵',590],
 ];
 for(const [k,n,c] of floors)item('floor','floor.'+k,n,'shop',c);
 const props=[
  ['bench','公園のベンチ',260,'sit-paper',2,[3,1]],['pipe-chair','パイプ椅子',180,'sit-folded',1,[1,1]],
  ['sofa','高級ソファ',900,'lounge',2,[3,2]],['low-table','ちゃぶ台',330,'gather',4,[2,2]],
  ['bed-single','シングルベッド',460,'bed-sleep',1,[2,3]],['bed-double','ダブルベッド',780,'bed-sleep',2,[3,3]],
  ['kotatsu','こたつ',630,'sleep',3,[2,2]],['vending','自動販売機',490,'buy-drink',1,[1,1]],
  ['tv','テレビ',440,'watch',3,[2,1]],['office-desk','オフィスデスク',460,'work',1,[2,1]],
  ['dumbbell','ダンベル',200,'lift',1,[1,1]],['treadmill','ランニングマシン',950,'run',1,[1,2]],
  ['golf-mat','ゴルフ練習マット',420,'putt',1,[1,3]],['plant','観葉植物',240,'water',1,[1,1]],
  ['cherry','桜の木',700,'shade',2,[2,2]],['meeting','会議テーブル',820,'meet',4,[3,2]],
  ['executive-chair','社長専用の椅子',860,'sit-executive',1,[1,1]],['gold-toilet','黄金のトイレ',3300,'idle',0,[1,1]],
 ];
 // Furniture already standing in the starting rooms counts as owned from the first day.
 const startOwned=new Set(['bench','pipe-chair','plant']);
 for(const [k,n,c,e,seats,footprint] of props)item('furniture','prop.'+k,n,'shop',c,{effect:e,seats,footprint:freeze(footprint),...(startOwned.has(k)?{startOwned:true}:{})});
 for(const [k,n,e,seats,footprint] of [['cactus','サボテン','water',1,[1,1]],['tree-pot','鉢植えの木','water',1,[2,2]],['flower-planter','花のプランター','water',1,[2,1]]])
  item('furniture','prop.'+k,n,'starter',null,{effect:e,seats,footprint:freeze(footprint),startOwned:true});
 const outfits=[
  ['rumpled-suit','くたびれたサラリーマン',430],['elite-stripe','エリート商社マン',860],['coolbiz','クールビズ',390],
  ['showa-double','昭和の部長',690],['tech-black','IT社長',480],['knit-check','定年間際の課長',430],
  ['station-office','出張帰り',490],['bubble','バブルの生き残り',880],['weekend-polo','休日のお父さん',360],
  ['mall','ショッピングモールのおじさん',330],['day-drink','昼間から飲んでいる人',340],['walking','散歩おじさん',360],
  ['golf','ゴルフ帰り',550],['fishing','釣り好き',570],['hiking','登山ガチ勢',650],
  ['aloha','ハワイ帰り',490],['leather','ファッション好き',790],['racecourse','競馬場の常連',430],
  ['foreman','工事現場の親方',530],['workshop','町工場の社長',550],['security','警備員',530],
  ['taxi','タクシー運転手',550],['market','八百屋',430],['ramen-shop','ラーメン屋の店主',430],
  ['chef','町中華の料理人',460],['gym-teacher','作業服',390],['professor','大学教授',700],
  ['samue','お坊さん',650],['sauna','サウナ帰り',490],['yukata','温泉旅行中',650],
 ];
 for(const [k,n,c] of outfits)item('outfit','outfit.'+k,n,'shop',c,{sameGachaCatalog:true});
 const extras=[
  ['glass-black','黒縁眼鏡',120,'glasses'],['glass-silver','銀縁眼鏡',140,'glasses'],['glass-round','丸眼鏡',160,'glasses'],
  ['glass-gold','金縁眼鏡',230,'glasses'],['glass-square','スクエア眼鏡',140,'glasses'],
  ['glass-read','老眼鏡',130,'glasses'],['glass-tinted','色付き眼鏡',210,'glasses'],
  ['baseball','野球帽',130,'hat'],['flat-cap','ハンチング',160,'hat'],['straw','麦わら帽子',130,'hat'],
  ['beanie','ニット帽',140,'hat'],['visor','サンバイザー',130,'hat'],['towel','タオル巻き',100,'hat'],
  ['headband','鉢巻き',100,'hat'],['id-badge','社員証',100,'body'],['gold-chain','金ネックレス',280,'body'],
  ['wristwatch','腕時計',250,'wrist'],['beads','数珠',180,'wrist'],['wristband','リストバンド',100,'wrist'],
  ['belly-warmer','腹巻き',150,'waist'],['back-brace','腰痛ベルト',180,'waist'],
  ['shoulder-patch','肩の湿布',110,'body'],['waist-bag','ウエストポーチ',170,'waist'],['sling-bag','斜め掛けバッグ',220,'body'],
 ];
 for(const [k,n,c,slot] of extras)item('accessory','accessory.'+k,n,'shop',c,{slot});
 for(const [id,label,price,slot] of [
 ['glass-oval','オーバル眼鏡',135,'glasses'],['glass-half-rim','半縁の銀眼鏡',160,'glasses'],
 ['glass-browline','黒縁ブロー眼鏡',190,'glasses'],['glass-aviator','色付き飛行士眼鏡',240,'glasses'],
 ['work-cap','作業帽',150,'hat'],['moustache','口髭',130,'beard'],['white-moustache','白い口髭',150,'beard'],['chin','顎髭',140,'beard']
 ])item('accessory','accessory.'+id,label,'shop',price,{slot});
 const skins=[
  ['dinosaur','恐竜の着ぐるみ',1500],['magic-girl','魔法少女',3000],['baby','赤ちゃん',5000],
 ];
 for(const [k,n,c] of skins)item('skin','skin.'+k,n,'shop',c,{sameGachaCatalog:false,keepFace:true});
 const awardRows=[
  [['food','food.taiyaki-giant','巨大たい焼き']],
  [['furniture','prop.massage-chair','高級マッサージチェア']],
  [['food','food.sashimi-giant','巨大舟盛り']],
  [['furniture','prop.open-air-bath','露天風呂']],
  [['food','food.wagyu-giant','巨大和牛ステーキ']],
  [['skin','skin.shoulder-king','黄金の肩王スキン'],['furniture','prop.shoulder-king-statue','黄金の肩王像']],
 ];
 awardRows.forEach((row,i)=>row.forEach(([k,id,n])=>item(k,id,n,'rank',null,{rank:rankKeys[i],personalized:id==='prop.shoulder-king-statue'})));
 const catalog=freeze(Object.fromEntries(entries.map(o=>[o.id,o])));
 if(Object.keys(catalog).length!==entries.length)throw Error('duplicate catalog ID');
 return freeze({K,entries:freeze(entries),catalog});
})();
