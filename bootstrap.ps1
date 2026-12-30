# Downloads this project and installs the Simplified Chinese overlay.
# LangSmith does not need to be installed first. Requires Windows, Edge or Chrome.
$ErrorActionPreference = "Stop"
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$repo = "Chunhui-six/langsmith-chinese"
$zipUrl = "https://github.com/$repo/archive/refs/heads/main.zip"
$work = Join-Path $env:TEMP ("langsmith-chinese-" + [guid]::NewGuid().ToString("N"))
$zip = Join-Path $work "source.zip"
New-Item -ItemType Directory -Force -Path $work | Out-Null

try {
    Invoke-WebRequest -Uri $zipUrl -OutFile $zip -UseBasicParsing
    Expand-Archive -LiteralPath $zip -DestinationPath $work -Force
    $root = Get-ChildItem -LiteralPath $work -Directory | Where-Object { $_.Name -like "langsmith-chinese-*" } | Select-Object -First 1
    if (-not $root) { throw "The downloaded archive did not contain the project." }
    & (Join-Path $root.FullName "install.ps1")
} finally {
    Remove-Item -LiteralPath $work -Recurse -Force -ErrorAction SilentlyContinue
}
