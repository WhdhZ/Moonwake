// All shore measurements are local to each island. +z is chart south.
const southZ=1100;
const islets=[
 {x:-635,harbor:'樱花山村',pier:-182,sea:-248,prize:'樱花枝',points:[[-100,-21,'溪畔风铃'],[110,35,'樱下风铃'],[-36,22,'修复水车'],[67,76,'茶屋留言']]},
 {x:0,harbor:'荧光海湾',pier:25,sea:-42,prize:'荧潮珠',points:[[124,52,'一 · 星沙铃'],[0,84,'二 · 月影铃'],[-124,52,'三 · 深蓝铃'],[-167,1,'观鲸台']]},
 {x:635,harbor:'迷雾森林',pier:-182,sea:-248,prize:'青苔灯',points:[[-104,-26,'一 · 叶灯'],[95,-18,'二 · 雾灯'],[0,42,'三 · 萤灯'],[0,92,'遗迹石门']]}
].map((a,i)=>({...a,i:i+3,id:i,z:southZ+a.pier,sea:southZ+a.sea}));
const islandIndex=x=>x< -315?0:x>315?2:1;
const islandAt=(x,z)=>z>845?islets[islandIndex(x)]:null;
const southModels=new Map();
function localShore(id,x,z){
  // Signed distances. The lagoon is a crescent open to the north.
  if(id===1)return min(205-hypot(x*.91,z*1.16),hypot(x,max(0,z+64)*.94)-134,z+84);
  return (id===0?178:184)-hypot(x*.91,z*1.22);
}
function dockSurface(id,x,z){
  return abs(x)<=23&&z>=(id===1?17:-193)&&z<=(id===1?105:-108);
}
function villageCreek(x,z){return abs(x+34-12*sin(z*.033))<12}
function southHeight(id,x,z){
  if(id===0)return round(12*clamp((z+35)/102));
  if(id===2)return round(9*clamp((z+85)/53)+8*clamp((z-23)/50));
  return 0;
}
function stonePath(id,x,z){
  if(id===1)return abs(hypot(x,(z+64)*.94)-159)<14||abs(x)<19;
  if(id===0)return abs(z+19)<12||abs(x)<17||abs(x-102)<11&&z> -19||abs(z-42)<12&&x> -130;
  return abs(x)<18||abs(z+18)<13||abs(x-92)<12&&z>=-20&&z<35||abs(z-34)<12&&x>0&&x<94;
}
const islandObstacles=[
 [[31,79,125,132],[-65,15,-43,46],[-151,-75,-121,-47],[-127,44,-96,71],[119,-64,143,-38],[130,1,154,24],[-23,81,1,105],[-60,-120,-42,-102]],
 [[-50,114,50,155],[-199,39,-179,65],[172,47,197,77],[92,114,115,139],[-132,95,-110,125]],
 [[-142,-90,-103,-43],[116,-79,150,-43],[-140,18,-94,66],[112,33,156,75],[-73,73,-42,112],[49,81,83,107],[-46,87,-27,114],[27,87,46,114],[30,-126,48,-108]]
];
function southWalk(x,z,r){
  const id=islandIndex(x);x-=islets[id].x;z-=southZ;
  if(!dockSurface(id,x,z)||abs(x)>23-r||z<(id===1?17:-193)+r){
    if(localShore(id,x,z)<r+9)return false;
    if(id===0&&abs(x+34-12*sin(z*.033))<12+r&&abs(z+19)>13-r&&abs(z-42)>13-r)return false;
  }
  if(id===2&&tales.forest<3&&abs(x)<30+r&&abs(z-102)<4+r)return false;
  for(const [a,b,c,d] of islandObstacles[id]){
    if((x-clamp(x,a,c))**2+(z-clamp(z,b,d))**2<r*r)return false;
  }
  return true;
}
function shipClear(x,z){
  const id=islandIndex(x);x-=islets[id].x;z-=southZ;
  if(id===1&&hypot(abs(x)-236,z+89)<62)return false;
  // Bound a rotating hull even when it is sideways to the pier.
  return localShore(id,x,z)<-63&&!(abs(x)<71&&z>(id===1?-33:-243)&&z<(id===1?110:-80));
}
function nearbyShores(x,z){
  if(z<425)return 0;
  let mask=0;
  for(const a of islets)if(abs(x-a.x)<558)mask|=1<<a.id;
  return mask;
}
function withShores(base,x,z){
  if(z<425)return base;
  const list=z>770?[]:base.slice(),mask=nearbyShores(x,z);
  for(const [id,m] of southModels)if(mask>>id&1)list.push(m);
  return list;
}
const southPorts=()=>ports.concat(islets);
let tales={seen:0,bells:0,wind:0,forest:0,prizes:0,whale:0};
const starsOfBay=[[127,24],[-12,48],[-124,17]];
const bayNight=()=>clock.hour>=18||clock.hour<6;
const nightStrength=()=>clamp(min(clock.hour>=12?clock.hour-17:7-clock.hour,2)/2);
const shoreCache=new Map();
