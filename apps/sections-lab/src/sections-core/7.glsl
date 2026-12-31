void model(V p){
 float r=length(p.xz),y=p.y;W q=W(r,y);
 float bowl=ring(q,-10.,38.,-50.,44.,6.);
 part(max(abs(bowl)-.37,-39.-y),1);
 part(ring(q,36.,39.,-42.,-39.,1.),1);
 float ports=length(fold(p.xz,8.,.0)-W(21,0))-3.8;
 float thread=(9.55+.4*cos(y*T/1.5-ang(p.xz))-r)*.49;
 part(max(thread,max(-ports,min(ring(q,9.,36.,-41.,-38.,.28),ring(q,9.,13.,-42.,-32.5,.24)))),2);
 part(ring(q,29.,33.,-44.,-41.,.6),3);
 part(min(ring(q,13.,15.,-38.,-32.5,.29),max(slab(y,-38.,-33.),seg(q,W(14.,-34.),W(26.,-37.5))-.6)),4);
 part(min(ring(q,12.,33.,-32.5,-31.,.26),ring(q,6.,33.,28.,29.5,.26)),5);
 W u=fold(p.xz,48.,0.);u.y=abs(u.y);
 part(max(slab(y,-31.,28.),seg(u,W(31.65,0),14.9*cs(PI/48.))-.313),6);
 W h1=fold(p.xz,16.,floor(y/5.+.5)*PI/16.);
 float hole=length(W(h1.y,cyc(y,5.)))-1.46;
 part(max(max(abs(r-14.2)-.31,slab(y,-31.,28.)),-hole),7);
 // closed bypass poppet, return spring and bridge
 part(ring(q,-2.,7.9,26.4,28.,.32),3);
 float coil=length(W(r-5.,cyc(y-2.45*ang(p.xz)/T,2.45)))-.63;
 part(max(coil*.965,slab(y,15.,26.4)),8);
 part(min(ring(q,-2.,9.,14.,15.,.2),max(abs(p.z)-2.,ring(q,8.,9.,15.,28.,.12))),8);
 float bow=seg(W(abs(p.x),y),W(0,43.27),W(26,29.82))-.36;
 part(max(max(abs(p.z)-4.,bow),29.5-y),8);
}
void surface(V p,int i,bool cut){
 if(i==1&&!cut&& (length(p.xz)>38.||p.y>38.||p.y< -39.)){
 finish(V(.016,.193,.232),.53,.24);coat=.48;h=.008*texNoise(p*5.);
 }else if(i==6){
 float f=fb(p*V(5.,2.,5.));
 finish(V(.88,.402,.079)*(1.+.49*f),0.,.66);h=.031*f;glow=.12;
 }else if(i==3||i==4)finish(i==3?V(.021):V(.56,.052,.011),0.,.49);
 else alloy(steel,.255);
}
