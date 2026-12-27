// Offline capture. Pass the desired output folder as the first argument.
const {chromium}=require('playwright-core');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const {mkdirSync,writeFileSync}=require('node:fs');
const {once}=require('node:events');
const {spawn}=require('node:child_process');
const destination=process.argv.slice(2).find(arg=>!arg.startsWith('--'));
const folder=destination?resolve(destination):resolve(__dirname,'../gallery');
const out=file=>resolve(folder,file);
const fps=30, duration=16,walk=process.argv.includes('--walk');
// Replay real movement inputs at a fixed time step. The actors have no
// keyframed positions. Every corner and stair uses in-game collision.
const route=[['',15],['s',26],['a',11],['w',29],['wd',15],['w',16],
  ['d',46],['w',11],['',12],['s',26],['d',43],['',5],['a',45],
  ['wa',12],['a',30],['sa',13],['s',24],['',28]]
  .flatMap(([keys,duration])=>Array(duration).fill(keys));
const frames=walk?route.length:fps*duration;
const executablePath=process.env.CHROME_PATH||'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
(async()=>{
  mkdirSync(folder,{recursive:true});
  const browser=await chromium.launch({executablePath,headless:true});
  try{
    const p=await browser.newPage({viewport:{width:1152,height:648}});
    await p.goto(pathToFileURL(resolve(__dirname,'../index.html')).href+'#render');
    async function still(file,args,k){
      const data=await p.evaluate(([args,k])=>{
        window.paint(...args);
        const src=document.querySelector('canvas'),a=document.createElement('canvas');
        a.width=src.width*k;a.height=src.height*k;
        const ctx=a.getContext('2d');
        ctx.imageSmoothingEnabled=false;ctx.drawImage(src,0,0,a.width,a.height);
        return a.toDataURL().split(',')[1];
      },[args,k]);
      writeFileSync(out(file),Buffer.from(data,'base64'));
    }
    if(!walk){
      await still('Moonwake.png',[.83],5);
      await still('On-the-pier.png',[2.03,.41,.35,2.15,0,0,true],4);
    }
    if(process.argv.includes('--stills'))return;
    const proc=spawn(process.env.FFMPEG_PATH||'ffmpeg',[
      '-hide_banner','-loglevel','error','-y','-f','image2pipe','-vcodec','png','-framerate',String(fps),
      '-i','pipe:0','-an','-vf','scale=iw*4:ih*4:flags=neighbor:out_color_matrix=bt709,format=yuv420p',
      '-c:v','libx264','-crf','15','-threads','5','-preset','fast','-g',String(fps*2),
      '-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
      '-movflags','+faststart','-metadata','title=月汐渡口 · Moonwake',out(walk?'Walk.mp4':'Moonwake.mp4')
    ],{stdio:['pipe','ignore','inherit'],windowsHide:true});
    const closing=once(proc,'close');
    proc.stdin.on('error',e=>console.error(e.message));
    console.time('movie');
    for(let frame=0;frame<frames;frame++){
      const data=await p.evaluate(([t,yaw,keys,fps])=>{
        if(keys!==null){
          window.rehearse(t,1/fps,keys.includes('d')-keys.includes('a'),
            keys.includes('s')-keys.includes('w'),.26,.43,1.84,false,-45,-60);
        }else window.paint(t,yaw,.406);
        return document.querySelector('canvas').toDataURL().split(',')[1];
      },[frame/fps,.455+.168*Math.sin(Math.PI*2*frame/(duration*fps)),walk?route[frame]:null,fps]);
      if(!proc.stdin.write(Buffer.from(data,'base64')))await once(proc.stdin,'drain');
      if(frame%120===119||frame===frames-1)console.log(frame+1,'/',frames);
    }
    proc.stdin.end();
    const [code]=await closing;
    if(code)throw new Error('FFmpeg exit '+code);
    console.timeEnd('movie');
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
