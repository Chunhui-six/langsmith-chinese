# One-click install for any Windows user. No Python, no admin, no account.
$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$source = Join-Path $root "extension"
$destRoot = Join-Path $env:LOCALAPPDATA "LangSmithZh"
$dest = Join-Path $destRoot "extension"
$manifest = Join-Path $source "manifest.json"
$dictionary = Join-Path $source "locales\zh-CN.json"

if (-not (Test-Path $manifest) -or -not (Test-Path $dictionary)) {
    throw "The extension folder is incomplete. Unzip the whole project, then run this again."
}

New-Item -ItemType Directory -Force -Path $dest | Out-Null
Copy-Item -Path (Join-Path $source "*") -Destination $dest -Recurse -Force

function Find-Exe($candidates) {
    foreach ($candidate in $candidates) {
        if ($candidate -and (Test-Path -LiteralPath $candidate)) {
            return $candidate
        }
    }
    return $null
}

$edge = Find-Exe @(
    (Join-Path $env:ProgramFiles "Microsoft\Edge\Application\msedge.exe"),
    (Join-Path ${env:ProgramFiles(x86)} "Microsoft\Edge\Application\msedge.exe")
)
$chrome = Find-Exe @(
    (Join-Path $env:ProgramFiles "Google\Chrome\Application\chrome.exe"),
    (Join-Path ${env:ProgramFiles(x86)} "Google\Chrome\Application\chrome.exe"),
    (Join-Path $env:LOCALAPPDATA "Google\Chrome\Application\chrome.exe")
)

if (-not $edge -and -not $chrome) {
    throw "Install Microsoft Edge or Google Chrome, then run this again."
}

$desktop = [Environment]::GetFolderPath("Desktop")
$zh = -join @([char]0x4E2D, [char]0x6587)
$extensionArg = "--disable-features=DisableLoadExtensionCommandLineSwitch --load-extension=`"$dest`""
$appArg = "--profile-directory=Default $extensionArg --app=https://smith.langchain.com/"
$shell = New-Object -ComObject WScript.Shell

function New-BrowserShortcut($browserName, $browserExe) {
    $shortcutPath = Join-Path $desktop ("LangSmith-" + $zh + "-" + $browserName + ".lnk")
    $shortcut = $shell.CreateShortcut($shortcutPath)
    $shortcut.TargetPath = $browserExe
    $shortcut.Arguments = $appArg
    $shortcut.WorkingDirectory = Split-Path $browserExe
    $shortcut.Description = "LangSmith Simplified Chinese"
    $shortcut.Save()
    return $shortcutPath
}

$created = @()
if ($edge) { $created += New-BrowserShortcut "Edge" $edge }
if ($chrome) { $created += New-BrowserShortcut "Chrome" $chrome }

$original = Join-Path $desktop "LangSmith.lnk"
$backup = Join-Path $desktop "LangSmith.english.lnk"
if (Test-Path -LiteralPath $original) {
    $current = $shell.CreateShortcut($original)
    $targetName = [IO.Path]::GetFileName($current.TargetPath)
    $matchedExe = $null
    if ($targetName -in @("msedge.exe", "msedge_proxy.exe")) { $matchedExe = $edge }
    if ($targetName -in @("chrome.exe", "chrome_proxy.exe")) { $matchedExe = $chrome }
    if ($matchedExe) {
        if (-not (Test-Path -LiteralPath $backup)) {
            Copy-Item -LiteralPath $original -Destination $backup -Force
        }
        $launchArgs = $current.Arguments
        if ($launchArgs -notmatch "load-extension=") {
            if ([string]::IsNullOrWhiteSpace($launchArgs)) {
                $launchArgs = $appArg
            } else {
                $launchArgs = "$extensionArg $launchArgs"
            }
        } else {
            $launchArgs = [regex]::Replace($launchArgs, '--load-extension="[^"]*"', "--load-extension=`"$dest`"")
        }
        $current.TargetPath = $matchedExe
        $current.Arguments = $launchArgs
        $current.WorkingDirectory = Split-Path $matchedExe
        $current.Save()
    }
}

Write-Host ""
Write-Host "Installed for this Windows user:"
Write-Host "  $dest"
foreach ($path in $created) {
    Write-Host "  $path"
}
if (Test-Path -LiteralPath $backup) {
    Write-Host "English shortcut backup: $backup"
}
Write-Host ""
Write-Host "Quit Edge and Chrome completely, including the system tray icon."
Write-Host "Then open the new LangSmith shortcut. A round button at the lower left switches language."
Write-Host "Your traces, code, and model output are not translated."
