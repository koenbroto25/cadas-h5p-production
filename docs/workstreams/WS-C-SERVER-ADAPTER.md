# WS-C — CADAS-Owned H5P Server Adapter

Date: 2027-01-02  
Status: LOCAL LUMI RUNTIME FACTORY PASS / HTTP BOUNDARY AND CALLBACK CONTRACT TESTED / REAL H5P CONTENT FLOW OPEN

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

## Paket 2 — HTTP integration and callback contract evidence (2027-01-02)

### Implemented
- `test/lumi/local-runtime-http.integration.test.mjs` calls the real `createLocalLumiRuntime()` factory, which composes actual Lumi editor/player instances and the official `h5pAjaxExpressRouter`.
- Covered HTTP scenarios: new editor model, safe 404 for unknown content, malformed save payload rejection, official AJAX router mount probe, and browser identity headers ignored in favor of server-owned synthetic identity.
- Fixed existing editor model mapping in `src/lumi/server-api.mjs`. The pinned Lumi `getContent()` contract is `{ h5p, library, params: { metadata, params } }`; the Web Component expects top-level `library`, `metadata`, and content `params`. The adapter now returns that exact shape.
- Added `test/lumi/server-api.test.mjs` for existing editor model shape, new editor model behavior, and save callback forwarding of library string, metadata and parameters.

### CI evidence
- CI #89 SUCCESS, run `53290433473`, exact SHA `5c7a761d1ece631c9692ce445fb816a6edcd915c`: real Lumi runtime HTTP integration tests and consuming dependency checks passed.
- CI #91 SUCCESS, run `53291941966`, exact SHA `f030c7de68e04351a4de686abefdca888a8c2180`: server API contract tests, syntax/baseline suite and consuming dependency checks passed.
- Roadmap update CI #92: run `53292016071`, commit `e047c14f3d1f960e1de1ea74ac80ca71d174625f`; repository test, consuming graph and evidence commit jobs completed successfully.

### Paket 2 assessment
**PARTIAL PASS.** Real Lumi runtime HTTP and callback/model contract tests pass. This does not prove a successful real H5P package save/reload, populated player execution, content/temp file streaming or complete browser AJAX flow. Current test Core/Editor directories are empty and no valid synthetic H5P library archive is present. Those acceptance items remain dependent on WS-B asset closure and WS-D library archive closure.

## Remaining WS-C work — Paket 2
1. Supply verified pinned Core/Editor assets and a genuine synthetic H5P library fixture from the separate WS-B/WS-D workstreams.
2. Test create model, save new content, reload existing content, player model and official AJAX routes against the real editor/player objects.
3. Verify content/library/temp-file route behavior, byte ranges, permission denials, malformed requests and missing files.
4. Run browser E2E only after actual libraries and assets are available.
5. Test persistence across a fresh server process using the same data root.

## Acceptance
Local HTTP integration tests and browser callbacks pass using synthetic content; authorization and negative cases pass. No Production persistence or deployment is implied.


## Paket 3 — Real HTTP package upload and process restart harness (2027-01-02)

A DB-free CI integration harness is being added against the exact Lumi 11.0.46 runtime, pinned Core/Editor asset artifact and verified synthetic MultiChoice package. It starts a real Node server process, then exercises:
- Official POST /h5p/ajax?action=library-upload with the synthetic .h5p package, invoking Lumi uploadPackage and library installation.
- Official AJAX library metadata lookup and library-file delivery.
- Real /api/editor create/save, existing-content editor reload and player model retrieval.
- Official multipart POST /h5p/ajax?action=files and temporary-file HTTP byte-range response.
- Content-file HTTP byte-range response using Lumi content storage.
- Server process A shutdown, process B startup on the same local data root, and editor/player reload equality checks.

The test uses synthetic content and temporary local filesystem storage. The test-only fixture-writing endpoint exists only in scripts/start-local-lumi-test-server.mjs; it is not part of the application adapter. Acceptance remains OPEN until this exact-SHA integration job reaches SUCCESS. This is not a browser Create → Play test and does not prove production persistence.


