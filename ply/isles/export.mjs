// Run with node ply/isles/export.mjs [path-to-Ply2D] after building.
// Use the global installation's centred 16-direction sheet renderer.
import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import {homedir} from 'node:os';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
const home=resolve(process.argv[2]||join(homedir(),'Ply2D'));
const root=join(home,'Assets'),tools=join(home,'Tools');
const pkg=join(tools,'node_modules','ply2d');
const routes=JSON.parse(readFileSync(join(pkg,'package.json'),'utf8')).exports;
const lib=part=>import(pathToFileURL(join(pkg,routes['.'+part].import)));
const {createVolume,encodeStrip}=await lib('');
const {renderSpriteSheet}=await lib('/cache');
const {encodePng,decodePng}=await lib('/importers/png');
const groups=JSON.parse(readFileSync(new URL('labels.json',import.meta.url),'utf8'));
const browser=await chromium.launch({channel:'chrome'});
try{
  const p=await browser.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(new URL('../../Moonwake-Isles.html?assets#render',import.meta.url).href);
  if(errors.length)throw Error(errors.join(', '));
  const available=await p.evaluate(()=>exportIsles.list());
  const expected=Object.values(groups).flatMap(g=>Object.keys(g));
  if(available.sort().join()!==expected.sort().join())throw Error('Asset list changed '+available);
  for(const [group,labels] of Object.entries(groups))for(const name of Object.keys(labels)){
    const {w,l,h,runs}=await p.evaluate(id=>exportIsles.read(id),name);
    let left=w,right=0,back=l,front=0,base=h,top=0;
    function each(fn){
      let a=0;
      for(let j=0;j<runs.length;j+=2){
        const n=runs[j],c=runs[j+1];
        if(c)for(let k=a;k<a+n;k++)fn(k%w,Math.floor(k/w)%l,Math.floor(k/(w*l)),c);
        a+=n;
      }
      if(a!==w*l*h)throw Error(name);
    }
    each((x,y,z)=>{
      left=Math.min(x,left);right=Math.max(x,right);
      back=Math.min(y,back);front=Math.max(y,front);
      base=Math.min(z,base);top=Math.max(z,top);
    });
    const b=createVolume(right-left+1,front-back+1,top-base+1);
    each((x,y,z,c)=>b.set(x-left,y-back,z-base,[c>>16&255,c>>8&255,c&255],c>>>24&3,!!(c&0x4000000)));
    const v=b.build({name,normals:true});
    if(group==='Residents')v.pivot=[20-left,19-back,0];
    if(group==='Boats')v.pivot=[(name==='ferry'?70:71)-left,(name==='ferry'?29:32)-back,(name==='ferry'?4:5)-base];
    const data=encodeStrip(v),m=data.manifest;m.files={};
    const dir=join(root,group,name);
    mkdirSync(dir,{recursive:true});
    data.sheet=renderSpriteSheet(v,{directions:16,squash:.36,lift:.94,outline:true});
    for(const key of ['slices','normals','materials','emissive','sheet']){
      if(!data[key])continue;
      const path=name+'_'+key+(key==='sheet'?'_16':'')+'.png';
      const bytes=await encodePng(data[key]);
      if(key==='slices'){
        const image=await decodePng(bytes);
        let count=0;
        for(let i=3;i<image.data.length;i+=4)if(image.data[i])count++;
        if(count!==m.voxels)throw Error(name+' slice round trip');
      }
      m.files[key]=path;writeFileSync(join(dir,path),bytes);
    }
    writeFileSync(join(dir,name+'.stack.json'),JSON.stringify(m,null,2)+'\n');
    console.log(name,m.size,m.voxels);
  }
  writeFileSync(join(tools,'isles.json'),JSON.stringify(groups,null,2)+'\n');
}finally{await browser.close()}
