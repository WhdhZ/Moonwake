// Every element of the RGBA output is compared against the pre-optimization
// edition. Frames include night lights, reflections, rain, NPC movement,
// both V modes, tilted/zoomed views, a sailing ferry and both chambers.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const {resolve}=require('node:path'),{pathToFileURL}=require('node:url'),fs=require('node:fs'),os=require('node:os');
function install(threaded){
  const canvasData=()=>new Uint32Array(ctx.getImageData(0,0,W,H).data.buffer);
  let pending;
  if(threaded)projectionPool.start(v=>pending(v),()=>{throw Error('renderer failed')});
  window.compare=async function(i){
    const n=i%30;
    if((i===30||i===60)&&!room){plyOn=!plyOn;selectIslands();lastView=undefined}
    if(i<60){
      const x=[-19,-400,505,-33,-454,98][i%6],z=[105,65,47,185,222,71][i%6];
      setTide([1200,760,1065,360,30][n%5],n%5);
      const f=i%3===2;
      sailing=n===9?{x:-65,z:249,start:ports[1],end:ports[0]}:null;
      fishGame=n===4?{t:.34}:null;
      stage(x,z,i*.379,[.72,1.1,1.53,2.4,3.6][n%5],i*.19,{
        tilt:[.177,.42,.61,1,.27,1.12,.35][i%7],voyage:{lighthouse:i%3!==2,lamps:n%8},
        show:n===3?6:0,hero:{motion:.84,phase:.37,facing:.43,wave:.32},cat:{motion:.72,phase:.63}
      });
      for(const a of folk){a.phase=.24;a.walk=f}
      camera();draw(i*.19);
      if(threaded){
        const next=new Promise(r=>pending=r);
        if(!projectionPool.submit(i*.19,i%2===0))throw Error('pool unavailable');
        const view=await next;
        useProjection(view);
      }
    }else{
      if(i===60||i===68){
        if(room)exitRoom(true);enterRoom(i===60?'station':'tower');
      }
      yaw=i*.68;scopeAngle=.44*i;camera();draw(i*.13);
    }

  };
  window.captureBytes=canvasData;
  window.ready=()=>!threaded||projectionPool.available();
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome'}),errors=[];
 const tmp=resolve(os.tmpdir(),'mw-verify-'+process.pid+'.html');
 const modes=process.argv.slice(2);
 if(!modes.length)modes.push('workers');
 const p=await browser.newPage({viewport:{width:1440,height:810}});
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)});
 p.on('console',m=>{if(m.type()==='error')console.log(m.text())});
 try{
  for(const mode of ['before',...modes]){
    const threaded=mode==='workers',source=mode==='before'?'gallery/Isles-pre-perf.html':'Moonwake-Isles.html';
    let html=fs.readFileSync(source,'utf8').replace('resize();draw(0);',()=> 'resize();draw(0);('+install.toString()+')('+threaded+');');
    if(mode==='js')html=html.replace('const engine=(()=>','const engine=false&&(()=>');
    if(mode==='before'){
      fs.writeFileSync(tmp,html);
      await p.goto(pathToFileURL(tmp).href+'#render');
      await p.evaluate(()=>window.reference=[]);
    }else{
      const code=html.slice(html.lastIndexOf('<script>')+8,html.lastIndexOf('</script>'));
      await p.addScriptTag({content:code});
    }
    await p.waitForFunction(()=>ready(),null,{timeout:15000});
    const diffs=await p.evaluate(async mode=>{
      const result=[];
      for(let i=0;i<76;i++){
        await compare(i);
        const data=captureBytes();
        if(mode==='before'){reference.push(data);continue}
        let different=0;
        const a=reference[i];
        for(let k=0;k<data.length;k++)if(data[k]!==a[k])different++;
        if(different)result.push([i,different]);
      }
      return result;
    },mode);
    console.log(mode,76,'mismatches',diffs);
    if(diffs.length)errors.push(mode+' mismatch');
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close();fs.unlinkSync(tmp)}
})().catch(e=>{console.error(e);process.exitCode=1});
