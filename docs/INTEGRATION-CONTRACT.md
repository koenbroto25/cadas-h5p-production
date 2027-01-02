# LES CADAS Integration Contract — Initial Boundary

This is a subordinate draft contract. The sole authoritative H5P Production roadmap at [docs/ROADMAP.md](ROADMAP.md) controls phase, status and acceptance decisions. The LMS roadmap records cross-project dependencies only.

## Authority boundary

LES CADAS remains system of record for user identity, roles, classes, enrollments, materials, assignments, grade policy, validated student progress and LMS audit. H5P Production owns authored content, content libraries, package validation, immutable H5P versions and publication artifacts.

## Required conceptual operations

- Register content and immutable version.
- Publish or withdraw a version.
- Link an LMS material to an exact H5P content/version identifier.
- Request launch authorization bound to an enrolled user, assignment/material and exact published version.
- Return supported score/result data with event identity, timestamp, bounds and idempotency.
- Report supported interaction events using a standards-compliant xAPI/LRS arrangement or a constrained documented internal schema.

## Security requirements

Never trust a user identity supplied only by the browser. Authenticate server-to-server calls, validate issuer/audience/expiry, bind launch to exact content/version and enrollment, protect against replay and duplicate results, and audit privileged changes.

Do not label a proprietary signed callback as LTI 1.3. Implement LTI 1.3/AGS only if the selected integration supports required roles and conformance is tested.

No endpoint or database schema is finalized by this draft. Schema/RLS changes require separate review and explicit approval before any Production mutation.