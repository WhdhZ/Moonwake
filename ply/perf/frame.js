// A frame belongs to one worker all the way from depth testing to the
// water shader. Only a packed RGBA surface ever travels back to the UI.
let hero,cat,clock,skyVersion,petTime,fishGame,festival,hasWalked,visibleTerrain;
const room=null,sleeping=0,bag={scarf:0},voyage={};
const scenery=()=>visibleTerrain,terrain=[];
let lastKey='';
function resetSurface(w,h){
  W=w;H=h;N=w*h;
  pixels=viewBuffer(Uint32Array,N,4*MiB);mirror=viewBuffer(Uint32Array,N,6.25*MiB);
  depth=viewBuffer(Float32Array,N,8.5*MiB);mirrorDepth=viewBuffer(Float32Array,N,10.75*MiB);
  fixedColor=new Uint32Array(N);fixedDepth=new Float32Array(N);
  fixedMirror=new Uint32Array(N);fixedMirrorDepth=new Float32Array(N);
  lens();lastKey='';
}
function renderFrame(v){
  if(W!==v.W||H!==v.H)resetSurface(v.W,v.H);
  ({hero,cat,clock,skyVersion,hasWalked,sailing,petTime,fishGame,festival,
    yaw,tilt,scale,ca,sa,ct,st,ox,oy,seaLine,plyOn}=v);
  if(v.tales)tales=v.tales;
  Object.assign(voyage,v.voyage);bag.scarf=v.scarf;
  for(let i=0;i<folk.length;i++)Object.assign(folk[i],v.folk[i]);
  boat=plyOn?newBoat:oldBoat;launch=plyOn?newLaunch:oldLaunch;
  const start=plyOn?0:terrain.length/2;
  const key=[plyOn,yaw,tilt,scale,ox,oy,v.lighting,seaLine].join('/');
  if(key!==lastKey){
    const live=clock;clock=v.skyClock;sky();clock=live;
    visibleTerrain=withShores(terrain.slice(start,start+terrain.length/2-(clock.open?0:1)),hero.x,hero.z);
    depth.fill(-1e5);mirrorDepth.fill(-1e5);
    renderWorld(visibleTerrain);
    // The animated sky overwrites the first rows. Keep their opaque
    // fragments even on a turn, when the full background won't be reused.
    if(v.turn)fixedColor.set(pixels.subarray(0,W*seaLine));
    else{
      fixedColor.set(pixels);fixedDepth.set(depth);
      fixedMirror.set(mirror);fixedMirrorDepth.set(mirrorDepth);
    }
    lastKey=v.turn?'':key;
  }else{
    if(panorama.version!==skyVersion){
      const live=clock;clock=v.skyClock;sky();clock=live;
    }
    pixels.set(fixedColor);depth.set(fixedDepth);
    mirror.set(fixedMirror);mirrorDepth.set(fixedMirrorDepth);
  }
  draw(v.t);
}
HarbourPly.prepare(folk);
onmessage=({data:m})=>{
  if(m.shore){
    const s=m.shore;
    // 17..37 MiB is reserved for the foreground walking cache, unused here.
    const begin=(s.id===1?17:26.5)*MiB,end=(s.id===1?26.5:37)*MiB;
    if(engine&&begin+s.data.byteLength+s.face.length<=end){
      const data=viewBuffer(Int32Array,s.data.length,begin);
      const face=viewBuffer(Uint8Array,s.face.length,begin+s.data.byteLength);
      data.set(s.data);face.set(s.face);s.data=data;s.face=face;
    }
    southModels.set(s.id,s);lastKey='';return;
  }
  if(m.retain!==undefined){
    for(const id of southModels.keys())if(!(m.retain>>id&1))southModels.delete(id);
    lastKey='';return;
  }
  if(m.model){
    const {data,face,chunks,flares}=m.model;
    const body=terrainData(Int32Array,data.length),mask=terrainData(Uint8Array,face.length);
    body.set(data);mask.set(face);
    terrain.push({data:body,face:mask,chunks,flares});
    if(m.done)postMessage('ready');
    return;
  }
  renderFrame(m.view);
  const out=m.pool?.byteLength===N*4?m.pool:new ArrayBuffer(N*4);
  new Uint32Array(out).set(pixels);
  postMessage(out,[out]);
};
