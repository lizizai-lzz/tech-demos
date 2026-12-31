// Progressive studio integrator. Compiled in place of light.glsl's main.
uniform float passNo,focal,iris,lightTurn;
uint rng;
float randf(){
 rng=rng*747796405u+2891336453u;
 uint a=((rng>>((rng>>28u)+4u))^rng)*277803737u;
 return float((a>>22u)^a)/4294967296.;
}
W disk(){float theta=randf()*T;return cs(theta)*sqrt(randf());}
V tangent(V d){return normalize(cross(d,abs(d.y)>.9?V(0,0,1):V(0,1,0)));}
V perturb(V d,float size){
 W u=disk()*size;V a=tangent(d);
 return normalize(d+a*u.x+cross(d,a)*u.y);
}
mat3 rig;
V studio(V ray,float roughness){
 V v=ray*rig;
 float b=.012+roughness*roughness;
 // Graduated scrims, a strip, rim light and warm reflector
 return V(.081,.097,.121)*(.78+.55*v.y)
 +V(6.,5.48,4.87)*lamp(v,V(-1.,.82,.89),W(.47,.94),b)*(.19+1.13*sat(.45+v.y))
 +V(3.77,4.42,5.17)*lamp(v,V(1.,.09,.38),W(.34,1.62),b)*(.09+sat(1.2*v.z+.28*v.y))
 +V(5.,5.64,6.)*lamp(v,V(.28,1.,-1.),W(1.38,.13),b)
 +V(1.,.65,.42)*lamp(v,V(.02,-1.,.23),W(1.46,.58),b)
 +V(1.45)*lamp(v,V(-1.,-.51,-.24),W(.045,.79),b);
}
bool trace(V o,V d,int steps,float limit,float ep,out V p){
 float t=0.,k=keep>0?0.:dot(d,plane.xyz);
 if(k<-.000001)t=max(0.,-clipD(o)/k);
 if(k>.000001)limit=min(limit,-clipD(o)/k);
 for(int j=0;j<steps;j++){
 if(t>limit+ep)return false;
 p=o+t*d;float f=field(p);
 if(f<ep)return true;
 t+=f*.96;
 }
 return false;
}
float ridge(V p,V dir,int i,bool cut,float delta){
 V q=p+dir*delta;
 paint(q*scale,i,cut);
 return h;
}
V photo(V ro,V rd,W uv,float pix){
 V p;
 if(!trace(ro+3.38*rd,rd,310,3.8,.000019,p)){
 float t=exp(-.71*dot(uv-W(.55,.58),uv-W(.55,.58)));
 return V(.004,.005,.006)+V(.043,.054,.064)*t;
 }
 V outL=V(0.),weight=V(1.);
 int original=id;
 for(int step=0;step<3;step++){
 float ep=step==0?.000035:.00011;
 int i=id;bool cut=i!=keep&&clipD(p)>-ep;
 V mm=p*scale;
 paint(mm,i,cut);
 V al=col;float b=rough,m=metal,g=glow,c=coat,H=h;
 V n=normalAt(p,max(ep,min(.00073,.034/scale)));
 V N=n,U=tangent(n),D=cross(n,U);
 if(step==0){
 // Forward height samples in a metric tangent frame
 float de=clamp(pix*.51,.010/scale,.044/scale);
 V dh=(U*(ridge(p,U,i,cut,de)-H)+D*(ridge(p,D,i,cut,de)-H))/(de*scale);
 N=normalize(n-dh/(1.+.78*length(dh)));
 float marks=fb(mm*.72);
 if(m>.5){
 // etched finish, faint oxidation and directional scuffs
 float scratches=max(0.,texNoise(V(dot(mm,V(.21,1.,.46))*36.,mm.x*.36,mm.z*.91))-.244);
 float scuff=texNoise(V(dot(mm,V(.228,1.,.493))*9.,mm.x*.21,mm.z*.37));
 al*=1.+marks*.29-scratches*1.48+scuff*(cut?.33:.075);
 b+=scuff*(cut?.18:.094);
 b=clamp(b+marks*.145+scratches,.042,.86);
 N=normalize(N+.39*scratches*U);
 if(cut){m=.76;b*=.81;al*=1.26;}
 }
 if(cut){
 V sh=V(0.);
 for(int k=0;k<4;k++){
 V v=(k<2?U:D)*(k%2==0?-1.:1.);
 float e=raw(p+v*.037/scale);
 if(id!=i||e>0.)sh+=v;
 }
 float edge=min(1.,length(sh));
 N=normalize(N+sh*(m>.51?.315:.128));
 al*=1.-edge*(g>.11?.08:.32);
 }
 }
 V key=rig*normalize(V(-1.,.78,.81)),rim=rig*normalize(V(.72,.75,-.62));
 V L=perturb(key,.45),B=perturb(rim,.37);
 V start=p+n*.00023,q;
 float a=step==0?ao(p,perturb(n,.61)):ao(p,n);
 float s=trace(start,L,38,2.,.000044,q)?0.:1.;
 float t=trace(start,B,34,1.8,.000044,q)?0.:1.;
 V lam=V(1.32,1.166,.979)*s*sat(dot(N,L))
 +V(.94,1.07,1.23)*t*sat(dot(N,B))
 +V(.149,.178,.217)*a*(1.+.39*dot(N,rig[1]));
 // Local colour bleed from a cosine-distributed visibility sample.
 if(step==0&&m<.94){
 W u=disk();
 V ray=normalize(U*u.x+D*u.y+n*sqrt(max(.0001,1.-dot(u,u))));
 if(trace(start,ray,31,.65,.000052,q)){
 paint(q*scale,id,id!=keep&&clipD(q)>-.00009);
 lam+=col*.26;
 }else lam+=V(.052,.044,.036);
 }
 if(g>0.){
 // Finite scattering radius; integrate neighbouring pigment on cut tissue
 float thickness=0.;
 for(int j=0;j<5;j++)thickness+=sat(.5-field(p+B*(float(j)+.5)*1.17/scale)*scale);
 V diffuseAl=al;
 if(cut&&c<.89){
 W x=disk();V v=p+(x.x*U+x.y*D)*1.9/scale;
 if(raw(v)<=0.){paint(v*scale,id,true);diffuseAl=mix(al,col,.66);}
 }
 outL+=weight*g*diffuseAl*(V(.62,.351,.236)*(.37+.63*a)+V(1.7,.96,.62)*sat(.3-dot(n,B))*exp(-thickness*.76));
 }
 float nv=sat(-dot(N,rd));
 V F=mix(V(.034+.014*c),al,m);
 F+=(1.-F)*pow(1.-nv,5.)*(1.-.57*b);
 V R=reflect(rd,N);
 // Quartz. Trace into the violet zone, attenuate with distance and
 // allow two total internal reflections. Approximate milky inclusions.
 if(c>.89&&step==0){
 V dir=refract(rd,N,1./1.54);
 V v=p-n*.00053,behind=V(.22,.14,.39);float path=0.;int tir=0;
 for(int j=0;j<46;j++){
 float e=field(v);
 if(e>-.000045&&j>1){
 V nn=normalAt(v,.00018),rr=refract(dir,-nn,1.54);
 if(dot(rr,rr)>.2){
 behind=studio(rr,.16);
 if(trace(v+.00049*nn,rr,29,.9,.00007,q)){
 paint(q*scale,id,false);behind=col*1.2+.083*studio(reflect(rr,normalAt(q,.00031)),.14);
 }
 break;
 }
 if(++tir>2)break;
 dir=reflect(dir,nn);v-=nn*.00042;
 }else if(id!=i){behind=V(.62,.5,.71);break;}
 float dt=clamp(-e,.00012,.017);path+=dt;v+=dt*dir;
 }
 outL+=weight*.61*exp(-V(.247,.56,.125)*path*scale)*behind;
 al*=.39;
 }
 outL+=weight*al*lam*(1.-.956*m);
 if(g>.31&&c<.89){
 V v=R*rig;
 outL+=weight*V(.93,.86,.82)*(lamp(v,V(-.95,.16,.61),W(.036,.39),.023)+.84*lamp(v,V(-.72,-.37,.78),W(.076,.072),.024));
 }
 weight*=F*(m>.51&&cut?.55:1.);
 float rr=b*b;
 V ray=perturb(R,rr*.95);
 if(step==2||max(weight.x,max(weight.y,weight.z))<.011){
 outL+=weight*studio(R,b)*a;break;
 }
 if(dot(ray,n)<.001)ray=normalize(ray+n*(.004-dot(ray,n)));
 if(!trace(start,ray,66,2.5,.00006,q)){
 outL+=weight*studio(ray,b*.87);break;
 }
 p=q;rd=ray;
 }
 if(focus>0)outL=original==focus?outL+V(.52,.16,.025):outL*.2;
 return outL;
}
void main(){
 rng=uint(gl_FragCoord.x)+uint(gl_FragCoord.y)*65537u+uint(passNo+1.)*12379197u;
 V forward=V(cs(cam.x).y*cos(cam.y),sin(cam.y),cs(cam.x).x*cos(cam.y));
 V right=V(cos(cam.x),0.,-sin(cam.x)),up=cross(forward,right);
 basis=mat3(right*cos(cam.z)+up*sin(cam.z),up*cos(cam.z)-right*sin(cam.z),forward);
 rig=basis*mat3(V(cs(lightTurn),0.),V(cs(lightTurn+PI*.5),0.),V(0,0,1));
 W jitter=W(randf(),randf())-.5;
 W uv=(gl_FragCoord.xy+jitter-.5*res)*2./min(res.x,res.y);
 W lens=disk()*iris;
 V ro=basis*V(pan+lens,5.),rd=normalize(basis*V(uv/cam.w-5.*lens/(5.-focal),-5.));
 V c=photo(ro,rd,uv,2./(cam.w*min(res.x,res.y)));
 frag=vec4(clamp(c,V(0.),V(7.)),1.);
}
