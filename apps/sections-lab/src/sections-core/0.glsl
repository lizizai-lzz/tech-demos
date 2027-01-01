// Open 6205. Raceway curvature slightly larger than rolling element.
void model(V p){
 float r=length(p.xy),z=abs(p.z);
 W q=W(r,z);
 float groove=length(q-W(19.25,0))-3.974;
 part(max(ring(q,12.5,16.95,-8.,7.5,.63),-groove),1);
 part(max(ring(q,21.55,26.,-8.,7.5,.68),-groove),2);
 W u=fold(p.xy,9.,0.)-W(19.25,0);
 float b=length(V(u,z));
 part(b-3.969,3);
 float rv=length(fold(p.xy,9.,PI/9.)-W(19.25,0));
 float shell=abs(min(b-4.31,z-.28))-.24;
 part(max(max(shell,abs(r-19.25)-1.92),.57-rv),4);
 part(min(max(rv-.56,z-.52),max(.52-z,(length(W(rv,(z-.52)*2.3))-.985)*.435)),5);
}
void surface(V p,int i,bool cut){
 float a=texNoise(V(length(p.xy)*95.,p.z*90.,ang(p.xy)*5.));
 alloy(i>=4?steel*V(.83,.69,.49):steel,i==3?.065:.225+.13*a);
 if(!cut&&i<3){col*=1.+.34*a;h=.0006*a;}
}
