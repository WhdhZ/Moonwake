const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const {resolve}=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
  const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  const url=process.argv[2]||pathToFileURL(resolve('index.html')).href;
  await page.goto(url+'#fps',{timeout:60000});
  const result=page.locator('#fpsResults');
  await result.waitFor({timeout:50000});
  console.log(browser.version(),await result.innerText());
  assert.equal(await result.locator('tr').count(),4);
  assert.equal(await page.evaluate(()=>localStorage.length),0);
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
