// Queue just the most recent mouse position. During a drag the next
// band can be rasterised while the main thread animates the current one.
const projectionPool=(()=>{
  const workers=[],buffers=[],code=/* WORKER */"";
  let ready=0,active=null,next=null,failed=false,lastCompleted=0;
  let callback=null,recover=null;
  function discard(){
    next=null;
    if(active)active.obsolete=true;
  }
  function stop(){
    if(failed)return;
    failed=true;
    for(const w of workers)w.terminate();
    ready=0;active=next=null;
    if(recover)recover();
  }
  function dispatch(view){
    active={view,left:workers.length,obsolete:false};
    const split=workers.length>1?round(view.H*.65/16)*16:view.H;
    for(let i=0;i<workers.length;i++){
      const pool=buffers[i],from=i?split:0,to=i?view.H:split;
      buffers[i]=null;
      workers[i].postMessage({view,from,to,pool},pool?[pool]:[]);
    }
  }
  function collect(data,i){
    if(data==='ready'){ready++;return}
    if(!active)return;
    buffers[i]=data;
    if(--active.left)return;
    const {view,obsolete}=active;
    active=null;
    const visible=!obsolete&&W===view.W&&H===view.H&&!room&&view.lighting===lightVersion;
    if(visible){
      let offset=0;
      for(const pool of buffers){
        const n=pool.byteLength/16;
        fixedColor.set(new Uint32Array(pool,0,n),offset);
        fixedDepth.set(new Float32Array(pool,n*4,n),offset);
        fixedMirror.set(new Uint32Array(pool,n*8,n),offset);
        fixedMirrorDepth.set(new Float32Array(pool,n*12,n),offset);
        offset+=n;
      }
    }
    if(next){const job=next;next=null;dispatch(job)}
    if(visible){lastCompleted++;callback(view)}
  }
  function start(onView,onFailure){
    if(!engine||!window.Worker||navigator.hardwareConcurrency<3)return;
    callback=onView;recover=onFailure;
    try{
      const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
      const count=navigator.hardwareConcurrency>=6&&(!navigator.deviceMemory||navigator.deviceMemory>=4)?2:1;
      for(let i=0;i<count;i++){
        const worker=new Worker(url);workers.push(worker);
        worker.onmessage=e=>collect(e.data,i);
        worker.onerror=e=>{e.preventDefault();stop()};
        worker.onmessageerror=stop;
      }
      URL.revokeObjectURL(url);
      // Transfer a model per task, once. Slicing prevents detached views
      // and avoids sending the main WebAssembly arena to every worker.
      let idx=0;
      function send(){
        if(failed)return;
        try{
          const chunk=nightTerrain[idx++];
          for(const w of workers){
            const data=chunk.data.slice(),face=chunk.face.slice();
            w.postMessage({model:{data,face,chunks:chunk.chunks},done:idx===nightTerrain.length},[data.buffer,face.buffer]);
          }
          if(idx<nightTerrain.length)setTimeout(send,18);
        }catch{stop()}
      }
      setTimeout(send,40);
    }catch{stop()}
  }
  function submit(){
    if(!ready||ready!==workers.length||failed)return false;
    const view={W,H,yaw,tilt,zoom,ca,sa,ct,st,ox,oy,scale,seaLine,lighting:lightVersion,
      clock:{open:clock.open,shadow:clock.shadow,exposure:clock.exposure}};
    if(active)next=view;else dispatch(view);
    return true;
  }
  return {start,submit,discard,busy:()=>!!(next||active&&!active.obsolete),stats:()=>({ready,failed,lastCompleted})};
})();
function useProjection(view,t){
  const saved=[yaw,tilt,zoom,ca,sa,ct,st,ox,oy,scale,seaLine];
  ({yaw,tilt,zoom,ca,sa,ct,st,ox,oy,scale,seaLine}=view);
  sky();draw(t);
  [yaw,tilt,zoom,ca,sa,ct,st,ox,oy,scale,seaLine]=saved;
}
