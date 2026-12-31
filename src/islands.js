// Each island has its own vertical slices and baked lighting. The two long
// bridges are shallow stacks, so empty sea doesn't occupy a voxel volume.
function pierDeck(o,x,z,w,d,side=false){
  const n=side?w:d,l=side?d:w,wood=[0x715062,0x695265,0x89626b,0x735462,0x875c61];
  for(let i=0;i<n;i+=6){
    const c=pick(wood),k=min(6,n-i);
    const plank=(a,b)=>shade(c,((side?a:b)===0?1.15:(side?a:b)===5?.68:.92)+noise(a/9,b/2)*.18);
    o.box(x+(side?i:0),z+(side?0:i),24,side?k:l,side?l:k,2,0x503746);
    o.box(x+(side?i:0),z+(side?0:i),26,side?k:l,side?l:k,1,plank);
    for(let j of [3,l-4])o.put(x+(side?i+2:j),z+(side?j:i+2),26,0x30203a);
  }
  for(let j of [2,l-3]){
    o.box(x+(side?0:j-1),z+(side?j-1:0),18,side?w:4,side?4:d,6,0x432c43);
    for(let i=3;i<n;i+=34){
      let X=x+(side?i:j),Z=z+(side?j:i);
      o.box(X-3,Z-3,-1,7,7,24,0x372d44);
      o.box(X-4,Z-4,14,9,9,2,0x252737);
    }
  }
}
function quay(o,X,Z,w,d,east){
  const erosion=(a,b)=>max(0,29-min(a,w-a-1)-min(b,d-b-1));
  const pavement=east?[0x415e6b,0x526e79,0x496273,0x455974]:[0x715664,0x5d485e,0x635467,0x5e536b];
  for(let j=0;j<d;j++)for(let i=0;i<w;i++){
    const x=X+i,z=Z+j;
    if(erosion(i,j))continue;
    const edge=min(i,j,w-1-i,d-1-j,min(i,w-1-i)+min(j,d-1-j)-29);
    const u=i+floor(j/9)%2*9;
    const k=noise(x/22,z/17);
    let c=pavement[floor(hash(floor(u/18),floor(j/9),4)*4)];
    c=shade(c,(j%9===8||u%18===0?.69:j%9===0?1.16:.95)+hash(x,z)*.13);
    let meadow=east&&(z<17||z>114||x>605||x<391)&&abs(x-515)>33&&abs(z-79)>32;
    if(meadow&&edge>7)c=mix(c,hash(x,z)<.045?0x7c9c78:0x226065,clamp(.56+k));
    if(edge<6)c=shade(east?0x83949a:0x997579,(i%16===0||j%16===0?.67:.93)+hash(i,j)*.13);
    o.put(x,z,26,c);o.put(x,z,25,0x373349);
    if(edge<2){
      for(let h=0;h<25;h++){
        const e=(i+j+floor(h/6)%2*8)%17;
        o.put(x,z,h,shade(0x454563,(h%6===5||!e?.51:.73)+h*.011+hash(x,z,h)*.06));
      }
    }
    if(edge===0&&rnd()<.05)ivy(o,x,z,26,ri(6,22));
    if(meadow&&edge>7&&k>.5&&rnd()<.027)o.box(x,z,27,1,1,ri(1,4),pick([0x70a263,0x467861,0x60a19c]));
  }
}
function post(o,x,z,tall=false){
  const h=tall?92:47;
  o.box(x-2,z-2,0,5,5,h,0x462939);
  o.box(x-3,z-3,27,7,7,7,0x263245);
  o.box(x-3,z-3,h-3,7,7,2,brass);o.box(x-3,z-3,h-1,7,7,2,0x713e39);
  if(tall)o.box(x-1,z-3,39,1,1,h-46,0xb76b50);
}
function promenade(o){
  pierDeck(o,-80,57,278,48);
  pierDeck(o,-72,159,91,49);
  for(const x of [-67,12]){
    post(o,x,201);rope(o,[x,154,36],[x,201,43],7,brass,2);
    lantern(o,x,207,46,4);
  }
  for(const x of [75,177])pot(o,x,96,27,6,iris);
  for(let x of [-82,198])ring(o,x,80,13,9,false,true);
}
function walkway(o,x,z,w){
  pierDeck(o,x,z,w,60,true);
  for(const v of [z+1,z+58]){
    let a=x+7;
    for(let i=0;i<=4;i++){
      const u=round(x+7+(w-14)*i/4),tall=v===z+1&&i%2===0;
      post(o,u,v,tall);
      if(i)rope(o,[a,v,42],[u,v,42],5,0xba885c,2);
      if(tall){
        if(i)rope(o,[round(x+7+(w-14)*(i-2)/4),v,90],[u,v,90],16,0x282137,1,4);
        lantern(o,u,v+6,78,5);
      }else if(i%2===1)lantern(o,u,v,52,3);
      if(i%2===0)o.lamp(u,v,37,55,.85);
      a=u;
    }
  }
  for(let k=0;k<3;k++)for(const sign of [-1,1])o.line(x+w/2-8+k*7,z+21,26,x+w/2+k*7,z+29,26,0xffc567);
}
function maple(o,x,z,size=1,pink=false){
  branch(o,[[x,z,25,8],[x+4,z-3,54,6],[x-6,z-1,76,4],[x+2,z-4,98,2]]);
  const cols=pink?[0x392444,0x733455,0x9a3d62,0xd55a74,0xf28291,0xffbfad]:
    [0x391e41,0x71263d,0xa73339,0xd74a2b,0xf97a2e,0xffb441];
  for(let i=0;i<9;i++){
    const a=i*2.4,r=33*size*sqrt(i/8),X=x+round(r*cos(a)),Z=z+round(r*sin(a)),h=round(107-(i*.67)**2);
    o.line(x,z,58,X,Z,h-7,0x4b293c,2.4);
    for(let j=0;j<42;j++){
      const f=rnd()*TAU,k=rnd(),u=round(X+cos(f)*k*24*size),v=round(Z+sin(f)*k*17*size);
      const top=round(h+12-12*k+ri(-4,3)),rad=ri(4,10);
      o.ball(u,v,top,rad,rad*.8,rad*.61,(p,q,t)=>cols[clamp(floor(2.25+(t-top)*.35-(p-X)*.06+hash(p,q,t)*1.3),0,5)]);
    }
  }
  for(let i=0;i<115;i++){
    const a=rnd()*TAU,r=ri(9,45)*size;
    const u=round(x+r*cos(a)),v=round(z+r*sin(a));
    if(o.get(u,v,26))o.put(u,v,27,pick(cols.slice(2,5)));
  }
  lantern(o,x-12,z+17,64,5);
}

