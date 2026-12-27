import { mountMotion } from './motion.js?v=31';
const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const score = $('#score'), motion = $('#motion'), field = $('#field'), calm = matchMedia('(prefers-reduced-motion: reduce)');
let effects, garden, paused=calm.matches, hero, lab, scene, form=0, service=0, toastTimer;
function notify(message){
 $('#status').textContent=message;
 clearTimeout(toastTimer);
 toastTimer=setTimeout(()=>$('#status').textContent='',3500);
}
function setIcon(node,name){
 node.querySelector('use').setAttribute('href','#'+name);
}
function setMotion(next){
 paused=next;
 document.documentElement.classList.toggle('frozen', paused);
 for(const button of [motion,$('#freeze'),$('#still')]){
  button.setAttribute('aria-label',paused?'Play animations':'Pause animations');
  setIcon(button,paused?'play':'pause');
 }
 for(const app of [hero,lab,scene,effects,garden])app?.setPaused(paused);
 if(lab)select(service);
}
setMotion(paused);
motion.onclick=$('#still').onclick=$('#freeze').onclick=()=>setMotion(!paused);
calm.addEventListener('change',()=>setMotion(calm.matches));
function showForm(i){
 form=(i+3)%3;
 $('#number').textContent='0'+(form+1);
 $('#form').textContent=['Helix','Orbit','Bloom'][form];
 hero?.setMode(form);
 effects?.form(form);
 if(!$('.art').classList.contains('live'))showStill();
}
function showStill(){
 $('.still').src='./media/hero'+(form||'')+'.webp';
}
$('#prev').onclick=()=>showForm(form-1);
$('#next').onclick=()=>showForm(form+1);
function live(on){
 $('.art').classList.toggle('live',on);
 $('.hint').hidden=!on;
 if(!on)showStill();
}
field.addEventListener('webglcontextlost',()=>live(false));
field.addEventListener('webglcontextrestored',()=>live(true));
const canRender = !!window.WebGL2RenderingContext && !!field.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance'});
if(canRender){
 import('./hero.js?v=32').then(({mountHero})=>{
  hero=mountHero(field,{paused,getPulse:pulse});
  if(hero){hero.setMode(form);live(true)}
 }).catch(()=>live(false));
}
const nav=$('#nav'),menu=$('#menu');
function navOpen(on){nav.classList.toggle('shown',on);menu.setAttribute('aria-expanded',String(on))}
menu.onclick=()=>navOpen(menu.getAttribute('aria-expanded')!=='true');
document.addEventListener('click',event=>{if(!menu.contains(event.target))navOpen(false)});
const choices=all('.accord button');
function select(i){
 service=i;
 choices.forEach((btn,j)=>{
  btn.setAttribute('aria-expanded',String(j===i));
  btn.setAttribute('aria-disabled',String(j===i));
  document.getElementById(btn.getAttribute('aria-controls')).hidden=j!==i;
 });
 const label=['Kinetic type','Digital storefront','Sound waves'][i];
 $('#sample').setAttribute('aria-label',label+' interactive study');
 $('#sample').dataset.mode=i;
 $('#study').textContent='0'+(i+1)+' / '+label;
 $('#edit-type').hidden=i!==0;
 $('#study-hint').textContent=i===1?'Tap to change lamp':paused?'Still frame':matchMedia('(pointer:coarse)').matches?'Touch to shape':'Move your pointer';
 lab?.setMode(i);
}
const brand=$('#custom'),swatches=all('.swatches button');
let swatch=0;
function personalize(){
 lab?.personalize(brand.value.trim(),swatches[swatch].dataset.color);
}
swatches.forEach((btn,i)=>btn.onclick=()=>{
 swatch=i;
 swatches.forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)));
 personalize();
});
brand.oninput=personalize;
brand.onkeydown=e=>{if(e.key==='Enter')brand.blur()};
choices.forEach((btn,i)=>btn.onclick=()=>{
 if(i===service)return;
 effects?.study(i);
 select(i);
 if(innerWidth<=850){
  const figure=$('.samples');
  const bottom=btn.getBoundingClientRect().bottom;
  const y=Math.max(figure.getBoundingClientRect().top-20,bottom-innerHeight+125);
  if(y<0)scrollBy({top:y,behavior:paused?'instant':'smooth'});
 }
});
select(0);
import('./lab.js').then(({mountLab})=>{lab=mountLab($('#sample'),{paused});lab.setMode(service);personalize()});
const brief=$('#brief'),note=$('#note'),topics=all('.topics button');
const notes=[
 'Hi Ahmed, I’d like a free sketch of the opening shot for a short video. What can I send you to get started?',
 'Hi Ahmed, I’d like a free sketch of the first screen of a mobile page for my business. What details would you need?',
 'Hi Ahmed, I’m interested in music or sound design for a video. Can we discuss the mood and get a quote?'
];
let subject=0;
function links(){
 notes[subject]=note.value;
 const body=encodeURIComponent(note.value.trim());
 const headline=['Short video sketch','Website sketch','Music and sound enquiry'][subject];
 $('#chat').href='https://wa.me/923460645972?text='+body;
 $('#email').href='mailto:ahmedeafzal645@gmail.com?subject='+encodeURIComponent(headline)+'&body='+body;
}
function pick(i){
 subject=i;
 topics.forEach((button,k)=>button.setAttribute('aria-pressed',String(k===subject)));
 note.value=notes[i];links();
}
for(const anchor of all('[data-brief]'))anchor.addEventListener('click',event=>{
 if(!brief.showModal || event.metaKey||event.ctrlKey||event.shiftKey)return;
 event.preventDefault();
 pick(anchor.classList.contains('round-start')?service:Number(anchor.dataset.brief));brief.showModal();
});
topics.forEach((button,i)=>button.onclick=()=>pick(i));
note.oninput=links;
$('#close').onclick=()=>brief.close();
brief.onclick=e=>{if(e.target===brief){let r=brief.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)brief.close()}};
$('.copy').onclick=async()=>{
 try{await navigator.clipboard.writeText('ahmedeafzal645@gmail.com');notify('Email address copied.')}
 catch{const range=document.createRange();range.selectNodeContents($('.channels a'));getSelection().removeAllRanges();getSelection().addRange(range);notify('Address selected. Copy it to your clipboard.')}
};
// A small set of line studies echoes the geometry at the top of the page.
function diagram(id,shape,n){
 $(id).innerHTML=Array.from({length:n},(_,i)=>'<g style="animation-delay:-'+(i*.35)+'s">'+shape(i)+'</g>').join('');
}
diagram('#sheets',i=>'<path d="M'+(10+i*2.5)+' '+(22+i*2.1)+'l37 -15 27 18 -37 15z"/>',8);
diagram('#lines',i=>'<path d="M10 54 Q30 '+(-8+i*6)+' 46 36 T83 21" transform="translate(0 '+(i-5)*1.8+')"/>',11);
diagram('#loop',i=>'<ellipse cx="46" cy="38" rx="14" ry="32" transform="rotate('+i*14+' 46 38)"/>',13);
const peaks=[0.189, 0.149, 0.081, 0.069, 0.172, 0.172, 0.108, 0.04, 0.255, 0.157, 0.101, 0.15, 0.071, 0.077, 0.056, 0.088, 0.055, 0.059, 0.054, 0.059, 0.219, 0.17, 0.169, 0.094, 0.099, 0.207, 0.151, 0.137, 0.131, 0.212, 0.157, 0.111, 0.097, 0.079, 0.085, 0.069, 0.054, 0.149, 0.108, 0.058, 0.054, 0.127, 0.103, 0.28, 0.846, 0.802, 0.887, 0.797, 0.668, 0.711, 0.825, 0.619, 0.6, 0.584, 0.597, 0.791, 0.564, 0.658, 0.491, 0.448, 0.451, 0.682, 0.502, 0.389, 0.413, 0.681, 0.821, 0.852, 0.796, 0.59, 0.616, 0.876, 0.866, 0.812, 0.736, 0.699, 0.68, 0.822, 0.502, 0.671, 0.426, 0.464, 0.751, 0.815, 0.687, 0.574, 0.581, 0.502, 0.602, 0.813, 0.659, 0.604, 0.412, 0.829, 0.744, 0.835, 0.678, 0.644, 0.636, 0.737, 0.788, 0.671, 0.71, 0.514, 0.521, 0.498, 0.743, 0.551, 0.528, 0.58, 0.694, 0.853, 0.731, 1.0, 0.892, 0.967, 0.856, 0.895, 0.709, 0.74, 0.733, 0.674, 0.813, 0.568, 0.673, 0.504, 0.519, 0.485, 0.803, 0.545, 0.553, 0.54, 0.482];

