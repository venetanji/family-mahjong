'use strict';
const $=s=>document.getElementById(s), buttons=s=>Array.from(document.querySelectorAll(s));
const tv=location.search==='?tv',guest=location.search==='?seat',android=tv||guest||location.search==='?app', hosted=android&&location.pathname.split('/').filter(Boolean).length===1 && /^[a-z0-9]{24}$/.test(location.pathname.split('/')[1])&&location.protocol==='http:';
const pages='https://venetanji.github.io/family-mahjong/';
const paths={undo:'M4 10h10a6 6 0 0 1 0 12h-2M10 4l-6 6 6 6',hint:'M9 19h6m-5 3h4m-5-6C9 13 5 13 5 8a7 7 0 0 1 14 0c0 5-4 5-4 8Z',mix:'M2 5h4c5 0 6 14 12 14h4m-4-4 4 4-4 4M2 19h4c2 0 3-2 4-4m4-8q2-2 4-2h4m-4-4 4 4-4 4',decks:'m2 7 10-5 10 5-10 5Zm0 5 10 5 10-5m-20 5 10 5 10-5',menu:'M3 5h18M3 12h18M3 19h18',joint:'M2 21v-2a6 6 0 0 1 12 0v2M12 7a4 4 0 1 0-8 0 4 4 0 1 0 8 0M16 4q6 4 0 7m1 3q5 1 5 7',install:'M12 3v12m-5-5 5 5 5-5M4 15v6h16v-6'};
const icon=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>';
for(let k of ['undo','hint','mix','decks','menu'])$(k).innerHTML=icon(k)+$(k).textContent;
$('lion').src=starter.images[0];let engine,seed=1,decks=[starter],historyLog=[],focusId=-1,who=0,online=0,screen='',sound=true,audio,installEvent,roomLink='',tips=[],fade,statusTimeout;
const rnd=()=>Math.floor(Math.random()*2147483645)+1;
const read=q=>engine.read(q),deck=()=>decks[read(6)%decks.length];
function store(k,v){try{localStorage.setItem('ml.'+k,JSON.stringify(v));return true}catch{return false}}
function get(k,d){try{return JSON.parse(localStorage.getItem('ml.'+k)??'null')??d}catch{return d}}
sound=get('sound',true);
function toast(t,ms=0){clearTimeout(statusTimeout);$('message').textContent=t;if(ms)statusTimeout=setTimeout(()=>toast(note()),ms)}
function note(){
 if(!read(1))return 'Tutte le coppie trovate!';
 if(read(8)===9999)return 'Nessuna coppia libera. Premi Mescola.';
 const i=read(2);
 if(i!==99)return (hosted&&read(3)>0?'Giocatore '+read(3)+' · ':'')+deck().names[tile(i).k]+' · Cerca il suo doppio';
 return hosted&&online?'Insieme · '+online+(online===1?' telefono connesso':' telefoni connessi'):'Abbina due tessere uguali con un lato libero';
}
function tile(i){let v=read(100+i);return {v,x:(v>>1&31)/2,y:(v>>6&31)/2,z:v>>11&3,k:v>>13&31,free:!!(v>>18)}}
function size(){
 if(!engine)return;let lev=read(5),cols=[6,9,8][lev],rows=[4,7,8][lev],box=$('field').getBoundingClientRect();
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
function draw(animate=false){
 size();let n=read(0),d=deck();
 $('score').textContent=((n/2-read(1))*100)+' punti';$('pairs').textContent=(n/2-read(1))+' / '+n/2;$('bar').firstChild.style.width=(100-read(1)*200/n)+'%';$('undo').disabled=!read(4);
 $('hint').disabled=!read(1);$('mix').disabled=!read(1);
 if(!hosted)$('joint').innerHTML=icon('install')+'Solitario';
 else $('joint').innerHTML=icon('joint')+(guest?'Insieme':online?online+' conness'+(online===1?'o':'i'):'Gioca in due');
 let avail=[];
 for(let i=0;i<96;i++){
  let a=tile(i),b=$('t'+i);
  if(!a.v){if(b){if(animate){b.removeAttribute('id');b.className='tile vanish';b.disabled=true;setTimeout(()=>b.remove(),360)}else b.remove()}continue}
  if(!b){b=document.createElement('button');b.id='t'+i;b.onclick=()=>cmd(0,i);b.appendChild(new Image());$('board').appendChild(b)}
  if(a.free)avail.push(i);
  b.className='tile'+(a.z?' upper':'')+(a.free?'':' lock')+(read(2)===i?' sel':'')+(tips.includes(i)?' tip':'');
  b.dataset.tier=a.z;b.dataset.owner=read(3);b.dataset.kind=a.k;b.style.zIndex=String(200+a.z*200-Math.floor(a.y)*10-i%9+(read(2)===i?600:0));b.style.setProperty('--x',a.x);b.style.setProperty('--y',a.y);b.style.setProperty('--z',a.z);
  b.setAttribute('aria-label',d.names[a.k]+(a.free?' libera':' coperta o bloccata'));b.setAttribute('aria-pressed',String(i===read(2)));
  let im=b.firstChild;im.alt='';im.draggable=false;if(im.dataset.n!==d.name+a.k){im.src=d.images[a.k];im.dataset.n=d.name+a.k}
 }
 if(!guest&&tv&&hosted&&$('veil').hidden&&avail.length&&!online){
  if(!$('t'+focusId)||!tile(focusId).free)focusId=avail[0];$('t'+focusId).classList.add('focused');
 }
 toast(note());
}
function back(){screen='';$('veil').hidden=true;$('body').replaceChildren();if(engine)draw()}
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
 nodes.sort((a,b)=>a.getBoundingClientRect().x-b.getBoundingClientRect().x);
 nodes.forEach((v,k)=>{
  let old=v.getBoundingClientRect(),clone=v.cloneNode(true),w=old.width,h=old.height;
  clone.removeAttribute('id');clone.className='tile flying';clone.style.cssText='position:fixed;left:'+old.x+'px;top:'+old.y+'px;width:'+w+'px;height:'+h+'px;z-index:1100;--foot:4px;--lift:6px;pointer-events:none';
  document.body.append(clone);v.remove();
  let dir=k?1:-1,tx=cx-old.x-w*.5,ty=cy-old.y-h*.5;
  let transform=(x,y,s,deg)=>'translate('+x+'px,'+y+'px) rotate('+deg+'deg) scale('+s+')';
  let anim=clone.animate([{transform:'none'},{transform:transform(tx+dir*1.3*w,ty-h*.3,1.1,dir*8),offset:.42},{transform:transform(tx+dir*.49*w,ty,1,0),offset:.7},{transform:transform(tx+dir*.75*w,ty-.21*h,.83,-dir*6),opacity:1,offset:.81},{transform:transform(tx+dir*.84*w,ty,.26,0),opacity:0}],{duration:540,easing:'ease-in-out'});
  anim.onfinish=()=>clone.remove()
 });
 setTimeout(()=>{for(let a=0;a<8;a++){let m=el('i','✦','spark',document.body);m.style.left=cx+'px';m.style.top=cy+'px';let d=a*Math.PI/4;m.animate([{transform:'scale(.4)'},{transform:'translate('+Math.sin(d)*95+'px,'+Math.cos(d)*86+'px) scale(1.2)',opacity:0}],390).onfinish=()=>m.remove()}},320)
}
function win(){dialog('won',hosted&&online?'Che bella squadra!':'Tavolo completato!');picture(starter.images[0],'badge');el('p','Tutte le '+read(0)/2+' coppie sono al loro posto.');btn('Ancora una partita',()=>cmd(4,read(5)),true);btn('Cambia tavolo',levels)}
function apply(op,n,p,silent=false){
 let first=read(2);let res=engine.act(op,n,p);historyLog.push([op,n,p]);if(silent)return;
 if(op===6){if(screen==='share')back();return}
 clearTimeout(fade);tips=[];
 if([5,6,7].includes(res))fly(first,n);
 if(op===5){let v=read(8);if(v!==9999){tips=[Math.floor(v/100),v%100];fade=setTimeout(()=>{tips=[];draw()},4700)}}
 if(res===11||res===10||screen==='won')back();
 draw([5,6,7].includes(res));if(res===2||res===13){let b=$('t'+n);b?.classList.add('bad');blocked(b,res===13?'Coperta da un’altra tessera':'Bloccata a destra e a sinistra')}
 
 if(res===5)toast(['Una coppia!','Ben fatto!','Eccole qui!'][read(1)%3],1000);
 if(res===6)setTimeout(()=>{if(!read(1))win()},850);if(res===9)toast('Tessere mescolate',1300);
 if(op===5&&tips.length)toast('Ecco una coppia libera',2600);
 if(res!==0)ring(res)
}
let busy=false,pending=[],participant=(Math.random().toString(36).slice(2)+'00000000').slice(0,12),begun=false,neterr=0;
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
  if(!begun||j.seed!==seed||j.from===0&&historyLog.length){seed=j.seed;engine.init(seed,1,0);historyLog=[]}
  let redraw=!begun||online!==j.n||neterr>0;
  neterr=0;who=j.p;online=j.n;
  for(let m of j.actions)apply(...m,!begun);
  if(redraw){draw();if(screen==='share'&&$('joined'))$('joined').textContent=online+' / 2 telefoni connessi';if(screen==='share'&&online===2)back()}
  if(!begun&&!read(1))win();begun=true;
 }catch(e){if(++neterr>=3)toast('Connessione interrotta. Controlla il Wi-Fi o inquadra il nuovo QR.')}
 finally{busy=false;if(pending.length)setTimeout(sync,0)}
}
function cmd(op,n=0){
 if(op!==0&&screen!=='share')back();
 if(hosted){if(!begun)return;if(pending.length<3)pending.push([op,n]);sync();return}
 apply(op,n,0);store('partita',{seed,actions:historyLog})
}
function levels(){
 dialog('levels','Scegli il tavolo');el('p','Comincia una nuova partita con le tessere che preferisci.');
 ['Piccolo · 12 coppie','Laguna · 36 coppie','Terrazza · 48 coppie'].forEach((t,i)=>btn(t,()=>cmd(4,i),i===read(5)))
}
function themes(){
 dialog('decks','Scegli le tessere');
 decks.forEach((d,i)=>{let b=btn('',()=>cmd(3,i),d===deck());b.classList.add('deck');for(let j of [0,1,2]){let im=el('img','','',b);im.src=d.images[j]}el('span',d.name,'',b)});
 if(!hosted){btn('Importa un mazzo privato',choose);if(decks.length>1)btn('Usa solo il mazzo base',()=>{store('custom',null);decks=[starter];cmd(3,0)})}
 if(guest)privateDownload()
}
const valid=pack=>Array.isArray(pack)&&pack.length>0&&pack.length<=3&&pack.every(d=>typeof d.name==='string'&&d.name.length<35&&Array.isArray(d.images)&&d.images.length===12&&d.images.every(im=>typeof im==='string'&&/^data:image\/webp;base64,[a-zA-Z0-9+/=]+$/.test(im))&&d.names.length===12&&d.names.every(n=>typeof n==='string'&&n.length<=36));
async function choose(){
 let f=document.createElement('input');f.type='file';f.accept='.lion,.json,application/json,application/octet-stream,*/*';
 f.onchange=async()=>{if(!f.files.length)return;try{
 let file=f.files[0];if(file.size>3500000)throw Error('file');let v=JSON.parse(await file.text());if(!valid(v))throw Error('format');
 if(!store('custom',v))throw Error('space');decks=v;cmd(3,0);toast('Mazzi salvati solo su questo telefono',3200)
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
function solo(){
 dialog('solo','Solitario offline');
 if(hosted){
  if(!guest){picture('install.svg','qr');el('p','Inquadra per installare il solitario dal browser.')}
  else{privateDownload();let a=el('a','Apri il solitario installabile ↗','btn yes');a.href=pages;a.target='_blank';a.rel='noopener noreferrer'}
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
 const list=buttons('#joint,#menu,.tile:not(.lock):not(.vanish),footer button').filter(b=>!b.disabled);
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
  if(!valid(priv))throw Error('deck');decks=priv;
  await sync();setInterval(()=>{if(!document.hidden)sync()},340);
  if(tv)share();
 }else{
  let pack=get('custom',null);if(valid(pack))decks=pack;
  let save=get('partita',null);seed=save?.seed||rnd();engine.init(seed,1,0);
  if(save?.actions)for(let a of save.actions)apply(...a,true);
  draw();if(!read(1))win();
  if('serviceWorker'in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>toast('Gioco disponibile solo con rete. Riprova il salvataggio offline.',5000))
 }
}
boot().catch(err=>{toast('Non riesco ad aprire il tavolo. Ricarica la pagina.');console.error(String(err))})

