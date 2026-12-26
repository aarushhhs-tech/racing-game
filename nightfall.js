'use strict';
// All street furniture is placed relative to the existing lanes and building fronts.
(() => {
  const rng=seedRand(53109);
  const facade=(id,n)=> {
    const map=surfaceMap(id+'_Diffuse',true);
    if(map) map.repeat.set(n,2);
    return new T.MeshLambertMaterial({map});
  };
  const stone=facade('concrete_wall_004',3), brick=facade('brick_wall_001',5);
  const glass=new T.MeshStandardMaterial({color:0x447495,metalness:.73,roughness:.17});
  const trim=(x,y,z,w,h,l,c,r=0,m=unlit,rx=0,rz=0)=>batch(x,y,z,w,h,l,c,r,m,rx,rz,false);
  const prop=(key,x,y,z,w,h,d,turn=0)=>{
    if (window.KIT?.[key]) kitPlace(key,x,z,w,h,d,turn,0xffffff,y,true);
  };
  const glow=(hex,exposure=2)=>new T.Color(hex).multiplyScalar(exposure);
  const boards=[];
  // Each tunnel follows a continuous run of actual mountain road segments.
  const tunnels=[];
  function gallery(run,title,color) {
    const N=run.length;
    if(N<3)return;
    for (const [i,e] of run.entries()) {
      const a=e.a,b=e.b,x=(a.x+b.x)/2,z=(a.z+b.z)/2,y=(a.y+b.y)/2,
        yaw=-e.heading,c=cos(e.heading),s=sin(e.heading),W=e.width+.9,
        len=e.len+1.4,slope=Math.atan2(b.y-a.y,e.len);
      const piece=(o,v,w,h,ink,mat=stone,tilt=0,depth=len)=>
        trim(x+c*o,y+v,z+s*o,w,h,depth,ink,yaw,mat,slope,tilt);
      for(const side of [-1,1]){
        piece(side*W,3.2,1.25,7,0x737d90);
        piece(side*(W-1.9),8,1.2,6,0x778399,stone,side*.77);
        piece(side*(W-.68),1.3,.15,.24,glow(color),unlit);
        piece(side*(W-.68),2.1,.12,.52,0x121d35,unlit);
        if(i%2===0)piece(side*5,9.58,.46,.16,glow(0xf9f3dc,3),unlit,0,4.5);
        if(i%3===0)piece(side*(W-.78),3,.25,2.4,glow(color),unlit,0,.42);
      }
      piece(0,10.36,2*W-6,1.2,0x384859);
      piece(0,12,2*W+2,3,0x404855);
      if(i===0||i===N-1){
        const end=i===0?a:b, rot=i===0?yaw:yaw+PI;
        for(const side of [-1,1]){
          piece(side*(W+1.3),5.9,3.5,12,0x8795ad,stone,0,4);
          piece(side*(W-.47),4.6,.3,9,glow(color),unlit,0,4.4);
        }
        sign(end.x+sin(rot)*1.1,end.y+11.8,end.z+cos(rot)*1.1,rot,17,2.5,title,'#0d1521','#c9ffff');
      }
      tunnels.push(e);
    }
  }
  const pass=streets.filter(e=>e.id===4 && e.a.x>1500);
  const sections=[];
  let last=-2;
  pass.forEach((e,i)=>{
    if(e.a.x<1680||e.a.x>1820||abs(sin(e.heading))<.9)return;
    if(i!==last+1)sections.push([]);
    sections.at(-1).push(e);last=i;
  });
  const main=sections.filter(r=>r.length>5);
  main.filter((_,i)=>i===1||i===4||i===8).forEach((r,i)=>gallery(r,['01   HIKARI','02   SUMMIT','03   KAZE'][i],[0x28edff,0xff9a3c,0xd986ff][i]));
  const first=tunnels[0];
  if(first) {
    const end=tunnels[min(6,tunnels.length-1)].b;
    ext.tunnelView=[first.a.x,first.a.y+3,first.a.z,end.x,end.y+3,end.z];
  }
  ext.tunnelRoads=tunnels;
  ext.cover=p=>{
    if(p.x>1650 && p.x<1850)for(const e of tunnels){
      const q=closest(p,e.a,e.b);
      if(q.d<e.width+.32 && abs(p.y-q.y)<10)return true;
    }
    return (p.y<0&&p.x>672) || (abs(p.x+560)<15 && abs(p.z)>52&&abs(p.z)<367)
      || (p.x < -2330 && p.x > -2410 && p.z>181 && p.z<249 && p.y<6);
  };
  // Cable fans track both curved waterfront bridge approaches.
  for(const x of [-562,582]) for(const side of [-1,1]){
    for(let k=-6;k<=6;k++) {
      if(!k)continue;
      const z=1060+k*11, road=surface({x,z});
      const X=road.x+side*14,dx=X-(x+side*15),dz=z-1060,len=hypot(dx,dz);
      trim(x+side*15+dx/2,17,z-dz/2,.18,.18,hypot(32,len),k%2?0x91eefd:0x748bbe,atan2(dx,dz),unlit,atan2(32,len));
      trim(X,1.3,z,.45,2.6,.45,0x77dfff);
    }
    trim(x+side*15,35.7,1060,1.4,1.1,1.4,glow(0xff3045));
  }
  // Neon arcade beneath the existing Ember Lane towers.
  const names=['夜市   YORU','KAI  /  86','SORA   空','RAMEN   24','NOVA   光','ION  /  CLUB'];
  for(let s of [-1,1]) for(let i=-6;i<6;i++){
    const z=35+70*i,x=-350+s*12.8,k=(i+6+(s>0?1:0))%6,
      color=[0xff3384,0x25edff,0xff5b25,0xffbc39,0x8474ff,0x30f9aa][k], ink='#'+color.toString(16);
    trim(x,4,z,1.8,8,40,0x894b54,0,brick);
    trim(x-s*1.7,4.85,z,4.3,.28,39,0x191629);
    trim(x-s*3.9,4.88,z,.13,.19,39,glow(color));
    for(let j=-5;j<=5;j++){
      trim(x-s*.94,2.54,z+j*3.42,.17,3.6,3.18,j%3?0x3386a1:0x101722,0,glass);
      trim(x-s*1.1,3.85,z+j*3.42,.18,.11,2.8,glow(color));
      if(j%2)trim(x-s*3.05,4.02,z+j*3.42,.58,1.15,.58,glow(j%3?0xff4a23:0xffda93));
    }
    const board=sign(x-s*2.8,10,z+14,s>0?0:PI,6,2.3,names[k],'#0c0d21',ink);
    boards.push(board);
    sign(x-s*1.15,6.45,z-10,-s*PI/2,14,2.42,names[(k+2)%6],'#0d0a24',ink);
    for(let t=0;t<4;t++){
      trim(x-s*2,10+t*2.7,z-16,.6,2.25,2.4,glow(t%2?color:0x1a1c31));
      trim(x-s*1.95,10+t*2.7,z-16,3.65,.16,2.55,0x25223b);
    }
    if(i%2===0)prop('fire_hydrant',-350+s*9.6,0,z-6,.67,1.1,.67);
    else prop('metal_trash_can',-350+s*9.8,0,z+9,.74,1.1,.74);
    for(let j=0;j<3;j++)native(-350+s*(8.55+rng()),z+4+j*1.4,j===0?'phone':'chat',s*1.57);
  }
  // Glazed rooftop setbacks and aviation lights on the existing commercial skyline.
  for(const [x,z,w,l,h] of footprints){
    if(!h || h<49 || abs(x)>260 || abs(z)>450) continue;
    trim(x,h-1,z,w*.66,6,l*.66,0x4a6486,0,glass);
    trim(x,h+2,z,w*.69,.25,l*.69,glow(0x5bdafa));
    trim(x,h+6,z,.35,8,.35,0x7194b2);
    trim(x,h+10,z,.52,.6,.52,glow(0xf43260));
  }
  // Coastal promenade and feather palms, sharing one instanced mesh per leaf color.
  function palm(x,z,h) {
    const tilt=(rng()-.5)*.18,top=x-h*sin(tilt);
    trim((top+x)/2,h/2,z,.43,h,.43,0x856043,0,lit,0,tilt);
    registerSolid(x,1,z,.7,2,.7,0);
    for(let i=0;i<11;i++){
      const a=i*2.4+h,span=3.1+rng()*1.25;
      for(let j=0;j<5;j++){
        const t=(j+.5)/5,d=t*span,Y=h+1.12*sin(t*PI)-t*(i%3);
        trim(top+sin(a)*d,Y,z+cos(a)*d,.17+.72*sin(t*PI),.14,span*.3,
             [0x20946c,0x43a975,0x137255][i%3],a,lit,-atan2(3.52*cos(t*PI)-(i%3),span));
      }
    }
  }
  for(let j=-10;j<=11;j++){
    const x=j*24,z=949+sin(j*.67)*8;
    trim(x,-.055,z+10,24.2,.16,52,0xcbac84,0,lit);
    trim(x,.05,z-12,24.1,.16,7,0x817469);
    palm(x,z-10,6+rng()*5);
    trim(x+6,.42,z-10,3,.3,.76,0x744736);
    trim(x+6,.88,z-9.68,3,.75,.16,0xa97745);
    for(let i=-1;i<=1;i+=2)trim(x+6+i,.21,z-10,.15,.42,.6,0x334351);
    if(j%3===0)native(x+3,z-13,'chat',.6);
  }
  for(let j=1;j<20;j++){
    const x=j*18, q=surface({x,z:810});
    if(q.e.id===0 && surface({x,z:q.z+20}).edge>3)palm(x,q.z+20,7+rng()*4);
  }
  // Ships occupy the berth between the port cranes and Halo Express.
  for(const z of [-220,135]) {
    const x=517;
    for(let j=0;j<5;j++)trim(x,.45+j*.8,z,16+j*1.8,.95,95+j*3,j===3?0xc94632:0x192538);
    trim(x,8.1,z+37,19,9,18,0xe1e1d8);
    trim(x,11,z+37,20,1.9,19,0x144462);
    trim(x,16,z+37,1,8,1,0xf2e7bb);
    for(let a=-1;a<=1;a++) for(let j=0;j<6;j++) for(let h=0;h<2+(j%2);h++){
      const ink=[0x218284,0xbb4129,0xf8ac50,0x295484][(a+j+h+2)%4];
      trim(x+a*6.9,5.8+h*3.24,z-39+j*11.4,6.66,3.05,11.1,ink,0,lit);
    }
    for(let side of [-1,1])trim(x+side*10,13,z+37,.6,.65,.6,glow(side<0?0xf32a47:0x3cffa1));
  }
  for(let j=-3;j<3;j++)for(let i=0;i<4;i++)prop('barrel_03',362+i*1.25,.23,j*140+40,1,1.45,1);
  // Coral Villa's upper terrace, and the fenced gardens of Willow Heights.
  for(let i=0;i<2;i++) {
    const x=401+i*3,y=3.2+i*5.7;
    batch(x,y,747,32,5.6,37,0xc2ccde,0,stone);
    trim(x-16.2,y,747,.3,4.75,35,0x88bddd,0,glass);
    trim(x-1,y+2.81,747,37,.34,40,0xe7d1b9);
    trim(x-19.4,y+2.54,747,.2,.19,40,glow(0xffc977));
    for(let j=-3;j<=3;j++)trim(x-16.45,y,747+j*5,.3,5,.29,0x423347);
  }
  for(let s of [-1,1]){
    palm(391,747+s*24,10);
    const z=200+s*133;
    for(let j=0;j<9;j++){
      const x=-2092+j*28,base=z+s*(36+(j%2)*4);
      for(let dx of [-8,8]){
        trim(x+dx,.7,base-14*s,9,1.25,.32,0xcbc8b3);
        trim(x+dx,.84,base-12*s,7.5,1.6,2.7,0x24674b,0,lit);
        for(let n=-2;n<=2;n++)trim(x+dx+n*2,.76,base-14*s,.21,1.58,.47,0xefdbc5);
      }
    }
  }
  // Workshop, fuel dispensers, pit lane equipment and animated spectator groups.
  for(let i=-1;i<=1;i++){
    const x=-1940+i*18;
    trim(x,1.65,152.8,1.64,1.05,.14,0x0c1421);
    trim(x,1.74,152.9,1.33,.34,.1,glow(0x53ffc3));
    trim(x,5.4,152,12,.15,1,glow(0xfff6d4));
    trim(x,.16,151,3.6,.32,6,0x89919c);
  }
  trim(-1940,5.8,165.8,52,.32,.3,glow(0x47eaff));
  for(let i=0;i<16;i++){
    const x=-1840+i*14;
    prop('metal_tool_chest',x+4,0,1297.4,1.9,1.3,.85);
    prop('metal_toolbox',x+4,1.3,1297.4,.74,.4,.4);
    trim(x,7.35,1296.3,12,.22,.32,glow(i%2?0x29e7fc:0xff424a));
    trim(x,.06,1300,11,.04,.23,0xffd752);
    if(i%2===0)native(x-3,1298,'wave',PI);
  }
  for(let j=0;j<8;j++){
    const x=-2401+j*9;
    trim(x,6.5,214,.42,.2,52,glow(j%2?0x3be1fc:0xff4383));
    trim(x,3.43,181.7,8.7,5.3,.2,0x212432,0,stone);
    if(j%2===0)prop('metal_tool_chest',x,0,185,2,1.6,1);
    native(x+1,188,j%2?'dance':'chat',PI);
  }
  sign(-2375,4.4,182.2,0,31,4,'P1   /   WESTLINE SOCIAL','#130d22','#ff79c5');
  const tick=ext.city;
  ext.city=dt=>{
    tick?.(dt);
    for(let i=0;i<boards.length;i++)if(boards[i].visible)
      boards[i].material.color.setScalar(calm?1.3:1.6+.52*sin(worldTime*2.1+i));
  };
  ext.westPlaces.push(...[
    [1500,350,'Hikari Pass','East mountain tunnels'],
    [-350,175,'Yoru Row','Ember Lane neon arcade'],
    [208,832,'Coral Drive','Palm-lined South Coast'],
    [420,140,'Container berths','Breakwater cargo ships']
  ].map(([x,z,name,info])=>({x,z,y:0,name,info,c:'#ff91c5'})));
  flushWorld();
})();