function shopCrest(o,x,z,skin){
  const wood=0x542639,face=[0x802d37,0x153c4f,0x462e65][skin],gold=lit(0xffc467);
  for(const j of [-14,14])o.box(x+j-1,z-1,73,3,4,18,wood);
  for(let u=-21;u<=21;u++)for(let v=-14;v<=14;v++){
    const r=(u/21)**2+(v/14)**2;
    if(r>1)continue;
    for(let w=-2;w<=2;w++)o.put(x+u,z+w,92+v,r>.89?wood:r>.72?gold:lit(face));
  }
  for(let side of [-1,1]){
    const Z=z+side*3;
    for(let u of [-15,15]){
      o.box(x+u-1,Z,92,3,1,1,gold);o.box(x+u,Z,91,1,1,3,gold);
    }
    if(skin===0){
      o.line(x-9,Z,84,x+8,Z,100,lit(0xffbc57),1);
      [0x80bc70,0xfff6c4,0xff8b99].forEach((c,i)=>{
        o.ball(x-5+5*i,Z,88+i*4,3.9,1.3,3.9,lit(c));
        o.put(x-6+5*i,Z+side,90+4*i,lit(0xffffff));
      });
    }else if(skin===1){
      for(let i=0;i<6;i++)o.box(x+6+i,Z,91-i,1,1,3+2*i,lit(0x6adcdf));
      o.ball(x-2,Z,92,8,1,5.5,lit(0x77f2eb));
      o.box(x-5,Z+side,89,8,1,2,lit(0xfff8ca));
      o.box(x-7,Z+side,92,2,1,3,lit(0x2e243f));
      o.put(x-7,Z+side,94,lit(0xffffff));o.box(x,Z+side,97,5,1,2,lit(0x42aaa9));
      for(let u=0;u<3;u++)o.put(x+u,Z+side,95-u,lit(0xebffff));
    }else{
      for(let j=0;j<2;j++){
        const u=j?-5:2,h=j?84:86;
        o.box(x+u,Z,h,5,1,10,lit(j?0xf297da:0xb77ced));
        o.box(x+u,Z,h+2,5,1,1,gold);
        for(let t=0;t<5;t+=2)o.put(x+u+t,Z,h-1,gold);
      }
      o.box(x-9,Z,93,18,1,6,lit(0xffa9cb));o.box(x-7,Z,97,13,1,1,lit(0xffecbe));
    }
  }
}
function stall(o,x,z,skin){
  const red=[0xc13842,0x168481,0x6057ac][skin],trim=[0xff7746,0x34ceae,0xa687eb][skin];
  o.box(x-36,z-18,27,73,35,3,0x78434b);
  o.box(x-33,z-15,30,66,4,39,0x44263b);
  o.box(x-33,z-12,46,66,3,21,lit(0xe88245));
  for(let j=-30;j<35;j+=10)o.box(x+j,z-10,45,2,2,22,0x6a3844);
  for(let j of [-33,32])for(let k of [-14,14]){
    o.box(x+j-1,z+k,27,4,4,47,0x542033);
    for(let y of [34,65])o.box(x+j-2,z+k-1,y,6,6,2,brass);
  }
  o.box(x-33,z+7,29,67,12,14,0x78313c);
  for(let j=-32;j<32;j+=5)o.box(x+j,z+19,30,4,1,12,0xa44e36);
  o.box(x-35,z+6,43,71,16,3,0xce814c);
  for(let j=-39;j<=39;j++){
    const stripe=floor((j+39)/9)%2;
    const color=stripe?0xffdfac:red;
    for(let k=-22;k<24;k++){
      const h=78-round(abs(k)*.40);
      o.box(x+j,z+k,h-2,1,1,3,shade(color,(j+39)%9===0?.72:1));
    }
    o.box(x+j,z+24,63-round(2*cos(j*.7)),1,2,8,color);
    o.put(x+j,z+26,63-round(2*cos(j*.7)),trim);
  }
  for(let j of [-28,28])lantern(o,x+j,z+25,57,3);
  for(let q=-2;q<=2;q++){
    const u=x+10*q;
    o.box(u-4,z+9,46,9,11,2,0xe2a964);
    for(let k=0;k<5;k++){
      const i=u+ri(-3,3),v=z+ri(11,18),h=ri(49,53);
      if(skin===1){
        o.line(i-3,v,49,i+3,v,h+1,0x92d5d7,1.4);o.put(i+3,v,h+1,deep);
      }else{
        o.ball(i,v,h,2.7,2.5,2.8,skin===0?pick([0xfe6034,0xffc12a,0xfbe69a]):pick([0xf9a8b1,0xffdda5,0xdd5b65]));
        o.put(i-1,v+1,h+2,lit(0xfff4cd));
      }
    }
  }

  shopCrest(o,x+(skin===2?10:0),z+9,skin);
  // Embroidered cotton fronts, gold fringe, and brass pins.
  for(let j=-30;j<=30;j++){
    const h=32+round(1.7*cos((j+1)*PI/10));
    o.box(x+j,z+20,h,1,1,43-h,shade(red,.93+.13*cos(j*1.2)));
    o.put(x+j,z+21,h,lit(0xffb364));
    if(j%10===0){
      o.put(x+j,z+21,41,brass);
      o.box(x+j,z+21,h-3,1,1,3,lit(0xe89741));
    }
  }
  o.lamp(x,z+21,56,43,.29,10,0xff941f);o.lamp(x,z+33,31,54,.58);
}
function vendorGoods(o){
  // The fishmonger's wooden livewell and translucent shoal.
  for(let h=27;h<41;h++)roundwork(o,-309,-30,h,12,(i,j)=>h===29||h===38?0x453449:(i+j)%4===0?0x8b4937:0xb77445,10);
  roundwork(o,-309,-30,39,10,(i,j)=>lit(hash(i,j)<.08?0x9bf6e9:0x387c90));
  for(let j=0;j<3;j++){
    const x=-314+j*5,z=-33+(j%2)*6;
    o.ball(x,z,40,2,3,1,lit(j?0xffb467:0xd1f9ee));o.put(x,z+2,41,deep);
    o.box(x-1,z-5,40,3,1,1,0xffe379);
  }
  // Jar cart, bamboo steamers and dango to the west of the tea shop.
  for(let z of [-51,-35])o.box(-538,z,27,26,3,13,0x784036);
  o.box(-540,-54,39,31,23,2,0xe4a05a);
  for(let x of [-532,-517]){
    ring(o,x,-36,33,6);
    for(let h=41;h<=50;h++)roundwork(o,x,-44,h,7,h%3===0?0x8b4838:0xdd9751,6);
    roundwork(o,x,-44,48,6,0x8c4838);
    for(let i=-1;i<2;i++)o.ball(x+i*3,-44+3*(i%2),50,2.8,2.8,2.3,lit(0xffebc2));
  }
  lantern(o,-535,-51,59,4);
  // Woven shawls on the rail behind the fabric shop.
  for(let x of [-334,-265])o.box(x,50,27,3,3,44,0x623439);
  o.box(-334,50,69,72,3,2,brass);
  for(let i=0;i<5;i++){
    const x=-330+i*13,h=38+i%3*5,c=[0xa03664,0x4caa9c,0xeb904c,0x8155a3,0xd04f4e][i];
    o.box(x,48,h,10,2,71-h,c);
    for(let y of [h+2,h+6,66])o.box(x,47,y,10,1,1,lit(0xffda8b));
    for(let j=0;j<10;j+=2)o.box(x+j,48,h-3,1,2,4,brass);
  }
}
let marketStands;
function westMarket(o){
  quay(o,-564,-146,318,306,false);
  marketStands=new Stack(-551,-249,-97,105,23,112);
  stall(marketStands,-469,-51,0);stall(marketStands,-360,-65,1);stall(marketStands,-298,73,2);
  for(const [x,z] of [[-469,-35],[-360,-50],[-298,82]])o.lamp(x,z,43,63,.62);
  // An old brass compass is set into the open square.
  for(let i=-40;i<=40;i++)for(let j=-40;j<=40;j++){
    const r=hypot(i,j),a=Math.atan2(j,i),u=(a+TAU+PI/8)%(PI/4)-PI/8;
    if(abs(r-36)<.8||abs(r-32)<.6||r<33&&r*(cos(u)+4*abs(sin(u)))<24)
      o.put(-398+i,-45+j,26,u<0?0xb78d67:0x967067);
  }
  maple(o,-518,49,1.08);maple(o,-296,-100,.84,true);
  for(const x of [-536,-427,-317]){
    post(o,x,-104,true);
    if(x>-536)rope(o,[x,-104,92],[x-109,-104,92],15,0x45273d,1,7);
  }
  for(const x of [-515,-395,-267]){
    post(o,x,1,true);
    if(x>-515)rope(o,[x,1,90],[x===-395?-515:-395,1,90],18,deep,1,7);
    lantern(o,x,7,79,6);
  }
  for(const x of [-508,-372,-303]){
    for(let i=0;i<5;i++)flowers(o,x+ri(-15,15),ri(137,151),27,8,marigold);
    lantern(o,x,150,41,4);
  }
  for(let j=0;j<2;j++){
    const x=-372+j*17;
    crate(o,x,109,27,15,17,14);if(!j)crate(o,x+4,110,41,16,16,12,0xbf6138);
  }
  for(let x of [-545,-425,-289])for(let i=0;i<4;i++)pot(o,x+ri(-4,5),-43+i*10,27,5,iris);
  pierDeck(o,-483,156,75,100);
  for(let x of [-480,-412]){
    for(let z of [167,208,250])post(o,x,z);
    lantern(o,x,250,53,4);rope(o,[x,167,42],[x,250,42],9,brass,2);
  }
  ring(o,-468,256,24,9,true);o.lamp(-450,229,34,77,1);
  crate(o,-478,190,27,17,13,14);vendorGoods(marketStands);marketStands.finish(false,1);
}
function roundwork(o,x,z,y,r,c,inner=0){
  for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){
    const d=i*i+j*j;
    if(d<=r*r&&d>=inner*inner)o.put(x+i,z+j,y,typeof c==='function'?c(i,j):c);
  }
}
function beacon(o,x,z){
  for(let y=27;y<=166;y++){
    const r=round(32-(y-27)*.084)+(y<35?5:0);
    const stone=(y<35||y>158)?0x414258:(y>=61&&y<82||y>=112&&y<133)?0xcb463d:0xd9c2a2;
    roundwork(o,x,z,y,r,(i,j)=>shade(stone,(y%6===1?.78:1)+hash(i,j,y)*.075),y===166?0:r-2);
    if(y%25===8)roundwork(o,x,z,y,r+1,shade(stone,.73),r-2);
  }
  for(let y=28;y<73;y++){
    const a=y>60?round(12*sqrt(max(0,1-((y-60)/12)**2))):12;
    o.box(x-a,z+26,y,a*2+1,8,1,deep);
    if(a>2)o.box(x-a+2,z+34,y,a*2-3,1,1,y>58?lit(0xffc25a):0x86443d);
  }
  for(let i=-8;i<=8;i+=4)o.box(x+i,z+35,29,1,1,30,0x522436);
  o.box(x+6,z+36,43,3,2,3,brass);
  for(let sign of [-1,1])lantern(o,x+sign*18,z+29,58,4);
  for(let y of [89,139])for(let j=0;j<4;j++){
    const a=j*PI/2,r=round(32-(y-27)*.084);
    for(let k=-5;k<=5;k++){
      const X=x+round(sin(a)*r+cos(a)*k),Z=z+round(cos(a)*r-sin(a)*k);
      const top=15-round(k*k*.16);
      o.box(X-1,Z-1,y,3,3,top,abs(k)>3||!k?deep:lit(0xffc769));
    }
  }
  for(let y=159;y<=166;y++)roundwork(o,x,z,y,27+floor((y-159)*.9),y===165?brass:0x293149);
  for(let y=167;y<=197;y++)roundwork(o,x,z,y,19,(i,j)=>lit(abs(i)<6||abs(j)<6?0x88a8c8:0x51678c),17);
  for(let i=0;i<16;i++){
    const a=i*PI/8;
    for(let r of [19,31]){
      const X=x+r*cos(a),Z=z+r*sin(a);
      if(i%2===0||r===31)o.box(X-1,Z-1,166,2,2,r===19?31:12,deep);
    }
  }
  for(let y of [173,178,195,197])roundwork(o,x,z,y,y>180?22:32,deep,y>180?18:30);
  for(let i=0;i<19;i++)roundwork(o,x,z,198+i,25-i,i%5?0xa73537:0x613041);
  o.box(x-1,z-1,213,3,3,18,0x262136);o.ball(x,z,231,2,2,2,brass);
  o.lamp(x,z,181,69,.35,42,0xb2daf2);o.lamp(x,z+43,38,77,1.3);
}
function eastGarden(o){
  quay(o,350,-155,318,328,true);
  beacon(o,516,-62);
  maple(o,407,-78,1.1,true);maple(o,615,-51,1,true);
  maple(o,624,105,.77);
  for(let i=0;i<79;i++){
    const x=pick([382,441,586,638])+ri(-13,13),z=ri(-122,141);
    if(z>31&&z<113)continue;
    flowers(o,x,z,27,ri(5,11),rnd()<.45?marigold:iris);
  }
  for(let x of [398,462,583,635]){
    pot(o,x,149,27,7,iris);
    post(o,x,-136,true);
    if(x!==398)rope(o,[x,-136,92],[x===462?398:x===583?462:583,-136,92],14,deep,1,5);
  }
  for(let x of [446,579]){
    streetLamp(o,x,10,27);
    for(let i=0;i<4;i++)flowers(o,x+ri(-9,9),10+ri(-8,4),27,7,iris);
  }
  pierDeck(o,480,168,76,56);
  for(let x of [484,551]){post(o,x,217);lantern(o,x,217,50,4)}
  o.lamp(515,196,34,63,.97);
}
const terrain=[];
function island(x,X,z,Z,h,build){
  const s=new Stack(x,X,z,Z,-4,h);
  build(s);s.finish(false,1);terrain.push(s);
}
function outerIslands(){
  island(-261,-66,1,73,103,o=>walkway(o,-248,10,173));
  island(184,366,36,118,103,o=>walkway(o,190,47,166));
  island(-581,-223,-164,262,137,westMarket);
  island(330,680,-169,235,236,eastGarden);
}
let nightTerrain;
const scenery=()=>withShores(clock.open?nightTerrain:terrain,hero.x,hero.z);
function drawTerrain(){renderWorld(scenery())}
