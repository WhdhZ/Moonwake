// Compare the accelerated and JS pixel output at deterministic times.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const {resolve}=require('node:path'),{pathToFileURL}=require('node:url'),fs=require('node:fs'),os=require('node:os');
(async()=>{
  const b=await chromium.launch({channel:'chrome',headless:true});
  const f=resolve(os.tmpdir(),'mw-parity-'+process.pid+'.html');
  try{
    const p=await b.newPage({viewport:{width:1440,height:810}});
    const errors=[];p.on('pageerror',e=>errors.push(e.message));
    const html=fs.readFileSync(resolve(__dirname,'../index.html'),'utf8').replace('resize();draw(0);',`resize();draw(0);window.framesTest=()=>{
      const hashes=[],snap=()=>{
        let sum=0;
        for(let v of pixels)sum=Math.imul(sum^v,16777619);
        hashes.push(sum>>>0);
      };
      for(let i=0;i<20;i++){
        const x=[-19,-401,511][i%3],z=[103,98,53][i%3];
        window.stage(x,z,i*1.1131,[.72,1.1,1.49,2.25,3.6][i%5],i*.65,{tilt:[.177,.37,.419,.605,.88,1.12][i%6]});snap();
        hero.x+=4;camera();draw(i*.65);snap();
      }
      for(const id of ['station','tower']){
        enterRoom(id);
        for(let j=0;j<6;j++){yaw=j*.93;camera();draw(j);snap()}
        exitRoom();
      }
      return {enabled:!!engine,hashes,memory:Math.round(nextStatic/MiB)};
    };`);
    async function run(fallback){
      fs.writeFileSync(f,fallback?html.replace('const engine=(()=>','const engine=false&&(()=>'):html);
      await p.goto('about:blank');await p.goto(pathToFileURL(f).href+'#render');
      return p.evaluate(()=>window.framesTest());
    }
    const fast=await run(false),js=await run(true);
    console.log('Wasm path',fast.enabled,'Arena usage',fast.memory,'MiB');
    assert(fast.enabled&&!js.enabled);
    assert.deepEqual(errors,[]);
    console.log("Mismatches",fast.hashes.map((v,i)=>v!==js.hashes[i]?i:null).filter(v=>v!=null));
    assert.deepEqual(fast.hashes,js.hashes);
    console.log('Matching frame hashes at '+fast.hashes.length+' views.');
  }finally{await b.close();if(fs.existsSync(f))fs.unlinkSync(f)}
})().catch(e=>{console.error(e);process.exitCode=1})
