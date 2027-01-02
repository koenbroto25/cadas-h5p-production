# CADAS H5P Production — Master Development Roadmap

**Dokumen otoritatif untuk seluruh engineering, acceptance, status, dan release.**

- Repository: `koenbroto25/cadas-h5p-production`
- Branch: `main` only
- Versi: 1.8
- Tanggal: 2027-01-02
- Status: **IN PROGRESS / NOT PRODUCTION-READY**
- Fokus: membangun authoring H5P CADAS dengan Lumi 11.0.46 sebagai engine terintegrasi, bukan menyalin demo upstream.

## 1. Kepemilikan dan batas sistem

- H5P Production memiliki authoring H5P, content libraries, package validation, preview, immutable versions, dan publishing artifacts.
- LES CADAS LMS tetap pemilik identitas, roles, kelas, enrollment, assignment, grade policy, dan progres siswa.
- CADAS Material tetap tempat authoring/pematangan pedagogis materi.
- H5P Production bukan LMS dan bukan authoring pedagogis utama.
- Integrasi LMS dan material dilakukan setelah vertical slice lokal berfungsi.

## 2. Aturan eksekusi yang tidak berubah

1. Hanya branch `main`; tidak membuat branch lain.
2. Commit serial langsung ke `main`; tunggu CI terminal pada exact SHA sebelum commit berikutnya.
3. Roadmap ini adalah satu-satunya roadmap engineering H5P. Dokumen lain adalah evidence/technical references subordinat.
4. Tidak ada Neon Production query/write/migration/seed/schema change tanpa persetujuan eksplisit.
5. Tidak ada Vercel deployment, domain/DNS/TLS changes, cloud/object-storage/worker provisioning, paid activation, atau secret/credential changes tanpa persetujuan eksplisit.
6. CI tetap DB-free.
7. Imported H5P packages, libraries, HTML, JavaScript dan media dianggap untrusted.
8. Active H5P tidak boleh berjalan pada authenticated LES CADAS origin. Learner delivery tetap fail-closed sampai isolated-origin gate lulus.
9. Jangan meminta genuine Lumi exports sebelum Tutor dashboard/workflow siap dan disetujui. Gunakan synthetic fixtures.
10. Jangan menyalin upstream node_modules atau demo configuration.
11. Tidak ada PASS tanpa bukti sesuai dan CI exact-SHA bila code berubah.

## 3. Baseline terverifikasi

### Lumi consuming graph
- Direct packages dipin ke `@lumieducation/h5p-server@11.0.46` dan `@lumieducation/h5p-webcomponents@11.0.46`; `underscore@1.13.8` override diterapkan.
- CI #60 run `53272783847` SUCCESS pada SHA `8b05dd068cf1ead637f32797e1a18c8b115a571b`: baseline/unit tests, normal clean npm ci, audit, SBOM, import/browser-entry smoke checks, dan evidence commit job.
- CI evidence job memperbarui lockfile/audit/SBOM ke child commit `2c0d075ecd0895a4232c02463a6f9d4d0b6bef74`. Commit tersebut adalah HEAD `main` saat roadmap v1.8 disiapkan. Ia bukan bukti runtime browser.
- Actual graph audit evidence melaporkan nol vulnerability. SBOM CycloneDX 1.5 memuat 107 komponen.
- Tidak ada dependency lock entry dengan `hasInstallScript=true`; root manifest tidak memiliki install lifecycle hooks. CI menjalankan npm ci normal.
- Dua direct Lumi packages GPL-3.0-or-later. Legal distribution/combination review masih OPEN. Ini bukan legal opinion atau clearance.
- Generated SBOM tetap disimpan apa adanya. `esprima@1.2.5` UNKNOWN ditelusuri ke exact upstream tag dan direview manual sebagai BSD-2-Clause; detail ada pada license review.

### Lumi browser bridge
- `src/lumi/webcomponent-adapter.mjs` menyediakan callback bridge untuk editor/player load dan save, content ID validation, authorization hook, dan mounting.
- Unit/contract tests lulus pada CI #59 dan #60.
- Bridge bukan HTTP server, H5P AJAX endpoints, authentication/authorization implementation, Core/Editor assets, persistent storage, atau browser execution.
- Official Lumi 11.0.46 README menyatakan Web Components memerlukan custom H5P server untuk editor/player data, save endpoint, dan seluruh H5P Core AJAX endpoints. H5P server sendiri bukan standalone application; implementation harus expose HTTP endpoints, persist data, dan menjalankan maintenance functions.

