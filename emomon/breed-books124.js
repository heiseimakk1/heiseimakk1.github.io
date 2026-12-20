'use strict';
// One-time reference books. No item-slot, summon, or breeding outcome dependency.
const EmoBreedBooks124=(()=>{
 const author='ギンロク';
 const vols=[
  {title:'基礎',price:30,deck:'弟子になった覚えはない？　まず一冊読んでから決めたまえ。',sections:[
   ['01｜絵文字を1〜5個、並べたまえ','動物の絵文字は<strong>種族</strong>の手がかり。色やモチーフは<strong>体色・顔・模様・材質</strong>に影響する。🔥なら赤い体色、🪽なら羽毛の翼が出やすい。気になる絵文字を重ねると、その特徴が出やすくなることもある。まずは並べて召喚してみたまえ。'],
   ['02｜レシピは、順番まで渡すこと','<strong>同じ絵文字を同じ順番に</strong>並べれば、今の召喚では誰がやっても<strong>種族・特性・性格・初期技</strong>は同じだ。並べ替えれば別のレシピ。友人に教えるときは、順番まで写すのを忘れないことだ。'],
   ['03｜姿までは、私にも読めない','<strong>体色や顔、模様などの見た目</strong>は別の抽選だ。同じレシピでも、違う姿が生まれる。あとから覚えた技や育成の結果も別だ。そこまで再現できたら、私の仕事がひとつ減ってしまう。']
  ],next:'次号【応用】では、親から子へ何が伝わるかを教えよう。個体値、技、見た目。親の強さを写せばいい、なんて話ではないぞ。'},
  {title:'応用',price:50,deck:'親の強さと、子の生まれつきは別だ。私も昔、一度だけ勘違いした。',sections:[
   ['01｜個体値は3つ継承、1つ再抽選','攻撃・防御・速さ・魔力には、生まれつきの補正値である<strong>個体値</strong>がある。子は<strong>4つのうち3つ</strong>を、項目ごとに両親のどちらかから継ぐ。残り1つは引き直しだ。世代を重ねると再抽選の振れ幅は広がるが、<strong>世代や親の育成後の数字がそのまま強さになるわけではない</strong>。得意な訓練は親に似ることもある。'],
   ['02｜引き継ぐのは技。練度は別だ','子の種族の<strong>固有技</strong>に加えて、ふつうは両親から固有技以外を1つずつ継ぐ。使い込んだ技は少し出やすくなるが、子の技は<strong>Lv.1から</strong>。まれに先祖の技や、組み合わせで別の技が目覚めることもある。'],
   ['03｜似せたいなら、道具を選びたまえ','通常の配合では種族や性格・特性は親に由来するが、顔や色は親のコピーとは限らない。狙いに合わせて<strong>骨格の化石・色彩の結晶・技の巻物</strong>などを、親1体に1つずつ。道具を消費するのは子を迎えるときだけで、<strong>親は宿舎に残る</strong>。ここは安心したまえ。']
  ],next:'次号【極意】では、親を並べたときに現れる光の話をする。初めて見た私も驚かなかったぞ。……驚いた顔は見せなかった。'},
  {title:'極意',price:70,deck:'親を並べたまえ。目を凝らすのは、二体のあいだだ。',sections:[
   ['01｜光ったら、親とは違う種族の見込みあり','相性のある親を配合画面に並べると、<strong>二体のあいだに光</strong>が出る。左右を入れ替えても同じだ。光は、親とは違う<strong>配合種</strong>が生まれるかもしれない合図。光っただけで自慢するのは、まだ早いぞ。'],
   ['02｜外れたら、育成を挟まずにもう一度','骨格や姿、特性などを指定する一部の道具は、光が出る配合を妨げる。狙うならまず外してみたまえ。光ってもいつもどおりの子が生まれたら、結果の<strong>「同じ親で再挑戦」</strong>へ。育成を始めなくていい。道具を持たせていたら<strong>「道具を外して再挑戦」</strong>を選べる。道具は減らないぞ。'],
   ['03｜手帳の先は、君が見つけたまえ','配合種どうしにも、光で反応する組み合わせがあるようだ。通常のエモモンは、どの種族にも相性のある相手がいそうだが、私がここに書けたのは三組まで。……私の腕がここまでという意味ではないぞ。残りは君が見つけてみたまえ。']
  ]}
 ];
 const fieldNotes127=[
  ['走竜種','脚鳥種','尾走鳥種'],
  ['海月種','輪環種','月輪海月種'],
  ['双頭種','双頭種','三嶺竜種']
 ];
 const fieldJournal127=()=>'<details class="emBookJournal127"><summary><span>私の配合手帳</span><small>ネタバレ・3組</small></summary>'+
  '<div class="emBookJournalBody127"><p>私が確かめた、通常種どうしの配合だ。ここに載せた親でも、光は確定の合図ではないぞ。</p>'+
  '<ol>'+fieldNotes127.map(([a,b,c],i)=>'<li><span class="emBookJournalNo127" aria-hidden="true">0'+(i+1)+'</span><div><span class="emBookParents127">'+a+' <span aria-label="と">×</span> '+b+'</span><strong>'+c+'</strong></div></li>').join('')+'</ol>'+
  '<p class="emBookJournalFoot127">同じ種族を掛け合わせるときも、別々の二体を用意すること。</p></div></details>';
 const title=i=>'配合の書【'+vols[i].title+'】';
 const validMask=mask=>Number.isInteger(mask)&&mask>=0&&mask<=7;
 const maskOf=data=>validMask(data?.breedBooks124)?data.breedBooks124:0;
 const icon='<span class="emBookGlyph" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 5c-3.3-2-5.8-1.8-9-.7v14.4c3.2-1.1 5.7-1.3 9 .7 3.3-2 5.8-1.8 9-.7V4.3c-3.2-1.1-5.7-1.3-9 .7Zm0 0v14.4M6.4 8.5a6.7 6.7 0 0 1 3.1.6m-3.1 3.1a6.7 6.7 0 0 1 3.1.6m5-3.7a6.7 6.7 0 0 1 3.1-.6m-3.1 4.3a6.7 6.7 0 0 1 3.1-.6"/></svg></span>';
 const example='<div class="emBookRecipe" aria-label="絵文字の並べ方の例"><div><b>同じレシピ</b><code>🔥 🐉 🪽</code><b>＝</b><code>🔥 🐉 🪽</code></div><div><b>別のレシピ</b><code>🐉 🔥 🪽</code></div></div>';
 const shop=()=>'<section class="emBookShelf" aria-label="配合の書"><h3>'+icon+'配合の書</h3><p>1冊ずつ購入。買った本は道具箱の「大事なもの」で読めます。</p><div class="emBookCards">'+vols.map((v,i)=>'<article class="emBookEntry" data-vol="'+(i+1)+'"><div class="emBookLabel">'+icon+'<div><strong>'+title(i)+'</strong><small>'+v.price+' G · 1回限り</small></div></div><button type="button" data-embook-buy="'+i+'" aria-label="'+title(i)+'を'+v.price+' Gで買う" onclick="emBookBuy124('+i+')" disabled>'+v.price+' Gで買う</button></article>').join('')+'</div><p id="emBookShopStatus" role="status"></p></section>';
 const bag=(mask)=>!mask?'':'<section class="emBookShelf emBookCollection" aria-label="所持している配合の書"><h3>'+icon+'配合の書</h3><div class="emBookCards">'+vols.map((v,i)=>!(mask&(1<<i))?'':'<article class="emBookEntry" data-vol="'+(i+1)+'"><div class="emBookLabel">'+icon+'<strong>'+title(i)+'</strong></div><button type="button" aria-label="'+title(i)+'を読む" onclick="emBookOpen124('+i+')">読む</button></article>').join('')+'</div></section>';
 const reader=(i,mask)=>{
  const v=vols[i],next=vols[i+1];
  return '<article class="emBookReader" data-vol="'+(i+1)+'"><div class="emBookCover"><p class="emBookKicker">配合の書　巻 0'+(i+1)+' / 03</p><h2 class="emBookTitle" id="emBookHeading" tabindex="-1">'+title(i)+'</h2>'+icon+'<p class="emBookDeck">'+v.deck+'</p><p class="emBookAuthor127">著：自称プロエモモントレーナー <b>'+author+'</b></p></div><div class="emBookPages" tabindex="0" role="region" aria-label="本文">'+v.sections.map(([h,p],j)=>'<section class="emBookSection"><h3>'+h+'</h3><p>'+p+'</p>'+(i===0&&j===1?example:'')+'</section>').join('')+(i===2?fieldJournal127():'')+(v.next?'<aside class="emBookNext"><b>次号予告</b><p>'+v.next+'</p></aside>':'')+'</div><div class="emBookActions">'+(next&&(mask&(1<<(i+1)))?'<button type="button" onclick="emBookOpen124('+(i+1)+')">次の巻【'+next.title+'】へ</button>':'')+'<form method="dialog"><button type="submit" class="hot">本を閉じる</button></form></div></article>';
 };
 return {vols,title,validMask,maskOf,shop,bag,reader};
})();
