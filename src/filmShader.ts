import { archiveShader } from './archive'
import { filmStyles } from './film'

// Work in the linear exposure for spectral sensitivity and lens response.
// Paper and dye curves operate on the tone-mapped image, once per print.
export const filmShader = `
${filmStyles.map((style, i) => `const int FILM_${style.toUpperCase()}=${i};`).join('\n')}
uniform int stock;
uniform bool monochrome;
uniform float archiveCondition;
${archiveShader}

vec3 exposeStock(vec3 color,vec3 bloom,vec2 radial){
  if(stock==FILM_OFF)return color;
  float r2=dot(radial,radial);
  if(stock==FILM_MONO){
    // A pale yellow filter separates blue skies from sunlit clouds.
    color=vec3(dot(color,vec3(.344,.563,.093)));
  }else if(stock==FILM_COLOUR){
    color+=min(bloom,vec3(2.))*vec3(.048,.018,.006)*bloomAmount;
  }else if(stock==FILM_ORTHO){
    // A blue/green emulsion leaves almost no exposure under red paint.
    color=vec3(dot(color,vec3(.005,.43,.565)));
  }else if(stock==FILM_GUN){
    // Smear the finished exposure along the camera's vibration axis. The
    // sampling pitch follows the film gate from a small preview to a 4K scan.
    vec2 d=vec2(1.,-.39)*pixel*max(.66,.00076/min(pixel.x,pixel.y));
    vec3 streak=textureLod(negative,st+d,0.).rgb+textureLod(negative,st-d,0.).rgb;
    streak+=.52*(textureLod(negative,st+2.*d,0.).rgb+textureLod(negative,st-2.*d,0.).rgb);
    color=(color*1.72+streak)/4.76;
    color=vec3(dot(color,vec3(.052,.51,.438)))*(1.14-.78*falloff*r2);
  }else if(stock==FILM_NEWSPRINT){
    color=vec3(dot(color,vec3(.26,.64,.10)));
  }else if(stock==FILM_RECON){
    // A red-orange taking filter cuts sky light. Boost fine detail in
    // the resolved negative, with a limit to prevent silhouette halos.
    vec3 response=vec3(.72,.27,.01);
    float y=dot(color,response);
    if(resolved){
      vec2 d=pixel*max(1.,.00061/min(pixel.x,pixel.y));
      vec3 around=textureLod(negative,st+d,0.).rgb+textureLod(negative,st-d,0.).rgb
                 +textureLod(negative,st+vec2(d.x,-d.y),0.).rgb
                 +textureLod(negative,st+vec2(-d.x,d.y),0.).rgb;
      float detail=y-.25*dot(around,response);
      y+=.58*clamp(detail,-.15*y,.15*y);
    }
    return vec3(y);
  }
  return color*(1.-.34*falloff*smoothstep(.08,.55,r2));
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

vec3 slide(vec3 rgb,float value,float fine){
  // The warm slide has dense, clean shadows and holds the reds and
  // yellows of squadron markings. The cooler stock favours cyan and green.
  bool warm=stock==FILM_KODACHROME;
  vec3 dye=warm ? mix(vec3(value),rgb,vec3(1.37,1.19,1.29))
                : mix(vec3(value),rgb,vec3(1.04,1.24,1.12));
  vec3 curve=warm ? smoothstep(vec3(.006,.036,.035),vec3(.969,.993,.976),dye)
                  : smoothstep(vec3(.071,.018,.0),vec3(1.024,.981,.957),dye);
  vec3 tone=mix(dye,curve,warm ? .49 : .38);
  vec3 black=warm ? vec3(.009,.013,.028) : vec3(.013,.039,.068);
  vec3 white=warm ? vec3(1.,.986,.951) : vec3(.962,.992,1.);
  return mix(black,white,tone)+grainAmount*fine*(warm ? .021 : .043);
}

vec3 halftone(vec2 paper,float y,float fine){
  // A rotated screen leaves round ink dots in lights and small paper
  // holes in shadows. Limit the frequency on small, low-DPI previews.
  float px=min(pixel.x,pixel.y);
  float pitch=max(3.65*px,1./345.);
  vec2 p=mat2(1.,1.,-1.,1.)*paper*(.707107*6.283185/pitch);
  float screen=.5*(cos(p.x)+cos(p.y));
  float tone=clamp(mix(y,smoothstep(.04,.92,y),.38)-.03*4.*y*(1.-y),0.,1.);
  float t=tone*2.-1.;
  float threshold=t*(.63+.37*abs(t))+.058*fine*grainAmount;
  float aa=.11+2.55*px/pitch;
  float ink=smoothstep(threshold-aa,threshold+aa,screen);
  vec3 sheet=vec3(.965,.927,.819)+grainAmount*(.038*fine+.028*grain(paper*145.));
  return mix(sheet,vec3(.09,.083,.073),mix(1.-tone,ink,.67));
}

vec3 printStock(vec3 rgb,vec2 paper,float fine){
  float y=dot(rgb,vec3(.2126,.7152,.0722));
  if(stock==FILM_MONO)return silverPrint(paper,y,fine);
  if(stock==FILM_COLOUR)return colourPrint(paper,rgb,y,fine);
  if(stock==FILM_KODACHROME || stock==FILM_EKTACHROME)return slide(rgb,y,fine);
  if(stock==FILM_ORTHO){
    float tone=mix(y,smoothstep(.035,.946,y),.51)+.85*filmGrain(paper,y,fine);
    return mix(vec3(.027,.031,.038),vec3(.984,.987,.99),tone);
  }
  if(stock==FILM_GUN){
    float tone=mix(y,smoothstep(.09,.865,y),.82);
    float clumps=grain(paper*516.)+.38*grain(paper*204.);
    tone+=grainAmount*(.54+.46*4.*tone*(1.-tone))*(.245*clumps+.094*fine);
    return vec3(.042+.935*tone);
  }
  if(stock==FILM_NEWSPRINT)return halftone(paper,y,fine);
  if(stock==FILM_RECON){
    float tone=mix(y,smoothstep(.066,.936,y),.63);
    return vec3(.008+.986*tone+.016*fine*grainAmount);
  }
  if(stock==FILM_INFRARED){
    // Vegetation was separated from paint in the ground pass. Keep the
    // crimson return intact while shifting the remaining image towards cyan.
    vec3 dye=vec3(.94*rgb.r+.06*rgb.g,.23*rgb.r+.77*rgb.g,.36*rgb.g+.64*rgb.b);
    vec3 curve=smoothstep(vec3(.093,.042,.006),vec3(1.02,.97,.94),dye);
    return mix(dye,curve,.54)+vec3(.0,.012,.033)*(1.-y)+.67*filmGrain(paper,y,fine);
  }
  rgb=mix(vec3(y),rgb,1.025);
  rgb+=(1.-y)*(1.-y)*vec3(.013,.021,.029);
  return rgb+fine*.014*grainAmount;
}
`
