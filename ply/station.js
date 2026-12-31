import {createVolume} from 'ply2d';
import {color} from './models.js';

// Author a single Ply2D volume, then merge it into the static island once.
// The same geometry is used by the sun, local lamps, reflected world and
// both projection workers. Material 1 marks glass relit by the day pass.
function architecture(world){
  const X=-17,Y=-135,H=25;
  const b=createVolume(147,165,170);
  const put=(x,y,z,c)=>b.set(x-X,y-Y,z-H,color(c),c>>>25&1,!!(c&0x1000000));
  const box=(x,y,z,w,d,h,c)=>b.fillBox(x-X,y-Y,z-H,x-X+w-1,y-Y+d-1,z-H+h-1,color(c),c>>>25&1,!!(c&0x1000000));
  return {
    put,box,line:Stack.prototype.line,ball:Stack.prototype.ball,
    lamp:(...args)=>world.lamp(...args),
    bake(){
      const v=b.build({name:'月汐 · 海鸟候船屋',normals:false});
      const {voxId,vPal,vMeta,palRgb,w,strideZ}=v;
      for(let z=0;z<v.h;z++)for(let y=0;y<v.l;y++){
        const base=z*strideZ+y*w;
        for(let x=0;x<w;x++){
          const id=voxId[base+x];if(!id)continue;
          const p=vPal[id]*3;
          world.put(X+x,Y+y,H+z,(palRgb[p]<<16)|(palRgb[p+1]<<8)|palRgb[p+2]|
            ((vMeta[id]&4)<<22)|((vMeta[id]&1)<<25));
        }
      }
    }
  };
}
const wine=0x672836,oak=0x9c4938,dark=0x291d35,jet=0x19314a,teal=0x24677a,
  patina=0x50b5ae,gilt=0xec9846,butter=0xffd487,white=0xffe7ab,rust=0xc94e31;
