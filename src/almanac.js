// Game minutes are independent of the short looping animation clock.
const testingFPS=location.hash==='#fps';
const cycleKey='moonwake.tide.1',demoClock=testingFPS||location.hash==='#render';
const climates=[
  {name:'晴朗',icon:0,cover:0,rain:0,fog:0},
  {name:'多云',icon:1,cover:.63,rain:0,fog:.14},
  {name:'海雾',icon:2,cover:.64,rain:0,fog:1},
  {name:'细雨',icon:3,cover:.81,rain:.5,fog:.32},
  {name:'阵雨',icon:4,cover:1,rain:1,fog:.46}
];
const hoursOfDay=[360,540,750,930,1065,1170,1335,75];
const periods=['日出','上午','正午','午后','晚霞','夜市','夜深','凌晨'];
const clock={total:1200,min:1200,day:1,hour:20,phase:'夜晚',weather:0,open:true,
  dayLight:0,sunset:0,cover:0,rain:0,fog:0,sun:0,shadow:0,stamp:-1,revision:0};
let timetable=false,skyVersion=0,lightVersion=0;
if(!demoClock)try{
  const value=Number(localStorage.getItem(cycleKey));
  if(value>0&&value<1e9)clock.total=value;
}catch{}
function saveClock(){
  if(demoClock)return;
  try{localStorage.setItem(cycleKey,String(clock.total))}catch{}
}
window.addEventListener('pagehide',saveClock);
document.addEventListener('visibilitychange',()=>{if(document.hidden)saveClock()});
const hhmm=v=>String(floor(v/60)%24).padStart(2,'0')+':'+String(floor(v%60)).padStart(2,'0');
function forecast(slot){
  const d=floor(slot/8),i=(slot%8+8)%8;
  // Keep the first evening clear. Later days have alternating coastal fronts.
  const patterns=[[2,1,0,0,1,0,0,0],[1,2,0,1,3,0,0,4],[3,1,2,0,0,4,3,1],[0,2,1,3,0,0,1,0],[0,3,1,0,4,3,0,2]];
  return patterns[(d%5+5)%5][i];
}
function readSky(force=false,custom=-1){
  const total=clock.total,m=total%1440,slot=floor(total/180),d=floor(total/1440);
  const oldOpen=clock.open,h=m/60;
  const kind=custom<0?forecast(slot):custom;
  const from=climates[kind],to=climates[custom>=0?kind:forecast(slot+1)];
  const k=smooth(clamp((total%180-166)/14));
  const rise=smooth(clamp((h-4.75)/2.15)),set=smooth(clamp((19.45-h)/2.18));
  const dayLight=rise*set;
  const sunset=1-smooth(clamp(min(abs(h-5.92),abs(h-17.94))/1.68));
  const fog=lerp(from.fog,to.fog,k),rain=lerp(from.rain,to.rain,k),cover=lerp(from.cover,to.cover,k);
  const phase=h<4.75?'深夜':h<7?'清晨':h<11?'上午':h<14?'正午':h<16.75?'午后':h<19.45?'黄昏':'夜晚';
  const sun=clamp(sin(PI*(h-5.4)/13.2));
  const open=h>=18;
  // Quantise slowly varying light. Movement shares one set of cached surfaces.
  const stamp=[round(dayLight*32),round(sunset*24),round(cover*20),round(fog*16),round(sun*15),floor(m/12)].join('/');
  if(force||stamp!==clock.stamp){skyVersion++;clock.stamp=stamp}
  const exposure=round(dayLight*16),shadow=h<10?0:h<14?1:2;
  const key=exposure+'-'+(exposure?shadow:0)+'-'+open;
  if(force||clock.lightKey!==key){lightVersion++;clock.lightKey=key}
  Object.assign(clock,{min:m,day:d+1,hour:h,phase,weather:kind,open,dayLight,sunset,cover,rain,fog,sun,shadow,exposure});
  if(open!==oldOpen)clock.revision++;
}
readSky(true);
function openStreets(){
  // Clear space for an awning if it opens over the traveller at six.
  if(room||!clock.open||sailing||hero.z>800)return;
  let moved=false;
  for(const [a,r] of [[hero,6],[cat,4]]){
    if(a.x> -247||walkable(a.x,a.z,r))continue;
    find:for(let i=2;i<=95;i+=2)for(let j=0;j<24;j++){
      const x=a.x+sin(j*PI/12)*i,z=a.z+cos(j*PI/12)*i;
      if(walkable(x,z,r)){a.x=x;a.z=z;a.vx=a.vz=0;moved=true;break find}
    }
  }
  if(moved){trail.length=0;following=false;flank=null}
}
function tickClock(dt){
  if(dialogue||fishGame||boarding)return;
  const before=floor(clock.total),wasOpen=clock.open,sky=clock.weather;
  clock.total+=dt*3;
  if(before===floor(clock.total)){clock.min=clock.total%1440;return}
  readSky();
  if(wasOpen!==clock.open){
    openStreets();
    toast(clock.open?'枫灯夜市开张了　·　营业至午夜':'夜市收摊了　·　明晚六点再见');
    saveClock();
  }else if(sky!==clock.weather)toast('海上天气　·　'+climates[clock.weather].name,1550);
  if(floor(clock.total)%15===0)saveClock();
  clockBadge();
}
function clockBadge(){
  const now=climates[clock.weather];
  ui('clockTime').textContent=hhmm(clock.min);ui('seasonText').textContent=clock.phase+' · '+now.name;
  ui('skyEmblem').innerHTML=weatherIcon(clock.weather,clock.hour);
  ui('clockKey').title='第 '+clock.day+' 天　'+(clock.open?'夜市营业中':'夜市 18:00 开张')+'　查看作息与等候 (T)';
}
function weatherIcon(kind,h){
  const night=h<5.5||h>=18.7;
  const sun=night?'<path fill="#ffe593" d="M13 2h-5v2H5v3H3v6h2v3h3v2h6v-2h3v-3h-5v-2h-2V7h1V4h2z"/>':
   '<path fill="#ffc554" d="M10 0h2v3h-2zM3 3h2v2H3zm14 0h2v2h-2zM1 9h3v2H1zm17 0h3v2h-3zM3 15h2v2H3zm14 0h2v2h-2zm-7 2h2v3h-2z"/><path fill="#ffe098" d="M8 5h6v2h2v6h-2v2H8v-2H6V7h2z"/>';
  const cloud='<path fill="#88acce" d="M3 15v-3h2v-2h3V8h6v2h3v2h3v4H3z"/><path fill="#ecfaff" d="M3 14v-2h3v-2h3V8h5v2h2v2h3v2z"/>';
  return '<svg viewBox="0 0 22 22" shape-rendering="crispEdges" aria-hidden="true">'+(kind<2?sun:'')+(kind?cloud:'')+
    (kind>=3?'<path fill="#76def2" d="M6 17h2v3H6zm5 1h2v3h-2zm5-1h2v3h-2z"/>':kind===2?'<path fill="#c3dfef" d="M2 17h12v1H2zm5 3h14v1H7z"/>':'')+'</svg>';
}
function nextHour(minute){return floor(clock.total/1440)*1440+minute+(minute<=clock.min?1440:0)}
function makeTimetable(wait){
  ui('dayTitle').textContent='第 '+clock.day+' 天　'+hhmm(clock.min)+'　'+climates[clock.weather].name;
  ui('marketState').textContent=clock.open?'营业中 · 午夜收摊':'休市中 · 18:00 开张';
  ui('dayStrip').style.setProperty('--now',(clock.min/14.4)+'%');
  const grid=ui('waitTimes');grid.replaceChildren();
  hoursOfDay.forEach((m,i)=>{
    const next=nextHour(m),kind=forecast(floor(next/180)),b=document.createElement('button');
    b.dataset.minutes=m;
    b.innerHTML=weatherIcon(kind,m/60)+'<b>'+periods[i]+' '+hhmm(m)+'</b><span>'+(m<=clock.min?'明天':'今天')+' · '+climates[kind].name+'</span>';
    b.onclick=()=>wait(next);grid.append(b);
  });
  const roster=ui('roster');roster.replaceChildren();
  for(const n of folk.slice(0,6)){
    const el=document.createElement('div');
    el.innerHTML='<span>'+n.name+'</span><small>'+shifts[n.id].hours+'</small><b>'+n.activity+'</b>';
    if(!n.active)el.className='off';roster.append(el);
  }
}
