# CADAS H5P Production — Master Development Roadmap

**Dokumen otoritatif untuk seluruh engineering, acceptance, status, dan release.**

- Repository: `koenbroto25/cadas-h5p-production`
- Branch: `main` only
- Versi: 1.30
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

## 2A. Status otoritatif terkini — 2027-01-02 (v1.25)

Bagian ini menjadi acuan status terbaru dan menggantikan status lama yang masih tertinggal pada bagian historis di bawah. Catatan versi lama dipertahankan sebagai audit trail, bukan status berjalan.

### Baseline terkini
- WS-D / Paket 3: **PASS (bounded acceptance)**. Sebelas archive sumber H5P dipin pada commit immutable, hash SHA-256 byte archive tercatat, 13 dependency edges terselesaikan, dan fixture sintetis MultiChoice berhasil dibangun serta divalidasi.
- Fixture final: `CADAS-MultiChoice-1.16.27.synthetic.h5p`, 5,884,154 bytes, 386 ZIP entries, SHA-256 `60f60e6ba624afd59e693a11e01a5f50ed5ce6d01c94f865f0731dc924862d37`.
- CI #112: **SUCCESS**, run `53308277989`, exact SHA `fe2b176a940dfbb4a293afa7d3376344f77a3c77`. Current main HEAD setelah evidence child commit: `3b6952cf603decd660432d2ef2992d99da97a212`.
- Acquisition workflow run `53308135110`: SUCCESS; artifact ID `18469479502`. Evidence manifests: `docs/evidence/hp1/ws-d-multichoice-archive-manifest.json` dan `docs/evidence/hp1/ws-d-multichoice-package-evidence.json`.
- Hasil WS-D tidak membuktikan browser rendering, editor authoring interaktif, H5P AJAX end-to-end, content persistence, restart, atau production readiness.

### Gate status terkini
| Gate | Status terkini | Batas bukti / syarat berikut |
|---|---|---|
| HP0 Validator/storage contracts | PARTIAL PASS | Validator dan kontrak storage teruji; belum berarti H5P lifecycle end-to-end |
| HP1 Lumi package/runtime | IN PROGRESS | WS-D archive closure lulus; WS-B Core/Editor asset bundle dan browser execution masih terbuka |
| HP2 CADAS server adapter | PARTIAL PASS | Runtime factory, API bridge, HTTP boundary dan integration contract tests ada; real Lumi HTTP/content lifecycle belum lengkap |
| HP3 Library management | PASS — WS-D bounded | 11 archive, hash, closure, manifest dan synthetic package tervalidasi |
| HP4 Package interoperability | PARTIAL | Synthetic package lolos validator; import/export round-trip dan adversarial corpus penuh masih perlu dibuktikan |
| HP5 Persistence/versioning | PARTIAL | Local filesystem/runtime tersedia; save-load lewat real server dan fresh-process restart belum lulus |
| HP6 Authoring workflow | NOT STARTED | Draft sampai publish/withdraw dan audit |
| HP7 Isolation/security | BLOCKED | Isolated registrable origin, CSP, cookie isolation, grant/revocation dan abuse tests |
| HP8 Production acceptance | NOT STARTED | Semua gate, legal, browser, security, performance, recovery, accessibility dan runbook |

### Status workstream terkini
- **WS-A — Supply chain/legal:** dependency inventory/SBOM dan library license evidence tersedia. Keputusan distribusi untuk dependency GPL-3.0-or-later dan kewajiban notices/source masih OPEN; bukan legal clearance.
- **WS-B — Core/Editor assets:** OPEN. Selanjutnya pin dan hash semua Core/Editor assets sesuai asset lists Lumi 11.0.46, cocokkan Core API 1.28/editor compatibility, lalu uji pemuatan browser. Jangan mulai browser E2E sebelum bundle lengkap.
- **WS-C — Server adapter:** PARTIAL. Runtime factory `src/lumi/local-runtime.mjs`, HTTP boundary, API bridge dan real-object contract tests telah dibuat. Paket 2 membuktikan boundary dan callback model contract; belum membuktikan real content save/storage, complete Core AJAX asset delivery, browser activity rendering atau persistence.
- **WS-D — MultiChoice closure:** PASS untuk archive acquisition, recursive dependency closure, deterministic synthetic package dan production validator integration test. Tidak mengklaim browser compatibility.
- **WS-E — Vertical slice/persistence:** OPEN; menunggu WS-B assets dan penyelesaian WS-C real HTTP flow. Target Create → Edit → Save → Reload → Preview → Play, lalu restart process.
- **WS-F — Workflow/isolation:** NOT STARTED / BLOCKED by HP7 design and origin boundary.

### Rencana eksekusi yang berlaku mulai v1.25
1. **WS-B asset closure:** pin Core API 1.28-compatible H5P Core dan Editor asset source/release yang cocok dengan Lumi 11.0.46; unduh dari immutable refs, catat provenance, byte size, SHA-256, license/notices; buat deterministic asset manifest dan CI checks.
2. **WS-C real HTTP completion:** gunakan runtime factory yang sudah ada; sambungkan real H5PEditor/H5PPlayer + official AJAX router + local filesystem; lengkapi route/asset/range handling dan real-object HTTP tests untuk create/load/save/player/AJAX serta auth/negative cases.
3. **WS-E browser vertical slice:** setelah langkah 1–2 pass, jalankan Playwright/Chromium terhadap real Lumi Web Components, pinned assets dan fixture MultiChoice; buktikan Create → Edit → Save → Reload → Preview → Play, lifecycle events, rendered activity, answer feedback dan xAPI/score.
4. **WS-E restart persistence:** matikan server pertama, jalankan proses baru pada filesystem root yang sama, lalu buktikan editor/player reload, ID/metadata/params/library/checksum tetap konsisten; uji corrupt/missing/conflict.
5. **WS-A legal/notices paralel sebagai research-only:** siapkan notices untuk exact shipped graph dan minta keputusan owner/counsel tentang GPL obligations sebelum redistribusi/release. Ini tidak boleh menghambat engineering local-only PoC, tetapi tetap release blocker.
6. **WS-F + HP7:** baru setelah vertical slice lokal lulus, rancang draft/validate/review/approve/publish/withdraw dan isolated-origin controls. Active content tetap fail-closed pada authenticated LMS origin.
7. **HP8 release acceptance:** security, performance/resource limits, recovery, accessibility, SBOM/advisory review, runbook dan explicit approval. Tidak ada deploy/provisioning tanpa izin.

### Aturan efisiensi dan commit
- Kerjakan read-only research, source/API mapping, asset inventory dan test design secara paralel.
- Commit ke `main` tetap serial: satu commit → CI exact-SHA terminal → lanjut commit berikutnya. Perbarui roadmap setelah setiap paket selesai.
- Jangan mengulang WS-D kecuali ada perubahan dependency graph atau temuan baru.
- Jangan mengerjakan AI/batch authoring sebelum satu activity lulus HP1–HP8.
- Semua PoC memakai synthetic content dan local filesystem. Tidak meminta Lumi export asli, tidak menyentuh Production DB, tidak deploy Vercel, tidak mengubah domain/secret/provisioning tanpa izin.

## 2B. Status eksekusi maraton — 2027-01-02 (v1.26)

Bagian ini adalah pembaruan status berjalan setelah pekerjaan WS-C/WS-F pada sesi ini. Status lama di bagian historis tetap dipertahankan sebagai audit trail.

### Perubahan yang benar-benar diterapkan
- CI workflow diperbaiki agar job repository baseline membentuk lockfile dari manifest yang dipin sebelum `npm ci`. CI #114 / run `53311560128` SUCCESS pada exact SHA `d720d722dcb3f31dfbb0d4eddd322a424e91c41f`; ketiga job sukses.
- Menambahkan dependency langsung `express-fileupload@1.6.0` (MIT; satu dependency runtime) untuk memenuhi kontrak multipart `req.files` yang dipakai official Lumi AJAX controller. Lockfile, npm audit dan SBOM diperbarui otomatis oleh CI. CI #115 / run `53311663127` SUCCESS pada exact SHA `3957b6535f224b529f93499e6740fed2fa5f20ff`.
- `src/lumi/local-http-server.mjs` sekarang memasang multipart parser pada `/h5p`: file disimpan sementara di disk, cleanup otomatis, ukuran maksimum dibatasi 64 MiB, maksimum 2 file, 32 fields, 256 KiB per field, dan 34 parts. Identity/translator tetap diinjeksi server-side sebelum official router.
- Menambahkan integration test yang mengirim multipart file ke test route di belakang middleware dan membuktikan official-router request menerima `req.files.file` dengan nama/ukuran/temp path. CI #116 / run `53311726815` dan CI #117 / run `53311818310` SUCCESS; repository baseline tests dan consuming graph jobs lulus.
- Menambahkan `docs/workstreams/WS-F-WORKFLOW-ISOLATION.md` sebagai design/acceptance baseline untuk lifecycle, immutable versions, audit/idempotency, isolated origin, launch grants, security tests, dan HP8 checklist. CI #118 / run `53311929537` SUCCESS pada exact SHA `d2ffb9fb83095de946a6f60ba47290a4c200cc64`.

