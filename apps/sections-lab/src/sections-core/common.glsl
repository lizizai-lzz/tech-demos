uniform sampler3D tex;
uniform vec2 res,pan;
uniform vec4 cam,plane;
uniform vec3 probe,du,dv;
uniform int mode,focus;
uniform float scale;
out vec4 frag;
#define PI 3.14159265
#define T 6.28318531
#define V vec3
#define W vec2
#define sat(x) clamp(x,0.,1.)
float texNoise(V p){return textureLod(tex,(p+.5)/64.,0.).r-.5;}
float fb(V p){return texNoise(p)+.5*texNoise(p*2.07)+.25*texNoise(p*4.21)+.125*texNoise(p*8.61);}
W cs(float t){return W(cos(t),sin(t));}
W rot(W p,float a){return mat2(cs(a),cs(a+1.5707963))*p;}
float cyc(float a,float period){return mod(a+.5*period,period)-.5*period;}
float box(W p,W b){W q=abs(p)-b;return min(0.,max(q.x,q.y))+length(max(q,0.));}
float ring(W p,float l,float r,float a,float b,float f){return box(p-W(l+r,a+b)*.5,W(r-l,b-a)*.5-f)-f;}
float slab(float x,float a,float b){return max(a-x,x-b);}
float seg(W p,W a,W b){W d=b-a;return length(p-a-sat(dot(d,p-a)/dot(d,d))*d);}
float hex(W p){p=abs(p);return max(p.x,dot(p,W(.5,.8660254)));}
float ang(W p){return atan(p.y,p.x+1e-9);}
W fold(W p,float n,float phase){return length(p)*cs(cyc(ang(p)-phase,T/n));}
uniform int keep;
float retained,dist,second;
int id;
void part(float d,int i){
 if(i==keep)retained=min(retained,d);
 if(d<dist){second=dist;dist=d;id=i;}else second=min(second,d);
}
// Surface response in linear light. Height uses model millimetres.
V col;
float metal,rough,h,glow,coat;
V steel=V(.62,.655,.69),copper=V(.86,.335,.122),ivory=V(.83,.74,.54);
void finish(V c,float m,float r){col=c;metal=m;rough=r;}
void alloy(V c,float r){finish(c,1.,r);}
// 3D cellular material coordinates. Returns nearest radius, border proxy, seed.
V cells(V p){
 V g=floor(p),f=fract(p);float a=9.,b=9.,v=0.;
 for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){
 V j=V(x,y,z);
 vec4 t=textureLod(tex,(g+j+.5)/64.,0.);
 V d=j+.14+t.rgb*.72-f;
 float k=dot(d,d);if(k<a){b=a;a=k;v=t.a;}else b=min(b,k);
 }
 return V(sqrt(a),sqrt(b)-sqrt(a),v);
}
