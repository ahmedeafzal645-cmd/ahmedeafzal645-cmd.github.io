import * as T from "./three.module.min.js";

// Each form shares the same blade topology. Interleaving the rings lets the
// fan split open into orbits, then fold back together without swapping meshes.
const BLADES = 90;
const TAU = Math.PI * 2;
const { sin, cos, sqrt } = Math;

const fullProfile = [
  // width along rail, relative radius, ambient visibility, polished bevel
  [-.31,0,.08,0],[-.31,.72,.11,0],[-.31,.90,.32,0],
  [-.31,.974,.58,.2],[-.28,.993,.86,.8],[-.19,1,1,1],
  [0,1.002,1,.92],[.19,1,1,1],[.28,.993,.87,.75],
  [.31,.974,.58,.25],[.31,.90,.30,0],[.31,.72,.11,0],[.31,0,.08,0]
];

export function makeRotor(segments) {
  // Drop intermediate bevels for software or very slow renderers.
  const profile = segments===44 ? fullProfile : fullProfile.filter((_,j)=>![1,2,10,11].includes(j));
  const total = BLADES * segments * profile.length;
  const forms = Array.from({length:3}, () => new Float32Array(total*3));
  const finish = new Float32Array(total*4);
  const layer = new Uint8Array(total);
  const index = new Uint16Array(BLADES * segments * (profile.length-1)*6);
  const [helix,orbit,bloom]=forms;
  let cursor=0, next=0;
  for (let i=0; i<BLADES; i++) {
    const ring=i%3;
    const tilt=[.31,-1.09,.64][ring], bank=[-.61,.08,.61][ring];
    for (let j=0; j<profile.length; j++) {
      const [offset, scale, ao, gloss] = profile[j];
      const t = TAU*(i+offset)/BLADES;
      const R = 1 + .086*cos(3*t-.58);
      const a = t*1.5 + .37 + .17*sin(3*t+.4);
      const z = .49*sin(2*t+.25) + .125*cos(3*t-1.3);
      const h = .69 + .05*sin(3*t-.35), w = .34 + .06*cos(2*t+.8);
      const start = cursor;
      for (let k=0; k<segments; k++,cursor++) {
        const v = TAU*k/segments;
        const u = cos(v), b=sin(v);
        const f = scale / sqrt(sqrt(u**4 + b**4));
        const x = h*u*f, y = w*b*f;
        const r = R + cos(a)*x - sin(a)*y;
        const p = z + sin(a)*x + cos(a)*y;
        const phi = t + .115*(r-R) - .07*(p-z);
        const n=3*cursor;
        helix[n] = r*cos(phi);
        helix[n+1] = r*sin(phi);
        helix[n+2] = p;

        const theta = TAU*(i+4.30*offset)/BLADES;
        const rr = 1.495 - ring*.452 + f*u*(.132 + ring*.037);
        const ex = rr*cos(theta), ey = rr*sin(theta), ez = f*b*(.18-.008*ring);
        const yy = ey*cos(tilt)-ez*sin(tilt), zz=ey*sin(tilt)+ez*cos(tilt);
        orbit[n] = ex*cos(bank)-zz*sin(bank);
        orbit[n+1] = yy;
        orbit[n+2] = ex*sin(bank)+zz*cos(bank);

        const wave = .5+.5*cos(t*5+.8);
        const reach = 1.715-.65*wave;
        const petal = .25+(reach-.25)*(.5+.5*u*scale);
        const curl = t + .48*petal + .02*b*f;
        bloom[n] = petal*cos(curl);
        bloom[n+1] = petal*sin(curl);
        bloom[n+2] = .36*b*scale+.24*cos(5*t-.5)*petal*.7 + .25*cos(4*petal);

        layer[cursor] = ring;
        finish[4*cursor] = ao;
        finish[4*cursor+1] = gloss;
        finish[4*cursor+2] = .5+.5*cos(3*t+.92);
        finish[4*cursor+3] = (r-R)*.57+.65;
        if (j) {
          const l=start+k, m=start+(k+1)%segments;
          index[next++] = l-segments;
          index[next++] = l;
          index[next++] = m;
          index[next++] = l-segments;
          index[next++] = m;
          index[next++] = m-segments;
        }
      }
    }
  }

  const geo = new T.BufferGeometry();
  geo.setIndex(new T.BufferAttribute(index,1));
  geo.setAttribute('layer',new T.BufferAttribute(layer,1));
  geo.setAttribute('finish',new T.BufferAttribute(finish,4));
  for(let i=2; i>=0; i--){
    const suffix=['','Orbit','Bloom'][i];
    geo.setAttribute('position',new T.BufferAttribute(forms[i],3));
    geo.computeVertexNormals();
    if(i){
      geo.setAttribute('position'+suffix,geo.getAttribute('position'));
      geo.setAttribute('normal'+suffix,geo.getAttribute('normal'));
      geo.deleteAttribute('normal');
    }
  }
  return geo;
}

