// app.config.js — adds settings on top of app.json.
// For the GitHub Pages website the app lives at https://<user>.github.io/good-friend-dog/,
// so the web build needs that folder as its base URL. Only the website build sets GH_PAGES_BASE;
// `npx expo start` keeps working at the root as before.
module.exports = ({ config }) => ({
  ...config,
  web: { ...config.web, name: "Good Friend Dog", shortName: "GF Dog", themeColor: "#F2893B" },
  experiments: process.env.GH_PAGES_BASE
    ? { ...config.experiments, baseUrl: process.env.GH_PAGES_BASE }
    : config.experiments,
});
