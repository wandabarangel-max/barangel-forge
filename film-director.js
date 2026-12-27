// Safe, data-driven film director. Scripts are validated JSON timeline data.
export const starterFilm = {
  "name":"Forge — The Arrival","version":1,"duration":12,
  "tracks":[
    {"target":"camera","keys":[
      {"time":0,"position":[8,6,10],"lookAt":[0,1,0],"fov":50},
      {"time":4,"position":[5,4,8],"lookAt":[0,1,0],"fov":44},
      {"time":8,"position":[-5,3,6],"lookAt":[0,1,0],"fov":42},
      {"time":12,"position":[-7,5,9],"lookAt":[0,1,0],"fov":50}
    ]},
    {"target":"gearA","keys":[
      {"time":0,"position":[-1.2,0.3,0],"rotation":[0,0,0]},
      {"time":3,"position":[-1.2,0.3,0],"rotation":[0,180,0]},
      {"time":6,"position":[-1.2,0.3,0],"rotation":[0,360,0]},
      {"time":12,"position":[-1.2,0.3,0],"rotation":[0,720,0]}
    ]},
    {"target":"gearB","keys":[
      {"time":0,"position":[2.4,0.3,0],"rotation":[0,15,0]},
      {"time":3,"position":[2.4,0.3,0],"rotation":[0,-345,0]},
      {"time":6,"position":[2.4,0.3,0],"rotation":[0,-705,0]},
      {"time":12,"position":[2.4,0.3,0],"rotation":[0,-1425,0]}
    ]}
  ]
};
const vector = (v) => Array.isArray(v) && v.length===3 && v.every(Number.isFinite);
const sample = (keys,time) => {
  if(time<=keys[0].time)return keys[0];
  if(time>=keys[keys.length-1].time)return keys[keys.length-1];
  let i=0;while(i<keys.length-1&&time>keys[i+1].time)i++;
  const a=keys[i],b=keys[i+1],raw=(time-a.time)/Math.max(.0001,b.time-a.time);
  const f=a.ease==='linear'?raw:raw*raw*(3-2*raw),out={};
  for(const field of ['position','rotation','scale','lookAt']){
    if(a[field]||b[field]){const av=a[field]||b[field],bv=b[field]||a[field];out[field]=av.map((n,j)=>n+(bv[j]-n)*f);}
  }
  if(Number.isFinite(a.fov)||Number.isFinite(b.fov)){const av=a.fov??b.fov,bv=b.fov??a.fov;out.fov=av+(bv-av)*f;}
  return out;
};
export function createFilmDirector({items,camera,orbit,onStatus=()=>{}}){
  let script=null,time=0,running=false;
  function load(source){
    const data=typeof source==='string'?JSON.parse(source):source;
    if(!data||data.version!==1||!Array.isArray(data.tracks)||data.tracks.length>80)throw new Error('Expected version 1 script with at most 80 tracks.');
    const duration=Number(data.duration);
    if(!Number.isFinite(duration)||duration<1||duration>300)throw new Error('Duration must be 1–300 seconds.');
    for(const track of data.tracks){
      if(!track||typeof track.target!=='string'||!Array.isArray(track.keys)||!track.keys.length||track.keys.length>500)throw new Error('Every track needs 1–500 keyframes and a target.');
      let previous=-1;
      for(const key of track.keys){
        if(!Number.isFinite(key.time)||key.time<previous||key.time<0||key.time>duration)throw new Error('Keyframe times must be ordered and within duration.');
        previous=key.time;
        for(const field of ['position','rotation','scale','lookAt'])if(key[field]!==undefined&&!vector(key[field]))throw new Error('Invalid vector in '+track.target+' track.');
        if(key.fov!==undefined&&(!Number.isFinite(key.fov)||key.fov<15||key.fov>100))throw new Error('Camera FOV must be 15–100 degrees.');
      }
      if(track.target!=='camera'&&!items.has(track.target))throw new Error('Scene object not found: '+track.target);
    }
    script={...data,duration};time=0;apply();return script;
  }
  function apply(){
    if(!script)return;
    for(const track of script.tracks){
      const pose=sample(track.keys,time);
      if(track.target==='camera'){
        if(pose.position)camera.position.fromArray(pose.position);
        if(pose.lookAt)orbit.target.fromArray(pose.lookAt);
        if(Number.isFinite(pose.fov)){camera.fov=pose.fov;camera.updateProjectionMatrix();}
      }else{
        const object=items.get(track.target)?.obj;if(!object)continue;
        if(pose.position)object.position.fromArray(pose.position);
        if(pose.rotation)object.rotation.set(...pose.rotation.map(v=>v*Math.PI/180));
        if(pose.scale)object.scale.fromArray(pose.scale);
      }
    }
    orbit.update();
  }
  return {
    load,
    start(){if(!script)throw new Error('Load a film script first.');time=0;running=true;orbit.enabled=false;apply();onStatus('Director playing: '+script.name);},
    stop(){running=false;orbit.enabled=true;onStatus('Director stopped at '+time.toFixed(1)+'s.');},
    update(dt){if(!running||!script)return false;time=Math.min(script.duration,time+Math.min(dt,.1));apply();if(time>=script.duration){running=false;orbit.enabled=true;onStatus('Film sequence complete.');return true;}return false;},
    get running(){return running;},get time(){return time;},get script(){return script;}
  };
}
