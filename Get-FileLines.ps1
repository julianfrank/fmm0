<#
.SYNOPSIS
    dir-style listing with line counts instead of bytes.

.DESCRIPTION
    Lists files in a directory (current by default). With -Recurse, walks the
    entire tree but skips folders listed in .gitignore (temp/, node_modules/, etc.).
    With -MinimumLines N, only files with at least N lines are shown.
    With -CodeOnly, shows only code text files (JavaScript, TypeScript, C, C++, Python, etc.).
    File sizes are shown in the highest unit that is not 0 (B, KB, MB, or GB).

.PARAMETER Path
    Directory to list. Defaults to the current location.

.PARAMETER Filter
    File filter to apply (default: *).

.PARAMETER Recurse
    Walk the entire tree, skipping folders named in .gitignore.

.PARAMETER MinimumLines
    Only show files with at least this many lines (default: 0 = show all).

.PARAMETER CodeOnly
    Show only files whose extension matches one of the built-in code text extensions
    (including files without an extension such as .gitignore). Default: off.

.EXAMPLE
    .\Get-FileLines.ps1

.EXAMPLE
    .\Get-FileLines.ps1 -Recurse -MinimumLines 500

.EXAMPLE
    .\Get-FileLines.ps1 -CodeOnly -Recurse
#>
[CmdletBinding()]
param(
    [Parameter(Position = 0)]
    [string]$Path = (Get-Location).Path,

    [string]$Filter = '*',

    [switch]$Recurse,

    [int]$MinimumLines = 0,

    [switch]$CodeOnly
)

# Resolve the actual directory path (strip trailing backslash).
$root = (Resolve-Path -Path $Path).Path

# Folder names to skip, taken from .gitignore (folder entries with trailing /).
$excludedFolders = @()
$gitignorePath = Join-Path -Path $root -ChildPath '.gitignore'
if (Test-Path -Path $gitignorePath) {
    foreach ($line in (Get-Content -Path $gitignorePath)) {
        $entry = $line.Trim()
        if (-not $entry -or $entry.StartsWith('#') -or $entry.StartsWith('!')) { continue }
        # Strip a leading '**/' or '/', then a trailing '/'; keep bare folder names.
        $entry = $entry -replace '^(\*\*/|/)', ''
        $entry = $entry.TrimEnd('/')
        if ($entry) { $excludedFolders += $entry }
    }
}

# Extensive list of code text file extensions (without the leading dot).
$codeExtensions = @(
    '.js', '.jsx', '.ts', '.tsx', '.c', '.h', '.cpp', '.cc', '.cxx', '.hpp', '.m', '.mm',
    '.cs', '.java', '.py', '.rb', '.go', '.rs', '.swift', '.kt', '.pl', '.lua', '.php',
    '.scala', '.hs', '.ml', '.dart', '.vue', '.svelte', '.css', '.scss', '.sass', '.less',
    '.html', '.htm', '.xml', '.json', '.yaml', '.yml', '.toml', '.ini', '.cfg', '.conf',
    '.md', '.markdown', '.rst', '.sql', '.r', '.asm', '.f90', '.f95', '.f03', '.f',
    '.pas', '.jl', '.ex', '.exs', '.bat', '.ps1', '.sh', '.bash', '.zsh', '.svg', '.svgz',
    '.csv', '.txt'
)

# Gather files.
$files = @(Get-ChildItem -Path $root -Filter $Filter -File -Recurse:$Recurse |
    Sort-Object -Property Name)

if ($CodeOnly) {
    $allAllowedExts = $codeExtensions + @('')
    $files = @($files | Where-Object {
        $name = $_.Name
        $ext = [System.IO.Path]::GetExtension($_.FullName)
        ($allAllowedExts -contains $ext -or $ext -eq $name)
    })
}

Write-Host ""
Write-Host "    Directory: $root"
if ($Recurse) {
    Write-Host "    Excluded folders: $($excludedFolders -join ', ')"
}
if ($CodeOnly) {
    Write-Host "    Showing only code text files."
}
Write-Host ""

# Header: Mode, LastWriteTime, Lines, Size, Name
Write-Host ("{0,-6} {1,-20} {2,10} {3,-10} {4}" -f 'Mode', 'LastWriteTime', 'Lines', 'Size', 'Name')
Write-Host ("{0,-6} {1,-20} {2,10} {3,-10} {4}" -f '----', '-------------', '-----', '----', '----')

$fileCount = 0
$totalLines = 0

# Collect matching files first (filter out unreadable and below MinimumLines).
$entries = @()
foreach ($file in $files) {
    # Skip files inside any .gitignore folder (at any depth).
    $segments = $file.FullName.Substring($root.Length) -split '\\'
    $inExcludedFolder = $false
    foreach ($seg in ($segments | Select-Object -SkipLast 1)) {
        if ($excludedFolders -contains $seg) { $inExcludedFolder = $true; break }
    }
    if ($inExcludedFolder) { continue }

    $lines = 0
    try {
        # Stream the file so large ones don't load fully into memory.
        $lines = 0
        foreach ($line in [System.IO.File]::ReadLines($file.FullName)) { $lines++ }
    }
    catch {
        # Unreadable file (locked, in use, permission denied) - skipped.
    }

    if ($null -eq $lines) { continue }         # unreadable
    if ($lines -lt $MinimumLines) { continue } # below threshold

    $entries += [PSCustomObject]@{
        Mode      = $file.Mode
        LastWrite = $file.LastWriteTime.ToString('M/d/yyyy  h:mm tt')
        Lines     = $lines
        Name      = $file.FullName.Substring($root.Length).TrimStart('\')
        SizeBytes = 0
    }
}

# Sort ascending by line count.
$entries = $entries | Sort-Object -Property Lines

foreach ($e in $entries) {
    # File size in the highest unit that is not 0 (B, KB, MB, or GB).
    $sizeBytes = 0
    try { $sizeBytes = (Get-Item -Path ($root + [IO.Path]::DirectorySeparatorChar + $e.Name) -Force).Length }
    catch { $sizeBytes = 0 }
    if ($sizeBytes -lt 1024) { $sizeDisplay = "$sizeBytes B" }
    elseif ($sizeBytes -lt 1048576) { $sizeDisplay = "{0:N1} KB" -f ($sizeBytes / 1024) }
    elseif ($sizeBytes -lt 1073741824) { $sizeDisplay = "{0:N1} MB" -f ($sizeBytes / 1048576) }
    else { $sizeDisplay = "{0:N1} GB" -f ($sizeBytes / 1073741824) }

    $fileCount++
    $totalLines += $e.Lines
    Write-Host ("{0,-6} {1,-20} {2,10} {3,-10} {4}" -f $e.Mode,
        $e.LastWrite, $e.Lines, $sizeDisplay, $e.Name)
}

Write-Host ""
if ($fileCount -eq 0) {
    Write-Host "               File Not Found"
}
else {
    Write-Host ("{0,15} File(s) {1,14} lines" -f $fileCount, $totalLines.ToString('N0'))
}
Write-Host ""
