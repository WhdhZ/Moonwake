const {chromium}=require('playwright-core'),{resolve}=require('node:path'),{pathToFileURL}=require('node:url'),{writeFileSync}=require('node:fs');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:810}});
  page.on('pageerror',e=>console.log(e.stack));
  const path=n=>resolve('gallery/'+n+'.png');
  const write=async (n,img)=>writeFileSync(path(n),Buffer.from(img.split(',')[1],'base64'));
  for(const root of process.argv.slice(2).length?process.argv.slice(2):['Moonwake-Ply2D.html']){
   const label=root==='Moonwake-Classic.html'?'Old':'New';
   await page.goto(pathToFileURL(resolve(root)).href+'#render');
   await write(label==='New'?'Ply2D-angles':label+'Views',await page.evaluate(()=>{
    const c=document.createElement('canvas'),s=document.createElement('canvas');
    c.width=1296;c.height=540;s.width=108;s.height=90;
    let ctx=c.getContext('2d');ctx.imageSmoothingEnabled=false;
    for(let i=0;i<8;i++){
      let x=i%4*324,y=(i>>2)*270;
      let g=ctx.createLinearGradient(0,y,0,y+270);
      g.addColorStop(0,'#101c3d');g.addColorStop(.79,'#345379');g.addColorStop(1,'#182338');
      ctx.fillStyle=g;ctx.fillRect(x,y,324,270);
      s.getContext('2d').putImageData(study(.21,Math.PI*i/4,false),0,0);
      ctx.drawImage(s,x,y,324,270);
    }
    return c.toDataURL();
   }));
   for(const [id,hr,ang,pitch,zoom,xx,yy] of [['Start',1275,.29,.419,1.1,0,0],['House',1230,.28,.293,1.74,-118,65],['Day',595,-.64,.53,1.4,65,18],['Back',728,2.46,.44,1.47,82,24],['Close',1140,.45,.27,3.4,0,0]]){
    await write(label+id,await page.evaluate(([hr,a,p,z,x,y])=>{setTide(hr,0);paint(.21,a,p,z,x,y,z>2);return document.querySelector('canvas').toDataURL()},[hr,ang,pitch,zoom,xx,yy]));
   }
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1})
