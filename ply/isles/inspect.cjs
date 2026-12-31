// Instrument an ephemeral build. Measure the actual animated residents,
// rather than the 16-view standing poses in the asset browser.
const {chromium}=require('playwright-core');
const {resolve}=require('node:path'),{pathToFileURL}=require('node:url'),fs=require('node:fs'),assert=require('node:assert/strict');
const tmp=resolve(require('node:os').tmpdir(),'mw-isles-'+process.pid+'.html');
function study(){
  window.usage=()=>({arena:engine.memory.buffer.byteLength/MiB,allocated:nextStatic/MiB,fast:modern.concat(classic).map(i=>i.data.buffer===engine.memory.buffer)});
  window.compareRooms=()=>{
    const result=[];
    for(let i=0;i<3;i++){
      for(const name of ['station','tower']){
        if(room)exitRoom(true);
        enterRoom(name);camera();draw(1.2);
        let hash=0;for(const v of pixels)hash=Math.imul(hash^v,16777619);
        result.push({name,plyOn,hash,usage:nextStatic/MiB,
          fast:Object.values(chambers[name]).every(o=>o.data.buffer===engine.memory.buffer&&o.face.buffer===engine.memory.buffer)});
      }
      if(i<2){plyOn=!plyOn;selectIslands()}
    }
    return result;
  };
  window.checkFolk=()=>{
    const cards=document.createElement('canvas'),g=cards.getContext('2d');
    cards.width=8*144;cards.height=9*140;g.imageSmoothingEnabled=false;
    const c=document.createElement('canvas');c.width=c.height=70;
    const p=c.getContext('2d');
    W=70;H=70;N=W*H;
    const img=new ImageData(W,H);
    pixels=new Uint32Array(img.data.buffer);depth=new Float32Array(N);
    scale=1.4;ox=35;st=.34;ct=sqrt(1-st*st);oy=64+28*ct*scale;
    const result=[];
    for(const f of folk){
      const n={...f,x:0,z:0,facing:0,phase:.18};
      let counts=[];
      for(const walk of [false,true]){
        n.walk=walk;
        const frames=new Set();
        for(let i=0;i<=128;i++){
          yaw=i*Math.PI/64;ca=cos(yaw);sa=sin(yaw);
          pixels.fill(0);depth.fill(-1e5);
          HarbourPly.resident(n,1,28,false,false);
          let code=0;for(const v of pixels)code=Math.imul(code^v,16777619);
          if(i===128&&!frames.has(code))throw Error('seam '+n.name);
          frames.add(code);
          if(!walk&&i%16===0&&i<128){
            p.putImageData(img,0,0);
            const x=i/16*144,y=n.id*140;
            g.fillStyle=(n.id+i/16)%2?'#263951':'#1c2d45';g.fillRect(x,y,144,140);
            g.drawImage(c,x+2,y,140,140);
          }
        }
        counts.push(frames.size);
      }
      result.push([n.name,...counts]);
    }
    return {result,url:cards.toDataURL()};
  };
  window.showRoom=id=>{if(room)exitRoom(true);enterRoom(id);camera();draw(1.2);return canvas.toDataURL()};
}
(async()=>{
 const b=await chromium.launch({channel:'chrome'}),errors=[];
 try{
  const p=await b.newPage({viewport:{width:1440,height:810}});
  p.on('pageerror',e=>errors.push(e.message));
  const html=fs.readFileSync('Moonwake-Isles.html','utf8').replace('resize();draw(0);',()=> 'resize();draw(0);('+study.toString()+')();');
  fs.writeFileSync(tmp,html);await p.goto(pathToFileURL(tmp).href+'#render');
  console.log(await p.evaluate(()=>usage()));
  const save=(file,url)=>fs.writeFileSync('gallery/Isles-'+file+'.png',Buffer.from(url.split(',')[1],'base64'));
  for(const id of ['station','tower'])save(id+'-room',await p.evaluate(id=>showRoom(id),id));
  console.log(await p.evaluate(()=>usage()));
  const rooms=await p.evaluate(()=>compareRooms());console.table(rooms);
  assert(rooms.every(r=>r.fast));
  for(let i=0;i<2;i++){
    assert.equal(rooms[i].hash,rooms[i+4].hash);
    assert.notEqual(rooms[i].hash,rooms[i+2].hash);
  }
  const {result,url}=await p.evaluate(()=>checkFolk());
  console.table(result);save('Rotation',url);assert.deepEqual(errors,[]);
  for(const [,a,c] of result)assert(Math.min(a,c)>120);
 }finally{await b.close();if(fs.existsSync(tmp))fs.unlinkSync(tmp)}
})().catch(e=>{console.error(e);process.exitCode=1})
