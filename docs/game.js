'use strict';
const $=s=>document.getElementById(s), buttons=s=>Array.from(document.querySelectorAll(s));
const tv=location.search==='?tv',guest=location.search==='?seat',android=tv||guest||location.search==='?app', hosted=android&&location.pathname.split('/').filter(Boolean).length===1 && /^[a-z0-9]{24}$/.test(location.pathname.split('/')[1])&&location.protocol==='http:';
const pages='https://venetanji.github.io/family-mahjong/';
const paths={undo:'M4 10h10a6 6 0 0 1 0 12h-2M10 4l-6 6 6 6',hint:'M9 19h6m-5 3h4m-5-6C9 13 5 13 5 8a7 7 0 0 1 14 0c0 5-4 5-4 8Z',mix:'M2 5h4c5 0 6 14 12 14h4m-4-4 4 4-4 4M2 19h4c2 0 3-2 4-4m4-8q2-2 4-2h4m-4-4 4 4-4 4',decks:'m2 7 10-5 10 5-10 5Zm0 5 10 5 10-5m-20 5 10 5 10-5',menu:'M3 5h18M3 12h18M3 19h18',joint:'M2 21v-2a6 6 0 0 1 12 0v2M12 7a4 4 0 1 0-8 0 4 4 0 1 0 8 0M16 4q6 4 0 7m1 3q5 1 5 7',install:'M12 3v12m-5-5 5 5 5-5M4 15v6h16v-6'};
const icon=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>';
for(let k of ['undo','hint','mix','decks','menu'])$(k).innerHTML=icon(k)+$(k).textContent;
$('lion').src=starter.images[0];const baseDecks=[starter,...extras];
function collection(packs){
 let used=new Set(),names=[],images=[];
 for(const d of [...packs,...baseDecks])for(let i=0;i<12&&images.length<36;i++){
  if(used.has(d.images[i]))continue;
  used.add(d.images[i]);images.push(d.images[i]);names.push(d.names[i])
 }
 return [...packs,...baseDecks].slice(0,3).concat([{name:'Tutte · 36 disegni',images,names}])
}
let custom=false;
let engine,seed=1,decks=collection(baseDecks),historyLog=[],focusId=-1,who=0,online=0,screen='',sound=true,audio,installEvent,roomLink='',tips=[],fade,statusTimeout;
const rnd=()=>Math.floor(Math.random()*2147483645)+1;
const read=q=>engine.read(q),deck=()=>decks[read(6)%decks.length];
function store(k,v){try{localStorage.setItem('ml.'+k,JSON.stringify(v));return true}catch{return false}}
function get(k,d){try{return JSON.parse(localStorage.getItem('ml.'+k)??'null')??d}catch{return d}}
sound=get('sound',true);
function toast(t,ms=0){clearTimeout(statusTimeout);if($('message').textContent!==t)$('message').textContent=t;if(ms)statusTimeout=setTimeout(()=>toast(note()),ms)}
function note(){
 if(!read(1))return 'Tutte le coppie trovate!';
 if(read(8)===65535)return 'Nessuna coppia libera. Premi Mescola.';
 const i=read(2);
 if(i!==255)return (hosted&&read(3)>0?'Giocatore '+read(3)+' · ':'')+deck().names[tile(i).k]+' · Cerca il suo doppio';
 return hosted&&online?'Insieme · '+online+(online===1?' telefono connesso':' telefoni connessi'):'Abbina due tessere uguali con un lato libero';
}
function tile(i){let v=read(100+i);return {v,x:(v>>1&31)/2,y:(v>>6&31)/2,z:v>>11&3,k:v>>13&63,free:!!(v>>19)}}
function size(){
 if(!engine)return;let lev=read(5),cols=Math.max(read(9),[6,9,8,10][lev]),rows=Math.max(read(10),[4,7,8,10][lev]),box=$('field').getBoundingClientRect();
 let dx=Math.min((box.width-5)/cols,box.height/(rows*1.15+.46)),dy=Math.min((box.height-dx*.46)/rows,dx*1.255);
 const b=$('board'),foot=Math.max(2,dx*.068);b.style.width=cols*dx+'px';b.style.height=rows*dy+'px';
 for(let [key,value]of Object.entries({dx,dy,w:dx*.992,h:dy*.983,foot,lift:foot*1.75}))b.style.setProperty('--'+key,value+'px');
}
function ring(result){
 if(!audio||!sound||document.hidden)return;
 let tones=result===6?[523,659,784,1046,1318]:result===5||result===7?[659,988]:result===2?[228]:[492];
 tones.forEach((f,i)=>{const a=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime+i*.098;a.frequency.value=f;
 gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.063,t+.014);gain.gain.exponentialRampToValueAtTime(.0001,t+.32);
 a.connect(gain);gain.connect(audio.destination);a.start(t);a.stop(t+.36)})
}
function unlock(){try{if(sound&&!audio)audio=new AudioContext();if(audio?.state==='suspended')audio.resume()}catch{}}
document.addEventListener('pointerdown',unlock);window.addEventListener('resize',size);
const MAX_TILES=144;
let lastLayout=-1, prevPicked=255, boardRows=[];
function syncPiece(i,a,d,chosen,force=false) {
 let b=$('t'+i);
 if(!a.v){if(b)b.remove();boardRows[i]=null;return}
 const highlight=tips.includes(i), owner=i===chosen?read(3):0;
 let prev=boardRows[i];
 if(!force&&b&&prev&&prev.v===a.v&&prev.d===d&&prev.chosen===(i===chosen)&&prev.owner===owner&&prev.tip===highlight)return;
 const fresh=!b;
 if(fresh){b=document.createElement('button');b.id='t'+i;b.onclick=()=>cmd(0,i);b.appendChild(new Image());$('board').appendChild(b)}
 b.className='tile'+(a.z?' upper':'')+(a.free?'':' lock')+(chosen===i?' sel':'')+(highlight?' tip':'');
 if(fresh||!prev||prev.a.z!==a.z||prev.a.x!==a.x||prev.a.y!==a.y){
  b.dataset.tier=a.z;b.style.setProperty('--x',a.x);b.style.setProperty('--y',a.y);b.style.setProperty('--z',a.z)
 }
 if(!prev||fresh||owner!==prev.owner)b.dataset.owner=owner;
 b.style.zIndex=String(200+a.z*200-Math.floor(a.y)*10-i%9+(chosen===i?600:0));
 if(!prev||fresh||prev.a.free!==a.free||prev.a.k!==a.k||prev.d!==d)b.setAttribute('aria-label',d.names[a.k]+(a.free?' libera':' coperta o bloccata'));
 b.setAttribute('aria-pressed',String(i===chosen));
 if(fresh||!prev||prev.d!==d||a.k!==prev.a.k){
  b.dataset.kind=a.k;let im=b.firstChild;im.alt='';im.draggable=false;im.src=d.images[a.k]
 }
 boardRows[i]={a,v:a.v,d,chosen:i===chosen,owner,tip:highlight};
}
function draw(onlyPick=false){
 let n=read(0),d=deck(),chosen=read(2),before=prevPicked;prevPicked=chosen;
 if(!onlyPick){
  if(lastLayout!==read(5)||read(9)>[6,9,8,10][read(5)]||read(10)>[4,7,8,10][read(5)]){lastLayout=read(5);size()}
  let c=read(1);
  function put(k,t){if($(k).textContent!==t)$(k).textContent=t}
  put('score',((n/2-c)*100)+' punti');put('pairs',(n/2-c)+' / '+n/2);$('bar').firstChild.style.width=(100-c*200/n)+'%';
  for(let [k,inactive] of [['undo',!read(4)],['hint',!c],['mix',!c]])if($(k).disabled!==inactive)$(k).disabled=inactive;
  const title=!hosted?'Solitario':guest?'Insieme':online?online+' conness'+(online===1?'o':'i'):'Gioca in due';
  if($('joint').textContent!==title)$('joint').innerHTML=icon(hosted?'joint':'install')+title;
  for(let i=0;i<MAX_TILES;i++)if(i<n||boardRows[i])syncPiece(i,tile(i),d,chosen);
 }else{
  if(before!==255)syncPiece(before,tile(before),d,chosen);
  if(chosen!==255)syncPiece(chosen,tile(chosen),d,chosen);
 }
 if(!guest&&tv&&hosted&&$('veil').hidden){
  let old=$('board').querySelector('.focused');
  if(online){if(old)old.classList.remove('focused')}
  else if(!document.querySelector('.focused:not(.tile)')){
   if(!boardRows[focusId]?.a.free)focusId=boardRows.findIndex(v=>v?.a.free);
   if(old&&old.id!=='t'+focusId)old.classList.remove('focused');
   if(focusId>=0)$('t'+focusId)?.classList.add('focused')
  }
 }
 toast(note());
}

