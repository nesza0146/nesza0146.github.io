import { useEffect, useState } from "react";
import { profile } from "../config";
type Activity = {
  name: string;
  type: number;
  state?: string;
  details?: string;
  application_id?: string;
  assets?: { large_image?: string; small_image?: string };
  timestamps?: { start: number };
};
export type Song = {
  album_art_url: string;
  song: string;
  artist: string;
  track_id: string;
  timestamps: { start: number; end: number };
};
type Presence = {
  discord_user: {
    id: string;
    username: string;
    global_name?: string;
    display_name?: string;
    avatar?: string;
  };
  discord_status: string;
  activities: Activity[];
  listening_to_spotify: boolean;
  spotify?: Song;
};
export function usePresence() {
  const [data, set] = useState<Presence>();
  useEffect(() => {
    const id = profile.discordId;
    let active = true,
      ws: WebSocket | undefined,
      retry = 0,
      beat = 0,
      watch = 0,
      attempt = 0,
      last = 0;
    function accept(d: Presence) {
      if (!active || d?.discord_user?.id !== id || !d.discord_user.username)
        return;
      last = Date.now();
      set({
        ...d,
        activities: Array.isArray(d.activities) ? d.activities : [],
      });
    }
    async function poll() {
      const start = Date.now();
      try {
        const r = await fetch("https://api.lanyard.rest/v1/users/" + id, {
          cache: "no-store",
          signal: AbortSignal.timeout(8000),
        });
        const j = await r.json();
        if (j.success && last < start) accept(j.data);
      } catch {}
      if (active && Date.now() - last > 90000) set(undefined);
    }
    function connect() {
      if (!active) return;
      poll();
      try {
        const socket = (ws = new WebSocket("wss://api.lanyard.rest/socket"));
        watch = window.setTimeout(() => socket.close(), 12000);
        socket.onmessage = (e) => {
          try {
            const { op, d, t } = JSON.parse(e.data);
            if (op === 1) {
              const ms = Number(d.heartbeat_interval);
              if (!(ms >= 1000 && ms <= 120000)) return socket.close();
              socket.send(
                JSON.stringify({ op: 2, d: { subscribe_to_id: id } }),
              );
              clearInterval(beat);
              beat = window.setInterval(() => {
                if (socket.readyState === 1)
                  socket.send(JSON.stringify({ op: 3 }));
              }, ms);
            }
            if (op === 0 && ["INIT_STATE", "PRESENCE_UPDATE"].includes(t)) {
              clearTimeout(watch);
              attempt = 0;
              accept(d);
            }
          } catch {
            socket.close();
          }
        };
        socket.onerror = () => socket.close();
        socket.onclose = reconnect;
      } catch {
        reconnect();
      }
    }
    function reconnect() {
      clearInterval(beat);
      clearTimeout(watch);
      if (active)
        retry = window.setTimeout(
          connect,
          Math.min(30000, 1000 * 2 ** attempt++) + Math.random() * 500,
        );
    }
    connect();
    const sync = setInterval(poll, 60000);
    return () => {
      active = false;
      clearInterval(sync);
      clearInterval(beat);
      clearTimeout(watch);
      clearTimeout(retry);
      ws?.close();
    };
  }, []);
  return data;
}
