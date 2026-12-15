/**
 * Hand-drawn line icons (24px grid, stroke = currentColor).
 * Used instead of emoji so the page looks the same on every phone.
 */

const P = {
  music: `<path d="M9 17.5V5.2l11-2.2v12.3"/><circle cx="6.5" cy="17.5" r="2.6"/><circle cx="17.5" cy="15.3" r="2.6"/>`,
  play: `<path d="M8 5.2v13.6L19 12z"/>`,
  pause: `<path d="M8.5 5.5v13M15.5 5.5v13"/>`,
  userPlus: `<circle cx="10" cy="8.2" r="3.4"/><path d="M3.5 20c0-3.6 2.9-6.3 6.5-6.3 1.6 0 3 .5 4.1 1.4"/><path d="M18.5 13.5v6M15.5 16.5h6"/>`,
  edit: `<path d="M4 20h4.2L19.3 8.9a2.9 2.9 0 0 0-4.2-4.2L4 15.8z"/>`,
  planet: `<circle cx="12" cy="12" r="5"/><path d="M4.6 15.9C2.7 17.4 1.9 18.8 2.4 19.5c.9 1.4 6.1-.6 11.5-4.5s9-8.3 8.1-9.7c-.5-.7-2-.6-4 .2"/>`,
  users: `<circle cx="9" cy="8.2" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.5"/><path d="M15.8 14.1c2.9.3 5.2 2.7 5.2 5.9"/>`,
  calendar: `<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="M7.5 14h2M11 14h2M14.5 14h2M7.5 17h2M11 17h2"/>`,
  wallet: `<path d="M17.5 6V4.6c0-.9-.7-1.6-1.6-1.6H5.6A2.6 2.6 0 0 0 3 5.6v12.8A2.6 2.6 0 0 0 5.6 21h12.8a2.6 2.6 0 0 0 2.6-2.6V8.6A2.6 2.6 0 0 0 18.4 6H5.6"/><circle cx="16.6" cy="13.6" r="1.3"/>`,
  list: `<path d="M3.8 6.6l1.7 1.7L8.8 5M3.8 13.6l1.7 1.7 3.3-3.3"/><path d="M12.5 7h7.7M12.5 14h7.7M4 20h16.2"/>`,
  share: `<path d="M12 14.5V3.5M7.8 7.6 12 3.4l4.2 4.2"/><path d="M5 11.5v7A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5v-7"/>`,
  heart: `<path d="M12 20.3s-7.4-4.5-9.1-9.3C1.7 7.6 4 4.6 7.3 4.6c2 0 3.6 1.1 4.7 2.8 1.1-1.7 2.7-2.8 4.7-2.8 3.3 0 5.6 3 4.4 6.4-1.7 4.8-9.1 9.3-9.1 9.3z"/>`,
  lock: `<rect x="4.5" y="10.5" width="15" height="10" rx="2.6"/><path d="M8 10.5V7.6a4 4 0 0 1 8 0v2.9"/><path d="M12 14.4v2.2"/>`,
  unlock: `<rect x="4.5" y="10.5" width="15" height="10" rx="2.6"/><path d="M8 10.5V7.6a4 4 0 0 1 7.7-1.6"/><path d="M12 14.4v2.2"/>`,
  car: `<path d="M3.5 16.5v-3.3c0-.6.2-1.2.6-1.7l2.2-2.8a3 3 0 0 1 2.4-1.2h6.6a3 3 0 0 1 2.4 1.2l2.2 2.8c.4.5.6 1.1.6 1.7v3.3"/><path d="M3.5 16.5h17M6 12.2h12"/><circle cx="7.5" cy="17.3" r="1.8"/><circle cx="16.5" cy="17.3" r="1.8"/>`,
  moon: `<path d="M19.8 14.6A8 8 0 1 1 9.4 4.2a6.3 6.3 0 0 0 10.4 10.4z"/>`,
  hotel: `<rect x="5" y="3.5" width="14" height="17" rx="1.6"/><path d="M9 7.5h1.6M13.4 7.5H15M9 11h1.6M13.4 11H15M9 14.5h1.6M13.4 14.5H15M10.4 20.5v-2.8h3.2v2.8"/>`,
  cabin: `<path d="M2.8 11.2 12 4l9.2 7.2"/><path d="M5.5 9.3v11.2h13V9.3"/><path d="M10 20.5v-5h4v5"/><path d="M16.3 6.5V3.8h2.1v4.3"/>`,
  cat: `<path d="M5 10.5V4.2l3.6 3h6.8L19 4.2v6.3"/><path d="M5 10.5c0 5 3.1 9 7 9s7-4 7-9"/><path d="M9.4 12.3h.01M14.6 12.3h.01" stroke-width="2.6"/><path d="M11 15.2h2l-1 1.1z"/>`,
  sparkle: `<path d="M11 3.2c.6 4.3 2.8 6.5 7.1 7.1-4.3.6-6.5 2.8-7.1 7.1-.6-4.3-2.8-6.5-7.1-7.1 4.3-.6 6.5-2.8 7.1-7.1z"/><path d="M18.4 15.4c.3 1.6 1 2.3 2.6 2.6-1.6.3-2.3 1-2.6 2.6-.3-1.6-1-2.3-2.6-2.6 1.6-.3 2.3-1 2.6-2.6z"/>`,
  flame: `<path d="M12 21c-3.9 0-6.6-2.7-6.6-6.2 0-3.9 3.2-6 4.1-9.8 2.6 1.6 3.7 3.9 3.6 6.3 1-.7 1.7-1.9 1.9-3.1 2.1 1.6 3.6 4 3.6 6.6 0 3.5-2.7 6.2-6.6 6.2z"/><path d="M12 21c-1.5 0-2.6-1.1-2.6-2.5 0-1.6 1.3-2.4 1.7-4 1.1.7 1.5 1.6 1.5 2.6.4-.3.7-.8.8-1.3.8.7 1.2 1.7 1.2 2.7 0 1.4-1.1 2.5-2.6 2.5z"/>`,
  glass: `<path d="M8 3h8l-.4 5.6a3.6 3.6 0 0 1-7.2 0z"/><path d="M12 12.2V20M8.5 20.5h7"/><path d="M8.3 6.4h7.4"/>`,
  bed: `<path d="M3 18.5V6.5M3 14.2h18v4.3M21 14.2v-2.4a3 3 0 0 0-3-3h-6.8v5.4"/><circle cx="7.1" cy="11.2" r="1.8"/>`,
  plus: `<path d="M12 5v14M5 12h14"/>`,
  minus: `<path d="M5 12h14"/>`,
  check: `<path d="M5 12.6l4.4 4.4L19 7.4"/>`,
  x: `<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>`,
  copy: `<rect x="8.5" y="8.5" width="12" height="12" rx="2.6"/><path d="M15.5 8.5V6a2.5 2.5 0 0 0-2.5-2.5H6A2.5 2.5 0 0 0 3.5 6v7A2.5 2.5 0 0 0 6 15.5h2.5"/>`,
  arrow: `<path d="M4.5 12h15M13.5 6l6 6-6 6"/>`,
  camera: `<path d="M4.5 8.2h3l1.6-2.4h5.8l1.6 2.4h3a1.5 1.5 0 0 1 1.5 1.5v8.8a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5V9.7a1.5 1.5 0 0 1 1.5-1.5z"/><circle cx="12" cy="13.4" r="3.4"/>`,
  trash: `<path d="M4 6.5h16M9.5 6.5V4.6c0-.6.5-1.1 1.1-1.1h2.8c.6 0 1.1.5 1.1 1.1v1.9"/><path d="M6.2 6.5l.9 12.6a2 2 0 0 0 2 1.9h5.8a2 2 0 0 0 2-1.9l.9-12.6M10 10.5v6.5M14 10.5v6.5"/>`,
  pencil: `<path d="M4 20h4.2L19.3 8.9a2.9 2.9 0 0 0-4.2-4.2L4 15.8z"/><path d="M13.6 6.2l4.2 4.2"/>`,
  cake: `<path d="M3.8 20.5h16.4M5 20.5v-7.2a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v7.2"/><path d="M5 15.6c1.2 1 2.3 1 3.5 0s2.3-1 3.5 0 2.3 1 3.5 0 2.3-1 3.5 0"/><path d="M12 11.3V8"/><path d="M12 3.4c.9 1 1.3 1.9.8 2.7a1 1 0 0 1-1.6 0c-.5-.8-.1-1.7.8-2.7z"/>`,
  chevron: `<path d="M6 9.5l6 6 6-6"/>`,
  star: `<path d="M12 3.6l2.5 5.2 5.7.8-4.1 4 1 5.7L12 16.6l-5.1 2.7 1-5.7-4.1-4 5.7-.8z"/>`,
  pin: `<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>`,
  reset: `<path d="M4.2 12a7.8 7.8 0 1 0 2.3-5.5"/><path d="M4 3.8v4.4h4.4"/>`,
  skyline: `<path d="M2.8 20.5h18.4M4.5 20.5V11.2h4.1v9.3M8.6 20.5V6.2h5.2v14.3M13.8 20.5V9.6h5.7v10.9"/><path d="M10.6 9.4h1.4M10.6 12.6h1.4M10.6 15.8h1.4M16 12.8h1.4M16 15.8h1.4"/>`,
  watch: `<path d="M12 4.2 21 19.6H3z"/><path d="M12 10v4.4M12 17.1h.01"/>`,
  clock: `<circle cx="12" cy="12" r="8.6"/><path d="M12 7.4V12l3 2"/>`,
  road: `<path d="M8.5 3.5 5 20.5M15.5 3.5l3.5 17M12 4.5v2.5M12 10.5v3M12 17v3"/>`,
  link: `<path d="M10 14a4.2 4.2 0 0 0 6 .2l3-3a4.2 4.2 0 0 0-6-6l-1.2 1.2"/><path d="M14 10a4.2 4.2 0 0 0-6-.2l-3 3a4.2 4.2 0 0 0 6 6l1.2-1.2"/>`
};

export function icon(name, cls = "") {
  return `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${P[name] || ""}</svg>`;
}

/* The brand mark: a little planet with an orbit and two moons, one per twin. */
export function mark() {
  return `<svg class="mark" viewBox="0 0 40 40" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="mk-g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#ff5fa8"/><stop offset=".55" stop-color="#ff9a62"/><stop offset="1" stop-color="#ffd166"/>
      </linearGradient>
    </defs>
    <circle cx="20" cy="20" r="12.5" fill="url(#mk-g)"/>
    <ellipse cx="20" cy="20" rx="19" ry="6.2" fill="none" stroke="#4fe3c1" stroke-width="1.6" transform="rotate(-22 20 20)"/>
    <path d="M13.5 15.5a8 8 0 0 1 7-4.3" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.6" stroke-linecap="round"/>
    <circle cx="3.6" cy="25.6" r="2.4" fill="#ff5fa8"/><circle cx="36.4" cy="14.4" r="2.4" fill="#4fe3c1"/>
  </svg>`;
}
