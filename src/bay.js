// The background has a much longer focal distance than the sprite stage.
// Layered silhouettes, hand-pixelled windows and wind-stretched cloud banks.
const gradients=[
 [0,0x090f32],[.23,0x142359],[.51,0x294791],[.74,0x6476ba],
 [.88,0xbd89b4],[.97,0xffada2],[1,0xffc48e]
];
function ramp(stops,t){
  for(let i=1;i<stops.length;i++)if(t<=stops[i][0]){
    let a=stops[i-1],b=stops[i];
    return mix(a[1],b[1],clamp((t-a[0])/(b[0]-a[0])));
  }
  return stops[stops.length-1][1];
}
const smooth=t=>t*t*(3-2*t);
function noise(x,y){
  let i=floor(x),j=floor(y),a=smooth(x-i),b=smooth(y-j);
  return lerp(lerp(hash(i,j),hash(i+1,j),a),lerp(hash(i,j+1),hash(i+1,j+1),a),b);
}
function fbm(x,y){
  return noise(x,y)*.57+noise(x*2.3,y*2.3)*.26+noise(x*5,y*5)*.12+noise(x*11,y*11)*.05;
}
function hline(x,y,width,c,a=1){for(let i=0;i<width;i++)pixel(x+i,y,c,a)}
function sparkle(x,y,c,a=1,r=1){
  pixel(x,y,c,a);for(let i=1;i<=r;i++){
    const k=a*(1-i/(r+1));
    pixel(x+i,y,c,k);pixel(x-i,y,c,k);pixel(x,y-i,c,k);pixel(x,y+i,c,k);
  }
}
let starfield=[], lites=[],moonX,moonY,lightX,lightY,backdrop,panorama;
let skyShift=0,skyDrop=0,skyScratch;
function sky(){
  const w=W+256,h=round(H*.75),line=seaLine;
  const size=round(25*clamp(.87+.13*scale,.9,1.23));
  if(!panorama||panorama.w!==w||panorama.h!==h||panorama.size!==size||panorama.version!==skyVersion){
    const screen=pixels,oldH=H;
    W=w;H=h;seaLine=h;pixels=new Uint32Array(w*h);
    paintSky();
    panorama={w,h,size,version:skyVersion,data:pixels,starfield,lites,moonX,moonY,lightX};
    pixels=screen;W-=256;H=oldH;seaLine=line;
  }
  const shift=128-round(sin(yaw-homeYaw)*89);
  if(!skyScratch||skyScratch.length!==W*h)skyScratch=new Uint32Array(W*h);
  backdrop=skyScratch.subarray(0,line*W);
  for(let i=0;i<line;i++){
    const offset=(h-line+i)*w+shift;
    backdrop.set(panorama.data.subarray(offset,offset+W),i*W);
  }
  pixels.set(backdrop);
  moonX=panorama.moonX-shift;lightX=panorama.lightX-shift;
  lightY=line-38;moonY=panorama.moonY+line-h;
  skyShift=shift;skyDrop=line-h;
  shineX=clock.cover>.75?-2000:moonX;
}
// The shapes of cloud banks are stable across the palette changes.
// Compute their noise only once per viewport, never per camera turn.
let cloudAtlas=null,waterPalette,starPower=1,shineX=0;
function cloudData(w){
  if(cloudAtlas?.w===w)return cloudAtlas;
  const cirrus=new Uint8Array(w*128),banks=new Float32Array(w*128),puffs=new Float32Array(w*128);
  for(let h=0;h<128;h++)for(let x=0;x<w;x++){
    const u=x-w*.5,i=h*w+x;
    const v=fbm(u/65+90,20+(304-h)/10);
    cirrus[i]=v>.59+h*.0007?(v>.7?2:1):0;
    const xx=u*.021,yy=h*.067;
    banks[i]=fbm(xx+8,yy+3)+.058*sin(xx*2+yy*1.3)-.48-.28*h/108-.13*exp(-((u+157)**2)/2200)*clamp((h-20)/25);
    puffs[i]=fbm(.0105*u+52,1.2+h*.028)-(.52+.22*h/126);
  }
  return cloudAtlas={w,cirrus,banks,puffs};
}
const noonSky=[0x288bcc,0x43ade6,0x6dcff5,0xb5e8fb,0xfff5df,0xffe6c7,0xffe6b5];
const amberSky=[0x2c387c,0x695698,0xd47692,0xff946a,0xffc275,0xffde99,0xffefb4];
const noonWater=[0x8ddae0,0x72d0da,0x36b5cb,0x1597b8,0x0c859f,0x12658d,0x0f507d];
const amberWater=[0xe89b8d,0xbf7b88,0x816297,0x4a5492,0x314d75,0x283d69,0x213462];
function horizonColor(n,d,a,overcast){
  const {dayLight:day,sunset,cover,fog}=clock;
  let c=mix(mix(n,d,day),a,sunset);
  if(cover)c=mix(c,shade(overcast,.38+.62*day),cover*.93);
  return fog?mix(c,shade(0xbcdbdf,.38+.62*day),fog*.49):c;
}
function paintSky(){
  const horizon=seaLine,pan=0;
  const r=seed(1985),scl=round(25*clamp(.87+.13*scale,.9,1.23))/25;
  const tall=max(0,horizon-300),wide=min(1,(W-256)/560);
  const {dayLight:day,cover,sunset,weather,sun,hour}=clock;
  const litDay=hour>5.55&&hour<18.48;
  const hourU=litDay?clamp((hour-5.55)/12.93):((hour+5.52)%24)/11.07;
  const altitude=sin(PI*hourU);
  moonX=round(W/2+(litDay?-218+200*hourU:-210+360*hourU)*scl*wide);
  moonY=round(horizon-(litDay?10+69*altitude:13+81*sqrt(max(0,altitude)))*scl-tall*.26);
  lightX=round(W/2-235*scl*wide);lightY=horizon-38;
  const radius=round((litDay?17+sunset*4:25)*scl+tall*.046);
  const stops=gradients.map(([v,c],j)=>[v,horizonColor(c,noonSky[j],amberSky[j],mix(0x3b587b,0xc9dadc,v))]);
  waterPalette=seaStops.map(([v,c],j)=>[v,horizonColor(c,noonWater[j],amberWater[j],mix(0x8db6ba,0x21466a,v*.86))]);
  lites=[];starfield=[];starPower=(1-day)*(1-sunset)*(1-cover)**2;
  for(let y=0;y<horizon;y++){
    const col=ramp(stops,1-(horizon-y)/(132+tall*.35));
    pixels.fill(pack(col),y*W,(y+1)*W);
  }
  if(starPower>.04)for(let i=0;i<1330+tall*6;i++){
    let x=round(r()*1080-540+W/2),y=round(horizon-24-r()*(195+tall)),a=r()*.77+.23;
    if(x<0||x>=W||y<0)continue;
    a*=clamp((horizon-y-15)/50,.1,1)*starPower;
    if(r()<.115)starfield.push([x,y,a,i]);
    else pixel(x,y,r()<.23?0xffd2b7:0xc3f6ff,a);
  }
  const {cirrus,banks,puffs}=cloudData(W),haze=horizonColor(0x9291d9,0xfbf7dd,0xffb494,0xd8e4ed);
  for(let h=10;h<115;h++)for(let x=0;x<W;x++){
    const n=cirrus[h*W+x];if(n)pixel(x,horizon-h,haze,(n===2?.27:.14)*(1-h*.0065));
  }
  const strength=(1-cover*.96)*(litDay?smooth(clamp(min(hour-5.55,18.48-hour)*2.6)):1-sunset*.96);
  if(strength>.07){
    beam(moonX,moonY,124*scl,litDay?0xffbb64:0x437dff,.56*strength);
    beam(moonX,moonY,63*scl,0xffcb87,.36*strength);
    beam(moonX,moonY,39*scl,0xffd591,.57*strength);
    for(let j=-radius;j<=radius;j++)for(let i=-radius;i<=radius;i++){
      const d=hypot(i,j);if(d>radius+.1)continue;
      const n=litDay?0:fbm((i+44)/7,(j+17)/7);
      const k=clamp(.07+.22*j/radius+.13*i/radius+(n>.6?.28:n>.53?.11:0)+.18*(d>radius-1));
      pixel(moonX+i,moonY+j,mix(0xfffee4,0xffcf84,k*.88),strength);
    }
  }
  if(starPower>.1)for(let [x,y] of [[-196,87],[-94,66],[-2,76],[70,93],[161,79],[249,49]]){
    const u=x+W*.5,v=horizon-y;
    sparkle(u,v,0xffffdd,.93*starPower,2);beam(u,v,6,0x7adcfb,.32*starPower);
  }
  const pale=horizonColor(0xffb497,0xffffff,0xffe097,0xb5c9d9);
  const low=horizonColor(0xbf77a0,0xb8dbea,0xc45866,0x849cb8);
  const high=horizonColor(0x1a3271,0xfffdf0,0x634371,0x506786);
  const lining=horizonColor(0x667bb7,0xfffbe8,0xf69489,0x9eacbf);
  const rows=[];
  for(let h=0;h<128;h++){
    const k=clamp((h-11)/61),body=mix(low,high,k),edge=mix(pale,lining,k);
    rows.push([edge,mix(body,edge,.18),body]);
  }
  for(let x=0;x<W;x++){
    let last=-1;
    for(let h=2;h<125;h++){
      const idx=h*W+x,y=horizon-h;
      const f=max(banks[idx]+cover*.12,puffs[idx]+cover*.21-.27*(1-day));
      if(f<=0){last=-1;continue}
      last++;
      const col=rows[h][last<2?0:f>.1?2:1];
      const behind=(x-moonX)**2+(y-moonY)**2<=radius*radius;
      const alpha=(f>.15?.88:f>.065?.73:.55)*(behind?.42+cover*.56:1)*clamp((125-h)/16);
      pixel(x,y,col,alpha);
    }
  }

  // Broken ridgelines at several depths.
  for(let layer=0;layer<3;layer++){
    const b=horizonColor([0x7669a5,0x4e5493,0x263b6a][layer],[0x83bdce,0x5597a7,0x216982][layer],[0xb16780,0x72547a,0x393969][layer],[0x7f98ac,0x637b98,0x435e77][layer]),f=mix(b,pale,.22);
    for(let x=0;x<W;x++){
      const u=x-W/2-pan*(1.36+layer*.18);
      const channel=1-.85*exp(-((u+160)**2)/1500);
      const n=fbm(u/(36-layer*4)+73,layer*4.19);
      let h=round((n-.31)*[48,33,28][layer]*channel+[5,3,-4][layer]);
      if(layer===2)h+=round(6*exp(-((x-lightX)**2)/1200));
      for(let i=0;i<h;i++)pixel(x,horizon-1-i,mix(b,f,(1-i/max(1,h))*.8));
      if(layer===2&&h>1){
        let shrub=hash(round(u),scl*18|0);
        if(shrub>.55)for(let j=0;j<1+shrub*2;j++)pixel(x,horizon-h-j,0x2c3e70);
      }
    }
  }
  const town=seed(227);
  for(let i=0;i<213;i++){
    let x=round(town()*970-485+W/2+pan*1.5);
    if(abs(x-moonX)<34||x>W+10||x< -10)continue;
    let w=2+floor(town()*5),h=1+floor(town()*5),bright=town();
    for(let j=0;j<h;j++)hline(x,horizon-1-j,w,j===h-1?0x384679:0x273c6c);
    const c=bright>.82?0xffbf83:bright>.53?0xc88795:0x6a7eae;
    pixel(x+1,horizon-2,c);if(w>3)pixel(x+3,horizon-2,c);
    if(bright>.65)lites.push([x+1,c,bright*12]);
  }
  const X=lightX,Y=lightY;
  for(let i=-50;i<50;i++){
    let h=round(10-i*.12+(noise(i*.11,4)+.4)*3-.24*abs(i));
    for(let y=0;y<h;y++)pixel(X+i,horizon-1-y,y>h-3?0x263865:0x192e57);
  }
  for(let j=5;j<32;j++){
    let w=j<15?2:j<25?3:4;
    let c=(j>11&&j<16)||(j>21&&j<26)?0xa44459:0xe2a8a3;
    hline(X-w,Y+j,2*w+1,c);hline(X+1,Y+j,w,shade(c,.53));
    if(j===19||j===28)pixel(X-1,Y+j,0xffd789);
  }
  for(let j=0;j<5;j++)hline(X-3,Y+j-2,7,0xffce7b);
  for(let j=3;j<6;j++)hline(X-5,Y+j,11,0x1b2955);
  for(let j=3;j<7;j++)hline(X+j-7,Y-j,15-2*j,0x212850);
  pixel(X,Y-7,0x19234c);pixel(X,Y-8,0xff8269);
  for(let i=0;i<8;i++)hline(X+6,Y+25+i,11,i<2?0x793857:0x394471);
  hline(X+8,Y+29,2,0xffbc75);hline(X+12,Y+29,2,0xffbc75);
  lites.push([X,0xffb16d,28]);
  for(let x=0;x<W;x++)pixel(x,horizon-1,0x93a5cf,.37);
}
function atmosphere(t){
  pixels.set(backdrop);
  for(const [sx,sy,a,id] of starfield){
    const x=sx-skyShift,y=sy+skyDrop;
    let k=(.6+.4*cos(id+t*PI*.75))*a;
    if(hypot(x-moonX,y-moonY)<27+max(0,H*.75-300)*.046)continue;
    sparkle(x,y,0xffefca,k,1);
    if(k>.6)beam(x,y,4,0x50ddff,.4*k);
  }
  if(starPower>.05){
  const scan=cos(t*PI/4);
  const width=96*abs(scan);
  for(let i=0;i<width;i++){
    let a=(1-i/width)**2*.38;
    for(let j=-i*.09|0;j<=i*.058;j++)pixel(lightX+(scan<0?-i:i),lightY+j,0xffd88b,a);
  }
  beam(lightX,lightY,24,0xffa860,.3+.36*(1-scan*scan));
  beam(lightX,lightY,7,0xffd583,.78);sparkle(lightX,lightY,0xffffff,1,2);
  // A single meteor and its fading trail.
  let step=(t+12)%16;
  if(step<1.45){
    for(let i=0;i<42;i++){
      const u=step-i*.009;
      if(u>0)pixel(W*.57-u*101,seaLine-121+u*51,0xfff8ea,(1-i/42)*sin(u*PI/1.45));
    }
  }
  }
  // A small flock crossing into the light.
  for(let i=0;i<6;i++){
    const u=((t/16+.262-i*.012)%1);
    let x=W*.5+(u-.5)*800+moonX-W*.5+159;
    let y=seaLine-63-13*sin(TAU*u*2+.3)+sin(i*54)*6+1.6*i;
    const flap=.45+.52*cos(TAU*t*1.25-i*1.6);
    const half=i%3===0?4:i%3===1?2:3;
    for(let j=0;j<=half;j++){
      const y1=y-j*flap-.63*sin(j/half*PI);
      pixel(x+j,y1,clock.dayLight>.6?0xfffcdf:0x132453,.95);pixel(x-j,y1+.4,0x162752,.95);
    }
  }
}
const seaStops=[[0,0x667fc0],[.047,0x4466a7],[.17,0x265899],[.33,0x17457a],[.58,0x0a365e],[.87,0x092443],[1.15,0x071733]];
const waveCache=viewBuffer(Float32Array,256*128,3*MiB);
for(let i=0;i<waveCache.length;i++)waveCache[i]=hash(i&255,i>>8);
function wave(x,y){
  const i=(y&127)<<8,j=floor(x),t=x-j;
  return lerp(waveCache[i+(j&255)],waveCache[i+((j+1)&255)],t);
}
function sea(t){
  const period=t*TAU/16;
  const shore=engine?viewBuffer(Int16Array,W+4,3.25*MiB).fill(-100).subarray(2,W+2):new Int16Array(W).fill(-100);
  const tideShift=sin(period*3)*.86;
  for(let y=seaLine;y<H;y++){
    const Y=y-seaLine,dist=Y/max(110,205*scale),c=ramp(waterPalette,dist);
    const wr=red(c),wg=grn(c),wb=blu(c);
    const wavelen=(3+dist*10)*scale,
      rip=sin(Y*9.4+period*3)+.6*cos(Y*1.7+period*5),
      ry=sin(Y*2.1+period*6),rndY=hash(Y);
    const shift=cos(period*2+sin(Y*1.23))*1.3+sin(period*4+Y)*.6;
    const moonWidth=9+dist*40+13*rndY+abs(ry)*7;
    if(engine){
      engine.water(pixels.byteOffset,depth.byteOffset,mirror.byteOffset,mirrorDepth.byteOffset,shore.byteOffset,waveCache.byteOffset,
        W,H,y,Y,c,dist,wavelen,rip,ry,shift,moonWidth,shineX,st,(y-oy)*ct/scale,scale,tideShift);
      continue;
    }
    for(let x=0;x<W;x++){
      let i=y*W+x;
      if(depth[i]>-1e4){
        const h=depth[i]*st-(y-oy)*ct/scale;
        if(h>-.14){
          if(h<1.55)shore[x]=y;
          continue;
        }
        depth[i]=-1e5;
      }
      const u=(x-W*.5)/wavelen;
      let n=wave(u+shift,Y)-.5,n2=wave(u*.32-shift,Y>>1)-.5;
      let k=n*1.25+n2*.97+rip*.11;
      const w=clamp(.55+dist,.55,1.4);
      let val=k>.61?15:k>.37?7:k<-.41?-6:k*6;
      val+=n2*6+ry*2.5;
      let R=wr+val*.48,G=wg+val,B=wb+val*1.37;
      const m=max(0,1-abs(x-shineX-rip*7-4*n2)/moonWidth)*clamp(1.52-dist*.47,.04,1);
      const shine=m*(n*.85+n2*.55+.54+rip*.23);
      if(m>0){
        let light=max(0,m*.42+shine*.6);
        let glint=shine>.72?1:shine>.51?.54:shine>.36?.23:0;
        R+=light*56+glint*173;G+=light*89+glint*145;B+=light*110+glint*84;
      }
      if(k>.84){R+=57;G+=112;B+=96}
      else if(k>.68){G+=29;B+=25}
      const foamD=(y-max(shore[x],shore[x-2]||-100,shore[x+2]||-100))/scale;
      // Sample the second, inverted sprite stack between moving wavelets.
      const yy=y+round((rip*1.72+k*3.5+n2*4)*w),xx=x+round((n2*6+n*5+rip*3)*w);
      const j=xx+yy*W;
      if(xx>=0&&xx<W&&yy<H&&yy>=0&&mirrorDepth[j]>-1e4){
        const ref=mirror[j],a=clamp(.76+.10*rip+k*.16,.4,.96);
        const r=ref&255,g=ref>>8&255,b=ref>>16&255;
        const hot=clamp((r-127)/80);
        R=lerp(R,r*(.27+hot*.69)+1,a);G=lerp(G,g*(.37+hot*.47)+10,a);
        B=lerp(B,b*.55+23,a);if(k>.57){G+=31;B+=34}
      }
      if(foamD<13){
        const tide=wave(x*.064+sin(period*3)*.86,155)*2.3;
        const peak=foamD-tide;
        let surf=peak<.27?.44:peak<1.2?.84:peak<2?.32:.09;
        if(abs(peak-4-ry*.3)<.6&&k>.07)surf=.5;
        let a=clamp((k*.75+.45)*surf*(1-foamD/16),0,.84);
        R+=a*104;G+=a*201;B+=a*217;
      }
      pixels[i]=ink(R,G,B);
    }
  }
  if(starPower>.1)for(const [sx,c,l] of lites){
    const u=sx-skyShift;
    for(let y=0;y<l;y++){
      let k=y+seaLine,w=round(u+1.7*sin(y*315+period*3)+(hash(y,u)-.5)*5);
      for(let x=w;x<w+1+floor(hash(y)*4);x++)if(depth[x+k*W]<-1e4)
        pixel(x,k,c,(1-y/l)*(.3+.22*cos(y+period*5)));
    }
  }
}
