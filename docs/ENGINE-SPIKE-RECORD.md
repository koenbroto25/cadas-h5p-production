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
## 2026-12-30 preliminary public-source audit

- npm currently lists `@lumieducation/h5p-server` version `11.0.23`, license `GPL-3.0-or-later`, and describes it explicitly as a library for building a custom Node.js H5P server, not a standalone ready-made application. Source: https://www.npmjs.com/package/%40lumieducation/h5p-server
- Lumi's `h5p-react` documentation describes React player/editor wrappers that require a custom H5P server providing content data, save operations and H5P AJAX endpoints. Sources: https://docs.lumi.education/npm-packages/h5p-react and https://lumieducation.github.io/H5P-Nodejs-library/modules/_lumieducation_h5p-react.html
- H5P's technical overview distinguishes content-type, editor and API libraries, and the Core, Editor, platform integration and `.h5p` file format. Source: https://h5p.org/technical-overview
- H5P states that content licenses may differ unless otherwise specified; code licensing also varies. Review each package/library and each content/media asset individually. Source: https://h5p.org/licensing

### Preliminary disposition (not adoption approval)

Keep Lumi Node.js packages as the leading integration candidate for a technical PoC, not yet as an adopted production dependency. The latest npm release metadata is encouraging but does not prove runtime compatibility, security posture, storage behavior, editor functionality, library coverage or suitability with the chosen Node version. GPL-3.0-or-later is a material licensing constraint requiring legal/licensing review of the distribution model and the complete dependency/content-library inventory before adoption. Do not add an engine dependency or claim the engine spike passed based on metadata alone.
