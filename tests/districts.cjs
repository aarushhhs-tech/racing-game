// Run all races using actual game physics and Three.js geometry without a GPU.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const THREE = require('../three.min.js');
THREE.WebGLRenderer = class {
  setSize() {}
  setRenderTarget() {}
  render() {}
};
THREE.TextureLoader.prototype.load=()=>new THREE.Texture();
const noop = () => {};
const gradient = () => ({ addColorStop: noop });
const canvasContext = new Proxy(
  { createLinearGradient: gradient, createRadialGradient: gradient },
  {
    get(target, k) {
      return target[k] || noop;
    },
  },
);
const element = () => ({ appendChild: noop, getContext: () => canvasContext });
const store = new Map();
const context = vm.createContext({
  console,atob,counts:{},
  hud:{append:noop},
  assert,
  THREE,
  window: { addEventListener: noop },
  document: { createElement: element, getElementById: element },
  innerWidth: 1100,
  innerHeight: 670,
  devicePixelRatio: 1,
  localStorage: { getItem: (k) => store.get(k), setItem: (k, v) => store.set(k, v) },
});
for (const filename of [
  'core.js',
  'render.js',
  'cars.js',
  'metro.js',
  'assets/kit.js','assets/scenery.js','citykit.js','world.js',
  'expansion.js',
  'game.js',
  'assets/traffic.js', 'life.js',
  'effects.js',
  ...(process.argv.includes('--impacts') ? ['district.js','assets/people.js','social.js','life2.js','city.js','west.js','street.js','assets/workshop.js','nightfall.js','tests/roads.js','tests/impacts.js'] : ['tests/simulation.js']),
]) {
  if(filename==="street.js")vm.runInContext("ext.sheets={}",context);
  if(filename==='world.js')vm.runInContext('const KIT=window.KIT; const kitOriginal=kitPlace;kitPlace=(n,...args)=>{counts[n]=(counts[n]||0)+1;kitOriginal(n,...args)}',context);
  vm.runInContext(fs.readFileSync(path.resolve(__dirname, '..', filename), 'utf8'), context, { filename });
}

vm.runInContext(`
  if(ext.tunnelRoads) {
    console.log("Shop fronts",ext.shopFronts.length);
    console.log('Tunnel segments',ext.tunnelRoads.length);
    assert.ok(ext.tunnelRoads.length>10);
    for(const e of ext.tunnelRoads)assert.ok(ext.cover(e.a));
    assert.ok(!ext.cover(home));
  }
  const tones=new Set();
  for(const [x,z] of localLight){
    scene.fog.color.set(0x262457);scene.fog.density=.0023;
    const water=regionalLight(x,z,0);
    assert.ok(water>0 && water<1 && scene.fog.density>0);
    tones.add(scene.fog.color.getHex());
  }
  assert.equal(tones.size,localLight.length);
  assert.equal(new Set(trafficModels.map(m=>m.userData.variant)).size,5);
  assert.equal(kitQueue.size,0);
  for(const prefix of ['s:building','s:tree','i:building','c:building','road-','sign-highway','Pine_50','Rock_','construction-']){
    const n=Object.entries(counts).reduce((sum,[k,v])=>sum+(k.startsWith(prefix)?v:0),0);
    console.log(prefix,n);
    assert.ok(n>0,prefix);
  }
  for (const mesh of blocks) assert.ok(Number.isFinite(mesh.boundingSphere.radius));
`,context)
