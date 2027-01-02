# CADAS H5P Production — Master Development Roadmap

**Dokumen acuan utama untuk seluruh development, acceptance, status, dan release repository ini.**

- Repository: `koenbroto25/cadas-h5p-production`
- Branch: `main` only
- Versi: 1.3
- Tanggal: 2027-01-02
- Status: **IN PROGRESS / NOT PRODUCTION-READY**
- Fokus: membangun aplikasi H5P Production dengan Lumi sebagai engine terintegrasi; bukan menyalin demo upstream.

## 1. Tujuan dan batas kepemilikan

H5P Production memiliki authoring H5P, content libraries, package validation, preview, immutable content versions, dan publishing artifacts.

- LES CADAS LMS tetap pemilik identitas, role, kelas, enrollment, assignment, grade policy, dan progres siswa.
- CADAS Material tetap tempat pengembangan/pematangan pedagogis materi sebelum masuk produksi H5P.
- H5P Production bukan LMS dan bukan authoring pedagogis utama.
- Integrasi operasional ke LMS/CADAS Material ditunda sampai H5P Production memiliki vertical slice lokal yang berfungsi.

## 2. Aturan eksekusi

1. Hanya branch `main`; tidak membuat branch feature/development/staging/preview/backup/sementara.
2. Commit langsung ke `main`; serialisasikan perubahan dan tunggu CI terminal pada exact SHA sebelum commit berikutnya.
3. Dokumen ini adalah roadmap otoritatif H5P Production. `ARCHITECTURE.md`, `POC-EVIDENCE.md`, `INTEGRATION-CONTRACT.md`, `SECURITY-THREAT-MODEL.md`, `LOCAL-TRIAL.md`, dan `LUMI-SUPPLY-CHAIN-AUDIT.md` adalah referensi teknis/evidence subordinat, bukan roadmap tandingan.
4. LMS master roadmap boleh mencatat ringkasan lintas proyek dan dependency H5P; detail status/prioritas engineering H5P berada di dokumen ini.
5. Tidak ada Neon Production query/write/migration/seed/schema change tanpa review dan persetujuan eksplisit. Tidak membuat database/Neon branch baru.
6. Tidak ada Vercel deployment, domain/DNS/TLS change, cloud/object-storage/worker provisioning, paid activation, atau secret/credential creation/change tanpa persetujuan eksplisit.
7. CI DB-free: tanpa PostgreSQL service/container, DATABASE_URL, migration, seed atau Production DB write.
8. Imported H5P packages, libraries, HTML, JavaScript dan media adalah untrusted.
9. Active H5P tidak boleh berjalan pada authenticated LES CADAS origin. Publishing/learner delivery fail-closed sampai isolated-origin security gate lulus.
10. Jangan meminta genuine Lumi Desktop exports sebelum Tutor dashboard/workflow dapat diakses dan disetujui. Gunakan synthetic fixtures sampai saat itu.
11. Jangan menyalin upstream node_modules atau demo configuration ke CADAS.
12. Tidak ada PASS tanpa bukti yang sesuai dan exact-SHA CI bila code berubah.

## 3. Baseline dan catatan uji laptop (2027-01-02)

### Fondasi repository yang sudah tersedia
- Defensive H5P ZIP/archive validator dan synthetic adversarial fixtures.
- Immutable content-version metadata contract.
- Provider-neutral storage adapter contract dan local adapter test-only.
- DB-free CI.
Fondasi tersebut adalah PoC, bukan aplikasi authoring/runtime/storage produksi.

### Lumi supply-chain candidate
- P0 supply-chain audit PASS untuk exact nine-package Lumi **11.0.46** candidate; lihat `LUMI-SUPPLY-CHAIN-AUDIT.md`.
- Mandatory consuming-app mitigation: `overrides.underscore = "1.13.8"` pada manifest dan committed lockfile; audit/SBOM ulang terhadap graph consuming app aktual.
- Sembilan package kandidat 11.0.46 dicatat GPL-3.0-or-later; legal review notice/source/redistribution obligations tetap release gate.
- Audit 11.0.46 tidak otomatis berlaku untuk versi lain.

