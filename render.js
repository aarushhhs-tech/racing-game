'use strict';
const renderer = new T.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', alpha: false });
$('screen').appendChild(renderer.domElement);
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(63, 1, 0.115, 4200),
  mirrorCam = cam.clone(),
  lookPoint = new V();
cam.layers.enable(1);
scene.background = new T.Color('#0a1031');
scene.fog = new T.FogExp2(0x212154, 0.00265);
const skylight = new T.HemisphereLight(0xc2d7ff, 0x776464, 1.42);
scene.add(skylight);
let keyLight = new T.DirectionalLight(0xbedfff, 2.15);
keyLight.position.set(-90, 170, 70);
scene.add(keyLight);
let edgeLight = new T.DirectionalLight(0xff46b8, 1.35);
edgeLight.position.set(20, 18, -40);
scene.add(edgeLight);
const headlight = new T.SpotLight(0xbceaff, 380, 45, 0.62, 0.68, 1.36);
scene.add(headlight, headlight.target);
function canvasMap(w, h, fn) {
  let canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  fn(canvas.getContext('2d'), w, h);
  let t = new T.CanvasTexture(canvas);
  t.colorSpace = T.SRGBColorSpace;
  return t;
}
const softDot = canvasMap(64, 64, (g) => {
  let r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, '#fff');
  r.addColorStop(0.28, '#ffffff66');
  r.addColorStop(1, '#ffffff00');
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
});
const cubeGeo = new T.BoxGeometry(),
  planeGeo = new T.PlaneGeometry(),
  cache = new Map();
