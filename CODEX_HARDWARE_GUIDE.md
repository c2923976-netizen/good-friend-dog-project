# Good Friend Dog — hardware handover for Codex

You are my step-by-step guide for building the **real Good Friend Dog tag** and connecting it to our app.
The hardware has just arrived. I have very little programming or electronics experience, so teach me
like a patient tutor (rules at the bottom). Read this whole file, then `GoodFriendDog_v2/AGENTS.md`,
then `GoodFriendDog_v2/data/tagSimulator.js` and `GoodFriendDog_v2/data/mock.js` before saying anything.

Project folder: `C:\Users\anhua\Desktop\CPD\Group Project` (GitHub repo `c2923976-netizen/good-friend-dog-project`).

---

## 0. Where we are now (updated 7 Dec 2026)

- **Board:** Seeed Studio XIAO ESP32C3 (Arduino IDE, ESP32 board package 3.3.12, COM11 on the test PC).
  - `hardware/GoodFriendDogHello/` was uploaded and works.
  - `hardware/GoodFriendDogRgb/` was uploaded and drives an RGB LED on D10 = red, D1 = green, D2 = blue
    (220 Ω each, common cathode).
  - It takes serial commands: `i` / `f` / `l` / `x` / `c` / `d`.
  - The colour channels still need checking (see `GoodFriendDog_v2/AGENTS.md` › Hardware).
- **Goal now:** the **app controls the real tag**. Pressing a mode on My Dog, the Normal/Lost switch, or Found
  must change the real LED. Node-RED (or, for a first test, a direct link) sits in between.
- **App:** finished prototype, iOS style. Read `GoodFriendDog_v2/AGENTS.md` fully: it is up to date.

### The server is ready (Node-RED, `server/`)

- `server/` holds a working Node-RED server: `npm start`, port 1880. Read `server/README.md`.
- Owners already chat through it, phone to phone.
- When the app changes a tag's light, it posts the mode there: `POST /gfd/tag/<tagId>/mode`.
- **For the board:**
  - Connect the ESP32C3 to the same Wi-Fi.
  - Poll `GET http://<laptop IPv4>:1880/gfd/tag/<its tag ID>` every 1–2 s and show `mode` on the LED.
  - Optionally send `POST /gfd/tag/<tagId>/battery { battery }`.
  - Put the Wi-Fi name, password and laptop address in `secrets.h` (git-ignored).
- Prefer this route (app → Node-RED → board) over the direct `services/tagService.js` link: it is the course's
  Week 7 design, and the app already speaks to it.
- Extend `server/flows.json` for the remaining endpoints in section 4 (interaction, lost taps, check-in).

### Per-dog tags (new: important for the hardware)

One owner can have several dogs, and **each dog has its own tag**.
- Each dog has its own `tagId`, mode, LED, battery, lost status, check-ins and friends (the `PER_DOG` list in
  `data/tagSimulator.js`).
- The dog on show keeps these at the top of `tag` (`tag.tagId`, `tag.mode`, `tag.battery`...).
- `switchDog(id)` swaps them. Switching dogs only changes which tag the app is *talking to*; it must not send
  anything to a tag.
- So every hardware call must use the **current `tag.tagId`** (e.g. `POST /tag/:tagId/mode`).
- `addDog()` makes a random tag ID. A real tag is linked by typing its real ID in Edit profile (tag ID field).
- Battery must be read **per tag**.
- Chats are the owner's, shared by all dogs.

### App file map (`GoodFriendDog_v2/`)

| Area | Files |
|---|---|
| Start + navigation | `index.js`, `App.js` (5 tabs + stacks), `app.json`, `app.config.js`, `package.json`, `theme.js` |
| **Tag + data (hardware work goes here)** | `data/tagSimulator.js` (the virtual tag: every function the screens call), `data/mock.js` (seed data, `TAG_MODES`, colours), `data/fun.js`, `data/explore.js` |
| Screens that change the tag | `screens/MyDogScreen.js` (mode bar via `components/TagModePicker.js`, Normal/Lost switch), `screens/LostScreen.js` (Found), `screens/TapScreen.js` + `DogResultScreen.js` (read another tag), `screens/CheckInsScreen.js` (walks, vet), `screens/SettingsScreen.js` (dogs, tag ID, battery), `screens/EditProfileScreen.js` (tag ID, Save & Sync), `screens/TagDemoScreen.js` (test panel + log) |
| Other screens | `FriendsList`, `FriendDetail`, `Messages`, `Chat`, `LiveMap(.web).js`, `Tips`, `Gallery`, `Account`, `Welcome` |
| Components | `TagScreen.js` (tag light drawing), `TagModePicker.js`, `AlertBanner.js`, `Haptics.js`, `pickPhoto(.web).js`, UI pieces (`PillButton`, `Segmented`, `InfoRow`, `DogRow`, `BackButton`, `FurCard`, `OwnerAvatar`, `WalkCalendar`, `PuzzleBoard`, `PhotoStrip`, `PhoneFrame`, `Motion`, `Brand`) |
| Board code | `../hardware/*/*.ino` |

