// Moving layers are sparse stacks shared by the foreground and worker renderer.
function southModel(key,r,h,build){
  if(!shoreCache.has(key)){
    const o=new Stack(-r,r,-r,r,-h,h);
    build(o);shoreCache.set(key,o.finish());
  }
  return shoreCache.get(key);
}
function southLight(id,i){
  if(id===0)return (tales.wind>>i&1)!==0;
  if(id===1)return i<tales.bells;
  return [0,2,1].indexOf(i)<tales.forest;
}
function markerStack(id,on){
  return southModel('mark'+id+on,14,44,o=>{
    if(id===1){
      for(const s of [-1,1]){
        o.box(10*s-1,-1,0,3,3,33,0x704351);
        o.box(10*s-2,-2,4,5,5,4,0xac7250);
      }
      o.box(-13,-2,31,27,5,3,0xb57240);
      o.box(-14,-3,34,29,7,2,0x1b415d);
      o.box(-2,-2,28,5,5,3,0xffc660);
      for(let k=0;k<10;k++){
        const r=6.5-k*.26;
        o.ball(0,0,18+k,r,r,1,on?lit(k%4?0x61ffe8:0xa7fffa):k%4?0xe59550:0xffda76);
      }
      o.ball(0,0,16,2,2,2,0xffbc58);
      o.line(0,0,14,0,0,6,0xdb4d56,1);
    }else if(id===2){
      o.box(-7,-7,0,15,15,5,0x213642);
      o.box(-4,-4,4,9,9,20,0x345056);
      o.box(-6,-6,17,13,13,3,0xc39663);
      o.box(-5,-5,20,11,11,11,on?lit(0xffdc73):0x417382);
      for(let j=0;j<8;j++)o.box(j-9,j-9,31+j,19-2*j,19-2*j,1,j?0x316856:0x172932);
      o.ball(0,0,40,2,2,2,0x9fc973);
    }else{
      o.box(-2,-2,0,4,4,36,0x733937);o.box(-2,-2,34,14,4,3,0xffb365);
      o.ball(8,0,27,5,5,6,lit(0xffce97));o.box(7,-1,9,4,2,13,0xf2565c);
    }
  });
}
function spinSprite(source,radians){
  const a=source.data,c=cos(radians),s=sin(radians);
  if(!source.animated){
    source.animated={data:Float64Array.from(a),face:new Uint8Array(source.face.length).fill(63)};
  }
  const b=source.animated.data;
  for(let i=0;i<a.length;i+=7){
    b[i]=a[i]*c-a[i+2]*s;b[i+2]=a[i]*s+a[i+2]*c;
  }
  return source.animated;
}
function wheelStack(){
  return southModel('wheel',28,29,o=>{
    for(let j=0;j<120;j++){
      const a=j*TAU/120,x=cos(a)*24,h=sin(a)*24;
      for(const z of [-6,6])o.ball(x,z,h,1.5,1.5,1.6,0x8b543b);
      if(j%10===0){
        o.box(round(x)-2,-7,round(h)-1,4,15,3,0xdf9654);
        o.line(0,-6,0,x,-6,h,0xbc7141,1);o.line(0,6,0,x,6,h,0x873d36,1);
      }
    }
    o.ball(0,0,0,5,10,5,0xd4a364);
  });
}
function blueWhale(){
  return southModel('whale',60,30,o=>{
    for(let x=-50;x<=40;x++){
      const u=(x+50)/90,v=round(-2+4*sin(u*PI));
      const r=2+13.5*sin(pow(u,1.62)*PI)**.55;
      for(let z=-ceil(r);z<=r;z++)for(let h=-ceil(r);h<=r;h++){
        if((h*h+z*z)/(r*r)>1)continue;
        const pale=h<-r*(.46-.27*u);
        const color=pale?(x%3?0xa4e0eb:0x7faebe):h>r*.68?0x5078ad:h<0?0x193461:0x254778;
        o.put(x,z,v+h,shade(color,.91+hash(x,z,h)*.13));
      }
    }
    for(const side of [-1,1]){
      for(let j=0;j<23;j++){
        o.ball(-48-j*.34,side*j,j*.2,9-j*.31,2,1.9,0x346490);
        o.ball(8-j*1.36,side*(11+j*.94),-6-j*.46,6-j*.19,2,2,0x305883);
      }
      o.ball(24,side*13,1,2.1,2,2,0x06132f);o.put(25,side*15,2,lit(0xc3ffff));
      for(let j=0;j<10;j++)o.put(25+j,side*(13-floor(j*.39)),-3,0x0a1c43);
    }
    o.line(-12,0,11,-19,0,20,0x1e4368,2);
  });
}
function jumpPoint(){
  const f=clamp((6.45-tales.whale)/4.45),a=.87;
  const d=(f-.5)*152;
  return [-53+d*cos(a),southZ-89+d*sin(a),-27+92*sin(f*PI),a,f];
}
function southProps(t){
  for(const a of islets){
    if(!southModels.has(a.id)||abs(hero.x-a.x)>558)continue;
    const id=a.id;
    for(let i=0;i<(id?3:2);i++){
      const [u,v]=a.points[i],on=southLight(id,i);
      if(!id&&on)continue;
      const m=markerStack(id,on);
      for(const inv of [true,false])stamp(m,a.x+u,southZ+v,27+southHeight(id,u,v),0,inv);
    }
    if(id===0){
      const wheel=spinSprite(wheelStack(),tales.wind===7?t*PI/2:0);
      for(const inv of [true,false])stamp(wheel,a.x-36,southZ+22,53,PI/2,inv);
    }
    if(id===2&&tales.forest<3){
      const gate=southModel('seal',32,68,o=>{
        o.box(-29,-2,0,59,5,66,0x192a37);
        for(let j=-28;j<=28;j+=7)o.box(j,-3,0,2,7,66,0x375356);
        for(let j=0;j<60;j++){
          const x=round(cos(j*PI/30)*16),z=round(33+sin(j*PI/30)*16);
          for(const s of [-4,4])o.ball(x,s,z,1,1,1,lit(0x59b0ac));
        }
      });
      stamp(gate,a.x,southZ+102,43);
    }
  }
  if(tales.whale>2&&tales.whale<6.45){
    const [x,z,h,a,f]=jumpPoint(),w=spinSprite(blueWhale(),.91-1.7*f);
    for(const ref of [true,false])stamp(w,x,z,h,a,ref);
  }
}
function freeSea(x,y){
  return x>=0&&x<W&&y>=seaLine&&y<H&&depth[round(y)*W+round(x)]< -1e4;
}
function surf(x,z,r,c,alpha,phase){
  const [u,v]=project(x,z,0);
  if(u+r*scale<0||u-r*scale>W||v+r*scale<seaLine||v-r*scale>H)return;
  const n=min(170,ceil(r*scale*5));
  for(let i=0;i<n;i++){
    const a=i*TAU/n;if(sin(a*6+phase)<-.6)continue;
    const px=u+cos(a)*r*scale,py=v+sin(a)*r*scale*st;
    if(freeSea(px,py))pixel(px,py,c,alpha);
  }
}
// Seed drifting plankton once per renderer, only on the first night in the bay.
let plankton;
function bloomField(){
  const points=new Float32Array(1250*5);
  for(let i=0;i<1250;i++){
    const a=hash(i,33)*TAU,r=sqrt(hash(i,1))*192;
    points.set([r*cos(a),southZ+r*sin(a)-55,r*.24+sin(5*a)*1.62+i*.53,cos(a),sin(a)],i*5);
  }
  return points;
}
function glowBay(t){
  const light=nightStrength(),pulse=t*TAU/16;
  const [X,Y]=project(0,southZ-47,0),wide=249*scale,deep=220*scale*st;
  const y0=max(seaLine,floor(Y-deep)),y1=min(H,ceil(Y+deep)),x0=max(0,floor(X-wide)),x1=min(W,ceil(X+wide));
  if(x1<x0||y1<y0)return;
  // Blend only exposed sea cells in the projected lagoon. Keep the high
  // frequency ripples, highlights and real reflections in the original water.
  const k=1/(wide*wide),step=max(2,round(scale*2));
  for(let y=y0;y<y1;y+=step){
    const v=(y-Y)/deep,shore=1-v*v;
    if(shore<=0)continue;
    const flow=.5+.5*sin(y*.39+pulse*4);
    for(let x=x0;x<x1;x+=step){
      const f=shore-(x-X)*(x-X)*k;
      if(f<=0)continue;
      const s=(.18+.26*flow+.19*hash(x,y))*f;
      const green=round(s*(112+26*light)),blue=round(s*(85+114*light));
      for(let j=y;j<min(y1,y+step);j++)for(let i=j*W+x,end=j*W+min(x1,x+step);i<end;i++){
        if(depth[i]>-1e4)continue;
        const c=pixels[i];
        pixels[i]=0xff000000|(c&255)|min(255,(c>>8&255)+green)<<8|min(255,(c>>16&255)+blue)<<16;
      }
    }
  }
  const edge=southModels.get(1).coast;
  for(let i=0;i<edge.length;i++){
    const [x,z]=edge[i],p=(hash(i,2)+t*.5)%1;
    const [u,v]=project(x+sin(i)*p*17,southZ+z-p*16,0);
    if(!freeSea(u,v))continue;
    const c=i%4===0?0x9199ff:0x46fff2;
    pixel(u,v,light>.25?c:0xb4faff,(1-p)*(.55+.42*light));
    if(light>.02&&i%9===0)beam(u,v,11*scale,c,(1-p)*.43*light);
  }
  if(light>.08){
    plankton??=bloomField();
    const dx=2.7*sin(pulse*3),dz=2.7*cos(pulse*3);
    for(let i=0,k=0;k<plankton.length;i++,k+=5){
      const wave=.5+.5*sin(plankton[k+2]-pulse*5),alpha=wave*wave*light;
      if(alpha<.08)continue;
      const [u,v]=project(plankton[k]+dx*plankton[k+3]+dz*plankton[k+4],plankton[k+1],0);
      if(!freeSea(u,v))continue;
      const color=i%5===0?0x9c89ff:i%2?0x50faff:0x36aaff;
      pixel(u,v,color,alpha);
      if(i%6===0){
        beam(u,v,scale*(4+i%10),color,.57*alpha);
        pixel(u-1,v,0xc2fffc,alpha);pixel(u+1,v,color,alpha);
      }
    }
  }
  if(sailing?.foam&&light>0){
    for(const p of sailing.foam){
      const power=clamp(1-p.age/2.4)*light*clamp((p.z-735)/190)*clamp((300-abs(p.x))/100);
      if(!power)continue;
      const c=cos(p.angle),s=sin(p.angle),phase=p.ripple*TAU+p.age*3;
      for(const side of [-1,1]){
        const w=side*(8+p.age*22+sin(phase+side)*(3+6*p.age));
        const [u,v]=project(p.x-s*w,p.z+c*w,0);
        if(!freeSea(u,v))continue;
        const glint=.66+.32*cos(phase*2+side);
        beam(u,v,(9+6*p.age)*scale,side>0?0x23dfff:0x2caaff,power*.38*glint);
        for(let i=0;i<5;i++){
          const a=phase+i*2.4,r=(1+p.age)*i*1.35*scale;
          const x=u+r*cos(a),y=v+r*sin(a)*st;
          if(freeSea(x,y)){
            pixel(x,y,i%2?0xbeffff:0x70eaff,power*glint);
            pixel(x+1,y,0x50deff,power*glint);
          }
        }
      }
    }
  }
  for(let j=0;j<3;j++){
    const [u,v]=starsOfBay[j];
    for(let i=0;i<5;i++){
      const a=i*2.4+j*7,phase=pulse*4+a;
      const x=u*.78+sin(a)*i*6+sin(phase*.5)*6;
      const z=southZ+v-36+cos(a)*i*9+cos(phase*.5)*4;
      jelly(x,z,phase,(i===0?10:4+i*.5)*scale,light,j===tales.bells);
    }
  }
}
function jelly(x,z,p,r,night,lead){
  const [X,Y]=project(x,z,8+2*sin(p));
  if(!freeSea(X,Y+5*scale)||X< -r||X>W+r)return;
  const color=lead?0x70ffea:sin(p/4)>.4?0x958bff:0x56dbff;
  const a=.43+.55*night,w=r*(1+.14*sin(p)),h=r*(.71+.11*cos(p));
  beam(X,Y,w*2.9,color,a*.43);
  for(let i=-ceil(w);i<=w;i++){
    const extent=ceil(h*sqrt(max(0,1-(i/w)**2)));
    for(let j=-extent;j<=0;j++){
      if(!freeSea(X+i,Y+j))continue;
      const rim=j===-extent||!j;
      pixel(X+i,Y+j,rim?0xc7ffff:color,a*(rim?.93:.33+.24*cos(i*PI*3/w)));
    }
  }
  for(let i=-2;i<=2;i++)for(let j=0;j<r*(1.45-.14*abs(i)+.15*sin(p+i));j++){
    const u=X+i*w*.35+sin(j*.46+p+i)*r*.19;
    if(freeSea(u,Y+j))pixel(u,Y+j,color,a*(.84-.43*j/r));
  }
}
function villageAir(t,a){
  const f=t*TAU/16;
  for(let i=0;i<138;i++){
    const p=(t*.125+hash(i))%1;
    let x=a.x+hash(i,1)*320-160+cos(f*4+i)*12,z=firstZ(i),h=32+101*(1-p);
    if(i<32){
      z=round(((i*.377+t*.125)%1)*246-123);
      x=a.x-34+12*sin(z*.033)+12*(hash(i)-.5);h=21+southHeight(0,0,z);
    }
    const [u,v,d]=project(x,southZ+z,h);
    if(u<0||u>=W||v<0||v>=H||depth[round(v)*W+round(u)]>d+1)continue;
    pixel(u,v,0xffacbe);pixel(u+1,v,0xffdcdb);pixel(u,v+1,0xec649c,.78);
  }
  function firstZ(i){return hash(i,2)*216-108+10*sin(f*2+i)}
  if(tales.wind===7){
    const [u,v]=project(a.x-36,southZ+22,53);beam(u,v,40*scale,0xffb64f,.53);
  }
}
function forestAir(t,a){
  const phase=t*TAU/16;
  // Slow far layer and faster wisps at the waterline. Skip the near
  // layer over the path so the lantern numbers remain legible.
  for(let i=0;i<18;i++){
    const high=i%2,h=high?78:34;
    const [u,v]=project(a.x+sin(phase*(high?1:2)+i)*166,southZ+cos(phase*2+i)*121,h);
    if(!high&&abs(u-ox-(hero.x*ca-hero.z*sa)*scale)<25*scale)continue;
    beam(u,v,(high?62:46)*scale,high?0x85b8dc:0x76dcd8,.081+clock.fog*.07);
  }
  for(let i=0;i<146;i++){
    const [u,v,d]=project(a.x+sin(phase+i)*165,southZ+hash(i)*212-106,35+hash(i,7)*82+sin(phase*4+i)*8);
    if(u<0||u>W||v<0||v>=H||depth[round(v)*W+round(u)]>d)continue;
    const k=(.48+.5*sin(phase*4+i))**2;
    pixel(u,v,0xffff91,k);if(k>.44)beam(u,v,7*scale,0xb7ff56,k);
  }
}
function southEffects(t){
  for(const a of islets){
    if(!southModels.has(a.id)||abs(hero.x-a.x)>=558)continue;
    if(a.id===1)glowBay(t);
    else if(!a.id)villageAir(t,a);else forestAir(t,a);
    for(let i=0;i<3;i++){
      if(!southLight(a.id,i)||a.id===0)continue;
      const [u,v]=a.points[i],[x,y]=project(a.x+u,southZ+v,52+southHeight(a.id,u,v));
      beam(x,y,35*scale,a.id===1?0x32fff4:0xffbd51,.53);
    }
  }
  if(tales.whale>0){
    const [x,z,h,a,f]=jumpPoint(),e=7-tales.whale;
    for(const j of [0,1]){
      const age=e-(j?4.5:.6);
      if(age<0||age>2.8)continue;
      const X=-53+(j?1:-1)*58*cos(a),Z=southZ-89+(j?1:-1)*58*sin(a);
      for(let i=0;i<4;i++)surf(X,Z,14+age*35-i*3,0x5afaff,1-age/2.8,i);
      for(let i=1;i<115;i++){
        const d=hash(i,2)*age*47,y=age*(63+hash(i)*70)-85*age*age;
        if(y<0)continue;
        const [u,v]=project(X+d*sin(i),Z+d*cos(i),y);
        pixel(u,v,0xc3ffff,.9);pixel(u,v+1,0x5bdeff);
      }
    }
    if(f>.19&&f<.77){
      const [u,v]=project(x,z,h);beam(u,v,78*scale,0x33caff,.18);
    }
  }
}
function southMarkers(t){
  const a=islandAt(hero.x,hero.z);if(!a)return;
  const wanted=tales.prizes>>a.id&1?-1:a.id===2?([0,2,1][tales.forest]??3):a.id===0?(tales.wind===7?-1:tales.wind===3?2:tales.wind&1?1:0):tales.bells;
  const digits=[['.x.','xx.','.x.','.x.','xxx'],['xxx','..x','xxx','x..','xxx'],['xxx','..x','.xx','..x','xxx']];
  a.points.forEach(([x,z],i)=>{
    if(i<3&&southLight(a.id,i))return;
    const [u,v]=project(a.x+x,southZ+z,82+southHeight(a.id,x,z)+sin(t*PI)*2);
    if(u<0||u>=W||v<0||v>=H)return;
    const shape=i===3?['..x..','.xxx.','xxxxx','.xxx.','..x..']:digits[i],k=max(2,round(scale*1.65));
    if(wanted===i)beam(u,v,16*scale,0xffb13c,.44);
    glyph(u+1,v+2,shape,{x:0x13223e},k);glyph(u,v,shape,{x:i===wanted?0xffed83:0xaadbd7},k);
    if(a.id===2&&i===wanted){
      const [X,Y]=project(cat.x,cat.z,49+cat.rise);
      for(let j=0;j<8;j++){
        const q=(t/2+j/8)%1;
        sparkle(lerp(X,u,q),lerp(Y,v,q)-sin(q*PI)*10,0xeaef78,.62,2);
      }
    }
  });
}
