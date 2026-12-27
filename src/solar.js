// Each stationary voxel keeps a 15-bit pigment and three shadow tests.
// A forward sweep through the height field gives hard pixel shadows
// without marching a ray per fragment or re-baking lamps at sunrise.
function sunCast(map,w,d){
  const a=new Int16Array(map.length),b=new Int16Array(map.length),c=new Int16Array(map.length);
  for(let z=0;z<d;z++){
    const off=z*w;
    for(let x=0;x<w;x++){
      const i=off+x,j=off+w-1-x,m=(x&1)&&z?w:0;
      a[i]=x?max(map[i-1-m],a[i-1-m])-1:-2048;
      b[i]=z?max(map[i-w],b[i-w])-3:-2048;
      c[j]=x?max(map[j+1-m],c[j+1-m])-1:-2048;
    }
  }
  return {a,b,c};
}
const solarTable=viewBuffer(Uint32Array,32768*8,13*MiB);
for(let i=0;i<32768;i++){
  const r=(i>>10)*8+4,g=(i>>5&31)*8+4,b=(i&31)*8+4;
  const leaf=g>r*1.4&&b>g*.64;
  for(let shadow of [0,1])for(let face=0;face<4;face++){
    const key=i*8+shadow*4+face;
    const k=[1.17,.92,1.02,.56][face]*(shadow?.71:1);
    const rr=r*k*(shadow?.93:1.09)+12,gg=g*k*1.06+18,bb=b*k*(shadow?1.18:1.01)+21;
    solarTable[key]=ink(rr+(leaf?12:0),gg+(leaf?17:0),bb+(shadow?12:0));
  }
}
function tintMaterial(c,area,idx,layer,cast,ao){
  if(area===2&&!(c&0x2000000))return 0;
  let col=c&0xffffff,shadeBits=0;
  if(c&0x2000000){
    col=mix(0x32668a,0xbaf4ee,clamp((grn(c)-68)/180));
    if(area===2)col=mix(0x319ec9,0xfff6c0,clamp((grn(c)-59)/190));
  }else if(c&0x1000000){
    if(red(c)>240&&grn(c)<248&&blu(c)<169)col=mix(0x9d3e3d,0xd49455,clamp((grn(c)-110)/144));
  }else{
    const {a,b,c:evening}=cast;
    shadeBits=+(a[idx]>layer+1)|((b[idx]>layer+1)<<1)|((evening[idx]>layer+1)<<2);
    if(ao<.96)col=shade(col,.52+ao*.48);
  }
  return max(1,((col>>19)<<10)|((col>>11&31)<<5)|(col>>3&31))*8+shadeBits;
}
function sunlight(night,mat,face,amount,bit){
  if(!amount||!mat)return night;
  const day=solarTable[(mat&~7)+((mat&bit)?4:0)+face];
  if(amount===16)return day;
  const rb=(((night&0xff00ff)*(16-amount)+(day&0xff00ff)*amount)>>>4)&0xff00ff;
  const g=(((night&65280)*(16-amount)+(day&65280)*amount)>>>4)&65280;
  return 0xff000000|rb|g;
}
