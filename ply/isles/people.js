import {createStage,createVolume,drawVolumeInverse,makeLight,applyOutlines,rotZXY} from 'ply2d';
import {remember} from './entry.js';
import {color} from '../models.js';

const names=['captain','apricot','angler','keeper','postman','xiaoman','tea-maker','fishmonger','weaver'];
const ink=0x281e36,coal=0x192e46,paper=0xffefc3,brassPin=0xffbc48,berry=0xe54235;
const stage=createStage(68,80),outline={outlineCol:0xff301828,creaseCol:0xff391e38,creaseDepth:4};
const figures=[];
function carve(n,blink){
  const {id,hair,coat,trim}=n,skin=id===2?0xe6a16b:0xffc68f;
  const low=shade(coat,.66),bright=shade(coat,1.34),gloss=mix(hair,paper,.26),boot=0x73333a;
  const girl=[1,3,6,8].includes(id),vendor=id>=6;
  const pose=createVolume(41,39,57);
  function piece(rx,ry,lo,hi,X,Y,H,paint){
    const b=createVolume(2*rx+1,2*ry+1,hi-lo+1);
    const o={line:Stack.prototype.line,ball:Stack.prototype.ball,box:Stack.prototype.box,
      put(x,z,h,c){
        x=round(x);z=round(z);h=round(h);
        const p=color(c);b.set(rx+x,ry+z,h-lo,p);
        if(!blink)pose.set(20+X+x,19+Y+z,H+h,p);
      }};
    paint(o);
    return {vol:b.build({name:names[id],normals:true}),origin:[rx,ry,-lo],X,Y,H};
  }
  function medal(o,x,y,h,c){
    o.box(x-2,y,h,5,1,1,c);o.box(x,y,h-2,1,1,5,c);o.put(x,y+1,h,paper);
  }
  const core=piece(19,16,9,55,0,0,0,o=>{
    // Rounded coat and continuous high collar, with the hair falling over the nape.
    for(let k=11;k<=29;k++){
      const r=7+max(0,18-k)*(girl?.4:.17);
      o.ball(0,0,k,r,6,1,k===11?low:k===12?trim:k===17?ink:coat);
    }
    o.box(-5,5,13,11,2,11,vendor?paper:coat);
    for(let s of [-1,1]){
      o.line(s*6,4,27,s*2,6,21,trim,1.3);
      o.box(s*4-1,6,14,4,1,2,vendor?trim:low);
      if(id===0)o.box(s*3,7,18,1,1,5,low);
    }
    for(let h=18;h<25;h+=3)o.box(-1,7,h,2,1,2,vendor?coat:brassPin);
    o.ball(0,0,28,9,8,4,low);o.ball(0,1,29,9,8,3,trim);
    if(id===4||id===2||id===5){
      o.line(-6,5,28,7,7,15,0x773438,1.3);
      o.box(4,2,12,7,6,8,0xac4d28);o.box(4,3,17,7,6,3,0xe28439);o.box(6,9,16,2,1,3,brassPin);
      o.box(-5,-9,15,11,5,10,id===5?berry:0x97442a);o.box(-5,-10,21,11,1,3,trim);
    }else{
      o.box(-5,-6,16,11,2,3,low);o.box(-2,-7,16,5,1,3,trim);
      if(girl)for(let s of [-1,1])o.ball(s*3,-7,18,3,2,3,trim);
    }
    o.ball(0,-1,39,11,10,11,hair);o.ball(0,3,37,10,8,9,skin);
    for(let s of [-1,1]){
      o.ball(10*s,2,36,1.7,2,3,skin);
      o.ball(9*s,5,40,2,3,id===8?7:5,hair);
      o.box(s*4-1,10,blink?36:35,2,1,blink?1:4,ink);
      if(!blink)o.put(4*s,11,38,paper);
      o.box(6*s-1,9,34,3,1,1,0xf28667);
      if(girl)o.ball(10*s,4,33,1.2,1.2,1.6,brassPin);
      if(id===3||id===8)o.ball(s*6,-5,31,5,5,8,hair);
    }
    o.box(-1,11,33,3,1,1,0x9e433e);
    for(let j=-2;j<=2;j++){
      const x=j*3;
      o.ball(x,8,43+(j===-1?-1:0),3.3,2.3,j===1?4:3,hair);
      o.put(x,10,44,gloss);
    }
    if(id===0||id===2){
      o.ball(0,7,32,8,4,id===2?5:3,hair);
      for(let s of [-1,1])o.ball(s*3,11,33,3,1,1.6,gloss);
      o.box(-1,12,34,3,1,2,skin);
    }
    if(id===0||id===4){
      const cap=id===0?paper:bright;
      o.ball(0,1,47,13,12,6,cap);o.box(-9,7,43,19,5,3,coal);
      o.ball(0,10,43,10,5,1.3,coal);o.box(-7,13,43,15,1,1,brassPin);
      medal(o,0,13,47,brassPin);
      if(id===4){o.box(-4,13,46,9,1,5,paper);for(let i=-3;i<=3;i++)o.put(i,14,47+abs(i),berry)}
    }else if(id===2){
      for(let i=0;i<9;i++){
        let r=17-i*1.33;
        o.ball(0,0,44+i,r,r*.86,1,i===0?0x9b4824:i===5?berry:i%2?trim:brassPin);
      }
      o.ball(0,0,52,4,4,1.5,trim);
    }else if(id===1||id===5){
      for(let s of [-1,1]){
        const y=id===1?-3:0;
        o.ball(s*10,y,45,5,5,5,hair);o.box(s*10-3,y+4,44,7,2,2,berry);
        medal(o,s*10,y+6,45,trim);
      }
      if(id===5){o.ball(0,0,47,10,10,4,trim);o.ball(0,0,51,3,3,3,berry)}
    }else if(id===3||id===6){
      o.ball(-2,0,47,12,11,6,coat);o.ball(-3,0,50,10,9,4,bright);
      o.ball(-4,0,53,2,2,2,trim);o.box(-9,9,44,18,2,2,trim);
      medal(o,6,10,47,brassPin);
      if(id===3)o.ball(-8,-7,36,4,5,9,hair);
    }else{
      o.ball(0,0,47,10,10,4,hair);o.ball(0,0,45,12,11,2.3,trim);
      o.ball(7,5,46,4,5,4,coat);medal(o,7,10,46,brassPin);
      if(id===8)o.ball(0,-7,48,7,7,7,hair);
      else for(let s of [-1,1])o.ball(s*4,-10,45,4,4,3,trim);
    }
  });
  if(blink)return core;
  const limbs=[];
  for(let s of [-1,1]){
    limbs.push({...piece(3,6,-13,1,4*s,0,13,o=>{
      o.box(-2,-2,-10,5,5,12,coal);o.box(-2,-2,-8,5,5,2,trim);
      o.box(-3,-3,-13,7,9,5,boot);o.box(-3,-3,-13,7,9,1,ink);o.box(-2,4,-10,5,2,2,0xcc6938);
    }),s});
    limbs.push({...piece(4,4,-13,4,9*s,0,24,o=>{
      o.ball(0,0,-3,3.8,3.8,7,coat);o.ball(0,0,0,4,4,3,bright);
      o.ball(0,0,-10,3,3,3,skin);o.box(-3,-3,-8,7,7,2,trim);
    }),s,arm:true});
  }
  remember(pose.build({name:names[id],normals:false}));
  return {limbs,body:[core,carve(n,true)]};
}
export function prepare(folk){for(const n of folk)figures[n.id]=carve(n,false)}
function pose(n,t,angle,pitch,lift,flip,wave,blink){
  const {limbs,body}=figures[n.id],A=cos(angle),B=sin(angle);
  const ctx={originX:34,originY:flip?12:67,squash:pitch,lift:flip?-lift:lift,
    light:makeLight([-.54,.58,.91],pitch,{ambient:1.02})};
  ctx.light.cosE=lift;ctx.light.sinE=flip?-pitch:pitch;
  stage.clear(0);
  const step=n.walk?sin(TAU*n.phase):0;
  function part({vol,origin:[x,y,z],X,Y,H},rx,ry,id){
    const M=rotZXY(angle,rx,ry);
    drawVolumeInverse(stage,vol,{M,partId:id,bx:X*A-Y*B-M[0]*x-M[1]*y-M[2]*z,
      by:Y*A+X*B-M[3]*x-M[4]*y-M[5]*z,bz:H-M[6]*x-M[7]*y-M[8]*z},ctx);
  }
  part(body[+blink],0,0,1);
  const salute=wave?sin(PI*((t+n.id*1.63)%4)/.85):0;
  for(const p of limbs){
    const raise=p.arm&&p.s===1?salute:0;
    part(p,(p.arm?-.46:.39)*step*p.s+raise*.4,-p.s*raise*(2.23+.25*sin(21*t)),p.arm?3:2);
  }
  applyOutlines(stage,outline);
  return ctx.originY;
}
export function portrait(n,pen){
  pose({...n,walk:false},0,.12,.1,.995,false,false,false);
  const img=pen.createImageData(33,40),out=new Uint32Array(img.data.buffer);
  for(let j=0;j<40;j++)for(let i=0;i<33;i++)out[i+j*33]=stage.buf32[(11+j)*68+18+i];
  pen.putImageData(img,0,0);
}
export function resident(n,t,h,wave,blink){
  const unit=n.id===5?.57:.715,size=unit*scale,inv=1/size;
  for(let pass=0;pass<2;pass++){
    const [X,Y,D]=project(n.x,n.z,pass?-h:h);
    // Test the padded reflection against the actual front buffer. The
    // background cache can come from a worker, so its local water grid
    // isn't necessarily available. Include the maximum wave displacement.
    if(pass&&(Y-17*size>=H||covered(depth,W,
      max(0,floor(X-27*size-22)),min(W-1,ceil(X+27*size+22)),
      max(0,floor(Y-17*size-18)),min(H-1,ceil(Y+62*size+18)),-1e4)))continue;
    if(!pass&&covered(depth,W,max(0,floor(X-26*size)),min(W-1,ceil(X+26*size)),
      max(0,floor(Y-62*size)),min(H-1,ceil(Y+17*size)),D+65*unit))continue;
    const cy=pose(n,t,yaw-n.facing,st,ct,pass,wave,blink);
    const target=pass?mirror:pixels,buf=pass?mirrorDepth:depth,Z=stage.zBuf;
    const x=round(X),y=round(Y);
    const left=max(0,ceil(x+(stage.dirtyX0-34.5)*size)),right=min(W,ceil(x+(stage.dirtyX1-33.5)*size));
    const top=max(0,ceil(y+(stage.dirtyY0-cy-.5)*size)),bottom=min(H,ceil(y+(stage.dirtyY1-cy+.5)*size));
    for(let j=top;j<bottom;j++){
      const a=(cy+round((j-y)*inv))*68+34;
      for(let i=left;i<right;i++){
        const u=a+round((i-x)*inv),c=stage.buf32[u];if(!c)continue;
        let z=Z[u];if(z< -1e4)z=max(Z[u-1],Z[u+1],Z[u-68],Z[u+68])-.5;
        const k=i+j*W,d=D+unit*z;
        if(d>=buf[k]){buf[k]=d;target[k]=c}
      }
    }
  }
}
