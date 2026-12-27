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
  assert.ok([5,6,7].includes(act(0,b,1)));assert.equal(read(1),c-1);
  if(c===max/2){assert.equal(act(1,0,1),8);assert.deepEqual(old,snapshot());act(0,a,1);act(0,b,1)}
  total++;
 }
}
console.log('140 partite,',total,'coppie,',mixed,'rimescolamenti. OK');

for(let seed=1;seed<25;seed++){
 init(seed,3,3);
 const h=read(8),a=h>>8,b=h&255;
 const other=Array.from({length:144},(_,i)=>i).find(i=>i!==a&&i!==b&&(read(i+100)>>19));
 assert.equal(act(0,other,1),1);assert.equal(read(2),other);
 assert.equal(act(7,h,2),5);
 assert.equal(read(2),other);assert.equal(read(13),1);assert.equal(read(12),0);
 assert.equal(act(7,h,1),0);assert.equal(read(1),71);
 assert.equal(act(7,(other<<8)+other,1),0);assert.equal(act(7,(144<<8)+other,1),0);
 act(1,0,1);assert.equal(read(1),72);assert.equal(read(13),0);
 act(0,a,1);act(7,h,2);assert.equal(read(2),255);
 act(2,0,1);assert.equal(read(13),1);act(4,1,1);assert.equal(read(13),0);
}
console.log('Selezioni indipendenti, conteggio per giocatore, contese e ripristino OK');


const checkMax=()=>{
 const freq=Array(36).fill(0);for(let i=0;i<read(0);i++){let t=read(i+100);if(t){assert.ok(++freq[(t>>13)&63]<=4)}}
};
for(let lev=0;lev<4;lev++)for(let d=0;d<4;d++){
 init(91,lev,d);checkMax();
 for(let t=0;t<4;t++){act(3,t,0);checkMax();act(2,0,0);checkMax();act(1,0,0);checkMax()}
}
init(49,1,0);act(8,49,0);assert.throws(checkMax);act(7,read(8),0);act(9,0,0);checkMax();assert.equal(read(1),35);act(1,0,0);checkMax();
console.log('Massimo 4 copie in ogni modalità e migrazione partite precedenti OK')
