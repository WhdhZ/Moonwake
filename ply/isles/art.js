import {model} from './entry.js';
const jet=0x192e46,indigo=0x28223b,tile=0x216179,mint=0x56b5aa,sea=0x268585,
  ivory=0xffe6ae,orange=0xdd6133,redwood=0x823737,gilt=0xe59a48,sun=0xffcd65;
const windowLight=c=>lit(c)|0x2000000;
function crescent(o,x,z,h,r){
  for(let i=-r;i<=r;i++)for(let k=-r;k<=r;k++)
    if(hypot(i,k)<=r&&hypot(i-r*.44,k-r*.25)>r*.84)o.box(x+i,z-1,h+k,1,3,1,lit(sun));
}
function star(o,x,z,h,c,r=2){
  o.box(x-r,z,h,r*2+1,1,1,c);o.box(x,z,h-r,1,1,r*2+1,c);o.put(x,z,h,ivory);
}
function tower(o,x,z){
  // Tapered enamel bands, gold meridians and eight corbels under the gallery.
  const radius=y=>round(32-(y-27)*.084);
  for(const y of [35,61,81,112,132,156]){
    for(let j=-1;j<=1;j++)roundwork(o,x,z,y+j,radius(y)+1,j===0?gilt:jet,radius(y)-1);
  }
  for(let s=0;s<8;s++){
    const a=s*PI/4,dx=sin(a),dz=cos(a);
    const post=(r,y,h,c,w=1)=>o.box(x+dx*r-w,z+dz*r-w,y,2*w+1,2*w+1,h,c);
    for(let k=0;k<12;k++)post(21+k*.75,149+k,2,k%4?tile:gilt);
    post(32,166,14,jet);post(32,177,2,gilt);post(32,180,2,sun,0);
    post(19,167,29,jet);post(20,190,3,gilt);post(20,169,3,gilt);
    for(const y of [71,122]){
      const r=radius(y);
      for(let i=-5;i<=5;i++)for(let j=-6;j<=6;j++){
        const t=abs(i)+abs(j)*.8;
        if(t>5)continue;
        o.put(x+(r+.7)*dx+i*dz,z+(r+.7)*dz-i*dx,y+j,t>=4?gilt:t<=1?ivory:redwood);
      }
    }
    if(s%2===0)for(let y of [89,139]){
      const r=radius(y)+2;
      for(let i=-7;i<=7;i++){
        const X=x+dx*r+i*dz,Z=z+dz*r-i*dx;
        o.box(X,Z,y-2,1,1,2,gilt);
        const h=round(sqrt(max(0,49-i*i)));
        o.box(X,Z,y+8+h,1,1,2,tile);
        if(abs(i)===7)o.box(X,Z,y,1,1,10,gilt);
      }
    }
  }
  for(let h=168;h<195;h++)roundwork(o,x,z,h,19,(i,j)=>
    windowLight(abs(i)<5||abs(j)<5?0xffeca4:abs(i+j)%5===0?0xffce6d:0xe88b46),16);
  for(let y of [165,172,178,195,197])roundwork(o,x,z,y,y>180?23:33,y===172?sea:gilt,y>180?19:30);
  for(let k=0;k<21;k++){
    const r=29-round(24*pow(k/20,.74));
    roundwork(o,x,z,198+k,r,(i,j)=>k===1||k===19?gilt:k===0?jet:
       shade([tile,sea,tile,jet][k%4],.96+.14*cos(Math.atan2(i,j)*16)));
    for(let s=0;s<12;s++){
      const a=s*PI/6;
      o.ball(x+r*cos(a),z+r*sin(a),198+k,1.2,1.2,1.3,k%5?mint:gilt);
    }
  }
  o.ball(x,z,219,5,5,3,gilt);crescent(o,x,z,228,8);
  for(let i=-17;i<=17;i++){
    const y=59+round(sqrt(max(0,17*17-i*i)));
    o.box(x+i,z+32,y,1,6,3,jet);o.box(x+i,z+38,y+1,1,1,2,gilt);
    if(abs(i)>13)o.box(x+i,z+33,28,1,4,y-28,abs(i)===16?gilt:tile);
  }
  for(let k=0;k<3;k++)o.box(x-16+k,z+35,27+k,33-2*k,10-3*k,1,k===2?gilt:0x875953);
  star(o,x,z+39,76,lit(sun),3);
}
function kiosk(o,x,z,k){
  const cloth=[0xbc3d36,0x117776,0x65448d][k],edge=[0xfe9853,0x79e6ce,0xf4a5bc][k];
  for(let i=-40;i<=40;i++){
    // Curled canvas, stitched ribs and a two-tone scalloped fringe.
    const d=abs(i),curl=round(5*(d/40)**6),stripe=floor((i+45)/10)%2;
    const c=stripe?ivory:cloth;
    for(let j=-24;j<=25;j++){
      const y=79-round(abs(j)*.4)+curl;
      o.box(x+i,z+j,y-2,1,1,3,(i+45)%10===0?shade(c,.78):abs(j)===23?edge:c);
    }
    for(const side of [-1,1]){
      const f=z+side*26,b=61+round(2*cos((i+5)*PI/5))+curl;
      o.box(x+i,f-1,b,1,3,70+curl-b,c);
      o.put(x+i,f+side*2,b,gilt);o.put(x+i,f+side*2,b+2,stripe?gilt:edge);
      if(i%10===0)o.box(x+i,f,b-3,1,1,3,gilt);
    }
    o.box(x+i,z-1,79+curl,1,3,2,jet);o.put(x+i,z,81+curl,gilt);
  }
  for(let side of [-1,1]){
    const u=x+40*side;
    o.ball(u,z,86,2,2,3,gilt);o.line(u,z,86,u,z,97,jet);
    for(let j=0;j<11;j++)o.box(u,z+j,88+round(j*.22),1,1,8-(j%4),j%7?cloth:sun);
    for(let j=-16;j<17;j+=6)o.box(x+side*34,z+j,31,1,5,10,j%4===0?redwood:cloth);
    for(let j=-28;j<=28;j+=14)star(o,x+j,z+(side===1?22:-16),37,side>0?sun:gilt);
  }
  for(let j=-30;j<=30;j+=10){
    o.box(x+j-2,z-17,36,6,2,26,j%20?tile:cloth);
    o.box(x+j-2,z-18,40,6,1,2,gilt);
    star(o,x+j,z-18,54,ivory);
  }
  for(let side of [-1,1]){
    const X=x+side*29;
    o.box(X-2,z+5,46,5,8,2,jet);
    for(let i=0;i<3;i++){
      const Z=z+7+i*3;
      if(k===0)for(let t=0;t<3;t++)o.ball(X,Z,49+t*3,2,2,2,[0x83b16c,ivory,0xff8c92][t]);
      if(k===1){o.ball(X,Z,51,2,1.5,4,mint);o.box(X-2,Z,55,5,1,1,ivory);o.put(X,Z+1,49,jet)}
      if(k===2){o.box(X-2,Z,47,5,2,8+i,side<0?edge:mint);o.box(X-2,Z,51,5,2,1,sun)}
    }
  }
}
function vessel(o,ferry){
  const x=ferry?-25:23,w=ferry?24:22,d=ferry?20:18,y=ferry?39:41;
  for(let i=-w;i<=w;i++)for(let j=-d;j<=d;j++){
    const h=y+round(7*(1-(abs(j)/d)**1.8));
    o.box(x+i,j,h,1,1,2,abs(j)===d?jet:i%6===0?(ferry?mint:orange):
      (ferry?[tile,sea,tile]:[0xad3731,0xcc4731,0xc63f2b])[abs(j)%3]);
  }
  for(const s of [-1,1]){
    o.box(x-w,s*d,y+2,2*w+1,1,1,gilt);
    for(let i=-w;i<=w;i+=6)o.box(x+i,s*d,y-1,1,1,3,sun);
    const z=s*(ferry?17:16);
    for(let i=x-w+5;i<x+w-3;i+=ferry?9:11){
      o.box(i,z,24,2,1,15,jet);o.box(i,z,35,2,1,2,gilt);
    }
    o.box(x-w+4,z,32,2*w-8,1,1,redwood);
    for(let k=-48;k<=48;k++){
      const e=(abs(k)/64)**5;
      const W=ferry?round(22-16*e):round((2+21*clamp((k+65)/122*3.1)**.7)*(1-.21*((k+65)/122)**2));
      const b=9+round(1.4*sin(k*.26));
      o.put(k,s*W,b,ferry?mint:ivory);
      if(k%14===0)star(o,k,s*(W+1),12,gilt,1);
    }
  }
  if(ferry){
    o.box(-33,-4,48,11,8,9,jet);o.box(-34,-5,54,13,10,2,orange);
    o.box(-33,-4,58,11,8,1,indigo);
    for(const side of [-1,1]){
      o.box(side*57,-4,24,3,9,4,redwood);
      lantern(o,side*57,0,32,3);
    }
    crescent(o,-14,1,54,5);
  }else{
    for(let i=0;i<4;i++)o.ball(-47+i*4,-3,20,1.5,4,1.3,i%2?mint:ivory);
    for(let k=0;k<3;k++){
      o.line(44,10+k*3,19,56,10+k*3,46,gilt);
      o.ball(56,10+k*3,46,1.4,1.4,1.5,orange);
    }
    o.box(21,-4,49,14,9,2,jet);o.box(20,-5,51,16,11,1,gilt);
  }
}
export function prop(id){
  const bounds=id==='moon-shell'?[-10,10,-5,5,0,16]:[-17,26,-9,9,-12,21];
  const o=new Stack(...bounds);
  model(o,id,bounds,b=>{
    if(id==='moon-shell'){
      for(let i=-8;i<=8;i++){
        const h=14-round(i*i*.1);
        for(let k=1;k<=h;k++)if(abs(i)<=k+.5){
          const z=round(3*sin(k*.21)*(1-i*i/81));
          b.box(i,-z,k,1,z*2+1,1,lit(k===h?ivory:i%3?0x63cbd3:0xb4fcdf));
        }
      }
      b.ball(0,3,5,3,2,3,lit(0xffedc7));
    }else for(let i=-15;i<26;i++){
      const r=i>19?7:i>3?5:3;
      for(let j=-r;j<=r;j++)for(let k=-r;k<=r;k++)if(hypot(j,k)<=r)
        b.put(i,j,i*.49+k,i===25&&hypot(j,k)<6?lit(j+k<0?mint:0xbeffeb):i%7===0||i< -12?jet:k>1?sun:gilt);
    }
  });return o.finish();
}
export function finish(o,id,x,z,h,r,d,n){
  const box=(...a)=>o.box(...a);
  switch(id){
    case 'pier-ladder':
      for(let X of [95,108])for(let Y of [8,25,31])box(X,107,Y,2,3,2,mint);break;
    case 'festoon':
      for(let j=1;j<=r;j++){
        const t=j/(r+1),u=lerp(x[0],z[0],t),v=lerp(x[1],z[1],t),y=lerp(x[2],z[2],t)-h*4*t*(1-t);
        o.ball(u,v,y-2,1.4,1.4,1,j%2?gilt:sea);
      }break;
    case 'mooring':
      for(const p of [x,z])o.ball(...p,1.4,1.4,1.4,gilt);break;
    case 'ivy':
      for(let j=0;j<r;j+=5)o.ball(x,z+2,h-j,1.3,1.3,1.3,j%2?mint:0x9bb964);break;
    case 'bridge':
      for(const sign of [-1,1]){
        const X=x+round(h/2)+sign*27;
        for(let j=-3;j<=3;j++)box(X+j,z+23+abs(j),26,1,9-2*abs(j),1,abs(j)===3?gilt:tile);
      }break;
    case 'cross-deck':case 'promenade':case 'jetty':case 'angling-pier':
      for(const i of [2,n?d-3:r-3])for(let j=0;j<(n?r:d);j++){
        const c=j%6===0?gilt:j%6===1?jet:0x995945;
        o.put(x+(n?j:i),z+(n?i:j),26,c);
      }break;
    case 'sea-window':case 'hall-window':
      for(let i=-19;i<=19;i++){
        let y=round(91+16*sqrt(1-(i/22)**2));
        o.put(x+(r?6:i),z+(r?i:6),y,i%5?gilt:sun);
      }break;
    case 'hall-rug':case 'welcome-mat':case 'rose-rug':
      for(let i=0;i<8;i++){
        const a=i*PI/4;
        for(let j=-2;j<=2;j++)box(x+round((r-7)*sin(a))+j,z+round((d-7)*cos(a))-2+abs(j),h,1,5-2*abs(j),1,j===0?sun:gilt);
      }break;
    case 'lighthouse':return tower(o,x,z);
    case 'tea-kiosk':case 'tide-kiosk':case 'silk-kiosk':return kiosk(o,x,z,h);
    case 'trawler':case 'ferry':return vessel(o,id==='ferry');
    case 'sea-pine':
      for(let j=0;j<4;j++){
        const X=175+j*9,Z=-32-j*6,Y=91+4*j;
        o.line(X,Z,Y+6,X,Z,Y-14,jet);o.ball(X,Z,Y-15,3,3,3,j%2?gilt:sea);
        box(X-1,Z,Y-23,3,1,6,j%2?orange:ivory);
      }
      for(let j=0;j<3;j++)roundwork(o,177,-64,52+j,12,j===1?sun:gilt,11);
      break;
    case 'maple':case 'blossom':
      for(let k=0;k<7;k++){
        const a=k*2.4,X=x+round(27*r*cos(a)),Z=z+round(22*r*sin(a)),Y=89-round(k*k*.45);
        o.line(X,Z,Y+8,X,Z,Y-12,redwood);
        box(X-1,Z,Y-19,3,1,8,k%2?ivory:orange);
        box(X-1,Z,Y-15,3,1,1,gilt);o.ball(X,Z,Y-10,2,2,2,sun);
      }
      break;
    case 'iris':case 'calendula':
      for(const s of [-1,1]){
        const X=x+s*floor(.62*r),Z=z+s*2;
        o.line(X,Z,h,X+s,Z,h+15,tile);
        for(let k=0;k<4;k++)o.ball(X+s+2*cos(k*PI/2),Z+sin(k*PI/2),h+15+2*sin(k*PI/2),1.4,1.4,1.5,id==='iris'?0xcaa4ff:ivory);
        o.put(X+s,Z+1,h+15,sun);
      }break;
    case 'indigo-pot':case 'sun-pot':
      for(let k=1;k<=r+1;k++){
        const a=round(r-1.7+k*1.8/r)+(k===r+1?1:0);
        roundwork(o,x,z,h+k,a,k===r||k===2?gilt:k===r+1?ivory:id==='indigo-pot'?tile:orange,a-1);
      }break;
    case 'silk-lamp':
      for(const s of [-1,1])roundwork(o,x,z,h+s*ceil(r*1.45),r-1,gilt);
      box(x,z,h-ceil(r*1.45)-6,1,1,5,orange);o.put(x,z,h-ceil(r*1.45)-4,sun);break;
    case 'streetlight':
      for(let k=0;k<7;k++)box(x+10+k,z-9+k,h+68+k,19-2*k,19-2*k,1,[gilt,tile,sea,jet,sea,tile,gilt][k]);
      box(x+18,z-1,h+49,3,3,5,gilt);star(o,x+19,z+5,h+62,gilt);crescent(o,x,z,h+81,5);break;
    case 'bollard':case 'festoon-post':
      for(let k=0;k<4;k++)roundwork(o,x,z,h+k,4-floor(k*.7),[jet,sea,mint,gilt][k]);
      for(let k=0;k<3;k++)roundwork(o,x,z,34+2*k,4,0xc08b5f,3);break;
    case 'lifebuoy':case 'fender':
      for(let j=0;j<8;j++){
        const a=j*PI/4,i=round(.8*r*sin(a)),k=round(.8*r*cos(a));
        o.put(x+(d?3:i),z+(d?i:3),h+k,id==='lifebuoy'?sun:0x637283);
      }break;
    case 'cargo':
      for(const i of [1,r-3]){
        box(x+i,z,h+n,2,d,1,tile);box(x+i,z+d+1,h,2,1,n,jet);
        for(let k of [1,n-2])box(x+i,z+d+2,h+k,2,1,1,gilt);
      }
      box(x+floor(r/2)-2,z+1,h+n,5,4,1,ivory);box(x+floor(r/2),z+2,h+n+1,2,2,1,orange);break;
    case 'bench':
      for(let i of [-60,-26]){
        box(i-2,2,44,5,14,2,jet);box(i-2,14,39,5,2,6,sea);
        for(let y of [42,47,52])o.put(i,4,y,sun);
      }
      box(-64,1,55,44,4,2,tile);box(-64,4,56,44,1,1,gilt);break;
    case 'departures':
      for(let i=0;i<5;i++)box(-67+i,-26+i,84+i,45-i*2,16-2*i,1,[gilt,jet,tile,sea,mint][i]);
      crescent(o,-45,-18,92,4);star(o,-30,-13,74,orange);break;
    case 'dumplings':
      box(-540,-32,32,31,1,8,redwood);for(const X of [-532,-517])star(o,X,-31,36,sun);
      box(-536,-52,40,2,2,17,jet);break;
    case 'livewell':
      for(let y of [29,38,41])roundwork(o,-309,-30,y,13,y===38?jet:gilt,11);break;
    case 'shawls':
      for(let j=0;j<5;j++)for(let k=0;k<3;k++)star(o,-326+13*j,46,51+5*k,sun,1);
      for(let X of [-333,-264])o.ball(X,51,72,3,3,3,gilt);break;
    case 'tickets':
      box(-118,-49,34,76,1,6,tile);box(-118,-49,39,76,1,1,gilt);
      for(let i=0;i<5;i++)star(o,-112+i*15,-48,36,sun);
      box(-120,-71,86,79,8,2,gilt);crescent(o,-81,-67,91,4);break;
    case 'hearth':
      for(let X of [69,104]){box(X,-64,29,3,3,31,tile);box(X-1,-65,55,5,5,3,gilt)}
      box(60,-58,61,53,2,2,gilt);
      o.ball(94,-72,74,9,3,9,tile);crescent(o,94,-68,74,6);break;
    case 'settee':
      for(let Z of [-9,12,33]){
        o.ball(-117,Z+8,47,5,8,8,Z===12?sea:0xd07349);o.put(-112,Z+8,47,sun);
      }
      for(let Z of [-11,51])box(-123,Z,40,23,3,5,redwood);break;
    case 'cat-bed':
      for(let j=0;j<32;j++)o.ball(81+16*cos(j*PI/16),44+11*sin(j*PI/16),34,3,3,3,j%4?0xc65843:sun);
      o.ball(81,44,35,13,9,2,0xf59b69);break;
    case 'bookcase':
      box(x-2,z+19,64,62,2,2,tile);box(x-2,z+20,66,62,1,1,gilt);
      for(let i=0;i<4;i++)star(o,x+7+i*14,z+19,38,sun,1);
      o.ball(x+31,z+8,73,5,5,5,sea);roundwork(o,x+31,z+8,73,6,gilt,5);box(x+29,z+6,67,5,5,3,gilt);break;
    case 'sea-chest':
      for(let i of [-13,11]){
        box(x+i,z-4,46,3,9,1,gilt);box(x+i,z+9,30,3,1,2,gilt);
      }
      for(let i of [-8,8])star(o,x+i,z+9,35,sun);break;
    case 'chart-desk':case 'tea-table':
      for(let i of [2,r-5])for(let j of [2,d-5])box(x+i-1,z+j-1,30,6,6,2,gilt);
      box(x,z+d,44,r,1,2,tile);box(x,z+d,46,r,1,1,gilt);break;
    case 'tea-set':
      o.ball(x,z,56,2,2,2,gilt);roundwork(o,x,z,52,6,mint,5);
      for(let i=0;i<20;i++)o.put(x+6+round(3*cos(i*PI/10)),z,52+round(3*sin(i*PI/10)),sun);break;
    case 'optic':
      for(let k=0;k<8;k++){
        const a=k*PI/4;
        o.ball(21*sin(a),-60+21*cos(a),42,3,3,3,gilt);
        o.ball(21*sin(a),-60+21*cos(a),82,2,2,3,sun);
      }
      for(let y of [30,39,80,84])roundwork(o,0,-60,y,y===30?25:22,y===39?mint:gilt,y===30?22:18);
      crescent(o,0,-60,93,5);break;
    case 'chart':
      for(let i=0;i<8;i++)o.ball(73+3*i,23+sin(i*1.3)*3,49,2,2,1,sea);
      star(o,95,30,50,redwood);break;
    case 'tripod':
      for(let j=0;j<3;j++)o.ball(83+16*sin(j*TAU/3),-54+16*cos(j*TAU/3),28,3,3,2,gilt);
      roundwork(o,83,-54,53,6,tile);break;
    case 'shrine':
      for(let i=0;i<6;i++)box(-8+i,-8+i,24+i,17-2*i,17-2*i,1,[gilt,jet,sea,tile,sea,gilt][i]);
      crescent(o,0,0,32,3);star(o,0,6,19,r?gilt:mint,3);
  }
}
