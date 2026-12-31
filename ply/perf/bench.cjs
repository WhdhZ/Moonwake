// Instrument a temporary copy. Measure completed canvas uploads alongside
// display ticks, not the input rate. Source HTML files are left intact.
const {chromium}=require('playwright-core'),fs=require('node:fs'),{resolve}=require('node:path'),{tmpdir}=require('node:os'),{pathToFileURL}=require('node:url');
const locations={
 port:[-19,105,1200,0],market:[-400,55,1200,0],tower:[506,37,930,0],
 station:[0,0,1200,0,'station'],workshop:[0,0,1200,0,'tower'],
 rain:[-400,55,2730,4,null,1.1,true],ferry:[-37,185,1190,0,null,1.1,true],
 fog:[-19,105,1650,2],wide:[-19,105,930,0,null,.72],close:[48,60,1200,0,null,1.98],
 walk:[-19,105,1200,0],idle:[-400,55,1200,0]
};
function install(profile){
  let frames=[],ticks=[],calls={},running=false,heldKey;
  const present=ctx.putImageData.bind(ctx);
  ctx.putImageData=(...a)=>{present(...a);if(running)frames.push(performance.now())};
  function mark(){if(running)ticks.push(performance.now());requestAnimationFrame(mark)}
  requestAnimationFrame(mark);
  if(profile){
    function wrap(name,fn){return (...args)=>{
      if(!running)return fn(...args);
      const then=performance.now(),v=fn(...args),r=calls[name]??={n:0,time:0};
      r.n++;r.time+=performance.now()-then;return v;
    }}
    draw=wrap('draw',draw);drawRoom=wrap('drawRoom',drawRoom);camera=wrap('camera',camera);
    roomCamera=wrap('roomCamera',roomCamera);drawPeople=wrap('npc',drawPeople);keepers=wrap('pair',keepers);
    tiedBoat=wrap('trawler',tiedBoat);drawLaunch=wrap('launch',drawLaunch);sea=wrap('water',sea);
    finishFrame=wrap('post',finishFrame);sky=wrap('sky',sky);atmosphere=wrap('skyFx',atmosphere);
    renderWorld=wrap('terrain',renderWorld);footprints=wrap('footprints',footprints);
    props=wrap('props',props);rainAtHarbor=wrap('rain',rainAtHarbor);tickGame=wrap('game',tickGame);
    flares=wrap('flares',flares);accents=wrap('hud',accents);
  }
  window.testPlace=([x,z,m,w,inside,k=1.1,unlocked=false])=>{
    if(room)exitRoom(true);
    window.visit(x,z);voyage.lighthouse=unlocked;
    yaw=homeYaw;tilt=homePitch;zoom=k;panX=panY=0;followPair=k>1.9;
    window.setTide(m,w);if(inside)enterRoom(inside);
  };
  const wait=n=>new Promise(r=>setTimeout(r,n));
  const key=(key,type)=>document.body.dispatchEvent(new KeyboardEvent(type,{key,code:key,bubbles:true}));
  window.sample=async (scene,ms,warm)=>{
    const press=scene==='idle'?null:scene==='walk'?'d':'ArrowRight';
    if(press)key(press,'keydown');
    await wait(warm);
    frames=[];ticks=[];calls={};running=true;
    const start=performance.now();await wait(ms);const dt=performance.now()-start;
    running=false;if(press)key(press,'keyup');
    const gaps=frames.slice(1).map((x,i)=>x-frames[i]).sort((a,b)=>a-b);
    const r=n=>Math.round(n*10)/10;
    return {scene,frames:frames.length,fps:r(1000*frames.length/dt),raf:r(ticks.length*1000/dt),
      p95:r(gaps[Math.floor(gaps.length*.95)]),max:r(gaps.at(-1)),slow:gaps.filter(x=>x>100/3).length,
      profile:Object.fromEntries(Object.entries(calls).map(([n,o])=>[n,+(o.time/frames.length).toFixed(2)])),
      rain:clock.rain,workers:projectionPool.stats().ready};
  };
}
(async()=>{
 const opts=process.argv.slice(2),baseline=opts.includes('--old'),profile=opts.includes('--profile');
 const path=baseline?'gallery/Isles-pre-perf.html':'Moonwake-Isles.html';
 const f=resolve(tmpdir(),'mw-fps-'+process.pid+'.html');
 const html=fs.readFileSync(path,'utf8').replace('resize();draw(0);',()=> 'resize();draw(0);('+install.toString()+')('+profile+');');
 fs.writeFileSync(f,html);
 const b=await chromium.launch({channel:'chrome'});
 try{
  const p=await b.newPage({viewport:{width:1440,height:810}}),errors=[];
  p.on('console',m=>{if(m.type()==='warning')console.log(m.text())});p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
  const begin=Date.now();await p.goto(pathToFileURL(f).href+'#check');
  await p.waitForFunction(()=>{const t=window.inspectGame?.().threads;return t&&(t.active??(t.ready>0))},null,{timeout:6000});
  const info=await p.evaluate(()=>({hardware:navigator.hardwareConcurrency,mem:navigator.deviceMemory,threads:inspectGame().threads.ready}));
  console.log(path,info,Date.now()-begin);
  const ms=Number(process.env.SAMPLE||5080),rows=[];
  let scenes=opts.filter(k=>locations[k]);if(!scenes.length)scenes=Object.keys(locations);
  for(const scene of scenes){
    await p.evaluate(place=>testPlace(place),locations[scene]);
    await p.waitForTimeout(220);
    const result=await p.evaluate(([s,m])=>sample(s,m,550),[scene,ms]);
    console.log(JSON.stringify(result));rows.push(result);
    if(errors.length||!result.frames)throw Error(errors.join(';'));
  }
  if(process.env.OUT)fs.writeFileSync(resolve('ply/perf',process.env.OUT+'.json'),JSON.stringify({path,ms,chrome:b.version(),info,rows},null,2)+'\n');
 }finally{await b.close();fs.unlinkSync(f)}
})().catch(e=>{console.error(e);process.exitCode=1});
