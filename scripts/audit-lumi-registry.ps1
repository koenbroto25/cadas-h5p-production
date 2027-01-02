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

# Verify npm registry ECDSA signatures directly with .NET; fetch provenance bundles without installing packages.
$signatureVerification = [ordered]@{
    status = "NOT_RUN"
    verified_packages = 0
    total_packages = $Results.Count
    keys_url = "$Registry/-/npm/v1/keys"
    keys_file = $null
    error = $null
}
$attestationDirectory = Join-Path $OutputDirectory "attestations"
New-Item -ItemType Directory -Force -Path $attestationDirectory | Out-Null

try {
    $keys = Invoke-RestMethod -Uri $signatureVerification.keys_url -Method Get -Headers @{ Accept = "application/json" }
    $keysFile = Join-Path $OutputDirectory "npm-registry-signing-keys.json"
    $keys | ConvertTo-Json -Depth 30 | Set-Content -LiteralPath $keysFile -Encoding utf8
    $signatureVerification.keys_file = $keysFile

    foreach ($item in $Results) {
        $item | Add-Member -NotePropertyName registry_signature_verified -NotePropertyValue $false -Force
        $item | Add-Member -NotePropertyName registry_signature_key_id -NotePropertyValue $null -Force
        $item | Add-Member -NotePropertyName attestation_fetch_status -NotePropertyValue "NOT_AVAILABLE" -Force
        $item | Add-Member -NotePropertyName attestation_file -NotePropertyValue $null -Force

        if ($item.status -ne "HASH_MATCH") { continue }

        $encoded = $item.package.Replace("/", "%2f")
        $metadata = Invoke-RestMethod -Uri "$Registry/$encoded/$Version" -Method Get -Headers @{ Accept = "application/json" }
        $message = "{0}@{1}:{2}" -f $item.package, $Version, $item.registry_sha512_sri
        $messageBytes = [Text.Encoding]::UTF8.GetBytes($message)
        $verified = $false

        foreach ($sigEntry in @($metadata.dist.signatures)) {
            $key = @($keys.keys | Where-Object {
                $_.keyid -eq $sigEntry.keyid -and
                ($null -eq $_.expires -or [DateTimeOffset]::Parse($_.expires) -ge [DateTimeOffset]::Parse($item.published_at))
            } | Select-Object -First 1)

            if ($key.Count -eq 0) { continue }

            $ecdsa = [Security.Cryptography.ECDsa]::Create()
            try {
                $keyBytes = [Convert]::FromBase64String($key[0].key)
                $bytesRead = 0
                $ecdsa.ImportSubjectPublicKeyInfo($keyBytes, [ref]$bytesRead)
                $signatureBytes = [Convert]::FromBase64String($sigEntry.sig)
                $isValid = $ecdsa.VerifyData(
                    $messageBytes,
                    $signatureBytes,
                    [Security.Cryptography.HashAlgorithmName]::SHA256,
                    [Security.Cryptography.DSASignatureFormat]::Rfc3279DerSequence
                )
                if ($isValid) {
                    $verified = $true
                    $item.registry_signature_key_id = $sigEntry.keyid
                    break
                }
            }
            finally {
                $ecdsa.Dispose()
            }
        }

        $item.registry_signature_verified = $verified

        if ($metadata.dist.attestations.url) {
            try {
                $attestationUri = [Uri]$metadata.dist.attestations.url
                if ($attestationUri.Scheme -ne "https" -or $attestationUri.Host -ne "registry.npmjs.org") {
                    throw "Unexpected attestation host/scheme."
                }
                $attestation = Invoke-RestMethod -Uri $attestationUri.AbsoluteUri -Method Get -Headers @{ Accept = "application/json" }
                $attestationFile = Join-Path $attestationDirectory "$(($item.package -replace '[/\\]', '__'))-$Version-attestation.json"
                $attestation | ConvertTo-Json -Depth 100 | Set-Content -LiteralPath $attestationFile -Encoding utf8
                $item.attestation_fetch_status = "FETCHED_NOT_CRYPTOGRAPHICALLY_VERIFIED"
                $item.attestation_file = $attestationFile
            }
            catch {
                $item.attestation_fetch_status = "FETCH_ERROR: $($_.Exception.Message)"
            }
        }
        else {
            $item.attestation_fetch_status = "NO_ATTESTATION_URL"
        }
    }

    $signatureVerification.verified_packages = @($Results | Where-Object registry_signature_verified -eq $true).Count
    if ($signatureVerification.verified_packages -eq $signatureVerification.total_packages) {
        $signatureVerification.status = "ALL_REGISTRY_ECDSA_SIGNATURES_VERIFIED"
    }
    else {
        $signatureVerification.status = "ONE_OR_MORE_REGISTRY_SIGNATURES_NOT_VERIFIED"
    }
}
catch {
    $signatureVerification.status = "ERROR"
    $signatureVerification.error = $_.Exception.Message
}

$signatureVerification | ConvertTo-Json -Depth 30 |
    Set-Content -LiteralPath (Join-Path $OutputDirectory "npm-signature-verification-status.json") -Encoding utf8

$json = Join-Path $OutputDirectory "lumi-registry-audit.json"
$csv = Join-Path $OutputDirectory "lumi-registry-audit.csv"
$summary = Join-Path $OutputDirectory "SUMMARY.txt"
$Results | ConvertTo-Json -Depth 100 | Set-Content -LiteralPath $json -Encoding utf8
$Results | Export-Csv -LiteralPath $csv -NoTypeInformation -Encoding utf8

$passed = @($Results | Where-Object status -eq "HASH_MATCH").Count
$failed = $Results.Count - $passed
$verifiedSignatures = $signatureVerification.verified_packages
@"
LUMI NPM REGISTRY ARTIFACT AUDIT
Version: $Version
Packages: $($Results.Count)
SHA-512 and SHA-1 matched: $passed
Failed or incomplete: $failed
Registry ECDSA signatures verified: $verifiedSignatures / $($Results.Count)
Provenance attestation bundles fetched: $(@($Results | Where-Object attestation_fetch_status -eq "FETCHED_NOT_CRYPTOGRAPHICALLY_VERIFIED").Count) / $($Results.Count)

SHA-512/SHA-1 checks compare downloaded bytes to registry metadata.
ECDSA verification validates npm registry signatures over package name, version
and dist.integrity. Attestation bundles are preserved but require independent
Sigstore verification before provenance can be marked verified.

No npm packages were installed or extracted.
"@ | Set-Content -LiteralPath $summary -Encoding utf8

Write-Host (Get-Content -LiteralPath $summary -Raw)
Write-Host "Audit output: $OutputDirectory"

if ($failed -gt 0) { exit 1 }
exit 0
