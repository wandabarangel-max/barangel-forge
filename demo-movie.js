// Cinematic 30-minute, ten-chapter Forge showcase. All geometry and motion are generated in Three.js.
export function createDemoMovie({ THREE, scene, camera, orbit, renderer, grid, helper }) {
  const group = new THREE.Group();
  group.name = 'BARANGEL_FORGE_30_MINUTE_ENGINEERING_FILM';
  const mat = (color, metalness=0, roughness=.45, extra={}) => new THREE.MeshStandardMaterial({color, metalness, roughness, ...extra});
  const gold = mat('#d9ad55', .78, .23), brass = mat('#a87935', .82, .28);
  const dark = mat('#172b3c', .55, .3), glass = mat('#69c6d3', .48, .18, {transparent:true, opacity:.72});
  const stone = mat('#9b8b76', .12, .72), green = mat('#315b48', .05, .88);
  const roadMat = mat('#17232d', .08, .82), white = mat('#e6e0d0', .22, .32);
  const emissive = new THREE.MeshStandardMaterial({color:'#f3c96d', emissive:'#e9a83e', emissiveIntensity:2.2, metalness:.35, roughness:.25});
  const sphere = new THREE.SphereGeometry(1, 24, 16);
  const box = new THREE.BoxGeometry(1,1,1);
  const cylinder = (r1,r2,h,n=24) => new THREE.CylinderGeometry(r1,r2,h,n);
  const addMesh = (geo, material, parent=group, pos=[0,0,0], scale=[1,1,1]) => {
    const m = new THREE.Mesh(geo, material); m.position.set(...pos); m.scale.set(...scale);
    m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
  };
  const makeLabel = (headline, subline) => {
    const canvas = document.createElement('canvas'); canvas.width=1024; canvas.height=256;
    const c=canvas.getContext('2d');
    const grad=c.createLinearGradient(0,0,1024,0); grad.addColorStop(0,'rgba(7,15,24,.0)'); grad.addColorStop(.18,'rgba(7,15,24,.84)'); grad.addColorStop(1,'rgba(7,15,24,.0)');
    c.fillStyle=grad; c.fillRect(0,0,1024,256);
    c.fillStyle='#e8bd62'; c.font='700 26px Arial'; c.fillText('BARANGEL FORGE  /  ENGINEERING WORLDS',110,62);
    c.fillStyle='#fff8e8'; c.font='700 52px Arial'; c.fillText(headline,110,132);
    c.fillStyle='#b9d0d9'; c.font='400 25px Arial'; c.fillText(subline,110,184);
    const tex=new THREE.CanvasTexture(canvas); tex.colorSpace=THREE.SRGBColorSpace;
    const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:tex, transparent:true, depthTest:false}));
    sprite.scale.set(13.8,3.45,1); sprite.position.set(0,-3.15,-12); sprite.renderOrder=20; camera.add(sprite);
    return sprite;
  };
  const ground=addMesh(new THREE.PlaneGeometry(220,220),mat('#293c3b',0,.95),group,[0,-.08,0]);
  ground.rotation.x=-Math.PI/2;
  const road=addMesh(new THREE.PlaneGeometry(120,8),roadMat,group,[0,.015,0]); road.rotation.x=-Math.PI/2;
  for(let z=-52;z<=52;z+=8) {
    addMesh(box,mat('#d7bd82',.1,.7),group,[0,.03,z],[.22,.025,3.2]);
  }
  // Layered skyline. Windows are instanced to keep the scene responsive on phones.
  const windowGeo=new THREE.BoxGeometry(.22,.38,.05);
  const windowMat=mat('#d9c49b',.12,.3,{emissive:'#8c693e',emissiveIntensity:.65});
  const windows=new THREE.InstancedMesh(windowGeo,windowMat,1000);
  const windowDummy=new THREE.Object3D(); let windowIndex=0;
  for(let i=0;i<27;i++){
    const x=-36+(i%9)*9, z=-34+Math.floor(i/9)*12;
    const h=5+((i*17)%13), w=3.5+((i*7)%3);
    addMesh(box,i%4===0?glass:dark,group,[x,h/2,z],[w,h,3.5]);
    if(i%4===0) addMesh(box,gold,group,[x,h+.12,z],[w*.72,.18,3.7]);
    for(let y=1.3;y<h-1;y+=1.7) for(let xx=-w/2+.55;xx<w/2-.25;xx+=.85){
      windowDummy.position.set(x+xx,y,z+1.79);
      windowDummy.updateMatrix(); windows.setMatrixAt(windowIndex,windowDummy.matrix);
      windows.setColorAt(windowIndex,new THREE.Color((Math.floor(y+xx*3+i)%3===0)?'#f2c879':'#74b8c7'));
      windowIndex++;
    }
  }
  windows.count=windowIndex; windows.instanceMatrix.needsUpdate=true; windows.castShadow=false; group.add(windows);
  // Signature central African-inspired research tower.
  const tower=new THREE.Group(); tower.position.set(0,0,-17); group.add(tower);
  addMesh(cylinder(2.2,1.15,19,12),stone,tower,[0,9.5,0]);
  addMesh(cylinder(1.18,.42,5,12),gold,tower,[0,21.2,0]);
  addMesh(sphere,emissive,tower,[0,24.2,0],[.58,.58,.58]);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    const rib=addMesh(box,gold,tower,[Math.cos(a)*1.75,9.5,Math.sin(a)*1.75],[.16,18,.16]);
  }
  // Solar field and tracking arrays.
  const panels=[];
  for(let row=0;row<3;row++) for(let col=0;col<5;col++){
    const p=new THREE.Group(); p.position.set(-24+col*3.5,.8,-4+row*4.2); group.add(p);
    addMesh(box,dark,p,[0,0,0],[2.9,.13,1.8]);
    for(let k=0;k<5;k++) addMesh(box,glass,p,[-1.16+k*.58,.09,0],[.52,.035,1.62]);
    addMesh(cylinder(.08,.08,1.25,12),brass,p,[0,-.55,0]);
    panels.push(p);
  }
  // Wind turbines with three blades each.
  const turbines=[];
  for(const x of [-33,31]) for(const z of [-17,4]){
    const t=new THREE.Group(); t.position.set(x,0,z); group.add(t);
    addMesh(cylinder(.2,.34,12,16),white,t,[0,6,0]);
    const hub=new THREE.Group(); hub.position.set(0,12,0); t.add(hub);
    addMesh(sphere,gold,hub,[0,0,0],[.42,.42,.42]);
    for(let j=0;j<3;j++){
      const a=j*Math.PI*2/3;
      const blade=addMesh(box,white,hub,[Math.sin(a)*2.2,Math.cos(a)*2.2,0],[.26,4.4,.13]);
      blade.rotation.z=-a;
    }
    turbines.push(hub);
  }
  // Water channel, treatment tanks and luminous flow.
  addMesh(box,mat('#153c50',.25,.2,{transparent:true,opacity:.88}),group,[20,.22,17],[23,.35,5]);
  for(let i=0;i<4;i++){
    const tank=new THREE.Group(); tank.position.set(15+i*4,0,25); group.add(tank);
    addMesh(cylinder(1.65,1.65,2.1,32),dark,tank,[0,1,0]);
    addMesh(cylinder(1.5,1.5,.12,32),glass,tank,[0,2.12,0]);
    addMesh(cylinder(.13,.13,2.5,12),gold,tank,[0,3.2,0]);
  }
  // Hero electric utility vehicle with detailed chassis, wheels, glass and lights.
  const car=new THREE.Group(); car.position.set(-48,.15,0); group.add(car);
  addMesh(box,mat('#b78a42',.72,.22),car,[0,1.05,0],[5.8,1.05,2.5]);
  addMesh(box,dark,car,[.15,2,0],[3.2,1.05,2.12]);
  addMesh(box,glass,car,[.15,2.08,0],[2.85,.78,2.02]);
  // Exterior details: grille, bumpers, mirrors, lights, handles and wheel arches.
  addMesh(box,dark,car,[2.98,1.12,0],[.13,.42,1.08]);
  for(let i=0;i<7;i++) addMesh(box,brass,car,[3.055,1.12,-.42+i*.14],[.025,.035,.025]);
  addMesh(box,white,car,[3.02,.66,0],[.24,.18,2.25]);
  addMesh(box,dark,car,[-2.98,.68,0],[.22,.2,2.2]);
  for(const z of [-.82,.82]){
    addMesh(box,emissive,car,[3.02,1.36,z],[.14,.28,.34]);
    addMesh(box,mat('#a83f35',.15,.35,{emissive:'#6e1714',emissiveIntensity:.5}),car,[-2.99,1.3,z],[.12,.24,.28]);
    addMesh(cylinder(.055,.055,.46,12),brass,car,[.78,2.15,z*1.12]);
    addMesh(box,dark,car,[.8,2.23,z*1.23],[.34,.16,.13]);
    addMesh(box,gold,car,[.2,1.05,z*1.03],[.08,.07,.06]);
  }
  const wheels=[];
  for(const x of [-1.8,1.8]) for(const z of [-1.18,1.18]){
    const w=addMesh(cylinder(.63,.63,.34,32),mat('#111820',.15,.68),car,[x,.62,z]);
    w.rotation.x=Math.PI/2; wheels.push(w);
    const rim=addMesh(cylinder(.34,.34,.37,32),brass,car,[x,.62,z]);rim.rotation.x=Math.PI/2;
    const hub=addMesh(cylinder(.16,.16,.39,24),gold,car,[x,.62,z]);hub.rotation.x=Math.PI/2;
    const arch=addMesh(new THREE.TorusGeometry(.68,.09,8,36),dark,car,[x,.62,z]);arch.rotation.y=Math.PI/2;
    for(let bolt=0;bolt<8;bolt++){const a=bolt*Math.PI/4;addMesh(sphere,white,car,[x+Math.sin(a)*.25,.62+Math.cos(a)*.25,z+.205],[.045,.045,.035]);}
  }
  // Headlight beams give the vehicle a readable silhouette in dusk scenes.
  for(const z of [-.82,.82]){const lamp=new THREE.PointLight(0xf5dba2,2.5,18);lamp.position.set(3.15,1.35,z);car.add(lamp);}
  // Hero engineering engine reveal on a plinth.
  const engine=new THREE.Group(); engine.position.set(22,0,-8); group.add(engine);
  addMesh(box,dark,engine,[0,1.1,0],[5.2,2.1,3.1]);
  // Cylinder head, valve cover, injector details and a visible exhaust manifold.
  addMesh(box,mat('#9a9fa5',.82,.27),engine,[0,2.38,0],[4.65,.5,2.25]);
  addMesh(box,dark,engine,[0,2.72,0],[4.25,.2,1.35]);
  for(let i=0;i<4;i++){
    const x=-1.65+i*1.1;
    addMesh(cylinder(.58,.58,1.2,32),brass,engine,[x,2.45,0]).rotation.x=Math.PI/2;
    addMesh(cylinder(.38,.38,.18,32),gold,engine,[x,2.45,.72]).rotation.x=Math.PI/2;
    addMesh(cylinder(.12,.12,.28,16),white,engine,[x,2.83,-.22]).rotation.x=Math.PI/2;
    const port=addMesh(new THREE.TorusGeometry(.22,.07,8,20),brass,engine,[x,2.15,1.48]);port.rotation.x=Math.PI/2;
  }
  // Intake runners and a front radiator with cooling fins.
  for(let i=0;i<4;i++){
    const x=-1.5+i;
    const pipe=addMesh(new THREE.TorusGeometry(.3,.075,8,24),mat('#a9afb6',.86,.22),engine,[x,3.15,-.85]);pipe.rotation.x=Math.PI/2;
  }
  addMesh(box,dark,engine,[0,1.7,2.0],[4.4,1.3,.18]);
  for(let i=0;i<18;i++) addMesh(box,brass,engine,[-2.05+i*.24,1.7,2.12],[.045,1.12,.04]);
  const flywheel=addMesh(cylinder(1.05,1.05,.3,48),dark,engine,[-2.9,1.25,.1]);flywheel.rotation.x=Math.PI/2;
  const crank=new THREE.Group(); crank.position.set(0,1.25,1.65); engine.add(crank);
  addMesh(cylinder(.22,.22,3.8,24),gold,crank,[0,0,0]).rotation.x=Math.PI/2;
  for(let i=0;i<4;i++) addMesh(sphere,emissive,crank,[-1.35+i*.9,0,0],[.34,.34,.34]);
  // Landscape: acacia silhouettes and low hills.
  for(let i=0;i<18;i++){
    const x=-48+(i*13)%96, z=32+(i%4)*4;
    addMesh(cylinder(.18,.3,2.8,8),brass,group,[x,1.4,z]);
    const crown=addMesh(sphere,green,group,[x,3.3,z],[1.7,.72,1.35]);
    crown.scale.y=.55;
  }
  const sunBall=addMesh(sphere,emissive,group,[-43,27,-65],[5,5,5]);
  const keyLight=new THREE.DirectionalLight(0xffdba0,3.1); keyLight.position.set(-35,38,-25); keyLight.castShadow=true; group.add(keyLight);
  const fill=new THREE.HemisphereLight(0x8bbbd8,0x493c2e,1.5); group.add(fill);
  const rim=new THREE.PointLight(0x3da9c1,110,90); rim.position.set(10,12,20); group.add(rim);
  const chapters=[
    ['01 / A NEW ENGINEERING FRONTIER','African ingenuity. A living future city.'],
    ['02 / THE RESEARCH TOWER','Architecture, materials and structural systems.'],
    ['03 / THE INDUSTRIAL CITY','Factories, infrastructure and connected machines.'],
    ['04 / SOLAR ENGINEERING','Energy capture, tracking and power conversion.'],
    ['05 / WIND POWER','Rotors, blades, torque and renewable generation.'],
    ['06 / WATER FOR LIFE','Treatment, storage, pumping and distribution.'],
    ['07 / MOBILITY REIMAGINED','Electric transport and mechanical systems.'],
    ['08 / THE ENGINE ROOM','Precision parts, shafts, pistons and motion.'],
    ['09 / CODE TO CREATION','Simulation, automation and digital engineering.'],
    ['10 / BUILDING TOMORROW','One African engineering vision, brought to life.']
  ];
  const chapterLabels=chapters.map(([title,sub])=>makeLabel(title,sub));
  let running=false, time=0, lastCamera=null;
  const path=[
    {t:0,p:[-42,18,42],look:[0,7,-10]},
    {t:180,p:[0,18,16],look:[0,10,-17]},
    {t:360,p:[34,14,32],look:[20,6,17]},
    {t:540,p:[-29,13,-3],look:[-24,3,-4]},
    {t:720,p:[-37,16,-18],look:[-33,9,-17]},
    {t:900,p:[20,14,43],look:[20,3,17]},
    {t:1080,p:[-43,9,13],look:[-5,2,0]},
    {t:1260,p:[31,10,7],look:[22,2,-8]},
    {t:1440,p:[12,22,32],look:[0,8,-17]},
    {t:1620,p:[-18,22,45],look:[0,9,-12]},
    {t:1800,p:[-12,17,38],look:[0,9,-12]}
  ];
  const smooth=x=>x*x*(3-2*x);
  function cameraAt(t){
    let a=path[0],b=path[path.length-1];
    for(let i=0;i<path.length-1;i++) if(t>=path[i].t&&t<=path[i+1].t){a=path[i];b=path[i+1];break;}
    const f=smooth(Math.max(0,Math.min(1,(t-a.t)/(b.t-a.t))));
    const mix=(u,v)=>u.map((n,i)=>n+(v[i]-n)*f);
    camera.position.set(...mix(a.p,b.p)); camera.lookAt(...mix(a.look,b.look));
    orbit.target.set(...mix(a.look,b.look)); orbit.update();
  }
  function begin(){
    if(running) return;
    lastCamera={position:camera.position.clone(),target:orbit.target.clone(),background:scene.background, fog:scene.fog,
      grid:grid?.visible,helper:helper?.visible,children:scene.children.map(o=>[o,o.visible])};
    lastCamera.parent=camera.parent;
    scene.children.forEach(o=>{if(o!==group)o.visible=false;});
    if(grid)grid.visible=false;if(helper)helper.visible=false;
    scene.add(group); chapterLabels.forEach(label=>scene.add(label));
    chapterLabels.forEach((label,i)=>{label.visible=i===0;label.material.opacity=1;});
    scene.background=new THREE.Color('#b87550');
    scene.fog=new THREE.FogExp2('#bd8061',.0045);
    camera.near=.1;camera.far=500;camera.updateProjectionMatrix();
    time=0;running=true;cameraAt(0);
  }
  function update(dt){
    if(!running)return;
    time=Math.min(1800,time+Math.max(0,dt));
    const t=time;
    turbines.forEach((h,i)=>{h.rotation.z=Math.sin(t*.22+i)*.06;h.rotation.y=t*(i%2?-.55:.65);});
    panels.forEach((p,i)=>{p.rotation.z=.08*Math.sin(t*.2+i*.18);});
    const route=(t%360)/360;
    car.position.x=-48+route*88;
    car.position.z=Math.sin(t*.035)*.55;
    sunBall.position.set(-43+86*(t/1800),27+5*Math.sin(t/1800*Math.PI),-65+45*(t/1800));
    keyLight.position.set(-35+70*(t/1800),38,-25+35*(t/1800));
    keyLight.intensity=2.6+.7*Math.sin(t/1800*Math.PI);
    const chapter=Math.min(9,Math.floor(t/180)),within=t-chapter*180;
    chapterLabels.forEach((label,i)=>{
      label.visible=i===chapter;
      label.material.opacity=i===chapter?Math.min(1,within/4,(180-within)/5):0;
    });
    wheels.forEach(w=>w.rotation.x+=dt*5.5);
    crank.rotation.x=t*3.2;
    engine.rotation.y=.25+Math.sin(t*.3)*.08;
    cameraAt(t);
    const forward=new THREE.Vector3(); camera.getWorldDirection(forward);
    for(const sprite of chapterLabels) { sprite.position.copy(camera.position).addScaledVector(forward,12).addScaledVector(camera.up,-3.15); sprite.quaternion.copy(camera.quaternion); }
    if(t>=1800) return true;
    return false;
  }
  function end(){
    running=false;
    chapterLabels.forEach(label=>scene.remove(label));
    scene.remove(group);
    if(lastCamera){
      lastCamera.children.forEach(([o,v])=>{if(o.parent===scene)o.visible=v;});
      if(grid)grid.visible=lastCamera.grid;if(helper)helper.visible=lastCamera.helper;
      scene.background=lastCamera.background;scene.fog=lastCamera.fog;
      camera.position.copy(lastCamera.position);orbit.target.copy(lastCamera.target);orbit.update();
    }
    lastCamera=null;
  }
  return {duration:1800,begin,update,end,seek(seconds){if(!running)begin();time=THREE.MathUtils.clamp(Number(seconds)||0,0,1800);update(0);},get time(){return time;},get running(){return running;}};
}
