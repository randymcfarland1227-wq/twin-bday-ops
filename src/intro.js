/**
 * The opening hype reel: a "new season" trailer built from their photos.
 * Plain DOM and CSS animation. run() resolves when it ends or is skipped.
 */

const BASE = "assets/reel/";
const CLIPS = "assets/clips/";

/* Capricorn, drawn as its constellation so it reads as art, not an emoji. */
const CAPRICORN = `<svg class="ix-cap" viewBox="0 0 200 120" aria-hidden="true">
  <g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" opacity=".8">
    <path class="ix-draw" d="M14 30 L46 22 L88 40 L128 34 L178 18 L186 46 L150 82 L108 100 L70 92 L40 70 L14 30" />
  </g>
  <g fill="#fff">
    <circle cx="14" cy="30" r="3.4"/><circle cx="46" cy="22" r="2.6"/><circle cx="88" cy="40" r="2.4"/><circle cx="128" cy="34" r="2.6"/>
    <circle cx="178" cy="18" r="3.6"/><circle cx="186" cy="46" r="2.6"/><circle cx="150" cy="82" r="2.8"/><circle cx="108" cy="100" r="3.2"/>
    <circle cx="70" cy="92" r="2.4"/><circle cx="40" cy="70" r="2.6"/>
  </g>
</svg>`;

/* Little stickers that pop around a framed photo: shapes or game-style chips. */
const SHAPES = {
  spark: "M12 0 L14.6 9.4 L24 12 L14.6 14.6 L12 24 L9.4 14.6 L0 12 L9.4 9.4 Z",
  bolt: "M13.5 0 L3 14 H11 L9 24 L21 9.5 H13 Z",
  heart: "M12 21.5 C5 15.6 1 12 1 7.6 A5.6 5.6 0 0 1 12 5 A5.6 5.6 0 0 1 23 7.6 C23 12 19 15.6 12 21.5 Z",
  crown: "M2 19.5 L3.6 6.5 L8.6 11.5 L12 3.5 L15.4 11.5 L20.4 6.5 L22 19.5 Z",
  note: "M9 2.5 V15.6 A3.6 3.6 0 1 0 11 18.8 V8 H19 V13.6 A3.6 3.6 0 1 0 21 16.8 V2.5 Z",
  pad: "M6.5 7 H17.5 A5.5 5.5 0 0 1 23 12.5 V14.5 A3.8 3.8 0 0 1 16.4 17 L14.8 15.4 H9.2 L7.6 17 A3.8 3.8 0 0 1 1 14.5 V12.5 A5.5 5.5 0 0 1 6.5 7 Z"
};
/** spec: "shape:tone:corner" or "chip:Text:tone:corner" */
function stickers(list = []) {
  return list
    .map((spec, i) => {
      const p = spec.split(":");
      const chip = p[0] === "chip";
      const tone = chip ? p[2] : p[1];
      const pos = chip ? p[3] : p[2];
      const tilt = ((i % 2 ? 1 : -1) * (6 + i * 4)) % 18;
      const style = `style="--tilt:${tilt}deg;--d:${0.35 + i * 0.18}s"`;
      if (chip) return `<span class="ix-st ix-chip t-${tone} at-${pos}" ${style}>${p[1]}</span>`;
      return `<span class="ix-st t-${tone} at-${pos}" ${style}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${SHAPES[p[0]]}" /></svg></span>`;
    })
    .join("");
}

/* Synthwave sun and grid for the cold open. */
const HORIZON = `<svg class="ix-horizon" viewBox="0 0 400 200" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
  <defs><linearGradient id="ixsun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe08a"/><stop offset=".55" stop-color="#ff7f73"/><stop offset="1" stop-color="#ff3d9a"/></linearGradient></defs>
  <circle cx="200" cy="128" r="78" fill="url(#ixsun)"/>
  <g fill="#07040f"><rect x="100" y="112" width="200" height="3"/><rect x="100" y="122" width="200" height="5"/><rect x="100" y="133" width="200" height="7"/></g>
  <rect x="0" y="140" width="400" height="60" fill="#07040f"/>
  <g stroke="#ff5fa8" stroke-width="1" opacity=".75" fill="none">
    <line x1="0" y1="140" x2="400" y2="140" stroke-width="1.5"/>
    <line x1="0" y1="146" x2="400" y2="146"/><line x1="0" y1="155" x2="400" y2="155"/><line x1="0" y1="168" x2="400" y2="168"/><line x1="0" y1="186" x2="400" y2="186"/>
    ${Array.from({ length: 17 }, (_, i) => `<line x1="200" y1="140" x2="${-400 + i * 75}" y2="200"/>`).join("")}
  </g>
</svg>`;

