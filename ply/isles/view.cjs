const {chromium}=require('playwright-core'),{resolve}=require('node:path'),{pathToFileURL}=require('node:url'),{writeFileSync}=require('node:fs');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const p=await browser.newPage({viewport:{width:1440,height:810}});
  p.on('pageerror',e=>console.log(e.stack));p.on('console',m=>console.log(m.text().slice(0,200)));
  console.time('load');
  await p.goto(pathToFileURL(resolve('Moonwake-Isles.html')).href+'?assets#render');
  console.timeEnd('load');
  console.log(await p.evaluate(()=>exportIsles.list()));
  for(const [name,x,z,a,k,t,m] of [['Port',0,89,.17,1.18,1,1200],['Market',-399,71,.15,1.6,1.2,1200],['Tower',503,37,-.31,.97,1.4,805],['Ferry',-37,199,-.23,1.65,1,1190],['MarketDay',-411,84,-.31,1.5,1,780]]){
    const img=await p.evaluate(([x,z,a,k,t,m])=>{
      setTide(m,0);stage(x,z,a,k,t,{tilt:.41,voyage:{lighthouse:x<400}});
      return document.querySelector('canvas').toDataURL();
    },[x,z,a,k,t,m]);
    writeFileSync('gallery/Isles-'+name+'.png',Buffer.from(img.split(',')[1],'base64'));
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
