# HP-P2 / HP-P3 PoC Evidence

This is a subordinate implementation/evidence note, not a roadmap. The sole authoritative acceptance source is the LES CADAS LMS master roadmap, Section 13.103.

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

## P2 boundary-hardening checkpoint (2026-12-30)
- Commit `31d334e511e522522bdc304b6454f6bc158f8013` modifies `src/packages/h5p-archive-validator.mjs`.
- ASCII filenames without ZIP UTF-8 bit 11 are accepted; non-ASCII legacy-encoded filenames without bit 11 are explicitly rejected rather than ambiguously decoded.
- Local and central header flags/methods are compared; CRC/sizes in local headers are checked when no data descriptor is used.
- ZIP local-entry byte ranges are sorted and checked for overlap.
- CI run `52578939178` was observed QUEUED; the patch is not accepted until the exact SHA's CI is terminal SUCCESS.
- The requested data-descriptor, symlink, compression-bomb and broader adversarial fixtures have not yet been merged/accepted. Existing test corpus remains synthetic and no genuine H5P package has been imported or rendered.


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

## Engine provenance and licensing gate
Public metadata remains inconsistent. npm currently lists @lumieducation/h5p-server 11.0.23 (GPL-3.0-or-later), while the official upstream release page lists v10.0.5 as latest. npm documentation says all packages in the monorepo are versioned together; React package metadata has also historically lagged the latest upstream release. The package is not a turnkey app: the maintainer describes it as a library that requires a custom server, persistence and HTTP endpoints. React/webcomponents need a compatible server for content retrieval, editor save and H5P AJAX endpoints.
Disposition: do not install/adopt any Lumi package set until the v11.0.23 tarball provenance, gitHead/tag, publisher, integrity, complete matching package versions and per-package licenses are reconciled. GPL-3.0-or-later remains a distribution/legal review gate, not an automatic rejection or legal conclusion. No Lumi dependency is added.

## Security test coverage
Automated tests cover traversal-key rejection, immutable-key conflict, size limit, content-type header validation, checksum verification, process-restart readback and the archive checks above.
Not yet covered: real H5P library dependency closure against an installed library registry, ZIP64, data-descriptor variants, adversarial archive corpus, MIME sniffing, SVG sanitization, malware scanning, isolated-origin/CSP browser tests, signed URL expiry/replay, object-store IAM and backup/restore.
