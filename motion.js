const $=s=>document.querySelector(s);
const tau=Math.PI*2, {sin,cos}=Math, limit=x=>Math.min(1,Math.max(0,x));
const ease='cubic-bezier(.17,.78,.18,1)';
const colors=['255,128,64','189,144,255','94,235,206'];

// A fixed star map keeps the sky stable across resizes and reduced-motion frames.
let seed=935;
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const dust=Array.from({length:540},()=>[rand(),rand(),rand(),rand()*tau]);
function sparks(c,w,h,t,tone,dx,dy){
 const count=Math.min(dust.length,Math.floor(w*h/2750));
 for(let i=0;i<count;i++){
  const [u,v,d,p]=dust[i],s=.46+1.48*d*d;
  const x=u*w+dx*d+10*sin(t*.16+p),y=v*h+dy*d+12*cos(t*.17+p);
  c.fillStyle=i%4?'#ffe5ce':'rgb('+tone+')';
  c.globalAlpha=(.35+.25*sin(p+t*(.35+d)))*(.32+.68*d);
  c.fillRect(x,y,s,s);
  if(i%37===0){
   c.fillRect(x-3.5,y,8,.7); c.fillRect(x,y-3.5,.7,8);
  }
 }
 c.globalAlpha=1;
}
function glint(c,x,y,r,tone){
 const glow=c.createRadialGradient(x,y,0,x,y,r);
 glow.addColorStop(0,'#fffdeb');glow.addColorStop(.1,'rgba('+tone+',.92)');
 glow.addColorStop(.28,'rgba('+tone+',.27)');glow.addColorStop(1,'rgba('+tone+',0)');
 c.fillStyle=glow;c.fillRect(x-r,y-r,2*r,2*r);
 c.fillStyle='#fff1d5';c.fillRect(x-.45*r,y-.45,r*.9,.9);c.fillRect(x-.45,y-.3*r,.9,.6*r);
}
function orbit({c,w,h,cx,cy,r},{t,px,py,amp,scroll,tone}){
 const phone=w<=850;
 const x=cx+px*r*.055,y=cy+py*r*.045+scroll*h*.12;
 sparks(c,w,h,t,tone,px*32,py*23+scroll*80);
 c.save();
 c.translate(x,y);
 c.rotate(.07*sin(t*.21)-scroll*.21);
 const radius=r*(1.03+amp*.02);
 c.strokeStyle='rgba('+tone+',.51)';c.lineWidth=.85;
 for(const scale of [1,1.045,1.37]){
  c.beginPath();c.arc(0,0,radius*scale,0,tau);c.stroke();
  c.strokeStyle='rgba('+tone+',.18)';
 }
 c.rotate(t*.032+px*.08);
 c.strokeStyle='rgba('+tone+',.66)';
 c.beginPath();
 for(let i=0;i<180;i++){
  const a=tau*i/180,k=i%15===0?.042:i%5===0?.022:.009;
  c.moveTo(cos(a)*radius*1.025,sin(a)*radius*1.025);
  c.lineTo(cos(a)*radius*(1.025+k),sin(a)*radius*(1.025+k));
 }
 c.stroke();
 for(let i=0;i<4;i++){
  const a=i*1.6+.22+t*(i%2?.086:-.062),rad=radius*(i%2?1.37:1);
  const X=cos(a)*rad,Y=sin(a)*rad;
  glint(c,X,Y,Math.max(10,r*.054),tone);
 }
 c.restore();
 // Fine threads converge at the sculpture and fan out to both edges.
 const sweep=(u,f)=>{
  const drift=.17*sin(t*.39+f*1.8+u*6)+.22*cos(6*u+f*2.5+t*.24);
  const wave=.14*sin(5*u+t*.45+f*2.7)+drift*.38;
  const rise=phone?.61:.82;
  return y+r*(wave+(.65-u)*rise+.28*sin(u*5.78+.14*t)-.23+f*(.44+.31*cos(6*u+t*.28))+amp*.075*sin(10*u+f*3));
 };
 const light=c.createLinearGradient(0,0,w,0);
 for(const [stop,a] of (phone?[[0,.82],[.46,.32],[1,.94]]:[[0,.27],[.18,.07],[.38,.28],[.53,.85],[.74,.38],[1,.94]])){
  light.addColorStop(stop,'rgba('+tone+','+a+')');
 }
 c.strokeStyle=light;
 const n=phone?30:46;
 for(let i=0;i<=n;i++){
  const f=i/n-.5;
  c.beginPath();c.moveTo(0,sweep(0,f));
  for(let k=1;k<=86;k++)c.lineTo(k*w/86,sweep(k/86,f));
  c.lineWidth=i%10===0?1.2:.78;
  c.globalAlpha=i%10===0?.94:.35+.21*sin(i*.16+t*.3);
  c.stroke();
 }
 c.globalAlpha=1;
 for(let i=0;i<9;i++){
  const f=(i%5)*.2-.5,u=(t*(.023+.004*(i%3))+i*.117+.04)%1;
  c.globalAlpha=phone?.9:limit((u-.18)*4+.12);
  glint(c,w*u,sweep(u,f),Math.max(9,r*(i%3?.034:.074)),tone);
 }
 c.globalAlpha=1;
}
function waves({c,w,h,key},{t,amp,px,py}){
 const paper=key==='print',studio=key==='spectrum',small=w<=850;
 const mid=paper?.38:studio?.83:small?.405:.53;
 const reach=paper?.38:studio?.47:.19;
 const bands=paper?45:54;
 const gradient=c.createLinearGradient(0,0,w,0);
 const palette=paper?['#d77233','#de8060','#cc4c20']:studio?['#fb4920','#ffb38a','#ac86ff']:['#ff6124','#e98fd5','#9465f8'];
 palette.forEach((col,i)=>gradient.addColorStop(i*.5,col));
 if(!paper)sparks(c,w,h,t,'255,159,124',px*16,py*12);
 c.strokeStyle=gradient;
 const sweep=(u,f)=>{
  const angle=t*(paper?.18:.45)+px*.35;
  const cross=sin(u*6.2+angle+f*1.7);
  const signal=sin(u*11-angle*.79+2.9*f)*.3+cross*.6;
  const envelope=.6+.4*cos(5*u-angle);
  const swell=studio?amp*.46:.08*amp;
  const bend=paper?.22-.45*u:studio?.04*sin(u*4):.07*cos(6*u+.7);
  return h*(mid+bend+reach*(signal*(.32+envelope*(.47+swell))+f*(.32+envelope*.86)+py*.05));
 };
 for(let i=0;i<=bands;i++){
  const f=i/bands-.5;
  c.beginPath();
  for(let j=0;j<=96;j++){
   const u=j/96;
   c.lineTo(w*u,sweep(u,f));
  }
  c.lineWidth=paper?.72:.9;
  c.globalAlpha=paper?.22:((i%12===0?.77:.46)+amp*.14)*(.82+.18*sin(i*.28+t));
  c.stroke();
 }
 c.globalAlpha=1;
 if(!paper)for(let j=0;j<6;j++){
  const u=(j*.173+.036*t)%1;glint(c,u*w,sweep(u,j/6-.5),7+7*amp,'255,159,124');
 }
}
function ripples({c,w,h,r,cx,cy},{t,px,py,amp}){
 c.save();
 c.translate(cx,cy);
 c.rotate(-.47+.1*sin(t*.23));
 const grad=c.createRadialGradient(0,0,r,0,0,w*.59);
 grad.addColorStop(0,'#4a1504a1');grad.addColorStop(.54,'#6b240c48');grad.addColorStop(1,'#ad2d0b00');
 c.strokeStyle=grad;
 for(let i=0;i<58;i++){
  const phase=(i+t*1.68)%58,q=phase/58;
  const d=r*1.12+w*.48*q;
  c.globalAlpha=limit(phase*.7)*limit((58-phase)*.21);c.lineWidth=.9;
  c.beginPath();
  c.ellipse(q*w*(px*.045-.16),q*w*(py*.03-.09),d*(1+.23*q),d*(1-.32*q),.54*sin(t*.4+q*5)*q+amp*.08,0,tau);
  c.stroke();
 }
 c.restore();
}

