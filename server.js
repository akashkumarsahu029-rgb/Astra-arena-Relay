// Astra Arena relay: pairs two players by a 4-character room code and passes their messages back and forth.
// Run with `node server.js` (PORT env var, default 8080). The game connects with ws:// or wss://.
const http = require("http");
const { WebSocketServer } = require("ws");

const PORT = process.env.PORT || 8080;
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O or 1/I
const rooms = new Map(); // code -> { host, guest }

const server = http.createServer((req, res) => {
  res.writeHead(200, { "content-type": "text/plain" });
  res.end(`Astra Arena relay is running. Rooms open: ${rooms.size}\n`);
});
const wss = new WebSocketServer({ server, maxPayload: 256 * 1024 });

function newCode() {
  for (let tries = 0; tries < 1000; tries++) {
    let c = "";
    for (let i = 0; i < 4; i++) c += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
    if (!rooms.has(c)) return c;
  }
  return null;
}
const send = (ws, obj) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(obj)); };

function leave(ws) {
  const code = ws.room;
  if (!code) return;
  ws.room = null;
  const r = rooms.get(code);
  if (!r) return;
  const other = r.host === ws ? r.guest : r.host;
  rooms.delete(code);
  if (other) { other.room = null; other.peer = null; send(other, { t: "peer_left" }); }
}

wss.on("connection", (ws) => {
  ws.alive = true;
  ws.on("pong", () => { ws.alive = true; });
  ws.on("message", (data, isBinary) => {
    // once paired, everything goes straight to the other player
    if (ws.peer) {
      if (ws.peer.readyState === 1) ws.peer.send(data, { binary: isBinary });
      return;
    }
    if (isBinary) return;
    let msg;
    try { msg = JSON.parse(data.toString()); } catch { return; }
    if (msg.t === "create") {
      if (ws.room) leave(ws);
      const code = newCode();
      if (!code) return send(ws, { t: "error", msg: "SERVER FULL - TRY AGAIN" });
      rooms.set(code, { host: ws, guest: null });
      ws.room = code;
      send(ws, { t: "created", code });
    } else if (msg.t === "join") {
      const code = String(msg.code || "").toUpperCase().trim();
      const r = rooms.get(code);
      if (!r) return send(ws, { t: "error", msg: "NO ROOM WITH THAT CODE" });
      if (r.guest) return send(ws, { t: "error", msg: "THAT ROOM IS FULL" });
      r.guest = ws; ws.room = code;
      ws.peer = r.host; r.host.peer = ws;
      send(ws, { t: "joined", code });
      send(r.host, { t: "peer_joined" });
    }
  });
  ws.on("close", () => leave(ws));
  ws.on("error", () => leave(ws));
});

// drop dead connections so rooms don't linger
setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.alive) { ws.terminate(); continue; }
    ws.alive = false;
    ws.ping();
  }
}, 20000);

server.listen(PORT, () => console.log(`Astra Arena relay listening on ${PORT}`));