// Living City. Find open frontage along straight downtown blocks.
(() => {
  const fronts=ext.shopFronts=[];
  const shops=[['LOOP   /   VINYL',0xef5795],['NORTH   COFFEE',0xffab50],
    ['24   MART',0x4ce8b2],['SOL   /   PHOTO',0x789aff]];
  for(const x0 of [0,140,-140,280,-280])for(let j=-3;j<3;j++){
    const pts=coreLink(false,x0,j*140);
    if(pts.length!==2)continue;
    for(const side of [1,-1]){
      const x=x0+side*18.9,z=j*140+(side>0?41:99);
      if(abs(x0)<1 && j===0 || fronts.length>=24)continue;
      if([-6,-3,0,3,6].some(t=>surface({x,z:z+t}).edge<3.6 ||
          obstruction(x,z+t,0,1.7,5) || roadLights.some(l=>hypot(x-l.x,z+t-l.z)<2)))continue;
      const k=fronts.length%4,[name,hue]=shops[k];
      fronts.push({x,z,side,hue});
      const panel=(depth,y,t,d,h,w,c)=>batch(x-side*depth,y,z+t,d,h,w,c);
      panel(0,2.38,0,2,4.76,12.4,0x171829);
      panel(1.11,2,0,.18,3.7,12.1,0x263555);
      panel(1.13,4.45,0,.31,1.24,12.5,0x080e21);
      panel(1.52,3.67,0,1.65,.16,12.7,0x12152a);
      panel(2.35,3.63,0,.12,.14,12.7,hue);
      for(let n=-3;n<=3;n++){
        panel(1.24,1.93,n*1.69,.1,3.29,1.59,n===0?0x121b2b:0x584262);
        panel(1.31,3.3,n*1.69,.1,.09,1.51,0xffe2ac);
        if(n===0){panel(1.33,1.42,.48,.08,.64,.06,hue);continue;}
        for(let row=0;row<3;row++){
          panel(1.36,.7+row*.75,n*1.69,.13,.06,1.5,0x12152b);
          for(let b=-1;b<=1;b++)panel(1.35,.98+row*.75,n*1.69+b*.42,.1,
            .34+.1*sin(b+n+row),.32,[hue,0xffcb91,0x84a5c0,0x29548b][(n+row+b+8)%4]);
        }
      }
      sign(x-side*1.32,4.44,z,-side*PI/2,10.3,1.15,name,'#080e21','#'+hue.toString(16));
      native(x-side*2.27,z-2.4,'phone',side*PI/2);
      native(x-side*2.46,z+2.8,'chat',side*PI/2);
    }
  }
  flushWorld();
})();

