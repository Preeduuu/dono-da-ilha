// =====================================================================
// MISSÕES SECRETAS NO ONLINE
//     Tudo que vai para a sala chega a todos os aparelhos. Por isso cada
//     missão segue fechada para o dono:
//     - sala do Claude: criptografada com a chave do aparelho dele;
//     - servidor do PC: o servidor entrega o campo "priv" só a ele.
// =====================================================================
const SECRET_SIZE = 24; // tamanho fixo: o comprimento não entrega qual é a missão
const toBase64 = (bytes) => btoa(String.fromCharCode(...bytes));
const fromBase64 = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
const canSeal = () => !!(window.crypto && crypto.subtle);
const ECDH = { name: 'ECDH', namedCurve: 'P-256' };

let deviceKey = null; // Promise<{ pair, publicKey }>
function getDeviceKey() {
  if (!deviceKey)
    deviceKey = (async () => {
      const pair = await crypto.subtle.generateKey(ECDH, false, ['deriveKey']);
      return { pair, publicKey: toBase64(new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey))) };
    })();
  return deviceKey;
}
/** Chave que só este aparelho e o dono de "publicKey" conseguem calcular. */
async function sharedKey(publicKey) {
  const { pair } = await getDeviceKey();
  const other = await crypto.subtle.importKey('raw', fromBase64(publicKey), ECDH, false, []);
  return crypto.subtle.deriveKey(
    { name: 'ECDH', public: other },
    pair.privateKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}
async function seal(value, publicKey) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const text = new TextEncoder().encode(JSON.stringify(value).padEnd(SECRET_SIZE));
  const box = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await sharedKey(publicKey), text);
  return toBase64(new Uint8Array([...iv, ...new Uint8Array(box)]));
}
async function unseal(text, publicKey) {
  const bytes = fromBase64(text);
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: bytes.slice(0, 12) },
    await sharedKey(publicKey),
    bytes.slice(12),
  );
  return JSON.parse(new TextDecoder().decode(plain));
}

const packMission = (m) => (m ? [m.i, m.a, m.b] : 0);
const readMission = (m) =>
  Array.isArray(m) && isIntIn(m[0], 0, MISSIONS.length - 1) ? { i: m[0], a: +m[1] || 0, b: +m[2] || 0 } : null;

/** Avisa a sala qual é a chave pública deste aparelho. */
async function publishDeviceKey() {
  const room = NET.room;
  if (!room || room.privatePresence || !canSeal()) return;
  const { publicKey } = await getDeviceKey();
  if (NET.room === room) room.presence({ k: publicKey }).catch(() => {});
}

// ---- anfitrião: fecha a missão de cada um ----
const sealed = new Map(); // id do jogador -> { key: o que foi fechado e para quem, box }
async function pushSecrets() {
  if (NET.role !== 'host' || !NET.started || !game || !game.miss) return;
  const room = NET.room;
  const targets = room.peers().flatMap((peer) => {
    const cid = !peer.sameTab && trustedCid(peer),
      player = cid && game.players.find((p) => p.cid === cid && !p.isBot);
    return player ? [{ player, peer, mission: packMission(game.miss[player.id]) }] : [];
  });

  if (room.privatePresence) {
    const priv = Object.fromEntries(targets.map((t) => [t.peer.peer, t.mission]));
    const text = JSON.stringify(priv);
    if (text === NET.lastSecrets) return;
    NET.lastSecrets = text;
    room.presence({ priv }).catch(() => {});
    return;
  }

  if (!canSeal()) return;
  for (const { player, peer, mission } of targets) {
    const publicKey = peer.presence.k,
      key = JSON.stringify([publicKey, mission]);
    if (!publicKey || sealed.get(player.id)?.key === key) continue;
    const entry = { key, box: null };
    sealed.set(player.id, entry);
    try {
      entry.box = await seal(mission, publicKey);
    } catch (e) {
      sealed.delete(player.id); // chave inválida: esse aparelho só fica sem ver a missão
    }
  }
  if (NET.role !== 'host' || NET.room !== room || !game) return;
  const sec = game.players.map((p) => sealed.get(p.id)?.box || 0);
  const text = JSON.stringify(sec);
  if (text === NET.lastSecrets) return;
  NET.lastSecrets = text;
  room.presence({ sec }).catch(() => {});
}

// ---- convidado: abre só a própria ----
async function readSecret(host) {
  const me = myPlayer();
  if (!me) return;
  if (NET.room.privatePresence) return setMyMission(readMission(host.presence.priv));
  const box = host.presence.sec?.[me.id];
  if (!box || !host.presence.k || box === NET.secretBox || !canSeal()) return;
  NET.secretBox = box;
  try {
    const mission = readMission(await unseal(String(box), String(host.presence.k)));
    if (NET.secretBox === box) setMyMission(mission);
  } catch (e) {
    console.warn('Missão que este aparelho não conseguiu abrir');
  }
}
function setMyMission(mission) {
  if (JSON.stringify(mission) === JSON.stringify(NET.myMission)) return;
  NET.myMission = mission;
  if (NET.role !== 'client' || !game || !game.miss) return;
  showMyMission();
  render();
}
/** O convidado só conhece a própria missão; as outras nem chegam aqui. */
function showMyMission() {
  const me = myPlayer();
  game.miss = game.cfg.miss ? (me ? { [me.id]: NET.myMission } : {}) : null;
}
function forgetSecrets() {
  sealed.clear();
  Object.assign(NET, { lastSecrets: '', secretBox: '', myMission: null });
}
