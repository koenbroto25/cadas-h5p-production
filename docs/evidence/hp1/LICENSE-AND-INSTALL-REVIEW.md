# HP1 License and Install-Script Review

Date: 2027-01-02  
Scope: exact committed CADAS consuming graph; 107 CycloneDX components.  
Status: TECHNICAL INVENTORY COMPLETE / LEGAL DISTRIBUTION REVIEW OPEN

## SBOM inventory

| SPDX / SBOM license | Components |
|---|---:|
| MIT | 89 |
| GPL-3.0-or-later | 2 |
| BSD-2-Clause | 9 |
| BSD-3-Clause | 4 |
| ISC | 1 |
| BlueOak-1.0.0 | 1 |
| UNKNOWN in generated SBOM | 1 |
| Total | 107 |

The two GPL components are @lumieducation/h5p-server@11.0.46 and @lumieducation/h5p-webcomponents@11.0.46. Both upstream manifests declare GPL-3.0-or-later. Distribution/combination review is required before release; this report does not conclude whether a particular deployment model complies.

## Resolve UNKNOWN: esprima@1.2.5

The generated SBOM omitted a license for esprima@1.2.5. The exact upstream tag 1.2.5 includes LICENSE.BSD:
https://raw.githubusercontent.com/jquery/esprima/1.2.5/LICENSE.BSD

The license text permits source and binary redistribution subject to retaining the copyright notice, conditions and disclaimer. Reviewed classification: BSD-2-Clause. Do not alter the original SBOM; preserve it as generated evidence and record this manual resolution here.

Adjusted reviewed inventory: BSD-2-Clause 10; UNKNOWN 0; other counts unchanged; total 107. Include the BSD notice and disclaimer in any redistributed notices bundle.

## Other permissive licenses

Preserve required copyright notices, license texts and disclaimers for MIT, BSD-2-Clause, BSD-3-Clause, ISC and BlueOak-1.0.0 components. Generate a complete third-party notices bundle from the exact lockfile before release. This inventory is not that bundle.

## GPL review questions — release blocker

A release owner/counsel must review:
1. Whether the intended deployment/distribution model constitutes conveying/distribution of the GPL-covered packages or a combined work.
2. Whether CADAS modifies, bundles, links or combines covered code and what corresponding-source obligations apply to the actual distribution.
3. Whether license texts, copyright notices, installation information and source obligations are met for that distribution method.
4. Whether transitive dependency notices and all H5P library/content-type licenses are included.
5. Whether CADAS product licensing and customer terms are compatible with the selected distribution model.

No legal conclusion is made here. Do not remove/replace Lumi packages to avoid review.

## Install/build script assessment

- No dependency package entry in the committed lockfile has hasInstallScript=true.
- Root package.json defines only check and test; no preinstall, install, postinstall or prepare lifecycle hooks.
- Upstream h5p-server@11.0.46 and h5p-webcomponents@11.0.46 define explicit build/build:watch developer scripts, not install lifecycle hooks.
- Previous npm ci --ignore-scripts suppressed no declared dependency install hooks in this locked graph, but did not prove default lifecycle behavior.

Decision: CI will assert the lockfile/root-manifest facts and run ordinary npm ci --no-audit --no-fund without --ignore-scripts. If a future lockfile introduces hasInstallScript, CI must stop for a fresh review.

## Limits and next actions

This is a static technical review, not legal advice. Re-run inventory whenever dependencies change. Create a notices bundle only after distribution review. H5P library assets require a separate license inventory; they are not covered by this npm SBOM.
