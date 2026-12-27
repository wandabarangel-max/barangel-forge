import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {TransformControls} from 'three/addons/controls/TransformControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {FBXLoader} from 'three/addons/loaders/FBXLoader.js';
import {STLLoader} from 'three/addons/loaders/STLLoader.js';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {STLExporter} from 'three/addons/exporters/STLExporter.js';
import {build, TYPES} from './shapes.js';
import {setupAI} from './ai.js';
import LINKS from './links.js';
import {setupLab} from './lab.js';
import {setupEngines} from './engines.js';
import {createDemoMovie} from './demo-movie.js';
import {createFilmDirector, starterFilm} from './film-director.js';
import {setupEngineeringToolkit} from './engineering-toolkit.js';

const $ = id => document.getElementById(id);
const storageGet = key => { try { return localStorage.getItem(key); } catch { return null; } };
const storageSet = (key, value) => { try { localStorage.setItem(key, value); } catch {} };
const view = $('view');
let renderer = null;
try {
  renderer = new THREE.WebGLRenderer({antialias:true, preserveDrawingBuffer:true});
} catch (error) {
  view.innerHTML = '<div class="panel"><h2>3D rendering is unavailable</h2><p>This browser could not create a WebGL 2 graphics context. Update Chrome, enable hardware acceleration, close other graphics-heavy tabs, then reload Forge. Your saved project data has not been changed.</p><p class="hint">If this device cannot provide WebGL 2, use Forge on a supported computer for 3D modelling and rendering.</p></div>';
  console.error('barAngel Forge could not start its 3D renderer:', error);
}
if (renderer) {
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
view.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color('#1b1530');
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment()).texture;
const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 500);
camera.position.set(8, 6, 10);
const orbit = new OrbitControls(camera, renderer.domElement);
const sun = new THREE.DirectionalLight(0xffffff, 1.5);
sun.position.set(8, 14, 6); sun.castShadow = true;
Object.assign(sun.shadow.camera, {left:-20, right:20, top:20, bottom:-20});
scene.add(sun);
const grid = new THREE.GridHelper(30, 30, 0x6b56a0, 0x33264f);
scene.add(grid);
const gizmo = new TransformControls(camera, renderer.domElement);
const helper = gizmo.getHelper(); scene.add(helper);
gizmo.addEventListener('dragging-changed', e => { orbit.enabled = !e.value; if (e.value) snapshot(); else sync(selected); });

const items = new Map();   // id -> {spec, obj, mixer}
let selected = null, playing = false, t = 0, camRpm = 0, history = [], counter = 1;

const DEG = THREE.MathUtils.radToDeg, RAD = THREE.MathUtils.degToRad;
const vec = (v, d) => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite) ? v : d;
const clean = id => String(id ?? '').slice(0, 40);
const newId = type => { let id; do id = type + counter++; while (items.has(id)); return id; };

