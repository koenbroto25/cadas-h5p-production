[CmdletBinding()]
param(
    [string]$Version = "11.0.46",
    [string]$OutputDirectory = ".\lumi-supply-chain"
)
$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"
$Registry = "https://registry.npmjs.org"
$Packages = @(
    "@lumieducation/h5p-server",
    "@lumieducation/h5p-express",
    "@lumieducation/h5p-react",
    "@lumieducation/h5p-webcomponents",
    "@lumieducation/h5p-mongos3",
    "@lumieducation/h5p-redis-lock",
    "@lumieducation/h5p-html-exporter",
    "@lumieducation/h5p-svg-sanitizer",
    "@lumieducation/h5p-clamav-scanner"
)
$OutputDirectory = [IO.Path]::GetFullPath($OutputDirectory)
New-Item -ItemType Directory -Force -Path $OutputDirectory | Out-Null
$work = Join-Path $OutputDirectory "resolver"
New-Item -ItemType Directory -Force -Path $work | Out-Null

# Read dependency metadata from npm registry; do not install or execute packages.
$dependencies = [ordered]@{}
$peerDependencies = [ordered]@{}
$optionalPeerMeta = [ordered]@{}
$directMetadata = [Collections.Generic.List[object]]::new()
foreach ($package in $Packages) {
    $encoded = $package.Replace("/", "%2f")
    $uri = "$Registry/$encoded/$Version"
    $metadata = Invoke-RestMethod -Uri $uri -Headers @{ Accept = "application/json" } -TimeoutSec 45
    if ($metadata.name -ne $package -or $metadata.version -ne $Version) {
        throw "Package identity mismatch: $package@$Version"
    }
    $dependencies[$package] = $Version
    $directMetadata.Add([pscustomobject]@{
        name = $package
        version = $Version
        license = $metadata.license
        engines = $metadata.engines
        dependencies = $metadata.dependencies
        optionalDependencies = $metadata.optionalDependencies
        peerDependencies = $metadata.peerDependencies
        peerDependenciesMeta = $metadata.peerDependenciesMeta
        repository = $metadata.repository
        dist = $metadata.dist
    })
}
$directMetadata | ConvertTo-Json -Depth 100 | Set-Content (Join-Path $OutputDirectory "direct-package-metadata.json") -Encoding utf8
@{
    name = "lumi-supply-chain-audit"
    version = "1.0.0"
    private = $true
    dependencies = $dependencies
} | ConvertTo-Json -Depth 20 | Set-Content (Join-Path $work "package.json") -Encoding utf8

# Resolve a reproducible lockfile only. This does not populate node_modules or run lifecycle scripts.
Push-Location $work
try {
    & npm install --package-lock-only --ignore-scripts --no-audit --no-fund --lockfile-version=3 2>&1 |
        Tee-Object -FilePath (Join-Path $OutputDirectory "lockfile-resolution.log")
    if ($LASTEXITCODE -ne 0) { throw "npm lockfile-only dependency resolution failed (exit $LASTEXITCODE)." }
    if (Test-Path -LiteralPath (Join-Path $work "node_modules")) {
        throw "Unexpected node_modules directory: package installation may have occurred."
    }

    & npm sbom --package-lock-only --sbom-format cyclonedx --json 1> (Join-Path $OutputDirectory "lumi-sbom.cdx.json") 2> (Join-Path $OutputDirectory "sbom.stderr.txt")
    $sbomExit = $LASTEXITCODE
    if ($sbomExit -ne 0) { throw "npm SBOM generation failed (exit $sbomExit)." }

    & npm audit --package-lock-only --json 1> (Join-Path $OutputDirectory "npm-audit.json") 2> (Join-Path $OutputDirectory "npm-audit.stderr.txt")
    $auditExit = $LASTEXITCODE
}
finally {
    Pop-Location
}

$lockPath = Join-Path $work "package-lock.json"
if (-not (Test-Path -LiteralPath $lockPath)) { throw "Resolved package-lock.json was not produced." }
$lock = Get-Content -LiteralPath $lockPath -Raw | ConvertFrom-Json -AsHashtable
$lockEntries = @($lock.packages.GetEnumerator() | Where-Object {
    $_.Key -match '(^|/)node_modules/' -and $_.Value.version
} | ForEach-Object {
    [pscustomobject]@{ Name = $_.Key; Value = $_.Value }
})
if ($lockEntries.Count -eq 0) { throw "Resolved lockfile contains no dependency entries." }

