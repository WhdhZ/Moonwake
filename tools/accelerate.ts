// Optional WebAssembly implementation of the two inner loops in raster.js
// and bay.js. No allocator or imports. Pointers are byte offsets into
// the fixed arena that the JS compositor also uses as typed arrays.
let color:usize=0,depth:usize=0,data:usize=0,maskData:usize=0,offsets:usize=0,hits:usize=0;
let w:i32=0,size:i32=0,bound:i32=0,mask:i32=0,flip:i32=0;
let basis:usize=0,light:usize=0,sun:i32=0,bit:i32=0;
export function projection(C:usize,Z:usize,D:usize,F:usize,O:usize,H:usize,width:i32,height:i32,
  pad:i32,faceMask:i32,ref:i32,B:usize,L:usize,V:i32,S:i32):void{
  color=C;depth=Z;data=D;maskData=F;offsets=O;hits=H;
  w=width;size=width*height;bound=pad;mask=faceMask;flip=ref;
  basis=B;light=L;sun=V;bit=S;
}
@inline
function irradiance(night:u32,mat:i32,face:i32):u32{
  if(!sun||!mat)return night;
  const c=load<u32>(light+((mat&~7)+((mat&bit)?4:0)+face)*4);
  if(sun==16)return c;
  const rb=(((night&0xff00ff)*(16-sun)+(c&0xff00ff)*sun)>>>4)&0xff00ff;
  const g=(((night&65280)*(16-sun)+(c&65280)*sun)>>>4)&65280;
  return 0xff000000|rb|g;
}
export function block(start:i32,end:i32,inside:i32,ox:f64,oy:f64,oz:f64):void{
  const m=mask,lim=bound,stride=w,n=size,zbuf=depth,buf=color;
  let ptr=data+start*20;
  for(let i=start;i<end;i++,ptr+=20){
    if(!(load<u8>(maskData+i)&m))continue;
    const mat=load<i32>(ptr),o=basis+((mat&4095)<<5);
    const U=i32(Math.floor(ox+load<f64>(o))),X=U>>6;
    if(!inside && (X< -lim||X>=stride+lim))continue;
    const V=i32(Math.floor(oy+load<f64>(o,8))),Y=V>>6;
    const base=Y*stride+X,D=oz+load<f64>(o,16),idx=offsets+(((U&63)<<6)|(V&63))*4;
    const endHit=hits+load<i32>(idx,4)*4;
    for(let at=hits+load<i32>(idx)*4;at<endHit;at+=4){
      const code=load<i32>(at),j=base+(code>>3);
      if(!inside){
        if(u32(j)>=u32(n))continue;
        if((X<lim||X>=stride-lim)&&abs(j%stride-X)>lim)continue;
      }
      const target=zbuf+j*4;
      if(D<f64(load<f32>(target)))continue;
      store<f32>(target,f32(D));
      const face=(code&7)-3,f=flip&&face==0?3:face;
      store<u32>(buf+j*4,irradiance(load<u32>(ptr+f*4,4),mat>>>12,f));
    }
  }
}
// One row of the water shader. All operands use the same precision as
// the JS fallback; noise and reflection buffers are shared in-place.
@inline
function noise(row:usize,x:f64):f64{
  const j=i32(Math.floor(x)),t=x-f64(j);
  const l=f64(load<f32>(row+(j&255)*4));
  return l+(f64(load<f32>(row+((j+1)&255)*4))-l)*t;
}
@inline
function clip(x:f64):i32{
  return min(255,max(0,i32(x)));
}
export function water(px:usize,buf:usize,ref:usize,refZ:usize,shore:usize,cache:usize,
  width:i32,height:i32,y:i32,Y:i32,sea:i32,dist:f64,wavelen:f64,rip:f64,ry:f64,shift:f64,
  moonWidth:f64,moonX:f64,tilt:f64,line:f64,scale:f64,tideShift:f64):void{
  const wr=f64(sea>>16&255),wg=f64(sea>>8&255),wb=f64(sea&255);
  const row1=cache+(Y&127)*1024,row2=cache+((Y>>1)&127)*1024;
  const w=min(1.4,.55+dist),lightScale=min(1.,max(.04,1.52-dist*.47));
  const v=y*width*4;
  px+=v;buf+=v;
  for(let x=0;x<width;x++,px+=4,buf+=4,shore+=2){
    const dep=f64(load<f32>(buf));
    if(dep> -1e4){
      const h=dep*tilt-line;
      if(h>-.14){
        if(h<1.55)store<i16>(shore,i16(y));
        continue;
      }
      store<f32>(buf,-1e5);
    }
    const u=(f64(x)-f64(width)*.5)/wavelen;
    const n=noise(row1,u+shift)-.5,n2=noise(row2,u*.32-shift)-.5;
    const k=n*1.25+n2*.97+rip*.11;
    let val=k>.61?15.:k>.37?7.:k<-.41?-6.:k*6;
    val+=n2*6+ry*2.5;
    let R=wr+val*.48,G=wg+val,B=wb+val*1.37;
    const m=(1.-abs(f64(x)-moonX-rip*7.-4.*n2)/moonWidth)*lightScale;
    if(m>0){
      const shine=m*(n*.85+n2*.55+.54+rip*.23);
      const light=max(0.,m*.42+shine*.6);
      const glint=shine>.72?1.:shine>.51?.54:shine>.36?.23:0.;
      R+=light*56+glint*173;G+=light*89+glint*145;B+=light*110+glint*84;
    }
    if(k>.84){R+=57;G+=112;B+=96}
    else if(k>.68){G+=29;B+=25}
    const yy=y+i32(Math.floor((rip*1.72+k*3.5+n2*4)*w+.5)),xx=x+i32(Math.floor((n2*6+n*5+rip*3)*w+.5));
    const j=(xx+yy*width)*4;
    if(u32(xx)<u32(width)&&u32(yy)<u32(height)&&load<f32>(refZ+j)> -1e4){
      const c=load<u32>(ref+j);
      const alpha=min(.96,max(.4,.76+.10*rip+k*.16));
      const r=f64(c&255),g=f64(c>>8&255),b=f64(c>>16&255);
      const hot=min(1.,max(0.,(r-127)/80));
      R+=(r*(.27+hot*.69)+1-R)*alpha;
      G+=(g*(.37+hot*.47)+10-G)*alpha;
      B+=(b*.55+23-B)*alpha;
      if(k>.57){G+=31;B+=34}
    }
    const last=max(load<i16>(shore),max(load<i16>(shore-4),load<i16>(shore+4)));
    const foamD=f64(y-last)/scale;
    if(foamD<13){
      const tide=noise(cache+(155&127)*1024,f64(x)*.064+tideShift)*2.3;
      const peak=foamD-tide;
      let surf=peak<.27?.44:peak<1.2?.84:peak<2?.32:.09;
      if(abs(peak-4-ry*.3)<.6&&k>.07)surf=.5;
      const alpha=min(.84,max(0.,(k*.75+.45)*surf*(1.-foamD/16.)));
      R+=alpha*104;G+=alpha*201;B+=alpha*217;
    }
    store<i32>(px,0xff000000|clip(R)|(clip(G)<<8)|(clip(B)<<16));
  }
}
