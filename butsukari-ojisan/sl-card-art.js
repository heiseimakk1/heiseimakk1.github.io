/* Shoulder League / ぶつかりおじさんカード 2027.
   Editable production layout: 314 × 468 logical units. Original patterns, native character art. */
const SLCardArt=(()=>{
 const C=Object.freeze({w:314,h:468,trim:8,head:42,bodyEnd:371,footer:384,frontX:157,floor:358})
 const P=[
  {ink:'#26313e',deep:'#475765',light:'#ede7dc',paper:'#f6f2e9',plate:'#a5b0b8',metal:'#b4c2cd',texture:'マット'},
  {ink:'#132e43',deep:'#184974',light:'#dae8ea',paper:'#f4f7f4',plate:'#96bed0',metal:'#71c8f3',texture:'銀箔'},
  {ink:'#32224e',deep:'#593e9d',light:'#e7dff0',paper:'#f6f0f6',plate:'#ac99c6',metal:'#bb9ff9',texture:'紫プリズム'},
  {ink:'#302417',deep:'#795015',light:'#eee2c9',paper:'#fcf6e7',plate:'#c4a376',metal:'#ffd177',texture:'金の割れ箔'},
  {ink:'#37212a',deep:'#823846',light:'#e9dce0',paper:'#f9eefa',plate:'#a98aab',metal:'#ff705c',texture:'偏光ホロ'}
 ]
 const family=Object.freeze({佐藤:'SATO',鈴木:'SUZUKI',高橋:'TAKAHASHI',田中:'TANAKA',伊藤:'ITO',渡辺:'WATANABE',山本:'YAMAMOTO',中村:'NAKAMURA',小林:'KOBAYASHI',加藤:'KATO',吉田:'YOSHIDA',山田:'YAMADA',佐々木:'SASAKI',山口:'YAMAGUCHI',松本:'MATSUMOTO',井上:'INOUE',木村:'KIMURA',林:'HAYASHI',斎藤:'SAITO',清水:'SHIMIZU',山崎:'YAMAZAKI',森:'MORI',池田:'IKEDA',橋本:'HASHIMOTO',阿部:'ABE',石川:'ISHIKAWA',山下:'YAMASHITA',中島:'NAKAJIMA',前田:'MAEDA',藤田:'FUJITA',岡田:'OKADA',長谷川:'HASEGAWA',村上:'MURAKAMI',近藤:'KONDO',石井:'ISHII',坂本:'SAKAMOTO',遠藤:'ENDO',青木:'AOKI',藤井:'FUJII',西村:'NISHIMURA',福田:'FUKUDA',太田:'OTA',三浦:'MIURA',岡本:'OKAMOTO',松田:'MATSUDA',原田:'HARADA'})
 const given=Object.freeze({誠:'MAKOTO',博:'HIROSHI',明:'AKIRA',隆:'TAKASHI',修:'OSAMU',勇:'ISAMU',勝:'MASARU',茂:'SHIGERU',進:'SUSUMU',実:'MINORU',清:'KIYOSHI',豊:'YUTAKA',浩:'HIROSHI',健一:'KENICHI',正一:'SHOICHI',和夫:'KAZUO',光男:'MITSUO',一郎:'ICHIRO',達也:'TATSUYA',直樹:'NAOKI',健二:'KENJI',秀樹:'HIDEKI',誠一:'SEIICHI',俊夫:'TOSHIO',大輔:'DAISUKE',剛:'TSUYOSHI',和彦:'KAZUHIKO',浩二:'KOJI',正人:'MASATO',聡:'SATOSHI',哲也:'TETSUYA',仁:'HITOSHI',亮:'RYO',昭夫:'AKIO',孝志:'TAKASHI',裕一:'YUICHI',義男:'YOSHIO',秀雄:'HIDEO',健太郎:'KENTARO',信夫:'NOBUO',敦:'ATSUSHI',淳:'JUN',幸雄:'YUKIO',学:'MANABU',隆一:'RYUICHI',浩司:'KOJI',宏:'HIROSHI',健:'KEN',正雄:'MASAO',幸夫:'YUKIO',和馬:'KAZUMA'})
 // Known in hand-built preview fixtures / imported older cards, not used to influence rolls.
 const oldFamily=Object.freeze({井口:'IGUCHI',竹内:'TAKEUCHI',谷口:'TANIGUCHI',野村:'NOMURA',原:'HARA',小川:'OGAWA',堀:'HORI',田村:'TAMURA',金山:'KANAYAMA'})
 const romanText=(w,d)=>typeof w==='string'?(Object.hasOwn(d,w)?d[w]:/^[A-Za-z][A-Za-z' -]{0,32}$/.test(w)?w.toUpperCase():''):''
 function roman(name){
  const words=String(name||'').trim().split(/[\s　]+/u)
  return {surname:romanText(words[0],family)||romanText(words[0],oldFamily),given:romanText(words[1],given)}
 }
 const label=['N','R','SR','SSR','UR'],jp='"Hiragino Kaku Gothic ProN","Noto Sans CJK JP","Yu Gothic",sans-serif'
 const latin='"SL Card Condensed","Barlow Condensed","Arial Narrow",system-ui,sans-serif'
 const clamp01=x=>Math.min(1,Math.max(0,x))
 const lerp=(a,b,x)=>a+(b-a)*x
 function curve(a,b,x){x=clamp01((x-a)/(b-a));return x*x*(3-2*x)}
 function a(c,k){return c+(Math.round(255*clamp01(k))).toString(16).padStart(2,'0')}
 const area=(w,h)=>{const q=document.createElement('canvas');q.width=w;q.height=h;return q}
 const ctx=q=>q.getContext('2d',{willReadFrequently:false})
 let heads=new WeakMap(),stocks=new WeakMap(),plate=null,foilMix=null,grain=null,blank=null
 const masks=[]
 let fontsReady=false
 if(document.fonts?.load)document.fonts.load('700 20px "SL Card Condensed"').then(q=>{
  if(q.length){fontsReady=true;stocks=new WeakMap()}
 }).catch(()=>{})
 function rect(g,x,y,w,h,k){g.fillStyle=k;g.fillRect(x,y,w,h)}
 function fill(g,ink,points){
  g.beginPath()
  g.moveTo(points[0],points[1]);for(let j=2;j<points.length;j+=2)g.lineTo(points[j],points[j+1]);g.closePath()
  if(ink){g.fillStyle=ink;g.fill()}
 }
 function seg(g,col,w,...p){
  g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1])
  g.strokeStyle=col;g.lineWidth=w;g.stroke()
 }
 function grad(g,x,y,u,v,stops){
  const l=g.createLinearGradient(x,y,u,v)
  stops.forEach((p,i)=>l.addColorStop(Array.isArray(p)?p[0]:i/(stops.length-1),Array.isArray(p)?p[1]:p));return l
 }
 function halo(g,x,y,rx,ry,key,opacity){
  if(opacity<.002)return
  g.save();g.translate(x,y);g.scale(rx,ry)
  const u=g.createRadialGradient(0,0,0,0,0,1)
  u.addColorStop(0,a(key,opacity));u.addColorStop(.41,a(key,opacity*.53));u.addColorStop(1,a(key,0))
  rect(g,-1,-1,2,2,u);g.restore()
 }
 function put(g,v,x,y,px,k,opt={}){
  if(!v)return
  g.save();g.font=(opt.weight||700)+' '+px+'px '+(opt.en?latin:jp)
  g.textAlign=opt.align||'left';g.textBaseline='alphabetic';g.fillStyle=k
  g.fillText(String(v),x,y,opt.max||999);g.restore()
 }
 function seeded(i){let r=Math.imul((i^0x9e3779b9)>>>0,0x21f0aaad);r^=r>>>15;r=Math.imul(r,0x735a2d97);return ((r^r>>>15)>>>0)/4294967296}
 function capture(o,src,x,ground,k,force=false){
  if(!src||k<20||heads.has(o)&&!force)return false
  if(!ringScene.cardPrintPortrait)return false
  const q=area(196,256),g=q.getContext('2d',{willReadFrequently:true})
  if(!ringScene.cardPrintPortrait(o,q))return false
  const I=g.getImageData(0,0,q.width,q.height),D=I.data
  let n=0,b=0
  for(let y=0;y<q.height;y++)for(let x=0;x<q.width;x++){
   const i=(x+y*q.width)*4;if(D[i+3]<8)continue
   const v=.2126*D[i]+.7152*D[i+1]+.0722*D[i+2]
   if(y<q.height*.6){n++;b+=v}
   const L=Math.min(226,13+v*.93),u=x/q.width,r=y/q.height
   D[i]=D[i+1]=D[i+2]=L
   D[i+3]*=(1-curve(.592,.998,r))*curve(0,.074,u)*(1-curve(.94,1,u))
  }
  if(n<250||b/n<28)return false
  g.putImageData(I,0,0);heads.set(o,q);stocks.delete(o);return true
 }

 function poseKey(o){
  // The same signed card always shows the same silhouette, with no saved or RNG state.
  const word=[o?.name,o?.seed,o?.age,o?.style].join('|')
  let h=0x811c9dc5
  for(let i=0;i<word.length;i++)h=Math.imul(h^word.charCodeAt(i),0x01000193)
  const original=((h^h>>>16)>>>0)%10,tier=o?.rank
  // Read the CURRENT immutable rarity to choose presentation only. Keep a
  // compatible old pose rather than remapping every player's signed card.
  // Separate the style roll from the old pose and from every gacha RNG call.
  let roll=Math.imul(h^(h>>>15),0x21f0aaad)
  roll=Math.imul(roll^(roll>>>12),0x735a2d97)
  roll=(roll^(roll>>>15))>>>0
  const chance=(roll>>>8)/0x1000000,pick=list=>list[(roll&255)%list.length]
  if(tier===0&&chance<.86)return 2              // Mostly an ordinary shoulder bump.
  if(tier===1&&original>=3&&chance<.45)return 2 // A few more signature entrances.
  if(tier===2&&original===2&&chance<.38)return pick([4,6,7,8])
  if(tier===3&&original<=2&&chance<.68)return pick([4,5,6,7,8,9])
  if(tier===4&&original<=2)return pick([4,5,8,9])
  return original
 }
 function pose(o,m,amount){
  const u=clamp01(amount);if(!u)return
  const n=poseKey(o),s=Number(o?.seed||0)%2?1:-1
  if(n>=3)return SLPostures.pose(n,o,m,u)
  const V=(x,y,z)=>new THREE.Vector3(x,y,z)
  const low=o.shape===1?.08:0
  m.root.position.y=lerp(m.root.position.y,[1.073,1.074,1.046][n],u)
  m.chest.rotation.x=lerp(m.chest.rotation.x,[.008,.043,.129][n],u)
  m.chest.rotation.y=lerp(m.chest.rotation.y,s*[.055,-.100,.027][n],u)
  m.chest.rotation.z=lerp(m.chest.rotation.z,s*[-.036,.043,-.014][n],u)
  m.head.rotation.x=lerp(m.head.rotation.x,[.022,-.009,.058][n],u)
  m.head.rotation.y=lerp(m.head.rotation.y,s*[-.029,.062,-.033][n],u)
  for(const p of m.parts){
   const j=p.j
   let target=null,flair=V(j*.83,-.29,.26)
   if(n===0&&j===s)target=V(j*(.285+low),.133,.18+low*.7) // hand on hip, free arm down
   if(n===1&&j===s){target=V(j*.034,.47,.29+low);flair=V(j*.80,-.68,.31)} // one palm checks the lapel
   if(n===1&&j!==s){target=V(j*(.309+low),.035,.23+low);flair=V(j*.53,-.40,-.22)}
   if(n===2){target=V(j*.235,j===s?.477:.399,.447+low);flair=V(j*.82,-.83,-.07)} // bent elbows, a shoulder-fighter's ready stance
   if(!target)continue
   const old=p.arm.quaternion.clone(), fore=p.lower.quaternion.clone()
   boardHand(m,p,target,flair,false)
   const aim=p.arm.quaternion.clone(),faim=p.lower.quaternion.clone()
   p.arm.quaternion.copy(old).slerp(aim,u);p.lower.quaternion.copy(fore).slerp(faim,u)
  }
 }
 function surnameRail(g,t,q){
  const shown=t.surname||t.given;if(!shown)return
  const names=t.surname&&t.given?[shown,t.given]:[shown]
  // Both words use the original large vertical cap height. Fit their length
  // together; the paper typography can overlap the portrait's silhouette.
  g.save();g.font='700 79px '+latin;g.textAlign='left';g.textBaseline='alphabetic'
  const longest=Math.max(1,...names.map(name=>g.measureText(name).width)),fit=Math.min(1.13,294/longest)
  for(let j=0;j<names.length;j++){
   g.save();g.translate(j?235:C.w-10,353);g.rotate(-Math.PI/2);g.scale(fit,1)
   g.fillStyle=a(q.ink,j?.91:.94);g.fillText(names[j],0,0);g.restore()
  }
  g.restore()
  seg(g,a(q.deep,.47),.81,C.w-10,358,C.w-10,365)
 }
 function issue(g,key){
  const prefix='ぶつかりおじさんカード',year='2027',x=26,y=24.2,pt=12.7
  g.save();g.textAlign='left';g.textBaseline='alphabetic';g.fillStyle=key
  g.font='800 '+pt+'px '+jp
  const jpM=g.measureText(prefix),enM=g.measureText(year),yearX=x+jpM.width+1.08
  const yPt=pt*Math.min(1.27,Math.max(1,((jpM.actualBoundingBoxAscent||pt*.83)/(enM.actualBoundingBoxAscent||pt*.72))))
  g.fillText(prefix,x,y)
  g.font='800 '+yPt+'px '+jp
  g.fillText(year,yearX,y,Math.max(1,239-yearX));g.restore()
 }
 function noise(){
  if(grain)return grain
  grain=area(128,128);const g=ctx(grain),i=g.createImageData(128,128),b=i.data
  for(let x=0;x<128*128;x++){
   const r=seeded(x+6991),d=4*x;b[d]=b[d+1]=b[d+2]=r<.42?0:255;b[d+3]=14+21*seeded(x+191)
  }
  g.putImageData(i,0,0);return grain
 }
 function track(g,rank,alpha=1){
  const q=P[rank]
  g.save();g.globalAlpha*=alpha
  // Diagonal echoes of lane marks, always the same angle on the set.
  fill(g,grad(g,0,365,314,116,[a(q.deep,.19),a(q.deep,.33),a(q.deep,.94)]),
   [0,287,314,140,314,274,89,381,0,381])
  fill(g,grad(g,35,368,308,180,[a(q.paper,.08),a(q.metal,.13),a(q.metal,.50)]),
   [0,318,314,170,314,182,0,330])
  for(let j=0;j<4;j++){
   const x=j*17
   seg(g,a(q.paper,.54-j*.101),j===0?1.4:.79,x-32,362,x+309,202)
  }
  for(let y=102;y<=267;y+=11){
   const n=Math.floor((y-100)/11)
   for(let k=0;k<4;k++){
    const radius=Math.max(.13,.94-k*.18+n*.029),px=288+k*5
    g.beginPath();g.arc(px,y,radius,0,Math.PI*2);g.fillStyle=a(q.deep,(.25+n*.019)*(1-k*.17));g.fill()
   }
  }
  g.restore()
 }
 function stock(o,rank,known){
  if(!known&&blank)return blank
  const found=known&&stocks.get(o)
  if(found&&found.r===rank&&found.ready===fontsReady)return found.canvas
  const q=P[rank],p=area(C.w,C.h),g=ctx(p)
  rect(g,0,0,C.w,C.h,grad(g,0,0,312,427,[q.paper,q.light,q.paper]))
  g.save();g.globalAlpha=.185
  for(let y=0;y<512;y+=128)for(let x=0;x<400;x+=128)g.drawImage(noise(),x,y)
  g.restore()
  track(g,rank,known?1:.67)
  if(rank>0){g.save();g.globalAlpha=.10+rank*.055;g.drawImage(etchTint(rank),0,0);g.restore()}
  const rear=known&&heads.get(o)
  if(rear){
   g.save();g.beginPath();g.rect(0,34,C.w,339);g.clip()
   g.globalAlpha=.64;g.globalCompositeOperation='multiply'
   g.drawImage(rear,-7,60,164,214)
   g.restore()
  }
  // Fine ruled block plus a neutral matte field behind the face.
  rect(g,0,34,C.w,6,grad(g,0,34,0,40,[a(q.paper,.84),a(q.paper,0)]))
  if(known){
   surnameRail(g,SLRivalNames.latin(o)||roman(o.name),q)
  }
  if(known)stocks.set(o,{r:rank,canvas:p,ready:fontsReady});else blank=p
  return p
 }
 function gridPoint(i,j,mode){
  const n=(i+29)*1111+(j+61)*317+mode*655
  return [i*35-20+(seeded(n+7)-.5)*22,j*32-20+(seeded(n+63)-.5)*20]
 }
 function material(rank,phase){
  masks[rank]??=[]
  if(masks[rank][phase])return masks[rank][phase]
  const p=area(C.w,C.h),g=ctx(p),N=4
  const heat=(d,amp)=>a('#ffffff',amp*(.095+.705*curve(-.07,.92,Math.cos(d-phase*Math.PI/2))))
  const beam=g.createLinearGradient(0,30,0,387)
  beam.addColorStop(0,'#ffffff00');beam.addColorStop(.10,'#ffffff');beam.addColorStop(.90,'#ffffff');beam.addColorStop(1,'#ffffff00')
  if(rank===1){
   for(let j=-110;j<=470;j+=3.4){
    const s=j-110,k=.26+.52*seeded(j*3.1)
    seg(g,heat(-s*.038,k),j%19>12?.74:1.05,-18,j+105,334,j-34)
   }
   for(let j=0;j<9;j++){
    const off=j*38,r=heat(j*.71,.78)
    g.beginPath();g.moveTo(-13,156+off);g.bezierCurveTo(104,165+off,202,-35+off,324,27+off)
    g.strokeStyle=r;g.lineWidth=2.6+.4*(j%3);g.stroke()
   }
  }else if(rank===2){
   for(let y=29;y<383;y+=17)for(let x=-13;x<323;x+=24){
    const tx=x+(y%34>17?12:0),z=(x*19+y*7);
    const c=.55+seeded(z)*.35,dd=(z%8)*.66
    fill(g,heat(dd,c),[tx,y-10,tx+12,y,tx+5,y+1,tx-5,y-3])
    fill(g,heat(dd+2,c*.8),[tx+12,y,tx,y+10,tx-6,y+3,tx+5,y+1])
    fill(g,heat(dd+3.7,c*.79),[tx,y-10,tx-12,y,tx,y+10,tx+5,y+1])
    seg(g,heat(dd+3.4,.67),.64,tx-12,y,tx,y-10,tx+12,y,tx,y+10)
   }
  }else if(rank===3){
   for(let j=0;j<14;j++)for(let i=0;i<11;i++){
    const u=gridPoint(i,j,3),v=gridPoint(i+1,j,3),x=gridPoint(i,j+1,3),y=gridPoint(i+1,j+1,3)
    const k=j*53+i*777,q=seeded(k+3)*7,as=.48+seeded(k+26)*.38
    fill(g,heat(q,as),[...u,...v,...x])
    fill(g,heat(q+2.45,as),[...v,...x,...y])
    seg(g,heat(q+.57,.84),.85,...u,...v,...x)
    seg(g,heat(q+1.82,.52),.49,...v,...y,...x)
   }
  }else if(rank===4){
   const num=23,u=157,v=190
   for(let j=0;j<6;j++){
    const r=44+j*34
    for(let n=0;n<num;n++){
     const x=(n+j*.38)*Math.PI*2/num,p=x+Math.PI*2/num*.88,idx=n+num*j
     const A=[u+r*Math.cos(x),v+r*Math.sin(x)],B=[u+r*Math.cos(p),v+r*Math.sin(p)],a1=[u+(r+24)*Math.cos(x+.06),v+(r+24)*Math.sin(x+.06)],b=[u+(r+28)*Math.cos(p+.041),v+(r+28)*Math.sin(p+.041)]
     const norm=x*1.46+j*1.08+(n%3)*.84,alpha=.44+seeded(idx+3)*.46
     fill(g,heat(norm,alpha),[...A,...B,...b])
     fill(g,heat(norm+2.8,alpha*.99),[...A,...a1,...b])
     seg(g,heat(norm+.23,.7),.66,...A,...B,...b)
    }
   }
   for(let j=0;j<31;j++){
    const x=seeded(j*103)*314,y=43+seeded(j*17+1)*331,r=1+seeded(j*35+77)*3.3
    g.save();g.translate(x,y);g.rotate((j%4)*.72)
    fill(g,heat(j*.52,.82),[0,-3*r,r,0,0,3*r,-r,0])
    g.restore()
   }
  }
  g.globalCompositeOperation='destination-in';rect(g,0,0,C.w,C.footer,beam)
  // Clean central portrait space. The spectrally reflective foil is a laminate
  // only on the printed plate, never an additive layer over the player's skin.
  g.globalCompositeOperation='destination-out'
  halo(g,C.frontX,146,105,156,'#ffffff',.49)
  g.globalCompositeOperation='source-over'
  masks[rank][phase]=p
  return p
 }
 const etch=[]
 function etchTint(r){
  if(etch[r])return etch[r]
  const cv=area(C.w,C.h),g=ctx(cv)
  g.drawImage(material(r,0),0,0);g.globalCompositeOperation='source-in'
  rect(g,0,30,C.w,C.bodyEnd,grad(g,3,51,314,352,[a(P[r].deep,.58),a(P[r].metal,.46),a(P[r].ink,.65)]))
  g.globalCompositeOperation='source-over'
  return etch[r]=cv
 }
 function glint(g,rank,angle,age,calm,sweep=0){
  if(rank<1)return
  const q=P[rank],shift=Math.max(-1,Math.min(1,angle))
  const peak=[0,.72,.86,.89,.95][rank],fo=calm?peak:peak+Math.sin(age*1.38)*.033
  const wave=(shift+1)*1.49+4
  const x0=26+shift*152,x1=x0+219,G=.77+.22*Math.min(1,Math.abs(shift)+.35)
  if(!plate)plate=area(C.w,C.h)
  const c=ctx(plate);c.clearRect(0,0,C.w,C.h);c.globalCompositeOperation='source-over'
  const rainbow=[
   [],['#92b1c9','#d5eff8','#ffffff','#eeeefd','#9cb7c5'],
   ['#7551eb','#64e3ff','#78ffd2','#fff9ad','#ffa4dd','#cda6ff'],
   ['#b66629','#ffd462','#faffed','#ffc782','#b7e3dc','#df9fe8'],
   ['#8846ff','#37c8ff','#6afaac','#fff15f','#ff943f','#ff73c1','#bd63ff']
  ][rank]
  let stops=[[0,'#ffffff00']]
  for(let j=0;j<rainbow.length;j++){
   const k=.12+j*(.76/(rainbow.length-1))
   stops.push([k,a(rainbow[j],fo*(j===Math.floor((rainbow.length-1)/2)?1:.68))])
  }
  stops.push([1,'#ffffff00'])
  rect(c,0,0,C.w,C.footer,grad(c,x0,99+72*sweep,x1,169-89*sweep,stops))
  if(rank>=2){
   // A broad second band across the printed foil only; the figure is composited later.
   const tail=122-shift*130
   c.globalCompositeOperation='screen'
   rect(c,0,35,C.w,C.footer-35,grad(c,tail,214-42*sweep,tail+172,163-31*sweep,
    ['#ffffff00',a(rainbow[1],rank===4?.55:.29),a(rainbow[3],rank===4?.47:.24),a(rainbow[5],rank===4?.44:.22),'#ffffff00']))
   c.globalCompositeOperation='source-over'
  }
  c.globalCompositeOperation='destination-in'
  const m=Math.floor(wave)%4,u=wave-Math.floor(wave)
  if(!foilMix)foilMix=area(C.w,C.h)
  const g2=ctx(foilMix);g2.clearRect(0,0,C.w,C.h)
  g2.globalCompositeOperation='source-over';g2.globalAlpha=1-u;g2.drawImage(material(rank,m),0,0)
  g2.globalCompositeOperation='lighter';g2.globalAlpha=u;g2.drawImage(material(rank,(m+1)%4),0,0)
  g2.globalAlpha=1;c.drawImage(foilMix,0,0)
  c.globalCompositeOperation='source-atop'
  halo(c,155+shift*116,170-shift*36+119*sweep,95,139,'#ffffff',.17+rank*.073)
  c.globalCompositeOperation='source-over'
  g.save()
  g.globalCompositeOperation='source-over';g.globalAlpha=[0,.84,.97,.99,1][rank]*G
  g.drawImage(plate,0,0)
  g.globalCompositeOperation='screen';g.globalAlpha=(.035+rank*.035)*G
  g.drawImage(material(rank,(m+1)%4),0,0)
  g.restore()
  if(rank>=3){
   // Separate the gold facets from the fuller UR holographic corners.
   // The highlights follow the held angle, never a repeating flash.
   g.save();g.beginPath();g.rect(7,39,C.w-14,C.bodyEnd-44);g.clip();g.globalCompositeOperation='screen'
   for(const dir of [-1,1]){
    const x=dir<0?23:C.w-20,local=clamp01(.51+shift*dir*.46),top=80+(1-local)*132
    const cols=rank===4?[rainbow[1],rainbow[3],rainbow[5]]:[q.metal,'#fffff4','#fff1b2']
    for(let j=0;j<(rank===4?3:2);j++){
     const y=top+j*54,length=(rank===4?39:24)+34*local
     seg(g,grad(g,x-dir*7,y,x+dir*length,y-11,
      [a(cols[j],0),a(cols[j],(rank===4?.63:.38)*local),'#ffffff00']),rank===4?2.35:1.5,x-dir*7,y,x+dir*length,y-11)
     if(rank===4)halo(g,x,y,20,18,cols[j],.38*local)
    }
   }
   g.restore()
  }
 }
 function lowerSep(g,q){
  fill(g,grad(g,0,383,296,460,[q.deep,q.ink,q.ink]),[0,376,220,376,232,369,314,369,314,468,0,468])
  seg(g,a(q.metal,.88),1.86,7,375,219,375,232,368,306,368)
  seg(g,'#f6f7ff3e',.7,13,455,301,455)
 }
 function icon(g,r,x,y,col,k=1){
  g.save();g.translate(x,y);g.scale(k,k)
  if(r===0){g.beginPath();g.arc(0,0,4.05,0,6.283);g.fillStyle=col;g.fill()}
  if(r===1){
   fill(g,null,[0,-6,5,-4,5,2,0,6,-5,2,-5,-4]);g.strokeStyle=col;g.lineWidth=1.52;g.stroke()
   seg(g,col,1.26,-2,.2,-.45,1.7,2.65,-1.6)
  }
  if(r===2)fill(g,col,[0,-6,5.4,0,0,6,-5.4,0])
  if(r===3)fill(g,col,[0,-6.3,1.4,-1.8,6.3,0,1.4,1.8,0,6.3,-1.4,1.8,-6.3,0,-1.4,-1.8])
  if(r===4){const p=[];for(let j=0;j<16;j++){const a=j*Math.PI*.125,s=j%2?4.2:6.2;p.push(Math.sin(a)*s,Math.cos(a)*s)}fill(g,col,p)}
  g.restore()
 }
 function frame(g,rank,alpha,known,tilt){
  const q=P[rank]
  g.save()
  g.lineJoin='miter'
  const L=grad(g,0,0,314,470,[q.ink,q.paper,q.metal,q.paper,q.deep,q.metal,q.ink])
  // Adjacent metallic highlights, not a gradient flood over the character.
  fill(g,null,[8,2,306,2,312,8,312,458,305,466,7,466,2,459,2,8])
  g.lineWidth=3;g.strokeStyle=L;g.stroke()
  if(known&&rank>=2){
   const u=clamp01(.5+tilt*.44),x=8+299*u
   seg(g,grad(g,Math.max(10,x-54),14,Math.min(304,x+51),14,['#ffffff00',a(q.metal,alpha*.48),'#ffffff',a(q.metal,alpha*.30),'#ffffff00']),1.5,10,13,304,13)
  }
  g.restore()
 }
 function back(g,o,rank,tilt,age,known=true,calm=false,sweep=0){
  rank=known?rank:0
  const img=stock(o,rank,known),q=P[rank]
  g.drawImage(img,0,0)
  if(known)glint(g,rank,tilt,age,calm,sweep)
  // Lower-third shadow is a base element only, behind the figure.
  halo(g,C.frontX,C.floor+1,101,12,q.ink,.30)
 }
 function face(g,o,rank,i,n,known,angle=0,full=true){
  rank=known?rank:0
  const q=P[rank]
  // Issue title does not move when a rank appears.
  rect(g,0,2,C.w,35,q.paper)
  seg(g,a(q.ink,.69),.83,8,36,306,36)
  rect(g,10,15,10,9,q.deep)
  fill(g,q.paper,[11,23,16,15,18,15,13,23])
  issue(g,q.ink)
  if(known){
   fill(g,q.ink,[245,7,306,7,306,31,253,31,245,23])
   icon(g,rank,256,19,q.metal,.88)
   put(g,label[rank],266,24.32,15,'#f7f9fd',{en:true,max:34})
  }
  lowerSep(g,q)
  if(known){
   const name=String(o.name||'').replace(/\s+/g,' ')
   put(g,name,14,411,27,q.paper,{weight:800,max:175})
   put(g,o.job+'  /  '+o.age+'歳',15,433,12.2,q.paper,{max:126})
   const bio=[o.cm&&o.cm+' cm',o.kg&&o.kg+' kg'].filter(Boolean).join('  /  ')
   put(g,bio,16,448,10.3,a(q.paper,.86),{en:true,max:126})
   if(full){
    const vals=abilities(o),units=stats
    for(let j=0;j<3;j++){
     const x=190+j*39.25
     put(g,units[j],x,397,9.5,a(q.paper,.90),{max:35})
     put(g,vals[j],x,423,24,q.paper,{en:true,max:33})
     if(j>0)seg(g,a(q.metal,.44),.71,x-8,390,x-8,427)
    }
    // Opening order is a navigation detail, not part of the printed card.
    // Use the same live data as the detail panel (including legacy records).
    const move=ultimates[ultimateOf(o)]?.name??'なし'
    const passive=specialties[specialtyOf(o)]?.name??'なし'
    seg(g,a(q.metal,.34),.7,190,428,301,428)
    ;[['ウルト',move,438.7],['常時スキル',passive,451.3]].forEach(([label,name,y])=>{
     put(g,label,190,y,9.1,q.metal,{weight:800,max:47})
     put(g,name,242,y,10.65,q.paper,{weight:800,max:58.5})
    })
   }
  }else{
   for(let j=0;j<4;j++)rect(g,15+j*23,414,13,1.7,a(q.paper,.39-j*.05))
  }
  frame(g,rank,1,known,angle)
 }
 function thumbnail(o,target,raw,source){
  const g=ctx(target),s=target.width/C.w,sy=target.height/C.h
  g.clearRect(0,0,target.width,target.height);g.save();g.scale(s,sy)
  back(g,o,o.rank,-.43,0,true,true)
  // Plate previews are captured from the actual selected model, not the reference.
  if(source)g.drawImage(raw,...source,C.frontX-151,C.floor-332,302,346)
  face(g,o,o.rank,0,1,true,-.43,false)
  g.restore()
 }
 function drop(o){
  for(const a of [heads.get(o),stocks.get(o)?.canvas])if(a){a.width=1;a.height=1}
  heads.delete(o);stocks.delete(o)
 }
 function release(){
  heads=new WeakMap();stocks=new WeakMap();blank=null
  for(const canvas of [plate,foilMix])if(canvas){canvas.width=1;canvas.height=1}
  plate=foilMix=null;masks.length=etch.length=0
 }
 return {C,P,roman,capture,back,face,thumbnail,material,drop,release,pose,poseKey}
})()

