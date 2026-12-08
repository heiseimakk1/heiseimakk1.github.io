/* ---------- 大深海の背景を泳ぐ、巨大なホウライエソ：体は背景の水に溶け込む色、発光器官だけくっきり光る ---------- */
const VP={Ls:230};
function vfScene(ctx,mode){if(OC.gone)return;
  if(!ocBgOn())return;const al=ocBgAlpha();if(al<=.01)return;
  const B=mode==='body',Ls=VP.Ls,f=.5,mx=cx+W/2,my=cy+H/2,wy=3310+Math.sin(t*.05)*34,ox=Math.round((VF.x-mx)*f+W/2),oy=Math.round((wy-my)*f+H/2),dir=VF.d;
  if(ox<-Ls-160||ox>W+Ls+160||oy<-140||oy>H+140)return;
  const wc=BW.wc,bl=(r,g,b,k)=>`rgb(${(wc[0]*(1-k)+r*k)|0},${(wc[1]*(1-k)+g*k)|0},${(wc[2]*(1-k)+b*k)|0})`;
  const BONE=bl(207,234,244,.4),BONE2=bl(143,185,204,.4),BONE3=bl(95,141,166,.38),FT=bl(29,74,107,.6),FM=bl(46,106,140,.5),FB=bl(95,156,186,.5),RIM1=bl(127,194,220,.42),RIM2=bl(159,212,232,.42),MEM=bl(79,143,176,.4),TOOTH=bl(232,246,251,.5),FANG=bl(255,255,255,.55),FANG2=bl(188,217,230,.45),FANG3=bl(127,169,187,.4),LURE=bl(166,220,240,.45),BARB=bl(154,210,232,.45),VISC=bl(16,40,58,.6),BLAD=bl(191,230,242,.4),EYE=bl(6,21,31,.85);
  const GLOW=[159,240,255],GLOWH=[230,252,255];
  const X=i=>ox-dir*i;
  const px=(x,y,c,a)=>{ctx.globalAlpha=al*(a===undefined?1:a);ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),1,1)};
  const P=(i,y,c,a)=>{if(B)px(X(i),oy+y,c,a)};
  const Ln=(i0,y0,i1,y1,c,a)=>{if(!B)return;const n=Math.ceil(Math.max(Math.abs(i1-i0),Math.abs(y1-y0)))+1;for(let k=0;k<=n;k++)px(X(i0+(i1-i0)*k/n),oy+y0+(y1-y0)*k/n,c,a)};
  const G=(i,y,c,a)=>{if(!B)eP(X(i)+cx,oy+y+cy,c,Math.min(1.4,a)*al)};
  const Hl=(i,y,r,c,a)=>{if(!B)L(X(i)+cx,oy+y+cy,r*2.4,c,a*1.5*al)};
  const hT=i=>{let h;if(i<38)h=4+14*Math.pow(Math.sin(Math.PI/2*i/38),.8);else h=3.5+14.5*Math.pow(Math.max(0,1-(i-38)/(Ls-38+30)),1.25);return h*.9},
        hB=i=>{let h;if(i<38)h=4+16*Math.pow(Math.sin(Math.PI/2*i/38),.8);else h=3.5+15.5*Math.pow(Math.max(0,1-(i-38)/(Ls-38+30)),1.2);return h},
        yo=i=>Math.sin(t*1.7-i*.026)*(.4+5.5*Math.pow(i/Ls,1.5));
  if(B){ctx.save();
    /* 1) 透けた体 */
    for(let i=0;i<=Ls;i++){const y0=yo(i),ht=hT(i),hb=hB(i);
      for(let y=-Math.ceil(ht);y<=Math.ceil(hb);y++){const u=(y<0)?-y/ht:y/hb;let c,a;if(y<0){c=u>.6?FT:FM;a=.55-.3*(1-u)}else{c=u>.55?FB:FM;a=.22+.28*u}if(h1(i>>1,y)>.93)a+=.1;P(i,y0+y,c,a)}
      P(i,y0-ht,RIM1,.55);P(i,y0+hb,RIM2,.55)}
    /* 2) 浮き袋と内臓の影 */
    for(let i=78;i<=140;i++){const y0=yo(i),w=Math.sin(Math.PI*(i-78)/62);for(let y=-4;y<=1;y++)P(i,y0+y-Math.round(w*2),BLAD,.14+.08*w)}
    for(let i=70;i<=118;i++){const y0=yo(i),w=Math.sin(Math.PI*(i-70)/48),hb=hB(i);for(let y=Math.round(hb*.25);y<=Math.round(hb*.25+w*7);y++)P(i,y0+y,VISC,.38)}
    /* 3) 背骨・あばら骨 */
    for(let i=40;i<=Ls-6;i++){const y0=yo(i);P(i,y0,BONE,.9);if(i%3===0){P(i,y0-1,BONE,.8);P(i,y0+1,BONE2,.7)}}
    for(let i=44;i<=Ls-14;i+=3){const y0=yo(i),ht=hT(i)*.62,hb=hB(i)*.6,ph=i%6===0?1:.6;Ln(i,y0-1,i+4,y0-ht,BONE2,.65*ph);Ln(i,y0+1,i+4,y0+hb,BONE2,.6*ph)}
    for(let i=52;i<=170;i+=7){const y0=yo(i),hb=hB(i);for(let k=0;k<=1;k+=.07)P(i+k*9+k*k*5,y0+2+Math.sin(k*1.45)*hb*.82,BONE,.55)}
    /* 4) 頭 */
    {const y0=yo(0),gp=2+2.5*Math.pow(Math.sin(t*.6),2);
      Ln(2,y0-3,16,y0-10,BONE,.9);Ln(16,y0-10,34,y0-14,BONE,.9);Ln(34,y0-14,44,y0-9,BONE2,.9);Ln(44,y0-9,46,y0+4,BONE2,.75);Ln(1,y0,18,y0+3,BONE,.9);Ln(18,y0+3,36,y0+5,BONE,.8);
      Ln(-9,y0+5+gp,10,y0+9+gp,BONE,1);Ln(10,y0+9+gp,30,y0+13+gp*.5,BONE,.95);Ln(30,y0+13+gp*.5,38,y0+8,BONE2,.9);Ln(-9,y0+5+gp,-5,y0+1+gp,BONE,.9);Ln(-5,y0+1+gp,6,y0+3+gp,BONE2,.7);
      for(let i=2;i<=26;i+=3){P(i,y0+4,TOOTH,.9);P(i,y0+5,TOOTH,.55)}
      for(const[i,len]of[[-8,12],[-3,17],[3,20],[9,17],[15,13],[21,10]])for(let k=0;k<=len;k++){const q=k/len,xx=i-q*q*5-q*1.5,yy=y0+6+gp-k*.96;P(xx,yy,q>.8?FANG:q>.4?TOOTH:FANG2,.98-q*.1);if(q<.7){P(xx+1,yy,FANG3,.7);if(q<.35)P(xx+2,yy,BONE3,.5)}}
      for(let a=0;a<6.3;a+=.22)P(27+Math.cos(a)*6.3,y0-5+Math.sin(a)*6.3,BONE2,.8);
      for(let yy=-4;yy<=4;yy++)for(let xx=-4;xx<=4;xx++)if(xx*xx+yy*yy<=13)P(27+xx,y0-5+yy,EYE,.95);
      for(let k=0;k<3;k++)for(let a=-1.3;a<1.3;a+=.1)P(50+k*3+Math.cos(a)*5,y0+1+Math.sin(a)*(10+k*2),k?BONE3:BONE2,.55-k*.1);
      for(let k=0;k<7;k++){const a=1.2+k*.12;Ln(52,y0+9,52+Math.cos(a)*16+k,y0+9+Math.sin(a)*14,BONE3,.5)}P(52,y0+9,BONE2,.8)}
    /* 5) ひれ */
    for(let k=0;k<9;k++){const i=118+k*3.4,y0=yo(i),top=y0-hT(i),len=9+Math.sin(k/8*Math.PI)*7;Ln(i,top,i+len*.9+3,top-len,BONE2,.65);for(let q=0;q<len;q+=2)P(i+(len*.9+3)*q/len+1.5,top-q-1,MEM,.2)}
    for(let k=0;k<7;k++){const i=184+k*3,y0=yo(i),bt=y0+hB(i),len=8+Math.sin(k/6*Math.PI)*5;Ln(i,bt,i+len*.8+2,bt+len,BONE2,.55)}
    {const y0=yo(Ls);for(let k=-5;k<=5;k++){const l2=22-Math.abs(k)*1.2;Ln(Ls-6,yo(Ls-6),Ls+l2,y0+k*5.2,k%2?BONE2:BONE,.6)}for(let k=-5;k<5;k++)for(let q=.2;q<1;q+=.2)P(Ls+(22-Math.abs(k)*1.2)*q,y0+(k+.5)*5.2*q,MEM,.2)}
    /* 6) 背びれの糸（うしろへたなびく） */
    {const i0=44,y0=yo(i0)-hT(i0);for(let k=0;k<=70;k++){const q=k/70;P(i0+q*100+Math.sin(q*2.2)*3,y0-14*Math.sin(Math.min(1,q*3)*Math.PI/2)*(1-q*.4)+Math.sin(t*1.6-q*6)*6*q+q*10,LURE,.78-q*.3)}}
    /* 7) あごの下のひげ（うしろへ長くたなびく） */
    {const i0=-4,y0=yo(0)+8;for(let k=0;k<=110;k++){const q=k/110,w=Math.sin(t*1.9-q*7+1)*7*Math.pow(q,.8),lx=i0+q*130,ly=y0+q*16+w;P(lx,ly,BARB,.8-q*.35);if(k%9===0&&q>.35&&q<.95){const a=(k%18===0?1:-1);Ln(lx,ly,lx+7,ly+a*4+Math.sin(t*2.4+k)*2,BARB,.45)}}}
    ctx.restore();return}
  /* ---- 光る部分：くっきり見える（背景の暗さに関係なく） ---- */
  {const i0=44,y0=yo(i0)-hT(i0),q=1,lx=i0+q*100+Math.sin(q*2.2)*3,ly=y0-14*Math.sin(Math.PI/2)*(1-q*.4)+Math.sin(t*1.6-q*6)*6*q+q*10,gl=.8+.2*Math.sin(t*3.1);
    G(lx,ly,GLOWH,1.1*gl);for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]])G(lx+a,ly+b,GLOW,.9*gl);Hl(lx,ly,7,GLOW,.28*gl)}
  {const i0=-4,y0=yo(0)+8,q=1,lx=i0+q*130,ly=y0+q*16+Math.sin(t*1.9-q*7+1)*7,gl=.75+.25*Math.sin(t*2.7);
    G(lx,ly,GLOWH,1.1*gl);for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]])G(lx+a,ly+b,GLOW,.8*gl);Hl(lx,ly,9,GLOW,.3*gl)}
  /* 目の反射 */
  {const y0=yo(0);G(25,y0-8,GLOWH,.9);G(26,y0-8,GLOW,.7);G(25,y0-7,GLOW,.6)}
  /* おなかの発光器官：2列、波のように光る */
  for(let i=34,n=0;i<=Ls-28;i+=5,n++){const y0=yo(i),yb=y0+hB(i)-1.5,gl=.4+.6*Math.max(0,Math.sin(t*3-i*.13));
    G(i,yb,GLOWH,.65+.45*gl);G(i,yb+1,GLOW,.5+.45*gl);G(i+1,yb,GLOW,.5+.45*gl);if(n%3===0)Hl(i,yb,3,GLOW,.1+.14*gl)}
  for(let i=44;i<=Ls-40;i+=8){const y0=yo(i),yb=y0+hB(i)*.45,gl=.35+.65*Math.max(0,Math.sin(t*2.4-i*.16+1));G(i,yb,GLOW,.35+.5*gl)}
}
/* 泳ぐ動き（左右にゆっくり往復） */
{const _u=update;update=function(dt){_u.apply(this,arguments);if(state==='play'||state==='title2'){VF.x+=VF.d*.18*dt*60;if(VF.x<150)VF.d=1;else if(VF.x>880)VF.d=-1}}}
{const _dl=drawLayer;drawLayer=function(ctx,li){_dl.apply(this,arguments);if(li===1){try{vfScene(ctx,'body')}catch(e){}}}}
{const _rd=realmDraw;realmDraw=function(){_rd.apply(this,arguments);try{vfScene(null,'glow')}catch(e){}}}