### Penilaian acceptance terkini
| Workstream / gate | Status v1.26 | Yang terbukti | Yang belum terbukti |
|---|---|---|---|
| WS-B / HP1 assets | OPEN | Lumi 11.0.46 asset-list contract dan Core API target telah dipetakan | Core + Editor archive/release compatibility, hashes, full bundle, browser loading |
| WS-C / HP2 adapter | PARTIAL — multipart support added | Real Lumi runtime factory, API model bridge, HTTP boundary tests, official router mount, multipart parser contract, server-owned identity | Real MultiChoice save→reload/player, upload through actual H5P AJAX action, full AJAX/content/temp-file streaming, range and authorization coverage |
| WS-E / HP5 | NOT ACCEPTED | Local filesystem runtime composition exists | Real content persistence through H5P server, fresh-process restart, checksum/conflict/corruption tests |
| WS-F / HP6/HP7 | DESIGN BASELINE ONLY | Lifecycle and isolation contract documented in `docs/workstreams/WS-F-WORKFLOW-ISOLATION.md` | Workflow APIs/state machine/audit implementation, separate origin, CSP/cookie/iframe/grant/replay tests |
| HP8 | NOT STARTED | Acceptance ledger and checklist documented | All technical, legal, security, operational and release evidence |

### Keputusan urutan dan pekerjaan paralel
1. Lanjutkan **WS-B asset closure** bersamaan dengan **WS-C real content flow**. WS-B tetap prasyarat browser E2E; jangan menguji browser pada direktori Core/Editor kosong.
2. Di WS-C, gunakan `editor.libraryManager.installFromDirectory(...)` hanya untuk library yang telah diakuisisi, diverifikasi, dan dipin. Jangan gunakan Content Hub/network fetching dalam PoC.
3. Tambahkan real package installation test dari WS-D fixture, lalu HTTP create/save/existing-load/player, H5P AJAX upload, content/library/temp-file delivery, range dan auth negative tests.
4. Setelah WS-B/WS-C pass, kerjakan WS-E Playwright Create → Edit → Save → Reload → Preview → Play; setelah itu fresh-process restart persistence.
5. WS-F boleh dilanjutkan pada design dan pure state-transition/security tests paralel, tetapi production-origin implementation tetap menunggu keputusan/izin provisioning. Jangan mengaktifkan active content pada LMS origin.
6. HP8 checklist dapat disiapkan paralel, tetapi gate tidak dapat dinyatakan PASS sebelum seluruh bukti acceptance tersedia.
7. Semua code commit tetap serial pada `main`, exact-SHA CI harus terminal sebelum commit berikutnya. Evidence child commit yang dibuat otomatis oleh CI tidak dianggap perubahan engineering baru.

### Guardrails tetap berlaku
- Tidak ada Production DB, schema, RLS, secret, domain, Vercel deployment, cloud/object storage, worker provisioning, atau paid activation tanpa persetujuan eksplisit.
- Semua test memakai synthetic content/identity dan local filesystem.
- Belum meminta genuine Lumi exports.
- Tidak ada klaim browser E2E, restart persistence, isolation security, atau production readiness pada sesi ini.


## 2C. Status eksekusi dan keputusan urutan — 2027-01-02 (v1.27)

Bagian ini adalah status otoritatif terbaru. Bagian 2A/2B dan tabel historis di bawah dipertahankan sebagai audit trail; jika berbeda, bagian 2C yang berlaku.

### Baseline repository dan CI yang diverifikasi
- Repository tetap memakai branch `main`; default branch GitHub adalah `main`.
- HEAD sebelum pembaruan ini: `c2c712c3f8b52906bf5246dc888a9b90e44fdc86` (commit evidence-child setelah engineering/roadmap commit `fa9ea17cc590e5c280261b34e0ec4214c8150b69`).
- CI #119 / run `53312048738` untuk commit `fa9ea17cc590e5c280261b34e0ec4214c8150b69`: **SUCCESS**. CI #118 / run `53311929537` untuk `d2ffb9fb83095de946a6f60ba47290a4c200cc64`: **SUCCESS**. CI #114–#117 juga SUCCESS pada exact SHA masing-masing seperti tercatat pada bagian 2B.
- Status ini hanya menerima bukti test/check yang dijalankan CI. Tidak ada bukti Browser Create → Play, content restart, isolated origin, atau HP8.
- Pemeriksaan source tree `main` menemukan source runtime/test/docs, tetapi **tidak menemukan Core/Editor asset bundle maupun file `.h5p` fixture**. WS-D fixture tercatat sebagai artifact workflow/evidence, bukan asset yang tersedia otomatis pada filesystem server runtime.

### Status penerimaan tegas
| Target | Status sekarang | Bukti yang ada | Gerbang tersisa |
|---|---|---|---|
| WS-B — Core/Editor assets | **OPEN / BLOCKER** | Lumi 11.0.46 source + editor/player asset-list contracts dipetakan; Core API 1.28 target tercatat | Immutable compatible Core + Editor PHP library refs/archives, provenance, hashes, license/notices, populated local asset dirs dan browser loading |
| WS-C — Real HTTP integration | **PARTIAL** | Real Lumi 11.0.46 editor/player objects, local filesystem runtime, official AJAX router, editor/player model endpoints, save bridge, multipart middleware contract test | Install validated WS-D library into the actual runtime; successful HTTP create/save/existing-load/player; official AJAX upload action; content/library/temp-file streaming and Range; auth/negative coverage |
| WS-E — Browser Create → Play | **NOT STARTED / BLOCKED BY WS-B + WS-C** | Web Component contract and synthetic package evidence available separately | Real browser with non-empty Core/Editor assets and installed library; Create → Edit → Save → Reload → Preview → Play; lifecycle/events/answer feedback/xAPI/score |
| WS-E — Restart persistence | **NOT ACCEPTED** | Local filesystem composition exists | Save through H5P HTTP path, close process, start new process on same root, reload editor/player and compare content ID, metadata, params, library and checksum |
| WS-F — Workflow | **DESIGN ONLY** | State lifecycle, invariants, conceptual API and acceptance tests in `docs/workstreams/WS-F-WORKFLOW-ISOLATION.md` | Implement pure state machine + local persistence/audit/idempotency/concurrency tests; do not connect Production DB |
| WS-F — Isolation / HP7 | **BLOCKED / DESIGN ONLY** | Threat boundary and security checklist documented | Approved separate registrable origin and explicit provisioning approval; cookie/CSP/iframe/grant/revocation/replay/abuse tests. Keep delivery fail-closed |
| HP8 — Final acceptance | **NOT STARTED** | Acceptance ledger exists | Every technical, browser, restart, workflow, security, legal, operations and explicit release approval item |

### Maraton berikutnya — instruksi eksekusi
Urutan acceptance milik Owner tidak berubah. Research dan test-design berjalan paralel; repository writes tetap serial pada `main`.

