# WS-C — CADAS-Owned H5P Server Adapter

Date: 2027-01-02  
Status: API/ROUTE DISCOVERY PASS / IMPLEMENTATION NOT STARTED

## Exact source reviewed
Lumi upstream `v11.0.46`:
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

## Adapter design constraints
- Local-only synthetic identity for initial PoC.
- Server-side content ID mapping and authorization.
- Explicit allowlist of routes required by selected activity/editor.
- Request body, content IDs, library names, filenames, range headers, file sizes and response streams validated.
- Range requests must be preserved for content/temp-file routes where required.
- No use of `LaissezFairePermissionSystem` for anything beyond isolated synthetic tests.
- Local filesystem adapters are test-only; no Production DB/cloud storage changes.
- Review `h5p-express@11.0.46` before deciding whether it is safer/smaller than a CADAS-owned HTTP route layer. Do not add it blindly.

## Implementation not yet done
No HTTP server, route handler, browser harness, real storage binding, or endpoint integration test is claimed. This workstream has completed source/API discovery only.

## Next actions
1. Inspect full constructor/options contracts and the exact save method signature from v11.0.46 types.
2. Enumerate route methods needed by the Multiple Choice editor and player.
3. Implement local test-only server and route handlers.
4. Add positive, malformed-input, authorization, range and missing-file tests.
5. Connect the callback bridge and run browser tests after WS-B/WS-D dependencies are available.

## Acceptance
Local HTTP integration tests and browser callbacks pass using synthetic content; authorization and negative cases pass. No Production persistence or deployment is implied.
