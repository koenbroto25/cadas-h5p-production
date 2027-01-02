# CADAS H5P Production

Separate Tutor-facing H5P authoring, validation, content-library management, runtime and publishing application integrated with LES CADAS LMS.

## Source of truth

The sole authoritative development roadmap for this repository is [`docs/ROADMAP.md`](docs/ROADMAP.md). It governs H5P Production priorities, phases, status, dependencies, acceptance criteria and release decisions.

Other documents under `docs/` (architecture, threat model, integration contract, local trial, PoC evidence and Lumi supply-chain audit) are subordinate technical references or evidence. They must not create competing roadmaps or override the status and acceptance decisions in `docs/ROADMAP.md`.

The LES CADAS LMS roadmap may record cross-project milestones and integration dependencies, but it does not control detailed H5P Production engineering. CADAS Material remains the upstream workspace for pedagogical development and maturation of learning materials before they are prepared for H5P production.

## Repository rules

- Use the single `main` branch only. Do not create feature, development, staging, preview, backup or temporary branches.
- Commit directly to `main`; serialize commits and wait for CI to finish on each exact commit before the next commit.
- Keep CI DB-free: no PostgreSQL service/container, DATABASE_URL, migrations, seeds or Production DB writes.
- No Vercel deployment, domain/DNS/TLS changes, cloud/object-storage/worker provisioning, paid activation, or Neon Production schema/write operations without explicit operator approval.
- Do not create another Neon project or database. Any future approved metadata integration must use the existing LES CADAS Neon Production main after schema, ownership and RLS review.
- Do not request genuine Lumi Desktop exports until the LES CADAS Tutor dashboard/workflow is accessible and the relevant workflow is explicitly approved. Use synthetic fixtures meanwhile.
- H5P packages and untrusted active content must never execute on the authenticated LMS origin.
- Do not copy upstream Lumi demo configuration or node_modules into this application.
- Do not claim a phase PASS without evidence meeting its acceptance criteria and exact-SHA CI where code changes.

## Product and system boundaries

H5P Production owns:
- H5P authoring and content editing workflows.
- Pinned content types and H5P libraries.
- Package import, validation and export.
- Drafts, immutable content versions, approval and publishing artifacts.
- H5P preview/runtime delivery under a separately secured content origin.

LES CADAS LMS remains authoritative for identity, roles, classes, enrollments, assignments, grade policy and student progress.

CADAS Material is the upstream place for developing and maturing lesson content pedagogically. It is not replaced by H5P Production; content moves into H5P Production when ready to be converted into interactive H5P activities.

## Initial technical direction

Serverless-first, not assumed 100% serverless: stateless short-lived APIs, durable object storage for packages/assets, isolated content origin, and a bounded worker/container for tasks that exceed function limits. Any external service or infrastructure provisioning requires explicit approval.

Candidate integration: Lumi H5P server and compatible editor/runtime packages, subject to exact version pinning, runtime compatibility, maintenance, security, dependency, provenance and per-library license review. Lumi libraries are not a turnkey platform.

CADAS must implement its own schema-aware generator/package builder for explicitly pinned H5P content types. Do not assume the H5P CLI is a general-purpose content authoring or batch-generation engine.

## Technical references

- [H5P Production master development roadmap](docs/ROADMAP.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Security threat model](docs/SECURITY-THREAT-MODEL.md)
- [Integration contract](docs/INTEGRATION-CONTRACT.md)
- [Local Lumi trial instructions](docs/LOCAL-TRIAL.md)
- [PoC evidence](docs/POC-EVIDENCE.md)
- [Lumi supply-chain audit](docs/LUMI-SUPPLY-CHAIN-AUDIT.md)
