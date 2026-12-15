/**
 * Randy & Riley turn 26: the birthday planner.
 * Plain ES modules, no build step. Five tabs: Trip, Crew, Weekend, Money, To-dos.
 */
import { INITIAL_DATA, ROUND5 } from "./data.js?v=20261215x";
import { icon, mark } from "./icons.js?v=20261215x";
import { inviteArt, poster, POSTER_KINDS } from "./art.js?v=20261215x";
import * as M from "./model.js?v=20261215x";
import * as Song from "./song.js?v=20261215x";
import * as Shared from "./shared.js?v=20261215x";
import * as Intro from "./intro.js?v=20261215x";

/* ------------------------------------------------------------------ */
/* Setup                                                               */
/* ------------------------------------------------------------------ */

const KEY = "twin-bday:v3";
const OLD_KEY = "twin-bday:v2";
const TWINS = ["Randy", "Riley"];
const BIRTHDAY = new Date(2026, 11, 27);
/* Midnight Eastern on Dec 27, the moment they turn 26. */
const BIRTHDAY_AT = Date.parse("2026-12-27T00:00:00-05:00");
const TWIN_PHOTO = { Randy: "assets/twins/randy.jpg", Riley: "assets/twins/riley.jpg" };
const REEL_DEFAULT = Array.from({ length: 24 }, (_, i) => ({ id: `r${String(i + 1).padStart(2, "0")}`, src: `assets/reel/${String(i + 1).padStart(2, "0")}.jpg` }));
const SHARED_KEYS = ["song", "photos", "people", "reel"];
/* The rest of the plan, saved as JSON text so any key or list shape is safe. */
const PLAN_KEYS = ["trips", "locked", "votes", "settings", "items", "done", "custom"];
const REDUCED = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

const TABS = [
  { id: "trip", label: "Trip", icon: "planet", title: "The trip" },
  { id: "crew", label: "Crew", icon: "users", title: "The crew" },
  { id: "weekend", label: "Weekend", icon: "calendar", title: "The weekend" },
  { id: "money", label: "Money", icon: "wallet", title: "The money" },
  { id: "todos", label: "To-dos", icon: "list", title: "To-dos" }
];
const TAB_ALIAS = { trips: "trip", details: "crew", todo: "todos" };

const TRIP_LOOK = {
  "richmond-hilton": { short: "Richmond", art: "city", accent: "pink", stay: "hilton" },
  "cville-hybrid": { short: "C'ville", art: "cabin", accent: "mint", stay: "cabin" },
  "raleigh-full-send": { short: "Raleigh", art: "sun", accent: "amber", stay: "hilton" },
  "charlotte-big-scene": { short: "Charlotte", art: "city", accent: "violet", stay: "cabin" },
  "newhope-river-town": { short: "New Hope", art: "cabin", accent: "pink", stay: "cabin" }
};
const ACCENTS = [
  { id: "pink", label: "Pink" },
  { id: "mint", label: "Mint" },
  { id: "amber", label: "Gold" },
  { id: "violet", label: "Violet" }
];
const CATEGORY = {
  travel: { label: "On the road", cls: "k-road" },
  novelty_you: { label: "Randy's pick", cls: "k-randy" },
  sentimental_riley: { label: "Riley's pick", cls: "k-riley" },
  food_drink: { label: "Food & drinks", cls: "k-food" }
};
const OWNERS = ["Both", "Randy", "Riley"];
const STATUS_CLS = { in: "st-in", maybe: "st-maybe", out: "st-out" };

const clampNum = (v, lo, hi, d = lo) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d;
};
const str = (v, max = 120) => String(v ?? "").trim().slice(0, max);
const uid = (p) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/* ------------------------------------------------------------------ */
/* State                                                               */
/* ------------------------------------------------------------------ */

function sanitizeTrip(t, i = 0) {
  if (!t || typeof t !== "object") return null;
  const id = str(t.id, 40).replace(/[^\w-]/g, "") || `trip-${i}`;
  const lk = t.look || TRIP_LOOK[id] || {};
  const timeline = (Array.isArray(t.timeline) ? t.timeline : []).slice(0, 24).map((it, n) => ({
    id: str(it && it.id, 60).replace(/[^\w-]/g, "") || `${id}-p${n}`,
    day: M.DAY_KEYS.includes(it && it.day) ? it.day : "Dec 27 (BDAY)",
    timeSlot: M.SLOTS.includes(it && it.timeSlot) ? it.timeSlot : "Evening",
    title: str(it && it.title, 100) || "Untitled plan",
    category: CATEGORY[it && it.category] ? it.category : "food_drink",
    estimatedTotalCost: Math.round(clampNum(it && it.estimatedTotalCost, 0, 100000, 0)),
    splitBy: it && it.splitBy === "twins_only" ? "twins_only" : "all_guests"
  }));
  const stay = t.stay === "cabin" || t.stay === "hilton" ? t.stay : (TRIP_LOOK[id] && TRIP_LOOK[id].stay) || "hilton";
  return {
    id,
    name: str(t.name, 60) || "Untitled trip",
    city: str(t.city, 60),
    tagline: str(t.tagline, 160),
    driveHoursFromBaltimore: clampNum(t.driveHoursFromBaltimore, 0, 24, 3),
    driveHoursFromMorgantown: clampNum(t.driveHoursFromMorgantown, 0, 24, 3),
    vibeScores: {
      sentimental: Math.round(clampNum(t.vibeScores && t.vibeScores.sentimental, 0, 10, 5)),
      novelty: Math.round(clampNum(t.vibeScores && t.vibeScores.novelty, 0, 10, 5))
    },
    baseLodgingPerNight: {
      hilton: Math.round(clampNum(t.baseLodgingPerNight && t.baseLodgingPerNight.hilton, 0, 5000, 200)),
      cabin: Math.round(clampNum(t.baseLodgingPerNight && t.baseLodgingPerNight.cabin, 0, 10000, 350))
    },
    stay,
    pros: (Array.isArray(t.pros) ? t.pros : []).map((x) => str(x, 140)).filter(Boolean).slice(0, 8),
    cons: (Array.isArray(t.cons) ? t.cons : []).map((x) => str(x, 140)).filter(Boolean).slice(0, 8),
    timeline,
    look: {
      short: str(lk.short, 18) || str(t.name, 18) || "Trip",
      art: POSTER_KINDS.some((k) => k.id === lk.art) ? lk.art : "city",
      accent: ACCENTS.some((a) => a.id === lk.accent) ? lk.accent : "violet"
    }
  };
}

function defaultTrips() {
  return INITIAL_DATA.scenarios.map((sc, i) => sanitizeTrip({ ...JSON.parse(JSON.stringify(sc)), look: TRIP_LOOK[sc.id] }, i));
}
const DEFAULT_TRIPS_JSON = JSON.stringify(defaultTrips());

function seedPeople() {
  const g = INITIAL_DATA.defaultConstraints.guestCounts;
  const out = [];
  const mk = (n, from, ride, stays) => {
    for (let i = 0; i < n; i += 1) out.push({ id: `p-${ride}-${i + 1}`, name: "", from, ride, stays, status: "maybe" });
  };
  mk(g.baltimoreFriends || 0, "Baltimore", "randy", true);
  mk(g.morgantownFriends || 0, "Morgantown", "riley", true);
  mk(g.localDestinationFriends || 0, "Lives there", "local", false);
  return out;
}

function sanitizePerson(p) {
  if (!p || typeof p !== "object") return null;
  const ride = M.RIDES.some((r) => r.id === p.ride) ? p.ride : "own";
  return {
    id: str(p.id, 40).replace(/[^\w-]/g, "") || uid("p"),
    name: str(p.name, 40),
    from: str(p.from, 40),
    ride,
    stays: ride === "local" ? false : p.stays !== false,
    status: M.STATUS.some((s) => s.id === p.status) ? p.status : "maybe"
  };
}

function defaultState() {
  return {
    v: 3,
    trips: defaultTrips(),
    viewing: INITIAL_DATA.scenarios[1].id,
    locked: null,
    votes: { Randy: null, Riley: null },
    settings: { nights: 2, hiltonDeal: true, cat: "sitter", stayPicked: false },
    people: seedPeople(),
    photos: {},
    items: {},
    done: {},
    custom: [],
    song: null,
    reel: { added: [], hidden: [] },
    filter: "all"
  };
}

function cleanReel(r) {
  const out = { added: [], hidden: [] };
  if (!r || typeof r !== "object") return out;
  const added = Array.isArray(r.added) ? r.added : r.added && typeof r.added === "object" ? Object.values(r.added) : [];
  out.added = added
    .filter((x) => x && typeof x.id === "string" && typeof x.src === "string" && /^data:image\/(jpeg|png|webp);base64,/.test(x.src) && x.src.length < 400000)
    .map((x) => ({ id: str(x.id, 40), src: x.src, at: Number(x.at) || 0 }))
    .sort((a, b) => a.at - b.at)
    .slice(0, 24);
  const hidden = Array.isArray(r.hidden) ? r.hidden : r.hidden && typeof r.hidden === "object" ? Object.keys(r.hidden).filter((k) => r.hidden[k]) : [];
  out.hidden = hidden.filter((h) => typeof h === "string").slice(0, 40);
  return out;
}

function cleanSong(s) {
  if (!s || typeof s !== "object") return null;
  const parsed = Song.parseSong(s.url);
  if (!parsed || (parsed.kind !== "youtube" && parsed.kind !== "audio")) return null;
  return { url: str(s.url, 400), title: str(s.title, 80) };
}

function cleanPhotos(p, ids) {
  const out = {};
  if (!p || typeof p !== "object") return out;
  for (const k of Object.keys(p)) {
    if (!ids.has(k)) continue;
    if (typeof p[k] === "string" && /^data:image\/(jpeg|png|webp);base64,/.test(p[k]) && p[k].length < 600000) out[k] = p[k];
  }
  return out;
}

function mergeState(base, saved) {
  if (!saved || typeof saved !== "object") return base;
  const trips = (Array.isArray(saved.trips) ? saved.trips.map((t, i) => sanitizeTrip(t, i)).filter(Boolean) : []).slice(0, 8);
  const seen = new Set();
  const list = (trips.length ? trips : base.trips).filter((t) => (seen.has(t.id) ? false : seen.add(t.id)));
  const ids = list.map((t) => t.id);
  const pick = (v) => (ids.includes(v) ? v : null);
  const s = saved.settings || {};
  const people = Array.isArray(saved.people) ? saved.people.map(sanitizePerson).filter(Boolean).slice(0, 40) : base.people;
  const photoIds = new Set([...TWINS, ...people.map((p) => p.id)]);
  return {
    ...base,
    trips: list,
    viewing: pick(saved.viewing) || (ids.includes(base.viewing) ? base.viewing : ids[0]),
    locked: pick(saved.locked),
    votes: { Randy: pick(saved.votes && saved.votes.Randy), Riley: pick(saved.votes && saved.votes.Riley) },
    settings: {
      nights: s.nights === 3 ? 3 : 2,
      hiltonDeal: typeof s.hiltonDeal === "boolean" ? s.hiltonDeal : base.settings.hiltonDeal,
      cat: M.CATS.some((c) => c.id === s.cat) ? s.cat : base.settings.cat,
      stayPicked: !!s.stayPicked
    },
    people,
    photos: cleanPhotos(saved.photos, photoIds),
    items: saved.items && typeof saved.items === "object" ? saved.items : {},
    done: saved.done && typeof saved.done === "object" ? saved.done : {},
    custom: (Array.isArray(saved.custom) ? saved.custom : [])
      .filter((t) => t && t.id && t.title)
      .slice(0, 40)
      .map((t) => ({
        id: str(t.id, 40),
        title: str(t.title, 140),
        owner: OWNERS.includes(t.owner) ? t.owner : "Both",
        stage: M.STAGES.some((g) => g.id === t.stage) ? t.stage : "book"
      })),
    song: cleanSong(saved.song),
    reel: cleanReel(saved.reel),
    filter: ["all", "Randy", "Riley"].includes(saved.filter) ? saved.filter : "all"
  };
}

