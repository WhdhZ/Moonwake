// Real keyboard/mouse input, plus deterministic turntable geometry checks.
const {chromium}=require('playwright-core');
const {resolve}=require('node:path'),{pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 const p=await b.newPage({viewport:{width:1440,height:810}});
 const url=pathToFileURL(resolve(__dirname,'../../Moonwake-Isles.html')).href;
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url().slice(0,120))});
 try{
   await p.goto(url+'#check');
   const wait=ms=>p.waitForTimeout(ms);
   const key=async k=>{await p.keyboard.press(k);await wait(115)};
   const status=()=>p.evaluate(()=>inspectGame());
   const mode=()=>p.locator('#plyLabel').textContent();
   const hash=()=>p.evaluate(()=>{const a=document.querySelector('canvas');let h=1;
    for(const v of new Uint32Array(a.getContext('2d').getImageData(0,0,a.width,a.height).data.buffer))h=Math.imul(h^v,16777619);
    return h});
   for(const [width,height] of [[412,830],[1440,810]]){
     await p.setViewportSize({width,height});await wait(200);
     assert(await p.locator('#plySwitch').evaluate(e=>e.scrollWidth<=e.clientWidth&&e.getBoundingClientRect().right<=innerWidth),'A/B button fits');
   }
   await key('Escape');const h=await hash();await key('v');assert.equal(await mode(),'原版');
   const old=await hash();assert.notEqual(h,old);
   await p.locator('#plySwitch').click();await wait(140);assert.equal(await mode(),'Ply2D');
   assert.equal(h,await hash(),'restoring the exact same paused frame');
   await key('Escape');await wait(680);
   await p.keyboard.down('ArrowRight');await wait(220);await key('v');await wait(230);await key('v');await p.keyboard.up('ArrowRight');
   assert((await status()).threads.lastCompleted>4);
   await key('h');await p.evaluate(()=>visit(-22,73));await wait(150);await p.keyboard.down('d');await wait(1250);await p.keyboard.up('d');await wait(400);
   const g=await status();assert(g.hero.x>0&&g.cat.x>-6,JSON.stringify([g.hero.x,g.cat.x]));await key('f');assert((await status()).petTime);
   await key('h');
   await p.evaluate(()=>visit(56,17));await wait(180);await key('e');assert.equal((await status()).room,'station');
   await key('v');await key('v');assert.equal((await status()).room,'station');
   await key('h');await p.evaluate(()=>visit(56,-128));await wait(150);await key('e');
   assert.equal((await status()).room,'station');await key('h');
   const keys=await p.evaluate(()=>Object.keys(localStorage));
   assert(!keys.some(k=>k.startsWith('moonwake.')&&!k.startsWith('moonwake.isles.')));
   await p.goto('about:blank');await p.goto(url+'#render');
   const views=await p.evaluate(()=>{
     const out=[];
     for(const walk of [false,true]){
       let sigs=[new Set(),new Set()],prev,first,delta=[];
       for(let i=0;i<=128;i++){
         const pic=study(.27,i*Math.PI/64,walk);
         const frame=new Uint32Array(pic.data.buffer);
         const hashes=[0,0];let diff=0;
         for(let j=0;j<frame.length;j++){
           const k=+(j%108>=64);
           hashes[k]=Math.imul(hashes[k]^frame[j],16777619);
           if(prev&&prev[j]!==frame[j])diff++;
         }
         if(i===0)first=hashes.join();else delta.push(diff);
         if(i===128&&first!==hashes.join())throw Error('seam mismatch');
         sigs.forEach((s,j)=>s.add(hashes[j]));prev=frame;
       }
       out.push({walk,unique:sigs.map(s=>s.size),maxDiff:Math.max(...delta),meanDiff:Math.round(delta.reduce((a,b)=>a+b)/delta.length)});
     }
     return out;
   });
   console.log(views);for(const v of views)assert(v.unique.every(n=>n>=64));
   assert.deepEqual(errors,[]);console.log('A/B parity, two doors, movement, cat, offline, rotation and isolated saves OK');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
