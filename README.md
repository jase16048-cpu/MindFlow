# SPINDLE

Visual canvas for connected thoughts. No build step: open `index.html` in a browser
(or serve the folder with any static server, e.g. `npx serve .`).

## Layout

```
index.html            markup only
css/                  base → landing → app-shell → canvas → inspector → overlays → profile → controls → theme-light → responsive
js/
  core/               config, i18n (ru/en dictionaries + t()), theme, utils, shared state
  data/               folders, IndexedDB storage, autosave/persistence, undo, backup import/export
  canvas/             graph CRUD, node sizing, camera, rendering, pointer/keyboard interactions
  ui/                 shell, projects/tabs, auth, profile, tour, attachments, inspector, AI hints
  controls.js         button/input wiring
  landing.js          draggable hero nodes
  main.js             boot() — loads projects, then wires everything up
```

## Important: script order matters

These are classic scripts sharing one global scope (the original code was one big closure).
The `<script>` order in `index.html` is the dependency order — don't reorder it.
Everything that needs the project list (loaded asynchronously from IndexedDB) runs inside `boot()`.
