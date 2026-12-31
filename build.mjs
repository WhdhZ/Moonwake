import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const here = fileURLToPath(new URL('./', import.meta.url));
const variants=['--classic','--ply','--isles'].filter(k=>process.argv.includes(k));
if(variants.length>1)throw Error('Choose one game edition');
const ply=!process.argv.includes('--classic');
const isles=ply&&!process.argv.includes('--ply');
if(!isles&&process.argv.includes('--baseline'))throw Error('--baseline requires the Isles edition');
const adapt=ply?(await import('./ply/edition.mjs')).adapt:(_,source)=>source;
const reference=isles&&process.argv.includes('--baseline');
const perf=isles&&!reference?await import('./ply/perf/render.mjs'):null;
const read=f=>{
  const s=adapt(f,readFileSync(here+'src/'+f,'utf8').replace(/\r\n/g,'\n'));
  const source=f==='ferry.js'?[s,read('skiff.js'),read('south.js'),read('tidefx.js')].join('\n'):s;
  return perf?perf.performanceHooks(f,source):source;
};
const baker=[read('stack.js').split('const canvas=')[0],
  'const MiB=1048576,viewBuffer=(T,n)=>new T(n),terrainData=viewBuffer;',
  read('solar.js'),read('raster.js').split('const basis=')[0],
  read('south.js'),read('shore-art.js'),
  'onmessage=e=>{const m=bakeShore(e.data);postMessage(m,[m.data.buffer,m.face.buffer])}'].join('\n');
const js=['stack','fast','solar','raster','bay','harbor','station','garden','boat','islands','keepers','walk','weather','climate','almanac','audio','people','routines','ferry','rooms','trade','game','loft','life','shore-art','explore','parallel','scene']
  .map(f=>read(f+'.js')).join('\n').replace('/* TOUCH INPUT */',()=>read('mobile.js')).replace('/* SHORE BAKER */""',()=>JSON.stringify(baker)).replace('/* FPS TEST */',()=>read('fps.js'));
const tracks=Object.fromEntries(['score','sea','foley','cat','horn','rain'].map(k=>[k,readFileSync(here+'audio/'+k+'.mp3').toString('base64')]));
const wasm=readFileSync(here+(perf?'ply/perf/renderer.wasm':'src/accelerate.wasm')).toString('base64');
const worker=perf?perf.frameWorker(read,wasm):[read('stack.js').split('class Stack')[0],read('fast.js'),read('solar.js'),read('raster.js'),read('terrain-worker.js')].join('\n').replace('/* WASM */',()=>wasm);
const bundle=read('page.html').replace('<script>',()=>read('ui.html').concat(read('mobile.html'),read('life.html')).replace('<!-- SHOP -->',()=>read('shop.html')+read('time.html'))+'<script>').replace('/* MOONWAKE */',()=>js.replace('/* WASM */',()=>wasm).replace('/* WORKER */""',()=>JSON.stringify(worker)).replace('/* TRACKS */{}',()=>JSON.stringify(tracks)));
if(reference)mkdirSync(here+'gallery',{recursive:true});
const output=reference?'gallery/Isles-pre-perf.html':isles?'Moonwake-Isles.html':ply?'Moonwake-Ply2D.html':'Moonwake-Classic.html';
writeFileSync(here+output,bundle);
if(perf)writeFileSync(here+'index.html',bundle);
console.log('Moonwake • '+Math.round(Buffer.byteLength(bundle)/1024)+' KB');
