import {TYPES} from './shapes.js';
const $ = id => document.getElementById(id);
export const MODELS = {gemini:'gemini-3.8-flash', claude:'claude-sonnet-5-6', openai:'gpt-6.2-sol'};

export const systemPrompt = scene => `You are the design assistant inside barAngel Forge, a phone 3D studio.
Reply with a short explanation, then ONE \`\`\`json block: {"commands":[...]}.
Commands:
{"op":"add","id":"name","type":"${TYPES.join('|')}","position":[x,y,z],"rotation":[degX,degY,degZ],"scale":[1,1,1],"color":"#rrggbb","params":{}}
{"op":"update","id":"name","position":[],"rotation":[],"scale":[],"color":""}
{"op":"delete","id":"name"}  {"op":"clear"}  {"op":"sky","color":"#rrggbb"}
{"op":"spin","id":"name","axis":"x|y|z","rpm":10}
{"op":"keyframe","id":"name","time":seconds,"position":[],"rotation":[]}
{"op":"camera","position":[],"target":[],"orbit":rpm}
Y is up. params: box width,height,depth; round shapes radius,height; torus radius,tube; gear teeth,module,thickness,bore; terrain size,height; water size.
Gears lie flat and spin on y. Meshing gears need equal module, centre distance module*(teeth1+teeth2)/2 along x, and opposite rpm with rpm1*teeth1 = rpm2*teeth2. If gear B (at +x) has an even tooth count, set its rotation y to 180/teethB.
If the user asks for code (Blender Python, OpenSCAD, etc.), give it in its own code block.
Current scene: ${JSON.stringify(scene).slice(0, 6000)}`;

export function extractCommands(text) {
  const blocks = [...text.matchAll(/```(?:json)?\s*([\s\S]*?)```/g)].map(m => m[1]);
  for (const b of [...blocks, text.slice(text.indexOf('{'), text.lastIndexOf('}')+1)]) {
    try { const j = JSON.parse(b); if (Array.isArray(j.commands)) return j.commands; } catch {}
  }
  return null;
}

export async function call(provider, model, key, system, user) {
  let url, headers = {'content-type':'application/json'}, body, pick;
  if (provider === 'gemini') {
    url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    headers['x-goog-api-key'] = key;
    body = {systemInstruction:{parts:[{text:system}]}, contents:[{role:'user', parts:[{text:user}]}]};
    pick = j => j.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('');
  } else if (provider === 'claude') {
    url = 'https://api.anthropic.com/v1/messages';
    Object.assign(headers, {'x-api-key':key, 'anthropic-version':'2023-06-01', 'anthropic-dangerous-direct-browser-access':'true'});
    body = {model, max_tokens:8000, system, messages:[{role:'user', content:user}]};
    pick = j => j.content?.filter(b => b.type === 'text').map(b => b.text).join('');
  } else {
    url = 'https://api.openai.com/v1/chat/completions';
    headers.authorization = 'Bearer ' + key;
    body = {model, messages:[{role:'system', content:system}, {role:'user', content:user}]};
    pick = j => j.choices?.[0]?.message?.content;
  }
  const res = await fetch(url, {method:'POST', headers, body:JSON.stringify(body)});
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(j.error?.message || 'Request failed: ' + res.status);
  const text = pick(j);
  if (!text) throw new Error('The model returned no text');
  return text;
}

export function setupAI({run, scene, showStudio}) {
  const store = {get:k => { try { return localStorage.getItem(k); } catch { return null; } }, set:(k,v) => { try { localStorage.setItem(k,v); } catch {} }, del:k => { try { localStorage.removeItem(k); } catch {} }};
  const provider = $('provider');
  const loadProvider = () => {
    const p = provider.value;
    $('model').value = store.get('forge-model-'+p) || MODELS[p];
    $('apikey').value = store.get('forge-key-'+p) || '';
    $('remember').checked = !!$('apikey').value;
  };
  provider.onchange = loadProvider; loadProvider();
  $('remember').onchange = e => { if (!e.target.checked) store.del('forge-key-'+provider.value); };

  const handle = text => {
    $('out').textContent = text;
    const cmds = extractCommands(text);
    if (!cmds) { $('status').textContent = 'No build commands found. Any code is shown below.'; return; }
    const n = run(cmds);
    $('status').textContent = `Applied ${n} of ${cmds.length} commands. Use Undo in Studio to go back.`;
    if (n && !/```(?!json)\w+/.test(text)) showStudio();
  };
  $('apply').onclick = () => handle($('reply').value);
  document.querySelectorAll('[data-chat]').forEach(b => b.onclick = () => {
    const ask = $('prompt').value.trim();
    if (!ask) return alert('Type what you want to design first');
    const text = systemPrompt(scene()) + '\n\nRequest: ' + ask;
    navigator.clipboard?.writeText(text).then(() => { $('status').textContent = 'Request copied. Paste it into the chat.'; },
      () => { $('out').textContent = text; $('status').textContent = 'Copy the text below by hand.'; });
    window.open(b.dataset.chat, '_blank', 'noopener');
  });
  $('send').onclick = async () => {
    const p = provider.value, key = $('apikey').value.trim(), model = $('model').value.trim(), ask = $('prompt').value.trim();
    if (!key || !ask) return alert('Enter your request and API key');
    store.set('forge-model-'+p, model);
    if ($('remember').checked) store.set('forge-key-'+p, key);
    $('send').disabled = true; $('status').textContent = 'Thinking…';
    try { handle(await call(p, model, key, systemPrompt(scene()), ask)); }
    catch (e) { $('status').textContent = e.message; }
    $('send').disabled = false;
  };
  $('copyOut').onclick = () => navigator.clipboard?.writeText($('out').textContent);
}
