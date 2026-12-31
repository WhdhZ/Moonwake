// Live pointer input and concurrency checks for the actual offline release.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const {resolve}=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'}),errors=[];
 try{
  const p=await browser.newPage({viewport:{width:1440,height:810}});
  p.on('pageerror',e=>errors.push(e.stack));
  p.on('console',m=>{if(m.text().includes('foreground renderer'))errors.push(m.text())});
  await p.goto(pathToFileURL(resolve('Moonwake-Isles.html')).href+'#check');
  await p.waitForFunction(()=>inspectGame().threads.active);
  const stats=()=>p.evaluate(()=>inspectGame().threads);
  const key=async k=>{await p.keyboard.press(k);await p.waitForTimeout(140)};
  const go=async(x,z)=>{await p.evaluate(([x,z])=>window.visit(x,z),[x,z]);await p.waitForTimeout(180)};
  const drag=async()=>{
    await p.mouse.move(190,412);await p.mouse.down();
    await p.mouse.move(1250,352,{steps:80});await p.mouse.move(390,495,{steps:48});await p.mouse.up();
  };
  await go(516,37);const start=await stats();
  await drag();await key('v');await drag();await key('v');
  await key('o');
  for(const [width,height] of [[1280,720],[412,830],[1740,740],[1440,810]]){
    await p.setViewportSize({width,height});await p.waitForTimeout(300);
    assert((await stats()).active);
  }
  await key('o');await key('h');await go(516,-14);await key('e');
  assert.equal(await p.evaluate(()=>inspectGame().room),'tower');
  await drag();await key('v');await key('v');await key('h');await key('c');
  await p.keyboard.down('ArrowRight');await p.keyboard.down('a');await p.waitForTimeout(850);
  await p.keyboard.up('a');await p.keyboard.up('ArrowRight');await key('Escape');
  const paused=await stats();await p.waitForTimeout(230);
  assert.equal((await stats()).lastCompleted,paused.lastCompleted);
  await key('Escape');await p.waitForTimeout(280);
  const final=await stats();assert(final.active&&final.lastCompleted>start.lastCompleted+45);
  assert.deepEqual(errors,[]);console.log('Live drag, A/B, resize, tower, walk, pause and resume OK',final);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
