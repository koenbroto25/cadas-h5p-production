# WS-B — Lumi Browser Runtime and Assets

Date: 2027-01-02  
Status: API DISCOVERY PASS / ASSET PINNING AND BROWSER EXECUTION OPEN

## Exact source reviewed
Lumi upstream repository tag `v11.0.46`:
- `packages/h5p-webcomponents/README.md`
- `packages/h5p-webcomponents/src/h5p-editor.ts`
- `packages/h5p-webcomponents/src/h5p-player.ts`
- `packages/h5p-server/src/index.ts`
- `packages/h5p-server/src/H5PAjaxEndpoint.ts`
- package manifests for server and webcomponents

The exact manifests declare both packages version 11.0.46 and GPL-3.0-or-later. The Web Components package exposes `H5PPlayerComponent`, `H5PEditorComponent` and `defineElements`.

## Confirmed browser contract
- Register `h5p-player` and `h5p-editor` custom elements.
- Player requires `loadContentCallback(contentId) -> IPlayerModel`.
- Editor requires `loadContentCallback(contentId?) -> IEditorModel` and `saveContentCallback(contentId?, requestBody) -> {contentId, metadata}`.
- New editor content uses content-id `new`; first save callback receives undefined contentId.
- Editor events: `editorloaded`, `saved`, `save-error`; player events: `initialized`, `xAPI`.
- Editor save is invoked through `save()`.
- Components require custom server endpoints for player/editor data, save and H5P Core AJAX.

## Current limitation
This source/API review is not a browser test. Core and Editor runtime asset files are not yet pinned as a complete immutable, licensed asset set. Browser component entry resolution in CI does not render an activity.

## Next actions
1. Identify exact Core and Editor asset source paths/versions used by the pinned server package.
2. Resolve immutable source commit/release and SHA-256 for each staged asset bundle.
3. Review asset licenses/notices and verify no mutable CDN dependency is introduced.
4. Add local browser harness only after WS-C provides required server routes and WS-D supplies a valid content type.
5. Verify editorloaded/saved/save-error and player initialized/xAPI plus load/save failure behavior.

## Acceptance
Real browser execution with CADAS adapter and synthetic activity, plus immutable asset hash/provenance/license manifest. No browser PASS is claimed in this report.
