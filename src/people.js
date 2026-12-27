// Each neighbour has an eight-view relief. Uniforms, headwear and the
// objects that identify their jobs are painted in the same pixel scale.
const folk=[
  ['乔船长',48,62,0x2c5681,0xced8e3,0xf7e3c2],
  ['阿杏',-444,18,0xb52f52,0x42273c,0xffdb8e],
  ['松伯',-431,222,0x367978,0xb1a6a8,0xe9a653],
  ['守灯人小葵',533,1,0x6c4182,0x95cbcf,0xffac4e],
  ['邮差阿岚',122,79,0x218487,0x3a2833,0xc6692c],
  ['小满',-421,69,0xd85a33,0x41243a,0xffc854],
  ['桂花茶铺',-473,-12,0xc9472c,0x422539,0xffc451],
  ['潮生鱼行',-361,-25,0x24767a,0x352539,0xace4d5],
  ['织灯小铺',-297,112,0x803e91,0x502853,0xffacbe]
].map(([name,x,z,coat,hair,trim],id)=>({name,x,z,coat,hair,trim,id,homeX:x,homeZ:z,facing:0,phase:0,poses:new Map(),walk:false}));
function neighbor(n,i,feet,wave,blink){
  const a=new Relief(40),{coat,hair,trim,id}=n,h=i*PI/4,c=cos(h),s=sin(h);
  const x=round(-s*4),skin=id===2?0xe29b69:0xffc18e,light=shade(coat,1.46);
  const dark=shade(coat,.66),outline=0x251b36;
  const rear=c<-.1,profile=abs(s)>.95;
  const hat=id===0||id===2||id===4||id===7;
  const overalls=id===1||id===2||id>=6;
  for(const sign of [-1,1]){
    const u=round(sign*(3*c-3.8*feet*s)),y=39-(sign*feet<0?2:0);
    a.rect(u-2,29,5,y-29,0x29253e);a.rect(u-1,30,2,6,0x4d4160);
    a.rect(u-2-round(s),y-2,5,3,0x59303a,1);a.rect(u-1-round(s),y-2,3,1,0xe08946,2);
  }
  if(id===1||id===3)a.oval(0,19,9,11,hair);
  a.poly([[-6,16],[6,16],[7,24],[8,33],[-8,33],[-7,24]],dark,1);
  a.rect(-6,19,12,12,coat,2);a.rect(-6,20,3,10,light,2);a.rect(-7,31,14,1,trim,2);
  if(!rear){
    if(overalls){
      a.rect(x-3,20,7,11,id===1||id===6||id===8?0xffebbc:0x245066,2);
      a.rect(x-4,26,9,5,id===1||id===6||id===8?0xffebbc:0x245066,2);
      a.rect(x-2,25,5,2,trim,3);
    }else{
      a.rect(x,20,1,11,dark,2);
      for(const y of [23,26,29])a.rect(x-1,y,2,1,0xffd36c,3);
    }
  }
  if((id===4||id===5)&&!profile){
    for(let k=0;k<11;k++)a.rect(k-5,20+k,2,2,0x662c36,3);
    a.rect(1,26,7,6,0xac4a2b,4);a.rect(2,27,5,2,0xffaa5a,4);
  }
  if(id===3)a.poly([[-7,19],[7,19],[9,25],[0,28],[-9,25]],0x933f75,3);
  for(const sign of [-1,1]){
    if(sign*s<-.3)continue;
    const x1=round(sign*7*c),u=round(x1+s*feet*4*sign);
    const up=wave&&sign===(s<0?-1:1);
    const hand=up?x1+round(5*sign*c)-round(8*s):u;
    const y=up?16:29;
    for(let j=0;j<9;j++){
      const v=round(lerp(x1,hand,j/8)),w=round(lerp(21,y,j/8));
      a.oval(v,w,2,2,coat,4);a.dot(v-1,w,light,4);
    }
    a.oval(hand,y,2,2,skin,5);a.rect(hand-2,y+(up?1:-2),5,1,trim,5);
    if(!up&&id===3&&sign===1){
      a.rect(hand-2,y+2,5,7,0x9a3723,6);a.rect(hand-1,y+3,3,5,0xffef98,6);
    }
  }
  a.oval(0,18,7,3,trim,5);
  a.oval(0,11,9,8,hair,4);a.oval(-2,9,7,6,shade(hair,1.23),4);
  if(!rear){
    const face=round(-s*3);
    a.oval(face,13,profile?5:6,5,skin,5);
    a.rect(face-5,10,11,4,skin,5);
    a.oval(face,16,4,2,shade(skin,1.08),5);
    if(id===0||id===2){
      a.oval(face,17,5,3,hair,6);a.rect(face-5,15,11,2,shade(hair,1.14),6);
    }
    for(const sign of [-1,1]){
      if(sign*s<-.8)continue;
      const e=face+round(sign*3*c-s*2);
      a.rect(e,12,2,blink?1:2,outline,6);a.rect(e,14,2,1,0xe27d65,6);
      if(id===0)a.rect(e-1,10,3,1,0xfffada,6);
    }
    a.rect(face-1,16,2,1,0x80363c,6);
    for(let j=-6;j<=6;j++)a.rect(face+j,7,1,2+round(cos(j*1.7))+round(2*abs(j/6)**4),hair,6);
  }
  if(hat){
    const cap=id===0?0xfff0cf:id===2?0xf5b954:coat;
    a.oval(0,6,9,5,cap,6);a.rect(-7,4,14,2,shade(cap,1.12),6);
    a.rect(-8,7,17,2,id===2?0x92392d:dark,6);
    if(id===2){
      a.oval(0,8,13,2,0xd68937,7);a.rect(-11,7,22,1,0xffe387,7);
      for(let j=-8;j<=8;j+=3)a.dot(j,8,0xffc65d,7);
    }else if(!rear){
      a.rect(x-7,8,15,2,0x29243e,7);a.rect(x-1,5,3,3,0xf8b737,7);
    }
  }else if(id===1||id===8){
    for(const sign of [-1,1]){
      const u=round(sign*7*c+2*s);
      a.oval(u,5,4,4,hair,5);a.rect(u-3,6,6,2,0xea4059,7);a.rect(u-1,5,2,2,0xffcd68,7);
    }
  }else if(id===3||id===6){
    a.oval(round(4*s),5,7,4,coat,6);a.rect(-6,6,13,2,trim,7);
    a.oval(round(6*c),7,2,2,0xffefad,7);
  }else{
    a.rect(-8,6,17,2,trim,6);a.rect(-7,6,8,1,0xffff9c,6);
  }
  return a.cut(1);
}
function drawPeople(t){
  for(const n of folk){
    if(!n.active)continue;
    const [u,v]=project(n.x,n.z,46);
    if(u< -36*scale||u>W+36*scale||v< -36*scale||v>H+36*scale)continue;
    const i=(round((yaw-n.facing)*4/PI)%8+8)%8;
    const feet=n.walk?round(cos(TAU*n.phase)):0;
    const wave=!n.walk&&(t+n.id*1.63)%4<.85;
    const blink=(t+.57*n.id)%4<.14,key=i*16+(feet+1)*4+2*wave+Number(blink);
    if(!n.poses.has(key))n.poses.set(key,neighbor(n,i,feet,wave,blink));
    const h=28+(n.walk?abs(sin(TAU*n.phase))*1.3:.48*sin(PI*t+n.id));
    sunShadow(n.x,n.z,29,26.5);contact(n.x,n.z,26.5,11,.64);
    for(const reflect of [false,true])stamp(n.poses.get(key),n.x,n.z,h,-yaw,reflect,max(1,.82/ct),0,n.id===5?.78:1);
    rainUmbrella(n,h);
    if(n.id===2&&n.z>202){
      const a=project(n.x+5,n.z,43),b=project(n.x+12,n.z+32,70+.8*sin(PI*t)),c=project(n.x+10,n.z+64,1);
      fishingLine(a,b,c);
    }
  }
}
function fishingLine(a,b,c){
  for(let i=0;i<96;i++){
    const k=i/95;
    const x=lerp(a[0],b[0],k),y=lerp(a[1],b[1],k)-3*sin(PI*k);
    pixel(x,y,0x261f34);pixel(x,y-1,0xe9a668);
    pixel(lerp(b[0],c[0],k),lerp(b[1],c[1],k),0xcde6f2,.64);
  }
}
