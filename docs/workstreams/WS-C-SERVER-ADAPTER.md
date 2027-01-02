# WS-C — CADAS-Owned H5P Server Adapter

Date: 2027-01-02  
Status: LOCAL LUMI RUNTIME FACTORY IMPLEMENTED AND CONSTRUCTION-TESTED / HTTP REAL-CONTENT INTEGRATION OPEN

## Exact source reviewed
Lumi upstream `v11.0.46`, peeled commit `26e254d5d1d6850a6137976f9b926822f518d5ae`:
- `packages/h5p-server/src/index.ts`
- `packages/h5p-server/src/H5PAjaxEndpoint.ts`
- `packages/h5p-server/src/H5PEditor.ts`
- `packages/h5p-server/src/H5PPlayer.ts`
- `packages/h5p-server/src/implementation/fs/index.ts`

The server package exports `H5PEditor`, `H5PPlayer`, `H5PAjaxEndpoint`, filesystem implementations and storage interfaces. Its upstream README explicitly requires a CADAS-owned HTTP implementation and persistence.

## Minimum route families discovered
The exact `H5PAjaxEndpoint` source maps H5P client calls to methods including:
- GET AJAX actions for content type cache, content hub metadata and library metadata.
- GET content parameters for editor loading.
- GET content files, with byte-range support.
- GET temporary files, with byte-range support.
- Download/export route support.
- Additional save/upload/user-data and library operations are defined by the same endpoint class and must be enumerated against the selected editor/library features before route implementation.

Server renderer contracts:
- `H5PPlayer.render(contentId, actingUser, ...)` can return a player model when configured with a renderer that returns the model.
- `H5PEditor.render(...)` and `H5PEditor.getContent(...)` are combined for editor model response.
- Save callback should call `H5PEditor.saveOrUpdateContentReturnMetaData(...)` and return server-assigned contentId and metadata.
- H5P AJAX methods expect an injected server-side `IUser`; browser identity is not authoritative.
- H5P server errors carry HTTP status semantics; route layer must map them safely and avoid leaking internals.

## Adapter selection

Use the official `@lumieducation/h5p-express@11.0.46` package rather than recreating the H5P AJAX controller. Its pinned source package manifest depends on `@lumieducation/h5p-server ^11.0.46` and Express `5.2.1`. The router implements the AJAX/content/library/temp-file/params/download/user-data/finished-data and static Core/Editor asset routes. It does not implement CADAS authoring pages or the custom Web Component load/save endpoints. The adapter package is GPL-3.0-or-later, adding to the existing legal review.

## Adapter design constraints
- Local-only synthetic identity for initial PoC.
- Server-side content ID mapping and authorization.
- Explicit allowlist of routes required by selected activity/editor.
- Request body, content IDs, library names, filenames, range headers, file sizes and response streams validated.
- Range requests must be preserved for content/temp-file routes where required.
- No use of `LaissezFairePermissionSystem` for anything beyond isolated synthetic tests.
- Local filesystem adapters are test-only; no Production DB/cloud storage changes.
- Review `h5p-express@11.0.46` before deciding whether it is safer/smaller than a CADAS-owned HTTP route layer. Do not add it blindly.

## Runtime factory — Paket 1

Implemented in `src/lumi/local-runtime.mjs`:
- Creates one local data root with `libraries`, `temporary`, `content` and `user-data` directories.
- Constructs Lumi `H5PConfig`, filesystem-backed editor via exported `fs(...)`, `FileContentUserDataStorage` and a real `H5PPlayer` sharing the editor's library/content storage.
- Disables Content Hub, remote fetching and usage statistics for deterministic local PoC.
- Supplies explicit permission-system methods scoped to the fixed server-owned synthetic user; it does not use Lumi's permissive default.
- Creates the real Lumi API bridge and local HTTP app with Core/Editor paths supplied explicitly by the caller.
- Returns the app, API, config, editor, player, local paths and synthetic user.

The official router import was corrected to the named export `h5pAjaxExpressRouter` from `@lumieducation/h5p-express`. A wrong default import was exposed by the first construction test and fixed before acceptance.

### Paket 1 test evidence
- `test/lumi/local-runtime.test.mjs` creates temporary Core/Editor asset directories and a fresh data root, calls the factory, verifies real editor/player methods and `H5PPlayer` instance, confirms all four storage directories exist, checks local-only configuration, and confirms the HTTP app/API bridge are composed.
- `npm run check` includes `src/lumi/local-runtime.mjs`.
- CI #86 SUCCESS on exact SHA `9276c3a8414b8b0acc47bdab15ead90b151b0aee` (run `53289083779`); repository baseline/PoC tests and Lumi dependency/SBOM job both passed.
- CI #85 FAILED because the new test exposed the default-vs-named router import error. The import was corrected; CI #86 is the passing rerun.
- Paket 1 acceptance is **PASS** for runtime construction/composition only. It does not prove that Core/Editor browser assets are populated, that a real H5P library can be saved/played, or that full HTTP create/edit/save/player/AJAX flows work.

## Remaining WS-C work — Paket 2
1. Supply verified pinned Core/Editor assets and a genuine synthetic H5P library fixture from the separate WS-B/WS-D workstreams.
2. Test create model, save new content, reload existing content, player model and official AJAX routes against the real editor/player objects.
3. Verify content/library/temp-file route behavior, byte ranges, permission denials, malformed requests and missing files.
4. Run browser E2E only after actual libraries and assets are available.
5. Test persistence across a fresh server process using the same data root.

## Acceptance
Local HTTP integration tests and browser callbacks pass using synthetic content; authorization and negative cases pass. No Production persistence or deployment is implied.
