const $ = (id) => document.getElementById(id);
const apiInput = $("aiForgeApi"), tokenInput = $("aiForgeToken");
const apiBase = () => (apiInput?.value || "").trim().replace(/\/+$/, "");
const headers = (json = true) => ({ ...(json ? {"Content-Type":"application/json"} : {}), ...((tokenInput?.value || "").trim() ? {"Authorization":"Bearer "+tokenInput.value.trim()} : {}) });
const show = (id, value) => { const el=$(id); if(el) el.textContent=value; };
async function request(path, options={}) {
  const base=apiBase(); if(!base) throw new Error("Enter your backend URL first.");
  const response=await fetch(base+path,{...options,headers:{...headers(options.body!==undefined),...(options.headers||{})}});
  const raw=await response.text(); let data; try{data=raw?JSON.parse(raw):{};}catch{data={detail:raw};}
  if(!response.ok) throw new Error(data.detail?.message || data.detail || data.message || ("HTTP "+response.status));
  return data;
}
async function loadModels(){
  const root=location.pathname.replace(/[^/]*$/,"");
  const target=new URL("ai-forge/model-registry.json",location.href);
  const host=$("aiModelRegistry");
  const modelSelect=$("aiVideoModel");
  try{
    const res=await fetch(target); if(!res.ok) throw new Error("Model registry unavailable");
    const registry=await res.json();
    if(modelSelect){modelSelect.innerHTML=registry.models.filter(m=>m.id!=="seedance-2.0-hosted").map(m=>`<option value="${m.id}">${m.name}</option>`).join("");}
    host.innerHTML=registry.models.map(m=>`<div class="ai-model-entry"><div><b>${m.name}</b><small>${m.developer} · ${m.priority} · ${m.resolution}</small></div><p>${m.notes}</p><small>Code: ${m.codeLicense} · Weights: ${m.weightsLicense}</small><a href="${m.repo}" target="_blank" rel="noopener">Official repository ↗</a></div>`).join("");
  }catch(e){host.textContent=e.message;}
}
$("aiForgeConnect")?.addEventListener("click",async()=>{
  show("aiForgeConnection","Testing backend…");
  try{const data=await request("/health",{method:"GET",headers:headers(false)});show("aiForgeConnection",JSON.stringify(data,null,2));show("aiHostStatus","Backend reachable");}
  catch(e){show("aiForgeConnection","Connection failed: "+e.message);show("aiHostStatus","Inference host not connected");}
});
$("aiForgeDisconnect")?.addEventListener("click",()=>{apiInput.value="";tokenInput.value="";show("aiForgeConnection","Connection details cleared from this page.");show("aiHostStatus","Inference host not connected");});
$("filmPlan")?.addEventListener("click",async()=>{
  const out=$("filmPlanOutput");out.textContent="Preparing production plan…";show("filmPlanStatus","Sending film brief to the connected director service.");
  try{const data=await request("/director/plan",{method:"POST",body:JSON.stringify({title:$("filmTitle").value,premise:$("filmPremise").value,duration_minutes:Number($("filmDuration").value),genre:$("filmGenre").value})});
    out.textContent=JSON.stringify(data.plan||data,null,2);show("filmPlanStatus","Plan received. Review the story, characters and shots before submitting any generation workflow.");
  }catch(e){out.textContent="";show("filmPlanStatus","Could not generate plan: "+e.message);}
});
async function watchComfyJob(promptId){
  const status=$("shotOutput");
  const preview=$("shotPreview");
  const download=$("shotDownload");
  for(let attempt=0;attempt<360;attempt++){
    await new Promise(resolve=>setTimeout(resolve,5000));
    const history=await request("/comfy/history/"+encodeURIComponent(promptId),{method:"GET",headers:headers(false)});
    const job=history[promptId] || Object.values(history)[0];
    if(!job) continue;
    const outputs=job.outputs || {};
    const media=[];
    for(const node of Object.values(outputs)){
      for(const key of ["videos","gifs"]){
        if(Array.isArray(node?.[key])) for(const file of node[key]) if(file?.filename) media.push(file);
      }
    }
    if(media.length){
      const file=media[0];
      const params=new URLSearchParams({filename:file.filename,subfolder:file.subfolder||"",file_type:file.type||"output"});
      const mediaUrl=apiBase()+"/comfy/view?"+params.toString();
      const response=await fetch(mediaUrl,{headers:headers(false)});
      if(!response.ok) throw new Error("Video export failed: HTTP "+response.status);
      const blob=await response.blob();
      const objectUrl=URL.createObjectURL(blob);
      const name=(file.filename||"barangel-forge-video.mp4").replace(/[^A-Za-z0-9_.-]/g,"_");
      if(preview){preview.src=objectUrl;preview.hidden=false;preview.load();}
      if(download){download.href=objectUrl;download.download=name;download.hidden=false;download.click();}
      else {const a=document.createElement("a");a.href=objectUrl;a.download=name;document.body.appendChild(a);a.click();a.remove();}
      status.textContent="Generation complete. Video exported to your browser's Downloads. If Android asks, confirm Save/Download. You can also use the Download video button.";
      return;
    }
    if(job.status?.status_str==="error" || job.status?.completed===false && job.status?.status_str==="error"){
      throw new Error("ComfyUI reported a generation error. Check the host logs.");
    }
    status.textContent="Generation running… checking job "+(attempt+1)+"/360. Keep this page open.";
  }
  throw new Error("Timed out waiting for the render. The job may still be running on the GPU host; check ComfyUI history.");
}
$("shotQueue")?.addEventListener("click",async()=>{
  const out=$("shotOutput");out.textContent="Validating workflow…";
  try{const prompt=JSON.parse($("shotWorkflow").value);if(!prompt||Array.isArray(prompt)||typeof prompt!=="object")throw new Error("Workflow must be a JSON object in ComfyUI API format.");
    const model_id=$("aiVideoModel")?.value || "minimax-h3";
    const data=await request("/comfy/queue",{method:"POST",body:JSON.stringify({prompt,model_id,h3_terms_accepted:$("h3TermsAccepted")?.checked===true})});
    out.textContent="Job submitted: "+JSON.stringify(data,null,2);
    const promptId=data.queue?.prompt_id || data.queue?.promptId;
    if(!promptId) throw new Error("The host did not return a ComfyUI prompt ID.");
    out.textContent+="\\nWaiting for completed video…";
    await watchComfyJob(promptId);
  }catch(e){out.textContent="Queue/export status: "+e.message;}
});
$("shotClear")?.addEventListener("click",()=>{$("shotWorkflow").value="";$("shotPrompt").value="";show("shotOutput","Workflow cleared. No job submitted.");});
loadModels();

$("aiVideoModel")?.addEventListener("change",()=>{const id=$("aiVideoModel").value;const notes={"minimax-h3":"MiniMax H3 weights are open under a Community License. Your ComfyUI workflow must include H3 nodes/checkpoints; hosted-service safeguards and territorial terms apply.","freevideo-minimax-h3":"FreeVideo is an optimized runtime, not a separate model checkpoint. Install it and the MiniMax H3 weights on the inference host; verify hardware requirements.","wan2.2-ti2v-5b":"Wan 2.2 TI2V-5B must already be installed on the inference host and selected in the workflow checkpoint nodes.","hunyuanvideo-1.5":"HunyuanVideo-1.5 must already be installed on the inference host and selected in the workflow nodes.","ltx-2.5":"LTX-2.5 must already be installed on the inference host; review its separate weights licence."};show("shotModelNotice",notes[id]||"Install and select the matching model in your workflow.");});
