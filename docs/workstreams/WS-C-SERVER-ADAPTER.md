# WS-C — CADAS-Owned H5P Server Adapter

Date: 2027-01-02  
Status: OFFICIAL LUMI EXPRESS ADAPTER SELECTED / LOCAL INTEGRATION NOT IMPLEMENTED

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

## Implementation not yet done

The exact `H5PEditor.saveOrUpdateContentReturnMetaData(contentId, parameters, metadata, mainLibraryUbername, user)` signature was confirmed in v11.0.46 source. `H5PEditor.render(contentId, language, user)` and `getContent(contentId, user)` are the two calls that must be combined for an existing-content editor model; new content uses an undefined content ID. `H5PPlayer.render(contentId, actingUser, options?)` supplies the player model when a model-returning renderer is configured.

The official `h5p-express` adapter expects server-populated `req.user` and `req.t`; the local harness must inject a fixed synthetic user and never accept browser-provided identity. The adapter defaults to a permissive permission system if the editor is constructed without one, so production authorization is not satisfied by simply mounting the router.
No HTTP server, route handler, browser harness, real storage binding, or endpoint integration test is claimed. This workstream has completed source/API discovery only.

## Next actions
1. Implement the local-only Express harness with `H5P.fs`, H5PEditor/H5PPlayer model renderers and the official `h5p-express` router.
2. Add server-owned synthetic identity, explicit local permissions, and Web Component editor/player model and save endpoints.
3. Add HTTP integration tests for create/load/save/player, authorization, malformed input, ranges and missing files.
4. Add positive, malformed-input, authorization, range and missing-file tests.
5. Connect the callback bridge and run browser tests after WS-B/WS-D dependencies are available.

## Acceptance
Local HTTP integration tests and browser callbacks pass using synthetic content; authorization and negative cases pass. No Production persistence or deployment is implied.
