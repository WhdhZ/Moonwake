// The unit of construction is one inked pixel on a horizontal sprite.
// x goes along the pier, z goes out to sea, h counts slices from sea level.
const {sin,cos,abs,min,max,round,floor,ceil,sqrt,hypot,PI,exp,pow}=Math, TAU=PI*2;
const clamp=(v,l=0,r=1)=>min(r,max(l,v)), lerp=(a,b,t)=>a+(b-a)*t;
function seed(n){
  return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296};
}
const rnd=seed(196820);
const ri=(a,b)=>a+floor(rnd()*(b-a+1)), pick=a=>a[floor(rnd()*a.length)];
function hash(x,y=0,z=0){
  let v=Math.imul(x,2137868723)^Math.imul(y,1540483477)^Math.imul(z,1013904223);
  v=Math.imul(v^(v>>>16),0x45d9f3b); v=Math.imul(v^(v>>>16),0x45d9f3b);
  return ((v^(v>>>16))>>>0)/4294967296;
}
const red=c=>c>>16&255, grn=c=>c>>8&255, blu=c=>c&255;
const rgb=(r,g,b)=>clamp(r,0,255)<<16|clamp(g,0,255)<<8|clamp(b,0,255);
const mix=(a,b,t)=>rgb(lerp(red(a),red(b),t),lerp(grn(a),grn(b),t),lerp(blu(a),blu(b),t));
const shade=(c,v)=>rgb(red(c)*v,grn(c)*v,blu(c)*v);
const lit=c=>c|0x1000000; // direct light and painted sprites
const pack=c=>0xff000000|(c&255)<<16|(c&65280)|(c>>16&255);
const ink=(r,g,b)=>0xff000000|clamp(b,0,255)<<16|clamp(g,0,255)<<8|clamp(r,0,255);
const unpack=c=>(c>>16&255)|(c&65280)|(c&255)<<16;
class Stack{
  constructor(x0,x1,z0,z1,h0,h1){
    this.x=x0;this.z=z0;this.h=h0;this.w=x1-x0+1;this.d=z1-z0+1;
    this.n=h1-h0+1;this.area=this.w*this.d;
    this.layers=Array.from({length:this.n},()=>null);
    this.lamps=[];this.flares=[];
  }
  put(x,z,h,c){
    let i=round(x)-this.x,j=round(z)-this.z,k=round(h)-this.h;
    if(i<0||i>=this.w||j<0||j>=this.d||k<0||k>=this.n)return;
    (this.layers[k]??=new Uint32Array(this.area))[i+j*this.w]=c;
  }
  get(x,z,h){
    let i=round(x)-this.x,j=round(z)-this.z;
    if(i<0||i>=this.w||j<0||j>=this.d)return 0;
    return this.layers[round(h)-this.h]?.[i+j*this.w]||0;
  }
  box(x,z,h,w,d,n,c){
    for(let k=0;k<n;k++)for(let j=0;j<d;j++)for(let i=0;i<w;i++)
      this.put(x+i,z+j,h+k,typeof c==='function'?c(i,j,k):c);
  }
  line(x,z,h,X,Z,H,c,r=0){
    const n=max(1,ceil(max(abs(X-x),abs(Z-z),abs(H-h))*1.5));
    for(let i=0;i<=n;i++){
      let a=lerp(x,X,i/n),b=lerp(z,Z,i/n),l=lerp(h,H,i/n);
      if(r)this.ball(a,b,l,r,r,r,c);
      else this.put(a,b,l,c);
    }
  }
  ball(x,z,h,w,d,n,c){
    for(let k=ceil(h-n);k<=h+n;k++)for(let j=ceil(z-d);j<=z+d;j++)for(let i=ceil(x-w);i<=x+w;i++)
      if(((i-x)/w)**2+((j-z)/d)**2+((k-h)/n)**2<=1)
        this.put(i,j,k,typeof c==='function'?c(i,j,k):c);
  }
  lamp(x,z,h,r,power=1,flare=0,glow=0xff7020,fall=1){
    if(power)this.lamps.push({x,z,h,r,power,fall});
    if(flare)this.flares.push({x,z,h,r:flare,color:glow});
  }
  // Exposed pixels retain their slice number. Local light and ambient
  // occlusion are baked once so camera motion never repaints the artwork.
  finish(flat=false,area=0){
    const {x:X,z:Z,h:H,w,d,n,layers:L,area:A,lamps}=this;
    const heights=new Int16Array(A).fill(-1024),blank=new Uint32Array(A);
    let count=0;
    for(let k=0;k<n;k++){
      const row=L[k];if(!row)continue;
      for(let j=0;j<A;j++)if(row[j]){heights[j]=k;count++}
    }
    const out=new Int32Array(count*7),mask=new Uint8Array(count);
    const pigment=area?new Uint32Array(count):null,cast=area===1?sunCast(heights,w,d):null;
    let ptr=0;
    for(let k=0;k<n;k++){
      const layer=L[k];if(!layer)continue;
      const up=L[k+1]||blank,down=L[k-1]||blank,h=H+k;
      const lights=lamps.filter(l=>abs(l.h-h)<l.r);
      for(let idx=0;idx<A;idx++){
        let c=layer[idx];if(!c)continue;
        const i=idx%w, j=idx/w|0, x=X+i,z=Z+j;
        const top=!up[idx],bot=!down[idx], l=!i||!layer[idx-1],r=i===w-1||!layer[idx+1],
          b=!j||!layer[idx-w],f=j===d-1||!layer[idx+w];
        if(!(top||bot||f||b||l||r))continue;
        mask[ptr/7]=top|bot<<1|l<<2|r<<3|b<<4|f<<5;
        out[ptr++]=x;out[ptr++]=z;out[ptr++]=h;
        if(c&0x1000000){
          if(area)pigment[(ptr-3)/7]=tintMaterial(c,area,idx,k,cast,1);
          out[ptr++]=pack(c);out[ptr++]=pack(c);out[ptr++]=pack(c);out[ptr++]=pack(c);
          continue;
        }
        if(flat){
          out[ptr++]=pack(c);out[ptr++]=pack(shade(c,.64));out[ptr++]=pack(shade(c,.87));out[ptr++]=pack(shade(c,.58));
          continue;
        }
        let lamp=0;
        for(let a=0;a<lights.length;a++){
          const light=lights[a],v=((x-light.x)**2+(z-light.z)**2+(h-light.h)**2*light.fall)/(light.r**2);
          if(v<1)lamp+=light.power*(1-v)**3;
        }
        const rr=red(c),gg=grn(c),bb=blu(c);
        let oc=0,sky=1;
        if(top){
          for(let t=1;t<13;t*=3){
            const scale=t===1?.083:t===3?.068:.05;
            const roof=L[k+t]||blank, off=t*w;
            if(roof[idx-t])oc+=scale;
            if(roof[idx+t])oc+=scale;
            if(roof[idx-off])oc+=scale;
            if(roof[idx+off])oc+=scale;
          }
          if(heights[idx-3-w*2]>k+4)sky-=.10;
          if(heights[idx-10-w*6]>k+10)sky-=.14;
          if(heights[idx-23-w*14]>k+20)sky-=.14;
          if(heights[idx]>k+2)sky-=.2;
        }
        const ao=max(.35,sky-oc);
        if(area===1)pigment[(ptr-3)/7]=tintMaterial(c,area,idx,k,cast,ao);
        const edge=(l&&top?1:0)+(top&&b?.35:0);
        let usable=lamp*(.27+min(1,(rr+gg+bb)/265))*(1-.55*oc);
        let fire=1-exp(-usable*.78);
        let hot=fire*(96+rr*.84),warm=(fire*.66+fire*fire*.34)*(44+gg*.76),cool=fire*(7-bb*.22)+fire**3*20;
        const ambient=up[idx]?((up[idx+1]&&up[idx+w])?.72:.93):1;
        const sx=(l&&!r?.93:.64)*ambient,sz=(f?.81:.72)*ambient;
        out[ptr++]=ink(rr*ao+edge*6+hot,gg*ao+edge*13+warm,bb*ao+edge*16+cool);
        out[ptr++]=ink(rr*sx+hot*.90,gg*sx+warm*.88,bb*sx*1.12+4+cool);
        out[ptr++]=ink(rr*sz+hot,gg*sz+warm,bb*sz*1.08+2+cool);
        out[ptr++]=ink(rr*.36+hot*.56,gg*.42+warm*.52,bb*.54+5+cool);
      }
    }
    this.pigment=pigment;
    this.data=out.slice(0,ptr);this.face=mask.slice(0,ptr/7);this.layers=null;
    return this;
  }
}

