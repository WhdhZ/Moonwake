import {readFileSync} from 'node:fs';
const local=f=>readFileSync(new URL(f,import.meta.url),'utf8').replaceAll('\r','');
function cut(s,from,to){
  const a=s.indexOf(from),b=to?s.indexOf(to,a+from.length):s.length;
  if(a<0||b<0)throw Error(from+'..'+to);
  return s.slice(a,b);
}
// Share the actual scene painters. The worker has no DOM, controls, storage,
// audio, gameplay simulation or random world generation.
export function frameWorker(read,wasm){
  const src=n=>read(n+'.js'),g=src('game');
  const paint=cut(src('scene'),'function draw(t){','resize();draw(0);')
    .replace('if(room){drawRoom(t);return}','')
    .replace('pixels.set(fixedColor);depth.set(fixedDepth);mirror.set(fixedMirror);mirrorDepth.set(fixedMirrorDepth);','')
    .replace('ctx.putImageData(frame,0,0);','')
    .replace('lastFrameTime=t;','');
  return ["'use strict';",
    src('stack').replace(/const canvas=document[^\n]+/,''),
    src('fast').replace('/* WASM */',()=>wasm),src('solar'),src('raster'),src('bay'),
    src('harbor'),cut(src('islands'),'function roundwork','function beacon'),
    src('boat'),src('keepers'),src('weather'),src('climate'),src('people'),src('ferry'),
    cut(src('rooms'),'const entrances=','const mat='),
    cut(g,'const bits=','const checklist='),cut(g,'const shells=','const position='),
    cut(g,'const makeLamps='),paint,local('frame.js')].join('\n');
}
export function performanceHooks(file,s){
  function patch(a,b){
    if(!s.includes(a))throw Error('missing '+file+' '+a);
    s=s.replace(a,()=>b);
  }
  if(file==='parallel.js')return local('pool.js');
  if(file==='stack.js'){
    patch('  for(let j=0,g=0;j<data.length;j+=7,g++){',`  if(model.vessel&&unit===1&&stretch===1&&bias===0&&target.buffer===engine.memory.buffer){
    engine.vessel(target.byteOffset,buf.byteOffset,data.byteOffset,faces.byteOffset,faces.length,
      mask,W,H,u0,v0,d0,ph,C,S,scale,ct,st,+reflect);
    return;
  }
  for(let j=0,g=0;j<data.length;j+=7,g++){`);
    patch('  for(let j=max(0,ceil(y-r));j<=min(H-1,y+r);j++){',`  if(engine&&pixels.buffer===engine.memory.buffer&&intensity>=0){
    engine.glow(pixels.byteOffset,W,H,x,y,r,R,G,B);
    return;
  }
  for(let j=max(0,ceil(y-r));j<=min(H-1,y+r);j++){`);
  }
  if(file==='ferry.js'){
    patch('const ports=',`// Bind once before either room is allocated. Indoor cache swaps
// rewind only the tail of the arena, leaving moving vessels untouched.
if(engine)for(const model of [newBoat,newLaunch,oldBoat,oldLaunch]){
  const body=terrainData(Int32Array,model.data.length),face=terrainData(Uint8Array,model.face.length);
  if(body.buffer!==engine.memory.buffer||face.buffer!==body.buffer)continue;
  body.set(model.data);face.set(model.face);
  model.data=body;model.face=face;model.vessel=true;
}
const ports=`);
  }
  if(file==='weather.js'){
    patch('vignette=new Uint16Array(W*H);','vignette=viewBuffer(Uint16Array,W*H,14.5*MiB);');
    patch('if(haze<.005&&amber<.005){',`const fast=engine&&pixels.buffer===engine.memory.buffer;
  if(haze<.005&&amber<.005){
    if(fast){engine.grade(pixels.byteOffset,vignette.byteOffset,N,256,0xff000000);return}`);
    patch('    for(let i=j*W,end=i+W;i<end;i++){',`    if(fast){
      engine.grade(pixels.byteOffset+j*W*4,vignette.byteOffset+j*W*2,W,light,add);continue;
    }
    for(let i=j*W,end=i+W;i<end;i++){`);
  }
  if(file==='raster.js'){
    patch('const data=model.data,faces=model.face,blocks=model.chunks;',`const data=model.data,faces=model.face;
  const blocks=model.visible??=[];`);
    // Same conservative chunk extents as the pixel pass. Retain blocks
    // visible only below the waterline, in the same near-to-far ordering.
    patch('    for(const b of blocks)b.near=(sa*b.x+ca*b.z)*ct+b.h*st;',`    let count=0;
    for(let j=0;j<model.chunks.length;j++){
      const m=model.chunks[j],u=ox+a*m.x-b*m.z;
      if(u+bw<0||u-bw>=W0)continue;
      const d=sa*m.x+ca*m.z,y=oy+d*p,h=m.h*q;
      if((y-h+bh<0||y-h-bh>=H0)&&(y+h+bh<0||y+h-bh>=H0))continue;
      m.near=d*ct+m.h*st;blocks[count++]=m;
    }
    blocks.length=count;`);
  }
  if(file==='rooms.js'){
    patch('function roomCamera(){','let roomBackdrop,roomWidth;\nfunction roomCamera(){');
    patch('depth.fill(-1e5);mirrorDepth.fill(-1e5);',
      'depth.fill(-1e5);mirrorDepth.fill(-1e5);\n  if(roomBackdrop?.length===N&&roomWidth===W)pixels.set(roomBackdrop);else{');
    patch('renderWorld(cutaway,false);','  roomBackdrop=pixels.slice();roomWidth=W;\n  }\n  renderWorld(cutaway,false);');
  }
  if(file==='scene.js'){
    patch('function draw(t){','function draw(t){\n  lastFrameTime=t;');
    patch('if(parallel&&projectionPool.submit())return true;', 'if(parallel)return true;');
    patch('if(same&&lastX===ox&&lastY===oy&&lastPan===panY){sky();return}',
      'if(same&&lastX===ox&&lastY===oy&&lastPan===panY){if(!parallel)sky();return}');
    patch('if(chartOpen||ledger||timetable){last=now;return}', 'if(chartOpen||ledger||timetable){if(backgroundFrames){projectionPool.discard();backgroundFrames=false}last=now;return}');
    patch('function loop(now){','let backgroundFrames=false;\n  function loop(now){');
    patch('if(elapsed<1000/32&&!dirty&&!keys.size&&!taps.size&&!orbiting)return;', 'if(elapsed<=0)return;');
    patch('if(camera(!paused&&!room&&performance.now()<rotateUntil))return;', 'camera(false);');
    patch('if(dirty){\n      dirty=false;',`if(!paused&&!room&&projectionPool.available()){
      if(dirty||!backgroundFrames){camera(true);dirty=false}
      backgroundFrames=true;
      projectionPool.present(now);
      projectionPool.submit(time,performance.now()<rotateUntil);
      return;
    }
    if(backgroundFrames){
      projectionPool.discard();backgroundFrames=false;lastView=undefined;dirty=true;
    }
    if(dirty){
      dirty=false;`);
    patch('setTimeout(()=>projectionPool.start(view=>useProjection(view,time),()=>{lastView=undefined;dirty=true}),300);',
      'setTimeout(()=>projectionPool.start(useProjection,()=>{lastView=undefined;dirty=true}),30);');
    patch('if(!parallel&&projectionPool.busy()){projectionPool.discard();lastView=undefined}',
      'if(!parallel&&projectionPool.available()){projectionPool.discard();lastView=undefined}');
  }
  return s.replace(/^ +$/gm,'');
}
