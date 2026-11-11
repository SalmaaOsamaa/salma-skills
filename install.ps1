[CmdletBinding()]
param(
  [ValidateSet('all', 'agents', 'hooks', 'skills', 'claudemd', 'settings')]
  [string[]]$Only = @('all'),
  [string]$ClaudeDir = (Join-Path $env:USERPROFILE '.claude'),
  [switch]$DryRun
)

$ErrorActionPreference = 'Stop'

$repo = $PSScriptRoot
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$report = New-Object System.Collections.ArrayList

function Want($part) {
  if ($Only -contains 'all') { return $true }
  return ($Only -contains $part)
}

function Add-Row($status, $kind, $name, $note) {
  [void]$report.Add([pscustomobject]@{
    Status = $status
    Kind   = $kind
    Name   = $name
    Note   = $note
  })
}

function Test-Source {
  $missing = @()
  foreach ($item in @('CLAUDE.md', 'settings.json', 'skills', 'agents', 'hooks')) {
    if (-not (Test-Path (Join-Path $repo $item))) { $missing += $item }
  }
  if ($missing.Count) {
    Write-Error "$repo does not look like salma-skills. Missing: $($missing -join ', ')"
  }

  $target = Resolve-Path $ClaudeDir -ErrorAction SilentlyContinue
  if ($target -and (Resolve-Path $repo).Path -eq $target.Path) {
    Write-Error "Source and target are the same folder: $repo. Run the copy that lives in the salma-skills repo."
  }

  $origin = ''
  try { $origin = (& git -C $repo remote get-url origin 2>$null) } catch { $origin = '' }
  if ($origin -notmatch 'salma-skills') {
    Write-Error "$repo is not the salma-skills repo (origin: '$origin'). This script copies FROM the repo, so run the copy that lives there."
  }
}

function New-Dir($path) {
  if (Test-Path $path) { return }
  if (-not $DryRun) { [void](New-Item -ItemType Directory -Force -Path $path) }
}

function Backup-File($path) {
  if (-not (Test-Path $path)) { return $null }
  $backup = "$path.bak-$stamp"
  if (-not $DryRun) { Copy-Item -LiteralPath $path -Destination $backup -Force }
  return (Split-Path $backup -Leaf)
}

function Get-TreeHash($root) {
  $lines = @()
  foreach ($file in (Get-ChildItem -LiteralPath $root -Recurse -File | Sort-Object FullName)) {
    $relative = $file.FullName.Substring($root.Length)
    $lines += "$relative $((Get-FileHash -LiteralPath $file.FullName).Hash)"
  }
  return ($lines -join "`n")
}

function Copy-Flat($sourceDir, $targetDir, $filter, $kind) {
  New-Dir $targetDir
  foreach ($file in Get-ChildItem -Path $sourceDir -Filter $filter -File) {
    $target = Join-Path $targetDir $file.Name
    $name = [System.IO.Path]::GetFileNameWithoutExtension($file.Name)
    if (-not (Test-Path $target)) {
      if (-not $DryRun) { Copy-Item -LiteralPath $file.FullName -Destination $target -Force }
      Add-Row 'new' $kind $name ''
      continue
    }
    if ((Get-FileHash -LiteralPath $file.FullName).Hash -eq (Get-FileHash -LiteralPath $target).Hash) {
      Add-Row 'same' $kind $name ''
      continue
    }
    if (-not $DryRun) { Copy-Item -LiteralPath $file.FullName -Destination $target -Force }
    Add-Row 'updated' $kind $name ''
  }
  Find-Extras $sourceDir $targetDir $filter $kind
}

function Find-Extras($sourceDir, $targetDir, $filter, $kind) {
  if (-not (Test-Path $targetDir)) { return }
  $mine = @(Get-ChildItem -Path $sourceDir -Filter $filter -File | Select-Object -ExpandProperty Name)
  foreach ($file in Get-ChildItem -Path $targetDir -Filter $filter -File) {
    if ($mine -notcontains $file.Name) {
      $name = [System.IO.Path]::GetFileNameWithoutExtension($file.Name)
      Add-Row 'extra' $kind $name 'not in the repo, left alone'
    }
  }
}

function Copy-Skills {
  $sourceRoot = Join-Path $repo 'skills'
  $targetRoot = Join-Path $ClaudeDir 'skills'
  New-Dir $targetRoot

  foreach ($folder in Get-ChildItem -Path $sourceRoot -Directory) {
    $target = Join-Path $targetRoot $folder.Name
    if (-not (Test-Path $target)) {
      if (-not $DryRun) { Copy-Item -LiteralPath $folder.FullName -Destination $target -Recurse -Force }
      Add-Row 'new' 'skill' $folder.Name ''
      continue
    }
    if ((Get-TreeHash $folder.FullName) -eq (Get-TreeHash $target)) {
      Add-Row 'same' 'skill' $folder.Name ''
      continue
    }
    if (-not $DryRun) {
      Remove-Item -LiteralPath $target -Recurse -Force
      Copy-Item -LiteralPath $folder.FullName -Destination $target -Recurse -Force
    }
    Add-Row 'updated' 'skill' $folder.Name ''
  }

  if (-not (Test-Path $targetRoot)) { return }
  $mine = @(Get-ChildItem -Path $sourceRoot -Directory | Select-Object -ExpandProperty Name)
  foreach ($folder in Get-ChildItem -Path $targetRoot -Directory) {
    if ($mine -notcontains $folder.Name) {
      Add-Row 'extra' 'skill' $folder.Name 'not in the repo, left alone'
    }
  }
}