### Laptop upstream reference demo
- Upstream checkout SHA `a68e203b833e92420ed3c9553523039497c35cf3`; laptop demo berjalan dengan workspace 11.0.47.
- Multiple Choice create/edit/save/browser refresh/reload/preview/play/export berhasil di demo upstream.
- Install upstream demo menemukan 91 audit findings pada graph demo. Jangan atribusikan ke CADAS consuming graph.
- Tidak membuktikan CADAS integration, restart persistence, isolation/security, atau production readiness.

## 4. Development gates

| Gate | Scope | Status | Exit criteria |
|---|---|---|---|
| HP0 | Validator/storage contracts | PARTIAL PoC PASS | Synthetic CI green; limitations explicit |
| HP1 | Lumi package/runtime integration | IN PROGRESS | Dependency/license review, pinned Core/Editor assets, server routes, browser execution and callback proof |
| HP2 | CADAS server adapter/editor-player | IN PROGRESS — contract discovery only | Local CADAS-owned HTTP adapter; editor/player model, save, AJAX routes and browser E2E |
| HP3 | Library/content-type management | PARTIAL RESEARCH | Immutable archive + dependency closure + metadata/license/hash |
| HP4 | Package interoperability | PARTIAL PoC | Genuine valid package round-trip and adversarial archive tests |
| HP5 | Persistence/immutable versions | PARTIAL PoC | Editor save/load, fresh-process restart readback, checksum and conflict tests |
| HP6 | Authoring workflow | NOT STARTED | Draft/validate/review/approve/publish/withdraw, audit trail and authorization |
| HP7 | Security isolation/delivery | BLOCKED | Separate registrable origin, TLS, CSP, cookie separation, short-lived grants and replay/origin tests |
| HP8 | Production acceptance | NOT STARTED | Browser E2E, package corpus, security, license, performance, recovery, accessibility and runbook |
| Later | Batch/AI authoring | DEFERRED | Only after one activity passes HP1–HP8; draft-only and human-reviewed |

## 5. Revised parallel execution plan

### Parallelism policy
Analysis, API mapping, license review, artifact provenance, fixtures and test specifications may proceed in parallel. Repository changes remain serialized on `main`: one commit, wait for exact-SHA CI terminal, then the next commit. No feature branches. Do not claim parallel commits.

### WS-A — License and supply chain (HP1)
**Current result:** technical inventory of the 107-component npm SBOM is complete; install lifecycle assessment is complete. GPL distribution/combination decision remains open. H5P library licenses are separate from npm SBOM.
- Preserve original generated SBOM and manual esprima BSD-2-Clause resolution.
- Prepare third-party notices requirements for permissive dependencies.
- Obtain owner/counsel decision on GPL-3.0-or-later distribution model, combined work, corresponding source and notices obligations.
- Re-run inventory whenever package graph changes.
**Exit:** documented distribution decision and complete notices/source obligations for the exact shipped graph and selected H5P libraries. No legal clearance is implied by technical inventory.

### WS-B — Lumi browser runtime and assets (HP1/HP2)
**Current result:** exact 11.0.46 upstream README/source confirms Web Components registration, callback signatures and event names; actual browser rendering is not yet executed.
- Pin official H5P Core and Editor runtime assets to immutable source/release and verify hashes/licenses.
- Define browser test harness and required routes.
- Prove editorloaded/saved/save-error and player initialized/xAPI events in a real browser.
- Keep runtime local-only and synthetic; do not adopt upstream demo stack wholesale.
**Exit:** editor/player render and callbacks/events execute in browser against CADAS adapter; assets have immutable provenance and license evidence.

### WS-C — CADAS-owned H5P server adapter (HP2)
**Current result:** Lumi API boundary and endpoint families mapped; no HTTP server implementation is claimed.
- Build a minimal local-only server around exact 11.0.46 `H5PEditor`, `H5PPlayer`, and `H5PAjaxEndpoint` APIs.
- Configure trusted synthetic user/permission policy server-side; browser must never supply authoritative identity.
- Implement bounded editor-model, player-model, save, AJAX, content-file and temporary-file routes required by selected activity/editor.
- Map CADAS content IDs to Lumi identifiers server-side; validate payloads and errors; preserve range requests where required for file endpoints.
- Review whether to use `h5p-express@11.0.46` or implement equivalent routes; no package adoption until API/dependency/license review.
- Keep filesystem/local storage test-only; no cloud or Production database writes.
**Exit:** contract tests and local HTTP integration tests pass; browser callbacks can call the server; authorization and negative cases pass. This is not production persistence.

