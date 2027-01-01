// Circular axial profiles, alternately rotated along z.
void model(V p){
 float z=abs(p.z)-32.;
 part(max(z,min(length(p.xy),length(fold(p.xy,6.,T*p.z/136.)-W(3.45,0)))-1.725),1);
 part(max(z,length(fold(p.xy,10.,-T*p.z/223.)-W(7.395,0))-2.22)*.973,2);
 part(max(z,length(fold(p.xy,16.,T*p.z/311.)-W(11.835,0))-2.22)*.969,3);
}
void surface(V p,int i,bool cut){
 W u=rot(p.xy,-T*p.z/(i==1?136.:i==2?-223.:311.));
 float scratches=fb(V(u*35.,p.z*.33));
 alloy(i==1?V(.35,.38,.42):V(.82,.85,.84),.27+.17*scratches);
 col*=1.+.22*scratches;h=.002*scratches;
}
