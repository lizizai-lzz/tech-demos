W cell(W p){
 W v=W(6.35,10.9985226),a=mod(p+.5*v,v)-.5*v,b=mod(p,v)-.5*v;
 return dot(a,a)<dot(b,b)?a:b;
}
void model(V p){
 float z=abs(p.z),edge=box(p.xy,W(26,18)-.35)-.35;
 W u=abs(cell(p.xy));
 float wall=min(3.175-.0508-u.x,3.175-.0254-dot(u,W(.5,.8660254)));
 part(max(edge,max(wall,z-6.35)),1);
 part(max(edge,slab(z,6.35,7.62)),z<6.52?2:3);
}
void surface(V p,int i,bool cut){
 if(i==1)alloy(steel*V(1.,.86,.62),.24);
 if(i==2)finish(V(.34,.125,.024),.05,.34);
 if(i==3){
 W uv=rot(p.xy,.785*floor((abs(p.z)-6.52)*3.635))/1.58;
 bool twill=mod(floor(uv.x)-floor(uv.y),4.)<2.;
 if(twill)uv=uv.yx;
 float s=sin(PI*fract(uv.x)),g=texNoise(V(uv*W(94,2),p.z));
 finish(V(.018,.022,.025)*(twill?1.75:.66)*(.46+s+g),.45,.32+.15*g);
 h=.047*s+.002*g;coat=.26;
#ifdef TACTILE

 float v=texNoise(V(uv*W(54.,.67),0.));
 h+=v*.002;col*=.84+v*.72;rough=.33+v*.22;

#endif

 }
}
