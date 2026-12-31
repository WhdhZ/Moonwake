// Reproducible in-game screenshots for the release page, at the native
// pixel size. Render the shipped HTML offline with its own camera controls.
const {chromium}=require('playwright-core');
const {resolve}=require('node:path'),{pathToFileURL}=require('node:url');
const {mkdirSync,writeFileSync}=require('node:fs');
const shots=[
  // Name, location, azimuth, pitch, zoom, animation time, minute, weather,
  // pan offset, ferry unlocked, travel heading.
  ['Harbor',-14,108,.15,.335,1.02,1.1,1200,0,-47,-9,true,.2],
  ['Market',-407,66,.15,.38,1.56,1.2,1200,0,-9,0,false,.2],
  ['Tower',503,37,-.31,.41,.94,1.4,805,0,28,2,false,-.42],
  ['Ferry',-19,183,-.18,.36,1.35,2.6,1090,0,76,-55,true,-.24],
  ['Rain',-429,54,-.41,.36,1.28,2.3,1130,3,7,-26,false,.68]
];
(async()=>{
  const browser=await chromium.launch({channel:'chrome'}),errors=[];
  try{
    const p=await browser.newPage({viewport:{width:1440,height:810}});
    p.on('pageerror',e=>errors.push(e.message));
    await p.goto(pathToFileURL(resolve('index.html')).href+'#render');
    mkdirSync('gallery',{recursive:true});
    for(const shot of shots){
      const png=await p.evaluate(([name,x,z,yaw,tilt,k,t,m,weather,dx,dy,boat,facing])=>{
        setTide(m,weather);
        stage(x,z,yaw,k,t,{tilt,voyage:{lighthouse:boat,shells:boat?7:0,lamps:boat?7:0,trade:boat,greet:true,fish:1},
          hero:{facing,look:facing-.1},cat:{x:x+24,z:z-2,facing:facing-.3}});
        paint(t,yaw,tilt,k,dx,dy,false);
        return document.querySelector('canvas').toDataURL();
      },shot);
      writeFileSync('gallery/Isles-'+shot[0]+'.png',Buffer.from(png.split(',')[1],'base64'));
    }
    if(errors.length)throw Error(errors.join('\n'));
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
