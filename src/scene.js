const land=new Stack(-160,267,-192,224,-4,224);
pier(land);
house(land);
garden(land);
rearFacade(land);
backGarden(land);
promenade(land);land.finish(false,1);terrain.push(land);outerIslands();
nightTerrain=[...terrain,marketStands];
for(const block of nightTerrain)partition(block);
let zoom=1.1,panX=0,panY=0,followPair=false;
const renderMode=location.hash==='#render';
const touchMode=!renderMode&&matchMedia('(pointer: coarse), (any-pointer: coarse) and (max-width: 1024px)').matches;
function resize(){
  const ratio=renderMode?16/9:innerWidth/max(1,innerHeight);
  W=round(ratio>=16/9?min(1024,405*ratio):clamp(575*ratio,510,720));
  H=round(clamp(W/ratio,405,1040));
  if(touchMode){
    // Fit tall phones without letterboxing or paying for a tablet-sized buffer.
    W=round(min(W,Math.sqrt(336000*ratio),1040*ratio));
    H=round(W/ratio);
  }
  N=W*H;
  canvas.width=W;canvas.height=H;
  const s=min(innerWidth/W,innerHeight/H);
  canvas.style.width=W*s+'px';canvas.style.height=H*s+'px';
  frame=new ImageData(viewBuffer(Uint8ClampedArray,N*4,4*MiB),W,H);
  pixels=new Uint32Array(frame.data.buffer,frame.data.byteOffset,N);mirror=viewBuffer(Uint32Array,N,6.25*MiB);
  depth=viewBuffer(Float32Array,N,8.5*MiB);mirrorDepth=viewBuffer(Float32Array,N,10.75*MiB);
  fixedColor=new Uint32Array(N);fixedDepth=new Float32Array(N);
  fixedMirror=new Uint32Array(N);fixedMirrorDepth=new Float32Array(N);
  lens();
  lastView=undefined;
  camera();
}
// An orthographic translation moves the whole background by the same
// number of pixels. Keep a margin around the camera to scroll through.
let trackingLayer,lastView,lastTilt,lastScale,lastX,lastY,lastPan;
let rotateUntil=0,preparedLight=0,preparedSky=0;
function trackingBackground(){
  const pad=clamp(round(90*scale),80,184),w=W+pad*2,h=H+pad*2;
  const region=nearbyShores(hero.x,hero.z)+(hero.z>770?8:0);
  let tile=trackingLayer;
  if(!tile||tile.region!==region||tile.light!==lightVersion||tile.w!==w||tile.h!==h||tile.scale!==scale||tile.yaw!==yaw||tile.tilt!==tilt||
     abs(ox-tile.x)>pad||abs(oy-tile.y)>pad){
    const saved=[W,H,N,ox,oy,pixels,depth,mirror,mirrorDepth];
    if(!tile||tile.w!==w||tile.h!==h){
      tile=trackingLayer={w,h,color:viewBuffer(Uint32Array,w*h,17*MiB),z:viewBuffer(Float32Array,w*h,22*MiB),
        ref:viewBuffer(Uint32Array,w*h,27*MiB),refZ:viewBuffer(Float32Array,w*h,32*MiB)};
    }
    Object.assign(tile,{x:ox,y:oy,yaw,tilt,scale,region,light:lightVersion});
    W=w;H=h;N=w*h;ox+=pad;oy+=pad;
    pixels=tile.color.fill(0);depth=tile.z.fill(-1e5);
    mirror=tile.ref.fill(0);mirrorDepth=tile.refZ.fill(-1e5);
    drawTerrain();
    [W,H,N,ox,oy,pixels,depth,mirror,mirrorDepth]=saved;
  }
  const start=(tile.y-oy+pad)*w+tile.x-ox+pad;
  for(let y=0;y<H;y++){
    const j=start+y*w,i=y*W;
    pixels.set(tile.color.subarray(j,j+W),i);depth.set(tile.z.subarray(j,j+W),i);
    mirror.set(tile.ref.subarray(j,j+W),i);mirrorDepth.set(tile.refZ.subarray(j,j+W),i);
  }
  for(let i=0;i<W*seaLine;i++)if(depth[i]<-1e4)pixels[i]=backdrop[i];
}
function camera(parallel=false){
  if(!parallel&&projectionPool.busy()){projectionPool.discard();lastView=undefined}
  ca=cos(yaw);sa=sin(yaw);ct=cos(tilt);st=sin(tilt);
  const relight=preparedLight!==lightVersion;
  preparedLight=lightVersion;preparedSky=skyVersion;
  if(room){lastView=undefined;roomCamera();return}
  const vertical=touchMode&&H>W;
  const base=min(W/548,H/310)*(vertical?min(1.65,H/W):1);
  scale=(sailing?.free?zoom*.82:sailing?.92:zoom)*base;
  const x=lerp(hero.x,cat.x,.14),z=lerp(hero.z,cat.z,.14);
  ox=round(W*(followPair?.5:.455)-(x*ca-z*sa)*scale+panX);
  oy=round(H*(sailing?.free?.54+(vertical?.04:.18)*clamp((hero.z-510)/305):vertical?.565:followPair?.59:.75)-((x*sa+z*ca)*st-(followPair?39:25)*ct)*scale+panY);
  // Avoid allocating/repainting the padded walking cache during short
  // gaps in a drag. A subpixel change that rounds away needs no repaint.
  const same=!relight&&lastView===yaw&&lastTilt===tilt&&lastScale===scale;
  if(same&&lastX===ox&&lastY===oy&&lastPan===panY){sky();return}
  const tracking=hasWalked&&same&&(renderMode||performance.now()>=rotateUntil);
  lastView=yaw;lastTilt=tilt;lastScale=scale;lastX=ox;lastY=oy;lastPan=panY;
  seaLine=round(clamp(H*(.32-(st-.39)*.74)-(zoom-1)*H*.28+panY,1,H*.68));
  // At side angles another island can occupy the projected horizon.
  // Intersect each shoreline with the on-screen range before placing sky.
  for(const [l,b,r,f] of horizonBounds(hero.x,hero.z)){
    const corners=[[l,b],[r,b],[r,f],[l,f]].map(([u,v])=>project(u,v,0));
    for(let j=0;j<4;j++){
      const [u,v]=corners[j],[x1,y1]=corners[(j+1)%4];
      if(u>=-14&&u<=W+14)seaLine=min(seaLine,floor(v)-5);
      for(const x0 of [-14,W+14]){
        const k=(x0-u)/(x1-u);
        if(k>0&&k<1)seaLine=min(seaLine,floor(lerp(v,y1,k))-5);
      }
    }
  }
  seaLine=max(1,seaLine);
  if(parallel&&projectionPool.submit())return true;
  pixels.fill(0);mirror.fill(0);depth.fill(-1e5);mirrorDepth.fill(-1e5);
  sky();
  if(tracking)trackingBackground();
  else drawTerrain()
  fixedColor.set(pixels);fixedDepth.set(depth);fixedMirror.set(mirror);fixedMirrorDepth.set(mirrorDepth);
}
function draw(t){
  if(room){drawRoom(t);return}
  pixels.set(fixedColor);depth.set(fixedDepth);mirror.set(fixedMirror);mirrorDepth.set(fixedMirrorDepth);
  atmosphere(t);
  for(let i=0;i<W*seaLine;i++)if(depth[i]>-1e4)pixels[i]=fixedColor[i];
  const south=hero.z>770;
  if(!south){hands(56,1,124);props(t);drawPeople(t)}
  if(!south||sailing?.free)drawLaunch(t);
  if(hero.z>425)southProps(t);
  sunShadow(hero.x,hero.z,29,26.5+hero.rise);
  sunShadow(cat.x,cat.z,12,26.5+cat.rise);
  keepers(t);
  if(cat.shelter&&!sailing)rainUmbrella({id:5,x:cat.x+4,z:cat.z},23+cat.rise);
  const ferry=south?null:tiedBoat(t);
  sea(t);
  if(!south){
    tideRings(t);mooring(ferry);woodsmoke(t);
    flares(boat,t,ferry.x,ferry.z,ferry.h,ferry.r);fireflies(t);
  }
  for(const tile of scenery())flares(tile,t);
  if(hero.z>425)southEffects(t);
  if(!south||sailing?.free)wake(t);
  mistBands(t);rainAtHarbor(t);finishFrame();
  if(!south)accents(t);else catCues(t);
  if(hero.z>800&&!sailing)southMarkers(t);
  ctx.putImageData(frame,0,0);
}
resize();draw(0);
if(renderMode||location.hash==='#check'){
  window.setTide=(minutes,weather=-1)=>{
    clock.total=minutes;readSky(true,weather);clockBadge();openStreets();
    peopleStep(0,0);syncUI();camera();draw(0);
  };
}
if(renderMode){
  ui('hud').hidden=true;
  window.stage=(x,z,view=homeYaw,k=1.1,t=1,options={})=>{
    respawn();Object.assign(hero,{x,z},options.hero||{});Object.assign(cat,{x:x+17,z:z-6},options.cat||{});
    if(options.voyage)Object.assign(voyage,options.voyage);
    festival=options.show||0;hasWalked=true;peopleStep(0,t);zoom=-1;
    window.paint(t,view,options.tilt||homePitch,k,0,0,options.close||false);
  };
  // Draw the very same reliefs used at the pier, in a transparent frame
  // with a fixed baseline, for checking direction transitions and export.
  window.study=(t,angle,walking=false)=>{
    const saved=[W,H,N,pixels,depth,yaw,tilt,scale,ca,sa,ct,st,ox,oy];
    W=108;H=90;N=W*H;
    const card=new ImageData(W,H);
    pixels=new Uint32Array(card.data.buffer);
    depth=new Float32Array(N).fill(-1e5);
    yaw=angle+heading;tilt=.305;scale=1;
    ca=cos(yaw);sa=sin(yaw);ct=cos(tilt);st=sin(tilt);ox=37;oy=75+28*ct;
    drawPair(t,{x:0,z:0,motion:+walking,phase:(t*1.75)%1},{x:42*ca,z:-42*sa,motion:+walking,phase:(t*2.5)%1},false);
    [W,H,N,pixels,depth,yaw,tilt,scale,ca,sa,ct,st,ox,oy]=saved;
    return card;
  };
  window.paint=(t,yaw0=homeYaw,tilt0=homePitch,k=1.1,X=0,Y=0,track=false)=>{
    if(followPair!==track||yaw!==yaw0||tilt!==tilt0||k!==zoom||X!==panX||Y!==panY){
      followPair=track;
      yaw=yaw0;tilt=tilt0;zoom=k;panX=X;panY=Y;camera();
    }
    draw(t);
  };
  window.rehearse=(t,dt,right,down,view=homeYaw,pitch=homePitch,k=1,track=false,X=0,Y=0)=>{
    if(t===0)respawn();
    if(dt>0)advanceWalk(dt,right,down,view);
    if(hasWalked)zoom=-1;
    window.paint(t,view,pitch,k,X,Y,track);
    return {hero:{...hero},cat:{...cat},gap:separation(hero,cat)};
  };
}else{
  const byID=id=>document.getElementById(id),nav=document.querySelector('nav');
  const pointers=new Map(),keys=new Set(),taps=new Set();
  const clearKeys=()=>{keys.clear();taps.clear();neutral()};
  lifePanel.addEventListener('focusin',()=>{clearKeys();pointers.clear()});
  const held=k=>keys.has(k)||taps.has(k);
  let time=0,last=performance.now(),paused=false,orbiting=false,dirty=false;
  let hiddenTimer,previousTap=0,pressTime=0,distance=0;
  function controls(){
    nav.classList.add('show');clearTimeout(hiddenTimer);
    hiddenTimer=setTimeout(()=>nav.classList.remove('show'),2350);
  }
  function setOrbit(v){
    orbiting=v;byID('orbit').setAttribute('aria-pressed',String(v));
  }
  function setPaused(v){
    paused=v;studio.pause(v);ui('rest').hidden=!v;clearKeys();byID('motion').setAttribute('aria-pressed',String(v));dirty=true;
  }
  function reset(){
    guideCamera=false;setOrbit(false);followPair=false;yaw=homeYaw;tilt=homePitch;zoom=1.1;if(room){zoom=1.025;yaw=.228;tilt=.602}else if(!sailing&&hero.z>800){yaw=PI-.16;tilt=.48}panX=panY=0;dirty=true;
  }
  function portrait(){
    setOrbit(false);
    if(followPair){reset();return}
    panX=panY=0;
    zoom=1.98;followPair=true;dirty=true;
  }
  function save(){
    const c=document.createElement('canvas');
    const k=min(5,floor(3600/max(W,H)));
    c.width=W*k;c.height=H*k;
    const ctx=c.getContext('2d');ctx.imageSmoothingEnabled=false;
    ctx.drawImage(canvas,0,0,c.width,c.height);
    c.toBlob(blob=>{
      const a=document.createElement('a');a.href=URL.createObjectURL(blob);
      a.download='月汐渡口-'+Date.now()+'.png';a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),5000);
    });
  }
  function clampPan(){
    panX=clamp(panX,-W*.41*zoom,W*.41*zoom);panY=clamp(panY,-H*.39*zoom,H*.39*zoom);
  }
  function magnify(factor,x=0,y=0){
    const k=clamp(zoom*factor,.72,3.6);
    panX=x+(panX-x)*k/zoom;panY=y+(panY-y)*k/zoom;
    zoom=k;clampPan();dirty=true;
  }
  function turn(dx,dy){
    if(sailing?.free)guideCamera=false;
    yaw+=dx;tilt=clamp(tilt+dy,.177,1.12);dirty=true;rotateUntil=performance.now()+160;
  }
  let dragBounds;
  function pointer(e){
    const rect=pointers.size&&dragBounds||canvas.getBoundingClientRect();
    return [(e.clientX-rect.left)/rect.width*W-W*.5,(e.clientY-rect.top)/rect.height*H-H*.5];
  }
  function pinch(){
    let [p,q]=pointers.values();
    return [(p[0]+q[0])*.5,(p[1]+q[1])*.5,hypot(p[0]-q[0],p[1]-q[1])];
  }
  function mapPanel(open){
    chartOpen=open;clearKeys();ui('chartShade').hidden=!open;
    document.body.classList.toggle('inPanel',open);
    if(open){drawChart();ui('chartSail').onclick=()=>{mapPanel(false);openLife(1)}}
    last=performance.now();dirty=true;
  }
  function timePanel(open){
    if(open&&(paused||chartOpen||ledger||boarding||sailing||dialogue||fishGame||airTime||petTime))return;
    timetable=open;clearKeys();setOrbit(false);
    ui('dayShade').hidden=!open;document.body.classList.toggle('inPanel',open);
    if(open){
      ui('notice').hidden=true;
      makeTimetable(next=>{
        const elapsed=(next-clock.total)/3;
        clock.total=next;readSky(true);clockBadge();openStreets();studio.mixScene();
        tickBuffs(elapsed);sleeping=festival=actionClock=0;
        peopleStep(0,time);syncUI();saveClock();studio.bell(.9);
        timePanel(false);
        toast('第 '+clock.day+' 天　'+hhmm(clock.min)+'　·　'+climates[clock.weather].name+(clock.open?'　·　夜市营业中':''),1900);
      });
    }else{last=performance.now();dirty=true}
  }
  ui('clockKey').onclick=()=>timePanel(true);ui('shutTimes').onclick=()=>timePanel(false);
  ui('dayShade').onclick=e=>{if(e.target===ui('dayShade'))timePanel(false)};
  function backpack(){
    if(paused||chartOpen||boarding||dialogue||fishGame||sailing||petTime||airTime)return;
    clearKeys();openLedger();
  }
  byID('bagKey').onclick=backpack;
  byID('mapKey').onclick=()=>{if(sailing?.free||!room&&hero.z>800){openLife(1);return}if(!paused&&!dialogue&&!fishGame&&!sailing&&!boarding)mapPanel(true)};
  byID('chartShade').onclick=e=>{if(e.target===byID('chartShade'))mapPanel(false)};
  byID('closeChart').onclick=()=>mapPanel(false);
  byID('audio').onclick=studio.toggle;
  byID('talk').onclick=nextLine;byID('hint').onclick=()=>{clearKeys();interact();dirty=true};
  byID('port0').onclick=()=>depart(0);byID('port1').onclick=()=>depart(1);
  byID('stay').onclick=()=>depart(-1);
  byID('resume').onclick=()=>setPaused(false);
  document.addEventListener('pointerdown',()=>studio.unlock(),{once:true});
  ui('hud').addEventListener('click',e=>{if(e.detail)document.activeElement.blur()});
  byID('motion').onclick=()=>setPaused(!paused);
  byID('orbit').onclick=()=>{setOrbit(!orbiting);if(orbiting)setPaused(false)};
  byID('home').onclick=reset;byID('photo').onclick=save;byID('closeup').onclick=portrait;
  /* TOUCH INPUT */
  lifePanel.addEventListener('close',()=>{clearKeys();dirty=true;last=performance.now();syncUI()});
  lifePanel.addEventListener('focusin',()=>{clearKeys();pointers.clear();setOrbit(false)});
  nav.addEventListener('pointermove',controls);
  nav.addEventListener('click',e=>{if(e.detail)document.activeElement.blur();controls()});
  canvas.addEventListener('pointerdown',e=>{
    if(!pointers.size)dragBounds=canvas.getBoundingClientRect();
    canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,pointer(e));
    pressTime=performance.now();distance=pointers.size>1?10:0;
  });
  canvas.addEventListener('pointermove',e=>{
    if(!pointers.has(e.pointerId)){if(e.pointerType==='mouse')controls();return}
    let prev=pointers.get(e.pointerId),p=pointer(e);
    let dx=p[0]-prev[0],dy=p[1]-prev[1];distance+=hypot(dx,dy);
    if(distance>1){
      if(orbiting)setOrbit(false);
      if(nav.classList.contains('show'))nav.classList.remove('show');
    }
    if(pointers.size>=2){
      let [x,y,r]=pinch();pointers.set(e.pointerId,p);
      let [nx,ny,nr]=pinch();magnify(nr/max(.001,r),x,y);
      followPair=false;panX+=nx-x;panY+=ny-y;clampPan();
    }else{
      pointers.set(e.pointerId,p);
      if(e.shiftKey||e.buttons===2){followPair=false;panX+=dx;panY+=dy;clampPan();dirty=true}
      else if(e.pointerType==='touch')turn(-dx*5.6/W/zoom,dy*2.1/H/zoom);
      else turn(-dx*.008/zoom,dy*.005/zoom);
    }
  });
  canvas.oncontextmenu=e=>e.preventDefault();
  canvas.addEventListener('pointerup',e=>{
    const now=performance.now();pointers.delete(e.pointerId);
    if(distance<3&&now-pressTime<500){
      if(now-previousTap<340){reset();previousTap=0}
      else {previousTap=now;controls()}
    }
  });
  canvas.addEventListener('lostpointercapture',e=>pointers.delete(e.pointerId));
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();magnify(exp(-clamp(e.deltaY*(e.deltaMode?16:1),-200,200)*.0014),...pointer(e));
  },{passive:false});
  const keyName=e=>/^Key[A-Z]$/.test(e.code)?e.code.slice(3).toLowerCase():e.key.toLowerCase();
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    if(lifePanel.open){if(e.key==='Escape'||(e.code==='KeyL'||e.code==='KeyQ'&&pageLife===1)&&!e.repeat){e.preventDefault();lifePanel.close()}return}
    const k=keyName(e);
    if(k==='l'&&!e.repeat){openLife();return}
    if(k===' '||k==='escape')e.preventDefault();
    if(!e.repeat&&k!=='m')studio.unlock();
    if(k==='m'){if(!e.repeat)studio.toggle();return}
    if(timetable){if(!e.repeat&&['t','escape'].includes(k))timePanel(false);return}
    if(!e.repeat&&k==='t'){timePanel(true);return}
    if(ledger){if(!e.repeat&&['b','i','escape'].includes(k)){endLedger();last=performance.now()}return}
    if(!e.repeat&&(k==='b'||k==='i')){backpack();return}
    if(boarding){
      if(!e.repeat&&['1','2','escape'].includes(k))depart(k==='escape'?-1:Number(k)-1);
      return;
    }
    if(!paused&&!chartOpen&&(sailing?.free||!room&&hero.z>800)&&k==='q'){if(!e.repeat)openLife(1);return}
    if(!paused&&sailing?.free&&[' ','e','h','f'].includes(k)){
      if(!e.repeat){if(k==='h')endCruise(sailing.start);else seaAction()}return;
    }
    if(!paused&&sailing&&!sailing.free&&k!=='escape'){
      if(!e.repeat&&[' ','e'].includes(k)){arrive();dirty=true}
      return;
    }
    if(chartOpen){if(!e.repeat&&(k==='q'||k==='escape'))mapPanel(false);return}
    if(k==='escape'){
      if(e.repeat)return;
      if(dialogue||fishGame)cancelEvent();else setPaused(!paused);return;
    }
    if(dialogue||fishGame){
      if(!e.repeat&&['e','enter',' '].includes(k))interact();
      return;
    }
    if(!paused&&k==='q'){if(!e.repeat)mapPanel(true);return}
    if(!paused&&k==='shift'){keys.add(k);return}
    if(!paused&&k==='e'){if(!e.repeat){clearKeys();setOrbit(false);interact()}return}
    if(!paused&&(k===' '||k==='f')){if(!e.repeat)heroAction(k);return}
    if(['w','a','s','d'].includes(k)){
      e.preventDefault();
      if(!paused){
        if(!e.repeat)taps.add(k);
        keys.add(k);if(orbiting)setOrbit(false);
      }
      return;
    }
    if(e.target.tagName==='BUTTON'&&(k===' '||k==='enter'))return;
    if(['arrowup','arrowdown','arrowleft','arrowright','-','=','+'].includes(k)){
      e.preventDefault();keys.add(k);setOrbit(false);return;
    }
    if(e.repeat)return;

    if(k==='o')byID('orbit').click();
    if(k==='c')portrait();
    if(k==='h'&&sailing)return;
    if(k==='h'){if(room)exitRoom(true);clearKeys();petTime=airTime=actionClock=0;respawn();reset();syncUI()}
    if(k==='r'||k==='home')reset();
    if(k==='p')save();
  });
  window.addEventListener('keyup',e=>keys.delete(keyName(e)));
  const release=()=>{clearKeys();pointers.clear();hero.vx=hero.vz=0;last=performance.now()};
  window.addEventListener('blur',release);
  document.addEventListener('visibilitychange',release);
  window.addEventListener('resize',()=>{neutral();pointers.clear();panX=panY=0;resize();draw(time)});
  /* FPS TEST */
  function loop(now){
    requestAnimationFrame(loop);
    refreshPad();
    if(lifePanel.open){last=now;return}
    if(chartOpen||ledger||timetable){last=now;return}
    const elapsed=now-last;
    if(elapsed<1000/32&&!dirty&&!keys.size&&!taps.size&&!orbiting)return;
    last=now;
    const dt=clamp(elapsed/1000,0,.1);
    if(!paused){
      time=(time+dt)%16;
      if(orbiting&&!sailing)turn(dt*TAU/(testingFPS?3:42),0);
    }
    if(keys.size){
      const dx=keys.has('arrowright')-keys.has('arrowleft'),dy=keys.has('arrowdown')-keys.has('arrowup');
      if(dx||dy)turn(dx*dt*1.24,dy*dt*.76);
      if(keys.has('-'))magnify(exp(-dt));if(keys.has('=')||keys.has('+'))magnify(exp(dt));
    }
    if(paused&&!dirty)return;
    if(!paused){
      const x=hero.x,z=hero.z,cx=cat.x,cz=cat.z;
      tickGame(dt,time,held('d')-held('a')+pad.x,held('s')-held('w')+pad.y,held('shift')||pad.run);
      if(dt>0)taps.clear();
      if((!room||followPair||zoom>1.1)&&(x!==hero.x||z!==hero.z||cx!==cat.x||cz!==cat.z))dirty=true;
    }
    if(insideDirty){insideDirty=false;dirty=true;setOrbit(false)}
    if(preparedLight!==lightVersion||!room&&preparedSky!==skyVersion)dirty=true;
    if(dirty){
      dirty=false;
      if(camera(!paused&&!room&&performance.now()<rotateUntil))return;
    }
    if(!projectionPool.busy())draw(time);
  }
  setTimeout(()=>projectionPool.start(view=>useProjection(view,time),()=>{lastView=undefined;dirty=true}),300);
  if(location.hash==='#check'){
    window.chartView=(a,d,k)=>{yaw=a;tilt=d;zoom=k;insideDirty=dirty=true};
    window.inspectGame=()=>({tales,loaded:[...southModels.keys()],life,yaw,zoom,threads:projectionPool.stats(),clock,timetable,folk:folk.map(({name,x,z,active,activity})=>({name,x,z,active,activity})),hero,cat,room,voyage,bag,ledger,dashBuff,catchBuff,sleeping,fishGame,sailing,boarding,chartOpen,paused,festival,petTime,dialogue:!!dialogue,audio:studio.status()});
    window.visit=(x,z)=>{clearKeys();respawn();hero.x=x;hero.z=z;cat.x=x+13;cat.z=z+2;hasWalked=true;dirty=true;syncUI()};
  }
  requestAnimationFrame(loop);
}
