/* ---------- ボス戦：広間に入ったら、後ろの扉（D3）が閉まる ----------
   ・ボス戦のムービーが始まったら、石の扉がゴゴゴ…と元の位置へ戻って閉じる
   ・保存するときは「開いている」として保存する（ボス戦の途中で保存しても、外に閉め出されないように）
   ・ボス戦をやり直す（戻される）ときは、扉をまた開けた状態に戻す */
{const _u=update;update=function(dt){
  _u.apply(this,arguments);
  const d=G.doors.D3;if(!d)return;
  const fight=BOSS.on&&!BOSS.done;
  if(fight&&d.open>=1&&!d.cl)d.cl=.001,d.snd=0;
  if(d.cl>0){
    if(!fight&&!BOSS.done){/* やり直し：扉を開けた状態へ戻す */
      d.cl=0;d.open=1;d.on=false;d.ox=d.dx*(d.x1-d.x0)*1.05;d.oy=0;return}
    if(d.cl<1){const P=host||soul;
      if(!P||P.y<3936||P.y>4000||P.x<300||P.x>440){/* 扉のすき間に誰かいるあいだは、閉めるのを待つ */
        if(!d.snd){d.snd=1;try{rumbleSE(2.6);tone(48,2.4,.2,'sawtooth',36)}catch(e){}}
        d.cl=Math.min(1,d.cl+dt*.45);
        if(R()<.4)dust.push({x:d.x0+R()*(d.x1-d.x0)+d.ox,y:d.y1+d.oy,vx:(R()-.5)*.5,vy:-.1,l:1});
        shake=Math.max(shake,3);
        if(d.cl>=1){try{tone(38,1.2,.3,'sine',26);FXC.land(.12)}catch(e){}shake=Math.max(shake,7);for(let i=0;i<24;i++)dust.push({x:d.x0+R()*(d.x1-d.x0),y:d.y0,vx:(R()-.5)*1.4,vy:-R()*.8,l:1.6})}}}
    const w=d.x1-d.x0;d.open=1-d.cl;d.ox=d.dx*w*d.open*1.05;d.oy=0;d.on=d.cl>.3}}}
/* 保存は「開いている」として */
{const _sg=saveGim;saveGim=function(){const d=G.doors.D3,o=d&&d.open;if(d&&d.cl>0)d.open=Math.max(o,.99);try{return _sg.apply(this,arguments)}finally{if(d)d.open=o}}}
