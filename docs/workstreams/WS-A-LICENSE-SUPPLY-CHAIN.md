# WS-A — License and Supply Chain

Date: 2027-01-02  
Status: TECHNICAL INVENTORY CONFIRMED / LEGAL DECISION OPEN

## Scope and evidence
Re-read the exact committed `docs/evidence/hp1/LICENSE-AND-INSTALL-REVIEW.md`, `docs/evidence/hp1/sbom.cdx.json`, package manifest and lockfile.

The CycloneDX SBOM contains 107 components: MIT 89, GPL-3.0-or-later 2, BSD-2-Clause 9 (10 after manual esprima resolution), BSD-3-Clause 4, ISC 1, BlueOak-1.0.0 1, and one generated UNKNOWN entry. The exact `esprima@1.2.5` upstream tag contains `LICENSE.BSD`; manual classification is BSD-2-Clause. Preserve the generated SBOM unchanged.

The two direct GPL-3.0-or-later components are `@lumieducation/h5p-server@11.0.46` and `@lumieducation/h5p-webcomponents@11.0.46`. Their intended distribution/combination implications remain a decision for the release owner/counsel. This report does not provide legal clearance.

The locked dependency graph has no `hasInstallScript=true` entries and root package has no preinstall/install/postinstall/prepare hooks. CI uses ordinary `npm ci`, not `--ignore-scripts`.

## Completed this session
- Confirmed SBOM inventory and exact two direct GPL packages.
- Confirmed technical resolution of esprima UNKNOWN without rewriting the SBOM.
- Confirmed install lifecycle assessment and ordinary clean-install CI evidence.
- Separated npm dependency license inventory from H5P library archive license review.

## Required next actions
1. Release owner/counsel decides the intended distribution/deployment model and documents GPL obligations.
2. Prepare third-party notices bundle with exact copyright/license texts and disclaimers for the shipped graph.
3. Include each selected H5P library/content-type archive and all recursively required dependencies in a separate inventory.
4. Repeat review whenever package versions or artifacts change.

## Acceptance
Technical inventory is complete for the current npm graph. WS-A is not fully closed until the distribution decision and corresponding notices/source obligations are recorded. Do not call this legal PASS.
