import LESSONS from './lessons.js';
import {call, MODELS} from './ai.js';
const $ = id => document.getElementById(id);
const get = k => { try { return localStorage.getItem(k); } catch { return null; } };
const set = (k,v) => { try { localStorage.setItem(k,v); } catch {} };

export function setupLab({build}) {
  const editor = $('editor'), term = $('term'), lang = $('lang'), pick = $('lesson');
  const print = t => { term.textContent = (term.textContent + t + '\n').slice(-20000); term.scrollTop = term.scrollHeight; };
  let worker = null, busy = null;
  const done = JSON.parse(get('forge-done') || '[]');

  function stopWorker(msg) { worker?.terminate(); worker = null; busy = null; if (msg) print(msg); }
  function python(code, {check, repl} = {}) {
    if (busy) return print('Still running. Tap Stop first.');
    if (!worker) {
      print('Starting Python…');
      worker = new Worker('pyworker.js', {type:'module'});
      worker.onerror = () => stopWorker('Python could not start. Check your connection and use a recent Chrome.');
      worker.onmessage = ({data}) => {
        if (data.type === 'out') return print(data.text);
        const job = busy; busy = null;
        if (data.cmds.length) print(`Built ${build(data.cmds)} items in the Studio.`);
        job?.(data.ok);
      };
    }
    return new Promise(res => { busy = res; worker.postMessage({id:1, code, check, repl}); });
  }
  function javascript(code, onDone = () => {}) {
    stopWorker();
    const src = `const cmds=[];
const show=(...a)=>postMessage({type:'out',text:a.map(x=>typeof x==='object'?JSON.stringify(x):String(x)).join(' ')});
console.log=console.error=console.warn=show;
const forge={
 add:(type,id='',options={})=>cmds.push({op:'add',type,id,...options}),
 spin:(id,rpm,axis='y')=>cmds.push({op:'spin',id,rpm,axis}),
 keyframe:(id,time,position,rotation=[0,0,0])=>cmds.push({op:'keyframe',id,time,position,rotation}),
 clear:()=>cmds.push({op:'clear'})
};
onmessage=async e=>{
 try { await (new (Object.getPrototypeOf(async()=>{}).constructor)('forge',e.data))(forge); }
 catch(x) { show(x && x.stack || x); }
 postMessage({type:'done',cmds});
}`;
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(new Blob([src], {type:'text/javascript'}));
      const mine = new Worker(url); URL.revokeObjectURL(url);
      jsWorker = mine;
      let settled = false;
      const finish = (fn, value) => {
        if (settled) return;
        settled = true;
        mine.terminate();
        if (jsWorker === mine) jsWorker = null;
        fn(value);
      };
      mine.onmessage = e => {
        if (e.data?.type === 'out') { print(e.data.text); return; }
        if (e.data?.type === 'done') {
          const commands = Array.isArray(e.data.cmds) ? e.data.cmds : [];
          const applied = commands.length ? build(commands) : 0;
          print(applied ? `Built ${applied} scene items/operations. Open Studio to inspect the preview.` : 'Code finished. No Forge scene commands were generated.');
          const result = {ok:true, applied, commands};
          onDone(result);
          finish(resolve, result);
          return;
        }
        print(String(e.data));
      };
      mine.onerror = event => {
        const error = new Error(event.message || 'JavaScript worker failed.');
        print(error.message);
        finish(reject, error);
      };
      mine.postMessage(code);
      setTimeout(() => finish(reject, new Error('JavaScript run timed out after 10 seconds.')), 10000);
    });
  }
  let jsWorker = null;
  window.forgeExternalRun = async (language, code) => {
    if (typeof code !== 'string' || code.length > 50000) throw new Error('Code must be text under 50 KB.');
    if (language === 'python') return await python(code);
    if (language === 'js' || language === 'javascript') return await javascript(code);
    throw new Error('External browser execution supports Python and JavaScript only.');
  };
  let compilerCatalog = [];
  const compilerPick = $('compilerPick');
  const languageNames = {c:['c'],cpp:['c++','cpp'],rust:['rust'],go:['go'],java:['java'],csharp:['c#','csharp'],swift:['swift'],kotlin:['kotlin'],haskell:['haskell'],fortran:['fortran'],ruby:['ruby'],php:['php'],perl:['perl'],lua:['lua'],scala:['scala']};
  async function loadCompilers() {
    try {
      const response = await fetch('https://wandbox.org/api/list.json');
      if (!response.ok) throw new Error('HTTP ' + response.status);
      compilerCatalog = await response.json();
      refreshCompilerChoices();
    } catch (error) {
      compilerPick.replaceChildren(new Option('Compiler catalogue unavailable', ''));
      print('Could not load online compiler list: ' + error.message);
    }
  }
  function refreshCompilerChoices() {
    if (!compilerPick) return;
    const names = languageNames[lang.value] || [];
    const matches = compilerCatalog.filter(c => names.includes(String(c.language || '').toLowerCase()));
    compilerPick.replaceChildren();
    matches.sort((a,b) => {
      const ah = /head/i.test(a.name + ' ' + a.display_name) ? 0 : 1;
      const bh = /head/i.test(b.name + ' ' + b.display_name) ? 0 : 1;
      return ah - bh || String(b.version).localeCompare(String(a.version));
    });
    matches.forEach(c => compilerPick.add(new Option(`${c['display-name'] || c.name} — ${c.version || ''}`, c.name)));
    if (!matches.length) compilerPick.add(new Option('No hosted compiler for this language', ''));
  }
  loadCompilers();
  async function compile(code, l) {
    print('Compiling and running…');
    try {
      const compiler = compilerCatalog.find(c => c.name === compilerPick.value) ||
        compilerCatalog.find(c => (languageNames[l] || []).includes(String(c.language || '').toLowerCase()));
      if (!compiler) throw new Error('No compiler available for ' + l + '. Refresh the compiler catalogue or choose another language.');
      const response = await fetch('https://wandbox.org/api/compile.json', {method:'POST', headers:{'content-type':'application/json'},
        body:JSON.stringify({compiler:compiler.name, code, stdin:$('stdin')?.value || '', options:'warning'})});
      if (!response.ok) throw new Error('Compiler service returned HTTP ' + response.status);
      const result = await response.json();
      print([
        `Compiler: ${compiler['display-name'] || compiler.name} (${compiler.version || 'version not reported'})`,
        result.compiler_error, result.program_output, result.program_error,
        result.status ? 'Exit status: ' + result.status : ''
      ].filter(Boolean).join('\n') || '(No output returned)');
    } catch (error) {
      print(`Compilation unavailable: ${error.message}\nDo not paste passwords, API keys or confidential source into public compiler services.`);
    }
  }

  const groups = {};
  pick.add(new Option('Free practice', ''));
  LESSONS.forEach((l, i) => {
    if (!groups[l.track]) pick.appendChild(groups[l.track] = Object.assign(document.createElement('optgroup'), {label:l.track}));
    groups[l.track].appendChild(new Option((done.includes(l.id) ? '✓ ' : '') + l.title, i));
  });
  let current = null;
  const key = () => 'forge-code-' + (current ? current.id : 'free-' + lang.value);
  const STARTERS = {python:'import forge\nforge.add("gear", "g1", params={"teeth": 30, "module": 0.2})\nforge.spin("g1", 10)\nforge.add("figure", "hero", position=[0, 0, 0])\nforge.keyframe("hero", 0, [0, 0, 0], [0, 0, 0])\nforge.keyframe("hero", 2, [2, 0, 0], [0, 180, 0])\nprint("Gear and animated figure created")\n',
    js:'forge.add("figure", "hero", {position:[0,0,0]});\nforge.keyframe("hero", 0, [0,0,0], [0,0,0]);\nforge.keyframe("hero", 2, [2,0,0], [0,180,0]);\nconsole.log("Animated figure created — open Studio and press Play");\n', c:'#include <stdio.h>\nint main(void) {\n    printf("Hello from C\\n");\n    return 0;\n}\n',
    cpp:'#include <iostream>\nint main() {\n    std::cout << "Hello from C++" << std::endl;\n}\n'};
  function open() {
    current = pick.value === '' ? null : LESSONS[+pick.value];
    if (current) lang.value = 'python';
    lang.disabled = !!current;
    $('task').textContent = current ? current.task : 'Write any program and tap Run.';
    editor.value = get(key()) ?? (current ? current.start : (STARTERS[lang.value] || '// Start coding here\\n'));
    $('check').hidden = $('hint').hidden = !current;
  }
  pick.onchange = open;
  lang.onchange = () => { open(); refreshCompilerChoices(); };
  open();
  editor.oninput = () => set(key(), editor.value);
  editor.onkeydown = e => {
    if (e.key === 'Tab') { e.preventDefault(); editor.setRangeText('    ', editor.selectionStart, editor.selectionEnd, 'end'); }
    if (e.key === 'Enter') {
      const line = editor.value.slice(0, editor.selectionStart).split('\n').pop();
      const pad = line.match(/^\s*/)[0] + (/[:{]\s*$/.test(line) ? '    ' : '');
      e.preventDefault(); editor.setRangeText('\n' + pad, editor.selectionStart, editor.selectionEnd, 'end'); set(key(), editor.value);
    }
  };
  $('run').onclick = () => {
    term.textContent = '';
    if (lang.value === 'python') python(editor.value); else if (lang.value === 'js') javascript(editor.value); else compile(editor.value, lang.value);
  };
  $('stopRun').onclick = () => { jsWorker?.terminate(); stopWorker('Stopped.'); };
  $('check').onclick = async () => {
    if (!current) return; term.textContent = '';
    const lesson = current, ok = await python(editor.value, {check:lesson.check});
    if (ok !== true) return ok === false && print('Not yet. Read the last error line and try again.');
    print('Passed ✓');
    if (!done.includes(lesson.id)) { done.push(lesson.id); set('forge-done', JSON.stringify(done)); const o = [...pick.options].find(o => o.value === String(LESSONS.indexOf(lesson))); o.text = '✓ ' + o.text; }
  };
  $('hint').onclick = () => current && print('Hint: ' + current.hint);
  $('repl').onkeydown = e => {
    if (e.key !== 'Enter' || !e.target.value.trim()) return;
    const line = e.target.value; e.target.value = ''; print('>>> ' + line); python(line, {repl:true});
  };
  $('review').onclick = async () => {
    const p = $('provider').value, apikey = $('apikey').value.trim() || get('forge-key-' + p);
    const system = 'You are a patient code reviewer teaching a beginner. List real bugs first with line numbers, then up to three improvements. Do not rewrite the whole program.';
    const code = `Language: ${lang.value}\n${current ? 'Task: ' + current.task + '\n' : ''}\n${editor.value}`;
    if (!apikey) {
      navigator.clipboard?.writeText(system + '\n\n' + code).then(() => print('No API key saved. Review request copied: paste it into Claude, ChatGPT or Gemini.'), () => print('Could not copy. Add an API key in the AI tab.'));
      return;
    }
    print('Reviewing…');
    try { print(await call(p, $('model').value.trim() || MODELS[p], apikey, system, code)); }
    catch (e) { print(e.message); }
  };
}
