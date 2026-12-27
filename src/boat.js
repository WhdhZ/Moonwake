
function makeBoat(){
  const b=new Stack(-71,65,-32,33,-5,103);
  // A flared, clinker-built hull. Each waterline has its own beam and sheer.
  for(let i=-65;i<=57;i++){
    let t=(i+65)/122,bulge=clamp(t*3.1);
    let w=round((2+21*bulge**.7)*(1-.21*t*t));
    let gunwale=round(17+12*(1-t)**7+3*t**5);
    for(let h=-4;h<=gunwale;h++){
      let d=w-round((1-h/gunwale)**2*w*.26);
      if(h<-3||i< -66+(gunwale-h)*.44)continue;
      for(let z=-d;z<=d;z++){
        let c=h<4?0xa52a32:h<6?0x702637:h>=gunwale-4?0xffe0a1:h===gunwale-5?0xb77c5d:
            h===gunwale-6?0x274653:h%4===1?0x1c5b68:0x2a7b80;
        if(h===gunwale)c=0x854338;
        if(h===gunwale-1)c=0xe25728;
        if(abs(z)<d-2&&i<55&&i>-53){
          if(h>11)continue;
          c=i%5===0?0x694033:0xb56c4a;
        }
        b.put(i,z,h,c);
      }
    }
    for(let j of [-1,1]){
      b.box(i,w*j,gunwale,1,1,2,0x442539);
      b.put(i,w*j,gunwale+2,0xec965b);
    }
  }
  b.box(-52,-7,16,21,15,3,0x804735);
  b.box(-39,-17,17,7,35,2,0xc38d64);
  b.box(-20,-19,14,7,38,2,0xb47752);
  crate(b,-12,-13,12,12,11,10,0x905539);
  crate(b,-12,1,12,13,12,8,0xc27c48);
  for(let k=0;k<4;k++)b.box(-42+k*6,-11,18,2,24,2,0x794033);
  // Painted cabin with wraparound lights and an overhanging enamel roof.
  b.box(6,-15,12,35,31,13,0xb7bdab);
  b.box(6,-15,22,35,31,3,0x6e8183);
  b.box(7,-14,25,33,29,14,lit(0xffbb49));
  for(let i of [6,17,29,39])for(let j of [-15,14])b.box(i,j,24,2,2,16,0x594140);
  for(let z of [-6,5])b.box(6,z,25,2,2,14,0x624046);
  b.box(5,-16,38,37,33,3,0xe8cb96);
  b.box(2,-18,40,42,37,2,0x553042);
  b.box(2,-18,41,42,37,2,0xa43132);
  for(let i=0;i<4;i++)b.box(4+i,-17+i,43+i,38-i*2,35-2*i,1,0xb94535);
  for(let j=0;j<7;j++)b.box(7,-13+j*4,46,31,1,1,0xe36943);
  b.box(21,-4,46,14,9,4,0x553244);
  b.box(20,-5,50,16,11,2,0x7e9da6);
  b.box(11,-6,45,3,3,31,deep);b.box(6,-6,66,15,2,2,0x633140);
  b.box(10,-7,75,5,5,3,lit(0xff5023));b.lamp(12,-5,77,0,0,9,0xff501d);
  b.line(34,-6,48,39,-6,71,0x1a2540);
  rope(b,[12,-5,69],[-56,0,29],6,0x1e2239);
  rope(b,[12,-5,69],[52,-13,21],5,0x1d2133);
  b.line(-57,0,24,-57,0,34,deep,1.2);
  b.line(-28,0,13,-28,0,41,deep,1.2);
  b.line(-28,-1,40,-28,8,40,0x51343b,1);
  b.line(-28,8,40,-28,8,38,deep);
  lantern(b,-28,8,32,3);
  b.lamp(-30,6,21,32,.94,21,0xff7623);
  b.lamp(3,4,30,31,.78,20,0xff8a29);
  b.lamp(23,20,30,32,.88,20,0xff7622);
  ring(b,29,20,19,7,true);ring(b,-14,23,12,6);ring(b,49,19,11,6);
  for(let x of [-46,0,42]){
    let z=x===-46?14:x===42?20:22;
    b.box(x,z-2,17,3,4,6,navy);b.box(x-1,z-3,23,5,5,1,0xa59890);
  }
  b.box(45,-11,16,6,23,3,0xa77756);
  return b.finish();
}
const boat=makeBoat();
const sailFlags=Array.from({length:12},(_,i)=>{
  let flag=new Stack(0,23,-5,5,-9,2);
  for(let j=0;j<22;j++){
    const d=sin(j*.33-i*TAU/12)*j/16;
    for(let k=0;k<=8-j*.4;k++){
      flag.put(j,d*1.7,round(d)-k,j<3?0xffd97a:k<1?0xfd7549:0xea2e24);
    }
  }
  return flag.finish();
});
function tiedBoat(t){
  const a=t*TAU/16;
  const x=-149+sin(2*a)*1.2,z=151+sin(a)*1.6,h=1.26+.88*sin(4*a)+.46*cos(6*a),r=-.99+.021*sin(a*2);
  const [screenX,screenY]=project(x,z,h);
  if(screenX< -82*scale||screenX>W+82*scale||screenY< -140*scale||screenY>H+140*scale)return {x,z,h,r};
  const X=x+11*cos(r)+5*sin(r),Z=z+11*sin(r)-5*cos(r);
  for(let reflect of [false,true]){
    stamp(boat,x,z,h,r,reflect);
    stamp(sailFlags[floor(t*9)%12],X,Z,74+h,-.35,reflect);
  }
  return {x,z,h,r};
}
