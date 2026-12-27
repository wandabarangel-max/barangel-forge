const layers = [
  {n:"01",name:"Experience & navigation",status:"Active",accent:"#e8bd62",body:"The responsive shell, touch controls, workspace navigation and visual design system.",proof:"Live: Studio, AI, Code, Engines, Blender, Tools and System workspaces."},
  {n:"02",name:"Projects & identity",status:"Foundation",accent:"#659be8",body:"Project identity, scenes, working context, user preferences and future multi-project organisation.",proof:"Foundation: local scene save/open and browser autosave; project library expansion planned."},
  {n:"03",name:"AI orchestration",status:"Active",accent:"#48c5b5",body:"Provider adapters, prompt context, structured scene commands and approval before changes.",proof:"Live: Gemini, Claude and OpenAI-compatible provider paths; user-supplied keys remain local to the browser flow."},
  {n:"04",name:"Engineering kernel",status:"Foundation",accent:"#d88c62",body:"Units, coordinate frames, parameters, constraints and reusable engineering calculations.",proof:"Foundation: procedural engineering parts and teaching challenges; validated professional solvers are future work."},
  {n:"05",name:"Geometry & scene graph",status:"Active",accent:"#659be8",body:"Three-dimensional objects, transforms, materials, selection, import and export.",proof:"Live: Three.js scene, procedural parts, GLB/FBX/STL import and GLB/STL export."},
  {n:"06",name:"Simulation & analysis",status:"Expansion",accent:"#48c5b5",body:"Mechanical systems, gears, engines, beams, fluids and thermal demonstrations with visible assumptions.",proof:"Live: engine, gear-train and beam learning challenges plus eight nested engineering calculators; validated professional solvers remain separate integrations."},
  {n:"07",name:"Code & compiler runtime",status:"Active",accent:"#e8bd62",body:"A practical code environment for scripting, automation, learning and compiling multiple languages.",proof:"Live: Python/Pyodide, JavaScript worker and a live multi-language Wandbox compiler catalogue."},
  {n:"08",name:"Animation & cinema",status:"Foundation",accent:"#d88c62",body:"Actors, keyframes, cameras, motion, scene sequencing, audio and video output.",proof:"Live: ten-chapter 30-minute procedural film, code-driven keyframes, imported animation clips and browser canvas recording; full nonlinear timeline and rigging remain planned."},
  {n:"09",name:"Assets & resource intelligence",status:"Expansion",accent:"#659be8",body:"Models, materials, textures, learning resources, reusable templates and asset provenance.",proof:"Live: grouped external tool/resource catalogue and 3D asset import; indexed asset library is planned."},
  {n:"10",name:"Agent connectivity",status:"Foundation",accent:"#48c5b5",body:"MCP bridge, browser pairing, remote inspection, controlled actions and future collaboration.",proof:"Source: self-hostable MCP server and one-time pairing bridge; server hosting and production auth are not yet deployed."},
  {n:"11",name:"Persistence & version history",status:"Expansion",accent:"#e8bd62",body:"Reliable project bundles, asset references, recovery, revisions and future cloud synchronisation.",proof:"Live: local autosave and JSON project export/import; imported asset bundling and cloud sync remain planned."},
  {n:"12",name:"Security, quality & observability",status:"Active",accent:"#d88c62",body:"Input validation, permission boundaries, tests, performance checks, diagnostics and transparent capability status.",proof:"Live: explicit approvals for destructive AI actions, static CI checks and documented integration limits."}
];
const root=document.getElementById("architectureGrid");
if(root){
  root.innerHTML=layers.map(layer=>`
    <article class="arch-layer" style="--layer-accent:${layer.accent}">
      <div class="arch-layer-head"><span class="arch-layer-number">LAYER ${layer.n}</span><span class="arch-layer-status">${layer.status}</span></div>
      <h3>${layer.name}</h3><p>${layer.body}</p><small>${layer.proof}</small>
    </article>`).join("");
}
