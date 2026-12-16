import { useEffect, useState } from "react";
import { Eye, ArrowUpRight, Clock3 } from "lucide-react";
import type { Song } from "./presence";
function useNow() {
  const [now, set] = useState(0);
  useEffect(() => {
    set(Date.now());
    const t = setInterval(() => set(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  return now;
}
const time = (s: number) =>
  Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
export function Elapsed({ start }: { start: number }) {
  const now = useNow(),
    s = Math.max(0, (now - start) / 1000);
  return now ? (
    <small>
      {s >= 3600 ? Math.floor(s / 3600) + ":" : ""}
      {time(s % 3600).padStart(5, "0")} elapsed
    </small>
  ) : null;
}
export function Track({ song: s }: { song: Song }) {
  const now = useNow(),
    start = s.timestamps?.start,
    end = s.timestamps?.end;
  if (!(end > start) || now >= end || !s.song) return null;
  const elapsed = Math.max(0, now - start);
  return (
    <a
      className="activity"
      href={"https://open.spotify.com/track/" + encodeURIComponent(s.track_id)}
      target="_blank"
      rel="noreferrer"
    >
      {s.album_art_url && <img src={s.album_art_url} alt="" loading="lazy" />}
      <div className="flex-1 min-w-0">
        <strong>{s.song}</strong>
        <span>{s.artist}</span>
        <div className="flex gap-2 items-center tabular-nums text-[10px]">
          {time(elapsed / 1000)}
          <progress
            value={elapsed}
            max={end - start}
            className="flex-1 min-w-0"
          />
          {time((end - start) / 1000)}
        </div>
      </div>
      <ArrowUpRight size={15} />
    </a>
  );
}
let pending: Promise<number> | undefined;
export function Views() {
  const [count, set] = useState<number>();
  useEffect(() => {
    pending ??= fetch("/api/views", {
      method: "POST",
      headers: { "X-Profile": "visit" },
    })
      .then((r) => r.json())
      .then((d) => d.total);
    pending.then(set).catch(() => {
      pending = undefined;
    });
  }, []);
  return typeof count === "number" ? (
    <span title={count + " views"}>
      <Eye size={15} />
      {Intl.NumberFormat("en", {
        notation: "compact",
        maximumFractionDigits: 1,
      }).format(count)}
    </span>
  ) : null;
}
const polish = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Warsaw",
  hour: "2-digit",
  minute: "2-digit",
});
export function Clock() {
  const now = useNow();
  return (
    <span className="ml-auto">
      <Clock3 size={13} />
      Warsaw · {now ? polish.format(now) : "--:--"}
    </span>
  );
}