1. **WS-B asset acquisition + WS-A license review (parallel, local/research only).** Resolve exact immutable Core API 1.28 and H5P Editor PHP library source versions compatible with Lumi 11.0.46; fetch official archives; validate required paths against Lumi `playerAssetList.json`/`editorAssetList.json`; record archive URL/ref, commit/tag, bytes, SHA-256, license and notices. Reject a candidate if API compatibility or license provenance is uncertain. Do not copy assets from a demo, CDN, mutable branch, or unverified package.
2. **WS-C real content flow (parallel with step 1, but no false pass).** Retrieve WS-D fixture artifact `18469479502` from run `53308135110`; verify artifact ZIP SHA-256 `f8bb7a80d4872e759b481051c5f619057b03e23864f8b715ce516ff627b74d87`, then verify extracted fixture SHA-256 `60f60e6ba624afd59e693a11e01a5f50ed5ce6d01c94f865f0731dc924862d37`. Feed its verified library archives into a temporary test-only runtime library directory through the official local install flow. Test actual HTTP create/save/reload/player, not direct mocked API calls. Then test actual H5P AJAX upload, library/content/temp-file GET, Range behavior, safe missing-file handling, permission denial and upload limits. Keep fixture and content synthetic.
3. **WS-E Browser Create → Play (after 1 and 2 pass).** Add a deterministic local browser harness and pinned Playwright/Chromium setup only after assets are populated. Assert editor/player custom elements load, editorloaded → save → saved, persisted content reload, Preview and rendered MultiChoice, answer feedback, initialized/xAPI/score. Capture browser console/network errors and screenshots/traces as CI artifacts. No acceptance from DOM shell visibility alone.
4. **WS-E Restart persistence (immediately after browser save/load).** Run server process A, create/save content using HTTP/browser; stop A; run process B with the same temporary data root; open editor and player endpoints; compare ID, metadata, params, library version and package/content hashes. Add negative tests for missing/corrupt file and stale/conflicting write.
5. **WS-F Workflow (can progress in parallel as local-only pure logic).** Implement explicit transition function/table, actor policy supplied by server, optimistic revision, immutable version checksum, idempotency key and append-only audit event. Test all allowed/denied transitions, stale revision, duplicate key, actor spoofing, self-approval policy and withdrawal. Persist only in temporary local test storage; do not use Neon/Production DB.
6. **WS-F Isolation / HP7 (design and test planning parallel; provisioning waits).** Derive CSP and iframe requirements from the exact pinned assets. Build a local adversarial test matrix for cookie non-forwarding, origin checks, grant audience/version/expiry/replay/revocation, IDOR and abuse. No production origin, DNS, TLS, cloud storage or deployment before explicit approval.
7. **HP8 Final acceptance.** Run the full exact-SHA CI matrix only after WS-B/C/E/F evidence is attached. Close GPL/third-party notices with Owner/counsel decision; add performance/resource, recovery/restore, retention, accessibility and operator runbook evidence. Require explicit release approval. HP8 remains NOT STARTED until then.

### Guardrails dan process corrections
- Keep all changes on `main`; no feature branch. Commit engineering changes serially: one commit, wait for all exact-SHA CI jobs to reach terminal state, inspect failures/logs, then continue.
- The CI evidence child commit is metadata/evidence automation; it does not count as a second engineering workstream and must not be used as acceptance proof for a later SHA that was not tested.
- Do not run simultaneous writes to the same file. Roadmap update follows each completed package, and final roadmap update records exact commits, workflow run IDs, conclusions, blockers and next actions.
- Do not change CI workflow automation in this pass unless a concrete defect is proven; review the existing evidence-commit behavior separately before altering it.
- No Production DB reads/writes/schema/RLS/migrations, no Vercel deploy, no DNS/domain/TLS changes, no cloud/object storage/worker provisioning, no paid activation or secret changes without explicit Owner approval.
- Do not request genuine Lumi exports yet. Do not claim browser execution, restart persistence, workflow/isolation security, or production readiness without the corresponding reproducible evidence.



## 2D. Eksekusi lanjutan maraton — 2027-01-02 (v1.28)

Bagian ini memperbarui status berdasarkan bukti pipeline terbaru. Bagian historis tetap dipertahankan.

### Engineering commit dan exact-SHA CI
- Engineering commit: `d1503f5b26f14b291422f0e08f3b3d0cbdcecd1a` — `test(browser): target actual MultiChoice Use action`.
- CI run #142: `53320933957`, dipicu untuk exact engineering SHA di atas. Baseline/unit-contract, dependency/SBOM, dan acquisition/verification asset jobs telah SUCCESS.
- CI real Lumi HTTP + restart job telah SUCCESS. Browser Create → Edit → Save → Reload → Preview → Play job masih QUEUED pada pemeriksaan terakhir; jangan menandai WS-E browser PASS.
- CI workflow otomatis membuat evidence child commit `8a9790fd1cd70acb09f1c385a323cd23e0a1ba07` pada `main`. Child commit ini hanya memperbarui lockfile/SBOM evidence; ia bukan engineering acceptance SHA.

### Temuan dan tindakan browser E2E
- Run #141 (`53318496870`) lulus pada baseline, asset acquisition, dependency/SBOM, dan real HTTP/restart, tetapi gagal pada browser E2E.
- Trace Playwright menunjukkan locator regex luas `/Use|Select|Create|Continue/` justru memilih heading dengan accessible name "Select content type", bukan tombol Use di detail MultiChoice. Akibatnya H5P Hub kembali menutup panel dan editor tidak pernah menerima pilihan library.
- Perbaikan pada `d1503f5b` menargetkan `.h5p-hub-content-type-detail button.h5p-hub-button-primary` dengan teks tepat `Use`, dan memperbaiki argumen opsi `page.waitForFunction` agar timeout diterapkan pada parameter options yang benar.
- Acceptance browser tetap menuntut alur UI nyata; tidak boleh mengganti dengan pemanggilan callback langsung atau seed-only flow.

### Status penerimaan terkini
| Workstream | Status | Bukti saat ini | Sisa gerbang |
|---|---|---|---|
| WS-A — Supply chain | **TECHNICAL INVENTORY COMPLETE / LEGAL OPEN** | Exact lockfile, 107-component SBOM, npm audit, no install lifecycle script, manual esprima BSD-2-Clause resolution | Third-party notices bundle dan Owner/counsel decision atas GPL-3.0-or-later dan distribusi |
| WS-B — Browser assets | **ACQUISITION + HASH VERIFICATION PASS / COMPATIBILITY OPEN** | CI #142 asset job SUCCESS; Core 67 files, Editor 216 files, 57 required paths, provenance dan per-file SHA manifest | Real browser load/compatibility (bergantung WS-E); Editor PHP candidate API 1.28 compatibility; legal review |
| WS-C — Real HTTP | **PASS FOR LOCAL SYNTHETIC VERTICAL SLICE** | CI #142 real Lumi HTTP job SUCCESS: package upload/install, create/save/load/player, library/content/temp-file retrieval, multipart dan Range checks | Tambahkan/pertahankan negative auth, malformed/range/upload abuse evidence; bukan production adapter acceptance |
| WS-E — Browser | **IN PROGRESS / NOT ACCEPTED** | Browser harness dan Playwright run; selector bug telah diperbaiki pada `d1503f5b`; CI #142 browser job queued | Successful exact-SHA browser Create → Edit → Save → Reload → Preview → Play; answer feedback, xAPI/score, zero console/network errors |
| WS-E — Restart | **PASS FOR LOCAL SYNTHETIC FILESYSTEM** | CI #142 real HTTP + fresh-process restart job SUCCESS | Extend evidence for corruption/recovery/restore and operational retention; not cloud/production durability |
| WS-F — Workflow | **STATE MACHINE PASS / PERSISTENCE OPEN** | Pure transition module and tests for roles, transitions, immutable checksum, revision, idempotency and self-approval; earlier exact CI #121 passed | Persistent repository/API, atomic concurrency control, durable tamper-evident audit, authorization integration |
| WS-F — Isolation / HP7 | **DESIGN ONLY / BLOCKED** | Trust boundary and threat/security acceptance design | Local grant/CSP/iframe/cookie/replay/revocation/IDOR tests; production origin requires explicit approval |
| HP8 | **NOT STARTED** | Acceptance ledger and technical evidence partially populated | Browser pass, workflow persistence, isolation security, legal, performance, recovery, accessibility, runbook and explicit release approval |

### Next execution order
1. Wait for CI #142 browser job to reach terminal state and inspect its full log/artifacts. If it fails, diagnose from the exact trace and make one targeted fix before the next commit.
2. Once browser passes, add a separate browser fresh-process restart assertion using the same content ID and compare metadata, params, library version and content checksum.
3. Implement WS-F local file-backed workflow repository with atomic writes, revision checks, audit integrity verification and concurrency tests. Keep it DB-free and local-only.
4. Implement HP7 local test-only launch grant verifier: signed short-lived claims bound to audience, content ID, immutable version and session; expiry/revocation/replay rejection; exact Origin checks. Do not provision or enable a public content origin.
5. Build notices and legal evidence inventory; GPL distribution question remains a release blocker pending Owner/counsel decision.
6. Update this roadmap again with exact CI run, browser outcome, commits, blockers and evidence paths before declaring the next package complete.

