const timber=0x533442,deep=0x201d34,navy=0x14192e,brass=0xc88750;
function rope(o,a,b,sag,c,width=1,bulbs=0){
  const point=t=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)-sag*4*t*(1-t)];
  for(let i=0;i<40;i++){
    let p=point(i/40),q=point((i+1)/40);
    o.line(...p,...q,c);
    if(width>1){p[2]--;q[2]--;o.line(...p,...q,shade(c,.77))}
  }
  for(let i=1;i<=bulbs;i++){
    const [x,z,h]=point(i/(bulbs+1));
    o.box(x,z,h-3,1,1,4,deep);
    o.ball(x,z,h-4,1.48,1.48,1.93,lit(0xffb745));
    o.box(x,z+.5,h-5,1,1,2,lit(0xfff9ab));
    o.lamp(x,z,h-4,16,.24,13,0xff7618);
  }
}
function ring(o,x,z,h,r,bright=false,side=false){
  for(let i=-r-1;i<=r+1;i++)for(let j=-r-1;j<=r+1;j++){
    const d=hypot(i,j),k=min(abs(i),abs(j));
    if(d>r+.5||d<r*.56)continue;
    let c=(bright?(k<r*.17?0xffe5ac:0xed4a28):(k<r*.2?0x33354a:0x1f2739));
    if(d>r-.5||d<r*.62)c=shade(c,.65);
    if(side)o.box(x,z+i,h+j,3,1,1,c);
    else o.box(x+i,z,h+j,1,3,1,c);
  }
}
function crate(o,x,z,h,w,d,n,base=0x956052){
  o.box(x,z,h,w,d,n,shade(base,.54));
  for(let i=1;i<w-1;i+=4)o.box(x+i,z,h+1,min(3,w-i-1),d,n-2,shade(base,.77));
  for(let j=0;j<d;j+=4)o.box(x,z+j,h+n-1,w,min(3,d-j),1,base);
  for(let i of [0,w-2]){
    o.box(x+i,z-1,h,2,d+2,n,base);
    o.put(x+i,z+d,h+n-2,deep);o.put(x+i,z+d,h+1,deep);
  }
  for(let k of [0,n-2])o.box(x,z-1,h+k,w,d+2,2,base);
  o.line(x+1,z+d,h+1,x+w-2,z+d,h+n-2,base,1);
}
function lantern(o,x,z,h,r=4){
  let m=ceil(r*1.45);
  for(let k=-m;k<=m;k++){
    let radius=r*(.96-.29*(k/m)**4);
    let c=abs(k)===m?0x32213a:abs(k)===m-1?lit(0xf66822):lit(k%3?0xffdb68:0xffa32d);
    for(let i=ceil(-radius);i<=radius;i++)for(let j=ceil(-radius);j<=radius;j++){
      if(hypot(i,j)>radius+.21)continue;
      o.put(x+i,z+j,h+k,(abs(k)<m-1&&abs(i)<r*.34)?lit(0xffef9c):c);
    }
  }
  o.box(x-1,z-1,h-m-2,3,3,2,deep);
  o.lamp(x,z,h,r*8,1.2,r*6,0xff7025);
}
function streetLamp(o,x,z,base){
  o.box(x-2,z-2,base,5,5,80,0x283047);
  o.box(x-4,z-4,base,9,9,5,0x1b2439);
  o.box(x-3,z-3,base+4,7,7,13,0x2f394d);
  for(let h of [5,16,62,74,79])o.box(x-3,z-3,base+h,7,7,2,h===16||h===74?brass:deep);
  o.line(x+1,z,base+59,x+16,z,base+75,0x353349,1.5);
  o.box(x-5,z-2,base+74,29,5,3,0x38263a);
  o.line(x+19,z,base+76,x+19,z,base+70,deep,1.2);
  const X=x+19,Y=base+62;
  o.box(X-4,z-4,Y-6,9,9,13,lit(0xffce62));
  o.box(X-2,z+4,Y-5,5,1,10,lit(0xfff9ba));
  o.box(X+4,z-2,Y-5,1,5,10,lit(0xffe499));
  for(let i of [-5,5])for(let j of [-5,5])o.box(X+i,z+j,Y-7,1,1,14,deep);
  o.box(X-6,z-6,Y-8,13,13,2,0x583348);
  for(let n=0;n<6;n++)o.box(X-9+n,z-9+n,Y+6+n,19-n*2,19-n*2,1,n?0x36536a:brass);
  o.lamp(X,z,Y,63,1.2,51,0xff8021);
  o.lamp(X,z,Y-42,53,1.57,0,0,1.3);
}
function pier(o){
  const stone=[0x485377,0x475775,0x46516c,0x515d79,0x565d78,0x57698a];
  const slab=[0x394663,0x414766,0x4a506a,0x313a55,0x343957,0x323f5d];
  o.box(-78,-140,-1,270,199,26,0x16233e);
  for(let row=0;row<4;row++){
    for(let x=-77;x<191;){
      let w=ri(10,24),b=pick(slab);
      let d=ri(2,4);
      o.box(x,58,row*6,min(w-1,192-x),d,6,(i,j,k)=>shade(b,(.92+.12*rnd())*(k?1:.7)*(row?1:.55)));
      x+=w;
    }
    for(let z=-141;z<60;){
      let d=ri(9,19),b=pick(slab);
      o.box(190,z,row*6,ri(3,5),min(d-1,61-z),6,shade(b,row?1:.53));z+=d;
    }
  }
  // Slate paving, worn edges and patches of still water.
  o.box(-78,-140,23,271,202,3,0x313d59);
  for(let z=-139;z<=60;z+=9)for(let x=-79;x<191;){
    let w=ri(13,25),c=pick(stone),end=min(w-1,192-x);
    for(let j=0;j<9;j++)for(let i=0;i<end;i++){
      let u=i+x,v=j+z; if(v>=57)continue;
      const damp=noise(u/19,v/8)*.7+noise(u/7,v/4)*.3;
      let color=damp>.71?mix(0x1e3358,0x5681a3,hash(v)*.73):shade(c,.93+.095*rnd());
      if(j===8)color=shade(color,.77);
      if(j===0&&rnd()<.5)color=shade(color,1.24);
      if(rnd()>.01)o.put(u,v,26,color);
    }
    x+=w;
  }
  for(let x=-79;x<193;x+=14)o.box(x,56,23,13,8,4,pick([0x74839b,0x606b87,0x8c8d9e]));
  for(let z=-139;z<63;z+=14)o.box(187,z,23,8,13,4,0x637994);
  // The trestle and its shadows are open underneath.
  for(let z of [68,109,151]){
    for(let x of [-69,-28,12]){
      o.box(x-4,z-4,-1,9,9,26,0x312740);
      o.box(x-5,z-5,11,11,11,3,0x121e36);
      o.line(x,z,6,x+18,z,23,0x502f36,2);
    }
    o.box(-73,z-4,14,92,9,7,0x452f40);
  }
  for(let x of [-70,-44,-12,12])o.box(x-3,62,19,7,98,5,0x432937);
  const plank=[0x81505a,0x6d4e5a,0x74505a,0x745360,0x885c5c,0x825866,0x785767];
  for(let z=64;z<161;z+=7){
    const w=ri(86,91),x=-72+ri(-1,1),base=pick(plank);
    o.box(x,z,23,w,6,4,base);
    for(let j=0;j<6;j++){
      const lighter=shade(base,j===0?1.31:j===5?.82:1);
      for(let i=0;i<w;i++){
        let v=noise((x+i)*.11,(z+j)*3);
        o.put(x+i,z+j,26,shade(lighter,.82+.35*v));
      }
    }
    for(let u of [-69,-63,9,13])o.put(u,z+ri(1,4),26,0x352739);
  }
  for(let x of [-68,12])for(let z of [111,154]){
    if(z===68&&x<0)continue;
    o.box(x-4,z-4,0,9,9,38,0x4c3744);
    o.box(x-4,z-4,37,9,9,2,0xa7715a);
    o.box(x-3,z-3,38,7,7,1,0x70515b);
    for(let y of [7,19,31,34])o.box(x-5,z-5,y,11,11,2,y>30?0xbb815a:0x182034);
    if(z!==111)rope(o,[x,z,34],[x,z-43,34],6,0xaa7c58,2);
  }
  for(let x of [61,134,177])ring(o,x,106,12,9);
  for(let x of [95,108]){
    o.box(x,107,-1,2,2,33,0xa2684d);o.line(x,107,31,x,98,31,0xb67958,1.3);
    o.line(x,98,31,x,98,26,0x965648,1);
  }
  for(let i=4;i<29;i+=6)o.box(95,108,i,14,2,1,brass);
  o.box(-71,70,27,5,5,15,0x283047);
  streetLamp(o,-69,72,40);
  rope(o,[-69,72,118],[4,5,102],14,0x242138,1,7);
  rope(o,[-69,72,120],[4,5,105],7,0x14162b);
  // Two horizontal rails at the back, well below the silhouette of the roof.
  for(let z=-136;z<6;z+=23){
    o.box(-78,z,24,4,4,25,0x59374a);
    o.box(-79,z-1,47,6,6,2,brass);
  }
  for(let h of [34,44])o.box(-77,-139,h,3,145,3,0x794550);
  for(let x=30;x<185;x+=30){
    o.box(x,100,26,5,5,18,0x493347);o.box(x-1,99,43,7,7,2,brass);
    if(x!==30)rope(o,[x+2,102,41],[x-28,102,41],6,0x92715e,2);
  }
  ring(o,137,105,43,11,true);
  crate(o,-52,119,27,17,15,14);
  crate(o,-62,105,27,16,14,11,0x875644);
  crate(o,152,12,27,22,21,20);crate(o,168,30,27,16,16,12,0x885343);
  lantern(o,-47,127,48,3);
  o.lamp(-52,128,37,34,1.2);
}
