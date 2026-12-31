// Home, boat and companion progress are independent of legacy quest saves.
const lifeKey='moonwake.life.1',lifePanel=ui('lifePanel');
const life={slots:[0,1,2,4,3,5,6,-1],turn:[0,0,0,0,0,0,0,0],owned:127,
  fish:'',harvest:0,taken:0,full:74,joy:68,bond:12,gift:0,lastPet:-40,engine:0,lamp:true};
if(!testingFPS&&!renderModeForLife())try{
  const v=JSON.parse(localStorage.getItem(lifeKey));
  if(v){
    for(const [k,limit] of Object.entries({owned:1023,taken:255,full:100,joy:100,bond:100,
      harvest:1e9,gift:1e7,lastPet:1e9,engine:2})){
      if(Number.isFinite(v[k])&&v[k]>=0&&v[k]<=limit)life[k]=floor(v[k]);
    }
    life.owned|=127;life.lamp=v.lamp!==false;
    if(fishIds.includes(v.fish))life.fish=v.fish;
    if(Array.isArray(v.slots)&&v.slots.length===8&&v.slots.every((id,i)=>id===-1||
      Number.isInteger(id)&&id>=0&&id<furniture.length&&(life.owned>>id&1)&&v.slots.indexOf(id)===i))life.slots=v.slots;
    if(Array.isArray(v.turn)&&v.turn.length===8&&v.turn.every(n=>Number.isInteger(n)&&n>=0&&n<4))life.turn=v.turn;
  }
}catch{}
function renderModeForLife(){return location.hash==='#render'}
function saveLife(){
  if(testingFPS||renderModeForLife())return;
  try{localStorage.setItem(lifeKey,JSON.stringify(life))}catch{}
}
window.addEventListener('pagehide',saveLife);
document.addEventListener('visibilitychange',()=>{if(document.hidden)saveLife()});
arrangeLoft();
let pageLife=0,selectedSpot=0,moveFrom=-1,navPoint=-1;
const lifeTabs=['海风阁','自由航行','三花猫'];
const coin=n=>n+' 金币';
const placed=id=>life.slots.indexOf(id);
const fishName=k=>products[k][0];
function openLife(tab=sailing?.free?1:0,slot=0){
  if(testingFPS||!ui('rest').hidden||ledger||dialogue||boarding||timetable||fishGame||chartOpen||
      sailing&&!sailing.free||airTime||petTime)return;
  pageLife=tab;selectedSpot=slot;moveFrom=-1;
  if(!lifePanel.open)lifePanel.showModal();
  showLife();
}
ui('lifeKey').onclick=()=>openLife();
ui('lifeClose').onclick=()=>lifePanel.close();
// A touch action may open this dialog on pointerdown. Only dismiss a
// press that actually started on its backdrop, never the trailing click.
lifePanel.onpointerdown=e=>{
  if(e.target!==lifePanel)return;
  const r=lifePanel.getBoundingClientRect();
  if(e.clientX<r.left||e.clientY<r.top||e.clientX>r.right||e.clientY>r.bottom)lifePanel.close();
};
function goHome(){
  if(sailing)return;
  if(room&&room!=='loft')exitRoom();
  if(!room)enterRoom('loft',entrances[0]);
}
function setLayout(){
  arrangeLoft();saveLife();moveFrom=-1;
  cat.busy=false;cat.nap=false;cat.rise=0;catIdle=0;nestTime=0;
  if(!walkable(hero.x,hero.z,5)||!walkable(cat.x,cat.z,3.2))restorePose(0,50,18,53,PI);
  trail.length=0;flank=null;syncUI();
}
function chooseFurniture(id){
  if(!(life.owned>>id&1)){
    const cost=furniture[id][1];if(bag.coins<cost)return;
    bag.coins-=cost;life.owned|=1<<id;saveBag();studio.bell();
  }
  const old=placed(id);
  if(old>=0)life.slots[old]=-1;
  life.slots[selectedSpot]=id;life.turn[selectedSpot]=0;
  setLayout();showLife();
}
function useHome(slot){
  const id=life.slots[slot];
  if(id===0){
    const next=nextHour(420),delta=next-clock.total;
    clock.total=next;tickBuffs(delta/3);readSky(true);clockBadge();openStreets();peopleStep(0,0);
    saveClock();studio.mixScene();life.joy=min(100,life.joy+12);saveLife();
    toast('第 '+clock.day+' 天 · 晨光洒进了海风阁');return;
  }
  if(id===4){
    if(!life.harvest){life.harvest=clock.total+180;toast('种下薄荷，三个游戏小时后可采摘')}
    else if(clock.total>=life.harvest){life.harvest=0;earn(8,'收获薄荷，送往桂花茶铺')}
    else toast('薄荷还需 '+ceil(life.harvest-clock.total)+' 分钟成熟');
    saveLife();return;
  }
  if(id===5){
    const [x,z]=spots[slot];Object.assign(cat,{x,z,rise:13,motion:0,nap:true,busy:true});
    nestTime=10;studio.meow();toast('三花蜷进了猫窝，走动时会跟上');return;
  }
  if(id===1){converse({name:'海风阁 · 航海手札'},['浮标标记三座港口。出海后，旅居里的航海图能帮你找到八只漂流箱。','把钓到的鱼带回家放进鱼缸，或留一尾给三花。']);return}
  if(id===3){useMeal('tea');return}
  if(id===6){life.lamp=!life.lamp;insideDirty=true;saveLife();toast(life.lamp?'灯亮了':'熄灭了落灯');return}
  if(id===8){studio.bell(1.35);toast('琴声飘过了窗台');return}
  if(id===7){life.joy=min(100,life.joy+3);saveLife();toast('和三花一起歇了会儿');return}
  openLife(0,slot);
}
// Miniatures use the exposed colours of the very same cached voxel models.
const miniatures=new Map();
function thumbnail(id,turn){
  const k=id*4+turn;
  if(!miniatures.has(k)){
    const c=document.createElement('canvas');c.width=80;c.height=82;
    const pen=c.getContext('2d'),d=furnishing(id).data,ang=turn*PI/2+.38;
    const dots=[];
    for(let j=0;j<d.length;j+=7){
      const u=d[j]*cos(ang)-d[j+1]*sin(ang),v=d[j]*sin(ang)+d[j+1]*cos(ang);
      dots.push([round(40+u),round(65+v*.46-d[j+2]*.84),v*.84+d[j+2]*.46,d[j+3]]);
    }
    dots.sort((a,b)=>a[2]-b[2]);
    for(const [x,y,,color] of dots){pen.fillStyle='#'+unpack(color).toString(16).padStart(6,'0');pen.fillRect(x,y,2,2)}
    miniatures.set(k,c);
  }
  const c=document.createElement('canvas');c.width=80;c.height=82;c.getContext('2d').drawImage(miniatures.get(k),0,0);
  return c;
}
function showLife(){
  const body=ui('lifeBody'),tabs=ui('lifeTabs');
  body.replaceChildren();tabs.replaceChildren();ui('lifeMoney').textContent=coin(bag.coins);
  function el(tag,text='',cls='',parent=body){
    const node=document.createElement(tag);node.className=cls;node.textContent=text;parent.append(node);return node;
  }
  function button(parent,text,action,cls='',disabled=false){
    const b=el('button',text,cls,parent);b.disabled=disabled;b.onclick=action;return b;
  }
  const row=()=>el('div','','lifeRow'),note=s=>el('p',s,'lifeNote');
  const leave=fn=>()=>{lifePanel.close();fn()};
  lifeTabs.forEach((label,i)=>button(tabs,label,()=>{pageLife=i;moveFrom=-1;showLife();lifePanel.scrollTop=0},pageLife===i?'selected':''));
  if(pageLife===0){
    if(sailing){note('靠岸后就可以回家。');return}
    if(tales.prizes)note('窗边收藏 · '+islets.filter(a=>tales.prizes>>a.id&1).map(a=>a.prize).join('、'));
    if(room!=='loft'){
      el('h3','候船屋楼上 · 海风阁');
      el('p','你的海边小屋。布置家具，养一尾小鱼，和三花一起看潮汐。');
      const grid=el('div','','lifeGrid');
      for(const id of [0,2,4,5]){const cell=el('div',furniture[id][0],'',grid);cell.style.textAlign='center';const art=thumbnail(id,0);art.style.margin='auto';cell.prepend(art)}
      button(row(),'带三花回家',leave(goHome),'prime');return;
    }
    const id=life.slots[selectedSpot];
    note(moveFrom<0?'选择一个摆位，再从下方挑选家具。':'点另一个摆位交换家具，点原位取消。');
    const plan=el('div');plan.id='plan';
    life.slots.forEach((v,i)=>{
      const slot=button(plan,v<0?'＋ 空位':furniture[v][0],()=>{
        if(moveFrom>=0){
          for(const a of [life.slots,life.turn])[a[moveFrom],a[i]]=[a[i],a[moveFrom]];
          setLayout();
        }
        selectedSpot=i;showLife();
      },selectedSpot===i?'selected':'');
      slot.dataset.slot=i;
      if(v>=0)slot.prepend(thumbnail(v,life.turn[i]));
      if(i===4||i===6)el('span',i===4?'海风阁':'↓ 入口','',plan);
    });
    const actions=row();
    button(actions,'旋转',()=>{life.turn[selectedSpot]=(life.turn[selectedSpot]+1)%4;setLayout();showLife()},'',id<0);
    button(actions,moveFrom<0?'换位':'取消',()=>{moveFrom=moveFrom<0?selectedSpot:-1;showLife()},'',id<0);
    button(actions,'收纳',()=>{life.slots[selectedSpot]=-1;setLayout();showLife()},'',id<0);
    if([0,1,3,4,5,6,7,8].includes(id))button(actions,({0:'睡到早晨',1:'阅读',3:'喝茶',4:life.harvest?'采摘':'种植',5:'回窝',6:life.lamp?'关灯':'开灯',7:'休息',8:'弹奏'})[id],leave(()=>useHome(selectedSpot)),'prime');
    if(id===2){
      if(life.fish)button(row(),'取回'+fishName(life.fish),()=>{bag[life.fish]++;life.fish='';saveLife();saveBag();showLife()});
      else fishChoices('放入',k=>{life.fish=k;saveLife();showLife()});
    }
    el('p','家具库 · 购买后永久拥有，替换的家具自动收纳');
    const grid=el('div','','lifeGrid');
    furniture.forEach(([name,cost],i)=>{
      const own=life.owned>>i&1,where=placed(i);
      const b=button(grid,name,()=>chooseFurniture(i),'',where>=0||!own&&bag.coins<cost);
      b.dataset.piece=i;b.prepend(thumbnail(i,0));el('small',where>=0?'已摆放':own?'摆放':coin(cost),'',b);
    });
    button(row(),'完成布置',()=>lifePanel.close(),'prime');
  }else if(pageLife===1){
    const trip=sailing?.free?sailing:null,start=trip?trip.start:nearestPort();
    el('h3',trip?'月汐外海':'出发港 · '+start.harbor);
    const map=el('div');map.id='seaMaplet';
    function pin(x,z,label,tag='i'){
      const n=el(tag,label,'',map);n.style.left=clamp(50+x/16.5,3,97)+'%';n.style.top=(10+(z-230)/14)+'%';return n;
    }
    southPorts().forEach(p=>{
      const n=pin(p.x,p.i>2?1140:p.sea,p.harbor,'b');
      if(p.i===4)n.style.color='#85edff';
    });
    coves.forEach(([x,z],i)=>{if(!(life.taken>>i&1))pin(x,z,'◆')});
    if(trip)pin(trip.x,trip.z,'▲').style.color='#fff';
    note('漂流箱 '+life.taken.toString(2).replaceAll('0','').length+' / 8　·　船速等级 '+(life.engine+1));
    el('p',touchMode?'推动摇杆掌舵，滑动画面转镜。靠近浮标或箱子后点「操作」。':'WASD 掌舵，Shift 加速，靠近时按 E 靠泊或开箱，H 安全返航。');
    const route=row();route.classList.add('islandRoute');
    for(const a of islets){
      const b=button(route,a.harbor,leave(()=>{
        if(!trip)beginCruise(a.i);
        else{navPoint=a.i;pilot=null;seaHint()}
        toast('已选 '+a.harbor+' · 点方向条可引航',2100);
      }),a.i===navPoint||navPoint<0&&a.id===1?'selected':'',!trip&&start.i===a.i);
      b.dataset.port=a.i;b.setAttribute('aria-label',a.harbor);
      el('small',tales.prizes>>a.id&1?'◆ '+a.prize:tales.seen>>a.id&1?'已登陆':'未探索','',b);
    }
    note('选择新岛即设定航向 · 点方向条引航，手动掌舵接管。荧光潮 18:00 至次日 06:00。');
    if(!trip){
      const depart=row();
      button(depart,'带三花出海',leave(()=>beginCruise()),'prime');
      if(start.i>2)button(depart,'返回月汐渡口',leave(()=>beginCruise(1)));
    }
    else{
      const dest=row();
      ports.forEach((p,i)=>button(dest,p.harbor,leave(()=>{navPoint=i;pilot=null;seaHint()}),navPoint===i?'selected':''));
      button(row(),'导航到最近的漂流箱',leave(()=>{navPoint=-1;pilot=null;seaHint()}),'prime',life.taken===255);
      button(row(),'安全返航 · '+start.harbor,leave(()=>endCruise(start)));
    }
    if(life.engine<2){
      const cost=20+life.engine*20;
      button(row(),'升级船桨 · '+coin(cost),()=>{bag.coins-=cost;life.engine++;saveBag();saveLife();showLife()},'',bag.coins<cost);
    }
  }else{
    el('h3','三花 · '+catState());
    for(const [k,label] of [['full','饱食'],['joy','心情'],['bond','亲密度']]){
      const line=el('label',label),bar=el('meter','','',line);bar.max=100;bar.value=life[k];el('span',String(floor(life[k])),'',line);
    }
    el('p','三花会追萤火、打盹、躲雨。亲密度满 20 且心情好时，每天会带回一份礼物。');
    if(!sailing)button(row(),'呼唤并摸摸三花',leave(()=>heroAction('f')),'prime');
    if(life.full<100)fishChoices('喂食',k=>{life.full=min(100,life.full+35);pamper(12,5);studio.meow();showLife()});
    else note('三花已经吃饱了。');
  }
  function fishChoices(action,fn){
    const choices=fishIds.filter(k=>bag[k]>0);
    if(!choices.length){note('还没有鲜鱼，去晚霞钓台找松伯吧。');return}
    const list=el('div','','lifeGrid');
    for(const k of choices)button(list,action+' '+fishName(k)+' ×'+bag[k],()=>{if(bag[k]>0){bag[k]--;saveBag();fn(k)}});
  }
}