### Guardrails
No Production DB/schema/RLS writes, Vercel deploy, domain/DNS/TLS provisioning, cloud storage/worker provisioning, or active-content production delivery. Keep all engineering changes on `main`, one engineering commit at a time, and wait for exact-SHA CI before continuing. CI evidence child commits do not substitute for engineering test evidence.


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
**Status:** HTTP boundary, real-object API bridge and local filesystem runtime factory are implemented; real-object HTTP integration remains OPEN.
- Preferred adapter: official `@lumieducation/h5p-express@11.0.46`, source in Lumi monorepo tag `v11.0.46` (peeled commit `26e254d5d1d6850a6137976f9b926822f518d5ae`). Its package manifest depends on `@lumieducation/h5p-server ^11.0.46` and Express `5.2.1`.
- Official Express adapter covers AJAX, content/library/temp files, params, download, user data, finished data, and static Core/Editor assets. It does not provide CADAS content CRUD pages or the Web Component editor/player model endpoints.
- `src/lumi/local-http-server.mjs` provides the local HTTP boundary and mounts the official Express router; current tests still use injected API functions and a fake router.
- `src/lumi/server-api.mjs` bridges `H5PEditor.render/getContent/saveOrUpdateContentReturnMetaData` and `H5PPlayer.render` to the boundary.
- `src/lumi/local-runtime.mjs` now composes `H5PConfig`, `H5P.fs(...)`, `FileContentUserDataStorage`, `H5PPlayer`, explicit synthetic-user permission checks, the API bridge and the official Express router over one local filesystem root. It requires explicit Core/Editor asset paths and does not provision assets.
- CI #79 passed on runtime-factory commit `83e6c76766040d0e7a5c18818388be10c9042c58` (run `53285436970`). This verifies only the current baseline checks; the new runtime factory was not yet included in the `npm run check` script and no real-object integration test was run.
- Inspection of the pinned Lumi Express save controller confirms the upstream callback contract requires `params.params`, `params.metadata`, `library`, and `user`; it maps content IDs `new` and `undefined` to an undefined ID and passes `body.library` directly to `saveOrUpdateContentReturnMetaData`. The CADAS boundary currently validates `library` as an object and does not accept the `new` sentinel; reconcile this before declaring callback compatibility.
- Next: align HTTP save validation and new-content ID semantics with the upstream controller, add the runtime factory to syntax checks, then exercise actual Lumi objects and local filesystem storage in integration tests.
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
| WS-C | HTTP boundary + real-object API bridge + `src/lumi/local-runtime.mjs` filesystem runtime factory; CI #79 green, but runtime factory not in syntax-check script and no constructed-object HTTP test yet | IMPLEMENTATION PARTIAL / UNVERIFIED | Align save callback contract, add factory syntax check, then real-object integration tests |
| WS-D | Root and seven dependency source commits/version metadata pinned; recursive edges partially inspected | SOURCE DISCOVERY PARTIAL | Resolve three missing nodes, archives, hashes and licenses |

Detailed evidence:
- `docs/workstreams/WS-A-LICENSE-SUPPLY-CHAIN.md`
- `docs/workstreams/WS-B-LUMI-RUNTIME-ASSETS.md`
- `docs/workstreams/WS-C-SERVER-ADAPTER.md`
- `docs/workstreams/WS-D-MULTIPLE-CHOICE-LIBRARY.md`

## 7. Immediate next execution
1. Resolve exact distributable archives, SHA-256 and compatibility for the complete WS-D graph.
2. Pin WS-B Core/Editor assets.
3. Complete the local runtime factory with `H5PConfig`, `H5P.fs`, `H5PPlayer`, explicit synthetic permission system, local directories and official `h5p-express@11.0.46`; then run real-object HTTP integration tests.
4. Join WS-B/C/D for browser Create/Edit/Save/Reload/Preview/Play.
5. Prove restart persistence (WS-E).
6. Complete WS-A owner/counsel decision and notices before any redistribution/release.
7. Implement WS-F; then HP8. No deploy/provisioning without explicit approval.

## 9. Revised implementation plan — vertical slice first (2027-01-02)

**Goal:** complete the five requested acceptance items using a real Lumi 11.0.46 + H5P.MultiChoice runtime and synthetic content. Do not treat source discovery, mocked callbacks, package import smoke tests, or unit tests as end-to-end acceptance.

### Execution policy
- Execute work in the order below. Read-only source/provenance research and test design may be parallelized; writes to `main` remain serial.
- Each code commit must be followed by CI for that exact SHA. Do not start the next commit until that CI is terminal.
- Do not add an upstream demo stack or use an unpinned CDN. Pin every new direct dependency and review its full transitive graph and license.
- The initial runtime is local-only and uses synthetic identity/content plus filesystem persistence. It is not a production architecture.
- Do not use the authenticated LMS origin for active H5P. Browser PoC is isolated/local only; production delivery remains fail-closed until HP7 passes.
- CI may download upstream archives only from pinned immutable refs, verify SHA-256 before extraction, and retain a provenance manifest. Never substitute source commit SHA for archive SHA-256.
- If a required upstream archive or license cannot be independently verified, record the blocker and do not fabricate a hash or mark acceptance PASS.

### Phase 1 — WS-D package closure
1. Resolve the complete recursive dependency closure of H5P.MultiChoice 1.16.27, including runtime and editor-only libraries.
2. Acquire exact upstream distributable archives for each selected library from immutable tags/commits or official H5P download endpoints.
3. Record repository, immutable source ref, archive URL/source, archive filename, byte length, SHA-256, library machine name/version, dependency edges, and license/notice evidence.
4. Validate archive paths, symlinks, compression ratio/size, duplicate entries, metadata consistency, undeclared dependencies, and executable content handling.
5. Build synthetic valid MultiChoice .h5p fixtures and adversarial fixtures (path traversal, malformed metadata, missing dependency, oversized/compression bomb, symlink/duplicate entry, invalid ZIP).
6. Prove safe validate/import/export round-trip without executing package code during validation.
**Acceptance:** complete archive manifest + SHA-256 for every closure node; valid round-trip and adversarial suite passes.

### Phase 2 — WS-B runtime assets
1. Use Lumi v11.0.46 `editorAssetList.json` and `playerAssetList.json` as the exact asset contract.
2. Pin a Core API 1.28-compatible Core library and matching Editor asset source/release; explicitly resolve the editor asset version rather than assuming the latest branch is compatible.
3. Stage the exact Core and Editor asset files required by both manifests. Include license/notice files and source provenance.
4. Produce a deterministic asset manifest with path, byte length, SHA-256, source ref, and license.
5. Add automated checks for every manifest path, hash, required script/style ordering, and absence of mutable CDN references.
**Acceptance:** all declared runtime/editor assets exist, match hashes, and load successfully in the browser harness.

### Phase 3 — WS-C local HTTP server
1. Add the exact reviewed `@lumieducation/h5p-express@11.0.46` adapter only after confirming package entry exports, peer/dependency compatibility, and license implications. Pin exact Express version and lockfile.
2. Construct H5P configuration and filesystem storage using the Lumi 11.0.46 APIs. Keep all paths under a dedicated temporary test data root.
3. Create a server-owned synthetic user and explicit permission implementation. Never read identity/roles from browser request bodies or headers.
4. Mount the official AJAX router with server-populated `req.user` and translation callback. Add the Web Component editor/player model and save endpoints.
5. Implement bounded JSON/multipart handling and validate content IDs, library identifiers, metadata, filenames, byte ranges, file sizes, and errors. Return safe HTTP status codes without stack traces or filesystem paths.
6. Add HTTP integration tests for create, editor load, save, existing editor load, player load, AJAX/static assets, authorization denial, malformed IDs/payloads, missing files, range requests, and size limits.
**Acceptance:** real HTTP integration tests pass against Lumi server objects and local filesystem storage; authorization and negative cases pass.

### Phase 4 — WS-E browser vertical slice
1. Install and pin Playwright in the test toolchain; run Chromium in CI.
2. Serve the real H5P Web Components, Core/Editor assets, server routes, and a real synthetic MultiChoice library closure.
3. Browser test: Create → Edit → Save → Reload → Preview → Play.
4. Assert editor/player lifecycle events, network requests, saved content ID, persisted parameters/metadata, rendered questions, answer feedback, and score/xAPI behavior.
5. Save Playwright traces/screenshots/videos only as CI artifacts on failure; do not use mock editor/player models in the acceptance test.
**Acceptance:** one deterministic browser E2E test passes using the real Lumi/H5P stack and synthetic content.

