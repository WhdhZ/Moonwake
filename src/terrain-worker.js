// A worker renders one band of an outdoor view. Overlap the water by two
// tiles on both sides of the join, then return only the central scanlines.
let W,H,N,ox,oy,yaw,tilt,scale,sa,ca,st,ct,pixels,depth,mirror,mirrorDepth,clock;
const terrain=[];
self.onmessage=({data:m})=>{
  if(m.model){
    const part=m.model;
    const body=terrainData(Int32Array,part.data.length),face=terrainData(Uint8Array,part.face.length);
    body.set(part.data);face.set(part.face);
    terrain.push({data:body,face,chunks:part.chunks});
    if(m.done)self.postMessage('ready');
    return;
  }
  const {view,from,to}=m;
  ({W,ox,oy,yaw,tilt,scale,sa,ca,st,ct,clock}=view);
  const start=max(0,from-32);
  H=min(view.H,to+32)-start;N=W*H;oy-=start;
  pixels=viewBuffer(Uint32Array,N,4*MiB);
  depth=viewBuffer(Float32Array,N,8.5*MiB).fill(-1e5);
  mirror=viewBuffer(Uint32Array,N,6.25*MiB);
  mirrorDepth=viewBuffer(Float32Array,N,10.75*MiB).fill(-1e5);
  renderWorld(clock.open?terrain:terrain.slice(0,-1));
  const count=W*(to-from),offset=W*(from-start),bytes=count*16;
  const result=m.pool?.byteLength===bytes?m.pool:new ArrayBuffer(bytes);
  new Uint32Array(result,0,count).set(pixels.subarray(offset,offset+count));
  new Float32Array(result,4*count,count).set(depth.subarray(offset,offset+count));
  new Uint32Array(result,8*count,count).set(mirror.subarray(offset,offset+count));
  new Float32Array(result,12*count,count).set(mirrorDepth.subarray(offset,offset+count));
  self.postMessage(result,[result]);
};
