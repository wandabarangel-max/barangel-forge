# barAngel Forge — Workbench expansion

## Direction
barAngel Forge is intended to become a browser-first engineering and creative workstation, with a touch-optimised Android experience. This branch preserves the existing static/PWA foundation while improving the visual system and resource discovery.

## Existing capabilities confirmed in the repository
- Three.js viewport with object creation, transforms, camera orbit and scene selection.
- Basic procedural shapes, gears, shafts, pipes, terrain, water, trees, houses and a simple figure.
- GLB/FBX/STL import; GLB/STL export.
- Keyframe playback and canvas video recording.
- Python via Pyodide in a worker; JavaScript in a worker; C/C++ through Wandbox.
- AI provider adapters for Gemini, Claude and OpenAI-compatible chat completions.
- Structured AI scene commands; commands are data, not executable JavaScript.
- Engine, gear-train and beam teaching challenges.
- Blender cloud workshop instructions and resource links.

## Workbench experience to build
Each lab should converge on the same four-pane pattern:
1. **Brief / AI copilot** — prompt, model/provider choice, project context, approval before changes.
2. **Code and parameters** — editor, file tree, language/tool selector, diagnostics.
3. **Preview / viewport** — interactive scene, simulation or rendered result.
4. **Terminal / timeline** — logs, test output, animation tracks, playback and export.

The web layout should use resizable panes on desktop and stacked, switchable panels on phones. The preview must remain visible while editing. The AI assistant should be able to read the active project, propose edits, explain diffs, run approved tools and show the result. Do not expose provider secrets in client code.

## Code-to-character-to-video pipeline
1. Import or create a character (GLB/FBX with skeleton and animation clips).
2. Select a rig, animation clip, or procedural control rig.
3. Write a timeline script using named actors, keyframes, paths, camera and scene events.
4. Convert the script into validated animation data (not arbitrary code execution in the renderer).
5. Preview and scrub the result in the viewport.
6. Render frames or capture the scene; encode a downloadable video with a browser encoder or a render worker.
7. Preserve the script, source assets, animation data and render settings in the project.

The current app only partially implements this pipeline: imported GLB/FBX clips can play, keyframes can animate objects, and the Studio canvas can be recorded. It does not yet provide a character rig editor, code-to-motion DSL, multi-track timeline, audio, deterministic offline rendering or a robust project asset bundle.

## AI integration and security
- Support provider adapters for OpenAI, Anthropic and Google Gemini, plus local/OpenAI-compatible endpoints.
- Keep keys in a secure backend or user-controlled local vault; do not commit keys or embed server secrets in static JS.
- Use structured tool schemas, explicit user approval for scene edits, rate limits, timeouts, usage visibility and audit logs.
- Provider model identifiers must be configurable; never hardcode a model name as a permanent truth.

## Engineering quality gates
- Label educational estimates separately from validated solvers.
- Store units, coordinate systems, solver assumptions, input ranges and provenance with every result.
- Validate generated commands and project files against schemas.
- Add tests for save/load, imported assets, animation playback, command validation and mobile rendering.
- Keep WebGL as the compatibility baseline; add WebGPU progressively with a fallback path.

## Resource catalogue
The Tools area now groups 50+ external learning and creation resources by task. These are external links, not claims that every tool is embedded or API-integrated into Forge. Check each resource's licence, terms and current free-tier limits before using it in a commercial project.