function place(it) {
  const s = it.spec, o = it.obj;
  o.position.set(...s.position);
  o.rotation.set(...s.rotation.map(RAD));
  o.scale.set(...s.scale);
}
function paint(obj, color) {
  obj.traverse(m => { if (m.isMesh && m.material.color) m.material.color.set(color); });
}
function applyPBR(obj, values) {
  const roughness=THREE.MathUtils.clamp(Number(values.roughness),0,1);
  const metalness=THREE.MathUtils.clamp(Number(values.metalness),0,1);
  obj.traverse(mesh=>{
    if(!mesh.isMesh||!mesh.material)return;
    const mats=Array.isArray(mesh.material)?mesh.material:[mesh.material];
    mats.forEach(material=>{
      if('roughness' in material)material.roughness=roughness;
      if('metalness' in material)material.metalness=metalness;
      material.needsUpdate=true;
    });
  });
}
function add(c) {
  if (!TYPES.includes(c.type) || items.size >= 300) return null;
  const id = clean(c.id) || newId(c.type);
  remove(id);
  const spec = {id, type:c.type, position:vec(c.position,[0,c.type==='terrain'||c.type==='water'?0:1,0]),
    rotation:vec(c.rotation,[0,0,0]), scale:vec(c.scale,[1,1,1]), color:c.color, params:c.params||{},
    spin:c.spin||null, material:c.material&&Number.isFinite(+c.material.roughness)&&Number.isFinite(+c.material.metalness)?{roughness:THREE.MathUtils.clamp(+c.material.roughness,0,1),metalness:THREE.MathUtils.clamp(+c.material.metalness,0,1)}:null, keys:Array.isArray(c.keys)?c.keys:[]};
  const obj = build(spec.type, spec.params, spec.color);
  if(spec.material)applyPBR(obj,spec.material);
  obj.userData.id = id;
  const it = {spec, obj}; items.set(id, it); place(it); scene.add(obj);
  return id;
}
function remove(id) {
  const it = items.get(id); if (!it) return;
  if (selected === id) select(null);
  scene.remove(it.obj); items.delete(id);
}
function select(id) {
  selected = items.has(id) ? id : null;
  gizmo.detach();
  if (selected) {
    const {spec, obj} = items.get(selected);
    if (!playing) gizmo.attach(obj);
    $('rpm').value = spec.spin?.rpm || 0;
    if (spec.color) $('color').value = spec.color;
  }
  $('selName').textContent = selected || 'Nothing selected';
  if(selected){
    const material=items.get(selected).spec.material||{roughness:.45,metalness:.25};
    $('roughness').value=material.roughness;$('metalness').value=material.metalness;
    $('roughnessValue').textContent=Number(material.roughness).toFixed(2);
    $('metalnessValue').textContent=Number(material.metalness).toFixed(2);
  }
}
function sync(id) {
  const it = items.get(id); if (!it) return;
  const o = it.obj;
  it.spec.position = o.position.toArray();
  it.spec.rotation = [o.rotation.x, o.rotation.y, o.rotation.z].map(DEG);
  it.spec.scale = o.scale.toArray();
}
const serialise = () => [...items.values()].filter(i => !i.spec.imported).map(i => structuredClone(i.spec));
function snapshot() { history.push(serialise()); if (history.length > 30) history.shift(); }
function load(specs) {
  [...items.values()].filter(i => !i.spec.imported).forEach(i => remove(i.spec.id));
  specs.forEach(add); autosave();
}
function autosave() { storageSet('forge-scene', JSON.stringify(serialise())); }

// Commands from the AI (data only, never executed as code)
export function runCommands(list) {
  snapshot(); stop();
  let done = 0;
  for (const c of list.slice(0, 500)) {
    if (!c || typeof c !== 'object') continue;
    const it = items.get(clean(c.id));
    if (c.op === 'add') { if (add(c)) done++; continue; }
    if (c.op === 'clear') { [...items.keys()].forEach(remove); done++; continue; }
    if (c.op === 'sky' && typeof c.color === 'string') { scene.background.set(c.color); done++; continue; }
    if (c.op === 'camera') {
      camera.position.set(...vec(c.position, camera.position.toArray()));
      orbit.target.set(...vec(c.target, orbit.target.toArray()));
      if (Number.isFinite(c.orbit)) camRpm = c.orbit;
      done++; continue;
    }
    if (!it) continue;
    const s = it.spec;
    if (c.op === 'delete') remove(s.id);
    else if (c.op === 'update') {
      for (const k of ['position','rotation','scale']) s[k] = vec(c[k], s[k]);
      if (c.color && !s.imported) { s.color = c.color; paint(it.obj, c.color); }
      if(c.material&&Number.isFinite(+c.material.roughness)&&Number.isFinite(+c.material.metalness)){s.material={roughness:THREE.MathUtils.clamp(+c.material.roughness,0,1),metalness:THREE.MathUtils.clamp(+c.material.metalness,0,1)};applyPBR(it.obj,s.material);}
      place(it);
    } else if (c.op === 'spin') s.spin = {axis:['x','y','z'].includes(c.axis)?c.axis:'y', rpm:+c.rpm||0};
    else if (c.op === 'keyframe') setKey(it, +c.time||0, vec(c.position,s.position), vec(c.rotation,s.rotation));
    else continue;
    done++;
  }
  autosave();
  return done;
}
function setKey(it, time, position, rotation) {
  const k = it.spec.keys.filter(k => k.time !== time);
  k.push({time, position:[...position], rotation:[...rotation]});
  it.spec.keys = k.sort((a,b) => a.time - b.time);
}
function pose(it, time) {
  const k = it.spec.keys; if (!k.length) return;
  let a = k[0], b = k[k.length-1];
  for (let i = 0; i < k.length-1; i++) if (time >= k[i].time && time <= k[i+1].time) { a = k[i]; b = k[i+1]; }
  if (time <= k[0].time) b = a; if (time >= k[k.length-1].time) a = b;
  const f = b.time > a.time ? (time - a.time) / (b.time - a.time) : 0;
  const mix = (p, q) => p.map((v,i) => v + (q[i]-v)*f);
  it.obj.position.set(...mix(a.position, b.position));
  it.obj.rotation.set(...mix(a.rotation, b.rotation).map(RAD));
}
const duration = () => Math.max(6, ...[...items.values()].flatMap(i => i.spec.keys.map(k => k.time)));
function play() { playing = true; t = 0; gizmo.detach(); $('play').textContent = 'Stop'; }
function stop() {
  if (!playing) return;
  playing = false; $('play').textContent = 'Play';
  items.forEach(place); select(selected);
}

