import {loadPyodide} from './vendor/pyodide/pyodide.mjs';
const out = text => postMessage({type:'out', text});
const FORGE = `
import json, sys, types
_cmds = []
forge = types.ModuleType("forge")
def _add(type, id="", **kw): _cmds.append({"op":"add","type":type,"id":id, **kw})
def _spin(id, rpm, axis="y"): _cmds.append({"op":"spin","id":id,"rpm":rpm,"axis":axis})
def _key(id, time, position, rotation=(0,0,0)): _cmds.append({"op":"keyframe","id":id,"time":time,"position":list(position),"rotation":list(rotation)})
def _clear(): _cmds.append({"op":"clear"})
forge.add, forge.spin, forge.keyframe, forge.clear = _add, _spin, _key, _clear
sys.modules["forge"] = forge
def _take():
    s = json.dumps(_cmds); _cmds.clear(); return s
`;
const ready = (async () => {
  const py = await loadPyodide({indexURL: new URL('./vendor/pyodide/', self.location).href, packageBaseUrl:'https://cdn.jsdelivr.net/pyodide/v0.28.3/full/'});
  py.setStdout({batched: out}); py.setStderr({batched: out});
  py.runPython(FORGE);
  return py;
})();
onmessage = async ({data:{id, code, check, repl}}) => {
  let ok = true, py;
  try {
    py = await ready;
    await py.loadPackagesFromImports(code).catch(e => out('Package download failed: ' + e.message));
    const ns = repl ? undefined : py.toPy({});   // a run or check starts clean; the terminal keeps its variables
    const opts = ns ? {globals: ns} : undefined;
    const r = await py.runPythonAsync(code, opts);
    if (repl && r !== undefined) out(String(r));
    if (check) await py.runPythonAsync(check, opts);
    ns?.destroy();
  } catch (e) { ok = false; out(String(e.message).split('\n').filter(l => !l.includes('/lib/python')).slice(-8).join('\n')); }
  const cmds = py ? JSON.parse(py.runPython('_take()')) : [];
  postMessage({type:'done', id, ok, cmds});
};
