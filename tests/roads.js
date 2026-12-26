{
  const visited=new Set(), stack=[graph.values().next().value];
  while(stack.length){
    const node=stack.pop();
    if(visited.has(node))continue;
    visited.add(node);
    for(const link of node.links)stack.push(link.n);
  }
  assert.equal(visited.size,graph.size,'disconnected GPS graph');
  let samples=0;
  const errors=[];
  for(const e of streets){
    assert.ok(e.len>0);
    for(let i=0;i<e.len;i+=2){
      const t=i/e.len,p={x:mix(e.a.x,e.b.x,t),z:mix(e.a.z,e.b.z,t),y:mix(e.a.y,e.b.y,t)};
      const q=surface(p);
      samples++;
      if(!openGround(p,q)||abs(q.y-p.y)>=2||obstruction(p.x,p.z,p.y,.85))
        errors.push([round(p.x),round(p.z),p.y]);
    }
  }
  console.log('Roads',streets.length,'GPS nodes',visited.size,'samples',samples,'blocked',errors.length,errors.slice(0,10));
  assert.equal(errors.length,0);
}
assert.equal(ext.valleyTowers.length,6);
for (const target of ext.westPlaces.slice(-3)) {
  const route=routeTo(home,target);
  assert.ok(route.length>4 && route.every((v,i)=>i===0 || dist(v,route[i-1])<155),target.name);
}
