# HP-P2 / HP-P3 PoC Evidence

This is a subordinate implementation/evidence note, not a roadmap. The sole authoritative H5P Production phase/status/acceptance source is [docs/ROADMAP.md](ROADMAP.md). The LES CADAS LMS roadmap records cross-project dependencies only.

## Current implementation scope
- Node.js 22 package baseline with no third-party runtime dependency.
- Test-only local object store with size bounds, safe key syntax, SHA-256 integrity, immutable create semantics and restart/readback test.
- Content-version metadata contract for immutable version IDs, object key namespace, checksum and H5P library dependency descriptors.
- Defensive ZIP/H5P archive validator that inspects the central directory without extracting files; checks entry count, archive/per-file/total uncompressed size, compression ratio, path normalization, duplicate names, Unix symlink mode, encryption, compression method, local/central filename consistency, decompression bounds, CRC32, root h5p.json, main library/dependency descriptors and content/content.json.
- Synthetic ZIP fixture tests cover valid package acceptance, missing/malformed manifest, path traversal/absolute/duplicate paths, missing content, malformed dependencies, size/count limits, CRC corruption and truncated input.
- Node built-in test runner; CI remains DB-free.

## CI evidence

- H5P CI run #10 SUCCESS (52576098603) on commit fbf0d538729a416fefbf4f68df8461989767adba.
- H5P CI run #11 SUCCESS (52576196851) on commit 6900f24aaf230cd66ca969ce0941e14f91c47d52.
- H5P CI run #12 SUCCESS (52576372324) on commit 5ba554511292d45693ea95164598338f68c5cfbd.
- H5P CI run #13 SUCCESS (52576449318) on commit 681a29c2e7d310ba5c0036d574c26c0da72dfac8.
- H5P CI run #14 SUCCESS must not be inferred: run 52577576814 failed on e57eac99 after the metadata regex issue. The corrected lifecycle contract was later committed and needs exact-SHA evidence.
- H5P CI run 52577911712 SUCCESS on exact SHA c205660beb2cf37103ecbb77536e21eaa46cc221.
- H5P CI run 52578939178 was QUEUED when the P2 boundary-hardening patch commit 31d334e511e522522bdc304b6454f6bc158f8013 was inspected; no pass is claimed for that SHA.

## P2/P3 hardening checkpoint (2026-12-30)
- P2 adversarial fixture batch is on H5P `main` at exact SHA `9f56f6b63cf07f64023edce927936acb15aaf51c`.
- CI #25 / run `52582983234` — **SUCCESS** on that exact SHA. All 25 Node tests passed, including signed and unsigned data descriptors, descriptor metadata mismatch/truncation, symlink attributes, malformed local/central extra fields, ZIP64/encryption/unsupported compression rejection, invalid UTF-8 and ambiguous legacy filenames, traversal/case-collision paths, compression-ratio and total/per-file/count limits, CRC corruption and manifest/dependency checks.
- Earlier runs #21–#24 failed on fixture assertion issues, content-type guard escaping, and a concurrent directory-creation race. These were diagnosed from logs and corrected before #25; they are not counted as passing evidence.
- P3 now has a provider-neutral runtime adapter contract (`put/get/head`), reusable contract verifier, restart/readback checksum verification, immutable idempotency/conflict checks, concurrent same-byte and different-byte create tests, symlinked path rejection, and optional expected-checksum verification on reads.
- Local adapter remains explicitly test-only. It is not a production storage provider, and symlink checks do not claim resistance to hostile local filesystem TOCTOU races.
- Test corpus is entirely synthetic. No genuine H5P activity has been imported or rendered. P2/P3 are CI-verified PoC milestones, not full package compatibility or production storage acceptance.

- H5P CI run #10 SUCCESS (52576098603) on commit fbf0d538729a416fefbf4f68df8461989767adba: governance, syntax checks and unit/contract tests passed.
- H5P CI run #11 SUCCESS (52576196851) on commit 6900f24aaf230cd66ca969ce0941e14f91c47d52: validator added to syntax checks; governance, syntax and unit/contract tests passed.
- H5P CI run #12 SUCCESS (52576372324) on commit 5ba554511292d45693ea95164598338f68c5cfbd: evidence note updated; governance, syntax and unit/contract tests passed.
- Earlier CI failures #7 and #9 were caused by defects in the synthetic ZIP test builder/assertion; both were corrected and are not accepted as passing evidence.

