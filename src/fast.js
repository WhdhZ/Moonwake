// Both paths use the same canvas, the same art, and the same scissor
// tests. Without WebAssembly the drawing kernels run in JavaScript.
const engine=(()=>{
  try{
    const blob=Uint8Array.from(atob('/* WASM */'),c=>c.charCodeAt(0));
    const lib=new WebAssembly.Instance(new WebAssembly.Module(blob)).exports;
    // Some webviews restrict ImageData to non-Wasm backing stores.
    new ImageData(new Uint8ClampedArray(lib.memory.buffer,65536,16),2,2);
    return lib;
  }catch{return null}
})();
const MiB=1024*1024;
let nextStatic=37*MiB;
function viewBuffer(Type,size,offset){
  if(!engine)return new Type(size);
  return new Type(engine.memory.buffer,offset,size);
}
function terrainData(Type,length){
  const start=nextStatic,stop=(start+Type.BYTES_PER_ELEMENT*length+31)&~31;
  if(!engine||stop>engine.memory.buffer.byteLength)return new Type(length);
  nextStatic=stop;return new Type(engine.memory.buffer,start,length);
}