## Real HTTP test finding — package upload allowlist (2027-01-02)

The first real Lumi upload attempt reached the official `uploadPackage` validator and was rejected with `not-in-whitelist` findings. This is useful integration evidence: the request reached Lumi's actual package-validation path, but no upload/save/restart PASS is claimed.

Source archive inspection identified non-runtime documentation/build files in the `H5P.Components` source archive and raster image sprites in the official `jQuery.ui` package. The fixture builder now excludes repository documentation/build metadata while preserving runtime assets. The local synthetic runtime extends Lumi's default library file allowlist only with `png gif`, required by the pinned jQuery UI image sprites. Package validation remains active; this does not relax HTML/JS validation or production security controls. The integration test rebuilds the fixture from hash-verified source archives before upload.


## WS-D fixture build closure — H5P.Components compiled assets (2027-01-02)

The next real-upload validation exposed two exact missing paths in the pinned H5P.Components library metadata: \`dist/h5p-components.js\` and \`dist/h5p-components.css\`. They are not present in the upstream source archive because the repository commits source and expects its webpack build to produce the preloaded runtime files.

The deterministic fixture build now:
1. Extracts the exact hash-verified H5P.Components source archive from WS-D.
2. Installs its own committed package-lock with \`npm ci\`.
3. Runs the upstream \`npm run build\` command.
4. Injects only the two required build outputs into the H5P package.
5. Records source commit, command, bytes and SHA-256 for both derived assets in package evidence.

No placeholder/stub assets are introduced. The package upload/restart acceptance remains OPEN until the next real HTTP integration run passes.


## Paket 3 — Official package upload passes; save payload fixture corrected (2027-01-02)

The latest real HTTP run passed:
- Pinned Core/Editor acquisition and asset-path verification.
- H5P.Components build from its immutable source archive.
- Deterministic fixture rebuild.
- Official Lumi `library-upload` action (the actual synthetic MultiChoice package was accepted and its library closure installed).
- Official AJAX library metadata lookup.

The next assertion reached the CADAS save endpoint but returned 500 because the integration test incorrectly read the main library identifier from `content/content.json`. In the H5P package contract, the main library is `h5p.json.mainLibrary`; `content/content.json` contains metadata and parameters. The test now uses the correct authoritative field. This is a test fixture correction, not a server validation bypass. Save/reload/player/range/restart remain OPEN until a passing exact-SHA run.


## Paket 3 — H5P main-library identifier contract corrected (2027-01-02)

The official upload action now succeeds, and the real save endpoint is reached. The next integration failure showed that `h5p.json.mainLibrary` contains only the machine name (for example `H5P.MultiChoice`), while Lumi's save API requires the full ubername including major/minor version. The integration test now derives the exact ubername from the matching `preloadedDependencies` entry. No version is guessed or hardcoded. Save/reload/player/range/restart remain OPEN pending the next exact-SHA CI result.


## Paket 3 — Save payload aligned to actual .h5p content contract (2027-01-02)

The package's `content/content.json` includes the full H5P library ubername (for this fixture, `H5P.MultiChoice 1.16`). The test now uses that exact value rather than reconstructing it from `h5p.json`. The latest run passed package upload and library installation but the real save callback still returned an internal error; the test-only server now emits the underlying Lumi save exception to CI diagnostics while preserving the generic HTTP error sent to clients. Save acceptance remains OPEN.


## Paket 3 — Lumi filesystem numeric content ID contract (2027-01-02)

Pinned Lumi 11.0.46 FileContentStorage.createContentId() returns a numeric ContentId (random integer). The CADAS Web Component callback contract requires a string content ID. The adapter now accepts a safe integer from Lumi and normalizes it to a decimal string at the API boundary; route validation explicitly permits 1–10 digit numeric IDs while retaining the existing bounded opaque-ID pattern for future stores. A regression test covers numeric-to-string normalization. This fixes the actual mismatch without changing Lumi storage or trusting a browser-supplied ID.