function Get-NpmPackageName([string]$Path) {
    $idx = $Path.LastIndexOf("node_modules/")
    if ($idx -lt 0) { return $null }
    $tail = $Path.Substring($idx + "node_modules/".Length)
    $parts = $tail.Split("/")
    if ($parts[0].StartsWith("@") -and $parts.Length -ge 2) { return "$($parts[0])/$($parts[1])" }
    return $parts[0]
}
$unique = @{}
foreach ($entry in $lockEntries) {
    $name = Get-NpmPackageName $entry.Name
    if (-not $name) { continue }
    $version = [string]$entry.Value.version
    $key = "$name@$version"
    if (-not $unique.ContainsKey($key)) {
        $unique[$key] = [pscustomobject]@{ name = $name; version = $version; lock_paths = [Collections.Generic.List[string]]::new() }
    }
    $unique[$key].lock_paths.Add($entry.Name)
}
$items = @($unique.Values)
Write-Host "Resolved unique packages: $($items.Count)"

# Query the authoritative npm version document for declared SPDX/license metadata.
$licenseResults = $items | ForEach-Object -Parallel {
    $name = $_.name
    $version = $_.version
    $paths = @($_.lock_paths)
    $encoded = $name.Replace("/", "%2f")
    $uri = "https://registry.npmjs.org/$encoded/$version"
    $license = $null
    $errorText = $null
    $repository = $null
    $status = "OK"
    for ($attempt = 1; $attempt -le 3; $attempt++) {
        try {
            $m = Invoke-RestMethod -Uri $uri -Headers @{ Accept = "application/json" } -TimeoutSec 30
            if ($m.name -ne $name -or $m.version -ne $version) { throw "Registry name/version mismatch" }
            $license = $m.license
            $repository = $m.repository
            break
        }
        catch {
            $errorText = $_.Exception.Message
            if ($attempt -eq 3) { $status = "FETCH_ERROR" }
            else { Start-Sleep -Seconds $attempt }
        }
    }
    [pscustomobject]@{
        name = $name
        version = $version
        license = $license
        repository = $repository
        lock_paths = $paths
        status = $status
        error = $errorText
    }
} -ThrottleLimit 12

$licenseResults | Sort-Object name,version | ConvertTo-Json -Depth 30 |
    Set-Content (Join-Path $OutputDirectory "license-inventory.json") -Encoding utf8
$licenseResults | Sort-Object name,version | Export-Csv (Join-Path $OutputDirectory "license-inventory.csv") -NoTypeInformation -Encoding utf8

$unknown = @($licenseResults | Where-Object { $null -eq $_.license -or [string]::IsNullOrWhiteSpace([string]$_.license) })
$fetchErrors = @($licenseResults | Where-Object status -ne "OK")
$licenseCounts = $licenseResults | Group-Object { if ($_.license -is [string]) { $_.license } elseif ($null -eq $_.license) { "UNKNOWN" } else { ($_.license | ConvertTo-Json -Compress) } } |
    ForEach-Object { [pscustomobject]@{ license = $_.Name; packages = $_.Count } }
$licenseCounts | ConvertTo-Json -Depth 10 | Set-Content (Join-Path $OutputDirectory "license-summary.json") -Encoding utf8

$auditStatus = "NOT_AVAILABLE"
$vulnerabilityCounts = $null
try {
    $audit = Get-Content -LiteralPath (Join-Path $OutputDirectory "npm-audit.json") -Raw | ConvertFrom-Json
    if ($null -ne $audit.metadata.vulnerabilities) {
        $auditStatus = "COMPLETED"
        $vulnerabilityCounts = $audit.metadata.vulnerabilities
    }
    else { $auditStatus = "INCOMPLETE_OR_SERVICE_ERROR" }
}
catch { $auditStatus = "PARSE_ERROR: $($_.Exception.Message)" }

$summary = @"
LUMI TRANSITIVE SUPPLY-CHAIN AUDIT
Candidate: nine @lumieducation packages at $Version
Unique locked name/version packages: $($items.Count)
SBOM: lumi-sbom.cdx.json (CycloneDX)
npm audit command exit code: $auditExit
npm audit status: $auditStatus
npm vulnerabilities: $($vulnerabilityCounts | ConvertTo-Json -Compress -Depth 10)
License metadata fetch errors: $($fetchErrors.Count)
Packages with missing registry license metadata: $($unknown.Count)
node_modules created: NO
Package lifecycle scripts executed: NO
Package tarballs installed or extracted: NO

This is a registry-metadata license inventory, not a legal opinion or proof
that all license texts/notices and source obligations have been satisfied.
Review every UNKNOWN entry and all non-permissive license obligations.
"@
$summary | Set-Content (Join-Path $OutputDirectory "SUPPLY-CHAIN-SUMMARY.txt") -Encoding utf8
Write-Host $summary

if ($fetchErrors.Count -gt 0) { exit 2 }
if ($auditStatus -ne "COMPLETED") { exit 3 }
exit 0
