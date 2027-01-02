#!/usr/bin/env python3
"""Build a synthetic H5P.MultiChoice content package from hash-verified upstream source archives."""
import argparse
import hashlib
import io
import json
import pathlib
import tarfile
import zipfile

EXPECTED = {
    "H5P.MultiChoice": "1.16.27",
    "H5P.JoubelUI": "1.3.46",
    "H5P.Question": "1.5.57",
    "H5P.Components": "1.0.102",
    "H5P.Transition": "1.0.4",
    "H5P.FontIcons": "1.0.6",
    "H5PEditor.RangeList": "1.0.13",
    "H5PEditor.ShowWhen": "1.0.9",
    "H5PEditor.TableList": "1.0.4",
    "FontAwesome": "4.5.6",
    "jQuery.ui": "1.10.22",
}
RUNTIME = ["H5P.MultiChoice", "FontAwesome", "H5P.JoubelUI", "H5P.Question",
           "H5P.Components", "H5P.Transition", "H5P.FontIcons", "jQuery.ui"]
EDITOR = ["H5PEditor.RangeList", "H5PEditor.ShowWhen", "H5PEditor.TableList"]

def version(meta):
    return ".".join(str(meta.get(k, "")) for k in ("majorVersion", "minorVersion", "patchVersion"))