function nearestPort(){
  return southPorts().reduce((a,b)=>separation(hero,a)<separation(hero,b)?a:b);
}
function beginCruise(destination=-1){
  if(sailing)return;
  if(room)exitRoom();
  const start=nearestPort();
  const startZ=start.sea+(start.i>2?-43:43);
  pilot=null;navPoint=Number.isInteger(destination)?destination:-1;
  prepareShores(navPoint>2?navPoint-3:1);
  restorePose(start.x,startZ,start.x+18,startZ,0);
  sailing={free:true,start,x:start.x,z:startZ,angle:start.i>2?-PI/2:navPoint>2?PI/2:.26,speed:0,taken:life.taken,foam:[]};
  panX=panY=yaw=0;tilt=.5;zoom=1.15;followPair=false;
  if(navPoint>=0){
    const a=southPorts()[navPoint];sailing.angle=Math.atan2(a.sea-startZ,a.x-start.x);
    yaw=-PI/2-sailing.angle;tilt=.39;zoom=1.08;
  }
  crew(0);studio.horn();syncUI();
}
function endCruise(port){
  if(!sailing?.free)return;
  pilot=null;navPoint=-1;sailing=null;ui('seaGuide').hidden=true;
  const landing=port.z+(port.i>2?5:-9);
  restorePose(port.x,landing,port.x+14,landing,port.i>2?0:PI);
  yaw=homeYaw;tilt=homePitch;panX=panY=0;zoom=1.1;followPair=false;
  studio.bell();
  if(port.i>2){yaw=PI-.16;tilt=.48;discover(port)}
  else toast('系好缆绳 · '+port.harbor);
  syncUI();
}
function crew(t){
  const {x,z,angle}=sailing,c=cos(angle),s=sin(angle);
  hero.x=x-c*7;hero.z=z-s*7;cat.x=x+c*17;cat.z=z+s*17;
  hero.rise=cat.rise=-11+sin(t*PI)*.85;
  hero.facing=hero.look=PI/2-angle;cat.facing=hero.facing+.26*sin(t*PI/2);
}
const portRange=p=>hypot(sailing.x-p.x,sailing.z-p.sea);
function seaFocus(){
  let index=-1,d=Infinity;
  for(let i=0;i<coves.length;i++){
    if(life.taken>>i&1)continue;
    const [x,z]=coves[i],gap=hypot(sailing.x-x,sailing.z-z);
    if(gap<d){d=gap;index=i}
  }
  const dock=southPorts().find(p=>portRange(p)<68);
  return {index,d,dock};
}
function seaHint(){
  const {index,d,dock}=seaFocus(),collect=d<66;
  const goal=navPoint>=0?southPorts()[navPoint]:index<0?sailing.start:null;
  const [x,z]=goal?[goal.x,goal.sea]:coves[index];
  const dx=x-sailing.x,dz=z-sailing.z;
  const label=(goal?goal.harbor:'漂流箱')+' · '+round(hypot(dx,dz))+' 步'+(navPoint>=0?(pilot?'　停止引航':dock===goal?'　靠泊':'　引航'):'');
  ui('seaGuide').hidden=false;
  if(ui('seaLabel').textContent!==label)ui('seaLabel').textContent=label;
  ui('seaArrow').style.transform='rotate('+(Math.atan2(dz,dx)+yaw+PI/2)+'rad)';
  ui('hint').hidden=!collect&&!dock;ui('help').hidden=true;
  const text=collect?'打捞漂流箱':dock?'靠泊 · '+dock.harbor:'';
  if(ui('hintText').textContent!==text)ui('hintText').textContent=text;
}
function seaAction(){
  const {index,d,dock}=seaFocus();
  if(d<66){
    life.taken|=1<<index;sailing.taken=life.taken;saveLife();
    earn(life.taken===255?30:10+index,'打捞漂流箱 '+(index+1));studio.bell(1.2);seaHint();
  }else if(dock){
    if(dock.i>2&&!southModels.has(dock.id)){prepareShores(dock.id);toast('岛屿加载中，请稍候靠泊');return}
    endCruise(dock);
  }
  else openLife(1);
}
function lifePlaying(dt,t,mx,mz,run){
  if(testingFPS)return false;
  petClock+=dt;
  if(petClock>=10){
    petClock-=10;life.full=max(0,life.full-1);life.joy=max(0,life.joy-(life.full<20?2:.5));saveLife();
  }
  if(!sailing?.free)return false;
  const boat=sailing,len=min(1,hypot(mx,mz));
  if(len)pilot=null;
  if(pilot)pilotStep(boat,dt);
  else{
  if(len)boat.angle=faceTowards(boat.angle,Math.atan2(mz,mx)-yaw,dt,6,3.8);
  const align=len?max(0,cos(Math.atan2(mz,mx)-yaw-boat.angle)):0;
  boat.speed=lerp(boat.speed,(run?148:102)*(1+life.engine*.22)*len*align,1-exp(-dt*(len?3.8:5)));
  const x=clamp(boat.x+cos(boat.angle)*boat.speed*dt,-971,971);
  // The southern shipping lane clears both piers and the moored trawler.
  const shore=northShore;
  if(boat.z>=shore(x)&&shipClear(x,boat.z))boat.x=x;
  const z=clamp(boat.z+sin(boat.angle)*boat.speed*dt,shore(boat.x),1440);
  if(shipClear(boat.x,z))boat.z=z;
  }
  updateWake(boat,dt);
  crew(t);peopleStep(dt,t);syncUI();
  if((feetTick++%12)===0)studio.mixScene();
  return true;
}

