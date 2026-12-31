// The baseline terrain and sea kernels and memory offsets stay unchanged.
export {projection,block,water} from '../../tools/accelerate';

// Moving vessels retain floating point coordinates (including pitch,
// subpixel bobbing, and the separate reflected depth plane).
export function vessel(target:usize,buf:usize,data:usize,faces:usize,count:i32,
  mask:i32,W:i32,H:i32,u0:f64,v0:f64,d0:f64,ph:f64,C:f64,S:f64,
  scale:f64,ct:f64,st:f64,reflect:i32):void{
  const co=max(abs(C),.00001),si=max(abs(S),.00001);
  const a=scale*C,b=scale*S,p=st*scale,q=ct*scale*(reflect?-1.:1.),dy=abs(q)*.50001;
  const hw=(co+si)*scale*.5,k=si/co,m=co/si,inv=1./scale,halfZ=.5/co,halfX=.5/si;
  const sign=C*S>=0?inv:-inv,slope=reflect?-st:st;
  for(let g=0;g<count;g++,data+=28){
    if(!(load<u8>(faces+g)&mask))continue;
    const x=f64(load<i32>(data)),z=f64(load<i32>(data,4)),h=f64(load<i32>(data,8));
    const u=u0+x*a-z*b;
    if(u+hw<0||u-hw>=f64(W))continue;
    const d=x*S+z*C,v=v0+d*p-h*q;
    if(v< -2.*scale||v>f64(H)+scale*2.)continue;
    const key=(d+d0)*ct+(ph+h)*slope;
    for(let col=max(0,i32(Math.ceil(u-hw))),last=min(W-1,i32(Math.floor(u+hw)));col<=last;col++){
      const t=(f64(col)-u)*sign,dx=halfX-t*m,dz=halfZ+t*k;
      const far=max(-halfX-t*m,-halfZ+t*k);
      const front=v+min(dx,dz)*p,cap=front-dy;
      const end=min(H-1,i32(Math.floor(front+dy+.00001)));
      for(let y=max(0,i32(Math.ceil(v+far*p-dy)));y<=end;y++){
        const idx=(y*W+col)*4;
        if(key<f64(load<f32>(buf+idx)))continue;
        store<f32>(buf+idx,f32(key));
        const face=f64(y)<cap?(reflect?6:3):(dx<dz?4:5);
        store<u32>(target+idx,load<u32>(data+face*4));
      }
    }
  }
}
export function glow(target:usize,W:i32,H:i32,x:f64,y:f64,r:f64,R:f64,G:f64,B:f64):void{
  const left=max(0,i32(Math.ceil(x-r))),right=min(W-1,i32(Math.floor(x+r)));
  const top=max(0,i32(Math.ceil(y-r))),bottom=min(H-1,i32(Math.floor(y+r)));
  for(let j=top;j<=bottom;j++){
    const dy=(f64(j)-y)*(f64(j)-y);
    let ptr=target+(left+j*W)*4;
    for(let i=left;i<=right;i++,ptr+=4){
      const dx=x-f64(i),d=(dy+dx*dx)/(r*r);if(d>=1.)continue;
      const w=1.-d,a=w*w*w/(1.+7.*d),v=load<u32>(ptr);
      const rr=min(255,i32(f64(v&255)+R*a));
      const gg=min(255,i32(f64(v>>8&255)+G*a));
      const bb=min(255,i32(f64(v>>16&255)+B*a));
      store<u32>(ptr,0xff000000|rr|(gg<<8)|(bb<<16));
    }
  }
}
export function grade(px:usize,vin:usize,n:i32,light:i32,add:i32):void{
  for(let i=0;i<n;i++,px+=4,vin+=2){
    const v=load<u32>(px),k=(load<u16>(vin)*light)>>8;
    store<u32>(px,add+(((v&0xff00ff)*k>>>8)&0xff00ff)+(((v&0xff00)*k>>>8)&0xff00));
  }
}
