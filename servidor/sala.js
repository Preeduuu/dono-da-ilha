// Sala do servidor (no PC ou na hospedagem): imita a "room" do Claude.
// O jogo procura window.__mockRoom antes de usar a sala do Claude ou a do Firebase.
(() => {
  const JOIN_TIMEOUT_MS = 15000;
  const REOPEN_MS = 2000;
  const KEEP_AWAKE_MS = 4 * 60 * 1000;

  /** Segredo deste aparelho na sala. O servidor só mostra aos outros um id derivado dele. */
  const newSecret = () =>
    Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');

  class ServerRoom extends BaseRoom {
    constructor(name) {
      super();
      this.privatePresence = true; // o servidor entrega "priv" só ao dono (js/online/secrets.js)
      this.query = new URLSearchParams({ room: name, key: newSecret() });
    }

    /** Abre o canal com o servidor e espera a primeira lista de aparelhos. */
    open() {
      return new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
          this.leave();
          reject(new Error('O servidor da sala não respondeu'));
        }, JOIN_TIMEOUT_MS);

        this.connect(() => {
          clearTimeout(timeout);
          resolve(this);
        });
        this.awake = setInterval(() => this.queueSend(), KEEP_AWAKE_MS);
        addEventListener('pagehide', () => this.leave());
      });
    }

    connect(ready) {
      const stream = (this.stream = new EventSource('/sala/events?' + this.query));
      stream.addEventListener('you', (e) => {
        this.me = JSON.parse(e.data).peer;
        this.setOnline(true);
        this.queueSend(); // reconectou: manda a presença de novo
      });
      stream.onmessage = (e) => {
        this.receive(JSON.parse(e.data).peers);
        ready();
      };
      stream.onerror = () => {
        this.setOnline(false);
        // Queda de rede o navegador refaz sozinho; resposta de erro (servidor reiniciando) ele desiste.
        if (stream.readyState === EventSource.CLOSED)
          setTimeout(() => {
            if (!this.closed && this.stream === stream) this.connect(ready);
          }, REOPEN_MS);
      };
    }

    async send(presence) {
      const res = await fetch('/sala/presence?' + this.query, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(presence),
      });
      return res.ok;
    }

    close() {
      clearInterval(this.awake);
      this.stream.close();
      navigator.sendBeacon('/sala/leave?' + this.query);
    }
  }

  window.__mockRoom = () => ({ join: (name) => new ServerRoom(roomSlug(name)).open() });
})();
