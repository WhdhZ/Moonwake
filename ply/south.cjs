// Local: node ply/south.cjs. Pass the public URL to repeat against Pages.
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url'),{resolve}=require('node:path');
const fs=require('fs'),assert=require('node:assert/strict');
const inFile=(f,b,e)=>fs.readFileSync('src/'+f+'.js','utf8').split(b)[1].split(e)[0];
const body='const {round,hypot,min,max,abs,sin}=Math,clamp=(v,l=0,r=1)=>min(r,max(l,v));\n'+fs.readFileSync('src/south.js','utf8')+'\nconst ports='+inFile('ferry','const ports=','let sailing')+'\nconst northShore='+inFile('explore','const northShore=','let pilot');
Function('assert',body+`
for(const a of southPorts()){
 const b={x:a.x,z:a.sea+(a.i>2?-43:43)};
 for(const to of southPorts())if(to!==a){
  let p=seaRoute(b,to),[x,z]=[b.x,b.z];
  assert(p.length,a.harbor+' -> '+to.harbor);
  for(const [X,Z] of p){
   for(let i=0;i<24;i++){
    const u=x+(X-x)*i/24,v=z+(Z-z)*i/24;
    assert(shipClear(u,v)&&v>=northShore(u),a.harbor+' to '+to.harbor+' @ '+[u,v]);
   }
   x=X;z=Z;
  }
 }
 if(a.i<3)continue;
 const queue=[[a.x,a.z+5]],visited=new Set();
 for(let i=0;i<queue.length;i++){
  const [x,z]=queue[i];
  for(const [dx,dz] of [[-3,0],[3,0],[0,-3],[0,3]]){
   const u=x+dx,v=z+dz,k=u*5000+v;
   if(!visited.has(k)&&southWalk(u,v,5)){visited.add(k);queue.push([u,v])}
  }
 }
 for(const [x,z,s] of a.points){
  const gap=Math.min(...queue.map(([u,v])=>hypot(u-x-a.x,v-z-southZ)));
  assert(gap<25,s+' unreachable '+gap);
 }
}
console.log('30 inter-port routes and all island objectives reachable')
`)(assert);

