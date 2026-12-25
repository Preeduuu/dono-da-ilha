// Servidor do Dono da Ilha. Sem dependências: só precisa do Node.js.
//
// - Entrega os arquivos do jogo (index.html, css/ e js/) e o sala.js.
// - Faz a "sala" do online: cada aparelho manda sua presença (POST) e recebe a
//   lista de todos em tempo real (Server-Sent Events). As regras do jogo rodam
//   no navegador de quem cria a sala.
// - No PC: se achar o cloudflared, abre um túnel e mostra o link público.
// - Na hospedagem: rode com --site (o package.json da pasta "site" já faz isso).
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const zlib = require('zlib');
const { spawn } = require('child_process');

const PORT = Number(process.env.PORT) || 3000;
const ROOT = path.join(__dirname, '..');
const HOSTED = process.argv.includes('--site');

const PUBLIC_FILES = [
  'como-jogar.html',
  'privacidade.html',
  'icone.svg',
  'capa.jpg',
  'midia/tela-acesa.mp4',
  'robots.txt',
  'sitemap.xml',
  'ads.txt',
];

const LIMITS = {
  rooms: 1000,
  peersPerRoom: 24,
  presenceBytes: 16 * 1024,
  presencePerSecond: 40,
};

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.mp4': 'video/mp4',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
};

const SECURITY_HEADERS = {
  'Content-Security-Policy': [
    "default-src 'none'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    'font-src https://fonts.gstatic.com',
    "img-src 'self' data:",
    "media-src 'self'",
    "connect-src 'self'",
    "base-uri 'none'",
    "form-action 'none'",
    "frame-ancestors 'none'",
  ].join('; '),
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
};
/** Página com propaganda: os anúncios vêm de muitos endereços do Google, e a trava acima barraria todos. */
const AD_PAGE_HEADERS = {
  'Content-Security-Policy': "base-uri 'none'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
};
const acceptsGzip = (req) => /\bgzip\b/.test(req.headers['accept-encoding'] || '');

/** Canal de eventos comprimido: o estado se repete muito de uma jogada para outra. */
function eventChannel(req, res) {
  if (!acceptsGzip(req)) return { headers: {}, write: (text) => res.write(text), end: () => res.end() };
  const gzip = zlib.createGzip({ level: 4 });
  gzip.on('error', () => res.destroy());
  gzip.pipe(res);
  return {
    headers: { 'Content-Encoding': 'gzip', Vary: 'Accept-Encoding' },
    write(text) {
      if (gzip.destroyed || gzip.writableEnded) return;
      gzip.write(text);
      gzip.flush(zlib.constants.Z_SYNC_FLUSH);
    },
    end: () => gzip.end(),
  };
}

// ---------------------------------------------------------------------------
// Salas
// ---------------------------------------------------------------------------
/** nome da sala -> Map(id público do aparelho -> { presence, updatedAt, stream, windowStart, hits }) */
const rooms = new Map();

const isRoomName = (s) => typeof s === 'string' && /^[a-z0-9-]{1,40}$/.test(s);
const isSecret = (s) => typeof s === 'string' && /^[a-f0-9]{32}$/.test(s);

// O aparelho guarda um segredo; os outros só veem o id derivado dele.
// Assim ninguém consegue mandar jogadas em nome de outro aparelho.
const publicId = (secret) => crypto.createHash('sha256').update(secret).digest('hex').slice(0, 16);

/** O campo "priv" é um mapa id -> valor: cada aparelho recebe só o valor dele. */
function presenceFor(viewer, presence) {
  if (!presence.priv) return presence;
  const own = Object.hasOwn(presence.priv, viewer) ? presence.priv[viewer] : null;
  return { ...presence, priv: own };
}

function broadcast(name) {
  const room = rooms.get(name);
  if (!room) return;
  for (const [viewer, { stream }] of room) {
    const peers = [...room].map(([peer, p]) => ({
      peer,
      presence: presenceFor(viewer, p.presence),
      updatedAt: p.updatedAt,
    }));
    stream.write(`data: ${JSON.stringify({ peers })}\n\n`);
  }
}

function removePeer(name, id, stream) {
  const room = rooms.get(name);
  const peer = room && room.get(id);
  if (!peer || (stream && peer.stream !== stream)) return;
  room.delete(id);
  if (room.size) broadcast(name);
  else rooms.delete(name);
}

