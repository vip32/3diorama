// Wear belongs to the developed photograph. Distances on the print are
// fractions of its long edge, so a larger export resolves the same marks.
export const archiveShader = `
vec3 archiveDust(vec3 film,vec2 paper,float px,float age){
  vec2 p=mat2(41.,19.,-19.,41.)*paper+9.7;
  vec2 cell=floor(p);
  // Reveal more particles with age, keeping the existing ones in place.
  float density=.29*age*age+.03*age;
  float dust=1.-smoothstep(density,density+.025,noise(cell));
  if(dust<=0.)return film;
  vec2 point=vec2(noise(cell+31.),noise(cell-13.));
  vec2 d=(fract(p)-(.12+.76*point))/45.;
  float shape=noise(cell+7.);
  d.x+=d.y*(shape-.5)*1.6;
  d.y*=.65+.7*point.x;
  float r=.00024+.00091*shape*shape*shape;
  float coverage=(1.-smoothstep(r-.65*px,r+.65*px,length(d)))*min(1.,2.*r/px);
  vec3 spot=vec3(mix(.033,.98,step(.56,noise(cell+57.))));
  return mix(film,spot,dust*coverage*(.2+.49*age)*smoothstep(0.,.26,age));
}

vec3 archiveScratches(vec3 film,vec2 paper,float px,float wear){
  // A grit particle drawn along the film wanders and skips. Integrate
  // even a hairline across the pixel instead of sampling only its centre.
  float x=paper.x*24.+.37, lane=floor(x);
  float seed=noise(vec2(lane,23.));
  float offset=(fract(x)-.24-.52*noise(vec2(lane,17.)))/24.;
  offset+=paper.y*(seed-.5)*.026;
  if(abs(offset)>.0015+px)return film;
  offset+=.0012*grain(vec2(lane,paper.y*13.+39.));
  float width=(.00023+.00039*seed)*(.6+.4*wear);
  float cover=clamp((.5*(px+width)-abs(offset))/px,0.,min(1.,width/px));
  float pressure=grain(vec2(lane,paper.y*6.+9.))+.38*grain(vec2(lane,paper.y*113.));
  float mark=smoothstep(.29,.62,pressure+.28*seed+.24*wear);
  mark*=smoothstep(.37,.73,noise(vec2(lane,55.)));
  return mix(film,vec3(step(.32,noise(vec2(lane,37.)))),.49*wear*cover*mark);
}

vec3 archivePrint(vec3 film,vec2 paper,float age,bool monochrome){
  float px=min(pixel.x,pixel.y);
  float wear=smoothstep(.29,1.,age);
  float mottle=grain(paper*5.+4.3)+.36*grain(paper*17.-21.);
  // Blacks lift as density falls. The colour layers fade at different
  // rates, especially in the shadows. Silver prints keep their paper tint.
  film=mix(film,vec3(.62),.19*age*age)+.12*wear*mottle;
  if(!monochrome){
    float grey=dot(film,vec3(.2126,.7152,.0722));
    film=mix(film,vec3(grey),.32*age*age);
    film+=wear*(vec3(.121,.014,.052)*(1.-film)-vec3(.0,.033,.125)*film
      +vec3(.069,-.041,-.052)*mottle);
  }
  if(age>.59){
    // Chipped emulsion and a soft, localised light leak at the film edge.
    float damage=smoothstep(.59,1.,age);
    vec2 margins=min(st,1.-st)*px/pixel;
    float edge=min(margins.x,margins.y);
    float leak=(1.-smoothstep(0.,.14,st.x+.042*mottle))*
               (1.-smoothstep(0.,.63,abs(st.y-.28)));
    vec3 flare=monochrome ? vec3(.48) : vec3(.87,.41,.13);
    film+=(1.-film)*flare*leak*damage;
    if(edge<.062){
      float flake=grain(paper*69.)+.52*grain(paper*211.+11.);
      flake+=.27*(1.-smoothstep(.42,1.,531.*px))*grain(paper*531.);
      float loss=smoothstep(.21,.42,flake+.21*mottle-8.*edge);
      film=mix(film,vec3(.97),.88*damage*loss*(1.-smoothstep(.025,.062,edge)));
    }
  }
  if(wear>0.)film=archiveScratches(film,paper,px,wear);
  return archiveDust(film,paper,px,age);
}
`
