import { gravity } from './gravity.js';
import { flux } from './flux.js';
import * as T from './three.module.min.js';

// A low camera over the sea. Rays meet a sky dome or the water plane, whose
// perturbed surface normals reflect the eclipse back towards the lens.
const vertexShader = `
varying vec2 vUv;
void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;
const shared = `
precision highp float;
varying vec2 vUv;
uniform vec2 resolution,mouse;
uniform float time,beat,bass,tone,echo;
mat2 rot(float t){float s=sin(t),c=cos(t);return mat2(c,s,-s,c);}
float hash(vec2 p){
 vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p){
 vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
 return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);
}
float fbm(vec2 p){
 float s=0.,amp=.56;
 for(int i=0;i<5;i++){s+=noise(p)*amp;amp*=.48;p=mat2(1.64,1.15,-1.15,1.64)*p+7.;}
 return s;
}
float stars(vec2 p,float frequency,float seed){
 p*=frequency;
 vec2 id=floor(p),u=fract(p);
 float k=hash(id+seed);
 vec2 d=u-.13-.74*vec2(hash(id*2.8),hash(id+3.));
 float r=dot(d,d);
 return smoothstep(.954,1.,k)*(.45+.55*pow(k,35.))*(exp(-120.*r)+.095*exp(-16.*r))*(.66+.34*sin(51.*k+time*1.5+seed));
}
float ridge(float x){
 float n=0.,a=.53;
 for(int i=0;i<7;i++){n+=a*abs(2.*noise(vec2(x,4.73))-1.);x=x*2.18+43.3;a*=.504;}
 return n;
}
// Directional wave normals. Higher frequencies break up the long reflections.
vec2 waves(vec2 p,float near){
 vec2 d=vec2(0.);
 float amplitude=.46;
 float f=2.1;
 for(int i=0;i<9;i++){
  float fi=float(i),signX=mod(fi,2.)*2.-1.;
  vec2 dir=normalize(vec2(signX*(.14+.38*sin(fi*3.22)),1.));
  float a=dot(dir,p)*f+time*(sqrt(f)*.72)+fi*17.;
  d+=amplitude*dir*(sin(a+.65*sin(p.x*1.4+fi))+.36*cos(2.02*a));
  f*=1.59;amplitude*=.81;
 }
 return d*(.09+.07*near+.044*bass+.05*beat);
}
vec3 palette(vec3 c){
 vec3 cool=vec3(c.b*.60+c.r*.18,c.g*.9+c.r*.10,c.r*.86+c.b*.8);
 return mix(cool,c,smoothstep(.06,.91,tone));
}
`;
const eclipse=`
void main(){
 float aspect=resolution.x/resolution.y;
 vec2 uv=(vUv-.5)*vec2(aspect,1.);
 float zoom=min(1.,.70+.28*aspect);
 uv/=zoom;
 uv+=vec2(.024*mouse.x,.016*mouse.y);
 float horizon=-.078+.008*sin(.15*time);
 float height=uv.y-horizon;
 vec2 sky=vec2(uv.x,abs(height));
 vec2 center=vec2(.019*sin(time*.1),.225+.009*sin(time*.22));
 vec2 p=sky-center;
 float d=length(p);
 float radius=.166+.008*beat+.004*bass;
 float edge=d-radius;
 float angle=atan(p.y,p.x);
 vec2 unit=p/max(.0001,d);
 float t=time*.022;
 vec3 c;
 vec3 light=vec3(1.,.255,.053);
 vec3 gold=vec3(1.,.594,.29);
 float mist=fbm(vec2(sky.x*3.+t,sky.y*7.3+2.));
 float warm=1.2*exp(-1.95*abs(uv.x))+.12;
 if(height>0.){
  // Long-exposure pin lights and diffuse nebula.
  c=mix(vec3(.129,.127,.218),vec3(.009,.011,.029),smoothstep(.04,.62,height));
  vec2 s=rot(t*.21)*sky;
  float band=fbm(s*vec2(3.3,4.4)+1.6*mist+t);
  c+=vec3(.23,.29,.47)*pow(band,3.2)*.97;
  c+=vec3(.8,.88,1.)*(stars(s,50.,1.)+.55*stars(s,103.,51.))*smoothstep(.07,.33,height);
  c+=vec3(.85,.177,.052)*exp(-height*7.8)*warm*(.80+1.2*mist);
  c+=vec3(.98,.38,.124)*exp(-abs(height)*29.)*warm;
  // Multiple angular scales keep the corona attached to the rotating sphere.
  float dust=fbm(rot(t*2.)*unit*6.1+1.85*d-time*.044);
  float flare=noise(rot(-t)*unit*63.+d*4.1+t*16.);
  float corona=.52+.7*dust+flare*.28;
  c+=light*(.7+.34*beat)*exp(-abs(edge)*(9.1-3.8*dust))*corona;
  c+=gold*.54*exp(-abs(edge)*31.)*(.3+1.2*dust);
  c+=vec3(.95,.84,.64)*exp(-abs(edge)*114.)*(.65+.5*flare);
  c+=vec3(1.,.98,.88)*1.4*exp(-abs(edge)*620.);
  c+=light*.36*exp(-abs(edge)*8.)*smoothstep(.5,1.,dust);
  if(edge<0.){
   float z=sqrt(max(0.,1.-d*d/(radius*radius)));
   vec3 normal=vec3(unit*d/radius,z);
   float rim=pow(1.-z,4.5);
   vec3 planet=vec3(.007,.006,.014)+vec3(.045,.018,.033)*(1.-z)*(.5+.5*normal.x);
   planet+=light*rim*(.28+.34*dust);
   c=mix(planet,c,smoothstep(-.0027,.0003,edge));
  }
  float starGlow=length(p-vec2(-.117,-.118));
  c+=.54*vec3(1.,.68,.36)*exp(-starGlow*39.);
  // Distant ranges taper towards the reflected light.
  for(int i=0;i<3;i++){
   float k=float(i);
   float h=ridge((sky.x+6.14*k+.017*mouse.x*k)*(4.4-k*.54));
   float y=.007+(.2+.18*min(1.,abs(sky.x)))*h*(.34+.25*k)*smoothstep(-.06+.18*k,.72,abs(sky.x));
   y+=.026*(2.-k)*(.5+.41*sin(14.*sky.x+13.*k))+.009*k;
   vec3 stone=mix(vec3(.067,.058,.12),vec3(.009,.012,.025),k*.41);
   stone+=light*exp(-abs(sky.x)*2.4)*(.38-.14*k)*(.65+.84*mist);
   stone+=gold*pow(max(0.,height/y),2.)*.026;
   c=mix(c,stone,1.-smoothstep(y-.0017,y+.0017,height));
  }
 }else{
  vec3 ray=normalize(vec3(uv.x,height,-1.18));
  vec3 hit=vec3(mouse.x*.06,.64,0.)-ray*.64/ray.y;
  float near=clamp(-height*2.2,0.,1.);
  vec2 w=waves(hit.xz,near);
  vec3 n=normalize(vec3(w.x,1.,w.y));
  vec3 refl=reflect(ray,n);
  vec2 rp=1.18*refl.xy/max(.1,-refl.z)-center;
  float r=length(rp);
  float streak=exp(-abs(r-radius)*15.);
  float intensity=exp(-abs(uv.x)*4.8);
  float horizonMist=exp(-abs(height)*15.);
  c=vec3(.009,.015,.038)+vec3(.063,.082,.165)*(.6+2.*w.y+abs(w.x));
  c+=light*.36*horizonMist*warm;
  c+=light*pow(intensity,.65)*(.32+.25*beat)*(.74+.32*sin(w.y*19.));
  c+=gold*streak*(1.+.65*beat)*intensity;
  c+=vec3(1.,.92,.7)*1.24*exp(-abs(r-radius)*93.)*intensity;
  c*=.77+.23*cos(w.y*18.+w.x*6.)+.2*beat;
  c*=1.-.63*near;
  c+=gold*.16*intensity*horizonMist;
 }
 // Expanding light rings respond to delay, while the tone dial cools the sky.
 float ring=fract(2.6*d-time*.18);
 c+=vec3(1.,.63,.31)*echo*exp(-ring*44.)*exp(-d*1.6)*smoothstep(radius,radius+.09,d);
 c+=light*.008*exp(-abs(height)*44.);
 c=palette(c);
 c=1.-exp(-c*1.33);
 c*=1.-.45*pow(length(vUv-.5),1.35);
 c+=(hash(gl_FragCoord.xy)-.5)*.019;
 gl_FragColor=vec4(c,1.);
}`;
export function mountDrift(canvas,{paused,pulse}){
 const gl=new T.WebGLRenderer({canvas,alpha:false,antialias:false,powerPreference:'high-performance'});
 const scene=new T.Scene(), camera=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const uniforms={time:{value:0},resolution:{value:new T.Vector2(1,1)},mouse:{value:new T.Vector2()},beat:{value:0},bass:{value:0},tone:{value:1},echo:{value:0}};
 const worlds=[eclipse,gravity,flux].map(shader=>new T.ShaderMaterial({
   uniforms,vertexShader,fragmentShader:shared+shader,depthTest:false,depthWrite:false
 }));
 const sheet=new T.Mesh(new T.PlaneGeometry(2,2),worlds[0]);
 scene.add(sheet);
 let start=0,raf=0,visible=false,lost=false,slow=0,elapsed=0,maxPixels=1440000;
 const cursor=new T.Vector2();
 function draw(){
  if(!lost)gl.render(scene,camera);
 }
 function resize(){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  const s=Math.min(devicePixelRatio,2,Math.sqrt(maxPixels/(w*h)));
  const a=Math.round(w*s),b=Math.round(h*s);
  gl.setSize(a,b,false);uniforms.resolution.value.set(a,b);
  draw();
 }
 function request(){
  if(!raf&&!lost&&!paused&&visible&&!document.hidden)raf=requestAnimationFrame(tick);
 }
 function tick(now){
  raf=0;
  if(paused||lost||document.hidden||!visible)return;
  const delta=now-start;
  if(delta>30){
   if(start&&delta>90&&slow++>4&&maxPixels>230000){maxPixels=Math.round(maxPixels*.56);slow=0;resize()}
   elapsed+=Math.min(90,delta)*.001;start=now;
   uniforms.time.value=elapsed;
   uniforms.beat.value+=(pulse()-uniforms.beat.value)*.42;
   uniforms.mouse.value.lerp(cursor,.06);
   draw();
  }
  request();
 }
 canvas.addEventListener('pointermove',e=>{const r=canvas.getBoundingClientRect();cursor.set(2*(e.clientX-r.left)/r.width-1,2*(e.clientY-r.top)/r.height-1)});
 canvas.addEventListener('pointerleave',()=>cursor.set(0,0));
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;canvas.style.visibility='hidden'});
 canvas.addEventListener('webglcontextrestored',()=>{lost=false;resize();canvas.style.visibility='';request()});
 new ResizeObserver(resize).observe(canvas);
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;start=0;request()}).observe(canvas);
 document.addEventListener('visibilitychange',()=>{start=0;request()});
 resize();
 return {
  capture(ctx){
   if(lost)return false;
   draw();
   ctx.drawImage(canvas,0,0,ctx.canvas.width,ctx.canvas.height);
   return true;
  },
  setWorld(id){
   if(sheet.material===worlds[id])return;
   sheet.material=worlds[id];
   draw();
  },
  setPaused(value){paused=value;start=0;request()},
  setMix(b,t,e){uniforms.bass.value=b;uniforms.tone.value=t;uniforms.echo.value=e;if(paused)draw()}
 };
}
