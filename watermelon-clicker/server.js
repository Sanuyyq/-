// Watermelon Clicker — multiplayer server
// Express + Socket.IO. Stores per-session players, global stats, top-10 leaderboard.

const path = require('path');
const http = require('http');
const express = require('express');
const { Server } = require('socket.io');

const PORT = process.env.PORT || 3000;
const MAX_NAME_LEN = 20;
const MAX_CPS = 25; // anti-cheat upper bound on clicks per second per player
const TICK_MS = 1000;

const app = express();
app.use(express.static(path.join(__dirname, 'public')));

// Lightweight health check for hosts like Render/Railway
app.get('/healthz', (_req, res) => res.status(200).send('ok'));

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' },
});

/** @type {Map<string, {id:string, name:string, score:number, lastClickTs:number, clicksInWindow:number}>} */
const players = new Map();
let globalClicks = 0;

function sanitizeName(raw) {
  if (typeof raw !== 'string') return 'Аноним';
  const trimmed = raw.trim().replace(/[\u0000-\u001F\u007F]/g, '');
  if (!trimmed) return 'Аноним';
  return trimmed.slice(0, MAX_NAME_LEN);
}

function getLeaderboard() {
  return Array.from(players.values())
    .sort((a, b) => b.score - a.score)
    .slice(0, 10)
    .map((p) => ({ id: p.id, name: p.name, score: p.score }));
}

function publicState() {
  return {
    onlineCount: players.size,
    globalClicks,
    leaderboard: getLeaderboard(),
  };
}

io.on('connection', (socket) => {
  const player = {
    id: socket.id,
    name: 'Аноним',
    score: 0,
    lastClickTs: Date.now(),
    clicksInWindow: 0,
  };
  players.set(socket.id, player);

  socket.emit('hello', { id: socket.id, ...publicState() });
  io.emit('state', publicState());

  socket.on('setName', (name) => {
    const p = players.get(socket.id);
    if (!p) return;
    p.name = sanitizeName(name);
    io.emit('state', publicState());
  });

  socket.on('click', () => {
    const p = players.get(socket.id);
    if (!p) return;
    const now = Date.now();
    // sliding 1s window anti-cheat
    if (now - p.lastClickTs > 1000) {
      p.lastClickTs = now;
      p.clicksInWindow = 0;
    }
    p.clicksInWindow += 1;
    if (p.clicksInWindow > MAX_CPS) return; // drop excess

    p.score += 1;
    globalClicks += 1;
  });

  socket.on('disconnect', () => {
    players.delete(socket.id);
    io.emit('state', publicState());
  });
});

// Broadcast state on a tick instead of on every click — much less network spam
setInterval(() => {
  if (players.size === 0) return;
  io.emit('state', publicState());
}, TICK_MS);

server.listen(PORT, () => {
  console.log(`🍉 Watermelon Clicker running on http://localhost:${PORT}`);
});
