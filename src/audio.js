// All decoded buffers originate from the six recorded tracks stored in
// the offline file. Each foley cue is taken from a real isolated transient.
const studio=(()=>{
  const sources=/* TRACKS */{};
  let ac,bus,score,water,rainfall,ready=false,enabled=true,paused=false;
  try{enabled=localStorage.getItem('moonwake.quiet')!=='yes'}catch{}
  const sounds={};
  const button=document.getElementById('audio');
  function indicator(){
    button.setAttribute('aria-pressed',String(enabled));
    button.title=(enabled?'关闭声音':'开启声音')+' (M)';
  }
  function play(id,volume=1,pitch=1,offset=0,duration,loop=false){
    if(!ready||!sounds[id])return;
    const node=ac.createBufferSource(),gain=ac.createGain();
    node.buffer=sounds[id];node.loop=loop;node.playbackRate.value=pitch;
    node.connect(gain);gain.connect(bus);gain.gain.value=volume;
    if(duration){
      const end=ac.currentTime+duration/pitch;
      gain.gain.setValueAtTime(volume,end-.038);gain.gain.linearRampToValueAtTime(0,end);
      node.start(0,offset,duration);
    }else node.start(0,offset);
    node.onended=()=>{node.disconnect();gain.disconnect()};
    return gain;
  }
  function sync(){
    if(!ac)return;
    if(!enabled||document.hidden||paused){if(ac.state==='running')ac.suspend().catch(()=>{});return}
    if(ac.state!=='running')ac.resume().catch(()=>{});
  }
  async function unlock(){
    if(!enabled||!window.AudioContext)return;
    if(ac){sync();return}
    ac=new AudioContext();bus=ac.createGain();bus.gain.value=.87;bus.connect(ac.destination);
    sync();
    await Promise.all(Object.entries(sources).map(async ([id,b64])=>{
      const bytes=Uint8Array.from(atob(b64),ch=>ch.charCodeAt(0));
      sounds[id]=await ac.decodeAudioData(bytes.buffer);
    }));
    ready=true;score=play('score',.42,1,0,null,true);water=play('sea',1.05,1,0,null,true);
    rainfall=play('rain',0,1,0,null,true);mixScene();
    sync();
  }
  function toggle(){
    enabled=!enabled;try{localStorage.setItem('moonwake.quiet',enabled?'no':'yes')}catch{}
    indicator();if(enabled)unlock();else sync();
  }
  const bell=(pitch=1)=>play('foley',.66,pitch,12.8,1.96);
  let side=0;
  function step(hard,run=false){
    side=1-side;
    play('foley',hard?.71:.30,(hard?1.26:.98)+(run?.14:0)+Math.random()*.09,
      hard?[2.967,4.378][side]:[.279,1.411][side],.27);
  }
  function mixScene(){
    if(!ready)return;
    const atSea=hero.z>120||hero.x< -120&&hero.x> -245||hero.x>205&&hero.x<345;
    water.gain.setTargetAtTime(room?.13:atSea?1.7:.78,ac.currentTime,.45);
    rainfall.gain.setTargetAtTime((room?.16:.64)*clock.rain,ac.currentTime,.65);
    score.gain.setTargetAtTime(dialogue?.27:festival>0?.65:.45-.06*clock.rain,ac.currentTime,.5);
  }
  indicator();
  document.addEventListener('visibilitychange',sync);
  return {unlock,toggle,bell,step,horn:()=>play("horn",.6),mixScene,meow:()=>play('cat',1.18,1,0,2.2),
    pause:v=>{paused=v;sync()},status:()=>[ac?.state,ready,enabled]};
})();
