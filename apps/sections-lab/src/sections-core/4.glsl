V citrus(V p){
 p.z*=1.075;
 p.xy+=W(.55*sin(p.y*.17)+.8*sin(p.z*.13),.43*sin(.18*p.x+.044*p.z));
 return p;
}
float wedge(V p){
 float a=ang(p.xy);
 return a+.036*sin(a*4.)+.022*sin(a*3.+p.z*.065)+.015*texNoise(p*.22);
}
void model(V p){
 V u=citrus(p);
 float r=length(u.xy),d=length(u)-52.+.73*texNoise(p*.13)+3.*exp(-r*r/109.);
 float wall=r*sin(PI/11.-abs(cyc(wedge(u),T/11.)));
 float lim=-d-6.3+.71*fb(p*.29),axis=r-3.85-.9*texNoise(p*.32);
 float inside=min(lim,axis);
 // rounded sacs at segment corners
 float pulp=min(wall-.19,inside)-pow(max(0.,3.-abs(wall-.19-inside)),2.)/12.;
 float pore=1.05+.95*texNoise(p*1.2)-r;
 part(.76*max(d,min(pore,36.-abs(p.z))),d> -1.85+.45*texNoise(p*.62)?1:pulp>0.?4:inside>1.?3:2);
}
void surface(V p,int i,bool cut){
 float f=fb(p*.22);
 if(i==1){
 V c=cells(p*.99);float pit=exp(-c.x*c.x*11.);
 finish(mix(V(.86,.151,.016),V(.99,.45,.036),sat(.5+fb(p*.054)))*(1.+.27*f-.26*pit),0.,.34);
 h=-.172*pit+.048*fb(p*2.);glow=.16;
 if(length(citrus(p).xy)<2.6+f){col=V(.24,.128,.041)*(1.+f);h+=.16*f;}
 }else if(i<4){
 float a=fb(p*3.);
 finish((i==3?V(.98,.498,.325):V(.97,.775,.54))*(1.+.32*a),0.,.59);h=.063*a;glow=.27;
 }else{
 V u=citrus(p);float a=floor(wedge(u)*11./T+.5)*T/11.;
 u.xy=rot(u.xy,-a);u.y*=1.47-.014*u.x;u.z*=1.27-.012*u.x;
 V c=cells(u*V(.165,.68,.66)+V(.38*f,.74*f,.41*fb(p*.27+4.)));
 float skin=exp(-c.y*26.);
 V flesh=mix(V(.47,.017,.018),V(.95,.086,.065),sat(c.z*.57+.26+f*.77));
 finish(mix(flesh,V(1.,.486,.30),.19*skin),0.,.17+.08*c.z);
 glow=.37;h=.122*(1.-exp(-6.*c.y))-.09*c.x+.018*fb(p*3.1);coat=.21;
#ifdef TACTILE

 float streak=fb(u*V(.47,3.,2.7));
 col*=.83+.37*c.z+.35*streak+.19*f;
 h=.079*(1.-exp(-6.*c.y))-.072*c.x+.034*streak+.006*fb(p*4.);
 rough=.19+.13*streak;

#endif

 }
}