## Explicit limitations
- The ZIP validator is a defensive PoC, not a complete ZIP implementation, malware scanner, SVG sanitizer, or proof of safe execution. ZIP64, encrypted entries and compression methods other than stored/deflate are intentionally rejected. Real-world package corpus testing is still required.
- Synthetic fixture bytes are generated in tests; no genuine H5P activity has yet been authored, imported, or rendered.
- Local filesystem adapter is deterministic test-only; not durable cloud storage and not for Production.
- No S3-compatible provider adapter, signed URL flow, lifecycle/retention, object versioning or cross-region durability.
- No H5P editor/player integrated yet. No genuine H5P package created or rendered.
- No database schema or Neon migration; metadata validation is an in-process contract only.
- No deployment, paid service, cloud bucket, domain or Production DB mutation.

## Engine provenance and licensing gate (2026-12-30)
- Upstream source review previously identified Lumi v11.0.46 and aligned package manifests at the matching upstream source revision. The reviewed server, Express, React, Web Components and related package manifests report the same version; the source package set requires Node.js >=22.12.0.
- This source-level matrix is not equivalent to npm artifact provenance. The npm registry packument/tarball metadata could not be retrieved in this execution environment; therefore `dist.tarball`, `dist.integrity` (SHA-512), `gitHead`, publisher/maintainer identity, npm provenance attestations/signatures and tarball-to-tag correspondence remain **UNVERIFIED**.
- Public search indexing showed a different npm-listed h5p-server version (11.0.23) and stale GitHub release-page indexing (v10.0.5), while the previously inspected upstream release API showed v11.0.46. These are inconsistent discovery surfaces, not sufficient evidence to select or install a package set.
- The reviewed upstream tag/commit was unsigned (`verified:false`, reason `unsigned`). An unsigned Git tag does not by itself prove maliciousness, but it does not provide signed-tag verification.
- Per-package license declarations in the reviewed source manifests are GPL-3.0-or-later. Complete transitive SBOM, license notices, advisories, npm publisher/provenance and redistribution obligations still require review.
- **Disposition: P0 BLOCKED. Do not add or install any Lumi package until registry metadata and tarball integrity/provenance can be independently verified and reconciled with the exact upstream source commit.** No Lumi dependency has been added.

## Security test coverage
Automated synthetic tests cover archive traversal and case collisions, data-descriptor variants, symlink attributes, malformed extra fields, compression-ratio and uncompressed-size bounds, CRC verification, unsupported ZIP64/encryption/compression, immutable storage-key validation, concurrent immutable creates, restart/readback and checksum mismatch rejection.
Still not covered/accepted: complete real-world H5P archive corpus, library dependency closure against an installed registry, malware scanning, MIME sniffing, SVG sanitization, isolated-origin/CSP browser tests, signed-grant expiry/replay, object-store IAM, production backup/restore and genuine Lumi interoperability.

## Lumi 11.0.46 registry artifact and provenance audit (2026-12-30)

### Execution
- Audit executed online in GitHub Actions on a hosted Windows runner (PowerShell 7.6.11), not on the operator's laptop.
- Workflow: `.github/workflows/lumi-registry-audit.yml`; script: `scripts/audit-lumi-registry.ps1`.
- Exact workflow run #4: `52585657313`, SUCCESS, head SHA `46cfeb475332fd59e1a8179e49f4b76b0929804d`.
- Repository CI #31: run `52585654017`, SUCCESS on the same SHA.
- Actions evidence artifact: `lumi-registry-audit-52585657313`, artifact ID `18172061646`, SHA-256 digest `2ab1b93aa0b03e633d2cafc00b01b87fc0e1625b36f579d303dab418189c1cc0`, retained by GitHub Actions for 14 days.
- No Lumi package was installed or extracted. Only registry metadata, original tarballs and attestation bundles were downloaded.

### Artifact integrity and signatures
- Exact candidate: nine `@lumieducation/*` packages at `11.0.46`.
- SHA-512 `dist.integrity` matched the locally computed SHA-512 for **9/9** tarballs.
- SHA-1 `dist.shasum` matched the locally computed SHA-1 for **9/9** tarballs.
- npm registry ECDSA signatures were independently verified against the public registry signing key for **9/9** packages.
- npm publish metadata reports trusted publisher `GitHub Actions` with OIDC trusted-publisher records for all nine packages.
- Cosign verified the SLSA provenance attestation bundles against the original tarball bytes for **9/9** packages. Expected certificate identity was the Lumi repository's `.github/workflows/ci.yml@refs/heads/master`; issuer was `https://token.actions.githubusercontent.com`.
- All nine SLSA statements identify source repository `Lumieducation/H5P-Nodejs-library`, workflow `.github/workflows/ci.yml`, branch `master`, and resolved source commit `bd1f88a6fb1d7197c9dfce47156bc4c94fc44459`.

