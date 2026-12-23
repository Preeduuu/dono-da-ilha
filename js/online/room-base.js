// =====================================================================
// SALA: o que é igual em qualquer servidor.
//    Imita a "room" do Claude: cada aparelho publica a própria presença e
//    vê a dos outros. Quem herda só precisa saber enviar e fechar:
//      send(presence) -> true se chegou     close()
//    Usada por firebase-room.js e servidor/sala.js.
// =====================================================================
const ROOM_RETRY_MS = 400;
class BaseRoom {
  constructor() {
    this.me = null;
    this.presenceData = {};
    this.snapshot = [];
    this.peerListeners = new Set();
    this.connectionListeners = new Set();
    this.online = false;
    this.closed = false;
    this.sending = false;
    this.dirty = false;
  }

  /** Recebe a lista completa de aparelhos: [{ peer, presence, updatedAt }]. */
  receive(list) {
    const before = new Set(this.snapshot.map((p) => p.peer));
    this.snapshot = list.map(({ peer, presence, updatedAt }) => {
      const isMe = peer === this.me;
      return Object.freeze({
        peer,
        isMe,
        sameTab: isMe,
        kind: 'viewer',
        guest: false,
        presence: isMe ? this.presenceData : presence,
        updatedAt,
      });
    });
    this.notify(this.snapshot.filter((p) => !before.has(p.peer)));
  }

  notify(joined = []) {
    const change = { peers: this.snapshot, joined, left: [], updated: this.snapshot };
    setTimeout(() => this.peerListeners.forEach((listener) => listener(change)), 0);
  }

  setOnline(value) {
    if (this.online === value) return;
    this.online = value;
    this.connectionListeners.forEach((listener) => listener(value));
  }

  /** Um envio por vez e sempre o estado mais novo: um pacote atrasado nunca apaga o seguinte. */
  async queueSend() {
    this.dirty = true;
    if (this.sending) return;
    this.sending = true;
    while (this.dirty && this.online && !this.closed) {
      this.dirty = false;
      const ok = await this.send(this.presenceData).catch(() => false);
      if (!ok) {
        this.dirty = true;
        await new Promise((r) => setTimeout(r, ROOM_RETRY_MS));
      }
    }
    this.sending = false;
  }

  async presence(patch) {
    const next = { ...this.presenceData, ...patch };
    for (const key in next) if (next[key] === null) delete next[key];
    this.presenceData = next;
    this.snapshot = this.snapshot.map((p) => (p.isMe ? Object.freeze({ ...p, presence: next }) : p));
    this.notify();
    this.queueSend();
  }

  peers() {
    return this.snapshot;
  }

  connected() {
    return this.online;
  }

  onPeers(listener) {
    this.peerListeners.add(listener);
    setTimeout(() => listener({ peers: this.snapshot, joined: this.snapshot, left: [], updated: [] }), 0);
    return () => this.peerListeners.delete(listener);
  }

  onConnection(listener) {
    this.connectionListeners.add(listener);
    setTimeout(() => listener(this.online), 0);
    return () => this.connectionListeners.delete(listener);
  }

  async leave() {
    if (this.closed) return;
    this.closed = true;
    this.close();
  }
}

const roomSlug = (name) =>
  String(name)
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '')
    .slice(0, 40);
