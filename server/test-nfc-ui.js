// Regression checks for server-confirmed NFC UI state and Android reader mode.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const app = path.join(__dirname, '../GoodFriendDog_v2');
const source = fs.readFileSync(path.join(app, 'data/tagSimulator.js'), 'utf8');
const apply = source.slice(source.indexOf('export function applyNfcMeeting')).replace('export function', 'function');
const poll = source.slice(source.indexOf('async function pollServer()'), source.indexOf('export async function connectServer'));
const dog = { id: 2, name: 'Mochi', ownerName: 'Ma Wenjun' };
const result = { dog, interactionId: 'NFC-test', meetCount: 1 };
const context = vm.createContext({
    syncPendingModes: () => {},
  tag: { activeDogId: 1, meets: {}, chats: {}, unread: {}, alerts: [], recent: [], lastMet: {}, server: { me: 1, status: 'online', online: [] } },
  openChatId: null, serverSince: 1,
  cacheNfcDog: value => value, getMyDog: () => ({ name: 'Lucky' }), now: () => '12:00',
  chatPerson: () => dog,
  fetchInbox: async () => ({ online: [], messages: [{ id: 'NFC-test', kind: 'meet', from: 1, to: 2, dogIds: [1, 2], meetCount: 1, ts: 2, time: '12:00', text: 'Lucky met Mochi · puzzle 1/4' }] }),
});
vm.runInContext('function update(changes) { tag = { ...tag, ...changes }; } function withAlert(alert) { return [alert, ...tag.alerts]; }\n' + apply + '\n' + poll, context);
async function main() {
  let rejectLostTest = false;
  const lostRequests = [];
  const lostContext = vm.createContext({
    tag: { server: { status: 'online', url: 'http://server' }, alerts: [] },
    FRIENDS: [{ id: 2, name: 'Mochi', tagId: 'GFD-7A21', ownerName: 'Ma Wenjun', status: 'normal' }],
    now: () => '12:00',
    postTagMode: async (...args) => { lostRequests.push(args); if (rejectLostTest) throw Error('network'); },
  });
  vm.runInContext('function update(x) { tag = {...tag, ...x}; } function withAlert(x) { return [x, ...tag.alerts]; } function cacheNfcDog(x) { FRIENDS[0] = x; }\n' +
    source.slice(source.indexOf('let lostTestRunning ='), source.indexOf('export function friendFound')).replace('export async function', 'async function'), lostContext);
  await lostContext.friendGoesLost();
  assert.deepEqual(lostRequests[0], ['http://server', 'GFD-7A21', 'lost']);
  assert.equal(lostContext.FRIENDS[0].status, 'lost');
  assert.match(lostContext.tag.lostTestMessage, /Mochi.*synced.*GFD-7A21/);
  rejectLostTest = true;
  await lostContext.friendGoesLost();
  assert.equal(lostContext.tag.alerts.length, 1);
  assert.match(lostContext.tag.lostTestMessage, /Could not sync/);
  lostContext.tag.server.status = 'off';
  await lostContext.friendGoesLost();
  assert.equal(lostRequests.length, 2);
  assert.match(lostContext.tag.lostTestMessage, /Connect the server/);
  console.log('PASS: Settings Lost test syncs selected tag before alert; failed/offline tests do not claim success.');
  let failMode = true;
  const sentModes = [];
  const modeContext = vm.createContext({ tag: { tagId: 'GFD-7A21', server: { url: 'http://server', me: 2, status: 'offline' } },
    postTagMode: async (base, id, mode) => { sentModes.push(mode); if (failMode) throw Error('offline'); } });
  vm.runInContext('function update(changes) { tag = { ...tag, ...changes }; }\n' +
    source.slice(source.indexOf('const pendingModes ='), source.indexOf('function applyMode(')), modeContext);
  vm.runInContext('pendingModes.set("2:GFD-7A21", {base:"http://server",me:2,tagId:"GFD-7A21",mode:"lost"})', modeContext);
  await modeContext.syncPendingModes();
  assert.equal(sentModes.length, 0);
  modeContext.tag.server.status = 'online';
  await modeContext.syncPendingModes();
  assert.equal(modeContext.tag.statusSync, 'pending');
  failMode = false;
  await modeContext.syncPendingModes();
  assert.equal(modeContext.tag.statusSync, 'synced');
  assert.equal(vm.runInContext('pendingModes.size', modeContext), 0);
  console.log('PASS: offline status queue, failed sync retention and reconnect retry.');
  assert.equal(context.applyNfcMeeting(result, 1).id, 2);
  assert.equal(context.tag.alerts[0].kind, 'meet');
  assert.equal(context.tag.justMet, 2);
  assert.equal(context.tag.chats[2][0].from, 'event');
  assert.equal(context.tag.unread[2], 1);
  await context.pollServer();
  context.applyNfcMeeting(result, 1);
  assert.equal(context.tag.chats[2].length, 1);
  assert.equal(context.tag.alerts.length, 1);
  assert.equal(context.tag.unread[2], 1);
  assert.equal(context.tag.meets[2], 1);
  assert.throws(() => context.applyNfcMeeting({}, 1));
  assert.throws(() => context.applyNfcMeeting(result, 3));
  // An inbox response arriving before the scan response must also stay deduplicated.
  delete context.tag.nfcInteractions;
  context.tag.alerts = [];
  context.applyNfcMeeting(result, 1);
  assert.equal(context.tag.chats[2].length, 1);
  assert.equal(context.tag.alerts.length, 1);

  const parser = fs.readFileSync(path.join(app, 'services/nfcRecord.js'), 'utf8').replace('export function', 'function');
  const reader = fs.readFileSync(path.join(app, 'services/nfcService.js'), 'utf8').replace(/^import .*;\r?\n/m, '').replace(/export async function/g, 'async function');
  let options, cleanups = 0;
  const manager = { isSupported: async () => true, start: async () => {}, isEnabled: async () => true,
    requestTechnology: async (tech, opts) => { options = opts; },
    getTag: async () => ({ ndefMessage: [{ tnf: 1, type: [84], payload: [] }] }),
    cancelTechnologyRequest: async () => { cleanups++; } };
  const nfc = vm.createContext({ URL, setTimeout, clearTimeout, require: () => ({ default: manager,
    NfcTech: { Ndef: 'Ndef' }, NfcAdapter: { FLAG_READER_NFC_A: 1, FLAG_READER_NFC_B: 2, FLAG_READER_NFC_F: 4, FLAG_READER_NFC_V: 8 },
    Ndef: { text: { decodePayload: () => 'GFD-7A21' } } }) });
  vm.runInContext(parser + '\n' + reader, nfc);
  assert.equal(await nfc.readDogTag([]), 'GFD-7A21');
  assert.equal(options.isReaderModeEnabled, true);
  assert.equal(options.readerModeFlags, 15); // Keep NDEF discovery enabled.
  assert.equal(cleanups, 1);
  manager.getTag = async () => ({ ndefMessage: [] });
  await assert.rejects(nfc.readDogTag([]), /one Good Friend Dog/);
  assert.equal(cleanups, 2);
  // Render the actual TapScreen with controlled hooks and NFC/HTTP boundaries.
  // This tests the asynchronous Scan -> success card -> DogResult flow without a phone.
  const babel = require(require.resolve('@babel/core', { paths: [app] }));
  const compiled = babel.transformSync(fs.readFileSync(path.join(app, 'screens/TapScreen.js'), 'utf8'), {
    configFile: false, babelrc: false,
    plugins: [[require.resolve('@babel/plugin-transform-react-jsx', { paths: [app] }), { runtime: 'automatic' }],
      require.resolve('@babel/plugin-transform-modules-commonjs', { paths: [app] })],
  }).code;
  const slots = []; let cursor = 0, navigated, scans = 0;
  const react = { useEffect: () => {},
    useState: value => { const i = cursor++; if (!(i in slots)) slots[i] = value; return [slots[i], next => { slots[i] = next; }]; },
    useRef: value => { const i = cursor++; if (!(i in slots)) slots[i] = { current: value }; return slots[i]; } };
  const jsx = (type, props) => ({ type, props });
  const modules = {
    react, 'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: 'Fragment' },
    'react-native': { Image: 'Image', Pressable: 'Pressable', ScrollView: 'ScrollView', Text: 'Text', View: 'View', StyleSheet: { create: x => x } },
    '../theme': { theme: {} }, '../data/mock': { FRIENDS: [dog] },
    '../data/tagSimulator': { getTag: () => ({ server: { status: 'online', url: 'http://localhost:1880', me: 1 } }), activeDog: () => ({ id: 1 }), applyNfcMeeting: context.applyNfcMeeting },
    '../components/PillButton': 'PillButton', '../components/Brand': { PuzzleDogs: 'PuzzleDogs' },
    '../components/Motion': { PulseRings: 'PulseRings' }, '../components/Haptics': { buzz: () => {} },
    '../services/nfcService': { readDogTag: async () => { scans++; return 'GFD-7A21'; }, cancelNfcScan: () => {} },
    '../services/server': { postNfcScan: async (base, body) => { assert.equal(body.scannedTagId, 'GFD-7A21'); return result; } },
  };
  const screenContext = vm.createContext({ exports: {}, require: name => { if (!(name in modules)) throw Error(name); return modules[name]; }, URL, process: { env: {} } });
  vm.runInContext(compiled, screenContext);
  const render = () => { cursor = 0; return screenContext.exports.default({ navigation: { navigate: (...args) => { navigated = args; } } }); };
  const nodes = tree => !tree || typeof tree !== 'object' ? [] : Array.isArray(tree) ? tree.flatMap(nodes) : [tree, ...nodes(tree.props?.children)];
  let tree = render();
  await nodes(tree).find(n => n.props?.title === 'Scan').props.onPress();
  tree = render();
  assert.equal(nodes(tree).find(n => n.type === 'PuzzleDogs').props.joined, true);
  assert.equal(nodes(tree).find(n => n.type === 'PulseRings').props.color, '#30D158');
  nodes(tree).find(n => n.props?.accessibilityLabel === 'Open Mochi').props.onPress();
  assert.equal(navigated[0], 'DogResult');
  assert.equal(navigated[1].id, 2);
  assert.equal(navigated[1].interactionId, result.interactionId);
  nodes(tree).find(n => n.props?.title === 'Scan again').props.onPress();
  assert.equal(nodes(render()).find(n => n.type === 'PuzzleDogs').props.joined, false);
  assert.equal(scans, 1); // Reset alone must not start another NFC session.
  modules['../services/server'].postNfcScan = async () => { throw new Error('This is your own dog tag.'); };
  await nodes(render()).find(n => n.props?.title === 'Scan').props.onPress();
  tree = render();
  assert.equal(nodes(tree).find(n => n.props?.accessibilityRole === 'alert').props.children, 'This is your own dog tag.');
  assert.equal(nodes(tree).some(n => n.props?.title === 'Retry saving'), false);
  modules['../services/server'].postNfcScan = async () => result;
  await nodes(tree).find(n => n.props?.title === 'Scan').props.onPress();
  assert.equal(scans, 3); // Failure recovery reads NFC again, never resubmits the old tag.
  assert.equal(nodes(render()).find(n => n.type === 'PuzzleDogs').props.joined, true);
  dog.status = 'lost';
  tree = render();
  assert.equal(nodes(tree).find(n => n.type === 'PulseRings').props.color, '#FF453A');
  assert.ok(nodes(tree).find(n => n.props?.accessibilityLabel === 'Mark scanned dog Found'));
  modules['../services/server'].postNfcFound = async () => { throw Error('Network unavailable'); };
  await nodes(tree).find(n => n.props?.accessibilityLabel === 'Mark scanned dog Found').props.onPress();
  assert.equal(dog.status, 'lost');
  modules['../services/server'].postNfcFound = async () => ({ dogId: 2, status: 'normal' });
  modules['../data/tagSimulator'].applyNfcStatus = status => { dog.status = status.status; };
  await nodes(render()).find(n => n.props?.accessibilityLabel === 'Mark scanned dog Found').props.onPress();
  assert.equal(dog.status, 'normal');
  dog.status = 'normal';
  assert.equal(nodes(render()).some(n => n.props?.accessibilityLabel === 'Mark scanned dog Found'), false);
  assert.equal(nodes(render()).find(n => n.type === 'PulseRings').props.color, '#30D158');
  console.log('PASS: NFC reader mode, decoded tag, cleanup, meeting banner/chat/unread/puzzle, retry and inbox deduplication.');
  console.log('PASS: actual TapScreen asynchronous success rendering, green rings, joined puzzle, dog-card navigation and Scan again reset.');
}
main().catch(error => { console.error(error); process.exitCode = 1; });
