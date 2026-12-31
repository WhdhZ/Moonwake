// Opt-in, local-only walkthrough. Count completed game canvas uploads, not
// callbacks, and invalidate runs interrupted by backgrounding or rotation.
if(location.hash==='#fps'){
  const panel=document.createElement('section');
  panel.className='panel';
  panel.style.cssText='position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);padding:16px;width:min(94vw,420px);text-align:center;color:#ffe3a1;font:14px/1.8 sans-serif;z-index:10';
  document.body.append(panel);
  const routes=[['月汐渡口',-19,105,1200],['枫灯夜市',-400,65,1200],['雨中夜市',-400,65,2730]];
  const samples=[],results=[];
  let recording=false,invalid=false;
  const upload=ctx.putImageData.bind(ctx);
  ctx.putImageData=(...args)=>{
    upload(...args);
    if(recording)samples.push(performance.now());
  };
  const abort=()=>{invalid=true};
  document.addEventListener('visibilitychange',abort);

  const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  const shield=document.createElement('div');
  shield.style.cssText='position:fixed;inset:0;z-index:9;touch-action:none';
  document.body.append(shield);
  window.addEventListener('keydown',e=>e.stopImmediatePropagation(),true);
  async function run(){
    panel.textContent='正在准备场景，请保持屏幕方向不变';
    for(let i=0;i<80&&!projectionPool.stats().ready;i++)await delay(100);
    window.addEventListener('resize',abort);
    panel.style.top='28%';
    for(const [name,x,z,minutes] of routes){
      if(invalid)break;
      panel.textContent=name+' · 自动行走并转镜，预热中';
      reset();respawn();Object.assign(hero,{x,z});Object.assign(cat,{x:x+12,z});
      clock.total=minutes;readSky(true);clockBadge();peopleStep(0,time);
      pad.x=.55;setOrbit(true);
      await delay(2000);
      panel.textContent=name+' · 采样中 '+(results.length+1)+' / 3';
      samples.length=0;recording=true;
      const start=performance.now();
      await delay(6000);
      recording=false;
      const elapsed=performance.now()-start;
      const gaps=samples.slice(1).map((v,i)=>v-samples[i]).sort((a,b)=>a-b);
      if(!gaps.length){invalid=true;break}
      results.push({name,fps:(samples.length*1000/elapsed).toFixed(1),
        p95:gaps[floor(gaps.length*.95)].toFixed(1),slow:gaps.filter(g=>g>100/3).length});
    }
    pad.x=0;setOrbit(false);setPaused(true);
    panel.style.top='50%';panel.style.maxHeight='92dvh';panel.style.overflow='auto';
    panel.innerHTML=(invalid?'测试中断，请保持前台和屏幕方向不变后重试':
      '<b>月汐渡口 · 行走与转镜</b><br>'+W+' × '+H+'　就绪线程 '+projectionPool.stats().ready+
      '<table style="width:100%;color:white"><tr><th>场景</th><th>FPS</th><th>P95 毫秒</th><th>慢帧</th></tr>'+
      results.map(r=>'<tr><td>'+r.name+'</td><td>'+r.fps+'</td><td>'+r.p95+'</td><td>'+r.slow+'</td></tr>').join('')+
      '</table><small>每场 6 秒 · 按画布更新计数 · 慢帧超过 33.3 毫秒</small>')+
      '<br><button style="color:inherit;width:90px">重新测试</button><a style="color:#8ce4e0" href="#">返回游戏</a>';
    panel.querySelector('button').onclick=()=>location.reload();
    panel.querySelector('a').onclick=e=>{e.preventDefault();location.hash='';location.reload()};
    panel.id='fpsResults';
  }
  run();
}
