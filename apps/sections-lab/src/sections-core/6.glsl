V form(V p){return p*V(.91,1.14,1.)+V(5.*sin(.055*p.y),4.*sin(p.z*.051+p.x*.062),2.*sin(p.x*.07));}
float zone(V p){return length(form(p))+3.47*fb(p*.087);}
float seed,tip;
void model(V p){
 V u=form(p);float l=length(u);
 float r=zone(p),d=max((r-59.+5.5*fb(p*.19))*.335,(38.-r)*.53);
 int m=r>53.?1:r>46.?2:r>40.2?3:4;
 seed=.5;tip=0.;
 if(l<44.&&l>16.){
 // Local lattice on latitude bands. Prism axes point inward.
 float lat=floor(atan(u.y,length(u.xz)+.0001)*22./PI+.5);
 float az=ang(u.xz)/T+.5;
 for(int j=-1;j<=1;j++){
 float row=lat+float(j);if(abs(row)>11.)continue;
 float la=PI*row/22.,count=max(1.,floor(44.*cos(la)));
 for(int k=-1;k<=1;k++){
 float ix=mod(floor(az*count+.5)+float(k),count);
 vec4 t=textureLod(tex,V(ix+.5,row+.5,6.5)/64.,0.);
 W a=cs(T*((ix+.48*(t.x-.5))/count-.5)),b=cs(la+.061*(t.y-.5));
 W v=rot(W(dot(u.xz,a),u.y),-atan(b.y,b.x));
 W crossp=rot(W(dot(u.xz,W(-a.y,a.x)),v.y),4.*t.z);
 float w=hex(crossp),end=35.-11.*t.w*t.w;
 float s=max(max(w-2.22-t.z*1.12,(end+1.18*w-v.x)*.62),v.x-43.)*.61;
 if(s<d){d=s;seed=t.z;tip=sat((40.-v.x)/(40.-end));m=4;}
 }}
 }else if(l<=16.)d=min(d,(22.-l)*.55);
 part(d,m);
}
void surface(V p,int i,bool cut){
 float f=fb(p*.52);
 if(i==1){
 finish(mix(V(.041,.034,.026),V(.232,.125,.056),sat(.24+fb(p*.18)))*(1.+1.3*f),0.,.63);
 h=.48*fb(p*1.1);
 }else if(i==2){
 float r=zone(p);
 float band=sat(.49+.44*sin(3.6*r+1.8*sin(2.*r))+.24*sin(r*19.)+f*.38);
 finish(mix(V(.093,.12,.145),V(.75,.677,.514),band),0.,.24);glow=.17;
 }else if(i==3){
 V c=cells(p*.39);
 finish(V(.588,.523,.631)*(.67+.62*c.z+f*.26),0.,.22);glow=.17;
 }else{
 float a=sat(.25+seed*.41+tip*.54+.31*f);
 finish(mix(V(.373,.214,.558),V(.068,.005,.168),a)*(.9+f*.69),.12,.095);coat=1.;glow=.41;
 }
}
