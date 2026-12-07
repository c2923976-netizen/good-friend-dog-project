# Publish the Good Friend Dog website to GitHub Pages (https://<you>.github.io/good-friend-dog/)
#
# ---------- Beginner's guide ----------
# Which program runs it: Windows PowerShell (the blue command window).
# How to run: right-click the file > "Run with PowerShell", or in a
#   PowerShell window type:   .\publish-site.ps1
# What it does: takes the finished (already built) web app from the
#   "good-friend-dog" folder and uploads it to GitHub, then switches on
#   GitHub Pages, GitHub's free web hosting, so anyone can open the app
#   at a normal web address.
#
# Key words:
# - git = a program that keeps a history of a folder's files. Each saved
#   snapshot is a "commit".
# - repository ("repo") = a folder tracked by git. One copy lives on
#   GitHub's servers ("origin"), and you can have a copy on your PC.
# - gh = GitHub's own command-line tool (sign-in, settings, API calls).
# - $name = a variable (a named box holding a value).
# - $LASTEXITCODE = the result of the last outside program: 0 means it
#   worked, anything else means it failed.
# - throw "..." = stop the script right here and show this error message.
#
# Stop on the first error instead of carrying on with a broken state.
$ErrorActionPreference = "Stop"
# $site = the built website to publish (input; never changed here).
# $work = a new, temporary folder for the git copy (must not exist yet).
# $repo = the name of the repository on GitHub.
$site = "C:\Users\anhua\Desktop\CPD\Group Project\good-friend-dog"   # built website (do not edit)
$work = "C:\Users\anhua\Desktop\CPD\Group Project\gfd-pages-repo-942e9ac9"    # temp git working copy
$repo = "good-friend-dog"

# 1. Tools + sign-in
# Check git and gh are installed (Get-Command looks for a program); if
# not, stop and say how to install them.
# "gh auth status" checks you are signed in to GitHub (*> $null hides its
# text output). "gh auth setup-git" lets git use that same sign-in when
# uploading. Finally ask GitHub for your user name ($login), which is
# part of the web address and the repository address.
if (-not (Get-Command git -ErrorAction SilentlyContinue)) { throw "git missing: winget install --id Git.Git -e  (then reopen the terminal)" }
if (-not (Get-Command gh  -ErrorAction SilentlyContinue)) { throw "gh missing: winget install --id GitHub.cli -e  (then reopen the terminal)" }
gh auth status *> $null
if ($LASTEXITCODE -ne 0) { throw "Not signed in. Run:  gh auth login --hostname github.com --git-protocol https --web   then run this script again." }
gh auth setup-git
$login = (gh api user --jq .login).Trim()
Write-Host "GitHub user: $login"

# 2. Clone the existing public repository into a new working copy.
# "git clone" = download a copy of the repository from GitHub into $work.
# The options make it small and fast:
#   --depth 1           only the latest snapshot, not the whole history
#   --filter=blob:none  do not download old file contents
#   --no-checkout       do not unpack the files into the folder
#   --branch main       use the "main" branch (the live version)
# Result: a folder holding just git's bookkeeping (.git), ready to receive
# the new files. Then move into that folder (Set-Location = cd) and check
# we really are there, so nothing is copied to the wrong place.
if (Test-Path -LiteralPath $work) { throw "Checkout already exists: $work" }
git clone --depth 1 --filter=blob:none --no-checkout --branch main "https://github.com/$login/$repo.git" $work
if ($LASTEXITCODE -ne 0) { throw "Git clone failed." }
Set-Location -LiteralPath $work
if ((Get-Location).Path -ne $work) { throw "Unexpected checkout location." }
# 3. Replace old site with the new build (keep .git)
# Safety check: apart from .git, the folder must be empty. Then copy every
# file of the built site into it. .nojekyll (an empty file) is copied
# separately to be sure: it tells GitHub Pages NOT to run its "Jekyll"
# processing, which would hide folders starting with "_" (like _expo).
if (Get-ChildItem -Force | Where-Object { $_.Name -ne ".git" }) { throw "Expected an empty publishing checkout." }
Copy-Item -Path "$site\*" -Destination $work -Recurse -Force
Copy-Item -Path "$site\.nojekyll" -Destination $work -Force