const clock = new THREE.Clock();
const demoMovie = createDemoMovie({THREE, scene, camera, orbit, renderer, grid, helper});
const filmDirector = createFilmDirector({items,camera,orbit,onStatus: message => { $('directorStatus').textContent = message; }});
let demoRecorder = null;
let demoSavedPixelRatio = null;
let demoVideoUrl = null;
let demoAudio = null;
function startDemoScore() {
  if(!$('demoScoreToggle')?.checked) return null;
  const AudioContextClass=window.AudioContext||window.webkitAudioContext;
  if(!AudioContextClass) return null;
  try {
    const context=new AudioContextClass();
    const destination=context.createMediaStreamDestination();
    const master=context.createGain();master.gain.value=.055;
    const filter=context.createBiquadFilter();filter.type='lowpass';filter.frequency.value=760;filter.Q.value=.35;
    filter.connect(master);master.connect(context.destination);master.connect(destination);
    const voices=[55,82.41,110,164.81].map((frequency,index)=>{
      const oscillator=context.createOscillator(),gain=context.createGain();
      oscillator.type='sine';oscillator.frequency.value=frequency;gain.gain.value=index===0?.16:.095;
      oscillator.connect(gain);gain.connect(filter);oscillator.start();
      return {oscillator,gain};
    });
    const chords=[[55,82.41,110,164.81],[49,73.42,98,146.83],[41.2,61.74,82.41,123.47],[55,82.41,110,164.81]];
    let chord=0;
    const timer=setInterval(()=>{
      chord=(chord+1)%chords.length;
      voices.forEach((voice,i)=>voice.oscillator.frequency.setTargetAtTime(chords[chord][i],context.currentTime,3));
    },30000);
    context.resume().catch(()=>{});
    return {stream:destination.stream,stop(){clearInterval(timer);voices.forEach(v=>{try{v.oscillator.stop();}catch{}});destination.stream.getTracks().forEach(t=>t.stop());context.close().catch(()=>{});}};
  } catch { return null; }
}
function stopDemoScore(){if(demoAudio){demoAudio.stop();demoAudio=null;}}
renderer.setAnimationLoop(() => {
  const dt = clock.getDelta();
  if (playing) { t += dt; if (t > duration()) t = 0; items.forEach(i => pose(i, t)); }
  items.forEach(i => {
    i.mixer?.update(dt);
    // spin only the part inside the object, so moving and saving are unaffected
    const s = i.spec.spin, part = i.obj.children[0];
    if (s?.rpm && part) part.rotation[s.axis] += s.rpm * Math.PI / 30 * dt;
  });
  if (camRpm) camera.position.sub(orbit.target).applyAxisAngle(THREE.Object3D.DEFAULT_UP, camRpm*Math.PI/30*dt).add(orbit.target);
  orbit.update();
  if (filmDirector.running) filmDirector.update(dt);
  if (demoMovie.running) {
    const finished = demoMovie.update(dt);
    const elapsed=Math.min(demoMovie.duration,Math.floor(demoMovie.time));
    const clockText=String(Math.floor(elapsed/60)).padStart(2,'0')+':'+String(elapsed%60).padStart(2,'0');
    $('demoStatus').textContent = demoRecorder
      ? 'Rendering 30-minute film… ' + clockText + ' / 30:00'
      : 'Playing 10-chapter engineering film… ' + clockText + ' / 30:00';
    if (finished) {
      demoMovie.end();
      if (demoRecorder && demoRecorder.state !== 'inactive') demoRecorder.stop();
      else { stopDemoScore(); $('demoStatus').textContent = '30-minute engineering film preview complete.'; }
    }
  }
  renderer.render(scene, camera);
});
new ResizeObserver(() => {
  const w = view.clientWidth, h = view.clientHeight; if (!w || !h) return;
  renderer.setSize(w, h); camera.aspect = w/h; camera.updateProjectionMatrix();
}).observe(view);

