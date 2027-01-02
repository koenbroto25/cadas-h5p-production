# CADAS H5P Production — Master Development Roadmap

**Dokumen acuan utama untuk seluruh development, acceptance, status, dan release repository ini.**

- Repository: `koenbroto25/cadas-h5p-production`
- Branch: `main` only
- Versi: 1.7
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

### Lumi supply-chain candidate dan consuming graph
- P0 supply-chain audit PASS untuk exact nine-package Lumi **11.0.46** candidate; lihat `LUMI-SUPPLY-CHAIN-AUDIT.md`.
- Root `package.json` dan committed `package-lock.json` mem-pin `@lumieducation/h5p-server@11.0.46` serta `@lumieducation/h5p-webcomponents@11.0.46`; `overrides.underscore = "1.13.8"` diterapkan.
- CI #56 pada SHA `ec921c7c68016b74bf229d18d565e27758d10def` SUCCESS: clean `npm ci` normal, actual-graph `npm audit` = 0 vulnerability, CycloneDX 1.5 SBOM (107 components), server dynamic import dan Web Components browser-entry resolution smoke checks.
- CI #59 pada SHA `a121c2ba70cfcd8ff31d577599d8ea0677badc2a` SUCCESS: baseline/unit tests dan consuming graph checks termasuk normal clean install, audit, SBOM dan Lumi import/resolve smoke tests. CI evidence job membuat child commit `88e564ebdd33a754b91b0911a8ce0a9fb7597a20` untuk refresh evidence.
- Evidence committed: `package-lock.json`, `docs/evidence/hp1/npm-audit.json`, `docs/evidence/hp1/sbom.cdx.json`. CI evidence job kemudian membuat child commit `5beb2adfb2c21fa9ee5667e7d9d97cd13d31379f` untuk refresh timestamp/serial SBOM; itu tidak mengubah roadmap.
- Dua direct Lumi packages berlisensi GPL-3.0-or-later; implikasi distribusi/combined-work masih memerlukan keputusan legal. `esprima@1.2.5` yang tercatat UNKNOWN telah ditelusuri ke `LICENSE.BSD` pada exact upstream tag 1.2.5 dan dicatat sebagai BSD-2-Clause dalam review manual. SBOM asli tidak diubah.
- Browser entry hanya di-resolve oleh smoke check, belum dieksekusi dalam browser. Audit 11.0.46 tidak otomatis berlaku untuk versi lain.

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

**Disposition:** upstream Lumi demo lokal PASS; Lumi 11.0.46 consuming graph pinned, normal clean install/audit/SBOM checks PASS; CADAS-owned Lumi callback bridge + unit tests PASS; real H5P server/AJAX/core assets/library archives/browser editor-player E2E NOT YET PROVEN; Production release NO-GO.

## 4. Development gates

| Gate | Scope | Status | Exit criteria |
|---|---|---|---|
| HP0 | Validator/storage contracts | PARTIAL PoC PASS | Synthetic CI green; limitations explicit |
| HP1 | Lumi version + consuming dependency integration | IN PROGRESS — pinned graph, normal clean CI install, zero-vulnerability audit, SBOM, install-hook assessment, license inventory, callback bridge and unit tests PASS; legal distribution and real browser runtime open | Exact package matrix/provenance, legal distribution review, pinned library/core/editor assets, server endpoints, real browser editor/player E2E and callback persistence proof |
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
**Verified:** exact lockfile and consuming graph are now committed; CI #53 passed on SHA `87dd2707f7000f68e78017f3b0a78a515ad5ba58`. Audit report records zero vulnerabilities; CycloneDX SBOM and smoke-check evidence are committed. This is bounded technical verification, not full HP1 acceptance.
**Remaining blockers:** GPL-3.0-or-later distribution/combination review; immutable H5P library archives and H5P Core/Editor assets with hashes/licenses; implement the H5P server/API endpoints and storage integration; run actual browser editor/player E2E. The UNKNOWN esprima license and install lifecycle assessment have been resolved technically; see `docs/evidence/hp1/LICENSE-AND-INSTALL-REVIEW.md`.
**Exit:** exact-SHA CI plus completed provenance/license/runtime review, pinned runtime assets/library closure, server adapter/AJAX endpoints and browser execution evidence. The callback bridge alone is not HP1 completion. See [LUMI-INTEGRATION-DECISION.md](LUMI-INTEGRATION-DECISION.md).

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

## 5A. Rancangan maraton paralel (ditetapkan 2027-01-02)

### Workstream dan aturan paralelisme

