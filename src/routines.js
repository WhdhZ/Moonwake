// A shift can cross midnight. Legs begin at the stated local minute,
// with the same travel speed and route when skipping time or reloading.
const shifts=[
 {hours:'06:00–23:00',start:360,end:1380,stops:[
  [360,'候船屋前',54,34],[465,'西桥巡查',-38,42],[565,'渡口接船',48,62],
  [755,'栈桥巡视',-22,72],[765,'栈桥巡视',-20,153],[872,'栈桥巡视',-20,74],
  [885,'登记船票',52,37],[1035,'渡口接船',48,62],[1360,'返回候船屋',56,32]]},
 {hours:'08:00–23:30',start:480,end:1410,stops:[
  [480,'红枫下采贝',-490,86],[650,'夜市广场',-457,28],[830,'整理贝壳',-408,25],
  [1020,'编贝壳灯',-444,18],[1380,'红枫下赏月',-484,85]]},
 {hours:'05:00–23:30',start:300,end:1410,stops:[
  [300,'晚霞钓台',-431,222],[680,'钓台收网',-450,172],[775,'晚霞钓台',-431,222]]},
 {hours:'15:00–05:30',start:900,end:330,stops:[
  [900,'灯塔门前',533,1],[934,'花径巡灯',562,71],[960,'花径巡灯',430,84],
  [1010,'回塔检查',505,69],[1020,'守护灯塔',533,1],[1490,'花径巡灯',561,68],
  [1510,'观海台值夜',516,165],[1650,'返回灯塔',521,89],[1665,'守护灯塔',533,1]]},
 {hours:'07:00–21:30',start:420,end:1290,stops:[
  [420,'邮筒取信',120,39],[550,'沿岸送信',102,64],[740,'渡口歇脚',-18,39],
  [820,'邮筒取信',120,39],[995,'沿岸送信',122,74],[1260,'邮筒取信',120,39]]},
 {hours:'08:30–21:00',start:510,end:1260,stops:[
  [510,'红枫下玩耍',-459,80],[695,'午间散步',-400,62],[912,'广场追风',-409,86],
  [1060,'逛夜市',-451,71],[1240,'回家路上',-478,91]]},
 ...[[-473,-12],[-361,-25],[-297,112]].map(([x,z])=>({hours:'18:00–24:00',start:1080,end:1440,stops:[[1080,'夜市摆摊',x,z]]}))
];
function atWork(n){
  const shift=shifts[n.id],overnight=shift.end<shift.start;
  const m=clock.min+(overnight&&clock.min<shift.end?1440:0);
  const active=m>=shift.start&&m<shift.end+(overnight?1440:0);
  const list=shift.stops;
  let i=0;
  while(i+1<list.length&&m>=list[i+1][0])i++;
  const [start,activity,x,z]=list[i],prev=list[max(0,i-1)];
  const minutes=max(.01,hypot(x-prev[2],z-prev[3])*.14);
  const f=clamp((m-start)/minutes);
  let X=lerp(prev[2],x,f),Z=lerp(prev[3],z,f);
  if(n.id===4&&[1,4].includes(i)&&f===1&&m+10<(list[i+1]?.[0]||shift.end)){
    X+=26*sin((m-start-minutes)*PI/24);
  }
  if(n.id===5&&f===1&&m+10<(list[i+1]?.[0]||shift.end))X+=22*sin((m-start-minutes)*PI/17);
  return {X,Z,active,activity:active?activity:'休息中'};
}
function peopleStep(dt,t){
  for(const n of folk){
    const {X,Z,active,activity}=atWork(n),was=n.active;
    n.active=active;n.activity=activity;n.walk=false;
    if(!active)continue;
    let angle=n.id===2?.25:n.id===0?-.5:0;
    const near=!room&&separation(n,hero)<36;
    if(!dt||!was){n.x=X;n.z=Z}
    else if(!(near&&(dialogue||fishGame||n.id===5||n.id===4))){
      const dx=X-n.x,dz=Z-n.z,d=hypot(dx,dz),k=min(1,dt*25/max(.0001,d));
      n.x+=dx*k;n.z+=dz*k;n.walk=d*k>dt*1.4;
      n.phase=(n.phase+d*k/22)%1;
      if(n.walk)angle=Math.atan2(dx,dz);
    }
    if(!room&&!n.walk&&separation(n,hero)<46)angle=Math.atan2(hero.x-n.x,hero.z-n.z);
    n.facing=dt?faceTowards(n.facing,angle,dt,8,5.6):angle;
  }
}
