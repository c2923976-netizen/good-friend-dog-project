// index.js — the very first file that runs when the app starts (the "entry point").
//
// What it is for: it hands our main component (App, from App.js) to Expo, so Expo knows
// what to draw on the screen. You will almost never need to change this file.
//
// Key ideas for beginners:
// - "import" brings in code written in another file (or in a library), so we can use it here.
//   The other file must "export" that code for this to work.
// - A "component" is a function that returns what should appear on screen. App is the
//   biggest one: every screen of Good Friend Dog lives inside it.

// registerRootComponent: a helper from the Expo library that starts the app with one component
import { registerRootComponent } from 'expo';

// Our whole app (see App.js). "./App" means "the file App.js in this same folder".
import App from './App';

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
// In plain words: "Expo, please show App when the app opens" — on the web and on the iPhone.
registerRootComponent(App);