let nestTime=0,catIdle=0,petClock=0;
function catState(){
  return sailing?'乘风看海':cat.nap||sleeping?'打盹中':cat.shelter?'躲雨中':cat.chase?'追萤火':life.full<20?'肚子饿了':life.joy>75?'心满意足':'跟着你';
}
function pamper(joy,bond){
  life.joy=min(100,life.joy+joy);life.bond=min(100,life.bond+bond);
  cat.love=1.6;saveLife();
}
function strokeCat(){
  nestTime=catIdle=0;cat.busy=cat.nap=cat.chase=cat.shelter=false;
  cat.rise=deckHeight(cat.x,cat.z);
  if(clock.total-life.lastPet>=15){life.lastPet=clock.total;pamper(6,3)}
}
function kittenStep(dt,t,mx,mz){
  if(testingFPS||dt<=0)return;
  cat.love=max(0,(cat.love||0)-dt);
  if(life.bond>=20&&life.joy>=65&&life.gift<clock.day&&!dialogue&&!fishGame&&separation(hero,cat)<30){
    life.gift=clock.day;bag.bait+=2;saveBag();saveLife();toast('三花叼回来一只小袋子 · 鱼饵 × 2');cat.love=2;
  }
  if(mx||mz||petTime||sleeping||dialogue||fishGame||boarding||hero.motion>.2){
    catIdle=nestTime=0;
    if(cat.busy){cat.rise=deckHeight(cat.x,cat.z);cat.nap=cat.chase=cat.busy=cat.shelter=false}
    return;
  }
  if(nestTime>0){
    nestTime=max(0,nestTime-dt);
    if(nestTime)return;
    cat.busy=cat.nap=false;cat.rise=0;
  }
  catIdle+=dt;
  if(!room&&hero.z>845&&islandIndex(hero.x)===2&&catIdle>.8&&catIdle<4&&separation(hero,cat)<37){
    const [x,z]=islets[2].points[forestOrder[tales.forest]??3];
    cat.busy=true;cat.motion=0;cat.chase=cat.nap=cat.shelter=false;
    cat.facing=faceTowards(cat.facing,Math.atan2(x+islets[2].x-cat.x,z+southZ-cat.z),dt,10,6);
    return;
  }
  if(catIdle<3||separation(hero,cat)>42){
    cat.nap=cat.chase=cat.busy=cat.shelter=false;return;
  }
  cat.busy=true;cat.shelter=!room&&clock.rain>.18;
  cat.chase=!cat.shelter&&life.full>15&&catIdle%16<9;
  cat.nap=!cat.chase&&!cat.shelter;
  if(cat.chase||cat.shelter){
    const x=cat.shelter?hero.x+11:hero.x+cos(t*PI/2)*23;
    const z=cat.shelter?hero.z+6:hero.z+sin(t*PI/2)*17;
    cat.bugX=x;cat.bugZ=z;
    const d=hypot(x-cat.x,z-cat.z),r=min(1,dt*31/max(.01,d)),px=cat.x,pz=cat.z;
    if(d>1&&clearPath(cat,{x,z})){
      cat.facing=faceTowards(cat.facing,Math.atan2(x-cat.x,z-cat.z),dt,12,8);
      stepOnDeck(cat,(x-cat.x)*r,(z-cat.z)*r,3.2);
    }
    animateStep(cat,hypot(cat.x-px,cat.z-pz),dt,22,44);
  }else cat.motion=0;
}
