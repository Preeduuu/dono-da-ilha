// =====================================================================
// SALA NO FIREBASE (Realtime Database)
//    salas/<sala>/<aparelho> = { p: presença em JSON, t: hora do servidor }
//    Quem pode ler e escrever está em firebase/database.rules.json. Cada
//    aparelho entra com uma conta anônima e só mexe no próprio espaço.
//    O código do Firebase só é baixado quando alguém abre o online.
// =====================================================================
const FIREBASE_SDK = 'https://www.gstatic.com/firebasejs/13.5.1/';
const FIREBASE_JOIN_MS = 20000;
/** O Firebase espera cada vez mais para tentar de novo, até 5 minutos. Aqui ele tenta pelo menos neste ritmo. */
const RECONNECT_MS = 15000;
/** Esperas entre uma tentativa e outra quando a internet corta a conexão. */
const RETRY_WAITS_MS = [200, 400, 800, 1500, 2500, 4000];

/** Repete a tarefa se a falha for de internet. Recusa do Firebase (outro código de erro) não adianta repetir. */
async function insist(task) {
  for (let tries = 0; ; tries++) {
    try {
      return await task();
    } catch (error) {
      const refused = error.code && error.code !== 'auth/network-request-failed';
      if (refused || tries >= RETRY_WAITS_MS.length) throw error;
      await new Promise((resolve) => setTimeout(resolve, RETRY_WAITS_MS[tries]));
    }
  }
}
/** Deixa o arquivo guardado no navegador. O import() não serve para tentar de novo: o Chrome repete a primeira falha. */
const cacheFile = (url) =>
  insist(async () => {
    const answer = await fetch(url);
    if (!answer.ok) throw new Error('HTTP ' + answer.status);
    await answer.arrayBuffer();
    return url;
  });

let firebasePromise = null;
/** Baixa o Firebase e devolve só as funções que a sala usa. */
function loadFirebase() {
  if (!firebasePromise)
    firebasePromise = Promise.all(
      ['app', 'auth', 'database'].map((part) => cacheFile(`${FIREBASE_SDK}firebase-${part}.js`)),
    )
      .then((urls) => Promise.all(urls.map((url) => import(url))))
      .then(([app, auth, database]) => {
        // Depois de uma queda, o Firebase trocaria o WebSocket por um caminho que a CSP bloqueia, e gravaria
        // essa escolha no aparelho: ele não entraria mais em sala nenhuma.
        database.forceWebSockets();
        return { ...app, ...auth, ...database };
      });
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
    const db = (this.db = sdk.getDatabase(this.project));
    try {
      this.user = (await insist(() => sdk.signInAnonymously(auth))).user;
    } catch (error) {
      sdk.deleteApp(this.project).catch(() => {});
      throw error;
    }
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
    clearInterval(this.reconnecting);
    if (!connected) {
      this.reconnecting = setInterval(() => this.reconnect(), RECONNECT_MS);
      return this.setOnline(false);
    }
    // Primeiro combina a saída, depois aparece: se a internet cair, o Firebase tira este aparelho da sala.
    await this.sdk
      .onDisconnect(this.seat)
      .remove()
      .catch(() => {});
    this.setOnline(true);
    this.queueSend();
  }

  reconnect() {
    this.sdk.goOffline(this.db);
    this.sdk.goOnline(this.db);
  }

  async send(presence) {
    await this.sdk.set(this.seat, { p: JSON.stringify(presence), t: this.sdk.serverTimestamp() });
    return true;
  }

  close() {
    const { sdk } = this;
    clearInterval(this.reconnecting);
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