// tap to select
const ray = new THREE.Raycaster(); let down = null;
renderer.domElement.addEventListener('pointerdown', e => down = [e.clientX, e.clientY]);
renderer.domElement.addEventListener('pointerup', e => {
  if (!down || Math.hypot(e.clientX-down[0], e.clientY-down[1]) > 6 || gizmo.dragging || playing) return;
  const r = renderer.domElement.getBoundingClientRect();
  ray.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1, -(e.clientY-r.top)/r.height*2+1), camera);
  let o = ray.intersectObjects([...items.values()].map(i => i.obj), true)[0]?.object;
  while (o && !items.has(o.userData.id)) o = o.parent;
  select(o?.userData.id ?? null);
});

function download(data, name, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], {type}));
  a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
const exportable = () => { const g = new THREE.Group(); items.forEach(i => g.add(i.obj.clone())); g.updateMatrixWorld(true); return g; };

$('addType').onchange = e => { const type = e.target.value; e.target.value = ''; if (!type) return; snapshot(); select(add({type})); autosave(); };
document.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => {
  gizmo.setMode(b.dataset.mode);
  document.querySelectorAll('[data-mode]').forEach(x => x.classList.toggle('sel', x === b));
});
$('del').onclick = () => { if (!selected) return; snapshot(); remove(selected); autosave(); };
$('dup').onclick = () => {
  const it = items.get(selected); if (!it || it.spec.imported) return;
  snapshot(); const s = structuredClone(it.spec);
  s.id = ''; s.position[0] += 2; s.keys = [];
  select(add(s)); autosave();
};
$('undo').onclick = () => { if (history.length) { stop(); load(history.pop()); } };
$('color').onchange = e => { const it = items.get(selected); if (!it || it.spec.imported) return; snapshot(); it.spec.color = e.target.value; paint(it.obj, e.target.value); autosave(); };
$('rpm').onchange = e => { const it = items.get(selected); if (!it) return; it.spec.spin = {axis: it.spec.type === 'gear' ? 'y' : it.spec.spin?.axis || 'y', rpm:+e.target.value||0}; autosave(); };
$('key').onclick = () => { const it = items.get(selected); if (!it) return alert('Select an object first'); sync(selected); setKey(it, +$('time').value||0, it.spec.position, it.spec.rotation); autosave(); $('selName').textContent = `${selected}: ${it.spec.keys.length} keyframe(s)`; };
$('play').onclick = () => playing ? stop() : play();

