// Measure intervals between uploads of completed game frames, not rAF ticks.
const {chromium}=require('playwright-core');
const {resolve}=require('node:path'),{pathToFileURL}=require('node:url');
const {writeFileSync}=require('node:fs');
const old='Moonwake-Ply2D.html',ply='Moonwake-Isles.html';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 const trials=[],errors=[];
 try{
   for(const file of [old,ply,ply,old,old,ply]){
     const p=await browser.newPage({viewport:{width:1440,height:810}});
     p.on('pageerror',e=>errors.push(e.message));
     await p.addInitScript(()=>{
       const put=CanvasRenderingContext2D.prototype.putImageData;
       window.uploads=[];
       CanvasRenderingContext2D.prototype.putImageData=function(...args){
         put.apply(this,args);
         if(this.canvas.width===720&&this.canvas.height===405)window.uploads.push(performance.now());
       };
     });
     await p.goto(pathToFileURL(resolve(__dirname,'../..',file)).href+'#check');
     await p.waitForFunction(()=>inspectGame().threads.ready>=1||inspectGame().threads.failed,null,{timeout:6000});
     await p.waitForTimeout(650);
     const sample=await p.evaluate(async(point)=>{
       visit(...point);setTide(1200,0);
       const delay=t=>new Promise(r=>setTimeout(r,t));
       await delay(340);
       const press=type=>document.body.dispatchEvent(new KeyboardEvent(type,{code:'ArrowRight',key:'ArrowRight',bubbles:true}));
       press('keydown');await delay(450);
       const threads=inspectGame().threads;
       window.uploads=[];const t0=performance.now();await delay(2000*Math.PI/1.24);
       const elapsed=performance.now()-t0;press('keyup');
       const a=uploads.slice(1).map((v,i)=>v-uploads[i]).sort((a,b)=>a-b);
       return {workers:threads.ready,ms:elapsed,frames:uploads.length,fps:uploads.length*1000/elapsed,
         p95:a[Math.floor(a.length*.95)],worst:a.at(-1),over33:a.filter(t=>t>100/3).length};
     },process.argv.includes('--market')?[-400,55]:[-19,105]);
     console.log(file,sample);
     if(!sample.frames||errors.length)throw Error(errors.join('; ')||'No rendered frames');
     trials.push({file,...sample});await p.close();
   }
   const summary=[old,ply].map(file=>{
     const rows=trials.filter(x=>x.file===file);
     const med=k=>Number(rows.map(x=>x[k]).sort((a,b)=>a-b)[1].toFixed(1));
     return {file,fps:med('fps'),p95:med('p95'),worst:Math.max(...rows.map(r=>r.worst)),over33:rows.reduce((s,x)=>s+x.over33,0)};
   });
   console.table(summary);
   writeFileSync(resolve(__dirname,process.argv.includes('--market')?'market.json':'timings.json'),JSON.stringify({browser:browser.version(),viewport:[1440,810],render:[720,405],trials,summary},null,2)+'\n');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
