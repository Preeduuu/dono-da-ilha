// =====================================================================
// SALA NO FIREBASE (Realtime Database)
//    salas/<sala>/<aparelho> = { p: presença em JSON, t: hora do servidor }
//    Quem pode ler e escrever está em firebase/database.rules.json. Cada
//    aparelho entra com uma conta anônima e só mexe no próprio espaço.
//    O código do Firebase só é baixado quando alguém abre o online.
// =====================================================================
const FIREBASE_SDK = 'https://www.gstatic.com/firebasejs/13.5.1/';
const FIREBASE_JOIN_MS = 15000;

let firebasePromise = null;
/** Baixa o Firebase e devolve só as funções que a sala usa. */
function loadFirebase() {
  if (!firebasePromise)
    firebasePromise = Promise.all(
      ['app', 'auth', 'database'].map((part) => import(`${FIREBASE_SDK}firebase-${part}.js`)),
    ).then(([app, auth, database]) => ({ ...app, ...auth, ...database }));
  firebasePromise.catch(() => (firebasePromise = null)); // sem internet: a próxima tentativa baixa de novo
  return firebasePromise;
}

const readPresence = (text) => {
  try {
    const value = JSON.parse(text);
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  } catch (e) {
    return {};
  }
};

class FirebaseRoom extends BaseRoom {
  constructor(name, sdk) {
    super();
    this.name = name;
    this.sdk = sdk;
    this.privatePresence = false; // todos leem tudo: as missões vão criptografadas (secrets.js)
    this.stops = [];
  }

  async open() {
    const { sdk } = this;
    // Conta nova a cada entrada, só na memória: duas abas nunca viram o mesmo aparelho.
    this.project = sdk.initializeApp(FIREBASE_CONFIG, randomId());
    const auth = sdk.initializeAuth(this.project, { persistence: sdk.inMemoryPersistence });
    const db = sdk.getDatabase(this.project);
    this.user = (await sdk.signInAnonymously(auth)).user;
    this.me = this.user.uid;
    this.seat = sdk.ref(db, `salas/${this.name}/${this.me}`);
    await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => fail(new Error('O Firebase não respondeu')), FIREBASE_JOIN_MS);
      const fail = (error) => {
        clearTimeout(timeout);
        this.leave();
        reject(error);
      };
      this.stops.push(
        sdk.onValue(sdk.ref(db, '.info/connected'), (snap) => this.connectionChanged(snap.val() === true)),
        sdk.onValue(
          sdk.ref(db, `salas/${this.name}`),
          (snap) => {
            const seats = snap.val() || {};
            // A limpeza de uma queda antiga pode apagar este aparelho depois que ele já voltou.
            if (!seats[this.me]) return this.queueSend();
            this.receive(
              Object.entries(seats).map(([peer, seat]) => ({
                peer,
                presence: readPresence(seat?.p),
                updatedAt: Number(seat?.t) || 0,
              })),
            );
            clearTimeout(timeout);
            resolve();
          },
          fail,
        ),
      );
    });
    addEventListener('pagehide', () => this.leave());
    return this;
  }

  async connectionChanged(connected) {
    if (this.closed) return;
    if (!connected) return this.setOnline(false);
    // Primeiro combina a saída, depois aparece: se a internet cair, o Firebase tira este aparelho da sala.
    await this.sdk
      .onDisconnect(this.seat)
      .remove()
      .catch(() => {});
    this.setOnline(true);
    this.queueSend();
  }

  async send(presence) {
    await this.sdk.set(this.seat, { p: JSON.stringify(presence), t: this.sdk.serverTimestamp() });
    return true;
  }

  close() {
    const { sdk } = this;
    this.stops.forEach((stop) => stop());
    // Sai da sala, apaga a conta anônima e fecha a conexão: o plano grátis aceita poucas ao mesmo tempo.
    sdk
      .remove(this.seat)
      .then(() => this.user.delete())
      .catch(() => {})
      .then(() => sdk.deleteApp(this.project))
      .catch(() => {});
  }
}

const firebaseRooms = {
  join: async (name) => new FirebaseRoom(roomSlug(name), await loadFirebase()).open(),
};
