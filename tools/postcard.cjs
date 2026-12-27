// Fixed-step gameplay capture. Instrument a temporary copy of the game
// to collect the sound cues fired by the same interactions as in play.
const {chromium}=require('playwright-core');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const fs=require('node:fs'),os=require('node:os');
const {once}=require('node:events'),{spawnSync,spawn}=require('node:child_process');
const file=f=>resolve(__dirname,'..',f),ff=process.env.FFMPEG_PATH||'ffmpeg';
const tmp=fs.mkdtempSync(resolve(os.tmpdir(),'tide-capture-'));
const pageFile=resolve(tmp,'game.html'),video=resolve(tmp,'capture.mp4');
const fps=24,seconds=28;
// Injected only in capture mode.
function direct(){
  const cues=window.cues=[];
  const reset=(x,z,angle,k)=>{
    respawn();clearTimeout(noticeTimer);cancelEvent();actionClock=petTime=airTime=0;
    hero.x=x;hero.z=z;cat.x=x+22;cat.z=z-6;
    hasWalked=true;zoom=k;yaw=angle;tilt=.412;
  };
  window.film=f=>{
    const T=window.clipTime=f/24,t=T%16;
    let x=0,z=0;
    if(!f)reset(-19,105,.29,1.04);
    if(f===15)heroAction('f');
    if(T>=2.36&&T<3.35)x=1;
    if(f===88)actionClock=.75;
    if(f===96)reset(-343,46,.21,1.08);
    if(T>=4&&T<6.68)x=-1;
    if(f===166)interact();
    if(f===192){reset(-452,226,.18,1.18);fishGame={t:0,pos:0};hero.aim=0;studio.step(false)}
    if(f===263){reel();cancelEvent()}
    if(f===288){
      reset(405,78,.27,1.01);
      Object.assign(voyage,{greet:true,trade:true,fish:1,shells:7,lamps:6});
    }
    if(f===292)interact();
    if(T>12.83&&T<14.65)x=1;
    if(T>=14.65&&T<15.4)z=-1;
    if(f===384){
      reset(508,9,.255,.94);cat.x=488;cat.z=17;
      greet(folk[3]);nextLine();nextLine();
    }
    if(f===480){
      festival=0;reset(515,198,.24,1.02);
      portMenu(ports[2]);depart(1);
    }
    tickGame(1/24,t,x,z,false);camera();draw(t);
    return canvas.toDataURL().split(',')[1];
  };
}
function soundMix(cues){
  const rate=44100,stereo=new Float32Array(2*rate*seconds),cache={};
  function add([when,id,volume=1,pitch=1,offset=0,dur=seconds]){
    if(!cache[id]){
      const r=spawnSync(ff,['-v','error','-i',file('audio/'+id+'.mp3'),'-f','f32le','-ar','44100','-ac','2','pipe:1'],{windowsHide:true,maxBuffer:50000000});
      if(r.status!==0)throw Error('decode '+id);
      cache[id]=new Float32Array(r.stdout.buffer,r.stdout.byteOffset,r.stdout.length/4);
    }
    const src=cache[id],begin=Math.round(when*rate),n=Math.min(dur*rate/pitch,seconds*rate-begin);
    for(let i=0;i<n;i++){
      const p=offset*rate+i*pitch,j=Math.floor(p)*2;
      if(j+3>=src.length)break;
      const w=volume*Math.min(1,(n-i)/1700,i/65);
      for(let b=0;b<2;b++)stereo[(begin+i)*2+b]+=w*(src[j+b]*(1-p%1)+src[j+b+2]*(p%1));
    }
  }
  add([0,'score',.68]);add([0,'sea',1.2]);add([23.8,'sea',1.15]);
  for(const cue of cues)add(cue);
  let peak=0;
  stereo.forEach((v,i)=>{
    stereo[i]=v*Math.min(1,i/(rate*.45),(stereo.length-i)/(rate*3.8));
    peak=Math.max(peak,Math.abs(stereo[i]));
  });
  console.log('cues',cues.length,'peak',peak);
  const gain=Math.min(.86/peak,1.9);
  for(let i=0;i<stereo.length;i++)stereo[i]*=gain;
  const result=spawnSync(ff,['-loglevel','error','-y','-i',video,'-f','f32le','-ar','44100','-ac','2','-i','pipe:0','-c:v','copy','-c:a','aac','-b:a','192k','-movflags','+faststart',file('gallery/Isles.mp4')],{input:Buffer.from(stereo.buffer),windowsHide:true});
  if(result.status!==0)throw Error(String(result.stderr));
}
(async()=>{
  let pageCode=fs.readFileSync(file('index.html'),'utf8').replace('if(!ready||!sounds[id])return;', 'if(window.cues)window.cues.push([window.clipTime,id,volume,pitch,offset,duration||28]);if(!ready||!sounds[id])return;')
    .replace('if(renderMode){','if(renderMode){('+direct.toString()+')();');
  fs.writeFileSync(pageFile,pageCode);
  const browser=await chromium.launch({channel:'chrome',headless:true});
  let proc;
  try{
    const p=await browser.newPage();
    p.on('pageerror',e=>console.log(e.message));
    await p.goto(pathToFileURL(pageFile).href+'#render');
    proc=spawn(ff,['-loglevel','error','-y','-f','image2pipe','-vcodec','png','-framerate',String(fps),'-i','pipe:0',
      '-an','-vf','scale=1440:810:flags=neighbor:out_color_matrix=bt709,format=yuv420p','-c:v','libx264','-crf','16','-preset','fast','-threads','5','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',video],{stdio:['pipe','ignore','inherit'],windowsHide:true});
    const finished=once(proc,'close');
    const save={0:'Isles',119:'Market',245:'Fishing',421:'Beacon',573:'Night-ferry'};
    for(let i=0;i<fps*seconds;i++){
      const im=Buffer.from(await p.evaluate(f=>window.film(f),i),'base64');
      if(save[i])fs.writeFileSync(file('gallery/'+save[i]+'.png'),im);
      if(!proc.stdin.write(im))await once(proc.stdin,'drain');
      if(i%144===0)console.log(i,'of',fps*seconds);
    }
    proc.stdin.end();if((await finished)[0]!==0)throw Error('video encode');
    soundMix(await p.evaluate(()=>window.cues));
  }finally{
    if(proc&&!proc.stdin.writableEnded)proc.stdin.end();
    await browser.close();
    for(const path of [pageFile,video])if(fs.existsSync(path))fs.unlinkSync(path);
    fs.rmdirSync(tmp);
  }
})().catch(e=>{console.error(e);process.exitCode=1});
