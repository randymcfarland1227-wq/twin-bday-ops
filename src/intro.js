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

/**
 * Each scene: how long it holds, and its markup.
 * Photos come from the reel folder by file name, so the trailer works on any device.
 */
function scenes(o) {
  const img = (f, cls = "") =>
    `<img class="ix-bg" src="${BASE}${f}" alt="" /><figure class="ix-frame"><img class="ix-photo ${cls}" src="${BASE}${f}" alt="" /></figure>`;
  /* A video moment: the clip itself is dropped into the frame when the scene opens. */
  const clip = (name, ar, badge = "Play of the game") =>
    `<img class="ix-bg" src="${CLIPS}${name}.jpg" alt="" /><figure class="ix-frame ix-clipframe" data-clip="${name}" style="aspect-ratio:${ar}"><span class="ix-potg">${badge}</span></figure>`;
  const cap = (big, small) => `<div class="ix-cap-line"><h2 class="ix-big">${big}</h2><p class="ix-small">${small}</p></div>`;
  const flurry = (files) =>
    `<div class="ix-flurry">${files.map((f, i) => `<img src="${BASE}${f}" alt="" style="--i:${i}" />`).join("")}</div>`;
  const where = o.where || "Location: still being voted on";
  return [
    { ms: 2300, cls: "ix-cold", html: `<p class="ix-kicker">Previously, in the Mid-Atlantic</p><h2 class="ix-type">December&nbsp;27,<br/>2000</h2>` },
    { ms: 2500, cls: "ix-photo-scene", html: `${img("08.jpg", "kb-in")}${cap("Two heroes<br/>were born", "Same day. Same parents. Wildly different vibes.")}` },
    { ms: 2100, cls: "ix-photo-scene ix-left", html: `${img("06.jpg", "kb-up")}${cap("They trained", "Stance: unbeatable. Shorts: questionable.")}` },
    { ms: 2100, cls: "ix-photo-scene", html: `${img("01.jpg", "kb-up")}${cap("They dominated<br/>picture day", "Mostly.")}` },
    { ms: 2100, cls: "ix-photo-scene ix-right", html: `${img("14.jpg", "kb-in")}${cap("They learned<br/>to share", "The plate was negotiable.")}` },
    { ms: 2100, cls: "ix-photo-scene ix-left", html: `${img("04.jpg", "kb-in")}${cap("They survived<br/>the school bus", "Backpacks heavier than they were.")}` },
    {
      ms: 3600,
      cls: "ix-select",
      html: `<p class="ix-kicker">Choose your hero</p>
      <div class="ix-heroes">
        <div class="ix-hero h-randy"><img src="${o.randy}" alt="" /><b>Randy</b><span>Role · The Planner</span><small>Ultimate: builds an entire website about it</small></div>
        <div class="ix-vs">VS</div>
        <div class="ix-hero h-riley"><img src="${o.riley}" alt="" /><b>Riley</b><span>Role · The Cozy One</span><small>Ultimate: firepit, then manhunt in the dark</small></div>
      </div>`
    },
    { ms: 3000, cls: "ix-zodiac", html: `${CAPRICORN}<h2 class="ix-big">Both Capricorns</h2><p class="ix-small">Stubborn &times;2. Ambitious &times;2.<br/>Will make a spreadsheet about your feelings.</p>` },
    { ms: 3300, cls: "ix-flurry-scene", html: `${flurry(["15.jpg", "17.jpg", "21.jpg", "18.jpg", "22.jpg", "24.jpg"])}${cap("Then they<br/>grew up", "Allegedly.")}` },
    { ms: 3200, cls: "ix-photo-scene ix-clip-scene", html: `${clip("dance", "364/720")}${cap("Signature move", "Zero cooldown.")}` },
    { ms: 2200, cls: "ix-photo-scene ix-left", html: `${img("20.jpg", "kb-up")}${cap("Trust exercise:<br/>scissors", "Bold strategy. It worked out.")}` },
    { ms: 2900, cls: "ix-photo-scene ix-clip-scene ix-right", html: `${clip("closeup", "406/720", "Patch notes")}${cap("Camera distance", "Reduced by 90%.")}` },
    { ms: 2100, cls: "ix-photo-scene", html: `${img("16.jpg", "kb-in")}${cap("Passive ability", "Can nap literally anywhere.")}` },
    { ms: 2900, cls: "ix-photo-scene ix-clip-scene ix-left", html: `${clip("radio", "406/720", "Now playing")}${cap("Road trip soundtrack", "Glee. Non-negotiable.")}` },
    { ms: 2100, cls: "ix-photo-scene ix-right", html: `${img("19.jpg", "kb-up")}${cap("Party member<br/>acquired", "One (1) cat.")}` },
    { ms: 2700, cls: "ix-photo-scene ix-clip-scene", html: `${clip("emote", "364/720", "Emote wheel")}${cap("Fully unlocked", "No notes.")}` },
    { ms: 2100, cls: "ix-photo-scene ix-left", html: `${img("23.jpg", "kb-in")}${cap("When someone says", "&ldquo;Just one more round.&rdquo;")}` },
    { ms: 3100, cls: "ix-photo-scene ix-clip-scene ix-right", html: `${clip("cheers", "406/720", "Co-op mode")}${cap("Always on", "Two players. One tab.")}` },
    { ms: 2100, cls: "ix-photo-scene ix-left", html: `${img("11.jpg", "kb-left")}${cap("Every December", "They pick the tree. The tree does not get a vote.")}` },
    { ms: 2100, cls: "ix-photo-scene", html: `${img("10.jpg", "kb-in")}${cap("The loot got bigger", "Christmas and a birthday two days apart. Rookie numbers.")}` },
    { ms: 2400, cls: "ix-photo-scene ix-right", html: `${img("03.jpg", "kb-up")}${cap("Now, one<br/>more quest", `${o.days > 1 ? `${o.days} days out.` : "It's basically here."} Party size: ${o.crew}.`)}` },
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

let running = null;

/** Play the trailer in `host`. Resolves once it finishes or someone skips. */
export function run(host, o) {
  if (running) running.stop();
  const list = scenes(o);
  return new Promise((resolve) => {
    let i = -1;
    let timer = null;
    let stopped = false;
    const total = list.reduce((s, x) => s + x.ms, 0);
    host.innerHTML = `<div class="ix" role="dialog" aria-label="Birthday intro">
      <div class="ix-scan" aria-hidden="true"></div>
      <div class="ix-stage"></div>
      <div class="ix-flash" aria-hidden="true"></div>
      <div class="ix-bar" aria-hidden="true"><i style="animation-duration:${total}ms"></i></div>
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
      if (i < list.length - 1) timer = setTimeout(next, s.ms);
    };
    root.addEventListener("click", (e) => {
      if (e.target.closest("[data-ix='done']")) finish();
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
