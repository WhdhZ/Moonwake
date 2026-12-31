const fishIds=['silver','bream','glow','koi'];
const products={
 silver:['银鱼',0,9,'适合清炖的鲜鱼。可以带到候船屋的壁炉煮汤，也可以在夜市出售。',0x82e2e5],
 bream:['樱鲷',0,18,'鳞片像被夕阳染红，夜市的鱼贩最喜欢拿它做刺身。',0xff806f],
 glow:['星灯鱼',0,34,'像提着小灯的星星。带着鱼饵去晚霞钓台，更容易遇见它。',0x9093ff],
 koi:['金月锦鲤',0,60,'月色下才肯咬钩的珍稀金鱼。鱼鳞会映出一弯月亮。',0xffbb35],
 bait:['虾米饵',4,2,'下次成功收竿时自动消耗一份，显著增加稀有鱼出现的机会。'],
 rod:['青竹鱼竿',48,0,'永久拓宽钓鱼时的青色区域。买下后自动装备，不会损坏。'],
 cake:['桂花团子',6,3,'香甜软糯。吃掉一串，90 秒内行走和奔跑加快 30%。'],
 soup:['鲜鱼汤',15,7,'趁热喝下，接下来 90 秒每次成功收竿都能钓到双份鱼。'],
 firework:['花火筒',9,4,'在室外打开背包燃放，让夜空开出一场小烟花。'],
 mint:['薄荷围巾',30,0,'织着潮水纹的青绿色围巾。购买后可以在背包里随时换回红色。'],
 iris:['紫藤围巾',35,0,'柔软的紫藤色羊毛，配上一道金边。购买后可在背包里换装。'],
 ticket:['纪念船票',0,0,'候船屋的铜章在票面留下了一个月牙。每位旅人只发一张。'],
 shell:['月贝',0,0,'背包里的任务物品，收齐三枚后交给枫灯夜市的阿杏。'],
 core:['归航灯芯',0,0,'把贝壳、银鳞和花火三枚灯芯交给小葵，就能点亮灯塔。']
};
const vendors={
  6:{name:'桂花茶铺',stock:['cake','soup'],line:'甜团子提脚力，鲜鱼汤能让你一次钓两尾。'},
  7:{name:'潮生鱼行',stock:['bait','rod'],line:'按品种收鱼。点选一条鱼，用「最大」可整批出售。'},
  8:{name:'织灯小铺',stock:['mint','iris','firework'],line:'围巾买下来就能穿，花火筒要到屋外燃放。'}
};
const cashKey='moonwake.market.1';
const bag={coins:18,silver:0,bream:0,glow:0,koi:0,bait:0,rod:0,cake:0,soup:0,firework:0,
  mint:0,iris:0,caught_silver:0,caught_bream:0,caught_glow:0,caught_koi:0,ticket:0,towerBox:0,stationBox:0,scarf:0};
