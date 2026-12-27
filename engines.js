// Three teaching simulators. Ideal textbook models, not a design tool for real hardware.
const el = (tag, props={}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };

export function otto({bore, stroke, cyl, cr, rpm}) {
  const disp = Math.PI/4 * bore**2 * stroke * cyl / 1000;          // cm³
  const eff = 1 - cr ** (1 - 1.4);                                  // air-standard Otto
  const piston = 2 * stroke/1000 * rpm/60;                          // mean piston speed m/s
  const bmep = 10e5 * eff / 0.6;                                    // rough naturally aspirated estimate, Pa
  const power = bmep * disp*1e-6 * rpm/120 / 1000;                  // kW, four-stroke
  return {disp, eff, piston, power, torque: power*1000/(rpm*2*Math.PI/60)};
}
export function beam({load, length, width, height}) {              // simply supported, centre load, steel
  const F = load*1000, L = length, b = width/1000, h = height/1000, I = b*h**3/12;
  return {stress: F*L/4 * (h/2) / I / 1e6, defl: F*L**3 / (48*200e9*I) * 1000, mass: b*h*L*7850};
}

function panel(host, title, intro, sliders, draw) {
  const canvas = el('canvas', {className:'sim', width:700, height:380});
  const out = el('pre'), v = {};
  const box = el('div', {className:'panel'}, el('h3', {textContent:title}), el('p', {className:'hint', textContent:intro}), canvas);
  for (const [key, label, min, max, step, val] of sliders) {
    const text = el('span'), input = el('input', {type:'range', min, max, step});
    input.value = val; v[key] = val;
    const show = () => { v[key] = +input.value; text.textContent = `${label}: ${input.value}`; };
    input.oninput = show; show();
    box.append(el('label', {className:'sl'}, text, input));
  }
  box.append(out); host.append(box);
  return t => draw(canvas.getContext('2d'), v, t, out);
}
const clearCanvas = g => { g.clearRect(0,0,700,380); g.lineWidth = 3; g.font = '20px system-ui'; };

