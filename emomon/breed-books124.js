'use strict';
// One-time reference books. No item-slot, summon, or breeding outcome dependency.
const EmoBreedBooks124=(()=>{
 const author='ギンロク';
 const vols=[
  {title:'基礎',price:60,deck:'弟子になった覚えはない？　まず一冊読んでから決めたまえ。',sections:[
   ['01｜絵文字を1〜5個、並べたまえ','どんな子に会いたい？　まずは、その子に似た絵文字を一つ選んでみたまえ。<strong>種族</strong>を決める手がかりになるぞ。<br>どの絵文字にも<strong>形か色</strong>のヒントがある。翼が生えない子でも、羽の白が差し色になることがある。全部の特徴が一度に出るとは限らんぞ。'],
   ['02｜レシピは並び順も大事だ','下の例を見比べたまえ。後ろの2個を入れ替えるだけで、出会う種族や技が変わることもあるぞ。<br><strong>同じ絵文字を同じ順番に</strong>並べれば、ふつうは種族・性格・特性・最初の技が同じだ。だが、魚の絵文字を入れたときなどは、同じ並びでも別の種族に出会えることがある。<br>友人に教えるときは、絵文字の並び順まで写すのを忘れないことだ。'],
   ['03｜姿までは、さすがの私にも読めない','同じレシピでも、<strong>体色・顔・模様・質感</strong>には個体差がある。相性のいい絵文字を合わせると、思いがけない飾りやしぐさが見られることもあるぞ。<br>狙った特徴があるなら、同じ絵文字を重ねてみたまえ。形や色のヒントを一つ選ぶときは、同じ絵文字を<strong>3個分まで</strong>数える。では4個目は無駄かね？　質感には5個目まで効くことがあるし、<strong>同じ4個に別の1個</strong>を足して初めて効く組み合わせもあるんだ。<br>あとから覚えた技や、鍛えた分の強さまではレシピで再現できん。そこまで再現できたら、私の仕事が減ってしまう。']
  ],next:'次の『配合の書【基礎】』では、親から子へ何が伝わるかを教えよう。個体値、技、見た目。親を鍛えた成果がどこに表れるか、君には分かるかね？'},
  {title:'基礎',price:100,deck:'配合では親を2体選ぶ。親の強さがそのまま子に伝わると思ったかね？　私も昔、一度だけ勘違いした。',sections:[
   ['01｜個体値は3つ継承、1つ再抽選','攻撃・防御・速さ・魔力には、生まれつきの補正値である<strong>個体値</strong>がある。子は<strong>4つのうち3つ</strong>を、項目ごとにどちらかの親から継ぐ。残る1つは引き直しだ。第5・第10・第15世代で、その振れ幅が広がるぞ。<br>では、親を鍛える意味は？　両親がどの能力を伸ばしてきたかは、子の<strong>訓練の伸びやすさ</strong>に関わる。親の能力をそのまま写すわけではないのだ。'],
   ['02｜引き継ぐのは技。練度は別だ','子は自分の種族の<strong>固有技</strong>を持ち、ふつうは両親から固有技以外の技を1つずつ継ぐ。親が何度も使った技ほど、候補の中で少し選ばれやすい。ただし、子は<strong>Lv.1から</strong>だ。まれに先祖の技を覚えたり、技の組み合わせから別の技が生まれたりもするぞ。'],
   ['03｜似せたいなら、道具を選びたまえ','配合では、親を呼んだ絵文字を並べ直す必要はない。子にどこを似せたいかで、親に持たせる道具を選ぶんだ。<br>骨格なら<strong>骨格の化石</strong>、体色と差し色なら<strong>色彩の結晶</strong>、技なら<strong>技の巻物</strong>がある。体色が似ても、模様まで同じとは限らんぞ。<br>持たせられる道具は親1体につき1つ。使える組み合わせを確かめたまえ。子の育成を始めると道具を消費する。<strong>親は宿舎に残る</strong>。ここは安心したまえ。']
  ],next:'次の『配合の書【極意】』では、親を並べたときに現れる光の話をする。初めて見た私も驚かなかったぞ。……驚いた顔は見せなかった。'},
  {title:'極意',price:140,deck:'親を並べたまえ。目を凝らすのは、二体のあいだだ。',sections:[
   ['01｜光ったら、親とは違う種族の見込みあり','配合する親を選んだら、<strong>二体のあいだの光</strong>に注目したまえ。親とは違う<strong>配合種</strong>が生まれるかもしれない合図だ。絵文字の並び順は大事だったな。配合では、親の左右を入れ替えても相性は同じだ。光っただけで自慢するのは、まだ早いぞ。'],
   ['02｜外れたら、育成を挟まずにもう一度','相性のいい二体でも、骨格の化石や姿写しの鏡など、一部の道具を持たせると光らない。迷ったら、まず道具を外してみたまえ。<br>光ったのに配合種が生まれなかったら、結果画面で<strong>「同じ親で再挑戦」</strong>を選べる。道具を持たせた場合は<strong>「道具を外して再挑戦」</strong>だ。どちらも育成を挟まずに試せるし、再挑戦で道具は減らないぞ。'],
   ['03｜手帳の先は、君が見つけたまえ','通常種どうしでも、光るのは一部の組み合わせだ。中には同じ種族の二体で光る組もある。さらに、配合種どうしで光る組み合わせもあるぞ。私の手帳に載せたのは、まず三組。……私の腕がここまでという意味ではないぞ。残りは君が見つけてみたまえ。']
  ]}
 ];
 const fieldNotes127=[
  ['走竜種','脚鳥種','梟獣種'],
  ['海月種','輪環種','月輪海月種'],
  ['双頭種','双頭種','三竜種']
 ];
 const fieldJournal127=()=>'<details class="emBookJournal127"><summary><span>私の配合手帳</span><small>ネタバレ・3組</small></summary>'+
  '<div class="emBookJournalBody127"><p>私が確かめた、通常種どうしの組み合わせだ。光っても、手帳どおりの子が必ず生まれるわけではないぞ。</p>'+
  '<ol>'+fieldNotes127.map(([a,b,c],i)=>'<li><span class="emBookJournalNo127" aria-hidden="true">0'+(i+1)+'</span><div><span class="emBookParents127">'+a+' <span aria-label="と">×</span> '+b+'</span><strong>'+c+'</strong></div></li>').join('')+'</ol>'+
  '<p class="emBookJournalFoot127">同じ種族どうしの配合にも、別々の二体が必要だ。</p></div></details>';
 const title=i=>(i===0?'召喚':'配合')+'の書【'+vols[i].title+'】';
 const validMask=mask=>Number.isInteger(mask)&&mask>=0&&mask<=7;
 const maskOf=data=>validMask(data?.breedBooks124)?data.breedBooks124:0;
 const icon='<span class="emBookGlyph" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 5c-3.3-2-5.8-1.8-9-.7v14.4c3.2-1.1 5.7-1.3 9 .7 3.3-2 5.8-1.8 9-.7V4.3c-3.2-1.1-5.7-1.3-9 .7Zm0 0v14.4M6.4 8.5a6.7 6.7 0 0 1 3.1.6m-3.1 3.1a6.7 6.7 0 0 1 3.1.6m5-3.7a6.7 6.7 0 0 1 3.1-.6m-3.1 4.3a6.7 6.7 0 0 1 3.1-.6"/></svg></span>';
 const runnerRecipe=['🐉','🪽','🩷'];
 const seals=(tokens,render=e=>e)=>'<span class="example44">'+tokens.map(render).join('')+'</span>';
 const runnerExample=render=>seals(runnerRecipe,render)+'をこの順に並べてみろ。私は走竜種に出会ったぞ。中には桃色の体に羽毛の翼を持つ子もいたんだ。';
 const runnerPlate=render=>'<p>例えば、'+runnerExample(render)+'</p>'+
  '<figure class="emBookRunner46"><img src="runner-rose.png" width="140" height="140" alt="桃色の体に白い羽毛の翼を持つ走竜種"><figcaption>姿の一例</figcaption></figure>';
 const example=render=>{
  const [dragon,wing,heart]=runnerRecipe;
  return '<div class="emBookRecipe" aria-label="絵文字の並べ方の例">'+
   '<div><b>走竜種の例</b>'+seals(runnerRecipe,render)+'</div>'+
   '<div><b>後ろの2個を入れ替えると？</b>'+seals([dragon,heart,wing],render)+'</div></div>';
 };
 const shop=()=>'<section class="emBookShelf" aria-label="召喚と配合の書"><h3>'+icon+'召喚と配合の書</h3><p>1冊ずつ購入。買った本は道具箱の「大事なもの」で読めます。</p><div class="emBookCards">'+vols.map((v,i)=>'<article class="emBookEntry" data-vol="'+(i+1)+'"><div class="emBookLabel">'+icon+'<div><strong>'+title(i)+'</strong><small>'+v.price+' G · 1回限り</small></div></div><button type="button" data-embook-buy="'+i+'" aria-label="'+title(i)+'を'+v.price+' Gで買う" onclick="emBookBuy124('+i+')" disabled>'+v.price+' Gで買う</button></article>').join('')+'</div><p id="emBookShopStatus" role="status"></p></section>';
 const bag=(mask)=>!mask?'':'<section class="emBookShelf emBookCollection" aria-label="所持している召喚と配合の書"><h3>'+icon+'召喚と配合の書</h3><div class="emBookCards">'+vols.map((v,i)=>!(mask&(1<<i))?'':'<article class="emBookEntry" data-vol="'+(i+1)+'"><div class="emBookLabel">'+icon+'<strong>'+title(i)+'</strong></div><button type="button" aria-label="'+title(i)+'を読む" onclick="emBookOpen124('+i+')">読む</button></article>').join('')+'</div></section>';
 const reader=(i,mask,render)=>{
  const v=vols[i],next=vols[i+1];
  return '<article class="emBookReader" data-vol="'+(i+1)+'"><div class="emBookCover"><p class="emBookKicker">書庫　0'+(i+1)+' / 03</p><h2 class="emBookTitle" id="emBookHeading" tabindex="-1">'+title(i)+'</h2>'+icon+'<p class="emBookDeck">'+v.deck+'</p><p class="emBookAuthor127">著：自称プロエモモントレーナー <b>'+author+'</b></p></div><div class="emBookPages" tabindex="0" role="region" aria-label="本文">'+v.sections.map(([h,p],j)=>'<section class="emBookSection"><h3>'+h+'</h3><p>'+p+'</p>'+(i===0&&j===0?runnerPlate(render):i===0&&j===1?example(render):'')+'</section>').join('')+(i===2?fieldJournal127():'')+(v.next?'<aside class="emBookNext"><b>次号予告</b><p>'+v.next+'</p></aside>':'')+'</div><div class="emBookActions">'+(next&&(mask&(1<<(i+1)))?'<button type="button" onclick="emBookOpen124('+(i+1)+')">'+title(i+1)+'へ</button>':'')+'<form method="dialog"><button type="submit" class="hot">本を閉じる</button></form></div></article>';
 };
 return {vols,title,validMask,maskOf,shop,bag,reader,runnerExample};
})();
