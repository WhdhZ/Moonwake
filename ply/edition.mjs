import {build} from 'esbuild';
import {readFileSync} from 'node:fs';
const local=file=>readFileSync(new URL(file,import.meta.url),'utf8').replace(/\r\n/g,'\n');
const license=local('node_modules/ply2d/LICENSE');
const all=!process.argv.includes('--ply');
const {extend}=all?await import('./isles/edition.mjs'):{};
const result=await build({entryPoints:[all?'isles/entry.js':'entry.js'],
  absWorkingDir:import.meta.dirname,format:'iife',globalName:'HarbourPly',bundle:true,minify:true,write:false});
const library='/* Ply2D 0.1.1\n'+license+'*/\n'+result.outputFiles[0].text;

// Keep the original single-file release byte-for-byte reproducible.
// Every variant hook has a unique anchor. Fail the build if the shared
// code changes underneath the comparison edition.
export function adapt(file,source){
  function change(anchor,value){
    const i=source.indexOf(anchor);
    if(i<0||i!==source.lastIndexOf(anchor))throw Error(file+' missing unique anchor '+anchor);
    source=source.replace(anchor,()=>value);
  }
  // Separate save slots on a shared origin, including sound and weather.
  source=source.replaceAll("'moonwake.","'moonwake.ply.");
  switch(file){
    case 'stack.js':
      change('return ()=>{n=', 'const next=()=>{n=');
      change('/4294967296};','/4294967296}; next.snapshot=()=>n;next.restore=x=>{n=x};return next;');
      break;
    case 'station.js':
      change('// Mailbox on the platform','plyMailbox(o);\n}\nfunction plyMailbox(o){\n  // Mailbox on the platform');
      break;
    case 'keepers.js':
      change('drawPair(t,hero,cat);\n  depth=sceneZ;', 'const region=drawPair(t,hero,cat)||[0,0,W,H];\n  depth=sceneZ;');
      change('for(let i=0;i<N;i++){\n    const d=peopleDepth[i];',
        'for(let y=region[1];y<region[3];y++)for(let i=y*W+region[0],end=y*W+region[2];i<end;i++){\n    const d=peopleDepth[i];');
      change('const facing=traveler.facing', 'if(plyOn)return HarbourPly.draw(t,traveler,feline,reflectSea);\n  const facing=traveler.facing');
      break;
    case 'page.html':
      change('Moonwake</title>','Moonwake · Ply2D</title>');
      break;
    case 'ui.html':
      change('  <!-- SHOP -->',local('switch.html')+'\n  <!-- SHOP -->');
      break;
    case 'parallel.js':
      change('const chunk=nightTerrain[idx++];','const chunk=variants[idx++];');
      change('function send(){','const variants=[newLand,...nightTerrain.slice(1),classicLand];\n      function send(){');
      change('done:idx===nightTerrain.length','done:idx===variants.length');
      change('if(idx<nightTerrain.length)','if(idx<variants.length)');
      change('const view={W,H,yaw','const view={plyOn,W,H,yaw');
      change('view.lighting===lightVersion','view.plyOn===plyOn&&view.lighting===lightVersion');
      break;
    case 'terrain-worker.js':
      change('renderWorld(clock.open?terrain:terrain.slice(0,-1));',
        'const visible=terrain.slice(0,clock.open?-1:-2); if(!view.plyOn)visible[0]=terrain.at(-1); renderWorld(visible);');
      break;
    case 'scene.js':
      change('const land=new Stack',all?'const land=new Stack':library+'\nlet plyOn=true;\nconst land=new Stack');
      change('pier(land);','const startSeed=rnd.snapshot(); pier(land);');
      change('garden(land);','const gardenSeed=rnd.snapshot(); garden(land);');
      change('backGarden(land);','const backSeed=rnd.snapshot(); backGarden(land);');
      change('terrain.push(land);',local('harbour.js'));
      change("const k=keyName(e);","const k=keyName(e);if(k==='v'){if(!e.repeat)switchPly();return}");
      change("byID('orbit').onclick=",local('switch.js')+"\n  byID('orbit').onclick=");
      break;
  }
  return all?extend(file,source,library):source;
}
