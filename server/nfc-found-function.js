// W7: validate a server-confirmed scan before marking the scanned dog Found.
// Demo identities are not production authentication.
const b = msg.payload || {};
const fail = (code, error) => { msg.statusCode = code; msg.payload = { error }; return msg; };
const dogs = global.get('nfcProfiles') || [];
const dog = dogs.find(d => d.id === b.dogId);
const requests = (global.get('nfcState') || {}).requests || {};
const scan = Object.entries(requests).find(([key, value]) => key.startsWith(b.me + ':') &&
  value.result.interactionId === b.interactionId && value.result.dog.id === b.dogId);
if (!Number.isInteger(b.me) || !dog || !scan) return fail(403, 'Scan this dog tag before marking it Found.');
const tags = global.get('tags') || {};
const previous = tags[dog.tagId];
const wasLost = previous ? previous.mode === 'lost' : dog.status === 'lost';
if (wasLost) {
  tags[dog.tagId] = { ...previous, tagId: dog.tagId, mode: 'identity', updated: Date.now() };
  global.set('tags', tags);
  const messages = global.get('messages') || [];
  const ts = Date.now();
  messages.push({ id: 'FOUND-' + dog.id + '-' + ts, kind: 'found', from: b.me, to: dog.ownerId,
    text: dog.name + ' was marked Found', ts, time: new Date(ts).toTimeString().slice(0, 5) });
  global.set('messages', messages.slice(-500));
}
global.set('nfcProfiles', dogs.map(d => d.id === dog.id ? { ...d, status: 'normal' } : d));
msg.payload = { dogId: dog.id, tagId: dog.tagId, status: 'normal' };
return msg;