function openStream(req, res, name, id) {
  const room = rooms.get(name) || new Map();
  const previous = room.get(id);
  if (!rooms.has(name) && rooms.size >= LIMITS.rooms) return sendStatus(res, 503);
  if (!previous && room.size >= LIMITS.peersPerRoom) return sendStatus(res, 503);
  rooms.set(name, room);

  const channel = eventChannel(req, res);
  res.writeHead(200, {
    ...SECURITY_HEADERS,
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
    ...channel.headers,
  });
  channel.write(`:${' '.repeat(2048)}\n\n`); // empurra o buffer de proxies (Cloudflare)
  channel.write(`event: you\ndata: ${JSON.stringify({ peer: id })}\n\n`);

  room.set(id, {
    presence: previous ? previous.presence : {},
    updatedAt: Date.now(),
    stream: channel,
    windowStart: Date.now(),
    hits: 0,
  });
  if (previous) previous.stream.end();
  broadcast(name);

  const ping = setInterval(() => channel.write(': ping\n\n'), 15000); // mantém o túnel aberto
  req.on('close', () => {
    clearInterval(ping);
    removePeer(name, id, channel);
    channel.end();
  });
}

function overRateLimit(peer) {
  const now = Date.now();
  if (now - peer.windowStart >= 1000) {
    peer.windowStart = now;
    peer.hits = 0;
  }
  peer.hits += 1;
  return peer.hits > LIMITS.presencePerSecond;
}

async function updatePresence(req, res, name, id) {
  const room = rooms.get(name);
  const peer = room && room.get(id);
  if (!peer) return sendStatus(res, 409); // precisa estar conectado em /sala/events
  if (overRateLimit(peer)) return sendStatus(res, 429);

  const presence = await readJson(req);
  if (!presence || typeof presence !== 'object' || Array.isArray(presence)) return sendStatus(res, 400);
  if (room.get(id) !== peer) return sendStatus(res, 409); // saiu enquanto o corpo chegava
  peer.presence = presence;
  peer.updatedAt = Date.now();
  broadcast(name);
  sendStatus(res, 204);
}

/** Lê o corpo como JSON. Devolve null se for grande demais ou inválido. */
function readJson(req) {
  return new Promise((resolve) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size <= LIMITS.presenceBytes) chunks.push(chunk);
    });
    req.on('error', () => resolve(null));
    req.on('close', () => resolve(null));
    req.on('end', () => {
      if (size > LIMITS.presenceBytes) return resolve(null);
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        resolve(null);
      }
    });
  });
}

// ---------------------------------------------------------------------------
// Rotas
// ---------------------------------------------------------------------------
function sendStatus(res, status) {
  if (res.headersSent) return;
  res.writeHead(status, SECURITY_HEADERS);
  res.end();
}

/** Só o que faz parte do jogo é público: o resto da pasta nunca sai daqui. */
function resolveFile(pathname) {
  if (pathname === '/' || pathname === '/index.html') return path.join(ROOT, 'index.html');
  if (pathname === '/sala.js') return path.join(__dirname, 'sala.js');
  if (PUBLIC_FILES.includes(pathname.slice(1))) return path.join(ROOT, pathname.slice(1));
  const match = /^\/(css|js(?:\/[a-z]+)?)\/([a-z0-9-]+\.(?:css|js))$/.exec(pathname);
  return match ? path.join(ROOT, match[1], match[2]) : null;
}

function sendFile(req, res, pathname) {
  const file = resolveFile(pathname);
  if (!file) return sendStatus(res, 404);
  fs.readFile(file, (error, data) => {
    if (error) return sendStatus(res, 404);
    const type = path.extname(file);
    // Liga as salas antes de o jogo carregar.
    let body = file.endsWith('index.html')
      ? Buffer.from(
          data
            .toString('utf8')
            .replace('  <script src="js/main.js">', '  <script src="/sala.js"></script>\n  <script src="js/main.js">'),
        )
      : data;
    const etag = `"${crypto.createHash('sha256').update(body).digest('hex').slice(0, 24)}"`;
    const headers = {
      ...(type === '.html' && body.includes('adsbygoogle.js?client=') ? AD_PAGE_HEADERS : SECURITY_HEADERS),
      'Content-Type': MIME[type],
      'Cache-Control': 'no-cache', // guarda no aparelho, mas confere se mudou
      Vary: 'Accept-Encoding',
      ETag: etag,
    };
    // A hospedagem pode marcar a etiqueta como fraca (W/) ao comprimir.
    if ((req.headers['if-none-match'] || '').replace('W/', '') === etag) {
      res.writeHead(304, headers);
      return res.end();
    }
    if (!['.jpg', '.mp4'].includes(type) && acceptsGzip(req)) {
      body = zlib.gzipSync(body);
      headers['Content-Encoding'] = 'gzip';
    }
    res.writeHead(200, headers);
    res.end(req.method === 'HEAD' ? undefined : body);
  });
}

