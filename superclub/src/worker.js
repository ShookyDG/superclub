// Superclub : serveur de salon (Cloudflare Worker + Durable Object).
// Un salon = un Durable Object (nom = code à 4 caractères). Il relaie la "présence"
// de chaque joueur et garde le dernier état de partie publié par l'hôte.
export class Room {
  constructor() {
    this.conns = new Map();
    this.doc = null;
  }
  async fetch(req) {
    if (req.headers.get("Upgrade") !== "websocket") return new Response("WebSocket attendu", { status: 426 });
    const pair = new WebSocketPair();
    const [client, ws] = [pair[0], pair[1]];
    ws.accept();
    const id = crypto.randomUUID().slice(0, 8);
    const me = { ws, p: {} };
    this.conns.set(id, me);
    ws.send(JSON.stringify({ t: "hello", id }));
    if (this.doc) ws.send(JSON.stringify({ t: "doc", s: this.doc }));
    this.peers();
    ws.addEventListener("message", (e) => {
      let m;
      try { m = JSON.parse(e.data); } catch { return; }
      if (m.t === "presence" && m.p && typeof m.p === "object") {
        if (JSON.stringify(m.p).length > 8000) return;
        const patch = { ...m.p };
        // un seul hôte par salon : le premier arrivé
        if (patch.role === "host" && [...this.conns].some(([k, v]) => k !== id && v.p.role === "host")) delete patch.role;
        for (const k of Object.keys(patch)) {
          if (patch[k] === null) delete me.p[k];
          else me.p[k] = patch[k];
        }
        this.peers();
      } else if (m.t === "set" && typeof m.s === "string" && m.s.length < 400000 && me.p.role === "host") {
        this.doc = m.s;
        this.send({ t: "doc", s: m.s }, id);
      }
    });
    const bye = () => { this.conns.delete(id); this.peers(); };
    ws.addEventListener("close", bye);
    ws.addEventListener("error", bye);
    return new Response(null, { status: 101, webSocket: client });
  }
  peers() {
    this.send({ t: "peers", peers: [...this.conns].map(([peer, v]) => ({ peer, presence: v.p })) });
  }
  send(msg, except) {
    const d = JSON.stringify(msg);
    for (const [id, v] of this.conns) if (id !== except) { try { v.ws.send(d); } catch {} }
  }
}

export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (u.pathname === "/ws") {
      const code = (u.searchParams.get("room") || "").toLowerCase();
      if (!/^[a-z0-9]{4}$/.test(code)) return new Response("code invalide", { status: 400 });
      return env.ROOM.get(env.ROOM.idFromName(code)).fetch(req);
    }
    return env.ASSETS.fetch(req);
  },
};
