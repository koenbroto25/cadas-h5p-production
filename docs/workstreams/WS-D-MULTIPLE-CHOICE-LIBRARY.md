# WS-D — Multiple Choice Library and Package Closure

Date: 2027-01-02  
Status: ROOT + EIGHT DEPENDENCY SOURCE COMMITS PINNED / ARCHIVE CLOSURE OPEN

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

## Remaining actions
1. Resolve FontAwesome 4.5 and jQuery.ui 1.10 sources and recursive edges.
2. Confirm selected versions are compatible with root MultiChoice and Lumi 11.0.46 Core/Editor.
3. Obtain exact distributable archive for every selected library; calculate SHA-256 from bytes.
4. Verify each archive's internal metadata, scripts, semantics, assets, license text and notices.
5. Build synthetic valid .h5p fixture and adversarial package fixtures; verify safe import/export and no execution during validation.

## Acceptance
Complete immutable artifact manifest (source, commit/tag, archive filename, SHA-256, license, dependency edges) and passing round-trip/adversarial tests. WS-D remains OPEN until all dependencies and archive hashes are resolved.
