# CADAS H5P Production — Architecture Reference

This is a subordinate technical reference. The sole authoritative H5P Production roadmap is [docs/ROADMAP.md](ROADMAP.md) in this repository. The LMS roadmap records cross-project dependencies only.

## Components

1. Tutor-facing web authoring frontend.
2. Stateless API for metadata, authorization delegation, versioning, launch and publication contracts.
3. Durable object storage for .h5p packages, library assets, media and generated artifacts.
4. Existing LES CADAS Neon Production main for approved relational metadata only; no second database.
5. Isolated content/runtime origin separate from LES CADAS authenticated origin.
6. Bounded worker/container for archive inspection, library management, AI generation and batch packaging when serverless limits are unsuitable.
7. LES CADAS integration adapter; LMS remains authority for identity, role, class, enrollment, assignment, grade policy and student progress.

## Trust boundaries

- Treat imported H5P packages, content libraries, HTML, JavaScript and media as untrusted.
- Never execute published interactive H5P content on the authenticated LES CADAS origin.
- Apply strict archive limits, safe extraction, path normalization, MIME checks, pinned dependencies, authorization, short-lived signed access and a restrictive CSP.
- Never expose database/provider secrets or launch credentials to browser bundles, URLs or logs.

## Execution model

Use stateless functions for short bounded requests. Use a durable queue and bounded worker/container for long-running jobs. Keep object storage durable and independent of ephemeral function filesystems. Benchmark actual workflows before selecting the execution host.

No H5P engine, editor, runtime, storage adapter, isolated origin, batch generator or LMS integration is accepted until PoC evidence is recorded in the master roadmap.