const lighting = `
uniform float pulse;
float strip(vec3 r, vec3 axis, vec3 span, vec2 width, float feather) {
  float facing = dot(r,axis);
  vec2 d = abs(vec2(dot(r,span), dot(r,cross(axis,span)))) / max(.05,facing);
  vec2 light = 1.-smoothstep(width-feather,width+feather,d);
  return light.x*light.y*smoothstep(0.,.2,facing);
}
vec3 lightStudio(vec4 vFinish, vec3 vNormal, vec3 vEye, vec3 vPos, float chrome){
  vec3 n=normalize(vNormal), v=normalize(vEye);
  vec3 r=reflect(-v,n);
  float ao=clamp(vFinish.x,0.,1.), gloss=clamp(vFinish.y,0.,1.);
  float fres=pow(1.-clamp(dot(n,v),0.,1.),3.);
  vec3 key=normalize(vec3(-.66,.83,.65+.11*pulse));
  vec3 fill=normalize(vec3(.3,.55,-.9));
  float depth=smoothstep(-1.25,1.15,vPos.z);
  float outside=smoothstep(.08,.81,vFinish.w);
  float warmth=smoothstep(.16,.84,vFinish.z);
  float upward=smoothstep(-1.,1.,vPos.y);
  float strength=(.38+.62*outside)*(.27+.73*depth)*(.73+.27*upward);

  vec3 enamel=mix(vec3(.68,.014,.005),vec3(1.32,.375,.091),warmth*.43 + depth*.47 + upward*.1);
  enamel = mix(enamel,vec3(.76,.72,.65),chrome);
  float base=.17+.94*max(dot(n,key),0.)+.75*max(dot(n,fill),0.)+.1*max(-n.y,0.);
  vec3 color=enamel*base*(.58+.66*gloss)*strength;
  vec3 spec=mix(vec3(.97,.21,.087),vec3(1.,.91,.82),fres*.41+gloss*.32+upward*.27);
  spec=mix(spec,vec3(.96,.95,.98),chrome);
  vec3 left=normalize(vec3(-1.,.12,-.38));
  vec3 right=normalize(vec3(.98,-.08,.4));
  float diffusion=.16+.21*(1.-gloss);
  float reflection=strip(r,key,normalize(cross(key,vec3(0.,1.,.18))),vec2(.82,.25),diffusion);
  float edge=strip(r,left,normalize(cross(left,vec3(0.,0.,1.))),vec2(1.95,.18),diffusion*.6)
           + strip(r,right,normalize(cross(right,vec3(-.22,0.,1.))),vec2(1.3,.34),diffusion);
  float warm=strip(r,fill,normalize(cross(fill,vec3(.15,1.,0.))),vec2(1.,.35),.36);
  float cloud=pow(max(0.,dot(r,key)),4.);
  float horizon=pow(max(0.,dot(r,normalize(vec3(-.4,-.4,-.7)))),3.);
  color+=enamel*(.42*cloud+.87*warm+.27*edge+.33*horizon);
  color+=spec*(reflection*2.46+edge*1.93+warm*.55)*(.17+.89*gloss)*(.5+.6*strength);
  color+=mix(vec3(.55,.094,.03),vec3(.92,.6,.32),upward)*fres*.7;
  color*=ao*(1.+pulse*.22);
  color+=vec3(.036,.023,.021);
  color=1.-exp(-color*mix(vec3(1.74,1.09,.91),vec3(1.38),chrome));
  return color;
}
`;

