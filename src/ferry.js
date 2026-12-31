// The passenger launch is double-ended. It can travel either way along
// the coast without swinging its bow into the fishing jetty.
const launch=(()=>{
  const o=new Stack(-70,70,-29,30,-4,78);
  for(let x=-63;x<=63;x++){
    const edge=(abs(x)/64)**5,w=round(22-16*edge),h=round(18+9*edge);
    for(let j=-3;j<=h;j++){
      const d=max(2,w-round(6*(1-j/h)**2));
      o.box(x,-d,j,1,2*d+1,1,j<4?0x913344:j<7?0x331f38:j===h-3?0xffcc7f:j===h-2?0xc9623b:j>=h-1?(x%5===0?0x633141:0xb16c4d):0x245267);
    }
    for(let k of [-1,1])o.box(x,k*w,h,1,1,4,0x693538);
  }
  o.box(-44,-15,18,39,30,21,0x542332);
  for(let i=0;i<4;i++){
    o.box(-41+9*i,-16,26,7,33,12,lit(0xffd274));
    o.box(-42+9*i,17,23,9,2,2,0xd87839);
    o.box(-41+9*i,17,34,7,1,1,0xc34c23);
  }
  o.box(-44,-10,27,40,22,11,lit(0xffac49));
  for(let j=0;j<7;j++){
    o.box(-48+j,-20+j,39+j,47-2*j,40-2*j,1,j%3?0x236573:0x14405b);
    o.box(-48+j,20-j,39+j,47-2*j,1,1,0x5a8981);
  }
  o.box(-33,-4,45,11,8,13,0x3b3347);o.box(-34,-5,55,13,10,3,brass);
  for(let x of [-49,-4,42]){
    o.box(x,-18,20,2,3,39,0x4c2e3b);
    lantern(o,x+1,-15,55,4);
  }
  rope(o,[-47,-18,58],[43,-18,58],9,deep,1,6);
  for(let j of [-1,1]){
    for(let x of [-51,-3,44,53])o.box(x,20*j,19,2,2,12,0x402b3c);
    rope(o,[-3,21*j,28],[44,21*j,28],5,brass,2);
  }
  ring(o,-24,21,17,7,true);ring(o,39,22,12,5);
  o.lamp(-23,20,31,32,1.2,24,0xff9240);
  o.lamp(16,0,29,43,.77);
  return o.finish();
})();
const ports=[['晚霞钓台',-450,242,282],['月汐渡口',-23,186,235],['花岬灯塔',515,201,250]]
  .map(([harbor,x,z,sea],i)=>({harbor,x,z,sea,i,type:'port',name:'搭乘夜航船'}));
let sailing=null,boarding=null;
function portMenu(port){
  actionClock=0;boarding=ports.filter(p=>p!==port);
  boarding.from=port;
  ui('routes').hidden=false;
  boarding.forEach((p,i)=>ui('port'+i).textContent=(i+1)+'　'+p.harbor);
  ui('hint').hidden=true;
}
function depart(index){
  if(!boarding)return;
  const start=boarding.from,end=boarding[index];
  document.activeElement.blur();boarding=null;ui('routes').hidden=true;
  if(!end)return;
  sailing={start,end,t:0,seconds:abs(start.x-end.x)/96+3,x:start.x,z:start.sea};
  cat.busy=cat.shelter=cat.nap=cat.chase=false;
  hero.vx=hero.vz=hero.motion=hero.wave=cat.motion=0;
  hero.facing=hero.look=cat.facing=heading;hasWalked=true;
  studio.horn();toast('夜航　·　驶往'+end.harbor,2200);
}
function arrive(){
  if(!sailing)return;
  const {end}=sailing;sailing=null;respawn();
  hero.x=end.x;hero.z=end.z-9;cat.x=end.x+15;cat.z=end.z-10;
  hasWalked=true;studio.bell();toast('已抵达　'+end.harbor);
  syncUI();
}
function boatStep(dt,t){
  const trip=sailing;
  trip.t+=dt;
  const q=clamp(trip.t/trip.seconds),r=smooth(q);
  if(q>=1){arrive();return}
  trip.x=lerp(trip.start.x,trip.end.x,r);
  trip.z=lerp(trip.start.sea,trip.end.sea,r)+sin(PI*q)*76;
  hero.x=trip.x;hero.z=trip.z;cat.x=trip.x+17;cat.z=trip.z;
  hero.rise=cat.rise=-8+sin(t*PI)*.84;
  cat.facing=faceTowards(cat.facing,-1.3,dt,6,5);
  hero.look=hero.facing+.19*sin(t*PI/2);
  peopleStep(dt,t);syncUI();
}
function drawLaunch(t){
  if(sailing?.free)return seaMarks(t);
  if(!voyage.lighthouse)return;
  const h=1+sin(t*PI)*.84;
  for(const p of sailing?[sailing]:ports){
    const z=sailing?p.z:p.sea,x=p.x-9;
    const [X,Y]=project(x,z,22);
    if(X< -80*scale||X>W+80*scale||Y< -70*scale||Y>H+85*scale)continue;
    for(const r of [true,false])stamp(launch,x,z,h,0,r);
  }
}
function wake(t){
  if(sailing?.free)return skiffWake(t);
  if(!voyage.lighthouse)return;
  for(const p of sailing?[sailing]:ports)flares(launch,t,p.x-9,sailing?p.z:p.sea,1+sin(t*PI)*.84);
  if(!sailing)return;
  const dr=Math.sign(sailing.end.x-sailing.start.x);
  for(let i=0;i<210;i++){
    const a=(hash(i)+t*.5)%1;
    const [x,y]=project(sailing.x-9-dr*(32+a*88),sailing.z+((i%2)?1:-1)*(18+29*a)+hash(4,i)*8,0);
    if(depth[round(y)*W+round(x)]< -1e4)pixel(x,y,0xcefcff,.85*(1-a));
  }
}