const canvas=document.querySelector('canvas'), ctx=canvas.getContext('2d',{alpha:false});
let W,H,N,frame,pixels,depth,mirror,mirrorDepth,fixedColor,fixedDepth,fixedMirror,fixedMirrorDepth;
const homeYaw=.29,homePitch=.419;
let yaw=homeYaw,tilt=homePitch,scale=1,ca,sa,ct,st,ox,oy,seaLine;
function project(x,z,h){
  const d=x*sa+z*ca;
  return [ox+(x*ca-z*sa)*scale,oy+(d*st-h*ct)*scale,d*ct+h*st];
}
// Rasterise a rotated column exactly at the pixel centres. Its projected
// cross section determines which texels belong to the top and the cut edges.
function stamp(model,px=0,pz=0,ph=0,angle=0,reflect=false,stretch=1,bias=0,unit=1){
  const target=reflect?mirror:pixels,buf=reflect?mirrorDepth:depth;
  const C=cos(yaw+angle),S=sin(yaw+angle),co=max(abs(C),.00001),si=max(abs(S),.00001);
  const u0=scale*(px*ca-pz*sa)+ox,d0=px*sa+pz*ca;
  const v0=oy+(d0*st-ph*ct*(reflect?-1:1))*scale;
  const size=scale*unit,a=size*C,b=size*S,p=st*size,q=ct*size*stretch*(reflect?-1:1),dy=abs(q)*.50001;
  const hw=(co+si)*size*.5,k=si/co,m=co/si,inv=1/size,halfZ=.5/co,halfX=.5/si;
  const orient=C*S>=0?1:-1, data=model.data;
  const mask=(reflect?2:1)|(S>0?8:4)|(C>0?32:16),faces=model.face;
  for(let j=0,g=0;j<data.length;j+=7,g++){
    if(!(faces[g]&mask))continue;
    const x=data[j],z=data[j+1],h=data[j+2];
    const u=u0+x*a-z*b;
    if(u+hw<0||u-hw>=W)continue;
    const d=x*S+z*C;
    const v=v0+d*p-h*q;
    if(v<-2*scale||v>H+scale*2)continue;
    const key=(d*unit+d0)*ct+(ph+h*stretch*unit)*(reflect?-st:st)+bias*unit;
    for(let col=ceil(u-hw);col<=u+hw;col++){
      if(col<0||col>=W)continue;
      const t=(col-u)*orient*inv;
      const dx=halfX-t*m, dz=halfZ+t*k;
      const far=max(-halfX-t*m,-halfZ+t*k);
      const front=v+min(dx,dz)*p;
      const cap=front-dy,end=min(H-1,floor(front+dy+.00001));
      for(let y=max(0,ceil(v+far*p-dy));y<=end;y++){
        const idx=y*W+col;
        if(key<buf[idx])continue;
        buf[idx]=key;
        target[idx]=data[j+(y<cap?(reflect?6:3):(dx<dz?4:5))];
      }
    }
  }
}
function pixel(x,y,c,alpha=1){
  x=round(x);y=round(y);if(x<0||x>=W||y<0||y>=H)return;
  const i=y*W+x;
  pixels[i]=alpha>=1?pack(c):pack(mix(unpack(pixels[i]),c,alpha));
}
function beam(x,y,r,c,intensity=1){
  if(r<=0)return;
  if(x+r<0||x-r>=W||y+r<0||y-r>=H)return;
  const R=red(c)*intensity,G=grn(c)*intensity,B=blu(c)*intensity;
  for(let j=max(0,ceil(y-r));j<=min(H-1,y+r);j++){
    const dy=(j-y)**2;
    for(let i=max(0,ceil(x-r));i<=min(W-1,x+r);i++){
      const d=(dy+(x-i)**2)/(r*r);if(d>=1)continue;
      const w=1-d,a=w*w*w/(1+7*d),k=i+j*W,v=pixels[k];
      pixels[k]=ink((v&255)+R*a,(v>>8&255)+G*a,(v>>16&255)+B*a);
    }
  }
}
function flares(model,time,x=0,z=0,h=0,rot=0){
  const lamp=room?1-.21*clock.dayLight:clamp(1.07-clock.dayLight*1.29);
  if(!lamp)return;
  let n=0;
  for(let l of model.flares){
    const [u,v,d]=project(x+l.x*cos(rot)-l.z*sin(rot),z+l.z*cos(rot)+l.x*sin(rot),h+l.h);
    if(depth[round(v)*W+round(u)]>d+5)continue;
    beam(u,v,l.r*scale,l.color,lamp*(.42+.035*sin(time*TAU/4+n++)+.02*cos(time*TAU*2+n)));
  }
}