| Workstream | Gate | Fokus | Output wajib | Ketergantungan |
|---|---|---|---|---|
| WS-A | HP1 | Legal, license, provenance, install scripts | License inventory, UNKNOWN resolution, notice/source obligations, install-script decision | Dependency graph terkunci |
| WS-B | HP1/HP2 | Browser runtime Lumi | Browser execution proof, editor/player component smoke, callback/event evidence | Exact package pins |
| WS-C | HP2 | CADAS Lumi adapter | Server adapter, bounded routes, ID mapping, payload validation | WS-B API evidence |
| WS-D | HP3/HP4 | Library dan package lifecycle | Pinned library closure, valid/adversarial fixtures, safe import/export | Adapter/library contract |
| WS-E | HP5 | Persistence | Draft save/load, immutable version, SHA-256, restart readback | Storage contract + WS-C |
| WS-F | HP6/HP7 | Workflow/security design | Lifecycle/auth contract, audit events, isolated-origin threat tests | Domain contracts; delivery remains fail-closed |

Paralel berarti analisis, audit, test specification, dan paket independen dapat disiapkan bersamaan. Perubahan repository tetap serial pada branch `main`: satu commit, tunggu CI exact-SHA terminal, baru commit berikutnya. Tidak membuat branch.

### M1 — Lumi siap di browser (target maraton pertama)

1. M1-A: rekonsiliasi seluruh dokumen HP1 terhadap lockfile, audit, SBOM dan CI #54.
2. M1-B: audit lisensi semua 107 komponen, telusuri komponen UNKNOWN, catat GPL obligations dan notice/source distribution implications; bukan legal opinion.
3. M1-C: review install/build scripts untuk dependency graph; tentukan apakah `--ignore-scripts` aman/layak atau perlu controlled allowlist. Jangan menjalankan script tidak dipercaya tanpa inspeksi.
4. M1-D: jalankan Web Components 11.0.46 di browser sungguhan. Karena package mensyaratkan custom H5P server untuk editor/player data, save endpoint dan core AJAX endpoints, bangun dahulu adapter/server foundation minimum HP2, lalu buktikan registration, render, callbacks, events dan failure behavior.
5. M1-E: tetapkan minimum content type (Multiple Choice kandidat), exact library archives dan dependency closure; metadata dari default branch saja belum cukup.

**M1 exit:** browser editor dan player benar-benar ter-render dan berfungsi dengan synthetic content melalui minimum CADAS-owned H5P server adapter; callback/event tests lulus; package/library archive closure immutable dan terdokumentasi; dependency/license/install-script review selesai; CI exact-SHA SUCCESS. Browser-entry resolution saja bukan browser execution. M1-D secara eksplisit memerlukan HP2 adapter foundation sebagai dependency teknis.

### M2 — CADAS authoring vertical slice

Implementasi CADAS-owned Lumi adapter dan tutor-facing route. Buktikan Create → Edit → Save → Reload. Sertakan loading/error/retry states, synthetic identity, server-side content ID mapping, dan server-side validation.

### M3 — Player, package, dan persistence

Buktikan Preview/Play, valid package round-trip, rejection untuk adversarial fixtures, immutable versions, SHA-256, idempotency/conflict handling, dan process-restart readback.

### M4 — Workflow dan security

Draft/validate/review/approve/publish/withdraw, audit trail, server-side authorization, isolated-origin design dan negative security tests. Learner delivery tetap fail-closed sampai HP7 lulus.

### M5 — Release acceptance

Exact-SHA CI, browser E2E, package corpus, SBOM/license/advisory, security, resource bounds, recovery, accessibility, runbook dan persetujuan deployment terpisah.

### Target dan stop rules maraton

- Gelombang pertama menargetkan M1 sampai M3; batch/AI dan cloud provisioning tetap ditunda.
- Jangan klaim M1 selesai hanya karena dependency install/import berhasil.
- Jika lisensi belum jelas atau ada kewajiban distribusi yang belum diputuskan, tandai HP1 BLOCKED pada bagian terkait; jangan menghapus atau mengganti dependency untuk menghindari review.
- Jika browser runtime belum dapat dijalankan, M1 tetap IN PROGRESS dan jangan mulai mengklaim editor integration selesai.
- Genuine Lumi exports tidak diminta sampai Tutor workflow siap dan disetujui.
- Setiap akhir sesi, update roadmap otoritatif ini dengan status aktual, evidence, commit dan CI exact SHA.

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
| Consuming lockfile / actual graph audit | PASS (bounded CI evidence) | Lockfile pinned; clean normal npm ci; zero-vulnerability audit; SBOM committed; see `docs/evidence/hp1/` |
| Laptop upstream Lumi demo | PASS | Retain reference evidence; do not copy node_modules |
| CADAS Lumi consuming app | HP1 IN PROGRESS | GPL distribution review, H5P server/AJAX/core assets, pinned library closure and browser E2E |
| Lumi Web Components callback bridge | UNIT/CONTRACT TESTS PASS | `src/lumi/webcomponent-adapter.mjs`; real browser and server integration still open |
| HP1 license/install-script evidence | TECHNICAL INVENTORY PASS / LEGAL REVIEW OPEN | esprima BSD-2-Clause resolution recorded; no install hooks; GPL distribution review open |
| M1 Multiple Choice library candidate | PARTIAL / NOT PINNED | Resolve immutable archives, checksums, license and editor/runtime closure |
| M1 browser editor/player runtime | BLOCKED BY HP2 SERVER ADAPTER | Implement minimal CADAS-owned H5P endpoints, then run real browser render/callback tests |
| CADAS editor/player | NOT STARTED | HP2 |
| Library/content-type management | NOT STARTED | HP3 |
| Durable storage | NOT STARTED | HP5; provider decision later |
| Authoring approval lifecycle | NOT STARTED | HP6 |
| Isolated-origin security | BLOCKED | HP7 |
| Production release | NO-GO | HP8 |

