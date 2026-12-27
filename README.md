# barAngel Forge

A phone-friendly 3D engineering, invention, world-building and animation studio. The current foundation is a static PWA with no application server or build step.

## Current features
- **3D Studio:** procedural shapes, gears, shafts, terrain, water, figures, transforms, camera orbit and scene selection.
- **Animation and video:** object keyframes, playback, imported GLB/FBX animation clips and browser canvas recording.
- **AI assistant:** Claude, ChatGPT/OpenAI and Google Gemini provider adapters; free copy/paste workflow or direct API-key mode.
- **Code Lab:** Python via Pyodide worker, JavaScript in a worker, C/C++ through Wandbox, lessons and a terminal.
- **Code-to-scene:** Python and JavaScript can create Forge objects, set spin and keyframes, then preview the generated scene in Studio.
- **Engineering labs:** engine, gear-train and beam teaching challenges.
- **Blender workshop:** GitHub Codespaces setup for Blender, FreeCAD, OpenSCAD, Godot and compilers.
- **Resource library:** grouped links for CAD, simulation, robotics, characters, animation, rendering, AI and study.

## Run locally
```bash
python3 -m http.server
```
Open http://localhost:8000.

## Code-to-animation example (Python)
```python
import forge
forge.add("figure", "hero", position=[0, 0, 0])
forge.keyframe("hero", 0, [0, 0, 0], [0, 0, 0])
forge.keyframe("hero", 2, [3, 0, 0], [0, 180, 0])
``
Run it, open Studio, press Play, then Record video. To animate a real character, import a rigged GLB or FBX containing animation clips.

## Important current limitations
This is an incremental foundation, not yet a full professional CAD/film-production suite:
- The procedural figure is a simple placeholder, not a skeletal character rig.
- A multi-track timeline, character rig editor, motion-capture editor, audio timeline and deterministic frame renderer are not yet implemented.
- Current browser video capture records the Studio canvas; it is not a full render farm.
- Engineering challenge calculations are educational models, not certified engineering solvers.
- Direct provider API calls run from the browser. Do not use this mode with sensitive keys or shared devices; a secure backend/proxy is needed for production use.
- Resource links point to external tools. They are not all embedded or API-integrated in Forge.

See [WORKBENCH_ARCHITECTURE.md](WORKBENCH_ARCHITECTURE.md) for the intended unified lab architecture and staged code-to-video workflow.

Never commit API keys. three.js (MIT) is vendored in `vendor/three`; Pyodide (MPL-2.0) is vendored in `vendor/pyodide`.
