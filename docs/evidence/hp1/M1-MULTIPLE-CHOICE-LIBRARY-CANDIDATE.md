# M1-E — Multiple Choice Library Candidate

Date: 2027-01-02  
Status: METADATA CANDIDATE ONLY — NOT INSTALLED OR ACCEPTED

## Candidate

Use one H5P activity initially: H5P.MultiChoice (Multiple Choice). The current upstream library.json inspected on 2027-01-02 declares version 1.16.27, MIT license, Core API 1.28 and runnable=1:
https://github.com/h5p/h5p-multi-choice/blob/master/library.json

## Declared runtime dependencies

H5P.MultiChoice 1.16 declares:
- FontAwesome 4.5
- H5P.JoubelUI 1.3
- H5P.Question 1.5

H5P.Question 1.5 additionally declares:
- H5P.Components 1.0
- FontAwesome 4.5
- H5P.JoubelUI 1.3

H5P.JoubelUI 1.3 additionally declares:
- H5P.Transition 1.0
- H5P.FontIcons 1.0
- FontAwesome 4.5

H5P.Components 1.0 metadata declares jQuery.ui 1.10.

## Declared editor dependencies

H5P.MultiChoice 1.16 declares:
- H5PEditor.RangeList 1.0
- H5PEditor.ShowWhen 1.0

These identifiers do not prove the corresponding archives are available in CADAS.

## Provenance warning

The metadata was inspected from upstream default branches, not immutable release tags or verified H5P archives. Do not use these values as a production lock or fetch/install library assets from arbitrary mirrors. Before acceptance:
1. Resolve each library to immutable upstream commit/release and exact archive.
2. Verify archive hash and internal library.json, scripts, semantics, assets and license.
3. Resolve runtime and editor dependency closure recursively.
4. Record exact version, source, commit/tag, SHA-256, license and dependency edges.
5. Keep only approved synthetic/test fixtures in this repository; do not request genuine Tutor exports before Tutor workflow is ready.

M1-E is partially researched, not complete. Dependency names are identified, but exact artifacts, immutable provenance, editor closure and browser-compatible server runtime remain unverified.
