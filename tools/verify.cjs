// Browser smoke test for the offline bundle. Run after node build.mjs.
const {chromium}=require('playwright-core');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const tmp=file=>resolve(process.env.TEMP||'.',file);
const url=pathToFileURL(process.argv[2]?resolve(process.argv[2]):resolve(__dirname,'../index.html')).href;
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});
  try{
    const p=await b.newPage({viewport:{width:1536,height:864},acceptDownloads:true});
    const errors=[];
    p.on('pageerror',error=>errors.push(error.message));
    p.on('request',req=>{if(!req.url().startsWith('file:')&&!req.url().startsWith('blob:null/'))errors.push(req.url())});
    const sample=()=>p.evaluate(()=>{
      const c=document.querySelector('canvas'),ctx=c.getContext('2d');
      let a=new Uint32Array(ctx.getImageData(0,0,c.width,c.height).data.buffer);
      let v=0;
      for(let i=0;i<a.length;i+=19)v=(Math.imul(v,37)^a[i]);
      return v;
    });
    const step=async key=>{await p.keyboard.press(key);await p.waitForTimeout(230);return sample()};
    await p.goto(url);
    // Wait until Chrome has actually presented the newly loaded local page.
    await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    const start=await sample();await p.waitForTimeout(200);
    assert.notEqual(start,await sample(),'animation');
    const hold=await step('Escape');await p.waitForTimeout(220);
    assert.equal(hold,await sample(),'pause');
    assert.notEqual(await step('c'),hold,'portrait');
    assert.equal(await step('r'),hold,'restore');
    await p.mouse.move(800,475);await p.mouse.down();
    await p.mouse.move(540,525,{steps:5});await p.mouse.up();await p.waitForTimeout(180);
    const drag=await sample();assert.notEqual(drag,hold,'orbit');
    await p.mouse.wheel(0,-210);await p.waitForTimeout(240);
    assert.notEqual(drag,await sample(),'wheel');
    await p.mouse.dblclick(580,522);await p.waitForTimeout(200);
    assert.equal(hold,await sample(),'double click');
    const dl=p.waitForEvent('download',{timeout:6000});await step('p');
    const pic=await dl;assert.equal(await pic.failure(),null,'photo');
    const orbit=await step('o');
    assert.notEqual(orbit,hold,'auto rotation');
    assert.equal(await p.locator('#orbit').getAttribute('aria-pressed'),'true');
    await p.keyboard.down('w');await p.waitForTimeout(150);await p.keyboard.up('w');
    assert.equal(await p.locator('#orbit').getAttribute('aria-pressed'),'false','walking stops auto orbit');
    await step('h');
    let unwantedPhotos=0;
    p.on('download',()=>unwantedPhotos++);
    const paused=await step('Escape');
    await p.keyboard.down('d');await p.waitForTimeout(230);await p.keyboard.up('d');
    assert.equal(paused,await sample(),'paused movement');
    for(const direction of ['w','wd','d','sd','s','sa','a','wa']){
      await p.keyboard.press('Escape');
      for(const letter of direction)await p.keyboard.down(letter);
      await p.waitForTimeout(295);
      for(const letter of direction)await p.keyboard.up(letter);
      await p.waitForTimeout(220);
      const moved=await step('Escape');
      assert.equal(await p.locator('#orbit').getAttribute('aria-pressed'),'false','A must only move');
      assert.notEqual(moved,await step('h'),'walk and return to the pier '+direction);
    }
    assert.equal(unwantedPhotos,0,'S must only move');
    console.log('WASD, diagonal movement, pause, respawn and camera controls passed');
    await p.keyboard.press('Escape');await p.keyboard.press('d');
    await p.waitForTimeout(500);const tapped=await step('Escape');
    assert.notEqual(tapped,await step('h'),'one tap turns the character');
    await step('c');await p.keyboard.press('Escape');
    await p.keyboard.down('w');await p.waitForTimeout(450);
    await p.evaluate(()=>window.dispatchEvent(new Event('blur')));
    await p.keyboard.up('w');await step('h');
    await p.setViewportSize({width:390,height:844});
    await p.waitForTimeout(330);
    await p.screenshot({path:tmp('moonwake-mobile.png')});
    await p.setViewportSize({width:1280,height:800});
    await p.waitForTimeout(300);
    await p.screenshot({path:tmp('moonwake-desktop.png')});
    await p.goto(url+'?test#render');
    let results=await p.evaluate(()=>{
      const c=document.querySelector('canvas'),ctx=c.getContext('2d');
      const frame=(...args)=>{window.paint(...args);return ctx.getImageData(0,0,c.width,c.height).data};
      const f=frame(0),end=frame(16);
      let diff=0;
      for(let i=0;i<f.length;i++)if(f[i]!==end[i])diff++;
      const thumb=document.createElement('canvas');
      thumb.width=1152;thumb.height=648;
      const paint=thumb.getContext('2d');
      const t0=performance.now();
      for(let i=0;i<64;i++){
        window.paint(i/4,.455+Math.PI*i/32);
        if(i%4===0)paint.drawImage(c,i/4%4*288,Math.floor(i/16)*162,288,162);
      }
      return {diff,ms:Math.round((performance.now()-t0)/64),sheet:thumb.toDataURL().split(',')[1]};
    });
    require('node:fs').writeFileSync(tmp('moonwake-orbit.png'),Buffer.from(results.sheet,'base64'));
    console.log({cyclePixelChannelDiff:results.diff,avgOrbitMs:results.ms,errors});
    assert.deepEqual(errors,[]);
    assert.equal(results.diff,0,'loop');
  }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
