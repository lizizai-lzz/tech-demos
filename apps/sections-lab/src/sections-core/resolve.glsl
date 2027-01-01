uniform sampler2D accum;
uniform vec2 res;
uniform float exposure;
out vec4 frag;
void main(){
 vec2 uv=(gl_FragCoord.xy/res-.5)*2.;
 vec3 c=texelFetch(accum,ivec2(gl_FragCoord.xy),0).rgb;
 vec3 x=c*exposure*.89*(1.-.161*dot(uv,uv));
 float g=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5;
 x=pow(clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.),vec3(1./2.2));
 frag=vec4(x+.011*g,1.);
}
