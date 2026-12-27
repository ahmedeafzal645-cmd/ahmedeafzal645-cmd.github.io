// A flight through stacked, rotating beveled glass apertures. Each layer
// intersects a view ray with a plane at a fixed world-space depth.
export const flux = `
vec2 rail(float z){
 return vec2(.63*sin(z*.173)+.16*cos(z*.39),
             .43*cos(z*.226)+.19*sin(z*.309));
}
float glow(float x, float w){
 return w*w/(x*x+w*w);
}
void main(){
 vec2 uv=(vUv-.5)*resolution/min(resolution.x,resolution.y);
 float flight=3.45*time+1.35*sin(.47*time);
 vec2 origin=rail(flight)+.16*mouse;
 vec2 target=(rail(flight+5.5)-origin)/5.5+.069*mouse;
 float roll=.17*sin(.26*time)+.06*mouse.x;
 vec2 ray=rot(roll)*uv*(1.54-.018*beat)+target;
 float pixel=1.22/min(resolution.x,resolution.y);
 vec3 indigo=mix(vec3(.003,.115,.58),vec3(.235,.012,.84),tone);
 vec3 laser=mix(vec3(.05,.92,.82),vec3(.04,.38,1.37),tone);
 vec3 ice=mix(vec3(.38,.72,1.),vec3(.77,.75,1.),tone);
 float center=length(ray);
 // A longer shutter near the outside keeps nearby edges from sparkling.
 float shutter=.014*center;
 vec3 col=vec3(.002,.001,.016);
 col+=indigo*exp(-9.*center)+laser*.67*exp(-18.*center);
 col+=ice*1.5*exp(-center*49.);
 // Stop at the outer cone of the tunnel. Near the screen edge this
 // avoids processing twenty or more invisible apertures per pixel.
 int stop=int(min(29.,5.42/max(.01,center)));
 for(int i=stop;i>=0;i--){
   float z=floor(flight)+float(i)+1.;
   float depth=z-flight;
   float scale=1.4+.071*sin(.6*z-time*.76)+.035*bass+.029*beat;
   vec2 p=(origin+ray*depth-rail(z))/scale;
   float turn=.145*z+.58*sin(.158*z)+.14*time;
   vec2 q=rot(turn)*p;
   vec2 u=abs(q);
   float diagonal=.5*u.x+.8660254*u.y;
   float fold=abs(mix(u.y,.5*u.y-.8660254*u.x,step(u.x,diagonal)));
   float d=max(u.x,diagonal);
   d=max(d,.8660254*d+.5*fold-.117);
   float edge=d-1.;
   if(abs(edge-.09)>.76)continue;
   float line=pixel*depth+.59*shutter;
   float corner=abs(fold-.41);
   float beam=.5+.5*sin(6.*q.y+4.*q.x+.4*z+.34*time);
   float pulse=.5+.5*cos(depth*.64+time*1.7);
   pulse*=pulse;pulse*=pulse;
   float accent=.43+.57*cos(2.0944*z);
   float reflectance=.24+.7*beam*beam*beam;
   vec3 hue=mix(indigo,laser,.49+.49*sin(1.8*q.y-1.4*q.x+.21*z));
   float rim=glow(edge,.007+line*.68+.48*shutter);
   float outer=glow(edge-.093,.004+line*.62);
   float scatter=glow(edge,.075);
   float brightness=(.79+.34*bass+.50*beat+echo*pulse)*(.64+.36*accent)/(1.+.42*center);
   vec3 glass=indigo*.023;
   glass+=hue*(.25*reflectance+.48*accent)*glow(edge-.078,.036);
   glass+=laser*(.16+1.02*reflectance)*glow(corner,.028);
   glass+=laser*(.3+reflectance)*glow(corner-.06,.009);
   float etch=abs(fract(fold*27.+z*.32)-.5);
   float fluting=mix(glow(etch,.085+min(.13,line*5.)),.45,smoothstep(.008,.024,line))*smoothstep(.18,.27,fold);
   glass+=ice*fluting*.62*glow(edge-.061,.019);
   glass+=laser*.21*glow(edge-.3,.34)*smoothstep(.35,.45,fold);
   glass+=hue*.086*glow(edge-.028,.006);
   glass+=ice*(.33+beam)*outer*reflectance;
   float frame=smoothstep(-line,line+.001,edge)*(1.-smoothstep(.133,.148+line,edge));
   float fade=smoothstep(.0,1.32,depth)*(1.-smoothstep(15.,30.,depth));
   fade*=1.-smoothstep(.39,.75,abs(edge-.09));
   col=mix(col,glass,frame*fade*.88);
   vec3 energy=hue*(scatter*.47+glow(edge,.25)*.081);
   energy+=hue*.12*glow(edge-.208,.078)*glow(corner,.047);
   energy+=ice*.39*glow(edge-.057,.006)*glow(fold,.19);
   energy+=hue*rim*1.42+ice*rim*rim*1.25;
   energy+=indigo*glow(edge+.06,.02+line)*(.15+.33*accent);
   energy+=laser*glow(edge-.185,.004+line)*(.07+echo*pulse*.6);
   col+=energy*brightness*(.25+reflectance)*fade;
 }
 float r=length(uv);
 float a=atan(ray.y,ray.x);
 vec2 filament=vec2(a*34.,1.15/max(.07,center)+flight*1.03);
 vec2 id=floor(filament);
 vec2 xy=fract(filament)-.5;
 float fire=hash(id);
 float streak=glow(xy.x,.042+min(.15,.035/max(.01,center)))*glow(xy.y,.078)*smoothstep(.82,.99,fire);
 col+=ice*streak*smoothstep(.09,.34,center)*(.38+.24*bass);
 float shine=glow(ray.y,.0026)*glow(ray.x,.25);
 col+=laser*(.22+.25*beat)*shine;
 col+=ice*(.25+.55*beat)*glow(center,.069);
 col*=1.12/(1.+r*r*.58);
 col=1.-exp(-col);
 col+=(hash(gl_FragCoord.xy)-.5)*.017;
 gl_FragColor=vec4(col,1.);
}`;