const varyings = `
centroid varying float chrome;
centroid varying vec4 vFinish;
centroid varying vec3 vNormal, vEye, vPos;
`;
const vertexShader = `
attribute vec4 finish;
attribute vec3 positionOrbit, positionBloom, normalOrbit, normalBloom;
attribute float layer;
uniform vec3 mixForm;
uniform mat3 gimbal[3];
uniform float bloomLift, torsion;
#ifdef COMPACT
  ${lighting}
  varying vec3 lit;
  float chrome;
  vec4 vFinish;
  vec3 vNormal, vEye, vPos;
#else
  ${varyings}
#endif
void main() {
  mat3 ring = gimbal[int(layer)];
  chrome = mixForm.y * (layer==1. ? 1. : 0.);
  vec3 petal = positionBloom;
  petal.z += bloomLift*(dot(petal.xy,petal.xy)-1.);
  vec3 petalNormal = normalBloom;
  petalNormal.xy -= 2.*bloomLift*petal.xy * normalBloom.z;
  // Torsion about the spindle uses its inverse-transpose for the normals.
  float arc = torsion*position.z;
  mat2 spin = mat2(cos(arc),sin(arc),-sin(arc),cos(arc));
  vec3 coil = vec3(spin*position.xy,position.z);
  vec3 coilNormal = vec3(spin*normal.xy,normal.z-torsion*dot(normal.xy,vec2(-position.y,position.x)));
  vec3 pos = mat3(coil, ring*positionOrbit, petal)*mixForm;
  vec3 norm = mat3(coilNormal, ring*normalOrbit, petalNormal)*mixForm;
  vNormal = normalMatrix * norm;
  vFinish = finish;
  vPos = mat3(modelViewMatrix) * pos;
  vec4 p = modelViewMatrix * vec4(pos, 1.);
  vEye = -p.xyz;
  gl_Position = projectionMatrix * p;
  #ifdef COMPACT
    lit = lightStudio(vFinish,vNormal,vEye,vPos,chrome);
  #endif
}`;

const fragmentShader = `
#ifdef COMPACT
  varying vec3 lit;
  void main(){gl_FragColor=vec4(lit,1.);}
#else
  ${lighting}
  ${varyings}
  void main(){
    gl_FragColor=vec4(lightStudio(vFinish,vNormal,vEye,vPos,chrome),1.);
  }
#endif
`;

