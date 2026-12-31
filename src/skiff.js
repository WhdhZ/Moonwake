// Boat, cargo and navigation buoys are shared by foreground and worker frames.
const coves=[[-740,401],[-582,632],[-315,438],[-116,618],[181,456],[349,671],[594,408],[773,602]];
let hull,buoy,flotsam;
function buildSkiff(){
  const o=new Stack(-51,51,-20,20,-4,58);
  for(let x=-46;x<=46;x++){
    const taper=(abs(x)/47)**3,w=round(16-12*taper),h=round(14+6*taper);
    for(let y=-3;y<=h;y++){
      const d=max(2,w-round(4*(1-y/h)**2));
      o.box(x,-d,y,1,d*2+1,1,y===h?(x%6?0xb97444:0x763635):y===h-2?0xffc563:y<3?0x932f34:0x23566a);
    }
    for(let s of [-1,1])o.box(x,w*s,h,1,1,3,0x572938);
  }
  o.box(-27,-13,14,8,27,4,0x904336);o.box(-39,-6,16,10,12,7,0x243853);
  o.box(-36,-3,23,5,6,7,0x574045);o.box(-36,-3,29,5,6,2,0xffac4a);
  o.box(32,-3,17,2,2,23,0x74383a);lantern(o,33,-2,42,4);
  for(let s of [-1,1]){
    for(let x of [-24,19])o.box(x,s*14,15,2,2,8,0xcc8c49);
    rope(o,[-24,s*14,23],[19,s*14,23],5,brass,1);
  }
  o.lamp(32,-2,40,52,1.3,29,0xff9633);hull=o.finish();
  const b=new Stack(-11,11,-11,11,-4,52);
  b.ball(0,0,2,10,10,5,0xbe4636);b.box(-2,-2,4,5,5,30,0xe8b26c);
  b.box(-2,-2,17,5,5,8,0xb34139);lantern(b,0,0,36,5);buoy=b.finish();
  const f=new Stack(-15,15,-13,13,-3,23);
  f.box(-12,-8,-2,25,17,14,0x853a29);
  for(let k=0;k<5;k++)f.box(-12,-8+k,12+k,25,17-2*k,1,k?0xc47c42:0xffca5d);
  for(let x of [-9,7])f.box(x,-9,1,3,19,16,0x453243);
  f.box(-2,9,7,5,2,6,lit(0xffcf56));flotsam=f.finish();
}
function seaMarks(t){
  if(!hull)buildSkiff();
  const {x,z,angle}=sailing,h=1+sin(t*PI)*.85;
  for(const reflect of [true,false])stamp(hull,x,z,h,angle,reflect);
  for(const p of southPorts())if(abs(p.x-x)<530&&abs(p.sea-z)<460)stamp(buoy,p.x+39,p.sea,h);
  coves.forEach(([u,v],i)=>{
    if(!(sailing.taken>>i&1)&&abs(u-x)<510&&abs(v-z)<500)stamp(flotsam,u,v,h+sin(t*PI+i));
  });
}
function skiffWake(t){
  const {x,z,angle:a,speed,taken}=sailing;
  flares(hull,t,x,z,1,a);
  coves.forEach(([u,v],i)=>{
    if(taken>>i&1)return;
    const [X,Y]=project(u,v,29+sin(PI*t+i)*4);
    if(X>0&&X<W&&Y>0&&Y<H)sparkle(X,Y,0xffef88,.92,4);
  });
  const c=cos(a),s=sin(a);
  for(let j=0;j<min(160,speed*1.3);j++){
    const q=(hash(j)+t*.75)%1,l=24+q*76,b=(j%2?1:-1)*(13+q*26+hash(j,8)*6);
    const [u,v]=project(x-l*c-b*s,z-l*s+b*c,0);
    if(depth[round(v)*W+round(u)]< -1e4)pixel(u,v,0xa2eeff,.84*(1-q));
  }
}
// These cues follow the animated model on both foreground and worker frames.
function catCues(t){
  if(sailing||!(cat.nap||cat.love||cat.chase||cat.shelter))return;
  const [x,y]=project(cat.x,cat.z,58+cat.rise+sin(t*PI)*1.5),k=max(1,round(scale));
  if(cat.love&&!petTime)glyph(x,y,['.rr.rr.','rwrrrrr','rrrrrrr','.rrrrr.','..rrr..','...r...'],{r:0xff5371,w:0xffd8be},k);
  else if(cat.nap)glyph(x,y,['aaa..','..a..','.a.aa','a...a','aaa.a','...aa'],{a:0xffeabb},k);

  if(cat.chase){
    const [a,b]=project(cat.bugX,cat.bugZ,39+sin(t*PI*2)*5);
    beam(a,b,12*k,0xf0da4a,.44);sparkle(a,b,0xfff6a4,1,3);
  }
}
