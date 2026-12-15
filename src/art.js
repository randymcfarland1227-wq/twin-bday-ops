/**
 * Retro-future poster art for each trip, drawn as SVG (no images to load).
 * Each poster: a gradient sky, stars, a striped sun or moon, a skyline or ridgeline,
 * and a perspective grid floor.
 */

function rand(seed) {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

function stars(seed, n, w, h) {
  const r = rand(seed);
  let out = "";
  for (let i = 0; i < n; i += 1) {
    const x = (r() * w).toFixed(1);
    const y = (r() * h).toFixed(1);
    const c = r();
    out += `<circle cx="${x}" cy="${y}" r="${(0.35 + c * 0.9).toFixed(2)}" opacity="${(0.3 + c * 0.7).toFixed(2)}"/>`;
  }
  return `<g fill="#fff">${out}</g>`;
}

function floor(y0, color, w = 320, h = 200) {
  let lines = "";
  const c = w / 2;
  for (let i = -11; i <= 11; i += 1) {
    lines += `<line x1="${c}" y1="${y0}" x2="${c + i * 46}" y2="${h}"/>`;
  }
  let y = y0 + 3;
  let gap = 3;
  while (y < h) {
    lines += `<line x1="0" y1="${y.toFixed(1)}" x2="${w}" y2="${y.toFixed(1)}"/>`;
    y += gap;
    gap *= 1.5;
  }
  return `<g stroke="${color}" stroke-width=".7" opacity=".8">${lines}</g>`;
}

function stripedSun(id, cx, cy, r, from, to) {
  let rects = `<rect x="${cx - r}" y="${cy - r}" width="${2 * r}" height="${r * 1.05}"/>`;
  let y = cy + r * 0.05;
  let band = r * 0.2;
  let gap = r * 0.05;
  while (y < cy + r) {
    y += gap;
    rects += `<rect x="${cx - r}" y="${y.toFixed(1)}" width="${2 * r}" height="${band.toFixed(1)}"/>`;
    y += band;
    band = Math.max(r * 0.05, band * 0.72);
    gap *= 1.35;
  }
  return `
    <defs>
      <linearGradient id="${id}-sun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient>
      <radialGradient id="${id}-glow"><stop offset="0" stop-color="${from}" stop-opacity=".55"/><stop offset="1" stop-color="${from}" stop-opacity="0"/></radialGradient>
      <clipPath id="${id}-clip">${rects}</clipPath>
    </defs>
    <circle cx="${cx}" cy="${cy}" r="${r * 1.9}" fill="url(#${id}-glow)"/>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#${id}-sun)" clip-path="url(#${id}-clip)"/>`;
}

function skyline(seed, x0, x1, base, maxH, fill, windowColor) {
  const r = rand(seed);
  let x = x0;
  let shapes = "";
  let lights = "";
  while (x < x1) {
    const w = 10 + Math.round(r() * 16);
    const h = 18 + Math.round(r() * maxH);
    shapes += `<rect x="${x}" y="${base - h}" width="${w}" height="${h + 1}"/>`;
    if (r() > 0.55) shapes += `<rect x="${x + w / 2 - 0.6}" y="${base - h - 7}" width="1.2" height="7"/>`;
    for (let wy = base - h + 5; wy < base - 4; wy += 6) {
      for (let wx = x + 3; wx < x + w - 3; wx += 5) {
        if (r() > 0.72) lights += `<rect x="${wx}" y="${wy}" width="2" height="2.4"/>`;
      }
    }
    x += w + 1;
  }
  return `<g fill="${fill}">${shapes}</g><g fill="${windowColor}" opacity=".9">${lights}</g>`;
}

function pine(x, base, s, fill) {
  return `<path fill="${fill}" d="M${x} ${base - 34 * s} l${8 * s} ${12 * s} h-${4 * s} l${7 * s} ${10 * s} h-${4 * s} l${7 * s} ${12 * s} h-${36 * s} l${7 * s} -${12 * s} h-${4 * s} l${7 * s} -${10 * s} h-${4 * s}z"/>`;
}

const POSTERS = {
  city(id) {
    return `
      <defs><linearGradient id="${id}-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#140934"/><stop offset=".55" stop-color="#4a1670"/><stop offset="1" stop-color="#e0458f"/>
      </linearGradient></defs>
      <rect width="320" height="200" fill="url(#${id}-sky)"/>
      ${stars(11, 46, 320, 90)}
      ${stripedSun(id, 214, 118, 46, "#ffd166", "#ff5fa8")}
      ${skyline(7, -4, 330, 140, 62, "#170a33", "#ffcf7a")}
      <rect y="140" width="320" height="60" fill="#120728"/>
      ${floor(140, "#ff5fa8")}`;
  },
  cabin(id) {
    return `
      <defs>
        <linearGradient id="${id}-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#06142a"/><stop offset=".6" stop-color="#0f3b52"/><stop offset="1" stop-color="#2a8a83"/>
        </linearGradient>
        <linearGradient id="${id}-r1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d6b6c"/><stop offset="1" stop-color="#0c2a3c"/></linearGradient>
        <linearGradient id="${id}-r2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#123f52"/><stop offset="1" stop-color="#081a2b"/></linearGradient>
        <radialGradient id="${id}-warm"><stop offset="0" stop-color="#ffb547" stop-opacity=".8"/><stop offset="1" stop-color="#ffb547" stop-opacity="0"/></radialGradient>
      </defs>
      <rect width="320" height="200" fill="url(#${id}-sky)"/>
      ${stars(23, 60, 320, 110)}
      <circle cx="62" cy="48" r="17" fill="#e9fbff"/><circle cx="70" cy="42" r="15" fill="#0b2a40"/>
      <path d="M0 132 L44 96 L82 118 L132 78 L184 116 L226 90 L274 120 L320 98 V200 H0Z" fill="url(#${id}-r1)"/>
      <path d="M0 150 L60 124 L118 144 L170 118 L238 148 L292 130 L320 140 V200 H0Z" fill="url(#${id}-r2)"/>
      <rect y="158" width="320" height="42" fill="#06121f"/>
      ${floor(158, "#4fe3c1")}
      <circle cx="160" cy="148" r="34" fill="url(#${id}-warm)"/>
      <g transform="translate(140 126)">
        <path d="M0 16 L20 0 L40 16 V34 H0Z" fill="#061523"/>
        <rect x="26" y="3" width="5" height="9" fill="#061523"/>
        <rect x="15.5" y="20" width="9" height="14" fill="#ffcf7a"/>
        <rect x="5" y="19" width="7" height="6" fill="#ffcf7a"/><rect x="28" y="19" width="7" height="6" fill="#ffcf7a"/>
      </g>
      ${pine(34, 160, 1.1, "#04101b")}${pine(72, 162, 0.8, "#04101b")}${pine(236, 160, 1, "#04101b")}${pine(282, 162, 1.25, "#04101b")}`;
  },
  sun(id) {
    return `
      <defs><linearGradient id="${id}-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#1d0a33"/><stop offset=".5" stop-color="#9b2a6e"/><stop offset="1" stop-color="#ff8a4c"/>
      </linearGradient></defs>
      <rect width="320" height="200" fill="url(#${id}-sky)"/>
      ${stars(37, 34, 320, 70)}
      ${stripedSun(id, 160, 112, 62, "#ffe27a", "#ff5f7e")}
      ${skyline(19, -4, 104, 140, 50, "#24092e", "#ffd38a")}
      ${skyline(29, 218, 330, 140, 56, "#24092e", "#ffd38a")}
      <rect y="140" width="320" height="60" fill="#1a0722"/>
      ${floor(140, "#ffb547")}`;
  },
  planet(id) {
    return `
      <defs>
        <linearGradient id="${id}-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#0b0630"/><stop offset=".6" stop-color="#2b1a7a"/><stop offset="1" stop-color="#7b5cff"/>
        </linearGradient>
        <linearGradient id="${id}-pl" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#c9b8ff"/><stop offset=".5" stop-color="#8f6bff"/><stop offset="1" stop-color="#3a1f9e"/>
        </linearGradient>
        <linearGradient id="${id}-ring" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#4fe3c1" stop-opacity=".2"/><stop offset=".5" stop-color="#4fe3c1"/><stop offset="1" stop-color="#ff5fa8" stop-opacity=".3"/>
        </linearGradient>
        <radialGradient id="${id}-halo"><stop offset="0" stop-color="#a48bff" stop-opacity=".55"/><stop offset="1" stop-color="#a48bff" stop-opacity="0"/></radialGradient>
      </defs>
      <rect width="320" height="200" fill="url(#${id}-sky)"/>
      ${stars(51, 64, 320, 140)}
      <circle cx="168" cy="82" r="90" fill="url(#${id}-halo)"/>
      <ellipse cx="168" cy="84" rx="86" ry="15" fill="none" stroke="url(#${id}-ring)" stroke-width="5" transform="rotate(-14 168 84)"/>
      <circle cx="168" cy="82" r="40" fill="url(#${id}-pl)"/>
      <path d="M134 68 Q168 60 202 72 M130 86 Q168 78 206 90 M138 102 Q168 96 198 106" stroke="#fff" stroke-opacity=".18" stroke-width="3" fill="none"/>
      <path d="M82 104 A86 15 0 0 0 254 64" transform="rotate(-14 168 84)" fill="none" stroke="url(#${id}-ring)" stroke-width="5"/>
      <circle cx="58" cy="44" r="5" fill="#ff5fa8"/><circle cx="270" cy="128" r="3.5" fill="#4fe3c1"/>
      <rect y="146" width="320" height="54" fill="#0d0830"/>
      ${floor(146, "#a48bff")}`;
  }
};

/* Big backdrop for the invite card: a wide sunset skyline over a neon floor.
   Drawn wide so a desktop banner shows the whole scene; phones keep the right side. */
export function inviteArt() {
  const id = "inv";
  return `<svg class="invite-art" viewBox="0 0 1000 260" preserveAspectRatio="xMaxYMax slice" aria-hidden="true" focusable="false">
    <defs>
      <radialGradient id="${id}-halo"><stop offset="0" stop-color="#ff8ac4" stop-opacity=".45"/><stop offset="1" stop-color="#ff8ac4" stop-opacity="0"/></radialGradient>
      <linearGradient id="${id}-pl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c9b8ff"/><stop offset=".55" stop-color="#8f6bff"/><stop offset="1" stop-color="#3a1f9e"/></linearGradient>
      <linearGradient id="${id}-mt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a1a6e"/><stop offset="1" stop-color="#140a33"/></linearGradient>
    </defs>
    ${stars(91, 70, 1000, 150)}
    <circle cx="190" cy="78" r="70" fill="url(#${id}-halo)"/>
    <ellipse cx="190" cy="80" rx="66" ry="11" fill="none" stroke="#4fe3c1" stroke-opacity=".75" stroke-width="4" transform="rotate(-12 190 80)"/>
    <circle cx="190" cy="78" r="30" fill="url(#${id}-pl)"/>
    <path d="M126 92 A66 11 0 0 0 254 66" transform="rotate(-12 190 80)" fill="none" stroke="#4fe3c1" stroke-opacity=".75" stroke-width="4"/>
    <circle cx="380" cy="40" r="4" fill="#ffb547"/><circle cx="64" cy="140" r="3" fill="#ff5fa8"/>
    <path d="M0 196 L70 150 L130 176 L210 128 L290 172 L360 146 L440 184 L520 160 L560 196Z" fill="url(#${id}-mt)"/>
    ${stripedSun(id, 760, 170, 82, "#ffe27a", "#ff5fa8")}
    ${skyline(83, 540, 1010, 196, 48, "#130a30", "#ffcf7a")}
    <rect y="196" width="1000" height="64" fill="#0f0828"/>
    ${floor(196, "#ff5fa8", 1000, 260)}
  </svg>`;
}

export const POSTER_KINDS = [
  { id: "city", label: "City lights" },
  { id: "cabin", label: "Cabin night" },
  { id: "sun", label: "Sunset" },
  { id: "planet", label: "Out there" }
];

export function poster(kind, id) {
  const draw = POSTERS[kind] || POSTERS.city;
  return `<svg class="poster" viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${draw(`p-${id}`)}</svg>`;
}