// East Bay airport and the valley ridge share their landmarks with the atlas.
(() => {
  const amber=0xffbe55, ice=0x85eeff;
  const prop=(x,y,z,w,h,d,c,rot=0)=>batch(x,y,z,w,h,d,c,rot,unlit,0,0,false);
  for(const side of [-1,1]){
    for(let x=775;x<1800;x+=20){
      if(side===1 && (abs(x-900)<23 || abs(x-1500)<23))continue;
      prop(x,.11,-420+side*32,.58,.17,.44,x>1640?amber:ice);
    }
    for(const start of [790,1770])for(let i=0;i<6;i++)
      prop(start,.034,-420+side*(4+i*4.4),19,.032,2,0xebedf2);
    for(let x=832;x<1750;x+=120)prop(x,.037,-420+side*12,14,.034,2.6,0xdde1ec);
  }
  // The concourse faces the taxiway. Keep its overhead canopy off the runway.
  prop(1200,7,-264,238,.72,17,0x223554);
  prop(1200,7,-272.6,238,.24,.24,ice);
  for(let j=-9;j<=9;j++){
    const x=1200+j*12.7;
    batch(x,3.5,-270,.68,7,.68,0x445879);
    prop(x,3.5,-255.7,11.9,6,.32,0x28557a);
    for(let n=-2;n<=2;n++)prop(x+n*2.32,3.5,-256,.11,6,.18,0x96ceeb);
    prop(x,6.26,-262,9,.12,.55,j%3?ice:amber);
    if(j%3===0)sign(x,5,-270.4,PI,6.5,1.5,'GATE  '+(4+j/3),'#091934','#ffe18b');
  }
  sign(1200,14,-256.6,PI,84,6.8,'PORT LUMA   /   EAST BAY','#0a1630','#9aefff');
  for(let j=0;j<4;j++){
    const x=1000+130*j;
    for(const s of [-1,1]){
      prop(x+16*s,4.3,-350,4,.48,6,s<0?0xfa3751:0x5fffb0);
      prop(x+4*s,3,-355,3,3,6,0x546284);
      prop(x+4*s,3,-358.2,2.3,2.3,.18,0x151a2b);
      prop(x+s*20,.04,-351,.16,.04,36,amber);
    }
    for(let k=0;k<8;k++)prop(x,5,-360+2.4*k,5.06,.52,1.3,0x1f4a67);
  }
  const positions=ext.valleyTowers=[],rotors=[];
  const rng=seedRand(298);
  for(const [x,z] of [[953,415],[1008,455],[1088,435],[1172,410],[1280,461],[1333,398]]){
    if(surface({x,z}).edge<35||obstruction(x,z,0,4))continue;
    const height=44+rng()*16;
    positions.push({x,z});
    batch(x,height/2,z,2.4,height,2.4,0xc2cdda);
    prop(x,height,z,4.2,3.5,7,0xf1f6ff);
    prop(x,height+2,z,.62,.53,.62,0xff2645);
    rotors.push({x,z:z-4,height,phase:rng()*TAU});
  }
  const blades=new T.InstancedMesh(cubeGeo,lit,rotors.length*3);
  blades.frustumCulled=false;blades.count=0;blades.layers.set(1);
  blades.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(blades);
  const before=ext.city;
  ext.city=dt=>{
    before?.(dt);
    blades.count=0;
    for(const r of rotors){
      if(dist(cam.position,r)>[270,440,610][profile.quality])continue;
      for(let i=0;i<3;i++){
        const a=r.phase+i*TAU/3+(calm?0:worldTime*.83);
        dummy.position.set(r.x-sin(a)*10,r.height+cos(a)*10,r.z);
        dummy.rotation.set(0,0,a,'XYZ');dummy.scale.set(1.42,20,.51);
        dummy.updateMatrix();blades.setMatrixAt(blades.count++,dummy.matrix);
      }
    }
    blades.visible=blades.count>0;
    if(blades.visible)blades.instanceMatrix.needsUpdate=true;
  };
  const summit=streets.filter(e=>e.id===4&&e.a.x>1500).at(-1).b;
  // Return to the downhill lane without reversing at the end of the climb.
  const roundabout=Array.from({length:41},(_,i)=>{
    const angle=i*TAU/40;
    return point(summit.x-25*sin(angle),summit.z-25+25*cos(angle),summit.y);
  });
  roundabout[0]=roundabout[40]=summit;
  roadStrip(roundabout,9,4);
  paveNew();
  const cx=summit.x,cz=summit.z-25;
  for(let j=0;j<40;j++){
    const a=j*TAU/40,x=cx-25*sin(a),z=cz+25*cos(a);
    if(j%4===0)prop(x,26,z,3.1,52,3.1,0x4c4d63);
    prop(x,52.8,z,4.8,2,24,0x414459,-a);
    if(j%4===0)prop(cx-37*sin(a),53.5,cz+37*cos(a),.36,.64,.36,ice);
  }
  for(let i=0;i<4;i++)prop(cx,53+i*2,cz,22-i*3,2,22-i*3,0x27364b);
  for(const side of [-1,1]){
    prop(cx+side*5,62,cz,1,8,1,0xb3ccd8);
    prop(cx+side*5,65.9,cz,1.1,.3,1.1,amber);
  }
  sign(cx,61,cz+6,0,18,3,'HIKARI   /   54 M','#101632','#c7faff');
  sign(cx+6,61,cz,PI/2,18,3,'HIKARI   /   54 M','#101632','#c7faff');
  ext.westPlaces.push(
    {...point(1200,-300),name:'East Bay terminal',info:'Gates and aircraft apron',c:'#8adffd'},
    {...point(1100,315+340*35/740),name:'Windmill Valley',info:'Ridge turbine drive',c:'#91e9ba'},
    {...summit,name:'Hikari Summit',info:'Mountain lookout',c:'#ffc779'}
  );
  flushWorld();
})();
