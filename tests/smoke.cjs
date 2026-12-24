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
  console,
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
  'world.js',
  'expansion.js',
  'game.js',
  'life.js',
  'effects.js',
  ...(process.argv.includes('--impacts') ? ['district.js','social.js','life2.js','city.js','west.js','street.js','tests/impacts.js'] : ['tests/simulation.js']),
]) {
  if(filename==="street.js")vm.runInContext("ext.sheets={}",context);
  vm.runInContext(fs.readFileSync(path.resolve(__dirname, '..', filename), 'utf8'), context, { filename });
}
