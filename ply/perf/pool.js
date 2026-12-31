// Independent frames can overlap without sharing any writable scene state.
// Keep one waiting input and bound the pipeline by the number of workers.
// Generation and sequence numbers prevent stale input or a reversed turn.
let lastFrameTime=0;
const projectionPool=(()=>{
  const code=/* WORKER */"",workers=[],free=[];
  let ready=0,epoch=1,seq=0,presented=0,lastCompleted=0,failed=false,pending=null;
  let lastPresentation=-Infinity,callback,recover,skyClock,skyID=-1,skySize=-1;
  const completed=[],spares=[];
  // Some mobile CPUs share their fast cores. Compare completed canvas
  // frames during sustained motion, and back off if a third job competes.
  let limit=0,windowStart=0,windowFrames=0,previous=0,trial=0,retry=0;
  function tune(now,turn){
    if(!touchMode||workers.length!==3)return;
    if(!turn||now-previous>250){
      windowStart=now;windowFrames=lastCompleted;
      if(trial){trial=0;limit=2}
    }
    previous=now;
    if(!turn||now-windowStart<1500)return;
    const fps=(lastCompleted-windowFrames)*1000/(now-windowStart);
    windowStart=now;windowFrames=lastCompleted;
    if(trial){
      if(fps<trial*1.05)limit=2;
      retry=now+10000;trial=0;
    }else if(limit===2&&fps>0&&fps<58&&now>=retry){
      trial=fps;limit=3;
    }else if(limit===3&&fps<55&&now>=retry){
      limit=2;retry=now+1500;
    }
  }
  function pump(){
    if(pending&&free.length&&workers.length-free.length<limit){
      const view=pending;pending=null;dispatch(free.pop(),view);
    }
  }
  function recycle(buf){if(spares.length<workers.length+2)spares.push(buf)}
  function discard(){
    pending=null;epoch++;skyID=-1;
    while(completed.length)recycle(completed.pop().buffer);
  }
  // Present only once per display refresh. Keep a small reorder window so
  // two workers finishing close together don't cause a double upload/jump.
  function present(now){
    // On fast displays, avoid spending our only ready frame immediately
    // after the previous one. A one-refresh cushion absorbs uneven costs
    // without holding late input, or waiting on 60 Hz displays.
    if(completed.length===1&&now-lastPresentation<8.1&&
       now-completed[0].requested<38&&workers.some(s=>s.job?.epoch===epoch))return;
    while(completed.length){
      const v=completed.shift();
      const valid=v.epoch===epoch&&v.id>presented&&v.lighting===lightVersion&&
        W===v.W&&H===v.H&&!room&&v.plyOn===plyOn;
      if(valid){lastPresentation=now;presented=v.id;lastCompleted++;callback(v)}
      recycle(v.buffer);
      if(valid)return;
    }
  }
  function stop(reason){
    if(failed)return;
    console.warn('Using foreground renderer',reason);
    failed=true;discard();ready=0;
    for(const slot of workers)slot.worker.terminate();
    free.length=0;
    if(recover)recover();
  }
  function dispatch(slot,view){
    const pool=spares.pop();slot.job=view;
    slot.worker.postMessage({view,pool},pool?[pool]:[]);
  }
  function collect(slot,data){
    if(data==='ready'){ready++;free.push(slot);return}
    const view=slot.job;slot.job=null;
    const valid=view.epoch===epoch&&view.id>presented&&view.W===W&&view.H===H&&
      !room&&view.lighting===lightVersion&&view.plyOn===plyOn;
    if(valid){
      view.buffer=data;
      if(renderMode){presented=view.id;lastCompleted++;callback(view)}
      else{
        let i=completed.length;
        while(i&&completed[i-1].id>view.id)i--;
        completed.splice(i,0,view);
        while(completed.length>2)recycle(completed.shift().buffer);
      }
    }else recycle(data);
    free.push(slot);pump();
  }
  function start(onView,onFailure){
    if(!engine||!window.Worker||navigator.hardwareConcurrency<3||workers.length)return;
    callback=onView;recover=onFailure;
    try{
      const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
      const cores=navigator.hardwareConcurrency,mem=navigator.deviceMemory||4;
      // Each worker owns a Wasm heap and a copy of both terrain sets.
      const mobileLimit=cores>=8&&mem>=8?3:2;
      const count=mem<4?1:touchMode?mobileLimit:cores>=10&&mem>=8?4:cores>=6?3:2;
      limit=touchMode?min(2,count):count;
      for(let i=0;i<count;i++){
        const worker=new Worker(url),slot={worker,job:null};
        workers.push(slot);
        worker.onmessage=e=>collect(slot,e.data);
        worker.onerror=e=>stop(e.message);
        worker.onmessageerror=()=>stop('worker transfer');
      }
      URL.revokeObjectURL(url);
      const models=[...modern,...classic];
      // Transfer one model to one worker per task. Never detach the game's
      // WebAssembly heap, which also backs the fallback and indoor views.
      let i=0;
      function send(){
        if(failed)return;
        try{
          const index=floor(i/count),m=models[index],slot=workers[i%count];
          const data=m.data.slice(),face=m.face.slice();
          slot.worker.postMessage({model:{data,face,chunks:m.chunks,flares:m.flares},done:index===models.length-1},
            [data.buffer,face.buffer]);
          if(++i<count*models.length)setTimeout(send,5);
        }catch(e){stop(e)}
      }
      setTimeout(send,1);
    }catch(e){stop(e)}
  }
  function available(){return ready>0&&ready===workers.length&&!failed}
  // Two windowed island slots, shared by the original and Ply2D editions.
  // The west and east shores are never visible at the same time.
  let sentMask=0;
  function streamShores(){
    let mask=0;
    for(const [id,model] of southModels)if(nearbyShores(hero.x,hero.z)>>id&1){
      mask|=1<<id;
      if(!(sentMask>>id&1)){
        for(const slot of workers)slot.worker.postMessage({shore:model});
      }
    }
    if(mask!==sentMask){
      discard();sentMask=mask;
      for(const slot of workers)slot.worker.postMessage({retain:mask});
    }
  }
  function submit(t=lastFrameTime,turn=true){
    if(!available())return false;
    if(hero.z>=425||sentMask)streamShores();
    const size=round(25*clamp(.87+.13*scale,.9,1.23));
    if(skyID!==skyVersion||skySize!==size){
      skyID=skyVersion;skySize=size;skyClock={...clock};
    }
    const view={id:++seq,requested:performance.now(),epoch,t,turn,W,H,plyOn,yaw,tilt,scale,ca,sa,ct,st,ox,oy,seaLine,
      skyVersion,skyClock,lighting:lightVersion,clock:{...clock},
      tales:hero.z>425?{...tales}:null,hero:{...hero},cat:{...cat},voyage:{...voyage},scarf:bag.scarf,hasWalked,
      petTime,festival,fishGame:fishGame&&{t:fishGame.t},sailing:sailing&&{...sailing},
      folk:folk.map(({x,z,walk,phase,facing,active})=>({x,z,walk,phase,facing,active}))};
    tune(view.requested,turn);
    pending=view;pump();
    return true;
  }
  return {start,submit,present,discard,available,busy:()=>!!pending||workers.some(s=>s.job?.epoch===epoch),
    stats:()=>({ready,limit,failed,lastCompleted,active:available()})};
})();
function useProjection(view){
  if(!view.buffer)return;
  if(renderMode)pixels.set(new Uint32Array(view.buffer));
  ctx.putImageData(new ImageData(new Uint8ClampedArray(view.buffer),W,H),0,0);
}