/* The last version kept a different shape. Carry over what still fits. */
function fromV2(old) {
  const s = old.settings || {};
  const mode = s.lodgingMode;
  const trips = Array.isArray(old.trips)
    ? old.trips.map((t) => ({ ...t, name: t.name === "The Hybrid Cabin" ? "The Blue Ridge Cabin" : t.name, stay: mode === "cabin_rental" ? "cabin" : mode === "hilton_discount" ? "hilton" : (TRIP_LOOK[t.id] || {}).stay }))
    : undefined;
  return {
    trips,
    viewing: old.viewing,
    locked: old.locked,
    votes: old.votes,
    settings: { nights: s.nights, hiltonDeal: s.hiltonOn, cat: s.catMode === "travels_to_bmore" ? "baltimore" : "tbd" },
    photos: old.photos,
    items: old.items,
    done: old.done,
    custom: old.custom
  };
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return mergeState(defaultState(), JSON.parse(raw));
    const old = localStorage.getItem(OLD_KEY);
    if (old) return mergeState(defaultState(), fromV2(JSON.parse(old)));
  } catch {
    /* fall through to a fresh plan */
  }
  return defaultState();
}

let state = load();
const ui = { tab: "trip", sheet: null, entered: false, open: new Set(), adding: false, enterAnim: true };

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    toast("This browser won't save changes. Try a smaller photo.", "watch");
  }
}

function set(patch) {
  const before = state;
  state = { ...state, ...patch };
  save();
  render();
  if (Shared.enabled()) pushShared(before, patch);
}

/* ------------------------------------------------------------------ */
/* Shared: the song, photos, crew and reel match on every device       */
/* ------------------------------------------------------------------ */

let syncNote = false;
function syncFailed() {
  if (syncNote) return;
  syncNote = true;
  toast("Couldn't reach the shared copy. Changes stay on this device for now.", "watch");
}

function pushShared(before, patch) {
  const jobs = [];
  if ("song" in patch && JSON.stringify(before.song) !== JSON.stringify(state.song)) jobs.push(Shared.put("song", state.song));
  if ("people" in patch && JSON.stringify(before.people) !== JSON.stringify(state.people)) jobs.push(Shared.put("people", state.people));
  if ("photos" in patch) {
    const keys = new Set([...Object.keys(before.photos), ...Object.keys(state.photos)]);
    for (const k of keys) if (before.photos[k] !== state.photos[k]) jobs.push(Shared.put(`photos/${k}`, state.photos[k] || null));
  }
  if ("reel" in patch) {
    const was = new Map(before.reel.added.map((x) => [x.id, x]));
    const now = new Map(state.reel.added.map((x) => [x.id, x]));
    for (const [id, x] of now) if (!was.has(id)) jobs.push(Shared.put(`reel/added/${id}`, x));
    for (const id of was.keys()) if (!now.has(id)) jobs.push(Shared.put(`reel/added/${id}`, null));
    for (const h of state.reel.hidden) if (!before.reel.hidden.includes(h)) jobs.push(Shared.put(`reel/hidden/${h}`, true));
    for (const h of before.reel.hidden) if (!state.reel.hidden.includes(h)) jobs.push(Shared.put(`reel/hidden/${h}`, null));
  }
  for (const k of PLAN_KEYS) {
    if (k in patch && JSON.stringify(before[k]) !== JSON.stringify(state[k])) jobs.push(Shared.put(`state/${k}`, JSON.stringify(state[k])));
  }
  Promise.all(jobs).catch(syncFailed);
}

/** Once per shared plan: add the round five trips (Charlotte, New Hope) and refresh Richmond if nobody edited it. */
async function migrateRound5() {
  if (!Shared.enabled()) return;
  let remote;
  try {
    remote = await Shared.pull();
  } catch {
    return;
  }
  if (remote.migrations && remote.migrations.r5) return;
  try {
    await Shared.put("migrations/r5", true);
  } catch {
    return;
  }
  const trips = state.trips.slice();
  const i = trips.findIndex((t) => t.id === "richmond-hilton");
  const oldRichmond = JSON.stringify(defaultTrips().find((t) => t.id === "richmond-hilton"));
  if (i >= 0 && JSON.stringify(trips[i]) === oldRichmond) trips[i] = sanitizeTrip({ ...ROUND5.richmond, look: TRIP_LOOK["richmond-hilton"] }, i);
  for (const key of ["charlotte", "newhope"]) {
    const t = ROUND5[key];
    if (!trips.some((x) => x.id === t.id) && trips.length < 8) trips.push(sanitizeTrip({ ...JSON.parse(JSON.stringify(t)), look: TRIP_LOOK[t.id] }, trips.length));
  }
  if (JSON.stringify(trips) !== JSON.stringify(state.trips)) set({ trips });
}

/** Once per shared plan: Randy chose to drop C'ville and Raleigh (Dec 15). */
async function dropOldTrips() {
  if (!Shared.enabled()) return;
  let remote;
  try {
    remote = await Shared.pull();
  } catch {
    return;
  }
  if (remote.migrations && remote.migrations.r5b) return;
  try {
    await Shared.put("migrations/r5b", true);
  } catch {
    return;
  }
  const gone = ["cville-hybrid", "raleigh-full-send"];
  const trips = state.trips.filter((t) => !gone.includes(t.id));
  if (trips.length === state.trips.length || !trips.length) return;
  const patch = { trips };
  if (gone.includes(state.locked)) patch.locked = null;
  const votes = { ...state.votes };
  for (const k of Object.keys(votes)) if (gone.includes(votes[k])) votes[k] = null;
  patch.votes = votes;
  if (gone.includes(state.viewing)) patch.viewing = trips[0].id;
  set(patch);
}

/** Take what everyone else saved. If the shared copy is new, start it from this device. */
async function pullShared() {
  let remote;
  try {
    remote = await Shared.pull();
  } catch {
    syncFailed();
    return;
  }
  const seed = [];
  const next = {};
  if ("song" in remote) next.song = cleanSong(remote.song);
  else if (state.song) seed.push(Shared.put("song", state.song));
  if (Array.isArray(remote.people)) {
    const people = remote.people.map(sanitizePerson).filter(Boolean).slice(0, 40);
    if (people.length) next.people = people;
  } else seed.push(Shared.put("people", state.people));
  const ids = new Set([...TWINS, ...(next.people || state.people).map((x) => x.id)]);
  if (remote.photos && typeof remote.photos === "object") next.photos = cleanPhotos(remote.photos, ids);
  else for (const [k, v] of Object.entries(state.photos)) seed.push(Shared.put(`photos/${k}`, v));
  if (remote.reel) next.reel = cleanReel(remote.reel);
  else {
    for (const x of state.reel.added) seed.push(Shared.put(`reel/added/${x.id}`, x));
    for (const h of state.reel.hidden) seed.push(Shared.put(`reel/hidden/${h}`, true));
  }
  if ("photos" in next && !remote.photos) delete next.photos;
  const rs = remote.state && typeof remote.state === "object" ? remote.state : {};
  const incoming = {};
  for (const k of PLAN_KEYS) {
    if (typeof rs[k] === "string") {
      try {
        incoming[k] = JSON.parse(rs[k]);
      } catch {
        /* skip a broken entry */
      }
    } else seed.push(Shared.put(`state/${k}`, JSON.stringify(state[k])));
  }
  if (Object.keys(incoming).length) {
    const merged = mergeState(defaultState(), { ...state, ...incoming });
    for (const k of Object.keys(incoming)) next[k] = merged[k];
    if (merged.viewing !== state.viewing) next.viewing = merged.viewing;
  }
  Promise.all(seed).catch(syncFailed);
  const changed = Object.keys(next).filter((k) => JSON.stringify(next[k]) !== JSON.stringify(state[k]));
  if (!changed.length) return;
  const songChanged = changed.includes("song");
  state = { ...state, ...next };
  save();
  if (songChanged) Song.prepare(state.song && state.song.url);
  render();
  if (ui.sheet && ui.sheet.type === "reel") renderLayer();
}
const setSettings = (patch) => set({ settings: { ...state.settings, ...patch } });

/* ------------------------------------------------------------------ */
/* Derived                                                             */
/* ------------------------------------------------------------------ */

const trip = (id) => state.trips.find((t) => t.id === id) || state.trips[0];
const cur = () => trip(state.locked || state.viewing);
const PHONE_Q = typeof matchMedia === "function" ? matchMedia("(max-width: 899px)") : null;
const isPhone = () => !!(PHONE_Q && PHONE_Q.matches);
const short = (t) => (t && t.look && t.look.short) || (t && t.name) || "Trip";

function sheetFor(t) {
  return M.costSheet(t, {
    people: state.people,
    nights: state.settings.nights,
    stay: t.stay,
    hiltonDeal: state.settings.hiltonDeal,
    cat: state.settings.cat,
    items: state.items
  });
}

function todos() {
  const t = cur();
  const list = M.buildTodos({
    trip: t,
    locked: state.locked,
    stay: t.stay,
    nights: state.settings.nights,
    cat: state.settings.cat,
    people: state.people,
    sheet: sheetFor(t),
    decided: { stay: state.settings.stayPicked }
  }).map((x) => ({ ...x, done: x.auto ? x.done : !!state.done[x.id] }));
  const custom = state.custom.map((c) => ({ ...c, hint: "", custom: true, done: !!state.done[c.id] }));
  return [...list, ...custom];
}

function daysToGo() {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((BIRTHDAY - today) / 86400000);
}

function countParts(now = Date.now()) {
  const left = Math.max(0, BIRTHDAY_AT - now);
  const sec = Math.floor(left / 1000);
  return { left, d: Math.floor(sec / 86400), h: Math.floor((sec % 86400) / 3600), m: Math.floor((sec % 3600) / 60), s: sec % 60 };
}

const pad2 = (n) => String(n).padStart(2, "0");

/** Days, hours, minutes and seconds to midnight on Dec 27. */
function countdown(cls = "") {
  const c = countParts();
  if (!c.left) {
    const after = Date.now() - BIRTHDAY_AT > 86400000;
    return `<div class="cd cd-done ${cls}"><span>${after ? "Hope it was a great one" : "Happy birthday, you two"}</span></div>`;
  }
  const unit = (k, v, label) => `<span class="cd-u"><b data-cd="${k}">${pad2(v)}</b><small>${label}</small></span>`;
  return `<div class="cd ${cls}" role="timer" aria-label="Time until Dec 27">
    ${unit("d", c.d, "days")}<i aria-hidden="true">:</i>${unit("h", c.h, "hrs")}<i aria-hidden="true">:</i>${unit("m", c.m, "min")}<i aria-hidden="true">:</i>${unit("s", c.s, "sec")}
  </div>`;
}

let lastLeft = null;
function tick() {
  const c = countParts();
  if (!c.left && lastLeft) {
    lastLeft = 0;
    render();
    return;
  }
  lastLeft = c.left;
  for (const el of document.querySelectorAll("[data-cd]")) {
    const v = pad2(c[el.dataset.cd]);
    if (el.textContent !== v) el.textContent = v;
  }
}

/* ------------------------------------------------------------------ */
/* Photo reel: two columns rolling opposite ways                       */
/* ------------------------------------------------------------------ */

function reelPhotos() {
  const hidden = new Set(state.reel.hidden);
  return [...REEL_DEFAULT.filter((x) => !hidden.has(x.id)), ...state.reel.added];
}

function reelColumn(list, dir) {
  if (!list.length) return "";
  const imgs = list.map((x) => `<img src="${x.src}" alt="" loading="lazy" decoding="async" />`).join("");
  const secs = Math.max(24, list.length * 7);
  return `<div class="reel-col reel-${dir}"><div class="reel-track" style="--dur:${secs}s">${imgs}${imgs}</div></div>`;
}

