const {chromium}=require("playwright-core");
const {resolve}=require("node:path"),fs=require("node:fs"),os=require("node:os"),{pathToFileURL}=require("node:url");
const profile=()=>{
  window.measure=(afterMove,count,inside)=>{
    const samples=[];
    if(inside)enterRoom('station');
    hasWalked=afterMove;
    const stats={};
    for(let i=-10;i<count;i++){
      yaw=.29+Math.PI*2*i/count;
      const t=performance.now();camera();
      const q=performance.now();draw((i+10)/60);
      const r=performance.now();
      if(i>=0)samples.push([q-t,r-q,r-t]);
    }
    const fix=n=>Math.round(n*10)/10;
    for(const [name,i] of [['view',0],['animation',1],['all',2]]){
      const a=samples.map(f=>f[i]).sort((a,b)=>a-b);
      stats[name]={avg:fix(a.reduce((x,y)=>x+y,0)/a.length),median:fix(a[count>>1]),p95:fix(a[Math.floor(count*.95)])};
    }
    return stats;
  }
  window.landSize=terrain.map(x=>x.face.length);
};
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true});
 const f=resolve(os.tmpdir(),'moonwake-profile-'+process.pid+'.html');
 try{
  const p=await b.newPage({viewport:{width:1440,height:810}});
  p.on('pageerror',e=>console.log(e.message));
  const html=fs.readFileSync(resolve(process.argv[2]||'index.html'),'utf8').replace('resize();draw(0);',()=> 'resize();draw(0);('+profile.toString()+')();');
  fs.writeFileSync(f,html);const start=Date.now();
  await p.goto(pathToFileURL(f).href+'#render');
  console.log('start ms',Date.now()-start,await p.evaluate(()=>window.landSize));
  const n=Number(process.argv[3]||64);
  for(const after of [false,true])console.log(after?'after walking':'at spawn',await p.evaluate(([a,n])=>window.measure(a,n,false),[after,n]));
  if(process.argv.includes('--inside'))console.log('indoors',await p.evaluate(n=>window.measure(true,n,true),n));
 }finally{await b.close();fs.unlinkSync(f)}
})().catch(e=>{console.error(e);process.exitCode=1})