function Copy-ClaudeMd {
  $source = Join-Path $repo 'CLAUDE.md'
  $target = Join-Path $ClaudeDir 'CLAUDE.md'
  if (-not (Test-Path $target)) {
    if (-not $DryRun) { Copy-Item -LiteralPath $source -Destination $target -Force }
    Add-Row 'new' 'CLAUDE.md' 'CLAUDE.md' ''
    return
  }
  if ((Get-FileHash -LiteralPath $source).Hash -eq (Get-FileHash -LiteralPath $target).Hash) {
    Add-Row 'same' 'CLAUDE.md' 'CLAUDE.md' ''
    return
  }
  $backup = Backup-File $target
  if (-not $DryRun) { Copy-Item -LiteralPath $source -Destination $target -Force }
  Add-Row 'updated' 'CLAUDE.md' 'CLAUDE.md' "this machine's copy differed, kept as $backup"
}

function ConvertTo-Table($value) {
  if ($null -eq $value) { return $null }
  if ($value -is [string] -or $value.GetType().IsPrimitive) { return $value }
  if ($value -is [System.Collections.IDictionary]) {
    $table = [ordered]@{}
    foreach ($key in $value.Keys) { $table[$key] = ConvertTo-Table $value[$key] }
    return $table
  }
  if ($value -is [System.Management.Automation.PSCustomObject]) {
    $table = [ordered]@{}
    foreach ($property in $value.PSObject.Properties) {
      $table[$property.Name] = ConvertTo-Table $property.Value
    }
    return $table
  }
  if ($value -is [System.Collections.IEnumerable]) {
    $list = @()
    foreach ($item in $value) { $list += , (ConvertTo-Table $item) }
    return , $list
  }
  return $value
}

function Write-Json($table, $path) {
  $json = $table | ConvertTo-Json -Depth 20
  $utf8NoBom = New-Object System.Text.UTF8Encoding $false
  [System.IO.File]::WriteAllText($path, $json, $utf8NoBom)
}

function Merge-Settings($keysWanted) {
  $source = Join-Path $repo 'settings.json'
  $target = Join-Path $ClaudeDir 'settings.json'
  $ours = ConvertTo-Table (Get-Content -LiteralPath $source -Raw | ConvertFrom-Json)

  $keys = @()
  foreach ($key in $ours.Keys) {
    if ($keysWanted -eq 'hooks' -and $key -ne 'hooks') { continue }
    $keys += $key
  }
  if (-not $keys.Count) {
    Add-Row 'same' 'settings.json' 'settings.json' 'nothing to set'
    return
  }

  if (-not (Test-Path $target)) {
    $fresh = [ordered]@{}
    foreach ($key in $keys) { $fresh[$key] = $ours[$key] }
    if (-not $DryRun) { Write-Json $fresh $target }
    Add-Row 'new' 'settings.json' 'settings.json' "set $($keys -join ', ')"
    return
  }

  $theirs = ConvertTo-Table (Get-Content -LiteralPath $target -Raw | ConvertFrom-Json)
  if ($null -eq $theirs) { $theirs = [ordered]@{} }
  $before = ($theirs | ConvertTo-Json -Depth 20 -Compress)

  $touched = @()
  foreach ($key in $keys) {
    if ($key -eq 'hooks') {
      if (-not $theirs.Contains('hooks') -or $theirs['hooks'] -isnot [System.Collections.IDictionary]) {
        $theirs['hooks'] = [ordered]@{}
      }
      foreach ($event in $ours['hooks'].Keys) {
        $theirs['hooks'][$event] = $ours['hooks'][$event]
        $touched += "hooks.$event"
      }
      continue
    }
    $theirs[$key] = $ours[$key]
    $touched += $key
  }

  if ($before -eq ($theirs | ConvertTo-Json -Depth 20 -Compress)) {
    Add-Row 'same' 'settings.json' 'settings.json' 'this machine already had our keys'
    return
  }

  $backup = Backup-File $target
  if (-not $DryRun) { Write-Json $theirs $target }
  Add-Row 'updated' 'settings.json' 'settings.json' "set $($touched -join ', '), kept as $backup"
}

Test-Source
New-Dir $ClaudeDir

if (Want 'hooks') {
  Copy-Flat (Join-Path $repo 'hooks') (Join-Path $ClaudeDir 'hooks') '*.js' 'hook'
}
if (Want 'agents') {
  Copy-Flat (Join-Path $repo 'agents') (Join-Path $ClaudeDir 'agents') '*.md' 'agent'
}
if (Want 'skills') {
  Copy-Skills
}
if (Want 'claudemd') {
  Copy-ClaudeMd
}
if (Want 'settings') {
  Merge-Settings 'all'
}
elseif ((Want 'hooks') -and -not (Want 'all')) {
  Merge-Settings 'hooks'
}

$counts = $report | Group-Object Status | ForEach-Object { "$($_.Count) $($_.Name)" }
if ($DryRun) { Write-Output 'DRY RUN: nothing was written' }
Write-Output "repo: $repo"
Write-Output "into: $ClaudeDir"
Write-Output "parts: $($Only -join ', ')"
Write-Output "summary: $($counts -join ', ')"
$report | Where-Object { $_.Status -ne 'same' } | ForEach-Object {
  Write-Output "$($_.Status)`t$($_.Kind)`t$($_.Name)`t$($_.Note)"
}
Write-Output "same: $(($report | Where-Object { $_.Status -eq 'same' }).Count) already matched"