### Source commit reconciliation
- npm metadata `gitHead` for all nine packages is `26e254d5d1d6850a6137976f9b926822f518d5ae` (release tag `v11.0.46`).
- The attested source commit `bd1f88a6fb1d7197c9dfce47156bc4c94fc44459` is the immediate parent of the release commit. The release commit changes version/changelog/package-lock metadata only (27 files; no implementation source files changed).
- The attested source commit has the source implementation changes; the release commit applies the 11.0.46 version metadata. The one-commit difference is therefore reconciled, not an unexplained tarball/source mismatch.
- Tarball manifests confirm all nine package names and versions are correct and require Node.js `>=22.12.0` and npm `>=9.0.0`.

### License and dependency review findings
- Eight tarball manifests declare `GPL-3.0-or-later`. All nine tarballs include a GPLv3 LICENSE file.
- **Exception:** `@lumieducation/h5p-react@11.0.46` has no `license` field in the published package manifest/lockfile, although its tarball contains a GPLv3 LICENSE file. Treat this as a metadata discrepancy and retain the license text as evidence; obtain legal review before redistribution/integration.
- The upstream release lockfile contains 1,731 package entries. A preliminary runtime dependency traversal rooted at the nine packages identifies 433 unique package entries, with 11 optional/peer dependency references not resolved by that traversal. This is a preliminary lockfile-derived inventory, not yet a complete independently verified SBOM.
- Preliminary lockfile license distribution includes 3 entries with missing SPDX/license metadata (including h5p-react); license texts and exceptions for all transitive packages have not been individually verified.
- A complete transitive SBOM, resolution of optional/peer references, license-text/notice review and vulnerability/advisory assessment are still outstanding.

### Gate decision
- **P0 registry artifact integrity, npm signature and SLSA provenance subgate: PASS (9/9).**
- **P0 overall supply-chain closure: OPEN** pending complete transitive SBOM, optional/peer dependency reconciliation, all-license/notice review and advisory assessment.
- No Lumi packages installed; P1 remains NOT STARTED until P0 overall closure is formally accepted.
- This evidence does not prove the packages are free of vulnerabilities or malicious behavior; provenance proves the attested build/source relationship and artifact identity, not software safety.

## Final P0 closure — supply-chain audit (2026-12-30)

This decision supersedes the preliminary P0 BLOCKED/OPEN statements above, which accurately described the evidence available before the full hosted-runner audit.

- **P0: PASS** for the exact nine-package Lumi 11.0.46 candidate, with the mandatory `underscore@1.13.8` transitive override recorded for P1.
- Hosted Windows GitHub Actions audit run #8: `52587669956`, SUCCESS. H5P CI #38: `52587669975`, SUCCESS. Exact workflow commit: `4336f58cd2ea615bb945fbddc007fde9777d019e`.
- Evidence artifact ID `18171628245`, SHA-256 `cf1c776d56cd7293972b6f4fa4789f385b9018e4e180bd6d65ee873f40d106cf`.
- Nine direct tarballs: SHA-512 9/9, SHA-1 9/9, npm registry ECDSA signatures 9/9, Cosign SLSA provenance 9/9.
- Complete npm lockfile-only dependency resolution: 317 unique package/version records; CycloneDX SBOM generated; npm registry license metadata retrieval 317/317; no missing license record after evidence-based reconciliation.
- Baseline audit found nine high-severity dependency-path findings from one underlying advisory, `GHSA-qpx9-hpmf-5gmw` / `CVE-2026-27601`, because `jsonpath` resolved `underscore@1.13.6`.
- An isolated candidate lockfile with `overrides.underscore = "1.13.8"` was generated and audited: **0 vulnerabilities**, including zero high and critical. The candidate uses registry integrity metadata for `underscore@1.13.8`.
- License reconciliation: `@lumieducation/h5p-react@11.0.46` is classified `GPL-3.0-or-later` based on the exact tarball LICENSE file (SHA-256 `c53a65c2fd561c87eaabf1072ef5dcab8653042bc15308465f52413585eb6271`); `esprima@1.2.5` is reconciled to `BSD-2-Clause` using its legacy npm BSD declaration and historical license text. All nine Lumi packages are recorded GPL-3.0-or-later.
- Mandatory P1 requirement: apply the exact `underscore@1.13.8` override in the consuming app's package manifest and committed lockfile, rerun npm audit/SBOM against that actual graph, and test compatibility. Do not install an unpatched baseline graph.
- GPLv3 notice/source obligations require legal review before redistribution or release. The inventory is not a legal opinion.
- No package was installed, extracted, or executed; no lifecycle scripts ran and no `node_modules` directory was created.
- P1 remains NOT STARTED; E2E, isolated-origin security and release gates remain open. No Vercel deployment, Neon Production mutation, cloud provisioning or genuine Lumi export occurred.

Full report: `docs/LUMI-SUPPLY-CHAIN-AUDIT.md`.
