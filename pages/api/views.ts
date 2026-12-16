import type { NextApiRequest, NextApiResponse } from "next";
import { DatabaseSync } from "node:sqlite";
import { createHmac, randomUUID, randomBytes } from "node:crypto";
import { mkdirSync } from "node:fs";
import { isIP } from "node:net";
let db: DatabaseSync;
function database() {
  if (!db) {
    const dir = process.env.DATA_DIR || "data";
    mkdirSync(dir, { recursive: true });
    const sql = new DatabaseSync(dir + "/views.sqlite");
    sql.exec(`PRAGMA busy_timeout=3000;
PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS stats(id INTEGER PRIMARY KEY,total INTEGER,salt TEXT);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, expires INTEGER);
CREATE INDEX IF NOT EXISTS expiry ON sessions(expires);
CREATE TABLE IF NOT EXISTS limits(ip TEXT PRIMARY KEY, bucket INTEGER, hits INTEGER);`);
    sql
      .prepare("INSERT OR IGNORE INTO stats VALUES(1,0,?)")
      .run(randomBytes(32).toString("hex"));
    db = sql;
  }
  return db;
}
export default function views(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).end();
  const origin = req.headers.origin;
  if (
    req.headers["x-profile"] !== "visit" ||
    !origin ||
    origin !== (process.env.SITE_ORIGIN || "http://" + req.headers.host)
  )
    return res.status(403).end();
  const ip =
    process.env.TRUST_PROXY === "1"
      ? String(req.headers["x-real-ip"] || "")
      : req.socket.remoteAddress;
  if (!ip || !isIP(ip)) return res.status(400).end();
  try {
    const sql = database();
    const now = Date.now(),
      bucket = Math.floor(now / 60000);
    const { salt } = sql.prepare("SELECT salt FROM stats").get() as {
      salt: string;
    };
    const hash = (s: string) =>
      createHmac("sha256", salt).update(s).digest("hex");
    sql.exec("BEGIN IMMEDIATE");
    try {
      sql.prepare("DELETE FROM sessions WHERE expires<?").run(now);
      sql.prepare("DELETE FROM limits WHERE bucket<?").run(bucket);
      const { hits } = sql
        .prepare(
          "INSERT INTO limits VALUES(?,?,1) ON CONFLICT(ip) DO UPDATE SET hits=hits+1 RETURNING hits",
        )
        .get(hash(ip), bucket) as { hits: number };
      const cookie = req.cookies.visit || "";
      const known =
        cookie.length === 36 &&
        sql.prepare("SELECT 1 FROM sessions WHERE token=?").get(hash(cookie));
      if (hits > 60 || (!known && hits > 10)) {
        sql.exec("COMMIT");
        res.setHeader("Retry-After", "60");
        return res.status(429).end();
      }
      const token = known ? cookie : randomUUID();
      sql
        .prepare("INSERT OR REPLACE INTO sessions VALUES(?,?)")
        .run(hash(token), now + 86400000);
      if (!known) {
        sql.exec("UPDATE stats SET total=total+1");
        res.setHeader(
          "Set-Cookie",
          "visit=" +
            token +
            "; Path=/; HttpOnly; SameSite=Lax" +
            (origin.startsWith("https:") ? "; Secure" : ""),
        );
      }
      const result = sql.prepare("SELECT total FROM stats").get();
      sql.exec("COMMIT");
      return res.json(result);
    } catch (e) {
      sql.exec("ROLLBACK");
      throw e;
    }
  } catch {
    res.status(503).end();
  }
}