function reelColumns() {
  const all = reelPhotos();
  const left = all.filter((_, i) => i % 2 === 0);
  const right = all.filter((_, i) => i % 2 === 1);
  return { left: reelColumn(left, "down"), right: reelColumn(right.length ? right : left, "up") };
}

/** Phones and tablets: the reel sits on the Trip tab. */
function reelCard() {
  const { left, right } = reelColumns();
  return `<section class="card reel-card" aria-label="Photos of Randy and Riley">
    <div class="reel-pair">${left}${right}</div>
    <button type="button" class="reel-edit" data-action="reel-open">${icon("camera", "xs")}Photos</button>
  </section>`;
}

/** Phones: two slim rows of photos, rolling in opposite directions. */
function reelStrip() {
  const all = reelPhotos();
  if (!all.length) return "";
  const a = all.filter((_, i) => i % 2 === 0);
  const b = all.filter((_, i) => i % 2 === 1);
  const row = (list, dir) => {
    const imgs = list.map((x) => `<img src="${x.src}" alt="" loading="lazy" decoding="async" />`).join("");
    return `<div class="strip-row strip-${dir}"><div class="strip-track" style="--dur:${Math.max(26, list.length * 6)}s">${imgs}${imgs}</div></div>`;
  };
  return `<section class="strip" aria-label="Photos of Randy and Riley">
    ${row(a, "right")}${row(b.length ? b : a, "left")}
    <button type="button" class="strip-edit" data-action="reel-open" aria-label="Edit photos">${icon("camera", "xs")}</button>
  </section>`;
}

/** Wide screens: the reel fills the side margins. */
function renderRails() {
  const el = document.getElementById("rails");
  if (!el) return;
  const sig = JSON.stringify(reelPhotos().map((x) => x.id));
  if (el.dataset.sig === sig) return;
  el.dataset.sig = sig;
  const { left, right } = reelColumns();
  el.innerHTML = `<div class="rail rail-l">${left}</div><div class="rail rail-r">${right}</div>`;
}

/* ------------------------------------------------------------------ */
/* Little builders                                                     */
/* ------------------------------------------------------------------ */