### WS-D — Multiple Choice library/package closure (HP3/HP4)
**Current result:** candidate H5P.MultiChoice 1.16.27 metadata and dependency identifiers are known. Root source snapshot is pinned to upstream commit `d9c8cd3077a1728b65802ea037a085d1ec369b66`; exact distributable archive/hash and recursive dependency artifacts are not yet accepted.
- Resolve immutable commits/releases and exact archives for runtime dependencies FontAwesome 4.5, H5P.JoubelUI 1.3, H5P.Question 1.5, H5P.Components 1.0, H5P.Transition 1.0, H5P.FontIcons 1.0 and editor dependencies H5PEditor.RangeList 1.0 and H5PEditor.ShowWhen 1.0; resolve transitive edges recursively.
- Verify each archive's SHA-256, internal library.json, scripts, semantics, assets and license.
- Generate only synthetic fixtures; do not import/execute untrusted JS during validation.
- Test valid package round-trip and malformed/adversarial ZIP fixtures.
**Exit:** immutable artifact manifest and complete recursive dependency closure with hash/license evidence; import/export/validator tests pass.

### WS-E — Vertical slice and persistence (HP2/HP5)
Depends on WS-B/C/D. Prove Create → Edit → Save → Reload → Preview → Play, then restart server and read back content in a fresh process. Add immutable version, SHA-256, idempotency/conflict tests.

### WS-F — Workflow and security (HP6/HP7)
Prepare lifecycle/auth contracts in parallel; integrate after domain contracts stabilize. Implement draft/validate/review/approve/publish/withdraw, audit events and server-side authorization. Active content remains fail-closed until isolated-origin security passes.

### Release acceptance (HP8)
Exact-SHA CI, browser E2E, valid/adversarial package corpus, SBOM/license/advisory review, security, resource bounds, recovery, accessibility, runbook and explicit deployment approval.

## 6. WS-A to WS-D execution report — 2027-01-02

| Workstream | Result this session | Status | Remaining |
|---|---|---|---|
| WS-A | Re-read exact 107-component inventory and install-hook evidence; identified GPL as legal decision, not technical PASS | TECHNICAL REVIEW CONFIRMED | Owner/counsel distribution decision; notices bundle |
| WS-B | Read exact Lumi 11.0.46 Web Components README/source; mapped registration, callbacks, events and runtime server requirements | API DISCOVERY PASS / BROWSER NOT RUN | Pin Core/Editor assets and run real browser |
| WS-C | Read exact 11.0.46 H5PAjaxEndpoint/index/source boundaries; mapped server endpoint families and required user injection | CONTRACT DISCOVERY PASS / IMPLEMENTATION NOT DONE | Minimal local HTTP adapter, tests and storage wiring |
| WS-D | Pinned MultiChoice repository source commit `d9c8cd3077a1728b65802ea037a085d1ec369b66`; confirmed library.json says 1.16.27, MIT and declared runtime/editor dependencies | ROOT METADATA PROVENANCE PARTIAL | Archive SHA-256, recursive dependency artifact provenance/license closure |

Detailed evidence:
- `docs/workstreams/WS-A-LICENSE-SUPPLY-CHAIN.md`
- `docs/workstreams/WS-B-LUMI-RUNTIME-ASSETS.md`
- `docs/workstreams/WS-C-SERVER-ADAPTER.md`
- `docs/workstreams/WS-D-MULTIPLE-CHOICE-LIBRARY.md`

No WS-A–D is falsely marked fully complete. No real browser, archive SHA-256, recursive dependency closure, or production persistence is claimed.

## 7. Execution order after WS-A–D

1. Close WS-A owner/counsel decision and prepare notices obligations.
2. Complete WS-D immutable dependency closure and hash verification.
3. Complete WS-B Core/Editor asset pinning.
4. Implement WS-C minimal local HTTP adapter against exact package APIs.
5. Join WS-B/C/D for real browser Create/Edit/Save/Reload/Preview/Play.
6. Prove restart persistence and immutable package lifecycle (WS-E).
7. Implement workflow and isolated-origin controls (WS-F).
8. Run HP8 acceptance. No deploy or provisioning without explicit approval.

## 8. Change log

### 1.8 — 2027-01-02
- Replaced the old broad parallel marathon with WS-A–D foundation workstreams, WS-E vertical slice/persistence, WS-F workflow/security, and HP8 release acceptance.
- Recorded exact CI #60 success and current main HEAD child evidence commit.
- Reconciled technical evidence and blockers: 107-component SBOM, GPL review open, Lumi 11.0.46 callback bridge limits, official API/route requirements, and no browser execution.
- Recorded WS-A–D actual discovery results and linked detailed evidence reports.
- HP2 changed from NOT STARTED to IN PROGRESS — contract discovery only; no implementation PASS claimed.
- Production remains NO-GO.

### 1.7 and earlier
- Retained prior history in Git commit ancestry. See previous roadmap versions and evidence commits.
