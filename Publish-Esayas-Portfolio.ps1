$ErrorActionPreference = "Stop"
$repoUrl = "https://github.com/ESAYASS/portfolio.git"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path

function Stop-WithMessage($message) {
    Write-Host ""
    Write-Host $message -ForegroundColor Red
    Write-Host "Press Enter to close this window..."
    [void](Read-Host)
    exit 1
}

Write-Host "============================================" -ForegroundColor Cyan
Write-Host "       ESAYAS PORTFOLIO GITHUB PUBLISHER" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan
Write-Host "Repository: $repoUrl"
Write-Host ""

if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
    Stop-WithMessage "Git is not installed. Install Git for Windows from https://git-scm.com/download/win, then run this again."
}

# Find index.html in this folder or one immediate child folder.
$found = @()
$found += Get-ChildItem -LiteralPath $root -Filter "index.html" -File -ErrorAction SilentlyContinue
Get-ChildItem -LiteralPath $root -Directory -ErrorAction SilentlyContinue |
    Where-Object { $_.Name -notin @(".git", "portfolio-github-publish") } |
    ForEach-Object { $found += Get-ChildItem -LiteralPath $_.FullName -Filter "index.html" -File -ErrorAction SilentlyContinue }

$found = @($found | Sort-Object FullName -Unique)
if ($found.Count -eq 0) {
    Stop-WithMessage "index.html was not found. Put this publisher beside index.html, or one folder above the website folder."
}
if ($found.Count -gt 1) {
    Write-Host "More than one index.html was found. Choose your website:"
    for ($i=0; $i -lt $found.Count; $i++) { Write-Host "[$($i+1)] $($found[$i].DirectoryName)" }
    $answer = Read-Host "Enter the number"
    $choice = 0
    if (-not [int]::TryParse($answer, [ref]$choice) -or $choice -lt 1 -or $choice -gt $found.Count) {
        Stop-WithMessage "Invalid selection."
    }
    $siteDir = $found[$choice-1].DirectoryName
} else { $siteDir = $found[0].DirectoryName }

Write-Host "Website found: $siteDir" -ForegroundColor Green
$publishDir = $siteDir

if (-not (Test-Path (Join-Path $siteDir ".git"))) {
    $publishDir = Join-Path $root "portfolio-github-publish"

    if (-not (Test-Path (Join-Path $publishDir ".git"))) {
        if (Test-Path $publishDir) { Remove-Item -LiteralPath $publishDir -Recurse -Force }
        Write-Host "Cloning your GitHub repository..." -ForegroundColor Yellow
        & git clone $repoUrl $publishDir
        if ($LASTEXITCODE -ne 0) { Stop-WithMessage "Git clone failed. Check your internet, repository URL, and GitHub sign-in." }
    } else { Write-Host "Using existing clone: $publishDir" }

    # Copy only source website items. Explicitly skip the publish destination
    # and anything inside it to prevent copying the folder into itself.
    $destinationFull = [IO.Path]::GetFullPath($publishDir).TrimEnd('\') + '\'
    Get-ChildItem -LiteralPath $siteDir -Force | ForEach-Object {
        $sourceFull = [IO.Path]::GetFullPath($_.FullName)
        if ($sourceFull -eq [IO.Path]::GetFullPath($publishDir)) {
            return
        }
        if ($sourceFull.StartsWith($destinationFull, [StringComparison]::OrdinalIgnoreCase)) {
            return
        }
        if ($_.Name -eq ".git") { return }
        Copy-Item -LiteralPath $_.FullName -Destination $publishDir -Recurse -Force
    }
}

Push-Location $publishDir
try {
    $remote = (& git remote get-url origin 2>$null)
    if ($LASTEXITCODE -ne 0) { & git remote add origin $repoUrl }
    elseif ($remote.Trim() -ne $repoUrl) { & git remote set-url origin $repoUrl }

    & git checkout -B main
    if ($LASTEXITCODE -ne 0) { throw "Could not switch to the main branch." }

    & git add -A
    if ($LASTEXITCODE -ne 0) { throw "Could not add website files." }

    & git diff --cached --quiet
    if ($LASTEXITCODE -ne 0) {
        $message = Read-Host "Enter a commit message (or press Enter)"
        if ([string]::IsNullOrWhiteSpace($message)) { $message = "Publish Esayas portfolio website" }
        & git commit -m $message
        if ($LASTEXITCODE -ne 0) { throw "Commit failed. Git may need your name and email configured." }
    } else { Write-Host "No file changes to commit." }

    Write-Host "Pushing files to GitHub..." -ForegroundColor Yellow
    & git push -u origin main
    if ($LASTEXITCODE -ne 0) { throw "Push failed. Check the error above and your GitHub authentication." }
} catch {
    Write-Host $_.Exception.Message -ForegroundColor Red
    Pop-Location
    Write-Host "Press Enter to close..."
    [void](Read-Host)
    exit 1
}
Pop-Location

Write-Host ""
Write-Host "SUCCESS: Files pushed to GitHub." -ForegroundColor Green
Write-Host "Website: https://esayass.github.io/portfolio/" -ForegroundColor Cyan
Write-Host "If it is not live yet, check repository Settings > Pages > Deploy from a branch > main > /(root)."
$open = Read-Host "Open your website now? (Y/N)"
if ($open -match '^(y|yes)$') { Start-Process "https://esayass.github.io/portfolio/" }
Write-Host "Press Enter to close..."
[void](Read-Host)
