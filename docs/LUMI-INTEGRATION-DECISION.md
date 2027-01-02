# Lumi Consuming Integration Decision — HP1

Date: 2027-01-02  
Status: **PROVISIONAL PACKAGE SELECTION — HP1 IN PROGRESS**  
Authority: [docs/ROADMAP.md](ROADMAP.md)

## Decision

Use one coherent Lumi release line, exact version **11.0.46**, as the first consuming-application candidate. The P0 audit covers this exact nine-package candidate; it does not cover 11.0.47 observed in the separate upstream laptop demo.

The initial direct runtime package set is:

| Package | Exact version | Decision | Reason |
|---|---:|---|---|
| `@lumieducation/h5p-server` | `11.0.46` | Include | Core server-side editor/player/library services; required by the Web Components integration |
| `@lumieducation/h5p-webcomponents` | `11.0.46` | Include | Provides browser editor and player components and callback interfaces |
| `@lumieducation/h5p-react` | `11.0.46` | Defer | Wrapper around Web Components; adds React coupling and is not required for the initial integration |
| `@lumieducation/h5p-express` | `11.0.46` | Defer | Express integration package; CADAS must first implement and review its own HTTP adapter |
| `@lumieducation/h5p-mongos3` | `11.0.46` | Exclude initially | MongoDB/S3 adapter is not aligned with provider-neutral, no-provisioning design |
| `@lumieducation/h5p-redis-lock` | `11.0.46` | Exclude initially | Redis service has not been justified or approved |
| `@lumieducation/h5p-html-exporter` | `11.0.46` | Defer | Not required for the first editor/player vertical slice |
| `@lumieducation/h5p-svg-sanitizer` | `11.0.46` | Defer pending API review | Establish whether the server already supplies the required sanitization path and whether direct use is appropriate |
| `@lumieducation/h5p-clamav-scanner` | `11.0.46` | Defer | Requires external scanning service; not a prerequisite for local editor integration |

This is a narrow candidate selection, not a claim that integration is complete. The exact consuming graph is committed in package-lock.json; CI #54 passed on exact SHA 6e19936557f8570dec0b81f6e1dd8bc56c8d892a.

## Source/API findings

The upstream `h5p-server` README explicitly says it is not a standalone server. An application implementation must expose HTTP endpoints, persist data, and call maintenance functions.

The upstream `h5p-webcomponents` README states that editor/player components require a custom H5P server exposing:
- content data needed for player and editor;
- save-content endpoint;
- H5P core AJAX endpoints.

The documented browser integration uses:
- `H5PPlayerComponent` and `H5PEditorComponent`;
- `loadContentCallback` for editor/player data;
- `saveContentCallback` for editor persistence;
- `editorloaded`, `saved`, and `save-error` events;
- editor `save()` method.

For a new item, the Web Component uses content ID `new`; the first save callback may receive an undefined content ID. CADAS must assign and validate its own stable content identity and must not trust a browser-generated ID.

References:
- [Lumi h5p-server 11.0.46 README](https://github.com/Lumieducation/H5P-Nodejs-library/blob/v11.0.46/packages/h5p-server/README.md)
- [Lumi h5p-webcomponents 11.0.46 README](https://github.com/Lumieducation/H5P-Nodejs-library/blob/v11.0.46/packages/h5p-webcomponents/README.md)
- [Lumi h5p-server 11.0.46 package manifest](https://github.com/Lumieducation/H5P-Nodejs-library/blob/v11.0.46/packages/h5p-server/package.json)
- [Lumi h5p-webcomponents 11.0.46 package manifest](https://github.com/Lumieducation/H5P-Nodejs-library/blob/v11.0.46/packages/h5p-webcomponents/package.json)

## CADAS adapter boundary

The first implementation must isolate Lumi APIs behind CADAS-owned modules. Do not expose Lumi-specific models directly as permanent CADAS domain contracts.

Required backend responsibilities:
1. Configure H5P editor/player services with explicit adapters.
2. Expose bounded editor-model, player-model, save, and required core AJAX routes.
3. Map CADAS content IDs to Lumi internal identifiers server-side.
4. Validate and normalize all editor save payloads server-side.
5. Route package/library writes through the existing package validator and storage contract; never execute imported content during validation.
6. Persist new content as a draft and create immutable version records only after successful validation.
7. Keep synthetic identity/local-only operation for the first PoC.
8. Keep learner delivery disabled until HP7 isolated-origin controls pass.

Browser responsibilities:
1. Register only the required H5P editor/player Web Components.
2. Supply authenticated, server-authorized callbacks; do not embed service credentials.
3. Disable save until editor initialization completes.
4. Surface save errors and retry safely.
5. Reload by CADAS content ID after save; verify actual readback rather than trusting editor local state.

## HP1 evidence and remaining blockers

Completed bounded evidence:
- Exact consuming package.json and package-lock.json pin both direct Lumi packages to 11.0.46 and override underscore to 1.13.8.
- CI #53 and #54 completed SUCCESS on their exact SHAs; clean dependency install, actual-graph npm audit (0 findings), CycloneDX 1.5 SBOM (107 components), server dynamic import, and Web Components entry resolution succeeded.
- docs/evidence/hp1 contains audit and SBOM evidence. The old registry/lockfile blocker is resolved.
- The generated SBOM listed esprima@1.2.5 as UNKNOWN. Its exact upstream tag contains LICENSE.BSD with two-clause BSD terms; see LICENSE-AND-INSTALL-REVIEW.md. Preserve its notice and disclaimer.
- The committed lockfile has no dependency entries marked hasInstallScript; root package.json has no preinstall/install/postinstall/prepare hooks. CI is being changed to assert these facts and run ordinary npm ci without --ignore-scripts.

Remaining blockers:
- GPL-3.0-or-later obligations for both direct Lumi packages require distribution/combination review. The technical inventory is not a legal opinion.
- Execute the actual Web Components in a browser with a compatible H5P server. Browser-entry resolution is not browser execution. The upstream README requires a custom H5P server providing editor/player data, save endpoint and H5P core AJAX endpoints; M1-D therefore depends on the minimal CADAS-owned server adapter foundation from HP2.
- Pin and stage actual H5P library package artifacts and the full editor/runtime dependency closure for the selected content type. Metadata-only references are not installable libraries.

Do not mark HP1 PASS until license/advisory review, ordinary clean install CI, browser execution and adapter integration evidence are complete.

## Explicit exclusions

No Express server adoption by default, MongoDB, Redis, S3, ClamAV, cloud provisioning, Neon changes, deployment, secrets, or learner playback are authorized by this decision.
