float raw(V p){
 retained=1e5;dist=1e5;second=1e5;id=0;model(p*scale);return dist/scale;
}
float clipD(V p){return dot(plane.xyz,p)-plane.w;}
float field(V p){float d=max(raw(p),clipD(p));if(retained/scale<d){id=keep;return retained/scale;}return d;}
V normalAt(V p,float d){
 W t=W(d,0.);
 return normalize(V(field(p+t.xyy)-field(p-t.xyy),field(p+t.yxy)-field(p-t.yxy),field(p+t.yyx)-field(p-t.yyx))+1e-12);
}
mat3 basis;
float soft(V p,V dir){
 float v=1.,t=.002;
 for(int i=0;i<22;i++){
 float d=field(p+dir*t);v=min(v,4.7*d/t);
 if(t>.85||v<.025)break;
 t+=max(.0025,d);
 }
 return sat(v);
}
float ao(V p,V n){
 float a=1.,t=.007;
 for(int i=0;i<6;i++){
 a*=.71+.29*sat(field(p+t*n)*2.35/t);
 t*=2.27;
 }
 return a;
}
float lamp(V r,V n,W size,float b){
 n=normalize(n);V u=normalize(cross(n,V(0,1,0)));
 W p=abs(W(dot(r,u),dot(r,cross(n,u))));
 W s=size*dot(r,n);
 W f=smoothstep(-W(b),W(b),s-p)*size/(size+b*.31);
 return f.x*f.y;
}
V env(V d,float r){
 V v=d*basis;
 float b=.008+1.85*r*r;
 return V(.051,.064,.084)*(.84+.45*v.y)
 +V(3.8,3.49,2.84)*lamp(v,V(-.9,1.2,1.),W(.39,.84),b)
 +V(2.51,3.,3.64)*lamp(v,V(1.,.15,.29),W(.19,1.8),b)
 +V(4.,4.3,4.59)*lamp(v,V(.57,1.,-1.),W(1.4,.22),b)
 +V(.53,.385,.272)*lamp(v,V(-.3,-1.,.34),W(1.,.47),b)
 +V(1.38)*lamp(v,V(-1.,0.,-.48),W(.083,.88),b);
}
V film(V x){
 x*=.84;
 return pow(sat((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14)),V(1./2.2));
}
void paint(V p,int i,bool cut){
 rough=.43;glow=0.;coat=0.;metal=0.;h=0.;col=V(.5);surface(p,i,cut);
 float g=texNoise(p*37.);
 if(metal>.95 && cut){
 float a=texNoise(V((p.y+p.x*.26+p.z*.43)*57.,p.x*.89,p.z*.58));
 col*=.55+.39*g+.44*a;rough=.59+.2*a;metal=.57;h=.0021*a;
 }else col*=1.+.079*g;
}
uniform vec3 keyColor[12];
void main(){
 if(mode==3||mode==7){
 V p=probe+du*(gl_FragCoord.x-.5)+dv*(gl_FragCoord.y-.5);
 if(mode==7){W a=cs(T*gl_FragCoord.x/res.x);p=probe+a.x*du+a.y*dv;}
 float d=raw(p/scale);frag=vec4(d*scale,float(id),second,1.);return;
 }
 V forward=V(cs(cam.x).y*cos(cam.y),sin(cam.y),cs(cam.x).x*cos(cam.y));
 V right=V(cos(cam.x),0.,-sin(cam.x)),up=cross(forward,right);
 basis=mat3(right*cos(cam.z)+up*sin(cam.z),up*cos(cam.z)-right*sin(cam.z),forward);
 W uv=(gl_FragCoord.xy-.5*res)*2./min(res.x,res.y);
 if(mode>=4){
 V p=basis*V(pan+uv/cam.w,plane.w);
 float d=raw(p);int m=d>1.e-7?0:id;
 if(mode==5)frag=vec4(float(m)/255.,.5,0,1);
 else frag=vec4(keyColor[m]*(m>0&&focus>0&&focus!=m?.34:1.),1.);
 return;
 }
 float pixel=2./min(res.x,res.y)/cam.w;
 V ro=basis*V(pan,5.),rd=normalize(basis*V(uv/cam.w,-5.));
 float eps=min(.00009,pixel*.055),end=7.,t=3.48;
 float k=keep>0?0.:dot(rd,plane.xyz);
 if(k<-.000001)t=max(t,-clipD(ro)/k);
 if(k>.000001)end=min(end,-clipD(ro)/k);
 V p=ro;bool hit=false;
 for(int j=0;j<245;j++){
 if(t>end+eps)break;
 p=ro+t*rd;
 float d=field(p);
 if(d<=eps){hit=true;break;}
 t+=max(d*.96,eps);
 }
 if(mode==2){frag=vec4(float(hit?id:0)/255.,dot(p,forward)*.31+.5,0,1);return;}
 float grain=fract(52.982*fract(dot(gl_FragCoord.xy,W(.06711,.00584))))-.5;
 if(!hit){
 float a=exp(-.84*dot(uv-W(.18,.4),uv-W(.18,.4)));
 W q=(uv+W(0,.86))*W(1.55,11.);
 frag=vec4((V(.047,.059,.073)+V(.15,.171,.184)*a)*(1.-.53*exp(-dot(q,q)))+.009*grain,1);
 return;
 }
 int obj=id;bool cut=id!=keep&&clipD(p)>-eps*1.42;
 paint(p*scale,obj,cut);
 V al=col;float m=metal,b=rough,g=glow,c=coat;
 // Screen-space height gradient in world units.
 V dx=dFdx(p),dy=dFdy(p);W dh=W(dFdx(h),dFdy(h))/scale;
 V n=normalAt(p,max(.000045,min(pixel*.61,.00085)));
 V tx=cross(dy,n),ty=cross(n,dx);
 float det=dot(dx,tx);
 V grad=sign(det)*(dh.x*tx+dh.y*ty)/max(1e-12,abs(det));
 V N=normalize(n-grad/(1.+1.55*length(grad)));
 V L=basis*normalize(V(-.8,1.,.84)),B=basis*normalize(V(1.,.6,-.39));
 float oc=ao(p,n),ls=soft(p+n*.00045,L),bs=soft(p+n*.00045,B);
 float nv=sat(-dot(N,rd));
 V diff=V(.234,.275,.32)*(.9+.28*dot(N,basis[1]))*oc
 +V(1.17,1.056,.908)*ls*sat(dot(N,L))
 +V(.72,.861,1.)*bs*sat(dot(N,B))
 +g*V(.63,.39,.30)*(.39+.61*oc);
 V F=mix(V(.038+c*.039),al,m);F=F+(1.-F)*pow(1.-nv,5.)*(1.-.6*b);
 V R=reflect(rd,N);
 V spec=env(R,b)*(cut&&m>.5?.43:1.);
 if((m>.81||c>.89)&&!cut){
 V start=p+n*.0013;
 float u=.002;
 for(int j=0;j<26;j++){
 V q=start+u*R;float d=field(q);
 if(d<.00035){
 int i=id;paint(q*scale,i,i!=keep&&clipD(q)>-.00043);
 V nn=normalAt(q,.00064);
 V other=col*(.22+.49*sat(dot(nn,L)))+metal*env(reflect(R,nn),rough+b)*.34;
 spec=mix(spec,other*.59,.94-b*.61);break;
 }
 u+=d;if(u>1.27)break;
 }}
 V radiance=al*diff*(1.-.926*m)+F*spec*mix(oc,1.,.18);
 if(c>0.)radiance+=.035*c*env(R,.074)*oc;
 if(g>0.){
 // Estimate optical depth along the backlight using three short samples
 float thick=0.;
 for(int i=0;i<3;i++)thick+=sat(.5-field(p+B*(float(i)+.5)*.019)*95.);
 radiance+=al*g*V(1.23,.77,.63)*exp(-thick*1.28)*sat(.3-dot(N,B));
 }
 if(cut){
 float seamShade=1.;
 for(int j=0;j<4;j++){
 V t1=j<2?basis[0]:basis[1];t1-=dot(t1,n)*n;
 raw(p+t1*(j%2==0?-1.:1.)*max(pixel*.58,.0014));
 if(id!=obj)seamShade=g>.1?.946:.54;
 }
 radiance*=seamShade;
 float rim=smoothstep(0.,max(.0007,pixel*.79),-raw(p));
 radiance*=.66+.34*rim;
 }
 V result=film(radiance);
 if(focus>0)result=obj==focus?mix(result,V(1.,.61,.16),.39):result*.38;
 frag=vec4(result+.007*grain,1.);
}