(async()=>{
 const b=await chromium.launch({channel:'chrome'}),errors=[],fallback=!!process.env.MW_NO_WORKER;
 try{
  const p=await b.newPage({isMobile:true,hasTouch:true,viewport:{width:844,height:390}});
  const cdp=await p.context().newCDPSession(p);
  p.setDefaultTimeout(20000);
  p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
  p.on('console',m=>{if(m.text().includes('foreground renderer'))errors.push(m.text())});
  if(fallback)await p.addInitScript(()=>Object.defineProperty(window,'Worker',{value:undefined}));
  const res=await p.goto((process.argv[2]||pathToFileURL(resolve('index.html')).href)+'#check',{timeout:60000});
  assert((await res.body()).equals(fs.readFileSync('index.html')));
  const wait=ms=>p.waitForTimeout(ms),read=()=>p.evaluate(()=>inspectGame());
  const hit=async id=>{await p.locator(id).tap();await wait(120)};
  const button=async name=>{await p.getByRole('button',{name,exact:true}).tap();await wait(140)};
  const port=i=>hit('[data-port="'+i+'"]'),key=k=>p.keyboard.press(k);
  const visit=async(x,z)=>{await p.evaluate(([x,z])=>visit(x,z),[x,z]);await wait(130)};
  const use=async(x,z)=>{await visit(x,z);await hit('#usePad')};
  const snap=async name=>{
    if(!process.env.MW_CAP)return;
    await p.screenshot({path:process.env.TEMP+'/mw'+name+'.png'});
    const png=await p.evaluate(()=>document.querySelector('canvas').toDataURL());
    fs.writeFileSync(process.env.TEMP+'/mw'+name+'-canvas.png',Buffer.from(png.split(',')[1],'base64'));
  };
  const ready=()=>p.waitForFunction(f=>window.inspectGame&&(f||inspectGame().threads.active),fallback);
  const tide=(m,w=0)=>p.evaluate(([m,w])=>setTide(m,w),[m,w]);
  const drive=async(x,z)=>{
    await hit('#seaGuide');
    await p.waitForFunction(([x,z])=>{
      const s=inspectGame().sailing;return s&&!s.speed&&Math.hypot(s.x-x,s.z-z)<52
    },[x,z],{timeout:45000});
    await wait(210);
  };
  const turn=async()=>{
    const send=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints});
    const r=await p.locator('#stick').boundingBox(),{width,height}=p.viewportSize();
    const a={id:1,x:r.x+r.width/2,y:r.y+r.height/2},run={...a,y:a.y-39},f={id:2,x:width*.48,y:height*.4};
    const start=await read();
    await send('Start',a);await send('Move',run);await send('Start',run,f);
    for(let i=1;i<=9;i++)await send('Move',run,{...f,x:f.x+i*5});
    await wait(140);await send('End');await wait(340);
    const end=await read();
    assert.notEqual(end.yaw,start.yaw);assert(Math.hypot(start.hero.x-end.hero.x,start.hero.z-end.hero.z)>2);
    assert(Math.hypot(end.hero.x-end.cat.x,end.hero.z-end.cat.z)<65);
  };
  await ready();await tide(1200);
  await key('q');await hit('#chartSail');await snap('route');await port(4);
  await hit('#seaGuide');await wait(560);await turn();
  assert(!(await p.locator('#seaLabel').innerText()).includes('停止'));
  await drive(0,1058);await snap('anchored');await hit('#usePad');
  assert.equal((await read()).tales.seen,2);
  await turn();
  await tide(930);await use(115,1150);assert.equal((await read()).tales.bells,0);
  await hit('#clockKey');await hit('[data-minutes="1170"]');
  assert((await read()).clock.hour>=19);
  await use(-123,1150);assert.equal((await read()).tales.bells,0);
  await use(117,1151);await use(0,1174);await use(-122,1152);
  assert.equal((await read()).tales.bells,3);
  await use(-165,1103);assert((await read()).tales.whale>5);
  await wait(2200);await snap('whale');
  assert.equal((await read()).tales.prizes,2);
  console.log('Bay: manual takeover, travel, landing, daylight lock, clock, bells and whale passed');
  await p.setViewportSize({width:390,height:844});await wait(350);
  await hit('#mapKey');await port(3);await drive(-635,852);await snap('west');await hit('#usePad');
  assert.equal((await read()).tales.seen,3);
  await turn();await tide(930);await use(-668,1112);assert.equal((await read()).tales.wind,0);
  await use(-735,1079);await use(-525,1135);await use(-660,1120);
  assert.equal((await read()).tales.prizes,3);await snap('wheel');
  console.log('Village: portrait steering, both chimes and mill passed');
  await p.setViewportSize({width:844,height:390});await wait(350);
  await key('q');await port(5);await drive(635,852);await key('e');await wait(210);
  assert.equal((await read()).tales.seen,7);
  await tide(2730,4);await use(531,1074);await use(730,1082);assert.equal((await read()).tales.forest,0);
  await use(531,1074);await use(635,1142);await use(730,1082);await use(635,1188);await use(635,1188);
  assert.equal((await read()).tales.prizes,7);
  await visit(635,918);await hit('#usePad');await port(4);await key('h');await wait(200);
  assert.equal((await read()).hero.x,635);
  await hit('#mapKey');await button('带三花出海');await hit('#mapKey');await button('月汐渡口');
  await drive(-23,235);await hit('#usePad');assert.equal((await read()).hero.z,177);
  await p.reload({timeout:60000});await ready();
  assert.deepEqual((await read()).tales,{seen:7,bells:3,wind:7,forest:3,prizes:7,whale:0});
  await hit('#lifeKey');await button('带三花回家');await wait(350);await snap('trophies');
  assert.equal((await read()).room,'loft');assert.deepEqual(errors,[]);
  console.log('Forest: retry, seal, safe return, original port, reload and three keepsakes passed');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