### Phase 5 — restart persistence
1. Save content through HTTP API and record ID, metadata, and content/package checksums.
2. Stop the first server process completely.
3. Start a fresh process against the same local filesystem root.
4. Reload editor and player models and compare ID, metadata, parameters, library versions, and checksums.
5. Test corrupt/missing content and concurrent/conflicting saves; ensure fail-closed behavior.
**Acceptance:** fresh-process restart test proves saved content remains readable and integrity checks pass.

### Final acceptance ledger
| Requested item | Required evidence | Status at v1.15 |
|---|---|---|
| 1. WS-D archive manifest, SHA-256, valid/adversarial fixtures | Archive bytes + hashes + package suite | OPEN |
| 2. WS-B complete Core/Editor bundle | Pinned asset manifest + browser load test | OPEN |
| 3. WS-C local HTTP server/storage/permission/callbacks | HTTP integration suite | OPEN |
| 4. Browser Create → Edit → Save → Reload → Preview → Play | Real Playwright E2E | OPEN |
| 5. Restart server and reopen content | Fresh-process persistence test | OPEN |

### Definition of done
All five items above have test evidence attached to a successful exact-SHA CI run. A green baseline/unit/supply-chain workflow is not sufficient. HP7 isolation and WS-A legal distribution review remain independent release blockers; passing the local PoC does not authorize production deployment or redistribution.

## 10. Current execution progress — 2027-01-02

| Work item | Implemented in repository | Verified evidence | Status |
|---|---|---|---|
| Roadmap execution plan | Five-phase plan and acceptance ledger | Commit `80b8b0c404e318fbd0ba63f065b67927b5e6ec4a` | COMPLETE |
| WS-C dependency selection | Exact `@lumieducation/h5p-express@11.0.46`, Express `5.2.1`, Supertest `7.3.2` pinned | Clean install + consuming graph CI #74 | DEPENDENCIES PINNED |
| WS-C HTTP boundary | `src/lumi/local-http-server.mjs`: server-owned identity injection, editor/player/save routes, authorization hooks, official AJAX router mount, bounded JSON and safe errors | HTTP boundary tests in `test/lumi/local-http-server.test.mjs`; CI #74 | CONTRACT TESTS PASS; REAL H5P OBJECT WIRING OPEN |
| CI test environment | Repository job now runs `npm ci` before syntax/unit/integration tests | CI #73 and #74 | FIXED |
| WS-D archive closure | Existing validator adversarial suite covers ZIP structure, data descriptors, traversal, symlinks, ZIP64, CRC, size/ratio and malformed manifests | CI #74 baseline test suite | VALIDATOR TESTS PASS; REAL LIBRARY ARCHIVES/HASHES OPEN |
| WS-B asset bundle | Asset list source discovery remains in place | No complete pinned asset bundle or browser load evidence yet | OPEN |
| Browser vertical slice | No real browser E2E yet | No Playwright acceptance run | OPEN |
| Restart persistence | Existing local object-store tests prove new-instance reads at object-store contract level only | Not yet a fresh H5P server process restart | OPEN |

Important qualification: the new HTTP tests use injected API functions and a test router to verify the HTTP boundary, server-owned identity, authorization ordering and error handling. They do not yet prove that real H5PEditor/H5PPlayer instances, the real Lumi AJAX router, actual H5P library assets and a real MultiChoice package work together. Do not mark WS-C acceptance or WS-E PASS from these tests alone.

CI history for this implementation slice:
- CI #71 on `2f86496cd88b399cb125450543cd88f8e75c5d17`: SUCCESS for dependency installation and repository baseline at that point.
- CI #72 on `ce83c0bcf997950b2933f26b0adfc1353fbfebce`: FAILED because repository tests ran without installing dependencies; this was a CI workflow defect, not a product test failure.
- CI #73 on `56c5b6ef61cabf1d59a2f05ac5f452036d74ae51`: SUCCESS after adding `npm ci` to the repository test job.
- CI #74 on `87611d2c95e7a44b31ab12501ada253badb2f7e2`: SUCCESS; syntax and repository tests pass, and dependency graph/SBOM job passes.

## 11. Current execution update — 2027-01-02 (v1.21)

### Paket 1 — Runtime factory Lumi

| Kriteria | Implementasi / bukti | Status |
|---|---|---|
| Factory `src/lumi/local-runtime.mjs` | Mengimpor `H5PConfig`, `fs` dan `H5PPlayer` dari Lumi 11.0.46; merangkai editor, player, API bridge dan HTTP app | IMPLEMENTED |
| Direktori lokal tunggal | Membuat `libraries`, `temporary`, `content`, dan `user-data` di bawah `dataDir` | IMPLEMENTED |
| Permission system sintetis eksplisit | Memeriksa ID synthetic user pada operasi content/user data/temp/general | IMPLEMENTED, LOCAL POC ONLY |
| HTTP/API composition | Factory mengembalikan app, api, config, editor, player, paths dan user; app memasang router resmi Lumi | IMPLEMENTED |
| Save callback boundary | Mengizinkan library string/objek; endpoint mengenali sentinel `new`/`undefined`; CI #81 SUCCESS | CONTRACT FIX IMPLEMENTED |
| Syntax gate | `npm run check` mencakup `src/lumi/local-runtime.mjs`; CI #83 SUCCESS | PASS |
| Runtime construction test | `test/lumi/local-runtime.test.mjs` menginisialisasi factory, memverifikasi objek editor/player Lumi nyata, satu root filesystem dan wiring API/app; CI #86 SUCCESS | PASS FOR PAKET 1 |

**Paket 1 assessment:** **PASS — Runtime factory Lumi selesai.** Empat butir Paket 1 telah diimplementasikan dan construction test dengan objek Lumi nyata lulus di CI #86. Ini menutup Paket 1 sesuai lingkupnya: konfigurasi, filesystem storage, explicit synthetic-user permission system, dan composition ke API bridge/HTTP app. Ini tidak menutup Paket 2: endpoint HTTP real-content flow, save/reload/player/AJAX, browser E2E atau persistence restart tetap OPEN.

### CI dan commit paket 1
- CI #79 SUCCESS pada `83e6c76766040d0e7a5c18818388be10c9042c58` (factory dibuat; saat itu belum masuk syntax check).
- CI #80 SUCCESS pada roadmap `4a50f5617ece53ca80e2c74569512893a1ea8461`.
- CI #81 SUCCESS pada `c3fc0bece79973dac493e6941b69b37c953e7d1c` (save boundary menerima library string/object dan create sentinel).
- CI #82 SUCCESS pada dokumentasi WS-D `e28a975422130aa87a9083e0e600e5eb8920071b`.
- CI #83 SUCCESS pada `34cedda7883f396780df8a69b9ec86fab05c4dc1` (run `53288581166`); factory masuk syntax check.
- CI #85 FAILED pada `7b45da8a85ff232dbe9a0c6c02be9590321ed483` karena test menemukan default import `h5pAjaxExpressRouter` tidak valid.
- Perbaikan named export pada `9276c3a8414b8b0acc47bdab15ead90b151b0aee`; CI #86 SUCCESS (run `53289083779`). Test menginisialisasi factory dan memverifikasi objek Lumi nyata, direktori filesystem dan wiring.

### Langkah berikutnya
1. **Paket 1 ditutup — PASS** berdasarkan CI #86 dan real-object construction test.
2. Lanjut Paket 2: HTTP integration terhadap objek Lumi nyata untuk create/load/save/reload/player/AJAX, permission denials dan malformed/missing files.
3. Paket 3 (library archive closure) dan Paket 4 (Core/Editor assets) tetap workstream terpisah dan menjadi prasyarat browser E2E.

## 11B. Paket 2 — Real Lumi HTTP integration and callback contract (2027-01-02)

### Implementasi dan evidence
- Added `test/lumi/local-runtime-http.integration.test.mjs` and executed the local HTTP app composed by `createLocalLumiRuntime()` with real Lumi editor/player instances and official `h5pAjaxExpressRouter`.
- Real-runtime HTTP tests cover new editor model response, safe not-found behavior for unknown content IDs, malformed save request rejection, official router mount probe, and ignoring browser-supplied identity headers.
- Corrected `src/lumi/server-api.mjs`: Lumi `H5PEditor.getContent()` returns `{ h5p, library, params: { metadata, params } }`; the Web Component requires `library`, `metadata`, and content `params` as top-level fields. The bridge now flattens this exact contract.
- Added `test/lumi/server-api.test.mjs` covering existing editor model shape, new editor model behavior, and save callback payload forwarding including library string and nested params.
- CI #89 SUCCESS on `5c7a761d1ece631c9692ce445fb816a6edcd915c` (run `53290433473`): real Lumi runtime HTTP integration tests, baseline tests, and consuming graph/supply-chain job passed.
- CI #91 SUCCESS on `f030c7de68e04351a4de686abefdca888a8c2180` (run `53291941966`): server API contract tests, syntax/baseline suite, consuming graph audit/SBOM/import smoke test, and evidence commit job passed. Workflow evidence child HEAD: `04b076e5c1c46173cae761be050f72d4ba750427`.