$('demoPlay').onclick = () => {
  if (demoRecorder || demoMovie.running) return;
  stop(); filmDirector.stop(); stopDemoScore(); demoMovie.begin(); demoAudio=startDemoScore();
  $('demoStatus').textContent = 'Playing the 30-minute, ten-chapter barAngel Forge engineering film.';
};
$('demoJumpChapter').onclick = () => {
  const seconds=Number($('demoChapter').value)||0;
  if(!demoMovie.running){stop();filmDirector.stop();demoMovie.begin();demoAudio=startDemoScore();}
  demoMovie.seek(seconds);
  const chapter=Math.floor(seconds/180)+1;
  $('demoStatus').textContent='Jumped to chapter '+chapter+' at '+String(Math.floor(seconds/60)).padStart(2,'0')+':00.';
};
$('demoCodeExport').onclick = async () => {
  try {
    const response=await fetch('./demo-movie.js');
    if(!response.ok) throw new Error('Film code could not be loaded.');
    download(await response.text(),'barAngel-Forge-30-minute-film-source.js','text/javascript');
    $('demoStatus').textContent='The complete 30-minute film source code has been exported.';
  } catch(error) { $('demoStatus').textContent=error.message; }
};
$('demoStop').onclick = () => {
  filmDirector.stop();
  if (demoMovie.running) demoMovie.end();
  if (demoRecorder && demoRecorder.state !== 'inactive') demoRecorder.stop();
  else { stopDemoScore(); $('demoStatus').textContent = 'Cinematic preview stopped.'; }
};
$('demoRecord').onclick = () => {
  if (!renderer.domElement.captureStream || !window.MediaRecorder) {
    $('demoStatus').textContent = 'Video recording is not supported in this browser. Open Forge in the latest Chrome.';
    return;
  }
  if (demoRecorder) return;
  if (!confirm('This is a full 30-minute capture. It may use around 200 MB or more of phone storage and browser memory. Keep Forge open and avoid switching apps. Start recording?')) return;
  stop(); filmDirector.stop();
  if(demoMovie.running)demoMovie.end();
  stopDemoScore();
  demoSavedPixelRatio = renderer.getPixelRatio();
  renderer.setPixelRatio(1);
  renderer.setSize(view.clientWidth, view.clientHeight, false);
  demoMovie.begin(); demoAudio=startDemoScore();
  const videoStream = renderer.domElement.captureStream(12);
  const stream = new MediaStream([...videoStream.getVideoTracks(),...(demoAudio?.stream.getAudioTracks()||[])]);
  const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
    ? 'video/webm;codecs=vp9'
    : MediaRecorder.isTypeSupported('video/webm;codecs=vp8')
      ? 'video/webm;codecs=vp8' : 'video/webm';
  try {
    demoRecorder = new MediaRecorder(stream, {mimeType, videoBitsPerSecond:900000});
    const chunks = [];
    demoRecorder.ondataavailable = event => { if (event.data?.size) chunks.push(event.data); };
    demoRecorder.onerror = () => { $('demoStatus').textContent = 'The browser stopped the recording unexpectedly.'; };
    demoRecorder.onstop = () => {
      demoMovie.end();
      stream.getTracks().forEach(track => track.stop()); stopDemoScore();
      const blob = new Blob(chunks, {type:mimeType});
      if (blob.size) {
        if (demoVideoUrl) URL.revokeObjectURL(demoVideoUrl);
        demoVideoUrl = URL.createObjectURL(blob);
        const player = $('demoFilmPreview');
        player.src = demoVideoUrl; player.hidden = false; player.load();
        download(blob, 'barAngel-Forge-30-minute-engineering-film.webm', mimeType);
      }
      $('demoStatus').textContent = blob.size
        ? '30-minute engineering film rendered and downloaded as WebM.'
        : 'The browser produced an empty recording. Try again with fewer open tabs.';
      demoRecorder = null;
      if (demoSavedPixelRatio) {
        renderer.setPixelRatio(demoSavedPixelRatio);
        renderer.setSize(view.clientWidth, view.clientHeight, false);
        demoSavedPixelRatio = null;
      }
    };
    demoRecorder.start(1000);
    $('demoStatus').textContent = 'Rendering 30-minute film… 00:00 / 30:00. This can create a large file; keep this tab open.';
  } catch (error) {
    demoMovie.end(); stream.getTracks().forEach(track => track.stop()); stopDemoScore();
    demoRecorder = null;
    if (demoSavedPixelRatio) { renderer.setPixelRatio(demoSavedPixelRatio); renderer.setSize(view.clientWidth,view.clientHeight,false); demoSavedPixelRatio=null; }
    $('demoStatus').textContent = 'Could not start video recording: ' + error.message;
  }
};

