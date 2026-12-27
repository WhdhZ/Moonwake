// Real-time, identical-size 360 degree turns, including callbacks,
// compositor uploads and the gaps between completed frames.
const {chromium}=require('playwright-core');
const {resolve}=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const p=await browser.newPage({viewport:{width:1440,height:810}});
    await p.addInitScript(()=>{
      const prev=CanvasRenderingContext2D.prototype.putImageData;
      window.samples=[];
      CanvasRenderingContext2D.prototype.putImageData=function(...args){
        prev.apply(this,args);
        if(this.canvas.width===720)window.samples.push(performance.now());
      };
    });
    p.on('pageerror',e=>console.error(e.message));
    for(const file of process.argv.slice(2)){
      await p.goto(pathToFileURL(resolve(file)).href+'#check');
      await p.evaluate(()=>window.visit(-19,105));await p.waitForTimeout(1250);
      const report=await p.evaluate(async()=>{
        const stats=window.inspectGame().threads;
        const key=type=>document.body.dispatchEvent(new KeyboardEvent(type,{code:'ArrowRight',key:'ArrowRight',bubbles:true}));
        key('keydown');
        await new Promise(r=>setTimeout(r,480));
        window.samples=[];
        const start=performance.now();
        await new Promise(r=>setTimeout(r,2*Math.PI/1.24*1000));
        key('keyup');
        const elapsed=performance.now()-start;
        const a=window.samples.slice(1).map((t,i)=>t-window.samples[i]).sort((a,b)=>a-b);
        const fix=n=>Math.round(n*10)/10;
        return {stats,projected:window.inspectGame().threads?.lastCompleted-stats?.lastCompleted,elapsed:fix(elapsed),frames:window.samples.length,fps:fix(window.samples.length/(elapsed/1000)),
          avg:fix(a.reduce((x,y)=>x+y)/a.length),p95:fix(a[Math.floor(a.length*.95)]),max:fix(a.at(-1))};
      });
      console.log(file,report);
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
