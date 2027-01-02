# CADAS H5P Production — Master Development Roadmap

**Dokumen otoritatif untuk seluruh engineering, acceptance, status, dan release.**

- Repository: `koenbroto25/cadas-h5p-production`
- Branch: `main` only
- Versi: 1.14
- Tanggal: 2027-01-02
- Status: **IN PROGRESS / NOT PRODUCTION-READY**
- Fokus: authoring H5P CADAS dengan Lumi 11.0.46, bukan menyalin upstream demo.

## 1. Kepemilikan sistem
- H5P Production: authoring H5P, libraries, package validation, preview, immutable versions dan publishing artifacts.
- LES CADAS LMS: identitas, roles, kelas, enrollment, assignment, grade policy dan progres siswa.
- CADAS Material: authoring/pematangan pedagogis.
- Integrasi LMS/material setelah vertical slice lokal berfungsi.

## 2. Guardrails
1. Hanya branch `main`; commit serial dan tunggu CI exact-SHA sampai terminal.
2. Roadmap ini satu-satunya roadmap engineering H5P.
3. Tidak ada Neon Production query/write/migration/seed/schema change tanpa izin eksplisit.
4. Tidak ada Vercel deploy, domain/DNS/TLS change, cloud/object storage/worker provisioning, paid activation atau secret change tanpa izin eksplisit.
5. CI DB-free; no production DB writes.
6. Semua H5P package/library/HTML/JS/media adalah untrusted.
7. Active H5P tidak berjalan di authenticated LMS origin. Delivery fail-closed sampai isolated-origin gate lulus.
8. Jangan meminta genuine Lumi exports sebelum Tutor workflow siap dan disetujui; gunakan synthetic fixtures.
9. Jangan salin upstream node_modules/demo config.
10. Tidak ada PASS tanpa evidence dan CI exact-SHA bila ada code changes.

## 3. Baseline dan CI
- Direct dependencies: `@lumieducation/h5p-server@11.0.46`, `@lumieducation/h5p-webcomponents@11.0.46`; override `underscore@1.13.8`.
- CI #67: SUCCESS, run `53281413495`; ketiga job selesai SUCCESS. Evidence child commit terbaru: `c4f29a1218af09c6026db3aad33df7c924bedeb6`.
- CI #60: SUCCESS pada SHA `8b05dd068cf1ead637f32797e1a18c8b115a571b`.
- CI #61: SUCCESS, run `53277057307`, head SHA `ccf1d874bab160835c69fbd5277ee2ec4b819c8c`; seluruh tiga jobs sukses (consuming graph, repository baseline, evidence commit).
- CI evidence job membuat child commit; current main HEAD setelah run #61: `d43056e915c2fb3fcc07796fa3285a7c2bb36f94`.
- Audit consuming graph: zero reported vulnerabilities; CycloneDX 1.5 SBOM: 107 components. No dependency install lifecycle hooks; normal npm ci passes.
- Two direct Lumi packages GPL-3.0-or-later. Distribution/combination legal decision and notices obligations remain OPEN; this is not legal clearance.
- Adapter `src/lumi/webcomponent-adapter.mjs` is a callback bridge only, not HTTP server, authentication, storage or AJAX implementation.
- Upstream laptop demo (11.0.47) proves only upstream demo feasibility, not CADAS runtime/security/restart persistence.

## 4. Gates

| Gate | Scope | Status | Exit criteria |
|---|---|---|---|
| HP0 | Validator/storage contracts | PARTIAL PoC PASS | Synthetic CI green, limits documented |
| HP1 | Lumi package/runtime | IN PROGRESS | Legal/dependency review, pinned assets, server routes, browser proof |
| HP2 | CADAS server adapter | IN PROGRESS — discovery only | HTTP adapter, editor/player/save/AJAX, browser E2E |
| HP3 | Library management | PARTIAL RESEARCH | Complete immutable archive/dependency/hash/license manifest |
| HP4 | Package interoperability | PARTIAL PoC | Valid package round-trip and adversarial ZIP tests |
| HP5 | Persistence/versioning | PARTIAL PoC | Save/load, fresh-process restart, checksum/conflict tests |
| HP6 | Authoring workflow | NOT STARTED | Draft/validate/review/approve/publish/withdraw and audit |
| HP7 | Isolation/security | BLOCKED | Separate registrable origin, CSP, cookie isolation, grants and abuse tests |
| HP8 | Production acceptance | NOT STARTED | Browser, package, security, legal, performance, recovery, accessibility and runbook |
| Later | Batch/AI authoring | DEFERRED | Only after single activity passes HP1–HP8 |

## 5. Workstreams and execution order

### Parallelism rule
Research, API mapping, license review and test design can proceed in parallel. Code/repository commits are serialized on main; never parallelize commits or skip exact-SHA CI.

### WS-A — License & supply chain (HP1)
**Status:** technical npm graph inventory confirmed; legal distribution decision OPEN.
- Preserve generated SBOM and manual esprima@1.2.5 BSD-2-Clause review.
- Prepare third-party notices for exact shipped npm graph and H5P library artifacts.
- Owner/counsel must decide GPL-3.0-or-later distribution/combination model and corresponding source/notices obligations.
- Re-audit whenever dependency graph changes.
**Exit:** documented distribution decision and obligations for exact shipped graph. No model-generated legal clearance.

