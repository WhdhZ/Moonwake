
// A painted character is split into articulated reliefs. The artist draws
// on a 2-D grid measured down from the crown. Each swatch also carries a
// depth, so the hood, hair, face, scarf and bag come apart in profile.
class Relief{
  constructor(height){this.height=height;this.paint=new Map()}
  dot(x,y,c,z=0){this.paint.set((round(y)+80)*256+round(x)+128,[c,z])}
  rect(x,y,w,h,c,z=0){
    for(let j=0;j<h;j++)for(let i=0;i<w;i++)this.dot(x+i,y+j,c,z);
  }
  oval(x,y,rx,ry,c,z=0){
    for(let i=-rx;i<=rx;i++)for(let j=-ry;j<=ry;j++)
      if((i/rx)**2+(j/ry)**2<=1.06)this.dot(x+i,y+j,c,z);
  }
  poly(points,c,z=0){
    for(let y=min(...points.map(p=>p[1]));y<=max(...points.map(p=>p[1]));y++){
      let crosses=[];
      for(let i=0;i<points.length;i++){
        const [x1,y1]=points[i],[x2,y2]=points[(i+1)%points.length];
        if((y1<=y&&y2>y)||(y2<=y&&y1>y))crosses.push(x1+(x2-x1)*(y-y1)/(y2-y1));
      }
      crosses.sort((a,b)=>a-b);
      for(let k=0;k<crosses.length;k+=2)for(let x=ceil(crosses[k]);x<=crosses[k+1];x++)this.dot(x,y,c,z);
    }
  }
  tail(points,c,z=0){
    for(let i=1;i<points.length;i++){
      const [x0,y0]=points[i-1],[x1,y1]=points[i],n=max(1,abs(x1-x0),abs(y1-y0));
      for(let j=0;j<=n;j++)this.dot(lerp(x0,x1,j/n),lerp(y0,y1,j/n),c,z);
    }
  }
  layer(art,visible){
    for(const [key,swatch] of art.paint){
      const x=key%256-128,y=floor(key/256)-80;
      if(visible(x,y))this.paint.set(key,swatch);
    }
  }
  cut(thickness,stroke=0x201628){
    let lo=Infinity,hi=-Infinity,x0=Infinity,x1=-Infinity,maxZ=0;
    for(const [key,[,z]] of this.paint){
      const x=key%256-128,h=this.height-1-(floor(key/256)-80);
      lo=min(lo,h);hi=max(hi,h);x0=min(x0,x);x1=max(x1,x);maxZ=max(maxZ,z);
    }
    const s=new Stack(x0-1,x1+1,-thickness,maxZ,lo-1,hi+1);
    for(let [key,[c,z]] of this.paint){
      const x=key%256-128,h=this.height-1-(floor(key/256)-80);
      if(stroke){
        for(let [dx,dy] of [[0,1],[0,-1],[1,0],[-1,0]]){
          if(!this.paint.has(key+dx+dy*256))s.box(x+dx,-thickness,h-dy,1,z+thickness+1,1,lit(stroke));
        }
      }
      s.box(x,-thickness,h,1,z+thickness,1,shade(c,.78));
      s.put(x,z,h,lit(c));
    }
    return s.finish(true);
  }
}
const lineInk=0x251932,eyeInk=0x201930,bangs=0x32233a,shineHair=0x614052;
const pale=0xfff79b,lemon=0xffd735,yolk=0xffae15,umber=0xc55f14,shadeGold=0x924020;

