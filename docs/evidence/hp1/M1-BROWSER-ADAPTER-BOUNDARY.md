# M1 browser adapter boundary — 2027-01-02

Status: **CALLBACK CONTRACT IMPLEMENTED AND UNIT-TESTED; REAL BROWSER RENDER NOT YET PROVEN**

## Why an adapter is required

Lumi's h5p-webcomponents do not create a server. They require:
- a backend callback returning an editor/player model,
- a save callback for editor content,
- all H5P core AJAX endpoints and static H5P core/editor assets.

References:
- https://docs.lumi.education/npm-packages/h5p-webcomponents
- https://docs.lumi.education/usage/architecture
- https://docs.lumi.education/usage/integrating
- https://docs.lumi.education/usage/rest

## CADAS-owned callback bridge

`src/lumi/webcomponent-adapter.mjs` implements the narrow callback contract expected by Lumi:
- new-content editor load (undefined ID / "new"),
- existing editor model load with server authorization hook,
- player model load with server authorization hook,
- save payload shape validation and server-assigned content ID validation,
- explicit mounting of editor/player callbacks on registered custom elements.

The bridge is deliberately framework-agnostic. It does not pretend to implement the H5P server, H5P AJAX routes, core asset delivery, user authentication, persistent storage, or authorization policy. The injected `api` and `authorizeContentId` must be implemented by a trusted server adapter. Browser input is never the authority for identity or permissions.

## Unit evidence

Node tests cover new content, existing content, authorization hook, save payload, server-assigned IDs, malformed IDs, and element mounting. These tests validate the callback contract only. They do not execute a browser custom element, load H5P core/editor JavaScript, render an activity, or prove actual save/reload/play behavior.

## Next integration work required before M1-D exit

1. Implement server runtime around the pinned h5p-server APIs and supported storage adapters.
2. Provide the complete H5P AJAX endpoints (review whether to add the exact 11.0.46 h5p-express package or implement equivalent endpoints; do not import upstream demo stack wholesale).
3. Obtain and hash-pin official H5P Core and Editor assets; verify source/license/provenance. No arbitrary downloads or unpinned runtime assets.
4. Stage immutable, licensed Multiple Choice library archive and all runtime/editor dependency archives.
5. Start the server and run browser E2E in an isolated local test origin; verify editor/player render, create/save, reload, preview/play, callback errors, and negative authorization.
6. Complete GPL-3.0-or-later distribution review before any redistribution decision.

M1 remains open until these gates are evidenced. No learner delivery or production readiness is implied.
