import * as T from 'three'

// Each column contains the four subpixel weights for one source tap.
// Match tools/terrainFilters.ts in the original plate colour space.
const reconstruct = `
uniform sampler2D plate, kernels;
uniform int bands;

int edgeClass(float p[25]){
  vec3 tensor=vec3(0.);
  for(int y=1;y<=3;y++)for(int x=1;x<=3;x++){
    int i=y*5+x;
    float dx=p[i+1]-p[i-1],dy=p[i+5]-p[i-5];
    tensor+=vec3(dx*dx,dy*dy,dx*dy);
  }
  float energy=tensor.x+tensor.y;
  vec2 axis=vec2(tensor.x-tensor.y,2.*tensor.z);
  float gap=length(axis);
  if(energy<.003 || gap<.32*energy)return 0;
  float angle=atan(axis.y,axis.x);
  return 1+((int(floor(angle*1.273239545+.5))+8)%8)+(gap>.78*energy?8:0);
}
void main(){
  ivec2 pixel=ivec2(gl_FragCoord.xy);
  ivec2 pos=pixel/2, size=textureSize(plate,0);
  int phase=(pixel.x%2)+2*(pixel.y%2);
  // Never borrow cloud colour from the next weather or nadir tile.
  int rows=size.y/bands;
  ivec2 low=ivec2(0,(pos.y/rows)*rows), high=low+ivec2(size.x,rows)-1;
  vec3 patchRGB[25];
  float luma[25];
  vec3 lo=vec3(1.), hi=vec3(0.);
  for(int j=0;j<25;j++){
    ivec2 offset=ivec2(j%5,j/5)-2;
    vec3 rgb=texelFetch(plate,clamp(pos+offset,low,high),0).rgb;
    patchRGB[j]=rgb;
    luma[j]=dot(rgb,vec3(.2126,.7152,.0722));
    if(all(lessThanEqual(abs(offset),ivec2(1)))){
      lo=min(lo,rgb);
      hi=max(hi,rgb);
    }
  }
  int row=edgeClass(luma);
  vec3 center=patchRGB[12], value=center;
  for(int i=0;i<25;i++)
    value+=texelFetch(kernels,ivec2(i,row),0)[phase]*(patchRGB[i]-center);
  vec3 limit=.08*(hi-lo);
  gl_FragColor=vec4(clamp(value,lo-limit,hi+limit),1.);
}`

export function terrainDetail(renderer: T.WebGLRenderer, weights: Float32Array, enabled: boolean) {
  const kernels = new T.DataTexture(weights, 25, 17, T.RGBAFormat, T.FloatType)
  kernels.needsUpdate = true
  const uniforms = {
    plate: { value: null as T.Texture | null },
    kernels: { value: kernels },
    bands: { value: 1 },
  }
  const material = new T.ShaderMaterial({
    uniforms,
    vertexShader: 'void main(){ gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: reconstruct,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  })
  const camera = new T.Camera()
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), material)
  quad.frustumCulled = false
  const maps: T.WebGLRenderTarget[] = []
  return {
    // Reconstruct only the active scene, once. Release the previous set
    // before allocating replacements, even when changing to a smaller set.
    reset() {
      for (const map of maps) map.dispose()
      maps.length = 0
    },
    resolve(plate: T.Texture, bands = 1) {
      const { width, height } = plate.image as HTMLImageElement
      if (!enabled || 2 * Math.max(width, height) > renderer.capabilities.maxTextureSize) return plate
      const map = new T.WebGLRenderTarget(2 * width, 2 * height, {
        depthBuffer: false,
        generateMipmaps: true,
        minFilter: T.LinearMipmapLinearFilter,
      })
      const previous = renderer.getRenderTarget()
      uniforms.plate.value = plate
      uniforms.bands.value = bands
      try {
        renderer.setRenderTarget(map)
        renderer.render(quad, camera)
        maps.push(map)
        return map.texture
      } catch (error) {
        map.dispose()
        throw error
      } finally {
        uniforms.plate.value = null
        renderer.setRenderTarget(previous)
      }
    },
  }
}
