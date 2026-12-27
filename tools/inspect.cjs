const {chromium}=require('playwright-core');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const {writeFileSync}=require('node:fs');
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true,args:['--disable-background-timer-throttling']});
  try{
    const page=await b.newPage({viewport:{width:1728,height:972}});
    page.on('console',msg=>console.log(msg.text()));
    page.on('pageerror',err=>console.log(err.stack));
    console.time('init');
    await page.goto(pathToFileURL(resolve(__dirname,'../index.html')).href+'#render');
    console.timeEnd('init');
    const list=process.argv[2]?JSON.parse(process.argv[2]):[[0]];
    for(let i=0;i<list.length;i++){
      const data=await page.evaluate(args=>{
        const now=performance.now();
        window.paint(...args);
        console.log('render',Math.round(performance.now()-now));
        const c=document.querySelector('canvas');
        const d=document.createElement('canvas');
        d.width=c.width*3;d.height=c.height*3;
        const ctx=d.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.drawImage(c,0,0,d.width,d.height);
        return d.toDataURL().split(',')[1];
      },list[i]);
      writeFileSync(resolve(process.env.TEMP||'.','moonwake-'+i+'.png'),Buffer.from(data,'base64'));
    }
  }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