## 9. Change log

### 1.7 — 2027-01-02
- M1-D callback bridge skeleton implemented in `src/lumi/webcomponent-adapter.mjs`: editor/player load callbacks, save callback, ID validation, server authorization hook and DOM element mounting.
- Added `test/lumi/webcomponent-adapter.test.mjs` covering new/existing content, authorization, save payload/result validation and mounting. CI #59 exact SHA `a121c2ba70cfcd8ff31d577599d8ea0677badc2a` SUCCESS.
- Added `docs/evidence/hp1/M1-BROWSER-ADAPTER-BOUNDARY.md` documenting the real server responsibilities and explicit limits. No claim of browser rendering or working H5P server.
- HP1 remains IN PROGRESS. The callback bridge is a tested client contract, not the server adapter. H5P AJAX routes, Core/Editor assets, immutable Multiple Choice library closure and browser E2E remain outstanding. GPL distribution review remains a release/legal blocker.
- CI #57 exact SHA `6e2c08a83edcd258776eaf7ee8e9dffa4b736cdb` SUCCESS; CI #59 exact SHA `a121c2ba70cfcd8ff31d577599d8ea0677badc2a` SUCCESS. The CI evidence job generated child evidence commit `88e564ebdd33a754b91b0911a8ce0a9fb7597a20`.

### 1.6 — 2027-01-02
- M1-A selesai secara dokumentasi: LUMI-INTEGRATION-DECISION.md direkonsiliasi dengan lockfile, audit, SBOM dan CI #54; blocker lockfile lama dihapus.
- M1-B technical inventory: esprima@1.2.5 UNKNOWN pada SBOM ditelusuri ke LICENSE.BSD pada exact upstream tag 1.2.5 dan direview sebagai BSD-2-Clause; GPL distribution review tetap terbuka.
- M1-C: lockfile tidak menandai dependency hasInstallScript dan root manifest tidak memiliki install lifecycle hooks. CI kini mengassert fakta tersebut dan menjalankan npm ci normal tanpa --ignore-scripts.
- M1-E partial: dependency identifiers Multiple Choice sudah diinventarisasi; exact immutable H5P library archives dan full closure belum disahkan.
- CI #56 SUCCESS pada exact SHA ec921c7c68016b74bf229d18d565e27758d10def, termasuk clean npm ci normal, audit, SBOM dan baseline tests.
- M1-D belum selesai: Lumi Web Components memerlukan custom H5P server endpoints. Browser entry resolution bukan render; adapter foundation dari HP2 harus dibuat sebelum browser editor/player end-to-end dapat dibuktikan.
- M1 tetap IN PROGRESS; tidak ada klaim M1 PASS atau production readiness.

### 1.5 — 2027-01-02
- Menambahkan rancangan maraton paralel WS-A sampai WS-F dan milestone M1–M5.
- Mendefinisikan M1 exit criteria: browser execution nyata, editor/player render, callback/event evidence, license/install-script review, serta pinned library closure.
- Menegaskan serial commit ke main dan exact-SHA CI gate; tidak ada branch tambahan atau klaim PASS tanpa evidence.

### 1.4 — 2027-01-02
- Reconciles roadmap with committed Lumi consuming dependency evidence; removes the obsolete registry/lockfile blocker.
- Records exact direct package pins (`h5p-server` and `h5p-webcomponents` 11.0.46), `underscore@1.13.8` override, clean CI install, zero-vulnerability actual-graph audit, CycloneDX 1.5 SBOM and bounded smoke checks.
- Records CI #53 SUCCESS on exact SHA `87dd2707f7000f68e78017f3b0a78a515ad5ba58`; evidence files are committed under `docs/evidence/hp1/`.
- Keeps HP1 IN PROGRESS: GPL/UNKNOWN license review, install-script assessment, browser execution and CADAS adapter integration remain open. No HP2 PASS is claimed.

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
