// Exercise persistent progress and actual touch controls on the shipping page.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const {resolve}=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'}),errors=[];
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  p.setDefaultTimeout(9000);
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
  p.on('console',m=>{if(m.text().includes('foreground renderer'))errors.push(m.text())});
  const url=(process.argv[2]||pathToFileURL(resolve('index.html')).href)+'#check';
  await p.addInitScript(()=>{
    if(!localStorage.getItem('moonwake.isles.market.1')){
      localStorage.setItem('moonwake.isles.market.1',JSON.stringify({coins:120,silver:4}));
      localStorage.setItem('moonwake.isles.evening.1',JSON.stringify({shells:3,greet:true}));
      localStorage.setItem('moonwake.isles.life.1','{"slots":[42],"owned":-1,"joy":-5}');
    }
  });
  const res=await p.goto(url,{timeout:60000});
  assert((await res.body()).equals(require('fs').readFileSync('index.html')));
  const wait=ms=>p.waitForTimeout(ms),read=()=>p.evaluate(()=>inspectGame());
  const hit=async selector=>{await p.locator(selector).tap();await wait(100)};
  const action=async text=>{await p.getByRole('button',{name:text,exact:true}).tap();await wait(135)};
  const key=async k=>{await p.keyboard.press(k);await wait(170)};
  const go=async(x,z)=>{await p.evaluate(([x,z])=>visit(x,z),[x,z]);await wait(150)};
  const slot=i=>hit('[data-slot="'+i+'"]'),life=()=>hit('#lifeKey');
  const ready=()=>p.waitForFunction(()=>inspectGame().threads.active,null,{timeout:18000});
  await ready();assert.equal((await read()).life.slots.length,8);
  await go(56,16);await hit('#usePad');assert.equal((await read()).room,'station');
  await go(44,-38);await hit('#usePad');assert.equal((await read()).room,'loft');
  await life();await slot(7);await hit('[data-piece="7"]');await action('旋转');await action('换位');await slot(6);
  let g=await read();assert.equal(g.bag.coins,102);assert.equal(g.life.slots[6],7);assert.equal(g.life.turn[6],1);
  await action('收纳');await hit('[data-piece="7"]');assert.equal((await read()).bag.coins,102);
  await slot(2);await action('放入 银鱼 ×4');await slot(3);await action('种植');assert((await read()).life.harvest);
  await life();await action('睡到早晨');await life();await slot(3);await action('采摘');
  assert.equal((await read()).bag.coins,110);
  await life();await slot(5);await action('回窝');assert((await read()).cat.nap);
  await life();await action('三花猫');await action('喂食 银鱼 ×3');assert.equal((await read()).bag.silver,2);
  await hit('#lifeClose');await go(0,76);await hit('#usePad');assert.equal((await read()).room,null);
  await p.reload({timeout:60000});await ready();g=await read();
  assert.equal(g.life.fish,'silver');assert.equal(g.life.slots[6],7);assert.equal(g.voyage.shells,3);assert.equal(g.bag.silver,2);
  console.log('Home, placement, harvest, pet, fish and legacy saves OK');
  await p.setViewportSize({width:844,height:390});await wait(350);
  await key('l');await action('自由航行');await action('升级船桨 · 20 金币');await action('带三花出海');
  assert((await read()).sailing.free);
  const session=await p.context().newCDPSession(p);
  const touch=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints});
  const r=await p.locator('#stick').boundingBox();
  const a={id:1,x:r.x+r.width/2,y:r.y+r.height/2},b={...a,x:a.x+45};
  const finger={id:2,x:400,y:135};
  await touch('Start',a);await touch('Move',b);await touch('Start',b,finger);
  for(let i=0;i<8;i++)await touch('Move',b,{...finger,x:400+i*7});
  await wait(350);await touch('End');g=await read();
  assert(g.sailing.x>-12&&g.yaw!==0);assert(Math.hypot(g.hero.x-g.cat.x,g.hero.z-g.cat.z)>20);
  await key('h');assert(!(await read()).sailing);
  await life();await action('自由航行');await action('带三花出海');
  // Navigate with real keys. Stop short and coast into the pickup radius.
  const steer=async(k,fn)=>{
    await p.keyboard.down(k);
    try{await p.waitForFunction(fn,null,{timeout:15000})}finally{await p.keyboard.up(k)}
    await wait(680);
  };
  await steer('d',()=>inspectGame().sailing.x>155);
  await steer('s',()=>inspectGame().sailing.z>428);
  await hit('#usePad');g=await read();assert(g.life.taken&16,JSON.stringify(g.sailing));assert.equal(g.bag.coins,104);
  await steer('d',()=>inspectGame().sailing.x>481);
  await steer('w',()=>inspectGame().sailing.z<290);
  await hit('#usePad');g=await read();assert(!g.sailing,JSON.stringify(g.sailing));assert.equal(g.hero.x,515);
  await life();await action('自由航行');await action('带三花出海');await life();await action('安全返航 · 花岬灯塔');
  assert(!(await read()).sailing);assert.deepEqual(errors,[]);
  console.log('Multi-touch sailing, rotation, salvage, lighthouse docking and safe return OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