// Rotate the features through sixteen keyed poses. Each arc of 22.5°
// is redrawn at eight steps. No alpha blending or rotation of a flat image.
// The right and left passes share the silhouette construction, but the
// fringe, bag, collar, patches, highlights and leg positions are asymmetric.
const turnCount=128, heading=homeYaw-PI/8;
function turnView(i){
  const angle=TAU*i/turnCount,c=cos(angle),s=sin(angle);
  const u=min(i,turnCount-i)/(turnCount/16);
  const j=min(7,floor(u)),t=u-j;
  return {angle,c,s,u,side:i>turnCount/2?-1:1,
    key:(...v)=>lerp(v[j],v[j+1],t),
    across:(x,z)=>x*c-z*s, forward:(x,z)=>z*c+x*s};
}
function hood(v,blink){
  const a=new Relief(61),{u,side:m,s,key}=v;
  const profile=abs(s)**2;
  // Fixed light from the harbour, with a moving seam round the crown.
  const radius=16-round(1.6*profile);
  a.oval(0,16,radius,15,umber,0);
  a.oval(0,15,radius,15,yolk,1);
  a.oval(-2,13,radius-2,13,lemon,2);
  a.poly([[-15,15],[-12,6],[-6,2],[1,1],[7,4],[-1,4],[-9,8],[-13,15]],pale,2);
  a.rect(-5,3,4,1,0xffffcf,2);
  a.tail([[9,4],[13,8],[15,13],[15,18]],0xffeb6d,2);
  a.rect(10,10,2,3,0xffec74,2);
  const seam=round((14-2*profile)*s),edge=round(10*s);
  a.tail([[0,0],[round(7*s),3],[edge,8],[seam,15],[seam,20],[edge,26],[round(6*s),30]],0xf3a017,2);
  a.tail([[0,1],[round(7*s)-1,4],[edge-1,9],[seam-1,15],[seam-1,19]],0xffeb65,2);
  a.tail([[-13,22],[-10,25],[-5,27],[4,27],[10,25],[13,22]],0xffdc45,2);
  a.tail([[-10,24],[-5,26],[3,26],[9,24]],pale,2);
  // Head opening, leading edge, near temple and the protruding visor
  // follow separate tracks so the profile has a nose and a visible ear.
  const L=round(key(-13,-15,-15,-15,-14,-13,-11,-9,0));
  const R=round(key(13,9,6,3,0,-6,-11,-9,0));
  const peak=round(key(0,-5,-9,-11,-12,-13,-11,-9,0));
  const lip=round(key(-13,-16,-16,-17,-17,-15,-12,-9,0));
  const top=round(key(8,8,8,9,9,11,15,15,15));
  const chin=round(key(30,30,30,30,30,28,20,15,15));
  const dot=(x,y,col,d)=>a.dot(x*m,y,col,d);
  const line=(pts,col,d)=>a.tail(pts.map(([x,y])=>[x*m,y]),col,d);
  // The fabric continues from the cheek to the nape. The gathered hem
  // tucks into the scarf instead of terminating in a circular helmet rim.
  if(profile>.04){
    const fold=round(key(0,6,10,12,13,12,10,6,0));
    a.poly([[-7*m,24],[fold*m,19],[(fold+1)*m,26],[10*m,31],[-7*m,31]],umber,2);
    a.poly([[-5*m,23],[fold*m,18],[fold*m,25],[7*m,29],[-4*m,28]],yolk,2);
    line([[fold,21],[fold-2,25],[6,27],[1,27]],0xffda41,3);
  }
  if(R>L&&u<6){
    const center=(R+L)*.5,rx=(R-L)*.5,ry=(chin-top)*.5;
    for(let y=top;y<=chin;y++){
      const k=(y-top)/ry-1,half=rx*sqrt(max(0,1-k*k));
      const l=round(center-half),r=round(center+half);
      for(let x=l;x<=r;x++){
        const ratio=abs(x-peak)/max(1,x>peak?R-peak:peak-lip);
        if(y<top+2+round(ratio*ratio*(x>peak?7:4)))continue;
        const rim=x===r||x===l||y===top||y===chin;
        dot(x,y,rim?shadeGold:lineInk,3);
      }
    }
    const cheek=round(key(-10,-13,-14,-14,-13,-12,-11,-9,0));
    const ear=round(key(10,5,3,0,-2,-8,-11,-9,0));
    const mouth=round(key(0,-5,-9,-12,-12,-12,-11,-9,0));
    const end=round(key(28,28,28,28,28,25,19,15,15));
    const nose=round(key(-10,-13,-14,-15,-14,-13,-11,-9,0));
    if(u<5.22&&ear-cheek>=2){
      // Bangs are traced column by column. Keep the long strand on the
      // same side of the traveller when the camera crosses the nose.
      for(let x=cheek;x<=ear;x++){
        const k=(x-cheek)/(ear-cheek);
        const low=end-round(3*abs(2*k-1)**3);
        const fringe=18+round(1.65*cos((x-mouth)*.94*m+.45)+2.5*abs(2*k-1)**3);
        for(let y=fringe;y<=low;y++){
          let col=y===fringe||x===ear?0xe58b64:(y<21?0xffbd85:0xffd599);
          dot(x,y,col,4);
        }
        for(let y=max(top+5,13+round(1.8*abs(2*k-1)));y<fringe;y++)dot(x,y,bangs,5);
        if(k>.09&&k<.89&&top<10){
          dot(x,14+round(sin(k*6+m*.85)),shineHair,5);
          if(k<.34)dot(x,15+round(sin(k*6+m*.85)),0x794651,5);
        }
      }
      if(u>2.45&&u<5){
        for(let x=nose;x<=cheek+1;x++){
          dot(x,22,0xffd599,4);dot(x,23,0xf6a679,4);
        }
      }
      if(u<4.15)line([[mouth-1,26],[mouth,26]],0xa25249,5);
      if(u>.35&&u<4.95){
        const w=round(key(0,2,2,2,1,0,0,0,0));
        if(w){
          a.oval((ear-1)*m,22,w,2,0xf9a06e,4);
          dot(ear-1,23,0xca6253,5);
        }
      }
      const eyes=[key(-4,-9,-12,-14,-15,-13,-11,-9,0),key(4,-1,-5,-8,-10,-12,-11,-9,0)];
      for(let e=0;e<2;e++){
        if((!e&&u>2.34)||(e&&u>4.5))continue;
        const x=round(eyes[e]);
        const width=(!e&&u>=1.87)||(e&&u>=4.11)?1:2;
        for(let k=0;k<width;k++){
          const j=x+k-(m<0?0:1);
          if(j<cheek||j>=ear)continue;
          for(let y=20;y<24;y++)dot(j,y,blink&&y!==22?0xffce92:eyeInk,5);
          if(!blink&&k===0)dot(j,20,0xffebbd,5);
        }
        const blush=round(x+(e?1:-1));
        for(let k=-1;k<=1;k++)if(blush+k>=cheek&&blush+k<ear)dot(blush+k,24,0xf2886b,5);
      }
      // A small side lock covers the temple, never the near eye.
      if(ear-cheek>=6){
        line([[ear-1,max(16,top+6)],[ear,18],[ear,21],[ear-1,24],[ear-1,26]],bangs,5);
        if(u>1.6){
          line([[ear-3,16],[ear-3,20],[ear-2,23],[ear-2,26]],bangs,5);
          line([[ear,18],[ear+1,22],[ear,26]],lineInk,5);
        }
      }
      if(ear-cheek>=9)line([[ear-2,max(16,top+6)],[ear-2,19],[ear-1,21]],shineHair,5);
    }
    const band=[[R,top+8],[round(lerp(R,peak,.34)),top+3],[peak,top],
      [round(lerp(peak,lip,.61)),top+2],[lip,top+round(key(8,7,6,4,2,1,0,0,0))]];
    for(let j=3;j>=0;j--)line(band.map(([x,y])=>[x,y+j]),[pale,lemon,yolk,shadeGold][j],6);
    if(u>2.6&&u<5.8){
      line([[R+1,top+8],[R+1,round((top+chin)*.5+3)],[R-1,chin-1]],0xffe477,4);
    }
  }
  // Single brass stud on the camera-near side of the hood.
  for(const sign of [-1,1]){
    const x=round(v.across(13*sign,-2.5));
    if(v.forward(14*sign,1)>3){
      a.oval(x,21,2,2,0xe57b11,3);a.rect(x-1,20,2,2,0xffd63b,3);a.dot(x-1,20,pale,3);
    }
  }
  return a.cut(3);
}

