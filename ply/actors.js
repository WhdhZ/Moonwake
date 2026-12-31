import {createStage, drawVolumeInverse, makeLight, applyOutlines, rotZXY} from 'ply2d';
import {models} from './models.js';

// Reuse local depth surfaces. The model's pose is evaluated continuously in
// world space, independent of screen pixel size and of the camera bearing.
let parts;
const damage=[0,0,0,0];
const traveller=createStage(100,102), kitten=createStage(62,66);
const outlines={outlineCol:0xff301828,creaseCol:0xff391e38,creaseDepth:4};
function drawActor(stage,actor,time,animal,reflectSea){
  const facing=actor.facing??heading;
  const x=actor.x,y=actor.z,h=28+(actor.rise||0)+(actor.jump||0);
  const unit=reflectSea?(animal?.625:.585):1;
  const rel=yaw-facing,A=cos(rel),B=sin(rel),w=stage.aw;
  const run=actor.motion||0,p=actor.phase||0,S=sin(TAU*p),C=cos(TAU*p);
  const u=w/2,v=stage.ah-22,light=makeLight([-.54,.58,.91],st,{ambient:1.01+.018*clock.dayLight});
  const ctx={originX:u,originY:v,squash:st,lift:ct,light};
  function joint(m,i,j,k,id,turn=0,pitch=0,roll=0,length=1){
    const M=rotZXY(rel+turn,pitch,roll);
    if(length!==1){M[2]*=length;M[5]*=length;M[8]*=length}
    const [a,b,c]=m.origin;
    drawVolumeInverse(stage,m.vol,{
      M,bx:i*A-j*B-M[0]*a-M[1]*b-M[2]*c,
      by:j*A+i*B-M[3]*a-M[4]*b-M[5]*c,bz:k-M[6]*a-M[7]*b-M[8]*c,partId:id
    },ctx);
  }
  function person(){
    const crouch=actor.crouch||0,wave=actor.wave||0;
    const lift=1.8+.52*sin(TAU*time/4)*(1-run)+1.8*S*S*run-7.6*crouch;
    const sw=S*run*.95,lean=1.3*run+3*crouch;
    const turn=facing-(actor.look??facing);
    const cloth=parts.scarves[bag.scarf]||parts.scarves[0];
    const handed=B<0?-1:1;
    for(const sign of [-1,1]){
      const stridePose=stride(p,run,sign),z=stridePose.advance,up=stridePose.lift;
      const foot=sign*4.6,legLength=10+lift-up;
      joint(parts.leg,foot,0,14+lift,2,0,Math.atan2(z,legLength),0,hypot(z,legLength)/11);
      joint(parts.boot,foot,z,up,3,0,-up*.046);
      const salute=handed===sign?wave:0;
      joint(parts.sleeve,sw+sign*10.7,lean,25+lift,sign+7,0,.09-.7*sign*C*run+salute*.55,
        -sign*(.09+salute*(1.93+.20*sin(14*time))));
    }
    joint(parts.coat,sw,lean,lift,1,run*C*.07);
    joint(parts.bag,sw,lean-10,19+lift,4,run*C*.07);
    let sx=sw+9,sy=lean-6,sz=29+lift;
    for(let j=0;j<3;j++){
      const turn=-.7-run*.39+.21*sin(4.71*time-j*.9);
      const rise=.21*cos(time*6.28-j*1.47)+.04;
      const dx=cos(turn)*cos(rise)*4.6,dy=sin(turn)*cos(rise)*4.6,dh=sin(rise)*4.6;
      joint(cloth.stream[j],sx+dx,sy+dy,sz+dh,9,turn,0,-rise);
      sx+=dx*2;sy+=dy*2;sz+=dh*2;
    }
    joint(parts.hood[+((time+.64)%4<.13)],sw,lean+1,31+lift,5,turn,.013-.28*crouch,-sw*.024);
    joint(cloth.collar,sw,lean+2,29+lift,9);
  }
  function pet(){
    const walk=run>.15,blink=(!!sleeping||!!cat.nap)&&!walk||(time+1.43)%4<.17;
    const b=walk?1.2*S*S*run:.36*sin(time*PI);
    const n=walk?7:1.9;
    joint(parts.chest[+walk],0,walk?0:-1.8,walk?8+b:7+b,11);
    for(let i=0;i<10;i++){
      const f=i/9,t=time*PI;
      const x=walk?sin(2*f+t)*4*f:2+f*(10+1.2*sin(t));
      const y=walk?-7-8*sin(f*1.96):-3-f*7+f*cos(t);
      const z=walk?8+b+12*f+1.5*f*cos(t):2.5+f*f*f*(6+2*sin(t));
      joint(parts.tail[i>7?3:i>5?2:i>3?1:i>1?0:1],x,y,z,12);
    }
    for(const end of [-1,1])for(const s of [-1,1]){
      if(!walk&&end<0)continue;
      const phase=(p+(s===end?0:.5)+(end===1?0:.085))%1;
      const reach=walk?cos(TAU*phase)*3.7*run:0;
      const up=walk?2.4*max(0,-sin(TAU*phase))*run:0;
      joint(parts.paw,3*s,walk?end*5.6+reach:3.7,up,13,0,.12*reach);
    }
    joint(parts.collar,0,n,10+b,14);
    joint(parts.cat[+blink],0,n+.6,15.6+b,15,.105*sin(time*PI/2),.025+.07*cos(time*PI),.04*sin(time*PI));
  }
  for(let pass=0;pass<=(reflectSea&&!room?1:0);pass++){
    const [X,Y,D]=project(x,y,pass?-h:h),size=unit*scale;
    if(X+w*size/2<0||X-w*size/2>=W||Y+(pass?stage.ah:22)*size<0||Y-(pass?22:v)*size>=H)continue;
    stage.clear(0);
    ctx.lift=pass?-ct:ct;light.sinE=pass?-st:st;light.cosE=ct;
    if(pass)ctx.originY=22;
    if(animal)pet();else person();
    applyOutlines(stage,outlines);
    const target=pass?mirror:pixels,buffer=pass?mirrorDepth:depth;
    const x0=round(X),y0=round(Y),src=stage.buf32,Z=stage.zBuf,inv=1/size;
    const l=max(0,ceil(x0+(stage.dirtyX0-u-.5)*size)),r=min(W,ceil(x0+(stage.dirtyX1-u+.5)*size));
    const top=max(0,ceil(y0+(stage.dirtyY0-ctx.originY-.5)*size)),bottom=min(H,ceil(y0+(stage.dirtyY1-ctx.originY+.5)*size));
    if(!pass){
      damage[0]=min(damage[0],l);damage[1]=min(damage[1],top);
      damage[2]=max(damage[2],r);damage[3]=max(damage[3],bottom);
    }
    for(let j=top;j<bottom;j++){
      const offset=(ctx.originY+round((j-y0)*inv))*w+u;
      for(let i=l;i<r;i++){
        const pos=offset+round((i-x0)*inv);
        if(!src[pos])continue;
        let z=Z[pos];
        if(z< -1e4)z=max(Z[pos-1],Z[pos+1],Z[pos+w],Z[pos-w])-.5;
        const key=D+z*unit,k=i+j*W;
        if(key>=buffer[k]){buffer[k]=key;target[k]=src[pos]}
      }
    }
  }
}
export function draw(t,a,b,reflectSea){
  parts??=models(wool);
  damage[0]=W;damage[1]=H;damage[2]=damage[3]=0;
  drawActor(traveller,a,t,false,reflectSea);
  drawActor(kitten,b,t,true,reflectSea);
  return damage;
}
