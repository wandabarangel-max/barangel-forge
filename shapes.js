import * as THREE from 'three';

export const TYPES = ['box','sphere','cylinder','cone','torus','plane','gear','shaft','pipe','terrain','water','tree','house','figure'];

const num = (v, d, lo, hi) => Number.isFinite(+v) ? Math.min(hi, Math.max(lo, +v)) : d;
const mesh = (g, color, extra={}) => {
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({color, roughness:.45, metalness:.25, ...extra}));
  m.castShadow = m.receiveShadow = true; return m;
};
const at = (m, x, y, z) => { m.position.set(x, y, z); return m; };

// Spur gear with simplified tooth shape. Pitch radius = module * teeth / 2.
function gear(p, color) {
  const z = Math.round(num(p.teeth, 20, 6, 200)), m = num(p.module, .2, .02, 2), h = num(p.thickness, .5, .05, 10);
  const r = m*z/2, ro = r + m, rr = r - 1.25*m, step = Math.PI*2/z, s = new THREE.Shape();
  for (let i = 0; i < z; i++) {
    const a = i*step;
    [[rr,-.36],[r,-.25],[ro,-.14],[ro,.14],[r,.25],[rr,.36]].forEach(([rad,f], j) => {
      const x = rad*Math.cos(a+f*step), y = rad*Math.sin(a+f*step);
      (i || j) ? s.lineTo(x,y) : s.moveTo(x,y);
    });
  }
  const bore = new THREE.Path(); bore.absarc(0, 0, Math.min(num(p.bore, rr*.25, 0, 1000), rr*.8), 0, Math.PI*2, true); s.holes.push(bore);
  const g = new THREE.ExtrudeGeometry(s, {depth:h, bevelEnabled:false});
  g.translate(0,0,-h/2); g.rotateX(-Math.PI/2);
  return mesh(g, color, {metalness:.8, roughness:.35});
}

export function build(type, p = {}, color) {
  const group = new THREE.Group(), part = new THREE.Group(); group.add(part);
  const c = d => color || d;
  const r = num(p.radius, 1, .01, 100), h = num(p.height, 2, .01, 100);
  if (type === 'box') part.add(mesh(new THREE.BoxGeometry(num(p.width,2,.01,100), h, num(p.depth,2,.01,100)), c('#d4af37')));
  else if (type === 'sphere') part.add(mesh(new THREE.SphereGeometry(r, 40, 24), c('#8e6cd1')));
  else if (type === 'cylinder') part.add(mesh(new THREE.CylinderGeometry(r, r, h, 40), c('#c0c0c8')));
  else if (type === 'cone') part.add(mesh(new THREE.ConeGeometry(r, h, 40), c('#d4613a')));
  else if (type === 'torus') part.add(mesh(new THREE.TorusGeometry(r, num(p.tube,.3,.01,50), 20, 60), c('#d4af37')));
  else if (type === 'plane') { const m = mesh(new THREE.PlaneGeometry(num(p.width,10,.1,200), num(p.depth,10,.1,200)), c('#4a4060'), {side:THREE.DoubleSide}); m.rotation.x = -Math.PI/2; part.add(m); }
  else if (type === 'gear') part.add(gear(p, c('#d4af37')));
  else if (type === 'shaft') part.add(mesh(new THREE.CylinderGeometry(num(p.radius,.25,.01,20), num(p.radius,.25,.01,20), num(p.height,4,.1,100), 32), c('#b8bcc4'), {metalness:.9, roughness:.25}));
  else if (type === 'pipe') {
    const s = new THREE.Shape(); s.absarc(0,0,r,0,Math.PI*2);
    const hole = new THREE.Path(); hole.absarc(0,0,r*.8,0,Math.PI*2,true); s.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(s, {depth:h, bevelEnabled:false, curveSegments:40}); g.center(); g.rotateX(-Math.PI/2);
    part.add(mesh(g, c('#7f8c9a'), {metalness:.8}));
  } else if (type === 'terrain') {
    const size = num(p.size,30,5,200), hill = num(p.height,2,0,20), g = new THREE.PlaneGeometry(size,size,80,80), v = g.attributes.position;
    for (let i = 0; i < v.count; i++) {
      const x = v.getX(i)/size*12, y = v.getY(i)/size*12, edge = Math.min(1, Math.hypot(x,y)/5);
      v.setZ(i, (Math.sin(x*1.3)*Math.cos(y*1.1) + .5*Math.sin(x*2.7+y*2.1)) * hill * edge - .02);
    }
    g.computeVertexNormals(); g.rotateX(-Math.PI/2); part.add(mesh(g, c('#3f7d3a'), {metalness:0, roughness:.95}));
  } else if (type === 'water') { const s = num(p.size,10,1,200), m = mesh(new THREE.PlaneGeometry(s,s), c('#2f7fc4'), {transparent:true, opacity:.7, roughness:.05, metalness:.6}); m.rotation.x = -Math.PI/2; m.position.y = .05; part.add(m); }
  else if (type === 'tree') part.add(at(mesh(new THREE.CylinderGeometry(.15,.22,1.4),'#6b4a2b'),0,-.3,0), at(mesh(new THREE.ConeGeometry(.9,2,12),c('#2f8f46')),0,1.3,0));
  else if (type === 'house') { const roof = at(mesh(new THREE.ConeGeometry(1.8,1.2,4),'#8a3b2e'),0,1.6,0); roof.rotation.y = Math.PI/4; part.add(mesh(new THREE.BoxGeometry(2.4,2,2.4),c('#e3d3b0')), roof, at(mesh(new THREE.BoxGeometry(.6,1.1,.05),'#4a2e1c'),0,-.45,1.22)); }
  else if (type === 'figure') {
    const skin = c('#8d5a3b');
    part.add(at(mesh(new THREE.SphereGeometry(.32,24,16),skin),0,1.35,0), at(mesh(new THREE.CapsuleGeometry(.35,.7,8,16),'#5b2a86'),0,.45,0));
    for (const x of [-.55,.55]) part.add(at(mesh(new THREE.CapsuleGeometry(.11,.75,4,8),skin),x,.45,0));
    for (const x of [-.2,.2]) part.add(at(mesh(new THREE.CapsuleGeometry(.14,.8,4,8),'#222233'),x,-.55,0));
  }
  return group;
}