$('camOrbit').onclick = () => { camRpm = camRpm ? 0 : 3; };
function setVisualMode(mode) {
  const realistic = mode === 'realistic';
  renderer.shadowMap.enabled = realistic;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setPixelRatio(Math.min(devicePixelRatio, realistic ? 1.65 : 1.15));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = realistic ? 1.04 : 1.12;
  scene.environmentIntensity = realistic ? 1.15 : .75;
  document.querySelectorAll('[data-visual-mode]').forEach(b => b.classList.toggle('sel', b.dataset.visualMode === mode));
  $('visualModeStatus').textContent = realistic
    ? 'Realistic preview: PBR environment contribution, realtime shadows, ACES tone mapping and higher pixel density. For path-traced final frames, use Blender Cycles.'
    : 'Render mode: reduced pixel density and disabled realtime shadows for faster mobile scene building.';
  storageSet('forge-visual-mode', mode);
}
document.querySelectorAll('[data-visual-mode]').forEach(b => b.onclick = () => setVisualMode(b.dataset.visualMode));
setVisualMode(storageGet('forge-visual-mode') === 'realistic' ? 'realistic' : 'render');
$('applyPBR').onclick = () => {
  const it=items.get(selected);
  if(!it)return $('pbrStatus').textContent='Select a scene object first.';
  it.spec.material={roughness:+$('roughness').value,metalness:+$('metalness').value};
  applyPBR(it.obj,it.spec.material);autosave();
  $('pbrStatus').textContent='PBR material applied and saved with this scene object.';
};
$('roughness').oninput=()=>{$('roughnessValue').textContent=(+$('roughness').value).toFixed(2);};
$('metalness').oninput=()=>{$('metalnessValue').textContent=(+$('metalness').value).toFixed(2);};
$('directorLoadSample').onclick = () => {
  if(!items.has('gearA'))add({type:'gear',id:'gearA',position:[-1.2,.3,0],color:'#d4af37',params:{teeth:24,module:.2}});
  if(!items.has('gearB'))add({type:'gear',id:'gearB',position:[2.4,.3,0],rotation:[0,15,0],color:'#8e6cd1',params:{teeth:12,module:.2}});
  autosave();
  $('directorScript').value = JSON.stringify(starterFilm,null,2);
  $('directorStatus').textContent = 'Sample script loaded. Starter gears are present and ready for the camera/object animation.';
};
$('directorLoadSample').click();
$('directorPlay').onclick = () => {
  try { stop(); filmDirector.load($('directorScript').value); filmDirector.start(); }
  catch(error) { $('directorStatus').textContent = 'Director error: '+error.message; }
};
$('directorStop').onclick = () => filmDirector.stop();
$('directorExport').onclick = () => download($('directorScript').value,'barAngel-film-script.json','application/json');
$('rec').onclick = () => {
  if (!renderer.domElement.captureStream || !window.MediaRecorder) return alert('This browser cannot record. Try Chrome.');
  const chunks = [], rec = new MediaRecorder(renderer.domElement.captureStream(30));
  rec.ondataavailable = e => chunks.push(e.data);
  const shown = [grid.visible, helper.visible];
  grid.visible = helper.visible = false;
  rec.onstop = () => {
    [grid.visible, helper.visible] = shown; $('rec').textContent = 'Record video'; $('rec').disabled = false; stop();
    const type = rec.mimeType || 'video/webm';
    download(new Blob(chunks, {type}), 'forge-movie.' + (type.includes('mp4') ? 'mp4' : 'webm'));
  };
  play(); rec.start(); $('rec').textContent = 'Recording…'; $('rec').disabled = true;
  setTimeout(() => rec.stop(), duration()*1000);
};
$('import').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const buf = await f.arrayBuffer(), ext = f.name.split('.').pop().toLowerCase();
    let model, clips = [];
    if (ext === 'glb') { const g = await new GLTFLoader().parseAsync(buf, ''); model = g.scene; clips = g.animations; }
    else if (ext === 'fbx') { model = new FBXLoader().parse(buf, ''); clips = model.animations; }
    else model = new THREE.Mesh(new STLLoader().parse(buf), new THREE.MeshStandardMaterial({color:0xbbbbbb}));
    const size = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());
    model.scale.multiplyScalar(4 / (Math.max(size.x, size.y, size.z) || 1));
    const obj = new THREE.Group(), id = newId('import'); obj.add(model); obj.userData.id = id;
    model.traverse(m => { if (m.isMesh) m.castShadow = true; });
    const it = {obj, spec:{id, type:'import', imported:true, position:[0,0,0], rotation:[0,0,0], scale:[1,1,1], keys:[]}};
    if (clips.length) { it.mixer = new THREE.AnimationMixer(model); it.mixer.clipAction(clips[0]).play(); }
    items.set(id, it); scene.add(obj); select(id);
  } catch (err) { alert('Could not open that file: ' + err.message); }
};
$('expGlb').onclick = () => new GLTFExporter().parse(exportable(), r => download(r, 'forge-model.glb', 'model/gltf-binary'), err => alert(err.message), {binary:true});
$('expStl').onclick = () => download(new STLExporter().parse(exportable(), {binary:true}), 'forge-model.stl', 'model/stl');
$('save').onclick = () => download(JSON.stringify(serialise(), null, 1), 'forge-project.json', 'application/json');
$('open').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const specs = JSON.parse(await f.text()); if (!Array.isArray(specs)) throw 0; snapshot(); load(specs); }
  catch { alert('Not a Forge project file'); }
};
$('clear').onclick = () => { if (!confirm('Clear the scene?')) return; snapshot(); stop(); [...items.keys()].forEach(remove); camRpm = 0; autosave(); };