export function setupEngines() {
  const host = document.getElementById('engines');
  let angle = 0, last = 0;
  const engine = panel(host, 'Engine design challenge', 'Goal: at least 100 kW from no more than 2000 cc, piston speed up to 20 m/s, compression ratio up to 11.',
    [['bore','Bore mm',50,110,1,80],['stroke','Stroke mm',50,120,1,80],['cyl','Cylinders',1,8,1,4],['cr','Compression ratio',6,14,.5,9],['rpm','Speed rpm',800,9000,100,3000]],
    (g, v, dt, out) => {
      clearCanvas(g);
      angle = (angle + dt * v.rpm/60 * 360 / 40) % 720;            // slowed 40 times so the strokes can be seen
      const a = angle*Math.PI/180, scale = 1.1, r = v.stroke/2*scale, rod = v.stroke*1.7*scale, cx = 350, cy = 290;
      const pinX = cx + r*Math.sin(a), pinY = cy - r*Math.cos(a);
      const py = cy - (r*Math.cos(a) + Math.sqrt(rod**2 - (r*Math.sin(a))**2)), w = v.bore*scale*1.4;
      const phase = Math.floor(angle/180), names = ['Intake','Compression','Power','Exhaust'];
      const top = cy - r - rod - 14 - (v.stroke*scale)/(v.cr-1);
      g.fillStyle = ['#2f7fc4','#8e6cd1','#d4613a','#666'][phase]; g.globalAlpha = .45; g.fillRect(cx-w/2, top, w, py-14-top); g.globalAlpha = 1;
      g.strokeStyle = '#a99fc0'; g.strokeRect(cx-w/2, top, w, cy-r-rod+2*r+18-top);
      g.fillStyle = '#c0c0c8'; g.fillRect(cx-w/2+3, py-14, w-6, 30);
      g.strokeStyle = '#d4af37'; g.lineWidth = 9; g.beginPath(); g.moveTo(cx,py); g.lineTo(pinX,pinY); g.lineTo(cx,cy); g.stroke();
      g.lineWidth = 3; g.beginPath(); g.arc(cx,cy,r,0,7); g.stroke();
      g.fillStyle = '#f3eede'; g.fillText(names[phase] + ' stroke', 20, 30);
      const s = otto(v), ok = [s.power >= 100, s.disp <= 2000, s.piston <= 20, v.cr <= 11];
      out.textContent = `Displacement ${s.disp.toFixed(0)} cc ${ok[1]?'✓':'✗'}\nIdeal Otto efficiency ${(s.eff*100).toFixed(1)} %\nEstimated power ${s.power.toFixed(1)} kW ${ok[0]?'✓':'✗'}\nTorque ${s.torque.toFixed(0)} N·m\nMean piston speed ${s.piston.toFixed(1)} m/s ${ok[2]?'✓':'✗'}\nCompression ${v.cr} ${ok[3]?'✓':'✗ knock risk'}` + (ok.every(Boolean) ? '\n\n★ Challenge complete!' : '');
    });
  let spin = 0;
  const gears = panel(host, 'Gear train challenge', 'Two-stage reducer. Goal: turn 1500 rpm into 100 rpm, within 2 rpm, using the fewest teeth.',
    [['a','Gear A (input)',12,80,1,20],['b','Gear B',12,80,1,40],['c','Gear C (same shaft as B)',12,80,1,20],['d','Gear D (output)',12,80,1,40]],
    (g, v, dt, out) => {
      clearCanvas(g); spin += dt;
      const k = 1.7, wheel = (x,y,z,a,col) => { g.strokeStyle = col; g.beginPath(); for (let i=0;i<=z*2;i++){ const R = z*k + ((i%2)?4:-4), t = a + i*Math.PI/z; g.lineTo(x+R*Math.cos(t), y+R*Math.sin(t)); } g.stroke(); g.beginPath(); g.moveTo(x,y); g.lineTo(x+z*k*Math.cos(a), y+z*k*Math.sin(a)); g.stroke(); };
      const wa = spin*2, wb = -wa*v.a/v.b, wd = -wb*v.c/v.d, x1 = 20+v.a*k, x2 = x1+(v.a+v.b)*k, x3 = x2+(v.c+v.d)*k;
      wheel(x1,190,v.a,wa,'#d4af37'); wheel(x2,190,v.b,wb,'#8e6cd1'); wheel(x2,190,v.c,wb,'#2f7fc4'); wheel(x3,190,v.d,wd,'#3f9d5a');
      const rpm = 1500 * v.a/v.b * v.c/v.d, teeth = v.a+v.b+v.c+v.d;
      out.textContent = `Output ${rpm.toFixed(1)} rpm\nTotal ratio ${(1500/rpm).toFixed(2)} : 1\nTotal teeth ${teeth}` + (Math.abs(rpm-100) <= 2 ? '\n\n★ On target! Can you use fewer teeth?' : '');
    });
  const beams = panel(host, 'Beam design challenge', 'Steel beam, load at the middle. Goal: stress under 165 MPa and sag under span/360, with the least mass.',
    [['load','Load kN',1,100,1,20],['length','Span m',1,8,.5,3],['width','Width mm',20,200,5,60],['height','Height mm',40,400,5,120]],
    (g, v, dt, out) => {
      clearCanvas(g);
      const s = beam(v), limit = v.length*1000/360, ok = s.stress < 165 && s.defl < limit, sag = Math.min(120, s.defl/limit*40);
      g.strokeStyle = ok ? '#3f9d5a' : '#d4613a'; g.lineWidth = Math.max(6, v.height/6); g.beginPath(); g.moveTo(80,170); g.quadraticCurveTo(350,170+sag*2,620,170); g.stroke();
      g.fillStyle = '#d4af37'; g.fillRect(335,80+sag-20,30,60); g.fillText(`${v.load} kN`, 375, 100+sag);
      for (const x of [80,620]) { g.beginPath(); g.moveTo(x,190); g.lineTo(x-25,240); g.lineTo(x+25,240); g.fill(); }
      out.textContent = `Bending stress ${s.stress.toFixed(0)} MPa\nDeflection ${s.defl.toFixed(1)} mm (limit ${limit.toFixed(1)})\nBeam mass ${s.mass.toFixed(0)} kg` + (ok ? '\n\n★ Safe. Now reduce the mass.' : '\n\nNot safe yet');
    });
  const sims = [engine, gears, beams];
  const frame = now => {
    const dt = Math.min(.05, (now - last)/1000 || 0); last = now;
    if (host.classList.contains('on')) sims.forEach(s => s(dt));
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
