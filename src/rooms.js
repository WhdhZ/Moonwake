// Cutaway rooms are built from the same slices as the quay. A wall can
// be lifted out of the view independently of its furniture and collision.
let room=null,doorway=null,roomView=null;
const chambers={},inside=()=>room!==null;
const floorboards=0x82483c,mahogany=0x552c31,creamWood=0xd8915b,trimGold=0xf0ab4f;
const entrances=[
  {x:56,z:7,type:'door',room:'station',name:'进入候船屋'},
  {x:56,z:-122,type:'door',room:'station',name:'从后门进入候船屋'},
  {x:516,z:-26,type:'door',room:'tower',name:'进入灯塔工坊'}
];
const mat={x:0,z:81,type:'exit',name:'出门'};
const floorPlan={
  station:[
    {x:44,z:-54,type:'loft',name:'上楼 · 海风阁'},
    {x:-75,z:-44,type:'ticket',name:'给船票盖章'},
    {x:8,z:-55,type:'books',name:'翻阅值班簿'},
    {x:88,z:-49,type:'hearth',name:'用鲜鱼煮汤'},
    {x:-85,z:19,type:'tea',name:'喝杯热茶'},
    {x:81,z:45,type:'bed',name:'唤猫回窝'},
    {x:-70,z:69,type:'chest',name:'打开旅行箱'}
  ],
  tower:[
    {x:0,z:-54,type:'lens',name:'切换灯镜颜色'},
    {x:-77,z:-50,type:'log',name:'阅读航海日志'},
    {x:85,z:-46,type:'scope',name:'转动黄铜望远镜'},
    {x:83,z:29,type:'chart',name:'查看航海图'},
    {x:-81,z:47,type:'chest',name:'打开水手箱'}
  ]
};
const roomBlocks={
  station:[[36,-87,55,-54],[-122,-82,-37,-40],[-26,-88,36,-63],[62,-89,110,-57],
    [-123,-12,-103,49],[-94,7,-67,37],[-94,65,-59,81],[99,-16,123,6],[108,57,122,79]],
  tower:[[-121,-84,-45,-50],[-29,-86,29,-38],[66,-69,106,-42],[63,12,111,52],
    [-100,41,-62,59],[-124,-10,-103,26],[97,67,121,82]]
};
function entranceNear(){
  return entrances.find(n=>separation(hero,n)<24&&
    (n.z===7?hero.z>=5:n.z===-122?hero.z< -112:hero.z> -33));
}
function nearestInside(){
  let best=Infinity,choice=null;
  for(const p of [mat,...floorPlan[room]]){
    const d=separation(hero,p);
    if(d<best&&d<(p===mat?23:34)){best=d;choice=p}
  }
  return choice;
}
function modelBox(x,X,z,Z,h,paint){
  const m=new Stack(x,X,z,Z,-4,h);paint(m);m.finish(false,2);partition(m);return m;
}
function rug(o,x,z,w,d,c1,c2,star=false){
  for(let i=-w;i<=w;i++)for(let j=-d;j<=d;j++){
    const u=abs(i),v=abs(j),edge=star?round((1-hypot(i/w,j/d))*d):min(w-u,d-v);
    if(edge<0)continue;
    let c=c1;
    if(edge===0||edge===8)c=0x381f37;
    if([1,6,9].includes(edge))c=c2;
    if(edge>=2&&edge<=5&&((u+v)%8<3))c=c2;
    if(edge>11){
      const e=u+v;
      if(star){
        const a=Math.atan2(j,i),r=hypot(i,j);
        const p=(a+PI*2+PI/8)%(PI/4)-PI/8,ray=r*(cos(p)+3*abs(sin(p)));
        if(ray<d*.74)c=p>0?0xffd178:0xa06240;
        if(abs(r-d*.51)<1||abs(r-6)<1)c=c2;
      }else if((e%21===0||e%21===2)&&abs(v-u)%9<4)c=shade(c2,.75);
      if(e<12)c=e<5?0xffcf6d:e<9?0x812843:c2;
    }
    o.put(x+i,z+j,27,shade(c,.88+hash(i,j)*.17));
  }
  if(!star)for(let i=-w;i<w;i+=3)for(const k of [-1,1])o.box(x+i,z+k*d-(k<0?4:0),27,2,5,1,c2);
}
function timberFloor(o,tower){
  o.box(-133,-94,8,267,190,5,0x251c32);
  o.box(-132,-93,13,265,188,11,tower?0x283b56:0x502935);
  o.box(-134,-95,15,269,192,2,tower?0x467582:0x9d573c);
  o.box(-133,-94,22,267,190,4,mahogany);
  for(let z=-90;z<95;z+=10){
    const palette=tower?[0x45556a,0x405064,0x455d6c,0x38516c]:[0x854941,0x87493b,0x9e5741,0x9a5445];
    for(let x=-130;x<131;){
      const w=min(ri(28,65),131-x),c=pick(palette);
      o.box(x,z,26,w,min(10,95-z),1,(i,j)=>shade(c,(i===0||j===9?.66:j===0?1.24:.88)+noise(i/8,j*3)*.19));
      for(const k of [2,w-2])if(k>0)o.put(x+k,z+2,26,0x432533);
      x+=w;
    }
  }
  for(let y of [2,18,25])o.box(-133,94,y,267,2,2,y===18?0xb07240:0x382338);
  for(let x of [-126,-82,-35,29,78,121])o.box(x,91,1,8,5,24,0x312232);
  for(let x of [-132,129])o.box(x,-92,22,5,188,6,0x563238);
  if(tower)rug(o,0,11,50,45,0x1b3451,0xca9756,true);
  else rug(o,1,5,51,45,0x883449,0xe0a65b);
  rug(o,0,80,21,9,0x2e686a,0xde9052);
  for(let j=0;j<3;j++)for(let k=-5;k<=5;k++)o.put(k,81+j-round(abs(k)*.7),28,lit(0xffde8e));
  for(let x of [-27,27]){
    o.box(x-2,88,26,5,6,13,mahogany);o.box(x-3,87,39,7,8,2,brass);
    lantern(o,x,90,46,3);
  }
  o.lamp(0,28,81,119,tower?.65:.8);
}
function arch(o,x,z,side,tower){
  const teal=tower?0x355577:0x247278;
  function paint(i,h,c,k=0){o.put(x+(side?k:i),z+(side?i:k),h,c)}
  for(let i=-23;i<=23;i++){
    const top=91+round(16*sqrt(max(0,1-(i/22)**2)));
    for(let j=49;j<=top;j++){
      const steel=abs(i)>19||j<53||j>top-4;
      const wave=sin((j-54)*4.2);
      let c=j<67?mix(0x15577d,0x608cce,noise((i+x+z)*.17,j*5)):mix(0x80b7ce,0x10174e,clamp((j-66)/35));
      if(j===67)c=0xc5b2cc;
      if((x!==58||side)&&j>=67&&j<69+round(3*cos(i*.2)+2*sin(i*.5)))c=0x224272;
      if(x===-62&&!side&&i>-8&&i<-3&&j>67&&j<83)c=j===80?0xffc971:0x23264b;
      if(!side&&x===58&&(i+7)**2+(j-88)**2<38)c=0xfff5bc;
      if(j>70&&hash(i+x,j+z)>.976)c=0xdaedff;
      if(!side&&x===58&&j<66&&abs(i+7+wave*1.7)<1+hash(i,j)*3)c=0xffdf9c;
      paint(i,j,steel?0x462534:lit(c)|0x2000000,2);
      if(abs(i)===19||j===top-4||j===52)paint(i,j,brass,3);
      if(abs(i)<=19&&(i===2||i===3||j===73||j===74))paint(i,j,0x452d3e,4);
      if(abs(i)>18+sin((j-54)*.06)*4-(j>90?(j-90)*.64:0))paint(i,j,j===68||j===69?trimGold:shade(teal,.68+(i%4===0?.6:.27)),5);
    }
    for(let k=3;k<10;k++)for(let j=47;j<51;j++)paint(i,j,j===50?creamWood:mahogany,k);
  }
  o.lamp(x+Number(side)*16,z+Number(!side)*16,59,48,.48,19,0x78dfff);
}
function paneling(o,tower,left=false){
  if(left){
    for(let h=27;h<111;h+=7)o.box(-131,-90,h,5,178,7,(i,j,k)=>k===6?0x251e32:tower?0x335269:0x6a3835);
    for(const z of [-89,-27,33,82])o.box(-133,z,26,10,6,90,mahogany);
    for(const y of [33,47,108])o.box(-132,-89,y,8,180,4,0x402434);
    for(let z of [-56,6,61])arch(o,-125,z,true,tower);
    o.box(-133,-94,114,12,187,4,0x9b5844);
    return;
  }
  const one=tower?0x265065:0x793f37;
  for(let h=27;h<=123;h+=7)o.box(-131,-93,h,263,5,7,(i,j,k)=>shade(one,(k===6?.46:k===0?1.16:.88)+noise(i/6,k)*.12));
  for(let x=-128;x<=126;x+=6)o.box(x,-88,26,5,2,23,tower?0x284055:0x522c32);
  for(const x of [-131,-84,-35,32,80,124]){
    o.box(x,-96,26,7,11,103,0x3a2330);
    o.box(x+2,-85,31,2,1,90,0x874131);
    for(let h of [31,48,110,121])o.box(x-1,-93,h,9,9,3,h===48?brass:mahogany);
  }
  for(const y of [29,47,109,121,126])o.box(-132,-94,y,265,11,4,y===47||y===126?0x955237:0x442432);
  for(let x of [-62,58])arch(o,x,-88,false,tower);
  if(tower){
    for(let x of [-105,105])arch(o,x,-88,false,true);
    for(let i=0;i<12;i++)o.line(0,-84,90,round(sin(i*PI/6)*25),-84,90+round(cos(i*PI/6)*25),0xb28142);
    o.ball(0,-82,90,16,2,16,0x314b59);o.ball(0,-79,90,12,1,12,0x8cc6c2);
    o.line(0,-78,77,0,-78,105,0x642837,1.2);
  }else{
    clockFace(o,1,-84,95,17);
    for(let x of [-113,108])for(let h of [63,83,101]){
      o.box(x-9,-87,h,18,5,13,0x3c2633);o.box(x-7,-81,h+2,14,1,9,0xc68050);
      o.box(x-5,-80,h+5,10,1,4,0x594052);
    }
  }
  for(let x of [-96,-33,35,109]){
    o.line(x,-77,123,x,-77,101,brass,1);
    lantern(o,x,-77,96,5);
  }
  for(let x of [-122,-40,42])rope(o,[x,-80,121],[x+80,-80,121],9,deep,1,5);
}
function books(o,x,z,n){
  for(let i=0;i<n;i++){
    const h=ri(8,14);
    o.box(x+i*4,z,47,3,8,h,pick([0x79394b,0x3c7280,0x834732,0x39506c,0xb37644]));
    o.box(x+i*4,z+7,45+h,3,1,1,0xffcf74);
  }
}
function cabinet(o,x,z){
  o.box(x,z,27,58,16,37,mahogany);
  for(let i=0;i<4;i++){
    o.box(x+1+i*14,z+16,29,13,2,13,0x925039);
    o.box(x+7+i*14,z+18,34,2,1,3,brass);
  }
  o.box(x,z+15,45,58,5,2,creamWood);books(o,x+3,z+13,13);
  o.box(x-2,z-1,64,62,21,3,creamWood);
  lantern(o,x+46,z+8,73,4);
  o.box(x+6,z+4,67,15,12,3,0x80413d);o.box(x+6,z+4,70,15,12,1,0xffde99);
}
function chest(o,x,z){
  o.box(x-17,z-8,27,35,17,13,0x562a30);
  for(let j=0;j<6;j++)o.box(x-17,z-8+j,40+j,35,17-j*2,1,j===0?brass:0x984530);
  for(let i of [-13,11])o.box(x+i,z-9,28,3,19,17,0x422938);
  o.box(x-2,z+9,35,5,2,7,brass);o.box(x,z+11,37,1,1,3,deep);
}
function desk(o,x,z,w,d){
  for(let i of [2,w-5])for(let j of [2,d-5])o.box(x+i,z+j,27,4,4,18,mahogany);
  o.box(x,z,42,w,d,4,mahogany);o.box(x,z,46,w,d,1,creamWood);
  for(let j=0;j<d-2;j+=6)o.box(x+1,z+j,47,w-2,min(5,d-j),1,0x99533e);
}
function crock(o,x,z){
  o.ball(x,z,51,6,5,4,0x447883);o.box(x-2,z-2,55,5,5,1,brass);
  o.line(x-3,z,50,x-8,z,55,0x8cbbbc,1.5);
  for(let i of [-8,7]){
    o.box(x+i,z+7,48,4,4,4,0xffdda3);o.box(x+i+1,z+8,52,2,2,1,0x703537);
  }
  o.lamp(x,z,58,39,.69);
}
function lounge(o){
  // Brass ticket grille, punched cards and the old lever register.
  o.box(-120,-80,27,78,28,24,0x703338);
  for(let i=0;i<5;i++)o.box(-119+i*15,-52,30,14,2,17,0xa45836);
  o.box(-123,-82,49,84,40,4,mahogany);o.box(-124,-82,53,86,40,2,creamWood);
  for(let i=-115;i<=-44;i+=6)o.box(i,-68,55,1,2,26,brass);
  for(let h of [67,79])o.box(-118,-68,h,76,3,2,0x7d4832);
  for(let h of [82,84])o.box(-120,-71,h,79,8,3,0x2b594f);
  o.box(-112,-61,55,17,12,14,0x2e474d);o.box(-112,-49,56,17,4,5,0x456369);
  for(let i=0;i<4;i++)o.box(-110+i*4,-47,60,2,2,2,trimGold);
  o.box(-111,-48,64,14,1,3,lit(0xffcf73));
  for(let i=0;i<3;i++)o.box(-85+i*5,-57,55,4,9,2,0xfed89b);
  lantern(o,-53,-53,62,4);
  cabinet(o,-26,-84);
  // Brick hearth, black iron firebox, brass fender and split firewood.
  for(let j=0;j<15;j++)for(let i=0;i<4;i++){
    const x=64+i*11+(j%2)*3;
    o.box(x,-87,27+j*5,10,18,5,shade(0x874031,.75+rnd()*.4));
  }
  o.box(67,-69,27,40,6,33,0x402233);o.box(72,-63,29,30,2,26,0x221932);
  o.box(60,-89,60,53,32,4,0x382331);o.box(60,-89,64,53,32,1,0xbb7647);
  o.box(61,-68,27,51,16,2,0x89504b);
  for(let h of [31,33])o.line(75,-60,h,98,-56,h,0x9d4828,1.7);
  o.lamp(86,-49,38,85,2.25,52,0xff7222);lantern(o,66,-66,72,4);
  o.box(-122,-11,27,20,63,11,mahogany);
  o.box(-123,-11,38,5,63,17,0x742e41);
  for(let z of [-9,12,33])o.box(-118,z,38,17,18,5,0x973849);
  desk(o,-95,5,30,33);crock(o,-81,19);
  pot(o,110,-5,27,9,marigold);pot(o,116,68,27,8,iris);
  chest(o,-75,73);
  o.ball(81,44,29,19,14,4,0x8b4333);o.ball(81,44,32,17,12,3,0xcb7b50);
  o.ball(81,44,34,14,10,2,0xb04751);
}
function atelier(o){
  cabinet(o,-110,-79);chest(o,-81,49);
  for(let i=0;i<3;i++)crate(o,-121+i*2,-3,27+i*11,19,19,11);
  pot(o,110,74,27,8,iris);
  // The lighthouse optic and its concentric copper flanges.
  for(let h=27;h<=84;h++){
    const foot=h<42,band=h%6===0||h===82;
    const r=foot?24-floor((h-27)/3):h>=80?23-(h-80)*3:band?20:18;
    roundwork(o,0,-60,h,r,foot?0x32435a:band||h>=80?brass:lit(h%3?0x417d95:0x60b7b5));
  }
  for(let i=0;i<8;i++)o.box(20*sin(i*PI/4),-60+20*cos(i*PI/4),41,2,2,41,0x63423a);
  o.ball(0,-60,87,6,6,5,brass);
  o.lamp(0,-60,61,86,.46);
  desk(o,62,12,52,40);
  o.box(67,17,48,35,27,1,0xffd696);
  for(let i=0;i<26;i++)o.put(68+i,30+round(6*sin(i*.47)),49,0x744139);
  for(let i of [69,101])o.box(i,16,48,3,31,3,0xdd9c5b);
  o.ball(85,26,49,5,5,1,brass);o.line(82,23,50,88,29,50,0xa63d36);
  lantern(o,106,38,55,4);
  for(let k=0;k<3;k++)o.line(83,-54,56,83+sin(k*TAU/3)*16,-54+cos(k*TAU/3)*16,27,0x7d4939,2);
  o.ball(83,-54,56,6,6,6,0xb57843);
  for(let z of [-120,119])post(o,z,18);
}
// Build the two reverse angles with the same local axes as the north
// wall. The central glazed door lines up with the mat at the entrance.
function southWall(stack,tower,right){
  const o=Object.create(stack);
  o.put=(x,z,h,c)=>stack.put(-x,-z,h,c);
  o.lamp=(x,z,h,...tail)=>stack.lamp(-x,-z,h,...tail);
  if(right){
    paneling(o,tower,true);
    for(let z of [-25,31]){
      o.box(-122,z-3,63,8,7,2,brass);
      o.line(-119,z,61,-116,z,90,mahogany,1.3);
      lantern(o,-115,z,78,5);
    }
    return;
  }
  const wood=tower?0x244967:0x723c36;
  for(let j=0;j<14;j++)o.box(-131,-96,27+j*7,263,5,7,(i,z,k)=>shade(wood,(k===6?.53:k===0?1.12:.84)+.2*noise(i*.11,8*j)));
  for(let x of [-130,-83,-27,23,79,124])o.box(x,-97,27,7,9,99,0x352131);
  for(let h of [32,47,109,120])o.box(-131,-96,h,263,10,4,h===47?0x9e5636:0x422435);
  o.box(-133,-97,124,267,14,4,0x985444);
  for(let u of [-56,56]){
    arch(o,u,-90,false,tower);
    const s=Math.sign(u);
    o.line(u,-85,112,108*s,-85,110,brass);
    lantern(o,79*s,-81,93,5);
    rope(o,[u,-80,118],[s*122,-80,118],9,deep,1,5);
  }
  for(let x=-20;x<=20;x++)o.box(x,-91,27,1,4,74,x%5===0?0x482833:tower?0x296372:0x924532);
  for(let x of [-22,-1,20])o.box(x,-90,27,3,5,76,0x442433);
  for(let x of [-20,2]){
    o.box(x,-86,57,18,3,39,0x592e31);
    for(let u=2;u<16;u++)for(let h=60;h<94;h++){
      let c=0xffaf55;
      if(u===8||h%12===8)c=0x713532;
      else if(h>83)c=0xffec9a;
      else if(h<72)c=0xe06c30;
      o.put(x+u,-83,h,lit(c));
    }
  }
  for(let y of [31,54,98])o.box(-22,-86,y,45,5,3,mahogany);
  for(let x of [-5,5])o.ball(x,-82,51,2.3,2.3,2.3,brass);
  o.box(-26,-91,102,53,10,4,0x422034);o.box(-23,-87,105,47,6,1,creamWood);
  o.lamp(0,-72,68,64,1.4,35,0xff8538);
  // A life ring and the little model boat above the coat pegs.
  ring(o,104,-85,81,15,true);
  o.line(104,-84,121,104,-83,95,brass);
  o.line(-115,-85,67,-93,-85,67,0x40253a,1.4);
  o.line(-104,-85,69,-104,-85,94,brass,1.1);
  for(let j=0;j<19;j++){
    const n=1+floor((19-j)*.65);
    o.box(-104-n,-84,74+j,n,2,1,0xffdfa5);
    if(j<14)o.box(-102,-84,74+j,1+floor((14-j)*.54),2,1,0xd96543);
  }
  for(let j=0;j<5;j++)o.box(-113-j,-83,68+j,20+j*2,3,1,j===4?brass:0x75383a);
  o.box(-119,-88,64,32,10,3,0x482532);
  for(let x of [-18,18])rope(o,[x,-80,117],[x*3,-80,118],6,deep,1,3);
}
function buildChamber(id){
  const tower=id==='tower';
  const roomFloor=modelBox(-142,142,-102,104,120,o=>{
    timberFloor(o,tower);
    if(tower)atelier(o);
    else if(id==='station'){
      lounge(o);
      for(let i=0;i<6;i++)o.box(36,-58-i*5,27,19,5,3+i*4,i%2?0x925136:0xc57841);
      lantern(o,46,-79,65,4);
    }else rug(o,0,3,46,40,0x21546c,0xffb857,true);
  });
  const rear=modelBox(-137,137,-99,-55,137,o=>paneling(o,tower));
  const side=modelBox(-139,-102,-101,102,126,o=>paneling(o,tower,true));
  const front=modelBox(-137,137,55,100,137,o=>southWall(o,tower,false));
  const right=modelBox(98,139,-103,103,127,o=>southWall(o,tower,true));
  return {roomFloor,rear,side,front,right};
}