### Paket 2 assessment
**PARTIAL PASS — HTTP boundary and Lumi callback/model contract tests pass.** This is not full Paket 2 acceptance. The current real-runtime test uses empty asset directories and no valid H5P library fixture. Therefore it does not prove successful H5P content save, reload from storage, player rendering of an activity, real content/temp-file byte-range delivery, or complete browser AJAX workflows. Those remain blocked by WS-D distributable library closure and WS-B Core/Editor asset closure. No real Lumi export was requested or used.

### Remaining Paket 2 acceptance
1. Use the verified synthetic MultiChoice library closure and valid package fixture from WS-D to exercise actual save and reload.
2. Use complete pinned Core/Editor assets from WS-B to validate actual AJAX library/content/temp-file routes and browser loading.
3. Test real player model and activity execution, plus permission denials and missing file/range behavior against populated storage.
4. Run browser Create → Save → Reload → Preview/Play and fresh-process persistence only after the two asset prerequisites pass.

## 11A. Historical snapshot — v1.17

| Item | Latest repository evidence | Status |
|---|---|---|
| Lumi real-object API bridge | `src/lumi/server-api.mjs` calls Lumi editor render/getContent/save and player render methods; renderer is switched to return model objects | IMPLEMENTED, NOT YET INTEGRATION-TESTED |
| Syntax check | `package.json` check script includes `src/lumi/server-api.mjs` | IMPLEMENTED; exact-SHA CI result not yet visible |
| HTTP boundary | Existing `src/lumi/local-http-server.mjs` still accepts injected API functions | CONTRACT TESTS ONLY; real Lumi runtime not wired |
| Filesystem runtime | No factory yet constructing H5PConfig, H5P.fs and H5PPlayer on one local data root | OPEN |
| Editor save contract | Bridge expects `body.params.params`, `body.params.metadata`, and `body.library`; must be confirmed against actual Web Component callback payload | OPEN |
| Core/Editor assets | No complete pinned asset bundle with hashes | OPEN |
| MultiChoice libraries | Source candidates identified; distributable archives and complete recursive hash manifest remain open | OPEN |
| Browser E2E | No real Playwright vertical slice | OPEN |
| Restart persistence | No fresh-process H5P server restart proof | OPEN |

The latest implementation commits are:
- `2f54e07bb76dfddbca1d4b365131214d92fd55ca` — add `src/lumi/server-api.mjs`.
- `346be06f0b90c23b0660adf5fc90aa44d69d5857` — include bridge in syntax checks.
- CI workflow result for `346be06f0b90c23b0660adf5fc90aa44d69d5857` was not returned by the repository workflow lookup at the time of this update. Do not claim CI PASS.

### Revised next execution sequence
1. **WS-C runtime composition:** inspect exact exported constructors and permission interfaces; create a local-only factory that initializes config and filesystem-backed editor/player against one dedicated test root. Keep network fetching/content hub disabled for deterministic local trials.
2. **WS-C real integration tests:** test create editor model, save new content, read existing editor model, player model, official AJAX endpoints, content/library/temp file routes, permission denials, malformed requests, range and size limits. Replace fake-router tests as the sole evidence; retain focused boundary tests.
3. **Confirm editor contract:** inspect the pinned webcomponent source and capture its actual save callback payload. Adapt the bridge and HTTP endpoint to the real callback, including new-content sentinel/undefined ID semantics and response shape.
4. **WS-D + WS-B artifact closure:** acquire genuine official H5P library archives and Core/Editor assets from pinned sources; record byte length, SHA-256, version, dependency edges and license. Never substitute Git commit hashes for archive hashes. Generate a valid synthetic MultiChoice package only after all required library nodes are present.
5. **Local browser harness:** wire actual Web Components and static assets; use Playwright Chromium to test Create → Edit → Save → Reload → Preview → Play and assert answer feedback/score. No mock models in acceptance E2E.
6. **Fresh-process restart:** stop process, relaunch against same local data root, reopen and compare content metadata/parameters/library versions and checksums.
7. **Update roadmap and CI evidence:** only mark each gate PASS when its exact acceptance suite succeeds on exact SHA. Keep production deployment blocked pending isolation and legal review.

### Change log
### 1.24 — 2027-01-02
- Final deterministic Paket 3 rebuild: fixed ZIP timestamps/file attributes; final `.h5p` SHA-256 `60f60e6ba624afd59e693a11e01a5f50ed5ce6d01c94f865f0731dc924862d37` (5,884,154 bytes, 386 entries). Workflow run `53308135110` SUCCESS; CI #111 / run `53308135020` SUCCESS on exact SHA `268b8e3125c846c28ca44238465296bdbddfd736`.
- Final acquisition artifact ID `18469479502`, artifact ZIP SHA-256 `f8bb7a80d4872e759b481051c5f619057b03e23864f8b715ce516ff627b74d87`. Evidence files updated to the final run and hash.

### 1.23 — 2027-01-02
- Paket 3 / WS-D accepted for pinned H5P.MultiChoice source archive closure and synthetic package validation. GitHub Actions run `53307705077` SUCCESS; 11 upstream archives byte-hashed, 13 recursive dependency edges resolved, 8 runtime + 3 editor libraries included.
- Synthetic fixture `CADAS-MultiChoice-1.16.27.synthetic.h5p`: 5,884,154 bytes, SHA-256 `9ba1ace26b534e8a4b11e3a89cf5b6783a3c367276c753ae6b74a7371293ce9a`; 386 ZIP entries. The validator's bounded entry cap increased from 256 to 512; single-token H5P machine names such as `FontAwesome` are now accepted.
- Evidence committed under `docs/evidence/hp1/ws-d-multichoice-*`. Browser rendering, Lumi server persistence/import-export round-trip, isolated-origin gate and Production readiness remain open under WS-B/WS-C/E2E.

### 1.22 — 2027-01-02
- Paket 3: added GitHub Actions archive-acquisition workflow for pinned upstream H5P library source archives. Two historical dependency repository slugs for FontAwesome and jQuery.ui returned 404 and remain unresolved; archive workflow attempts exposed and fixed a Python report syntax issue.
- CI #96 SUCCESS on exact SHA `d54f124451f0ca6acbb1c14b9b1e2e3426949e91` (run `53306564939`) validates repository baseline/tests only; it does not mean archive acquisition succeeded. No archive manifest, archive SHA-256, genuine `.h5p` fixture or round-trip evidence has been produced.
- Paket 3 remains NOT COMPLETE. WS-D evidence doc records the acquisition workflow and concrete remaining blockers.

### 1.21 — 2027-01-02
- Added real Lumi runtime HTTP integration tests in CI #89 (run `53290433473`) and corrected the existing editor model response shape to match the pinned Lumi Web Component contract.
- Added server API contract tests for new/existing editor models and save payload forwarding; CI #91 (run `53291941966`) SUCCESS on exact SHA `f030c7de68e04351a4de686abefdca888a8c2180`.
- Paket 2 remains PARTIAL PASS: HTTP and callback contract tests pass, but actual H5P save/reload/player/AJAX file flows remain open pending WS-D library archives and WS-B Core/Editor assets.

### 1.20 — 2027-01-02
- Menutup Paket 1 sebagai PASS setelah real-object runtime construction test lulus pada CI #86, exact SHA `9276c3a8414b8b0acc47bdab15ead90b151b0aee` (run `53289083779`).
- Test memanggil `createLocalLumiRuntime()` dengan direktori asset fixture lokal dan temporary data root; memverifikasi real Lumi editor methods, `H5PPlayer` instance, empat direktori filesystem, local-only config, API bridge dan HTTP app.
- Menemukan dan memperbaiki default import router yang undefined; `h5pAjaxExpressRouter` sekarang diimpor sebagai named export. CI #85 gagal pada test ini; CI #86 rerun lulus.
- Menambahkan `test/lumi/local-runtime.test.mjs` dan syntax check untuk `src/lumi/local-runtime.mjs`.
- Paket 2 real HTTP content flow, Paket 3 MultiChoice archive closure, Paket 4 Core/Editor assets, browser E2E dan restart persistence tetap OPEN.

