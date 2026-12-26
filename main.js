const $=s=>document.querySelector(s), all=s=>document.querySelectorAll(s);
const sound=$('.sound'), music=$('#score'),info=$('#status');
const peaks=[0.189, 0.149, 0.081, 0.069, 0.172, 0.172, 0.108, 0.04, 0.255, 0.157, 0.101, 0.15, 0.071, 0.077, 0.056, 0.088, 0.055, 0.059, 0.054, 0.059, 0.219, 0.17, 0.169, 0.094, 0.099, 0.207, 0.151, 0.137, 0.131, 0.212, 0.157, 0.111, 0.097, 0.079, 0.085, 0.069, 0.054, 0.149, 0.108, 0.058, 0.054, 0.127, 0.103, 0.28, 0.846, 0.802, 0.887, 0.797, 0.668, 0.711, 0.825, 0.619, 0.6, 0.584, 0.597, 0.791, 0.564, 0.658, 0.491, 0.448, 0.451, 0.682, 0.502, 0.389, 0.413, 0.681, 0.821, 0.852, 0.796, 0.59, 0.616, 0.876, 0.866, 0.812, 0.736, 0.699, 0.68, 0.822, 0.502, 0.671, 0.426, 0.464, 0.751, 0.815, 0.687, 0.574, 0.581, 0.502, 0.602, 0.813, 0.659, 0.604, 0.412, 0.829, 0.744, 0.835, 0.678, 0.644, 0.636, 0.737, 0.788, 0.671, 0.71, 0.514, 0.521, 0.498, 0.743, 0.551, 0.528, 0.58, 0.694, 0.853, 0.731, 1.0, 0.892, 0.967, 0.856, 0.895, 0.709, 0.74, 0.733, 0.674, 0.813, 0.568, 0.673, 0.504, 0.519, 0.485, 0.803, 0.545, 0.553, 0.54, 0.482];
window.getPulse=()=>music.paused?0:peaks[Math.floor(music.currentTime/.24)]||0;
function setMusic(){
 const playing=!music.paused;
 sound.setAttribute('aria-pressed',String(playing));
 $('.sound span:last-child').textContent=playing?'Sound on':'Sound off';
}
music.onplay=music.onpause=music.onended=setMusic;
music.volume=.55;
sound.onclick=()=>{
 if(!music.paused){music.pause();return}
 music.play().catch(e=>{if(e.name!=='AbortError'){
  info.textContent='Sound couldn’t start. Please try again.';
  setTimeout(()=>info.textContent='',4000)
 }})
};
const calm=matchMedia('(prefers-reduced-motion: reduce)');
const pause=$('#motion');
window.pausedArt=calm.matches||new URLSearchParams(location.search).has('t');
function sync(){
 pause.setAttribute('aria-label',window.pausedArt?'Play animations':'Pause animations');
 pause.classList.toggle('stopped',window.pausedArt);
 document.documentElement.classList.toggle('frozen',window.pausedArt);
 document.dispatchEvent(new Event('motionchange'));
}
sync();
pause.onclick=()=>{window.pausedArt=!window.pausedArt;sync()};
calm.onchange=()=>{window.pausedArt=calm.matches;sync()};
const glow=new IntersectionObserver(entries=>{
 for(const e of entries)if(e.isIntersecting){e.target.classList.add('reveal');glow.unobserve(e.target)}
},{threshold:.13});
all('section h2,.bio p,footer .end,.contact-items').forEach(el=>glow.observe(el));
for(let i=0;i<24;i++){
 const p=document.createElementNS('http://www.w3.org/2000/svg','ellipse');
 p.setAttribute('rx',19);p.setAttribute('ry',41);
 p.setAttribute('cy',-54);p.setAttribute('stroke','currentColor');p.setAttribute('fill','none');
 p.setAttribute('stroke-width',2);p.setAttribute('transform','rotate('+15*i+') skewX(14)');
 $('#petals').append(p);
}
// A family of ruled surfaces, spun from a stack of reflective cross sections.
const el=$('#sculpture'),ctx=el.getContext('2d'), choices=[...all('#choices button')];
const {sin,cos,PI}=Math, tau=PI*2;
let mode=0,visible=false,frame,clock=0,then=0,mx=0,my=0,px=0,py=0;
const forms=[1,0,0];
function update(k){
 mode=k;
 choices.forEach((btn,i)=>{
  btn.setAttribute('aria-expanded',String(i===mode));
  btn.setAttribute('aria-disabled',String(i===mode));
  document.getElementById(btn.getAttribute('aria-controls')).hidden=i!==mode;
 });
 if(window.pausedArt){forms.forEach((v,i)=>forms[i]=+(i===mode));draw()}
 start()
}
choices.forEach((b,i)=>b.onclick=()=>update(i));
choices[0].setAttribute('aria-disabled','true');
function draw(){
 const w=el.width,h=el.height;
 if(!w||!h)return;
 const f=Math.min(w/2.5,h/2.18),t=clock*.57;
 ctx.setTransform(f,0,0,f,w/2,h/2);
 ctx.clearRect(-w/f,-h/f,w*2/f,h*2/f);
 const [a,b,c]=forms,spin=.48*sin(t*.69)+.09*t+.5*px;
 const light=ctx.createRadialGradient(0,0,0,0,0,1.13);
 light.addColorStop(0,'#fe490019');light.addColorStop(1,'#ff520000');
 ctx.fillStyle=light;ctx.fillRect(-1.15,-1.15,2.3,2.3);
 const rings=[];
 for(let i=0;i<92;i++){
  const p=i/92, u=p*tau, s=p*2-1, h1=u*3+t*.83,phi=u*2+t*.24;
  const r=.52+.211*cos(h1);
  const x=a*r*cos(phi)+b*(.64*s)+c*(.96*s);
  const y=a*r*sin(phi)+b*(.31*s+.145*sin(5*s+t))+c*(.175*sin(3*s+t));
  const z=a*.42*sin(h1)+b*.55*s+c*.09*cos(2.5*s+t);
  const ang=a*(phi+.82*sin(h1))+b*(s*1.55+t*.67)+c*.14*sin(t);
  const m=spin*a+b*-.48+c*-.08;
  const X=x*cos(m)-y*sin(m),Y=x*sin(m)+y*cos(m);
  const depth=1+.17*z;
  const width=(a*.228+b*.415+c*.029)*depth;
  const height=(a*(.18+.045*cos(h1))+b*.36+c*(.054+.55*Math.pow(.5+.5*cos(s*7+t*3+.8*sin(s*11-t)),1.8)*Math.pow(1-s*s,.63)+.1*getPulse()))*depth;
  rings.push([X+.21*z*px,Y+.27*z*py,z,ang+m,width,height,p]);
 }
 rings.sort((a,b)=>a[2]-b[2]);
 ctx.lineJoin='round';
 for(const [x,y,z,ang,rx,ry,p] of rings){
  ctx.save();ctx.translate(x,y);ctx.rotate(ang);
  const q=2*PI*p+t+ang;
  const lx=.76*rx*cos(q),ly=.92*ry*sin(q);
  const gradient=ctx.createLinearGradient(-lx,-ly,lx,ly);
  for(const [stop,col] of [[0,'#ff4d15'],[.08,'#ffb88b'],[.21,'#813314'],[.34,'#26120f'],[.49,'#4b4642'],[.64,'#dfdfdf'],[.7,'#fff'],[.87,'#56585a'],[1,'#f7f1e7']])gradient.addColorStop(stop,col);
  ctx.beginPath();const k=Math.min(rx,ry,Math.max(.008,Math.min(rx,ry)*(1-.86*b)));
  ctx.roundRect(-rx,-ry,2*rx,2*ry,k);
  ctx.globalAlpha=Math.min(1,.87+.66*z);
  ctx.lineWidth=.017;ctx.strokeStyle='#0b0b0b';ctx.stroke();
  ctx.lineWidth=.007;ctx.strokeStyle=gradient;ctx.stroke();
  ctx.restore()
 }
}
function fit(){
 const d=Math.min(2,devicePixelRatio);
 el.width=Math.round(el.clientWidth*d);el.height=Math.round(el.clientHeight*d);
 draw()
}
function step(now){
 frame=null;
 if(!visible||window.pausedArt||document.hidden)return;
 if(now-then>30){
  clock+=Math.min(.064,(now-then)*.001);then=now;
  forms.forEach((v,i)=>forms[i]+=(+(i===mode)-v)*.128);
  px+=(mx-px)*.1;py+=(my-py)*.1;draw();
 }
 start()
}
function start(){if(!frame&&visible&&!window.pausedArt)frame=requestAnimationFrame(step)}
el.addEventListener('pointermove',e=>{const r=el.getBoundingClientRect();mx=2*(e.clientX-r.left)/r.width-1;my=2*(e.clientY-r.top)/r.height-1});
el.addEventListener('pointerleave',()=>{mx=my=0});
new ResizeObserver(fit).observe(el);
new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;start()}).observe(el);
document.addEventListener('visibilitychange',start);
document.addEventListener('motionchange',()=>{if(window.pausedArt)update(mode);else start()});
fit();
