/* ---------- 大きな飾り：庭の巨大な鯨の骨・神殿の壁画 ---------- */
/* 神殿の壁画：回廊の奥の壁に彫られた3つの場面（石の壁・額縁・浮き彫り） */
const MURAL_GLOW=[];
function stoneWall(g,w,h,base){for(let y=0;y<h;y++)for(let x=0;x<w;x++){const row=Math.floor(y/8),off=(row%2)*10,bx=(x+off)%20,mort=bx===0||y%8===0,c=h2(Math.floor((x+off)/20)+row*31,row)*.14+n2(x*.2,y*.2)*.1;
  const m=mort?.62:.86+c;g.fillStyle=`rgb(${base[0]*m|0},${base[1]*m|0},${base[2]*m|0})`;g.fillRect(x,y,1,1)}}
/* 壁画4枚は 60_murals.js で描く */
