import * as T from 'three'
import { contactPass, highlightPass, compositePane, glazingPass, type Hood } from './photography'
import type { Settings } from './settings'

export type FilmStyle = 'off' | 'mono' | 'colour'

// One exposure and one optical transfer curve for sky, glass and airframe.
// The inverse-depth difference is proportional to the circle of confusion
// on the sensor, so the aperture does very little at a wide field of view.
const develop = `
${compositePane}
uniform sampler2D negative, depth, contactMap, highlights;
uniform float contactAmount;
uniform bool inspect;
uniform float zNear, zFar, focus, apertureScale, quality;
uniform bool monochrome, historicalColour;
uniform float grainAmount, bloomAmount, falloff, contrast, saturation;
uniform vec3 printTint;
uniform vec2 pixel;
varying vec2 st;
float rangeAt(vec2 uv) {
  return mix(1./zNear,1./zFar,texture2D(depth,uv).r);
}
float noise(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
// Stationary clusters of silver grain. Scale the larger grains to the
// long edge of the print, keeping an independent layer at pixel scale.
float grain(vec2 p){
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(noise(i),noise(i+vec2(1.,0.)),f.x),
             mix(noise(i+vec2(0.,1.)),noise(i+1.),f.x),f.y)-.5;
}
float filmGrain(vec2 paper,float tone,float fine){
  float density=4.*tone*(1.-tone);
  float clusters=grain(paper*1080.)+.4*grain(paper*390.);
  return grainAmount*(.38+.62*density)*(.054*fine+.10*clusters);
}
vec3 silverPrint(vec2 paper,float value,float fine){
  // Soft blacks, steeper midtones and slightly warm paper highlights.
  float tone=mix(value,smoothstep(.03,.97,value),.48);
  tone+=filmGrain(paper,tone,fine);
  return mix(vec3(.048,.046,.042),vec3(.995,.974,.931),tone);
}
vec3 colourPrint(vec2 paper,vec3 rgb,float value,float fine){
  // Overlapping dye responses soften pure primaries and shift the blues
  // toward cyan. Preserve the separation of camouflage and sky.
  vec3 dye=vec3(dot(rgb,vec3(.90,.09,.01)),
                dot(rgb,vec3(.06,.78,.16)),
                dot(rgb,vec3(.05,.17,.78)));
  // The channels cross at different densities, leaving cool shadow detail
  // and a warmer, gently compressed shoulder in clouds and painted whites.
  vec3 curve=smoothstep(vec3(.008,.045,.089),vec3(.933,.977,1.04),dye);
  vec3 tone=mix(dye,curve,.49);
  vec3 colour=mix(vec3(.059,.089,.096),vec3(1.,.959,.854),tone);
  colour+=.9*filmGrain(paper,value,fine);
  // Small variations between the colour layers sit under the shared grain.
  vec2 dyes=vec2(grain(paper*740.+17.),grain(paper*835.-43.));
  return colour+grainAmount*.018*vec3(dyes.x,-.4*(dyes.x+dyes.y),dyes.y);
}
vec3 exposed(vec2 uv,vec3 center,float z,float seed){
  float coc=clamp(apertureScale*abs(z-focus),0.,.019/pixel.y);
  if(coc<.55 || quality<1.)return center;
  // Far from the subject, minified samples suppress noise from the cloud march.
  if(z<.009 && coc>1.){
    float lod=log2(max(.5,coc*.81));
    vec2 d=coc*pixel*.44;
    return .25*(textureLod(negative,uv+d,lod).rgb+textureLod(negative,uv-d,lod).rgb+
      textureLod(negative,uv+vec2(-d.x,d.y),lod).rgb+textureLod(negative,uv+vec2(d.x,-d.y),lod).rgb);
  }
  // A rotated disk keeps straight high-contrast shapes out of the bokeh.
  // Limit taps across a depth discontinuity to keep the silhouette clean.
  float angle=seed*6.28318;
  vec2 stepDir=vec2(cos(angle),sin(angle));
  mat2 rotate=mat2(-.73737,.67549,-.67549,-.73737);
  float sum=1.;
  vec3 color=center;
  float lod=max(0.,log2(coc/sqrt(quality))-.65);
  for(int i=0;i<24;i++){
    if(float(i)>=quality)break;
    float t=(float(i)+.5)/quality;
    vec2 sampleUV=uv+stepDir*sqrt(t)*coc*pixel;
    stepDir=rotate*stepDir;
    float q=rangeAt(sampleUV);
    float w=1.-smoothstep(.004,.023,abs(z-q));
    w=max(w,.38*smoothstep(coc*.65,coc*1.1,abs(q-focus)*apertureScale));
    color+=textureLod(negative,sampleUV,lod).rgb*w;
    sum+=w;
  }
  return color/sum;
}
// Reconstruct contact shading from the half-resolution buffer. Compare
// distances in metres so a distant wing never draws a line on the sky.
float contactAt(float z){
  vec2 size=vec2(textureSize(contactMap,0));
  vec2 center=floor(st*size)+.5;
  float shade=0., support=0.;
  for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){
    vec2 d=center+vec2(x,y);
    vec2 uv=d/size;
    float dz=abs(1./rangeAt(uv)-1./z);
    vec2 delta=d-st*size;
    float w=(1.-smoothstep(.012,.07,dz))*max(0.,1.-.25*dot(delta,delta));
    shade+=(1.-texture2D(contactMap,uv).r)*w;
    support+=w;
  }
  return min(.85,contactAmount*shade/max(1.,support));
}
vec3 glow(){
  // Scale scattering with the print, retaining a tight core and a diffuse veil.
  float lod=max(0.,log2(.005/max(pixel.x,pixel.y)));
  return .49*textureLod(highlights,st,lod).rgb+
         .33*textureLod(highlights,st,lod+1.6).rgb+
         .18*textureLod(highlights,st,lod+3.3).rgb;
}
void main(){
  vec2 radial=st-.5;
  float seed=noise(gl_FragCoord.xy);
  vec4 sharp=textureLod(negative,st,0.);
  float z=rangeAt(st);
  bool surface=z>1.001/zFar;
  float contact=contactAmount>0. && surface ? contactAt(z) : 0.;
  if(inspect){
    gl_FragColor=surface ? vec4(sharp.rgb*(1.-contact),1.) : linearToOutputTexel(sharp);
    return;
  }
  vec3 color=exposed(st,sharp.rgb,z,seed);
  if(contact>0.){
    float indirect=clamp(sharp.a/max(.001,dot(sharp.rgb,vec3(.2126,.7152,.0722))),0.,1.);
    // Avoid printing sharp contact lines across a defocused foreground.
    float coc=quality>0. ? apertureScale*abs(z-focus) : 0.;
    color*=1.-contact*indirect*(1.-smoothstep(.8,4.,coc));
  }
  color=glazed(color,gl_FragCoord.xy);
  vec3 bloom=bloomAmount>0. ? glow() : vec3(0.);
  color+=bloom*(.083*bloomAmount);
  color*=1.027-.39*falloff*dot(radial,radial);
  if(monochrome || historicalColour){
    if(monochrome){
      // A pale yellow filter separates blue skies from sunlit clouds.
      color=vec3(dot(color,vec3(.344,.563,.093)));
    }else{
      // A little warm light spreads around intense highlights.
      color+=min(bloom,vec3(2.))*vec3(.048,.018,.006)*bloomAmount;
    }
    color*=1.-.34*falloff*smoothstep(.08,.55,dot(radial,radial));
  }
  gl_FragColor=vec4(color,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  vec3 film=gl_FragColor.rgb;
  float l=dot(film, vec3(.2126,.7152,.0722));
  float fine=seed+noise(gl_FragCoord.yx+79.)-1.;
  vec2 paper=radial*min(pixel.x,pixel.y)/pixel;
  if(monochrome){
    film=silverPrint(paper,l,fine);
  }else if(historicalColour){
    film=colourPrint(paper,film,l,fine);
  }else{
    film=mix(vec3(l),film,1.025);
    film+=(1.-l)*(1.-l)*vec3(.013,.021,.029);
    film+=fine*.014*grainAmount;
  }
  float grey=dot(film,vec3(.2126,.7152,.0722));
  film=mix(vec3(grey),film,saturation);
  gl_FragColor=vec4(((film-.5)*contrast+.5)*printTint,1.);
}`

