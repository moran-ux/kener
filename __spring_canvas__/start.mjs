import { spawn } from "node:child_process";
import net from "node:net";

// Minimal in-memory RESP server so the app's ioredis cache works without a real Redis.
const store = new Map();
function parse(buf) {
  const cmds = [];
  let pos = 0;
  while (pos < buf.length) {
    if (buf[pos] !== 42) break; // '*'
    let e = buf.indexOf("\r\n", pos);
    if (e < 0) break;
    const n = parseInt(buf.toString("utf8", pos + 1, e), 10);
    let p = e + 2;
    const args = [];
    let ok = true;
    for (let i = 0; i < n; i++) {
      const e2 = buf.indexOf("\r\n", p);
      if (e2 < 0) { ok = false; break; }
      const len = parseInt(buf.toString("utf8", p + 1, e2), 10);
      if (e2 + 2 + len + 2 > buf.length) { ok = false; break; }
      args.push(buf.toString("utf8", e2 + 2, e2 + 2 + len));
      p = e2 + 2 + len + 2;
    }
    if (!ok) break;
    cmds.push(args);
    pos = p;
  }
  return [cmds, buf.subarray(pos)];
}
const bulk = (s) => (s === null || s === undefined ? "$-1\r\n" : `$${Buffer.byteLength(s)}\r\n${s}\r\n`);
function run(a) {
  const c = a[0].toUpperCase();
  const now = Date.now();
  switch (c) {
    case "PING": return "+PONG\r\n";
    case "INFO": return bulk("# Server\r\nredis_version:7.0.0\r\nloading:0\r\n");
    case "GET": { const v = store.get(a[1]); if (!v || (v.exp && v.exp < now)) return "$-1\r\n"; return bulk(v.val); }
    case "SET": {
      let exp = 0;
      for (let i = 3; i < a.length; i++) if (a[i].toUpperCase() === "EX") exp = now + Number(a[i + 1]) * 1000;
      store.set(a[1], { val: a[2], exp });
      return "+OK\r\n";
    }
    case "DEL": { let n = 0; for (const k of a.slice(1)) if (store.delete(k)) n++; return `:${n}\r\n`; }
    case "EXISTS": return `:${store.has(a[1]) ? 1 : 0}\r\n`;
    case "KEYS": return "*0\r\n";
    case "SCAN": return "*2\r\n$1\r\n0\r\n*0\r\n";
    case "INCR": { const v = store.get(a[1]); const n = Number(v?.val ?? 0) + 1; store.set(a[1], { val: String(n), exp: 0 }); return `:${n}\r\n`; }
    case "EXPIRE": case "PEXPIRE": case "PUBLISH": case "LPUSH": case "RPUSH": case "SADD": case "ZADD": case "HSET": return ":1\r\n";
    case "SUBSCRIBE": return "+OK\r\n";
    default: return "+OK\r\n";
  }
}
const server = net.createServer((sock) => {
  let pending = Buffer.alloc(0);
  sock.on("data", (d) => {
    pending = Buffer.concat([pending, d]);
    const [cmds, rest] = parse(pending);
    pending = rest;
    for (const c of cmds) sock.write(run(c));
  });
  sock.on("error", () => {});
});
await new Promise((r) => server.listen(6390, "127.0.0.1", r));

const env = { ...process.env, KENER_SECRET_KEY: "spring-preview-placeholder-secret-0123456789abcdef", ORIGIN: "http://localhost:5173", REDIS_URL: "redis://127.0.0.1:6390" };
const p = spawn(process.execPath, ["node_modules/vite/bin/vite.js", "dev", "--port", "5173"], { stdio: "inherit", env });
p.on("exit", (c) => process.exit(c ?? 0));
process.on("SIGTERM", () => { p.kill("SIGTERM"); process.exit(0); });