export function mountMotion({pulse,paused}){
 const stamp=new URLSearchParams(location.search).get('t');
 const fixed=stamp!==null&&Number.isFinite(+stamp);
 let expanded=false;
 let t=fixed?+stamp:0,last=0,frame=0,amp=0,px=0,py=0,mx=0,my=0,scroll=0,tone=colors[0];
 const opening=$('.opening'),art=$('.art'),reel=$('.reel');
 const strip=reel.firstElementChild;
 reel.append(strip.cloneNode(true),strip.cloneNode(true));
 const reduce=()=>paused||fixed;
 const layers=['sky','print','spectrum','weave','ripples'].map(key=>{
  const canvas=$('.'+key),c=canvas.getContext('2d');
  return {key,canvas,c,draw:key==='sky'?orbit:key==='ripples'?ripples:waves};
 });
 function paint(layer){
  const {c,w,h}=layer;
  if(!w||!h)return;
  c.clearRect(0,0,w,h);
  layer.draw(layer,{t,px,py,amp,scroll,tone});
 }
 function measure(layer){
  const {canvas,c,key}=layer,box=canvas.getBoundingClientRect();
  const w=box.width,h=box.height;
  if(!(w*h))return;
  const scale=Math.min(1.65,devicePixelRatio,Math.sqrt(1550000/(w*h)));
  canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
  c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
  Object.assign(layer,{w,h});
  const target=key==='sky'?art:key==='ripples'?$('.round-start'):null;
  if(target){
   const b=target.getBoundingClientRect();
   layer.cx=b.left-box.left+b.width*.5;layer.cy=b.top-box.top+b.height*.5;layer.r=target.offsetWidth*.5;
  }
  if(layer.visible)paint(layer);
 }
 function request(){
  if(!expanded&&!frame&&!reduce()&&!document.hidden&&layers.some(l=>l.visible))frame=requestAnimationFrame(tick);
 }
 function tick(now){
  frame=0;
  if(expanded||reduce()||document.hidden)return;
  if(!last||now-last>=32){
   if(last)t+=Math.min(.085,(now-last)/1000);
   last=now;
   px+=(mx-px)*.09;py+=(my-py)*.09;amp+=(pulse()-amp)*.29;
   for(const l of layers)if(l.visible)paint(l);
  }
  request();
 }
 const visibility=new IntersectionObserver(entries=>{
  for(const e of entries){
   const layer=layers.find(l=>l.canvas===e.target);
   layer.visible=e.isIntersecting;
   if(layer.visible)paint(layer);
  }
  request();
 },{rootMargin:'60px'});
 const resize=new ResizeObserver(entries=>{
  for(const e of entries)measure(layers.find(l=>l.canvas===e.target));
  follow();
 });
 layers.forEach(l=>{resize.observe(l.canvas);visibility.observe(l.canvas)});
 document.fonts.ready.then(()=>layers.forEach(measure));
 addEventListener('pointermove',e=>{mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5},{passive:true});
 document.addEventListener('visibilitychange',()=>{last=0;request()});
 function follow(){
  const h=opening.offsetHeight;
  const p=reduce()?0:limit(scrollY/h);
  if(p!==scroll){
   scroll=p;
   art.style.setProperty('--lift',scroll*16+'%');
   art.style.setProperty('--twist',scroll*28+'deg');
   art.style.setProperty('--zoom',1+scroll*.17);
  }
  const offset=reduce()?0:Math.max(-260,Math.min(260,(h-scrollY-innerHeight*.6)*.24));
  reel.style.transform='translateX('+(-280+offset)+'px)';
 }
 addEventListener('scroll',follow,{passive:true});
 follow();

 const animations=new Set();
 function play(node,frames,duration,delay=0){
  if(reduce()||!node.animate)return;
  const a=node.animate(frames,{duration,easing:ease,delay,fill:'backwards'});
  animations.add(a);
  a.onfinish=a.oncancel=()=>animations.delete(a);
  return a;
 }
 const rise=[{opacity:0,translate:'0 30px'},{opacity:1,translate:'0 0'}];
 const uncover=[{clipPath:'inset(-12% -12% 104%)',translate:'0 .54em'},{clipPath:'inset(-12% -12% -14%)',translate:'0 0'}];
 if(!reduce()){
  const title=innerWidth>850?document.querySelectorAll('h1 span'):[$('h1')];
  title.forEach((el,i)=>play(el,uncover,980,i*105));
  play($('.available'),rise,720);play($('.pitch'),rise,900,210);
  art.querySelectorAll('canvas,img').forEach(el=>play(el,[{scale:'.7',rotate:'-22deg',opacity:.25},{scale:'1',rotate:'0deg',opacity:1}],1450));
  play($('.herobase'),rise,720,280);
  const reveal=new IntersectionObserver(entries=>{
   for(const e of entries)if(e.isIntersecting){
    const el=e.target;
    reveal.unobserve(el);
    if(el.matches('h2'))play(el,uncover,980);
    else if(el.matches('.sample-frame,.cinema')){
     play(el,[{clipPath:'inset(0 11% 0 11% round 42px)'},{clipPath:'inset(0 0 0 0 round 0px)'}],1120);
    }else if(el.matches('.round-start'))play(el,[{scale:'.6',rotate:'-62deg'},{scale:'1',rotate:'0deg'}],1050);
    else play(el,rise,860,el.matches('.steps article,.accord article')&&innerWidth>850?[...el.parentElement.children].indexOf(el)*95:55);
   }
  },{threshold:.08});
  document.querySelectorAll('main h2,footer h2,.headline p,.bio p,.sample-frame,.accord article,.cinema,.steps article,.round-start,.channels').forEach(el=>reveal.observe(el));
 }
 // Hold a real frame of the outgoing scene while the next one opens behind it.
 function curtain(host,source,forward,snapshot){
  host.querySelector('.shutter')?.remove();
  if(reduce()||!host.animate)return;
  const hold=document.createElement('canvas');
  hold.className='shutter';hold.setAttribute('aria-hidden','true');
  hold.width=source.width;hold.height=source.height;
  const ctx=hold.getContext('2d');
  if(snapshot){if(!snapshot.capture(ctx))return}
  else ctx.drawImage(source,0,0);
  host.append(hold);
  const shut=forward?'polygon(0 0,0 0,0 100%,0 100%)':'polygon(100% 0,100% 0,100% 100%,100% 100%)';
  const mid=forward?'polygon(0 0,43% 0,60% 100%,0 100%)':'polygon(40% 0,100% 0,100% 100%,57% 100%)';
  const a=play(hold,[{clipPath:'polygon(0 0,100% 0,100% 100%,0 100%)'},{clipPath:mid},{clipPath:shut}],790);
  a.finished.then(()=>hold.remove(),()=>hold.remove());
  play(source,[{transform:'scale(1.17)'},{transform:'scale(1)'}],930);
 }
 return {
  fullscreen(on){expanded=on;last=0;request()},
  setPaused(on){
   paused=on;last=0;
   if(on){for(const a of animations)a.finish();amp=0;px=py=0}
   follow();
   layers.forEach(l=>{if(l.visible)paint(l)});
   request();
  },
  form(id){
   opening.dataset.form=id;tone=colors[id];
   const layer=layers[0];if(layer.visible)paint(layer);
   play($('#form'),rise,490);
   play($('.sky'),[{scale:'1.07',opacity:.37},{scale:'1',opacity:1}],1170);
  },
  study(id){
   curtain($('.sample-frame'),$('#sample'),id>+$('#sample').dataset.mode);
   play(document.querySelectorAll('.detail')[id],rise,610);
  },
  transition(scene,forward){
   if(scene)curtain($('.cinema'),$('#horizon'),forward,scene);
   else play($('.cinema'),[{opacity:.4},{opacity:1}],630);
   play($('#world'),[{opacity:0,translate:'0 8px'},{opacity:1,translate:'0 0'}],530);
  }
 };
}