try{
  const old=!testingFPS&&JSON.parse(localStorage.getItem(cashKey));
  for(const k of Object.keys(bag))if(old&&Number.isSafeInteger(old[k])&&old[k]>=0)bag[k]=old[k];
}catch{}
let ledger=null,dashBuff=0,catchBuff=0;
const icons={};
function itemIcon(id){
  if(icons[id])return icons[id];
  const c=document.createElement('canvas');c.width=c.height=20;
  const a=c.getContext('2d'),d='#18182e',g='#ffb736',l='#fff2a5',r='#ce4741',w='#fff7da',b='#914230';
  const box=(x,y,width,h,col)=>{a.fillStyle=col;a.fillRect(x,y,width,h)};
  const orb=(x,y,R,color,S=R)=>{
    for(let j=-S;j<=S;j++){
      const u=round(R*sqrt(1-(j/S)**2));box(x-u,y+j,1+u*2,1,color);
    }
  };
  const stroke=(x,y,u,v,color,width=1)=>{
    const n=max(abs(x-u),abs(y-v));
    for(let i=0;i<=n;i++)box(round(lerp(x,u,i/n)),round(lerp(y,v,i/n)),width,width,color);
  };
  if(id==='coin'){
    orb(10,10,8,d);orb(10,10,7,'#d16925');orb(10,9,7,g);orb(10,9,5,'#ffd949');orb(10,9,4,'#e88424');
    box(9,6,2,7,l);box(8,7,1,1,l);box(5,5,3,1,w);box(13,12,2,1,l);
  }else if(fishIds.includes(id)){
    const col='#'+products[id][4].toString(16);
    for(let i=0;i<5;i++)box(14+i,9-i,1,2*i+2,col);
    orb(8,10,6,d,5);orb(8,10,6,col,4);box(5,12,7,2,w);
    box(4,8,2,3,d);box(4,8,1,1,w);box(10,5,4,2,col);box(8,9,3,2,w);box(10,11,2,1,w);
    if(id==='koi'){box(7,6,3,3,r);box(12,8,2,4,r)}
    if(id==='glow'){stroke(8,6,6,2,w);orb(4,3,2,l)}
  }else if(id==='cake'){
    stroke(3,17,16,4,'#c78144',2);
    ['#90c477',w,'#ff9192'].forEach((col,i)=>{orb(6+i*4,13-i*4,4,d);orb(6+i*4,13-i*4,3,col);box(5+i*4,11-i*4,2,1,l)});
  }else if(id==='soup'||id==='bait'){
    orb(10,12,7,d,6);orb(10,11,7,id==='bait'?'#558dae':r,5);box(3,11,15,2,g);orb(10,9,8,l,3);orb(10,9,6,b,2);
    if(id==='soup'){box(6,8,3,2,'#5ecd63');box(12,9,2,1,w);for(let i of [6,11])stroke(i,5,i+2,2,w)}
    else for(let i of [6,10,14]){orb(i,8,2,'#ff9f78');box(i,6,3,1,'#dc5c34')}
  }else if(id==='mint'||id==='iris'){
    const col=id==='mint'?'#49dbc3':'#c187fb';
    box(3,6,14,8,d);box(3,5,14,6,col);box(6,10,5,8,col);box(6,15,5,1,l);
    box(4,6,11,1,w);box(12,10,3,5,col);box(12,13,3,1,g);
  }else if(id==='rod'){
    stroke(2,16,10,4,'#b3d864',2);stroke(10,4,15,2,l,2);stroke(16,3,16,13,w);
    orb(16,13,2,r);stroke(2,16,5,13,'#d06f35',3);orb(8,14,2,g);
  }else if(id==='firework'){
    stroke(4,15,14,5,r,3);stroke(5,13,7,15,l);stroke(12,5,14,7,l);
    box(15,1,1,5,g);box(13,3,5,1,g);box(10,2,2,2,w);
  }else if(id==='ticket'){
    box(2,5,16,10,g);box(3,6,14,8,w);box(12,6,1,8,b);box(4,9,6,2,b);box(14,7,2,3,r);
  }else{
    orb(10,10,7,id==='shell'?'#6de0ea':g,8);orb(10,10,4,l,6);box(9,6,2,9,w);
  }
  return icons[id]=c.toDataURL();
}
function saveBag(){
  if(!testingFPS)try{localStorage.setItem(cashKey,JSON.stringify(bag))}catch{}
  ui('purse').textContent=bag.coins;ui('balance').textContent=bag.coins+' 金币';
}
function earn(value,note){bag.coins+=value;saveBag();toast(note+'　·　+'+value+' 金币')}
function useMeal(id){
  if(id==='soup')catchBuff+=90;
  else dashBuff+=id==='cake'?90:45;
  toast(id==='soup'?'鲜鱼汤　·　双倍渔获 90 秒':id==='cake'?'桂花团子　·　脚力提升 90 秒':'热茶　·　脚力提升 45 秒');
}
function tickBuffs(dt){
  dashBuff=max(0,dashBuff-dt);catchBuff=max(0,catchBuff-dt);
  const text=[dashBuff?'疾步 '+ceil(dashBuff)+' 秒':'',catchBuff?'双倍渔获 '+ceil(catchBuff)+' 秒':''].filter(Boolean).join('　');
  if(ui('buff').textContent!==text)ui('buff').textContent=text;
  ui('buff').hidden=!text;
}
const fishKinds=()=>fishIds.filter(id=>bag['caught_'+id]>0).length;
function catchFish(){
  const lucky=bag.bait>0;
  if(lucky)bag.bait--;
  const roll=Math.random();
  const id=voyage.fish===0?'silver':roll<(lucky?.12:.025)?'koi':roll<(lucky?.42:.12)?'glow':roll<(lucky?.84:.42)?'bream':'silver';
  const count=catchBuff>0?2:1;
  const bonus=!bag['caught_'+id]&&fishKinds()===3;
  bag[id]+=count;voyage.fish+=count;bag['caught_'+id]+=count;
  if(bonus)bag.coins+=36;
  saveStory();saveBag();
  return products[id][0]+' × '+count+(lucky?'　·　鱼饵 −1':'')+(bonus?'　·　集齐鱼谱！+36 金币':'');
}
const owned=id=>id==='shell'?voyage.trade?0:bits(voyage.shells):id==='core'?lights():bag[id];
function endLedger(){
  ledger=null;ui('ledger').hidden=true;document.body.classList.remove('inPanel');
  document.activeElement.blur();syncUI();
}
function openLedger(vendor=0,mode=vendor?'buy':'bag'){
  if(vendor&&!clock.open)return;
  const shop=vendors[vendor];
  ledger={vendor,mode,quantity:1,id:null};ui('ledger').hidden=false;
  ui('notice').hidden=true;
  document.body.classList.add('inPanel');ui('shopName').textContent=shop?shop.name:'旅人的背包';
  const parent=ui('tabs');parent.replaceChildren();
  for(const [k,name] of (shop?[['buy','买入'],['sell','出售'],['bag','背包']]:[['bag','随身物品'],['quest','任务物品'],['album','鱼谱 '+fishKinds()+'/4']])){
    const b=document.createElement('button');b.textContent=name;b.dataset.tab=k;
    if(k===mode)b.className='selected';b.onclick=()=>openLedger(vendor,k);parent.append(b);
  }
  showItems();
}
function available(id){
  const [name,cost]=products[id];
  if(ledger.mode==='buy')return min(floor(bag.coins/cost),['rod','mint','iris'].includes(id)?1-bag[id]:999);
  return owned(id);
}
function showItems(note=''){
  const {mode,vendor}=ledger,shop=vendors[vendor];
  const list=mode==='buy'?shop.stock:mode==='album'?fishIds:Object.keys(products).filter(k=>owned(k)>0&&(mode==='sell'?products[k][2]>0:
    mode==='quest'?['ticket','shell','core'].includes(k):!['ticket','shell','core'].includes(k)));
  if(!list.includes(ledger.id))ledger.id=list[0];
  const grid=ui('inventory');grid.replaceChildren();
  for(const id of list){
    const button=document.createElement('button');button.dataset.item=id;
    if(ledger.id===id)button.className='selected';
    if(mode==='album'&&!bag['caught_'+id])button.classList.add('unseen');
    button.innerHTML='<img alt="" src="'+itemIcon(id)+'"><span>'+products[id][0]+'</span><small>'+
      (mode==='buy'?products[id][1]+' 金':mode==='album'?(bag['caught_'+id]||'—')+' 尾':'×'+owned(id))+'</small>';
    button.onclick=()=>{ledger.id=id;ledger.quantity=1;showItems()};grid.append(button);
  }
  if(!list.length)grid.innerHTML='<div class="empty">'+(mode==='sell'?'还没有可以卖的东西。':'暂时没有物品。')+'<br>去晚霞钓台找松伯吧。</div>';
  ui('shopNote').textContent=inputHint(note||(mode==='album'?(fishKinds()===4?'四种鱼都已记录，集齐奖励已发放。':'每钓上一种新鱼，鱼谱就会点亮。集齐四种鱼奖励 36 金币。'):mode==='sell'?'选中物品后可调整数量。成交后金币会直接进入钱袋。':shop?shop.line:'夜市 18:00 至午夜营业。靠近摊主按 E 买卖，按 T 可等候。'));
  ui('shopNote').className=note?'good':'';
  describeItem();
}
function describeItem(){
  const {mode,id,quantity}=ledger;
  const entry=products[id];
  ui('itemName').textContent=entry?entry[0]:'物品详情';ui('itemText').textContent=entry?entry[3]:'';
  ui('meta').textContent=entry?'持有 '+owned(id)+(entry[2]?'　·　售价 '+entry[2]+' 金币':''):'';
  const trade=mode==='buy'||mode==='sell';
  if(mode==='album')ui('meta').textContent='累计钓获 '+bag['caught_'+id]+' 尾　·　每尾 '+entry[2]+' 金币';
  ui('amount').hidden=!entry||!trade;
  ui('payment').hidden=!entry||!trade&&!['cake','soup','mint','iris','firework'].includes(id);
  if(!entry)return;
  const limit=available(id);
  ui('qty').textContent=quantity;ui('less').disabled=quantity<=1;
  ui('moreQty').disabled=ui('maxQty').disabled=quantity>=limit;
  ui('total').textContent=trade?'共 '+(mode==='buy'?entry[1]:entry[2])*quantity+' 金币':'';
  const equip=id==='mint'?1:id==='iris'?2:0;
  ui('confirm').disabled=limit<quantity||id==='firework'&&mode==='bag'&&room!==null;
  ui('confirm').textContent=mode==='buy'?limit?'购买':owned(id)&&['rod','mint','iris'].includes(id)?'已拥有':'金币不足':
    mode==='sell'?'出售':equip?bag.scarf===equip?'换回红色':'佩戴':id==='firework'&&room?'请在室外使用':'使用';
}
function transact(){
  if(!ledger||ledger.vendor&&!clock.open||!ledger.id||ui('payment').hidden||ui('confirm').disabled)return;
  const {mode,id,quantity:q,vendor}=ledger,[name,cost,value]=products[id];
  if(q<1||q>available(id)||!Number.isSafeInteger(q))return;
  if(mode==='buy'||mode==='sell'){
    const buy=mode==='buy',total=q*(buy?cost:value);
    if(buy&&(!vendors[vendor].stock.includes(id)||bag.coins<total)||!buy&&(!value||bag[id]<q))return;
    bag.coins+=buy?-total:total;bag[id]+=buy?q:-q;
    if(buy&&(id==='mint'||id==='iris'))bag.scarf=id==='mint'?1:2;
    saveBag();studio.bell(buy?1.36:1.08);ledger.quantity=1;
    showItems((buy?'买入 ':'售出 ')+name+' × '+q+'　·　金币 '+(buy?'−':'+')+total);
  }else{
    if(id==='mint'||id==='iris'){
      const tint=id==='mint'?1:2;bag.scarf=bag.scarf===tint?0:tint;
      toast(bag.scarf?'已佩戴'+name:'已换回红色围巾');
    }else if(id==='firework'&&!room){bag[id]--;festival=5;studio.bell()}
    else if(id==='cake'||id==='soup'){bag[id]--;useMeal(id)}
    else return;
    saveBag();endLedger();
  }
}
function bindShop(){
  ui('moneyIcon').src=ui('goldIcon').src=itemIcon('coin');
  if(voyage.fish>0&&!fishKinds())bag.caught_silver=voyage.fish;
  saveBag();
  ui('closeShop').onclick=endLedger;
  ui('ledger').onclick=e=>{if(e.target===ui('ledger'))endLedger()};
  ui('less').onclick=()=>{ledger.quantity=max(1,ledger.quantity-1);describeItem()};
  ui('moreQty').onclick=()=>{ledger.quantity=min(available(ledger.id),ledger.quantity+1);describeItem()};
  ui('maxQty').onclick=()=>{ledger.quantity=max(1,available(ledger.id));describeItem()};
  ui('confirm').onclick=transact;
}
