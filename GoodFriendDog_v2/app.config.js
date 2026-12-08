// app.config.js — adds settings on top of app.json.
// For the GitHub Pages website the app lives at https://<user>.github.io/good-friend-dog/,
// so the web build needs that folder as its base URL. Only the website build sets GH_PAGES_BASE;
// `npx expo start` keeps working at the root as before.
//
// What it is for: Expo reads this file (together with app.json) when it builds or starts the
// app. It is a settings file, not a screen: nothing here is drawn on the phone.
//
// Key ideas for beginners:
// - module.exports = ... is the older Node.js way of "export". Expo's tools run this file
//   with Node.js (not inside the app), so it uses this style instead of "export default".
// - process.env.SOMETHING reads an "environment variable": a setting given to the command
//   when it runs (for example GH_PAGES_BASE=/good-friend-dog). If nobody sets it, it is empty.
// - The spread "...config" copies every setting that is already there (from app.json), so we
//   only add or change the few settings we list after it.

// Expo calls this function and passes it the settings from app.json as `config`.
// The function returns the final settings: the old ones plus our changes.
module.exports = ({ config }) => ({
  // Keep everything from app.json
  ...config,
  // Web settings: keep the old ones (...config.web), then set the name and colour shown
  // by the browser (tab title, "add to home screen" name, address bar colour on phones)
  web: { ...config.web, name: "Good Friend Dog", shortName: "GF Dog", themeColor: "#F2893B" },
  // A ternary "condition ? A : B" means "if condition, use A, otherwise use B".
  // If GH_PAGES_BASE is set (website build): add baseUrl, the folder the site lives in.
  // If not (normal `npx expo start`): leave the experiments settings as they were.
  experiments: process.env.EXPO_PUBLIC_GFD_PUBLIC_WEB === "1" ? { ...config.experiments, baseUrl: "" } : process.env.GH_PAGES_BASE
    ? { ...config.experiments, baseUrl: process.env.GH_PAGES_BASE }
    : config.experiments,
});
