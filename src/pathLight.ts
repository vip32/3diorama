import { BVHShaderGLSL } from 'three-mesh-bvh'
import { highCloud, skinScatter } from './shadows'
import { cloudTransmittance } from './cloudShadow'

// Next-event estimation of the finite sun and importance sampling of the
// diffuse / GGX lobes. Camera samples and sun directions come from settle.ts.
// The dome contains the solar aureole but omits the disc, avoiding double light.
export const pathLight = `
precision highp usampler2D;
${BVHShaderGLSL.common_functions}
${BVHShaderGLSL.bvh_struct_definitions}
${BVHShaderGLSL.bvh_ray_functions}
${cloudTransmittance}
${highCloud}
${skinScatter}
uniform BVH bvh;
uniform vec2 tileOrigin;
layout(location=1) out vec4 indirect;
uniform sampler2D atUV, atNormal, dome, distanceMap;
uniform sampler2D surface0,surface1,surface2,atlas0,atlas1,atlas2;
uniform mat4 invProjection;
uniform vec3 sunlight, sunDir, fogLight;
uniform float sampleNo, envStrength, fogDensity, castStrength, deckStrength;
const float pi=3.14159265359;
struct Finish {
  vec3 pigment;
  float metal;
  float rough;
  float enamel;
  vec3 emission;
};
Finish unpackFinish(vec4 base, vec4 n, vec4 detail) {
  return Finish(base.rgb*base.rgb,base.a,max(.07,n.a),detail.a,detail.rgb);
}
mat3 frame(vec3 n) {
  vec3 t=normalize(cross(abs(n.z)<.999 ? vec3(0,0,1):vec3(0,1,0),n));
  return mat3(t,cross(n,t),n);
}
// Cranley-Patterson rotations of a 3D low-discrepancy sequence. Independent
// pixel offsets keep silhouettes static between repeated exposures.
vec3 samples(float bounce){
  vec3 p=fract(vec3(gl_FragCoord.xy+tileOrigin,bounce+1.)*vec3(.1031,.103,.0973));
  p+=dot(p,p.yxz+33.33);
  return fract((p.xxy+p.yxx)*p.zyx + sampleNo*vec3(.81917251,.67104361,.54970048));
}
vec3 sky(vec3 d){
  vec2 uv=vec2(atan(d.z,d.x)*.5,asin(clamp(d.y,-1.,1.)))/pi+.5;
  return textureLod(dome,uv,0.).rgb*envStrength;
}
vec3 fresnel(Finish m,float c){
  vec3 f=mix(vec3(.04),m.pigment,m.metal);
  f+=m.enamel*.04*(1.-f);
  return mix(f,vec3(1.),pow(clamp(1.-c,0.,1.),5.));
}
float maskG1(float alpha,float c){
  return 2.*c/max(.00001,c+sqrt(alpha*alpha+(1.-alpha*alpha)*c*c));
}
vec3 sunBRDF(Finish m, vec3 n, vec3 v, float nl, vec3 cosine){
  vec3 h=normalize(v+sunDir);
  float nv=max(.00001,dot(n,v)), nh=max(0.,dot(n,h));
  vec3 F=fresnel(m,max(0.,dot(v,h)));
  float a=m.rough*m.rough;
  float d=1.+nh*nh*(a*a-1.);
  float D=a*a/(pi*d*d);
  float G=maskG1(a,max(0.,nl))*maskG1(a,nv);
  return (1.-F)*(1.-m.metal)*m.pigment*(cosine/pi)+F*(D*G/(4.*nv));
}
// Heitz visible-normal sampling in the stretched hemisphere. The reflected
// direction's pdf cancels D and the view masking term in the transport weight.
vec3 visibleGGX(vec3 v, float a, vec2 u) {
  vec3 vh=normalize(vec3(a*v.xy,v.z));
  vec2 disk=sqrt(u.x)*vec2(cos(2.*pi*u.y),sin(2.*pi*u.y));
  disk.y=mix(sqrt(max(0.,1.-disk.x*disk.x)),disk.y,.5+.5*vh.z);
  vec3 t=vh.z>.999999 ? vec3(1,0,0):normalize(vec3(-vh.y,vh.x,0));
  vec3 h=t*disk.x+cross(vh,t)*disk.y+vh*sqrt(max(0.,1.-dot(disk,disk)));
  return normalize(vec3(a*h.xy,max(0.,h.z)));
}
vec3 scatterRay(Finish m, vec3 n, vec3 v, vec3 u, inout vec3 weight) {
  mat3 basis=frame(n);
  vec3 local=transpose(basis)*v;
  vec3 F=fresnel(m,local.z);
  float spec=clamp(dot(F,vec3(.33333)),.08,.88);
  spec=mix(spec,1.,m.metal);
  if(u.z<spec){
    float a=m.rough*m.rough;
    vec3 h=visibleGGX(local,a,u.xy);
    vec3 d=reflect(-local,h);
    weight*=fresnel(m,dot(local,h))*maskG1(a,max(0.,d.z))/spec;
    return basis*d;
  }
  weight*=(1.-F)*m.pigment*((1.-m.metal)/max(.00001,1.-spec));
  return basis*vec3(sqrt(u.x)*vec2(cos(2.*pi*u.y),sin(2.*pi*u.y)),sqrt(1.-u.x));
}
void main() {
  ivec2 pixel=ivec2(gl_FragCoord.xy)+ivec2(tileOrigin);
  if(any(lessThan(pixel,ivec2(0)))||any(greaterThanEqual(pixel,textureSize(distanceMap,0))))discard;
  float depth=texelFetch(distanceMap,pixel,0).r;
  if(depth>=1.)discard;
  vec2 uv=(gl_FragCoord.xy+tileOrigin)/vec2(textureSize(distanceMap,0));
  // Start at the taking camera's near plane so cockpit portraits clip
  // correctly. Trace the precise geometric intersection. Unprojecting
  // the depth buffer alone causes self-shadowing on shallow panel relief.
  vec4 eye=invProjection*vec4(2.*uv-1.,-1.,1.);
  vec3 nearPoint=(eye.xyz/eye.w)*mat3(viewMatrix);
  vec3 first=cameraPosition+nearPoint;
  vec3 dir=normalize(nearPoint);
  uvec4 ids=uvec4(0);
  vec3 geometric=vec3(0.),coords=vec3(0.);
  float signFace=0.,distanceToHit=0.;
  vec4 approx=invProjection*vec4(2.*uv-1.,2.*depth-1.,1.);
  vec3 delta=(approx.xyz/approx.w)*mat3(viewMatrix);
  if(bvhIntersectFirstHit(bvh,first,dir,ids,geometric,coords,signFace,distanceToHit)){
    vec3 exact=nearPoint+dir*distanceToHit;
    // At a silhouette a raster-covered subpixel can graze past the sheet.
    if(abs(length(exact)-length(delta))<max(.004,.003*length(delta)))delta=exact;
  }
  vec3 p=cameraPosition+delta;
  vec3 view=-dir;
  vec4 normalR=texelFetch(surface1,pixel,0);
  vec3 n=normalize(normalR.xyz);
  Finish m=unpackFinish(texelFetch(surface0,pixel,0),normalR,texelFetch(surface2,pixel,0));
  vec3 radiance=vec3(0.), weight=vec3(1.), key=vec3(0.);
  float bias=.00008+length(delta)*.000002;
  // Compute the primary diffuse response before any divergent ray walks.
  float entry=dot(n,sunDir);
  vec3 transmitted=dot(normalR.xyz,normalR.xyz)<.98 ? skinCosine(entry) : vec3(max(0.,entry));
  for(int bounce=0;bounce<3;bounce++){
    radiance+=weight*m.emission;
    float nl=dot(n,sunDir);
    uvec4 face=uvec4(0);
    vec3 gn=vec3(0.),bary=vec3(0.);
    float side=0.,t=0.;
    vec3 origin=p+n*bias;
    vec3 cosine=bounce==0 ? transmitted : vec3(max(0.,nl));
    if(cosine.r>0.){
      float sun=1.;
      if(bvhIntersectFirstHit(bvh,origin,sunDir,face,gn,bary,side,t))sun-=castStrength;
      float veil=1.-.52*smoothstep(.48,.84,highCloud(p,sunDir));
      sun*=mix(1.,veil*cloudSun(p),deckStrength*smoothstep(0.,.08,sunDir.y));
      vec3 direct=sun*sunlight*sunBRDF(m,n,view,nl,cosine);
      // Limit isolated high-energy glints from secondary paths at finite spp.
      radiance+=weight*(bounce==0 ? direct : min(direct,vec3(8.)));
    }
    if(bounce==0){ key=radiance; radiance=vec3(0.); }
    vec3 ray=scatterRay(m,n,view,samples(float(bounce)),weight);
    if(!(dot(n,ray)>0.) || max(max(weight.x,weight.y),weight.z)<.001)break;
    if(!bvhIntersectFirstHit(bvh,origin,ray,face,gn,bary,side,t)){
      radiance+=weight*sky(ray);
      break;
    }
    if(bounce==2)break;
    p=origin+t*ray;
    view=-ray;
    bias=.00007;
    n=normalize(textureSampleBarycoord(atNormal,bary,face.xyz).xyz);
    if(dot(n,gn)<0.)n=-n;
    if(dot(n,view)<=0.)n=gn;
    vec2 coord=textureSampleBarycoord(atUV,bary,face.xyz).xy;
    m=unpackFinish(textureLod(atlas0,coord,0.),textureLod(atlas1,coord,0.),textureLod(atlas2,coord,0.));
  }
  float haze=1.-exp(-length(delta)*fogDensity);
  gl_FragColor=vec4(mix(key,fogLight,haze),0.);
  indirect=vec4((1.-haze)*min(radiance,vec3(4.)),0.);
}
`

