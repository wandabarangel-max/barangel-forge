# barAngel Forge

**GitHub Pages website:** https://wandabarangel-max.github.io/barangel-forge/ (published through GitHub Actions)  
**Vercel mirror:** https://barangel-forge.vercel.app/  
**GitHub source:** https://github.com/wandabarangel-max/barangel-forge


A phone-friendly 3D engineering, invention, world-building and animation studio. The current foundation is a static PWA with no application server or build step.

## Current features
- **3D Studio:** procedural shapes, gears, shafts, terrain, water, figures, transforms, camera orbit and scene selection.
- **Animation and video:** object keyframes, playback, imported GLB/FBX animation clips and browser canvas recording.
- **Original 30-minute, ten-chapter procedural demo film:** a code-built cinematic African-inspired future city, clean-energy field, water infrastructure, moving electric utility vehicle and mechanical engine reveal. Play it inside Studio or render a 30-minute WebM, play it inside Forge and download it. The scene is generated procedurally by `demo-movie.js` and uses mobile-conscious instanced city lighting.
- **AI assistant:** Claude, ChatGPT/OpenAI and Google Gemini provider adapters; free copy/paste workflow or direct API-key mode. External MCP server starter allows compatible AI clients to inspect and control a paired Forge browser.
- **Code Lab:** Python via Pyodide/WASM, JavaScript in a worker, and a live Wandbox compiler catalogue for C, C++, Rust, Go, Java, C#, Swift, Kotlin, Haskell, Fortran, Ruby, PHP, Perl, Lua, Scala and any additional language currently advertised by the compiler service. Includes compiler/version selection, stdin, diagnostics and terminal output.
- **Code-to-scene:** Python and JavaScript can create Forge objects, set spin and keyframes, then preview the generated scene in Studio.
- **Engineering labs:** engine, gear-train and beam teaching challenges.
- **Blender workshop:** GitHub Codespaces setup for Blender, FreeCAD, OpenSCAD, Godot and compilers.
- **Resource library:** grouped links for CAD, simulation, robotics, characters, animation, rendering, AI and study.

## Run locally
```bash
python3 -m http.server
```
Open http://localhost:8000.

## Kaggle and multi-provider GPU labs

The first importable GPU notebook is [barAngel Forge — Kaggle Video Generation Lab](ai-forge/kaggle/BarAngel_Forge_Kaggle_GPU_Lab.ipynb). It targets Wan 2.2 TI2V-5B on Kaggle GPU sessions, installs ComfyUI, fetches the model through ModelScope, and exports MP4 files into the Kaggle notebook output area. Hugging Face Spaces are not used as the GPU host.

Deployment notes for [Kaggle, Colab, RunPod, Vast.ai, Modal and local Ubuntu](ai-forge/gpu-worker/PROVIDERS.md) describe how to use the same worker workflow across different GPU environments. The notebook is prepared in GitHub but has not yet been run or installed in the user's Kaggle account because no Kaggle account authorization is connected in this ChatGPT session.

## The 30-minute Forge film
Open Studio and use the **Play 30-minute film** button to watch the scripted camera journey. Choose **Render 30-minute movie** to capture the live Three.js scene at 12 fps using a lower-bitrate WebM profile to reduce mobile storage use. When the render finishes, the WebM appears in the built-in player and is also downloaded. Keep the browser tab open during the 30-minute capture. The current showcase is a real-time procedural 3D render with ten chapters and a 30-minute camera/motion score. It is generated live in the browser, not a pre-rendered video file or a photorealistic offline render. An optional original ambient soundtrack is generated procedurally in the browser; dialogue and rigged digital actors are not yet included.

