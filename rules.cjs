const fs=require('fs'),assert=require('node:assert/strict');
const api=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(process.argv[2]||'out/lion.wasm'))).exports;
let {init,act,read}=api;
let total=0,mixed=0;
for(let seed=1;seed<=35;seed++)for(let level=0;level<4;level++){
 init(seed*1181,level,level===3||seed%2===0?3:0);
 const max=[24,72,96,144][level];assert.equal(read(0),max);
 const snapshot=()=>Array.from({length:max},(_,i)=>read(i+100));
 const z=snapshot().map(v=>(v>>11)&3);assert.equal(Math.max(...z),Math.min(3,level+1));
 assert.equal(read(1),max/2);
 const hist=Array(36).fill(0);for(const t of snapshot())hist[(t>>13)&63]++;if(level===3)assert.ok(hist.every(k=>k===4));
 if(level===3){let t=snapshot();act(3,1,1);assert.equal(read(6),1);act(1,0,2);assert.equal(read(6),3);assert.deepEqual(snapshot(),t)}
 let first=read(8);assert.ok(first<65535);
 while(read(1)>0){
  let h=read(8);
  if(h===65535){assert.equal(act(2,0,1),9);mixed++;h=read(8);assert.ok(h<65535)}
  const a=Math.floor(h/256),b=h%256,c=read(1);
  let old=snapshot();assert.equal(act(0,a,1),1);assert.equal(read(3),1);
  assert.ok([5,6,7].includes(act(0,b,2)));assert.equal(read(1),c-1);
  if(c===max/2){assert.equal(act(1,0,1),8);assert.deepEqual(old,snapshot());act(0,a,1);act(0,b,2)}
  total++;
 }
}
console.log('140 partite,',total,'coppie,',mixed,'rimescolamenti. OK');
