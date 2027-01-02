# WS-F — Authoring Workflow and Isolated Content Delivery

Date: 2027-01-02  
Status: WORKFLOW STATE MACHINE IMPLEMENTED / PERSISTENCE + ISOLATION SECURITY OPEN

This document is subordinate to `docs/ROADMAP.md`. It defines the minimum implementation and evidence required before workflow or isolated delivery can be accepted. It does not authorize production deployment, domain provisioning, database changes, or active-content delivery.

## 1. Trust and ownership boundaries

- LES CADAS LMS remains authoritative for identity, roles, classes, enrollment, assignments, grade policy, student progress, and learner-facing audit.
- H5P Production owns authored source, library closure, package validation, immutable content versions, review decisions, and publication artifacts.
- The browser is untrusted. Browser-supplied user IDs, role names, approval flags, content ownership, and publication status are never authoritative.
- Active H5P HTML/JavaScript/media is untrusted executable content. It must not execute on the authenticated LMS origin or share its cookies.

## 2. Required content lifecycle

| State | Meaning | Allowed next states |
|---|---|---|
| DRAFT | Mutable authoring workspace | VALIDATED, WITHDRAWN |
| VALIDATED | Package and schema checks passed for this exact revision | DRAFT, IN_REVIEW, WITHDRAWN |
| IN_REVIEW | Frozen candidate awaiting reviewer decision | CHANGES_REQUESTED, APPROVED, WITHDRAWN |
| CHANGES_REQUESTED | Review returned actionable findings | DRAFT, WITHDRAWN |
| APPROVED | Exact immutable version approved | PUBLISHED, WITHDRAWN |
| PUBLISHED | Exact immutable version available for authorized launch | WITHDRAWN (new version required for replacement) |
| WITHDRAWN | No new launch grants; retained for audit/retention policy | Terminal |

Rules:
- Validation, review, approval, and publication bind to an immutable version ID and SHA-256; edits create a new revision.
- A published version is never modified in place. Corrections create a new draft/version and repeat validation/review/approval.
- The same actor must not self-approve where separation of duties is required by the configured policy.
- Every transition records actor identity from the server-side authenticated context, timestamp, prior/new state, version/checksum, reason, and correlation/idempotency key.
- Reject invalid transitions, stale version references, duplicate/replayed commands, and unauthorized actions server-side.
- Withdrawal stops new launch grants. Existing grants expire quickly and must be revocable where the delivery design supports it.

## 3. Minimum API and persistence contract (design only)

Conceptual operations:
- Create/update a draft with optimistic revision checks.
- Validate an exact draft revision and retain machine-readable findings.
- Submit that exact revision for review.
- Request changes or approve an exact version.
- Publish an approved immutable version.
- Withdraw a published version.
- Read lifecycle history and immutable version metadata.

Required invariants:
- No state transition trusts browser-provided actor, role, timestamp, checksum, or previous state.
- Every write has a server-generated audit event and idempotency handling.
- Concurrent edits/reviews fail on stale revision rather than silently overwriting.
- Publication references an immutable artifact checksum and exact library manifest.
- CI remains DB-free. No Production schema/RLS mutation is included in this workstream.

## 4. Isolation architecture gate (HP7)

Before any active H5P delivery:
1. Select and explicitly approve a separate registrable content origin. It must not be a subdomain that shares broadly scoped authenticated LMS cookies.
2. Verify cookie isolation: no LMS session cookie is sent to the content origin; no content-origin cookie is sent to LMS.
3. Serve active content from a distinct origin with restrictive, tested CSP and MIME/nosniff policy. CSP must be derived from the actual pinned H5P runtime requirements, not weakened pre-emptively.
4. Embed only through a narrowly configured iframe boundary; document and test sandbox permissions required by H5P functionality.
5. Issue short-lived, audience-bound launch grants scoped to one user/session, assignment/material, content ID, and immutable version. Do not put reusable credentials in URLs.
6. Enforce expiry, revocation, replay prevention, and cross-content/tenant authorization on the server.
7. Ensure runtime messages are origin-checked and bound to the expected frame/session. Validate score/xAPI events and deduplicate them.
8. Test XSS, clickjacking, CSRF, token replay, expired/revoked grants, cross-origin data access, cross-content IDOR, MIME confusion, upload abuse, and resource exhaustion.
9. Keep the current local-only synthetic PoC separate from the future approved delivery origin. No production delivery is enabled by this document.

## 5. Security acceptance tests

- A browser cannot elevate role or actor by changing JSON, query, header, or local storage.
- Every lifecycle command rejects unauthorized actors and stale versions.
- Duplicate idempotency keys do not create duplicate audit or publication events.
- Published artifact checksum mismatch blocks launch.
- Withdrawn version rejects new launch grants.
- Expired, wrong-audience, wrong-version, and replayed launch grants are rejected.
- Content origin receives no LMS authentication cookies.
- LMS origin cannot read active content DOM/storage; content origin cannot read LMS DOM/storage.
- CSP and iframe permissions match the exact runtime and deny unrelated origins.
- Cross-content and cross-user access attempts fail closed.

## 6. HP8 final acceptance ledger

HP8 remains NOT STARTED until all evidence below is attached to a successful exact-SHA CI run and reviewed:
- [ ] WS-B pinned Core/Editor assets, provenance, hashes, license/notice evidence, and browser load.
- [ ] WS-C real Lumi HTTP create/load/save/player/AJAX and upload/range/negative tests.
- [ ] WS-D pinned library archive closure and valid/adversarial package suite.
- [ ] WS-E real browser Create → Edit → Save → Reload → Preview → Play with lifecycle, answer feedback, and score/xAPI evidence.
- [ ] WS-E fresh-process restart and checksum/metadata/library-version equality.
- [ ] WS-F lifecycle transition, authorization, immutable version, audit, concurrency, and idempotency tests.
- [ ] HP7 separate-origin, cookie, CSP, iframe, grant/revocation/replay, and abuse tests.
- [ ] Dependency/SBOM/advisory and third-party notices review; owner/counsel decision on GPL obligations before redistribution.
- [ ] Resource limits, performance baseline, recovery/restore, retention/deletion, accessibility, and operational runbook.
- [ ] Explicit release/deployment approval.

A green unit or supply-chain job alone is not HP8 acceptance. Local PoC success does not authorize production deployment or redistribution.


## 7. Workflow implementation package 1 — pure lifecycle state machine (2027-01-02)

Implemented in src/workflow/content-lifecycle.mjs with DB-free tests in test/workflow/content-lifecycle.test.mjs:
- Explicit allowed transition table for all seven lifecycle states.
- Server-authenticated actor shape and role policy checks.
- Optimistic revision checks and stable idempotency-key replay behavior.
- Immutable version ID + SHA-256 binding for validation, review, approval and publication.
- Separate submitter/reviewer identity for self-approval prevention.
- Append-only audit event records with actor, transition, reason, timestamp, revision and checksum.

CI #121 / run 53313970859 passed for exact engineering SHA bb73c172fda1201218f7c4cf34d8f968d9d558a7. Scope is pure state-transition logic only. No persistent workflow repository, API authorization integration, tamper-resistant audit store, concurrency lock, Production DB integration, isolated origin, CSP, cookie or launch-grant security is accepted by this package.
