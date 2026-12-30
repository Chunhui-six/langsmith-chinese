$ErrorActionPreference = "Stop"
$desktop = [Environment]::GetFolderPath("Desktop")
$zh = -join @([char]0x4E2D, [char]0x6587)
$original = Join-Path $desktop "LangSmith.lnk"
$backup = Join-Path $desktop "LangSmith.english.lnk"
$destRoot = Join-Path $env:LOCALAPPDATA "LangSmithZh"

if (Test-Path -LiteralPath $backup) {
    Copy-Item -LiteralPath $backup -Destination $original -Force
    Write-Host "Restored the original LangSmith shortcut."
}

$names = @(
    ("LangSmith-" + $zh + "-Edge.lnk"),
    ("LangSmith-" + $zh + "-Chrome.lnk"),
    ("LangSmith-" + $zh + ".lnk")
)
foreach ($name in $names) {
    $path = Join-Path $desktop $name
    if (Test-Path -LiteralPath $path) {
        Remove-Item -LiteralPath $path -Force
    }
}

if (Test-Path -LiteralPath $destRoot) {
    Remove-Item -LiteralPath $destRoot -Recurse -Force
}
Write-Host "Removed the Chinese extension from this Windows user."
Write-Host "Quit the browser, then open LangSmith again."
