const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const assert=require('node:assert/strict');
const text=readFileSync(resolve(__dirname,'../src/walk.js'),'utf8');
const simulation=Function(
  'const {sin,cos,exp,min,max,hypot,abs,ceil,PI}=Math,heading=.29-PI/8,clamp=(x,a=0,b=1)=>max(a,min(b,x)),lerp=(x,y,t)=>x+(y-x)*t;\n'+
  text+'\nreturn {hero,cat,respawn,advanceWalk,walkable,separation,angleDelta,trail};'
)();
const {hero,cat,respawn,advanceWalk,walkable,separation,angleDelta,trail}=simulation;
let total=0,peak=0,route=0,turn=0;
function tick(dx,dz,angle=0,dt=1/60){
  const old=hero.facing;
  advanceWalk(dt,dx,dz,angle);
  const gap=separation(hero,cat);
  peak=Math.max(peak,gap);route=Math.max(route,trail.length);
  turn=Math.max(turn,Math.abs(angleDelta(hero.facing,old)));
  assert(Math.abs(angleDelta(hero.facing,old))<=12.8*dt+.0001,'instantaneous turn');
  assert(walkable(hero.x,hero.z,5),'player walked through an obstacle');
  assert(walkable(cat.x,cat.z,3.2),'cat walked through an obstacle');
  assert(Number.isFinite(gap+hero.motion+cat.motion));
  assert(Math.abs(angleDelta(hero.look,hero.facing))<=.221,'head moved too far');
  total++;
}
// All eight screen directions work after rotating the camera.
for(let j=0;j<8;j++){
  respawn();
  const k=j*Math.PI/4,dx=Math.round(Math.sin(k)),dz=Math.round(Math.cos(k));
  const view=.83;
  Object.assign(hero,{x:-16,z:88});
  Object.assign(cat,{x:-41,z:92});
  for(let i=0;i<22;i++)tick(dx,dz,view);
  const ex=hero.x+16,ez=hero.z-88;
  assert(Math.abs(angleDelta(Math.atan2(ex,ez),k+view))<.01,'wrong movement vector');
  assert(Math.abs(angleDelta(hero.facing,k+view))<.06,'wrong sprite direction');
  assert(hero.motion>.8,'no walk cycle');
}
// A tapped direction still comes to rest facing the intended way.
respawn();tick(0,-1);
for(let i=0;i<55;i++)tick(0,0);
assert(Math.abs(angleDelta(hero.facing,Math.PI))<.005);
assert.equal(hero.motion,0);
// The traveller must come to a standstill at the rail, even when a key
// is held. The cat should be visible beside them on the open deck.
respawn();
for(let i=0;i<175;i++)tick(0,1);
assert(hero.z>193&&hero.z<=194);
assert.equal(hero.motion,0);
assert.equal(cat.motion,0);
assert(Math.abs(cat.x-hero.x)>12,'cat hidden behind the player');
for(let i=0;i<65;i++)tick(0,-1);
assert(hero.z<150&&cat.z>hero.z,'cat did not let the player pass');
respawn();
function to(x,z){
  let last=Infinity;
  for(let i=0;i<700;i++){
    let dx=x-hero.x,dz=z-hero.z,d=Math.hypot(dx,dz);
    if(d<.75)return;
    if(i>10&&Math.abs(last-d)<.00001)break;
    tick(dx/d,dz/d);
    last=d;
  }
  throw Error('blocked at '+[hero.x,hero.z]+' heading for '+[x,z]);
}
for(const [x,z] of [[-22,145],[-13,84],[-13,35],[55,34],[55,11],[55,37],[140,37],[140,-126],[-28,-126],[-28,-39],[-13,-35],[-13,41],[-22,143],[-14,181],[-16,46],[-124,44],[-346,38],[-454,40],[-507,91],[-451,138],[-448,229],[-442,108],[-454,2],[-422,38],[-168,33],[-21,37],[115,72],[256,77],[362,79],[388,84],[485,86],[517,189],[527,127],[591,73],[530,49],[529,5]]){
  to(x,z);
  assert(separation(hero,cat)<47,'cat lost on route at '+[x,z]);
}
for(let i=0;i<100;i++)tick(0,0);
assert.equal(hero.motion,0);assert.equal(cat.motion,0);
console.log('continuous circuit passed',{peak,route,total});
// Reversals and diagonals at a range of frame rates.
let seed=2202;
const rng=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
for(let i=0;i<800;i++){
  const key=Math.floor(rng()*8)*Math.PI/4;
  const angle=rng()*Math.PI*2,dt=1/(15+Math.floor(60*rng()));
  const frames=Math.ceil(rng()*1.9/dt);
  for(let j=0;j<frames;j++)tick(Math.round(Math.sin(key)),Math.round(Math.cos(key)),angle,dt);
  if(separation(hero,cat)>75)throw Error('lost cat '+JSON.stringify({i,hero,cat,trail}));
}
console.log('walk checks passed',{total,peak,route,turn});
