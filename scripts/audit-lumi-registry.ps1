[CmdletBinding()]
param(
    [string]$Version = "11.0.46",
    [string]$OutputDirectory = ".\lumi-artifact-audit"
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
$MetadataDirectory = Join-Path $OutputDirectory "metadata"
$TarballDirectory = Join-Path $OutputDirectory "tarballs"
New-Item -ItemType Directory -Force -Path $MetadataDirectory, $TarballDirectory | Out-Null

function Get-Sha512SRI([string]$Path) {
    $sha = [Security.Cryptography.SHA512]::Create()
    try {
        $stream = [IO.File]::OpenRead($Path)
        try { $digest = $sha.ComputeHash($stream) }
        finally { $stream.Dispose() }
        return "sha512-" + [Convert]::ToBase64String($digest)
    }
    finally { $sha.Dispose() }
}

function Get-Sha1Hex([string]$Path) {
    return (Get-FileHash -LiteralPath $Path -Algorithm SHA1).Hash.ToLowerInvariant()
}

$Results = [Collections.Generic.List[object]]::new()

foreach ($Package in $Packages) {
    $safe = $Package -replace '[/\\]', '__'
    $row = [ordered]@{
        package = $Package
        version = $Version
        status = "PENDING"
        metadata_url = $null
        packument_url = $null
        tarball_url = $null
        bytes = $null
        registry_sha512_sri = $null
        local_sha512_sri = $null
        sha512_match = $false
        registry_sha1 = $null
        local_sha1 = $null
        sha1_match = $false
        gitHead = $null
        published_at = $null
        repository = $null
        author = $null
        npm_user = $null
        maintainers = @()
        signatures = @()
        attestations = $null
        metadata_file = $null
        packument_file = $null
        tarball_file = $null
        error = $null
    }

    try {
        $encoded = $Package.Replace("/", "%2f")
        $packumentUrl = "$Registry/$encoded"
        $metadataUrl = "$Registry/$encoded/$Version"
        $row.packument_url = $packumentUrl
        $row.metadata_url = $metadataUrl

        $packument = Invoke-RestMethod -Uri $packumentUrl -Method Get -Headers @{ Accept = "application/json" }
        $metadata = Invoke-RestMethod -Uri $metadataUrl -Method Get -Headers @{ Accept = "application/json" }

        if ($metadata.name -ne $Package -or $metadata.version -ne $Version) {
            throw "Registry identity/version mismatch."
        }

        $packumentFile = Join-Path $MetadataDirectory "$safe-packument.json"
        $metadataFile = Join-Path $MetadataDirectory "$safe-$Version.json"
        $packument | ConvertTo-Json -Depth 100 | Set-Content -LiteralPath $packumentFile -Encoding utf8
        $metadata | ConvertTo-Json -Depth 100 | Set-Content -LiteralPath $metadataFile -Encoding utf8

        $dist = $metadata.dist
        if ([string]::IsNullOrWhiteSpace($dist.tarball)) { throw "dist.tarball is missing." }
        $tarballUri = [Uri]$dist.tarball
        if ($tarballUri.Scheme -ne "https" -or $tarballUri.Host -ne "registry.npmjs.org") {
            throw "Unexpected tarball host/scheme: $($dist.tarball)"
        }

        $tarballFile = Join-Path $TarballDirectory "$safe-$Version.tgz"
        Invoke-WebRequest -Uri $tarballUri.AbsoluteUri -OutFile $tarballFile
        $local512 = Get-Sha512SRI $tarballFile
        $local1 = Get-Sha1Hex $tarballFile
        $registry512 = @(([string]$dist.integrity) -split '\s+') |
            Where-Object { $_ -like "sha512-*" } | Select-Object -First 1

        $row.tarball_url = $dist.tarball
        $row.bytes = (Get-Item -LiteralPath $tarballFile).Length
        $row.registry_sha512_sri = $registry512
        $row.local_sha512_sri = $local512
        $row.sha512_match = (-not [string]::IsNullOrWhiteSpace($registry512)) -and ($registry512 -ceq $local512)
        $row.registry_sha1 = $dist.shasum
        $row.local_sha1 = $local1
        $row.sha1_match = (-not [string]::IsNullOrWhiteSpace($dist.shasum)) -and ($dist.shasum -ieq $local1)
        $row.gitHead = $metadata.gitHead
        $row.published_at = $packument.time.$Version
        $row.repository = $metadata.repository
        $row.author = $metadata.author
        $row.npm_user = $metadata._npmUser
        $row.maintainers = @($packument.maintainers)
        $row.signatures = @($dist.signatures)
        $row.attestations = $dist.attestations
        $row.metadata_file = $metadataFile
        $row.packument_file = $packumentFile
        $row.tarball_file = $tarballFile

        if ($row.sha512_match -and $row.sha1_match) {
            $row.status = "HASH_MATCH"
            Write-Host "PASS hash: $Package@$Version" -ForegroundColor Green
        }
        else {
            $row.status = "HASH_MISMATCH_OR_MISSING_REGISTRY_HASH"
            Write-Warning "Hash mismatch or missing hash: $Package@$Version"
        }
    }
    catch {
        $row.status = "ERROR"
        $row.error = $_.Exception.Message
        Write-Warning "$Package : $($_.Exception.Message)"
    }

    $Results.Add([pscustomobject]$row)
}

# Verify npm registry ECDSA signatures and Sigstore provenance without installing packages.
$signatureVerification = [ordered]@{
    attempted = $false
    status = "NOT_RUN"
    npm_version = $null
    exit_code = $null
    json_file = $null
    stderr_file = $null
    error = $null
}
if (@($Results | Where-Object status -ne "HASH_MATCH").Count -eq 0) {
    try {
        $verifyDir = Join-Path $OutputDirectory "npm-signature-verification"
        New-Item -ItemType Directory -Force -Path $verifyDir | Out-Null
        $packageJsonPath = Join-Path $verifyDir "package.json"
        $lockPath = Join-Path $verifyDir "package-lock.json"
        $verifyJson = Join-Path $verifyDir "npm-audit-signatures.json"
        $verifyErr = Join-Path $verifyDir "npm-audit-signatures.stderr.txt"

        $dependencies = [ordered]@{}
        $lockPackages = [ordered]@{
            "" = @{
                name = "lumi-artifact-provenance-verification"
                version = "1.0.0"
                dependencies = @{}
            }
        }
        foreach ($item in $Results) {
            $dependencies[$item.package] = $Version
            $lockPackages["node_modules/$($item.package)"] = @{
                version = $Version
                resolved = $item.tarball_url
                integrity = $item.registry_sha512_sri
            }
        }
        $lockPackages[""].dependencies = $dependencies
        @{ name = "lumi-artifact-provenance-verification"; version = "1.0.0"; private = $true; dependencies = $dependencies } |
            ConvertTo-Json -Depth 20 | Set-Content -LiteralPath $packageJsonPath -Encoding utf8
        @{ name = "lumi-artifact-provenance-verification"; version = "1.0.0"; lockfileVersion = 3; requires = $true; packages = $lockPackages } |
            ConvertTo-Json -Depth 30 | Set-Content -LiteralPath $lockPath -Encoding utf8

        $npmVersion = (& npm --version 2>&1 | Out-String).Trim()
        $signatureVerification.npm_version = $npmVersion
        Push-Location $verifyDir
        try {
            & npm audit signatures --json --include-attestations 1> $verifyJson 2> $verifyErr
            $verifyExit = $LASTEXITCODE
        }
        finally {
            Pop-Location
        }
        $signatureVerification.attempted = $true
        $signatureVerification.exit_code = $verifyExit
        $signatureVerification.json_file = $verifyJson
        $signatureVerification.stderr_file = $verifyErr
        if ($verifyExit -eq 0) {
            $signatureVerification.status = "VERIFIED_BY_NPM_CLI"
        }
        else {
            $signatureVerification.status = "FAILED_OR_UNSUPPORTED_LOCK_ONLY_VERIFICATION"
        }
    }
    catch {
        $signatureVerification.attempted = $true
        $signatureVerification.status = "ERROR"
        $signatureVerification.error = $_.Exception.Message
    }
}
else {
    $signatureVerification.status = "SKIPPED_HASH_GATE_FAILED"
}

$signatureVerification | ConvertTo-Json -Depth 20 |
    Set-Content -LiteralPath (Join-Path $OutputDirectory "npm-signature-verification-status.json") -Encoding utf8

$json = Join-Path $OutputDirectory "lumi-registry-audit.json"
$csv = Join-Path $OutputDirectory "lumi-registry-audit.csv"
$summary = Join-Path $OutputDirectory "SUMMARY.txt"
$Results | ConvertTo-Json -Depth 100 | Set-Content -LiteralPath $json -Encoding utf8
$Results | Export-Csv -LiteralPath $csv -NoTypeInformation -Encoding utf8

$passed = @($Results | Where-Object status -eq "HASH_MATCH").Count
$failed = $Results.Count - $passed
@"
LUMI NPM REGISTRY ARTIFACT AUDIT
Version: $Version
Packages: $($Results.Count)
SHA-512 and SHA-1 matched: $passed
Failed or incomplete: $failed
npm signature/provenance verification: $($signatureVerification.status)
npm CLI version: $($signatureVerification.npm_version)
npm audit signatures exit code: $($signatureVerification.exit_code)

Hash match proves downloaded bytes agree with the registry's published digest.
The npm CLI verification status is recorded separately. Neither result alone
establishes code safety, dependency closure, or license compliance.

No packages were installed or extracted. A temporary package manifest and lockfile
were created only as inputs to npm audit signatures.
"@ | Set-Content -LiteralPath $summary -Encoding utf8

Write-Host (Get-Content -LiteralPath $summary -Raw)
Write-Host "Audit output: $OutputDirectory"

if ($failed -gt 0) { exit 1 }
exit 0
