// Isolate third-edition additions from both earlier reproducible builds.
export function extend(file,source,library){
  let s=source.replaceAll("'moonwake.ply.","'moonwake.isles.");
  function rep(from,to){
    if(s.indexOf(from)<0||s.indexOf(from)!==s.lastIndexOf(from))throw Error(file+' missing unique '+from);
    s=s.replace(from,()=>to);
  }
  function wrap(fn,id,bounds,args=''){
    const start=s.indexOf('function '+fn+'(');
    if(start<0)throw Error(fn);
    const a=s.indexOf('{',start)+1,b=s.indexOf('\n}',a);
    s=s.slice(0,a)+'\n  HarbourPly.model(o,'+id+',['+bounds+'],o=>{'+s.slice(a,b)+
      '\n  if(plyOn)HarbourPly.finish(o,'+id+(args?','+args:'')+');\n  });'+s.slice(b);
  }
  function section(start,end,id,bounds){
    const a=s.indexOf(start),b=s.indexOf(end,a+start.length);
    if(a<0||b<0)throw Error(start);
    s=s.slice(0,a)+"HarbourPly.model(o,'"+id+"',["+bounds+"],o=>{\n  "+s.slice(a,b)+
       "if(plyOn)HarbourPly.finish(o,'"+id+"');\n  });\n  "+s.slice(b);
  }
  function vessel(start,stop,v,name){
    const a=s.indexOf(start),b=s.indexOf(stop,a);
    if(a<0||b<0)throw Error(name);
    const varname=name==='trawler'?'b':'o';
    const body=s.slice(a,b).replace('const '+varname+'=new Stack','const hull=new Stack');
    const c=body.indexOf(';')+1;
    rep(s.slice(a,b+stop.length),body.slice(0,c)+"\n  HarbourPly.model(hull,'"+name+"',["+v+"],"+varname+"=>{"+
      body.slice(c)+"if(plyOn)HarbourPly.finish("+varname+",'"+name+"');\n  });return hull.finish();");
  }
  switch(file){
    case 'harbor.js':
      section('for(let x of [95,108])','o.box(-71,70','pier-ladder','92,112,95,111,-2,35');
      wrap('rope',"bulbs?'festoon':'mooring'",'floor(min(a[0],b[0]))-3,ceil(max(a[0],b[0]))+3,floor(min(a[1],b[1]))-3,ceil(max(a[1],b[1]))+3,floor(min(a[2],b[2])-sag)-10,ceil(max(a[2],b[2]))+1','a,b,sag,bulbs');
      wrap('ring',"bright?'lifebuoy':'fender'",'x-r-2,x+r+2,z-r-2,z+r+2,h-r-2,h+r+2','x,z,h,r,side');
      wrap('lantern',"'silk-lamp'",'x-r-1,x+r+1,z-r-1,z+r+1,h-2*r-7,h+2*r+3','x,z,h,r');
      wrap('crate',"'cargo'",'x-1,x+w,z-2,z+d+2,h-1,h+n+1','x,z,h,w,d,n');
      wrap('streetLamp',"'streetlight'",'x-8,x+31,z-11,z+11,base,base+87','x,z,base');
      s=library+'\nlet plyOn=false;\n'+s;
      break;
    case 'garden.js':
      wrap('ivy',"'ivy'",'x-len-5,x+len+5,z-3,z+4,h-len-3,h+2','x,z,h,len');
      wrap('pine',"'sea-pine'",'66,280,-158,2,20,204');
      wrap('flowers',"colors===iris?'iris':'calendula'",'x-r-6,x+r+6,z-r-6,z+r+6,h,h+22','x,z,h,r');
      wrap('pot',"colors===iris?'indigo-pot':'sun-pot'",'x-r-6,x+r+6,z-r-6,z+r+6,h,h+r+26','x,z,h,r');
      section('// A low bench','pot(o,-66','bench','-68,-16,-1,19,27,58');
      section('// Illuminated departure','// A short line','departures','-69,-21,-28,-9,27,97');
      break;
    case 'islands.js':
      wrap('walkway',"'bridge'",'x-6,x+w+6,z-7,z+66,-2,100','x,z,w');
      wrap('pierDeck',"side?'cross-deck':w>180?'promenade':d>80?'angling-pier':'jetty'",'x-6,x+w+5,z-6,z+d+5,-2,28','x,z,26,w,d,side');
      wrap('post',"tall?'festoon-post':'bollard'",'x-5,x+5,z-5,z+5,0,100','x,z,tall?92:47');
      wrap('maple',"pink?'blossom':'maple'",'x-80,x+80,z-80,z+80,24,135','x,z,27,size');
      rep('for(let i=0;i<19;i++)roundwork(o,x,z,198+i','if(!plyOn)for(let i=0;i<19;i++)roundwork(o,x,z,198+i');
      wrap('beacon',"'lighthouse'",'x-42,x+42,z-42,z+45,27,236','x,z');
      wrap('stall',"['tea-kiosk','tide-kiosk','silk-kiosk'][skin]",'x-43,x+43,z-29,z+31,27,111','x,z,skin');
      section('// The fishmonger','// Jar cart','livewell','-324,-294,-45,-15,27,46');
      section('// Jar cart','// Woven','dumplings','-545,-504,-60,-28,27,70');
      section('// Woven','\n}\nlet marketStands','shawls','-339,-258,44,56,27,76');
      break;
    case 'boat.js':
      rep('const sailFlags=Array.from','const makeFlags=()=>Array.from');
      rep('let flag=new Stack(0,23,-5,5,-9,2);',"const flagStack=new Stack(0,23,-5,5,-9,2);HarbourPly.model(flagStack,'pennant',[0,23,-5,5,-9,2],flag=>{");
      rep('return flag.finish();\n});','if(plyOn)for(let j=3;j<10;j++)flag.put(j,sin(j*.33-i*TAU/12)*j/16*1.7,-3,0xffe6ae);});return flagStack.finish();\n});const sailFlags=makeFlags();plyOn=true;const newFlags=makeFlags();plyOn=false;');
      rep('stamp(sailFlags[','stamp((plyOn?newFlags:sailFlags)[');
      vessel('function makeBoat','return b.finish();','-71,65,-32,33,-5,103','trawler');
      rep('const boat=makeBoat();','const oldBoat=makeBoat();plyOn=true;let boat=makeBoat();const newBoat=boat;plyOn=false;');
      break;
    case 'ferry.js':
      rep('const launch=(()=>{','function makeLaunch(){');
      vessel('function makeLaunch','return o.finish();','-70,70,-29,30,-4,78','ferry');
      rep('})();\nconst ports','}\nconst oldLaunch=makeLaunch();plyOn=true;let launch=makeLaunch();const newLaunch=launch;plyOn=false;\nconst ports');
      break;
    case 'rooms.js':
      wrap('rug',"star?'rose-rug':w<30?'welcome-mat':'hall-rug'",'x-w,x+w,z-d-5,z+d+5,27,28','x,z,27,w,d');
      wrap('arch',"tower?'sea-window':'hall-window'",'x-24,x+24,z-24,z+24,44,113','x,z,0,side');
      wrap('cabinet',"'bookcase'",'x-3,x+61,z-3,z+24,27,85','x,z');
      wrap('chest',"'sea-chest'",'x-20,x+20,z-13,z+13,27,49','x,z');
      wrap('desk',"w>40?'chart-desk':'tea-table'",'x-1,x+w,z-1,z+d,27,48','x,z,27,w,d');
      wrap('crock',"'tea-set'",'x-11,x+12,z-7,z+12,48,60','x,z');
      section('// Brass ticket','cabinet(o,-26','tickets','-126,-36,-84,-39,27,95');
      section('// Brick hearth','o.box(-122,-11','hearth','57,116,-90,-50,27,103');
      section('o.box(-122,-11','desk(o,-95','settee','-125,-97,-14,55,27,58');
      section('o.ball(81,44,29','\n}\nfunction atelier','cat-bed','59,103,27,61,25,41');
      section('// The lighthouse optic','desk(o,62','optic','-26,26,-86,-34,27,99');
      section('o.box(67,17,48','for(let k=0;k<3;k++)o.line(83','chart','64,115,12,53,48,65');
      section('for(let k=0;k<3;k++)o.line(83','for(let z of [-120','tripod','62,104,-75,-33,25,64');
      rep('for(let i=-14;i<25;i++){','if(plyOn)stamp(scopeModel,83,-54,58,scopeAngle);else for(let i=-14;i<25;i++){');
      rep('const chambers={},inside','const roomSets=[{},{}];let chambers=roomSets[1];const inside');
      break;
    case 'ui.html':rep('切换主角、三花猫与候船屋的造型','切换整座群岛的新旧造型');break;
    case 'climate.js':
      rep('if(!canopies.has(n.id)){','const key=n.id+(plyOn?10:0);if(!canopies.has(key)){');
      rep('const o=new Stack(-22,22,-20,20,-28,15);',"const parasol=new Stack(-22,22,-20,20,-28,15);HarbourPly.model(parasol,'parasol',[-22,22,-20,20,-28,15],o=>{");
      rep('canopies.set(n.id,o.finish());','if(plyOn)for(let j=0;j<8;j++)o.ball(-4+14*cos(j*PI/4),14*sin(j*PI/4),3,1,1,1,0xe59a48);});canopies.set(key,parasol.finish());');
      rep('stamp(canopies.get(n.id)', 'if(!pixels)return;stamp(canopies.get(n.id)');
      rep('canopies.get(n.id)','canopies.get(key)');break;
    case 'people.js':
      rep('if(!n.poses.has(key))','if(!plyOn&&!n.poses.has(key))');
      rep('for(const reflect of [false,true])stamp(n.poses','if(plyOn)HarbourPly.resident(n,t,h,wave,blink);else for(const reflect of [false,true])stamp(n.poses');
      break;
    case 'game.js':
      rep("const pen=ui('face').getContext('2d');","const pen=ui('face').getContext('2d');if(plyOn&&Number.isInteger(n.id)&&folk[n.id])return HarbourPly.portrait(n,pen);");
      rep('const lampModels=[false,true].map','const makeLamps=()=>[false,true].map');
      rep('const o=new Stack(-9,9,-9,9,0,36);',"const lamp=new Stack(-9,9,-9,9,0,36);HarbourPly.model(lamp,on?'lit-shrine':'shrine',[-9,9,-9,9,0,36],o=>{");
      rep('o.ball(0,0,31,2,2,2,brass);\n  return o.finish();','o.ball(0,0,31,2,2,2,brass);if(plyOn)HarbourPly.finish(o,"shrine",0,0,0,on);});return lamp.finish();');
      rep('const shellModel=',"const lampModels=makeLamps();plyOn=true;const newLamps=makeLamps(),pearl=HarbourPly.prop('moon-shell'),scopeModel=HarbourPly.prop('telescope');plyOn=false;\nconst shellModel=");
      rep('stamp(lampModels[','stamp((plyOn?newLamps:lampModels)[');
      rep('stamp(shellModel,n.x,n.z,h,-yaw);','if(plyOn)stamp(pearl,n.x,n.z,h,t*.45);else stamp(shellModel,n.x,n.z,h,-yaw);');
      break;
    case 'scene.js':
      rep('pier(newLand);','plyOn=true;pier(newLand);');
      rep('partition(classicLand);','');
      rep('for(const block of nightTerrain)partition(block);',`const modern=nightTerrain;
for(const block of modern)partition(block);
const afterIslands=rnd.snapshot();
plyOn=false;terrain.splice(0,terrain.length,classicLand);rnd.restore(nextSeed);outerIslands();
const classic=[...terrain,marketStands];for(const block of classic)partition(block);
rnd.restore(afterIslands);
// Only the current edition's interiors need the fast projection arena.
// Retain its counterpart in typed arrays, so opening both rooms in both
// editions cannot push the final walls onto the fallback rasterizer.
const roomStart=nextStatic;
function swapRooms(incoming){
  if(chambers===incoming)return;
  function copy(rooms,allocate){
    for(const group of Object.values(rooms))for(const m of Object.values(group)){
      for(const key of ['data','face']){
        const previous=m[key],out=allocate(previous.constructor,previous.length);
        out.set(previous);m[key]=out;
      }
    }
  }
  if(engine){
    copy(chambers,(Type,size)=>new Type(size));
    nextStatic=roomStart;
    copy(incoming,terrainData);
  }
  chambers=incoming;
}
function selectIslands(){
  nightTerrain=plyOn?modern:classic;
  terrain.splice(0,terrain.length,...nightTerrain.slice(0,-1));marketStands=nightTerrain.at(-1);
  boat=plyOn?newBoat:oldBoat;launch=plyOn?newLaunch:oldLaunch;swapRooms(roomSets[+plyOn]);
  if(room){chambers[room]??=buildChamber(room);insideDirty=true}
}
plyOn=true;selectIslands();
HarbourPly.prepare(folk);
if(location.search==='?assets'&&location.hash==='#render'){
  buildChamber('station');buildChamber('tower');
  const rainBefore=clock.rain;clock.rain=1;rainUmbrella(folk[0],28);clock.rain=rainBefore;
  window.exportIsles={list:HarbourPly.assets,read:HarbourPly.readPose};
}`);
      rep('terrain[0]=nightTerrain[0]=plyOn?newLand:classicLand;','selectIslands();');
      break;
    case 'parallel.js':rep('[newLand,...nightTerrain.slice(1),classicLand]','[...modern,...classic]');break;
    case 'terrain-worker.js':
      rep('const visible=terrain.slice(0,clock.open?-1:-2); if(!view.plyOn)visible[0]=terrain.at(-1); renderWorld(visible);',
       'const half=terrain.length/2,first=view.plyOn?0:half;renderWorld(terrain.slice(first,first+half-(clock.open?0:1)));');break;
    case 'page.html':rep('Moonwake · Ply2D</title>','Moonwake · Ply2D 群岛篇</title>');break;
  }
  return s;
}
