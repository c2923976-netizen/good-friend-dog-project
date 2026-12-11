// The browser demo must never pretend that a real NFC scan succeeded.
export async function cancelNfcScan() {}
export async function readDogTag() {
  throw new Error('Open the Good Friend Dog development build on an NFC phone to scan.');
}
