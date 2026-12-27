// Deterministic accelerated diary. The live renderer and the actual day
// two forecast supply every view. Only the camera and time are scripted.
const {chromium}=require('playwright-core');
const {resolve}=require('node:path'),{pathToFileURL}=require('node:url');
const fs=require('node:fs'),os=require('node:os');
const {once}=require('node:events'),{spawn}=require('node:child_process');
const file=f=>resolve(__dirname,'..',f),ff=process.env.FFMPEG_PATH||'ffmpeg';
const tmp=fs.mkdtempSync(resolve(os.tmpdir(),'moonwake-diary-'));
const staged=resolve(tmp,'capture.html');
function direct(){
  const plate=document.createElement('canvas'),g=plate.getContext('2d');
  plate.width=W;plate.height=H;
  const setups=[
    [0,4,310,477,-19,105,.06,.35,1.06,'月汐渡口'],
    [4,7,482,650,495,93,.42,-.02,.90,'花岬灯塔'],
    [7,10,704,755,6,84,.31,.16,1.07,'栈桥细雨'],
    [10,16,1005,1189,-405,64,.34,.24,1.08,'枫灯广场'],
    [16,20,1194,1304,-19,105,.28,.41,1.075,'月汐渡口']
  ];
  window.diary=(f,label=true)=>{
    const T=f/24,t=T%16;
    const [a,b,start,end,x,z,l,r,k,place]=setups.find(([a,b])=>T>=a&&T<b);
    const u=(T-a)/(b-a);
    const m=lerp(start,end,u);
    clock.total=1440+m;readSky();
    respawn();Object.assign(hero,{x,z});Object.assign(cat,{x:x+18,z:z-3});
    hasWalked=true;
    const was=folk.map(n=>[n.x,n.z,n.active]);
    peopleStep(0,t);
    for(const n of folk){
      const [px,pz,shown]=was[n.id];
      const d=hypot(n.x-px,n.z-pz);
      if(shown&&n.active&&d>.2&&d<22){
        n.walk=true;n.facing=Math.atan2(n.x-px,n.z-pz);
        n.phase=(n.phase+min(.21,d/23))%1;
      }
    }
    yaw=lerp(l,r,smooth(u));tilt=place==='花岬灯塔'?.355:.413;zoom=k;
    camera();draw(t);
    g.drawImage(canvas,0,0);
    if(label){
      const x0=a===10?540:16,y0=15;
      g.fillStyle='#11172ddd';g.fillRect(x0,y0,164,26);
      g.fillStyle='#ffd684';g.fillRect(x0,y0,2,26);
      g.font='bold 14px Consolas';g.fillText(hhmm(m),x0+10,y0+17);
      g.fillStyle='#fff2d5';g.font='12px Microsoft YaHei';
      const loc=a===10&&clock.open?'枫灯夜市':a===7?'月汐渡口':place;
      g.fillText(loc+' · '+climates[clock.weather].name,x0+61,y0+17);
    }
    return plate.toDataURL().split(',')[1];
  };
}
(async()=>{
 const pageCode=fs.readFileSync(file('index.html'),'utf8').replace('if(renderMode){',()=> 'if(renderMode){('+direct.toString()+')();');
 fs.writeFileSync(staged,pageCode);
 const b=await chromium.launch({channel:'chrome',headless:true});
 let proc;
 try{
  const p=await b.newPage();p.on('pageerror',e=>console.error(e.message));
  await p.goto(pathToFileURL(staged).href+'#render');
  const saves={2:'Morning-fog',40:'First-light',89:'Morning',128:'East-day',218:'Drizzle',243:'Square',291:'Sundown',371:'Open-market',401:'Moonlit',468:'Showers'};
  const preview=process.argv.includes('--photos');
  if(!preview){
    proc=spawn(ff,['-loglevel','error','-y','-f','image2pipe','-vcodec','png','-framerate','24','-i','pipe:0',
      '-i',file('audio/score.mp3'),'-i',file('audio/sea.mp3'),'-i',file(fs.existsSync(file('audio/rain-loop.wav'))?'audio/rain-loop.wav':'audio/rain.mp3'),
      '-filter_complex','[1:a]volume=0.59[score];[2:a]volume=1.1[sea];[3:a]asplit=2[r][s];[r]atrim=duration=3,afade=t=in:st=0:d=0.7,afade=t=out:st=2.45:d=0.55,volume=0.33,adelay=7100:all=1[r1];[s]atrim=duration=3,afade=t=in:st=0:d=0.6,volume=0.72,adelay=17900:all=1[r2];[score][sea][r1][r2]amix=inputs=4:normalize=0,afade=t=in:st=0:d=0.45,afade=t=out:st=18.5:d=1.5[a]',
      '-map','0:v:0','-map','[a]','-t','20','-vf','scale=1440:810:flags=neighbor:out_color_matrix=bt709,format=yuv420p','-c:v','libx264','-crf','16','-preset','fast','-threads','4','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','160k','-movflags','+faststart',file('gallery/Daybreak.mp4')],{stdio:['pipe','ignore','inherit'],windowsHide:true});
  }
  const done=proc?once(proc,'close'):null;
  for(let i=0;i<480;i++){
    if(preview&&!saves[i])continue;
    const buf=Buffer.from(await p.evaluate(f=>window.diary(f),i),'base64');
    if(saves[i])fs.writeFileSync(file('gallery/'+saves[i]+'.png'),buf);
    if(proc&&!proc.stdin.write(buf))await once(proc.stdin,'drain');
    if(!preview&&i%120===0)console.log(i,'/ 480');
  }
  if(proc){proc.stdin.end();if((await done)[0]!==0)throw Error('capture failed')}
 }finally{
  if(proc&&!proc.stdin.writableEnded)proc.stdin.end();
  await b.close();fs.unlinkSync(staged);fs.rmdirSync(tmp);
 }
})().catch(e=>{console.error(e);process.exitCode=1});
