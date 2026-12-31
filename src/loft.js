// Removable furniture is stamped into the cached room surface. Changing a
// layout never allocates another room or advances the terrain arena.
const furniture=[
 ['潮纹床',0],['小书橱',0],['琉璃鱼缸',0],['桂花茶桌',0],['香草盆',0],['三花猫窝',0],
 ['黄铜落灯',0],['绯红沙发',18],['星海琴',32],['花架',12]
];
const spots=[[-91,-54],[-30,-54],[30,-54],[91,-54],[-91,4],[91,4],[-91,60],[91,60]];
const pieces=new Map();
function furnishing(id,off=false){
  const cacheId=off?10:id;
  if(pieces.has(cacheId))return pieces.get(cacheId);
  const o=new Stack(-28,28,-28,28,0,73),wood=0x592d34,edge=0xc57645,
    gold=0xffbd57,linen=0xffedb8,blue=0x265374;
  function base(y,w,d){
    for(const i of [-1,1])for(const j of [-1,1])o.box(i*(w-4)-1,j*(d-4)-1,0,4,4,y,wood);
    o.box(-w,-d,y-4,2*w,2*d,4,wood);o.box(-w,-d,y,2*w,2*d,2,edge);
  }
  function bloom(x,z,y,color){
    o.ball(x,z,y+4,6,6,6,0xb14839);o.ball(x,z,y+8,7,7,2,edge);
    for(let i=0;i<7;i++){
      const a=i*2.4,u=x+cos(a)*7,v=z+sin(a)*7,h=y+15+(i*7)%11;
      o.line(x,z,y+8,u,v,h,0x427359,1);o.ball(u,v,h-3,4,3,2,i%2?0x51955d:0x87b551);
      o.ball(u,v,h,3,3,3,color);o.ball(u+1,v+1,h+2,1,1,1,linen);
    }
  }
  switch(id){
    case 0:
      base(9,20,26);o.box(-20,-26,6,40,4,23,wood);
      for(let x of [-19,19])o.ball(x,-24,30,3,3,3,gold);
      o.box(-19,-22,11,38,47,5,linen);o.ball(0,-15,17,14,6,4,0xfff1cd);
      o.box(-20,-6,13,40,31,6,blue);o.box(-20,-6,19,40,6,1,0x6dbfbd);
      for(let x=-18;x<19;x++)for(let z=1;z<23;z++)
        if(abs(x)+abs(z-12)===8||(abs(x)+abs(z-12))%12===4)o.put(x,z,19,gold);
      break;
    case 1:
      o.box(-23,-10,0,46,18,50,wood);
      for(let y of [4,20,36]){
        o.box(-24,-11,y-3,48,24,3,edge);
        for(let i=0;i<10;i++){
          const h=8+(i*3+y)%6;
          o.box(-20+i*4,8,y,3,4,h,[blue,0xac4548,0x4c9482,0xcc8744][(i+y)%4]);
          o.box(-20+i*4,12,y+2,3,1,1,gold);
        }
      }
      o.box(-25,-11,50,50,24,3,edge);lantern(o,10,0,61,5);break;
    case 2:
      base(13,23,13);
      o.box(-21,-10,15,42,21,20,(x,z,h)=>h===4?0x77e4dc:shade(0x197798,.92+h*.034));
      for(let x of [-22,20])for(let z of [-11,10])o.box(x,z,15,2,2,23,wood);
      o.box(-23,-12,36,46,25,2,gold);
      for(let x=-20;x<20;x+=3){
        o.ball(x,11,16,2,1,2,0xe7b675);
        if(abs(x)>11)o.line(x,11,17,x+2,11,20+abs(x)%9,0x70bd79,1);
      }
      o.lamp(0,9,30,35,1,20,0x34cbf5);break;
    case 3:
      base(19,21,15);o.box(-8,-15,21,16,30,1,0xad3a42);
      o.ball(0,-3,26,7,7,6,0x5d9d9e);o.ball(0,-3,32,3,3,1,gold);
      o.line(4,-3,25,11,-3,30,0x75b2bb,2);
      for(let x of [-10,10])o.ball(x,7,24,4,4,3,linen);break;
    case 4: case 9:
      base(12,21,12);
      for(let i=-1;i<=1;i++)bloom(i*14,0,14,id===4?0x90cd76:i?0xff9063:0xffd444);
      break;
    case 5:
      o.ball(0,0,4,21,16,5,0x884531);o.ball(0,0,8,20,15,4,edge);
      o.ball(0,0,10,17,12,3,0xc04d52);o.ball(0,0,12,13,8,2,0xffb875);break;
    case 6:
      o.ball(0,0,3,12,12,3,wood);o.box(-2,-2,3,4,4,55,gold);
      for(let h=0;h<17;h++)o.ball(0,0,47+h,15-h*.45,15-h*.45,1,off?0x884633:lit(h%15?0xffbd66:0xb75b35));
      if(!off)o.lamp(0,0,49,78,1,47,0xffa845);break;
    case 7:
      base(10,24,14);o.box(-24,-15,10,48,8,23,0x7f3144);
      for(let x of [-12,10])o.box(x-9,-9,12,20,23,6,0xd95556);
      for(let x of [-24,19])o.box(x,-10,10,6,24,14,0xa93940);
      o.ball(12,-4,23,7,6,7,linen);break;
    case 8:
      base(19,24,13);o.box(-24,-11,21,48,13,22,0x33283b);
      o.box(-25,-12,43,50,16,2,edge);o.box(-21,2,23,42,1,2,gold);
      for(let i=0;i<14;i++){
        o.box(-21+i*3,3,21,2,10,2,linen);
        if(i%7!==2&&i%7!==6)o.box(-19+i*3,3,23,2,6,2,0x1a1831);
      }
      o.box(-9,2,28,18,2,11,linen);break;
  }
  const model=o.finish();pieces.set(cacheId,model);return model;
}
function arrangeLoft(){
  roomBlocks.loft=[];floorPlan.loft=[];
  life.slots.forEach((id,i)=>{
    if(id<0)return;
    const [x,z]=spots[i];
    if(id!==5)roomBlocks.loft.push([x-22,z-22,x+22,z+22]);
    floorPlan.loft.push({x,z,id:i,type:'furnish',name:furniture[id][0]});
  });
  insideDirty=true;
}
// The three keepsakes sit above the back row, clear of the eight floor slots.
function souvenir(id){
  return southModel('souvenir'+id,18,32,o=>{
    o.box(-16,-6,-5,33,13,4,0x572e3b);
    o.box(-17,-7,-2,35,15,3,0xc07c41);
    o.box(-15,7,-1,31,1,1,0xffcb72);
    if(id===0){
      o.ball(0,0,6,6,6,7,0x95c5cc);o.box(-4,-4,10,9,9,3,0xe0ebd6);
      for(const [x,h] of [[-13,20],[-5,27],[5,21],[12,24]]){
        o.line(0,0,12,x,0,h,0x663640,1);
        for(let i=0;i<5;i++)o.ball(x+cos(i*5)*3,sin(i)*2,h+sin(i*5)*3,2,2,2,i%2?0xff9eb3:0xffd9ca);
      }
    }else if(id===1){
      o.box(-7,-7,1,15,15,3,0x154055);o.ball(0,0,5,8,8,3,0xffb94e);
      o.ball(0,0,14,9,9,9,lit(0x19aacf));o.ball(0,3,16,8,7,7,lit(0x55f9fc));
      o.ball(-3,9,19,2,2,2,lit(0xf5fff6));
      for(const s of [-1,1])o.line(5*s,1,4,11*s,0,11,0xfec165,1);
    }else{
      o.box(-6,-6,1,13,13,7,0x466266);o.box(-8,-8,7,17,17,3,0x1d4947);
      o.box(-6,-6,10,13,13,10,lit(0xffe790));
      for(const s of [-6,6])o.box(s,6,10,2,1,10,0x345642);
      for(let j=0;j<7;j++)o.box(j-10,j-10,20+j,21-j*2,21-j*2,1,j<2?0x294847:0x78a657);
      o.ball(0,0,27,2,2,3,0xd6c972);
    }
  });
}
function loftSurface(){
  for(let id=0;id<3;id++)if(tales.prizes>>id&1)stamp(souvenir(id),44*(id-1),-78,88);
  for(const {id:i,x,z} of floorPlan.loft)stamp(furnishing(life.slots[i],life.slots[i]===6&&!life.lamp),x,z,27,life.turn[i]*PI/2);
}
function loftDetails(t){
  for(let id=1;id<3;id++)if(tales.prizes>>id&1){
    const [u,v]=project(44*(id-1),-78,103);
    beam(u,v,27*scale,id===1?0x31faff:0xffd364,.32+.07*sin(t*PI));
  }
  for(const {id:i,x,z} of floorPlan.loft){
    const id=life.slots[i],a=life.turn[i]*PI/2;
    if(id===6&&life.lamp||id===2)flares(furnishing(id),t,x,z,27,a);
    if(id===2&&life.fish){
      const dx=sin(t*PI/4)*11,dir=cos(t*PI/4)>0?1:-1;
      const [u,v]=project(x+dx*cos(a)-12*sin(a),z+dx*sin(a)+12*cos(a),53+sin(t*PI)*3);
      if(cos(yaw+a)>0)glyph(u,v,dir>0?['c..ccc.','cccccwc','c..ccc.']:['.ccc..c','cwccccc','.ccc..c'],{c:products[life.fish][4],w:0x141a32},max(1,round(scale*1.45)));
    }
    if(id===4&&life.harvest&&clock.total>=life.harvest){
      const [u,v]=project(x,z,74);sparkle(u,v,0xffdc74,1,5);
    }
  }
}
