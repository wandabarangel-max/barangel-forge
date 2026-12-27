# barAngel Forge — 12-layer system architecture

## Purpose
Forge is a browser-first, touch-optimised engineering and creative workstation. Its architecture is organised into twelve cooperating layers. This is a staged architecture: status labels distinguish working capabilities, foundations and planned expansions. A layer marked planned or foundation is not represented as a completed feature.

## The twelve layers

1. **Experience and navigation** — responsive shell, touch interactions, workspace routing, accessibility and visual design tokens. Current workspaces: Studio, AI, Code, Engines, Blender, Tools and System.
2. **Projects and identity** — project identity, scenes, user preferences, project context and multi-project organisation. Current: local scene autosave and JSON save/open. Planned: a project library and portable asset bundles.
3. **AI orchestration** — provider adapters, prompt context, structured outputs, tool routing, approvals and model selection. Current: Gemini, Claude and OpenAI-compatible provider adapters.
4. **Engineering kernel** — units, coordinate frames, parameter systems, constraints and reusable engineering calculations. Current: procedural parts and teaching challenges. Professional validated solvers remain future work.
5. **Geometry and scene graph** — object hierarchy, transforms, materials, selection, import/export and viewport rendering. Current: Three.js, procedural objects, GLB/FBX/STL import, GLB/STL export.
6. **Simulation and analysis** — mechanical, thermal, fluid and structural models, assumptions, boundary conditions and visual results. Current: engine, gear-train and beam teaching challenges; deeper numerical solvers are planned.
7. **Code and compiler runtime** — Python/Pyodide, JavaScript workers, remote compiler adapters, stdin, diagnostics and safe execution boundaries. Current: local Python/JS plus live Wandbox compiler discovery for supported languages.
8. **Animation and cinema** — actors, keyframes, camera, timeline, audio, rendering and video encoding. Current: object keyframes, imported animation clips and canvas recording; multi-track timeline and deterministic rendering are planned.
9. **Assets and resource intelligence** — models, textures, materials, templates, learning resources, licensing and provenance. Current: grouped resource catalogue and 3D import; indexed asset management is planned.
10. **Agent connectivity** — MCP tools, browser pairing, scene inspection, validated commands, remote agents and collaboration. Current: self-hostable MCP source and browser bridge. Production hosting, shared sessions and OAuth/client-specific authentication are not deployed.
11. **Persistence and version history** — autosave, project bundles, asset references, revision history, recovery and cloud sync. Current: browser autosave and JSON scene export/import; imported asset bundling and cloud sync are planned.
12. **Security, quality and observability** — validation, approval gates, privacy boundaries, tests, performance, diagnostics and monitoring. Current: approval before destructive external commands, static CI checks and explicit capability documentation.

## Cross-layer rules
- Keep the current working workflows available while adding new capabilities.
- Exchange structured, validated project data between layers; do not treat AI output as executable application code.
- Keep user approval for destructive scene changes and external code execution.
- Record units, assumptions and provenance for engineering results. Clearly label teaching estimates versus validated analysis.
- Do not expose API keys or server tokens in committed client code.
- Treat third-party compilers, external resource sites and provider APIs according to their own terms and privacy policies.
- Design desktop workspaces as resizable panes and mobile workspaces as stacked or switchable panels.
- Add automated tests before expanding persistence, import/export or simulation behaviour.

## Release status
The twelve-layer map is an architectural organisation of the existing product and its next stages, not a claim that every planned service is already implemented or hosted. The browser MCP server remains a separately hosted service. Vercel deploys the static Forge frontend; a persistent MCP host with HTTPS/WSS and protected secrets is a separate deployment.
