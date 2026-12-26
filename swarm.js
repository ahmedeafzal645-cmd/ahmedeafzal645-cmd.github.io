import * as T from "./three.module.min.js";

const canvas=document.querySelector('#field');
const cover=document.querySelector('.hero');
function install(){
const gl=new T.WebGLRenderer({canvas,alpha:true,antialias:false,powerPreference:"low-power"});
gl.setClearColor(0,0);
const scene=new T.Scene(), cam=new T.PerspectiveCamera(36,1,.05,40);
cam.position.z=5;
const opts=new URLSearchParams(location.search);
let mobile=innerWidth<750;
let seed=385475;
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const gauss=()=>Math.sqrt(-2*Math.log(Math.max(.000001,rand())))*Math.cos(rand()*Math.PI*2);
const count=mobile?102000:214000, points=new Float32Array(count*3), misc=new Float32Array(count*3);
for(let i=0;i<count;i++){
  const t=rand()*Math.PI*2, plume=rand(), b=rand();
  const w=plume<.39?.0014:plume<.68?.022:plume<.87?.095:plume<.981?.215:.48;
  const s=b<.29?0:b<.66?1:b<.87?2:3;
  points.set([t,gauss()*w,gauss()*w],3*i);
  misc.set([s,w<.002?Math.floor(rand()*8)/8+.07:rand(),rand()],3*i);
}
const geo=new T.BufferGeometry();
geo.setAttribute("position",new T.BufferAttribute(points,3));
geo.setAttribute("detail",new T.BufferAttribute(misc,3));
const u={blend:{value:new T.Vector3(1,0,0)},time:{value:0},center:{value:new T.Vector2()}, pointer:{value:new T.Vector3(10,10,0)}, ratio:{value:1}, heroScale:{value:1}, aspect:{value:1},drag:{value:0},pulse:{value:0}};
const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,blending:T.AdditiveBlending,uniforms:u,
vertexShader:`
attribute vec3 detail;
uniform float time,aspect,ratio,heroScale,drag,pulse;
uniform vec2 center;
uniform vec3 pointer,blend;
varying vec3 tone;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
void main(){
  float group=detail.x, r=detail.y, h=detail.z;
  float T=time*.33;
  float t=position.x+T*(.22+.07*r)+drag*.15;
  float a=t*3.+.75*sin(T*.57)+.75+.23*group+.24*drag;
  float b=group*1.5+.14*sin(7.*t+T)+8.*position.y;
  float strand=floor(r*64.)/64.-.5;
  float width=.11+.52*pow(.5+.5*sin(2.*t+.35*T+.3),2.);
  float spread=width*(strand*1.8 + .07*sin(strand*42.+t*6.+T)+.24*(group-1.4));
  float v=spread+position.y*(1.+width)+.08*sin(5.*t+2.*group+.4*T);
  float y=position.z+.065*cos(b+t*3.+T);
  vec2 q=rot(a)*vec2(v,y);
  float R=.89+q.x+.15*cos(3.*t+1.7+.4*T)+.105*sin(t+T);
  vec3 p=vec3(R*cos(t),R*sin(t),.41*sin(2.*t+1.+.54*sin(T))+q.y);
  p.y+=.28*sin(p.x*3.+.75*sin(T))-.11*cos(3.*p.x-2.*p.z+T);
  p.x+=.20*sin(2.7*p.y+T*.65)+.29*p.y;
  p.yz=rot(.40+.18*sin(T*.6)+drag*.18)*p.yz;
  p.xz=rot(.14+.22*cos(T*.43)+drag*.3)*p.xz;
  p.xy=rot(-.25+.13*sin(T*.33)+drag*.22)*p.xy;
  // Two other surfaces keep the same individual seeds as the first.
  float j=6.283185*(r-.5);
  float d=.075+position.z*.6;
  float r2=.86+.38*cos(3.*t+T)+.14*sin(j)+position.y*.76;
  vec3 knot=vec3(r2*cos(t*2.),r2*sin(t*2.),.45*sin(3.*t+T)+.14*cos(j)+d);
  knot.yz=rot(.47+.24*sin(.2*T)+drag*.22)*knot.yz;
  knot.xz=rot(-.35+.3*cos(T*.3)+drag*.47)*knot.xz;
  knot.xy=rot(.18+.32*T+drag*.26)*knot.xy;
  float lat=asin(clamp(2.*r-1.,-1.,1.));
  float phi=t+1.7*sin(lat*2.+.48*T)+.35*T;
  float f=1.07+.1*cos(4.*phi+4.*lat+T)+.08*cos(10.*lat-T)+.8*position.y;
  vec3 shell=vec3(cos(phi)*cos(lat),sin(lat),sin(phi)*cos(lat))*f;
  shell.y+=.055*cos(8.*t+3.*lat+T);
  shell.xy=rot(-.64+.4*sin(T*.32)+drag*.32)*shell.xy;
  shell.yz=rot(.55+.3*cos(T*.55)+drag*.24)*shell.yz;
  shell.xz=rot(T*.63+drag*.39)*shell.xz;
  p=p*blend.x+knot*blend.y+shell*blend.z;
  p+=vec3(sin(t*13.+h*8.),cos(r*127.+t),sin(t*8.+r*12.))*
  (1.-dot(blend,blend))*(.22+.75*h*h);
  p*=heroScale*(1.+pulse*.016);
  p.xy+=center*(1.-p.z*.2);
  vec2 dif=p.xy/(1.-p.z*.2)-pointer.xy;
  float force=exp(-dot(dif,dif)*3.6)*pointer.z;
  p.xy+=rot(1.2+force)*dif*force*.82;
  p.z+=force*(.1+.22*h);
  vec4 mv=modelViewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*mv;
  float size=(.94+1.56*h*h+4.*pow(h,24.));
  float wide=abs(position.y)+abs(position.z);
  float soft=smoothstep(.28,.92,wide);
  gl_PointSize=clamp(size*ratio*(5./-mv.z)*(1.+soft*1.4),1.,14.);
  float heat=clamp(.42+.38*cos(t*3.+.42*T+group*.36)+.25*sin(13.*strand+3.*t+T)+.18*h+.35*force,0.,1.);
  tone=mix(vec3(.52,.040,.006),vec3(1.,.235,.058),heat);
  tone=mix(tone,vec3(1.,.63,.32),pow(heat,6.)*.78);
  vec3 ice=mix(vec3(.085,.081,.27),vec3(.47,.67,1.),heat);
  vec3 gold=mix(vec3(.25,.032,.022),vec3(1.,.70,.29),heat*heat);
  tone=tone*blend.x+ice*blend.y+gold*blend.z;
  tone*= (.38+.57*r+.7*h*h)*(.83+.3*cos(t*4.+group+T))*(1.-.72*soft)*(.94+.28*pulse);
  tone*=.8+.2*cos(5.*time+h*100.+r*85.);
}`,
fragmentShader:`
varying vec3 tone;
void main(){
 vec2 d=2.*gl_PointCoord-1.;
 float a=max(0.,1.-dot(d,d));
 gl_FragColor=vec4(tone,a*a*.88);
}`});
const obj=new T.Points(geo,mat);obj.frustumCulled=false;scene.add(obj);
let w=0,H=0,px=9,py=9,active=0,drag=0,prev=null;
const clock=performance.now();let sec=+(opts.get("t")||0),last=clock,visible=true;
let stop=window.pausedArt;
let stage=0;
const target=new T.Vector3(1,0,0);
const shape=document.querySelector('#shape');
shape.hidden=false;
document.querySelector('.hint').hidden=false;
shape.onclick=()=>{
 stage=(stage+1)%3;
 target.set(+(stage===0),+(stage===1),+(stage===2));
 if(stop){u.blend.value.copy(target);renderAt(sec)}
 else start();
};
document.addEventListener('motionchange',()=>{
 stop=window.pausedArt;
 if(stop){u.blend.value.copy(target);renderAt(sec)}
 else{last=performance.now();start()}
});
function fit(){
 w=canvas.clientWidth;H=canvas.clientHeight;mobile=innerWidth<750;
 const dpi=Math.min(devicePixelRatio,1.7);
 gl.setSize(Math.round(dpi*w),Math.round(dpi*H),false);
 cam.aspect=w/H;cam.updateProjectionMatrix();
 u.aspect.value=cam.aspect;
 u.ratio.value=dpi*Math.min(1.45,Math.max(.75,H/820));
 u.heroScale.value=mobile?Math.min(1.06,cam.aspect*1.17):Math.min(1.14,cam.aspect*.67);
 u.center.value.set(mobile?.18:cam.aspect*.66,mobile?-.04:.015);
 renderAt(sec);
}
function point(e){
 const rect=canvas.getBoundingClientRect();
 px=(e.clientX-rect.left-w*.5)*3.2492/H;
 py=-(e.clientY-rect.top-H*.5)*3.2492/H;active=1;
 if(prev!==null){drag+=(e.clientX-prev)*.006;prev=e.clientX}
}
cover.addEventListener('pointermove',point);
canvas.addEventListener('pointerdown',e=>{prev=e.clientX;point(e);canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('lostpointercapture',()=>{prev=null;active=0});
cover.addEventListener('pointerleave',()=>active=0);
function renderAt(t){
 u.time.value=t;
 gl.render(scene,cam);
}
window.renderAt=renderAt;
let raf,slow=0;
function tick(now){
 raf=null;
 if(document.hidden||!visible||stop)return;
 const dt=Math.min(.05,(now-last)*.001);
 if(dt>.019){
   if(now-last>65 && ++slow>10){geo.setDrawRange(0,Math.floor(count*.72));slow=-100000;}
   sec+=dt;last=now;
   const p=u.pointer.value;
   p.x+=(px-p.x)*.16;p.y+=(py-p.y)*.16;p.z+=(active-p.z)*.12;
   u.blend.value.lerp(target,1.-Math.exp(-5.5*dt));
   u.drag.value+=(drag-u.drag.value)*.09;
   u.pulse.value=window.getPulse?.()||0;
   renderAt(sec);
 }
 start()
}
function start(){if(!raf)raf=requestAnimationFrame(tick)}
new IntersectionObserver(e=>{visible=e[0].isIntersecting;if(visible)start()}).observe(cover);
window.addEventListener('resize',fit);
document.addEventListener('visibilitychange',start);

fit();canvas.classList.add('ready');start();
}
if(canvas.getContext('webgl2',{alpha:true,antialias:false,powerPreference:"low-power"}))install();


