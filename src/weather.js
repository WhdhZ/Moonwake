// Small motions share a sixteen-second clock, including the lighthouse,
// the boat on the swell and the motes drifting above the garden.
function puff(x,y,d,r,c,a){
  for(let j=ceil(y-r);j<=y+r;j++){
    let w=sqrt(r*r-(y-j)**2)*1.22;
    for(let i=ceil(x-w);i<=x+w;i++){
      if(depth[j*W+i]>d+5)continue;
      pixel(i,j,c,a);
    }
  }
}
function woodsmoke(t){
  for(let i=0;i<12;i++){
    let u=(i/12+t/4)%1;
    const h=169+u*65;
    const x=88+u*u*51+sin(u*10-t*PI*.5)*u*7;
    const z=-80+u*18+sin(t*PI*.5+u*13)*u*6;
    let [X,Y,d]=project(x,z,h);
    let a=.32*(1-u)**.76*clamp(u*21),r=(4.2+u*9+sin(i*4.71)*1.8)*scale;
    puff(X,Y,d,r,0xadabd8,a);
    puff(X-r*.45,Y-.45*r,d,r*.77,0xe6d5e2,a*.74);
    puff(X+r*.53,Y-.83*r,d,r*.54,0xc4bfe1,a*.69);
  }
}
function mooring(ferry){
  const {x,z,h,r}=ferry;
  function cord(u,v,p,q,sag){
    const a=x+u*cos(r)-v*sin(r),b=z+v*cos(r)+u*sin(r);
    for(let j=0;j<121;j++){
      let t=j/120;
      let [X,Y,D]=project(lerp(a,p,t),lerp(b,q,t),lerp(24+h,34,t)-4*sag*t*(1-t));
      let i=round(X),k=round(Y),key=k*W+i;
      if(depth[key]>D+1)continue;
      pixel(i,k,0x40253a);pixel(i,k-1,0xba895f,.72);
    }
  }
  cord(42,20,-68,111,13);
  cord(0,22,-68,154,16);
}
function tideRings(t){
  for(let i=0;i<125;i++){
    const phase=(hash(i,45)+t/4)%1;
    let x=hash(i,6)*820-410,z=hash(i,8)*700-320;
    const [X,Y]=project(x,z,0);
    if(Y>H+8||Y<seaLine+20||X< -20||X>W+20)continue;
    const a=(1-phase)*clamp(phase*15)*.64,r=(1+14*phase)*scale;
    for(let j=0;j<58;j++){
      let u=j/58*TAU;
      if(sin(u*3+phase*5+i)<-.4)continue;
      let px=round(X+cos(u)*r),py=round(Y+sin(u)*r*st*.71);
      if(depth[px+py*W]<-1e4)pixel(px,py,0x67cbea,a*.62);
    }
    if(phase<.23&&depth[round(Y)*W+round(X)]< -1e4)sparkle(X,Y,0xc5ffff,a*1.4,1);
  }
}
function fireflies(t){
  if(clock.dayLight>.65||clock.rain>.2)return;
  for(let i=0;i<121;i++){
    const period=t*TAU/16;
    let u=hash(i,66)*TAU;
    let theta=period*2+u;
    const x=hash(i,47)*360-110+sin(theta)*8,z=hash(i,38)*270-141+cos(theta)*11;
    let h=28+hash(i,50)**1.55*130+6*sin(theta*2+i);
    let [X,Y,D]=project(x,z,h);
    const key=round(Y)*W+round(X);
    if(X<0||X>=W||Y<1||Y>=H||depth[key]>D)continue;
    let a=max(0,sin(period*4+u))**1.86;
    if(a<.08)continue;
    let cold=i%5===0;
    beam(X,Y,(4+hash(i)*4)*scale,cold?0x54f7e4:0xffad38,a*.4);
    pixel(X,Y,cold?0xccffff:0xfff3a5,a);
    if(a>.92)sparkle(X,Y,0xfff8b9,.85,1);
  }
}
let vignette;
function lens(){
  vignette=new Uint16Array(W*H);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const q=((x-W*.5)*1.94/W)**2+((y-H*.5)*1.84/H)**2;
    vignette[x+y*W]=round(256*(1-.13*q*q));
  }
}
// Integer colour multiplication processes red and blue in a single lane.
// The haze is denser towards the horizon; interaction marks stay legible.
function finishFrame(){
  const {dayLight:day,sunset,cover,fog}=clock;
  const haze=room?0:cover*.06+fog*.44,amber=room?0:sunset*(1-cover)*.23;
  if(haze<.005&&amber<.005){
    for(let i=0;i<N;i++){
      const v=pixels[i],k=vignette[i];
      pixels[i]=0xff000000|(((v&0xff00ff)*k>>>8)&0xff00ff)|(((v&0xff00)*k>>>8)&0xff00);
    }
    return;
  }
  const color=mix(mix(0x4d6795,0xbad4dd,day),0xff9962,amber/(amber+haze));
  const r=red(color),g=grn(color),b=blu(color);
  for(let j=0;j<H;j++){
    const dist=clamp((H-j)/(H-seaLine+1)),amount=haze*(.15+.97*dist)+amber;
    const light=round((1-amount)*(1-cover*day*.14)*256);
    const add=pack(rgb(r*amount,g*amount,b*amount));
    for(let i=j*W,end=i+W;i<end;i++){
      const v=pixels[i],k=vignette[i]*light>>8;
      pixels[i]=add+(((v&0xff00ff)*k>>>8)&0xff00ff)+(((v&0xff00)*k>>>8)&0xff00);
    }
  }
}
