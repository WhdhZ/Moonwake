// Parts use the same right / forward / up axes as the harbour. Origins
// are anatomical joints, not centres of bounding boxes.
import {createVolume} from 'ply2d';
const {abs,round,ceil,floor,min,max,sqrt,cos,sin}=Math;
const cream=0xfff2bc, honey=0xffbb21, citron=0xffc526, amber=0xe67b19,
      ink=0x251932, leather=0x783236, copper=0xc9612d, gold=0xffc958, hair=0x38253a;
const colors=new Map();
export function color(c){
  if(!colors.has(c))colors.set(c,[c>>16&255,c>>8&255,c&255]);
  return colors.get(c);
}
function part(name,rx,ry,lo,hi,paint){
  const v=createVolume(rx*2+1,ry*2+1,hi-lo+1);
  const put=(x,y,h,c)=>v.set(x+rx,y+ry,h-lo,color(c));
  function box(x,y,z,w,d,h,c){v.fillBox(rx+x,ry+y,z-lo,rx+x+w-1,ry+y+d-1,z+h-lo-1,color(c))}
  function egg(x,y,z,w,d,h,c){
    for(let k=ceil(z-h);k<=z+h;k++)for(let j=ceil(y-d);j<=y+d;j++)for(let i=ceil(x-w);i<=x+w;i++)
      if(((i-x)/w)**2+((j-y)/d)**2+((k-z)/h)**2<=1)put(i,j,k,typeof c==='function'?c(i,j,k):c);
  }
  paint(put,box,egg);
  return {vol:v.build({name,normals:true}),origin:[rx,ry,-lo]};
}
function hood(blink){
  return part("Sou'wester",17,18,-3,31,(dot,box,egg)=>{
    // A deep cutout for the fringe. Roll the stitched edge forward
    // over the face, curving back under each side of the jaw.
    for(let h=-2;h<=30;h++)for(let y=-16;y<=17;y++)for(let x=-16;x<=16;x++){
      const a=abs(x),r=(x/15.6)**2+((y+1.8)/14.1)**2+((h-14)/16.2)**2;
      if(r>1||y>2&&((a/13)**4+((h-9)/13.6)**4)<1)continue;
      let col=h<3?amber:h<6?honey:citron;
      if(y<0&&a===0)col=0xe69421;
      if(y<0&&x===-1)col=0xffef85;
      if(y<0&&h===5)col=0xffe460;
      if((h>20&&x< -3&&x> -11&&abs(y+2)<2)||(x< -5&&x> -9&&h>25&&y>=0&&y<=4))col=0xfff199;
      if(x< -10&&h>16&&abs(y)<2)col=0xffdf4e;
      dot(x,y,h,col);
    }
    egg(0,4.5,10,11.7,9.35,10.75,hair);
    // Paint features on the curved surface. A solid eye extends inward
    // so it stays legible at grazing angles.
    egg(0,7,8.7,10.9,8.4,9.1,(x,y,z)=>{
      const a=abs(x);
      if(z>=16+round(cos(x*.69)+sin(x*1.6))-max(0,a-5))return hair;
      if(a>=4&&a<=5&&z>=(blink?8:7)&&z<=(blink?8:11)&&y>=11)
        return z===11&&a===4?cream:ink;
      if(a>=5&&a<=8&&z>=5&&z<=6)return 0xf48767;
      if(z===4&&x>=-1&&x<=0&&y>11)return 0x9c4440;
      return z>12?0xffae76:0xffd9a1;
    });
    for(let x=-11;x<=11;x++){
      const b=15+round(1.5*cos(x*.71)+1.6*sin(x*.95))-max(0,abs(x)-6);
      const d=round(15.3-.038*x*x);
      for(let h=b;h<=max(b,round(21-7*(abs(x)/14)**2.6));h++)box(x,d-4,h,1,5,1,h===b?ink:h===b+2&&x<3?0x774558:hair);
    }
    for(const s of [-1,1]){
      egg(10*s,9,9,1.8,2.9,6.7,hair);
      for(let i=0;i<=8;i++)egg(s*(13.7-.042*i*i),5+i*.03,13-i*1.45,1.5,2.8,2,i===8?amber:honey);
    }
    // Curved three-tone brim with a bright piping and dark underside.
    for(let x=-14;x<=14;x++){
      const h=round(22.7-8*(abs(x)/14)**2.6),d=round(17-10*(x/14)**2);
      for(let j=2;j<=d;j++){
        const y=h+round((d-j)*.37);
        box(x,j,y-2,1,1,3,j===d?amber:honey);
        dot(x,j,y,j===d?0xffec7a:citron);
        if(j===d)dot(x,j,y-2,0x9e4819);
      }
    }
    // Enamel compass badge on one temple.
    egg(15,0,12,1.9,4.2,4.2,0x914023);
    egg(16,0,12,1.2,3.4,3.4,gold);
    for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)if(i*i+j*j<=6)
      dot(17,i,j+12,i===0||j===0?cream:0x186373);
  });
}
function coat(){
  return part('Oilskin',12,11,9,33,(dot,box,egg)=>{
    for(let h=10;h<=32;h++){
      const w=11-(h-10)*.14,d=8.8-(h-10)*.08;
      for(let x=-floor(w);x<=w;x++){
        const b=round(d*sqrt(1-(x/w)**2));
        box(x,-b,h,1,2*b+1,1,h===10?leather:h===11||h===13?amber:h===12?cream:x<0?citron:honey);
        if(h>=14&&h<=28){
          if(x===0)dot(x,b,h,amber);
          if((h%5===2)&&(x===1||x===0))dot(x,b+1,h,leather);
          if(abs(x)===6&&h>=20)box(x-1,b,h,2,2,1,h===23?gold:leather);
        }
      }
    }
    for(const s of [-1,1]){
      box(s*6-2,5,15,5,3,5,amber);box(s*6-2,6,18,5,3,2,0xffda56);
      dot(s*6,9,18,leather);
    }
  });
}
function pack(){
  return part('Letter bag',10,6,-9,11,(dot,box,egg)=>{
    box(-7,-4,-7,15,9,14,0x50263a);
    box(-6,-5,-6,13,9,13,0xa74328);
    box(-7,-5,0,15,10,6,copper);
    box(-6,-6,1,13,2,4,0xe27b37);
    box(-7,-6,0,15,1,1,leather);
    for(let s of [-1,1]){
      box(7*s,-3,-5,2,6,6,leather);
      box(7*s,-3,-1,2,6,2,copper);
    }
    // Rolled sea-green blanket with brass buckle straps.
    for(let x=-9;x<=9;x++){
      egg(x,0,8,.6,3.25,3.25,abs(x)===9?0x184453:0x2a8584);
      box(x,0,10,1,2,1,0x7ad2ae);
      if(abs(x)===9)egg(x,0,8,.6,1.8,1.8,0x60b9a4);
      if(abs(x)===4||abs(x)===5){
        box(x,-6,-5,1,2,11,leather);box(x,-6,-1,1,1,3,gold);
        box(x,-3,6,1,7,6,0x763437);dot(x,-6,0,0xb65128);
      }
    }
    box(-2,-6,-5,5,1,3,cream);dot(0,-6,-4,0xd4532c);
  });
}
function scarf(dye){
  const collar=part('Cowl',12,12,-5,4,(dot,box,egg)=>{
    egg(0,0,0,12.5,12,5.2,(x,y,h)=>h< -1?dye[0]:dye[1]);
    egg(0,1,1,12,11.5,2.6,(x,y,h)=>h===2?dye[2]:dye[1]);
    egg(9,-6,0,4,4,4,dye[1]);
  });
  const stream=Array.from({length:3},(_,k)=>part('Ribbon',5,2,-3,3,(dot,box)=>{
    box(-5,-1,-3,11,3,6,dye[0]);box(-5,-1,-1,11,3,4,dye[1]);box(-5,-1,2,11,3,1,dye[2]);
    if(k===2){box(1,-1,-3,2,3,6,0xffcd73);box(5,-1,-3,1,3,2,dye[0])}
  }));
  return {collar,stream};
}
function catHead(blink){
  return part('Mikan',9,8,-6,11,(dot,box,egg)=>{
    const black=0x433145,white=0xfff2cf,ginger=0xeb8330;
    egg(0,0,0,8.5,7.1,6.6,(x,y,h)=>{
      if(y>=4&&h>=(blink?0:-1)&&h<=(blink?0:1)&&abs(x)>=3&&abs(x)<=5)return ink;
      if(y>4&&h===-2&&abs(x)>=5)return 0xff9987;
      if(x< -1&&h>=max(1,6+x)||x< -1&&y< -1)return black;
      if(x>=1&&h>=max(1,5-x)||y< -2&&x>=0)return ginger;
      return white;
    });
    for(const s of [-1,1]){
      for(let h=3;h<=10;h++){
        const w=round((11-h)*.46),x=s*(h>7?7:6);
        for(let i=-w;i<=w;i++){
          box(x+i,-3,h,1,6,1,s>0?ginger:black);
          if(abs(i)<w&&h>4&&h<10)dot(x+i,3,h,0xff9890);
        }
      }
      egg(1.35*s,6,-2,2.4,1.6,1.5,white);
    }
    for(const s of [-1,1]){
      box(s>0?3:-5,5,blink?0:-1,3,2,blink?1:3,ink);
      box(s>0?5:-6,4,blink?0:-1,2,2,blink?1:3,ink);
      dot(s*6,5,-2,0xe7986b);
    }
    dot(0,8,-1,0xb04d4b);dot(0,8,-2,0x592a3a);
  });
}
export function models(wool){
  return {
    hood:[hood(false),hood(true)],coat:coat(),bag:pack(),scarves:wool.map(scarf),
    sleeve:part('Sleeve',4,5,-15,4,(dot,box,egg)=>{
      for(let h=-11;h<=0;h++)egg(0,0,h,3.65,4.2,1,h===-9?cream:h===-10?amber:h< -7?honey:citron);
      egg(0,0,0,3.7,4,3.7,honey);egg(0,.5,-12,3.1,3.6,3.25,leather);egg(0,3,-12,2.5,2,2.5,copper);
    }),
    leg:part('Trouser',4,4,-12,2,(dot,box,egg)=>{
      for(let k=-10;k<=0;k++)egg(0,0,k,3.3,3.3,1.8,k===-7?0x485676:0x282641);
    }),
    boot:part('Wellington',4,7,0,7,(dot,box,egg)=>{
      for(let h=0;h<4;h++)egg(0,1.5,h,3.63,5.4,.65,h===0?ink:h===3?copper:0x8f3726);
      box(-3,-3,3,7,7,4,0xa4472b);box(-3,-3,6,7,7,1,gold);box(-2,4,3,5,2,1,honey);
    }),
    cat:[catHead(false),catHead(true)],
    chest:[false,true].map(run=>part('Calico',7,11,-7,8,(dot,box,egg)=>{
      egg(0,0,0,run?5.65:6.65,run?10.5:7,run?5.4:7.5,(x,y,h)=>{
        if(y>2&&h<2||h< -3)return 0xffedc8;
        if((x+3)**2+(y+3)**2<14&&h>0)return 0x443148;
        return y<0&&(y+12)%4===0&&h>0?0xbf4929:0xf49238;
      });
    })),
    collar:part('Bell',6,7,-3,2,(dot,box,egg)=>{
      egg(0,0,0,5.8,5.3,1.9,0xe93925);egg(0,5,-1,1.7,1.6,1.7,0xffbc23);dot(0,7,-1,cream);
    }),
    paw:part('Paw',2,3,0,8,(dot,box,egg)=>{
      for(let k=1;k<=7;k++)egg(0,0,k,1.98,2.1,1.4,0xffe5b0);
      egg(0,1,1,2.2,2.7,1.6,0xfff4ce);
    }),
    tail:[0xb44c29,0xf6993c,0x543648,0xffeac1].map(c=>part('Tail',3,3,-3,3,(d,b,e)=>e(0,0,0,2.5,2.5,2.5,c)))
  };
}
