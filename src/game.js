const ui=id=>document.getElementById(id);
const saveKey='moonwake.evening.1';
const voyage={shells:0,lamps:0,fish:0,trade:false,greet:false,lighthouse:false};
try{
  const data=!testingFPS&&JSON.parse(localStorage.getItem(saveKey));
  if(data)for(const key of Object.keys(voyage))if(typeof data[key]===typeof voyage[key])voyage[key]=data[key];
}catch{}
const bits=value=>(value&1)+((value>>1)&1)+((value>>2)&1);
const lights=()=>Number(voyage.trade)+Number(voyage.fish>0)+Number(voyage.lamps===7);
const checklist=()=>[
  [voyage.trade,'贝壳灯芯',voyage.shells===7?'把三枚月贝交给夜市的阿杏。':'在栈桥尽头、夜市红枫旁和观海台拾取月贝。',bits(voyage.shells)],
  [voyage.fish>0,'银鳞灯芯','在夜市南边的钓台找到松伯，钓起一尾银鱼。',voyage.fish],
  [voyage.lamps===7,'花火灯芯','点亮灯塔岛花径上的三盏花灯。',bits(voyage.lamps)],
  [voyage.lighthouse,'点亮灯塔','集齐三枚灯芯，去东边灯塔前找小葵。',lights()]
];
function saveStory(){
  if(!testingFPS)try{localStorage.setItem(saveKey,JSON.stringify(voyage))}catch{}
  ui('count').textContent=lights()+' / 3';
  ui('task').textContent=voyage.lighthouse?'归航灯已亮  ·  自由探索':lights()===3?'去灯塔找小葵':!voyage.greet&&!lights()&&!voyage.shells&&!voyage.lamps?'去见乔船长':voyage.shells===7&&!voyage.trade?'去夜市找阿杏':'收集归航灯芯';
}
const shells=[[-14,181],[-509,93],[517,197]].map(([x,z],i)=>({x,z,i,type:'shell',name:'拾取月贝'}));
const lanterns=[[390,66],[588,51],[468,123]].map(([x,z],i)=>({x,z,i,type:'lamp',name:'点亮花灯'}));
const postbox={x:125,z:24,type:'letter',name:'读一封来信'};
const lost=sh=>!(voyage.shells&1<<sh.i),unlit=lamp=>!(voyage.lamps&1<<lamp.i);
const position=(x,z)=>x< -246?z>158?'晚霞钓台':clock.open?'枫灯夜市':'枫灯广场':x< -79?'西栈桥':
 x>350?z>168?'观海台':'花岬灯塔':x>196?'东栈桥':'月汐渡口';
