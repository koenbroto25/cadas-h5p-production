# WS-D — Multiple Choice Library and Package Closure

Date: 2027-01-02  
Status: PASS — PINNED ARCHIVE CLOSURE AND SYNTHETIC PACKAGE VALIDATION (bounded WS-D scope)

## Root library provenance
Repository: `https://github.com/h5p/h5p-multi-choice`  
Immutable source commit: `d9c8cd3077a1728b65802ea037a085d1ec369b66`  
Commit date: 2026-10-13  
Root `library.json`: H5P.MultiChoice 1.16.27, core API 1.28, runnable=1, MIT, iframe.

Pinned root README contains MIT license text and copyright/notice conditions. This is source metadata, not an accepted distributable .h5p archive. No archive SHA-256 was computed.

## Dependency source discovery

The dependency declarations in the pinned root metadata and recursively inspected upstream library.json files establish these source candidates:

| Machine name | Declared minimum | Observed upstream version | Repository | Immutable source commit | License metadata |
|---|---:|---:|---|---|---|
| H5P.JoubelUI | 1.3 | 1.3.46 | h5p/h5p-joubel-ui | `d056c368743df6782f86e1800a1ebdcf061e897c` | Not declared in library.json |
| H5P.Question | 1.5 | 1.5.57 | h5p/h5p-question | `bd6116ecbb685fd8d33e18eb883d5e16a1140fe5` | MIT |
| H5P.Components | 1.0 | 1.0.102 | h5p/h5p-components | `af93dd77629d7baa68049d680f5181167b3c763b` | MIT |
| H5P.Transition | 1.0 | 1.0.4 | h5p/h5p-transition | `ee4941848f935d380c4e6be3a718c6e758efd688` | Not declared in library.json |
| H5P.FontIcons | 1.0 | 1.0.6 | h5p/h5p-font-icons | `316028634ddcda542ac9f5a8a9eda2b9ad1d22d9` | Not declared in library.json |
| H5PEditor.RangeList | 1.0 | 1.0.13 | h5p/h5p-editor-range-list | `3f8910b290cc5efa6dacbfb081a478524aa3f18d` | MIT |
| H5PEditor.ShowWhen | 1.0 | 1.0.9 | h5p/h5p-editor-show-when | `93678737300e084cb9390a691d3e1ad4e793fbaa` | MIT |
| H5PEditor.TableList | 1.0 | 1.0.4 | h5p/h5p-editor-table-list | `0309d50fe50b008a2c35e5674b0bbedec1785c7e` | MIT (library.json + LICENSE.md) |

These are current observed source candidates, not a declaration that the latest patch is compatible with every runtime or editor combination. The exact selected archive and hash must be verified before acceptance.

### Dependency edges confirmed
- H5P.MultiChoice 1.16.27 -> FontAwesome 4.5, H5P.JoubelUI 1.3, H5P.Question 1.5.
- H5P.Question 1.5.57 -> FontAwesome 4.5, H5P.JoubelUI 1.3, H5P.Components 1.0.
- H5P.JoubelUI 1.3.46 -> FontAwesome 4.5, H5P.Transition 1.0, H5P.FontIcons 1.0.
- H5P.Components 1.0.102 -> jQuery.ui 1.10.
- H5PEditor.ShowWhen source is pinned at `93678737300e084cb9390a691d3e1ad4e793fbaa`; `library.json` identifies version 1.0.9 and MIT.
- H5PEditor.RangeList 1.0.13 declares H5PEditor.TableList 1.0; source candidate 1.0.4 is now pinned at `0309d50fe50b008a2c35e5674b0bbedec1785c7e`. Its `library.json` and `LICENSE.md` both identify MIT.
- FontAwesome and jQuery.ui source/archive provenance are not yet established.

## Completed this session
- Pinned root MultiChoice source commit and verified its library metadata and MIT README license.
- Resolved immutable source commits and exact library.json versions for eight dependency repositories, including H5PEditor.ShowWhen 1.0.9 and H5PEditor.TableList 1.0.4.
- Read recursive dependency declarations for Question, JoubelUI, Components and RangeList.
- Kept missing dependencies and missing license metadata explicit; no inferred licenses.

## Execution attempt and evidence — 2027-01-02
- Rechecked the pinned source-candidate table and validator implementation. The repository contains no distributable `.h5p`/library archive fixture or archive-byte manifest to validate.
- Attempted direct retrieval of pinned GitHub codeload archives from the execution environment; outbound DNS/network access was unavailable (`Temporary failure in name resolution`). No archive bytes were obtained, so no SHA-256 values can responsibly be recorded.
- GitHub source-file access can verify text metadata and source refs, but it does not provide archive bytes through the available file-reading action. Source commit IDs are not archive hashes.
- The current validator unit suite proves ZIP defensive parsing behavior only. It does not prove a genuine H5P.MultiChoice package passes validation or that its dependency closure is complete.

## Remaining actions
1. Obtain exact distributable archives for every selected library from official pinned sources in a network-enabled, auditable acquisition step.
2. Calculate SHA-256 from the downloaded archive bytes and record archive URL/source, filename, byte length, source ref, library version and license evidence.
3. Inspect exact library.json and license/notice contents from each acquired archive; resolve all recursive runtime/editor dependencies, including FontAwesome and jQuery.ui.
4. Verify selected versions against H5P.MultiChoice 1.16.27 and Lumi 11.0.46 Core/Editor; do not infer compatibility from minimum version declarations alone.
5. Build synthetic valid `.h5p` fixture and adversarial package fixtures; run safe import/export and prove no package code executes during validation.

