'use strict';
// Real car models. Only imported bodies are displayed.
const carModels = { 'BMW M5 CS': 'm5', 'BMW M4 Competition': 'm4', 'Mercedes-AMG GT R': 'amg', 'Porsche 911 GT3': 'porsche', police: 'police' };
const modelCache = {};
// Combine static opaque panels once per import. Keep glass sortable and wheel
// hierarchies intact so every instance can steer and spin independently.
function batchBody(root,id) {
  root.updateMatrixWorld(true);
  const center=new T.Box3().setFromObject(root,true).getCenter(new V());
  const groups=new Map(), inverse=root.matrixWorld.clone().invert();
  root.traverseVisible(o=>{
    if(!o.isMesh || o.isSkinnedMesh || o.material.transparent || !o.geometry.index ||
        o.geometry.groups.length || o.morphTargetInfluences) return;
    let axle='';
    for(let n=o;n!==root;n=n.parent) if(/wheel|tyre|tire|rim/i.test(n.name)){
      if(id!=='m5')return;
      const p=new T.Box3().setFromObject(o,true).getCenter(new V()).sub(center);
      axle='wheel'+Number(p.x>0)+Number(p.z>0);
      break;
    }
    const a=o.geometry.attributes;
    const key=axle+o.material.uuid+Object.keys(a).sort().map(k=>k+a[k].itemSize).join('/');
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(o);
  });
  for(const [key,list] of groups){
    if(list.length<3)continue;
    const total=list.reduce((n,o)=>n+o.geometry.attributes.position.count,0);
    const merged=new T.BufferGeometry(), indices=[];
    for(const [k,a] of Object.entries(list[0].geometry.attributes))
      merged.setAttribute(k,new T.BufferAttribute(new Float32Array(total*a.itemSize),a.itemSize));
    let base=0;
    for(const o of list){
      const g=o.geometry, mat=inverse.clone().multiply(o.matrixWorld);
      const flip=mat.determinant()<0;
      const idx=g.index;
      for(let i=0;i<idx.count;i+=3)indices.push(base+idx.getX(i),base+idx.getX(i+(flip?2:1)),base+idx.getX(i+(flip?1:2)));
      const temp=new T.BufferGeometry();
      for(const [k,a] of Object.entries(g.attributes)){
        const size=a.itemSize, data=merged.attributes[k].array.subarray(base*size,(base+a.count)*size);
        for(let i=0;i<a.count;i++){
          data[i*size]=a.getX(i);
          if(size>1)data[i*size+1]=a.getY(i);
          if(size>2)data[i*size+2]=a.getZ(i);
          if(size>3)data[i*size+3]=a.getW(i)*(flip&&k==='tangent'?-1:1);
        }
        temp.setAttribute(k,new T.BufferAttribute(data,size));
      }
      temp.applyMatrix4(mat);
      base+=g.attributes.position.count;
    }
    merged.setIndex(indices);
    const mesh=new T.Mesh(merged,list[0].material);
    if(key.startsWith('wheel'))mesh.name=key.slice(0,7);
    root.add(mesh);
    for(const o of list){
      let node=o;
      while(node!==root && !node.children.length){
        const parent=node.parent;
        node.removeFromParent();node=parent;
      }
    }
  }
  return root;
}
{
  const room = new T.Scene();
  room.background = new T.Color(0x333a66);
  for (const [x, y, z, c] of [[0, 8, 0, 0xffffff], [-9, 2, 0, 0x55ddff], [9, 2, 0, 0xff55aa]])
    mesh(room, cubeGeo, new T.MeshBasicMaterial({ color: c }), x, y, z).scale.set(6, 1, 6);
  const reflections = new T.PMREMGenerator(renderer);
  scene.environment = reflections.fromScene(room, 0.03).texture;
  reflections.dispose();
  for (const panel of room.children) panel.material.dispose();
}
// Downsampled, linear RGBE panoramas. Build each reflection map once, on demand.
const environments=new Map(), fallbackEnv=scene.environment;
ext.environment=(p,day)=>{
  if (!window.surfaces || profile.quality===0) { scene.environment=fallbackEnv;return; }
  const id=day>.55?'urban_street_01':(p.z>560 && p.z<1150?'night_bridge':'modern_buildings_night');
  if (!environments.has(id)) {
    const bytes=atob(window.surfaces[id]),pixels=new Uint16Array(bytes.length);
    for(let i=0;i<bytes.length;i+=4) {
      const gain=2**(bytes.charCodeAt(i+3)-136);
      for(let j=0;j<3;j++)pixels[i+j]=T.DataUtils.toHalfFloat(min(48,bytes.charCodeAt(i+j)*gain));
      pixels[i+3]=15360;
    }
    const map=new T.DataTexture(pixels,512,256,T.RGBAFormat,T.HalfFloatType);
    map.mapping=T.EquirectangularReflectionMapping;
    map.minFilter=map.magFilter=T.LinearFilter;
    map.needsUpdate=true;
    const prefilter=new T.PMREMGenerator(renderer);
    environments.set(id,prefilter.fromEquirectangular(map));
    prefilter.dispose();map.dispose();
  }
  scene.environment=environments.get(id).texture;
};
function loadModel(id) {
  return (modelCache[id] ||= new Promise((ok, fail) => {
    const s = document.createElement('script');
    s.src = 'models/' + id + '.js?v=19.0';
    s.onload = () => {
      try {
      const bytes = Uint8Array.from(atob(APEX_MODELS[id]), (c) => c.charCodeAt(0));
      new GLTFLoader().parse(bytes.buffer, '', (g) => {try {ok(id==="police"?g.scene:batchBody(g.scene,id));delete APEX_MODELS[id];}catch(e){fail(e);}}, fail);
      } catch (error) { fail(error); }
    };
    s.onerror = fail;
    document.head.append(s);
  }));
}
// Fit a model to the old car's footprint, facing -z, then rebuild four spinning wheels.
const lensProfiles=new Map(), windshieldProfiles=new Map();
function fitModel(car, source, id) {
  const data = car.userData,

    model = source.clone(true),
    holder = new T.Group();
  holder.add(model);
  const bounds = () => (holder.updateMatrixWorld(true), new T.Box3().setFromObject(holder, true));
  let size = bounds().getSize(new V());
  if (size.x > size.z) model.rotation.y = PI / 2;
  model.rotation.y += PI; // checked by rendering
  size = bounds().getSize(new V());
  const lengths={m4:4.79,m5:4.98,amg:4.55,porsche:4.57,police:5.04};
  holder.scale.setScalar(lengths[id] / size.z);
  car.scale.setScalar(1);
  data.hull[1]=lengths[id]/2-data.hullRadius;
  data.hull[2]=-data.hull[1];
  const fit = bounds(), mid = fit.getCenter(new V());
  holder.position.set(-mid.x, -fit.min.y, -mid.z);
  holder.updateMatrixWorld(true);
  const parts = [[], [], [], []];
  holder.traverse((o) => {
    if (!o.isMesh) return;
    if (id!=='police' && (id==='m4' ? o.material.name==='Material_692' :
        /EXT_Carpaint|Paint_Material|Paint_Geo|2017Paint/i.test(o.material.name))) {
      const finish = data.finish ??= new T.MeshPhysicalMaterial({
        color:data.config.color,metalness:.58,roughness:.285,clearcoat:.74,
        clearcoatRoughness:.16,envMapIntensity:.82,side:T.DoubleSide
      });
      // Compress bright reflections on clearcoat without dimming street lights.
      finish.onBeforeCompile=shader=>{
        shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
          'outgoingLight = outgoingLight / (1.0 + .87 * outgoingLight);\n#include <opaque_fragment>');
      };
      o.material=finish;
    }
    let names = '';
    for (let n = o; n !== holder; n = n.parent) names += n.name + ' ';
    if (!/wheel|tyre|tire|rim/i.test(names) || /steering|caliper|arch/i.test(names)) return;
    const b = new T.Box3().setFromObject(o, true), c = b.getCenter(new V()), d = b.getSize(new V());
    if (d.z < 1.1 && d.y < 1.1 && abs(c.x) > 0.4) parts[(c.x > 0) + 2 * (c.z > 0)].push(o);
  });

  const shell=data.shell=new T.Group();
  car.add(shell);
  shell.add(holder);
  if (parts.every((p) => p.length)) {
    data.wheels.splice(0, data.wheels.length);
    for (const group of parts) {
      const b = new T.Box3();
      group.forEach((o) => b.expandByObject(o, true));
      const pivot = new T.Group();
      b.getCenter(pivot.position);
      car.add(pivot);
      car.updateMatrixWorld(true);
      group.forEach((o) => pivot.attach(o));
      const radius=(b.max.y-b.min.y)/2;
      pivot.userData.radius=radius;
      pivot.userData.restY=pivot.position.y;
      data.radius=radius;
      data.wheels.push(pivot);
    }
  }
  data.leds = [];
  data.glass = [];
  // Record the surface at each lamp position once per model, in car space.
  if(!lensProfiles.has(id)){
    const [x,y,span,frontX,frontY]=({
      m4:[.675,.805,.36,.69,.64],m5:[.66,.84,.43,.68,.665],
      amg:[.63,.775,.4,.69,.676],porsche:[.64,.746,.39,.66,.756]
    })[id]||[.62,.74,.42,.69,.65];
    const ray=new T.Raycaster(),points=[];
    holder.updateWorldMatrix(true,true);
    for(const end of [1,-1]){
      const start=end>0?x:frontX,h=end>0?y:frontY,width=end>0?span:.265;
      const row=[];
      for(let i=-2;i<=2;i++){
        const u=start+i*width/4,v=h+(end>0?.014:.028)*i;
        ray.set(new V(u,v,3*end),new V(0,0,-end));
        const hit=ray.intersectObject(holder,true)[0];
        row.push(new V(u,v,(hit && abs(hit.point.z)>lengths[id]*.3?hit.point.z:end*lengths[id]*.45)+end*.018));
      }
      points.push(row);
    }
    lensProfiles.set(id,points);
  }
  if(data.cracks){
    // Fit fracture lines to the sloping windscreen, never to the old detached body.
    if(!windshieldProfiles.has(id)){
      const ray=new T.Raycaster(),profile=[];
      const [top,bottom]=({m4:[-.24,-1.08],m5:[-.28,-1.16],amg:[.11,-.75],porsche:[-.12,-1.03]})[id]||[-.2,-1];
      for(let j=0;j<=8;j++){
        const z=mix(top,bottom,j/8);
        ray.set(new V(.18,3,z),new V(0,-1,0));
        const hit=ray.intersectObject(holder,true)[0];
        profile.push([z,hit?.point.y??mix(1.4,.91,j/8)]);
      }
      windshieldProfiles.set(id,profile);
    }
    const line=windshieldProfiles.get(id);
    const g=data.cracks.geometry, pos=g.attributes.position;
    g.computeBoundingBox();
    const {min:lo,max:hi}=g.boundingBox;
    for(let j=0;j<pos.count;j++){
      const x=pos.getX(j),t=1+6*(hi.y-pos.getY(j))/(hi.y-lo.y),k=floor(t);
      const [z,y]=line[k],[zz,yy]=line[k+1];
      pos.setXYZ(j,x,mix(y,yy,t-k)+.019-.09*(x*x-.0324),mix(z,zz,t-k));
    }
    pos.needsUpdate=true;g.computeBoundingSphere();g.computeBoundingBox();
    shell.add(data.cracks);
  }
  data.lenses=[];
  for(const [i,row] of lensProfiles.get(id).entries()){
    const lens=new T.MeshBasicMaterial({color:i?0xd4eeff:0xff1837});
    data.lenses.push(lens);
    for(const side of [-1,1]){
      const pts=row.map(v=>new V(side*v.x,v.y,v.z));
      const strip=new T.TubeGeometry(new T.CatmullRomCurve3(pts),8,i?.014:.019,5,false);
      const led=new T.Mesh(strip,lens);
      shell.add(led);
      const v=pts[2],glow=lamp(shell,v.x,v.y,v.z+(i?-.035:.035),i?0xcbe9ff:0xff1432,i?.72:.84,i?.42:.18);
      if(i)data.leds.push(led,glow);
      else{
        glow.material=glow.material.clone();
        (data.brakeGlow??=[]).push(glow);
      }
    }
  }
}
const shapeVehicle = vehicle;
vehicle = function (c, detail = true) {
  const car = shapeVehicle(c, detail), id = carModels[c.name];
  // Keep the physics rig, but never put the old shell on screen, even for one frame.
  const originalBody = car.children.slice();
  for (const child of originalBody)
    if (child.material?.map !== softDot || child.position.y > .2) car.remove(child);
  if (c.trafficVariant != null) {
    fleetBody(car,c.trafficVariant);
    return car;
  }
  if (!id) throw new Error('Missing imported car for '+c.name);
  car.userData.modelId=id;
  car.userData.ready =
    loadModel(id).then((source) => {
      if (car.userData.retired) return;
      // Attach while the car is level at the origin so wheel maths is in car space.
      const at = car.position.clone(), turn = car.rotation.clone(), parent = car.parent;
      parent?.remove(car);
      car.position.set(0, 0, 0);
      car.rotation.set(0, 0, 0);
      try { fitModel(car, source, id); } finally {
      car.position.copy(at);
      car.rotation.copy(turn);
      parent?.add(car);
      }
    }).catch((e) => {
      delete modelCache[id];
      console.warn('Model not loaded',id,e);
      if (detail && car.parent) toast('Could not load '+c.name+' • Reopen the garage to retry');
    });
  return car;
};