## Code-to-animation example (Python)
```python
import forge
forge.add("figure", "hero", position=[0, 0, 0])
forge.keyframe("hero", 0, [0, 0, 0], [0, 0, 0])
forge.keyframe("hero", 2, [3, 0, 0], [0, 180, 0])
``
Run it, open Studio, press Play, then Record video. To animate a real character, import a rigged GLB or FBX containing animation clips.

## External AI control (MCP)
A starter MCP server is in `mcp-server/`. It exposes tools for pairing a Forge browser, inspecting the active scene, applying validated scene commands, running Python/JavaScript in the browser worker, and compiling/running programs through Wandbox.

1. Deploy the MCP server as a persistent Node.js service with HTTPS/WSS.
2. Set a long random `FORGE_MCP_TOKEN` and configure the same bearer token in the MCP client.
3. Connect the MCP endpoint `/mcp` in a compatible client.
4. Ask the agent to call `forge_pair_browser`; enter its one-time code in the Forge AI panel.

This is a self-hosted integration starter, not a hosted connection already deployed for this repository. The current token-based setup is for trusted development; ChatGPT/Claude production connections may require the client's supported OAuth setup and review. Browser pairing is single-process/in-memory and needs a shared session broker for horizontal scaling. The user is prompted before external code execution or destructive scene changes.

Forge can also call provider APIs from its own AI panel. This is a separate outbound path: it does not grant Forge access to a user's private ChatGPT, Claude or Gemini subscription/account. Provider API usage and consumer chat subscriptions are separate products.

## Important current limitations
This is an incremental foundation, not yet a full professional CAD/film-production suite:
- The procedural figure is a simple placeholder, not a skeletal character rig. Import animated GLB/FBX assets to use their supplied animation clips.
- A complete nonlinear multi-track timeline, character rig editor, motion-capture editor, soundtrack/audio timeline and deterministic offline frame renderer are not yet implemented.
- Current browser video capture records the Studio canvas; it is not a full render farm.
- Engineering challenge calculations are educational models, not certified engineering solvers.
- Direct provider API calls run from the browser. Do not use this mode with sensitive keys or shared devices; a secure backend/proxy is needed for production use.
- Resource links point to external tools. They are not all embedded or API-integrated in Forge.

See [WORKBENCH_ARCHITECTURE.md](WORKBENCH_ARCHITECTURE.md) for the intended unified lab architecture and staged code-to-video workflow.

Never commit API keys. three.js (MIT) is vendored in `vendor/three`; Pyodide (MPL-2.0) is vendored in `vendor/pyodide`.


## Render and realistic modes
- **Render Mode** reduces pixel density and disables real-time shadows for faster scene authoring on phones.
- **Realistic Mode** enables real-time shadows, PBR environment contribution, ACES tone mapping and a higher preview pixel ratio. This is a real-time preview mode, not a path tracer.
- For physically based final frames, use Blender **Cycles** in the cloud workstation; **EEVEE** is the faster real-time option.

## Code Movie Director
The Studio includes a versioned, validated JSON timeline format. Each track targets the camera or a scene object and supplies ordered keyframes for position, rotation, scale, look-at target and camera field of view. Smooth interpolation is applied between keys. Load the starter script, edit the code, preview the sequence and export the script as JSON. This is deterministic scene-direction data, not unrestricted JavaScript execution.

## Engine and asset integrations
The Tools catalogue includes PlayCanvas, Babylon.js, Theatre.js, Rapier, Godot, Poly Haven, ambientCG, Quaternius, Kenney and Khronos sample assets. These are verified external projects and asset libraries launched from Forge; they are not bundled into this static PWA or silently downloaded to a phone. Import permitted GLB/FBX/STL assets into Studio. Check asset licences and file sizes before reuse.


## Engineering Multi-Tool Workshop
The Engineering workspace now includes nested calculators for shaft power/torque, gear ratios, pipe flow, sensible heat, thermal expansion, simply supported beam bending, solid-shaft torsion, direct axial stress/safety factor and DC Ohm's law. Each displays equations, units and assumptions. These are educational preliminary tools, not certified engineering design verification.

## GitHub Pages
GitHub Pages is enabled and the repository's Pages build/deploy pipeline has successfully published the `main` branch. The site is available at:
https://wandabarangel-max.github.io/barangel-forge/

The redundant custom Pages workflow was removed because it attempted to configure Pages on every push and failed with an integration-permission error. GitHub's managed Pages pipeline is the single deployment path.


## barAngel Personal AI Forge

A new **AI Studio & Film Factory** workspace has been added to the website. It includes a balanced video-model registry led by MiniMax H3, a FreeVideo runtime option, a hosted-only Seedance 2.0 comparison, film-plan controls, ComfyUI shot-workflow submission, and a Kaggle Research Centre guide. Kaggle is reserved for notebook research, datasets, model evaluation and permitted artifacts—not always-on inference hosting. The backend starter in [ai-forge/](ai-forge/README.md) supports film planning, ComfyUI workflow routing, model metadata and optional bearer-token protection. The existing 3D Studio, original 30-minute procedural film, Code Lab, engineering tools and MCP features remain in place. Read [AI Studio integration](ai-forge/AI_STUDIO_INTEGRATION.md) before connecting a GPU host.
