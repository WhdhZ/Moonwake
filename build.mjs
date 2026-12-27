import {readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const here = fileURLToPath(new URL('./', import.meta.url));
const read = f=>readFileSync(here+'src/'+f,'utf8').replace(/\r\n/g,'\n');
const js=['stack','fast','solar','raster','bay','harbor','station','garden','boat','islands','keepers','walk','weather','climate','almanac','audio','people','routines','ferry','rooms','trade','game','parallel','scene']
  .map(f=>read(f+'.js')).join('\n');
const tracks=Object.fromEntries(['score','sea','foley','cat','horn','rain'].map(k=>[k,readFileSync(here+'audio/'+k+'.mp3').toString('base64')]));
const wasm=readFileSync(here+'src/accelerate.wasm').toString('base64');
const worker=[read('stack.js').split('class Stack')[0],read('fast.js'),read('solar.js'),read('raster.js'),read('terrain-worker.js')].join('\n').replace('/* WASM */',()=>wasm);
const bundle=read('page.html').replace('<script>',()=>read('ui.html').replace('<!-- SHOP -->',()=>read('shop.html')+read('time.html'))+'<script>').replace('/* MOONWAKE */',()=>js.replace('/* WASM */',()=>wasm).replace('/* WORKER */""',()=>JSON.stringify(worker)).replace('/* TRACKS */{}',()=>JSON.stringify(tracks)));
writeFileSync(here+'index.html',bundle);
console.log('Moonwake • '+Math.round(Buffer.byteLength(bundle)/1024)+' KB');