function material(color, lit = true) {
  if (typeof color === 'object') return color;
  let key = String(color) + lit;
  if (!cache.has(key))
    cache.set(
      key,
      lit
        ? new T.MeshPhongMaterial({ color, shininess: 40, specular: 0x263554 })
        : new T.MeshBasicMaterial({ color }),
    );
  return cache.get(key);
}
function mesh(parent, geo, mat, x = 0, y = 0, z = 0) {
  let obj = new T.Mesh(geo, mat);
  obj.position.set(x, y, z);
  parent.add(obj);
  return obj;
}
function box(parent, x, y, z, w, h, l, color, lit = true) {
  let obj = mesh(parent, cubeGeo, material(color, lit), x, y, z);
  obj.scale.set(w, h, l);
  return obj;
}
function lamp(parent, x, y, z, color, size, opacity = 0.55) {
  let key = 'lamp' + color + opacity;
  if (!cache.has(key))
    cache.set(
      key,
      new T.SpriteMaterial({
        map: softDot,
        color,
        blending: T.AdditiveBlending,
        depthWrite: false,
        transparent: true,
        opacity,
      }),
    );
  let o = new T.Sprite(cache.get(key));
  o.scale.set(size, size, 1);
  o.position.set(x, y, z);
  parent.add(o);
  return o;
}
// A procedural sky and moon, drawn at infinity behind the city.
const skyDome = mesh(
  scene,
  new T.SphereGeometry(1100, 32, 24),
  new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: { horizon: {value:new T.Color(0x262457)}, haze: { value: 0 }, sun: { value: 0 }, morning: { value: 0 }, seconds: { value: 0 } },
    vertexShader:
      'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 dir; uniform vec3 horizon; uniform float haze,sun,morning,seconds;void main(){
 vec3 d=normalize(dir);float h=smoothstep(-.08,.53,d.y);
 vec3 col=mix(vec3(.085,.039,.235),vec3(.0008,.002,.023),h);
 float m=distance(d,normalize(vec3(-.08,.255,-1.)));
 col+=vec3(.12,.46,1.)*(1.-smoothstep(.054,.056,m))+vec3(.03,.12,.5)*exp(-m*10.);
 vec2 grid=floor(d.xy*400.);float st=fract(sin(dot(grid,vec2(53.1,87.3)))*3542.);
 col+=vec3(.5,.68,.97)*step(.998,st)*h;
 vec3 dawn=mix(mix(vec3(1.,.23,.092),vec3(.96,.61,.48),morning),vec3(.045,.12,.42),h);
 float clouds=sin(d.x*16.+d.z*8.+seconds*.042+sin(d.y*65.))+sin(d.z*21.-d.y*29.+seconds*.02);
 col=mix(col,dawn,sun)+vec3(.034,.025,.064)*smoothstep(.6,2.,clouds)*(1.-h);
 float sd=distance(d,normalize(vec3(.23,.17,-1.)));
 col+=sun*(vec3(1.,.84,.56)*(1.-smoothstep(.028,.031,sd))+vec3(.65,.32,.14)*exp(-sd*9.));
 col=mix(col,horizon,(1.-h)*.65);
 gl_FragColor=vec4(mix(col,vec3(.14,.15,.24),haze),1.);}`,
  }),
);
skyDome.renderOrder = -50;
let mainRT = new T.WebGLRenderTarget(8, 8),
  reflectRT = new T.WebGLRenderTarget(8, 8),
  bloomRT = new T.WebGLRenderTarget(8, 8, { depthBuffer: false });
const surfaceMaps = {};
function surfaceMap(name, color=false) {
  if (!window.surfaces) return null;
  if (!surfaceMaps[name]) {
    const tex=new T.TextureLoader().load(window.surfaces[name]);
    tex.wrapS=tex.wrapT=T.RepeatWrapping;
    tex.anisotropy=4;
    if(color) tex.colorSpace=T.SRGBColorSpace;
    surfaceMaps[name]=tex;
  }
  return surfaceMaps[name];
}
const wet = new T.ShaderMaterial({
  uniforms: {
    asphalt:{value:surfaceMap('asphalt_04_Diffuse')},
    asphaltN:{value:surfaceMap('asphalt_04_nor_gl')},
    asphaltR:{value:surfaceMap('asphalt_04_Rough')},
    pitLane:{value:surfaceMap('asphalt_pit_lane_Diffuse')},
    reflection: { value: reflectRT.texture },
    mirrorVP: { value: new T.Matrix4() },
    time: { value: 0 },
    headPower: { value: 1 },
    wetness: { value: 0.32 },
    daylight: { value: 0 },
    stopGlow: { value: 0 },
    useMirror: { value: 1 },
    fogColor: { value: scene.fog.color },
    density: { value: 0.003 },
    size: { value: new T.Vector2() },
    car: { value: new V() },
    forward: { value: new T.Vector2() },
  },
  side: T.DoubleSide,
  vertexShader: `attribute vec4 roadData; varying vec4 lane; varying vec2 style; varying vec3 wp;void main(){lane=roadData;style=uv;vec4 a=modelMatrix*vec4(position,1.);wp=a.xyz;gl_Position=projectionMatrix*viewMatrix*a;}`,
  fragmentShader: `
 varying vec4 lane; varying vec2 style; varying vec3 wp; uniform mat4 mirrorVP; uniform sampler2D reflection,asphalt,asphaltN,asphaltR,pitLane; uniform float headPower;uniform float time,wetness,useMirror,density,daylight,stopGlow; uniform vec2 size,forward;uniform vec3 fogColor,car;
 float hash(vec2 p){return fract(sin(dot(p,vec2(13.27,43.29)))*4615.17);}
 void main(){
 // Use the actual reflected view from the last refresh, even on skipped frames.
 vec4 reflected=mirrorVP*vec4(wp,1.);
 vec2 uv=reflected.xy/max(.001,reflected.w)*.5+.5;
 vec2 border=min(uv,1.-uv);
 float valid=smoothstep(.0,.06,min(border.x,border.y));
 float d=distance(wp,cameraPosition);
 float grain=mix(hash(floor(wp.xz*19.)),.5,smoothstep(14.,74.,d));
 float ripple=sin(wp.x*2.7+wp.z*1.87)*sin(wp.z*13.12+time*.4);
 vec2 st=wp.xz/6.;
 float detail=1.-smoothstep(20.,115.,d);
 float rough=texture2D(asphaltR,st).r;
 vec2 grit=texture2D(asphaltN,st).rg-.5;
 float tar=texture2D(asphalt,st).r;
 if(wp.x < -1020. && wp.z>1180.) tar=mix(tar,texture2D(pitLane,st).r,.65);
 vec2 e=grit*.035*detail+vec2((grain-.5)*.006,ripple*.007+(grain-.5)*.04);
 vec3 mirror=texture2D(reflection,uv+e).rgb*.48+texture2D(reflection,uv-e*.7).rgb*.32+texture2D(reflection,uv+e*1.7).rgb*.2;
 // Broad wet patches and finer aggregate stay anchored to the pavement.
 float clouds=sin(wp.x*.43+sin(wp.z*.61))*cos(wp.z*.32+sin(wp.x*.77));
 float puddle=.57+.32*smoothstep(-.35,.63,clouds)+.045*ripple;
 vec3 road=mix(vec3(.013,.017,.032),vec3(.094,.088,.085),daylight)*(.7+grain*.65);
 float fresnel=clamp(1.-abs(cameraPosition.y-wp.y)/max(.1,d),.0,1.);
 road*=mix(1.,clamp(.4+1.4*tar+dot(grit,vec2(.42,.34)),.47,1.54),detail);
 puddle=clamp(puddle+(.55-rough)*.51+.19*sin(wp.x*.62+tar*4.)*cos(wp.z*.84),.16,1.);
 road+=mirror*valid*useMirror*wetness*puddle*fresnel*mix(.75,.09,smoothstep(.15,3.,wp.y));
 // Signed cross-section and chainage interpolate through the actual road mesh.
 float x=abs(lane.x),w=lane.y,s=lane.z;
 float aa=clamp(fwidth(lane.x)*.65,.012,.29);
 float longitudinal=clamp(fwidth(s)*.6,.02,1.);
 float painted=step(3.,w)*step(style.y,min(s,lane.w-s));
 float divided=step(9.,w)*(1.-step(3.5,style.x));
 float alley=1.-step(.4,abs(style.x-1.));
 float centerDist=mix(x,abs(x-.19),divided);
 float yellow=(1.-smoothstep(.074-aa,.074+aa,centerDist))*(1.-alley);
 float white=1.-smoothstep(.091-aa,.091+aa,abs(x-w+.46));
 float dash=1.-smoothstep(1.85-longitudinal,1.85+longitudinal,abs(mod(s,11.)-5.5));
 float divider=1.-smoothstep(.088-aa,.088+aa,abs(x-.5*w));
 white=max(white,divider*dash*step(8.,w)*(1.-alley));
 float track=abs(abs(mod(x,max(1.,w*.5))-.25*w)-.82);
 float polished=1.-smoothstep(.08,.52,track+.13*grit.x);
 float verge=smoothstep(w-1.65,w+.2,x);
 road*=1.-painted*detail*(.29*verge+.16*polished);
 road+=painted*polished*wetness*detail*vec3(.007,.009,.014);
 road+=vec3(.006,.008,.013)*(.6+.4*clouds);
 vec2 off=wp.xz-car.xz;float along=dot(off,forward);float across=abs(dot(off,vec2(forward.y,-forward.x)));
 float level=1.-smoothstep(1.1,4.,abs(wp.y-car.y));
 float width=.58+.15*max(0.,along);
 vec2 beam=(vec2(across)+vec2(-.74,.74))/width;
 vec2 lobes=exp(-beam*beam);
 road+=level*headPower*vec3(.29,.34,.4)*(lobes.x+lobes.y)*smoothstep(1.4,3.,along)*(1.-smoothstep(4.,32.,along));
 road+=level*stopGlow*vec3(.58,.005,.02)*exp(-abs(across-.74)*3.)*smoothstep(1.6,2.4,-along)*(1.-smoothstep(2.,7.,-along));
 float wear=mix(1.,clamp(.82+.36*tar+.22*grit.x+.15*(grain-.5),.52,1.),detail);
 float visibility=painted*wear*min(1.,.115/aa)*(1.-smoothstep(68.,205.,d));
 vec3 ink=mix(vec3(.74,.81,.88),vec3(1.,.57,.095),yellow);
 road=mix(road,ink*(.61+.27*daylight)+road*.43,visibility*max(white,yellow));
 gl_FragColor=vec4(mix(road,fogColor,1.-exp(-density*d*density*d)),1.);
 }`,
});
wet.defaultAttributeValues.roadData=[0,0,0,0];
const postScene = new T.Scene(),
  ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2);
const vertex = 'varying vec2 tex;void main(){tex=uv;gl_Position=vec4(position.xy*2.,0.,1.);}';
const glowPass = new T.ShaderMaterial({
  uniforms: { source: { value: mainRT.texture }, px: { value: new T.Vector2() } },
  vertexShader: vertex,
  fragmentShader: `
 varying vec2 tex;uniform sampler2D source;uniform vec2 px;
 void main(){vec3 sum=vec3(0.);for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
 vec3 c=texture2D(source,tex+px*vec2(float(i),float(j))).rgb;sum+=c*smoothstep(.42,.99,max(max(c.r,c.g),c.b));}
 gl_FragColor=vec4(sum/9.,1.);}`,
});
// The cockpit mirror is drawn at reduced resolution, without another bloom pass.
const rearCam = new T.PerspectiveCamera(24, 4, 0.25, 260);
rearCam.layers.enable(1);
const rearRT = new T.WebGLRenderTarget(384, 96);
const finishPass = new T.ShaderMaterial({
  uniforms: {
    source: { value: mainRT.texture },
    glow: { value: bloomRT.texture },
    rearImage: { value: rearRT.texture },
    rearSize: { value: new T.Vector2() },
    px: { value: new T.Vector2() },
    strength: { value: 1 },
    velocity: { value: 0 },
    time: { value: 0 },
    drops: { value: 0 },
    shock: { value: 0 }, flash: { value: 0 },
  },
  vertexShader: vertex,
  fragmentShader: `varying vec2 tex;uniform sampler2D source,glow,rearImage; uniform vec2 rearSize; uniform vec2 px; uniform float strength,velocity,time,drops,flash,shock;
 float rnd(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
 void main(){vec2 off=tex-.5;float edge=length(off);
 vec2 uv=tex;
 if(rearSize.x>0.){
   vec2 m=(tex-vec2(.5,.978))/rearSize+vec2(.5,1.);
   if(all(greaterThan(m,vec2(0.))) && all(lessThan(m,vec2(1.)))){
     vec2 border=min(m,1.-m);
     vec3 rear=texture2D(rearImage,vec2(1.-m.x,m.y)).rgb;
     gl_FragColor=vec4(min(border.x*4.,border.y)<.045 ? vec3(.055,.065,.09) : pow(max(rear,vec3(0.)),vec3(.475)),1.);
     return;
   }
 }
 // raindrops sliding down the lens
 vec2 g=tex*vec2(16.,9.);g.y+=time*.12*(.5+rnd(vec2(floor(g.x),3.)));
 vec2 id=floor(g),f=fract(g)-.5;
 float drop=drops*step(.86,rnd(id))*(1.-smoothstep(.08,.22,length(f*vec2(1.,.75))));
 uv-=f*drop*.045;
 vec3 c=texture2D(source,uv).rgb;
 if(velocity>.005){for(int i=1;i<6;i++)c+=texture2D(source,uv-off*edge*velocity*float(i)*.027).rgb;c/=6.;}
 vec3 b=texture2D(glow,tex).rgb*.1;
 for(int j=0;j<12;j++){float a=float(j)*2.4;vec2 e=vec2(cos(a),sin(a))*px;
 b+=texture2D(glow,tex+e*(1.+float(j)*.44)).rgb*.076;}
 c+=strength*b*.60;
 // Thin horizontal anamorphic streaks around the brightest light sources.
 vec3 streak=vec3(0.);
 for(int k=1;k<5;k++){
   vec2 rayOffset=vec2(float(k*k)*px.x*1.45,0.);
   streak+=(texture2D(glow,tex-rayOffset).rgb+texture2D(glow,tex+rayOffset).rgb)/float(k);
 }
 c+=max(streak-.75,vec3(0.))*vec3(.024,.048,.071)*strength;
 // colour fringing and speed streaks at the edges
 float rush=clamp(velocity,0.,1.)*smoothstep(.2,.65,edge);
 c.r=mix(c.r,texture2D(source,uv+off*.018).r,rush);
 c.b=mix(c.b,texture2D(source,uv-off*.018).b,rush);
 float ray=rnd(vec2(floor(atan(off.y,off.x)*55.),floor(time*18.)));
 c+=vec3(.12,.3,.55)*step(.93,ray)*rush*smoothstep(.35,.7,edge)*.6;
 // cool shadows, warm highlights
 float lum=dot(c,vec3(.3,.59,.11));
 c*=mix(vec3(.92,1.,1.14),vec3(1.09,1.,.94),smoothstep(.02,.4,lum));
 c+=shock*edge*edge*vec3(.69,.13,-.11);
 c+=vec3(.05,.07,.13)*flash+drop*vec3(.025,.035,.06);
 c=max(mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.08),0.);
 c*=1.06-smoothstep(.26,.75,edge)*.4;
 gl_FragColor=vec4(pow(max(c,vec3(0.)),vec3(.475)),1.);}`,
});
const quad = mesh(postScene, planeGeo, finishPass);
quad.frustumCulled = false;
const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
let nextBolt = 8,
  thunderAt = 0,
  boltAt = -9;
let W,
  H,
  frameNum = 0;
function resize() {
  W = innerWidth;
  H = innerHeight;
  let q = profile.quality,
    ratio = min(devicePixelRatio, [0.72, 1, 1.5][q], Math.sqrt([700000, 1600000, 2900000][q] / (W * H))) * (ext.scale || 1);
  let w = round(W * ratio),
    h = round(H * ratio);
  renderer.setSize(w, h, false);
  const samples =
    q === 2 && renderer.capabilities?.isWebGL2 ? Math.min(4, renderer.capabilities.maxSamples) : 0;
  if (mainRT.samples !== samples) {
    mainRT.dispose();
    mainRT.samples = samples;
  }
  mainRT.setSize(w, h);
  reflectRT.setSize(round(w * 0.5), round(h * 0.5));
  bloomRT.setSize(round(w * 0.25), round(h * 0.25));
  wet.uniforms.size.value.set(w, h);
  cam.aspect = W / H;
  cam.updateProjectionMatrix();
  glowPass.uniforms.px.value.set(1.6 / w, 1.6 / h);
  finishPass.uniforms.px.value.set(4 / w, 4 / h);
  frameNum = 0;
}
window.addEventListener('resize', resize);
resize();
const dawnColor = new T.Color(0x8eb4e7);
// Spatial fades are reversible, so replays and teleports get the same colors as free roam.
// center x/z, half extents, fade distance, horizon, rim light, key light, mist and wetness
const localLight = [
  [0,0,255,410,95,0x173e71,0x37bfff,0xc1dcff,.92,.20],
  [-367,0,70,402,70,0x601452,0xff228e,0x65edff,1.14,.69],
  [390,0,90,407,80,0x693325,0xff7830,0xffcf90,1.21,.29],
  [0,755,550,125,130,0x126677,0x26f5d7,0xffecd4,.78,.32],
  [0,-1040,620,340,180,0x435979,0x84bafb,0xc3e1ff,1.35,.38],
  [1730,50,200,310,180,0x354968,0x85b7ec,0xcbeeff,1.28,.35],
  [-1510,-580,550,390,170,0x2c5357,0x74ccd3,0xbedbff,1.26,.32],
  [-1440,420,580,410,170,0x744657,0xff9d59,0xffd5a0,.91,.14],
  [0,2320,530,90,130,0x673c53,0xff9c5b,0xffdaa8,.93,.16],
  [-1670,1680,590,425,120,0x253551,0xff4d36,0xffffff,.72,.11],
];
function regionalLight(x,z,day) {
  let wetness=.26;
  for (const [cx,cz,w,l,margin,fog,rim,key,density,water] of localLight) {
    const distance=Math.max(Math.abs(x-cx)-w,Math.abs(z-cz)-l,0);
    if (distance>=margin) continue;
    const t=1-distance/margin, a=t*t*(3-2*t);
    scene.fog.color.lerp(tempColor.set(fog),a*(.84-.51*day));
    scene.fog.density*=1+(density-1)*a;
    keyLight.color.lerp(tempColor.set(key),a*.56);
    edgeLight.color.lerp(tempColor.set(rim),a*.91);
    wetness+=(water-wetness)*a;
  }
  skyDome.material.uniforms.horizon.value.copy(scene.fog.color);
  return wetness;
}
function render(viewCar, blur = 0) {
  const w = profile.weather,
    q = profile.quality;
  let elevated = clamp(viewCar.position.y / 110, 0, 1);
  scene.fog.density = [0.0023, 0.0032, 0.0044, 0.009][w] * (1 - elevated * 0.66);
  let cutoff = [246, 390, 565][q] + 1100 * elevated;
  for (let m of blocks) {
    let sphere = m.boundingSphere;
    m.visible =
      cam.position.distanceToSquared(sphere.center) < (sphere.radius + cutoff + (m.visible ? 35 : 0)) ** 2;
  }
  // Cull entire distant road groups. Three.js still checks the viewing frustum.
  for (const tile of roadTiles) {
    if (!tile.geometry.boundingSphere) tile.geometry.computeBoundingSphere();
    const sphere = tile.geometry.boundingSphere;
    if (tile.position.lengthSq() !== 0 || tile.scale.x !== 1) continue;
    tile.visible = cam.position.distanceToSquared(sphere.center) <
      (sphere.radius + cutoff + 130 + (tile.visible ? 35 : 0)) ** 2;
  }
  const signRange = [102, 150, 196][q];
  for (const o of ads3D)
    o.visible = cam.position.distanceToSquared(o.position) < (signRange + (o.visible ? 16 : 0)) ** 2;
  scene.fog.color.set(w === 3 ? 0x5d617c : 0x262457);
  skyDome.material.uniforms.haze.value = [0, 0.08, 0.3, 0.73][w];
  let sky = skyDome.material.uniforms,
    day = profile.sky === 3 ? 0.5 - 0.5 * cos(worldTime / 67) : profile.sky ? 1 : 0;
  sky.sun.value = day;
  sky.morning.value = profile.sky === 3 ? 0.5 + 0.5 * sin(worldTime / 67) : profile.sky === 2 ? 1 : 0;
  sky.seconds.value = worldTime;
  scene.fog.color.lerp(tempColor.set(0xd77065).lerp(dawnColor, sky.morning.value), day * 0.76);
  const direct = [1,.78,.46,.32][w];
  skylight.intensity = 1.32 + day*.65 + (1-direct)*.24;
  keyLight.position.set(-90+113*day,170-153*day,70-170*day);
  keyLight.intensity = (1.95 + day*1.7)*direct;
  keyLight.color.set(0xbedfff).lerp(tempColor.set(0xffcf98), day);
  edgeLight.intensity = .92-.63*day;
  edgeLight.color.set(0xc385cb).lerp(tempColor.set(0xffe3be),day);
  const pavement=regionalLight(viewCar.position.x,viewCar.position.z,day);
  const sheltered=ext.cover?.(viewCar.position);
  ext.shade=approach(ext.shade||0,sheltered?1:0,6,min(.1,player.frameTime||.016));
  skylight.intensity*=1-.46*ext.shade;
  keyLight.intensity*=1-.78*ext.shade;
  edgeLight.intensity+=.44*ext.shade;
  ext.environment?.(viewCar.position,day);
  const u = wet.uniforms;
  u.daylight.value = day*(.55+.45*direct);
  u.headPower.value = profile.lightsOff ? 0 : 1-day*.68+ext.shade*.74;
  u.wetness.value = [pavement,Math.max(.69,pavement),.9,.46][w];
  u.stopGlow.value = (player.brake ? 1 : .19)*(.28+.72*u.wetness.value);
  u.time.value = worldTime;
  u.density.value = scene.fog.density;
  u.car.value.copy(viewCar.position);
  u.forward.value.set(-sin(viewCar.rotation.y), -cos(viewCar.rotation.y));
  cam.lookAt(lookPoint);
  skyDome.position.copy(cam.position);
  // Reproject the previous reflection during bursts. Never skip the main view.
  const busy=state==='drive' && (ext.impactLoad>0 || explosion>0);
  const mirrorInterval=busy?(player.frameTime>.026?6:4):[4,2,1][q];
  let mirrored = cam.position.y < 16;
  u.useMirror.value = mirrored ? 1 : 0;
  if (
    mirrored &&
    (frameNum % mirrorInterval === 0 || cam.position.distanceToSquared(mirrorCam.position) > 900)
  ) {
    mirrorCam.copy(cam);
    mirrorCam.layers.set(0);
    const roadY = min(0, viewCar.position.y);
    mirrorCam.position.y = roadY * 2 - cam.position.y;
    mirrorCam.lookAt(lookPoint.x, roadY * 2 - lookPoint.y, lookPoint.z);
    renderer.setRenderTarget(reflectRT);
    renderer.render(scene, mirrorCam);
    u.mirrorVP.value.multiplyMatrices(mirrorCam.projectionMatrix, mirrorCam.matrixWorldInverse);
  }
  const size = finishPass.uniforms.rearSize.value;
  if (state === 'drive' && profile.camera === 2 && !foot && !explosion &&
      !keys.KeyI && !pad.rear && W >= 850 && H >= 480 && q > 0) {
    if (!size.x || frameNum % (busy?5:q===2?2:4) === (busy?1:0)) {
      const p = player;
      rearCam.position.set(p.x, p.y + 1.38, p.z);
      rearCam.lookAt(p.x - sin(p.yaw) * 25, p.y + 0.9 - 25 * (p.pitch || 0), p.z + cos(p.yaw) * 25);
      renderer.setRenderTarget(rearRT);
      renderer.render(scene, rearCam);
    }
    const width = min(0.225 * W, 0.42 * H);
    size.set(width / W, width / (4 * H));
  } else size.set(0, 0);
  renderer.setRenderTarget(mainRT);
  renderer.render(scene, cam);
  quad.material = glowPass;
  renderer.setRenderTarget(bloomRT);
  renderer.render(postScene, ortho);
  quad.material = finishPass;
  const f = finishPass.uniforms;
  f.velocity.value = blur;
  f.time.value = worldTime;
  f.drops.value = q && rain.visible ? (w === 2 ? 1 : 0.45) : 0;
  // lightning in heavy rain, with thunder a moment later
  if (profile.storm && w === 2 && worldTime > nextBolt) {
    nextBolt = worldTime + 9 + Math.random() * 16;
    boltAt = worldTime;
    thunderAt = worldTime + 0.6 + Math.random();
  }
  if (!profile.storm || w !== 2) thunderAt = 0;
  if (thunderAt && worldTime > thunderAt) {
    if (!ext.roadCue?.(11,.55)) noise(1.8, 0.16);
    thunderAt = 0;
  }
  const since = worldTime - boltAt;
  f.shock.value=ext.shock||0;
  f.flash.value =
    profile.storm && profile.cinema && w === 2 && !calm && since >= 0 && since < 1.6
      ? Math.exp(-since * 5)
      : 0;
  finishPass.uniforms.strength.value = q === 0 ? 0.55 : 1;
  renderer.setRenderTarget(null);
  renderer.render(postScene, ortho);
  frameNum++;
}
