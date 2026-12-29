# CADAS H5P Production

Separate Tutor-facing H5P authoring, validation, batch generation, runtime and publishing application integrated with LES CADAS LMS.

## Source of truth

The sole authoritative project roadmap is maintained in [LES CADAS LMS docs/ROADMAP.md](https://github.com/koenbroto25/les-cadas-lms/blob/main/docs/ROADMAP.md), Section 13.103. This repository must not create a competing roadmap, milestone tracker or release-status document. All phase/status/priority/dependency/release decisions belong in that master roadmap.

## Repository rules

- Use the single `main` branch only. Do not create feature, development, staging, preview, backup or temporary branches.
- Commit directly to `main`; serialize commits and wait for CI to finish on each exact commit before the next commit.
- Keep CI DB-free: no PostgreSQL service/container, DATABASE_URL, migrations, seeds or Production DB writes.
- No Vercel deployment, domain/DNS changes, cloud/storage/worker provisioning, paid activation, or Neon Production schema/write operations without explicit operator approval.
- Reuse the existing LES CADAS Neon Production `main` only after an approved schema/ownership/RLS review. Do not create another Neon project or database.
- Do not request genuine Lumi Desktop exports until the LES CADAS Tutor dashboard is accessible and deployment is explicitly approved. Use synthetic fixtures meanwhile.
- H5P packages and untrusted active content must never execute on the authenticated LMS origin.

## Initial technical direction

Serverless-first, not assumed 100% serverless: stateless short-lived APIs, durable object storage for packages/assets, isolated content origin, and a bounded worker/container for tasks that exceed function limits.

Candidate integration: `@lumieducation/h5p-server` and compatible editor/runtime packages, pending pinned-version, runtime, maintenance, security, dependency and per-library license review. These libraries are not a turnkey platform.

CADAS must implement its own schema-aware generator/package builder for explicitly pinned H5P content types. Do not assume the H5P CLI is a general-purpose content authoring/batch-generation engine.

LES CADAS remains authoritative for identity, roles, classes, enrollments, assignments, grade policy and student progress. H5P Production owns authoring, content libraries, package validation, immutable content versions and publishing artifacts.

## Technical references

- [Master roadmap and delivery control](https://github.com/koenbroto25/les-cadas-lms/blob/main/docs/ROADMAP.md#13103--cadas-h5p-production-as-a-separate-repository-and-web-application-2026-12-29)
- Architecture, threat model, API contracts, runbooks and test specifications in this repository are subordinate implementation references.