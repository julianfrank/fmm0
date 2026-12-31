<#
.SYNOPSIS
    dir-style listing with line counts instead of bytes.

.DESCRIPTION
    Lists files in a directory (current by default) with line counts instead of byte sizes.
    With -Recurse, walks the entire tree but skips folders listed in .gitignore (temp/, node_modules/, etc.).
    With -MinimumLines N, only files with at least N lines are shown.
    With -CodeOnly, shows only code text files (JavaScript, TypeScript, C, C++, Python, etc.).
    File sizes are shown in the highest unit that is not 0 (B, KB, MB, or GB).
    File names are shown in the last column.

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
    (including files without an extension such as .gitignore). Default: ON.

.PARAMETER ShowAll
    Disable -CodeOnly: show all file types (CodeOnly is true by default).

.PARAMETER Help
    Show this help message.

.EXAMPLE
    Get-FileLines.ps1                              # current directory, all files
.EXAMPLE
    Get-FileLines.ps1 -Recurse                         # walk subfolders
.EXAMPLE
    Get-FileLines.ps1 -CodeOnly                        # only code files
.EXAMPLE
    Get-FileLines.ps1 -MinimumLines 500                # only files with >=500 lines
.EXAMPLE
    Get-FileLines.ps1 -CodeOnly -MinimumLines 500      # code files >=500 lines
.EXAMPLE
    Get-FileLines.ps1 -ShowAll                          # show all file types
.EXAMPLE
    Get-FileLines.ps1 -Help                            # show this help
#>
[CmdletBinding()]
param(
    [Parameter(Position = 0)]
    [string]$Path = (Get-Location).Path,

    [string]$Filter = '*',

    [switch]$Recurse,

    [int]$MinimumLines = 0,

    [switch]$CodeOnly,

    [switch]$ShowAll,

    [switch]$Help
)

# -CodeOnly is true by default; pass -ShowAll to disable it.
if ($ShowAll) { $CodeOnly = $false } else { $CodeOnly = $true }

# Show help and exit if requested
if ($Help) {
    Write-Host "Get-FileLines.ps1 - help"
    Write-Host ""
    Write-Host "Lists files in a directory (current by default) with line counts instead of byte sizes."
    Write-Host ""
    Write-Host "Parameters:"
    Write-Host "  -Path <path>       Directory to list (default: current location)."
    Write-Host "  -Filter <pattern>  File filter to apply (default: *)."
    Write-Host "  -Recurse           Walk the entire tree, skipping folders listed in .gitignore."
    Write-Host "  -MinimumLines N    Only show files with at least N lines (default: 0)."
    Write-Host "  -CodeOnly          Show only code text files (extensions listed). True by default."
    Write-Host "  -ShowAll           Show all file types (turn -CodeOnly off)."
    Write-Host "  -Help              Show this help message."
    Write-Host ""
    Write-Host "Examples:"
    Write-Host "  Get-FileLines.ps1                              # current directory, all files"
    Write-Host "  Get-FileLines.ps1 -Recurse                     # walk subfolders"
    Write-Host "  Get-FileLines.ps1 -CodeOnly                    # only code files"
    Write-Host "  Get-FileLines.ps1 -MinimumLines 500            # only files with >=500 lines"
    Write-Host "  Get-FileLines.ps1 -CodeOnly -MinimumLines 500  # code files >=500 lines"
    Write-Host "  Get-FileLines.ps1 -ShowAll                    # show all file types"
    Write-Host "  Get-FileLines.ps1 -Help                          # show this help"
    exit 0
}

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

# Extensive list of code text file extensions (with leading dot).
$codeExtensions = @(
    '.js', '.jsx', '.ts', '.tsx', '.c', '.h', '.cpp', '.cc', '.cxx', '.hpp', '.m', '.mm',
    '.cs', '.java', '.py', '.rb', '.go', '.rs', '.swift', '.kt', '.pl', '.lua', '.php',
    '.scala', '.hs', '.ml', '.dart', '.vue', '.svelte', '.css', '.scss', '.sass', '.less',
    '.html', '.htm', '.xml', '.yaml', '.yml', '.toml', '.ini', '.cfg', '.conf',
    '.md', '.markdown', '.rst', '.sql', '.r', '.asm', '.f90', '.f95', '.f03', '.f',
    '.pas', '.jl', '.ex', '.exs', '.bat', '.ps1', '.sh', '.bash', '.zsh', '.svg', '.svgz',
    '.csv', '.txt'
)

# Gather files, sorted by name first.
$files = @(Get-ChildItem -Path $root -Filter $Filter -File -Recurse:$Recurse |
    Sort-Object -Property Name)

$entries = @()
foreach ($file in $files) {
    # Skip files inside any .gitignore folder (at any depth).
    $segments = $file.FullName.Substring($root.Length) -split '\\'
    $inExcludedFolder = $false
    foreach ($seg in ($segments | Select-Object -SkipLast 1)) {
        if ($excludedFolders -contains $seg) { $inExcludedFolder = $true; break }
    }
    if ($inExcludedFolder) { continue }

    # In CodeOnly mode, skip files whose extension is not in the code list.
    if ($CodeOnly) {
        $ext = [System.IO.Path]::GetExtension($file.Name).ToLowerInvariant()
        if ($codeExtensions -notcontains $ext) { continue }
    }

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
        FullPath  = $file.FullName
        SizeBytes = 0
    }
}

# Sort entries by line count (ascending)
$entries = $entries | Sort-Object -Property Lines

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

foreach ($e in $entries) {
    # File size in the highest unit that is not 0 (B, KB, MB, or GB).
    $sizeBytes = 0
    try { $sizeBytes = (Get-Item -Path $e.FullPath -Force).Length }
    catch { $sizeBytes = 0 }

    if ($sizeBytes -lt 1024) { $sizeDisplay = "$sizeBytes B" }
    elseif ($sizeBytes -lt 1048576) { $sizeDisplay = "{0:N1} KB" -f ($sizeBytes / 1024) }
    elseif ($sizeBytes -lt 1073741824) { $sizeDisplay = "{0:N1} MB" -f ($sizeBytes / 1048576) }
    else { $sizeDisplay = "{0:N1} GB" -f ($sizeBytes / 1073741824) }

    $name = $e.Name
    Write-Host ("{0,-6} {1,-20} {2,10} {3,-10} {4}" -f $e.Mode,
        $e.LastWrite, $e.Lines, $sizeDisplay, $e.Name)

    $fileCount++
    $totalLines += $e.Lines
}

Write-Host ""
if ($fileCount -eq 0) {
    Write-Host "               File Not Found"
}
else {
    Write-Host ("{0,15} File(s) {1,14} lines" -f $fileCount, $totalLines.ToString('N0'))
}
Write-Host ""