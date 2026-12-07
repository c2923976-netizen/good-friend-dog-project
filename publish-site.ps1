# Publish the Good Friend Dog website to GitHub Pages (https://<you>.github.io/good-friend-dog/)
$ErrorActionPreference = "Stop"
$site = "C:\Users\anhua\Desktop\CPD\Group Project\good-friend-dog"   # built website (do not edit)
$work = "C:\Users\anhua\Desktop\CPD\Group Project\gfd-pages-repo-942e9ac9"    # temp git working copy
$repo = "good-friend-dog"

# 1. Tools + sign-in
if (-not (Get-Command git -ErrorAction SilentlyContinue)) { throw "git missing: winget install --id Git.Git -e  (then reopen the terminal)" }
if (-not (Get-Command gh  -ErrorAction SilentlyContinue)) { throw "gh missing: winget install --id GitHub.cli -e  (then reopen the terminal)" }
gh auth status *> $null
if ($LASTEXITCODE -ne 0) { throw "Not signed in. Run:  gh auth login --hostname github.com --git-protocol https --web   then run this script again." }
gh auth setup-git
$login = (gh api user --jq .login).Trim()
Write-Host "GitHub user: $login"

# 2. Clone the existing public repository into a new working copy.
if (Test-Path -LiteralPath $work) { throw "Checkout already exists: $work" }
git clone --depth 1 --filter=blob:none --no-checkout --branch main "https://github.com/$login/$repo.git" $work
if ($LASTEXITCODE -ne 0) { throw "Git clone failed." }
Set-Location -LiteralPath $work
if ((Get-Location).Path -ne $work) { throw "Unexpected checkout location." }
# 3. Replace old site with the new build (keep .git)
if (Get-ChildItem -Force | Where-Object { $_.Name -ne ".git" }) { throw "Expected an empty publishing checkout." }
Copy-Item -Path "$site\*" -Destination $work -Recurse -Force
Copy-Item -Path "$site\.nojekyll" -Destination $work -Force

# 4. Stage everything (assets/node_modules = icon fonts, must be included)
git config user.name $login
git config user.email "$login@users.noreply.github.com"
git add -A
git add -f assets/node_modules .nojekyll
$expected = (Get-ChildItem $site -Recurse -File -Force).Count
$staged = (git ls-files | Measure-Object).Count
Write-Host "Files: expected $expected, staged $staged"
if ($staged -ne $expected) { git status --ignored; throw "File count mismatch - some files were ignored." }

# 5. Commit + push
git commit -m "Update Good Friend Dog website"
if ($LASTEXITCODE -ne 0) { Write-Host "Nothing new to commit." }
git push -u origin main
if ($LASTEXITCODE -ne 0) { throw "Git push failed." }

# 6. Turn on GitHub Pages (only if not on yet)
gh api "repos/$login/$repo/pages" *> $null
if ($LASTEXITCODE -ne 0) { gh api -X POST "repos/$login/$repo/pages" -f "source[branch]=main" -f "source[path]=/" | Out-Null }

# 7. Wait for the live site and check key files
$base = "https://$login.github.io/$repo"
$js = (Get-ChildItem "$site\_expo\static\js\web\*.js").Name
$photo = (Get-ChildItem "$site\assets\assets\dogs\lucky.*.jpg").Name
$font = (Get-ChildItem "$site\assets\node_modules" -Recurse -Filter "Ionicons*.ttf").FullName.Substring($site.Length).Replace('\','/')
$paths = @("/", "/_expo/static/js/web/$js", "/assets/assets/dogs/$photo", $font)
$ErrorActionPreference = "Continue"
for ($i = 0; $i -lt 12; $i++) {
  Start-Sleep -Seconds 30
  $fails = @($paths | Where-Object { try { (Invoke-WebRequest "$base$_" -UseBasicParsing -Method Head).StatusCode -ne 200 } catch { $true } })
  if ($fails.Count -eq 0) { break }
  Write-Host "Waiting for GitHub Pages... ($($fails.Count) not ready)"
}
if ($fails.Count -eq 0) { Write-Host "`nLIVE: $base/" -ForegroundColor Green } else { Write-Host "`nStill failing after 6 min: $($fails -join ', ')" -ForegroundColor Yellow }
Write-Host "Repo: https://github.com/$login/$repo"















