# WS-B — Lumi Browser Runtime and Assets

Date: 2027-01-02  
Status: IMMUTABLE SOURCE CANDIDATES IDENTIFIED / AUTOMATED ASSET ACQUISITION ADDED / BROWSER ACCEPTANCE OPEN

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

## Additional immutable source review — 2027-01-02

The exact Lumi source tree at `26e254d5d1d6850a6137976f9b926822f518d5ae` places the authoritative asset manifests at:
- `packages/h5p-server/src/playerAssetList.json` (blob `c7594151941b62cd4440950386fc2a14d814d87f`)
- `packages/h5p-server/src/editorAssetList.json` (blob `94f07dbb73a81e44632d7f67bdf2ec95463e17fa`)

The manifests were fetched and reviewed. Player requires the Core jQuery/H5P runtime, event dispatcher, xAPI, content type, confirmation/action bar, request queue, tooltip and Core CSS. Editor adds the editor framework, English language, Hub client, semantic/form widgets, CKEditor and editor CSS.

Pinned Core source:
- Repository: `h5p/h5p-php-library`
- Immutable ref: `2aeb0b83fa603e331381b3a6b8bf42c3773ba140`
- Packagist version: `1.28.0`
- License metadata: GPL-3.0.

Editor source candidate:
- Repository: `h5p/h5p-editor-php-library`
- Immutable candidate ref: `ae7fdd2f9d230ee4a47859a08f1de8641a26bdaa` (upstream commit reviewed; no matching numbered release tag was established).
- The current `composer.json` reports GPL-3.0 while the repository README states MIT for code and Apache-2.0 for Open Sans. This is an unresolved provenance/licensing conflict; do not treat it as legal clearance.
- Compatibility of this editor candidate with Core API 1.28 and Lumi 11.0.46 remains unverified until real browser execution.

An automated acquisition/verification pipeline is being added to CI. It downloads both archives by immutable commit, checks every path required by the pinned Lumi player/editor asset lists, hashes every staged file and emits a provenance manifest. The resulting bundle is a short-retention CI artifact for local synthetic PoC only; it is not committed as binary content and is not approved for redistribution.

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


## Browser bundle resolution — UMD entry versus browser bundle (2027-01-02)

The first Playwright run confirmed the server HTML and static route load, but the npm package's `main` UMD entry is a small module wrapper rather than a self-contained browser bundle; it did not expose `defineElements` on `window`. The CI harness now bundles the pinned ES2015 entry using webpack from the hash-pinned H5P.Components build-tool dependency tree, emits an IIFE with the explicit global `H5PWebComponents`, records the output size/hash in the build log, and serves that exact bundle to Chromium. This is a harness packaging correction, not a change to Lumi source. Browser acceptance remains OPEN until Playwright completes the entire authoring/player flow.


## Browser bundle output directory correction (2027-01-02)

The first webpack bundle attempt failed because `output.clean: true` was configured with output path `/tmp`, which caused webpack to scan/clean the shared runner temp root and encounter protected systemd-private directories. The output is now isolated to `/tmp/cadas-h5p-webcomponents/`; cleanup is constrained to that dedicated generated-artifact directory. No runner/system directories are touched.


## Browser authoring UI — content-type chooser (2027-01-02)

The browser-loadable Web Components bundle now executes in Chromium and the H5P editor renders its real content-type selector. The first browser attempt timed out because the test waited for `editorloaded` before choosing a content type; for a new `content-id="new"`, Lumi first displays the content-type chooser and only initializes the editor after the author selects a library. The Playwright flow now selects the installed MultiChoice type through the visible Details/Use UI before waiting for editorloaded. This preserves a real Create flow rather than bypassing the selector.
