// Periodic seam on a sphere. Arc correction spaces paired stitches.
W seam(V p){
 float t=ang(p.xz),u=atan(p.y,length(p.xz)+1e-6);
 for(int k=0;k<3;k++){
 float a=.925*sin(t*2.),b=1.85*cos(t*2.);
 float dt=((u-a)*b+cyc(ang(p.xz)-t,T)*pow(cos(a),2.))/(b*b+pow(cos(a),2.));
 t+=clamp(dt,-.13,.13);
 }
 float a=.925*sin(2.*t);
 V n=V(cos(a)*cos(t),sin(a),cos(a)*sin(t));
 return W(36.8*length(normalize(p)-n)*sign(u-.925*sin(2.*ang(p.xz))),cyc((t+.121*sin(4.*t)-.008*sin(8.*t))*108./T,1.)*3.15);
}
void model(V p){
 float r=length(p),d=r-36.8;
 if(d>1.2){part(d-.64,8);return;}
 if(d< -1.45){
 float a=r+.087*texNoise(p*1.8);
 part(d,r<10.3?1:r<13.6?2:r<16.2?3:a<27.8?4:a<31.1?5:a<34.4?6:7);return;
 }
 W uv=seam(p);float s=abs(uv.x);
 float thread=length(W(seg(W(s,uv.y),W(.12,-.82),W(2.35,.81)),d+.13-.26*sin(min(s,2.52)*1.24)))-.46;
 float leather=d+.33*exp(-s*3.);
 part(.63*min(thread,leather),thread<0.||thread<leather?9:8);
}
void surface(V p,int i,bool cut){
 if(i==8){
 V c=cells(p*3.9);float g=fb(p*.44),s=abs(seam(p).x);
 finish(V(.82,.734,.558)*(1.+.21*g-.77*exp(-s*4.)),0.,.49);
 h=.038*c.y+.025*g;
#ifdef TACTILE
h*=1.62;col*=.96+.16*g+.09*c.y;
#endif

 }else if(i==9){finish(V(.45,.008,.015),0.,.4);h=.018*fb(p*14.);}
 else if(i==1){V c=cells(p*1.3);finish(V(.49,.235,.084)*(.39+c.z+fb(p*4.)*.52),0.,.69);h=.025*c.z;
#ifdef TACTILE

 V u=p+.27*V(fb(p*2.),fb(p*2.+21.),fb(p*2.+36.));
 c=cells(u*1.43);
 float d=fb(u*7.);
 float pits=smoothstep(.21,.45,texNoise(u*9.))+exp(-44.*c.y)*sat(.37+fb(u*4.));
 float tint=sat(.12+.79*c.z+.47*d);
 col=mix(V(.132,.044,.014),V(.71,.399,.165),tint)*(1.-.64*pits+.42*d);
 h=.017*c.z-.042*pits+.023*d;

#endif
}
 else if(i<=3)finish(i==2?V(.03,.024,.019):V(.49,.061,.038),0.,.54);
 else{
 float r=length(p)*2.6+.46*fb(p*1.4);
 float t=floor(r)*4.31;
 V fibre=V(fract(r)*2.,dot(p,V(cs(t),sin(1.23*t)))*4.,p.z*.6);
 float f=fb(fibre)+.41*texNoise(p*23.);
 finish((i==5||i==7?ivory:V(.177,.156,.131))*(.74+.29*sin(PI*fract(r))+1.48*f),0.,.69);
 h=.065*f;
#ifdef TACTILE

 float l=length(p)*1.72+.39*fb(p*.84);
 float turn=floor(l)*4.19;
 float wind=dot(p,normalize(V(cs(turn),sin(turn*2.319))))*1.84+.18*fb(p);
 W uv=W(l,wind);
 float strand=1.-sat(length((fract(uv)-.5)*1.58));
 float fray=fb(V(l*14.,wind*13.,p.z*4.));
 float fibreTint=texNoise(V(floor(uv),p.z*.03));
 col=(i==5||i==7?ivory:V(.186,.172,.156))*max(.13,.32+strand*1.05+fibreTint*.54+fray*1.21);
 h=.143*strand+.032*fray;

#endif

 }
}
