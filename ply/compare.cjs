// Make a synchronized art comparison from two independent, offline builds.
// Fixed simulation time for each exported frame. See bench.cjs for real FPS.
const {chromium}=require('playwright-core');
const {resolve}=require('node:path'),{pathToFileURL}=require('node:url');
const {writeFileSync}=require('node:fs'),{once}=require('node:events');
const {spawn}=require('node:child_process');
const out=f=>resolve(__dirname,'../gallery',f);
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const pages=[];
  for(const file of ['Moonwake-Classic.html','Moonwake-Ply2D.html']){
    const p=await browser.newPage({viewport:{width:1440,height:810}});
    p.on('pageerror',e=>console.error(e.message));
    await p.goto(pathToFileURL(resolve(__dirname,'..',file)).href+'#render');
    await p.evaluate(()=>{
      const make=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
      const plate=make(600,672),layer=make(108,90),world=document.querySelector('canvas');
      const g=plate.getContext('2d'),pen=layer.getContext('2d');g.imageSmoothingEnabled=false;
      setTide(1250,0);
      window.capture=(i,newBuild)=>{
        const t=i<0?.26:i/30,theta=i<0?.29:.27+.73*Math.sin(t*Math.PI/5);
        const pitch=.34+.04*Math.sin(.4*t),k=1.27;
        const dx=(56-(-19+18*.14)),dy=(-34-(105-4*.14)),scale=k*405/310;
        const px=32-scale*(dx*Math.cos(theta)-dy*Math.sin(theta));
        const py=-112-scale*((dx*Math.sin(theta)+dy*Math.cos(theta))*Math.sin(pitch)-69*Math.cos(pitch));
        paint(t,theta,pitch,k,px,py);
        g.drawImage(world,60,0,600,402,0,0,600,402);
        const grad=g.createLinearGradient(0,402,0,672);
        grad.addColorStop(0,'#101a34');grad.addColorStop(.80,'#2b4160');grad.addColorStop(1,'#19253e');
        g.fillStyle=grad;g.fillRect(0,402,600,270);
        const a=i<0?.68:.44+t*Math.PI*.4;
        const frame=study(t,a,i>=150);
        pen.putImageData(frame,0,0);
        for(const [x,w] of [[249,53],[375,31]]){
          g.fillStyle='#0e172b9f';g.beginPath();g.ellipse(x,624,w,8,0,0,Math.PI*2);g.fill();
        }
        g.drawImage(layer,138,399,324,270);
        g.fillStyle=newBuild?'#87e7cf':'#ffdb93';
        g.fillRect(22,425,3,20);g.font='bold 19px "Microsoft YaHei",sans-serif';
        g.fillText(newBuild?'Ply2D':'原版',36,442);
        g.fillStyle='#071321';g.fillRect(0,402,600,2);g.fillRect(newBuild?0:598,0,2,672);
        return plate.toDataURL();
      };
      const joined=make(1200,672),ctx=joined.getContext('2d');
      window.combine=async right=>{
        const image=new Image();image.src=right;await image.decode();
        ctx.drawImage(plate,0,0);ctx.drawImage(image,600,0);
        return joined.toDataURL().split(',')[1];
      };
    });
    pages.push(p);
  }
  async function render(i){
    const [,right]=await Promise.all(pages.map((p,n)=>p.evaluate(([i,n])=>{const url=capture(i,n);if(n)return url},[i,n])));
    return Buffer.from(await pages[0].evaluate(r=>combine(r),right),'base64');
  }
  writeFileSync(out('Ply2D-comparison.png'),await render(-1));
  if(process.argv.includes('--still'))return;
  const encoder=spawn(process.env.FFMPEG_PATH||'ffmpeg',['-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate','30','-vcodec','png','-i','pipe:0',
    '-vf','scale=1200:672:out_color_matrix=bt709,format=yuv420p','-c:v','libx264','-crf','15','-preset','veryfast','-threads','4','-an','-colorspace','bt709','-movflags','+faststart',out('Ply2D-turn.mp4')],{windowsHide:true,stdio:['pipe','ignore','inherit']});
  const done=once(encoder,'close');
  for(let i=0;i<300;i++){
    const data=await render(i);
    if(!encoder.stdin.write(data))await once(encoder.stdin,'drain');
    if([50,125,192,252].includes(i))writeFileSync(out('Sample'+i+'.png'),data);
  }
  encoder.stdin.end();if((await done)[0])throw Error('FFmpeg failed');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1});
