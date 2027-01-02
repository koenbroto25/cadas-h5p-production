# Security and Threat Model — Technical Reference

Subordinate to the sole authoritative H5P Production roadmap: [docs/ROADMAP.md](ROADMAP.md). The LES CADAS LMS roadmap records cross-project dependencies only.

## Assets

H5P package archives, content libraries, media, Tutor drafts, immutable published versions, LMS launch assertions, grade/result events, audit records and server-side credentials.

## Principal risks

- Untrusted package import: path traversal, archive bombs, malformed manifests, oversized files, malicious dependencies.
- Active content: XSS, origin compromise, credential/session theft and cross-content access.
- API: broken object authorization, privilege escalation, replay, CSRF, SSRF, upload abuse and resource exhaustion.
- Worker/queue: duplicate execution, poisoned jobs, unbounded concurrency, retry storms and unsafe temporary files.
- Supply chain: compromised package versions, transitive dependencies, libraries, media and build tooling.
- Privacy: leakage of curriculum uploads, student identifiers, prompts, generated content or learning events.

## Required controls before release

- Separate registrable origin for interactive content; do not share authenticated LMS cookies.
- Strict CSP and narrowly scoped origin allowlists.
- Archive size/count/depth limits; safe extraction into isolated scratch space; normalize and validate paths.
- Pinned dependency/library versions and software/license inventory.
- Server-side authorization for each content/version/launch; short-lived signed access; replay protection and idempotency keys.
- Least-privilege service credentials; secrets only server-side; redact sensitive logs.
- Worker time/concurrency/resource limits, cancellation, retry caps and dead-letter/reconciliation.
- RLS and cross-class authorization tests against approved contracts; CI remains DB-free.
- Retention/deletion, object versioning, backup and restore evidence.
- Accessibility and content-level safety review.

This is a threat inventory, not evidence that controls are implemented or tested.