// Turn the shoulders and track each carried object in its own local space.
const wool=[[0x982034,0xe43125,0xff8550],[0x0b4d60,0x19b6a6,0x87ffde],[0x492877,0x9750e2,0xe2adff]];
function parka(v,swing=0,wave=0){
  const dye=wool[bag.scarf]||wool[0];
  const {c,s,across,forward,key}=v,a=new Relief(61);
  const w=round(key(12,12,12,12,11,12,12,12,12));
  function arm(sign){
    const x=round(across(sign*10,-1)),reach=1-sign*swing*7.5;
    const hand=round(across(sign*11,reach));
    const near=forward(sign*10,reach*.55)>-1,d=near?5:1;
    const stop=44-round(2.3*swing*swing)+round(-sign*swing*c*1.2);
    const elbow=round(lerp(x,hand,.52)+s*1.3);
    a.oval(x,34,4,4,near?yolk:umber,d);
    for(let y=34;y<=stop-2;y++){
      const f=(y-34)/(stop-36),j=round(f<.52?lerp(x,elbow,f/.52):lerp(elbow,hand,(f-.52)/.48));
      a.rect(j-4,y,9,1,near?shadeGold:0x74322a,d);
      a.rect(j-3,y,7,1,near?yolk:0xd7751d,d);
      a.rect(j-3,y,4,1,near?lemon:yolk,d);
      if(y<39)a.dot(j-3,y,pale,d);
    }
    a.oval(hand,stop,3,3,0x512436,d);
    a.oval(hand-1,stop,2,2,0x9e442e,d);
    a.rect(hand-3,stop-3,7,2,near?pale:yolk,d);
    a.rect(hand-3,stop-1,7,1,umber,d);
    if(abs(s)>.55){a.rect(x-1,35,3,3,0xf69317,d);a.rect(x-1,35,3,1,pale,d)}
  }
  function packBag(a){
    const x=round(across(0,-10.5)),d=c>0?1:5;
    const r=round(3+4.8*abs(c)),l=x-r;
    a.rect(l,35,r*2+1,14,0x542332,d);
    a.rect(l+1,34,r*2-1,15,0x592733,d);
    a.rect(l+1,36,r*2-1,11,0xa44227,d);
    a.rect(l+1,35,r*2-1,6,0xd7682f,d);
    a.rect(l+2,35,r*2-3,1,0xffb752,d);
    a.rect(l+1,41,r*2-1,1,0x842a21,d);
    const side=round(4*s);
    if(side!==0){
      const edge=side>0?l+1:l+2*r+side;
      a.rect(edge,37,abs(side),10,0x803030,d);
      a.rect(edge,40,abs(side),6,0xba5129,d);
      a.rect(edge,40,abs(side),1,0xe4813d,d);
    }
    for(const sign of [-1,1]){
      const j=round(across(sign*4.6,-13));
      if(j>=l+1&&j<l+2*r){
        a.rect(j-1,38,2,8,0x753025,d);
        a.rect(j-1,40,2,3,0xffca69,d);
        a.dot(j,41,0xcc5927,d);
      }
    }
  }
  const packArt=new Relief(61);
  packBag(packArt);
  a.layer(packArt,()=>true);
  const armDepth=sign=>forward(sign*10,(1-sign*swing*7.5)*.55);
  for(let sign of [-1,1])if(armDepth(sign)<=-1)arm(sign);
  a.poly([[-w+2,28],[w-2,28],[w,36],[w,49],[w-5,51],[-w+5,51],[-w,49],[-w,36]],umber,2);
  a.poly([[-w+4,32],[w-6,32],[w-3,39],[w-2,49],[0,50],[-w+2,49],[-w+1,42]],yolk,2);
  a.poly([[-w+4,33],[0,33],[w-6,47],[1,50],[-w+2,48]],lemon,3);
  a.tail([[-w+4,35],[-w+2,42],[-w+1,47]],pale,3);
  a.tail([[-w+1,47],[-3,48],[4,48],[w-1,47]],0xffefa0,3);
  if(c>0){
    const zip=round(across(0,9));
    a.rect(zip,34,1,13,0xe57619,3);
    for(const k of [37,41,45])a.rect(zip-1,k,2,1,0x9e4726,3);
    for(let i=0;i<=16;i++){
      let x=-7+i*.83,z=8.4*sqrt(max(0,1-(x/9)**2));
      if(forward(x,z)>=0)a.rect(across(x,z),33+i*.64,2,2,0x8a382b,3);
    }
  }
  if(c<0)a.layer(packArt,x=>x*Math.sign(s)>=w+round(c*24)||c<-.85);
  const satchel=(a)=>{
    const x=round(across(7.4,6.3)),r=round(2.1+2.2*abs(.68*c+.73*s));
    a.rect(x-r,40,r*2+1,9,0x64283a,5);
    a.rect(x-r+1,41,r*2-1,7,0xb7552a,5);
    a.rect(x-r,41,r*2+1,3,0xe98437,5);
    a.rect(x-r+1,41,r,1,0xffbc56,5);
    a.rect(x-1,43,2,2,0xffdc75,5);
  };
  const bagDepth=forward(7.4,6.3);
  const pouch=new Relief(61);
  satchel(pouch);
  const direction=Math.sign(across(7.4,6.3));
  if(bagDepth>-3)a.layer(pouch,x=>x*direction>=round(11-bagDepth*1.7)||bagDepth>=6.8);
  for(let sign of [-1,1])if(armDepth(sign)>-1)arm(sign);
  if(bagDepth>5)a.layer(pouch,x=>x*direction<=round(3*(bagDepth-5))||bagDepth>9);
  if(wave>0){
    const sign=s>0?1:-1,x=round(across(sign*10,2)),side=c>.1?sign:-sign;
    const u=round(x+side*9*wave-s*4),h=round(43-wave*19);
    for(let i=0;i<=12;i++){
      const j=round(lerp(x,u,i/12)),k=round(lerp(35,h,i/12)+3*sin(i*PI/12));
      a.oval(j,k,4,4,shadeGold,6);a.oval(j,k,3,3,yolk,6);a.oval(j-1,k-1,2,2,lemon,6);
    }
    a.oval(u,h,4,4,umber,7);a.oval(u,h-1,3,3,0xffb477,7);a.rect(u-3,h+2,7,2,pale,7);
  }
  const shift=round(-s);
  for(let i=-11;i<=11;i++){
    const j=round(29.4-2.6*(i/11)**2+.85*cos(i/6)+s*i*-.075);
    const x=i+shift;
    a.rect(x,j,1,6,dye[0],7);
    a.rect(x,j+1,1,4,dye[1],7);
    a.dot(x,j+1,i<2?dye[2]:dye[1],7);
  }
  const knot=round(across(6,-6));
  if(forward(6,-6)>-4){
    a.oval(knot,31,3,2,dye[1],7);
    a.rect(knot-1,30,3,1,dye[2],6);
  }
  return a.cut(2);
}
function boot(v){
  const a=new Relief(61),toe=round(-v.s*3);
  a.rect(-3,54,7,4,0x1c1f39,1);
  a.rect(-3,55,7,5,0x893124,2);
  a.rect(-3,55,7,2,0xf6891a,2);
  const start=min(-3,toe-3),width=7+abs(toe);
  a.rect(start,57,width,3,0xb44623,2);
  a.rect(start,60,width,1,0x211831,2);
  a.rect(toe-2,57,4,1,0xffad29,2);
  if(v.c<-.6)a.rect(-2,57,4,2,0x914224,2);
  return a.cut(2);
}
// Cut the scarf around its knot so the free end can trail behind the coat.
function scarf(frame,dye){
  const a=new Stack(-1,26,-16,3,18,44);
  for(let i=0;i<24;i++){
    const f=i/23,x=i,z=round(-i*.49+1.3*f*sin(f*4-frame*TAU/24));
    let y=round(29-2.3*sin(i*.29-frame*TAU/24)*f+i*.09);
    a.box(x,z-1,y,1,3,6,lit(dye[0]));
    a.box(x,z-1,y+1,1,3,4,lit(i===18||i===19?0xffaa51:dye[1]));
    a.box(x,z-1,y+4,1,3,1,lit(i===18||i===19?0xffd888:dye[2]));
    if(i===23)a.box(x+1,z,y-1,1,2,3,lit(dye[1]));
  }
  return a.finish(true);
}

