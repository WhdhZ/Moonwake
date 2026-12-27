const {chromium}=require('playwright-core');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const {writeFileSync}=require('node:fs');
const {spawn,spawnSync}=require('node:child_process');
const {once}=require('node:events');
const executablePath=process.env.CHROME_PATH||'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const file=pathToFileURL(resolve(__dirname,'../index.html')).href+'#render';
const out=f=>resolve(__dirname,'../gallery',f);
(async()=>{
  const b=await chromium.launch({executablePath,headless:true});
  try{
    const p=await b.newPage();
    p.on('pageerror',e=>console.log(e.message));
    await p.goto(file);
    const result=await p.evaluate(()=>{
      const signature=[];
      let largest=0,stepTotal=0,seam=0,prev=null;
      for(let i=0;i<=128;i++){
        const view=window.study(.2,Math.PI*i/64),frame=new Uint32Array(view.data.buffer);
        let diff=0,hero=0,cat=0;
        for(let k=0;k<frame.length;k++){
          const value=frame[k];
          if(prev&&prev[k]!==value)diff++;
          if(k%108<65)hero=Math.imul(hero,31)^value;
          else cat=Math.imul(cat,31)^value;
        }
        largest=Math.max(largest,diff);stepTotal+=diff;
        if(i===128)seam=diff;
        if(i<128)signature.push([hero,cat]);
        if(i===128&&(hero!==signature[0][0]||cat!==signature[0][1]))throw Error('non-periodic turn');
        prev=frame;
      }
      const distinct=j=>new Set(signature.filter((_,i)=>i%8===0).map(s=>s[j])).size;
      const all=j=>new Set(signature.map(s=>s[j])).size;
      const stats={hero:distinct(0),cat:distinct(1),samples:[all(0),all(1)],largest,average:stepTotal/128,seam};
      if(distinct(0)<16||distinct(1)<16||largest>stepTotal/128*2.5)throw Error(JSON.stringify(stats));
      function sheet(count,cols,zoom,walking=false,t=.2){
        const rows=Math.ceil(count/cols),w=108,h=90;
        const c=document.createElement('canvas');c.width=cols*w*zoom;c.height=h*rows*zoom;
        const draw=c.getContext('2d');draw.imageSmoothingEnabled=false;
        const f=document.createElement('canvas');f.width=w;f.height=h;
        const d=f.getContext('2d');
        for(let i=0;i<count;i++){
          const x=i%cols*w*zoom,y=Math.floor(i/cols)*h*zoom;
          d.putImageData(window.study(t,Math.PI*2*i/count,walking),0,0);
          const gradient=draw.createLinearGradient(0,y,0,y+h*zoom);
          gradient.addColorStop(0,'#122044');gradient.addColorStop(.75,'#304973');
          gradient.addColorStop(1,'#182941');draw.fillStyle=gradient;
          draw.fillRect(x,y,w*zoom,h*zoom);
          draw.fillStyle='#12142e9e';
          for(let [cx,r] of [[37,17],[79,10]]){
            for(let j=-3;j<=3;j++){
              const l=Math.round(r*Math.sqrt(1-j*j/11));
              draw.fillRect(x+(cx-l)*zoom,y+(76+j)*zoom,l*2*zoom,zoom);
            }
          }
          draw.drawImage(f,x,y,w*zoom,h*zoom);
        }
        return c.toDataURL().split(',')[1];
      }
      for(let i=0;i<8;i++){
        const frames=[new Set(),new Set()];
        for(let j=0;j<16;j++){
          const colors=new Uint32Array(window.study(j/28,i*Math.PI/4,true).data.buffer);
          const pair=[0,0];
          for(let k=0;k<colors.length;k++){
            const actor=+(k%108>=61);
            pair[actor]=Math.imul(pair[actor],31)^colors[k];
          }
          pair.forEach((v,index)=>frames[index].add(v));
        }
        if(frames.some(a=>a.size<6))throw Error('Missing gait in direction '+i);
      }
      window.gaitSheet=t=>sheet(8,4,1,true,t);
      return [sheet(16,4,3),sheet(8,4,4),stats,sheet(8,4,4,true,.31)];
    });
    console.log(result[2]);
    for(let i=0;i<2;i++)writeFileSync(out(i?'Eight-views.png':'Sixteen-views.png'),Buffer.from(result[i],'base64'));
    writeFileSync(out('Walking-eight.png'),Buffer.from(result[3],'base64'));
    if(!process.argv.includes('--movie'))return;
    await p.evaluate(()=>{
      const canvas=document.createElement('canvas');canvas.width=160;canvas.height=90;
      const d=canvas.getContext('2d');
      const front=document.createElement('canvas');front.width=108;front.height=90;
      const ink=front.getContext('2d');
      const background=d.createLinearGradient(0,0,0,90);
      ['#0b1331','#203561','#4d6f97','#284668','#0a1933'].forEach((c,i)=>background.addColorStop([0,.4,.66,.68,1][i],c));
      const n=i=>Math.abs(Math.sin(i*324.325)*74382.55)%1;
      window.spin=i=>{
        const t=i/32,f=i/256*2*Math.PI;
        d.fillStyle=background;d.fillRect(0,0,160,90);
        for(let j=0;j<78;j++){
          d.fillStyle='rgba(217,237,255,'+(.34+.28*Math.sin(j+f*2))+')';
          d.fillRect(Math.floor(n(j+70)*160),Math.floor(n(j+256)*57),1,1);
        }
        for(let j=0;j<70;j++){
          d.fillStyle='rgba(129,205,235,'+(.115+.055*Math.sin(j+f*3))+')';
          d.fillRect(Math.floor(n(j+10)*160+Math.sin(f+j)*2),61+Math.floor(n(j+541)*28),1+Math.floor(n(j+22)*11),1);
        }
        for(let [x,r] of [[63,18],[105,12]]){
          const light=d.createRadialGradient(x,75,1,x,75,34);
          light.addColorStop(0,'#ffe29746');light.addColorStop(1,'#ffe29700');
          d.fillStyle=light;d.fillRect(x-35,40,70,50);
          for(let j=-4;j<=4;j++){
            const width=Math.round(r*Math.sqrt(1-j*j/17));
            d.fillStyle='rgba(11,13,40,'+(.74-.105*Math.abs(j))+')';
            d.fillRect(x-width,76+j,width*2,1);
          }
        }
        ink.putImageData(window.study(t,f),0,0);
        d.drawImage(front,26,0);
        return canvas.toDataURL().split(',')[1];
      };
    });
    async function movie(name,scale,frames,walking){
      const ffmpeg=process.env.FFMPEG_PATH||'ffmpeg',preview=[];
      const input=['-loglevel','error','-y','-f','image2pipe','-vcodec','png','-framerate','32','-i','pipe:0'];
      const proc=spawn(ffmpeg,[...input,
        '-an','-vf','scale='+scale+':flags=neighbor:out_color_matrix=bt709,format=yuv420p',
        '-c:v','libx264','-crf','14','-preset','fast','-threads','4','-g','64','-colorspace','bt709',
        '-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart',out(name)
      ],{stdio:['pipe','ignore','inherit'],windowsHide:true});
      const closed=once(proc,'close');
      for(let i=0;i<frames;i++){
        const data=await p.evaluate(([i,walking])=>walking?window.gaitSheet(i/32):window.spin(i),[i,walking]);
        const png=Buffer.from(data,'base64');
        if(walking)preview.push(png);
        if(!proc.stdin.write(png))await once(proc.stdin,'drain');
      }
      proc.stdin.end();
      if((await closed)[0]!==0)throw Error('Could not encode '+name);
      if(walking){
        const gif=spawnSync(ffmpeg,[...input,'-filter_complex',
          'fps=24,scale=iw*2:ih*2:flags=neighbor,split[a][b];[a]palettegen[pal];[b][pal]paletteuse=dither=none',
          '-loop','0',out('Walking-eight.gif')],{input:Buffer.concat(preview),windowsHide:true});
        if(gif.status!==0)throw Error(String(gif.stderr));
      }
    }
    await movie('Turntable.mp4','1600:900',256,false);
    await movie('Gaits.mp4','1728:720',128,true);
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
