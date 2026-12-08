/* ---------- 大深海 その3：ボス戦以降の後片付けと、撃破後の「見えない壁」の修正 ----------
   ・ボス戦のムービーが始まったら、大深海の生き物はすべていなくなる（保存して読み込んだ場合も同じ）
   ・撃破後に床が崩れたあと、宙に浮く植物・ランタンを消す（奥の背景はそのまま）
   ・撃破後に魂が引き戻される範囲を、広い海全体に広げる（昔の細い通路のままだと、泳ぐと見えない壁で戻されてガクガクした） */
OC.gone=false;
const OCIN=(x,y)=>x<1270&&y>3140&&y<3665&&!inHall(x,y);
function ocPurge(){
  if(OC.gone)return;OC.gone=true;
  for(let i=beasts.length-1;i>=0;i--){const b=beasts[i];if(b!==host&&OCIN(b.x,b.y))beasts.splice(i,1)}
  for(let i=frails.length-1;i>=0;i--){const c=frails[i];if(c.isWhale||c===host)continue;if(OCIN(c.x,c.y))frails.splice(i,1)}
  if(typeof AMB!=='undefined')for(let i=AMB.length-1;i>=0;i--)if(OCIN(AMB[i].x,AMB[i].y))AMB.splice(i,1);
  OCS.length=0;FSH.length=0;HQ.length=0;SPD.length=0;AMP.length=0}

/* 崩れた床の上に残る植物・ランタンを消す（ほかの場所の植物には触らない） */
const OCHOLE=(x,y)=>Math.hypot((x-390)/205,(y-3540)/135)<1;
function ocCollapseClean(){
  if(OC.cc)return;OC.cc=true;
  const sup=(x,y)=>{for(let k=0;k<=7;k++)if(solidM(x,y+k))return true;return false};
  const clean=a=>{if(!a)return;for(let i=a.length-1;i>=0;i--){const f=a[i];if(f.hang||f.sea)continue;if(OCIN(f.x,f.y)&&OCHOLE(f.x,f.y)&&!sup(f.x,f.y))a.splice(i,1)}};
  try{clean(FK);clean(GRASS);clean(FANS);clean(FGK);if(typeof kelps!=='undefined')clean(kelps)}catch(e){}
  for(const a of[OGD,OW])for(let i=a.length-1;i>=0;i--)if(OCHOLE(a[i].x,a[i].y)&&!sup(a[i].x,a[i].y))a.splice(i,1);
  for(let i=LT.list.length-1;i>=0;i--){const p=LT.list[i];if(!p.hall&&OCHOLE(p.x,p.y))LT.list.splice(i,1)}}

{const _u=update;update=function(dt){
  if(!OC.gone&&(BOSS.on||BOSS.done||G.collapsed||DEF.on||state==='bossIntro'||state==='bossEnd'))try{ocPurge()}catch(e){}
  if(G.collapsed&&!OC.cc)try{ocCollapseClean()}catch(e){}
  _u.apply(this,arguments)}}

/* 撃破後に、魂が戻される範囲：広間・崩れた穴・大深海まるごと（右の空間まで） */
inLeash=function(x,y){
  if(x>130&&x<610&&y>3650&&y<3952)return true;
  if(Math.hypot((x-390)/195,(y-3540)/125)<1)return true;
  if(x>20&&x<1270&&y>3110&&y<3700)return true;
  return false};
