// The laptop relays authenticated Lost/Found requests to one USB-connected tag.
const http = require("node:http");
const { execFile } = require("node:child_process");
const { promisify } = require("node:util");

const runFile = promisify(execFile);
const { GFD_BRIDGE_KEY: key, GFD_BRIDGE_HOST: host = "127.0.0.1",
  GFD_TAG_ID: tagId = "GFD-3F9C", GFD_SERIAL_PORT: serialPort = "COM11" } = process.env;
const port = Number(process.env.GFD_BRIDGE_PORT || 3210);

if (!key || !/^COM[1-9][0-9]*$/.test(serialPort)) {
  throw new Error("Set GFD_BRIDGE_KEY and a valid Windows serial port.");
}

const path = "/tag/" + encodeURIComponent(tagId) + "/status";
let serialQueue = Promise.resolve();

function sendSerial(command) {
  // The COM port is validated above and the command is selected from two literals.
  const script = [
    "$ErrorActionPreference = 'Stop'",
    "$port = [System.IO.Ports.SerialPort]::new('" + serialPort + "', 115200)",
    "try { $port.Open(); $port.Write('" + command + "') } finally { $port.Dispose() }",
  ].join("\n");
  const result = serialQueue.then(() => runFile("powershell.exe",
    ["-NoProfile", "-NonInteractive", "-Command", script],
    { windowsHide: true, timeout: 5000 }));
  serialQueue = result.catch(() => {});
  return result;
}

function reply(response, status, body) {
  response.writeHead(status, { "Content-Type": "application/json" });
  response.end(JSON.stringify(body));
}

http.createServer(async (request, response) => {
  if (request.method !== "POST" || request.url !== path) {
    return reply(response, 404, { error: "No matching USB tag" });
  }
  if (request.headers["x-tag-key"] !== key) {
    return reply(response, 401, { error: "Invalid demo key" });
  }
  if (Number(request.headers["content-length"]) > 256) {
    return reply(response, 413, { error: "Status request too large" });
  }

  let status;
  try {
    let body = "";
    for await (const chunk of request) {
      body += chunk;
      if (body.length > 256) throw new Error("Status request too large");
    }
    ({ status } = JSON.parse(body));
    if (status !== "lost" && status !== "normal") throw new Error("Invalid status");
  } catch {
    return reply(response, 400, { error: "Expected lost or normal" });
  }

  try {
    await sendSerial(status === "lost" ? "l" : "x");
    reply(response, 200, { status, tagId });
  } catch {
    reply(response, 503, { error: "USB serial unavailable" });
  }
}).listen(port, host, () => console.log("USB tag bridge at http://" + host + ":" + port));