// One small edge-aware gather on the noisy, demodulated indirect term.
// Keep the full-resolution direct light and paint, even on a rivet head.
export const resolvePath = `
uniform sampler2D keyLight, scattered, distanceMap, surface0, surface1;
uniform vec2 tileOrigin;
vec3 reflectance(vec4 base){return base.rgb*base.rgb+.04*(1.-base.a);}
void main(){
  ivec2 pixel=ivec2(gl_FragCoord.xy);
  float z=texelFetch(distanceMap,pixel,0).r;
  if(z>=1.)discard;
  gl_FragDepth=z;
  ivec2 local=pixel-ivec2(tileOrigin);
  vec4 base=texelFetch(surface0,pixel,0);
  vec4 n=texelFetch(surface1,pixel,0);
  vec3 light=vec3(0.);
  float sum=0.;
  for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){
    ivec2 p=pixel+ivec2(x,y);
    if(any(lessThan(p,ivec2(0)))||any(greaterThanEqual(p,textureSize(distanceMap,0))))continue;
    float q=texelFetch(distanceMap,p,0).r;
    if(q>=1.)continue;
    vec4 c=texelFetch(surface0,p,0);
    vec4 dn=texelFetch(surface1,p,0)-n;
    float dz=(q-z)/max(1.e-6,1.-z);
    float w=exp(-.55*float(x*x+y*y)-dot(dn,dn)*68.-dot(c-base,c-base)*22.-dz*dz*1200.);
    light+=w*texelFetch(scattered,local+ivec2(x,y),0).rgb/max(vec3(.045),reflectance(c));
    sum+=w;
  }
  vec3 direct=texelFetch(keyLight,local,0).rgb;
  gl_FragColor=vec4(direct+max(vec3(.045),reflectance(base))*light/sum,0.);
}`
