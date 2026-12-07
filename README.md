# Good Friend Dog — CPD group project

Everything the team made for Good Friend Dog: the app, the ad film, the brand pack and the design notes.

**Try the app in a browser:** https://c2923976-netizen.github.io/good-friend-dog/

## What is where

| Folder / file | What it is |
|---|---|
| `GoodFriendDog_v2/` | **The app** (current version). Expo SDK 57, React Native, JavaScript. Runs on the web and on iPhone (Expo Go). Read `AGENTS.md` inside first. |
| `GoodFriendDog/` | The first version of the app (kept for reference). |
| `GoodFriendDog_W6S2_demo/` | The course demo (Week 6, Session 2) the app's structure is based on. |
| `GoodFriendDog_Ad/` | The ad film: `ad_apple.html` (the film, plays in a browser), `ad16x9.html`, `bgm.js` (music made in code), `assets/` (dog photos, clips), `ae/` (After Effects renders), `tools/` (recording scripts). |
| `Muse_handover/` | Brand pack: logo, colours, dog photos, screenshots, and the brief (`README.txt`, `MUSE_PROMPT.txt`). |
| `docs/GoodFriendDog-TAG-English.pdf` | The TAG design (mode colours, icons, TAG bar). |
| `Good Friend Dog - Film (Apple style).mp4` | Final film, 74 s, 16:9, with music. |
| `Good Friend Dog - Ad (16x9).mp4` | Shorter ad cut. |
| `Good Friend Dog - BGM.wav` | The film's music on its own. |
| `Good Friend Dog – App Screens.html` | All app screens on one page (open in a browser). |
| `publish-site.ps1` | Script that put the web app on GitHub Pages. |

## Run the app

You need Node.js (LTS).

```
cd GoodFriendDog_v2
npm install
npx expo start
```

Press `w` for the web, or scan the QR code with Expo Go on an iPhone (same Wi-Fi).

## Re-record the film

Needs Google Chrome installed (Windows path is set in `tools/record.js`).

```
cd GoodFriendDog_Ad/tools
npm install
cd ..
$env:AD_PAGE = "ad_apple.html"
node tools/record.js "film.mp4"
```

Or just open `GoodFriendDog_Ad/ad_apple.html` in Chrome to watch it.

## Rules for working on the app

- JavaScript only (`.js`); keep the folders `App.js`, `theme.js`, `data/`, `components/`, `screens/`.
- Ask the team before adding a package.
- Pull before you start, commit small, write what you changed in the commit message.

## Not in this repo

`node_modules/` (run `npm install`), the built website (it lives in `c2923976-netizen/good-friend-dog`), the zip copies and the old backup folder.
