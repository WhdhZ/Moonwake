// Ground coordinates are in the same pixel units as the horizontal stacks.
// The camera's right and forward vectors are re-evaluated while it turns.
const actor=(x,z)=>({x,z,facing:heading,look:heading,aim:heading,motion:0,phase:0,rise:0,jump:0,crouch:0,wave:0,vx:0,vz:0});
const hero=actor(-19,105),cat=actor(-1,101);
const trail=[];
let following=false,hasWalked=false,flank=null;
function respawn(){
  cat.nap=cat.chase=cat.shelter=cat.busy=false;cat.love=0;
  Object.assign(hero,actor(-19,105));Object.assign(cat,actor(-1,101));
  trail.length=0;following=false;hasWalked=false;flank=null;
}
const solids=[
  [-5,-115,117,3],                     // station
  [-4,3,32,19],[80,3,114,19],          // porch columns and pots
  [118,12,132,26],[152,11,183,46],     // postbox, cargo
  [-64,0,-21,17],[-62,-24,-32,-13],    // waiting bench and timetable
  [-75,-35,-55,28],[-75,-122,-40,-30],
  [-65,-133,-40,-116],[-19,-83,-6,-69],
  [7,-119,21,-114],[92,-119,106,-114],
  [153,-137,192,10],[117,-103,129,-32],
  [-73,68,-65,78],[-63,104,-46,119],[-53,118,-35,134],
  [-505,-69,-433,-29],[-396,-82,-324,-43],[-334,55,-262,96],
  [-535,34,-503,63],[-308,-112,-282,-84],[-373,109,-339,125],[-478,190,-462,204],
  [-398,-2,-392,4],[-518,-2,-512,4],[-270,-2,-264,4],
  [483,-96,549,-28],[391,-90,423,-66],[601,-66,630,-37],[612,93,636,117],
  [441,5,451,15],[574,5,584,15],[70,92,80,100],[172,92,182,100],
  [385,61,395,71],[583,46,593,56],[463,118,473,128],
  [-538,-54,-510,-32],[-320,-41,-298,-19],[-334,48,-262,55],
  [-429,-45,-420,-6],[-295,-48,-283,-8]
];
// The small overlaps are deliberate. Crossing a seam must leave room for a full footprint.
const paths=[
  [-76,-138,190,55],[-77,40,194,99],[-63,85,9,199],[-262,15,-63,64],[180,52,368,101],
  [-560,-142,-250,155],[-478,139,-416,253],[354,-151,663,167],[487,151,548,218]
];
const inRoom=()=>typeof room!=='undefined'&&room;
const clearSquare=solids.filter(([x,z])=>![-505,-396,-334,-538,-320].includes(x));
const streetSolids=()=>typeof clock==='undefined'||clock.open?solids:clearSquare;
const obstacles=()=>inRoom()?roomBlocks[room]:streetSolids();
function walkable(x,z,r){
  if(!inRoom()&&z>800)return southWalk(x,z,r);
  if(inRoom()){
    if(x< -123+r||x>123-r||z< -83+r||z>88-r)return false;
  }else
  if(!paths.some(([l,t,w,h],i)=>x>=l+r&&x<=w-r&&z>=t+r&&z<=h-r&&
    (i!==5&&i!==7||min(x-l,w-x)+min(z-t,h-z)>24+1.42*r)))return false;
  for(const [x0,z0,x1,z1] of obstacles()){
    const dx=x-clamp(x,x0,x1),dz=z-clamp(z,z0,z1);
    if(dx*dx+dz*dz<r*r)return false;
  }
  return true;
}
function deckHeight(x,z){
  if(inRoom())return 0;
  if(z>800){
    const id=islandIndex(x);return southHeight(id,x-islets[id].x,z-southZ);
  }
  if(x>=34&&x<=78&&z>=3&&z<21)return clamp((21-z)*.43,0,6);
  if(x>=38&&x<=74&&z< -114&&z> -131)return clamp((z+131)*.55,0,6);
  return 0;
}
function stepOnDeck(a,dx,dz,r){
  // Small, fixed upper bound on step length prevents tunnelling. Preserve
  // the tangent velocity along a wall or the rail of the timber pier.
  if(!inRoom()&&a===hero&&typeof folk!=='undefined')for(const n of folk){
    if(n.active===false)continue;
    const x=a.x-n.x,z=a.z-n.z,d=x*x+z*z;
    if(d>175||!d||x*dx+z*dz>=0)continue;
    if((x+dx)**2+(z+dz)**2<135){
      const dot=(x*dx+z*dz)/d;
      dx-=x*dot;dz-=z*dot;
    }
  }
  if(walkable(a.x+dx,a.z+dz,r)){
    a.x+=dx;a.z+=dz;
  }else{
    // Project the attempted step onto the tangent of a rounded corner.
    for(const [x0,z0,x1,z1] of obstacles()){
      const x=a.x+dx,z=a.z+dz;
      if((x-clamp(x,x0,x1))**2+(z-clamp(z,z0,z1))**2>=r*r)continue;
      const nx=a.x-clamp(a.x,x0,x1),nz=a.z-clamp(a.z,z0,z1);
      const push=min(0,nx*dx+nz*dz)/max(.001,nx*nx+nz*nz);
      dx-=nx*push;dz-=nz*push;
    }
    if(walkable(a.x+dx,a.z+dz,r)){
      a.x+=dx;a.z+=dz;
    }else{
      if(walkable(a.x+dx,a.z,r))a.x+=dx;
      if(walkable(a.x,a.z+dz,r))a.z+=dz;
    }
  }
  a.rise=deckHeight(a.x,a.z);
}
const separation=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const angleDelta=(target,current)=>Math.atan2(sin(target-current),cos(target-current));
function faceTowards(current,target,dt,rate,limit){
  const delta=angleDelta(target,current);
  return current+clamp(delta*(1-exp(-dt*rate)),-limit*dt,limit*dt);
}
function animateStep(a,dist,dt,cycle,cruise){
  a.phase=(a.phase+dist/cycle)%1;
  const target=clamp(dist/(dt*cruise));
  a.motion=lerp(a.motion,target,1-exp(-dt*(target>a.motion?22:18)));
  if(a.motion<.012&&target===0){a.motion=0;a.phase=0}
}
function clearPath(a,b){
  const count=ceil(separation(a,b)/1.7);
  for(let i=1;i<=count;i++)
    if(!walkable(lerp(a.x,b.x,i/count),lerp(a.z,b.z,i/count),3.2))return false;
  return true;
}
function companionSpot(c,s){
  // From an end-on view the raincoat can hide the entire cat. Look for
  // space beside the trail, without changing sides in a narrow passage.
  if(hero.motion<.16)return flank;
  const dx=cat.x-hero.x,dz=cat.z-hero.z;
  const direction=cos(hero.facing)*c+sin(hero.facing)*s;
  if(abs(direction)<.91||(dx*s+dz*c)*direction>0)return null;
  const lateral=dx*c-dz*s,side=lateral<0?-1:1;
  const behind=direction>0?-12:12;
  for(const sign of abs(lateral)>6?[side]:[side,-side]){
    for(const width of [25,19,13]){
      const x=hero.x+sign*c*width+s*behind,z=hero.z-sign*s*width+c*behind;
      const spot={x,z};
      if(clearPath(cat,spot)&&clearPath(spot,hero))return spot;
    }
  }
  return null;
}
function followTraveler(dt,c,s){
  // Walk the route the player has actually taken. Shortcuts are permitted
  // only when the whole segment clears the shore, house and loose objects.
  const gap=separation(hero,cat),ahead=trail[trail.length-1];
  if(!ahead||separation(ahead,hero)>=2.5)trail.push({x:hero.x,z:hero.z});
  let target=hero;
  if(clearPath(cat,hero)){
    trail.length=1;trail[0]={x:hero.x,z:hero.z};
    flank=companionSpot(c,s);
    if(flank){
      target=flank;
      const offset=separation(cat,flank);
      if(offset>8)following=true;
      if(offset<1.8)following=false;
    }else{
      if(gap>32)following=true;
      if(gap<24)following=false;
    }
  }else{
    flank=null;
    following=true;
    let i=trail.length-1;
    while(i>0&&!clearPath(cat,trail[i]))i--;
    if(i>0)trail.splice(0,i);
    target=trail[0];
  }
  const oldX=cat.x,oldZ=cat.z;
  let dx=target.x-cat.x,dz=target.z-cat.z;
  let distance=hypot(dx,dz);
  let dodge=false;
  if(gap<27&&hero.motion>.3){
    const u=sin(hero.facing),v=cos(hero.facing);
    const along=(cat.x-hero.x)*u+(cat.z-hero.z)*v;
    const side=(cat.x-hero.x)*v-(cat.z-hero.z)*u;
    if(along>0&&abs(side)<15){
      // Move across the path of travel so the player can pass on a U-turn.
      const sign=side<0?-1:1;
      for(const k of abs(side)>3?[sign]:[sign,-sign]){
        if(clearPath(cat,{x:cat.x+k*v*4,z:cat.z-k*u*4})){
          dx=k*v;dz=-k*u;distance=1;dodge=true;break;
        }
      }
    }
  }
  const avoid=gap<14;
  if(avoid&&!dodge){
    // Step aside if the traveller turns back toward the cat.
    const angle=Math.atan2(cat.x-hero.x,cat.z-hero.z);
    for(let offset of [0,.66,-.66,1.27,-1.27,1.86,-1.86]){
      const x=sin(angle+offset),z=cos(angle+offset);
      if(walkable(cat.x+x*2,cat.z+z*2,3.2)){dx=x;dz=z;distance=1;break}
    }
  }
  if(following||avoid||dodge){
    const want=Math.atan2(dx,dz);
    cat.facing=faceTowards(cat.facing,want,dt,18,16);
    const speed=dodge?63:avoid?min(81,(15-gap)*13):
      target===hero?clamp((gap-22)*7,13,135):target===flank?clamp(distance*7,12,135):128;
    const travel=min(distance,speed*dt);
    if(distance>.0001)stepOnDeck(cat,dx*travel/distance,dz*travel/distance,3.2);
    if(target===trail[0]&&separation(cat,target)<1)trail.shift();
  }else if(cat.motion<.2){
    cat.facing=faceTowards(cat.facing,Math.atan2(hero.x-cat.x,hero.z-cat.z),dt,6,4.8);
  }
  animateStep(cat,hypot(cat.x-oldX,cat.z-oldZ),dt,22,44);
}
function advanceWalk(dt,right,down,view,run=false){
  if(dt<=0)return;
  const magnitude=hypot(right,down);
  if(!hasWalked&&!magnitude)return;
  const c=cos(view),s=sin(view),n=max(1,magnitude);
  const dx=(right*c+down*s)/n,dz=(down*c-right*s)/n;
  const steps=max(1,ceil(dt*120)),step=dt/steps;
  for(let j=0;j<steps;j++){
    const oldX=hero.x,oldZ=hero.z;
    const aim=magnitude?Math.atan2(dx,dz):hero.facing;
    const turn=abs(angleDelta(aim,hero.facing));
    const speed=(run?98:61)*(typeof dashBuff!=="undefined"&&dashBuff>0?1.30:1)*clamp(1.33-turn*.46,.13,1);
    const blend=1-exp(-step*(magnitude?20:29));
    hero.vx=lerp(hero.vx,dx*speed,blend);hero.vz=lerp(hero.vz,dz*speed,blend);
    if(!magnitude&&hypot(hero.vx,hero.vz)<.65){hero.vx=0;hero.vz=0}
    stepOnDeck(hero,hero.vx*step,hero.vz*step,5);
    const moved=separation(hero,{x:oldX,z:oldZ});
    if(magnitude){
      const pathAngle=moved>step*4?Math.atan2(hero.x-oldX,hero.z-oldZ):aim;
      hero.aim=abs(angleDelta(pathAngle,aim))<1.12?pathAngle:aim;
    }
    // A short key press can finish its turn after the feet stop. The eyes
    // lead slightly, but the hood stays seated on the shoulders.
    hero.facing=faceTowards(hero.facing,hero.aim,step,19,12.8);
    const lead=clamp(angleDelta(hero.aim,hero.facing),-.21,.21);
    hero.look=faceTowards(hero.look,hero.facing+lead,step,40,15);
    hero.look=hero.facing+clamp(angleDelta(hero.look,hero.facing),-.22,.22);
    animateStep(hero,moved,step,34,49);
    hasWalked=true;
    if(typeof petTime==="undefined"||(!petTime&&!sleeping&&!cat.busy))followTraveler(step,c,s);
  }
}
