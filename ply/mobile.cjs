const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{resolve}=require('node:path');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'}),errors=[];
 try{
  const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844}});
  page.on('pageerror',e=>errors.push(e.message));
  const cdp=await page.context().newCDPSession(page);
  const send=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints});
  const wait=ms=>page.waitForTimeout(ms),state=()=>page.evaluate(()=>inspectGame());
  const tap=async id=>{await page.locator('#'+id).tap({timeout:4000});await wait(130)};
  const visit=async(x,z)=>{await page.evaluate(([x,z])=>window.visit(x,z),[x,z]);await wait(160)};
  const url=process.argv[2]||pathToFileURL(resolve('index.html')).href;
  const res=await page.goto(url+'#check',{timeout:60000});
  assert((await res.body()).equals(require('fs').readFileSync('index.html')));
  await page.waitForFunction(()=>window.inspectGame?.().threads.active);
  for(const [width,height] of [[390,844],[844,390]]){
   await page.setViewportSize({width,height});await wait(300);
   const r=await page.locator('#stick').boundingBox();
   const thumb={id:1,x:r.x+r.width/2,y:r.y+r.height/2};
   const run={...thumb,x:thumb.x-50},finger={id:2,x:width*.58,y:height*.4};
   const start=await state();
   await send('Start',thumb);await send('Move',run);await send('Start',run,finger);
   for(let i=1;i<=8;i++)await send('Move',run,{...finger,x:finger.x+i*10});
   await wait(230);await send('End');await wait(380);
   const end=await state();
   assert(Math.hypot(end.hero.x-start.hero.x,end.hero.z-start.hero.z)>3);
   assert(Math.hypot(end.hero.vx,end.hero.vz)<1);
   assert(end.threads.lastCompleted>start.threads.lastCompleted);
   assert(end.threads.ready<=3&&end.yaw!==start.yaw&&end.zoom===start.zoom);
   await send('Start',thumb);await send('Move',run);await send('Cancel');await wait(100);
   assert(!await page.locator('#stick.run').count());
   console.log(width,'walk, drag, stop and cancel passed');
   await tap('pausePad');assert((await state()).paused);await tap('resume');
   for(const [open,close] of [['mapKey','closeChart'],['bagKey','closeShop'],['clockKey','shutTimes']]){
    await tap(open);await tap(close);
   }
  }
  await tap('jumpPad');assert((await state()).hero.jump>0);await wait(650);
  await tap('petPad');assert((await state()).petTime>0);
  await page.waitForFunction(()=>!inspectGame().petTime);
  await visit(516,-14);await tap('usePad');assert.equal((await state()).room,'tower');
  await page.keyboard.press('h');
  const npc=(await state()).folk[2];await visit(npc.x,npc.z);await tap('usePad');
  for(let i=0;i<4&&(await state()).dialogue;i++)await tap('talk');
  assert((await state()).fishGame);
  const reel=await page.locator('#usePad').boundingBox();
  for(let attempt=0;attempt<3&&(await state()).fishGame;attempt++){
   await page.waitForFunction(()=>Math.abs(inspectGame().fishGame.pos-.5)<.11);
   await page.touchscreen.tap(reel.x+35,reel.y+35);await wait(150);
  }
  assert(!(await state()).fishGame);
  assert.deepEqual(errors,[]);console.log('Touch menus, room, dialogue and fishing passed');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