let dialogue=null,chartOpen=false,festival=0,fishGame=null,actionClock=0,petTime=0,airTime=0;
let target=null,travelTime=0,noticeTimer,feetTick=0;
function nearTarget(){
  if(room)return nearestInside();
  if(hero.z>800)return islandFocus();
  const door=entranceNear();if(door)return door;
  if(voyage.lighthouse){
    const pier=ports.find(p=>separation(hero,p)<19);
    if(pier)return pier;
  }
  let focus=null,best=Infinity;
  for(const n of [...shells.filter(lost),...lanterns.filter(unlit),postbox,...folk]){
    if(n.active===false)continue;
    if(n.type==='lamp'&&voyage.lamps&1<<n.i)continue;
    const d=separation(n,hero);
    if(d<(n.type?29:n.id===2?49:34)&&d+(n.id===4||n.id===5?16:0)<best){
      best=d+(n.id===4||n.id===5?16:0);focus=n;
    }
  }
  if(!focus&&!clock.open&&hero.x< -255&&hero.z<121&&hero.z> -95)
    return {type:'hours',name:'夜市 18:00 开张 · 查看日历'};
  return focus;
}
function inputHint(text){
  if(!touchMode)return text;
  return text.replaceAll('按住 Shift','把摇杆推到底').replaceAll('按 E 收竿','点「收竿」')
    .replaceAll('按 E 互动','点「互动」').replaceAll('按 E ','点「互动」')
    .replaceAll('按 Q 看海图','点右上角海图').replaceAll('按 T ','点时钟')
    .replaceAll('按 B 查看背包','点右上角背包查看').replaceAll('按 B ','点背包').replaceAll('按 F ','点「唤猫」');
}
function toast(message,ms=2400){
  clearTimeout(noticeTimer);ui('notice').textContent=inputHint(message);ui('notice').hidden=false;
  noticeTimer=setTimeout(()=>ui('notice').hidden=true,ms);
}
function syncUI(){
  const area=room==='loft'?'海风阁':room?(room==="station"?"候船屋":"灯塔工坊"):sailing?.free?'月汐外海':sailing?"月汐夜航":position(hero.x,hero.z);
  const island=!room&&!sailing&&islandAt(hero.x,hero.z);
  const district=island?island.harbor:area;
  if(ui('district').textContent!==district)ui('district').textContent=district;
  if(island)shoreTask(island);
  else if(sailing?.free){
    const el=ui('task'),text=pilot?'引航中 · 可接管':navPoint<0?'打捞漂流箱':'自由掌舵';
    if(!el.dataset.south)el.dataset.south='1';
    if(el.textContent!==text)el.textContent=text;
  }else if(ui('task').dataset.south){delete ui('task').dataset.south;saveStory()}
  if(sailing?.free){seaHint();return}
  if(sailing){ui('hint').hidden=false;ui('hintText').textContent='提前靠岸 · '+sailing.end.harbor;ui('help').hidden=true;return}
  target=nearTarget();
  ui('hint').hidden=!target||!!boarding||!!dialogue||!!fishGame||airTime>0||petTime>0;
  ui('help').hidden=travelTime>9||!!target||!!dialogue||!!fishGame;
  if(!ui('hint').hidden){
    const label=!target.type&&target.id>=6?'交易 · '+target.name:target.type?target.name:target.id===2?'和松伯钓鱼':target.id===3&&lights()===3?(voyage.lighthouse?'再放一次烟花':'点亮灯塔'):'和'+target.name+'说话';
    if(ui('hintText').textContent!==label)ui('hintText').textContent=label;
  }
}
function portraitOf(n){
  const pen=ui('face').getContext('2d');
  pen.clearRect(0,0,33,40);
  const sprite=neighbor(n,0,0,false,false);
  for(let i=0;i<sprite.data.length;i+=7){
    if(!(sprite.face[i/7]&32))continue;
    const x=sprite.data[i]+16,y=44-sprite.data[i+2];
    pen.fillStyle='#'+unpack(sprite.data[i+3]).toString(16).padStart(6,'0');pen.fillRect(x,y,1,1);
  }
}
function converse(n,lines,after=null){
  ui("notice").hidden=true;dialogue={n,lines,after};
  ui('speaker').textContent=n.name;ui('talk').hidden=false;
  ui('face').hidden=!n.poses;
  if(n.poses)portraitOf(n);
  nextLine();
}
function nextLine(){
  if(!dialogue)return;
  if(!dialogue.lines.length){
    const callback=dialogue.after;dialogue=null;ui('talk').hidden=true;
    if(callback)callback();syncUI();return;
  }
  ui('line').textContent=inputHint(dialogue.lines.shift());
  ui('more').textContent=(touchMode?'点击':'E　')+(dialogue.lines.length?'继续 ▸':'知道了 ◆');
  syncUI();
}
function greet(n){
  if(!n.active||n.id>=6&&!clock.open)return;
  if(n.id>=6){openLedger(n.id,n.id===7&&fishIds.some(k=>bag[k])?'sell':'buy');return}
  if(n.id===0){
    voyage.greet=true;saveStory();
    converse(n,voyage.lighthouse?['看见海面上的金线了吗？船头跟着它走，就不会错过家门。']:lights()===3?
      ['快去东岛找小葵，她在塔下等你！']:
      ['海雾一来，末班船就找不到渡口了。能替我把花岬的归航灯点起来吗？',
       '去夜市帮阿杏收月贝，跟松伯钓一尾银鱼，再点亮东岸的三盏花灯。每做成一件，就有一枚灯芯。',
       '按 Q 看海图。集齐三枚灯芯，去灯塔门口找小葵。']);
  }else if(n.id===1){
    if(voyage.trade)converse(n,['这盏贝壳灯真好看。给你家小猫留了个晒月亮的好位置，就在红枫底下。']);
    else if(voyage.shells===7){
      voyage.trade=true;saveStory();studio.bell(1.2);
      converse(n,['三枚都在这儿了！你听，贝壳里还留着浪声。','我把它们串成了一枚贝壳灯芯，请交给守灯人吧。']);
    }else converse(n,['我在做一盏能听见潮水的灯。还缺 '+(3-bits(voyage.shells))+' 枚月贝。',
      '去夜市的红枫树旁、渡口栈桥尽头和东边观海台看看。凑齐三枚再来找我。']);
  }else if(n.id===2){
    const cast=()=>{fishGame={t:0,pos:0};const zone=ui('lane').firstElementChild;zone.style.left=bag.rod?'25%':'34%';zone.style.width=bag.rod?'50%':'32%';ui('fishing').hidden=false;hero.aim=.06;studio.step(false)};
    if(voyage.fish)cast();else converse(n,['这片海里的银鱼，鳞片会发光。借你我的鱼竿试试。','等游标进入青色区域，按 E 收竿。跑掉了就再试一次。'],cast);
  }else if(n.id===3){
    if(lights()===3){
      const ignite=()=>{voyage.lighthouse=true;saveStory();festival=12;studio.horn();toast('归航灯已亮　·　三座码头现已通航',3600)};
      if(voyage.lighthouse)ignite();else converse(n,['三枚灯芯，一枚也不少。把手搭在铜柄上，我们一起转。','听见了吗？海那头有人回应我们了。抬头看！'],ignite);
    }else converse(n,['沿着花径走，找到三盏有菱形标记的花灯，靠近后按 E 点亮。','你已经有 '+lights()+' 枚灯芯。再找齐 '+(3-lights())+' 枚，我们就能给船指路了。']);
  }else if(n.id===4)converse(n,['邮袋里最后一封信没有写姓名，只画了只三花猫。我把它放在候船屋门口的红邮筒里了。']);
  else converse(n,['我数过啦，灯塔的光转一圈，刚好够我从这儿跑到糖果摊。按住 Shift，咱俩比比！']);
}
function reel(){
  const caught=abs(fishGame.pos-.5)<=(bag.rod?.25:.16);
  if(!caught){fishGame.t=0;toast('鱼儿溜了，再等一趟！',850);return}
  fishGame=null;ui('fishing').hidden=true;
  const first=!voyage.fish,result=catchFish();
  studio.bell(1.32);actionClock=.85;
  if(first)converse(folk[2],['漂亮！我从鱼鳞上取出一枚银鳞灯芯，鱼也归你。按 B 查看背包。','夜市从傍晚六点开到午夜。找青绿棚子的潮生鱼行按 E 卖鱼。按 T 可以直接等到开市。']);
  else toast(result+'　已放入背包');
}
function interact(){
  if(sailing?.free){seaAction();return}
  if(sailing){arrive();return}
  if(boarding)return;
  if(dialogue){nextLine();return}
  if(fishGame){reel();return}
  if(airTime||petTime)return;
  const n=nearTarget();
  if(n?.type==='hours'){ui('clockKey').click();return}
  actionClock=.82;
  if(!n)return;
  if(n.type==='explore'){islandUse(n);return}
  if(n.type==='door'){enterRoom(n.room,n);return}
  if(room){hero.aim=Math.atan2(n.x-hero.x,n.z-hero.z);useFurniture(n);return}
  hero.aim=Math.atan2(n.x-hero.x,n.z-hero.z);
  if(n.type==='port'){portMenu(n);return}
  if(n.type==='shell'){
    voyage.shells|=1<<n.i;saveStory();studio.bell(1.22);
    toast(voyage.shells===7?'月贝集齐了，去夜市找阿杏':'拾到月贝　'+bits(voyage.shells)+' / 3');
  }else if(n.type==='lamp'){
    voyage.lamps|=1<<n.i;saveStory();studio.bell(.95);
    toast(voyage.lamps===7?'花径亮了　·　获得花火灯芯':'点亮花灯　'+bits(voyage.lamps)+' / 3');
  }else if(n.type==='letter'){
    converse({name:'一封用爪印封口的信'},['“致穿黄雨衣的旅人。雨停后，我沿着你的脚印找到了这里。”','“我走得比你慢一点。要是找不到我，按 F 叫我就好。”']);
  }else greet(n);
  syncUI();
}
function cancelEvent(){
  dialogue=null;fishGame=null;ui('talk').hidden=true;ui('fishing').hidden=true;syncUI();
}
function heroAction(key){
  if(airTime||fishGame||dialogue||petTime)return;
  if(key===' '){airTime=.57;studio.step(false)}
  if(key==='f'){strokeCat();petTime=1.55;hasWalked=true;studio.meow();hero.vx=hero.vz=0}
}
function petCat(dt){
  const d=separation(hero,cat);
  hero.aim=Math.atan2(cat.x-hero.x,cat.z-hero.z);
  cat.facing=faceTowards(cat.facing,hero.aim+PI,dt,14,15);
  if(d>11.01&&clearPath(cat,hero)){
    const dist=min(d-11,dt*80);
    stepOnDeck(cat,(hero.x-cat.x)*dist/d,(hero.z-cat.z)*dist/d,3.2);
    animateStep(cat,dist,dt,22,44);
  }else animateStep(cat,0,dt,22,44);
  hero.crouch=clamp((1.5-petTime)*3)*clamp(petTime*5);
}
function tickGame(dt,t,mx,mz,run){
  tickClock(dt);travelTime+=dt;tickBuffs(dt);
  if(tales.whale>0)tales.whale=max(0,tales.whale-dt);
  if(lifePlaying(dt,t,mx,mz,run))return;
  if(sailing){boatStep(dt,t);return}
  if(dialogue||petTime||fishGame||boarding)mx=mz=0;
  if(sleeping){
    sleeping=mx||mz||petTime?0:max(0,sleeping-dt);
    if(sleeping){
      const d=hypot(81-cat.x,44-cat.z),k=min(1,dt*84/max(.01,d));
      if(d>1)cat.facing=faceTowards(cat.facing,Math.atan2(81-cat.x,44-cat.z),dt,14,14);
      stepOnDeck(cat,(81-cat.x)*k,(44-cat.z)*k,3.2);
      animateStep(cat,k*d,max(.001,dt),22,44);
    }
  }
  const old=hero.phase;
  advanceWalk(dt,mx,mz,yaw,run);
  kittenStep(dt,t,mx,mz);
  if(!hasWalked&&hero.aim!==heading)hero.facing=hero.look=faceTowards(hero.facing,hero.aim,dt,16,12);
  if(airTime>0){
    airTime=max(0,airTime-dt);hero.jump=19*4*(airTime/.57)*(1-airTime/.57);
    if(!airTime)studio.step(!onPlanks());
  }else if((old<.5)!==(hero.phase<.5)&&hero.motion>.34)studio.step(!onPlanks(),run);
  if(petTime>0){petTime=max(0,petTime-dt);petCat(dt)}
  if(actionClock)actionClock=max(0,actionClock-dt);
  hero.wave=fishGame?.55:petTime?.62*hero.crouch:actionClock?clamp(actionClock*5)*clamp((.82-actionClock)*6):0;
  if(fishGame){
    fishGame.t+=dt;fishGame.pos=.5-.5*cos(fishGame.t*2.15);ui('needle').style.left=fishGame.pos*100+'%';
  }
  if(festival>0){const old=festival;festival=max(0,festival-dt);if(old>7&&festival<=7)toast('去栈桥尽头按 E 搭乘夜航船',3700)}
  peopleStep(dt,t);
  syncUI();
  if((feetTick++%12)===0)studio.mixScene();
}
function onPlanks(){
  if(room)return true;
  return hero.x>=-246&&hero.x<350&&(hero.z>57||hero.x< -78||hero.x>190)||hero.z>157;
}
peopleStep(0,0);saveStory();syncUI();bindShop();clockBadge();

