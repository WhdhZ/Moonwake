// Diagonal rain runs in depth layers. A splash appears only on exposed
// planks, stone or water. It never draws through a roof or an actor.
function rainAtHarbor(t){
  const power=clock.rain;
  if(power<.02)return;
  const gust=sin(t*PI*.25)*.13+.27,bright=clock.dayLight>.5?0xdcfaff:0xaacdfa;
  const count=round((W*H/425)*power);
  for(let i=1;i<=count;i++){
    const layer=i%3;
    const f=(hash(i,16)+t*(8+5*layer)/16)%1;
    const y=f*(H+52)-24;
    const x=((hash(i,70)*W*2.7+48*sin(i*5)+W+150-y*gust)% (W+62))-21;
    const opacity=(.22+layer*.10)*(.5+.45*power),height=4+layer*3;
    for(let j=0;j<height;j++)pixel(x-gust*j,y+j,bright,opacity*(.87+.44*j/height));
  }
  for(let i=0;i<power*330;i++){
    const f=(t*2.5+hash(i,43))%1;if(f>.62)continue;
    const y=round(lerp(seaLine+10,H-1,hash(i,26))),x=floor(W*hash(i,15));
    const d=depth[y*W+x],h=d*st-(y-oy)*ct/scale;
    if(d> -1e4&&(h>32||h<23))continue;
    const a=(1-f*1.52)*power;
    for(let m of [-1,1]){
      pixel(x+m*f*6,y-3*sin(f*PI*1.6),0xebffff,a*.73);
      pixel(x+m*(1+f*8),y+f*2,0xcbf5ff,a*.78);
      pixel(x+m*(2+f*8),y+f*2,0xddfaff,a*.53);
    }
  }
}
function glassRain(t){
  if(clock.rain<.03)return;
  const panes=[];
  if(ca>.02)for(const x of (room==='tower'?[-105,-62,58,105]:[-62,58]))panes.push([x,-84,1,0]);
  if(ca<-.02)for(const x of [-56,56])panes.push([x,86,1,0]);
  if(abs(sa)>.02)for(const z of [-56,6,61])panes.push(sa>0?[-121,z,0,1]:[121,-z,0,1]);
  for(const [x,z,u,v] of panes)for(let i=0;i<20*clock.rain;i++){
    const offset=hash(i,x+z)*30-15;
    const y=57+(1-(hash(i,2)+t*(5+i%7)/16)%1)*36;
    for(let j=0;j<4;j++){
      const [a,b,d]=project(x+u*offset,z+v*offset,y+j);
      if(depth[round(b)*W+round(a)]<d+1.2)pixel(a,b,0xcaefff,.77-j*.17);
    }
  }
}
function sunShadow(x,z,size,ground){
  const strength=clock.dayLight*(1-clock.cover*.9);
  if(room||strength<.1)return;
  const [a,b]=project(x,z,ground),h=clock.hour;
  const [u,v]=project(x+size*clamp((12-h)*.29,-1.29,1.29),z+size*(.34+abs(12-h)*.065),ground);
  const w=scale*size*.19,span=max(w,hypot(a-u,b-v));
  const r1=(u-a)/span,r2=(v-b)/span;
  for(let j=ceil(min(b,v)-w);j<=max(b,v)+w;j++){
    for(let i=ceil(min(a,u)-w);i<=max(a,u)+w;i++){
      if(i<0||i>=W||j<0||j>=H)continue;
      const k=j*W+i,d=depth[k]*st-(j-oy)*ct/scale;
      if(abs(d-ground)>2.4)continue;
      const p=clamp(((i-a)*r1+(j-b)*r2)/span);
      if((i-a-(u-a)*p)**2+(j-b-(v-b)*p)**2<w*w*(.35+p*.54))
        pixels[k]=pack(mix(unpack(pixels[k]),0x162343,.42*strength));
    }
  }
}
function mistBands(t){
  const fog=clock.fog;
  if(fog<.42)return;
  const c=mix(0x7b90b8,0xe8f6fc,clock.dayLight);
  for(let j=0;j<20;j++){
    const x=(hash(j,6)*W*2+(t*W/16)*(1+j%2))%(W*2)-W*.5;
    const y=seaLine+hash(j,9)*H*.56-37;
    const width=40+hash(j,26)*147,ht=5+hash(j,24)*19;
    for(let k=-ht;k<=ht;k+=1){
      const m=1-(k/ht)**2,dx=width*sqrt(m);
      const b=round(y+k),a=clamp((fog-.35)*.23*m);
      if(b<0||b>=H)continue;
      for(let i=max(0,ceil(x-dx));i<=min(W-1,x+dx);i++){
        const q=b*W+i;
        if(depth[q]>-1e4&&depth[q]>(hero.x*sa+hero.z*ca)*ct-44)continue;
        pixels[q]=pack(mix(unpack(pixels[q]),c,a*(1-((x-i)/dx)**2)));
      }
    }
  }
}

const dials=new Map(),canopies=new Map();
function hands(x,z,h){
  if(ca<0)return;
  const [u,v]=project(x,z,h);
  if(u< -16*scale||u>W+16*scale||v< -16*scale||v>H+16*scale)return;
  for(let i=0;i<2;i++){
    const index=round(clock.min/(i?1:12))%60,k=index+i*60;
    if(!dials.has(k)){
      const arm=new Stack(-12,12,-1,1,-12,12),len=i?10:7,a=TAU*index/60;
      arm.line(0,0,0,len*sin(a),0,len*cos(a),lit(i?0x682c31:0x31233b),i?0:1);
      dials.set(k,arm.finish());
    }
    stamp(dials.get(k),x,z,h);
  }
}
function rainUmbrella(n,h){
  if(clock.rain<.18||n.id===2||n.id>=6)return;
  if(!canopies.has(n.id)){
    const c=[0x46509b,0xf5737d,0xcc573e,0xaf63b1,0x239992,0xf59742][n.id];
    const o=new Stack(-22,22,-20,20,-28,15);
    o.line(-6,0,-23,-6,0,9,0x472434,1);
    for(let x=-16;x<=16;x++)for(let z=-16;z<=16;z++){
      const r=hypot(x,z),a=Math.atan2(x,z)*4,pleat=abs(sin(a));
      if(r>16-pleat*1.6)continue;
      const y=round(10-9*(r/16)**1.7+.7*pleat);
      const seam=pleat<.19;
      o.put(x-4,z,y-1,r>14?0x402038:shade(c,.72));
      o.put(x-4,z,y,seam||r>14?0xffd49b:shade(c,cos(a)>.05?1.17:.94));
    }
    o.ball(-4,0,11,1.7,1.7,2,brass);
    canopies.set(n.id,o.finish());
  }
  stamp(canopies.get(n.id),n.x,n.z,h+(n.id===5?34:43),-yaw);
}
