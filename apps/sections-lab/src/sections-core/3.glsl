void model(V p){
 float y=p.y,r=length(p.xz);W q=W(r,y);
 float rib=length(W(r-4.58,cyc(y-13.,3.)))-1.34;
 float ins=min(min(ring(q,-6.,5.,-8.,28.,.45),max(rib,slab(y,11.5,26.5))),max(r-(2.45+.108*(y+30.)),slab(y,-30.,-8.)));
 float bore=y>-9.?1.65:1.25;
 // internal partition avoids discontinuous distance steps
 int core=r>=bore?1:y>4.?3:y>1.?4:y>-6.?5:y>-9.?4:r<.8&&y>-29.?6:7;
 part(ins,core);
 float nut=max(hex(p.xz)-8.,ring(q,5.,9.18,-4.,3.,.52));
 float crimp=ring(q,5.,6.5,3.,5.,.39);
 float seat=ring(q,5.,9.65,-9.,-4.,.38);
 float thread=6.34+.66*sat(1.22-abs(cyc(y/1.25-ang(p.xz)/T,1.))*3.24);
 float tube=max(ring(q,5.,7.,-28.,-9.,.21),(r-thread)*.49);
 part(min(min(nut,crimp),min(seat,tube)),2);
 part(ring(q,7.02,10.,-10.5,-9.,.39),8);
 part(min(ring(q,-3.,3.,28.,34.,.31),ring(q,-4.,3.72,31.,35.,.92)),3);
 part(ring(q,-2.,1.25,-31.5,-30.,.065),7);
 W u=W(p.x-3.15,-p.y-30.4);
 float elbow=u.x>0.&&u.y>0.?abs(length(u)-2.55):min(seg(p.xy,W(5.7,-28),W(5.7,-30.4)),seg(p.xy,W(3.15,-32.95),W(-1,-32.95)));
 part(max(max(box(W(elbow,p.z),W(.57,1.12))-.08,y+28.),-1.-p.x),9);
}
void surface(V p,int i,bool cut){
 if(i==1)finish(V(.87,.846,.754),0.,cut?.47:.14);
 else if(i==4||i==5){finish(i==4?V(.31,.17,.076):V(.045,.032,.024),.18,.54);col*=1.+fb(p*18.);}
 else alloy(i==6?copper:i==8?steel*.42:i==3?steel*.63:i==7?steel*.71:steel,.21);
}