const glow=c=>lit(c)|0x2000000;
function walls(o){
  o.box(-3,-112,27,119,107,6,dark);
  o.box(-2,-111,33,117,106,3,oak);
  // Hollow footprint and one continuous top plate. Handed panels let
  // each of the four facades use the same arched-window joinery.
  o.box(0,-110,98,113,103,4,wine);
  for(const [dx,dy,dir,side,len] of [[0,-8,1,0,113],[0,-110,-1,0,113],[112,-110,1,1,103],[0,-110,-1,1,103]]){
    function panel(i,j,k,w,d,h,c){
      const b=dir===1?j:1-j-d;
      if(side)o.box(dx+b,dy+i,k,d,w,h,c);
      else o.box(dx+i,dy+b,k,w,d,h,c);
    }
    panel(0,-3,34,len,5,66,jet);
    for(let h=35;h<100;h+=4)panel(0,2,h,len,1,3,h<43?teal:h%12===3?0xe7a866:0xf6c37c);
    const posts=side?[1,34,68,100]:[1,36,76,111];
    for(const i of posts){
      panel(i-2,1,33,5,6,67,wine);panel(i-1,7,35,3,1,63,oak);
      for(const h of [38,85,94]){
        panel(i-3,1,h,7,7,3,dark);panel(i-3,8,h+1,7,1,1,gilt);
      }
    }
    for(const h of [36,83,96]){
      panel(-3,0,h,len+6,7,5,wine);panel(-3,7,h+3,len+6,1,1,gilt);
    }
    function arch(i,door){
      const r=door?15:12,base=door?33:45;
      for(let x=-r-2;x<=r+2;x++){
        const t=abs(x),top=round(69+sqrt(max(0,(r+2)**2-x*x)));
        panel(i+x,3,base-2,1,5,top-base+3,dark);
        panel(i+x,8,base,1,1,top-base,t>=r?oak:butter);
        if(t>=r)continue;
        for(let h=base;h<top-2;h++){
          const ray=.12+.33*sin((h-base)*.077)+.44*cos(x/r*1.52)+.09*(x<0)+.07*(t%7===1);
          let c=glow(mix(0xe64324,0xfff3b6,ray));
          if(door&&h<47)c=h===46||t===12||t===2?gilt:t>=3&&t<=11&&h>35&&h<44?teal:jet;
          if(x===0||h===68||(!door&&(h===55||h===56))||h<68&&t===7||h>68&&abs(t-h+68)<1)c=wine;
          panel(i+x,9,h,1,1,1,c);
        }
        if(!door&&t%5===2){
          const jars=round(2+hash(i+x,dy,0)*6);
          panel(i+x,10,46,3,1,jars,0x95402e);
          panel(i+x+1,10,46+jars,1,1,2,0x703039);
        }
      }
      if(door){
        for(const s of [-1,1])panel(i+s*3,10,48,1,2,6,gilt);
      }else{
        panel(i-r-2,3,41,r*2+5,10,3,jet);
        panel(i-r-2,10,43,r*2+5,3,1,gilt);
      }
      const u=side?dx+dir*11:i,v=side?dy+i:dy+dir*11;
      o.lamp(u,v,62,36,.93,24,0xff8128);o.lamp(u,v,37,37,.84);
    }
    if(side)for(const i of [17,51,85])arch(i,false);
    else{arch(18,false);arch(56,true);arch(94,false)}
  }
  for(let i=0;i<3;i++){
    o.box(34+2*i,-4,27+i*2,45-4*i,24-5*i,2,i===1?oak:0x8b5451);
    o.box(34+2*i,19-i*5,28+i*2,45-4*i,1,1,0xe6a266);
    o.box(36+i*2,-131+i*5,27+2*i,41-4*i,20-i*5,2,0x985551);
  }
}
function veranda(o){
  // Scalloped, striped canvas over each lit ticket window.
  for(const x0 of [-5,77]){
    for(let i=0;i<41;i++){
      const x=i+x0,red=floor(i/6)%2===0;
      for(let j=0;j<23;j++){
        const h=round(95-12*(j/22)**1.65);
        const c=red?0xd84730:0xffdaa0;
        o.box(x,j-4,h-2,1,1,3,i%6===0?shade(c,.76):c);
        if(j===22){
          const drop=i%6===0?3:i%6===1||i%6===5?4:5;
          o.box(x,19,h-drop,1,2,drop+1,red?rust:white);
          o.put(x,20,h-drop,gilt);
        }
      }
    }
  }
  for(let x of [1,111]){
    o.box(x-2,11,27,5,6,53,wine);o.box(x-1,17,35,3,1,42,oak);
    o.box(x-4,10,27,9,9,7,jet);o.box(x-3,11,33,7,8,2,gilt);
    o.line(x,13,66,x<56?16:96,13,81,oak,1.6);
    o.line(x,14,80,x,22,76,dark,1.4);
    o.line(x,22,76,x,22,69,jet);lantern(o,x,22,64,5);
  }
  for(const side of [-1,1])for(let i=0;i<=23;i++){
    const x=56+side*i,h=102-round(i*.59);
    o.box(x,-6,h-5,1,30,6,jet);o.box(x,-6,h,1,31,1,teal);
    o.box(x,22,h-3,1,3,3,gilt);o.put(x,25,h,butter);
    o.box(x,18,81,1,4,h-81,wine);
  }
  o.box(34,20,72,45,5,19,dark);
  o.box(35,25,73,43,1,17,gilt);
  o.box(36,26,74,41,1,15,lit(0x123046));
  lettering(o,43,27,76);
  for(const x of [39,73]){o.box(x-1,27,81,3,1,1,gilt);o.box(x,27,80,1,1,3,butter)}
  o.lamp(56,25,67,34,.71,16,0xff8a30);
  for(let j=0;j<18;j++){
    o.box(32,-113-j,91-floor(j*.55),49,1,4,jet);
    for(let x=32;x<81;x++)o.put(x,-113-j,95-floor(j*.55),x%6===0?patina:teal);
  }
  for(const x of [35,77]){o.line(x,-128,84,x,-116,68,oak,2);lantern(o,x,-128,70,4)}
}
function roof(o){
  const tiles=[0x307580,0x276879,0x2c6478,0x397780,0x315c73,0x285c70,0x387e83];
  // Curved seaward eaves with overlapping tiles and raised copper seams.
  const top=i=>round(160-i*1.06+.0108*max(0,i-35)**2);
  for(const s of [-1,1])for(let i=0;i<=69;i++){
    const x=56+s*i,h=top(i),r=floor(i/6);
    if(i<=56){
      for(let y of [-111,-9]){
        o.box(x,y,99,1,4,h-98,jet);
        o.box(x,y===-9?-5:-112,101,1,1,max(1,h-100),i%5?0x2f6871:0x285461);
      }
    }
    for(let y=-121;y<=6;y++){
      const seam=(y+125+(r%2)*4)%8;
      const k=floor(hash(r,floor((y+125+(r%2)*4)/8),9)*tiles.length);
      const high=(i%6===5?2:0)+(seam===0?1:0);
      const c=shade(tiles[k],(seam===0?1.19:seam===1?.87:1)*(i%6===5?1.12:i%6===0?.68:1));
      o.box(x,y,h-5,1,1,5+high,jet);o.put(x,y,h+high,c);
    }
    for(let y of [7,-122]){
      o.box(x,y-2,h-8,1,5,12,dark);
      const j=y===7?10:-125;
      for(let t=-7;t<=3;t++)o.put(x,j,h+t,t===-7?gilt:t===-3?butter:t<0?oak:t===2?patina:jet);
    }
    if(i===69)o.box(x,-122,h-6,1,129,2,gilt);
  }
  for(let y=-126;y<=10;y++){
    o.box(53,y,158,7,1,5,jet);o.box(54,y,163,5,1,1,patina);
    if((y+126)%12===0)o.box(52,y,159,9,2,5,0xaf653b);
  }
  // Compass dial. Retain the pivot of the game's minute and hour hands.
  for(const y of [-4,-114]){
    const front=y===-4,dir=front?1:-1;
    for(const s of [-1,1]){
      o.line(56+49*s,y,103,56+s*6,y,139,oak,2.5);
      o.line(56+46*s,y+dir*2,102,56+s*7,y+dir*2,134,gilt,1);
      for(let k=0;k<3;k++)o.box(56+s*(26+6*k),y+dir,104,2,2,12-4*k,oak);
    }
    o.box(54,y,102,5,2,47,oak);
    for(let x=-20;x<=20;x++)for(let h=-20;h<=20;h++){
      const d=hypot(x,h);
      if(d>18.3)continue;
      const color=d>17?dark:d>16?gilt:d>15?butter:d>13?jet:front?lit(0xffedab):glow(0xffbe53);
      o.box(56+x,front?y:y-4,124+h,1,5,1,color);
    }
    for(let k=0;k<12;k++){
      const a=k*PI/6;
      o.line(56+11*sin(a),y+dir*5,124+11*cos(a),56+13*sin(a),y+dir*5,124+13*cos(a),wine);
    }
    if(!front)for(let x of [-7,0,7])o.box(56+x,y-5,112,1,1,25,wine);
    o.lamp(56,y+dir*7,124,36,.92,33,0xff9635);
  }
  // Two cross-gables per roof face with glass lantern windows.
  for(const s of [-1,1])for(const y0 of [-44,-91]){
    if(s===1&&y0===-91)continue;
    for(let j=-16;j<=16;j++){
      const h=140-round(abs(j)*.9),x=s>0?73:7;
      o.box(x,y0+j,111,33,1,h-110,oak);
      if(abs(j)===16){
        for(let n=0;n<33;n++){
          const bx=x+n;
          o.box(bx,y0+j,110,1,1,h-109,n%6===0?wine:0x8e4435);
          if(n%6===1)o.box(bx,y0+j,110,1,1,h-109,0xc27546);
        }
        o.box(x-2,y0+j,124,37,1,2,jet);
      }
      o.box(x-3,y0+j,h,39,1,4,jet);o.box(x-3,y0+j,h+4,39,1,1,j%5?0x86434a:0xcc724b);
      o.box(56+s*53,y0+j,h,1,1,4,gilt);
      if(abs(j)>11)continue;
      const height=11+round(sqrt(121-j*j));
      for(let k=0;k<height;k++)o.box(s>0?105:4,y0+j,115+k,4,1,1,
        abs(j)===11||k===height-1?dark:j%6===0||k===10?wine:glow(0xffc360));
    }
    o.box(s>0?103:1,y0-13,113,9,27,2,jet);
    o.box(s>0?103:1,y0-13,114,9,27,1,gilt);
    for(const sign of [-1,1]){
      o.box(s>0?105:3,y0+sign*12-1,114,5,3,14,jet);
      o.box(s>0?109:2,y0+sign*12,116,1,1,12,butter);
    }
    o.lamp(56+s*55,y0,125,31,.75,20,0xff9d47);
  }
  for(let j=0;j<10;j++){
    o.box(81,-87,127+j*4,15,15,4,0x543145);
    for(let k=0;k<3;k++){
      o.box(81+k*5,-88,128+j*4,4,17,3,k===1?0xb75b41:0x924239);
      o.box(95,-87+k*5,128+j*4,2,4,3,0x9c4e45);
    }
  }
  o.box(78,-90,164,21,21,3,jet);o.box(79,-89,167,19,19,2,gilt);o.box(81,-87,169,15,15,1,dark);
  // Gilded moon finial and a swallow-tail harbour pennant.
  o.box(55,-18,159,3,3,25,jet);o.ball(56,-17,178,3,3,3,gilt);
  for(let x=-7;x<=7;x++)for(let h=-7;h<=7;h++)
    if(hypot(x,h)<=7&&hypot(x-3,h-2)>6)o.box(56+x,-18,186+h,1,3,1,lit(0xffcd5e));
  for(let i=0;i<27;i++)for(let h=-5;h<=5;h++){
    if(i+7-abs(h)*1.5>26)continue;
    o.box(54-i,round(-17+2*sin(i*.25)),170+h+round(2*sin(i*.25)),1,2,1,i===4||h===5?butter:rust);
  }
}
export function station(world){
  const o=architecture(world);
  walls(o);veranda(o);roof(o);
  o.bake();
}