function esc(v) {
  return String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
const money = (n, cents) => M.money(n, cents);
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const hrs = (h) => {
  const whole = Math.floor(h);
  const min = Math.round((h - whole) * 60);
  return min ? `${whole}h ${min}m` : `${whole}h`;
};

function initials(name) {
  const n = String(name || "").trim();
  if (!n) return "";
  const parts = n.split(/\s+/);
  return (parts[0][0] + (parts[1] ? parts[1][0] : "")).toUpperCase();
}

const personById = (id) => state.people.find((p) => p.id === id);

/** A round photo, or initials on a colored disc. */
function avatar(key, cls = "") {
  const isTwin = TWINS.includes(key);
  const src = state.photos[key] || (isTwin ? TWIN_PHOTO[key] : "");
  const p = isTwin ? null : personById(key);
  const name = isTwin ? key : p && p.name;
  const tone = isTwin ? (key === "Randy" ? "t-randy" : "t-riley") : `t-${(p && p.ride) || "own"}`;
  if (src) return `<span class="av ${cls}"><img src="${src}" alt="" /></span>`;
  const ini = isTwin ? key.slice(0, 2) : initials(name);
  return `<span class="av ${tone} ${ini ? "" : "av-empty"} ${cls}" aria-hidden="true">${ini ? esc(ini) : icon("users")}</span>`;
}

function photoPicker(key, label, cls = "") {
  return `<label class="av-pick ${cls}" title="${esc(label)}">
    ${avatar(key, cls)}
    <span class="av-cam" aria-hidden="true">${icon("camera")}</span>
    <input type="file" accept="image/*" data-photo="${esc(key)}" class="sr" aria-label="${esc(label)}" />
  </label>`;
}

function seg(action, options, current, label, extra = "") {
  return `<div class="seg ${extra}" role="radiogroup" aria-label="${esc(label)}">${options
    .map(
      (o) =>
        `<button type="button" role="radio" aria-checked="${o.id === current}" class="seg-o ${o.id === current ? "on" : ""}" data-action="${action}" data-value="${esc(o.id)}">${o.html || esc(o.label)}</button>`
    )
    .join("")}</div>`;
}

function sw(action, on, label, id = "") {
  return `<button type="button" role="switch" aria-checked="${on}" aria-label="${esc(label)}" class="sw ${on ? "on" : ""}" data-action="${action}" data-id="${esc(id)}"><i></i></button>`;
}

function fold(key, summary, body) {
  return `<details class="fold" data-fold="${key}" ${ui.open.has(key) ? "open" : ""}>
    <summary>${summary}<span class="fold-chev" aria-hidden="true">${icon("chevron")}</span></summary>
    <div class="fold-body">${body}</div>
  </details>`;
}

/** The slim scene that heads each tab, cut from the same art as the birthday banner. */
function band(tab, sub) {
  const t = TABS.find((x) => x.id === tab);
  return `<header class="band">
    ${inviteArt()}
    <div class="band-text">
      <h1 class="band-title">${esc(t.title)}</h1>
      ${sub ? `<p class="band-sub">${sub}</p>` : ""}
    </div>
  </header>`;
}

function secHead(title, meta = "") {
  return `<div class="sec-h"><h2>${title}</h2>${meta ? `<span>${meta}</span>` : ""}</div>`;
}

/* ------------------------------------------------------------------ */
/* Chrome: top bar, tabs                                               */
/* ------------------------------------------------------------------ */

function renderTop() {
  const song = state.song;
  const playing = Song.isPlaying();
  document.getElementById("topbar").innerHTML = `
    <a class="brand" href="#/trip" aria-label="Randy and Riley's birthday">${mark()}<span>R&amp;R <b>26</b></span></a>
    <div class="top-actions">
      ${
        song
          ? `<button type="button" class="pill-btn ${playing ? "is-playing" : ""}" data-action="song-toggle" aria-label="${playing ? "Pause" : "Play"} ${esc(song.title || "the song")}">
              <span class="eq" aria-hidden="true"><i></i><i></i><i></i></span>
              <span class="pill-txt">${esc(song.title || "Our song")}</span>
              ${icon(playing ? "pause" : "play", "xs")}
            </button>
            <button type="button" class="icon-btn" data-action="song-open" aria-label="Change the song">${icon("music")}</button>`
          : `<button type="button" class="pill-btn" data-action="song-open">${icon("music", "xs")}<span class="pill-txt">Add a song</span></button>`
      }
      <button type="button" class="icon-btn" data-action="reel-open" aria-label="Photo reel">${icon("camera")}</button>
      <button type="button" class="icon-btn accent" data-action="share" aria-label="Share the plan">${icon("share")}</button>
    </div>`;
}

function renderTabs() {
  const left = todos().filter((t) => !t.done).length;
  document.getElementById("tabbar").innerHTML = TABS.map(
    (t) => `<a href="#/${t.id}" class="tab ${t.id === ui.tab ? "on" : ""}" ${t.id === ui.tab ? 'aria-current="page"' : ""}>
      ${icon(t.icon)}<span>${t.label}</span>${t.id === "todos" && left ? `<b class="tab-n">${left}</b>` : ""}
    </a>`
  ).join("");
}

/* ------------------------------------------------------------------ */
/* Trip                                                                */
/* ------------------------------------------------------------------ */

function hero() {
  const d = daysToGo();
  const when = d > 1 ? `${d} days to go` : d === 1 ? "Tomorrow" : d === 0 ? "Today" : "Happy birthday";
  return `<section class="hero">
    ${inviteArt()}
    <div class="hero-sticker" aria-hidden="true"><span>26</span></div>
    <div class="hero-text">
      <div class="hosts">
        ${photoPicker("Randy", "Add Randy's photo", "av-hero")}
        ${photoPicker("Riley", "Add Riley's photo", "av-hero")}
      </div>
      <h1 class="hero-names"><span>Randy</span> <em>&amp;</em> <span>Riley</span></h1>
      <p class="hero-sub">Turning 26 · Sun, Dec 27 · <b>${when}</b></p>
      ${countdown("cd-hero")}
    </div>
    <button type="button" class="hero-replay" data-action="intro">${icon("play", "xs")}<span>Intro</span></button>
  </section>`;
}

const hearts = (t) => TWINS.filter((w) => state.votes[w] === t.id);

function tripTile(t) {
  const on = t.id === cur().id;
  const h = hearts(t);
  return `<button type="button" class="tile a-${t.look.accent} ${on ? "on" : ""}" data-action="view" data-id="${esc(t.id)}" aria-pressed="${on}">
    <span class="tile-art">${poster(t.look.art, `tile-${t.id}`)}${state.locked === t.id ? `<span class="tile-lock">${icon("lock", "xs")}</span>` : ""}</span>
    <span class="tile-body">
      <span class="tile-name">${esc(short(t))}</span>
      <span class="tile-meta"><b>${money(sheetFor(t).perStayingFriend)}</b> · ${hrs(Math.min(t.driveHoursFromBaltimore || 99, t.driveHoursFromMorgantown || 99))}</span>
    </span>
    ${h.length ? `<span class="tile-hearts" aria-label="Hearted by ${h.join(" and ")}">${h.map((w) => avatar(w, "av-xs")).join("")}</span>` : ""}
  </button>`;
}

function vibe(label, who, score) {
  return `<div class="vibe ${who === "Riley" ? "v-riley" : "v-randy"}">
    <span class="vibe-l">${label}<small>${who}</small></span>
    <span class="vibe-bar"><i style="width:${score * 10}%"></i></span>
    <span class="vibe-n">${score}</span>
  </div>`;
}

function tripCard(t, focus = false) {
  const sheet = sheetFor(t);
  const locked = state.locked === t.id;
  const lockedOther = state.locked && !locked;
  const both = TWINS.every((w) => state.votes[w] === t.id);
  const on = t.id === cur().id;
  return `<article class="card trip-card a-${t.look.accent} ${on ? "on" : ""} ${locked ? "is-locked" : ""} ${focus ? "is-focus" : ""}" ${focus ? "" : `id="trip-${esc(t.id)}"`}>
    <div class="tc-art" data-action="view" data-id="${esc(t.id)}" role="button" tabindex="0" aria-label="Plan the weekend with ${esc(short(t))}" aria-pressed="${on}">
      ${poster(t.look.art, `card-${t.id}`)}
      <div class="tc-over">
        <span class="tc-city">${icon("pin", "xs")}${esc(t.city || "Somewhere fun")}</span>
        <h2 class="tc-name">${esc(t.name)}</h2>
      </div>
      <button type="button" class="glass-btn tc-edit" data-action="trip-edit" data-id="${esc(t.id)}">${icon("pencil", "xs")}Edit</button>
      ${locked ? `<span class="tc-badge">${icon("lock", "xs")}Locked in</span>` : on ? `<span class="tc-badge tc-viewing">${icon("calendar", "xs")}Planning this one</span>` : ""}
    </div>
    <div class="tc-body">
      ${t.tagline ? `<p class="tc-tag">${esc(t.tagline)}</p>` : ""}
      <dl class="facts">
        <div><dt>From Baltimore</dt><dd>${hrs(t.driveHoursFromBaltimore)}</dd></div>
        <div><dt>From Morgantown</dt><dd>${hrs(t.driveHoursFromMorgantown)}</dd></div>
        <div><dt>Sleep at</dt><dd>${esc(M.STAYS[t.stay].label)}</dd></div>
        <div><dt>Friend pays</dt><dd class="amt">${money(sheet.perStayingFriend)}</dd></div>
      </dl>
      <div class="vibes">
        ${vibe("New city energy", "Randy", t.vibeScores.novelty)}
        ${vibe("Cozy and sentimental", "Riley", t.vibeScores.sentimental)}
      </div>
      ${
        t.pros.length || t.cons.length
          ? fold(
              `why-${t.id}`,
              `<span>Why it's great, what to watch</span>`,
              `<div class="pc">
                ${t.pros.length ? `<ul class="pros">${t.pros.map((x) => `<li>${icon("check", "xs")}<span>${esc(x)}</span></li>`).join("")}</ul>` : ""}
                ${t.cons.length ? `<ul class="cons">${t.cons.map((x) => `<li>${icon("watch", "xs")}<span>${esc(x)}</span></li>`).join("")}</ul>` : ""}
              </div>`
            )
          : ""
      }
      <div class="tc-actions">
        <div class="heart-pair" role="group" aria-label="Who loves this one">
          ${TWINS.map((w) => {
            const on = state.votes[w] === t.id;
            return `<button type="button" class="heart ${on ? "on" : ""} h-${w.toLowerCase()}" data-action="heart" data-who="${w}" data-id="${esc(t.id)}" aria-pressed="${on}">
              ${avatar(w, "av-xs")}<span>${w}</span>${icon("heart", "xs")}
            </button>`;
          }).join("")}
        </div>
        ${
          locked
            ? `<button type="button" class="btn btn-ghost" data-action="unlock">${icon("unlock", "xs")}Unlock</button>`
            : `<button type="button" class="btn btn-primary ${both ? "glow" : ""}" data-action="lock" data-id="${esc(t.id)}">${icon("lock", "xs")}${lockedOther ? "Switch to this" : "Lock it in"}</button>`
        }
      </div>
    </div>
  </article>`;
}

function compareCard() {
  const rows = state.trips.map((t) => ({
    t,
    cost: sheetFor(t).perStayingFriend,
    drive: Math.max(t.driveHoursFromBaltimore, t.driveHoursFromMorgantown),
    vibe: t.vibeScores.novelty + t.vibeScores.sentimental
  }));
  const minCost = Math.min(...rows.map((r) => r.cost));
  const minDrive = Math.min(...rows.map((r) => r.drive));
  const maxVibe = Math.max(...rows.map((r) => r.vibe));
  return `<section class="card compare">
    <h3 class="card-h">Side by side</h3>
    <div class="cmp-row cmp-head" aria-hidden="true"><span></span><span>Friend pays</span><span>Longest drive</span><span>Vibe</span></div>
    ${rows
      .map(
        (r) => `<button type="button" class="cmp-row ${r.t.id === cur().id ? "on" : ""}" data-action="view" data-id="${esc(r.t.id)}">
          <span class="cmp-name"><i class="dot a-${r.t.look.accent}"></i>${esc(short(r.t))}</span>
          <span class="${r.cost === minCost ? "best" : ""}">${money(r.cost)}</span>
          <span class="${r.drive === minDrive ? "best" : ""}">${hrs(r.drive)}</span>
          <span class="${r.vibe === maxVibe ? "best" : ""}">${r.vibe}/20</span>
        </button>`
      )
      .join("")}
    <p class="fine">Green marks the best of each. Prices use each trip's own stay and today's crew.</p>
  </section>`;
}

function viewTrip() {
  const t = cur();
  const h = TWINS.map((w) => state.votes[w]);
  const status = state.locked
    ? `Locked in: ${esc(short(trip(state.locked)))}`
    : h[0] && h[0] === h[1]
      ? `You both picked ${esc(short(trip(h[0])))}`
      : "Tap one, heart it, lock it";
  if (isPhone()) {
    return `${hero()}
    ${reelStrip()}
    ${secHead("Pick the trip", status)}
    <div class="trip-pick" role="group" aria-label="Trips">
      ${state.trips.map(tripTile).join("")}
      ${state.trips.length < 8 ? `<button type="button" class="tile tile-add" data-action="trip-new">${icon("plus", "xs")}<span>Add</span></button>` : ""}
    </div>
    <div class="trip-focus">${tripCard(t, true)}</div>`;
  }
  return `${hero()}
    ${reelCard()}
    ${secHead("Pick the trip", status)}
    <div class="trip-rail" id="trip-row">
      ${state.trips.map((x) => tripCard(x)).join("")}
      ${state.trips.length < 8 ? `<button type="button" class="card trip-add" data-action="trip-new"><span class="trip-add-ico">${icon("plus")}</span><b>Add a trip</b><small>Another city or cabin</small></button>` : ""}
    </div>
    ${compareCard()}`;
}

/* ------------------------------------------------------------------ */
/* Crew                                                                */
/* ------------------------------------------------------------------ */

function personRow(p) {
  const st = M.STATUS.find((s) => s.id === p.status);
  const named = !!p.name.trim();
  const bits = [p.from && (p.ride === "local" ? p.from : `From ${p.from}`), p.ride !== "local" && (p.stays ? "Staying over" : "Not staying")].filter(Boolean);
  return `<li><button type="button" class="person ${p.status === "out" ? "is-out" : ""}" data-action="person-edit" data-id="${esc(p.id)}">
    ${avatar(p.id)}
    <span class="person-main">
      <span class="person-name ${named ? "" : "unnamed"}">${named ? esc(p.name) : "Add their name"}</span>
      <span class="person-sub">${esc(bits.join(" · "))}</span>
    </span>
    <span class="st ${STATUS_CLS[p.status]}">${esc(st.label)}</span>
  </button></li>`;
}

function hostRow(who) {
  const from = who === "Randy" ? "Baltimore" : "Morgantown";
  return `<li><div class="person host">
    ${photoPicker(who, `Add ${who}'s photo`)}
    <span class="person-main">
      <span class="person-name">${who}</span>
      <span class="person-sub">Driving from ${from}</span>
    </span>
    <span class="st st-host">${icon("cake", "xs")}Twin</span>
  </div></li>`;
}

function viewCrew() {
  const c = M.crewCounts(state.people);
  const sub = `${plural(c.everyone, "person", "people")} · ${c.staying} staying over${c.maybe ? ` · ${c.maybe} maybe` : ""}`;
  const groups = M.RIDES.map((r) => {
    const list = state.people.filter((p) => p.ride === r.id);
    const twin = r.id === "randy" ? "Randy" : r.id === "riley" ? "Riley" : null;
    const riders = list.filter((p) => p.status !== "out").length + (twin ? 1 : 0);
    return `<section class="card car r-${r.id}">
      <header class="car-h">
        <span class="car-ico">${icon(r.id === "local" ? "pin" : r.id === "own" ? "road" : "car")}</span>
        <span class="car-t"><b>${esc(r.label)}</b><small>${esc(r.sub)}</small></span>
        <span class="car-n">${twin ? `${riders} in the car` : plural(riders, "person", "people")}</span>
      </header>
      <ul class="people">
        ${twin ? hostRow(twin) : ""}
        ${list.map(personRow).join("")}
        ${!twin && !list.length ? `<li class="people-empty">Nobody here yet</li>` : ""}
      </ul>
      <button type="button" class="add-row" data-action="person-new" data-ride="${r.id}">${icon("userPlus", "xs")}${twin ? `Add to ${twin}'s car` : r.id === "local" ? "Add someone local" : "Add someone"}</button>
    </section>`;
  }).join("");
  return `${band("crew", sub)}
    <div class="crew-grid">${groups}</div>
    <p class="fine center">Tap anyone to set their name, photo, ride and answer. Everyone who opens this page sees the same plan.</p>`;
}

/* ------------------------------------------------------------------ */
/* Weekend                                                             */
/* ------------------------------------------------------------------ */

function tripSwitch() {
  return seg(
    "view",
    state.trips.map((t) => ({ id: t.id, label: short(t), html: `<i class="dot a-${t.look.accent}"></i>${esc(short(t))}${state.locked === t.id ? icon("lock", "xs") : ""}` })),
    cur().id,
    "Which trip",
    "seg-scroll"
  );
}

function stayChoice(t) {
  return seg(
    "stay",
    ["hilton", "cabin"].map((id) => ({ id, label: M.STAYS[id].label, html: `${icon(id === "hilton" ? "hotel" : "cabin", "xs")}${M.STAYS[id].label}` })),
    t.stay,
    "Where everyone sleeps"
  );
}

function nightsChoice() {
  return seg(
    "nights",
    [
      { id: "2", label: "2 nights", html: "2 nights<small>Sat to Mon</small>" },
      { id: "3", label: "3 nights", html: "3 nights<small>Sat to Tue</small>" }
    ],
    String(state.settings.nights),
    "How many nights"
  );
}

function viewWeekend() {
  const t = cur();
  const plans = M.plansFor(t, state.settings.nights, state.items);
  const sheet = sheetFor(t);
  const days = M.tripDays(state.settings.nights)
    .map((d) => {
      const list = plans.filter((p) => p.day === d.key);
      return `<section class="card day ${d.bday ? "is-bday" : ""}">
        <header class="day-h">
          <span class="day-num"><small>${d.dow}</small>${d.num}</span>
          <span class="day-t"><b>${esc(d.bday ? "Birthday" : d.sub)}</b><small>${esc(d.label)}</small></span>
          ${d.bday ? `<span class="day-cake">${icon("cake")}</span>` : ""}
        </header>
        <ul class="plans">
          ${
            list.length
              ? list
                  .map(
                    (p) => `<li class="plan ${p.on ? "" : "is-off"}">
                      <span class="plan-slot">${esc(p.timeSlot === "Late Night" ? "Late" : p.timeSlot === "Afternoon" ? "Aftn" : p.timeSlot === "Morning" ? "Morn" : "Eve")}</span>
                      <span class="plan-main">
                        <span class="plan-title">${esc(p.title)}</span>
                        <span class="plan-sub"><i class="k ${CATEGORY[p.category].cls}"></i>${esc(CATEGORY[p.category].label)} · ${money(p.cost)}${p.splitBy === "twins_only" ? " · you two" : ""}</span>
                      </span>
                      ${sw("plan-toggle", p.on, `${p.on ? "Skip" : "Keep"} ${p.title}`, p.id)}
                    </li>`
                  )
                  .join("")
              : `<li class="plans-empty">Free time</li>`
          }
        </ul>
      </section>`;
    })
    .join("");
  return `${band("weekend", `${esc(short(t))} · ${state.settings.nights} nights · ${esc(M.STAYS[t.stay].label)}`)}
    <section class="card controls">
      <div class="ctl"><span class="ctl-l">Trip</span>${tripSwitch()}</div>
      <div class="ctl-2">
        <div class="ctl"><span class="ctl-l">Nights</span>${nightsChoice()}</div>
        <div class="ctl"><span class="ctl-l">Sleep at</span>${stayChoice(t)}</div>
      </div>
    </section>
    <div class="days">${days}</div>
    <div class="row-end">
      <span class="fine">Switch a plan off to skip it. Weekend total: <b>${money(sheet.total)}</b></span>
      <button type="button" class="btn btn-ghost btn-sm" data-action="trip-edit" data-id="${esc(t.id)}">${icon("pencil", "xs")}Edit plans</button>
    </div>`;
}

/* ------------------------------------------------------------------ */
/* Money                                                               */
/* ------------------------------------------------------------------ */

function receiptGroup(title, sub, lines, subtotal) {
  if (!lines.length) return "";
  return `<div class="rg">
    <div class="rg-h"><b>${title}</b><small>${sub}</small></div>
    <ul class="rl">
      ${lines
        .map(
          (l) => `<li>
            <span class="rl-t"><b>${esc(l.title)}</b><small>${esc(l.detail)}</small></span>
            <span class="rl-a"><b>${money(l.amount)}</b><small>${money(l.each, true)} each</small></span>
          </li>`
        )
        .join("")}
    </ul>
    <div class="rg-sum"><span>Subtotal</span><b>${money(subtotal)}</b></div>
  </div>`;
}

function breakdownText(t, s) {
  return [
    `Randy & Riley turn 26: ${t.name}`,
    `${s.counts.everyone} people, ${state.settings.nights} nights, ${M.STAYS[t.stay].long}`,
    "",
    ...s.lines.map((l) => `${l.title}: ${money(l.amount)} (${money(l.each, true)} each, split ${l.splitCount} ways)`),
    "",
    `Friends staying over: ${money(s.perStayingFriend, true)} each`,
    `Local friends: ${money(s.perLocalFriend, true)} each`,
    `Whole weekend: ${money(s.total)}`
  ].join("\n");
}

function viewMoney() {
  const t = cur();
  const s = sheetFor(t);
  const c = s.counts;
  const by = (pot) => s.lines.filter((l) => l.pot === pot);
  const crew = state.people.filter((p) => p.status !== "out");
  const who = [
    ...TWINS.map((w) => ({ key: w, name: w, sub: "Birthday twin", amt: s.perTwin })),
    ...crew.map((p) => ({
      key: p.id,
      name: p.name || "Name not set",
      sub: p.ride === "local" || !p.stays ? "Sleeps at home" : "Staying over",
      amt: M.owedBy(s, p),
      maybe: p.status === "maybe",
      unnamed: !p.name
    }))
  ];
  return `${band("money", `${esc(short(t))} · ${esc(M.STAYS[t.stay].label)} · ${state.settings.nights} nights`)}
    <section class="card totals">
      <div class="tot-main"><small>Whole weekend</small><b>${money(s.total)}</b><span>${plural(c.everyone, "person", "people")} · ${c.staying} staying over</span></div>
      <div class="tot-row">
        <div class="tot"><small>Each twin</small><b>${money(s.perTwin)}</b></div>
        <div class="tot"><small>Friend staying</small><b>${money(s.perStayingFriend)}</b></div>
        <div class="tot"><small>Local friend</small><b>${money(s.perLocalFriend)}</b></div>
      </div>
    </section>
    <div class="split">
      <section class="card receipt">
        <div class="receipt-top">
          <h3 class="card-h">Every cost</h3>
          ${stayChoice(t)}
        </div>
        ${
          t.stay === "hilton"
            ? `<div class="deal">
                <span><b>Friends &amp; Family rate</b><small>${M.HILTON_DEAL_PCT}% off each room${s.lodging.saved ? `, saves ${money(s.lodging.saved)}` : ""}</small></span>
                ${sw("deal", state.settings.hiltonDeal, "Use the Friends and Family rate")}
              </div>`
            : ""
        }
        ${receiptGroup("Where you sleep", `Split by the ${c.staying} staying over`, by("stay"), s.pots.stay)}
        ${receiptGroup("Shared plans", `Split by all ${c.everyone}`, by("everyone"), s.pots.everyone)}
        ${receiptGroup("Just you two", "Split by Randy and Riley", by("twins"), s.pots.twins)}
        <div class="grand"><span>Total</span><b>${money(s.total)}</b></div>
        <div class="receipt-foot">
          <button type="button" class="btn btn-ghost btn-sm" data-action="copy-costs">${icon("copy", "xs")}Copy for the group chat</button>
          <a class="text-link" href="#/weekend">Skip a plan ${icon("arrow", "xs")}</a>
        </div>
      </section>
      <div class="split-side">
        <section class="card owes">
          <h3 class="card-h">Who pays what</h3>
          <ul class="owe-list">
            ${who
              .map(
                (w) => `<li class="${w.maybe ? "is-maybe" : ""}">
                  ${avatar(w.key, "av-sm")}
                  <span class="owe-n"><b class="${w.unnamed ? "unnamed" : ""}">${esc(w.name)}</b><small>${esc(w.sub)}${w.maybe ? " · maybe" : ""}</small></span>
                  <b class="owe-a">${money(w.amt)}</b>
                </li>`
              )
              .join("")}
          </ul>
          <p class="fine">Maybes count until they say no. Mark someone "Can't make it" on Crew and the shares update.</p>
        </section>
      </div>
    </div>`;
}

/* ------------------------------------------------------------------ */
/* To-dos                                                              */
/* ------------------------------------------------------------------ */

function ownerTag(o) {
  if (o === "Both") return `<span class="own own-both" title="Both of you">${avatar("Randy", "av-xxs")}${avatar("Riley", "av-xxs")}</span>`;
  return `<span class="own" title="${o}">${avatar(o, "av-xxs")}</span>`;
}

function decisionRow(label, done, control, note = "") {
  return `<div class="dec ${done ? "is-done" : ""}">
    <div class="dec-l"><span class="dec-dot">${done ? icon("check", "xs") : ""}</span><b>${label}</b>${note ? `<small>${note}</small>` : ""}</div>
    <div class="dec-c">${control}</div>
  </div>`;
}

function todoRow(t) {
  const box = t.auto
    ? `<span class="tick ${t.done ? "on" : ""}" aria-hidden="true">${icon("check", "xs")}</span>`
    : `<button type="button" class="tick ${t.done ? "on" : ""}" data-action="todo" data-id="${esc(t.id)}" role="checkbox" aria-checked="${t.done}" aria-label="${esc(t.title)}">${icon("check", "xs")}</button>`;
  return `<li class="todo ${t.done ? "is-done" : ""} ${t.auto ? "is-auto" : ""}">
    ${box}
    <span class="todo-main">
      <span class="todo-t">${esc(t.title)}</span>
      ${t.hint ? `<span class="todo-h">${esc(t.hint)}</span>` : ""}
    </span>
    ${ownerTag(t.owner)}
    ${t.go ? `<a class="go" href="#/${t.go}" aria-label="Open ${t.go}">${icon("arrow", "xs")}</a>` : ""}
    ${t.custom ? `<button type="button" class="go" data-action="todo-del" data-id="${esc(t.id)}" aria-label="Remove ${esc(t.title)}">${icon("x", "xs")}</button>` : ""}
  </li>`;
}

function viewTodos() {
  const t = cur();
  const all = todos();
  const f = state.filter;
  const list = all.filter((x) => f === "all" || x.owner === f || x.owner === "Both");
  const left = all.filter((x) => !x.done);
  const nextStage = M.STAGES.find((g) => left.some((x) => x.stage === g.id));
  const s = state.settings;
  const tripCtl = `<div class="dec-trip">${seg("view", state.trips.map((x) => ({ id: x.id, label: short(x) })), t.id, "Which trip", "seg-scroll")}
    ${
      state.locked === t.id
        ? `<button type="button" class="mini-btn" data-action="unlock">${icon("unlock", "xs")}Unlock</button>`
        : `<button type="button" class="mini-btn hot" data-action="lock" data-id="${esc(t.id)}">${icon("lock", "xs")}Lock</button>`
    }</div>`;
  const stages = M.STAGES.map((g) => {
    const items = list.filter((x) => x.stage === g.id);
    if (!items.length) return "";
    const done = items.filter((x) => x.done).length;
    const past = new Date(`${g.date}T23:59:00`) < new Date();
    return `<section class="stage ${done === items.length ? "all-done" : ""}">
      <header class="stage-h">
        <b>${g.title}</b><span class="${past && done < items.length ? "late" : ""}">${g.label}</span>
        <em>${done} of ${items.length}</em>
      </header>
      <ul class="todos">${items.map(todoRow).join("")}</ul>
    </section>`;
  }).join("");

  return `${band("todos", left.length ? `${left.length} left${nextStage ? ` · next ${nextStage.label.replace("By ", "by ")}` : ""}` : "All done. Pack the car.")}
    <div class="split todo-split">
      <section class="card decisions">
        <h3 class="card-h">Decisions</h3>
        ${decisionRow("Trip", !!state.locked, tripCtl, state.locked ? esc(t.name) : "Pick one and lock it")}
        ${decisionRow("Where everyone sleeps", s.stayPicked, stayChoice(t), s.stayPicked ? esc(M.STAYS[t.stay].note) : "Hilton or cabin, one for everyone")}
        ${decisionRow("How long", true, nightsChoice())}
        ${decisionRow(
          "The cat",
          s.cat !== "tbd",
          seg("cat", M.CATS.map((c) => ({ id: c.id, label: c.label, html: c.cost ? `${c.label}<small>${money(c.cost)}</small>` : esc(c.label) })), s.cat, "The cat"),
          esc(M.CATS.find((c) => c.id === s.cat).long)
        )}
      </section>
      <div class="split-side checklist">
        <div class="list-top">
          <h3 class="card-h">Checklist</h3>
          ${seg("filter", [{ id: "all", label: "All" }, { id: "Randy", label: "Randy" }, { id: "Riley", label: "Riley" }], f, "Show to-dos for", "seg-sm")}
        </div>
        <div class="card stages">${stages || `<p class="fine">Nothing here.</p>`}</div>
        ${
          ui.adding
            ? `<form class="card add-todo" data-form="todo">
                <label class="sr" for="todo-title">New to-do</label>
                <input id="todo-title" name="title" type="text" maxlength="140" placeholder="What needs doing?" autocomplete="off" required />
                <div class="add-todo-row">
                  <label class="sr" for="todo-stage">When</label>
                  <select id="todo-stage" name="stage">${M.STAGES.map((g) => `<option value="${g.id}" ${g.id === "book" ? "selected" : ""}>${g.label}</option>`).join("")}</select>
                  <label class="sr" for="todo-owner">Who</label>
                  <select id="todo-owner" name="owner">${OWNERS.map((o) => `<option value="${o}">${o === "Both" ? "Both of you" : o}</option>`).join("")}</select>
                </div>
                <div class="add-todo-row end">
                  <button type="button" class="btn btn-ghost btn-sm" data-action="todo-cancel">Cancel</button>
                  <button type="submit" class="btn btn-primary btn-sm">${icon("plus", "xs")}Add it</button>
                </div>
              </form>`
            : `<button type="button" class="add-row solo" data-action="todo-add">${icon("plus", "xs")}Add a to-do</button>`
        }
      </div>
    </div>`;
}

/* ------------------------------------------------------------------ */
/* Sheets: trip editor, person, song                                   */
/* ------------------------------------------------------------------ */

function field(id, label, input, help = "") {
  return `<div class="fld"><label for="${id}">${label}</label>${input}${help ? `<small>${help}</small>` : ""}</div>`;
}

function blankTrip() {
  const id = `trip-${Date.now().toString(36)}`;
  return {
    id,
    name: "",
    city: "",
    tagline: "",
    driveHoursFromBaltimore: 3,
    driveHoursFromMorgantown: 3,
    vibeScores: { sentimental: 5, novelty: 5 },
    baseLodgingPerNight: { hilton: 200, cabin: 350 },
    stay: "hilton",
    pros: [],
    cons: [],
    timeline: [
      { id: `${id}-p0`, day: "Dec 26", timeSlot: "Evening", title: "Welcome night out", category: "food_drink", estimatedTotalCost: 200, splitBy: "all_guests" },
      { id: `${id}-p1`, day: "Dec 27 (BDAY)", timeSlot: "Evening", title: "Birthday dinner", category: "food_drink", estimatedTotalCost: 400, splitBy: "all_guests" },
      { id: `${id}-p2`, day: "Dec 28", timeSlot: "Morning", title: "Gas home", category: "travel", estimatedTotalCost: 80, splitBy: "twins_only" }
    ],
    look: { short: "", art: "planet", accent: "violet" }
  };
}

function readTripForm(form) {
  const d = ui.sheet && ui.sheet.draft;
  if (!form || !d) return;
  const f = new FormData(form);
  d.name = String(f.get("name") || "");
  d.city = String(f.get("city") || "");
  d.tagline = String(f.get("tagline") || "");
  d.look = { short: String(f.get("short") || ""), art: String(f.get("art") || d.look.art), accent: String(f.get("accent") || d.look.accent) };
  d.stay = f.get("stay") === "cabin" ? "cabin" : "hilton";
  d.driveHoursFromBaltimore = Number(f.get("driveB"));
  d.driveHoursFromMorgantown = Number(f.get("driveM"));
  d.vibeScores = { sentimental: Number(f.get("cozy")), novelty: Number(f.get("novel")) };
  d.baseLodgingPerNight = { hilton: Number(f.get("hilton")), cabin: Number(f.get("cabin")) };
  const lines = (v) => String(v || "").split("\n").map((x) => x.trim()).filter(Boolean);
  d.pros = lines(f.get("pros"));
  d.cons = lines(f.get("cons"));
  d.timeline = d.timeline.map((it, n) => ({
    id: it.id,
    day: String(f.get(`p-day-${n}`) || it.day),
    timeSlot: String(f.get(`p-slot-${n}`) || it.timeSlot),
    title: String(f.get(`p-title-${n}`) ?? it.title),
    category: String(f.get(`p-cat-${n}`) || it.category),
    estimatedTotalCost: Number(f.get(`p-cost-${n}`)) || 0,
    splitBy: f.get(`p-us-${n}`) ? "twins_only" : "all_guests"
  }));
}

function sheetShell(title, body, foot, cls = "") {
  return `<div class="scrim" data-action="sheet-close"></div>
    <div class="sheet ${cls}" role="dialog" aria-modal="true" aria-labelledby="sheet-title">
      <div class="sheet-grab" aria-hidden="true"></div>
      <div class="sheet-head">
        <h2 id="sheet-title">${title}</h2>
        <button type="button" class="icon-btn" data-action="sheet-close" aria-label="Close">${icon("x")}</button>
      </div>
      ${body}
      <div class="sheet-foot">${foot}</div>
    </div>`;
}

function dangerBlock(what, askAction, doAction, cancelAction, confirm, body) {
  if (confirm) {
    return `<div class="danger" role="alert"><p>${body}</p>
      <div class="danger-row"><button type="button" class="btn btn-ghost btn-sm" data-action="${cancelAction}">Keep</button>
      <button type="button" class="btn btn-danger btn-sm" data-action="${doAction}">${icon("trash", "xs")}Delete</button></div></div>`;
  }
  return `<button type="button" class="text-link danger-link" data-action="${askAction}">${icon("trash", "xs")}Delete ${what}</button>`;
}

function tripSheet() {
  const sh = ui.sheet;
  const d = sh.draft;
  const lk = d.look;
  const opt = (list, cur, lab = (x) => x) => list.map((x) => `<option value="${esc(x)}" ${x === cur ? "selected" : ""}>${esc(lab(x))}</option>`).join("");
  const dayLabel = (k) => (M.DAYS.find((x) => x.key === k) || {}).label || k;
  const plans = d.timeline
    .map(
      (it, n) => `<li class="ed-plan">
        <div class="ed-plan-1">
          <label class="sr" for="p-title-${n}">Plan</label>
          <input id="p-title-${n}" name="p-title-${n}" type="text" maxlength="100" value="${esc(it.title)}" placeholder="What's the plan" />
          <button type="button" class="icon-btn sm" data-action="plan-del" data-n="${n}" aria-label="Remove ${esc(it.title || "plan")}">${icon("trash")}</button>
        </div>
        <div class="ed-plan-2">
          <label class="sr" for="p-day-${n}">Day</label><select id="p-day-${n}" name="p-day-${n}">${opt(M.DAY_KEYS, it.day, dayLabel)}</select>
          <label class="sr" for="p-slot-${n}">Time</label><select id="p-slot-${n}" name="p-slot-${n}">${opt(M.SLOTS, it.timeSlot)}</select>
          <span class="money-in"><span aria-hidden="true">$</span><label class="sr" for="p-cost-${n}">Cost</label><input id="p-cost-${n}" name="p-cost-${n}" type="number" inputmode="numeric" min="0" step="5" value="${esc(it.estimatedTotalCost)}" /></span>
        </div>
        <div class="ed-plan-3">
          <label class="sr" for="p-cat-${n}">Kind</label><select id="p-cat-${n}" name="p-cat-${n}">${Object.entries(CATEGORY).map(([k, v]) => `<option value="${k}" ${k === it.category ? "selected" : ""}>${v.label}</option>`).join("")}</select>
          <label class="check"><input type="checkbox" name="p-us-${n}" ${it.splitBy === "twins_only" ? "checked" : ""} /><span class="check-box" aria-hidden="true">${icon("check", "xs")}</span>Just us two pay</label>
        </div>
      </li>`
    )
    .join("");
  const body = `<form class="sheet-body" data-form="trip" novalidate>
    <div class="ed-preview">${poster(lk.art, "ed")}<span>${esc(d.name || "New trip")}</span></div>
    <fieldset><legend>Basics</legend>
      ${field("ed-name", "Trip name", `<input id="ed-name" name="name" type="text" maxlength="60" value="${esc(d.name)}" placeholder="Asheville cabin weekend" ${sh.error ? 'aria-invalid="true"' : ""} />`, sh.error ? `<span class="err">${esc(sh.error)}</span>` : "")}
      <div class="fld-2">
        ${field("ed-short", "Short name", `<input id="ed-short" name="short" type="text" maxlength="18" value="${esc(lk.short)}" placeholder="Asheville" />`)}
        ${field("ed-city", "City", `<input id="ed-city" name="city" type="text" maxlength="60" value="${esc(d.city)}" placeholder="Asheville, NC" />`)}
      </div>
      ${field("ed-tag", "One line about it", `<input id="ed-tag" name="tagline" type="text" maxlength="160" value="${esc(d.tagline)}" />`)}
    </fieldset>
    <fieldset><legend>Where everyone sleeps</legend>
      <div class="radio-2">
        ${["hilton", "cabin"]
          .map(
            (id) =>
              `<label class="radio-card"><input type="radio" name="stay" value="${id}" ${d.stay === id ? "checked" : ""} /><span>${icon(id === "hilton" ? "hotel" : "cabin")}<b>${M.STAYS[id].label}</b><small>${M.STAYS[id].note}</small></span></label>`
          )
          .join("")}
      </div>
      <div class="fld-2">
        ${field("ed-hil", "Hilton room, a night", `<span class="money-in"><span aria-hidden="true">$</span><input id="ed-hil" name="hilton" type="number" inputmode="numeric" min="0" step="5" value="${esc(d.baseLodgingPerNight.hilton)}" /></span>`, "Before the deal")}
        ${field("ed-cab", "Cabin, a night", `<span class="money-in"><span aria-hidden="true">$</span><input id="ed-cab" name="cabin" type="number" inputmode="numeric" min="0" step="5" value="${esc(d.baseLodgingPerNight.cabin)}" /></span>`, "The whole place")}
      </div>
      <div class="fld-2">
        ${field("ed-db", "Hours from Baltimore", `<input id="ed-db" name="driveB" type="number" inputmode="decimal" min="0" max="24" step="0.25" value="${esc(d.driveHoursFromBaltimore)}" />`)}
        ${field("ed-dm", "Hours from Morgantown", `<input id="ed-dm" name="driveM" type="number" inputmode="decimal" min="0" max="24" step="0.25" value="${esc(d.driveHoursFromMorgantown)}" />`)}
      </div>
    </fieldset>
    <fieldset><legend>Plans <small>${d.timeline.length}</small></legend>
      <ul class="ed-plans">${plans}</ul>
      ${d.timeline.length < 24 ? `<button type="button" class="add-row" data-action="plan-add">${icon("plus", "xs")}Add a plan</button>` : ""}
    </fieldset>
    <fieldset><legend>Look</legend>
      <div class="pick-art">${POSTER_KINDS.map((k) => `<label class="art-opt"><input type="radio" name="art" value="${k.id}" ${k.id === lk.art ? "checked" : ""} /><span class="art-th">${poster(k.id, `th-${k.id}`)}</span><small>${k.label}</small></label>`).join("")}</div>
      <div class="pick-acc">${ACCENTS.map((a) => `<label class="acc acc-${a.id}"><input type="radio" name="accent" value="${a.id}" ${a.id === lk.accent ? "checked" : ""} /><i></i><span>${a.label}</span></label>`).join("")}</div>
    </fieldset>
    <fieldset><legend>Vibe</legend>
      ${field("ed-novel", `New city energy <output id="o-novel">${esc(d.vibeScores.novelty)}</output>`, `<input id="ed-novel" name="novel" type="range" min="0" max="10" step="1" value="${esc(d.vibeScores.novelty)}" class="range r-randy" />`, "Randy's side")}
      ${field("ed-cozy", `Cozy and sentimental <output id="o-cozy">${esc(d.vibeScores.sentimental)}</output>`, `<input id="ed-cozy" name="cozy" type="range" min="0" max="10" step="1" value="${esc(d.vibeScores.sentimental)}" class="range r-riley" />`, "Riley's side")}
      <div class="fld-2">
        ${field("ed-pros", "Good stuff", `<textarea id="ed-pros" name="pros" rows="3" placeholder="One per line">${esc(d.pros.join("\n"))}</textarea>`)}
        ${field("ed-cons", "Watch out for", `<textarea id="ed-cons" name="cons" rows="3" placeholder="One per line">${esc(d.cons.join("\n"))}</textarea>`)}
      </div>
    </fieldset>
    ${sh.isNew || state.trips.length < 2 ? "" : dangerBlock("this trip", "trip-del-ask", "trip-del-do", "trip-del-no", sh.confirm, `Delete <b>${esc(d.name || "this trip")}</b>? Its plans and hearts go too.`)}
  </form>`;
  return sheetShell(
    sh.isNew ? "Add a trip" : `Edit ${esc(short(d))}`,
    body,
    `<button type="button" class="btn btn-ghost" data-action="sheet-close">Cancel</button><button type="button" class="btn btn-primary" data-action="trip-save">${icon("check", "xs")}${sh.isNew ? "Add trip" : "Save"}</button>`,
    "sheet-tall"
  );
}

function personSheet() {
  const sh = ui.sheet;
  const d = sh.draft;
  const body = `<form class="sheet-body" data-form="person" novalidate>
    <div class="who-top">
      ${photoPicker(d.id, "Add a photo", "av-lg")}
      <div class="fld grow">
        <label for="pp-name">Name</label>
        <input id="pp-name" name="name" type="text" maxlength="40" value="${esc(d.name)}" placeholder="Their name" autocomplete="off" />
      </div>
    </div>
    ${field("pp-from", "Where they're from", `<input id="pp-from" name="from" type="text" maxlength="40" value="${esc(d.from)}" placeholder="Baltimore" />`)}
    <fieldset><legend>Getting there</legend>
      <div class="radio-list">
        ${M.RIDES.map((r) => `<label class="radio-row"><input type="radio" name="ride" value="${r.id}" ${d.ride === r.id ? "checked" : ""} /><span class="rr-dot"></span><span><b>${esc(r.short)}</b><small>${esc(r.sub)}</small></span></label>`).join("")}
      </div>
    </fieldset>
    <fieldset class="${d.ride === "local" ? "is-muted" : ""}"><legend>Sleeping</legend>
      <label class="radio-row"><input type="checkbox" name="stays" ${d.stays && d.ride !== "local" ? "checked" : ""} ${d.ride === "local" ? "disabled" : ""} /><span class="rr-box">${icon("check", "xs")}</span><span><b>Staying over with everyone</b><small>${d.ride === "local" ? "Lives nearby, so they sleep at home" : "Counts toward rooms and the stay cost"}</small></span></label>
    </fieldset>
    <fieldset><legend>Are they in?</legend>
      <div class="seg seg-full">
        ${M.STATUS.map((s) => `<label class="seg-o ${d.status === s.id ? "on" : ""}"><input type="radio" class="sr" name="status" value="${s.id}" ${d.status === s.id ? "checked" : ""} />${s.label}</label>`).join("")}
      </div>
    </fieldset>
    ${sh.isNew ? "" : dangerBlock("from the crew", "person-del-ask", "person-del-do", "person-del-no", sh.confirm, `Take <b>${esc(d.name || "this person")}</b> off the crew?`)}
  </form>`;
  return sheetShell(
    sh.isNew ? "Add someone" : esc(d.name || "Crew member"),
    body,
    `<button type="button" class="btn btn-ghost" data-action="sheet-close">Cancel</button><button type="button" class="btn btn-primary" data-action="person-save">${icon("check", "xs")}${sh.isNew ? "Add" : "Save"}</button>`
  );
}

function songSheet() {
  const sh = ui.sheet;
  const d = sh.draft;
  const body = `<form class="sheet-body" data-form="song" novalidate>
    <p class="lead">Pick a song that starts when someone opens the page. They'll see a "Tap to open" screen first, since phones only play sound after a tap.</p>
    ${field(
      "sg-url",
      "YouTube link",
      `<input id="sg-url" name="url" type="url" inputmode="url" value="${esc(d.url)}" placeholder="https://youtu.be/..." autocomplete="off" ${sh.error ? 'aria-invalid="true"' : ""} />`,
      sh.error ? `<span class="err">${esc(sh.error)}</span>` : "In YouTube, tap Share, copy the link and paste it here. A link straight to an .mp3 works too."
    )}
    ${field("sg-title", "What to call it", `<input id="sg-title" name="title" type="text" maxlength="80" value="${esc(d.title)}" placeholder="Our song" />`)}
    ${state.song ? `<button type="button" class="text-link danger-link" data-action="song-remove">${icon("trash", "xs")}Remove the song</button>` : ""}
  </form>`;
  return sheetShell(
    state.song ? "Change the song" : "Add a song",
    body,
    `<button type="button" class="btn btn-ghost" data-action="sheet-close">Cancel</button><button type="button" class="btn btn-primary" data-action="song-save">${icon("music", "xs")}Save song</button>`
  );
}

function reelSheet() {
  const hidden = new Set(state.reel.hidden);
  const tile = (x, isDefault) => {
    const off = isDefault && hidden.has(x.id);
    return `<li class="rs-tile ${off ? "off" : ""}">
      <img src="${x.src}" alt="" loading="lazy" />
      ${
        off
          ? `<button type="button" class="rs-btn" data-action="reel-show" data-id="${esc(x.id)}" aria-label="Put this photo back">${icon("plus", "xs")}</button>`
          : `<button type="button" class="rs-btn" data-action="reel-remove" data-id="${esc(x.id)}" aria-label="Take this photo out">${icon("x", "xs")}</button>`
      }
    </li>`;
  };
  const body = `<div class="sheet-body">
    <p class="lead">These roll down the sides of the page. Anyone who opens it can add or take out photos, and everyone sees the change.</p>
    <ul class="rs-grid">
      ${REEL_DEFAULT.map((x) => tile(x, true)).join("")}
      ${state.reel.added.map((x) => tile(x, false)).join("")}
      <li class="rs-tile rs-add">
        <label>${icon("plus")}<span>Add photos</span><input type="file" accept="image/*" multiple data-reel="1" class="sr" aria-label="Add photos to the reel" /></label>
      </li>
    </ul>
  </div>`;
  return sheetShell("Photo reel", body, `<button type="button" class="btn btn-primary" data-action="sheet-close">Done</button>`);
}

function renderLayer() {
  const layer = document.getElementById("layer");
  const prevBody = layer.querySelector(".sheet-body");
  const top = prevBody ? prevBody.scrollTop : 0;
  const fresh = !layer.querySelector(".sheet") && ui.sheet;
  const sh = ui.sheet;
  layer.innerHTML = !sh ? "" : sh.type === "trip" ? tripSheet() : sh.type === "person" ? personSheet() : sh.type === "reel" ? reelSheet() : songSheet();
  document.body.classList.toggle("no-scroll", !!sh);
  const nb = layer.querySelector(".sheet-body");
  if (nb) nb.scrollTop = top;
  if (fresh && !REDUCED) layer.querySelector(".sheet").classList.add("enter");
}

function openSheet(sheet) {
  ui.sheet = sheet;
  renderLayer();
}
function closeSheet() {
  ui.sheet = null;
  renderLayer();
}

function readPersonForm() {
  const form = document.querySelector('[data-form="person"]');
  if (!form || !ui.sheet) return;
  const f = new FormData(form);
  const d = ui.sheet.draft;
  d.name = String(f.get("name") || "");
  d.from = String(f.get("from") || "");
  d.ride = String(f.get("ride") || d.ride);
  d.stays = d.ride === "local" ? false : !!f.get("stays");
  d.status = String(f.get("status") || d.status);
}

/* ------------------------------------------------------------------ */
/* Splash: phones need a tap before any sound                          */
/* ------------------------------------------------------------------ */

function playIntro() {
  const host = document.getElementById("intro");
  if (!host || Intro.isRunning()) return;
  const where = state.locked ? `${esc(trip(state.locked).city || short(trip(state.locked)))}` : "";
  const crew = state.people.filter((p) => p.status !== "out").length + 2;
  document.body.classList.add("has-intro");
  Intro.run(host, {
    randy: photoSrcFor("Randy"),
    riley: photoSrcFor("Riley"),
    days: Math.max(0, daysToGo()),
    crew,
    whereHtml: where || "Destination: vote pending"
  }).then(() => document.body.classList.remove("has-intro"));
}

function photoSrcFor(w) {
  return state.photos[w] || TWIN_PHOTO[w];
}

function renderSplash() {
  const el = document.getElementById("splash");
  if (ui.entered) {
    el.hidden = true;
    el.innerHTML = "";
    document.body.classList.remove("has-splash");
    return;
  }
  el.hidden = false;
  document.body.classList.add("has-splash");
  el.innerHTML = `<div class="splash-card">
    <div class="splash-art">${inviteArt()}<span class="hero-sticker" aria-hidden="true"><span>26</span></span></div>
    <div class="splash-text">
      <span class="splash-kicker">You're invited</span>
      <span class="hero-names"><span>Randy</span> <em>&amp;</em> <span>Riley</span></span>
      <span class="splash-sub">Turning 26 · Dec 26 to 28</span>
      ${countdown("cd-splash")}
      <button type="button" class="splash-btn" data-action="enter">${icon("play", "xs")}Play the intro</button>
      ${state.song ? `<span class="splash-song">${icon("music", "xs")}${esc(state.song.title || "With music")}</span>` : ""}
    </div>
  </div>
  <button type="button" class="splash-quiet" data-action="enter-quiet">Skip to the plan</button>`;
}

/* ------------------------------------------------------------------ */
/* Render                                                              */
/* ------------------------------------------------------------------ */

const VIEWS = { trip: viewTrip, crew: viewCrew, weekend: viewWeekend, money: viewMoney, todos: viewTodos };

if (PHONE_Q) {
  const onBp = () => render();
  if (PHONE_Q.addEventListener) PHONE_Q.addEventListener("change", onBp);
  else if (PHONE_Q.addListener) PHONE_Q.addListener(onBp);
}

function render() {
  renderTop();
  renderTabs();
  const view = document.getElementById("view");
  const a = document.activeElement;
  const key = a && a.dataset && a.dataset.action && view.contains(a) ? [a.dataset.action, a.dataset.id || "", a.dataset.value || "", a.dataset.who || ""].join("|") : null;
  const oldRail = view.querySelector(".trip-rail");
  const railX = oldRail ? oldRail.scrollLeft : null;
  const entering = ui.enterAnim;
  view.innerHTML = VIEWS[ui.tab]();
  const rail = view.querySelector(".trip-rail");
  if (rail && rail.scrollWidth > rail.clientWidth) {
    if (railX !== null && !entering) rail.scrollLeft = railX;
    else {
      const card = document.getElementById(`trip-${cur().id}`);
      if (card) rail.scrollLeft = card.offsetLeft - (rail.clientWidth - card.offsetWidth) / 2;
    }
  }
  if (ui.enterAnim && !REDUCED) {
    view.classList.remove("enter");
    void view.offsetWidth;
    view.classList.add("enter");
  }
  ui.enterAnim = false;
  if (key) {
    const [act, id, v, w] = key.split("|");
    const el = [...view.querySelectorAll(`[data-action="${act}"]`)].find((x) => (x.dataset.id || "") === id && (x.dataset.value || "") === v && (x.dataset.who || "") === w);
    if (el) el.focus({ preventScroll: true });
  }
  renderSplash();
  renderRails();
}

let toastTimer = null;
function toast(msg, ico = "check") {
  const el = document.getElementById("toast");
  if (!el) return;
  el.innerHTML = `${icon(ico, "xs")}<span>${esc(msg)}</span>`;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2800);
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    ta.remove();
    return ok;
  }
}

/* ------------------------------------------------------------------ */
/* Photos                                                              */
/* ------------------------------------------------------------------ */

function loadPhoto(file, key) {
  if (!file || !/^image\//.test(file.type)) {
    toast("That isn't a photo. Try a JPG or PNG.", "watch");
    return;
  }
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    const size = 240;
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2.6, side, side, 0, 0, size, size);
    URL.revokeObjectURL(url);
    const data = canvas.toDataURL("image/jpeg", 0.84);
    set({ photos: { ...state.photos, [key]: data } });
    if (ui.sheet) renderLayer();
    toast("Photo added", "camera");
  };
  img.onerror = () => {
    URL.revokeObjectURL(url);
    toast("Couldn't open that photo. Try another.", "watch");
  };
  img.src = url;
}

function loadReelPhotos(files) {
  const list = [...(files || [])].filter((f) => /^image\//.test(f.type)).slice(0, 12);
  if (!list.length) {
    toast("That isn't a photo. Try a JPG or PNG.", "watch");
    return;
  }
  let added = 0;
  const done = [];
  list.forEach((file) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    done.push(
      new Promise((res) => {
        img.onload = () => {
          const max = 560;
          const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(img.naturalWidth * k);
          canvas.height = Math.round(img.naturalHeight * k);
          canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
          URL.revokeObjectURL(url);
          res({ id: uid("p"), src: canvas.toDataURL("image/jpeg", 0.74), at: Date.now() + added++ });
        };
        img.onerror = () => {
          URL.revokeObjectURL(url);
          res(null);
        };
        img.src = url;
      })
    );
  });
  Promise.all(done).then((items) => {
    const ok = items.filter(Boolean);
    if (!ok.length) return toast("Couldn't open those photos. Try others.", "watch");
    const room = 24 - state.reel.added.length;
    if (room <= 0) return toast("The reel is full. Take a photo out first.", "watch");
    set({ reel: { ...state.reel, added: [...state.reel.added, ...ok.slice(0, room)] } });
    if (ui.sheet) renderLayer();
    toast(ok.length === 1 ? "Photo added to the reel" : `${Math.min(ok.length, room)} photos added to the reel`, "camera");
  });
}

/* ------------------------------------------------------------------ */
/* Share link                                                          */
/* ------------------------------------------------------------------ */

function encodePlan() {
  const { photos, filter, trips, ...rest } = state;
  const plan = JSON.stringify(trips) === DEFAULT_TRIPS_JSON ? rest : { ...rest, trips };
  const bytes = new TextEncoder().encode(JSON.stringify(plan));
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function decodePlan(s) {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64 + "===".slice((b64.length + 3) % 4));
  return JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
}

function readPlanFromLink() {
  const m = location.hash.match(/^#plan=([A-Za-z0-9_-]+)$/);
  if (!m) return false;
  try {
    const incoming = decodePlan(m[1]);
    state = mergeState(defaultState(), { ...incoming, photos: state.photos, filter: state.filter });
    save();
    setTimeout(() => toast("Loaded the latest plan from the link"), 300);
  } catch {
    setTimeout(() => toast("That link didn't work. Showing the plan saved here.", "watch"), 300);
  }
  history.replaceState(null, "", `${location.pathname}${location.search}#/trip`);
  return true;
}

