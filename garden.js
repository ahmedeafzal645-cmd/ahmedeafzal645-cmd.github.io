import * as T from './three.module.min.js';
import {makeRotor} from './hero.js?v=32';

const {sin,cos,PI,sqrt}=Math, tau=2*PI;
function randomStream(seed){
 return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}

// Grow the skeleton first. Sampling strands along each path keeps the
// thin forks legible even where they overlap the brighter clouds of leaves.
function makeTree(count,rand){
 const wood=[],tips=[],jitter=()=>rand()+rand()+rand()-1.5;
 function limb(points,width,n,twist=1.2){
  const path=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)));
  const v=new T.Vector3();
  const strands=Math.max(1,Math.round(width*210));
  for(let i=0;i<n;i++){
   const t=rand(),a=i%strands*2.4+t*twist+.1*jitter();
   const r=width*(1-.8*t)*(.85+.28*jitter());
   path.getPoint(t,v);
   wood.push([v.x+cos(a)*r+.002*jitter(),v.y+.25*r*sin(a)+.002*jitter(),v.z+r*sin(a)]);
  }
  return path;
 }
 const trunk=limb([[0,-.685,0],[-.049,-.54,.015],[.021,-.358,.03],[-.024,-.16,0],
  [.054,.029,-.012],[.003,.213,-.03],[.13,.41,-.06],[.106,.61,.01]],.079,2500,5.8);
 for(let i=0;i<23;i++){
  const a=i*2.4,r=.21+rand()*.51;
  limb([[-.03,-.49,0],[.087*cos(a),-.615,.086*sin(a)],[.33*r*cos(a-.18),-.67,.33*r*sin(a-.18)],
   [.7*r*cos(a+.1),-.69,.7*r*sin(a+.1)],[r*cos(a),-.695,r*sin(a)]],.015,110);
 }
 // Each crown has a different reach and depth. The forks turn up at the
 // tips, leaving small windows of sky between the pads of foliage.
 function fork(p,span,level){
  if(!level){tips.push(p);return}
  for(let i=-1;i<=1;i++){
   const x=span*(i+.45*jitter()),y=span*(.33+rand()*.45-.13*Math.abs(i)),z=span*jitter();
   const end=[p[0]+x,p[1]+y,p[2]+z];
   limb([p,[p[0]+x*.56,p[1]+y*(.26+.25*jitter()),p[2]+z*.6],end],
     level===2?.006:.003,level===2?44:14);
   fork(end,span*.48,level-1);
  }
 }
 function branch(t,knots,span){
  const path=limb([trunk.getPoint(t).toArray(),...knots],.033*(1-t)+.006,Math.ceil(580*(1-t)+130),3.3);
  fork(knots.at(-1),span,2);
  const s=path.getPoint(.57).toArray();
  const u=[s[0]+.065*jitter(),s[1]+span*.8,s[2]+.16*jitter()];
  limb([s,[s[0]+.04*jitter(),s[1]+span*.44,s[2]],u],.007,64);
  fork(u,span*.65,1);
 }
 branch(.23,[[-.11,-.24,.05],[-.32,-.2,.09],[-.61,-.075,.16],[-.86,-.047,.19]],.18);
 branch(.30,[[.155,-.16,-.02],[.37,-.14,-.095],[.53,-.046,-.13],[.78,-.015,-.18]],.19);
 branch(.38,[[-.19,.053,-.13],[-.50,.095,-.23],[-.68,.215,-.27]],.17);
 branch(.47,[[.21,.031,.13],[.32,.188,.23],[.54,.23,.28]],.19);
 branch(.52,[[-.09,.21,.21],[-.32,.254,.36],[-.44,.379,.395]],.16);
 branch(.6,[[.119,.275,-.25],[.32,.308,-.46],[.40,.43,-.45]],.15);
 branch(.68,[[-.15,.32,-.09],[-.174,.47,-.14],[-.276,.524,-.15]],.16);
 branch(.74,[[.14,.367,.16],[.248,.459,.26],[.223,.51,.29]],.115);
 branch(.86,[[.035,.48,.03],[-.04,.539,.07],[.014,.636,.08]],.142);
 const xyz=new Float32Array(count*3),bark=wood.length;
 for(let i=0;i<count;i++){
  if(i<bark){xyz.set(wood[i],i*3);continue}
  const p=tips[Math.floor(rand()*tips.length)];
  const w=rand()<.12?.22:.108;
  const dx=w*jitter();
  xyz.set([p[0]+dx,p[1]+w*(.54*jitter()+.17)-Math.abs(dx)*.23,p[2]+w*jitter()],i*3);
 }
 return {xyz,bark};
}