function drawChart(){
  const c=ui('seaMap'),g=c.getContext('2d');
  const scale=.91,x=v=>round(542+v*scale),z=v=>round(164+v*scale);
  function rect(a,b,w,h,color){g.fillStyle=color;g.fillRect(a,b,w,h)}
  rect(0,0,c.width,c.height,'#122849');
  for(let i=0;i<900;i++)rect(hash(i)*1180,hash(i,12)*430,hash(i,1)*12+2,2,i%2?'#16365a':'#1b4161');
  for(let j=0;j<3;j++)for(let i=0;i<paths.length;i++){
    const [X,Z,U,V]=paths[i],a=i===5||i===7,wood=[2,3,4,6,8].includes(i);
    const extra=[7,3,0][j];
    const col=['#35627c','#9fbba4',wood?'#956e54':i===7?'#497764':i===5?'#67555e':'#495774'][j];
    g.fillStyle=col;g.beginPath();g.roundRect(x(X)-extra,z(Z)-extra,x(U)-x(X)+extra*2,z(V)-z(Z)+extra*2,a?32:3);g.fill();
  }
  for(const [l,t,r,b] of streetSolids())rect(x(l),z(t),round((r-l)*scale),round((b-t)*scale),'#262f48');
  function dot(X,Z,col,r=7){
    rect(x(X)-r-3,z(Z)-r-3,r*2+6,r*2+6,'#132637');rect(x(X)-r,z(Z)-r,r*2,r*2,col);
  }
  function label(X,Z,str,col='#ffedbd',size=22){
    g.textAlign='center';g.lineWidth=6;g.strokeStyle='#12233d';g.fillStyle=col;g.font='bold '+size+'px Microsoft YaHei';
    g.strokeText(str,x(X),z(Z));g.fillText(str,x(X),z(Z));
  }
  label(-407,-92,'枫灯夜市');label(54,-57,'月汐渡口');label(518,-77,'花岬灯塔');
  label(-363,210,'钓台');label(598,204,'观海台');label(647,-109,'↑ 北','#88e7ec',21);
  if(clock.open){label(-350,-43,'鱼行','#81efdb',18);label(-506,-28,'茶铺','#ffe693',18);label(-302,90,'织灯','#ffc0c4',18)}else label(-398,-45,'18:00 开市','#ffe695',19);
  for(const n of folk.slice(0,4)){
    if(!n.active)continue;
    dot(n.x,n.z,'#ffa27e',6);
    label(n.x+(n.id===2?53:0),n.z-12,n.name,'#fff4ca',18);
  }
  for(const a of shells.filter(lost))label(a.x,a.z+8,'◆','#d6ffff',22);
  for(const a of lanterns.filter(unlit))dot(a.x,a.z,'#ffb343',7);
  if(voyage.lighthouse)for(const p of ports)label(p.x,p.z+3,'船','#ffe893',21);
  const loc=room?doorway:hero;g.save();g.translate(x(loc.x),z(loc.z));g.rotate(-hero.facing);
  g.beginPath();g.moveTo(0,18);g.lineTo(-12,-11);g.lineTo(0,-7);g.lineTo(12,-11);g.closePath();
  g.lineWidth=5;g.strokeStyle='#192337';g.stroke();g.fillStyle='#ffe743';g.fill();g.restore();
  ui('missions').innerHTML=checklist().map(([done,name,goal,k],i)=>
    '<div class="'+(done?'done':'')+'"><strong>'+(done?'✓ ':'◇ ')+name+'</strong><span>'+
    (done?(i===1?'累计钓获 '+k+' 尾鱼':i===3?'三座码头已通航，到栈桥尽头按 E 选船。':'已取得'):goal+'　'+k+' / '+(i===1?1:3))+'</span></div>').join('');
}
const lampModels=[false,true].map(on=>{
  const o=new Stack(-9,9,-9,9,0,36);
  o.box(-6,-6,0,13,13,3,0x565975);o.box(-3,-3,2,7,7,12,0x41445e);
  o.box(-6,-6,12,13,13,2,0x745559);
  o.box(-5,-5,14,11,11,10,lit(on?0xffd164:0x526984));
  for(let i of [-5,5])for(let j of [-5,5])o.box(i,j,14,1,1,11,0x51353f);
  for(let i=0;i<6;i++)o.box(-8+i,-8+i,24+i,17-i*2,17-i*2,1,i===0?0x324358:0x63818a);
  o.ball(0,0,31,2,2,2,brass);
  return o.finish();
});
const shellModel=(()=>{
  const a=new Relief(15);
  a.poly([[-8,5],[-5,2],[0,1],[5,2],[8,5],[5,10],[1,13],[-2,13],[-6,9]],0x57b8c9,1);
  for(let i=-3;i<=3;i++){
    const x=round(i*2.2),y=2+floor(i*i*.4);
    a.tail([[0,11],[x,y]],0xffefa1,2);a.oval(x,y,1,1,0xffffd6,2);
  }
  a.rect(-3,11,7,2,0xf29a69,3);a.rect(-1,10,3,3,0xffffff,3);
  return a.cut(1);
})();
function props(t){
  if(clock.open&&hero.x< -160){
    for(const x of [-532,-517])for(let j=0;j<6;j++){
      const f=(t*.75+j/6)%1;
      const [u,v,d]=project(x+2*sin(f*8),-44,53+20*f);
      if(u>0&&u<W&&v>0&&v<H&&depth[round(v)*W+round(u)]<d+2)
        puff(u,v,d,scale*(1.3+2*f),0xffe5bd,(1-f)*.33);
    }
  }
  for(const n of lanterns){
    const on=!unlit(n);
    stamp(lampModels[Number(on)],n.x,n.z,27);
    if(on){
      const [x,y]=project(n.x,n.z,47);
      beam(x,y,38*scale,0xff8c2a,.72);beam(x,y+17*scale,29*scale,0xffbf47,.38);
    }
  }
  for(const n of shells.filter(lost)){
    const h=34+2.2*sin(PI*t+n.i);
    contact(n.x,n.z,26.5,9,.7);stamp(shellModel,n.x,n.z,h,-yaw);
    const [x,y]=project(n.x,n.z,h+7);
    beam(x,y,20*scale,0x64edff,.5);sparkle(x+7*scale,y-8*scale,0xfff5cc,.68+.3*cos(TAU*t),3);
  }
}
function glyph(X,Y,shape,colors,k){
  const x=round(X-shape[0].length*k*.5),y=round(Y-shape.length*k*.5);
  for(let j=0;j<shape.length;j++)for(let i=0;i<shape[j].length;i++){
    const col=colors[shape[j][i]];
    if(col)for(let a=0;a<k;a++)for(let b=0;b<k;b++)pixel(x+i*k+a,y+j*k+b,col);
  }
}
function accents(t){
  catCues(t);
  const mark=[...lanterns.filter(unlit),...folk.filter(n=>n.id===0&&!voyage.greet||n.id===1&&!voyage.trade||n.id===2&&!voyage.fish||n.id===3&&!voyage.lighthouse)];
  if(voyage.lighthouse)for(const p of ports)mark.push(p);
  for(const n of [...mark,...entrances]){
    if(n.active===false)continue;
    if(n.type==='door'&&(n.z===-122?ca>0:ca<0))continue;
    const [x,y]=project(n.x,n.z,(n.type==="door"?68:n.type==="port"?45:n.id==null?68:83)+2*sin(TAU*t/2));
    if(x<0||x>=W||y<0||y>H)continue;
    const need=n.type==='door'||n.id===0||n.id===1&&voyage.shells===7||n.id===2||n.id===3&&lights()===3;
    glyph(x,y,['..x..','.xox.','xooox','.xox.','..x..'],{x:0x382434,o:need?0xffe470:0xa3e9ee},max(2,round(scale*1.4)));
  }
  if(petTime>0&&petTime<1.33){
    const [x,y]=project(cat.x,cat.z,63-petTime*7);
    glyph(x,y,['.rr.rr.','rwrrrrr','rrrrrrr','.rrrrr.','..rrr..','...r...'],{r:0xff5371,w:0xffd8be},max(2,round(scale*1.6)));
  }
  if(fishGame){
    const a=project(hero.x+6,hero.z+2,50),b=project(hero.x+33,hero.z+31,79),c=project(-425,286,1.9+sin(fishGame.t*8));
    fishingLine(a,b,c);beam(c[0],c[1],9,0xff7142,.79);
    glyph(c[0],c[1],['.r.','rrr','www'],{r:0xff6037,w:0xffecbe},2);
  }
  if(voyage.lighthouse){
    const [x,y]=project(516,-62,181),a=t*TAU/8;
    if(x>=-135&&x<W+135&&y> -50&&y<H){
      const u=cos(a+yaw),v=sin(a+yaw)*st*.66;
      for(let j=2;j<310;j++){
        const X=x+u*j*scale,Y=y+v*j*scale;
        for(let k=-j*.105;k<j*.105;k++){
          pixel(X-v*k*scale,Y+u*k*scale,0xfff0b2,.22*(1-j/310)*(1-abs(k)/(j*.105)));
        }
      }
      beam(x,y,76*scale,0xffd063,1.3);beam(x,y,25*scale,0xfff9b3,2);
    }
  }
  if(festival>0){
    const ct=12-festival;
    for(let j=0;j<18;j++){
      const t=ct-j*.57;if(t<=0||t>1.65)continue;
      const x=(.11+.78*hash(j,63))*W,y=(.12+.24*hash(9,j))*H;
      const color=[0xff9652,0xffc979,0x7fffe4,0xff8fbe][j%4];
      if(t<.31){sparkle(x,y+H*(.31-t)*1.45,0xffde86,1,3);continue}
      const q=(t-.31)/1.34,r=(1-(1-q)**3)*H*.173;
      beam(x,y,60,color,.44*(1-q)**3);
      for(let i=0;i<38;i++){
        const angle=i*TAU/38,v=.54+.5*hash(i,j);
        for(let trail=0;trail<4;trail++){
          const l=(r-trail*2)*v;
          sparkle(x+cos(angle)*l,y+sin(angle)*l+q*q*H*.10,color,(1-q*q)*(1-trail*.2),trail===0?2:0);
        }
      }
    }
  }
  for(let i=0;i<55;i++){
    const east=i%2===0,u=(t/8+i*.173)%1,xx=(east?411:-502)+hash(i)*121-52+u*59;
    const [x,y,d]=project(xx,hash(i+40)*185-111,117-u*90+3*sin(18*u+i));
    if(depth[round(y)*W+round(x)]>d)continue;
    const col=east?0xffb6bc:0xff7637;pixel(x,y,col);pixel(x+1,y+round(sin(i+u*25)),col);
  }
}