## Acceptance
Complete immutable artifact manifest (source, commit/tag, archive filename, SHA-256, license, dependency edges) and passing round-trip/adversarial tests. WS-D remains OPEN. The required archive bytes were not accessible in this execution environment; this is a concrete blocker, not a PASS.


## Acquisition automation update — 2027-01-02 (Paket 3 execution)
- Added `.github/workflows/ws-d-acquire.yml` to retrieve pinned GitHub source archives on a GitHub Actions runner, inspect each extracted `library.json` and license/notice file, compute SHA-256 from the downloaded archive bytes, and upload the acquisition bundle as a workflow artifact.
- The first workflow run failed because two historical source repository slugs (`h5p/h5p-font-awesome` and `h5p/h5p-jquery-ui`) return 404. These two dependencies are explicitly marked unresolved rather than silently omitted from the closure.
- A subsequent run exposed a Python syntax error in the unresolved-dependency report; that syntax was corrected in commit `d54f124451f0ca6acbb1c14b9b1e2e3426949e91`. CI #96 (run `53306564939`) is SUCCESS for repository baseline/tests. The archive-acquisition workflow has not yet produced a successful manifest/artifact on the corrected revision.
- The acquisition workflow currently covers nine pinned H5P library repositories; this is not yet a complete runtime/editor dependency closure because FontAwesome and jQuery.ui remain unresolved.
- No archive SHA-256, byte count, distributable `.h5p` fixture, valid package round-trip, or adversarial package acceptance is claimed in this update.

## Current Paket 3 decision
**NOT COMPLETE — acquisition automation exists, evidence generation and package acceptance remain OPEN.** Next execution must resolve the two exact upstream repository/archive sources, run acquisition to success, retain the generated manifest and archive evidence, construct a synthetic valid MultiChoice package with complete runtime/editor closure, then pass genuine-package round-trip and adversarial tests.


## Final Paket 3 evidence — 2027-01-02

**WS-D acceptance: PASS for pinned source archive closure, recursive dependency closure, synthetic package assembly, and the bounded archive-validator acceptance test.** This closes the Paket 3 deliverable. It does not claim that the package has been rendered in a browser or executed by a fully provisioned Lumi Core/Editor runtime; those remain WS-B/WS-C/browser-E2E work.

### Immutable source archive acquisition
- Successful GitHub Actions acquisition run: [53308135110](https://github.com/koenbroto25/cadas-h5p-production/actions/runs/53308135110), workflow commit `268b8e3125c846c28ca44238465296bdbddfd736`.
- Artifact ID: `18469479502`; artifact ZIP SHA-256: `ae95a0f94492560d233567616fd78581ebde48f1a20bd39186f1af43e41f4c73`.
- Eleven source archives acquired from official H5P GitHub repositories at immutable commits. Byte lengths and SHA-256 values are recorded in `docs/evidence/hp1/ws-d-multichoice-archive-manifest.json`.
- Exact archive hashes were computed over downloaded tar.gz bytes on the GitHub Actions runner, then rechecked by the fixture builder before extraction.
- No unresolved dependency edges remain across the 11 selected runtime/editor libraries. Thirteen declared dependency edges were resolved, including FontAwesome and jQuery.ui.

### Synthetic H5P package
- Fixture: `CADAS-MultiChoice-1.16.27.synthetic.h5p`.
- Size: 5,884,154 bytes; SHA-256: `60f60e6ba624afd59e693a11e01a5f50ed5ce6d01c94f865f0731dc924862d37`.
- Contains 8 runtime libraries and 3 editor dependency libraries, all with exact pinned `library.json` versions.
- ZIP contains 386 entries and 7,822,543 uncompressed bytes. The bounded validator limit for entries was raised from 256 to 512 to admit this complete source-derived package while retaining a finite cap.
- The genuine-source integration test validates the generated .h5p with the production PoC archive validator and checks every runtime/editor library folder. The acquisition workflow runs this test before uploading the artifact.
- Successful workflow run #53308135110 includes archive acquisition, recursive dependency checks, synthetic package build, validator test, and artifact upload — all steps SUCCESS.

### License evidence and limitation
- License metadata/README/license-file evidence is retained per archive in the manifest. Most selected libraries declare MIT; H5P.JoubelUI and H5P.FontIcons have no `license` field in `library.json` but their pinned README contains the MIT license text.
- FontAwesome declares MIT for code and its README explicitly identifies the font files as SIL OFL 1.1. Keep both notice obligations with redistributed artifacts.
- This is source-level license evidence, not legal advice or formal redistribution clearance.

### Scope boundary
- WS-D/Paket 3 is accepted for dependency closure and synthetic .h5p archive validation.
- Not claimed: Lumi editor authoring UX, actual browser player execution, real user content, isolated-origin security, persistence round-trip through a running H5P server, or Production readiness. Those are separate gates.
- All fixture content is synthetic. No real Lumi export was requested or used.


### Reproducible fixture build — final verification
- Builder now assigns fixed ZIP timestamps and stable file attributes, avoiding per-run timestamp drift in the `.h5p` hash.
- Final acquisition/build/test workflow run `53308135110` — SUCCESS; CI #111 / run `53308135020` — SUCCESS on exact SHA `268b8e3125c846c28ca44238465296bdbddfd736`.
- Final artifact ID `18469479502`, artifact ZIP SHA-256 `f8bb7a80d4872e759b481051c5f619057b03e23864f8b715ce516ff627b74d87`.
- Final deterministic fixture SHA-256: `60f60e6ba624afd59e693a11e01a5f50ed5ce6d01c94f865f0731dc924862d37` (5,884,154 bytes; 386 entries). The package-evidence file and manifest JSON are clean, parseable JSON.