/* An open hand, palm out, drawn as a glowing silhouette. Mirrored for the lefty. */
const HAND = `<svg viewBox="0 0 100 130" aria-hidden="true"><g fill="currentColor">
  <rect x="24" y="20" width="12" height="52" rx="6"/><rect x="38" y="8" width="12" height="62" rx="6"/><rect x="52" y="10" width="12" height="60" rx="6"/><rect x="66" y="22" width="11" height="50" rx="5.5"/>
  <rect x="22" y="56" width="56" height="62" rx="20"/><rect x="6" y="58" width="12" height="40" rx="6" transform="rotate(-32 12 78)"/>
</g></svg>`;

/**
 * Each scene: how long it holds, and its markup.
 * Photos come from the reel folder by file name, so the trailer works on any device.
 */
function scenes(o) {
  const img = (f, cls = "", st = []) =>
    `<img class="ix-bg" src="${BASE}${f}" alt="" /><div class="ix-fw"><figure class="ix-frame"><img class="ix-photo ${cls}" src="${BASE}${f}" alt="" /></figure>${stickers(st)}</div>`;
  /* A video moment: the clip itself is dropped into the frame when the scene opens. */
  const clip = (name, ar, badge = "Play of the game", st = []) =>
    `<img class="ix-bg" src="${CLIPS}${name}.jpg" alt="" /><div class="ix-speed" aria-hidden="true"></div><div class="ix-fw"><figure class="ix-frame ix-clipframe" data-clip="${name}" style="aspect-ratio:${ar}"><span class="ix-potg">${badge}</span></figure>${stickers(st)}</div>`;
  const cap = (big, small) => `<div class="ix-cap-line"><h2 class="ix-big">${big}</h2><p class="ix-small">${small}</p></div>`;
  const flurry = (files) =>
    `<div class="ix-flurry">${files.map((f, i) => `<img src="${BASE}${f}" alt="" style="--i:${i}" />`).join("")}</div>`;
  const where = o.where || "Location: still being voted on";
  return [
    { ms: 2400, cls: "ix-cold", html: `${HORIZON}<p class="ix-kicker">Previously, in the Mid-Atlantic</p><h2 class="ix-type">December&nbsp;27,<br/>2000</h2>` },
    { ms: 2500, cls: "ix-photo-scene", html: `${img("08.jpg", "kb-in", ["spark:amber:tl", "heart:pink:br", "spark:cyan:tr"])}${cap("Two heroes<br/>were born", "Same day. Same parents. Wildly different vibes.")}` },
    {
      ms: 3600,
      cls: "ix-spawn",
      onShow: countUp,
      html: `<p class="ix-kicker">Spawn log</p>
      <div class="ix-spawn-row"><span class="ix-tag t-mint">Player 1</span><b>Riley</b><em>Baby A · spawned first</em></div>
      <div class="ix-clock"><span class="ix-clock-num" data-count="15">00:00</span><small>minutes later</small></div>
      <div class="ix-spawn-row r2"><span class="ix-tag t-pink">Player 2</span><b>Randy</b><em>Baby B · fashionably late</em></div>`
    },
    { ms: 2100, cls: "ix-photo-scene ix-left", html: `${img("06.jpg", "kb-up", ["bolt:amber:tr", "chip:+10 XP:mint:bl"])}${cap("They trained", "Stance: unbeatable. Shorts: questionable.")}` },
    { ms: 2100, cls: "ix-photo-scene", html: `${img("01.jpg", "kb-up", ["crown:amber:tl", "spark:pink:br"])}${cap("They dominated<br/>picture day", "Mostly.")}` },
    { ms: 2100, cls: "ix-photo-scene ix-right", html: `${img("14.jpg", "kb-in", ["heart:pink:tr", "chip:Co-op:cyan:bl"])}${cap("They learned<br/>to share", "The plate was negotiable.")}` },
    { ms: 2100, cls: "ix-photo-scene ix-left", html: `${img("04.jpg", "kb-in", ["spark:cyan:tl", "chip:Quest done:amber:br"])}${cap("They survived<br/>the school bus", "Backpacks heavier than they were.")}` },
    {
      ms: 25000,
      wait: 1900,
      cls: "ix-select",
      html: `<p class="ix-kicker">Choose your fighter</p>
      <div class="ix-heroes">
        <button type="button" class="ix-hero h-randy" data-pick="randy"><img src="${o.randy}" alt="" /><b>Randy</b><span>The Planner</span><i>Baby B · Lefty</i><small>Ultimate: builds an entire website about it</small></button>
        <div class="ix-vs">VS</div>
        <button type="button" class="ix-hero h-riley" data-pick="riley"><img src="${o.riley}" alt="" /><b>Riley</b><span>The Cozy One</span><i>Baby A · Righty</i><small>Ultimate: firepit, then manhunt in the dark</small></button>
      </div>
      <p class="ix-hint">Tap a fighter</p>
      <div class="ix-picked" aria-live="polite"></div>`
    },
    { ms: 3000, cls: "ix-zodiac", html: `${CAPRICORN}<h2 class="ix-big">Both Capricorns</h2><p class="ix-small">Stubborn &times;2. Ambitious &times;2.<br/>Will make a spreadsheet about your feelings.</p>` },
    {
      ms: 4600,
      cls: "ix-stats",
      html: `<p class="ix-kicker">Twin stats</p>
      <div class="ix-stat-card">
        <div class="ix-stat-h"><b class="c-pink">Randy</b><span></span><b class="c-mint">Riley</b></div>
        <div class="ix-stat" style="--i:0"><em>Baby B</em><span>Spawn slot</span><em>Baby A</em></div>
        <div class="ix-stat" style="--i:1"><em>+15 min</em><span>Arrival</span><em>First</em></div>
        <div class="ix-stat" style="--i:2"><em>Left</em><span>Main hand</span><em>Right</em></div>
        <div class="ix-stat" style="--i:3"><em>Capricorn</em><span>Sign</span><em>Capricorn</em></div>
        <div class="ix-stat ix-stat-tie" style="--i:4"><em>26</em><span>Level</span><em>26</em></div>
      </div>`
    },
    {
      ms: 3000,
      cls: "ix-mirror",
      html: `<div class="ix-hands"><div class="ix-hand h-l">${HAND}<b>Randy</b><span>Lefty</span></div><div class="ix-mirror-line" aria-hidden="true"></div><div class="ix-hand h-r">${HAND}<b>Riley</b><span>Righty</span></div></div>
      <h2 class="ix-big">Mirror match</h2><p class="ix-small">One of each. Very efficient.</p>`
    },
    { ms: 3300, cls: "ix-flurry-scene", html: `${flurry(["15.jpg", "17.jpg", "21.jpg", "18.jpg", "22.jpg", "24.jpg"])}${cap("Then they<br/>grew up", "Allegedly.")}` },
    { ms: 3200, cls: "ix-photo-scene ix-clip-scene", html: `${clip("dance", "364/720", "Play of the game", ["spark:amber:tr", "chip:Crit!:pink:bl"])}${cap("Signature move", "Zero cooldown.")}` },
    { ms: 2200, cls: "ix-photo-scene ix-left", html: `${img("20.jpg", "kb-up", ["chip:Trust +100:mint:tr", "spark:pink:bl"])}${cap("Trust exercise:<br/>scissors", "Bold strategy. It worked out.")}` },
    { ms: 2900, cls: "ix-photo-scene ix-clip-scene ix-right", html: `${clip("closeup", "406/720", "Patch notes", ["chip:Zoom x10:cyan:br"])}${cap("Camera distance", "Reduced by 90%.")}` },
    { ms: 2100, cls: "ix-photo-scene", html: `${img("16.jpg", "kb-in", ["chip:Zzz:cyan:tr", "spark:amber:bl"])}${cap("Passive ability", "Can nap literally anywhere.")}` },
    { ms: 2900, cls: "ix-photo-scene ix-clip-scene ix-left", html: `${clip("radio", "406/720", "Now playing", ["note:pink:tr", "note:cyan:bl"])}${cap("Road trip soundtrack", "Glee. Non-negotiable.")}` },
    { ms: 2100, cls: "ix-photo-scene ix-right", html: `${img("19.jpg", "kb-up", ["heart:pink:tl", "chip:New ally:mint:br"])}${cap("Party member<br/>acquired", "One (1) cat.")}` },
    { ms: 2700, cls: "ix-photo-scene ix-clip-scene", html: `${clip("emote", "364/720", "Emote wheel", ["pad:amber:tr", "spark:pink:bl"])}${cap("Fully unlocked", "No notes.")}` },
    { ms: 2100, cls: "ix-photo-scene ix-left", html: `${img("23.jpg", "kb-in", ["chip:!!:amber:tr", "bolt:pink:bl"])}${cap("When someone says", "&ldquo;Just one more round.&rdquo;")}` },
    { ms: 3100, cls: "ix-photo-scene ix-clip-scene ix-right", html: `${clip("cheers", "406/720", "Co-op mode", ["heart:pink:tl", "chip:Combo x2:amber:br"])}${cap("Always on", "Two players. One tab.")}` },
    { ms: 2100, cls: "ix-photo-scene ix-left", html: `${img("11.jpg", "kb-left", ["spark:mint:tr", "spark:amber:bl"])}${cap("Every December", "They pick the tree. The tree does not get a vote.")}` },
    { ms: 2100, cls: "ix-photo-scene", html: `${img("10.jpg", "kb-in", ["crown:amber:tr", "chip:Loot x2:pink:bl"])}${cap("The loot got bigger", "Christmas and a birthday two days apart. Rookie numbers.")}` },
    { ms: 2400, cls: "ix-photo-scene ix-right", html: `${img("03.jpg", "kb-up", ["chip:New quest:amber:tl", "spark:cyan:br"])}${cap("Now, one<br/>more quest", `${o.days > 1 ? `${o.days} days out.` : "It's basically here."} Party size: ${o.crew}.`)}` },
    {
      ms: 5200,
      cls: "ix-title",
      html: `<div class="ix-burst" aria-hidden="true"></div>
      <p class="ix-kicker">Season 26</p>
      <h1 class="ix-logo"><span>Randy</span><em>&amp;</em><span>Riley</span></h1>
      <p class="ix-level">Level 26 unlocked</p>
      <p class="ix-meta">Dec 26 to 28 · ${o.whereHtml || where}</p>
      <button type="button" class="ix-start" data-ix="done">Press start</button>`
    }
  ];
}