function kitten(v,blink,step=-1){
  const a=new Relief(22),{key,s,c,across,forward,u,side:m}=v;
  const snow=0xffedc6,toffee=0xf29039,grey=0x50394a;
  const walking=step>=0;
  if(walking){
    // Right fore / left hind, followed by the opposite pair. Shorter,
    // quicker steps and a horizontal spine distinguish the trot from sitting.
    function paw(sign,end){
      const p=(step/16+(sign===end?0:.5)+(end===1?0:.085))%1;
      const reach=end*5.5+3.4*cos(TAU*p);
      const y=21-round(2.2*max(0,-sin(TAU*p)));
      const x=round(across(sign*3,reach)),hip=round(across(sign*3,end*5));
      const near=forward(sign*3,reach)>0;
      const fur=end<0?(near?toffee:0xa64c32):(near?snow:0xd1996f);
      a.poly([[hip-2,14],[hip+2,14],[x+2,y],[x-2,y]],fur,near?3:0);
      a.rect(x-2,y-1,4,2,near?snow:0xd79a65,near?3:0);
    }
    for(let e of [-1,1])for(let r of [-1,1])if(forward(3*r,e*5)<=0)paw(r,e);
    a.oval(0,14,round(5+6*abs(s)),4,0xc36537,1);
    a.oval(0,13,round(5+5*abs(s)),4,toffee,2);
    a.oval(round(-4*s),15,4,3,snow,2);
    for(let j of [-4,0,4])a.rect(round(-j*s),10,2,4,0xbc512a,2);
    for(let e of [-1,1])for(let r of [-1,1])if(forward(3*r,e*5)>0)paw(r,e);
  }else{
  const back=round(2.3*s),chest=round(-3*s);
  a.oval(back,16,6,5,0xd97c3d,0);
  a.oval(back,16,5,5,toffee,1);
  a.oval(chest,15,5,6,c>0?snow:0xffbc65,1);
  if(c<.65){
    const x=round(across(-1,-3));
    a.oval(x,15,4,5,toffee,2);
    for(let y of [14,17])a.rect(x-2,y,4,1,0xc65b31,2);
    a.rect(back-3,20,7,2,0xffcf88,2);
  }
  for(const sign of [-1,1]){
    const x=round(across(sign*2.6,3.7));
    if(c>-.18||forward(sign*2.6,3.7)>0){
      a.rect(x-1,15,3,6,sign*s>.1?0xffe3b6:snow,3);
      a.rect(x-2,20,4,2,snow,3);
    }
  }
  }
  const x=round((walking?-6.7:-1.1)*s);
  a.rect(x-4,12,9,2,0xe43b27,3);
  if(c>0)a.dot(x-round(4*s),14,0xffce27,3);
  const ear=sign=>{
    const i=round(x+across(5.5*sign,-.5)),w=round(2+abs(c));
    const tip=i+round(c*sign*1.3+s*.5);
    const color=sign<0?grey:toffee;
    a.poly([[i-w,7],[tip,0],[i+w,7]],color,3);
    if(c>0)a.poly([[i-w+1,6],[tip,2],[i+w-1,6]],0xffab84,3);
  };
  ear(-m);
  a.oval(x,8,7,4,snow,3);
  a.rect(x-6,4,13,5,snow,3);
  for(let sign of [-1,1]){
    const patch=round(x+sign*5*c+s*1.5);
    a.oval(patch,5,2+round(abs(s)),2,sign<0?grey:toffee,3);
    if(sign===1)a.rect(patch,6,2,2,toffee,3);
  }
  ear(m);
  const nose=round(key(0,-3,-5,-6,-7,-6,-5,-3,0))*m+x;
  if(u<4.75){
    const fx=round(key(0,-2,-4,-5,-6,-6,-5,-3,0))*m+x;
    a.oval(fx,9,round(key(5,5,4,3,2,1,1,1,1)),2,snow,4);
    a.dot(nose,9,0xb05a59,4);a.dot(nose,10,grey,4);
  }
  if(u<4.55){
    let near=round(key(3,0,-1,-3,-4,-6,-5,-3,0)),far=round(key(-3,-5,-6,-6,-6,-5,-5,-3,0));
    for(let e of (u<2.35?[near,far]:[near])){
      const i=x+e*m;
      a.rect(i-(m===1?1:0),7,2,blink?1:2,lineInk,4);
    }
  }
  if(walking&&c<-.4){
    a.oval(round(4*s),13,4,4,toffee,4);
    for(let j of [-2,1])a.rect(round(4*s)+j,11,1,3,0xc16330,4);
  }
  return a.cut(1);
}
function kittyTail(frame,up=false){
  const a=new Stack(-8,19,-22,0,-1,24);
  for(let i=0;i<=18;i++){
    const f=i/18,phase=frame*TAU/24;
    const x=round(up?sin(phase+f*2)*f*4:2+10*f+sin(5*f+phase)*f*1.86);
    const z=round(up?-6-8*sin(f*2):-2-f*7+cos(phase)*f*1.1);
    const h=round(up?8+12*f+sin(phase)*f:2+6*f**3+cos(phase)*f);
    a.ball(x,z,h,2,2,2,lit(i>13?0xfff0c4:i>10?0xad4829:i>6?0xf69538:0xc45a28));
  }
  return a.finish(true);
}
const scarves=wool.map(dye=>Array.from({length:24},(_,i)=>scarf(i,dye))),tails=Array.from({length:24},(_,i)=>kittyTail(i));
const raisedTails=Array.from({length:24},(_,i)=>kittyTail(i,true));
const turnCache=new Map();
function characterFrame(azimuth){
  const index=(round(azimuth/TAU*turnCount)%turnCount+turnCount)%turnCount;
  if(turnCache.has(index))return turnCache.get(index);
  const v=turnView(index),pose={v,head:[],coats:new Map(),cats:new Map()};
  if(turnCache.size>=24)turnCache.delete(turnCache.keys().next().value);
  turnCache.set(index,pose);
  return pose;
}
const legCache=new Map();
function legModel(reach,lift,bob){
  const z=round(reach),h=round(lift),y=round(bob);
  const id=(z+16)*512+h*32+y+10;
  if(legCache.has(id))return legCache.get(id);
  const leg=new Stack(-4,4,-15,15,0,20);
  const knee=z*.56+h*.9+.5;
  for(let i=0;i<=12;i++){
    const f=i/12;
    const d=f<.5?lerp(z,knee,2*f):lerp(knee,0,2*f-1);
    const j=lerp(h+5,15+y,f);
    leg.ball(0,d,j,3.1,2.9,2.3,lit(0x201932));
    leg.ball(0,d+.55,j,2.75,2.55,1.9,lit(f<.5?0x4c4b73:0x434364));
  }
  legCache.set(id,leg.finish(true));
  return legCache.get(id);
}
function stride(p,mix,sign){
  // Constant ground velocity through the planted half of each step.
  // For the return, the knee bends and the toe swings clear of the deck.
  const f=(p+(sign>0?0:.5))%1;
  const swing=max(0,2*f-1);
  const reach=f<.5?8.5-34*f:-8.5*cos(PI*swing);
  return {advance:lerp(sign*2.1,reach,mix),lift:4.5*sin(PI*swing)*mix};
}
function contact(x,z,h,r,weight){
  const [X,Y,D]=project(x,z,h);
  const w=r*scale,n=w*st*.56;
  for(let j=ceil(Y-n);j<=Y+n;j++)for(let i=ceil(X-w);i<=X+w;i++){
    const k=j*W+i;
    if(i<0||i>=W||j<0||j>=H||abs(depth[k]-D)>r)continue;
    let a=1-((i-X)/w)**2-((j-Y)/n)**2;
    if(a>0)pixels[k]=pack(mix(unpack(pixels[k]),0x090d25,weight*sqrt(a)));
  }
}
function drawPair(t,traveler,feline,reflectSea=true){
  const facing=traveler.facing??heading,look=traveler.look??facing,catFacing=feline.facing??heading;
  const walk=traveler.motion||0,phase=traveler.phase||0;
  const swing=cos(TAU*phase)*walk,pose=characterFrame(yaw-facing);
  const headView=characterFrame(yaw-look),coatView=characterFrame(yaw-facing+.075*swing);
  const animal=characterFrame(yaw-catFacing);
  const a=-yaw+.055*sin(yaw-facing),b=-yaw+.04*sin(yaw-catFacing);
  const idle=.45+.46*sin(TAU*t/4);
  const bob=1.65-(traveler.crouch||0)*8+lerp(idle,1.05-1.05*cos(2*TAU*phase),walk);
  const blink=(t+.64)%4<.13?1:0,p=traveler.x,q=traveler.z;
  const cap=headView.head[blink]??=hood(headView.v,blink);
  const pump=round(swing*7),raise=round(4*(traveler.wave||0)),poseKey=pump+raise*16+bag.scarf*100;
  if(!coatView.coats.has(poseKey))coatView.coats.set(poseKey,parka(coatView.v,pump/7,raise/4));
  const shoe=pose.shoe??=boot(pose.v),coat=coatView.coats.get(poseKey);
  const trot=feline.motion||0,step=trot>.15?floor(feline.phase*16)%16:-1;
  const eyes=(!!sleeping||!!cat.nap)&&step<0||(t+1.43)%4<.18,id=step*2+Number(eyes);
  if(!animal.cats.has(id))animal.cats.set(id,kitten(animal.v,eyes,step));
  const stand=max(1,.82/ct);
  const base=28+(traveler.rise||0),catBase=28+(feline.rise||0);
  const s=sin(facing),c=cos(facing);
  const person=(model,x,z,h,angle,inverted,stretch,bias=0)=>{
    const size=reflectSea?.585:1;
    stamp(model,p+(x-p)*size,q+(z-q)*size,base+(traveler.jump||0)+(h-base)*size,angle,inverted,stretch,bias,size);
  };
  const sway=.92*walk*sin(phase*TAU);
  const cx=p+c*sway+s*walk,cz=q-s*sway+c*walk;
  const settle=sin(yaw-look)**2*1.35;
  // Tuck the far knot under the hood in profile. Otherwise its projected
  // free end can look as if it grows out of the crown.
  const scarfDrop=min(7,14*st)*max(0,-sin(yaw-facing))**2;
  for(let pass=0;pass<=(reflectSea&&!room?1:0);pass++){
    const reflect=pass===1;
    for(const sign of [-1,1]){
      const {advance,lift}=stride(phase,walk,sign);
      const x=p+sign*4.9*c,z=q-sign*4.9*s;
      person(legModel(advance,lift,bob),x,z,base,-facing,reflect,stand,-6);
      person(shoe,x+s*advance,z+c*advance,base+lift,a,reflect,stand,-1.3);
    }
    person(scarves[bag.scarf][floor(t*18)%24],cx+6*c-4*s,cz-6*s-4*c,base+bob-scarfDrop,-facing-.37-.31*walk,reflect,stand);
    person(coat,cx,cz,base+bob,a,reflect,stand,.45);
    person(cap,cx,cz,base+bob-settle,a,reflect,stand);
    const rise=catBase+(step<0?0:.55*trot*(1-cos(4*PI*feline.phase)));
    stamp((step<0?tails:raisedTails)[floor(t*12)%24],feline.x,feline.z,rise,-catFacing,reflect,stand,0,reflectSea?.625:1);
    stamp(animal.cats.get(id),feline.x,feline.z,rise,b,reflect,stand,0,reflectSea?.625:1);
  }
}
let peopleColor,peopleDepth;
function keepers(t){
  contact(hero.x,hero.z,26.5+hero.rise,11,.72-.019*hero.jump);contact(cat.x,cat.z,26.5+cat.rise,7,.78);
  if(!hasWalked){drawPair(t,hero,cat);return}
  // Retain real foreground occlusion at the feet. When a wall or crown
  // hides a walker, show its cool, translucent silhouette through the wall.
  if(peopleDepth?.length!==N){peopleColor=new Uint32Array(N);peopleDepth=new Float32Array(N)}
  const surface=pixels,sceneZ=depth;
  pixels=peopleColor;depth=peopleDepth;depth.fill(-1e5);
  drawPair(t,hero,cat);
  depth=sceneZ;pixels=surface;
  for(let i=0;i<N;i++){
    const d=peopleDepth[i];
    if(d< -1e4)continue;
    const gap=depth[i]-d;
    if(gap<=0){depth[i]=d;pixels[i]=peopleColor[i];continue}
    const h=depth[i]*st-((i/W|0)-oy)*ct/scale;
    if(h<40)continue;
    const edge=peopleDepth[i-1]<-1e4||peopleDepth[i+1]<-1e4||peopleDepth[i-W]<-1e4||peopleDepth[i+W]<-1e4;
    // Cut through the low awning locally. Fade into the blue silhouette
    // gradually, only when the walker is well behind a high obstruction.
    const fade=clamp((gap-14)/34);
    const ghost=mix(unpack(peopleColor[i]),edge?0x94e7ff:0x407ca5,fade*(edge?1:.24));
    pixels[i]=pack(mix(unpack(pixels[i]),ghost,(1-fade*(edge?.04:.24))*clamp((h-40)/10)));
  }
}
