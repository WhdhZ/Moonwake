
// Wind-shaped black pine. Dense crowns are built out of smaller stepped
// leaf masses, leaving skylights between the branches.
function branch(o,path){
  for(let i=1;i<path.length;i++){
    let a=path[i-1],b=path[i];
    const n=ceil(hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]));
    for(let k=0;k<=n;k++){
      let u=k/n,r=lerp(a[3],b[3],u);
      const x=lerp(a[0],b[0],u),z=lerp(a[1],b[1],u),h=lerp(a[2],b[2],u);
      o.ball(x,z,h,r,r,r,(i,j,l)=>{
        let a=noise((i+.26*l)/2.4,(j+.38*l)/6);
        return a>.74?0x654050:a>.45?0x412b41:0x292337;
      });
    }
  }
}
function crown(o,x,z,h,w,d,n,verdant=false){
  const colors=verdant?[0x102d3e,0x164452,0x236163,0x468269,0x75ab6d,0x9bc47a]:
    [0x091e36,0x0b2b41,0x114150,0x175b61,0x207a70,0x49a78a];
  // Clusters of needles, with the lightest tips facing away from the house.
  const density=round(w*d*.093)+9;
  for(let a=0;a<density;a++){
    const ang=rnd()*TAU,r=sqrt(rnd()),dx=r*cos(ang),dz=r*sin(ang);
    const cx=round(x+dx*w),cz=round(z+dz*d);
    const cy=round(h+(1-r*r)*n+ri(-3,3));
    const b=ri(4,9),q=ri(3,7),e=ri(3,7);
    const f=1.9-dx*.85-dz*.7+ri(-1,1)*.67;
    for(let i=-b;i<=b;i++)for(let j=-q;j<=q;j++){
      const t=1-(i/b)**2-(j/q)**2+hash(cx+i,cz+j)*.16;if(t<=0)continue;
      const a=round(e*sqrt(t)),level=clamp(round(f+(t-.5)*1.32+noise((i+cx)*.55,(j+cz)*.55)*1.05),1,5);
      const color=colors[level];
      o.box(cx+i,cz+j,cy-a-1,1,1,2*a+2,colors[max(0,level-2)]);
      o.put(cx+i,cz+j,cy+a,color);
      o.put(cx+i,cz+j,cy+a-1,colors[level-1]);
      if(hash(cz+j,cx+i)>.85)o.put(cx+i,cz+j,cy+a+1,color);
    }
  }
}
function pine(o){
  branch(o,[[164,-64,26,15],[178,-62,56,11],[175,-68,79,10],[156,-79,107,8],[170,-85,133,6],[157,-95,168,3]]);
  branch(o,[[166,-72,94,7],[202,-63,102,5],[221,-54,118,3],[226,-51,130,1]]);
  branch(o,[[202,-63,102,4],[221,-66,95,3],[247,-68,111,1]]);
  branch(o,[[161,-81,117,7],[190,-87,131,5],[194,-90,148,4],[210,-88,157,2]]);
  branch(o,[[164,-91,148,6],[130,-99,152,4],[119,-107,166,2]]);
  branch(o,[[171,-63,66,7],[182,-33,89,4],[179,-25,98,2]]);
  for(let a=0;a<8;a++){
    const dx=cos(a*PI/4),dz=sin(a*PI/4);
    branch(o,[[166,-64,39,7],[166+dx*16,-64+dz*16,29,5],[166+dx*32,-64+dz*32,26,2]]);
  }
  for(let [x,z,h,w,d,n] of [
    [239,-69,110,23,15,11],[218,-53,120,33,19,14],[211,-32,119,22,19,9],
    [181,-24,95,31,21,11],[200,-93,152,41,23,12],[185,-80,142,24,22,9],
    [116,-110,158,31,29,14],[150,-106,170,36,27,18],[168,-94,163,31,19,17],
    [143,-75,151,25,19,12]
  ])crown(o,x,z,h,w,d,n);
}
function flowers(o,x,z,h,r,colors){
  for(let i=0;i<r*1.5;i++){
    const a=rnd()*TAU,b=sqrt(rnd())*r;
    const u=round(x+cos(a)*b),v=round(z+sin(a)*b);
    const up=round(h+ri(5,12)+r*.3-b*.27);
    o.line(u,v,h,u+ri(-2,2),v,up,0x32645a);
    for(let j=0;j<4;j++){
      const p=ri(-4,4),q=ri(-4,4),y=ri(3,8);
      o.line(u,v,h+2,u+p,v+q,h+y,pick([0x376957,0x478964,0x2a5b58,0x65985d]),1.23);
    }
    if(ri(0,2)!==0){
      const color=pick(colors);
      o.ball(u,v,up,2.2,2.2,2.4,color);
      o.put(u,v+2,up+1,shade(color,1.4));
      o.put(u+1,v+1,up+2,lit(shade(color,1.18)));
    }
  }
}
const iris=[0x8689ec,0x5083dd,0xb58cdc,0x7263c7,0x97b8f1],marigold=[0xffb52f,0xfa6c25,0xffdf61];
function pot(o,x,z,h,r,colors){
  for(let k=0;k<r+4;k++){
    const a=r-1.8+1.8*k/r+(k===r+1?1:0);
    for(let i=-r-1;i<=r+1;i++)for(let j=-r-1;j<=r+1;j++)
      if(hypot(i,j)<=a)o.put(x+i,z+j,h+k,k===r+3?deep:k===r?0xdc7746:0xb44b37);
  }
  flowers(o,x,z,h+r+4,r,colors);
}
function rocks(o){
  for(let j=0;j<75;j++){
    let x=ri(188,228),z=ri(-139,31);
    let h=ri(-1,13),rad=ri(6,24);
    if(x>203){h=round(h*.5);rad=round(rad*.66)}
    const c=pick([0x343952,0x303451,0x43486a,0x262e4a]);
    for(let i=-rad;i<=rad;i++)for(let k=-rad;k<=rad;k++){
      const t=1-(abs(i/rad)**2.9+abs(k/rad)**2.8);
      if(t<0)continue;
      let y=round(h+rad*(.54*sqrt(t)+noise((x+i)/6,(z+k)/6)*.19-.26)-i*.13);
      if(y<0||o.get(i+x,z+k,y+1))continue;
      o.box(i+x,k+z,-1,1,1,y+2,c);
      if(x<202&&y>16)o.put(x+i,z+k,y,0x315453);
    }
  }
}
function ivy(o,x,z,h,len){
  for(let i=0;i<len;i++){
    x+=ri(-1,1);
    o.put(x,z,h-i,0x16464a);
    for(let j=0;j<3;j++)o.ball(x+ri(-3,3),z+ri(0,1),h-i,1.6,1.3,1.6,
       pick([0x57875a,0x204848,0x285548,0x477757,0x293e44]));
  }
}
function garden(o){
  rocks(o);
  pine(o);
  const shrubs=[
    [181,-113,34,25,30,15],[191,-65,36,21,31,19],[182,-30,36,22,24,23],
    [191,4,30,16,28,17],[172,2,32,12,13,13],[171,-119,33,14,17,22],
    [-64,-94,32,14,31,17],[-61,-49,32,14,18,11],[-59,-108,33,12,21,21],
    [-68,-11,32,11,23,14],[174,49,30,16,11,6]
  ];
  for(let l of shrubs)crown(o,...l,true);
  for(let i=0;i<56;i++){
    const [x,z,h,w,d,n]=pick(shrubs);
    flowers(o,x+ri(-w,w),z+ri(-d,d),h+ri(1,n),ri(3,9),rnd()<.86?iris:marigold);
  }
  for(let [x,z] of [[178,54],[186,39],[191,25],[151,46],[81,58],[39,51],[31,47],[-73,34],[-43,-16],[5,12],[3,8]]){
    flowers(o,x,z,27,ri(7,10),x<10||x>155?iris:marigold);
  }
  for(let x of [27,33,39,77,83,87,145,153,160,166,177,180,186,189])ivy(o,x,65,28,ri(5,21));
  for(let z=-115;z<51;z+=ri(4,20))ivy(o,194,z,28,ri(6,17));
  for(let [x,z,r] of [[11,11,8],[23,9,6],[88,9,6],[100,10,7],[122,-39,6],[123,-80,6]])pot(o,x,z,27,r,x%2?marigold:iris);
  // A low bench facing the water.
  for(let x of [-60,-27]){
    o.box(x,1,27,3,3,26,0x233047);o.box(x,14,27,3,3,12,0x2a2b40);
  }
  for(let i=0;i<3;i++){
    o.box(-64,1+i*5,38,44,4,2,0x9a5441);
    o.box(-64,2,41+i*5,44,2,4,0x954937);
  }
  o.lamp(-39,3,57,53,.67);
  pot(o,-66,19,27,7,marigold);
  // Illuminated departure board next to the bench.
  for(let x of [-59,-33])o.box(x,-20,27,3,3,54,0x5c3540);
  o.box(-63,-21,55,37,5,26,0x522735);
  o.box(-61,-16,57,33,1,22,0xba743e);
  o.box(-60,-15,58,31,1,20,lit(0xdeb878));
  for(let j=0;j<5;j++){
    o.box(-57,-14,61+j*3,ri(8,14),1,1,0x542939);
    o.box(-39,-14,61+j*3,ri(4,7),1,1,0x542839);
  }
  o.box(-65,-24,81,41,12,3,0x342739);
  o.box(-65,-24,84,41,12,1,0x568080);
  o.lamp(-45,-9,69,34,.45,17,0xff9139);
  // A short line of festival lights in the pine.
  rope(o,[124,-4,100],[181,-37,89],19,0x141932,1,5);
  rope(o,[181,-37,89],[192,27,76],11,0x161932,1,3);
  o.box(190,25,27,4,4,54,0x382639);
  lantern(o,191,27,70,5);
}
function backGarden(o){
  // The narrow loading quay runs all the way around the building.
  for(let k=0;k<4;k++){
    for(let x=-77;x<190;){
      let n=ri(10,20);
      o.box(x,-143,6*k,min(n-1,191-x),4,5,pick([0x424664,0x38405c,0x45466a]));x+=n;
    }
    for(let z=-142;z<61;){
      let n=ri(13,24);
      o.box(-81,z,6*k,4,min(n-1,62-z),5,pick([0x374064,0x38405c,0x434666]));z+=n;
    }
  }
  for(let z=-139;z<56;z+=14)o.box(-82,z,23,8,13,4,0x667995);
  for(let x=-82;x<189;x+=14)o.box(x,-144,23,13,8,4,0x697d98);
  for(let x=-77;x<=188;x+=24){
    o.box(x,-142,26,5,5,17,0x4c3347);
    o.box(x-1,-143,42,7,7,2,brass);
    if(x> -77)rope(o,[x+2,-140,40],[x-22,-140,40],6,0xb4815b,2);
    if(x>110||x<15)flowers(o,x+5,-133,27,ri(5,9),iris);
  }
  for(let x of [-61,-56,-49,-41,-18,-13,9,25,86,108,120,131,158])ivy(o,x,-146,27,ri(7,21));
  for(let z of [-128,-125,-120,-107,-78,-65,-53,-47,-22,15,22,27,31,36])ivy(o,-84,z,27,ri(8,21));
  for(let x of [14,99])pot(o,x,-116,28,4,marigold);
  for(let z of [-70,-38])pot(o,-9,z,27,4,marigold);
  crate(o,-58,-126,27,17,14,14);
  crate(o,-62,-124,41,19,13,10,0x935340);
  crate(o,-74,-127,27,18,16,14,0x9c624c);
  // A ladder for the chimney sweep.
  for(let z of [-82,-69])o.line(-18,z,27,-12,z,100,0x9c634f,1.45);
  for(let k=0;k<10;k++)o.box(-18+k*.6,-82,31+k*7,2,14,2,0xae7252);
  rope(o,[-73,-125,84],[-9,-113,95],12,0x191932,1,5);
  o.box(-75,-127,27,5,5,61,0x412a3c);
  lantern(o,-73,-126,78,5);
  ring(o,-84,-90,28,10,true,true);
}
