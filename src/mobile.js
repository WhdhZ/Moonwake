// A captured thumb is independent of canvas rotation and pinch pointers.
const pad={x:0,y:0,run:false,id:null};
const stick=ui('stick'),knob=stick.querySelector('i');
let centerX,centerY,radius,padMode='';
function neutral(){
  if(pad.id===null)return;
  pad.id=null;pad.x=pad.y=0;pad.run=false;
  knob.style.transform='';stick.classList.remove('run');
}
function steer(e){
  if(e.pointerId!==pad.id)return;
  const x=e.clientX-centerX,y=e.clientY-centerY,d=hypot(x,y);
  const length=min(d,radius),scale=length/max(1,d);
  const power=clamp((length/radius-.15)/.68)/max(1,d);
  pad.x=x*power;pad.y=y*power;
  pad.run=length>radius*(pad.run?.86:.95);
  knob.style.transform='translate3d('+x*scale+'px,'+y*scale+'px,0)';
  stick.classList.toggle('run',pad.run);
}
function refreshPad(){
  if(!touchMode)return;
  const mode=paused?'rest':boarding?'ports':dialogue?'talk':fishGame?'fish':sailing?.free?'cruise':sailing?'boat':'walk';
  if(mode===padMode)return;
  padMode=mode;
  if(mode!=='walk')neutral();
  document.body.classList.toggle('resting',paused);
  ui('touchPad').hidden=paused||!!boarding;
  stick.hidden=mode!=='walk'&&mode!=='cruise';
  ui('petPad').hidden=ui('jumpPad').hidden=mode!=='walk';
  ui('usePad').hidden=!!dialogue;
  ui('usePad').textContent=fishGame?'收竿':sailing?.free?'操作':sailing?'靠岸':'互动';
  ui('pausePad').innerHTML=dialogue||fishGame?'返回':'<svg viewBox="0 0 24 24"><path d="M8 5v14m8-14v14" stroke-width="3"/></svg>';
}
if(touchMode){
  document.body.classList.add('touch');
  document.querySelector('#chart footer').textContent='黄色箭头是你，白色菱形是月贝，橙色方灯是花灯。点左上方时钟查看作息。左侧摇杆推到底奔跑，滑动画面转镜，双指缩放，双击复位。点右上方暂停可切换造型、跟拍或拍照。';
  ui('fishing').firstChild.textContent='鱼漂进入青色区域时点右下角';
  ui('fishing').querySelector('kbd').remove();
  ui('fishing').lastElementChild.textContent='点右上角返回可收起鱼竿';
  ui('stay').textContent='留在岸上';
  stick.onpointerdown=e=>{
    if(pad.id!==null)return;
    const r=stick.getBoundingClientRect();
    centerX=r.left+r.width/2;centerY=r.top+r.height/2;radius=r.width*.32;
    pad.id=e.pointerId;stick.setPointerCapture(pad.id);setOrbit(false);steer(e);
  };
  stick.onpointermove=steer;
  stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=e=>{
    if(pad.id===e.pointerId)neutral();
  };
  ui('touchPad').oncontextmenu=e=>e.preventDefault();
  for(const [id,action] of [
    ['usePad',()=>{clearKeys();setOrbit(false);interact()}],
    ['jumpPad',()=>heroAction(' ')],['petPad',()=>heroAction('f')],
    ['pausePad',()=>dialogue||fishGame?cancelEvent():setPaused(true)]
  ]){
    // Secondary fingers may never receive a click on mobile browsers.
    const activate=()=>{
      if(paused||boarding||timetable||ledger||chartOpen)return;
      action();dirty=true;refreshPad();
    };
    ui(id).onpointerdown=e=>{e.preventDefault();activate()};
    ui(id).onclick=e=>{if(!e.detail)activate()};
  }
  refreshPad();
}
