const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=file=>fs.readFileSync(require('node:path').resolve(__dirname,'..',file),'utf8');
const old={car:1,garage:{},cash:62100,rep:610,won:[3],west:{rides:{villa:12,home:5}},
  afterglow:{wear:{11:.7}},night:{salvage:{i:14}}};
for(let i=0;i<16;i++) old.garage[i]={name:'old '+i,levels:[1,2,3,0,0,0],tune:{bore:80+i}};
const models=src('models.js').split('const modelCache')[0];
for(const selected of [null,1,9,10,11,12,15]){
  const save=new Map();
  if(selected!==null) save.set('as-afterglow-v1',JSON.stringify({...old,car:selected}));
  const original=save.get('as-afterglow-v1');
  const ctx=vm.createContext({THREE:require('../three.min.js'),localStorage:{
    getItem:k=>save.get(k),setItem:(k,v)=>save.set(k,v)}});
  vm.runInContext(src('core.js')+'\n'+models,ctx);
  const data=JSON.parse(save.get('as-afterglow-imports-v1'));
  assert.equal(save.get('as-afterglow-v1'),original);
  assert.deepEqual(data.owned,[0,1,2,3]);
  assert.equal(data.car,selected>=9&&selected<=12?selected-9:0);
  assert.deepEqual(Object.values(data.garage).map(c=>ctx.carModels?.[c.name]||vm.runInContext('carModels['+JSON.stringify(c.name)+']',ctx)),['m4','m5','amg','porsche']);
  if(selected!==null){
    assert.equal(data.cash,62100);assert.equal(data.rep,610);assert.deepEqual(data.won,[3]);
    assert.equal(data.garage[2].tune.bore,91);assert.equal(data.afterglow.wear[2],.7);
    assert.deepEqual(data.west.rides,{villa:3});assert.equal(data.night.salvage.i,0);
  }
}
const scripts=Array.from(src('index.html').matchAll(/script src="([^"?]+)/g),m=>src(m[1]));
new vm.Script(scripts.join('\n;\n'));
console.log('Four imported cars, new careers, six legacy saves and script syntax passed');
