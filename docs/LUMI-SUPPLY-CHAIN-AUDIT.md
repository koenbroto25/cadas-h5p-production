# Lumi 11.0.46 — P0 Supply-Chain Audit Decision

Roadmap authority: [H5P Production docs/ROADMAP.md](ROADMAP.md). This document is technical evidence for the P0 candidate; subsequent consuming-application decisions and phase acceptance are governed by the roadmap.

Audit date: 2026-12-30
Repository: `koenbroto25/cadas-h5p-production`
Branch: `main`
Candidate: nine `@lumieducation/*` packages, exact version `11.0.46`

## Executive decision

**P0 supply-chain gate: PASS, with a mandatory transitive security override for the later consuming application.**

The nine direct package artifacts have verified registry hashes, npm registry signatures and SLSA provenance. The full lockfile-only dependency closure and CycloneDX SBOM were generated. All 317 unique package/version entries have a reconciled license identifier/evidence record. The baseline dependency graph reports nine high-severity npm audit findings, all propagated from one underlying Underscore advisory. A separate lockfile-only candidate with an exact `underscore@1.13.8` override reports zero vulnerabilities.

This is a supply-chain acceptance result for the candidate, not authorization to install packages, start P1, deploy, or distribute GPL-covered software without meeting applicable obligations. P1 must apply the exact override in the consuming application's dependency policy and repeat the audit against the actual integration lockfile.

## GitHub Actions execution

- Workflow run #8: `52587669956`, SUCCESS.
- H5P repository CI #38: `52587669975`, SUCCESS.
- Workflow/script commit: `4336f58cd2ea615bb945fbddc007fde9777d019e`.
- Runner: hosted Windows / PowerShell; no user laptop involved.
- Evidence artifact: `lumi-registry-audit-52587669956`, artifact ID `18171628245`.
- Artifact SHA-256: `cf1c776d56cd7293972b6f4fa4789f385b9018e4e180bd6d65ee873f40d106cf`.
- Retention: 14 days in GitHub Actions.

## Direct package artifact integrity and provenance

For all nine exact `@lumieducation/*@11.0.46` tarballs:

- npm `dist.integrity` SHA-512 matched the independently downloaded tarball: **9/9**.
- npm `dist.shasum` SHA-1 cross-check matched: **9/9**.
- npm registry ECDSA signatures verified against registry public keys: **9/9**.
- SLSA provenance attestations verified with Cosign against the original tarball bytes: **9/9**.
- Provenance identifies the official `Lumieducation/H5P-Nodejs-library` repository, CI workflow and GitHub Actions OIDC issuer.
- npm `gitHead` `26e254d5d1d6850a6137976f9b926822f518d5ae` reconciles to the attested source commit `bd1f88a6fb1d7197c9dfce47156bc4c94fc44459`. The release commit is its immediate child and changes release metadata (version/changelog/lockfile), not implementation source.

## Dependency closure and SBOM

- Nine direct packages resolved from npm metadata at exact version `11.0.46`.
- Lockfile-only resolution produced a full dependency graph with **317 unique package/version entries**.
- npm audit dependency classifications: 274 production, 41 optional and 6 peer entries (320 classifications; overlapping classifications are not unique package identities).
- CycloneDX SBOM generated as `lumi-sbom.cdx.json`.
- npm registry license metadata retrieval: **317/317 succeeded**.
- Missing license records after reconciliation: **0**.
- No `node_modules` directory was created; no package lifecycle scripts ran; no package was installed or unpacked.

## License reconciliation

The 317-package inventory has this SPDX/license distribution:

| License | Packages |
|---|---:|
| MIT | 244 |
| Apache-2.0 | 29 |
| GPL-3.0-or-later | 9 |
| ISC | 10 |
| BSD-2-Clause | 11 |
| BSD-3-Clause | 7 |
| BlueOak-1.0.0 | 2 |
| MIT-0 | 2 |
| 0BSD | 1 |
| CC0-1.0 | 1 |
| MPL-2.0 OR Apache-2.0 | 1 |
| **Total** | **317** |

Two missing SPDX fields were reconciled with explicit evidence:
- `@lumieducation/h5p-react@11.0.46`: the exact verified npm tarball contains a GNU GPL version 3 `package/LICENSE` file. SHA-256 of that license text: `c53a65c2fd561c87eaabf1072ef5dcab8653042bc15308465f52413585eb6271`. Inventory classification: `GPL-3.0-or-later`.
- `esprima@1.2.5`: legacy npm registry `licenses[].type=BSD` metadata plus the historical two-clause BSD license text supports `BSD-2-Clause`.

All nine Lumi packages are therefore recorded as GPL-3.0-or-later. Before redistribution, packaging or a combined/derivative distribution, perform a legal review of GPLv3 source/notice and corresponding-source obligations. This engineering inventory is not a legal opinion and does not waive those obligations.

## Security advisory and tested mitigation

Baseline lockfile-only `npm audit`:
- High: **9**
- Critical: 0
- Moderate: 0
- Low: 0
- Underlying advisory: `GHSA-qpx9-hpmf-5gmw` / `CVE-2026-27601`, uncontrolled recursion/DoS in Underscore `_.flatten` and `_.isEqual`.
- Baseline resolved `underscore@1.13.6`, pulled through `jsonpath@1.3.0`.
- The nine high findings are dependency-path propagation of this one underlying advisory, not nine distinct CVEs.

A separate, isolated resolver candidate was generated with:

```json
{
  "overrides": {
    "underscore": "1.13.8"
  }
}
```

Candidate verification:
- Candidate lock resolves `underscore@1.13.8` with registry integrity metadata.
- npm audit on the candidate lock: **0 vulnerabilities** (0 high, 0 critical, 0 moderate, 0 low).
- Candidate audit exit code: 0.
- Candidate remains lockfile-only; no `node_modules`, package extraction or lifecycle execution.

**Mandatory P1 integration requirement:** carry the exact `underscore@1.13.8` override into the actual application package manifest and committed lockfile; verify that the actual integration graph remains at zero advisories; then run compatibility, functional and browser tests. Do not silently omit the override.

## Scope boundaries

- P0 supply-chain audit is accepted.
- P1 Lumi editor/player integration remains NOT STARTED.
- No package installation, package execution, H5P editor/player E2E, genuine Lumi export, production storage, TLS/CSP/origin security acceptance, Vercel deployment, Neon Production mutation, paid provisioning or cloud resource creation occurred.
- Security/provenance attestations do not prove that code is free of vulnerabilities; the advisory scan and mandatory override address the discovered dependency finding.
- The full license inventory does not substitute for the separate legal redistribution review.

## Evidence files in the Actions artifact

- `lumi-registry-audit.json/.csv`
- `npm-signature-verification-status.json`
- `SIGSTORE-VERIFICATION.txt`
- `lumi-sbom.cdx.json`
- `resolver/package-lock.json`
- `license-inventory.json/.csv` and `license-summary.json`
- `npm-audit.json`
- `npm-audit-underscore-override.json`
- `underscore-override-candidate-lock.json`
- `SUPPLY-CHAIN-SUMMARY.txt`