def safe_member(name):
    p = pathlib.PurePosixPath(name)
    return not p.is_absolute() and ".." not in p.parts and "\\" not in name

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--source-dir", required=True)
    ap.add_argument("--output", required=True)
    ap.add_argument("--components-dist", required=True,
                    help="Built H5P.Components dist directory from its pinned source archive")
    args = ap.parse_args()
    source = pathlib.Path(args.source_dir)
    manifest = json.loads((source / "manifest.json").read_text(encoding="utf-8").removesuffix("\\n"))
    acquired = manifest["acquired"]
    if manifest.get("unresolved"):
        raise SystemExit(f"Unresolved source dependencies: {manifest['unresolved']}")
    by_name = {}
    extracted = {}
    for item in acquired:
        name = item["name"]
        if name not in EXPECTED or item["expected_version"] != EXPECTED[name]:
            raise SystemExit(f"Unexpected library entry/version: {name}")
        archive_path = source / item["archive_filename"]
        raw = archive_path.read_bytes()
        digest = hashlib.sha256(raw).hexdigest()
        if len(raw) != item["archive_bytes"] or digest != item["archive_sha256"]:
            raise SystemExit(f"Archive byte/hash mismatch: {name}")
        with tarfile.open(fileobj=io.BytesIO(raw), mode="r:gz") as tf:
            members = tf.getmembers()
            roots = {pathlib.PurePosixPath(m.name).parts[0] for m in members if m.name}
            if len(roots) != 1:
                raise SystemExit(f"Unexpected archive root layout: {name}")
            root = next(iter(roots))
            lib_meta_member = next((m for m in members if m.name == f"{root}/library.json" and m.isfile()), None)
            if not lib_meta_member:
                raise SystemExit(f"library.json missing: {name}")
            meta = json.load(tf.extractfile(lib_meta_member))
            if meta.get("machineName") != name or version(meta) != EXPECTED[name]:
                raise SystemExit(f"Library identity/version mismatch: {name}: {meta.get('machineName')} {version(meta)}")
            files = {}
            for member in members:
                if not member.isfile() or member.name == f"{root}/":
                    continue
                rel = pathlib.PurePosixPath(member.name).relative_to(root).as_posix()
                # Source archives contain author documentation and repository build
                # metadata that are not runtime assets and may not be in H5P's
                # library upload allowlist. Keep the shipped runtime surface only.
                if rel.startswith(("Documentation/", ".github/")) or rel in ("crowdin.yml", "eslint.config.mjs"):
                    continue
                if rel.endswith((".yml", ".mjs")):
                    continue
                # Preserve source license text while giving the H5P package
                # validator an allowed, explicit text-file extension.
                if pathlib.PurePosixPath(rel).name == "LICENSE":
                    rel = str(pathlib.PurePosixPath(rel).with_name("LICENSE.txt"))
                if not safe_member(rel):
                    raise SystemExit(f"Unsafe source archive path: {name}/{rel}")
                stream = tf.extractfile(member)
                if stream is None:
                    raise SystemExit(f"Unreadable source archive member: {name}/{rel}")
                files[rel] = stream.read()
            if name == "H5P.Components":
                dist = pathlib.Path(args.components_dist)
                for filename in ("h5p-components.js", "h5p-components.css"):
                    built = dist / filename
                    if not built.is_file():
                        raise SystemExit(f"Required H5P.Components build output missing: {built}")
                    files[f"dist/{filename}"] = built.read_bytes()
            extracted[name] = (meta, files)
            by_name[name] = {"majorVersion": meta["majorVersion"], "minorVersion": meta["minorVersion"]}
    if set(extracted) != set(EXPECTED):
        raise SystemExit(f"Library set mismatch; expected {sorted(EXPECTED)}, got {sorted(extracted)}")

    # Every declared runtime/editor edge must resolve to a pinned compatible library.
    edges = []
    for name, (meta, _) in extracted.items():
        for key in ("preloadedDependencies", "editorDependencies", "dynamicDependencies"):
            for dep in meta.get(key, []):
                target = extracted.get(dep["machineName"])
                if target is None:
                    raise SystemExit(f"Unresolved {key} edge: {name} -> {dep['machineName']}")
                target_meta = target[0]
                if target_meta["majorVersion"] != dep["majorVersion"] or target_meta["minorVersion"] < dep["minorVersion"]:
                    raise SystemExit(f"Incompatible dependency version: {name} -> {dep['machineName']}")
                edges.append({"from": name, "kind": key, "to": dep["machineName"],
                              "required": f"{dep['majorVersion']}.{dep['minorVersion']}",
                              "selected": f"{target_meta['majorVersion']}.{target_meta['minorVersion']}.{target_meta['patchVersion']}"})

    preloaded = [{"machineName": n, **by_name[n]} for n in RUNTIME]
    h5p_manifest = {
        "title": "CADAS Synthetic Multiple Choice",
        "language": "en",
        "mainLibrary": "H5P.MultiChoice",
        "embedTypes": ["iframe"],
        "preloadedDependencies": preloaded,
    }
    content = {
        "library": "H5P.MultiChoice 1.16",
        "params": {
            "question": "<p>Which number is even?</p>",
            "answers": [
                {"text": "2", "correct": True},
                {"text": "3", "correct": False},
            ],
            "overallFeedback": {"overallFeedback": [{"from": 0, "to": 100, "feedback": "Review the parity rule."}]},
            "UI": {"checkAnswerButton": "Check", "submitAnswerButton": "Submit",
                   "showSolutionButton": "Show solution", "tryAgainButton": "Try again"},
            "behaviour": {"enableRetry": True, "enableSolutionsButton": True},
        },
        "metadata": {"title": "CADAS Synthetic Multiple Choice", "license": "U",
                     "authors": [], "changes": []},
    }
    output = pathlib.Path(args.output)
    output.parent.mkdir(parents=True, exist_ok=True)
    def write_entry(archive, name, data):
        info = zipfile.ZipInfo(name, date_time=(1980, 1, 1, 0, 0, 0))
        info.compress_type = zipfile.ZIP_DEFLATED
        info.external_attr = 0o100644 << 16
        archive.writestr(info, data, compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)

    with zipfile.ZipFile(output, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        write_entry(z, "h5p.json", json.dumps(h5p_manifest, ensure_ascii=False, separators=(",", ":")))
        write_entry(z, "content/content.json", json.dumps(content, ensure_ascii=False, separators=(",", ":")))
        for name, (meta, files) in extracted.items():
            folder = f"{name}-{meta['majorVersion']}.{meta['minorVersion']}"
            for rel, data in files.items():
                write_entry(z, f"{folder}/{rel}", data)
    package_bytes = output.read_bytes()
    evidence = {
        "fixture": output.name, "bytes": len(package_bytes), "sha256": hashlib.sha256(package_bytes).hexdigest(),
        "mainLibrary": "H5P.MultiChoice", "preloadedDependencies": preloaded,
        "runtimeLibraries": RUNTIME, "editorLibraries": EDITOR, "allLibraries": sorted(extracted),
        "dependencyEdges": edges, "sourceArchives": acquired, "unresolved": [],
        "derivedBuildAssets": {
            "H5P.Components": {
                "sourceCommit": next(item["commit"] for item in acquired if item["name"] == "H5P.Components"),
                "buildCommand": "npm ci --no-audit --no-fund && npm run build",
                "files": {
                    name: {"bytes": len((pathlib.Path(args.components_dist) / name).read_bytes()),
                           "sha256": hashlib.sha256((pathlib.Path(args.components_dist) / name).read_bytes()).hexdigest()}
                    for name in ("h5p-components.js", "h5p-components.css")
                }
            }
        }
    }
    (output.parent / "package-evidence.json").write_text(json.dumps(evidence, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({k: evidence[k] for k in ("fixture", "bytes", "sha256", "runtimeLibraries", "editorLibraries", "dependencyEdges")}, indent=2))

if __name__ == "__main__":
    main()
