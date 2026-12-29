# H5P Engine Spike Record

Evidence record only; not a roadmap or independent tracker. The authoritative plan/status is in LES CADAS LMS docs/ROADMAP.md, Section 13.103.

## Candidates to inspect

- `@lumieducation/h5p-server`
- Compatible Lumieducation editor and React/runtime packages
- Official H5P core/editor/runtime and content-type libraries as required

## Audit checklist

For each exact version: release date, repository activity, Node.js compatibility, entry points, license, transitive dependencies, advisories, storage abstraction, editor save/load behavior, library lifecycle, import/export semantics and runtime behavior.

## PoC questions

1. Can the editor create, save, reload and edit content?
2. Can libraries/content persist across distinct app instances?
3. Can a reproducible .h5p package be assembled and safely validated?
4. Does runtime render in an isolated origin?
5. Can launch and result delivery be authenticated and replay-safe?
6. Which operations require a bounded worker?

## Current evidence

No package version has been adopted and no capability is accepted by this record alone. Add exact versions, commands and results here after the spike; update authoritative progress in the master roadmap.