export function lens(renderer: T.WebGLRenderer, software: boolean) {
  const half = renderer.extensions.has('EXT_color_buffer_float')
  const film = new T.WebGLRenderTarget(1, 1, {
    type: half ? T.HalfFloatType : T.UnsignedByteType,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
    depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
    samples: 4,
  })
  const contacts = contactPass(film.depthTexture!)
  const glazing = glazingPass(film)
  const highlights = highlightPass(film.texture, glazing)
  const uniforms = {
    ...glazing.uniforms,
    contactMap: { value: contacts.texture },
    contactAmount: { value: 0 },
    highlights: { value: highlights.texture },
    inspect: { value: false },
    negative: { value: film.texture },
    depth: { value: film.depthTexture },
    zNear: { value: 0 },
    zFar: { value: 0 },
    focus: { value: 0 },
    apertureScale: { value: 0 },
    quality: { value: 0 },
    grainAmount: { value: 1 },
    bloomAmount: { value: 1 },
    falloff: { value: 1 },
    saturation: { value: 1 },
    contrast: { value: 1 },
    printTint: { value: new T.Color() },
    monochrome: { value: false },
    historicalColour: { value: false },
    pixel: { value: new T.Vector2() },
  }
  const layer = new T.Scene(),
    screen = new T.Camera()
  const material = new T.ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader: `varying vec2 st; void main(){st=uv; gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: develop,
  })
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), material)
  quad.frustumCulled = false
  layer.add(quad)
  const sampleBudget = matchMedia('(pointer:coarse)').matches ? 3200000 : 9000000
  let previous = ''
  let hasContacts = false,
    hasHighlights = false
  return (
    scene: T.Scene,
    camera: T.PerspectiveCamera,
    canopy: Hood,
    state: Settings,
    distance: number,
    drag: boolean,
    photo: boolean,
    lighting: string,
    inspect = false,
  ) => {
    const { lens: focal, aperture: fStop, film: filmStyle } = state
    uniforms.grainAmount.value = state.grain
    uniforms.inspect.value = inspect
    uniforms.contactAmount.value = drag ? 0 : state.contactShading * 0.74
    uniforms.bloomAmount.value = inspect || drag ? 0 : state.bloom
    uniforms.falloff.value = state.vignette
    uniforms.saturation.value = state.saturation
    uniforms.contrast.value = state.contrast
    uniforms.printTint.value.set(state.printTint).convertLinearToSRGB()
    const { x: w, y: h } = renderer.getDrawingBufferSize(new T.Vector2())
    // Bound the multisample allocation for very large square prints.
    const samples = w * h > sampleBudget || (software && drag) ? 0 : 4
    if (film.samples !== samples) {
      film.dispose()
      film.samples = samples
    }
    film.setSize(w, h)
    uniforms.zNear.value = camera.near
    uniforms.zFar.value = camera.far
    const f = focal / 1000
    const sensorWidth = Math.max(0.036, (0.0225 * w) / h)
    const plane = Math.max(distance, f + 0.12)
    uniforms.focus.value = 1 / plane
    uniforms.apertureScale.value = (((((f * f) / (2 * fStop)) * plane) / (plane - f)) * w) / sensorWidth
    uniforms.quality.value =
      !state.depthOfField || drag ? 0 : photo ? (software ? 14 : 24) : software ? 8 : 16
    uniforms.monochrome.value = filmStyle === 'mono'
    uniforms.historicalColour.value = filmStyle === 'colour'
    uniforms.pixel.value.set(1 / w, 1 / h)
    // Film style, exposure, aperture and focus can change without rendering
    // the geometry, atmosphere or shadows. Record the actual view and crop.
    const key = [
      w,
      h,
      lighting,
      inspect,
      drag,
      photo,
      ...camera.matrixWorld.elements,
      ...camera.projectionMatrix.elements,
    ].join()
    if (previous !== key) {
      renderer.setRenderTarget(film)
      // Focus and contact depth belong to the scene visible through
      // the canopy. Keep the near reflection separate until after focus.
      const separate = !drag && !inspect && state.canopy > 0
      try {
        canopy.visible = drag && !inspect && state.canopy > 0
        renderer.render(scene, camera)
      } finally {
        canopy.visible = true
      }
      if (separate) glazing.render(renderer, camera, canopy)
      else glazing.uniforms.paneBounds.value.set(0, 0, 0, 0)
      hasContacts = hasHighlights = false
      previous = key
    }
    if (!hasContacts && uniforms.contactAmount.value > 0) {
      contacts.render(renderer, camera, w, h)
      hasContacts = true
    }
    if (!hasHighlights && uniforms.bloomAmount.value > 0) {
      highlights.render(renderer, w, h)
      hasHighlights = true
    }
    renderer.setRenderTarget(null)
    renderer.render(layer, screen)
  }
}
