/* ---------- 異界（海溝より下）の共通部分 ---------- */
let regW=[30,58,112],regA=[.01,.01,.03],regName='pro';
function regionTick(){const rg=regionAt(camX+W/2,camY+H/2);regName=rg;const th=TH[rg];const tw=th.water||[30,58,112],ta=th.amb||[.006,.012,.03];
  const dk=(typeof BOSS!=='undefined'&&BOSS.on)?dark:0;regW=mix(regW,tw,.03);regA=mix(regA,mix(ta,[.003,.004,.008],dk),.03)}
/* 地形の上に重ねる絵（鯨の骨・壁画など） */
const decos=[];
function drawDeco(ctx){for(const d of decos){if(d.x+d.c.width<cx||d.x>cx+W||d.y+d.c.height<cy||d.y>cy+H)continue;ctx.drawImage(d.c,Math.round(d.x-cx),Math.round(d.y-cy))}}