# 4. Stage everything (assets/node_modules = icon fonts, must be included)
# "git config": set the name and e-mail recorded on the commit (here a
#   private GitHub "noreply" address, so no real e-mail is published).
# "git add -A": "stage" every new, changed and deleted file = mark them
#   to go into the next snapshot.
# "git add -f": force-add files that a .gitignore rule would otherwise
#   skip (node_modules is usually ignored, but the icon fonts are needed).
# Then compare: number of files in the site vs. number git will track.
# If they differ, some files were left out, so stop and show git status.
git config user.name $login
git config user.email "$login@users.noreply.github.com"
git add -A
git add -f assets/node_modules .nojekyll
$expected = (Get-ChildItem $site -Recurse -File -Force).Count
$staged = (git ls-files | Measure-Object).Count
Write-Host "Files: expected $expected, staged $staged"
if ($staged -ne $expected) { git status --ignored; throw "File count mismatch - some files were ignored." }

# 5. Commit + push
# "git commit": save the staged files as a new snapshot with a message.
#   If nothing changed since last time there is nothing to commit - that
#   is fine, so it only prints a note.
# "git push": upload the snapshot to GitHub (origin), branch main.
#   -u remembers that link for next time. If upload fails, stop.
git commit -m "Update Good Friend Dog website"
if ($LASTEXITCODE -ne 0) { Write-Host "Nothing new to commit." }
git push -u origin main
if ($LASTEXITCODE -ne 0) { throw "Git push failed." }

# 6. Turn on GitHub Pages (only if not on yet)
# First ask GitHub whether Pages is already set up for this repo. If not
# (the question fails), send a request (POST) to switch it on, serving
# the site from the main branch, top folder ("/").
gh api "repos/$login/$repo/pages" *> $null
if ($LASTEXITCODE -ne 0) { gh api -X POST "repos/$login/$repo/pages" -f "source[branch]=main" -f "source[path]=/" | Out-Null }

# 7. Wait for the live site and check key files
# GitHub takes a minute or more to publish. So pick 4 files that prove the
# site works: the home page, the app's main JavaScript file, a dog photo,
# and the icon font. Their exact names contain random-looking codes that
# change with each build, so they are looked up in the $site folder.
$base = "https://$login.github.io/$repo"
$js = (Get-ChildItem "$site\_expo\static\js\web\*.js").Name
$photo = (Get-ChildItem "$site\assets\assets\dogs\lucky.*.jpg").Name
$font = (Get-ChildItem "$site\assets\node_modules" -Recurse -Filter "Ionicons*.ttf").FullName.Substring($site.Length).Replace('\','/')
$paths = @("/", "/_expo/static/js/web/$js", "/assets/assets/dogs/$photo", $font)
# From here, errors (e.g. "page not found yet") must not stop the script.
# Check up to 12 times, 30 seconds apart (6 minutes): ask the web server
# for each file (HEAD = ask without downloading); status 200 = "OK".
# $fails = the files not ready yet. Stop waiting as soon as all are OK.
# Then print the live address (green) or what is still failing (yellow).
$ErrorActionPreference = "Continue"
for ($i = 0; $i -lt 12; $i++) {
  Start-Sleep -Seconds 30
  $fails = @($paths | Where-Object { try { (Invoke-WebRequest "$base$_" -UseBasicParsing -Method Head).StatusCode -ne 200 } catch { $true } })
  if ($fails.Count -eq 0) { break }
  Write-Host "Waiting for GitHub Pages... ($($fails.Count) not ready)"
}
if ($fails.Count -eq 0) { Write-Host "`nLIVE: $base/" -ForegroundColor Green } else { Write-Host "`nStill failing after 6 min: $($fails -join ', ')" -ForegroundColor Yellow }
Write-Host "Repo: https://github.com/$login/$repo"