export function mountHero(canvas, options={}) {
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
  renderer.setClearColor(0,0);
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(30,1,.1,24);
  camera.position.z=7.2;
  const mix=new T.Vector3(1,0,0), target=mix.clone(), previous=mix.clone();
  const gimbal=[new T.Matrix3(),new T.Matrix3(),new T.Matrix3()];
  const uniforms={mixForm:{value:mix},gimbal:{value:gimbal},bloomLift:{value:0},torsion:{value:0},pulse:{value:0}};
  const material=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms});
  let segments=44;
  const rotor=new T.Mesh(makeRotor(segments),material);
  scene.add(rotor);
  const params=new URLSearchParams(location.search);
  const fixed=params.has('t') && Number.isFinite(Number(params.get('t')));
  let sec=fixed ? Number(params.get('t')) : 0;
  let paused=!!options.paused, visible=true, destroyed=false, lost=false;
  let frame=0, last=performance.now(), morph=1, pulse=0;
  let dragX=0, dragY=0, hoverX=0, hoverY=0, tiltX=0, tiltY=0;
  let drag=null, slow=0;

  // Sample the outer rim of each blade in perspective. Offset the lens so
  // even the long end of the loop can swing toward us without clipping.
  let rim=rotor.geometry.getAttribute('position').array;
  function frameLoop(){
    rotor.updateMatrix();
    const m=rotor.matrix.elements;
    let x0=Infinity, y0=Infinity, x1=-Infinity, y1=-Infinity;
    if(mix.x>0){
      const rows=segments===44 ? 13 : 9;
      const stride=segments===44 ? 12 : 6;
      for(let i=0; i<BLADES; i++){
        const start=(i*rows+(rows-1)/2)*segments*3;
        for(let k=start; k<start+3*segments; k+=stride){
          const c=rim[k+2], arc=uniforms.torsion.value*c;
          const ca=cos(arc), sa=sin(arc);
          const a=ca*rim[k]-sa*rim[k+1], b=sa*rim[k]+ca*rim[k+1];
          const z=camera.position.z-(a*m[2]+b*m[6]+c*m[10]);
          const x=(a*m[0]+b*m[4]+c*m[8])/z, y=(a*m[1]+b*m[5]+c*m[9])/z;
          x0=Math.min(x0,x); x1=Math.max(x1,x);
          y0=Math.min(y0,y); y1=Math.max(y1,y);
        }
      }
    }
    const lens=camera.projectionMatrix.elements;
    const fov=mix.x ? Math.max(.251,.54*Math.max(x1-x0,y1-y0)) : .251;
    const half=fov*mix.x+.247*mix.y+.26*mix.z;
    lens[0]=Math.min(1,1/camera.aspect)/half;
    lens[5]=Math.min(1,camera.aspect)/half;
    lens[8]=mix.x ? .5*(x0+x1)*mix.x*lens[0] : 0;
    lens[9]=mix.x ? .5*(y0+y1)*mix.x*lens[5] : 0;
  }

  function renderAt(t, mode) {
    if(destroyed || lost) return;
    if(mode!==undefined && [0,1,2].includes(mode)){
      target.set(+(mode===0),+(mode===1),+(mode===2));
      mix.copy(target); morph=1;
    }
    const turn=.72*sin(Math.PI*morph);
    rotor.rotation.set(
      .29+.18*sin(t*.32)+tiltX,
      -.29+.21*sin(t*.23)+tiltY+turn,
      -.38+.18*sin(t*.24)-.15*turn-.036*pulse,'ZXY'
    );
    if(mix.y){
      const a=.29*sin(t*.55), b=1.55*sin(t*.49), c=1.25*sin(t*.7);
      gimbal[0].set(cos(a),-sin(a),0,sin(a),cos(a),0,0,0,1);
      gimbal[1].set(cos(b),0,sin(b),0,1,0,-sin(b),0,cos(b));
      gimbal[2].set(1,0,0,0,cos(c),-sin(c),0,sin(c),cos(c));
    }
    uniforms.bloomLift.value=.115*sin(t*1.1);
    uniforms.torsion.value=.235*sin(t*.92)+.08*pulse;
    uniforms.pulse.value=pulse;
    frameLoop();
    renderer.render(scene,camera);
  }
  let lastWidth=0,lastHeight=0;
  function fit(){
    const w=canvas.clientWidth, h=canvas.clientHeight;
    if(!w || !h || destroyed) return;
    lastWidth=w; lastHeight=h;
    camera.aspect=w/h;
    const limit=segments===44 ? 1500 : 540;
    const ratio=Math.min(1.75,devicePixelRatio,limit/Math.max(w,h));
    renderer.setSize(Math.round(w*ratio),Math.round(h*ratio),false);
    renderAt(sec);
  }
  function start(){
    if(frame || paused || fixed || !visible || destroyed || lost || document.hidden) return;
    frame=requestAnimationFrame(tick);
  }
  function tick(now){
    frame=0;
    if(paused || !visible || lost || destroyed || document.hidden) return;
    const elapsed=now-last;
    if (elapsed<15.5) { start(); return; }
    const dt=Math.min(.1,elapsed*.001);
    sec+=dt;
    last=now;
    if(morph<1){
      morph=Math.min(1,morph+Math.min(.18,elapsed/1160));
      const ease=morph*morph*morph*(10+morph*(-15+morph*6));
      mix.lerpVectors(previous,target,ease);
    }
    const k=1-Math.exp(-(drag ? 17 : 6)*dt);
    tiltX+=(dragX+hoverX-tiltX)*k;
    tiltY+=(dragY+hoverY-tiltY)*k;
    pulse+=(Math.min(1,Math.max(0, Number(options.getPulse?.()) || 0))-pulse)*k;
    if(elapsed>72) slow+=elapsed>200 ? 2 : 1;
    else if(elapsed<40 && slow) slow--;
    if(segments===44 && slow>=6){
      // Keep the initial quality unless frame times consistently exceed 72 ms.
      segments=24;
      const original=rotor.geometry;
      rotor.geometry=makeRotor(segments);
      rim=rotor.geometry.getAttribute('position').array;
      original.dispose();
      material.defines.COMPACT=1;
      material.needsUpdate=true;
      fit();
    } else {
      renderAt(sec);
    }
    start();
  }
  function setPaused(state){
    paused=!!state;
    if(paused){
      cancelAnimationFrame(frame); frame=0;
      if(morph<1){ morph=1; mix.copy(target); renderAt(sec); }
    }else{ last=performance.now(); start(); }
  }
  function setMode(mode){
    if(![0,1,2].includes(mode) || target.getComponent(mode)===1) return;
    previous.copy(mix);
    target.set(+(mode===0),+(mode===1),+(mode===2));
    dragX=dragY=hoverX=hoverY=0;
    if(paused || fixed || !visible){
      tiltX=tiltY=0; morph=1; mix.copy(target); renderAt(sec);
    } else { morph=0; start(); }
  }
  const handlers=new AbortController();
  const listen=(node,event,fn)=>node.addEventListener(event,fn,{signal:handlers.signal});
  listen(canvas,'pointerdown',e=>{
    if(!e.isPrimary || e.button!==0) return;
    drag={x:e.clientX,y:e.clientY};
    canvas.setPointerCapture(e.pointerId);
    hoverX=hoverY=0;
  });
  listen(canvas,'pointermove',e=>{
    if(!e.isPrimary) return;
    const rect=canvas.getBoundingClientRect();
    if(drag){
      const factor=4.6/Math.min(rect.width,rect.height);
      dragY+=(e.clientX-drag.x)*factor;
      dragX+=(e.clientY-drag.y)*factor;
      drag.x=e.clientX; drag.y=e.clientY;
      if(paused || fixed){tiltX=dragX; tiltY=dragY; renderAt(sec);}
    } else if(e.pointerType==='mouse'){
      hoverX=.36*((e.clientY-rect.top)/rect.height-.5);
      hoverY=.52*((e.clientX-rect.left)/rect.width-.5);
    }
  });
  listen(canvas,'lostpointercapture',()=>{drag=null;});
  listen(canvas,'pointerleave',()=>{hoverX=hoverY=0;});
  listen(canvas,'webglcontextlost',e=>{
    e.preventDefault();
    lost=true; canvas.style.visibility='hidden';
  });
  listen(canvas,'webglcontextrestored',()=>{
    lost=false; fit(); canvas.style.visibility=''; start();
  });
  listen(document,'visibilitychange',()=>{last=performance.now();start();});
  const sizeObserver=new ResizeObserver(()=>{
    if(canvas.clientWidth!==lastWidth || canvas.clientHeight!==lastHeight) fit();
  });
  const viewObserver=new IntersectionObserver(entries=>{
    visible=entries[entries.length-1].isIntersecting;
    if(visible){last=performance.now();start();}
  });
  function destroy(){
    destroyed=true;
    cancelAnimationFrame(frame);
    handlers.abort(); sizeObserver.disconnect(); viewObserver.disconnect();
    rotor.geometry.dispose(); material.dispose(); renderer.dispose();
  }
  fit();
  sizeObserver.observe(canvas);
  viewObserver.observe(canvas);
  start();
  return {renderAt,setPaused,setMode,destroy};
}
