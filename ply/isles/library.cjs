const {chromium}=require('playwright-core'),{resolve}=require('node:path'),{pathToFileURL}=require('node:url'),{writeFileSync}=require('node:fs'),{homedir}=require('node:os');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const p=await browser.newPage({viewport:{width:1280,height:888}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('requestfailed',r=>errors.push(r.url()));
  await p.goto(pathToFileURL(resolve(process.argv[2]||homedir()+'/Ply2D','index.html')).href);
  await p.waitForFunction(()=>items.every(i=>i.card.querySelector('.angle').textContent));
  console.log(await p.evaluate(()=>[items.length,items.reduce((a,i)=>a+i.n,0)]));
  for(const name of ['居民','建筑','船只','室内','码头','植被','道具']){
    await p.getByRole('button',{name,exact:true}).click();
    const all=await p.locator('article:visible').count();
    if(!all)throw Error(name);
    if(name==='居民')await p.screenshot({path:'gallery/Isles-Residents.png',fullPage:true});
  }
  await p.locator('#play').click();await p.waitForTimeout(430);
  await p.locator('#play').click();
  console.log(errors);
  for(const j of [1,7,13]){
    const out=await p.evaluate(async j=>{
      const c=document.createElement('canvas'),g=c.getContext('2d');
      c.width=1120;c.height=Math.ceil(items.length/8)*112;g.imageSmoothingEnabled=false;
      g.font='12px Microsoft YaHei';g.textAlign='center';
      for(const [a,i] of items.entries()){
        const img=new Image();img.src=i.sheet;await img.decode();
        const x=a%8*140,y=Math.floor(a/8)*112;
        const k=Math.min(128/i.w,84/i.h);
        g.fillStyle=a%2?'#162034':'#202f46';g.fillRect(x,y,140,112);
        g.drawImage(img,i.s*j+i.x0,i.y0,i.w,i.h,x+70-Math.round(i.w*k/2),y+45-Math.round(i.h*k/2),Math.round(i.w*k),Math.round(i.h*k));
        g.fillStyle='#ffe5bb';g.fillText(i.label,x+70,y+104);
      }
      document.body.replaceChildren(c);c.style.cssText="display:block;max-height:none;max-width:none";
    },j);
    await p.locator('body > canvas').screenshot({path:'gallery/Isles-Assets-'+j+'.png'});
  }
  if(errors.length)throw Error(errors.join());
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
