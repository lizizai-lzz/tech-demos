W growth(V p){
 W u=p.xy+W(3.*sin(.033*p.z),1.4*sin(.065*p.z));u.y*=1.13;
 float a=ang(u);
 float r=length(u)*(1.+.057*sin(3.*a)+.028*sin(7.*a+p.z*.01));
 return W(r+min(1.,r*.04)*2.25*fb(p*V(.095,.095,.021)),a);
}
float year(float r){return r*.43+.38*sin(.37*r)+.123*sin(1.12*r);}
void model(V p){
 W q=growth(p);
 float b=5.*fb(p*V(.21,.21,.057));
 part(max(abs(p.z)-38.,(q.x-61.-b)*.395),q.x>56.?5:q.x>54.9?4:q.x<1.7?1:q.x<33.?2:3);
}
void surface(V p,int i,bool cut){
 W u=growth(p);
 float n=fb(p*V(4.,4.,.21));
 if(i==5){
 V c=cells(p*V(.31,.31,.08)+.37*fb(p*.56));
 float b=1.-exp(-11.*c.y);
 finish(mix(V(.034,.017,.009),V(.257,.123,.065),c.z)*(.29+.71*b+.42*n),0.,.78);h=.49*b+.17*n;
 }else{
 float r=year(u.x)+n*.08;
 float band=smoothstep(.23,.925,fract(r))*(1.-smoothstep(.938,1.,fract(r)));
 float ray=texNoise(V(cs(u.y)*435.,p.z*3.));
 V a=i==1?V(.36,.148,.051):i==2?V(.63,.267,.086):i==3?V(.89,.568,.24):V(.46,.198,.069);
 finish(mix(a,a*V(.46,.276,.147),band*band)*(1.+.44*n+.26*ray+.21*fb(p*.13)),0.,.48);
 h=.048*n+.018*ray+.025*band;
 }
}
