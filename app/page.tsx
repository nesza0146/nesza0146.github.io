"use client";
import Image from "next/image";
import { useState, useEffect, useRef, useCallback, type CSSProperties } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Play, Pause, SkipForward, SkipBack,
  Check,
  Copy,
  Sword,
  Snowflake,
  Gamepad2,
  Star,
} from "lucide-react";
import {
  siDiscord,
  siGithub,
  siTelegram,
  siYoutube,
  siSpotify,
  siSteam,
  siInstagram,
  siTiktok,
  siX,
} from "simple-icons";
import { profile as p } from "../config";
import { usePresence } from "./presence";
import { Clock, Views, Track, Elapsed } from "./widgets";
const icons = {
  Discord: siDiscord,
  GitHub: siGithub,
  Telegram: siTelegram,
  YouTube: siYoutube,
  Spotify: siSpotify,
  Steam: siSteam,
  Instagram: siInstagram,
  TikTok: siTiktok,
  X: siX,
};
function Profile() {
  const d = usePresence(),
    u = d?.discord_user;
  const name =
    p.displayName ||
    u?.global_name ||
    u?.display_name ||
    u?.username ||
    p.meta.title;
  const handle = p.username || u?.username;
  const [copy, setCopy] = useState("");
  useEffect(() => {
    document.title = handle ? name + " · @" + handle : name;
  }, [name, handle]);
  const custom = d?.activities.find((a) => a.type === 4)?.state;
  const acts = d?.activities.filter(
    (a) => a.type !== 4 && a.name !== "Spotify",
  );
  const avatar = u?.avatar
    ? "https://cdn.discordapp.com/avatars/" +
      u.id +
      "/" +
      u.avatar +
      (u.avatar.startsWith("a_") ? ".gif" : ".webp") +
      "?size=256"
    : p.meta.icon;
  return (
    <>
      <header className="flex items-center gap-5">
        <div className="relative shrink-0">
          <img
            className="avatar"
            alt=""
            src={avatar}
            onError={(e) => (e.currentTarget.src = p.meta.icon)}
          />
          {d?.discord_status && (
            <i
              className={"status " + d.discord_status}
              title={
                d.discord_status === "dnd" ? "Do not disturb" : d.discord_status
              }
            />
          )}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="truncate">{name}</h1>
            {p.badges.map((b) => {
              const Icon =
                b.icon === "sword"
                  ? Sword
                  : b.icon === "snow"
                    ? Snowflake
                    : Star;
              return (
                <span
                  key={b.label}
                  className="tip badge"
                  tabIndex={0}
                  data-tip={b.label}
                  aria-label={b.label}
                >
                  <Icon size={16} />
                </span>
              );
            })}
          </div>
          <div className="handle flex items-center gap-2 h-6">
            {handle && (
              <>
                <span className="truncate">@{handle}</span>
                {u && (
                  <button
                    className="tip"
                    aria-label="Copy Discord username"
                    data-tip={copy || "Copy Discord username"}
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(u.username);
                        setCopy("Copied");
                      } catch {
                        setCopy("Copy unavailable");
                      }
                      setTimeout(() => setCopy(""), 1600);
                    }}
                  >
                    {copy === "Copied" ? (
                      <Check size={14} />
                    ) : (
                      <Copy size={14} />
                    )}
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </header>
      {p.bio && <p>{p.bio}<br /><a href="/pc-check/" style={{ textDecoration: "underline" }}>pc-check</a>{" · "}<a href="/minecraft-tool/" style={{ textDecoration: "underline" }}>minecraft-tool</a></p>}
      {custom && <p className="italic opacity-75">{custom}</p>}
      {acts?.map((a, i) => {
        const asset = a.assets?.large_image || a.assets?.small_image;
        const art = asset?.startsWith("mp:external/")
          ? "https://media.discordapp.net/" + asset.slice(3)
          : asset && a.application_id
            ? "https://cdn.discordapp.com/app-assets/" +
              a.application_id +
              "/" +
              asset +
              ".png"
            : "";
        return (
          <div className="activity" key={i}>
            {art ? <img alt="" src={art} loading="lazy" /> : <Gamepad2 />}
            <div className="min-w-0">
              <strong>
                {
                  [
                    "Playing",
                    "Streaming",
                    "Listening to",
                    "Watching",
                    "",
                    "Competing in",
                  ][a.type]
                }{" "}
                {a.name}
              </strong>
              <span>{[a.details, a.state].filter(Boolean).join(" · ")}</span>
              {a.timestamps?.start && <Elapsed start={a.timestamps.start} />}
            </div>
          </div>
        );
      })}
      {d?.listening_to_spotify && d.spotify && <Track song={d.spotify} />}
      <nav
        className="flex justify-center flex-wrap gap-3"
        aria-label="Social profiles"
      >
        {Object.entries(p.socials).map(
          ([label, url]) =>
            url && (
              <a
                key={label}
                href={url}
                target="_blank"
                rel="noreferrer"
                className="tip"
                data-tip={label}
                aria-label={label}
              >
                <svg viewBox="0 0 24 24" fill="currentColor" width="21">
                  <path d={icons[label as keyof typeof icons].path} />
                </svg>
              </a>
            ),
        )}
      </nav>
      <footer className="flex items-center">
        {p.counter && !process.env.NEXT_PUBLIC_STATIC && <Views />}
        {p.clock && <Clock />}
      </footer>
    </>
  );
}
const songs = [
  "CHIMEK - TOP OF THE TOP.mp3",
  "Internetowe Wybryki.mp3",
  "og pila - bluetooth.mp3",
];

export default function Page() {
  const audio = useRef<HTMLAudioElement>(null);
  const [track, setTrack] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const volume = useRef(0.45);

  const playSong = useCallback((index: number) => {
    const player = audio.current;
    if (!player) return;
    const url = "/audio/" + encodeURIComponent(songs[index]);
    if (player.getAttribute("src") !== url || player.error) player.src = url;
    player.volume = volume.current;
    setTrack(index);
    setFailed(false);
    player.play().catch((error) => {
      if (error.name !== "AbortError" && player.getAttribute("src") === url)
        setFailed(true);
    });
  }, []);

  function skip(direction: number) {
    playSong((track + direction + songs.length) % songs.length);
  }

  const [entered, enter] = useState(false);
  const [reduce, setReduce] = useState(!p.animations);
  useEffect(() => {
    try {
      enter(sessionStorage.entered === "yes" || !p.entrance);
    } catch {
      enter(!p.entrance);
    }
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    function update() {
      setReduce(media.matches || !p.animations);
    }
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  const start = useCallback(() => {
    playSong(0);
    enter(true);
    try {
      sessionStorage.entered = "yes";
    } catch {}
  }, [playSong]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (!entered && !e.repeat && ["Enter", " "].includes(e.key)) {
        e.preventDefault();
        start();
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [entered, start]);
  return (
    <main
      className={reduce ? "still" : ""}
      style={
        {
          "--accent": p.accent,
          "--glass": p.opacity,
          "--blur": p.blur + "px",
          "--radius": p.radius + "px",
        } as CSSProperties
      }
      onPointerMove={(e) => {
        if (p.cursor && !reduce && e.pointerType === "mouse")
          e.currentTarget.style.setProperty(
            "--point",
            e.clientX + "px " + e.clientY + "px",
          );
      }}
    >
      <div className="fixed inset-0 overflow-hidden" aria-hidden="true">
        <div
          className="profile-background"
          style={{ backgroundImage: `url(${p.animations ? p.background : p.poster})` }}
        />
      </div>
      <div
        className="fixed inset-0"
        style={{ background: "rgba(4,11,21," + p.darkness + ")" }}
      />
      {p.cursor && <div className="cursor" />}
      {p.snow && !reduce && (
        <div className="snow" aria-hidden>
          {Array.from({ length: 28 }, (_, i) => (
            <i
              key={i}
              style={{
                left: ((i * 37) % 100) + "%",
                animationDuration: 12 + (i % 11) + "s",
                animationDelay: -i * 3.1 + "s",
              }}
            />
          ))}
        </div>
      )}
      <AnimatePresence>
        {!entered && (
          <motion.button
            key="gate"
            className="gate"
            exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.45 }}
            onClick={start}
          >
            <span>{p.entrance}</span>
          </motion.button>
        )}
      </AnimatePresence>
      {entered && (
        <a className="vorthub" href="https://vorthub.pl/">
          <Image
            src={p.animations ? "/vorthub.gif" : "/vorthub.png"}
            alt="VortHub"
            width={220}
            height={236}
            unoptimized
          />
        </a>
      )}
      <motion.article
        inert={!entered}
        initial={false}
        animate={{ opacity: entered ? 1 : 0, y: entered ? 0 : 10 }}
        transition={{ duration: reduce ? 0 : 0.55 }}
      >
        <Profile />
      </motion.article>
      <audio
        ref={audio}
        onPlaying={() => { setPlaying(true); setFailed(false); }}
        onPause={() => setPlaying(false)}
        onEnded={() => skip(1)}
        onError={() => { setPlaying(false); setFailed(true); }}
      />
      {entered && (
        <div className="sound z-10 max-w-[calc(100vw-36px)]" role="group" aria-label="Music">
          <button aria-label="Previous track" onClick={() => skip(-1)}>
            <SkipBack size={16} />
          </button>
          <button
            aria-label={playing ? "Pause" : "Play"}
            onClick={() => playing ? audio.current?.pause() : playSong(track)}
          >
            {playing ? <Pause size={18} /> : <Play size={18} />}
          </button>
          <button aria-label="Next track" onClick={() => skip(1)}>
            <SkipForward size={16} />
          </button>
          <span className="truncate text-xs" aria-live="polite" title={songs[track]}>
            {failed ? "Press play to retry" : songs[track].slice(0, -4)}
          </span>
          <input
            aria-label="Volume"
            type="range" min="0" max="1" step="0.01"
            defaultValue={0.45}
            onChange={(e) => {
              volume.current = e.currentTarget.valueAsNumber;
              if (audio.current) audio.current.volume = volume.current;
            }}
          />
        </div>
      )}
    </main>
  );
}
