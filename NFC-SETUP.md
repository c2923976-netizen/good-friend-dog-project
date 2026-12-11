# NFC scan setup

## What is implemented

Tap > Scan starts a foreground NDEF session. It reads one tag, closes the session,
then POSTs JSON to Node-RED. The result card still opens DogResult with IDs only.
Cancel, backgrounding, leaving the screen and a 30-second timeout stop reading.
The browser does not simulate a successful NFC scan. Expo Go cannot run this module.

The new Node-RED tab is **NFC Scan - W7 HTTP and JSON**. Each request follows
HTTP In > Function > HTTP Response. The Function looks up a registered dog,
stores an interaction and adds an event to the existing messages endpoint for
both owners to read. Duplicate request IDs are replayed; the same dog pair within
30 seconds shares one interaction. A failed scan or save displays an error;
tap Scan again to read the tag afresh. There is no separate Retry saving button.
No scan triggers the real LED or buzzer.

## Prepare an NFC tag

Use a writable NDEF tag and write ONE text record, for example `GFD-7A21` for Mochi.
Registry: Lucky `GFD-3F9C`, Mochi `GFD-7A21`, Bobo `GFD-2C08`, Coco `GFD-9B55`.
Do not lock the tag until its contents and your final URL are confirmed.
The tag's chip UID is not used as the dog's identifier.

Alternatively write a URL `https://YOUR-DOMAIN/gfd/nfc/GFD-7A21` and set
`EXPO_PUBLIC_NFC_ORIGIN=https://YOUR-DOMAIN` in the App's local environment.
URLs on the configured Node-RED origin are also accepted. The App extracts the
ID; it never opens an arbitrary URL from the tag. A public browser profile page
is a separate feature and is not created by this implementation.

## Run Node-RED

In `server`, run `npm install` and `npm start`. Restart your own server to load the
updated flows, or import the NFC tab in the editor and Deploy. Do not import a
second copy of the existing chat/tag tab. The Inject node creates a seed registry
only if `nfcProfiles` does not already exist. Server-side profile edits can be
made in this registry for a demo; App profile syncing is not implemented here.

## Build the phone app

In `GoodFriendDog_v2`, run `npm install`. NFC is pinned to version 4.3.1.
Local Android builds require Android SDK/build tools and a compatible JDK:

```powershell
npx expo run:android --device
npx expo start --dev-client --lan
```

If there is no local Android toolchain, an Expo account can build the development
APK with `npx eas-cli build --platform android --profile development`.
This uploads the project to Expo and may require account setup or incur build
usage; choose that route explicitly before running it. Install the resulting
development APK, not Expo Go or the old course APK. iPhone builds require Apple
signing and an NFC-capable physical iPhone.

## Verify on two phones

1. Both connect to the same Node-RED server in Settings > SERVER, with different
   demo identities. Use Lucky/id 1 on the scanning phone; its active dog is Lucky.
2. Scan does not start before tapping the button. Test Cancel and leaving the tab.
3. Tap Scan, then hold the phone near Mochi's `GFD-7A21` tag. Only then should
   Mochi's card appear. Open the card, then Message, to continue the existing flow.
4. Both phones receive the meeting through the messages poll. This is a queued
   event, not proof that the other person has viewed it.
5. Repeat within 30 seconds: no extra puzzle piece. After 30 seconds: a new meeting.
6. Try an unknown tag, your own tag, NFC off and server offline: show an error,
   never a random dog or false success. After a lost response, tap Scan and read again.

## Scope and privacy

Tap displays a red Lost card only for a scanned dog whose status is lost. Its only
action is Found: POST `/gfd/interactions/found` validates the caller's recorded
scan, then changes the registry and tag mode to normal/identity. A failed request
leaves the card visible. Inbox polling includes current dog statuses so the owner
and other connected clients update their cached profiles and active dog mode.
Found notifications use the existing owner inbox; repeated Found calls while
already normal do not create another notification. This remains a classroom demo,
not proof of physical recovery or authenticated ownership. Restart Node-RED.

Lost/Normal status now follows the existing tag-mode endpoint. Setting Lost or
Normal in My Dog updates the server's NFC registry; each scan also checks the
latest saved mode (including duplicate scans). Tap shows a red Lost notice and
red rings; the result detail retains its Lost badge. No NFC tag rewrite is needed.
My Dog displays Status synced only after the mode request succeeds. Failed/offline
changes retry while this App session is alive after reconnecting to the same server
and identity. Pending changes do not survive closing/reloading the App; select the
desired status again after reopening. Existing mode endpoints remain classroom
demo APIs, not authenticated owner-only controls. Restart Node-RED for this update.

This is a classroom LAN prototype. Existing "I am" selection is NOT authentication;
do not expose these APIs or the editor directly to the public internet. The scan
endpoint has no profile-edit operation and returns only selected public fields.
Owner login, authenticated profile updates and public read-only profiles remain
separate work. New dogs must be registered on the server; this version seeds the
four course dogs, with their current dog ID / owner ID mapping.

Course mapping: W7S1 async/await, JSON, POST and loading/error/data; W6S1 shared
data and ID-only navigation. NFC native hardware access is an additional library.