function back(){if(!screen)return;screen='';$('veil').hidden=true;$('body').replaceChildren();if(engine)draw()}
function dialog(id,title){
 $('veil').hidden=false;screen=id;$('heading').textContent=title;$('body').replaceChildren();$('close').onclick=back;
 requestAnimationFrame(()=>{$('body').querySelector('button,a')?.focus({preventScroll:true});$('sheet').scrollTop=0})
}
function el(tag,txt='',cl='',dest=$('body')){const b=document.createElement(tag);b.className=cl;b.textContent=txt;dest.appendChild(b);return b}
function btn(label,fn,yes=false,dest){let b=el('button',label,yes?'btn yes':'btn',dest);b.onclick=fn;return b}
function picture(url,cl){let b=el('img','',cl);b.src=url;return b}
function blocked(b,text){
 let m=el('div',text,'blocked',document.body);let r=b.getBoundingClientRect();
 m.style.left=Math.max(m.offsetWidth/2+6,Math.min(innerWidth-m.offsetWidth/2-6,r.x+r.width/2))+'px';m.style.top=Math.max(16,r.y-46)+'px';
 setTimeout(()=>m.remove(),1260)
}
function fly(i,j){
 let nodes=[$('t'+i),$('t'+j)];if(nodes.some(n=>!n))return;
 let r=$('board').getBoundingClientRect(),cx=r.x+r.width/2,cy=r.y+r.height/2;
 let parts=nodes.map(b=>[b,b.getBoundingClientRect()]).sort((a,b)=>a[1].x-b[1].x);
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){nodes.forEach(b=>b.remove());return}
 parts.forEach(([b,old],k)=>{
  let w=old.width,h=old.height,dir=k?1:-1,tx=cx-old.left-w*.5,ty=cy-old.top-h*.5;
  b.removeAttribute('id');b.className='tile flying';b.style.cssText='position:fixed;left:'+old.left+'px;top:'+old.top+'px;width:'+w+'px;height:'+h+'px;z-index:1100;--foot:3px;--lift:5px;';
  document.body.append(b);
  let tf=(x,y,s)=>'translate3d('+x+'px,'+y+'px,0) scale('+s+')';
  let anim=b.animate([
    {transform:tf(0,0,1),easing:'cubic-bezier(.27,.65,.45,1)'},
    {transform:tf(tx+dir*w*.54,ty,1.055),offset:.6,easing:'ease-out'},
    {transform:tf(tx+dir*w*.65,ty-h*.075,.95),offset:.76,opacity:1,easing:'ease-in'},
    {transform:tf(tx+dir*w*.60,ty,.72),opacity:0}
  ],{duration:420,fill:'forwards'});
  anim.onfinish=anim.oncancel=()=>b.remove()
 });
}

