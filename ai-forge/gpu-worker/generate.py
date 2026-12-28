#!/usr/bin/env python3
"""Queue an exported ComfyUI API workflow, wait for the video, and save it locally."""
from __future__ import annotations
import argparse, json, pathlib, time, urllib.parse, urllib.request

def request_json(url: str, payload=None):
    data = json.dumps(payload).encode() if payload is not None else None
    req = urllib.request.Request(url, data=data, headers={"Content-Type":"application/json"})
    with urllib.request.urlopen(req, timeout=60) as response:
        return json.loads(response.read())

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--workflow", required=True)
    parser.add_argument("--prompt-node", required=True, help="Node ID whose inputs.prompt contains the text prompt")
    parser.add_argument("--prompt", required=True)
    parser.add_argument("--comfy-url", default="http://127.0.0.1:8188")
    parser.add_argument("--output", default="exports")
    parser.add_argument("--timeout", type=int, default=1800)
    args=parser.parse_args()
    base=args.comfy_url.rstrip("/")
    graph=json.loads(pathlib.Path(args.workflow).read_text())
    node=graph.get(str(args.prompt_node))
    if not isinstance(node,dict) or not isinstance(node.get("inputs"),dict):
        raise SystemExit("Prompt node ID not found in API workflow.")
    if "prompt" not in node["inputs"]:
        raise SystemExit("Selected node has no inputs.prompt field.")
    node["inputs"]["prompt"]=args.prompt
    queued=request_json(base+"/prompt",{"prompt":graph})
    prompt_id=queued.get("prompt_id")
    if not prompt_id: raise SystemExit(f"ComfyUI did not return prompt_id: {queued}")
    print("Queued:",prompt_id,flush=True)
    deadline=time.time()+args.timeout
    while time.time()<deadline:
        history=request_json(base+"/history/"+urllib.parse.quote(prompt_id))
        job=history.get(prompt_id,{})
        outputs=job.get("outputs",{})
        for output in outputs.values():
            for key in ("videos","gifs"):
                for media in output.get(key,[]) if isinstance(output.get(key,[]),list) else []:
                    filename=media.get("filename")
                    if not filename: continue
                    query=urllib.parse.urlencode({
                        "filename":filename,
                        "subfolder":media.get("subfolder",""),
                        "type":media.get("type","output")
                    })
                    url=base+"/view?"+query
                    with urllib.request.urlopen(url,timeout=180) as response:
                        content=response.read()
                    out=pathlib.Path(args.output);out.mkdir(parents=True,exist_ok=True)
                    target=out/pathlib.Path(filename).name
                    target.write_bytes(content)
                    print("VIDEO_SAVED:",target.resolve(),flush=True)
                    return
        status=job.get("status",{})
        if status.get("status_str")=="error":
            raise SystemExit("ComfyUI job failed; inspect host logs.")
        time.sleep(5)
    raise SystemExit("Timed out. The GPU job may still be running; inspect ComfyUI history.")

if __name__=="__main__": main()