/* The spawn log clock: runs from 00:00 up to 15:00. */
function countUp(el) {
  const n = el.querySelector("[data-count]");
  if (!n) return;
  const to = Number(n.dataset.count) * 60;
  const t0 = performance.now();
  const dur = 1500;
  const tick = (t) => {
    const k = Math.max(0, Math.min(1, (t - t0) / dur));
    const v = Math.round(to * (1 - Math.pow(1 - k, 3)));
    n.textContent = `${String(Math.floor(v / 60)).padStart(2, "0")}:${String(v % 60).padStart(2, "0")}`;
    if (k < 1 && n.isConnected) requestAnimationFrame(tick);
    else if (k >= 1) n.classList.add("done");
  };
  requestAnimationFrame(tick);
}

const PICKS = {
  randy: { name: "Randy", line: "Lefty main. Spawned 15 minutes after Riley, fashionably late." },
  riley: { name: "Riley", line: "Baby A. First to spawn, by a full 15 minutes." }
};

let running = null;

/** Play the trailer in `host`. Resolves once it finishes or someone skips. */
export function run(host, o) {
  if (running) running.stop();
  const list = scenes(o);
  return new Promise((resolve) => {
    let i = -1;
    let timer = null;
    let stopped = false;
    const total = list.reduce((s, x) => s + (x.wait || x.ms), 0);
    host.innerHTML = `<div class="ix" role="dialog" aria-label="Birthday intro">
      <div class="ix-amb" aria-hidden="true">${Array.from({ length: 22 }, (_, k) => `<i style="--x:${(k * 37) % 100}%;--y:${(k * 61) % 100}%;--d:${4 + (k % 5)}s;--w:${k % 3 === 0 ? 3 : 2}px;--o:${(k % 4) * 0.4}s"></i>`).join("")}</div>
      <div class="ix-scan" aria-hidden="true"></div>
      <div class="ix-stage"></div>
      <div class="ix-flash" aria-hidden="true"></div>
      <div class="ix-bar" aria-hidden="true"><i></i></div>
      <button type="button" class="ix-skip" data-ix="done">Skip</button>
    </div>`;
    host.hidden = false;
    const root = host.querySelector(".ix");
    /* Start loading every clip now, muted so phones let them play. */
    const pool = {};
    const names = [...new Set(list.flatMap((s) => [...s.html.matchAll(/data-clip="([^"]+)"/g)].map((m) => m[1])))];
    const hold = document.createElement("div");
    hold.className = "ix-pool";
    for (const n of names) {
      const v = document.createElement("video");
      v.className = "ix-photo ix-clip";
      v.muted = true;
      v.loop = true;
      v.playsInline = true;
      v.preload = "auto";
      v.setAttribute("muted", "");
      v.setAttribute("playsinline", "");
      v.setAttribute("aria-hidden", "true");
      v.poster = `${CLIPS}${n}.jpg`;
      v.src = `${CLIPS}${n}.mp4`;
      hold.appendChild(v);
      pool[n] = v;
    }
    root.appendChild(hold);
    const stage = root.querySelector(".ix-stage");
    const flash = root.querySelector(".ix-flash");
    const bar = root.querySelector(".ix-bar i");
    let waiting = false;
    /* The bar moves one scene at a time, so pausing never makes it jump. */
    let done = 0;
    const barTo = (ms, wait = false) => {
      if (!bar) return;
      const from = done / total;
      done += ms;
      bar.style.transition = "none";
      bar.style.transform = `scaleX(${from}) translateZ(0)`;
      void bar.offsetWidth;
      if (wait) return;
      bar.style.transition = `transform ${ms}ms linear`;
      bar.style.transform = `scaleX(${Math.min(1, done / total)}) translateZ(0)`;
    };
    requestAnimationFrame(() => root.classList.add("on"));

    const finish = () => {
      if (stopped) return;
      stopped = true;
      clearTimeout(timer);
      root.classList.add("out");
      Object.values(pool).forEach((v) => { try { v.pause(); } catch (_) {} });
      setTimeout(() => {
        host.innerHTML = "";
        host.hidden = true;
        running = null;
        resolve();
      }, 420);
    };
    const next = () => {
      if (stopped) return;
      i += 1;
      if (i >= list.length) return; // the title card waits for Press start
      const s = list[i];
      flash.classList.remove("go");
      void flash.offsetWidth;
      flash.classList.add("go");
      const el = document.createElement("section");
      el.className = `ix-scene ${s.cls}`;
      el.innerHTML = s.html;
      const prev = stage.firstElementChild;
      stage.appendChild(el);
      el.querySelectorAll("[data-clip]").forEach((f) => {
        const v = pool[f.dataset.clip];
        if (!v) return;
        f.prepend(v);
        try { v.currentTime = 0; } catch (_) { /* not loaded yet */ }
        const p = v.play && v.play();
        if (p && p.catch) p.catch(() => {});
      });
      requestAnimationFrame(() => el.classList.add("on"));
      if (prev) setTimeout(() => prev.remove(), 380);
      if (s.onShow) s.onShow(el);
      barTo(s.wait || s.ms, !!s.wait);
      if (s.wait) {
        waiting = true;
        timer = setTimeout(() => { waiting = false; next(); }, s.ms);
      } else if (i < list.length - 1) timer = setTimeout(next, s.ms);
    };
    root.addEventListener("click", (e) => {
      if (e.target.closest("[data-ix='done']")) return finish();
      const pick = e.target.closest("[data-pick]");
      if (pick && waiting) {
        waiting = false;
        clearTimeout(timer);
        const scene = pick.closest(".ix-scene");
        const who = PICKS[pick.dataset.pick];
        scene.classList.add("has-pick");
        scene.querySelectorAll("[data-pick]").forEach((b) => b.classList.toggle("picked", b === pick));
        const out = scene.querySelector(".ix-picked");
        if (out && who) out.innerHTML = `<b>${who.name} locked in</b><span>${who.line}</span>`;
        if (bar) {
          bar.style.transition = `transform ${list[i].wait}ms linear`;
          bar.style.transform = `scaleX(${Math.min(1, done / total)}) translateZ(0)`;
        }
        timer = setTimeout(next, list[i].wait || 1800);
      }
    });
    const onKey = (e) => {
      if (e.key === "Escape" || (e.key === "Enter" && i >= list.length - 1)) {
        document.removeEventListener("keydown", onKey);
        finish();
      }
    };
    document.addEventListener("keydown", onKey);
    running = { stop: finish };

    /* Load the photos first so no scene opens on a blank frame. */
    const srcs = [...new Set(list.flatMap((s) => [...s.html.matchAll(/src="([^"]+)"/g)].map((m) => m[1])))];
    let left = srcs.length;
    let started = false;
    const go = () => {
      if (started) return;
      started = true;
      next();
    };
    if (!left) go();
    srcs.forEach((src) => {
      const im = new Image();
      im.onload = im.onerror = () => {
        left -= 1;
        if (left <= 0) go();
      };
      im.src = src;
    });
    setTimeout(go, 1800);
  });
}

export function isRunning() {
  return !!running;
}