### 1.18 — 2027-01-02
- Recorded local-only Lumi runtime factory commit `83e6c76766040d0e7a5c18818388be10c9042c58` and CI #79 SUCCESS (run `53285436970`); clarified that the runtime factory itself was not yet covered by the package syntax-check script and no real-object integration test had run.
- Inspected the pinned Lumi Express save controller: it accepts the `new`/`undefined` content-ID sentinels and forwards `body.library` directly to `saveOrUpdateContentReturnMetaData`.
- Logged a concrete callback mismatch in the CADAS HTTP boundary (object-only library validation and missing `new` sentinel handling) as the next fix; no browser callback compatibility claim.
- Kept WS-B asset pinning, WS-D archive closure, browser E2E, fresh-process restart, HP7 isolation and legal distribution review OPEN.

## 12. Change log archive
### 1.16 — 2027-01-02
- Recorded first WS-C HTTP adapter boundary and its test suite. Explicitly distinguished boundary contract tests from real Lumi HTTP integration.
- Added pinned `h5p-express@11.0.46`, `express@5.2.1`, and `supertest@7.3.2`; GPL-3.0-or-later review remains required for distribution.
- Fixed CI repository job to install the pinned dependency graph before running tests. CI #74 SUCCESS on exact SHA `87611d2c95e7a44b31ab12501ada253badb2f7e2`.
- WS-D archive closure, WS-B asset bundle, real-browser vertical slice and fresh-process H5P restart persistence remain OPEN.

### 1.15 — 2027-01-02
- Replaced the previous broad next-steps list with an executable five-phase vertical-slice plan: WS-D archives/fixtures, WS-B assets, WS-C local HTTP integration, real-browser Playwright E2E, and fresh-process persistence.
- Added explicit evidence requirements, security boundaries, CI sequencing, and a five-item acceptance ledger. All five remain OPEN until exact evidence exists.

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


## 11C. Paket 3 — H5P library archive closure (2027-01-02)
**Status: NOT COMPLETE — acquisition workflow added; source archive evidence and valid package tests remain OPEN.**
- Added `.github/workflows/ws-d-acquire.yml` to download pinned upstream source archives on GitHub Actions, inspect `library.json` and license/notice files, compute byte-level SHA-256, and upload evidence.
- CI #96 SUCCESS on `d54f124451f0ca6acbb1c14b9b1e2e3426949e91` validates the repository baseline/tests, not the acquisition workflow output.
- Initial acquisition attempts failed: first due invalid FontAwesome/jQuery.ui repository slugs; second due a Python syntax error, subsequently fixed. A successful acquisition run has not yet been evidenced.
- Nine pinned library source candidates are in the current acquisition list. FontAwesome and jQuery.ui remain unresolved and are required dependency nodes, not optional exclusions.
- Remaining acceptance: resolve exact official archive sources for all dependency nodes; obtain and hash archive bytes; inspect embedded license/notice files; validate version/dependency closure; construct synthetic valid MultiChoice package; pass genuine package round-trip and adversarial ZIP tests.
- Do not mark WS-D, HP3 or HP4 PASS until the above evidence exists. No genuine Lumi export is requested.


## 11D. Paket 3 — H5P.MultiChoice library closure (2027-01-02)
**Status: PASS — bounded WS-D acceptance.**
- Pinned and acquired 11 official upstream source archives; byte-level SHA-256 and exact source commits are recorded in the immutable manifest.
- All 13 recursive runtime/editor dependency edges resolve against the selected exact versions. Eight runtime libraries and three editor libraries are included in the synthetic package.
- Built and validated `CADAS-MultiChoice-1.16.27.synthetic.h5p` (5,884,154 bytes; SHA-256 `9ba1ace26b534e8a4b11e3a89cf5b6783a3c367276c753ae6b74a7371293ce9a`; 386 ZIP entries).
- Acquisition + dependency closure + fixture build + production validator integration test + artifact upload all passed in GitHub Actions run `53307705077`.
- Validator remains bounded (512 entries; prior cap 256 rejected this complete package) and now accepts valid single-token H5P machine names such as `FontAwesome`.
- Evidence: `docs/evidence/hp1/ws-d-multichoice-archive-manifest.json`, `docs/evidence/hp1/ws-d-multichoice-package-evidence.json`.
- Scope is deliberately limited: this does not prove actual browser player rendering, live Lumi editor execution, persisted import/export round-trip, isolated-origin security or Production readiness. Those remain separate WS-B/WS-C/E2E gates.


## 2D. Status eksekusi maraton — 2027-01-03 (v1.29)

Bagian ini adalah status otoritatif terbaru dan mengoreksi status historis yang lebih lama.

### Verifikasi CI terbaru
- Main HEAD saat pemeriksaan: `414a63dd443faf5300fc84fc4a16f971a914b80b` (evidence child commit otomatis dari CI; parent engineering/roadmap SHA `2fe82ad66b117c950d13709a16686fe7ce5727fa`).
- CI #143 / run `53321076289` pada exact SHA `2fe82ad66b117c950d13709a16686fe7ce5727fa`: repository baseline SUCCESS; dependency lock/audit/SBOM SUCCESS; Core/Editor asset acquisition + path/hash/provenance validation SUCCESS; real Lumi HTTP package upload/save/load/Range/fresh-process restart SUCCESS; browser E2E FAILED.
- Browser failure terisolasi pada test harness: timeout 90 detik menunggu custom host event `editorloaded` setelah tombol Use. Trace dan screenshot membuktikan editor MultiChoice nyata telah terbuka di iframe dan form authoring dirender; namun test menunggu event yang tidak dipancarkan ke host window. Screenshot juga memperlihatkan form baru masih kosong, sehingga asumsi bahwa pemilihan tipe konten otomatis mengisi pertanyaan dari template tidak valid.
- Browser artifact run #143: artifact ID `18473949910`, SHA-256 ZIP `0513e260ed3cec9758f7c49fbaa046e6760c3fc0c30e24980cadc20acd9297ad`. Trace/screenshot diperiksa; bukti ini menunjukkan kegagalan test harness, bukan kelulusan alur authoring.
- CI #142 browser job sebelumnya CANCELLED karena push roadmap memicu workflow baru saat concurrency masih `cancel-in-progress: true`. CI #143 browser job berjalan sampai terminal dan FAILED karena timeout di atas. Orkestrasi concurrency masih perlu diperbaiki menjadi antrean (cancel-in-progress false).

### Status gate terkini
| Workstream / gate | Status | Bukti dan batas |
|---|---|---|
| WS-A — supply chain/legal | TECHNICAL INVENTORY PASS / LEGAL OPEN | Dependency audit/SBOM dibuat; konflik metadata lisensi H5P Editor Composer (GPL-3.0) vs klaim README MIT dan kewajiban notices/distribusi belum diputuskan Owner/counsel. |
| WS-B — Core/Editor assets | LOCAL ASSET ACQUISITION PASS | CI #143 mengunduh Core 67 files dan Editor 216 files; 57 required paths, provenance dan SHA-256 tervalidasi. Compatibility dan legal release review tetap harus dibatasi pada exact runtime graph. |
| WS-C — real HTTP | LOCAL SYNTHETIC PoC PASS | CI #143 membuktikan real Lumi HTTP package upload, save/load, file/Range flows dan process restart pada filesystem sementara. Bukan production durability/security acceptance. |
| WS-E — browser authoring/play | FAILED / FIX REQUIRED | Real editor UI tampil; test belum mengisi form dan menunggu event host yang salah. Belum ada bukti browser Create → Edit → Save → Reload → Preview → Play selesai. |
| WS-E — server restart persistence | LOCAL SYNTHETIC PoC PASS | Proses baru membaca konten dari filesystem sementara yang sama pada job HTTP integration. Browser-driven restart round-trip belum dibuktikan. |
| WS-F — workflow | STATE MACHINE IMPLEMENTED / PERSISTENCE OPEN | Pure lifecycle state machine ada; durable file-backed repository, atomic concurrency, audit integrity dan API authorization belum lengkap. |
| HP7 — isolation/security | BLOCKED / NOT ACCEPTED | Threat/design baseline saja; launch grant, origin isolation, CSP/cookie/replay/revocation dan adversarial tests belum lulus. |
| HP8 — final acceptance | NOT STARTED | Legal, security, browser, workflow persistence, recovery, accessibility, performance dan runbook masih terbuka. |