function seeds(){
 const rand=randomStream(431);
 const model=makeRotor(40),n=model.getAttribute('position').count;
 const {xyz,bark}=makeTree(n,rand);
 const forms=[xyz,...['position','positionOrbit','positionBloom'].map(k=>model.getAttribute(k).array)];
 model.dispose();
 const total=n+7600;
 const data=new Float32Array(total*4),base=new Float32Array(total*3);
 base.set(xyz);
 for(let i=0;i<total;i++){
  // 0 bark, 1 leaf, 2 ripples, 3 drifting embers
  const kind=i<bark?0:i<n?1:i<n+6100?2:3;
  data.set([rand(),rand(),rand(),kind],i*4);
  if(kind===2){
   const a=rand()*tau,r=(.115+Math.floor(17*rand())**1.56*.038)*(.96+rand()*.08);
   base.set([r*cos(a),-.699+.004*rand(),r*sin(a)],3*i);
  }else if(kind===3)base.set([6*rand()-3,3*rand()-1.5,3*rand()-1.5],3*i);
 }
 return {forms,data,base,n,total};
}

const vertex=`
attribute vec4 grain;
attribute vec3 nextForm;
attribute vec3 lastForm;
uniform float clockTime,travel,beat,form,prior,scale,spread;
uniform vec3 touch;
varying vec3 tint;
varying float energy,flare;
mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
vec3 shape(vec3 p,float mode){
 if(mode<.5){
  float sway=smoothstep(-.44,.68,p.y);
  p.x+=sway*(.015*sin(clockTime*1.3+p.y*4.)+.009*sin(clockTime*2.+p.x*9.));
  p.y+=sway*.009*sin(2.*clockTime+6.*p.x+4.*p.z);
  p.xz=turn(.16*sin(clockTime*.35))*p.xz;
 }else{
  p*=.441+.006*beat;
  p.xy=turn(-.44+clockTime*.13)*p.xy;
  p.yz=turn(.35+.22*sin(clockTime*.4))*p.yz;
  p.xz=turn(-.2+.48*cos(clockTime*.36))*p.xz;
  p.y+=.047;
 }
 return p;
}
void main(){
 float t=clockTime,k=grain.w,a=grain.x*6.28319;
 vec3 p=position;
 float flash=.0,lum=1.;
 if(k<1.5){
  vec3 dest=shape(nextForm,form);
  float delay=(form<.5? .19*(position.y+.7) : .11)+.29*grain.y;
  float f=smoothstep(delay,delay+.41,travel);
  if(prior<-.5){
   float r=.19+grain.z*spread;
   float wind=a+.74*t+2.5*grain.z+1.55*f;
   p=vec3(r*cos(wind),1.74*(grain.x-.5)+.28*sin(2.*wind+r),.78*r*sin(wind));
   p=mix(p,dest,f);
  }else{
   float u=smoothstep(grain.y*.24,.69+grain.y*.31,travel);
   p=mix(shape(lastForm,prior),dest,u);
   float lift=sin(3.14159*u)*(.16+grain.z*.88);
   p+=vec3(cos(a+u*3.),sin(a+u*3.),.51*cos(3.*a))*lift;
   f=u;
  }
  flash=4.*f*(1.-f);
  lum=mix(.58,1.,f)+.68*flash;
  if(form>.5)lum*=.77;
  if(k<.5&&form<.5)lum*=.75;
  vec2 dp=p.xy-touch.xy*(1.-p.z/6.);
  p.xy+=dp*(touch.z*1.7*exp(-dot(dp,dp)*38.));
 }else if(k<2.5){
  p.xz=turn(t*.038)*p.xz;
  p.y+=.006*sin(14.*length(p.xz)-t*2.);
  lum=.39*exp(-.92*length(p.xz));
 }else{
  p.y+=.106*sin(t*.49+a)+.08*cos(t*.35+grain.z*31.);
  p.x+=.084*sin(t*.68+grain.y*41.);
  lum=.57;
 }
 float spark=pow(grain.z,10.);
 float twinkle=pow(.5+.5*sin(t*(1.3+grain.y*2.)+grain.x*43.),4.);
 flare=step(.986,grain.z)*twinkle;
 tint=mix(vec3(1.,.205,.062),vec3(1.,.74,.28),grain.x);
 tint=mix(tint,vec3(1.,.88,.74),spark*.93+.07*flash);
 energy=lum*(.48+.55*grain.y+.49*twinkle+.18*beat)*(1.+.6*flash);
 vec4 eye=modelViewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*eye;
 float width=2.45+1.58*grain.y+spark*(3.65+2.*beat)+flare*13.;
 gl_PointSize=max(1.6,width*scale*6./(-eye.z));
}`;
const fragment=`
varying vec3 tint;
varying float energy,flare;
void main(){
 vec2 p=abs(gl_PointCoord*2.-1.);
 float r=dot(p,p);
 float light=.84*exp(-r*13.)+.18*exp(-r*3.8);
 light+=flare*.4*exp(-min(p.x,p.y)*52.)*(1.-min(1.,max(p.x,p.y)));
 gl_FragColor=vec4(tint,energy*light);
}`;

