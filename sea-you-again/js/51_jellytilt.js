/* ---------- クラゲ：傘が真上固定ではなく、進む向きに少しかたむいて泳ぐ ---------- */
{const _up=update;update=function(dt){_up(dt);
  for(const j of jellies){
    if(j.ang===undefined)j.ang=0;
    /* かたむきの目標：ゆっくり変わる（右へ・左へ・ほぼ真上、をクラゲごとにばらつかせる） */
    const tgt=Math.sin(t*.06+j.ph*3.1)*.62+Math.sin(t*.027+(j.hx||0)*.05)*.3;
    j.ang+=(tgt-j.ang)*Math.min(1,dt*.55);
    /* 傘をすぼめるとき、かたむいた向きへ進む（そのぶん真上へ進む力は少し減る） */
    const k=j.c*.02*Math.sqrt(j.s/6);j.vx+=Math.sin(j.ang)*k;j.vy+=(1-Math.cos(j.ang))*k;
    /* 足（触手）のつけ根も、かたむいた傘に合わせる */
    const cj=Math.cos(j.ang),sj=Math.sin(j.ang),rx=j.s*(1-.18*j.c);
    j.tent.forEach((tn,i)=>{const f=j.nt>1?i/(j.nt-1)-.5:0,ox=f*2*rx*.85,oy=.5;tn[0].x=j.x+ox*cj-oy*sj;tn[0].y=j.y+ox*sj+oy*cj;
      const sg=j.s>12?1.6:1.4;for(let q=1;q<tn.length;q++){const a=tn[q-1],b=tn[q];let ex=b.x-a.x,ey=b.y-a.y;const el=Math.hypot(ex,ey)||1;b.x=a.x+ex/el*sg;b.y=a.y+ey/el*sg}})}}}
