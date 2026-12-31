// Driver axis y. Gap extends from radius 24 to 27.
void model(V p){
 float r=length(p.xz),y=p.y;W q=W(r,y);
 part(min(ring(q,6.,60.,-55.,-47.,.73),ring(q,6.,24.,-47.,-14.,.45)),1);
 part(ring(q,32.,64.,-47.,-27.,1.34),2);
 part(ring(q,27.,60.,-27.,-17.,.39),1);
 part(ring(q,24.86,25.2,-33.,2.,.06),3);
 part(ring(q,25.2,26.23,-32.,-12.,.17),4);
 float arch=seg(q,W(54.,-12.),W(92.,42.))-2.6;
 W spoke=fold(p.xz,8.,0.);
 float port=length(fold(p.xz,8.,PI/8.)-W(96.,0))-2.34;
 float frame=min(ring(q,44.,59.,-17.,-11.,.66),max(arch,abs(spoke.y)-6.));
 frame=min(frame,ring(q,50.,58.,-11.,-5.5,.34));
 part(max(-port,min(frame,ring(q,87.,100.,40.,45.,.62))),5);
 float wave=-5.+1.24*(1.-cos((r-25.2)*T/6.2));
 part(max(slab(r,25.2,52.),.56*(abs(y-(r<50.?wave:-5.))-.5)),6);
 float cone=.682*(r-25.2)+.0038*(r-25.2)*(r-25.2);
 part(max(slab(r,25.2,77.),(abs(y-cone)-.74)*.65),7);
 part(max( abs(length(W(r,y+22.))-41.05)-.46,max(-y,(cone+.74-y)*.61)),7);
 float roll=max(abs(length(q-W(82.,45.5))-5.)-.57,45.5-y);
 part(max(77.-r,min(roll,ring(q,86.46,92.,45.,46.12,.13))),8);
}
void surface(V p,int i,bool cut){
 float f=fb(p*2.);
 if(i==1)alloy(steel,.25);
 if(i==2)finish(V(.066,.058,.053)*(1.+.28*f),.26,.55);
 if(i==3)finish(V(.29,.083,.016),.28,.43);
 if(i==4){alloy(copper,.2);float w=cos(24.*p.y);h=.031*w;col*=.81+.19*w;}
 if(i==5){if(cut)alloy(steel,.26);else finish(V(.033,.036,.041),.61,.37);h=.057*f;}
 if(i==6){finish(V(.66,.279,.041)*(1.+.32*f),0.,.46);h=.023*(sin(p.x*17.)+sin(p.z*17.));}
 if(i==7){finish(V(.042,.042,.039)*(1.+.56*f),0.,.6);h=.098*f;}
 if(i==8)finish(V(.012,.014,.016),0.,.4);
}
