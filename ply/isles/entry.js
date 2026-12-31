export * from '../entry.js';
export * from './people.js';
export * from './art.js';
import {createVolume} from 'ply2d';
import {color} from '../models.js';

// Capture is opt-in. During normal play dense source data is discarded
// as soon as the object's slices have been merged into the depth scene.
const archive=location.hash==='#render'&&location.search==='?assets'?new Map():null;
export function remember(v){
  if(archive&&!archive.has(v.name))archive.set(v.name,v);
}
export function assets(){return Array.from(archive.keys())}
export function readPose(name){
  const v=archive.get(name),cells=new Uint32Array(v.voxId.length);
  for(let i=0;i<cells.length;i++){
    const id=v.voxId[i];if(!id)continue;
    const p=v.vPal[id]*3;
    cells[i]=0x80000000|v.palRgb[p]<<16|v.palRgb[p+1]<<8|v.palRgb[p+2]|(v.vMeta?.[id]||0)<<24;
  }
  // Sparse run lengths keep browser-to-filesystem export bounded.
  const runs=[];
  for(let i=0;i<cells.length;){
    let j=i+1;while(j<cells.length&&cells[i]===cells[j])j++;
    runs.push(j-i,cells[i]);i=j;
  }
  return {name,w:v.w,l:v.l,h:v.h,runs};
}
export function model(world,name,[X,A,Y,B,H,C],paint){
  if(!plyOn)return paint(world);
  const b=createVolume(A-X+1,B-Y+1,C-H+1);
  const o={
    put(x,y,z,c){b.set(round(x)-X,round(y)-Y,round(z)-H,color(c),c>>>25&1,!!(c&0x1000000))},
    get:(...a)=>world.get(...a),lamp:(...a)=>world.lamp(...a),
    line:Stack.prototype.line,box:Stack.prototype.box,ball:Stack.prototype.ball
  };
  paint(o);
  const v=b.build({name,normals:false});
  remember(v);
  for(let k=0;k<v.h;k++)for(let j=0;j<v.l;j++){
    let i=k*v.strideZ+j*v.w;
    for(let x=0;x<v.w;x++,i++){
      const id=v.voxId[i];if(!id)continue;
      const p=v.vPal[id]*3;
      world.put(x+X,j+Y,k+H,v.palRgb[p]<<16|v.palRgb[p+1]<<8|v.palRgb[p+2]|
        ((v.vMeta?.[id]||0)&4)<<22|((v.vMeta?.[id]||0)&1)<<25);
    }
  }
}
