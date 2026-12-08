/* =====================================================================
   実録音の音（素材集 SEA YOU AGAIN）
   ・環境音のループ：深さと場所で重ね合わせ、数秒かけて溶け合うように切り替える
   ・泳ぎ：宿主のときだけ。動き出し・方向転換・蹴り出しで控えめに（惰性の間は鳴らさない）。魂のときは今のキラキラ音のみ
   ・小石：壁へのぶつかり・岩・鯨骨のカニの足元
   ・クジラの遠い声：遠くの海から、鯨骨の庭で一度だけ（エンディングでもう一度）
   ===================================================================== */
const SFX={buf:{},bus:null,loading:false,lp:{},cd:{},alt:0,gone:false,sw:{on:false,px:0,py:0}};
const SF={sea:['seafloor_loop',1],deep:['deep_sea_quiet_loop',1],cur:['near_current_loop',1],crack:['underwater_crackle_loop',1],vent:['vent_current_loop',1],vbub:['vent_bubbles_loop',1],
  whale:['distant_blue_whale',0],pa:['pebble_a',0],pb:['pebble_b',0],sa:['swim_small_a',0],sb:['swim_small_b',0],st:['swim_turn',0],sp:['swim_push',0],blop:['water_blop',0],hump:['humpback_call',0],click:['sperm_whale_clicks',0],dragon:['leviathan_dragon',0],crab:['leviathan_crab',0],dp:['deep_underwater_loop',1],sk:['sinking_in_sea_loop',1],wave:['surface_wave_pier_loop',1],bub:['bubbles_burst',0],shim:['angler_light',0],horn:['descent_horn',0],sbub:['soul_bubbles',0],hit:['hit_water',0],sonar:['sonar_pulse',0],pop:['bubble_pop',0],gull:['amb_gulls',1],wfall:['bgm_waterfall',0],acc:['accept_crystal',0],hc:['hold_charge',0],crypt:['bgm_crypt',0],ohm:['bgm_ohm',0]};
const SORDER=['wave','gull','sa','sb','st','sp','pa','pb','blop','sbub','bub','hit','sonar','pop','shim','sea','horn','dp','sk','cur','crack','vent','vbub','whale','hump','click','dragon','crab','acc','deep'];/* 小さい音・序盤に使う音を先に読み込む */
/* 大きな曲（waterfall・crypt・ohm）は、必要な場所に近づいたときに読み込む（スマホのメモリを最初から食わないため） */
async function sfxLoadOne(k){try{const r=await fetch('audio/'+SF[k][0]+(/^(bgm_c|bgm_o|amb_|bgm_waterfall|descent_horn|leviathan_|soul_bubbles)/.test(SF[k][0])?'.mp3':'.wav'));if(!r.ok)return;const ab=await r.arrayBuffer();
    SFX.buf[k]=await new Promise((ok,ng)=>{const q=AC.decodeAudioData(ab,ok,ng);if(q&&q.catch)q.catch(ng)})}catch(e){}}
function sfxLazy(k){if(!AC||!SFX.bus||SFX.buf[k]||(SFX.lz=SFX.lz||{})[k])return;SFX.lz[k]=1;sfxLoadOne(k)}
async function sfxLoad(){if(!AC||SFX.loading)return;SFX.loading=true;SFX.bus=AC.createGain();SFX.bus.gain.value=.9;SFX.bus.connect(master);
  for(const k of SORDER){await new Promise(r=>setTimeout(r,k==='wave'||k==='gull'?0:80));/* 一度に重い読み込みをしない（冒頭で音がプツッとなるのを防ぐ） */await sfxLoadOne(k)}}
addEventListener('pointerdown',()=>{if(AC&&AC.state!=='running'){try{AC.resume()}catch(e){}}if(AC&&!SFX.loading)sfxLoad()},{passive:true});
/* 単発：少しだけ音程をゆらして鳴らす（lp:ローパス、pan:左右） */
function sfxOne(k,vol,o){o=o||{};if(!AC||!SFX.bus||!SFX.buf[k]||muted)return;const n=AC.currentTime;if(SFX.cd[k]&&n<SFX.cd[k])return;SFX.cd[k]=n+(o.cd||.08);
  const MUF={sa:[520,.85],sb:[520,.85],st:[480,.85],sp:[430,.9],blop:[900,.9],pa:[1500,.9],pb:[1500,.9]},mf=MUF[k];if(mf){o.lp=o.lp||mf[0];o.rate=(o.rate||1)*mf[1]}
  const s=AC.createBufferSource(),g=AC.createGain();s.buffer=SFX.buf[k];s.playbackRate.value=(o.rate||1)*(.95+Math.random()*.1);g.gain.value=vol*(mf&&mf[0]<700?1.35:1);let nd=s;
  if(o.lp){const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=o.lp;nd.connect(f);nd=f}
  nd.connect(g);let out=g;if(o.pan&&AC.createStereoPanner){const p=AC.createStereoPanner();p.pan.value=clamp(o.pan,-1,1);g.connect(p);out=p}
  out.connect(SFX.bus);s.start(0);if(o.dur){const n2=AC.currentTime;g.gain.setValueAtTime(g.gain.value,n2+o.dur*.55);g.gain.linearRampToValueAtTime(0,n2+o.dur);s.stop(n2+o.dur+.05)}return s}
