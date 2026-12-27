// Compare both worker bands to direct rendering at the same time/angle.
// Interleave the three islands, sunset, clear sun, haze and rain.
const {chromium}=require('playwright-core'),fs=require('node:fs'),os=require('node:os');
const {resolve}=require('node:path'),{pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const suite=()=>{
  window.stitch=async()=>{
    let done;
    projectionPool.start(v=>done(v),()=>{throw Error('worker failed')});
    const pause=ms=>new Promise(r=>setTimeout(r,ms));
    for(let i=0;i<120&&projectionPool.stats().ready<2;i++)await pause(20);
    let mismatch=[],maxDiff=0;
    for(let n=0;n<30;n++){
      const a=n*.33,t=n*.225;
      window.setTide([1200,750,1065,360,30][n%5],n%5);
      window.stage([-19,-401,514][n%3],[105,68,36][n%3],a,[.72,1.1,1.52,2.57][n%4],t,{tilt:[.21,.42,.61,1][n%4]});
      const ref=pixels.slice();
      const next=new Promise(r=>done=r);
      if(!projectionPool.submit())throw Error('not ready');
      const view=await next;
      useProjection(view,t);
      let changed=0;
      for(let j=0;j<N;j++)if(ref[j]!==pixels[j])changed++;
      if(changed){mismatch.push([n,changed]);maxDiff=Math.max(changed,maxDiff)}
    }
    return {mismatch,maxDiff,stats:projectionPool.stats()};
  };
};
(async()=>{
  const b=await chromium.launch({channel:'chrome',headless:true});
  const f=resolve(os.tmpdir(),'mw-bands-'+process.pid+'.html');
  try{
    const p=await b.newPage({viewport:{width:1440,height:810}});
    const errors=[];p.on('pageerror',e=>errors.push(e.message));
    const html=fs.readFileSync(resolve(__dirname,'../index.html'),'utf8').replace('resize();draw(0);',()=> 'resize();draw(0);('+suite.toString()+')();');
    fs.writeFileSync(f,html);await p.goto(pathToFileURL(f).href+'#render');
    const result=await p.evaluate(()=>window.stitch());
    console.log(result);assert.deepEqual(errors,[]);assert.equal(result.maxDiff,0);
  }finally{await b.close();if(fs.existsSync(f))fs.unlinkSync(f)}
})().catch(e=>{console.error(e);process.exitCode=1})