export function mountGarden(canvas,{pulse,paused,canRender,expanded}){
 const {forms,data,base,n,total}=seeds();
 const buttons=[...document.querySelectorAll('.forms button')];
 const params=new URLSearchParams(location.search),fixed=params.has('t');
 let time=fixed?Number(params.get('t'))||0:paused?6:0,start=0,mode=0,prior=-1;
 let w,h,unit,visible=false,last=0,frame=0,active=false;
 const touch=new T.Vector3();
 const uniforms={};
 for(const key of ['clockTime','travel','beat','form','prior','scale','spread'])uniforms[key]={value:0};
 uniforms.touch={value:touch};
 let renderer,ctx;
 const geometry=new T.BufferGeometry(),camera=new T.PerspectiveCamera(24,1,.1,30),scene=new T.Scene();
 camera.position.z=6;
 geometry.setAttribute('position',new T.BufferAttribute(base,3));
 geometry.setAttribute('grain',new T.BufferAttribute(data,4));
 const targets=forms.map(f=>{
  const a=new Float32Array(total*3);a.set(f);return new T.BufferAttribute(a,3);
 });
 if(canRender&&canvas.getContext('webgl2',{alpha:true})){
  renderer=new T.WebGLRenderer({canvas,alpha:true});
  const material=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms,
    transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  scene.add(new T.Points(geometry,material));
 }else ctx=canvas.getContext('2d');
 function resize(){
  w=canvas.clientWidth;h=canvas.clientHeight;
  unit=Math.min(h/2.5,w/2.82);
  const dpr=Math.min(devicePixelRatio,1.65);
  if(renderer){
   renderer.setPixelRatio(dpr);renderer.setSize(w,h,false);
   camera.fov=360/PI*Math.atan(h/(12*unit));camera.aspect=w/h;camera.updateProjectionMatrix();
   uniforms.scale.value=dpr*Math.max(.57,unit/340);
   uniforms.spread.value=Math.min(2.6,.62*w/unit);
  }else{
   canvas.width=w*dpr;canvas.height=h*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);
  }
  draw();
 }
 function fallback(f){
  ctx.clearRect(0,0,w,h);
  ctx.globalCompositeOperation='lighter';
  const goal=forms[mode],scale=mode?.44:1;
  for(let i=0;i<total;i+=2){
   const j=3*i,k=4*i,a=data[k]*tau,b=data[k+1],size=(.65+data[k+2]**5*1.6)*Math.max(.7,unit/310);
   let x=base[j],y=base[j+1],z=base[j+2];
   if(i<n){
    let u=Math.min(1,Math.max(0,(f-b*.49)*2));u=u*u*(3-2*u);
    x=goal[j]*scale*u+(1-u)*cos(a+time)*2*b;
    y=goal[j+1]*scale*u+(1-u)*sin(a+time)*b;
    z=goal[j+2]*scale;
   }
   const s=unit*6/(6-z);
   ctx.fillStyle=b>.7?'#ffdc97':'#ff7020';
   ctx.globalAlpha=(.51+.21*sin(a*11+time*2))*(i>=n?.35:1);
   ctx.fillRect(w*.5+x*s,h*.5-y*s,size,size);
  }
 }
 function draw(){
  const f=Math.min(1,(time-start)/(prior<0?4.2:2.25));
  if(renderer){
   uniforms.clockTime.value=time;uniforms.beat.value=fixed||paused?0:pulse();
   uniforms.travel.value=f;uniforms.form.value=mode;uniforms.prior.value=prior;
   renderer.render(scene,camera);
  }else fallback(f);
  canvas.dataset.ready='true';
 }
 function tick(now){
  frame=0;
  if(!visible||expanded||document.hidden||paused||fixed)return;
  if(!last||now-last>=(renderer?30:55)){
   if(last)time+=Math.min(.12,(now-last)/1000);
   last=now;touch.z+=(Number(active)-touch.z)*.19;draw();
  }
  frame=requestAnimationFrame(tick);
 }
 function resume(){
  cancelAnimationFrame(frame);last=0;tick(performance.now());
 }
 function choose(i,replay=false){
  prior=replay||i===mode?-1:mode;mode=i;
  start=time-(paused||fixed?6:0);
  geometry.setAttribute('lastForm',targets[Math.max(0,prior)]);
  geometry.setAttribute('nextForm',targets[mode]);
  buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
  canvas.setAttribute('aria-label','Golden particles forming a '+buttons[i].textContent.toLowerCase());
  draw();
 }
 buttons.forEach((b,i)=>b.onclick=()=>choose(i));
 document.querySelector('#replay').onclick=()=>choose(mode,true);
 canvas.onpointermove=canvas.onpointerdown=e=>{
  touch.x=(e.offsetX-w*.5)/unit;touch.y=(h*.5-e.offsetY)/unit;active=true;
 };
 canvas.onpointerleave=canvas.onpointercancel=()=>active=false;
 geometry.setAttribute('lastForm',targets[0]);geometry.setAttribute('nextForm',targets[0]);
 resize();
 new ResizeObserver(resize).observe(canvas);
 new IntersectionObserver(([e])=>{visible=e.intersectionRatio>=.19;resume()},{threshold:[0,.19]}).observe(canvas);
 document.addEventListener('visibilitychange',resume);
 return {setPaused(value){paused=value;resume()},fullscreen(value){expanded=value;resume()}};
}