let ctx,analyser,data,source,bass,tone,feedback,send,delay,output;
const controls=all('.mix input');
score.volume=.42;
function startEngine(){
 if(ctx)return;
 const Context=window.AudioContext||window.webkitAudioContext;
 if(!Context)return;
 ctx=new Context();
 bass=ctx.createBiquadFilter();bass.type='lowshelf';bass.frequency.value=165;
 tone=ctx.createBiquadFilter();tone.type='lowpass';tone.Q.value=-1;
 delay=ctx.createDelay();delay.delayTime.value=.375;
 feedback=ctx.createGain();feedback.gain.value=.37;
 send=ctx.createGain();send.gain.value=0;
 output=ctx.createDynamicsCompressor();output.threshold.value=-12;output.knee.value=12;output.ratio.value=5;
 analyser=ctx.createAnalyser();analyser.fftSize=512;analyser.smoothingTimeConstant=.68;
 data=new Uint8Array(analyser.frequencyBinCount);
 source=ctx.createMediaElementSource(score);
 source.connect(bass).connect(tone).connect(output);
 tone.connect(send).connect(delay).connect(feedback).connect(delay);
 delay.connect(output);output.connect(analyser).connect(ctx.destination);
 mix();
}
function mix(){
 const [b,t,e]=controls.map(c=>Number(c.value));
 controls.forEach((el,i)=>{
  const value=Number(el.value);
  el.style.setProperty('--progress',100*(value-el.min)/(el.max-el.min)+'%');
  el.previousElementSibling.value=i?value+'%':(value>0?'+':'')+value+' dB';
 });
 if(bass){
  bass.gain.setTargetAtTime(b,ctx.currentTime,.025);
  tone.frequency.setTargetAtTime(Math.min(ctx.sampleRate*.48,300*Math.pow(70,t/100)),ctx.currentTime,.025);
  send.gain.setTargetAtTime(e*.007,ctx.currentTime,.03);
 }
 scene?.setMix(b/12,t/100,e/100);
}
controls.forEach(c=>c.oninput=mix);
$('#reset').onclick=()=>{controls.forEach(el=>el.value=el.defaultValue);mix()};
mix();
function pulse(){
 if(score.paused)return 0;
 if(!analyser)return peaks[Math.floor(score.currentTime/.24)]||0;
 analyser.getByteFrequencyData(data);
 return Math.min(1,(data[1]*.35+data[2]*.3+data[3]*.25+data[4]*.10)/235);
}
const wave=$('#wave'),wctx=wave.getContext('2d');
function paintWave(){
 const w=wave.width,h=wave.height,n=Math.floor(w/(devicePixelRatio*5))||1;
 const k=score.currentTime/32;
 for(let i=0;i<n;i++){
  const level=peaks[Math.round(i/n*(peaks.length-1))],v=Math.max(.08,level)*h;
  wctx.fillStyle=i/n<k?'#ff5827':'#f6f4edc2';wctx.fillRect(i*w/n,(h-v)/2,w/n*.49,v);
 }
}
new ResizeObserver(()=>{wave.width=wave.clientWidth*devicePixelRatio;wave.height=wave.clientHeight*devicePixelRatio;paintWave()}).observe(wave);
const seek=$('#seek');
function trackTime(){
 const s=score.currentTime;
 seek.value=s;$('#elapsed').textContent='0:'+String(Math.floor(s)).padStart(2,'0');
 wctx.clearRect(0,0,wave.width,wave.height);paintWave();
}
seek.oninput=()=>{
 if(score.networkState===score.NETWORK_IDLE&&!score.readyState)score.preload='auto';
 score.currentTime=Number(seek.value);
 trackTime();
};
score.ontimeupdate=trackTime;
const quiet=$('#quiet');
function showQuiet(){
 quiet.hidden=score.paused||$('.sound').getBoundingClientRect().bottom>0||$('.player').classList.contains('big')||
  ($('#listen').getBoundingClientRect().top>0&&$('#listen').getBoundingClientRect().bottom<innerHeight);
}
const soundObserver=new IntersectionObserver(showQuiet,{threshold:[0,1]});
soundObserver.observe($('.sound'));soundObserver.observe($('#listen'));
function playing(){
 showQuiet();
 const on=!score.paused;
 all('[data-audio]').forEach(button=>button.setAttribute('aria-pressed',String(on)));
 $('.sound span:last-child').textContent=on?'Sound on':'Sound off';
 $('#listen').setAttribute('aria-label',on?'Pause Drift':'Play Drift');
 setIcon($('#listen'),on?'pause':'play');
 $('.film-bar').classList.toggle('on',on);
}
// Request native playback before connecting the mixer. Some browsers allow
// the media element to autoplay while keeping Web Audio suspended until input.
let autoPending=true;
function enableMixer(){
 try{startEngine();ctx?.resume().catch(()=>{});}catch{notify('Audio effects are unavailable in this browser.')}
}
function play(){
 autoPending=false;
 if(!score.paused){score.pause();return}
 enableMixer();
 score.play().catch(e=>{if(e.name!=='AbortError')notify('Playback couldn’t start. Tap play to try again.')});
}
all('[data-audio]').forEach(button=>button.onclick=play);
score.onpause=score.onplay=playing;
score.addEventListener('playing',()=>{autoPending=false;playing()});
function unlock(e){
 if(!e.isTrusted||e.target.closest?.('[data-audio]')||e.metaKey||e.ctrlKey||e.altKey)return;
 if(e.type==='keydown'&&['Escape','Shift','Tab','Control','Alt','Meta'].includes(e.key))return;
 if(!score.paused||autoPending){
  enableMixer();
  if(score.paused&&autoPending)score.play().catch(()=>{});
 }
 if(!autoPending||!score.paused){
  for(const name of gestures)document.removeEventListener(name,unlock,true);
 }
}
const gestures=['click','keydown','pointerup'];
for(const name of gestures)document.addEventListener(name,unlock,true);
score.play().catch(()=>{if(score.paused)playing()});
const player=$('.player'),expand=$('#expand');
function full(on){
 player.classList.toggle('big',on);
 effects?.fullscreen(on);
 garden?.fullscreen(on);showQuiet();
 expand.setAttribute('aria-pressed',String(on));
 expand.setAttribute('aria-label',on?'Exit expanded view':'Expand visual');
 expand.querySelector('path').setAttribute('d',on?'M9 4v5H4m16 0h-5V4M4 15h5v5m6 0v-5h5':'M4 9V4h5M15 4h5v5m0 6v5h-5m-6 0H4v-5');
 for(const el of all('header,.hero,#services,.studio-top,#garden,#about,footer,.skip'))el.inert=on;
 if(!on)requestAnimationFrame(()=>expand.focus({preventScroll:true}));
}
expand.onclick=()=>full(!player.classList.contains('big'));
document.addEventListener('keydown',event=>{
 if(event.key!=='Escape')return;
 if(player.classList.contains('big'))full(false);
 if(nav.classList.contains('shown')){navOpen(false);menu.focus()}
});
const worlds=['Eclipse','Gravity','Flux'];
let world=0;
function look(next){
 effects?.transition(scene, next>world);
 world=(next+worlds.length)%worlds.length;
 const cinema=$('.cinema');
 cinema.dataset.world=world;
 $('#world').lastChild.nodeValue='0'+(world+1)+' / '+worlds[world];
 scene?.setWorld(world);
}
$('#prior').onclick=()=>look(world-1);
$('#following').onclick=()=>look(world+1);
const preload=new IntersectionObserver(([entry])=>{
 if(!entry.isIntersecting)return;
 preload.disconnect();
 if(canRender)import('./drift.js?v=31').then(({mountDrift})=>{
  scene=mountDrift($('#horizon'),{paused,pulse});
  scene.setWorld?.(world);
  mix();
 }).catch(()=>$('#horizon').hidden=true);
},{rootMargin:'400px'});
preload.observe(player);
effects=mountMotion({pulse,paused});

const gardenPreload=new IntersectionObserver(([entry])=>{
 if(!entry.isIntersecting)return;
 gardenPreload.disconnect();
 import('./garden.js?v=32').then(({mountGarden})=>{
  garden=mountGarden($('#dust'),{pulse,paused,canRender,expanded:player.classList.contains('big')});
 }).catch(error=>{console.error(error);$('#garden').hidden=true});
},{rootMargin:'640px'});
gardenPreload.observe($('#garden'));
