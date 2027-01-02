# WS-B — Lumi Browser Runtime and Assets

Date: 2027-01-02  
Status: LUMI SOURCE + ASSET LISTS PINNED / CORE-EDITOR ARCHIVES AND BROWSER EXECUTION OPEN

## Exact source reviewed
Lumi upstream repository tag `v11.0.46` (annotated tag peeled to immutable commit `26e254d5d1d6850a6137976f9b926822f518d5ae`):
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

## Asset manifest identified

Exact `editorAssetList.json` and `playerAssetList.json` were reviewed from the pinned Lumi source. Player Core requires `js/jquery.js`, `js/h5p.js`, event dispatcher, xAPI event/API, content type, confirmation dialog, action bar, request queue and tooltip scripts, plus the listed Core CSS. Editor additionally requires the editor framework scripts, English language file, Hub client, semantic/form widgets, CKEditor, cropper, date picker and editor CSS. The manifests are retained upstream; no files have yet been staged into this repository.

Core API target is 1.28. The official `h5p/h5p-php-library` tag `1.28.0` resolves to `2aeb0b83fa603e331381b3a6b8bf42c3773ba140` (GPL-3.0). The H5P editor PHP library repository currently exposes source but no verified matching 1.28 release tag in this review; its asset archive and compatible immutable ref remain OPEN. The Lumi `h5p-editor-php-library` assets are a separate package and must not be confused with the Node package's own editor asset list.

## Current limitation
This source/API review is not a browser test. Core and Editor runtime asset files are not yet pinned as a complete immutable, licensed asset set. Browser component entry resolution in CI does not render an activity.

## Next actions
1. Resolve a compatible immutable H5P Editor PHP library ref/release matching Core API 1.28.
2. Stage exact Core and Editor asset bundles and compute SHA-256 for every archive/file.
3. Review asset licenses/notices and verify no mutable CDN dependency is introduced.
4. Add local browser harness only after WS-C provides required server routes and WS-D supplies a valid content type.
5. Verify editorloaded/saved/save-error and player initialized/xAPI plus load/save failure behavior.

## Acceptance
Real browser execution with CADAS adapter and synthetic activity, plus immutable asset hash/provenance/license manifest. No browser PASS is claimed in this report.