### Urutan kerja berikutnya
1. Perbaiki browser test agar menunggu DOM editor yang nyata di iframe (bukan event host yang tidak tersedia), lalu isi title/question/options/correct answer melalui UI; buktikan Save dan fresh reload.
2. Perbaiki CI concurrency ke `cancel-in-progress: false` agar commit roadmap/evidence tidak membatalkan acceptance run lain.
3. Ulangi browser E2E pada exact SHA; verifikasi Preview/Play, answer feedback, xAPI/score dan console/network errors. Setelah itu tambah browser-driven server restart pada data root yang sama.
4. Implementasikan WS-F durable local file-backed workflow repository: atomic write, optimistic revision, immutable version/hash, idempotency, append-only audit integrity dan concurrency/isolation tests. Semua test local/temp-only.
5. Tambahkan HP7 local-only grant verifier dan adversarial tests (expiry, audience, content/version/session binding, revocation, replay, origin, IDOR, CSP/iframe/cookie boundary). Tidak membuat production origin.
6. Selesaikan license/notices matrix berdasarkan dependency graph yang benar-benar didistribusikan dan catat keputusan Owner/counsel.
7. Setelah setiap engineering change, tunggu seluruh CI exact-SHA terminal, lalu update roadmap. HP8 tetap NOT STARTED sampai seluruh acceptance evidence dan persetujuan eksplisit lengkap.

### Guardrails
- Hanya branch `main`; commit engineering serial, satu per satu.
- Tidak ada Neon Production DB write/migration/schema/RLS, Vercel deploy, domain/DNS/TLS/provisioning, cloud storage/worker atau secret changes tanpa izin eksplisit.
- Synthetic content/identity dan local temporary filesystem saja; jangan meminta genuine Lumi export.
- Tidak mengklaim browser E2E PASS berdasarkan tampilan editor saja; acceptance harus mencakup isi form, save, reload, play, feedback, xAPI/score dan pemeriksaan error.


## 2E. Progress check dan koreksi blocker — 2027-01-03 (v1.30)

Bagian ini adalah status otoritatif terbaru. Status historis 2A–2D dipertahankan sebagai audit trail.

### CI exact-SHA terakhir
- Engineering/workflow SHA yang diuji: `e978a166cee8597fe20bb45f2fee4421b05482d8`.
- CI #146 / run `53321882348`: **FAILURE**, tetapi 5 dari 6 job selesai SUCCESS:
  1. Repository baseline, governance, syntax dan unit/contract tests — SUCCESS.
  2. Core/Editor asset acquisition dan provenance — SUCCESS.
  3. Dependency lock, clean install, npm audit, CycloneDX SBOM dan runtime smoke test — SUCCESS.
  4. Real Lumi HTTP package upload, save/load, Range, dan fresh-process restart — SUCCESS.
  5. Commit supply-chain evidence — SUCCESS.
  6. Browser Create → Edit → Save → Reload → Preview → Play — FAILED.
- CI #146 memastikan WS-C local synthetic PoC tetap PASS pada exact SHA ini; browser gate belum lulus.
- CI concurrency sudah diubah menjadi `cancel-in-progress: false`; run #146 berjalan sampai terminal, bukan dibatalkan oleh push berikutnya.
- Main HEAD saat pemeriksaan: `61e94e2d9e75bd0aca3484d12c216c6dcb32a1af` (evidence child commit otomatis setelah run #146). Engineering SHA yang diuji tetap `e978a166cee8597fe20bb45f2fee4421b05482d8`.

### Diagnosis browser failure — berdasarkan trace run #146
- Browser berhasil mengunduh asset, menjalankan Chromium, membuka Lumi Hub dan merender editor MultiChoice sungguhan.
- Test gagal saat menunggu response `POST /api/editor` status 201. Callback save tidak pernah mencapai endpoint tersebut.
- Trace menunjukkan editor mengirim request AJAX library ke URL malformed:
  `/h5p/ajax?action=libraries&?&templateId=3002458351&...`
  Server menjawab HTTP 400 `malformed-request`; kemudian komponen editor melaporkan `validation-error`.
- Ini menunjukkan query parameter `templateId` pada URL halaman test ikut mencemari URL AJAX Lumi. Browser test juga perlu memastikan seluruh required MultiChoice fields terisi dengan benar; screenshot menunjukkan field jawaban kedua kosong.
- Browser artifact run #146: ID `18474284514`, SHA-256 ZIP `5527c8106b3132d704e1849dbfc7302851b8d37f6bfc8ec2dd8d5393abd8a360`. Screenshot dan trace diperiksa.
- Jangan mengklasifikasikan ini sebagai kegagalan real H5P runtime keseluruhan: editor telah dirender, tetapi authoring/save belum lulus karena test harness/AJAX URL dan form validity. Juga jangan mengklaim browser PASS.

### Gate status terkini
| Workstream / gate | Status v1.30 | Bukti / batas |
|---|---|---|
| WS-A — supply chain/legal | TECHNICAL INVENTORY PASS / LEGAL OPEN | Audit/SBOM ada; lisensi dan distribusi GPL/third-party notices belum mendapat keputusan final. |
| WS-B — Core/Editor assets | LOCAL ASSET ACQUISITION PASS | CI #146: 67 Core files, 216 Editor files, 57 required paths, provenance dan hashes tervalidasi. |
| WS-C — real HTTP | LOCAL SYNTHETIC PoC PASS | CI #146 real package upload, HTTP save/load, Range dan restart process lulus. |
| WS-E — browser authoring/play | FAILED / FIX REQUIRED | Browser editor tampil; malformed AJAX URL karena query templateId dan validasi field menghalangi save. Belum ada end-to-end pass. |
| WS-E — process restart | LOCAL SYNTHETIC HTTP PASS | Fresh process membaca ulang data pada filesystem sementara yang sama; browser-authored content restart belum diuji. |
| WS-F — workflow | STATE MACHINE ONLY / PERSISTENCE OPEN | State machine tersedia; durable store, audit integrity, atomic concurrency dan authorization integration belum selesai. |
| HP7 — isolation/security | BLOCKED / NOT ACCEPTED | Grant, revocation, replay, origin/CSP/cookie boundary dan adversarial tests belum lulus. |
| HP8 — final acceptance | NOT STARTED | Belum memenuhi semua technical, legal, security, recovery, accessibility, performance, operational dan approval gates. |

### Rencana kerja berurutan
1. **Browser harness/AJAX URL:** ubah test page agar membaca `templateId` lalu menghapus query string dari browser URL sebelum H5P Editor diinisialisasi (atau pindahkan fixture ID ke mekanisme non-query yang aman). Tambahkan assertion bahwa URL AJAX yang terbentuk bersih dan request library tidak 400.
2. **Validasi form MultiChoice:** gunakan locator per answer row, re-query setelah setiap edit dinamis, pastikan minimal dua opsi terisi dan tepat satu jawaban benar; isi semua required feedback fields. Assert state form sebelum menekan Save.
3. **Save dan reload:** tunggu response aktual, periksa body/status dan content ID; buka ulang pada halaman tanpa query tambahan; pastikan pertanyaan, opsi, correct answer dan metadata tetap sama.
4. **Player:** buktikan rendered activity, submit jawaban benar/salah, feedback, xAPI verb/result/score dan nihil console/network errors.
5. **Browser restart:** simpan konten lewat browser, stop process A, start process B pada data root sama, lalu reload editor/player dan bandingkan ID/metadata/params/library/checksum.
6. **WS-F persistence:** implement file-backed local repository dengan atomic replace, revision conflict handling, immutable version/hash, idempotency dan append-only audit; tambahkan race/concurrency, restart dan tamper tests. Tetap temporary filesystem; jangan sentuh Neon.
7. **HP7 + WS-A legal:** local-only launch-grant verifier dan abuse matrix; final dependency/license/notices inventory serta keputusan Owner/counsel.
8. **HP8:** baru mulai acceptance final setelah browser, WS-F, HP7 dan legal gates tertutup; lengkapi recovery, accessibility, performance, runbook dan explicit approval.

### Proses dan guardrails
- Semua perubahan hanya pada branch `main`; satu engineering commit pada satu waktu dan tunggu seluruh CI exact-SHA terminal.
- `cancel-in-progress: false` dipertahankan supaya run acceptance tidak saling membatalkan.
- Tidak ada Production DB writes/migrations, Vercel deploy, public origin, DNS/TLS, cloud storage/worker provisioning atau secret changes tanpa izin eksplisit.
- Gunakan synthetic fixture/identity dan local-only runtime. Jangan meminta genuine Lumi exports.
- Roadmap harus diperbarui lagi setelah setiap paket engineering dengan SHA, run ID, job conclusion dan bukti yang dapat diperiksa.