### WS-B — Lumi runtime & assets (HP1/HP2)
**Status:** API/source manifests pinned; asset archive hashes and browser execution OPEN.
- Lumi source tag `v11.0.46` peels to commit `26e254d5d1d6850a6137976f9b926822f518d5ae`; editor/player asset-list JSON reviewed at this immutable source.
- Core asset list requires jQuery, H5P core event/xAPI/content/action-bar scripts, request queue and tooltip (player); editor additionally requires editor scripts, CKEditor, Hub client and editor CSS.
- Pin official H5P Core/Editor asset archives to immutable refs and verify hashes/licenses. Core API target 1.28; `h5p-php-library` tag `1.28.0` commit `2aeb0b83fa603e331381b3a6b8bf42c3773ba140`. Editor PHP library release/tag compatibility and archive hash remain unverified.
- Define local browser harness after server routes and valid activity exist.
- Prove editorloaded/saved/save-error and player initialized/xAPI in browser.
**Exit:** browser editor/player runs against CADAS adapter with pinned assets and provenance.

### WS-C — CADAS server adapter (HP2)
**Status:** official adapter selected; local HTTP integration not implemented.
- Preferred adapter: official `@lumieducation/h5p-express@11.0.46`, source in Lumi monorepo tag `v11.0.46` (peeled commit `26e254d5d1d6850a6137976f9b926822f518d5ae`). Its package manifest depends on `@lumieducation/h5p-server ^11.0.46` and Express `5.2.1`.
- Official Express adapter covers AJAX, content/library/temp files, params, download, user data, finished data, and static Core/Editor assets. It does not provide CADAS content CRUD pages or the Web Component editor/player model endpoints.
- Implement local-only integration using exact Lumi 11.0.46 H5PEditor, H5PPlayer and H5PAjaxEndpoint APIs; use official Express router rather than duplicating its AJAX controller.
- Inject trusted synthetic user server-side; browser identity is never authoritative.
- Implement bounded editor/player model, save, AJAX, content/temp file routes required by the selected activity/editor.
- Validate IDs, payloads, filenames, ranges, file sizes and errors; preserve range responses.
- Evaluate h5p-express@11.0.46 only after API/dependency/license review; do not add blindly.
- Local filesystem only for PoC; no Production DB/cloud writes.
**Exit:** HTTP integration tests, authorization/negative tests and browser callback integration pass.

### WS-D — Multiple Choice library closure (HP3/HP4)
**Status:** root + eight dependency source commits pinned in the detailed WS-D evidence; archive closure and compatibility OPEN. The broader source candidate set also includes FontAwesome and jQuery.ui, whose exact archive provenance remains open.
- Root H5P.MultiChoice 1.16.27 source commit: `d9c8cd3077a1728b65802ea037a085d1ec369b66`.
- Dependency source candidates: H5P.JoubelUI 1.3.46 (`d056c368743df6782f86e1800a1ebdcf061e897c`); H5P.Question 1.5.57 (`bd6116ecbb685fd8d33e18eb883d5e16a1140fe5`); H5P.Components 1.0.102 (`af93dd77629d7baa68049d680f5181167b3c763b`); H5P.Transition 1.0.4 (`ee4941848f935d380c4e6be3a718c6e758efd688`); H5P.FontIcons 1.0.6 (`316028634ddcda542ac9f5a8a9eda2b9ad1d22d9`); H5PEditor.RangeList 1.0.13 (`3f8910b290cc5efa6dacbfb081a478524aa3f18d`); H5PEditor.ShowWhen 1.0.9 (`93678737300e084cb9390a691d3e1ad4e793fbaa`).
- All named dependency source candidates now pinned, including FontAwesome 4.5.6 and jQuery.ui 1.10.22; exact archives, compatibility and SHA-256 remain OPEN.
- Candidate source commits are not archive hashes, compatibility certification, or complete provenance.
- Resolve recursive deps, select compatible patch versions, pin archives, SHA-256, license/notices and build synthetic valid/adversarial fixtures.
**Exit:** complete immutable archive manifest and passing round-trip/adversarial tests.

### WS-E — Vertical slice and persistence (HP2/HP5)
After WS-B/C/D: Create → Edit → Save → Reload → Preview → Play, then restart server and read back in a fresh process. Add immutable version/checksum/idempotency/conflict tests.

### WS-F — Workflow and isolation (HP6/HP7)
Implement draft/validate/review/approve/publish/withdraw, audit events and server authorization. Active content remains fail-closed until isolated-origin security passes.

### HP8 — Release acceptance
Exact-SHA CI, browser E2E, valid/adversarial corpus, SBOM/license/advisory review, security, resource limits, recovery, accessibility, runbook and explicit deployment approval.

## 6. Execution report — 2027-01-02