/** Navegador manda Origin nos POST: outro site não pode mexer nas salas. */
function sameOrigin(req) {
  const { origin, host } = req.headers;
  if (!origin) return true;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

function handleRoom(req, res, url) {
  const name = url.searchParams.get('room');
  const secret = url.searchParams.get('key');
  if (!isRoomName(name) || !isSecret(secret)) return sendStatus(res, 400);
  const id = publicId(secret);

  if (url.pathname === '/sala/events' && req.method === 'GET') return openStream(req, res, name, id);
  if (req.method !== 'POST') return sendStatus(res, 405);
  if (!sameOrigin(req)) return sendStatus(res, 403);
  if (url.pathname === '/sala/presence') return updatePresence(req, res, name, id);
  if (url.pathname === '/sala/leave') {
    const peer = rooms.get(name)?.get(id);
    removePeer(name, id);
    if (peer) peer.stream.end();
    return sendStatus(res, 204);
  }
  sendStatus(res, 404);
}

const server = http.createServer((req, res) => {
  let url;
  try {
    url = new URL(req.url, 'http://local');
  } catch {
    return sendStatus(res, 400);
  }
  if (url.pathname.startsWith('/sala/')) return handleRoom(req, res, url);
  if (req.method !== 'GET' && req.method !== 'HEAD') return sendStatus(res, 405);
  sendFile(req, res, url.pathname);
});

// ---------------------------------------------------------------------------
// Início e túnel
// ---------------------------------------------------------------------------
function lanAddresses() {
  return Object.values(os.networkInterfaces())
    .flat()
    .filter((a) => a && a.family === 'IPv4' && !a.internal)
    .map((a) => a.address);
}

function findCloudflared() {
  const local = ['cloudflared.exe', 'cloudflared'].map((f) => path.join(__dirname, f)).find((f) => fs.existsSync(f));
  return local || 'cloudflared';
}

function warnNoTunnel() {
  console.log('  (cloudflared não encontrado: só dá pra jogar no mesmo Wi-Fi.');
  console.log('   No Windows, o INICIAR.bat baixa ele sozinho.)\n');
}

function startTunnel() {
  const tunnel = spawn(findCloudflared(), ['tunnel', '--no-autoupdate', '--url', `http://localhost:${PORT}`]);
  let shown = false;
  const lookForLink = (data) => {
    const link = /https:\/\/[a-z0-9-]+\.trycloudflare\.com/.exec(String(data));
    if (!link || shown) return;
    shown = true;
    console.log('  LINK PARA OS AMIGOS (internet):');
    console.log(`  ${link[0]}`);
    console.log('  Ele muda toda vez que você liga o servidor.\n');
  };
  tunnel.on('error', warnNoTunnel);
  tunnel.stdout.on('data', lookForLink);
  tunnel.stderr.on('data', lookForLink);
  process.on('exit', () => tunnel.kill());
  process.on('SIGINT', () => process.exit());
}

function start() {
  if (HOSTED) return server.listen(PORT, '0.0.0.0', () => console.log(`Dono da Ilha no ar, porta ${PORT}`));
  server.listen(PORT, () => {
    console.log('\n  Dono da Ilha: servidor ligado\n');
    console.log(`  Neste PC:       http://localhost:${PORT}`);
    for (const ip of lanAddresses()) console.log(`  Mesmo Wi-Fi:    http://${ip}:${PORT}`);
    console.log('\n  Deixe esta janela aberta enquanto jogam.\n');
    if (!process.env.SEM_TUNEL) startTunnel();
  });
}

if (require.main === module) start();
module.exports = { server };
