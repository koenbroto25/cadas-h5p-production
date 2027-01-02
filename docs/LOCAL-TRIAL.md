# Local H5P Engine Trial (Windows)

Roadmap authority: [H5P Production docs/ROADMAP.md](ROADMAP.md). This note records local reference-demo procedure and evidence only; it does not define phase status or acceptance.

Purpose: get a real H5P editor/player running locally as an engine feasibility trial while CADAS integration is built. This is an upstream Lumi demo, **not** the CADAS application and not evidence that HP-P2 is accepted.

## Safety boundary

- Run locally on a development machine only.
- Use synthetic/non-sensitive teaching content and test accounts.
- Do not connect LES CADAS Neon, credentials, student data, or production services.
- Do not expose the demo to the public internet.
- Treat imported packages and libraries as untrusted.
- Lumi's Node.js library is GPL-3.0; this trial is for technical evaluation only. It is not legal clearance to distribute or embed it in a proprietary product.
- Stop if dependency installation reports integrity, provenance, or unexpected package ownership warnings.

## Prerequisites

- Git for Windows
- Node.js 22.x and npm
- PowerShell

Check versions:

```powershell
node --version
npm --version
git --version
```

## Start the upstream reference demo

Run in a separate working directory, not inside the CADAS production repository:

```powershell
Set-Location $HOME
git clone --depth 1 https://github.com/Lumieducation/H5P-Nodejs-library.git cadas-h5p-lumi-trial
Set-Location .\cadas-h5p-lumi-trial
npm install
npm run setup
npm start
```

Then open `http://localhost:8080` on the same machine.

The upstream project documents this demo sequence and provides server-side-rendered and REST/React examples. The demo may require additional setup or fail if upstream dependencies have changed; record the exact error and do not work around integrity or license warnings by disabling checks.

## Trial checklist

- [ ] Demo starts without connecting to any CADAS or Production service.
- [ ] Browser page loads from localhost.
- [ ] Create a new H5P content item using an installed content type.
- [ ] Save, reload, and confirm the saved content remains.
- [ ] Preview/play the saved content.
- [ ] Edit the same content, save again, and confirm the change.
- [ ] Export/download a package only if the demo explicitly supports it; inspect the result as an untrusted archive.
- [ ] Record Node/npm versions, upstream commit SHA, package lockfile, content type/library versions, exact commands, test outcomes and errors.

## What this trial does not prove

It does not prove CADAS branding/workspace integration, multi-user authorization, durable cloud storage, immutable versioning, batch generation, isolated content origin, LES integration, xAPI/LTI conformance, production security, accessibility acceptance, or license clearance.

## Next CADAS integration gate

After the reference trial succeeds, pin and review a coherent upstream commit/package set and its full license inventory. Then implement the same editor/player lifecycle behind CADAS-owned APIs and storage contracts. Do not connect Neon Production or deploy until separately approved.
