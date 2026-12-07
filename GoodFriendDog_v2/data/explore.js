// data/explore.js — ideas taken from the "Fluffies" demo video, in the Good Friend Dog style:
//   PLACES  pins for the live map (dog parks, vets, a lost dog alert), with quick filters
//   TIPS    short dog tips: one "Tip of the day" on My Dog, all of them in the Tips screen
// In W7 these lists will come from Node-RED; the field names stay the same.
//
// What this file is for: fixed content for the "explore" parts of the app. The live map
// (screens/LiveMapScreen.web.js) uses MAP_FILTERS and PLACES; My Dog shows tipOfTheDay();
// the Tips screen (screens/TipsScreen.js) uses TIPS and TIP_TOPICS.
//
// Key ideas for beginners:
// - "export" lets other files import these lists and the function by name.
// - Each list is an array of objects. Every object has an `id`, so React can tell the items
//   apart when it draws a list (FlatList / map need a unique key per item).

// Map filters: the round quick buttons under the map
// id matches a place's `type` (or "friend" for friends' dogs); icon is an Ionicons name
export const MAP_FILTERS = [
  { id: "friend", label: "Friends", icon: "people" },
  { id: "park", label: "Dog parks", icon: "leaf" },
  { id: "vet", label: "Vets", icon: "medkit" },
  { id: "alert", label: "Lost alerts", icon: "alert-circle" },
];

// Places around Parco Sempione (Milan), near Lucky's walk
// Each place: type (park | vet | alert, used by the filters), lat/lng (GPS position of the pin),
// text (shown on the pin's card) and action (the button label on that card)
export const PLACES = [
  {
    id: "p1",
    type: "park",
    name: "Sempione dog area",
    lat: 45.4741,
    lng: 9.1771,
    text: "Fenced area, water fountain, open 7:00–22:00. 6 dogs here now.",
    action: "Plan a walk here",
  },
  {
    id: "p2",
    type: "park",
    name: "Arena Civica lawn",
    lat: 45.4762,
    lng: 9.1782,
    text: "Big lawn, good for fetch. Mochi walks here most mornings.",
    action: "Plan a walk here",
  },
  {
    id: "v1",
    type: "vet",
    name: "Clinica Veterinaria Sempione",
    lat: 45.4702,
    lng: 9.1731,
    text: "Open now · 24 h emergency line · 400 m from Lucky.",
    action: "Check in at the vet",
  },
  {
    id: "a1",
    type: "alert",
    name: "Biscuit is lost",
    lat: 45.4727,
    lng: 9.1712,
    text: "Beagle, brown and white, red collar. Last seen near Arco della Pace, 40 min ago.",
    action: "I'm helping look",
  },
];

// Short dog tips (Tips screen + the daily tip). tags help the search.
// topic must be one of TIP_TOPICS (below), so the topic chips can filter the tips.
// tags: extra search words, not shown on screen.
export const TIPS = [
  { id: 1, topic: "Lost dogs", title: "How to help a lost dog", body: "Stay calm and crouch sideways; don't chase. Offer water, then tap the tag with your phone: the owner gets your position at once.", tags: "lost found stray rescue help tag" },
  { id: 2, topic: "Lost dogs", title: "If your own dog runs away", body: "Turn on Lost mode right away: the tag flashes red and shows your message, and friends' tags nearby get an alert.", tags: "lost runaway escape alert" },
  { id: 3, topic: "Walks", title: "Hot pavement test", body: "Put the back of your hand on the asphalt for 7 seconds. Too hot for you is too hot for paws: walk on grass or in the shade.", tags: "summer heat paws walk" },
  { id: 4, topic: "Walks", title: "Let them sniff", body: "Ten minutes of sniffing tires a dog as much as half an hour of running. A slow 'sniff walk' is a real workout for the brain.", tags: "sniff walk exercise brain" },
  { id: 5, topic: "Friends", title: "Meeting a new dog", body: "Let the dogs meet side by side on a loose leash, then walk together. Three seconds of sniffing, then move on.", tags: "friends meet greeting social" },
  { id: 6, topic: "Friends", title: "Signs of a happy play", body: "Play bows, bouncy moves and taking turns chasing are good signs. Stiff bodies and staring mean it is time for a break.", tags: "play body language friends" },
  { id: 7, topic: "Health", title: "Check the paws after walks", body: "Look between the toes for seeds and small cuts, especially after parks with tall grass.", tags: "paws health grass seeds" },
  { id: 8, topic: "Health", title: "Vaccine reminders", body: "Lucky's tag shows his vaccine date in Identity mode. Book the vet one month before it expires.", tags: "vaccine vet health identity" },
  { id: 9, topic: "Health", title: "How to help an injured puppy", body: "Keep it warm and still, cover it with a jacket, and call a vet before moving it. Don't give human food or medicine.", tags: "injured puppy rescue vet emergency" },
];

// The topic chips on the Tips screen, in order. "All" means "no filter: show every tip".
export const TIP_TOPICS = ["All", "Walks", "Friends", "Health", "Lost dogs"];

// The tip of the day: the same for the whole day, a new one tomorrow (Date, W3)
// In: nothing. Out: one tip object from TIPS.
export function tipOfTheDay() {
  const now = new Date();
  // getTime() is milliseconds since 1 Jan 1970; 86400000 ms = one day.
  // Dividing and rounding down gives a day number that goes up by 1 every day.
  const dayNumber = Math.floor(now.getTime() / 86400000);
  // % (remainder) wraps the day number round the list: 0, 1, ... 8, then 0 again
  return TIPS[dayNumber % TIPS.length];
}