### Operator laptop reference-demo trial
- Upstream: `Lumieducation/H5P-Nodejs-library`, checkout SHA `a68e203b833e92420ed3c9553523039497c35cf3`.
- Lokasi terpisah: `D:\cadas-h5p-lumi-trial`; Windows PowerShell 5.1.
- Node.js `v22.24.0`, npm `10.9.9`, Git Bash tersedia.
- `npm install` PASS: 1.597 packages ditambahkan; audit 1.611 packages melaporkan 91 findings (3 low, 29 moderate, 37 high, 22 critical).
- `npm run setup` selesai; workspace build dan download core/editor/example content berhasil menurut output terminal.
- H5P NodeJS Demo berjalan di `http://localhost:8080`; Multiple Choice dipasang; item dibuat, diedit, disimpan, dibuka kembali setelah browser refresh, dimainkan dengan feedback/skor, dan diekspor sebagai `.h5p`.
- Workspace upstream yang terlihat menggunakan versi **11.0.47**, bukan kandidat 11.0.46 yang telah diaudit.
- Browser refresh/readback PASS; stop/start server lalu readback belum diuji.
- Bukti ini hanya membuktikan feasibility upstream demo lokal. Tidak membuktikan CADAS integration, process-restart persistence, security isolation atau production readiness.
- 91 findings berasal dari graph demo upstream; jangan mengatribusikannya ke CADAS consuming graph tanpa audit. Jangan jalankan `npm audit fix --force`.

**Disposition:** upstream Lumi demo lokal PASS; Lumi 11.0.46 consuming dependency graph is pinned and technically verified (bounded smoke checks); CADAS editor/player integration NOT STARTED; Production release NO-GO.

## 4. Development gates

| Gate | Scope | Status | Exit criteria |
|---|---|---|---|
| HP0 | Validator/storage contracts | PARTIAL PoC PASS | Synthetic CI green; limitations explicit |
| HP1 | Lumi version + consuming dependency integration | IN PROGRESS — exact lockfile, clean install, zero-vulnerability audit, SBOM and import smoke checks PASS; license review pending | Exact package matrix, provenance/license/runtime review, mandatory override, lockfile, actual graph SBOM/audit, clean CI install |
| HP2 | Lumi adapter + editor/player UI | NOT STARTED | CADAS app embeds editor/player; one activity Create/Edit/Save/Reload/Preview/Play via CADAS route |
| HP3 | Content-type/library management | NOT STARTED | Minimal pinned library set, dependency closure, metadata, import/export and compatibility tests |
| HP4 | Package validation/interoperability | PARTIAL PoC | Genuine valid H5P corpus round-trip plus adversarial ZIP tests and actionable errors |
| HP5 | Persistence + immutable versions | PARTIAL PoC | Editor-created content via adapter; process restart/readback; SHA-256; atomic immutable create/conflict tests |
| HP6 | Authoring + approval lifecycle | NOT STARTED | Draft/list/edit/preview/validate/approve/publish/withdraw, version history and server-side authorization |
| HP7 | Security isolation/delivery | BLOCKED | Separate registrable origin, TLS, CSP, cookie separation, short-lived grants, replay/origin tests |
| HP8 | Production acceptance/release | NOT STARTED | Exact-SHA CI, browser E2E, package corpus, security, license/advisory, performance, recovery and operational evidence |
| Later | Batch/AI authoring | DEFERRED | Only after one activity passes HP1–HP8; output draft-only and human-reviewed |

## 5. Immediate critical path

### HP1 — Select and pin Lumi consuming dependency graph
1. Reconcile audited 11.0.46 candidate with the 11.0.47 laptop observation.
2. Provisionally select exact 11.0.46 direct runtime packages `@lumieducation/h5p-server` and `@lumieducation/h5p-webcomponents`; defer React wrapper, Express adapter, Mongo/S3, Redis, HTML exporter, SVG sanitizer and ClamAV pending demonstrated need/API review.
3. Implement CADAS-owned HTTP/storage adapter; upstream `h5p-server` is not a standalone server and Web Components require custom server endpoints.
4. Apply `overrides.underscore = "1.13.8"` to actual consuming app and committed lockfile.
5. Run clean install, npm audit, SBOM, license/advisory review, package import/build smoke test and CI against the actual graph.
6. Record GPL-3.0-or-later legal review requirements.
**Current blocker:** this execution environment timed out reaching npm registry; no lockfile was fabricated and no package was installed. Use a controlled network-enabled environment to generate and verify the lockfile.
**Exit:** exact-SHA CI and actual graph security evidence PASS. See [LUMI-INTEGRATION-DECISION.md](LUMI-INTEGRATION-DECISION.md).

### HP2 — Minimum real CADAS authoring vertical slice
Implement CADAS-owned Lumi adapter around documented editor/player/server APIs; local-only server and synthetic identity; authoring route, load/save callbacks, render/player path and error states. Start with one reviewed content type (Multiple Choice is a candidate, subject to library/license/dependency review). Prove Create → Edit → Save → Reload → Preview/Play through CADAS app, not upstream demo.
**Exit:** browser E2E passes on exact commit SHA.

### HP3/HP4 — Library lifecycle and package interoperability
Pin library metadata/dependency closure; implement safe import/export; run genuine package round-trip and negative archive corpus. Validation must not execute untrusted content.