function tab(name) {
  document.querySelectorAll('.tab').forEach(s => s.classList.toggle('on', s.id === name));
  document.querySelectorAll('nav button').forEach(b => b.classList.toggle('sel', b.dataset.tab === name));
}
document.querySelectorAll('nav button').forEach(b => b.onclick = () => tab(b.dataset.tab));
$('codeOpenPreview').onclick = () => { tab('studio'); $('codePipelineStatus').textContent = 'Live scene preview opened. Press Play to inspect keyframes or Record video to capture the animation.'; };
$('codeRecordPreview').onclick = () => {
  tab('studio');
  $('codePipelineStatus').textContent = 'Video capture started from the Studio viewport. The recording will download when the animation finishes.';
  $('rec').click();
};

for (const [group, list] of Object.entries(LINKS)) {
  const d = document.createElement('div'); d.className = 'panel';
  d.appendChild(Object.assign(document.createElement('h3'), {textContent:group}));
  for (const [name, url, note] of list) {
    const a = Object.assign(document.createElement('a'), {className:'card', href:url, target:'_blank', rel:'noopener noreferrer'});
    a.append(Object.assign(document.createElement('b'), {textContent:name}), Object.assign(document.createElement('small'), {textContent:note}));
    d.appendChild(a);
  }
  $('tools').appendChild(d);
}

setupAI({run: runCommands, scene: serialise, showStudio: () => tab('studio')});
setupLab({build: runCommands});

