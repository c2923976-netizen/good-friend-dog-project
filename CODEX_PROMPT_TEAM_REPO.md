Create a GitHub repo with all of the Good Friend Dog project files, so my teammates can share them.

Where things are
- Project folder (NOT a git repo yet): `C:\Users\anhua\Desktop\CPD\Group Project`.
  It already has a `.gitignore` and a `README.md` I prepared — use them, don't rewrite them.
- GitHub account: `c2923976-netizen` (the one that owns `good-friend-dog`, the GitHub Pages site).
- New repo name: `good-friend-dog-project`. **Private.** Do NOT touch the `good-friend-dog` Pages repo.

What goes in (paths as they are, don't move or rename anything)
- `GoodFriendDog_v2/` (the app), `GoodFriendDog/` (v1), `GoodFriendDog_W6S2_demo/`
- `GoodFriendDog_Ad/` (html, bgm.js, assets/, ae/, tools/ scripts + package.json)
- `Muse_handover/`, `docs/` (TAG design PDF)
- the root files: both `.mp4`s, the `BGM.wav`, `Good Friend Dog – App Screens.html`, `publish-site.ps1`,
  `README.md`, `.gitignore`, `.claude/launch.json`, the `CODEX_PROMPT_*.md` files

What stays out (already in .gitignore — check it works)
- every `node_modules/` and `node_modules.zip`, all `*.zip`, `good-friend-dog/`, all `gfd-pages-repo*/` folders
  (they contain their own `.git` — they must not end up as submodules or embedded repos),
  `GoodFriendDog_v2_backup_before_glass/`, `.claude/settings.local.json`, `.env*`, keys.

Steps
1. Check git works (`git --version`). If it is missing, stop and tell me (don't install anything).
2. In the project folder: `git init -b main`, `git add -A`, then `git status` and list what's staged.
   Check: no node_modules, no zip, no gfd-pages-repo, no "embedded git repository" warning, no file over 50 MB,
   total under ~300 MB. If anything wrong slipped in, fix `.gitignore` (and tell me what you changed).
3. Commit: `Good Friend Dog: app, ad film, brand pack and docs (with beginner comments)`.
   Do not change any code or comments — upload the files exactly as they are.
4. Create the private repo `c2923976-netizen/good-friend-dog-project` (empty: no README / license / .gitignore),
   add it as `origin`, `git push -u origin main`. No force-push. If I need to sign in, stop and let me do it —
   never type a password or token yourself.
5. Open the repo page and check the README shows and the folders are there.

Report: the repo URL, the commit hash, the total size pushed, and anything that failed or was left out.
Then tell me how to add teammates: repo → Settings → Collaborators → Add people (they accept the email invite).
