const beamwood=0x522736,redwood=0xa44a37,paint=0x4e7a81,cream=0xebae6b;
// Small hand-drawn station lettering, inlaid in the wooden fascia.
const glyphs=[
 ['..########.','..#......#.','..#......#.','..########.','..#......#.','..#......#.','..########.','..#......#.','..#......#.','.#.......#.','#......###.'],
 ['.#....#....','..#...#....','.....######','#....#....#','.#..#.....#','...#.#...#.','..#...#..#.','..#....##..','.#....##...','.#...##....','#..###.....']
];
function lettering(o,x,z,h){
  for(let g=0;g<2;g++)for(let j=0;j<11;j++)for(let i=0;i<11;i++)
    if(glyphs[g][j][i]==='#')o.put(x+i+g*15,z,h+10-j,lit(0xffe6a1));
}
function clockFace(o,x,z,h,r){
  for(let k=-r;k<=r;k++)for(let i=-r;i<=r;i++){
    let d=hypot(i,k);if(d>r+.4)continue;
    let c=d>r-2?0x432139:d>r-3?brass:d>r-4?0x402336:lit(0xffecac);
    o.box(x+i,z,h+k,1,d>r-4?5:4,1,c);
  }
  for(let i=0;i<12;i++){
    let a=TAU*i/12;
    o.line(x+sin(a)*(r-5),z+4,h+cos(a)*(r-5),x+sin(a)*(r-4),z+4,h+cos(a)*(r-4),0x5d2d3f);
  }
  o.ball(x,z+5,h,1.75,1,1.75,0x9c3b34);
  o.lamp(x,z+7,h,29,.82,27,0xff8629);
}
function windowBay(o,x,z,h,w,n,side=false,door=false,dir=1){
  function panel(a,b,y,W,D,H,c){
    if(dir<0)b=1-b-D;
    if(side)o.box(x+b,z+a,h+y,D,W,H,c);
    else o.box(x+a,z+b,h+y,W,D,H,c);
  }
  panel(-2,0,-2,w+4,4,n+4,0x2c1b31);
  panel(-1,1,-1,w+2,4,n+2,0xaf5335);
  // Warm frosted glass with silhouettes on both sides of the counter.
  for(let y=0;y<n;y++)for(let i=0;i<w;i++){
    let light=sin(y/n*PI)*.54+.35*cos((i-w*.5)/w*PI);
    const c=mix(0xf56224,door?0xffe387:0xfff2a5,light);
    panel(i,5,y,1,1,1,lit(c)|0x2000000);
  }
  if(!door){
    for(let j of [0,round(n*.49)]){
      panel(0,6,j,w,1,1,0x92412a);
      for(let i=1;i<w-1;i+=ri(4,7)){
        let b=ri(2,6),c=pick([0xc36329,0xf9983d,0x863f36,0xb1512a]);
        panel(i,6,j+1,3,1,b,c);
        panel(i+1,6,j+b+1,1,1,ri(1,3),c);
      }
    }
  }else{
    panel(0,6,0,w,1,11,0x7a3631);
    for(let i=2;i<w;i+=6)panel(i,7,1,2,1,10,redwood);
    panel(w-4,8,14,2,2,7,brass);
  }
  for(let i of [0,round(w/2)-1,w-2])panel(i,7,0,2,2,n,0x321c2a);
  for(let i of [round(w/4),round(.75*w)])panel(i,7,door?11:0,1,1,door?n-11:n,0x552522);
  for(let j of [n-1,round(n*.72),door?11:round(n*.48),0])panel(0,7,j,w,2,1,0x4e2027);
  panel(-3,2,-3,w+6,10,3,beamwood);
  panel(-3,4,-1,w+6,8,1,0xc2723d);
  const cx=side?x+10*dir:x+w/2,cz=side?z+w/2:z+10*dir;
  o.lamp(cx,cz,h+n*.48,41,.84,28,0xfd7425);
  o.lamp(cx+(side?7*dir:0),cz+(side?0:7*dir),34,41,1.15);
}
function rearFacade(o){
  for(let h of [37,81,97]){
    o.box(-5,-114,h,121,5,5,beamwood);
    o.box(-5,-113,h,6,111,5,beamwood);
    o.box(-5,-115,h+1,121,1,1,redwood);
    o.box(-6,-112,h+1,1,111,1,redwood);
  }
  for(let x of [-2,34,74,108]){
    o.box(x,-115,31,6,8,70,beamwood);o.box(x+1,-116,33,2,1,64,redwood);
  }
  for(let z of [-109,-74,-41,-12]){
    o.box(-4,z,31,7,6,69,beamwood);o.box(-5,z,33,1,3,64,redwood);
  }
  for(let x of [6,80])windowBay(o,x,-111,46,24,28,false,false,-1);
  windowBay(o,42,-111,33,29,46,false,true,-1);
  for(let z of [-100,-67,-35])windowBay(o,0,z,47,22,30,true,false,-1);
  o.box(38,-130,27,37,16,4,0x84515a);
  o.box(40,-126,31,33,12,2,0xa06b5b);
  for(let i=0;i<18;i++){
    o.box(31,-112-i,88-floor(i*.4),51,1,4,0x49333e);
    o.box(31,-112-i,92-floor(i*.4),51,1,1,(j)=>j%7<2?0x699085:0x426077);
  }
  for(let x of [34,78]){
    o.line(x,-128,82,x,-115,67,0x6e3733,1.5);
    o.line(x,-128,84,x,-128,71,deep);
    lantern(o,x,-128,67,4);
    o.line(x,-116,103,56,-116,137,0x742e35,2);
  }
  for(let x=-14;x<=14;x++)for(let y=-14;y<=14;y++){
    const d=hypot(x,y);
    if(d<14)o.box(56+x,-118,124+y,1,8,1,d>11?beamwood:d>10?brass:lit(0xffbb56));
  }
  for(let i of [-6,0,6])o.box(56+i,-119,114,1,2,21,deep);
  o.box(45,-119,124,23,2,1,deep);o.lamp(56,-121,124,32,1,31,0xff8235);
  // Weather vane in the form of a swallow-tailed arrow.
  o.box(55,-27,160,3,3,24,deep);
  o.box(54,-28,165,5,5,3,brass);
  o.ball(56,-26,183,2.5,2.5,2.5,0xf9b55e);
  o.box(42,-26,177,28,1,2,0x322335);
  for(let k=-4;k<5;k++){
    o.box(40+abs(k)*2,-26,178+k,9-abs(k)*2,1,1,0x512638);
    o.box(64+abs(k),-26,178+k,5,1,1,0x752e35);
  }
  o.line(40,-26,178,48,-26,182,0xffb867);
}
function roof(o){
  const tiles=[0xb5463c,0x944052,0xb34443,0x99404d,0x923957,0xb3524b,0xae4551,0x9e3d45];
  // Each strip of tile has a rolled overlap, a dark lip and a worn leading edge.
  for(let sign of [-1,1])for(let n=0;n<=66;n++){
    const x=56+n*sign,y=round(158-n*.932+max(0,n-50)**2*.025);
    const row=floor(n/6),edge=n%6;
    for(let z=-119;z<=4;z++){
      let u=z+123+(row%2)*4,v=floor(u/9),j=u%9;
      let c=tiles[floor(hash(v,row,6)*tiles.length)];
      let high=edge<2?0:edge===5?2:1;
      high+=j<2?1:0;
      let f=(j===0?1.17:j===2?.85:j===8?.94:1)*(edge===0?.82:edge===5?1.06:1);
      c=mix(shade(c,f*(.97+rnd()*.06)),0x44335a,.2);
      o.box(x,z,y-5,1,1,6+high,edge===5?0x692f44:0x71344b);
      o.put(x,z,y+high,c);
      if(n===66)o.box(x,z,y-6,1,1,5,0x342337);
    }
    for(let z of [5,-120]){
      o.box(x,z-2,y-8,1,5,11,0x442239);
      o.box(x,z+2,y-5,1,1,6,redwood);
      o.box(x,z+3,y-3,1,1,2,cream);
      o.box(x,z+3,y+1,1,1,1,0xe47d51);
      o.box(x,z+1,y+3,1,2,1,0x56253a);
    }
  }
  o.box(53,-122,157,7,132,5,0x692841);
  o.box(54,-123,161,5,134,3,0xb14c4c);
  for(let z=-122;z<10;z+=7)o.box(53,z,160,7,2,5,0xbc6054);
  for(let x of [-10,122]){
    o.box(x-1,-119,94,3,128,3,0x28243b);
    for(let z=-116;z<6;z+=8)o.box(x-1,z,91,3,3,5,0x854038);
  }
  // Brick flue with a copper cap.
  o.box(81,-87,128,14,15,39,0x492738);
  for(let k=0;k<9;k++){
    for(let i=0;i<3;i++)o.box(81+i*5,-87,131+k*4,4,16,3,pick([0x86434a,0x90484b,0x77354b]));
    for(let j=0;j<3;j++)o.box(94,-87+j*5,131+k*4,2,4,3,pick([0x80404d,0x63374b]));
  }
  o.box(79,-89,164,19,19,4,0x594255);
  o.box(81,-87,167,15,15,1,0x171832);
  o.box(78,-90,163,21,21,1,0xad5745);
}
function house(o){
  // Boarding, tongue-and-groove siding and structural timbers.
  const planks=[0x508281,0x416679,0x446e7a,0x517b84,0x427183];
  o.box(-2,-111,27,116,105,6,0x392638);
  o.box(-3,-112,31,118,107,3,0x965540);
  for(let y=34;y<103;y+=5){
    o.box(0,-110,y,113,103,5,0x253750);
    o.box(0,-8,y,113,1,4,pick(planks));
    o.box(112,-110,y,1,102,4,pick(planks));
    o.box(0,-110,y,1,102,4,pick(planks));
    o.box(0,-110,y,113,1,4,pick(planks));
  }
  for(let x=0;x<=112;x++){
    const e=round(53-abs(x-56)*.91);
    o.box(x,-110,102,1,103,e,0x392335);
    for(let z of [-110,-8])o.box(x,z,101,1,1,e+1,x%5?0xad5946:0x7c3940);
  }
  for(let x of [-1,34,75,108]){
    o.box(x,-10,31,6,7,71,beamwood);
    o.box(x+1,-3,34,3,1,64,redwood);
    o.box(x-1,-11,33,8,9,5,0x3c2436);
  }
  for(let z of [-109,-74,-41,-11]){
    o.box(109,z,31,7,5,68,beamwood);o.box(115,z,34,2,4,64,redwood);
  }
  for(let h of [37,81,97]){
    o.box(-6,-9,h,125,7,5,beamwood);o.box(-6,-2,h+1,125,1,1,redwood);
    o.box(110,-115,h,8,116,5,beamwood);o.box(118,-115,h+1,1,116,1,redwood);
  }
  for(let z of [-101,-68,-35])windowBay(o,113,z,49,22,30,true);
  for(let x of [7,80])windowBay(o,x,-8,45,25,31);
  windowBay(o,42,-8,33,29,48,false,true);
  for(let x of [40,71])o.box(x,-4,31,3,7,53,0x643338);
  for(let k=0;k<3;k++){
    o.box(34+k*2,-4,27+k*2,45-4*k,24-k*5,2,k%2?0xa16c5c:0x855358);
    o.box(34+k*2,19-k*5,28+k*2,45-4*k,1,1,0xcd905b);
  }
  for(let x of [0,108])o.line(x,-2,90,x-1,15,79,0x583144,2);
  for(let i=0;i<25;i++){
    let y=92-floor(i*.41);
    o.box(-4,i-7,y-3,121,1,4,0x322136);
    o.box(-4,i-7,y,121,1,1,(x)=>x%8<2?0x779395:0x395a6a);
  }
  o.box(-5,17,79,123,3,5,0x733035);o.box(-5,20,82,123,1,1,0xf59346);
  for(let x=0;x<116;x+=7)o.box(x,16,77,3,4,3,0x974632);
  for(let x of [1,110]){
    o.box(x-2,11,27,5,6,53,beamwood);o.box(x,17,29,2,1,49,redwood);
    o.box(x-4,10,27,9,9,6,0x32314a);
    o.line(x,15,64,x<5?16:95,15,78,0x9b4b37,1.7);
  }
  for(let x of [4,109]){
    o.box(x,21,71,2,2,10,0x472132);
    lantern(o,x,21,65,5);
  }
  // The station's name hangs just above the ticket office.
  for(let x of [34,74])o.box(x,16,73,2,6,13,brass);
  o.box(32,19,68,49,5,21,beamwood);
  o.box(33,24,69,47,1,19,brass);
  o.box(34,25,70,45,1,17,lit(0x262337));
  for(let x of [37,72])o.box(x,26,78,5,1,1,lit(0xe7a956));
  lettering(o,43,26,73);
  for(let x of [34,78])for(let h of [72,85])o.put(x,26,h,0xffb951);
  o.lamp(57,26,64,36,.89,20,0xff932c);
  for(let x of [18,94]){
    o.line(x,-4,101,56,-4,137,0x542532,2);
    o.line(x,-3,103,56,-3,139,0xb06746);
  }
  o.box(54,-6,101,5,6,54,redwood);
  clockFace(o,56,-4,124,16);
  roof(o);
  // Mailbox on the platform, with a brass flap and enamel envelope.
  const x=125,z=19;
  o.box(x-5,z-5,27,11,11,3,0x252338);
  o.box(x-2,z-2,29,5,5,13,0x7d3033);
  o.box(x-7,z-6,39,15,13,20,0xde3826);
  o.box(x-8,z-7,40,17,15,2,0x8a2532);
  o.box(x-8,z-7,57,17,15,3,0xb42728);
  o.box(x-7,z-6,60,15,13,2,0xef4a31);
  o.box(x-6,z-5,62,13,11,1,0xff8152);
  o.box(x-5,z+7,53,11,1,2,0x28192e);
  o.box(x-5,z+7,55,11,2,1,0xec9b4e);
  o.box(x-3,z+7,45,7,1,5,0xffdb97);
  o.line(x-3,z+8,49,x,z+8,47,0x8f3e30);o.line(x,z+8,47,x+3,z+8,49,0x8f3e30);
  o.lamp(x,z+6,64,44,.83);
}
