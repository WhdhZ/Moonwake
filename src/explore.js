// The baker runs once per trip to the outer islands, outside the UI thread.
// Packed surfaces stay in the main game cache for the lifetime of the tab.
let baking=false;
function prepareShores(first=1){
  if(baking||southModels.size===3)return;
  baking=true;
  let worker;
  const queue=[...new Set([first,1,0,2])].filter(id=>!southModels.has(id));
  function receive(model){
    southModels.set(model.id,model);
    lastView=trackingLayer=undefined;insideDirty=true;
    if(queue.length)next();else{baking=false;worker?.terminate()}
  }
  function next(){
    const id=queue.shift();
    if(worker)worker.postMessage(id);
    else setTimeout(()=>{
      // No Worker support. Use separate arrays, never reserve scene arena
      // offsets which could be reassigned by a later interior swap.
      const saved=nextStatic;nextStatic=256*MiB;
      try{receive(bakeShore(id))}finally{nextStatic=saved}
    },16);
  }
  try{
    const url=URL.createObjectURL(new Blob([/* SHORE BAKER */""],{type:'text/javascript'}));
    worker=new Worker(url);URL.revokeObjectURL(url);
    worker.onmessage=e=>receive(e.data);
    worker.onerror=e=>{
      e.preventDefault();worker.terminate();worker=null;baking=false;
      for(const id of [0,1,2])if(!southModels.has(id)&&!queue.includes(id))queue.unshift(id);
      baking=true;next();
    };
  }catch{worker=null}
  next();
}
const journalKey='moonwake.south.1';
if(!testingFPS&&location.hash!=='#render')try{
  const saved=JSON.parse(localStorage.getItem(journalKey));
  for(const [key,limit] of Object.entries({seen:7,bells:3,wind:7,forest:3,prizes:7})){
    if(Number.isInteger(saved?.[key])&&saved[key]>=0&&saved[key]<=limit)tales[key]=saved[key];
  }
}catch{}
function writeTales(){
  if(testingFPS||location.hash==='#render')return;
  const {seen,wind,forest,bells,prizes}=tales;
  try{localStorage.setItem(journalKey,JSON.stringify({seen,wind,forest,bells,prizes}))}catch{}
}
function horizonBounds(x,z){
  if(z<425)return paths;
  const bounds=z<770?paths.slice():[];
  for(const m of southModels.values())if(nearbyShores(x,z)>>m.id&1){
    const a=islets[m.id];
    bounds.push([a.x-218,southZ-(a.id===1?82:192),a.x+218,southZ+166]);
  }
  return bounds;
}
function shoreGoal(id){
  if(tales.prizes>>id&1)return ['水车已修好',bayNight()?'可再到观鲸台':'夜访可再观鲸','石门已开启'][id];
  if(id===0)return tales.wind>=3?'去溪边修水车':'寻回风铃 '+bits(tales.wind)+' / 2';
  if(id===1)return !bayNight()?'等到 18:00 观潮':tales.bells===3?'到三号铃旁的观鲸台':'点亮潮铃 '+tales.bells+' / 3';
  return tales.forest===3?'调查石门':'跟随三花 · 林灯 '+tales.forest+' / 3';
}
function shoreTask(a){
  const el=ui('task'),label=shoreGoal(a.id);
  if(el.textContent!==label)el.textContent=label;
  if(!el.dataset.south)el.dataset.south='1';
}
function discover(a){
  const fresh=!(tales.seen>>a.id&1);
  tales.seen|=1<<a.id;writeTales();
  toast((fresh?'初次登陆 · ':'靠泊 · ')+a.harbor+'　'+shoreGoal(a.id),3100);
}
const forestOrder=[0,2,1];
function islandFocus(){
  const a=islandAt(hero.x,hero.z);
  const nearby=(u,v)=>hypot(hero.x-u,hero.z-v);
  let dist=33,found=null;
  if(nearby(a.x,a.z)<23)return {name:'从码头启航',type:'explore',index:-1};
  a.points.forEach(([x,z,label],i)=>{
    const d=nearby(a.x+x,southZ+z);
    if(d>=dist)return;
    if(a.id===0&&i<2&&(tales.wind>>i&1))return;
    if(a.id===1&&!bayNight())label='查看夜潮时间';
    if(a.id===0&&i===2&&tales.wind===7)label='听水车声';
    dist=d;found={x:a.x+x,z:southZ+z,type:'explore',index:i,name:label};
  });
  return found;
}
function awardIsland(a){
  if(tales.prizes>>a.id&1)return false;
  tales.prizes|=1<<a.id;writeTales();studio.bell(1.25);
  toast('得到'+a.prize+' · 已陈列在海风阁',3400);
  return true;
}
function islandUse(n){
  const a=islandAt(hero.x,hero.z),i=n.index;
  if(i<0){openLife(1);return}
  hero.aim=Math.atan2(n.x-hero.x,n.z-hero.z);
  if(a.id===1){
    if(!bayNight()){toast('夜潮 18:00 至次日 06:00 · 点时钟等到夜市',3300);return}
    if(i===3){
      if(tales.bells<3){toast('跟随水母，按一、二、三的顺序点亮潮铃');return}
      yaw=-.87;tilt=.325;zoom=1.04;followPair=false;panX=panY=0;insideDirty=true;
      tales.whale=7;studio.horn();awardIsland(a);
    }else if(i===tales.bells){
      tales.bells++;studio.bell(1+i*.18);
      toast(tales.bells===3?'三铃齐鸣 · 去第三盏旁的观鲸台':'水母游向了第 '+(i+2)+' 盏潮铃');
    }else toast(tales.bells===3?'去三号铃旁的观鲸台':'先找标记为 '+(tales.bells+1)+' 的潮铃');
  }else if(a.id===0){
    if(i<2){
      tales.wind|=1<<i;studio.bell();
      toast(tales.wind===3?'风铃已找齐 · 去溪边修复水车':'拾起一只风铃 · 另一只在溪对岸');
    }else if(i===2){
      if((tales.wind&3)!==3){toast('先在溪流两岸找回两只风铃');return}
      tales.wind=7;if(!awardIsland(a))toast('溪水推着木轮，檐下响起清脆的铃声。');
    }else converse({name:'春汀茶屋 · 风笺'},[tales.wind===7?'谢谢你修好了水车！一枝春樱，替我送到海风阁。':'山风把两只风铃吹到了溪流两岸。请把它们带回桥边的水车。']);
  }else{
    if(i===3){
      if(tales.forest!==3){toast('石门刻着一片叶、三点萤火和两缕雾。');return}
      if(!awardIsland(a))toast('门后的青苔正发出温柔的光。');
    }else if(tales.forest===3)toast('三盏灯都亮了，去古石门领取苔灯。');
    else if(i===forestOrder[tales.forest]){
      tales.forest++;studio.bell();
      toast(tales.forest===3?'石门开启 · 走到门前调查':'三花看向了第 '+(forestOrder[tales.forest]+1)+' 盏灯');
    }else{tales.forest=0;toast('灯火暂熄 · 从一开始，按一、三、二重试')}
  }
  writeTales();syncUI();
}
function updateWake(b,dt){
  for(const p of b.foam)p.age+=dt;
  while(b.foam.length&&b.foam[0].age>2.4)b.foam.shift();
  if(abs(b.x)>310||b.z<715||b.z>1300||b.speed<6)return;
  const last=b.foam.at(-1),x=b.x-cos(b.angle)*28,z=b.z-sin(b.angle)*28;
  if(!last||hypot(last.x-x,last.z-z)>4){
    b.foam.push({x,z,angle:b.angle,age:0,ripple:hash(round(x),round(z))});
    if(b.foam.length>56)b.foam.shift();
  }
}
// Optional pilot uses the same collision field as the helm. This way a
// course to another port can lead out of a cove before turning east/west.
const northShore=x=>max(224,303-max(0,abs(x+448)-81),268-max(0,abs(x-518)-79),249-max(0,abs(x+27)-82));
function seaRoute(b,port){
  const seen=new Set(),queue=[{x:b.x,z:b.z,prev:null}];
  for(let i=0;i<queue.length;i++){
    const p=queue[i];
    if(hypot(port.x-p.x,port.sea-p.z)<49){
      const path=[];for(let w=p;w.prev;w=w.prev)path.push([w.x,w.z]);
      return path.reverse();
    }
    for(const [dx,dz] of [[0,-24],[-24,0],[24,0],[0,24]]){
      const x=p.x+dx,z=p.z+dz,key=round(x/24)*100+round(z/24);
      if(seen.has(key)||abs(x)>965||z>1435||z<northShore(x)||!shipClear(x,z))continue;
      seen.add(key);queue.push({x,z,prev:p});
    }
  }
  return [];
}
let pilot=null,guideCamera=false;
function togglePilot(){
  if(!sailing?.free||navPoint<0)return;
  if(!pilot&&seaFocus().dock?.i===navPoint){seaAction();return}
  pilot=pilot?null:seaRoute(sailing,southPorts()[navPoint]);
  if(!pilot?.length)pilot=null;
  guideCamera=!!pilot;
  seaHint();
}
ui('seaGuide').onclick=togglePilot;
function pilotStep(b,dt){
  if(!pilot?.length)return;
  let remaining=dt*133*(1+life.engine*.22);
  while(remaining>0&&pilot.length){
    const [x,z]=pilot[0],dx=x-b.x,dz=z-b.z,d=hypot(dx,dz);
    b.angle=faceTowards(b.angle,Math.atan2(dz,dx),dt,9,6);
    const k=min(1,remaining/max(.001,d));
    b.x+=dx*k;b.z+=dz*k;remaining-=d;
    if(k===1)pilot.shift();
  }
  // Ease towards the pier near landfall. A manual camera turn always wins.
  if(guideCamera&&pilot.length<14){
    yaw=faceTowards(yaw,navPoint>=3?-PI:0,dt,4,2.3);
    tilt=lerp(tilt,.395,1-exp(-dt*3));
  }
  b.speed=133*(1+life.engine*.22);
  if(!pilot.length){pilot=null;b.speed=0;toast('到达浮标 · '+(touchMode?'点操作靠泊':'按 E 靠泊'))}
}