const sfxPebble=(v,pan)=>sfxOne(Math.random()<.5?'pa':'pb',v,{pan,cd:.05});
const sfxBlop=v=>sfxOne('blop',v||.5,{cd:.3});
/* 遠くのクジラ：こもらせて小さく。骨からではなく遠い海から */
function sfxWhale(v,delay){setTimeout(()=>{if(!AC||!SFX.buf.whale)return;sfxOne('whale',v,{lp:900,rate:.92,cd:2})},(delay||0)*1000)}
/* 泳ぎ（宿主だけ）：動かし始め・向きを変えた瞬間・強い蹴り出し */
function sfxSwim(ix,iy,dt){const S=SFX.sw;if(!host||state!=='play'){S.on=false;return}
  const l=Math.hypot(ix,iy),on=l>.3,sp=Math.hypot(host.vx,host.vy);
  if(on&&!S.on&&sp<.6){sfxOne(SFX.alt++&1?'sa':'sb',.3+.1*Math.random(),{cd:.35})}
  else if(on&&S.on&&sp>.35){const dp=(ix*S.px+iy*S.py)/(l*(Math.hypot(S.px,S.py)||1));if(dp<-.5)sfxOne('st',.42,{cd:.6})}
  if(on){S.px=ix;S.py=iy}S.on=on}
const _useAb0=useAbility;useAbility=function(){const had=abilCd>0,k=host&&host.kind;_useAb0.apply(this,arguments);if(host&&!had&&abilCd>0&&(HD[k]||{}).ab&&['dash','bash'].includes(HD[k].ab))sfxOne('sp',.55,{cd:.5})};
const _bump0=bump;bump=function(sp,x,y){const was=bumpCd;_bump0.apply(this,arguments);if(was<=0&&bumpCd>0&&host&&sp>.3&&((HD[host.kind]||{}).bx||9)>8/* 小さい生き物（小魚・電気クラゲ）は鳴らさない */)sfxPebble(Math.min(.55,.15+sp*.3),clamp((x-(cx+W/2))/(W/2),-1,1))};
/* 環境音の重ね合わせ */
const ramp=(v,a,b)=>clamp((v-a)/(b-a),0,1);
function sfxUpdate(dt){if(!AC||!SFX.bus)return;const P=host||soul,y=P.y,x=P.x,n=AC.currentTime;let rg=regionAt(x,y);if(inVolc(x,y))rg='volc';
  for(const k of['sea','deep','cur','crack','vent','vbub','dp','sk'])if(SFX.buf[k]&&!SFX.lp[k]){const s=AC.createBufferSource(),g=AC.createGain(),fx={vent:[.5,150],vbub:[.62,380]}[k];s.buffer=SFX.buf[k];s.loop=true;g.gain.value=0;if(fx){s.playbackRate.value=fx[0];const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=fx[1];f.Q.value=.5;s.connect(f).connect(g)}else s.connect(g);g.connect(SFX.bus);s.start(0,Math.random()*SFX.buf[k].duration*.8);SFX.lp[k]={s,g}}
  const dep=ramp(y,420,1200),T={};
  T.sea=.6*dep*(1-.88*ramp(y,2300,3500));
  T.deep=0;/* 旧い深海ループは、新しい録音（dp・sk）に置き換え */
  {const dr=rg==='seabed'||rg==='rift'||rg==='lake'||rg==='forest'||rg==='canyon';
   T.dp=.9*ramp(y,1800,3200)*(dr?1:.35);                                   /* 深海の低いうなり：深くなるほど、開けた深場で大きく */
   T.sk=ramp(y,2400,3400)*(rg==='temple'?.7:rg==='storm'?.55:rg==='rift'?.4:rg==='maze'?.3:0)}  /* 沈んでいくような音：神殿・嵐の海域・裂け目など */
  T.cur=rg==='maze'?.32:rg==='canyon'?.5:0;
  T.crack=rg==='garden'?.3:0;
  const vd=ramp(y,4640,4760);/* 鯨骨の庭より下（火山の底）に降りて初めて聞こえる */
  T.vent=rg==='volc'?.5*vd:0;T.vbub=0;
  if(rg==='volc'){let dm=1e9;for(const v of VENTS2)dm=Math.min(dm,Math.hypot(v.x-x,v.y-y));T.vbub=.35*vd*(1-ramp(dm,30,170))}
  const q=(typeof BOSS!=='undefined'&&BOSS.on)?.6:1,off=state==='title'||state==='intro'||state==='dead';
  for(const k in SFX.lp)SFX.lp[k].g.gain.setTargetAtTime(off?0:(T[k]||0)*q,n,1.8);
  /* 鯨骨の庭：遠いクジラの声を一度だけ（入って少しして） */
  if(rg==='garden'&&!SFX.gone&&state==='play'){SFX.gw=(SFX.gw||0)+dt;if(SFX.gw>7){SFX.gone=true;sfxWhale(.5,0)}}
  /* 鯨骨の庭：カニが歩く足元の小石の音 */
  if(rg==='garden'||rg==='volc'){for(const c of SCRABS){const dx=c.x-x,dy=c.fy-y;if(Math.abs(dx)<150&&Math.abs(dy)<110&&Math.abs(c.vx)>.03&&Math.random()<.28){sfxPebble(.09+.08*Math.random(),clamp(dx/150,-1,1));break}}}}
