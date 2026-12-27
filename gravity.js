// An analytic lens maps each image-plane ray to an orbit on a thin disk.
// The secondary image and photon rim are separate, tightly compressed paths.
export const gravity = `
const vec3 fire=vec3(1.,.275,.043);
const vec3 amber=vec3(1.,.56,.19);
const vec3 silk=vec3(1.,.88,.64);

float sq(float x){return x*x;}
float fall(float d,float width){return exp(-abs(d)/width);}

// Approximate the impact parameter relation for an inclined annulus.
// The positive root gives the first crossing of the equatorial plane.
vec3 crossing(vec2 p,float tilt){
 float b=max(.0001,length(p));
 float mu=-p.y/sqrt(p.y*p.y+sq(b*tilt));
 float a=max(.0001,1.-mu*mu);
 float f=.345*sq(1.-mu);
 float r=2.*b*b/(sqrt(f*f+4.*a*b*b)+f);
 return vec3(r,p.x*sqrt(a)/b,mu);
}

vec3 plasma(vec3 hit,float clock,float intensity){
 float r=hit.x;
 float rad=max(1.05,r);
 // A bounded shear keeps adjacent streamlines smooth over long sessions.
 float drift=.32*clock+1.17*sin(.16*clock+2.6*log(rad))+.43*cos(.18*clock-3.5*log(rad));
 vec2 dir=rot(drift-.43)*hit.yz;
 float path=log(rad)+.023*noise(4.*dir+rad*3.);
 // Filter the thin magnetic streams that project to subpixel widths.
 float footprint=fwidth(log(rad))+.15*length(fwidth(dir));
 float fine=1.-smoothstep(.003,.013,footprint);
 float broad=1.-smoothstep(.01,.034,footprint);
 float warp=noise(2.2*dir+path*13.);
 float arms=.62*noise(path*31.+dir*3.6+warp*1.2)+.38*noise(path*73.+dir*4.5);
 float filament=noise(path*156.+dir*12.+warp*2.3);
 float dust=noise(path*86.+dir*17.+warp*2.3);
 float smoke=noise(6.6*dir+path*4.+clock*.07);
 arms=mix(.29+.47*smoke,arms,broad);
 dust=mix(.49,dust,fine);
 float thread=.5+fine*(.32*sin(171.*path+4.2*warp+3.3*dir.x)+.62*(filament-.5));
 float detail=.03+.97*arms+.53*dust+.32*thread;
 float heat=exp(-.302*(rad-1.));
 float power=smoothstep(1.08,1.44,r)*heat*heat;
 float doppler=1.-.56*hit.y;
 vec3 color=mix(fire,silk,pow(heat,2.)*.69);
 color+=amber*.24*thread;
 color*=power*doppler*(.09+detail*detail*1.31);
 color+=silk*fall(r-1.42,.09)*heat*doppler*1.24;
 return color*intensity;
}
void main(){
 float aspect=resolution.x/resolution.y;
 float scale=.176*min(1.,.36+.44*aspect)*(1.+.026*beat+.016*bass);
 vec2 plane=(vUv-.5)*vec2(aspect,1.);
 plane+=vec2(.026*mouse.x,.02*mouse.y-.014);
 vec2 p=rot(.185+.022*sin(time*.17)+.032*mouse.x)*plane/scale;
 float b=max(.001,length(p)),edge=b-1.;
 vec2 unit=p/b;
 float inclination=.126+.013*sin(time*.23)+.038*mouse.y;
 float clock=time*.4;
 float energy=.99+.46*beat+.16*bass;
 vec3 c=vec3(.006,.007,.017);
 if(b>1.){
  // Radial displacement folds the far star field over the Einstein ring.
  float bend=b-1.82/b+.32*log(max(.005,1.-1./b));
  vec2 sky=rot(.14+time*.0022)*unit*bend;
  vec2 q=sky+vec2(.01*time,-.012*time);
  float haze=fbm(.81*q+1.43*noise(q*1.4));
  float knot=fbm(q*vec2(.75,1.8)+1.68*haze);
  float band=exp(-abs(.55*sky.x+sky.y-.8*haze)*.65);
  c+=vec3(.12,.16,.32)*pow(haze,3.)*(.5+.8*band);
  c+=vec3(.77,.36,.15)*pow(knot,4.)*band;
  c+=vec3(.86,.89,1.)*(stars(sky,8.5,7.)+.61*stars(sky,18.,8.)+.22*stars(sky,35.,4.));
  c+=vec3(.74,.8,1.)*stars(sky,4.6,21.)*1.18;
  c+=fire*.23*fall(edge,.91)*(.52+haze*.92);
  c*=smoothstep(.0,.21,edge);
 }
 float rim=1.24*fall(edge,.011)+.24*fall(edge,.07)+.052*fall(edge,.24);
 c+=mix(amber,silk,.42)*rim*(1.-.59*unit.x)*energy;
 float lens=1.099+.021*unit.y;
 float secondary=fall(b-lens,.022)*(1.-.46*unit.x);
 c+=mix(fire,silk,.62)*secondary*(.64+.45*noise(17.*unit-clock));
 c+=amber*.29*fall(b-lens,.09)*energy;
 float arc=b-lens-.29*pow(max(0.,-unit.y),.75);
 float caustic=.22+.92*noise(rot(clock*.4)*unit*9.+arc*43.);
 c+=mix(amber,silk,.4)*smoothstep(.05,.7,-unit.y)*energy*(.54*fall(arc,.081)*caustic+.21*fall(arc,.017));
 // Direct, upper and reflected images of the accretion flow.
 vec3 hit=crossing(p,inclination);
 c+=plasma(hit,clock,energy);
 float beam=p.y+inclination*sqrt(1.64+p.x*p.x);
 float falloff=exp(-.5*abs(p.x));
 c+=fire*fall(beam,.206)*falloff*.82;
 c+=amber*fall(beam,.038)*falloff*.93;
 c+=silk*fall(beam,.009)*falloff*energy;
 // Bright forward-scattered light on the approaching side of the disk.
 float glint=exp(-1.3*sq(p.x+1.28));
 float filament=beam+.027*sin(p.x+time*.57);
 c+=amber*glint*fall(filament,.122)*energy;
 c+=silk*glint*fall(filament,.019)*1.64*energy;
 c+=fire*.26*fall(beam,.48)*glint;
 c+=silk*glint*fall(beam+.108,.014)*.64;
 c+=amber*glint*fall(beam+.182,.007)*.37;
 float pulseWave=abs(fract(.87*edge-.36*time)-.5);
 c+=amber*echo*exp(-pulseWave*29.)*exp(-b*.56)*smoothstep(.01,.22,edge);
 c=palette(c);
 c=1.-exp(-c*1.19);
 c*=1.-.46*pow(length(vUv-.5),1.6);
 c+=(hash(gl_FragCoord.xy)-.5)*.018;
 gl_FragColor=vec4(c,1.);
}
`;
