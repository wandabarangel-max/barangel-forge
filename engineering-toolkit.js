// Nested engineering workbench: small, transparent, first-principles calculators.
const $ = (tag, props={}, ...children) => {
  const node=document.createElement(tag);
  for(const [key,value] of Object.entries(props)){
    if(key.startsWith("aria-")||key.startsWith("data-")) node.setAttribute(key,value);
    else Object.assign(node,{[key]:value});
  }
  for(const child of children) node.append(child instanceof Node?child:document.createTextNode(String(child)));
  return node;
};
const fmt=(n,d=3)=>Number.isFinite(n)?Number(n.toFixed(d)).toLocaleString(): "—";
const tools=[
 {group:"Power & transmission",name:"Power ↔ torque",desc:"Convert shaft power and rotational speed into torque.",fields:[["power","Power","kW",0.1,500,45],["rpm","Speed","rpm",1,20000,3000]],calc:v=>{const t=9550*v.power/v.rpm;return `Torque: ${fmt(t,2)} N·m\nAngular speed: ${fmt(v.rpm*2*Math.PI/60,2)} rad/s\nPower check: ${fmt(t*v.rpm*2*Math.PI/60/1000,2)} kW`;}},
 {group:"Power & transmission",name:"Gear train",desc:"Ideal external gear pair; losses and tooth strength are not included.",fields:[["driver","Driver teeth","teeth",6,200,20],["driven","Driven teeth","teeth",6,300,60],["rpm","Input speed","rpm",1,20000,1500],["torque","Input torque","N·m",0,5000,30]],calc:v=>{const ratio=v.driven/v.driver;return `Reduction ratio: ${fmt(ratio,3)} : 1\nOutput speed: ${fmt(v.rpm/ratio,2)} rpm\nIdeal output torque: ${fmt(v.torque*ratio,2)} N·m\nDirection: opposite (external mesh)\nAssumption: ideal lossless mesh.`;}},
 {group:"Fluids & hydraulics",name:"Pipe flow",desc:"Continuity equation for a full circular pipe: Q = A × v.",fields:[["diameter","Internal diameter","mm",1,2000,50],["velocity","Mean velocity","m/s",0.01,20,2]],calc:v=>{const d=v.diameter/1000,A=Math.PI*d*d/4,Q=A*v.velocity;return `Area: ${fmt(A,6)} m²\nFlow: ${fmt(Q,6)} m³/s\nFlow: ${fmt(Q*1000,3)} L/s\nFlow: ${fmt(Q*60000,2)} L/min`;}},
 {group:"Thermal systems",name:"Sensible heat",desc:"Heat required for a temperature change: Q = m × cp × ΔT.",fields:[["mass","Mass","kg",0.01,100000,10],["cp","Specific heat","kJ/kg·K",0.01,20,4.18],["delta","Temperature rise","K",0.1,2000,40]],calc:v=>`Heat: ${fmt(v.mass*v.cp*v.delta,2)} kJ\nEnergy: ${fmt(v.mass*v.cp*v.delta/3600,4)} kWh\nAssumption: constant specific heat; no phase change or losses.`},
 {group:"Thermal systems",name:"Thermal expansion",desc:"Linear expansion: ΔL = α × L × ΔT.",fields:[["length","Original length","m",0.001,10000,5],["alpha","Expansion coefficient","µm/(m·K)",0.1,100,12],["delta","Temperature change","K",-500,1000,60]],calc:v=>`Length change: ${fmt(v.alpha*1e-6*v.length*v.delta*1000,3)} mm\nFinal length: ${fmt(v.length+v.alpha*1e-6*v.length*v.delta,6)} m\nAssumption: constant linear expansion coefficient.`},
 {group:"Structures & materials",name:"Simply supported beam",desc:"Rectangular steel beam, centre point load; small-deflection Euler–Bernoulli estimate.",fields:[["load","Centre load","kN",0.01,500,20],["span","Span","m",0.1,30,3],["width","Width","mm",5,1000,60],["height","Height","mm",5,2000,120]],calc:v=>{const F=v.load*1000,L=v.span,b=v.width/1000,h=v.height/1000,I=b*h**3/12,E=200e9,M=F*L/4,sigma=M*(h/2)/I/1e6,defl=F*L**3/(48*E*I)*1000;return `Second moment I: ${fmt(I,8)} m⁴\nMaximum bending stress: ${fmt(sigma,2)} MPa\nMidspan deflection: ${fmt(defl,3)} mm\nSteel E assumed: 200 GPa. Verify supports, load cases, buckling and code requirements before design use.`;}},
 {group:"Structures & materials",name:"Solid shaft torsion",desc:"Torsional shear stress for a solid circular shaft.",fields:[["torque","Torque","N·m",0.1,100000,250],["diameter","Shaft diameter","mm",1,1000,40]],calc:v=>{const d=v.diameter/1000,tau=16*v.torque/(Math.PI*d**3)/1e6;return `Maximum torsional shear: ${fmt(tau,2)} MPa\nPolar second moment: ${fmt(Math.PI*d**4/32,9)} m⁴\nFormula: τ = 16T/(πd³). Keyways, fatigue and stress concentrations excluded.`;}},
 {group:"Structures & materials",name:"Direct stress & safety factor",desc:"Uniform axial load on a prismatic cross-section.",fields:[["load","Axial load","kN",0.01,100000,25],["area","Cross-section area","mm²",0.1,1000000,500],["yield","Yield strength","MPa",1,3000,250]],calc:v=>{const stress=v.load*1000/(v.area*1e-6)/1e6,fs=v.yield/stress;return `Direct stress: ${fmt(stress,2)} MPa\nYield safety factor: ${fmt(fs,2)}\nAssumes uniform axial stress and a known material yield strength. Not a certified design check.`;}},
 {group:"Electrical & controls",name:"Ohm's law",desc:"DC resistive circuit: V = I × R.",fields:[["voltage","Voltage","V",0,100000,12],["resistance","Resistance","Ω",0.001,1000000,4]],calc:v=>{const i=v.voltage/v.resistance;return `Current: ${fmt(i,3)} A\nPower: ${fmt(v.voltage*i,3)} W\nResistor dissipation: ${fmt(i*i*v.resistance,3)} W\nIdeal DC resistor; check component ratings and safety.`;}}
];
export function setupEngineeringToolkit(){
 const host=document.getElementById("engines");if(!host)return;
 const root=$("section",{className:"panel engineering-toolkit"});
 root.append($("h3",{},"Engineering Multi-Tool Workshop"),$("p",{className:"hint"},"A toolbox inside the Engineering workspace: choose a discipline, open a calculator, change its inputs and inspect the equations and assumptions."));
 const groups=[...new Set(tools.map(t=>t.group))];
 const nav=$("div",{className:"toolbox-nav"});
 const body=$("div",{className:"toolbox-body"});
 const tabs=$("div",{className:"toolbox-tabs"});
 let activeGroup=groups[0],activeTool=tools[0];
 const render=()=>{
  nav.replaceChildren();body.replaceChildren();tabs.replaceChildren();
  groups.forEach(g=>{const b=$("button",{type:"button",className:g===activeGroup?"sel":""},g);b.onclick=()=>{activeGroup=g;activeTool=tools.find(t=>t.group===g);render();};nav.append(b);});
  const choices=tools.filter(t=>t.group===activeGroup);
  choices.forEach(t=>{const b=$("button",{type:"button",className:t===activeTool?"sel":""},t.name);b.onclick=()=>{activeTool=t;render();};tabs.append(b);});
  const card=$("div",{className:"toolbox-card"});
  card.append($("h4",{},activeTool.name),$("p",{className:"hint"},activeTool.desc));
  const form=$("div",{className:"toolbox-fields"}),output=$("pre",{className:"toolbox-output","aria-live":"polite"});
  const inputs={};
  activeTool.fields.forEach(([key,label,unit,min,max,value])=>{
   const input=$("input",{type:"number",min,max,step:"any",value, inputMode:"decimal"});
   const wrap=$("label",{className:"toolbox-field"});
   wrap.append($("span",{},label+" ("+unit+")"),input);form.append(wrap);inputs[key]=input;
  });
  const calculate=()=>{
   const values={};
   for(const [k,input] of Object.entries(inputs)){
    const value=Number(input.value),min=Number(input.min),max=Number(input.max);
    if(!Number.isFinite(value)||value<min||value>max){output.textContent=input.previousElementSibling?.textContent+" must be between "+min+" and "+max+".";return;}
    values[k]=value;
   }
   try{output.textContent=activeTool.calc(values);}catch(e){output.textContent="Calculation error: "+e.message;}
  };
  Object.values(inputs).forEach(i=>i.addEventListener("input",calculate));
  card.append(form,output,$("p",{className:"toolbox-disclaimer"},"Educational calculator. Check units, assumptions, boundary conditions and applicable engineering standards before using results in real equipment or structures."));
  body.append(card);calculate();
 };
 root.append(nav,tabs,body);host.append(root);render();
}