let insideDirty=false,cutaway=[],sleeping=0,lensTint=0,scopeAngle=0;
function restorePose(x,z,cx,cz,dir){
  nestTime=catIdle=0;respawn();Object.assign(hero,{x,z,facing:dir,look:dir,aim:dir});
  cat.x=cx;cat.z=cz;cat.facing=dir;hasWalked=true;
  actionClock=petTime=airTime=sleeping=0;
  insideDirty=true;trackingLayer=null;
}
function enterRoom(id,door=entrances.find(p=>p.room===id)){
  if(room)return;
  roomView={yaw,tilt,zoom,panX,panY,followPair};
  doorway=door;
  chambers[id]??=buildChamber(id);
  room=id;
  yaw=.228;tilt=.602;zoom=1.025;panX=panY=0;followPair=false;
  restorePose(0,50,18,53,PI);
  studio.bell(.82);studio.mixScene();syncUI();
  if(id==='loft'){toast('欢迎回到海风阁　·　点旅居布置房间');return}
  toast('靠近菱形标记按 E 互动　·　从蓝色门垫出门',2600);
}
function exitRoom(home=false){
  if(!room)return;
  room=null;
  ({yaw,tilt,zoom,panX,panY,followPair}=roomView);
  const rear=doorway.z===-122,x=doorway.x,z=rear?-127:doorway.z+12;
  restorePose(x,z,x-15,z,rear?PI:0);
  if(home)respawn();
  ui("notice").hidden=true;studio.step(false);studio.mixScene();syncUI();
}
function roomCamera(){
  const {roomFloor,rear,side,front,right}=chambers[room];
  cutaway=[roomFloor];
  if(abs(ca)>.02)cutaway.push(ca>0?rear:front);
  if(abs(sa)>.02)cutaway.push(sa>0?side:right);
  const width=(abs(ca)*270+abs(sa)*193),height=(abs(sa)*270+abs(ca)*193)*st+129*ct;
  const fit=min((W-54)/width,(H-52)/height);
  scale=zoom*fit;
  const centre=followPair?1:clamp((zoom-1.1)/.7);
  ox=round(W*.5+panX-centre*(hero.x*ca-hero.z*sa)*scale);
  oy=round(H*.52+panY+scale*(lerp(61,44,centre)*ct-centre*(hero.x*sa+hero.z*ca)*st));
  seaLine=0;
  depth.fill(-1e5);mirrorDepth.fill(-1e5);
  for(let j=0;j<H;j++){
    const y=(j/H-.54)*2;
    for(let i=0;i<W;i++){
      const x=(i/W-.5)*2,d=clamp(1-x*x*.72-y*y);
      pixels[j*W+i]=ink(8+27*d,15+26*d,36+35*d);
    }
  }
  for(let i=1;i<=325;i++)pixel(hash(i,7)*W,hash(i,3)*H,0x87a6c4,.26*hash(i,6));
  renderWorld(cutaway,false);
  if(room==='loft')loftSurface();
  fixedDepth.set(depth);fixedColor.set(pixels);
}
function drawRoom(t){
  pixels.set(fixedColor);depth.set(fixedDepth);
  for(const prop of cutaway)flares(prop,t);
  if(room==='station')hands(1,-79,95);
  glassRain(t);
  function light(x,z,h,color,w,power){
    const [u,v]=project(x,z,h);
    beam(u,v,w*scale,color,power);
  }
  if(room==='station'){
    for(let i=0;i<13;i++){
      const u=(t*1.25+hash(i))%1;
      const [x,y]=project(75+hash(i,33)*22+2*sin(u*6),-56,32+u*19);
      for(let j=0;j<scale*(4-3*u);j++)for(let k=-2;k<2;k++)pixel(x+k,y+j,i%3===2?0xffe06f:0xff7520,1-u*.58);
    }
    light(87,-55,38,0xff6e12,33,.8+.26*sin(t*PI*4));
    for(let j=0;j<7;j++){
      const f=(t*.75+j/7)%1;
      const [x,y]=project(-81+sin(f*6)*2,18,55+20*f);
      puff(x,y,1000,scale*(1.2+2*f),0xffe9ce,(1-f)*.34);
    }
    if(sleeping>0&&hypot(81-cat.x,44-cat.z)<7){
      const [x,y]=project(81,44,57+sin(t*PI));
      glyph(x,y,['ooo','..o','.o.','o..','ooo'],{o:0xffefb2},2);
    }
  }else if(room==='loft')loftDetails(t);
  else{
    const lens=[0x61e6ff,0xff813a,0xff86da][lensTint];
    light(0,-40,66,lens,62,.51);light(0,-35,57,lens,30,.46+.15*sin(PI*t));
    for(let i=-14;i<25;i++){
      const r=i>19?7:i>3?5:3;
      const [x,y]=project(83+i*cos(scopeAngle),-54+i*sin(scopeAngle),58+i*.49);
      for(let j=-r;j<=r;j++){
        const c=i===24?0x95dded:i%7===0?0x693433:j<0?0xffcb6b:0xba793d;
        for(let k=0;k<ceil(scale);k++)for(let m=0;m<ceil(scale);m++)pixel(x+k,y+j*scale+m,c);
        if(scale>1)pixel(x,y+j*scale+1,c);
      }
    }
  }
  if(!sleeping)keepers(t);
  else{
    const prev=cat.rise;cat.rise=6*clamp((17-hypot(81-cat.x,44-cat.z))/8);keepers(t);cat.rise=prev;
  }
  catCues(t);
  for(const a of [...floorPlan[room],mat]){
    const [x,y]=project(a.x,a.z,a===mat?33:room==='tower'&&a.type==='lens'?100:61+sin(t*PI)*1.5);
    const near=a===target;
    glyph(x,y,['..a..','.aba.','abbba','.aba.','..a..'],{a:0x45243b,b:near?0xffffff:0xffc753},near?3:2);
  }
  for(let i=0;i<68;i++){
    const u=(t/8+hash(i,4))%1;
    const [x,y]=project(hash(i,9)*250-125,hash(i,3)*170-85,30+u*67);
    pixel(x,y,0xffdca0,sin(u*PI)*.55);
  }
  finishFrame();ctx.putImageData(frame,0,0);
}
function useFurniture(n){
  if(n.type==='loft'){goHome();return}
  if(n.type==='furnish'){useHome(n.id);return}
  if(n.type==='exit'){exitRoom();return}
  if(n.type==='books')converse({name:'值班簿 · 雾月十六'},['今夜无风，灯下停着一只三花猫。谁要是来找它，请告诉那人，猫在等一件黄色的雨衣。']);
  if(n.type==='log')converse({name:'灯塔航海日志'},['海上升起蓝雾时，守灯人把铜镜拨向东南方。那些小银鱼，就跟着光线一起回了港。','塔里有只旧水手箱。上次修船留下的零钱，留给下一位来帮忙的人。']);
  if(n.type==='ticket'){
    if(!bag.ticket){bag.ticket=1;earn(8,'盖好纪念船票');studio.bell()}
    else toast('纪念船票已盖章，按 B 查看');
  }
  if(n.type==='chest'){
    const key=room==='tower'?'towerBox':'stationBox';
    if(bag[key])toast('箱子里只剩一张旧报纸');
    else{bag[key]=1;bag.bait+=2;earn(15,'找到鱼饵 × 2');studio.bell(1.2)}
  }
  if(n.type==='tea'){useMeal('tea');studio.bell(1.35)}
  if(n.type==='hearth'){
    if(!bag.silver)toast('需要一尾银鱼，可以去夜市南边的钓台捕捞');
    else{bag.silver--;bag.soup++;saveBag();toast('消耗银鱼 × 1　·　得到鲜鱼汤 × 1');studio.bell(.94)}
  }
  if(n.type==='bed'){
    sleeping=8;studio.meow();toast('猫咪在窝里歇一会儿，走动就会跟上');
  }
  if(n.type==='lens'){lensTint=(lensTint+1)%3;studio.bell(.92);toast(['月蓝灯镜','琥珀灯镜','蔷薇灯镜'][lensTint])}
  if(n.type==='scope'){scopeAngle+=PI*.4;studio.step(false);toast('转动镜筒　·　'+['海面上有一群银鱼','远处的浮标正随潮水起伏','有一条船驶进了夜市'][round(scopeAngle/PI*2.5)%3])}
  if(n.type==='chart')ui('mapKey').click();
}