| Workstream | Current evidence | Status | Next |
|---|---|---|---|
| WS-A | 107-component npm SBOM and install-hook inventory reviewed; two GPL direct deps identified | TECHNICAL REVIEW CONFIRMED | Owner/counsel decision; notices |
| WS-B | Exact Lumi 11.0.46 webcomponent and server APIs inspected | API DISCOVERY PASS | Pin Core/Editor assets; browser test |
| WS-C | H5PEditor/H5PPlayer/H5PAjaxEndpoint methods and route contracts inspected | CONTRACT DISCOVERY PASS | Implement local HTTP adapter |
| WS-D | Root and seven dependency source commits/version metadata pinned; recursive edges partially inspected | SOURCE DISCOVERY PARTIAL | Resolve three missing nodes, archives, hashes and licenses |

Detailed evidence:
- `docs/workstreams/WS-A-LICENSE-SUPPLY-CHAIN.md`
- `docs/workstreams/WS-B-LUMI-RUNTIME-ASSETS.md`
- `docs/workstreams/WS-C-SERVER-ADAPTER.md`
- `docs/workstreams/WS-D-MULTIPLE-CHOICE-LIBRARY.md`

## 7. Immediate next execution
1. Resolve exact distributable archives, SHA-256 and compatibility for the complete WS-D graph.
2. Pin WS-B Core/Editor assets.
3. Integrate the official `h5p-express@11.0.46` router in a local-only harness, add server-owned identity/permission adapter and Web Component model/save endpoints; test integration.
4. Join WS-B/C/D for browser Create/Edit/Save/Reload/Preview/Play.
5. Prove restart persistence (WS-E).
6. Complete WS-A owner/counsel decision and notices before any redistribution/release.
7. Implement WS-F; then HP8. No deploy/provisioning without explicit approval.

## 8. Change log
### 1.14 — 2027-01-02
- Reconciled the main-branch evidence after CI #67: run `53281413495` completed SUCCESS across all three jobs; generated evidence child commit `c4f29a1218af09c6026db3aad33df7c924bedeb6`.
- CI #67 validates the consuming Lumi npm graph, repository baseline/PoC tests, and generated lock/SBOM evidence only. It does **not** satisfy WS-D archive closure, WS-B complete Core/Editor asset bundle, WS-C local HTTP integration, browser E2E, or fresh-process restart persistence.
- Corrected WS-D source-count wording; exact H5P library archives and SHA-256 remain unverified. No archive hash may be inferred from a source commit.
- Acceptance status for the requested sequence remains OPEN: steps 1–5 have not been demonstrated end-to-end. Production remains NO-GO.

### 1.13 — 2027-01-02
- CI #65 SUCCESS on SHA `41a51bf58ba7410969b07d1d301de6433c8267c6`.
- Pinned Lumi monorepo tag `v11.0.46` to peeled commit `26e254d5d1d6850a6137976f9b926822f518d5ae`; reviewed exact player/editor asset lists and official `h5p-express@11.0.46` route adapter source.
- Pinned H5P Core API 1.28 source tag `1.28.0` at `2aeb0b83fa603e331381b3a6b8bf42c3773ba140`; editor PHP asset release compatibility remains open.
- WS-C selects official `@lumieducation/h5p-express@11.0.46` rather than handwritten duplicate AJAX routes; no HTTP runtime implementation or browser proof claimed.

### 1.12 — 2027-01-02
- Recorded CI #64 SUCCESS and evidence child HEAD `4625b06b4c49a7cc18d39158b3d1c6c0e79bc1ec`.
- Pinned H5P.FontAwesome 4.5.6 source commit `49f57629864f80d0bc339ccf3b99f172106d20b4` (MIT code + SIL OFL 1.1 font) and jQuery.ui 1.10.22 source commit `3c4d7f373e6a18ca71fdc4be48fa6b062ff2134d` (MIT).
- All named WS-D source nodes now have immutable refs; exact distribution archives, hashes and compatibility tests remain open.

### 1.11 — 2027-01-02
- Recorded CI #63 SUCCESS and its child evidence commit `979e763d927bc61ad527943df0e0559087e2beb1`.
- Added H5PEditor.TableList 1.0.4 source provenance at immutable commit `0309d50fe50b008a2c35e5674b0bbedec1785c7e`; MIT metadata and LICENSE.md verified.
- WS-D remains open: FontAwesome and jQuery.ui provenance, exact archives, SHA-256 and compatibility remain unresolved.

### 1.10 — 2027-01-02
- Recorded CI #62 SUCCESS and its child evidence HEAD.
- Added H5PEditor.ShowWhen 1.0.9 immutable source commit and MIT metadata to WS-D; remaining unresolved nodes are TableList, FontAwesome and jQuery.ui.
- Kept archive SHA-256 and recursive closure explicitly open.

### 1.9 — 2027-01-02
- Recorded CI #61 SUCCESS and evidence child HEAD.
- Extended WS-D source provenance to six dependency candidates and recursive dependency edges; explicitly listed unresolved dependencies and archive/hash/license gaps.
- Updated WS-A–D current status and next execution order.
- Production remains NO-GO.

### 1.8 and earlier
- See Git history for previous roadmap versions and detailed prior evidence.