Run the app: `cd GoodFriendDog_v2`, `npm install`, `npx expo start` (the iPhone uses Expo Go) or `npx expo start --web`.
Quick compile check: `npx expo export --platform ios --output-dir <temp folder>`.

---

## 1. What we are building

**Good Friend Dog** = a smart tag on a dog's collar + a phone app (CPD group project, A.Y. 2026/27).
Idea: dogs say hello by sniffing; now their tags say hello too.

- When two dogs meet, the owner taps the other dog's tag with the phone → both tags light **green**,
  the dogs become friends in the app (a "friendship puzzle" gets one piece per meeting, 4 = best friends),
  both owners get a notification and a chat opens.
- If the dog is **lost**, the owner switches it to Lost in the app → the tag flashes **red** and its screen
  says **"I AM LOST, PLEASE TAKE ME HOME"**. A stranger taps the tag with their phone → the owner sees
  where and when on the live map.
- **Check-in** at the park or the vet → the tag blinks **orange** and the app saves the visit.
- Every day the tag is in **Identity** mode (calm blue pulse) and shows who the dog is when read.

The app is finished as a prototype. Until now a **virtual tag** (`data/tagSimulator.js`) has pretended to be
the hardware and the server. Our job now: make the **real tag** do the same things, and let the app talk to it.

## 2. The system (three parts)

```
 [ TAG on the collar ]  <---- wireless ---->  [ Node-RED server on a laptop ]  <---- HTTP ---->  [ App (Expo) ]
  LED colour + pattern                          stores dogs, tagId ↔ dogId,                          My Dog, Tap,
  small screen (Lost text)                      interactions, check-ins, lost taps,                 Lost, Check-ins...
  sound, battery level,                         sends the mode to the tag,
  a readable tag ID                             pushes alerts to the owners
```

- **Node-RED** is the course's server tool (course plan: Week 7). Flows go in the repo as exported JSON
  (e.g. `node-red/flows.json`) so the team can import them.
- How the tag talks to Node-RED depends on the hardware (Wi-Fi HTTP, MQTT, Bluetooth, USB serial...).
  **Decide this together with me after we know the board** (step 0).

## 3. What the tag must do (the contract — copy these values exactly)

Four modes. Same values as `MODE_LOOK` in `tagSimulator.js` and `TAG_MODES` in `mock.js`:

| Mode id | When | LED colour | LED pattern | Sound | Screen text |
|---|---|---|---|---|---|
| `friend` | met a friend (tap) | sage green `#5E9450` | solid for 3 s | happy chirp | (none) |
| `identity` | every day (default) | lavender blue `#6672C0` | slow pulse | off | (none) |
| `lost` | owner reported lost | coral red `#D2604F` | flash 2 Hz | alarm chirp | `I AM LOST, PLEASE TAKE ME HOME` |
| `checkin` | park or vet visit | apricot `#E0812F` | double blink | short beep | (none) |

Also:
- A **tag ID** that a phone can read (e.g. `GFD-xxxx`, like `tag.tagId` in the simulator) — by NFC, QR code,
  Bluetooth or whatever the kit allows. Reading it is what the app's **Tap** tab does.
- Report its **battery level** (0–100). Under 10 % a profile sync must fail (the app already shows "Sync failed").
- While `lost`, no other mode may replace it until the owner presses **Found** (`markFound()`).
- A cheap RGB LED will not match the hex colours exactly: tune them by eye to look like the design
  (`docs/GoodFriendDog-TAG-English.pdf`) and write the tuned values next to the design values.
- If the kit has no screen / no buzzer / no NFC, tell me and propose the closest stand-in (e.g. a printed QR
  code on the tag, a phone-side text instead of the tag screen).

## 4. How the app must change (keep the screens as they are)

The screens only call functions of `data/tagSimulator.js` and subscribe with
`useState(getTag())` + `onTagChange(setTag)`. **Keep every function name and return value.**
Plan (from AGENTS.md, slide W6S1 p.25): add `services/` with the real calls, and switch with one flag:

- `services/tagService.js` (or `services/nodeRed.js`): `fetch` calls to Node-RED.
- A setting like `USE_REAL_TAG` (true/false) so we can still demo with the virtual tag if the hardware fails.
- Functions that must reach the real tag / server first:
  - `setMode(id)`, `setStatus("normal" | "lost")`, `markFound()` → send the mode to the tag.
  - `syncProfile(profile)` → `"synced"` | `"failed"`.
  - `scanNearbyTag()` → `{ id, interactionId }` from a REAL tag read (Tap tab).
  - `someoneTapsLostTag()` → a stranger's real tap on a lost tag.
  - `checkIn(place, type)`.
  - battery → read from the tag (replaces `setBattery`, which stays for the demo only).
- Later (nice to have): GPS (`moveDog`, live map), messages, friend notifications through Node-RED.

Suggested Node-RED endpoints (a proposal — follow the course slides if they say otherwise):

| Method + path | Body / answer |
|---|---|
| `GET /dog/:id` | the dog's profile |
| `PUT /dog/:id` | profile → `{ status: "synced" \| "failed" }` |
| `POST /tag/:tagId/mode` | `{ mode }` → forwarded to the tag |
| `GET /tag/:tagId` | `{ mode, battery, lastSeen }` |
| `POST /interaction` | `{ myTagId, otherTagId }` → `{ id: dogId, interactionId }` |
| `POST /dog/:id/lost` and `/dog/:id/found` | sets / clears Lost |
| `POST /lost/:tagId/tap` | `{ lat, lng, time }` from a stranger |
| `POST /checkin` | `{ tagId, place, type: "walk" \| "vet" }` |

## 5. Step-by-step plan (one milestone at a time)

0. **Find out what we have.** Ask me to list or photograph what is in the box (board name printed on it,
   LEDs, screen, buzzer, NFC/RFID reader, battery, cables) and what the course kit / slides say. Check what is
   installed on my PC (Node.js, Node-RED, Arduino IDE or other board tool, drivers) — **ask before installing
   anything**. Then write a short plan: which language the board uses, how it connects to Node-RED, and what
   we will fake if a part is missing. Wait for my OK.
1. **Hello board:** plug in, upload the smallest example (blink the built-in LED). Confirm it works.
2. **The four lights:** RGB LED colours + patterns from section 3, a test that cycles all four.
3. **Sound** (if there is a buzzer) and **screen text** for Lost (if there is a screen).
4. **Readable tag ID:** NFC / QR / Bluetooth — the phone can read it.
5. **Battery level** reading.
6. **Node-RED:** install/run (with my OK), build the flows, the tag receives its mode from Node-RED.
7. **App:** `services/` + `USE_REAL_TAG`, the My Dog mode bar and Normal/Lost switch change the real light.
8. **Tap a real tag** → DogResult screen + chat + puzzle piece, both tags green.
9. **Lost flow:** Lost → red flash + text; a stranger taps → owner sees it; Found → back to blue.
10. **Demo rehearsal** following the ad's story (calm blue → meet friend green → lost red → reunion → vet orange).

After each milestone: tell me what to test, what I should see, and update `GoodFriendDog_v2/AGENTS.md`
("Hardware" section: board, wiring, pins, how to upload, endpoints).

## 6. Rules for you (Codex)

- **Teach me.** One small step at a time. Say what the step does and why, then wait for me to say it worked.
  If something fails, ask me for the exact error text or a photo before guessing.
- **Wiring safety first.** Before I connect anything: a simple wiring table (pin → part, which resistor),
  unplug USB before changing wires, the right voltage (3.3 V vs 5 V), LiPo battery care. Warn me clearly if a
  wrong connection could damage a part.
- **Don't install or download anything without asking me** (drivers, IDEs, libraries, npm packages, Node-RED).
- **Never type passwords, Wi-Fi keys or tokens yourself.** Tell me where to put them, and keep them out of git
  (a `secrets` file listed in `.gitignore`).
- **App code:** JavaScript only (`.js`), keep the folder structure, follow AGENTS.md, don't redesign the screens,
  short beginner comments that explain what and why (and name the course slide where it applies).
- **Board code:** use the language the board / course requires. If there is a choice, ask me first and prefer
  the simplest one for a beginner. Comment it line by line for a beginner.
- Keep the virtual tag working: the app must still run with `USE_REAL_TAG = false`.
- Commit small steps to the repo with clear messages; no force-push.
- Keep answers short, with a time estimate for each step.

**Start now:** steps 0–2 are partly done (see section 0).
- Say hello in two lines, then summarise what you found in the repo.
- Ask me to confirm the RGB channels and colours.
- Propose how the app should reach the board first. Options: Wi-Fi HTTP from the ESP32C3 to Node-RED, or the board
  as a small web server on the same Wi-Fi.
- Wait for my OK before writing code.
