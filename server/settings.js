// server/settings.js — Node-RED settings for the Good Friend Dog server
//
// WHAT THIS FILE IS: Node-RED reads this file when it starts ("npm start" in this folder).
// It only changes a few things from Node-RED's normal settings:
//   - which port the server listens on (1880, Node-RED's usual one),
//   - CORS: lets the web version of the app (a page on another address) call our server,
//   - context storage: saves chats and tag modes in files, so a restart does not lose them.
//
// HOW TO START THE SERVER (on the laptop):
//   cd "Group Project\server"
//   npm start
// Then open http://localhost:1880 in a browser to see the flows (the server's "program").
// Phones on the same Wi-Fi reach it at http://<the laptop's IPv4 address>:1880 (find it with: ipconfig).
//
// module.exports = { ... } is how a Node.js file hands an object to whoever loads it (here: Node-RED).
module.exports = {
  // The port: the "door number" of the server on this computer.
  uiPort: 1880,
  // uiHost "0.0.0.0" = listen on every network of this laptop, so phones on the same Wi-Fi can reach it
  // (without it, Node-RED 5 only answers this laptop itself). The first time, Windows asks whether to allow
  // Node.js on the network: allow it for PRIVATE networks (home / hotspot) only.
  uiHost: "0.0.0.0",

  // The file with the flows (the boxes and wires you see in the editor). It lives in this folder.
  flowFile: "flows.json",
  // pretty: write flows.json with line breaks, so changes are easy to read on GitHub.
  flowFilePretty: true,

  // CORS = "Cross-Origin Resource Sharing". A web page may only call another address if that address
  // says yes. origin "*" = any page may call our /gfd/... endpoints (fine for a class prototype on a
  // home/school Wi-Fi; a real product would list only its own web address).
  httpNodeCors: {
    origin: "*",
    methods: "GET,PUT,POST,DELETE",
  },

  // Where flows keep their data (the "context"). localfilesystem = saved in this folder (context/),
  // so chats and tag modes survive a restart. Node-RED writes the files every 30 seconds.
  contextStorage: {
    default: { module: "localfilesystem" },
  },

  // Logging: "info" prints normal messages in the terminal (start-up, errors).
  logging: {
    console: { level: "info", metrics: false, audit: false },
  },

  // The editor's look (optional): a title so the team knows which server this is.
  editorTheme: {
    page: { title: "Good Friend Dog server" },
    header: { title: "Good Friend Dog server" },
    projects: { enabled: false },
  },
};
