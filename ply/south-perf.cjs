// Run alone for the frame intervals. This measures canvas uploads in desktop
// Chrome with a touch viewport, not device display timings.
const {chromium}=require('playwright-core'),{resolve}=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-precise-memory-info']});
 try{
  const p=await b.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
  p.on('pageerror',e=>{console.error(e.message);process.exitCode=1});
  await p.goto((process.argv[2]||pathToFileURL(resolve('index.html')).href)+'#check',{timeout:60000});
  await p.waitForFunction(()=>window.inspectGame?.().threads.active);
  const cdp=await p.context().newCDPSession(p);
  const memory=async label=>{
    await cdp.send('HeapProfiler.collectGarbage');
    const usage=await cdp.send('Runtime.getHeapUsage');
    console.log(label,'main target JS / buffer backing stores (MiB)',
      Math.round(usage.usedSize/1048576),Math.round(usage.backingStorageSize/1048576));
  };
  await memory('port');
  await p.locator('#lifeKey').tap();await p.getByText('自由航行',{exact:true}).tap();
  await p.locator('[data-port="4"]').tap();
  await p.waitForFunction(()=>inspectGame().loaded.length===3);
  await p.keyboard.press('h');await p.waitForTimeout(300);
  await p.evaluate(()=>{
    const ctx=document.querySelector('canvas').getContext('2d'),show=ctx.putImageData.bind(ctx);
    ctx.putImageData=(...args)=>{show(...args);if(window.stamps)window.stamps.push(performance.now())};
  });
  for(const [name,x,z,m] of [['bay',0,1131,1200],['forest',635,1070,1210],['village',-635,1060,931]]){
    await p.evaluate(([x,z,m])=>{visit(x,z);setTide(m,0);chartView(-3,.42,1.1)},[x,z,m]);
    await p.waitForTimeout(500);await p.keyboard.down('ArrowRight');await p.waitForTimeout(550);
    await p.evaluate(()=>window.stamps=[]);await p.waitForTimeout(5150);
    await p.keyboard.up('ArrowRight');
    console.log(name,await p.evaluate(()=>{
      const s=window.stamps;window.stamps=null;
      const gaps=s.slice(1).map((t,i)=>t-s[i]).sort((a,b)=>a-b);
      return {uploads:s.length,fps:+(1000*gaps.length/(s.at(-1)-s[0])).toFixed(1),
        p95ms:+gaps[Math.floor(gaps.length*.95)].toFixed(1),over50:gaps.filter(n=>n>50).length,
        workers:inspectGame().threads.ready};
    }));
  }
  await memory('after visiting all three');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