function win(){dialog('won',hosted&&online?'Che bella squadra!':'Tavolo completato!');picture(starter.images[0],'badge');el('p','Tutte le '+read(0)/2+' coppie sono al loro posto.');btn('Ancora una partita',()=>cmd(4,read(5)),true);btn('Cambia tavolo',levels)}
function apply(op,n,p,silent=false){
 let first=read(2);let res=engine.act(op,n,p);historyLog.push([op,n,p]);if(silent)return;
 if(op===6){if(screen==='share')back();return}
 const hadTips=tips.length;clearTimeout(fade);tips=[];
 if([5,6,7].includes(res))fly(first,n);
 if(op===5){let v=read(8);if(v!==65535){tips=[Math.floor(v/256),v%256];fade=setTimeout(()=>{tips=[];draw()},4700)}}
 if(res===11||res===10||screen==='won')back();
 if(op===1||op===2||op===3||op===4)lastLayout=-1;
 draw(!hadTips&&op===0&&[0,1,2,3,4,13].includes(res));if(res===2||res===13){let b=$('t'+n);if(!b)return;b.classList.add('bad');setTimeout(()=>b.classList.remove('bad'),250);blocked(b,res===13?'Coperta da un’altra tessera':'Bloccata a destra e a sinistra')}
 
 if(res===5)toast(['Una coppia!','Ben fatto!','Eccole qui!'][read(1)%3],1000);
 if(res===6)setTimeout(()=>{if(!read(1))win()},850);if(res===9)toast('Tessere mescolate',1300);
 if(op===5&&tips.length)toast('Ecco una coppia libera',2600);
 if(res!==0)ring(res)
}
let start=3,busy=false,pending=[],participant=(Math.random().toString(36).slice(2)+'00000000').slice(0,12),begun=false,neterr=0;
if(guest){try{participant=sessionStorage.lionId||(sessionStorage.lionId=participant)}catch{}}
function req(route,post=false){
 let ctl=new AbortController(),timeout=setTimeout(()=>ctl.abort(),4800);
 return fetch(route,{cache:'no-store',headers:{'X-Lion':'1'},method:post?'POST':'GET',signal:ctl.signal}).then(r=>{if(!r.ok)throw Error('offline');return r}).finally(()=>clearTimeout(timeout))
}
async function sync(){
 if(busy||!hosted)return;busy=true;let evt=pending.shift();
 try{
  let j=await (await req('sync-'+participant+'-'+historyLog.length+(evt?'-'+evt.join('-'):''),!!evt)).json();
  if(j.full){toast('Il tavolo è già al completo.');return}
  if(!j.seed)throw Error('offline');
  if(!begun||j.seed!==seed||j.from===0&&historyLog.length){seed=j.seed;engine.init(seed,1,3);historyLog=[]}
  let redraw=!begun||online!==j.n||neterr>0;
  neterr=0;who=j.p;online=j.n;
  for(let m of j.actions)apply(...m,!begun);
  if(redraw){draw();if(screen==='share'&&$('joined'))$('joined').textContent=online+' / 2 telefoni connessi';if(screen==='share'&&online===2)back()}
  if(!begun&&!read(1))win();begun=true;
 }catch(e){if(++neterr>=3)toast('Connessione interrotta. Controlla il Wi-Fi o inquadra il nuovo QR.')}
 finally{busy=false;if(pending.length)setTimeout(sync,0)}
}
function cmd(op,n=0){
 if(op!==0&&screen!=='share'&&screen)back();
 if(hosted){if(!begun)return;if(pending.length<3){
    pending.push([op,n]);
    if(op===0&&boardRows[n]?.a.free){const b=$('t'+n);b?.classList.add('tapped');setTimeout(()=>b?.classList.remove('tapped'),150)}
   }sync();return}
 apply(op,n,0);store('partita',{seed,start,actions:historyLog})
}
function levels(){
 dialog('levels','Scegli il tavolo');el('p','Mosaico usa tutti i 36 disegni, quattro volte ciascuno.');
 ['Piccolo · 12 coppie','Laguna · 36 coppie','Terrazza · 48 coppie','Mosaico · 72 coppie'].forEach((t,i)=>btn(t,()=>cmd(4,i),i===read(5)))
}
function themes(){
 dialog('decks','Scegli le tessere');
 decks.forEach((d,i)=>{let b=btn('',()=>cmd(3,i),d===deck());b.classList.add('deck');for(let j of (i===3?[0,12,24]:[0,1,2])){let im=el('img','','',b);im.src=d.images[j]}el('span',d.name,'',b)});
 if(!hosted){btn('Importa un mazzo privato',choose);if(custom)btn('Ripristina i mazzi di base',()=>{store('custom',null);custom=false;decks=collection(baseDecks);cmd(3,3)})}
 if(guest){privateDownload();installLink()}
 el('small','Passando da 12 a 36 disegni o viceversa, si rimescolano le tessere rimaste.')
}
const valid=pack=>Array.isArray(pack)&&pack.length>0&&pack.length<=3&&pack.every(d=>typeof d.name==='string'&&d.name.length<35&&Array.isArray(d.images)&&d.images.length===12&&d.images.every(im=>typeof im==='string'&&/^data:image\/webp;base64,[a-zA-Z0-9+/=]+$/.test(im))&&d.names.length===12&&d.names.every(n=>typeof n==='string'&&n.length<=36));
async function choose(){
 let f=document.createElement('input');f.type='file';f.accept='.lion,.json,application/json,application/octet-stream,*/*';
 f.onchange=async()=>{if(!f.files.length)return;try{
 let file=f.files[0];if(file.size>3500000)throw Error('file');let v=JSON.parse(await file.text());if(!valid(v))throw Error('format');
 if(!store('custom',v))throw Error('space');custom=true;decks=collection(v);cmd(3,3);toast('Mazzi salvati solo su questo telefono',3200)
 }catch{el('p','Impossibile importare il mazzo. Scegli il file .lion e controlla lo spazio libero.')}};
 f.click()
}
function help(){
 dialog('rules','Come si gioca');
 el('p','Tocca due tessere uguali per farle sparire. Puoi prendere una tessera se non è coperta e se ha almeno un lato libero, a destra o a sinistra.');
 el('p','Se ti blocchi, premi Aiuto per illuminare una coppia o Mescola per cambiare la disposizione.');
 if(hosted)el('p','Sul tavolo condiviso uno può iniziare la coppia e l’altro completarla.');
 btn('Ho capito',back,true)
}
function privateDownload(){
 const link=el('a','Salva i mazzi sul telefono','btn');link.href='Lion.lion';link.download='Lion.lion';link.rel='noreferrer';
 el('small','Per il solitario apri Mazzi nella versione installabile e importa il file .lion. Resta solo sul telefono.')
}
function installLink(){let a=el('a','Apri il solitario installabile ↗','btn yes');a.href=pages+'#mazzi';a.target='_blank';a.rel='noopener noreferrer'}
function solo(){
 dialog('solo','Solitario offline');
 if(hosted){
  if(!guest){picture('install.svg','qr');el('p','Inquadra per installare il solitario dal browser.')}
  else{privateDownload();installLink()}
 }else{
  picture(starter.images[0],'badge');
  el('p','Gioca da solo, anche senza Internet. Questa partita si salva sul dispositivo.');
  if(installEvent)btn('Installa sul telefono',async()=>{await installEvent.prompt();installEvent=null;back()},true);
  else if(!matchMedia('(display-mode: standalone)').matches)el('p','Su Android apri il menu di Chrome e scegli “Aggiungi a schermata Home” o “Installa app”.');
  btn('Importa un mazzo privato',choose);btn('Torna al tavolo',back,true)
 }
}
async function share(){
 if(!hosted){solo();return}
 if(guest){
  dialog('guest','Giocatore '+who);el('p','Giocate sullo stesso tavolo. La prima tessera può sceglierla uno e la seconda l’altro.');
  btn('Mostra il tavolo sulla TV',()=>{back();cmd(6)},true);btn('Solitario offline e mazzi',solo);return
 }
 dialog('share','Giochiamo insieme');el('p','Connettiti allo stesso Wi-Fi e inquadra il QR con uno o due telefoni.');
 try{
  roomLink=await (await req('share',true)).text();if(screen!=='share')return;
  picture('room.svg?v='+Date.now(),'qr');el('strong',online+' / 2 telefoni connessi').id='joined';
  btn('Mostra il tavolo',back,true);btn('Chiudi la stanza',async()=>{await req('stop',true);roomLink='';back();toast('Stanza chiusa',1800)});
  $('body').querySelector('button').focus({preventScroll:true})
 }catch{el('p','Attiva il Wi-Fi di casa e riprova.');btn('Riprova',share)}
}
function menu(){
 dialog('menu','Mahjong Lion');btn('Nuova partita',levels,true);btn('Cambia mazzo',themes);
 if(hosted)btn('Tavolo condiviso',share);btn('Solitario offline',solo);
 btn(sound?'Suoni · attivi':'Suoni · spenti',()=>{sound=!sound;store('sound',sound);back();if(sound){unlock();ring(1)}});
 btn('Come si gioca',help)
}
function keyPress(k){
 if(!engine)return;
 if(k==='Escape'||k==='Backspace'){if(screen)back();else menu();return}
 if(screen){
  let b=buttons('#body button,#body a,#close').filter(x=>!x.disabled),idx=b.indexOf(document.activeElement);
  if(k==='Enter'){(b[idx]||b[1]||b[0]).click();return}
  let down=k==='ArrowDown'||k==='ArrowRight';b[(idx+(down?1:-1)+b.length)%b.length]?.focus();return;
 }
 const list=buttons('#joint,#menu,#board .tile:not(.lock),footer button').filter(b=>!b.disabled);
 let src=document.querySelector('.focused')||list.find(b=>b===document.activeElement)||list.find(b=>b.classList.contains('tile'))||list[0];
 if(k==='Enter'){src.click();return}
 const at=e=>{let b=e.getBoundingClientRect();return[b.x+b.width/2,b.y+b.height/2]};
 let [x,y]=at(src),best=1e9,next=null;
 for(let e of list){let [a,b]=at(e),dx=a-x,dy=b-y;
  let [u,v]=k==='ArrowUp'?[-dy,dx]:k==='ArrowDown'?[dy,dx]:k==='ArrowLeft'?[-dx,dy]:[dx,dy];
  if(u>2&&u+Math.abs(v)*1.95<best){best=u+Math.abs(v)*1.95;next=e}}
 if(next){buttons('.focused').forEach(e=>e.classList.remove('focused'));focusId=next.classList.contains('tile')?+next.id.slice(1):-1;next.classList.add('focused');next.focus({preventScroll:true})}
}
window.nativeBack=()=>{if(screen)back();else{dialog('exit','Chiudere la partita?');btn('Continua',back,true);btn('Esci',()=>{if(hosted&&window.LionApp)LionApp.finish()})}};
window.addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Escape','Backspace','Enter'].includes(e.key)){e.preventDefault();unlock();keyPress(e.key)}});
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e});
async function boot(){
 const buffer=Uint8Array.from(atob(wasmCode),c=>c.charCodeAt(0));
 engine=(await WebAssembly.instantiate(buffer,{})).instance.exports;
 $('undo').onclick=()=>cmd(1);$('mix').onclick=()=>cmd(2);$('hint').onclick=()=>cmd(5);$('menu').onclick=menu;$('brand').onclick=help;$('decks').onclick=themes;$('joint').onclick=share;
 if(hosted){
  let priv=await (await req('Lion.lion')).json();
  if(!valid(priv))throw Error('deck');decks=collection(priv);custom=true;
  await sync();setInterval(()=>{if(!document.hidden)sync()},145);
  if(tv)share();
 }else{
  let pack=get('custom',null);if(valid(pack)){custom=true;decks=collection(pack)}
  let save=get('partita',null);seed=save?.seed||rnd();let initial=save?(save.start??0):3;start=initial;engine.init(seed,1,initial);
  if(save?.actions)for(let a of save.actions)apply(...a,true);
  draw();if(!read(1))win();else if(location.hash==="#mazzi"){solo();history.replaceState(null,"",location.pathname)}
  if('serviceWorker'in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>toast('Gioco disponibile solo con rete. Riprova il salvataggio offline.',5000))
 }
}
boot().catch(err=>{toast('Non riesco ad aprire il tavolo. Ricarica la pagina.');console.error(String(err))})

