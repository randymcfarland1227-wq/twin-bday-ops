/**
 * The page's song. A YouTube link or a direct audio file link.
 * Phones only allow sound after a tap, so play() must be called from a tap handler.
 */

let player = null;
let ytReady = false;
let ytLoading = false;
let audio = null;
let current = null;
let playing = false;
let wantPlay = false;
const listeners = new Set();

function emit() {
  listeners.forEach((fn) => fn({ playing, song: current }));
}

export function onChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function isPlaying() {
  return playing;
}

/** Work out what kind of link it is. Returns null when it can't be played here. */
export function parseSong(url) {
  const raw = String(url || "").trim();
  if (!raw) return null;
  let u;
  try {
    u = new URL(raw);
  } catch {
    return { kind: "bad" };
  }
  if (u.protocol !== "https:") return { kind: "bad" };
  const host = u.hostname.replace(/^www\.|^m\.|^music\./, "");
  const t = u.searchParams.get("t") || u.searchParams.get("start") || "";
  const start = /^\d+$/.test(t) ? Number(t) : parseTime(t);
  if (host === "youtu.be") {
    const id = u.pathname.slice(1).split("/")[0];
    return /^[\w-]{11}$/.test(id) ? { kind: "youtube", id, start } : { kind: "bad" };
  }
  if (host === "youtube.com") {
    const id = u.searchParams.get("v") || (u.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]{11})/) || [])[1];
    return id && /^[\w-]{11}$/.test(id) ? { kind: "youtube", id, start } : { kind: "bad" };
  }
  if (/spotify\.com$|music\.apple\.com$|apple\.com$|soundcloud\.com$/.test(host)) return { kind: "unsupported", host };
  if (/\.(mp3|m4a|aac|ogg|oga|wav|webm)$/i.test(u.pathname)) return { kind: "audio", url: u.href };
  return { kind: "bad" };
}

function parseTime(t) {
  const m = String(t).match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/);
  if (!m || !t) return 0;
  return (Number(m[1]) || 0) * 3600 + (Number(m[2]) || 0) * 60 + (Number(m[3]) || 0);
}

function loadYouTube() {
  if (ytReady || ytLoading || typeof document === "undefined") return;
  ytLoading = true;
  const prev = window.onYouTubeIframeAPIReady;
  window.onYouTubeIframeAPIReady = () => {
    ytReady = true;
    if (typeof prev === "function") prev();
    if (current && current.kind === "youtube") makePlayer();
  };
  const s = document.createElement("script");
  s.src = "https://www.youtube.com/iframe_api";
  s.async = true;
  document.head.appendChild(s);
}

function makePlayer() {
  if (!ytReady || !window.YT || !window.YT.Player || !current) return;
  let host = document.getElementById("yt-host");
  if (!host) {
    host = document.createElement("div");
    host.id = "yt-host";
    host.setAttribute("aria-hidden", "true");
    document.body.appendChild(host);
  }
  if (player && player.destroy) player.destroy();
  host.innerHTML = '<div id="yt-frame"></div>';
  player = new window.YT.Player("yt-frame", {
    width: 200,
    height: 120,
    videoId: current.id,
    playerVars: { start: current.start || 0, playsinline: 1, controls: 0, rel: 0, loop: 1, playlist: current.id },
    events: {
      onReady: () => {
        if (wantPlay) player.playVideo();
      },
      onStateChange: (e) => {
        playing = e.data === 1 || e.data === 3;
        emit();
      }
    }
  });
}

/** Get the song ready so a tap can start it right away. */
export function prepare(url) {
  const parsed = parseSong(url);
  stopAll();
  current = parsed && (parsed.kind === "youtube" || parsed.kind === "audio") ? parsed : null;
  if (!current) {
    emit();
    return parsed;
  }
  if (current.kind === "youtube") {
    loadYouTube();
    makePlayer();
  } else {
    audio = new Audio(current.url);
    audio.loop = true;
    audio.preload = "auto";
    audio.addEventListener("play", () => ((playing = true), emit()));
    audio.addEventListener("pause", () => ((playing = false), emit()));
  }
  emit();
  return parsed;
}

/** Call from inside a tap. */
export function play() {
  if (!current) return false;
  wantPlay = true;
  if (current.kind === "audio" && audio) {
    const p = audio.play();
    if (p && p.catch) p.catch(() => ((playing = false), emit()));
    return true;
  }
  if (player && player.playVideo) {
    try {
      player.playVideo();
    } catch {
      /* not ready yet: onReady plays it */
    }
  }
  return true;
}

export function pause() {
  wantPlay = false;
  if (audio) audio.pause();
  if (player && player.pauseVideo) {
    try {
      player.pauseVideo();
    } catch {
      /* ignore */
    }
  }
  playing = false;
  emit();
}

export function toggle() {
  if (playing) pause();
  else play();
}

function stopAll() {
  wantPlay = false;
  playing = false;
  if (audio) {
    audio.pause();
    audio = null;
  }
  if (player && player.destroy) {
    try {
      player.destroy();
    } catch {
      /* ignore */
    }
  }
  player = null;
}

export function hasSong() {
  return !!current;
}