// Pair this live browser with a separately deployed Forge MCP server.
// The short-lived pairing code is exchanged for a per-browser bridge token.
let forgeBridge = null;
const mcpStatus = $('mcpStatus');
const setMcpStatus = message => { if (mcpStatus) mcpStatus.textContent = message; };
$('pairForge')?.addEventListener('click', async () => {
  const base = $('mcpBase').value.trim().replace(/\/$/, '');
  const code = $('pairCode').value.trim();
  if (!base || !/^\d{6}$/.test(code)) return setMcpStatus('Enter the MCP server URL and six-digit pairing code.');
  $('pairForge').disabled = true; setMcpStatus('Pairing with Forge MCP server…');
  try {
    const response = await fetch(base + '/pair/claim', {method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify({code})});
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Pairing failed');
    const wsUrl = new URL(data.websocket);
    wsUrl.searchParams.set('sessionId', data.sessionId);
    wsUrl.searchParams.set('token', data.bridgeToken);
    forgeBridge = new WebSocket(wsUrl);
    forgeBridge.onopen = () => { storageSet('forge-mcp-base', base); setMcpStatus('Connected. External AI agent can inspect and operate this Forge session.'); $('pairCode').value = ''; };
    forgeBridge.onclose = () => { forgeBridge = null; setMcpStatus('Disconnected from MCP server.'); };
    forgeBridge.onerror = () => setMcpStatus('Bridge connection failed. Check HTTPS/WSS deployment and server URL.');
    forgeBridge.onmessage = async event => {
      let message; try { message = JSON.parse(event.data); } catch { return; }
      const respond = result => forgeBridge?.readyState === WebSocket.OPEN && forgeBridge.send(JSON.stringify({id:message.id,result}));
      try {
        if (message.action === 'inspect') {
          respond({project:'barAngel Forge', scene:serialise(), selected, animation:{playing,time:t}, objectCount:items.size, importedObjectCount:[...items.values()].filter(i=>i.spec.imported).length});
        } else if (message.action === 'applyCommands') {
          const commands = Array.isArray(message.payload?.commands) ? message.payload.commands : [];
          if (commands.some(c => ['clear','delete'].includes(c.op)) && !confirm('The connected AI agent wants to delete or clear scene objects. Allow this change?')) {
            respond({approved:false, message:'User declined destructive scene changes.'}); return;
          }
          const count = runCommands(commands);
          respond({approved:true, applied:count, total:commands.length, scene:serialise()});
        } else if (message.action === 'runCode') {
          if (!window.forgeExternalRun) throw new Error('Code Lab is not ready yet.');
          if (!confirm('The connected AI agent wants to run code in the Forge Code Lab. Run it in the isolated browser worker?')) {
            respond({approved:false, message:'User declined code execution.'}); return;
          }
          const result = await window.forgeExternalRun(message.payload.language, message.payload.code);
          respond({result, scene:serialise()});
        } else respond({error:'Unknown Forge bridge action'});
      } catch (error) { respond({error:error.message}); }
    };
  } catch (error) { setMcpStatus('Could not pair: ' + error.message); }
  finally { $('pairForge').disabled = false; }
});
$('mcpBase').value = storageGet('forge-mcp-base') || '';
$('unpairForge')?.addEventListener('click', () => { forgeBridge?.close(); forgeBridge = null; setMcpStatus('Disconnected by user.'); });

setupEngines();
setupEngineeringToolkit();
$('gpu').textContent = 'Checking your phone…';
(async () => {
  const ok = !!(navigator.gpu && await navigator.gpu.requestAdapter().catch(() => null));
  $('gpu').textContent = ok ? 'Your browser has WebGPU, so these may start.' : 'This browser has no WebGPU, so these will not run well. Try the latest Chrome, or use the cloud workshop above.';
})();

// restore last scene, or show a starter machine
let saved = null; try { saved = JSON.parse(storageGet('forge-scene')); } catch {}
if (saved?.length) load(saved);
else {
  add({type:'gear', id:'gearA', position:[-1.2,0.3,0], color:'#d4af37', params:{teeth:24, module:0.2}, spin:{axis:'y',rpm:8}});
  add({type:'gear', id:'gearB', position:[2.4,0.3,0], rotation:[0,15,0], color:'#8e6cd1', params:{teeth:12, module:0.2}, spin:{axis:'y',rpm:-16}});
}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
}
