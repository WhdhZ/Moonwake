// Build a sparse voxel cache off the animation thread. A short stack is
// sufficient for the ground. Each tall silhouette has its own small volume.
function bakeShore(id){
  const cx=islets[id].x,r=seed(77499+id*212),ir=(a,b)=>floor(a+r()*(b-a+1));
  const parts=[],night=0x19233e,cedar=0x743641,honey=0xd68449,brass=0xf1ad59;
  function part(x,z,radius,d,h,paint,base=0){
    const o=new Stack(-radius,radius,-d,d,-6,h);
    paint(o);
    const m=o.finish(false,1);partition(m);
    for(const k of m.chunks){k.x+=x+cx;k.z+=southZ+z;k.h+=base}
    for(const a of m.flares){a.x+=x+cx;a.z+=southZ+z;a.h+=base}
    parts.push(m);
  }
  function lamp(o,x,z,h,size=4,col=0xffa13d){
    o.ball(x,z,h,size,size,size*1.4,lit(col));
    o.box(x-size,z-1,h,size*2,3,1,lit(0xfff7b0));
    for(const s of [-1,1])o.box(x-size,z-size,h+s*round(size*1.25),size*2+1,size*2+1,2,cedar);
    o.line(x,z,h-size-1,x,z,h-size-7,0xc13e36,1);
    o.lamp(x,z,h,39,1.28,27,col);
  }
  const coast=[];
  part(0,0,238,204,63,o=>{
    for(let z=-193;z<=183;z++)for(let x=-231;x<=231;x++){
      const e=localShore(id,x,z),deck=dockSurface(id,x,z);
      const wave=3.7*sin(.114*x+.02*z)+2.3*sin(.21*z+.043*x)+1.2*cos(.41*x-.47*z);
      if(e<wave&&!deck)continue;
      const road=stonePath(id,x,z),y=26+southHeight(id,x,z),n=hash(x,z);
      if(deck&&(e<18||id===1)){
        const line=(z+204)%7;
        o.box(x,z,y-4,1,1,5,line===0?0x502f33:shade((z+208)%14<7?0xb57249:0x925843,.8+n*.36));
        continue;
      }
      if(!id&&villageCreek(x,z)){
        if(abs(z+19)<=13||abs(z-42)<=13)o.box(x,z,y-3,1,1,4,(x+99)%6?0xb5734e:0x513345);
        else o.box(x,z,y-8,1,1,2,shade(0x248998,.68+n*.46));
        continue;
      }
      const sand=e-wave<11,grass=!road&&!sand;
      const tint=id===1?(sand?0x52879a:road?0x536085:0x285165):
        id===0?(sand?0x988573:road?0xb49372:0x57854d):(sand?0x45566b:road?0x976350:0x1f5957);
      const seams=(z+241)%8===0||(x+350+floor(z/8)*9)%17===0;
      const top=grass?y+floor(n*2):y;
      const bottom=e-wave<12?-3:top-2;
      for(let k=bottom;k<=top;k++){
        const rock=hash((x+380)>>3,(z+283)>>3,(k+4)>>3);
        const color=k>=top-1?shade(tint,(road&&seams?.59:.8)+.32*n+.16*rock):
          shade(id===0?0x745056:0x2a415f,.6+rock*.5+hash(x,z,k)*.17+(k%9===0?-.22:0));
        o.put(x,z,k,color);
      }
      if(e-wave<2.1&&n>.67)coast.push([x,z]);
      if(grass&&n>.973){
        const h=ir(2,6),leaf=id===0?0x95b24c:id===1?0x379e94:0x418471;
        o.line(x,z,top+1,x+1,z,top+h,leaf);
        if(r()>.63)o.ball(x+1,z,top+h,1.4,1.4,1.4,id===0?0xffc8bc:id===1?0xad96ed:0x96d78c);
      }
      if(sand&&n>.975)o.ball(x,z,top,2,1,1,ir(0,1)?0xffdcad:0xf59e89);
    }
    const tip=id===1?19:-190,end=id===1?87:-115;
    for(let z=tip;z<end;z+=24)for(const x of [-22,22]){
      o.box(x-2,z-2,-3,5,5,38,0x513441);o.box(x-3,z-3,33,7,7,2,honey);
      if(z===tip)lamp(o,x,z,42,4);
    }
    if(!id)for(let z of [-19,42])for(let side of [-12,12]){
      const y=26+southHeight(id,0,z);
      for(let x=-64;x<=-8;x+=14)o.box(x,z+side,y,3,2,11,cedar);
      o.box(-64,z+side,y+9,58,2,2,0xcb5b43);
    }
  });
  function tree(x,z,tall,pink=false){
    const h=round(tall*.64);
    part(x,z,63,54,tall+45,o=>{
      const bark=id===2?0x392d42:0x59364a;
      const width=id===2?12:6,lean=ir(-7,7);
      for(let i=0;i<7;i++){
        const a=i*2.4,d=width*2.2;
        o.line(cos(a)*d,sin(a)*d,0,cos(a)*4,sin(a)*4,h*.44,bark,width*.36);
      }
      o.line(0,0,1,lean,0,h,bark,width*.73);
      for(let i=0;i<10;i++){
        const a=i*2.4,d=i===9?0:ir(14,36);
        const X=round(cos(a)*d),Z=round(sin(a)*d*.81),H=round(h+(i%4)*7+(i===9?18:0));
        o.line(lean,0,h*.54,X*.7,Z*.7,H-13,bark,width*.43);
        o.line(X*.7,Z*.7,H-13,X,Z,H,bark,2);
        const pal=pink?[0x9e455e,0xd36987,0xf28fa1,0xffc2bd,0xffdfce]:
          id===2?[0x10293a,0x103f48,0x165356,0x26706a,0x49907b]:[0x122c45,0x10445b,0x175b69,0x23787c,0x429b91];
        for(let j=0;j<6;j++){
          const u=X+ir(-9,9),v=Z+ir(-10,10),w=H+ir(-5,5),R=ir(10,16);
          o.ball(u,v,w,R,R*.89,R*.78,(xx,zz,hh)=>{
            const f=(hh-w)/R+.41*hash(xx>>2,zz>>2,hh>>2)+.34*hash(xx,zz,hh);
            return pal[clamp(floor(1.25+f*2.5),0,4)];
          });
        }
        if(id===2&&i%2===0)for(let j=0;j<5;j++){
          const n=X+j*3;
          o.line(n,Z-6,H-5,n,Z-4,H-ir(19,53),0x24675a,1);
        }
      }
      if(id===2){
        o.ball(0,-9,14,7,4,13,0x1a1b30);o.ball(0,-11,13,5,2,11,0x090d22);
        for(let j=0;j<9;j++)o.ball(ir(-13,12),-10,ir(4,38),3,3,2,lit(0x58d9a9));
      }
    },26+southHeight(id,x,z));
  }
  function rock(x,z,radius,h,blue){
    part(x,z,radius+5,radius+5,h+5,o=>{
      for(let j=0;j<7;j++){
        const u=ir(-radius/2,radius/2),v=ir(-radius/2,radius/2),q=ir(6,max(8,radius*.57));
        const top=round(h*(1-j*.1));
        for(let k=-3;k<=top;k++){
          const w=q*(1-.42*k/top),b=hash(j,k>>3);
          for(let dx=-ceil(w);dx<=w;dx++)for(let dz=-ceil(w);dz<=w;dz++){
            if(abs(dx)+abs(dz)>w*1.56)continue;
            const tint=k>=top-2?0x387471:(blue?0x35426a:0x414559);
            o.put(u+dx,v+dz,k,shade(tint,.65+.4*b+.21*hash(dx,dz,k)));
          }
        }
        if(blue&&j%2===1)o.line(u,v,top,u+2,v,top+5,lit(0x66e4eb),1);
      }
    });
  }
  function pavilion(x,z,tea){
    part(x,z,74,54,132,o=>{
      o.box(-53,-36,0,107,73,6,cedar);o.box(-55,-37,6,111,76,2,honey);
      for(let j of [-30,29])for(let i of [-45,-18,18,45]){
        o.box(i-2,j-2,6,5,5,48,0x883837);
        for(let k of [8,44,49])o.box(i-3,j-3,k,7,7,2,brass);
      }
      for(let s of [-1,1]){
        for(let i=0;i<3;i++){
          const a=s*(21+i*9);
          o.box(a,-28,15,8,57,26,lit(tea?0xffb761:0xffce77));
          for(let k of [15,24,33,41])o.box(a,-30,k,9,60,2,cedar);
        }
        o.box(s*46,-31,11,3,62,34,tea?0x933c3a:0x284455);
        for(let v of [-36,36])lamp(o,s*49,v,39,6);
      }
      for(let s of [-1,1]){
        for(let k=0;k<=34;k++){
          const h=round(53+27*(k/34)**1.7),len=tea?60:62-k;
          for(let u=-len;u<=len;u++){
            const v=s*(36-k),lift=round(9*(abs(u)/len)**6);
            const roof=tea?0x643549:0x17485e;
            o.box(u,v,h+lift,1,1,4,k<2?brass:shade(roof,u%6===0?1.63:.92+hash(u,k)*.24));
          }
        }
      }
      o.box(-58,-4,50,117,9,4,cedar);
      const span=tea?61:30;
      o.box(-span,-3,80,span*2,7,5,0x262741);
      for(let s of [-1,1])o.line(s*(span-8),0,82,s*(span+6),0,91,brass,2);
      o.line(0,0,79,0,0,101,brass,2);o.ball(0,0,103,4,4,5,lit(0xffca65));
      o.lamp(0,-23,27,83,1.35,38);o.lamp(0,22,28,72,1.28,33);
      if(tea){
        for(let u=-17;u<17;u+=7)o.box(u,-32,29,6,1,15,0xbb373d);
        for(let u of [-13,8])o.box(u,-33,33,4,1,5,0xffe9bc);
      }else{
        for(let s of [-1,1])for(let x of [-12,0,12])o.box(x,s*29,36,1,1,12,brass);
        lamp(o,0,-28,30,7,0xff8441);
      }
    },26+southHeight(id,x,z));
  }
  if(id===1){
    pavilion(0,135,false);
    for(const s of [-1,1]){
      tree(182*s,60,85);tree(112*s,129,73);
      for(const [x,z,w,h] of [[175,-66,21,48],[193,-42,19,75],[206,-25,19,57],[236,-89,16,28],[172,106,17,40],[137,146,14,48],[104,-19,10,12],[82,-65,6,7]]){
        if(x<135&&z<0)continue;
        rock(s*x,z,w,h+ir(-4,4),true);
      }
    }
    part(-167,1,22,23,65,o=>{
      for(let x of [-17,17]){o.box(x,-3,0,3,4,56,cedar);lamp(o,x,-3,56,4)}
      o.box(-18,-5,13,36,3,2,honey);
      o.line(0,0,0,0,0,19,brass,2);o.line(0,0,19,6,-9,23,0xba8048,4);
    },26);
    for(let i=0;i<33;i++){
      const a=i*PI/32,x=round(177*cos(a)),z=round(154*sin(a)-16);
      if(i%4===0||abs(x)<56)continue;
      part(x,z,8,8,42,o=>{o.box(-1,-1,0,3,3,21,cedar);lamp(o,0,0,24,3,0xff9337)},26);
    }
  }else if(id===0){
    pavilion(78,107,true);
    for(const [x,z,h] of [[-135,-56,89],[-114,58,108],[130,-51,80],[142,11,83],[-11,98,77],[-51,-111,56]])tree(x,z,h,true);
    part(-53,21,25,30,70,o=>{
      o.box(-5,-3,0,10,7,34,cedar);o.box(-8,-24,32,15,48,5,honey);
      o.box(-6,-29,31,12,5,7,brass);lamp(o,-4,-4,40,4);
    },28);
  }else{
    for(const [x,z,h] of [[-126,-62,118],[130,-61,123],[-119,47,140],[132,52,116],[-57,99,138],[69,100,136],[39,-117,65]])tree(x,z,h);
    part(0,101,55,22,111,o=>{
      for(const s of [-1,1]){
        for(let j=0;j<6;j++){
          const w=j===0||j===5?11:8;
          o.box(s*36-w,-w,j*12,2*w,2*w,11,shade(0x405569,.7+r()*.4));
          o.box(s*36-w,-w-1,j*12+8,2*w,3,2,0x438375);
        }
        lamp(o,s*36,-11,52,4,0x7effc9);
      }
      o.box(-51,-10,71,103,20,11,0x273847);o.box(-52,-10,81,105,21,3,0x377365);
      for(let x=-50;x<53;x+=4)o.line(x,-10,82,x+1,-11,ir(63,83),0x316553,1);
      o.ball(0,-14,78,9,4,9,0x172d45);o.line(-6,-18,78,6,-18,78,lit(0x6af8ee),1);o.line(0,-18,72,0,-18,84,lit(0x6af8ee),1);
    },43);
    for(const s of [-1,1])for(let j=0;j<6;j++){
      const z=-100+j*27;
      part(s*22,z,4,4,26,o=>{o.box(-2,-2,0,5,5,16,0x482e41);o.box(-2,-2,15,5,5,2,0x60cbc1)},26+southHeight(2,0,z));
    }
  }
  let count=0;for(const m of parts)count+=m.face.length;
  const data=new Int32Array(5*count),face=new Uint8Array(count),chunks=[],flares=[];
  let offset=0;
  for(const m of parts){
    data.set(m.data,offset*5);face.set(m.face,offset);
    for(const k of m.chunks){k.first+=offset;k.end+=offset;chunks.push(k)}
    flares.push(...m.flares);offset+=m.face.length;
  }
  return {id,data,face,chunks,flares,coast};
}
