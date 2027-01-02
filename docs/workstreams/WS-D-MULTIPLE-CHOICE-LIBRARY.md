# WS-D — Multiple Choice Library and Package Closure

Date: 2027-01-02  
Status: ROOT SOURCE COMMIT PINNED / RECURSIVE ARTIFACT CLOSURE OPEN

## Root library provenance
Repository: `https://github.com/h5p/h5p-multi-choice`  
Observed immutable source commit: `d9c8cd3077a1728b65802ea037a085d1ec369b66`  
Commit date: 2026-10-13  
Root `library.json`: H5P.MultiChoice 1.16.27, patch 27, core API 1.28, runnable=1, MIT, embed type iframe.

The pinned source commit README contains the MIT license text and copyright/notice conditions. This establishes source metadata, not an accepted distributable .h5p archive. No archive SHA-256 was computed in this session.

## Declared dependency edges
Runtime:
- FontAwesome 4.5
- H5P.JoubelUI 1.3
- H5P.Question 1.5

Transitive runtime declarations:
- H5P.Question 1.5 -> H5P.Components 1.0, FontAwesome 4.5, H5P.JoubelUI 1.3
- H5P.JoubelUI 1.3 -> H5P.Transition 1.0, H5P.FontIcons 1.0, FontAwesome 4.5
- H5P.Components 1.0 -> jQuery.ui 1.10

Editor:
- H5PEditor.RangeList 1.0
- H5PEditor.ShowWhen 1.0

These dependency identifiers are declarations from the pinned root library metadata; recursive dependency artifacts are not yet immutable-pinned or accepted.

## Completed this session
- Replaced mutable default-branch reference for root source with exact commit SHA.
- Confirmed root library metadata and MIT license text in README at that commit.
- Preserved all runtime and editor dependency identifiers.

## Remaining actions
1. Resolve immutable upstream commits/tags for each runtime/editor dependency and recursively inspect their library.json.
2. Obtain exact distributable archive for each approved library; calculate SHA-256 from bytes.
3. Verify internal metadata, scripts, semantics, assets, license text and notices.
4. Check dependency closure for duplicate/conflicting versions and Core API compatibility.
5. Build synthetic valid .h5p fixture and adversarial package fixtures; verify safe import/export and no execution during validation.

## Acceptance
Complete immutable archive manifest (source, commit/tag, archive filename, SHA-256, license, dependency edges) and passing round-trip/adversarial tests. WS-D is not complete while any dependency artifact or archive hash is unresolved.