### HP5 — Persistence and immutable versions
Connect editor save/load to CADAS storage interfaces; keep local adapter test-only; prove stop/start server and fresh-process readback; verify checksum, immutable create, idempotency and conflict rejection. Separate metadata from package/media binaries.

### HP6 — Authoring workflow
Implement draft, validation report, review/approval, publish/withdraw, audit events and immutable version history. Begin with synthetic identity/authorization contract.

### HP7 — Security isolation
Complete isolated-origin architecture and tests before learner playback. No active H5P on authenticated LMS origin. Keep fail-closed while origin/storage/grants/CSP/revocation are unproven.

### HP8 — Release acceptance
Collect exact-SHA CI, browser E2E, real package corpus, SBOM/license/advisory, security, resource bounds, recovery, accessibility and runbook evidence. NO-GO until mandatory gates pass and deployment/provisioning is explicitly approved.

## 6. Architecture constraints

- Tutor-facing authoring frontend with CADAS-owned workflow.
- Lumi engine adapter isolates upstream API details from CADAS domain code.
- Stateless APIs for bounded metadata, authorization and lifecycle requests.
- Pinned library/content-type manager and dependency closure.
- Defensive package pipeline for inspect/validate/import/export; no unsafe execution.
- Existing approved metadata authority only after schema review; no schema is finalized here.
- Durable provider-neutral object storage; local test adapter remains test-only. No provisioning without approval.
- Evaluate bounded worker/container only if measured task limits require it; do not provision now.
- Isolated registrable runtime origin, no authenticated LMS cookies, strict CSP and short-lived access.
- Do not blindly adopt upstream demo Express, MongoDB, Redis, S3, ClamAV or other services. Select only what is required and reviewed.

## 7. Definition of Done and stop rules

A phase is complete only when user-visible route/workflow works; server-side validation/authorization is tested; loading/empty/success/failure states exist; positive/negative tests pass; CI passes exact SHA; runtime/browser evidence exists where required; security/dependency/license boundaries and limitations are recorded.

Stop if selected Lumi version cannot be reconciled or graph fails provenance/license/advisory review. Do not bypass. If provider/origin/secret/account is missing, record dependency and continue safe source-only work; do not provision. If process-restart persistence is unproven, HP5 is not PASS. If isolated origin/grants are unproven, publishing/learner delivery remains fail-closed. Do not expand batch/AI or additional content types before one activity passes the full vertical slice.

## 8. Current execution report

| Workstream | Status | Next action |
|---|---|---|
| Validator and synthetic ZIP tests | PARTIAL PoC PASS | Preserve; expand with genuine corpus |
| Storage adapter contract | PARTIAL PoC PASS | Real editor content persistence and restart test |
| Lumi 11.0.46 provenance candidate | P0 PASS | Apply override and audit actual consuming graph |
| Lumi consuming package selection | PROVISIONAL | `h5p-server` + `h5p-webcomponents` 11.0.46; see integration decision |
| Consuming lockfile / actual graph audit | BLOCKED | npm registry access required; no lockfile fabricated |
| Laptop upstream Lumi demo | PASS | Retain reference evidence; do not copy node_modules |
| CADAS Lumi consuming app | HP1 IN PROGRESS / LOCKFILE BLOCKED | Generate lockfile in controlled network-enabled environment |
| CADAS editor/player | NOT STARTED | HP2 |
| Library/content-type management | NOT STARTED | HP3 |
| Durable storage | NOT STARTED | HP5; provider decision later |
| Authoring approval lifecycle | NOT STARTED | HP6 |
| Isolated-origin security | BLOCKED | HP7 |
| Production release | NO-GO | HP8 |

## 9. Change log

### 1.2 — 2027-01-02
- Verifikasi ulang commit `0e36842e9cdc7140dd2df7970629f342c3affcf9` sebagai HEAD branch `main`.
- CI #44 pada exact SHA tersebut berstatus SUCCESS; ini memvalidasi perubahan dokumentasi keputusan HP1, bukan kelulusan HP1 atau integrasi runtime.
- Tidak ada perubahan status gate: HP1 tetap terhambat lockfile dan audit dependency consuming graph.

### 1.1 — 2027-01-02
- Records provisional minimum Lumi consuming package set and CADAS adapter findings.
- Moves HP1 to IN PROGRESS while explicitly recording the lockfile/registry-access blocker; no PASS is claimed.
- Links the detailed decision and API findings in `LUMI-INTEGRATION-DECISION.md`.

### 1.0 — 2027-01-02
- Establishes this as the authoritative H5P Production roadmap, separate from LES CADAS LMS master roadmap.
- Records laptop Lumi upstream demo evidence and limitations.
- Establishes HP0–HP8 gates and critical path beginning with exact dependency selection.
- Records 11.0.46 vs 11.0.47 and 91 upstream demo vulnerability findings without misattributing them to CADAS.
