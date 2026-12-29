# HP-P2 / HP-P3 PoC Evidence

This is a subordinate implementation/evidence note, not a roadmap. The sole authoritative phase, status and acceptance source is [LES CADAS LMS docs/ROADMAP.md, Section 13.103](https://github.com/koenbroto25/les-cadas-lms/blob/main/docs/ROADMAP.md).

## Current implementation scope
- Node.js 22 package baseline with no third-party runtime dependency.
- Test-only local object store with size bounds, safe key syntax, SHA-256 integrity, immutable create semantics and restart/readback test.
- Content-version metadata contract for immutable version IDs, object key namespace, checksum and H5P library dependency descriptors.
- Node built-in test runner; CI remains DB-free.

## Explicit limitations
- Local filesystem adapter is deterministic test-only; not durable cloud storage and not for Production.
- No S3-compatible provider adapter, signed URL flow, lifecycle/retention, object versioning or cross-region durability.
- Fixture is synthetic bytes, not a valid .h5p ZIP package. No ZIP archive or H5P manifest validator is claimed.
- No H5P editor/player integrated yet. No genuine H5P package created or rendered.
- No database schema or Neon migration; metadata validation is an in-process contract only.
- No deployment, paid service, cloud bucket, domain or Production DB mutation.

## Engine provenance and licensing gate
Public metadata is inconsistent: npm currently lists @lumieducation/h5p-server 11.0.23 with GPL-3.0-or-later; official GitHub releases show v10.0.5 as latest; npm lists @lumieducation/h5p-react 10.0.4, published roughly two years ago. Resolve provenance, tarball integrity, maintainers and aligned package versions before installing/adopting. React wrappers require a custom H5P server for content retrieval, editor save and H5P AJAX endpoints.
No Lumi package is added as a dependency. No compatibility, license clearance or production suitability is claimed.

## Security test coverage
Automated tests cover traversal-key rejection, immutable-key conflict, size limit, content-type header validation, checksum verification and process-restart readback.
Not yet covered: ZIP traversal/bomb/symlink checks, manifest/dependency closure, MIME sniffing, SVG sanitization, malware scanning, isolated-origin/CSP browser tests, signed URL expiry/replay, object-store IAM and backup/restore.
