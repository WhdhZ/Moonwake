// Spatially bucket the exposed texels of large stationary stacks. Small
// moving reliefs (people, boats etc.) keep the exact floating-point pass.
function partition(model){
  if(model.chunks)return;
  const bins=new Map(),data=model.data,faces=model.face;
  for(let i=0,k=0;i<faces.length;i++,k+=7){
    const key=((data[k]>>4)+64)*4096+((data[k+1]>>4)+32)*32+(data[k+2]>>4)+1;
    let b=bins.get(key);
    if(!b){b={count:0,key,mask:0,x0:15,x1:0,z0:15,z1:0,h0:15,h1:0};bins.set(key,b)}
    const x=data[k]&15,z=data[k+1]&15,h=data[k+2]&15;
    b.x0=min(x,b.x0);b.x1=max(x,b.x1);
    b.z0=min(z,b.z0);b.z1=max(z,b.z1);
    b.h0=min(h,b.h0);b.h1=max(h,b.h1);
    b.count++;b.mask|=faces[i];
  }
  let off=0;
  const blocks=[];
  for(const b of bins.values()){
    b.first=b.end=off;
    off+=b.count;
    const key=b.key;
    b.x=((key>>12)-64)*16+7.5;b.z=(((key>>5)&127)-32)*16+7.5;b.h=((key&31)-1)*16+7.5;
    // Keep the original origin for depth ordering and subpixel lookup.
    // Only the visibility tests use the tighter occupied voxel bounds.
    b.dx=(b.x1+b.x0-15)*.5;b.dz=(b.z1+b.z0-15)*.5;b.dh=(b.h1+b.h0-15)*.5;
    b.rx=(b.x1-b.x0)*.5+.7;b.rz=(b.z1-b.z0)*.5+.7;b.rh=(b.h1-b.h0)*.5+.7;
    b.near=0;blocks.push(b);
  }
  const body=terrainData(Int32Array,faces.length*5),mask=terrainData(Uint8Array,faces.length);
  for(let i=0,k=0;i<faces.length;i++,k+=7){
    const key=((data[k]>>4)+64)*4096+((data[k+1]>>4)+32)*32+(data[k+2]>>4)+1;
    const b=bins.get(key),j=b.end++;
    mask[j]=faces[i];const q=j*5;
    body[q]=((model.pigment?.[i]||0)<<12)|((data[k+2]&15)<<8)|((data[k+1]&15)<<4)|(data[k]&15);
    body[q+1]=data[k+3];body[q+2]=data[k+4];body[q+3]=data[k+5];body[q+4]=data[k+6];
  }
  model.pigment=null;model.data=body;model.face=mask;model.chunks=blocks;
}
// One table of footprints for a given angle and scale, shared by every
// tile. Only the projected centre and its depth vary from voxel to voxel.
// Relative coordinates inside any 16³ chunk have identical projections.
const basis=viewBuffer(Float64Array,4096*8,14*MiB);
const feet=viewBuffer(Int32Array,4097,65536),hits=viewBuffer(Int32Array,4096*150,131072);
let lastProjection='';
function footprints(){
  const key=[yaw,tilt,scale,W].join('/');
  if(key===lastProjection)return;
  lastProjection=key;
  for(let i=0;i<4096;i++){
    const x=(i&15)-7.5,z=(i>>4&15)-7.5,y=(i>>8)-7.5,d=x*sa+z*ca;
    const u=(x*ca-z*sa)*scale*64;
    for(let pass=0;pass<2;pass++){
      const j=i*4+pass*16384,h=pass?-y:y;
      basis[j]=u;basis[j+1]=(d*st-h*ct)*scale*64;basis[j+2]=d*ct+h*st;
    }
  }
  const c=max(abs(ca),.00001),s=max(abs(sa),.00001);
  const side=sa*ca>=0?1:-1,hw=(s+c)*scale*.5+.009;
  const dh=ct*scale*.5,p=st*scale;
  let at=0;
  for(let i=0;i<64;i++){
    const u=i/64,first=ceil(u-hw),last=floor(u+hw);
    const rows=[];
    for(let x=first;x<=last;x++){
      const off=(x-u)*side/scale;
      const nearX=(.5-off*c)/s,nearZ=(.5+off*s)/c;
      const far=max((-.5-off*c)/s,(-.5+off*s)/c)*p;
      const front=min(nearX,nearZ)*p;
      rows.push({x,lo:far-dh-.012,cap:front-dh,hi:front+dh+.012,face:nearX<nearZ?4:5});
    }
    for(let j=0;j<64;j++){
      const v=j/64;
      feet[i*64+j]=at;
      for(const {x,lo,cap,hi,face} of rows){
        for(let y=ceil(v+lo);y<=v+hi;y++)hits[at++]=((y*W+x)<<3)+(y<v+cap?3:face);
      }
    }
  }
  feet[4096]=at;
}
// Reject whole reflected blocks behind opaque shoreline. Expand by the
// largest water ripple, so the reflection never clips while waves move.
let waterCells=new Int32Array(0),waterW=0;
function waterMask(){
  const w=(W+15>>4)+1,h=(H+15>>4)+1;
  if(waterCells.length<w*h)waterCells=new Int32Array(w*h);
  waterW=w;
  for(let v=1;v<h;v++){
    let sum=0;
    const y0=(v-1)*16,y1=min(H,v*16);
    for(let u=1;u<w;u++){
      const x0=(u-1)*16,x1=min(W,u*16);
      seaTest:for(let y=y0;y<y1;y++){
        const line=(y-oy)*ct/scale-.2;
        for(let j=y*W+x0,end=y*W+x1;j<end;j++){
          if(depth[j]*st<=line){sum++;break seaTest}
        }
      }
      waterCells[v*w+u]=waterCells[(v-1)*w+u]+sum;
    }
  }
}
const sortDepth=(a,b)=>b.near-a.near;
function covered(zs,width,l,r,t,b,front){
  for(let y=t;y<=b;y++){
    const end=y*width+r;
    for(let i=y*width+l;i<=end;i++)if(zs[i]<front)return false;
  }
  return true;
}
function raster(model,reflect){
  const data=model.data,faces=model.face,blocks=model.chunks;
  const cols=reflect?mirror:pixels,zs=reflect?mirrorDepth:depth;
  const mask=(reflect?2:1)|(sa>0?8:4)|(ca>0?32:16);
  const a=ca*scale,b=sa*scale,p=st*scale,q=(reflect?-ct:ct)*scale;
  const bw=8.2*(abs(a)+abs(b)),bh=bw*st+abs(q)*8.2;
  const bound=ceil(scale*.77)+1,hh=reflect?-st:st,W0=W,H0=H;
  const amount=clock.exposure,bit=1<<clock.shadow;
  const fast=engine&&data.buffer===engine.memory.buffer&&faces.buffer===data.buffer&&cols.buffer===data.buffer;
  if(fast)engine.projection(cols.byteOffset,zs.byteOffset,data.byteOffset,faces.byteOffset,feet.byteOffset,hits.byteOffset,W,H,bound,mask,+reflect,basis.byteOffset+(reflect?131072:0),solarTable.byteOffset,amount,bit);
  if(!reflect){
    for(const b of blocks)b.near=(sa*b.x+ca*b.z)*ct+b.h*st;
    blocks.sort(sortDepth);
  }
  for(let j=0;j<blocks.length;j++){
    const block=blocks[j];
    if(!(block.mask&mask))continue;
    const u=ox+a*block.x-b*block.z;
    if(u+bw<0||u-bw>=W0)continue;
    const v=oy+(sa*block.x+ca*block.z)*p-block.h*q;
    if(v+bh<0||v-bh>=H0)continue;
    const cx=u+a*block.dx-b*block.dz;
    const cy=v+(sa*block.dx+ca*block.dz)*p-block.dh*q;
    const rx=abs(a)*block.rx+abs(b)*block.rz+.03;
    const ry=(abs(sa)*block.rx+abs(ca)*block.rz)*p+abs(q)*block.rh+.03;
    if(cx+rx<0||cx-rx>=W0||cy+ry<0||cy-ry>=H0)continue;
    if(reflect){
      const l=max(0,(cx-rx-14)>>4),r=min(waterW-1,(cx+rx+30)>>4);
      const top=max(0,(cy-ry-14)>>4)*waterW,bot=min((H0+15)>>4,(cy+ry+30)>>4)*waterW;
      if(waterCells[bot+r]-waterCells[bot+l]===waterCells[top+r]-waterCells[top+l])continue;
    }
    if(!reflect&&block.count>90){
      const front=block.near+((sa*block.dx+ca*block.dz)+abs(sa)*block.rx+abs(ca)*block.rz)*ct+(block.dh+block.rh)*st;
      if(covered(zs,W0,max(0,ceil(cx-rx)),min(W0-1,floor(cx+rx)),max(0,ceil(cy-ry)),min(H0-1,floor(cy+ry)),front))continue;
    }
    const end=block.end,U0=u*64+.5,V0=v*64+.5,D0=reflect?(sa*block.x+ca*block.z)*ct-block.h*st:block.near;
    if(fast){
      engine.block(block.first,end,+(u-bw>1&&v-bh>1&&u+bw<W0-1&&v+bh<H0-1),U0,V0,D0);
      continue;
    }
    for(let i=block.first;i<end;i++){
      if(!(faces[i]&mask))continue;
      const k=i*5,m=data[k],o=(m&4095)*4+(reflect?16384:0);
      const U=floor(U0+basis[o]),X=U>>6;
      if(X< -bound||X>=W0+bound)continue;
      const V=floor(V0+basis[o+1]),Y=V>>6;
      const pos=Y*W0+X,D=D0+basis[o+2],idx=((U&63)<<6)|(V&63);
      const stop=feet[idx+1];
      for(let at=feet[idx];at<stop;at++){
        const code=hits[at],j=pos+(code>>3);
        if(j<0||j>=zs.length||D<zs[j])continue;
        if((X<bound||X>=W0-bound)&&abs(j%W0-X)>bound)continue;
        zs[j]=D;
        const face=code&7;
        const f=reflect&&face===3?3:face-3;
        cols[j]=sunlight(data[k+1+f],m>>>12,f,amount,bit);
      }
    }
  }
}
function renderWorld(list,water=true){
  footprints();
  for(const model of list)raster(model,false);
  if(water){
    waterMask();
    for(const model of list)raster(model,true);
  }
}