async function sharePlan() {
  const url = `${location.origin}${location.pathname}#plan=${encodePlan()}`;
  if (navigator.share) {
    try {
      await navigator.share({ title: "Randy & Riley turn 26", text: "Our birthday plan", url });
      return;
    } catch (e) {
      if (e && e.name === "AbortError") return;
    }
  }
  const ok = await copyText(url);
  toast(ok ? "Link copied. Text it to Riley." : "Couldn't copy. Try your browser's share menu.", ok ? "link" : "watch");
}

/* ------------------------------------------------------------------ */
/* Routing                                                             */
/* ------------------------------------------------------------------ */

function tabFromHash() {
  const m = location.hash.match(/^#\/?([\w-]+)/);
  const id = m ? TAB_ALIAS[m[1]] || m[1] : "trip";
  return TABS.some((t) => t.id === id) ? id : "trip";
}

window.addEventListener("hashchange", () => {
  const fromLink = readPlanFromLink();
  const next = fromLink ? "trip" : tabFromHash();
  if (next === ui.tab && !fromLink) return;
  ui.tab = next;
  ui.adding = false;
  ui.enterAnim = true;
  if (ui.sheet) closeSheet();
  if (fromLink) Song.prepare(state.song && state.song.url);
  render();
  window.scrollTo(0, 0);
});

/* ------------------------------------------------------------------ */
/* Events                                                              */
/* ------------------------------------------------------------------ */

document.addEventListener(
  "toggle",
  (e) => {
    const d = e.target;
    if (!d || !d.dataset || !d.dataset.fold) return;
    if (d.open) ui.open.add(d.dataset.fold);
    else ui.open.delete(d.dataset.fold);
  },
  true
);

document.addEventListener("click", async (e) => {
  const btn = e.target.closest("[data-action]");
  if (!btn || btn.disabled) return;
  const { action, id, who, value } = btn.dataset;
  switch (action) {
    case "enter":
      ui.entered = true;
      if (state.song) Song.play();
      renderSplash();
      renderTop();
      playIntro();
      break;
    case "intro":
      if (state.song && !Song.isPlaying()) Song.play();
      playIntro();
      break;
    case "enter-quiet":
      ui.entered = true;
      renderSplash();
      break;
    case "view": {
      const target = id || value;
      if (state.locked && state.locked !== target) {
        set({ viewing: target, locked: null });
        toast("Unlocked so you can look around. Lock again when you're sure.", "unlock");
      } else if (state.viewing !== target) set({ viewing: target });
      if (ui.tab === "trip") {
        const card = document.getElementById(`trip-${target}`);
        if (card) card.scrollIntoView({ behavior: REDUCED ? "auto" : "smooth", block: "nearest", inline: "center" });
      }
      break;
    }
    case "heart": {
      const on = state.votes[who] === id;
      set({ votes: { ...state.votes, [who]: on ? null : id } });
      const other = who === "Randy" ? "Riley" : "Randy";
      if (!on && state.votes[other] === id) toast(`You both love ${short(trip(id))}. Lock it in?`, "heart");
      break;
    }
    case "lock":
      set({ locked: id, viewing: id });
      toast(`${trip(id).name} is locked in`, "lock");
      break;
    case "unlock":
      set({ locked: null });
      toast("Unlocked", "unlock");
      break;
    case "stay": {
      const t = cur();
      set({ trips: state.trips.map((x) => (x.id === t.id ? { ...x, stay: value } : x)), settings: { ...state.settings, stayPicked: true } });
      break;
    }
    case "nights":
      setSettings({ nights: value === "3" ? 3 : 2 });
      break;
    case "deal":
      setSettings({ hiltonDeal: !state.settings.hiltonDeal });
      break;
    case "cat":
      setSettings({ cat: value });
      break;
    case "plan-toggle": {
      const o = state.items[id] || {};
      set({ items: { ...state.items, [id]: { ...o, off: !o.off } } });
      break;
    }
    case "filter":
      set({ filter: value });
      break;
    case "todo":
      set({ done: { ...state.done, [id]: !state.done[id] } });
      break;
    case "todo-del": {
      const done = { ...state.done };
      delete done[id];
      set({ custom: state.custom.filter((c) => c.id !== id), done });
      break;
    }
    case "todo-add":
      ui.adding = true;
      render();
      document.getElementById("todo-title")?.focus();
      break;
    case "todo-cancel":
      ui.adding = false;
      render();
      break;
    case "share":
      sharePlan();
      break;
    case "copy-costs": {
      const t = cur();
      const ok = await copyText(breakdownText(t, sheetFor(t)));
      toast(ok ? "Cost breakdown copied" : "Couldn't copy on this browser", ok ? "copy" : "watch");
      break;
    }
    case "song-toggle":
      Song.toggle();
      break;
    case "song-open":
      openSheet({ type: "song", draft: { url: (state.song && state.song.url) || "", title: (state.song && state.song.title) || "" } });
      break;
    case "song-save": {
      const f = new FormData(document.querySelector('[data-form="song"]'));
      const url = String(f.get("url") || "").trim();
      const title = String(f.get("title") || "").trim();
      ui.sheet.draft = { url, title };
      const parsed = Song.parseSong(url);
      if (!parsed || parsed.kind === "bad") {
        ui.sheet.error = url ? "That doesn't look like a YouTube video link or an .mp3 link." : "Paste a YouTube link first.";
        renderLayer();
        return;
      }
      if (parsed.kind === "unsupported") {
        ui.sheet.error = "Spotify and Apple Music don't let other sites play their songs. Find the same song on YouTube and paste that link.";
        renderLayer();
        return;
      }
      closeSheet();
      ui.entered = true;
      set({ song: { url, title: title.slice(0, 80) } });
      Song.prepare(url);
      Song.play();
      toast("Song saved. It plays when the page opens.", "music");
      break;
    }
    case "reel-open":
      openSheet({ type: "reel" });
      break;
    case "reel-remove": {
      const isDefault = REEL_DEFAULT.some((x) => x.id === id);
      if (reelPhotos().length <= 2) {
        toast("Keep at least two photos in the reel.", "watch");
        break;
      }
      set({
        reel: isDefault
          ? { ...state.reel, hidden: [...new Set([...state.reel.hidden, id])] }
          : { ...state.reel, added: state.reel.added.filter((x) => x.id !== id) }
      });
      renderLayer();
      break;
    }
    case "reel-show":
      set({ reel: { ...state.reel, hidden: state.reel.hidden.filter((h) => h !== id) } });
      renderLayer();
      break;
    case "song-remove":
      closeSheet();
      Song.prepare(null);
      set({ song: null });
      toast("Song removed", "trash");
      break;
    case "sheet-close":
      closeSheet();
      break;
    case "trip-new":
      openSheet({ type: "trip", draft: blankTrip(), isNew: true });
      break;
    case "trip-edit":
      openSheet({ type: "trip", draft: JSON.parse(JSON.stringify(trip(id))), isNew: false });
      break;
    case "plan-add": {
      readTripForm(document.querySelector('[data-form="trip"]'));
      const d = ui.sheet.draft;
      d.timeline.push({ id: `${d.id}-p${Date.now().toString(36)}`, day: "Dec 27 (BDAY)", timeSlot: "Evening", title: "", category: "food_drink", estimatedTotalCost: 0, splitBy: "all_guests" });
      renderLayer();
      document.getElementById(`p-title-${d.timeline.length - 1}`)?.focus();
      break;
    }
    case "plan-del":
      readTripForm(document.querySelector('[data-form="trip"]'));
      ui.sheet.draft.timeline.splice(Number(btn.dataset.n), 1);
      renderLayer();
      break;
    case "trip-save": {
      readTripForm(document.querySelector('[data-form="trip"]'));
      const d = ui.sheet.draft;
      if (!d.name.trim()) {
        ui.sheet.error = "Give the trip a name first.";
        renderLayer();
        document.getElementById("ed-name")?.focus();
        return;
      }
      const clean = sanitizeTrip(d);
      const isNew = ui.sheet.isNew;
      const items = { ...state.items };
      clean.timeline.forEach((it) => {
        if (items[it.id] && "cost" in items[it.id]) {
          const { cost, ...rest } = items[it.id];
          items[it.id] = rest;
        }
      });
      closeSheet();
      set({ trips: isNew ? [...state.trips, clean] : state.trips.map((t) => (t.id === clean.id ? clean : t)), items, ...(isNew ? { viewing: clean.id } : {}) });
      toast(isNew ? `${clean.name} added` : `${clean.name} saved`, isNew ? "plus" : "check");
      break;
    }
    case "trip-del-ask":
    case "trip-del-no":
      readTripForm(document.querySelector('[data-form="trip"]'));
      ui.sheet.confirm = action === "trip-del-ask";
      renderLayer();
      break;
    case "trip-del-do": {
      const tid = ui.sheet.draft.id;
      const name = ui.sheet.draft.name || "Trip";
      const trips = state.trips.filter((t) => t.id !== tid);
      const keep = (v) => (v === tid ? null : v);
      closeSheet();
      set({ trips, votes: { Randy: keep(state.votes.Randy), Riley: keep(state.votes.Riley) }, locked: keep(state.locked), viewing: state.viewing === tid ? trips[0].id : state.viewing });
      toast(`${name} deleted`, "trash");
      break;
    }
    case "person-new": {
      const ride = btn.dataset.ride || "own";
      openSheet({
        type: "person",
        isNew: true,
        draft: { id: uid("p"), name: "", from: ride === "randy" ? "Baltimore" : ride === "riley" ? "Morgantown" : "", ride, stays: ride !== "local", status: "in" }
      });
      break;
    }
    case "person-edit":
      openSheet({ type: "person", isNew: false, draft: { ...personById(id) } });
      break;
    case "person-save": {
      readPersonForm();
      const p = sanitizePerson(ui.sheet.draft);
      const isNew = ui.sheet.isNew;
      closeSheet();
      set({ people: isNew ? [...state.people, p] : state.people.map((x) => (x.id === p.id ? p : x)) });
      toast(isNew ? `${p.name || "Friend"} added` : `${p.name || "Crew"} saved`, "users");
      break;
    }
    case "person-del-ask":
    case "person-del-no":
      readPersonForm();
      ui.sheet.confirm = action === "person-del-ask";
      renderLayer();
      break;
    case "person-del-do": {
      const pid = ui.sheet.draft.id;
      const photos = { ...state.photos };
      delete photos[pid];
      closeSheet();
      set({ people: state.people.filter((p) => p.id !== pid), photos });
      toast("Taken off the crew", "trash");
      break;
    }
    default:
      break;
  }
});

document.addEventListener("submit", (e) => {
  const form = e.target;
  if (!form.dataset || !form.dataset.form) return;
  e.preventDefault();
  if (form.dataset.form !== "todo") return;
  const f = new FormData(form);
  const title = str(f.get("title"), 140);
  if (!title) return;
  ui.adding = false;
  set({ custom: [...state.custom, { id: uid("c"), title, stage: String(f.get("stage")), owner: String(f.get("owner")) }] });
  toast("Added to the list", "plus");
});

document.addEventListener("change", (e) => {
  const el = e.target;
  if (el.dataset && el.dataset.reel) {
    loadReelPhotos(el.files);
    el.value = "";
    return;
  }
  if (el.dataset && el.dataset.photo) {
    if (ui.sheet && ui.sheet.type === "person") readPersonForm();
    loadPhoto(el.files && el.files[0], el.dataset.photo);
    el.value = "";
    return;
  }
  const form = el.closest && el.closest("[data-form]");
  if (!form || !ui.sheet) return;
  if (form.dataset.form === "trip" && ["art", "accent", "stay"].includes(el.name)) {
    readTripForm(form);
    renderLayer();
  }
  if (form.dataset.form === "person" && ["ride", "status"].includes(el.name)) {
    readPersonForm();
    renderLayer();
  }
});

document.addEventListener("input", (e) => {
  const el = e.target;
  if (el.id === "ed-cozy") document.getElementById("o-cozy").textContent = el.value;
  if (el.id === "ed-novel") document.getElementById("o-novel").textContent = el.value;
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && ui.sheet) closeSheet();
  const rb = e.target.closest && e.target.closest('[role="button"][data-action]');
  if (rb && (e.key === "Enter" || e.key === " ")) {
    e.preventDefault();
    rb.click();
  }
});

Song.onChange(() => renderTop());

/* ------------------------------------------------------------------ */
/* Start                                                               */
/* ------------------------------------------------------------------ */

readPlanFromLink();
ui.tab = tabFromHash();
if (state.song) Song.prepare(state.song.url);
render();
document.documentElement.classList.add("ready");
setInterval(tick, 1000);
if (Shared.enabled()) {
  pullShared().then(migrateRound5).then(dropOldTrips);
  Shared.listen(pullShared);
}
