export const vertex = `#version 300 es
in vec2 position;
void main() { gl_Position = vec4(position, 0.0, 1.0); }
`;
export const fragment = `#version 300 es
precision highp float;
out vec4 outColor;
uniform vec2 u_resolution;
uniform float u_time;
uniform float u_beat;
uniform float u_beatPhase;
uniform float u_subdivision;
uniform float u_syncConfidence;
uniform float u_bar;
uniform float u_section;
uniform float u_onset;
uniform float u_energy;
uniform float u_brightness;
uniform vec3 u_primary;
uniform vec3 u_secondary;

mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }
float glow(float d,float p){ return p/max(0.001,d); }

float frogHash(float n){ return fract(sin(n*91.73)*43758.5453); }
float frogSegment(vec2 p,vec2 a,vec2 b){
  vec2 pa=p-a,ba=b-a;
  float h=clamp(dot(pa,ba)/dot(ba,ba),0.0,1.0);
  return length(pa-ba*h);
}
float frogEllipse(vec2 p,vec2 scale){
  return length(p/max(scale,vec2(.001)));
}

vec4 frogIsland(vec2 uv,float cell,float density,float depth){
  float seed=frogHash(cell+depth*701.0);
  float seedB=frogHash(cell*1.91+depth*337.0);
  float perspective=mix(.44,1.08,depth);
  float x=(cell+.5+(seed-.5)*.58)/density;
  float waterY=mix(.43,-.73,depth)+(seedB-.5)*.055*perspective;
  vec2 padCenter=vec2(x,waterY);

  float group=step(.56,seed);
  float freePhase=fract(u_time*(.34+.08*seed)+seed);
  float musicPhase=fract(u_beatPhase+group*.5);
  float phase=mix(freePhase,musicPhase,u_syncConfidence);
  float arc=pow(max(0.0,sin(phase*3.14159)),.72);
  float hop=arc*(.07+.13*u_energy+.045*u_onset)*perspective;
  float squash=(pow(max(0.0,1.0-phase),9.0)+pow(max(0.0,phase),16.0))*u_beat;

  vec2 padUv=(uv-padCenter)/vec2(.105,.031)/perspective;
  float padShape=1.0-smoothstep(.88,1.08,length(padUv));
  float notch=step(0.0,padUv.x)
    *(1.0-step(.22,abs(atan(padUv.y,padUv.x))));
  padShape*=1.0-notch;

  vec2 bodyCenter=padCenter+vec2(0.0,(.043+hop)-squash*.008)*perspective;
  vec2 bodyScale=vec2(.046+.006*seed,.037-squash*.004)*perspective;
  float body=1.0-smoothstep(.88,1.1,frogEllipse(uv-bodyCenter,bodyScale));

  vec2 headCenter=bodyCenter+vec2(0.0,.025)*perspective;
  float head=1.0-smoothstep(.86,1.08,frogEllipse(uv-headCenter,vec2(.036,.029)*perspective));
  vec2 leftHaunch=bodyCenter+vec2(-.039,-.014)*perspective;
  vec2 rightHaunch=bodyCenter+vec2(.039,-.014)*perspective;
  float haunches=max(
    1.0-smoothstep(.86,1.08,frogEllipse(uv-leftHaunch,vec2(.025,.022)*perspective)),
    1.0-smoothstep(.86,1.08,frogEllipse(uv-rightHaunch,vec2(.025,.022)*perspective))
  );
  float eyeSpacing=.021*perspective;
  float eyeRadius=.0096*perspective;
  vec2 leftEye=headCenter+vec2(-eyeSpacing,.021*perspective);
  vec2 rightEye=headCenter+vec2(eyeSpacing,.021*perspective);
  float eyes=(1.0-smoothstep(eyeRadius*.65,eyeRadius,length(uv-leftEye)))
    +(1.0-smoothstep(eyeRadius*.65,eyeRadius,length(uv-rightEye)));

  float legSpread=mix(.043,.059,arc)*perspective;
  vec2 leftHip=bodyCenter+vec2(-.028,-.007)*perspective;
  vec2 rightHip=bodyCenter+vec2(.028,-.007)*perspective;
  vec2 leftFoot=bodyCenter+vec2(-legSpread,-.021-.008*arc)*perspective;
  vec2 rightFoot=bodyCenter+vec2(legSpread,-.021-.008*arc)*perspective;
  float legWidth=mix(.0055,.009,depth);
  float legs=1.0-smoothstep(legWidth,legWidth*1.8,min(
    frogSegment(uv,leftHip,leftFoot),
    frogSegment(uv,rightHip,rightFoot)
  ));

  float landing=pow(max(0.0,1.0-min(phase,1.0-phase)*11.0),3.0);
  float rippleDistance=abs(length((uv-padCenter)/vec2(1.0,.33))-(.09+.07*(1.0-landing))*perspective);
  float ripple=(1.0-smoothstep(.0025,.007,rippleDistance))*landing;
  return vec4(padShape,max(max(max(body,head),haunches),legs),clamp(eyes,0.0,1.0),ripple);
}

void main(){
  vec2 screen=gl_FragCoord.xy/u_resolution.xy;
  vec2 uv=screen*2.0-1.0;
  uv.x*=u_resolution.x/u_resolution.y;
  float waterDepth=smoothstep(.95,-1.0,uv.y);
  vec3 deepWater=mix(u_secondary*.075,u_primary*.11,waterDepth);
  vec3 col=vec3(.002,.005,.007)+deepWater;

  float broadWave=sin(
    uv.y*27.0
    +sin(uv.x*1.7-u_time*.16)*1.15
    +u_time*.24
  );
  float crossWave=sin(
    uv.y*43.0
    -sin(uv.x*3.1+u_time*.12)*.68
    -u_time*.31
  );
  float waterBands=.5+.5*(broadWave*.67+crossWave*.33);
  float waveCrests=pow(smoothstep(.3,.96,waterBands),5.0);
  float reflection=.5+.5*sin(
    uv.x*2.2
    +uv.y*9.0
    +sin(uv.y*17.0-u_time*.28)
  );
  vec3 waterLight=mix(u_primary,u_secondary,.56);
  col+=waterLight*waveCrests*(.018+.025*u_brightness+.015*u_energy);
  col+=waterLight*reflection*waterDepth*(.006+.008*u_section);

  for(float layer=0.0;layer<5.0;layer++){
    float depth=layer/4.0;
    float density=mix(8.5,4.7,depth);
    float cell=floor(uv.x*density);
    vec4 island=vec4(0.0);
    for(float neighbor=-1.0;neighbor<=1.0;neighbor++){
      island=max(island,frogIsland(uv,cell+neighbor,density,depth));
    }
    float distanceFade=mix(.28,1.0,depth);
    vec3 padColor=mix(u_primary*.36,u_primary*.78,depth);
    vec3 frogColor=mix(u_secondary*.6,mix(u_primary,u_secondary,.48),depth*.45);
    col=mix(col,padColor,island.x*distanceFade*.86);
    col=mix(col,frogColor,island.y*distanceFade);
    col+=mix(vec3(1.0),u_secondary,.18)*island.z*distanceFade*.78;
    col+=mix(u_secondary,u_primary,.32)*island.w*distanceFade*.22;
  }

  float mist=smoothstep(-.8,.7,uv.y)*smoothstep(1.0,-.15,uv.y);
  col+=mix(u_primary,u_secondary,.5)*mist*.012*(.45+.55*u_section);
  col*=1.0-.28*smoothstep(.58,1.4,length(uv*vec2(.5,.74)));
  outColor=vec4(pow(max(col,0.0),vec3(.72)),1.0);
}`;
