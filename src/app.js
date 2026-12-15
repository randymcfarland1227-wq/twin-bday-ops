/**
 * Randy & Riley — 26th birthday planner.
 * Plain ES modules, no build step. Five tabs (Trip, Crew, Weekend, Money, To-dos).
 * Everything saves in this browser (localStorage). "Share" packs the plan into a link
 * so the other twin opens the same plan.
 */

import { INITIAL_DATA } from "./data.js";
import { calculateScenarioBudget, getActiveOpsTasks, formatCurrency } from "./calculator.js";
import { icon, mark } from "./icons.js?v=20261215b";
import { poster, inviteArt, POSTER_KINDS } from "./art.js?v=20261215b";

const STORAGE_KEY = "twin-bday:v2";
const TWINS = ["Randy", "Riley"];
const BIRTHDAY = new Date(2026, 11, 27);
const REDUCED = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ------------------------------------------------------------------ */
/* Copy                                                                */
/* ------------------------------------------------------------------ */

const TABS = [
  { id: "trip", label: "Trip", icon: "planet" },
  { id: "crew", label: "Crew", icon: "users" },
  { id: "weekend", label: "Weekend", icon: "calendar" },
  { id: "money", label: "Money", icon: "wallet" },
  { id: "todos", label: "To-dos", icon: "list" }
];
const TAB_ALIAS = { trips: "trip", details: "crew", todo: "todos" };

const NEXT = {
  trip: { to: "crew", title: "Next: who's coming", body: "Set the crew, the nights and where everyone sleeps." },
  crew: { to: "weekend", title: "Next: the weekend", body: "See each day and switch off anything you'd skip." },
  weekend: { to: "money", title: "Next: the money", body: "What each person pays, plus an invite ready to send." },
  money: { to: "todos", title: "Next: the to-dos", body: "Who's handling what before Dec 26." }
};

const TRIP_LOOK = {
  "richmond-hilton": { short: "Richmond", art: "city", accent: "pink" },
  "cville-hybrid": { short: "C'ville", art: "cabin", accent: "mint" },
  "raleigh-full-send": { short: "Raleigh", art: "sun", accent: "amber" }
};
const ACCENTS = [
  { id: "pink", label: "Pink" },
  { id: "mint", label: "Mint" },
  { id: "amber", label: "Gold" },
  { id: "violet", label: "Violet" }
];
const DAY_KEYS = ["Dec 26", "Dec 27 (BDAY)", "Dec 28", "Dec 29"];
const DAY_LABEL = { "Dec 26": "Sat 26", "Dec 27 (BDAY)": "Sun 27", "Dec 28": "Mon 28", "Dec 29": "Tue 29" };
const SLOTS = ["Morning", "Afternoon", "Evening", "Late Night"];

/* To-dos grouped by when they need doing. Dates are suggested targets. */
const STAGES = [
  { id: "pick", title: "Pick the trip", when: new Date(2026, 11, 16), hint: "Agree on a city so everything else can follow." },
  { id: "invite", title: "Invite the crew", when: new Date(2026, 11, 18), hint: "Get a headcount and deposits before booking." },
  { id: "book", title: "Book it", when: new Date(2026, 11, 20), hint: "Lock the place to sleep, dinner and the cat plan." },
  { id: "roll", title: "Roll out", when: new Date(2026, 11, 24), hint: "Last details before you hit the road." }
];
const STAGE_OF = {
  "task-1": "pick",
  "cond-hilton": "pick",
  "task-3": "invite",
  "cond-morgantown-friends": "invite",
  "cond-cabin": "invite",
  "task-2": "book",
  "task-4": "book",
  "cond-cat-sitter": "book",
  "cond-cat-travel": "book",
  "task-5": "roll"
};

const CATEGORY = {
  travel: { icon: "car", label: "On the road", cls: "c-travel" },
  novelty_you: { icon: "sparkle", label: "Randy's pick", cls: "c-randy" },
  sentimental_riley: { icon: "flame", label: "Riley's pick", cls: "c-riley" },
  food_drink: { icon: "glass", label: "Food & drinks", cls: "c-food" }
};

const DAYS = [
  { key: "Dec 26", dow: "Sat", num: "26", sub: "Get there and kick it off" },
  { key: "Dec 27 (BDAY)", dow: "Sun", num: "27", sub: "The birthday", bday: true },
  { key: "Dec 28", dow: "Mon", num: "28", sub: "Slow morning, head home" },
  { key: "Dec 29", dow: "Tue", num: "29", sub: "Bonus day", bonus: true }
];

const LODGING = [
  { id: "hilton_discount", icons: ["hotel"], title: "Hotel", body: "Every night at a Hilton, about 3 to a room." },
  { id: "hybrid_split", icons: ["hotel", "cabin"], title: "Mix it up", body: "Half the nights at a Hilton, half in a cabin." },
  { id: "cabin_rental", icons: ["cabin"], title: "Cabin", body: "Everyone in one rented cabin the whole time." }
];

const CAT = [
  { id: "morgantown_sitter", icons: ["cat", "cabin"], title: "Cat stays home", body: "A sitter in Morgantown for about $95, split by you two." },
  { id: "travels_to_bmore", icons: ["cat", "car"], title: "Cat comes along", body: "No sitter, but the place has to allow pets." }
];

const GUEST_GROUPS = [
  { key: "baltimoreFriends", label: "Friends from Baltimore", help: "Ride down with Randy, stay over", cls: "g-bmore", tag: "B" },
  { key: "morgantownFriends", label: "Friends from Morgantown", help: "Ride with Riley, stay over", cls: "g-motown", tag: "M" },
  { key: "localDestinationFriends", label: "Friends who live there", help: "Join the fun, sleep at home", cls: "g-local", tag: "L" }
];

const TASK_REASON = {
  "cond-hilton": "Here because some nights are at a Hilton",
  "cond-cat-sitter": "Here because the cat is staying home",
  "cond-cat-travel": "Here because the cat is coming along",
  "cond-morgantown-friends": "Here because Morgantown friends are coming",
  "cond-cabin": "Here because you're renting a cabin"
};

/* ------------------------------------------------------------------ */
/* State                                                               */
/* ------------------------------------------------------------------ */

const clampNum = (v, lo, hi, d = lo) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d;
};
const str = (v, max = 120) => String(v ?? "").trim().slice(0, max);

function defaultTrips() {
  return INITIAL_DATA.scenarios.map((sc) => ({
    ...JSON.parse(JSON.stringify(sc)),
    look: { ...TRIP_LOOK[sc.id] }
  }));
}

function sanitizeTrip(t, i = 0) {
  if (!t || typeof t !== "object") return null;
  const id = str(t.id, 40).replace(/[^\w-]/g, "") || `trip-${i}`;
  const lk = t.look || TRIP_LOOK[id] || {};
  const timeline = (Array.isArray(t.timeline) ? t.timeline : [])
    .slice(0, 24)
    .map((it, n) => ({
      id: str(it && it.id, 60).replace(/[^\w-]/g, "") || `${id}-p${n}`,
      day: DAY_KEYS.includes(it && it.day) ? it.day : "Dec 27 (BDAY)",
      timeSlot: SLOTS.includes(it && it.timeSlot) ? it.timeSlot : "Evening",
      title: str(it && it.title, 100) || "Untitled plan",
      category: CATEGORY[it && it.category] ? it.category : "food_drink",
      estimatedTotalCost: Math.round(clampNum(it && it.estimatedTotalCost, 0, 100000, 0)),
      splitBy: it && it.splitBy === "twins_only" ? "twins_only" : "all_guests"
    }));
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
    pros: [],
    cons: [],
    timeline: [
      { id: `${id}-p0`, day: "Dec 26", timeSlot: "Evening", title: "Welcome night out", category: "food_drink", estimatedTotalCost: 200, splitBy: "all_guests" },
      { id: `${id}-p1`, day: "Dec 27 (BDAY)", timeSlot: "Evening", title: "Birthday dinner", category: "food_drink", estimatedTotalCost: 400, splitBy: "all_guests" },
      { id: `${id}-p2`, day: "Dec 28", timeSlot: "Morning", title: "Drive home", category: "travel", estimatedTotalCost: 100, splitBy: "twins_only" }
    ],
    look: { short: "", art: "planet", accent: "violet" }
  };
}

const DEFAULT_TRIPS_JSON = JSON.stringify(defaultTrips().map((t) => sanitizeTrip(t)));

function defaultState() {
  const c = INITIAL_DATA.defaultConstraints;
  return {
    me: null,
    settings: {
      nights: 2,
      lodgingMode: c.lodgingMode,
      hiltonOn: c.hiltonDiscountPercent > 0,
      hiltonPct: c.hiltonDiscountPercent || 50,
      catMode: c.catMode,
      guests: {
        baltimoreFriends: c.guestCounts.baltimoreFriends,
        morgantownFriends: c.guestCounts.morgantownFriends,
        localDestinationFriends: c.guestCounts.localDestinationFriends
      }
    },
    votes: { Randy: null, Riley: null },
    locked: null,
    trips: defaultTrips().map((t, i) => sanitizeTrip(t, i)),
    photos: {},
    viewing: INITIAL_DATA.scenarios[1].id,
    items: {},
    done: {},
    custom: [],
    todoFilter: null
  };
}

function clampGuests(g) {
  const out = {};
  for (const k of Object.keys(g)) out[k] = Math.max(0, Math.min(20, Math.round(Number(g[k]) || 0)));
  return out;
}

function mergeState(base, saved) {
  if (!saved || typeof saved !== "object") return base;
  const savedTrips = Array.isArray(saved.trips)
    ? saved.trips.map((t, i) => sanitizeTrip(t, i)).filter(Boolean).slice(0, 8)
    : [];
  const seen = new Set();
  const trips = (savedTrips.length ? savedTrips : base.trips).filter((t) => (seen.has(t.id) ? false : seen.add(t.id)));
  const ids = trips.map((s) => s.id);
  const pickId = (v) => (ids.includes(v) ? v : null);
  const s = saved.settings || {};
  return {
    ...base,
    me: TWINS.includes(saved.me) ? saved.me : base.me,
    settings: {
      nights: s.nights === 3 ? 3 : 2,
      lodgingMode: LODGING.some((l) => l.id === s.lodgingMode) ? s.lodgingMode : base.settings.lodgingMode,
      hiltonOn: typeof s.hiltonOn === "boolean" ? s.hiltonOn : base.settings.hiltonOn,
      hiltonPct: s.hiltonPct === 25 ? 25 : 50,
      catMode: CAT.some((c) => c.id === s.catMode) ? s.catMode : base.settings.catMode,
      guests: clampGuests({ ...base.settings.guests, ...(s.guests || {}) })
    },
    votes: { Randy: pickId(saved.votes?.Randy), Riley: pickId(saved.votes?.Riley) },
    locked: pickId(saved.locked),
    trips,
    photos: cleanPhotos(saved.photos),
    viewing: pickId(saved.viewing) || (ids.includes(base.viewing) ? base.viewing : ids[0]),
    items: saved.items && typeof saved.items === "object" ? saved.items : {},
    done: saved.done && typeof saved.done === "object" ? saved.done : {},
    custom: Array.isArray(saved.custom)
      ? saved.custom
          .filter((t) => t && t.id && t.title)
          .map((t) => ({
            id: String(t.id),
            title: String(t.title).slice(0, 140),
            owner: ["Randy", "Riley", "Both"].includes(t.owner) ? t.owner : "Both",
            stage: STAGES.some((g) => g.id === t.stage) ? t.stage : "book"
          }))
      : [],
    todoFilter: [null, "Randy", "Riley"].includes(saved.todoFilter) ? saved.todoFilter : null
  };
}

function cleanPhotos(p) {
  const out = {};
  if (!p || typeof p !== "object") return out;
  for (const n of TWINS) {
    if (typeof p[n] === "string" && /^data:image\/(jpeg|png|webp);base64,/.test(p[n]) && p[n].length < 600000) out[n] = p[n];
  }
  return out;
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return mergeState(defaultState(), raw ? JSON.parse(raw) : null);
  } catch {
    return defaultState();
  }
}

let state = load();
const ui = { tab: "trip", enter: true, editing: null, open: new Set(), confirmReset: false, draft: null, draftNew: false, confirmDelete: false, draftError: null };
const prevNums = new Map();

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* private mode: the page still works, it just won't remember */
  }
}

function set(patch) {
  state = { ...state, ...patch };
  save();
  render();
}

function setSettings(patch) {
  set({ settings: { ...state.settings, ...patch } });
}

/* ------------------------------------------------------------------ */
/* Numbers                                                             */
/* ------------------------------------------------------------------ */

function constraints(over = {}) {
  const s = state.settings;
  return {
    catMode: s.catMode,
    lodgingMode: s.lodgingMode,
    hiltonDiscountPercent: s.hiltonOn ? s.hiltonPct : 0,
    catSitterFlatCost: INITIAL_DATA.defaultConstraints.catSitterFlatCost,
    guestCounts: { twins: 2, ...s.guests },
    dates: { start: "2026-12-26", end: s.nights === 3 ? "2026-12-29" : "2026-12-28" },
    ...over
  };
}

function edited(sc) {
  return {
    ...sc,
    timeline: sc.timeline.map((item) => {
      const o = state.items[item.id] || {};
      return {
        ...item,
        enabled: !o.off,
        estimatedTotalCost: Number.isFinite(o.cost) ? o.cost : item.estimatedTotalCost
      };
    })
  };
}

function allBudgets() {
  const c = constraints();
  return state.trips.map((sc) => {
    const e = edited(sc);
    return { sc: e, budget: calculateScenarioBudget(e, c) };
  });
}

function badgesFor(list) {
  const best = (fn, dir, tol) => {
    const vals = list.map(fn);
    const target = dir === "min" ? Math.min(...vals) : Math.max(...vals);
    return list.filter((_, i) => Math.abs(vals[i] - target) < tol).map((x) => x.sc.id);
  };
  const both = best((x) => x.sc.vibeScores.sentimental + x.sc.vibeScores.novelty, "max", 0.01);
  const drives = best((x) => x.sc.driveHoursFromBaltimore + x.sc.driveHoursFromMorgantown, "min", 0.01);
  const wallet = best((x) => x.budget.perOvernightFriendCost, "min", 0.5);
  const novel = best((x) => x.sc.vibeScores.novelty, "max", 0.01);
  return (id) =>
    [
      both.includes(id) && { icon: "heart", text: "Best for both of you" },
      drives.includes(id) && { icon: "car", text: "Shortest drives" },
      wallet.includes(id) && { icon: "wallet", text: "Easiest on wallets" },
      novel.includes(id) && { icon: "skyline", text: "Most new-city energy" }
    ].filter(Boolean);
}

function activeTasks() {
  return getActiveOpsTasks(INITIAL_DATA.opsTaskTemplates, constraints(), state.custom, state.done);
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function esc(v) {
  return String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const money = (n) => formatCurrency(n);
const num = (key, value, fmt = "money") =>
  `<span data-num="${esc(key)}" data-value="${value}" data-fmt="${fmt}">${fmt === "money" ? money(value) : Math.round(value)}</span>`;

function hrs(h) {
  const whole = Math.floor(h);
  const mins = Math.round((h - whole) * 60);
  return mins ? `${whole}h ${mins}m` : `${whole}h`;
}

function plural(n, one, many = `${one}s`) {
  return `${n} ${n === 1 ? one : many}`;
}

function daysToGo() {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((BIRTHDAY - today) / 86400000);
}

const trip = (id) => state.trips.find((s) => s.id === id) || state.trips[0];
const short = (sc) => (sc && sc.look && sc.look.short) || (sc && sc.name) || "Trip";
const other = (who) => (who === "Randy" ? "Riley" : "Randy");

function avatar(who, cls = "") {
  const pic = state.photos && state.photos[who];
  return `<span class="ava ava-${who.toLowerCase()} ${pic ? "has-pic" : ""} ${cls}" aria-hidden="true">${
    pic ? `<img src="${pic}" alt="" />` : `<span class="ava-txt">${who.slice(0, 2)}</span>`
  }</span>`;
}

function ownerChip(owner) {
  if (owner === "Both") {
    return `<span class="owner"><span class="ava-pair">${avatar("Randy", "sm")}${avatar("Riley", "sm")}</span>Both</span>`;
  }
  return `<span class="owner">${avatar(owner, "sm")}${esc(owner)}</span>`;
}

function lodgingSentence(l, sc) {
  const parts = [];
  if (l.hiltonNights > 0) {
    parts.push(`${plural(l.hiltonNights, "night")} at a Hilton, ${plural(l.hiltonRooms, "room")} at ${money(l.discountedHiltonRate)} a night`);
  }
  if (l.cabinNights > 0) {
    parts.push(`${plural(l.cabinNights, "night")} in a cabin at ${money(sc.baseLodgingPerNight.cabin)} a night for the whole place`);
  }
  return parts.join(", plus ");
}

function seg(name, options, current, label) {
  return `<div class="seg" role="radiogroup" aria-label="${esc(label)}">
    ${options
      .map((o) => {
        const on = String(o.value) === String(current);
        return `<button type="button" role="radio" aria-checked="${on}" class="${on ? "is-on" : ""}" data-action="${name}" data-value="${esc(o.value)}">${o.html}</button>`;
      })
      .join("")}
  </div>`;
}

function tripSeg(action, label) {
  return seg(
    action,
    state.trips.map((sc) => ({
      value: sc.id,
      html: `${state.locked === sc.id ? icon("lock", "xs") : ""}${esc(short(sc))}`
    })),
    state.viewing,
    label
  );
}

function choiceCards(action, options, current, label, extra = () => "") {
  return `<div class="choices" role="radiogroup" aria-label="${esc(label)}">
    ${options
      .map((o) => {
        const on = String(o.id) === String(current);
        return `<button type="button" role="radio" aria-checked="${on}" class="choice ${on ? "is-on" : ""}" data-action="${action}" data-value="${esc(o.id)}">
          <span class="choice-ico">${o.icons.map((n) => icon(n)).join("")}</span>
          <span class="choice-title">${o.title}</span>
          <span class="choice-body">${o.body}</span>
          ${extra(o)}
          <span class="choice-dot" aria-hidden="true">${icon("check")}</span>
        </button>`;
      })
      .join("")}
  </div>`;
}

function sw(action, on, label, id = "") {
  return `<button type="button" class="switch ${on ? "is-on" : ""}" role="switch" aria-checked="${on}" data-action="${action}" ${id ? `data-id="${esc(id)}"` : ""} aria-label="${esc(label)}"><i></i></button>`;
}

function details(key, summary, body, cls = "") {
  return `<details class="fold ${cls}" data-fold="${esc(key)}" ${ui.open.has(key) ? "open" : ""}>
    <summary><span>${summary}</span>${icon("chevron", "chev")}</summary>
    <div class="fold-body">${body}</div>
  </details>`;
}

function nextCard(tab) {
  const n = NEXT[tab];
  if (!n) return "";
  return `<button type="button" class="next" data-action="go" data-value="${n.to}">
    <span><b>${n.title}</b><small>${n.body}</small></span>
    <span class="next-arrow">${icon("arrow")}</span>
  </button>`;
}

/* ------------------------------------------------------------------ */
/* Chrome: top bar, tab bar, footer                                    */
/* ------------------------------------------------------------------ */

function renderTop() {
  const d = daysToGo();
  const count = d > 1 ? `${d} days` : d === 1 ? "Tomorrow" : d === 0 ? "Today" : "Done";
  document.getElementById("topbar").innerHTML = `
    <div class="wrap topbar-in">
      <button type="button" class="brand" data-action="go" data-value="trip" aria-label="Randy and Riley's birthday plan, go to the trip">
        ${mark()}
        <span class="brand-text"><b>Randy &amp; Riley</b><small>Dec 27 · turning 26</small></span>
      </button>
      <div class="top-actions">
        <span class="countdown" title="Days until Sunday, December 27"><i class="pulse" aria-hidden="true"></i>${count}</span>
        <button type="button" class="icon-btn" data-action="share" aria-label="Share this plan">${icon("share")}</button>
      </div>
    </div>`;
}

function renderTabs() {
  const tasks = activeTasks();
  const left = tasks.filter((t) => !t.done).length;
  const el = document.getElementById("tabbar");
  el.innerHTML = `<div class="tabs-in">
    <span class="tab-glow" aria-hidden="true"></span>
    ${TABS.map((t) => {
      const on = ui.tab === t.id;
      const badge = t.id === "todos" && left ? `<em class="tab-badge" aria-label="${left} left">${left}</em>` : "";
      return `<button type="button" role="tab" id="tab-${t.id}" aria-selected="${on}" aria-controls="view" tabindex="${on ? 0 : -1}" class="tab ${on ? "is-on" : ""}" data-action="go" data-value="${t.id}">
        ${icon(t.icon)}<span>${t.label}</span>${badge}
      </button>`;
    }).join("")}
  </div>`;
  requestAnimationFrame(placeGlow);
}

function placeGlow() {
  const bar = document.querySelector("#tabbar .tabs-in");
  const on = bar && bar.querySelector(".tab.is-on");
  const glow = bar && bar.querySelector(".tab-glow");
  if (!on || !glow) return;
  glow.style.setProperty("--x", `${on.offsetLeft}px`);
  glow.style.setProperty("--w", `${on.offsetWidth}px`);
  glow.style.setProperty("--h", `${on.offsetHeight}px`);
  glow.style.setProperty("--y", `${on.offsetTop}px`);
}

function renderFoot() {
  const to = state.me ? other(state.me) : "your twin";
  document.getElementById("foot").innerHTML = `
    <div class="wrap foot-in">
      <div class="foot-share">
        <div>
          <b>Send this plan to ${esc(to)}</b>
          <small>Hearts, settings and ticks save on this phone. A share link carries them over.</small>
        </div>
        <button type="button" class="btn btn-glass" data-action="share">${icon("link")}Share plan</button>
      </div>
      <div class="foot-meta">
        <span>R&amp;R · Est. 12.27.2000</span>
        <button type="button" class="text-btn" data-action="reset-ask">${icon("reset", "xs")}Start over</button>
      </div>
    </div>
    ${
      ui.confirmReset
        ? `<div class="scrim" data-action="reset-cancel"></div>
           <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="reset-title">
             <h2 id="reset-title">Start over?</h2>
             <p>This clears hearts, settings, price changes and ticks on this phone. Your twin's phone keeps theirs.</p>
             <div class="sheet-actions">
               <button type="button" class="btn btn-glass" data-action="reset-cancel">Keep my plan</button>
               <button type="button" class="btn btn-danger" data-action="reset-do">Clear it</button>
             </div>
           </div>`
        : ""
    }`;
}

/* ------------------------------------------------------------------ */
/* Tab: Trip                                                           */
/* ------------------------------------------------------------------ */

function viewTrip(budgets) {
  const badges = badgesFor(budgets);
  const { Randy, Riley } = state.votes;
  const match = Randy && Randy === Riley ? Randy : null;
  const tasks = activeTasks();
  const doneN = tasks.filter((t) => t.done).length;
  const s = state.settings;
  const people = 2 + Object.values(s.guests).reduce((a, b) => a + b, 0);
  const lockedSc = state.locked ? trip(state.locked) : null;

  const hostCard = (who, home, vibe) => {
    const has = Boolean(state.photos[who]);
    return `<div class="host host-${who.toLowerCase()}">
      <label class="host-photo" title="${has ? "Change" : "Add"} ${who}'s photo">
        ${avatar(who, "xl")}
        <span class="host-cam">${icon(has ? "pencil" : "camera", "xs")}</span>
        <input type="file" accept="image/*" class="sr" data-photo="${who}" aria-label="${has ? "Change" : "Add"} a photo of ${who}" />
      </label>
      <span class="host-text"><b>${who}</b><small>${home}</small><em>${vibe}</em></span>
      ${has ? `<button type="button" class="host-remove" data-action="photo-del" data-who="${who}" aria-label="Remove ${who}'s photo">${icon("x", "xs")}</button>` : ""}
    </div>`;
  };

  const invite = `
    <section class="invite glass">
      ${inviteArt()}
      <div class="invite-shade" aria-hidden="true"></div>
      <div class="sticker" aria-hidden="true"><b>26</b><small>Dec 27</small></div>
      <div class="invite-top">
        <p class="eyebrow eyebrow-chip">${icon("cake", "xs")}Sun · Dec 27 · 2026</p>
        <h1 class="invite-title"><span class="chrome">Randy</span><span class="amp">&amp;</span><span class="chrome">Riley</span></h1>
        <p class="invite-sub">Twin birthday weekend. Pick a city, bring the crew.</p>
      </div>
      <div class="hosts">
        ${hostCard("Randy", "Baltimore", "New city, big night out")}
        ${hostCard("Riley", "Morgantown", "Cozy cabin, mimosas &amp; manhunt")}
      </div>
      <p class="photo-hint">${icon("camera", "xs")}Tap a circle to add a photo. Photos stay on this phone.</p>
      <div class="stat-row">
        <button type="button" class="stat ${lockedSc ? "is-done" : ""}" data-action="go" data-value="trip-pick">
          <small>Trip</small><b>${lockedSc ? esc(short(lockedSc)) : "Not picked"}</b>
        </button>
        <button type="button" class="stat" data-action="go" data-value="crew">
          <small>Crew</small><b>${people} people</b>
        </button>
        <button type="button" class="stat ${doneN === tasks.length && tasks.length ? "is-done" : ""}" data-action="go" data-value="todos">
          <small>To-dos</small><b>${doneN} of ${tasks.length}</b>
        </button>
      </div>
      <div class="whoami">
        <span>Planning as</span>
        ${seg(
          "me",
          TWINS.map((n) => ({ value: n, html: `${avatar(n, "xs")}${n}` })),
          state.me || "",
          "Who's using this phone"
        )}
      </div>
    </section>
    <div class="marquee" aria-hidden="true"><div class="marquee-in">${Array.from({ length: 2 })
      .map(
        () =>
          `<span>Randy</span>${icon("sparkle", "fill")}<span class="o">Riley</span>${icon("sparkle", "fill")}<span>Turning 26</span>${icon("sparkle", "fill")}<span class="o">Dec 27</span>${icon("sparkle", "fill")}<span>${daysToGo() > 0 ? `${daysToGo()} days to go` : "It's here"}</span>${icon("sparkle", "fill")}`
      )
      .join("")}</div></div>`;

  const pickLine = (who) => {
    const id = state.votes[who];
    return `<div class="pick pick-${who.toLowerCase()} ${id ? "has" : ""}">
      ${avatar(who, "sm")}
      <span class="pick-name">${who}</span>
      <span class="pick-val">${id ? `${icon("heart", "fill xs")}${esc(short(trip(id)))}` : "hasn't picked"}</span>
    </div>`;
  };

  let status;
  if (lockedSc) {
    status = `<div class="banner banner-locked">
      <div class="banner-ico">${icon("lock")}</div>
      <div class="banner-text"><b>${esc(lockedSc.name)} is locked in</b><small>${esc(lockedSc.city)} · Sat Dec 26 to ${s.nights === 3 ? "Tue Dec 29" : "Mon Dec 28"}</small></div>
      <div class="banner-actions">
        <button type="button" class="btn btn-primary btn-sm" data-action="go" data-value="weekend">Plan the weekend${icon("arrow")}</button>
        <button type="button" class="text-btn" data-action="unlock">${icon("unlock", "xs")}Change our minds</button>
      </div>
    </div>`;
  } else if (match) {
    status = `<div class="banner banner-match">
      <div class="banner-ico">${icon("heart", "fill")}</div>
      <div class="banner-text"><b>You both picked ${esc(trip(match).name)}</b><small>Lock it in and the rest of the plan follows it.</small></div>
      <div class="banner-actions"><button type="button" class="btn btn-primary btn-sm" data-action="lock" data-id="${match}">${icon("lock")}Lock it in</button></div>
    </div>`;
  } else {
    status = `<div class="picks card-flat">
      <p class="picks-help">Each of you hearts a favorite. When the hearts match, lock it in.</p>
      <div class="picks-row">${pickLine("Randy")}${pickLine("Riley")}</div>
    </div>`;
  }

  const cards = budgets
    .map(({ sc, budget }) => {
      const look = sc.look;
      const isLocked = state.locked === sc.id;
      const dim = state.locked && !isLocked;
      const b = badges(sc.id);
      return `
      <article id="trip-${sc.id}" class="trip a-${look.accent} ${isLocked ? "is-locked" : ""} ${dim ? "is-dim" : ""}" aria-labelledby="t-${sc.id}">
        <div class="trip-art">
          ${poster(look.art, sc.id)}
          <button type="button" class="art-edit" data-action="trip-open" data-id="${sc.id}" aria-label="Edit ${esc(sc.name)}">${icon("pencil", "xs")}Edit</button>
          <div class="price-tag" aria-label="About ${money(budget.perOvernightFriendCost)} for each friend who stays over">
            <b>${num(`card-${sc.id}`, budget.perOvernightFriendCost)}</b><small>per friend</small>
          </div>
          ${isLocked ? `<div class="stamp">${icon("lock", "xs")}Locked in</div>` : ""}
        </div>
        <div class="trip-body">
          <p class="eyebrow">${icon("pin", "xs")}${esc(sc.city || "Somewhere new")}</p>
          <h3 id="t-${sc.id}" class="trip-name"><button type="button" data-action="trip-open" data-id="${sc.id}">${esc(sc.name)}</button></h3>
          ${sc.tagline ? `<p class="trip-tag">${esc(sc.tagline)}</p>` : ""}
          ${b.length ? `<ul class="tags">${b.map((x) => `<li>${icon(x.icon, "xs")}${x.text}</li>`).join("")}</ul>` : ""}

          <div class="drives">
            <div class="drive d-randy"><small>Randy's drive</small><b>${hrs(sc.driveHoursFromBaltimore)}</b></div>
            <div class="drive d-riley"><small>Riley's drive</small><b>${hrs(sc.driveHoursFromMorgantown)}</b></div>
          </div>

          <div class="meters">
            ${meter("Riley's cozy", sc.vibeScores.sentimental, "riley")}
            ${meter("Randy's new-city", sc.vibeScores.novelty, "randy")}
          </div>

          ${sc.pros.length || sc.cons.length ? details(
            `pc-${sc.id}`,
            "Why it's great, what to watch",
            `<ul class="pros">${sc.pros.map((p) => `<li>${icon("check", "xs")}${esc(p)}</li>`).join("")}</ul>
             <ul class="cons">${sc.cons.map((c) => `<li>${icon("watch", "xs")}${esc(c)}</li>`).join("")}</ul>`
          ) : ""}

          <div class="rsvp" role="group" aria-label="Hearts for ${esc(sc.name)}">
            ${TWINS.map((n) => {
              const on = state.votes[n] === sc.id;
              return `<button type="button" class="vote v-${n.toLowerCase()} ${on ? "is-on" : ""}" data-action="vote" data-who="${n}" data-id="${sc.id}" aria-pressed="${on}">
                ${icon("heart", on ? "fill" : "")}<span><b>${n}</b><small>${on ? "picked this" : "tap to pick"}</small></span>
              </button>`;
            }).join("")}
          </div>

          <div class="trip-actions">
            <button type="button" class="btn btn-glass btn-sm" data-action="see" data-id="${sc.id}">${icon("calendar", "xs")}See the weekend</button>
            ${!state.locked ? `<button type="button" class="btn btn-ghost btn-sm" data-action="lock" data-id="${sc.id}">${icon("lock", "xs")}Lock in</button>` : ""}
          </div>
        </div>
      </article>`;
    })
    .join("") + (state.trips.length < 8 ? `
      <button type="button" class="trip trip-add" data-action="trip-new">
        <span class="trip-add-ico">${icon("plus")}</span>
        <b>Add a trip</b>
        <small>Another city, a cabin, anywhere. It gets its own poster, plans and prices.</small>
      </button>` : "");

  const rows = [
    { label: "Each friend staying over", fn: (x) => x.budget.perOvernightFriendCost, fmt: money, dir: "min" },
    { label: "Each of you two", fn: (x) => x.budget.perTwinCost, fmt: money, dir: "min" },
    { label: "Riley's drive", fn: (x) => x.sc.driveHoursFromMorgantown, fmt: hrs, dir: "min" },
    { label: "Randy's drive", fn: (x) => x.sc.driveHoursFromBaltimore, fmt: hrs, dir: "min" },
    { label: "Riley's cozy meter", fn: (x) => x.sc.vibeScores.sentimental, fmt: (v) => `${v} / 10`, dir: "max" },
    { label: "Randy's new-city meter", fn: (x) => x.sc.vibeScores.novelty, fmt: (v) => `${v} / 10`, dir: "max" }
  ];
  const table = `<table class="compare">
      <thead><tr><th scope="col"><span class="sr">What</span></th>${budgets
        .map(({ sc }) => `<th scope="col">${esc(short(sc))}</th>`)
        .join("")}</tr></thead>
      <tbody>${rows
        .map((r) => {
          const vals = budgets.map(r.fn);
          const target = r.dir === "min" ? Math.min(...vals) : Math.max(...vals);
          return `<tr><th scope="row">${r.label}</th>${vals
            .map((v) => {
              const best = Math.abs(v - target) < 0.5;
              return `<td class="${best ? "best" : ""}">${best ? icon("star", "xs") : ""}${r.fmt(v)}</td>`;
            })
            .join("")}</tr>`;
        })
        .join("")}</tbody>
    </table>`;

  return `
    ${invite}
    <div class="section-title" id="trip-pick"><h2>Pick the trip</h2><span class="hint-swipe">Swipe to see them all</span></div>
    ${status}
    <div class="trip-row" id="trip-row">${cards}</div>
    <div class="dots" id="trip-dots" aria-hidden="true">${budgets.map((_, i) => `<i class="${i === 0 ? "on" : ""}"></i>`).join("")}${state.trips.length < 8 ? "<i></i>" : ""}</div>
    <section class="card pad">
      ${details(
        "compare",
        `${icon("star", "xs")}Side by side <small>With ${people} people and ${s.nights} nights. Stars mark the best in each row.</small>`,
        `<div class="table-scroll">${table}</div>`,
        "fold-plain"
      )}
    </section>
    ${nextCard("trip")}`;
}

function meter(label, score, who) {
  let ticks = "";
  for (let i = 1; i <= 10; i += 1) ticks += `<i class="${i <= score ? "on" : ""}"></i>`;
  return `<div class="meter m-${who}">
    <small>${label}</small>
    <span class="ticks" aria-hidden="true">${ticks}</span>
    <b>${score}<span>/10</span></b>
  </div>`;
}

/* ------------------------------------------------------------------ */
/* Tab: Crew                                                           */
/* ------------------------------------------------------------------ */

function viewCrew(budgets) {
  const s = state.settings;
  const g = s.guests;
  const overnight = 2 + g.baltimoreFriends + g.morgantownFriends;
  const all = overnight + g.localDestinationFriends;
  const hotelMatters = s.lodgingMode !== "cabin_rental";
  const viewSc = edited(trip(state.viewing));

  let bubbles = `${avatar("Randy", "bub")}${avatar("Riley", "bub")}`;
  for (const grp of GUEST_GROUPS) {
    for (let i = 0; i < g[grp.key]; i += 1) bubbles += `<span class="bub ${grp.cls}" aria-hidden="true">${grp.tag}</span>`;
  }

  const steppers = GUEST_GROUPS.map((grp) => {
    const v = g[grp.key];
    return `<div class="stepper">
      <span class="bub ${grp.cls} lg" aria-hidden="true">${grp.tag}</span>
      <div class="stepper-text"><b>${grp.label}</b><small>${grp.help}</small></div>
      <div class="stepper-ctl">
        <button type="button" data-action="guest" data-key="${grp.key}" data-delta="-1" aria-label="One fewer: ${grp.label}" ${v <= 0 ? "disabled" : ""}>${icon("minus")}</button>
        <output aria-live="polite">${v}</output>
        <button type="button" data-action="guest" data-key="${grp.key}" data-delta="1" aria-label="One more: ${grp.label}" ${v >= 20 ? "disabled" : ""}>${icon("plus")}</button>
      </div>
    </div>`;
  }).join("");

  const lodgingPrice = (o) => {
    const b = calculateScenarioBudget(viewSc, constraints({ lodgingMode: o.id }));
    return `<span class="choice-price">${money(b.perOvernightFriendCost)} per friend in ${esc(short(viewSc))}</span>`;
  };

  return `
    <header class="page-head">
      <p class="eyebrow eyebrow-chip">${icon("users", "xs")}02 · Crew</p>
      <h1>Who's <span class="grad">coming</span></h1>
      <p>Change anything here and every price on every tab updates.</p>
    </header>

    <section class="card pad guestlist">
      <div class="guest-head">
        <div><b class="big">${num("all-people", all, "n")}</b><small>going</small></div>
        <div><b class="big">${num("overnight", overnight, "n")}</b><small>sleeping over</small></div>
      </div>
      <div class="bubbles">${bubbles}</div>
      <div class="legend">
        <span><i class="key k-twins"></i>You two</span>
        ${GUEST_GROUPS.map((grp) => `<span><i class="key ${grp.cls}"></i>${grp.label.replace("Friends ", "")}</span>`).join("")}
      </div>
    </section>

    <section class="card pad">
      <h2 class="card-title">${icon("users", "xs")}The crew</h2>
      ${steppers}
    </section>

    <section class="card pad">
      <h2 class="card-title">${icon("moon", "xs")}How many nights</h2>
      ${seg(
        "nights",
        [
          { value: 2, html: `<b>2 nights</b><small>Sat to Mon</small>` },
          { value: 3, html: `<b>3 nights</b><small>Adds Tue Dec 29</small>` }
        ],
        s.nights,
        "How many nights"
      ).replace('class="seg"', 'class="seg seg-tall"')}
    </section>

    <section class="card pad">
      <h2 class="card-title">${icon("bed", "xs")}Where everyone sleeps</h2>
      ${choiceCards("lodging", LODGING, s.lodgingMode, "Where everyone sleeps", lodgingPrice)}
      <div class="switch-row ${hotelMatters ? "" : "is-muted"}">
        <div><b>Hilton Friends &amp; Family rate</b><small>${
          hotelMatters ? "If the family discount comes through, hotel nights drop." : "Only matters when some nights are at a Hilton."
        }</small></div>
        ${sw("hilton", s.hiltonOn, "Use the Hilton Friends and Family rate")}
      </div>
      ${
        s.hiltonOn && hotelMatters
          ? seg(
              "pct",
              [
                { value: 25, html: "25% off" },
                { value: 50, html: "50% off" }
              ],
              s.hiltonPct,
              "Discount size"
            )
          : ""
      }
    </section>

    <section class="card pad">
      <h2 class="card-title">${icon("cat", "xs")}The cat</h2>
      ${choiceCards("cat", CAT, s.catMode, "What about the cat")}
    </section>

    ${nextCard("crew")}`;
}

/* ------------------------------------------------------------------ */
/* Tab: Weekend                                                        */
/* ------------------------------------------------------------------ */

function viewWeekend(budgets) {
  const { sc, budget } = budgets.find((x) => x.sc.id === state.viewing) || budgets[0];
  const allPeople = budget.guests.allGuests;
  const three = state.settings.nights === 3;

  const days = DAYS.map((day) => {
    const items = sc.timeline.filter((i) => i.day === day.key);
    if (!items.length) return "";
    const head = (total) => `<div class="day-head">
        <div class="day-date"><small>${day.dow}</small><b>${day.num}</b></div>
        <div class="day-name"><b>${day.bday ? `${icon("cake", "xs")}` : ""}${day.sub}</b><small>Dec ${day.num}</small></div>
        ${total !== null ? `<span class="day-total">${num(`day-${sc.id}-${day.num}`, total)}</span>` : ""}
      </div>`;
    if (day.bonus && !three) {
      return `<section class="day day-off">
        ${head(null)}
        <p class="day-note">Only if you stay a third night: ${items.map((i) => esc(i.title)).join(", ")}.</p>
        <button type="button" class="btn btn-glass btn-sm" data-action="nights" data-value="3">${icon("plus", "xs")}Add the third night</button>
      </section>`;
    }
    const total = items.filter((i) => i.enabled).reduce((a, i) => a + i.estimatedTotalCost, 0);
    return `<section class="day ${day.bday ? "is-bday" : ""}">
      ${head(total)}
      <ol class="items">
        ${items
          .map((item) => {
            const cat = CATEGORY[item.category] || CATEGORY.food_drink;
            const twinsOnly = item.splitBy === "twins_only";
            const each = twinsOnly ? item.estimatedTotalCost / 2 : item.estimatedTotalCost / allPeople;
            const cost =
              item.estimatedTotalCost === 0
                ? "Free"
                : twinsOnly
                  ? `${money(item.estimatedTotalCost)} · you two split it`
                  : `${money(item.estimatedTotalCost)} total · about ${money(each)} each`;
            const editing = ui.editing === item.id;
            return `<li class="item ${cat.cls} ${item.enabled ? "" : "is-off"}">
              <span class="item-ico">${icon(cat.icon)}</span>
              <div class="item-main">
                <span class="item-meta"><span class="when">${esc(item.timeSlot)}</span><span class="cat">${cat.label}</span></span>
                <b class="item-title">${esc(item.title)}</b>
                ${
                  editing
                    ? `<form class="cost-edit" data-form="cost" data-id="${item.id}">
                        <label><span class="sr">Total cost for ${esc(item.title)}</span><span class="dollar">$</span><input type="number" inputmode="numeric" min="0" step="5" name="cost" value="${item.estimatedTotalCost}" /></label>
                        <button type="submit" class="btn btn-primary btn-xs">Save</button>
                        <button type="button" class="btn btn-ghost btn-xs" data-action="cost-cancel">Cancel</button>
                      </form>`
                    : `<span class="item-cost">${cost}<button type="button" class="text-btn" data-action="cost-edit" data-id="${item.id}" aria-label="Change the price of ${esc(item.title)}">${icon("pencil", "xs")}Edit price</button></span>`
                }
              </div>
              ${sw("item-toggle", item.enabled, `Include ${item.title}`, item.id)}
            </li>`;
          })
          .join("")}
      </ol>
    </section>`;
  }).join("");

  return `
    <header class="page-head">
      <p class="eyebrow eyebrow-chip">${icon("calendar", "xs")}03 · Weekend</p>
      <h1>The <span class="grad">weekend</span></h1>
      <p>Switch off anything you'd skip. Edit a price when you get a real quote.</p>
    </header>
    ${tripSeg("view", "Which trip's weekend")}
    <div class="sleep card-flat">
      <span class="sleep-ico">${icon("bed")}</span>
      <div><b>Where you'd sleep</b><small>${esc(lodgingSentence(budget.lodging, sc))}.</small></div>
      <button type="button" class="text-btn" data-action="go" data-value="crew">Change</button>
    </div>
    <div class="days">${days}</div>
    ${nextCard("weekend")}`;
}

/* ------------------------------------------------------------------ */
/* Tab: Money                                                          */
/* ------------------------------------------------------------------ */

function inviteText(sc, budget) {
  const s = state.settings;
  const dates = s.nights === 3 ? "Sat Dec 26 to Tue Dec 29" : "Sat Dec 26 to Mon Dec 28";
  const highlights = sc.timeline
    .filter((i) => i.enabled && i.splitBy !== "twins_only" && (s.nights === 3 || i.day !== "Dec 29"))
    .slice(0, 4)
    .map((i) => `- ${i.title}`)
    .join("\n");
  const lead = state.locked === sc.id ? "We're doing" : "We're thinking about";
  return [
    `Randy & Riley turn 26 on Dec 27!`,
    ``,
    `${lead} ${sc.city} (${sc.name}), ${dates}.`,
    ``,
    highlights,
    ``,
    `Staying over with us? Plan on about ${money(budget.perOvernightFriendCost)} each for the room and the group plans.`,
    budget.guests.localDestinationFriends > 0
      ? `Live nearby and just joining for the fun? About ${money(budget.perLocalFriendCost)} each.`
      : null,
    ``,
    `Are you in?`
  ]
    .filter((l) => l !== null)
    .join("\n");
}

function viewMoney(budgets) {
  const { sc, budget } = budgets.find((x) => x.sc.id === state.viewing) || budgets[0];
  const l = budget.lodging;
  const g = budget.guests;
  const twinsItems = sc.timeline.filter(
    (i) => i.enabled && i.splitBy === "twins_only" && (state.settings.nights === 3 || i.day !== "Dec 29")
  );
  const twinsBits = [
    budget.catCost > 0 ? `Cat sitter ${money(budget.catCost)}` : null,
    ...twinsItems.map((i) => `${i.title} ${money(i.estimatedTotalCost)}`)
  ].filter(Boolean);
  const total = budget.grandTotal || 1;
  const pct = (v) => `${Math.max(0, (v / total) * 100).toFixed(1)}%`;

  return `
    <header class="page-head">
      <p class="eyebrow eyebrow-chip">${icon("wallet", "xs")}04 · Money</p>
      <h1>Who pays <span class="grad">what</span></h1>
      <p>Room costs split by everyone sleeping over. Group plans split by everyone.</p>
    </header>
    ${tripSeg("view", "Which trip's costs")}

    <div class="tiles">
      <div class="tile t-twins">
        <span class="tile-ava">${avatar("Randy", "sm")}${avatar("Riley", "sm")}</span>
        <small>Each of you two</small>
        <b>${num(`twin-${sc.id}`, budget.perTwinCost)}</b>
        <span>Room, group plans and your own extras</span>
      </div>
      <div class="tile t-friend">
        <span class="tile-ava"><span class="bub g-bmore">B</span><span class="bub g-motown">M</span></span>
        <small>Each friend staying over</small>
        <b>${num(`friend-${sc.id}`, budget.perOvernightFriendCost)}</b>
        <span>Their share of the room and group plans</span>
      </div>
      <div class="tile t-local">
        <span class="tile-ava"><span class="bub g-local">L</span></span>
        <small>Each friend who lives there</small>
        ${
          g.localDestinationFriends > 0
            ? `<b>${num(`local-${sc.id}`, budget.perLocalFriendCost)}</b><span>Group plans only, no room</span>`
            : `<b class="muted">None</b><span>Nobody local added yet</span>`
        }
      </div>
    </div>

    <section class="card pad">
      <h2 class="card-title">${icon("wallet", "xs")}Where the money goes</h2>
      <div class="bar" aria-hidden="true">
        <i class="b-sleep" style="width:${pct(l.totalLodging)}"></i>
        <i class="b-fun" style="width:${pct(budget.sharedActivitiesTotal)}"></i>
        <i class="b-twins" style="width:${pct(budget.twinsOnlyTotal)}"></i>
      </div>
      <ul class="how">
        <li><i class="key b-sleep"></i><div><b>Places to sleep <span>${money(l.totalLodging)}</span></b><small>${esc(lodgingSentence(l, sc))}. Split by the ${g.overnightGuests} sleeping over, about ${money(l.perOvernightGuest)} each.</small></div></li>
        <li><i class="key b-fun"></i><div><b>Group plans <span>${money(budget.sharedActivitiesTotal)}</span></b><small>Food, drinks and outings. Split by all ${g.allGuests}, about ${money(budget.sharedActivitiesTotal / g.allGuests)} each.</small></div></li>
        <li><i class="key b-twins"></i><div><b>Just you two <span>${money(budget.twinsOnlyTotal)}</span></b><small>${
          twinsBits.length ? esc(twinsBits.join(", ")) + "." : "Nothing extra right now."
        } Split between you, ${money(budget.twinsOnlyTotal / 2)} each.</small></div></li>
      </ul>
      <div class="grand">
        <span>Whole weekend, everyone together</span>
        <b>${num(`grand-${sc.id}`, budget.grandTotal)}</b>
      </div>
      ${l.hiltonSavings > 0 ? `<p class="saves">${icon("sparkle", "xs")}The family Hilton rate saves the group ${money(l.hiltonSavings)}.</p>` : ""}
    </section>

    <section class="card pad">
      <h2 class="card-title">${icon("share", "xs")}Invite text, ready to send</h2>
      <p class="muted-p">Paste it in the group chat or Partiful. It updates with these numbers.</p>
      <textarea readonly rows="10" aria-label="Invite text">${esc(inviteText(sc, budget))}</textarea>
      <button type="button" class="btn btn-primary" data-action="copy-invite">${icon("copy", "xs")}Copy invite</button>
    </section>

    ${nextCard("money")}`;
}

/* ------------------------------------------------------------------ */
/* Tab: To-dos                                                         */
/* ------------------------------------------------------------------ */

const fmtDay = (d) => d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });

function stageOf(t) {
  if (STAGE_OF[t.id]) return STAGE_OF[t.id];
  const c = state.custom.find((x) => x.id === t.id);
  return (c && c.stage) || "book";
}

function viewTodos() {
  const tasks = activeTasks();
  const filter = state.todoFilter;
  const mine = (t) => !filter || t.owner === filter || t.owner === "Both";
  const doneAll = tasks.filter((t) => t.done).length;
  const ratio = tasks.length ? doneAll / tasks.length : 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const current = STAGES.find((g) => tasks.some((t) => stageOf(t) === g.id && !t.done));

  const row = (t) => `<li class="todo ${t.done ? "is-done" : ""}">
      <button type="button" class="check" role="checkbox" aria-checked="${t.done}" data-action="task" data-id="${esc(t.id)}">
        <span class="box" aria-hidden="true">${icon("check")}</span>
        <span class="todo-text"><b>${esc(t.title)}</b>${TASK_REASON[t.id] ? `<small>${TASK_REASON[t.id]}</small>` : ""}</span>
      </button>
      ${ownerChip(t.owner)}
      ${t.isCustom ? `<button type="button" class="icon-btn sm" data-action="task-del" data-id="${esc(t.id)}" aria-label="Remove ${esc(t.title)}">${icon("x")}</button>` : ""}
    </li>`;

  const stages = STAGES.map((g, i) => {
    const all = tasks.filter((t) => stageOf(t) === g.id);
    if (!all.length) return "";
    const shown = all.filter(mine);
    const left = all.filter((t) => !t.done).length;
    const complete = left === 0;
    const isNow = current && current.id === g.id;
    const late = !complete && g.when < today;
    const chip = complete
      ? `<span class="chip chip-done">${icon("check", "xs")}All done</span>`
      : late
        ? `<span class="chip chip-late">${icon("clock", "xs")}Was ${fmtDay(g.when)}</span>`
        : `<span class="chip">${icon("calendar", "xs")}By ${fmtDay(g.when)}</span>`;
    return `<li class="stage ${complete ? "is-complete" : ""} ${isNow ? "is-now" : ""}">
      <span class="stage-dot" aria-hidden="true">${complete ? icon("check") : `<b>${i + 1}</b>`}</span>
      <section class="stage-card glass" aria-labelledby="st-${g.id}">
        <header class="stage-head">
          <div>
            ${isNow ? `<p class="eyebrow eyebrow-chip">${icon("star", "xs")}Up next</p>` : ""}
            <h2 id="st-${g.id}">${g.title}</h2>
            <p>${g.hint}</p>
          </div>
          <div class="stage-side">${chip}<small>${all.length - left} of ${all.length}</small></div>
        </header>
        <div class="stage-bar"><i style="width:${((100 * (all.length - left)) / all.length).toFixed(1)}%"></i></div>
        ${
          shown.length
            ? `<ul class="todos">${shown.map(row).join("")}</ul>`
            : `<p class="stage-empty">Nothing here for ${esc(filter)}.</p>`
        }
      </section>
    </li>`;
  }).join("");

  return `
    <header class="page-head">
      <p class="eyebrow eyebrow-chip">${icon("list", "xs")}05 · To-dos</p>
      <h1>Countdown <span class="grad">plan</span></h1>
      <p>${
        tasks.length && doneAll === tasks.length
          ? "Everything's handled. Enjoy the weekend."
          : current
            ? `Four steps from now to Dec 26. You're on <b>${current.title.toLowerCase()}</b>.`
            : "Four steps from now to Dec 26."
      }</p>
    </header>

    <section class="glass pad progress-card">
      <div class="progress-top">
        <b>${num("done", doneAll, "n")} <span>of ${tasks.length} done</span></b>
        <span class="progress-pct">${Math.round(ratio * 100)}%</span>
      </div>
      <div class="progress"><i style="width:${(ratio * 100).toFixed(1)}%"></i></div>
      ${seg(
        "filter",
        [
          { value: "", html: "Everyone" },
          { value: "Randy", html: `${avatar("Randy", "xs")}Randy` },
          { value: "Riley", html: `${avatar("Riley", "xs")}Riley` }
        ],
        filter || "",
        "Whose to-dos"
      )}
    </section>

    <ol class="stages">${stages}</ol>

    <form class="add glass" data-form="task">
      <p class="add-title">${icon("plus", "xs")}Add your own to-do</p>
      <label class="sr" for="new-task">New to-do</label>
      <input id="new-task" name="title" type="text" maxlength="140" placeholder="Pick up the cake" autocomplete="off" />
      <div class="add-row">
        <label class="sr" for="new-owner">Who does it</label>
        <select id="new-owner" name="owner">
          <option value="Both">Both of us</option>
          <option value="Randy" ${state.me === "Randy" ? "selected" : ""}>Randy</option>
          <option value="Riley" ${state.me === "Riley" ? "selected" : ""}>Riley</option>
        </select>
        <label class="sr" for="new-stage">When</label>
        <select id="new-stage" name="stage">
          ${STAGES.map((g) => `<option value="${g.id}" ${current && current.id === g.id ? "selected" : ""}>${g.title}</option>`).join("")}
        </select>
        <button type="submit" class="btn btn-primary btn-sm">${icon("plus", "xs")}Add</button>
      </div>
    </form>
  `;
}

/* ------------------------------------------------------------------ */
/* Trip editor (sheet)                                                 */
/* ------------------------------------------------------------------ */

function openEditor(id) {
  if (id) {
    const sc = edited(trip(id));
    ui.draft = JSON.parse(JSON.stringify({ ...sc, timeline: sc.timeline.map(({ enabled, ...it }) => it) }));
    ui.draftNew = false;
  } else {
    ui.draft = blankTrip();
    ui.draftNew = true;
  }
  ui.confirmDelete = false;
  ui.draftError = null;
  renderLayer();
  document.body.classList.add("no-scroll");
  setTimeout(() => document.getElementById("ed-name")?.focus({ preventScroll: true }), REDUCED ? 0 : 260);
}

function closeEditor() {
  ui.draft = null;
  ui.confirmDelete = false;
  ui.draftError = null;
  document.body.classList.remove("no-scroll");
  renderLayer();
}

/* Read every field of the open editor back into ui.draft, so a re-render never loses typing. */
function readDraft(form) {
  if (!form || !ui.draft) return;
  const f = new FormData(form);
  const d = ui.draft;
  d.name = String(f.get("name") || "");
  d.city = String(f.get("city") || "");
  d.tagline = String(f.get("tagline") || "");
  d.look = { short: String(f.get("short") || ""), art: String(f.get("art") || d.look.art), accent: String(f.get("accent") || d.look.accent) };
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

function field(id, label, input, help = "") {
  return `<div class="fld"><label for="${id}">${label}</label>${input}${help ? `<small>${help}</small>` : ""}</div>`;
}

function editorSheet() {
  const d = ui.draft;
  if (!d) return "";
  const lk = d.look || {};
  const plans = d.timeline
    .map((it, n) => {
      const opt = (list, cur, lab = (x) => x) => list.map((x) => `<option value="${esc(x)}" ${x === cur ? "selected" : ""}>${esc(lab(x))}</option>`).join("");
      return `<li class="plan-row">
        <div class="plan-when">
          <label class="sr" for="p-day-${n}">Day</label>
          <select id="p-day-${n}" name="p-day-${n}">${opt(DAY_KEYS, it.day, (x) => DAY_LABEL[x])}</select>
          <label class="sr" for="p-slot-${n}">Time of day</label>
          <select id="p-slot-${n}" name="p-slot-${n}">${opt(SLOTS, it.timeSlot)}</select>
        </div>
        <label class="sr" for="p-title-${n}">What's the plan</label>
        <input id="p-title-${n}" name="p-title-${n}" class="plan-title" type="text" maxlength="100" value="${esc(it.title)}" placeholder="What's the plan" />
        <div class="plan-meta">
          <span class="money-in"><span aria-hidden="true">$</span><label class="sr" for="p-cost-${n}">Total cost</label><input id="p-cost-${n}" name="p-cost-${n}" type="number" inputmode="numeric" min="0" max="100000" step="5" value="${esc(it.estimatedTotalCost)}" /></span>
          <label class="sr" for="p-cat-${n}">Kind of plan</label>
          <select id="p-cat-${n}" name="p-cat-${n}">${Object.entries(CATEGORY).map(([k, v]) => `<option value="${k}" ${k === it.category ? "selected" : ""}>${v.label}</option>`).join("")}</select>
          <label class="mini-check"><input type="checkbox" name="p-us-${n}" ${it.splitBy === "twins_only" ? "checked" : ""} /><span class="box" aria-hidden="true">${icon("check")}</span>Just us two pay</label>
          <button type="button" class="icon-btn sm" data-action="plan-del" data-n="${n}" aria-label="Remove ${esc(it.title || "this plan")}">${icon("trash")}</button>
        </div>
      </li>`;
    })
    .join("");

  return `
    <div class="scrim show" data-action="trip-close"></div>
    <div class="sheet sheet-tall a-${esc(lk.accent || "violet")}" role="dialog" aria-modal="true" aria-labelledby="ed-title">
      <div class="sheet-grab" aria-hidden="true"></div>
      <div class="sheet-head">
        <h2 id="ed-title">${ui.draftNew ? "Add a trip" : `Edit ${esc(d.name || "trip")}`}</h2>
        <button type="button" class="icon-btn" data-action="trip-close" aria-label="Close without saving">${icon("x")}</button>
      </div>
      <form class="sheet-body editor" data-form="trip" novalidate>
        <div class="ed-preview" id="ed-preview">${poster(lk.art, "ed")}</div>

        <fieldset class="ed-group">
          <legend>The basics</legend>
          ${field("ed-name", "Trip name", `<input id="ed-name" name="name" type="text" maxlength="60" required value="${esc(d.name)}" placeholder="Asheville cabin weekend" ${ui.draftError ? 'aria-invalid="true" aria-describedby="ed-err"' : ""} />`)}
          ${ui.draftError ? `<p class="ed-err" id="ed-err">${esc(ui.draftError)}</p>` : ""}
          <div class="fld-row">
            ${field("ed-short", "Short name", `<input id="ed-short" name="short" type="text" maxlength="18" value="${esc(lk.short || "")}" placeholder="Asheville" />`, "Used on buttons")}
            ${field("ed-city", "City", `<input id="ed-city" name="city" type="text" maxlength="60" value="${esc(d.city)}" placeholder="Asheville, NC" />`)}
          </div>
          ${field("ed-tag", "One line about it", `<input id="ed-tag" name="tagline" type="text" maxlength="160" value="${esc(d.tagline)}" placeholder="Mountains, a hot tub and a big dinner" />`)}
        </fieldset>

        <fieldset class="ed-group">
          <legend>Poster</legend>
          <div class="pick-art" role="radiogroup" aria-label="Poster style">
            ${POSTER_KINDS.map((k) => `<label class="art-opt"><input type="radio" name="art" value="${k.id}" ${k.id === lk.art ? "checked" : ""} /><span class="art-thumb">${poster(k.id, `th-${k.id}`)}</span><span>${k.label}</span></label>`).join("")}
          </div>
          <div class="pick-accent" role="radiogroup" aria-label="Color">
            ${ACCENTS.map((a) => `<label class="acc-opt acc-${a.id}"><input type="radio" name="accent" value="${a.id}" ${a.id === lk.accent ? "checked" : ""} /><i aria-hidden="true"></i><span>${a.label}</span></label>`).join("")}
          </div>
        </fieldset>

        <fieldset class="ed-group">
          <legend>Getting there and sleeping</legend>
          <div class="fld-row">
            ${field("ed-db", "Hours from Baltimore", `<input id="ed-db" name="driveB" type="number" inputmode="decimal" min="0" max="24" step="0.25" value="${esc(d.driveHoursFromBaltimore)}" />`)}
            ${field("ed-dm", "Hours from Morgantown", `<input id="ed-dm" name="driveM" type="number" inputmode="decimal" min="0" max="24" step="0.25" value="${esc(d.driveHoursFromMorgantown)}" />`)}
          </div>
          <div class="fld-row">
            ${field("ed-hil", "Hilton room a night", `<span class="money-in"><span aria-hidden="true">$</span><input id="ed-hil" name="hilton" type="number" inputmode="numeric" min="0" max="5000" step="5" value="${esc(d.baseLodgingPerNight.hilton)}" /></span>`, "Before any discount")}
            ${field("ed-cab", "Cabin a night", `<span class="money-in"><span aria-hidden="true">$</span><input id="ed-cab" name="cabin" type="number" inputmode="numeric" min="0" max="10000" step="5" value="${esc(d.baseLodgingPerNight.cabin)}" /></span>`, "The whole place")}
          </div>
        </fieldset>

        <fieldset class="ed-group">
          <legend>The vibe</legend>
          ${field("ed-cozy", `Cozy and sentimental <output for="ed-cozy" id="o-cozy">${esc(d.vibeScores.sentimental)}</output>`, `<input id="ed-cozy" name="cozy" type="range" min="0" max="10" step="1" value="${esc(d.vibeScores.sentimental)}" class="range r-riley" />`, "Riley's side")}
          ${field("ed-novel", `New city energy <output for="ed-novel" id="o-novel">${esc(d.vibeScores.novelty)}</output>`, `<input id="ed-novel" name="novel" type="range" min="0" max="10" step="1" value="${esc(d.vibeScores.novelty)}" class="range r-randy" />`, "Randy's side")}
        </fieldset>

        <fieldset class="ed-group">
          <legend>Plans <small>${d.timeline.length}</small></legend>
          <ul class="plan-list">${plans || `<li class="plan-empty">No plans yet.</li>`}</ul>
          ${d.timeline.length < 24 ? `<button type="button" class="btn btn-glass btn-sm" data-action="plan-add">${icon("plus", "xs")}Add a plan</button>` : ""}
        </fieldset>

        <fieldset class="ed-group">
          <legend>Why it's great, what to watch</legend>
          ${field("ed-pros", "Good stuff", `<textarea id="ed-pros" name="pros" rows="3" placeholder="One per line">${esc(d.pros.join("\n"))}</textarea>`, "One per line")}
          ${field("ed-cons", "Watch out for", `<textarea id="ed-cons" name="cons" rows="3" placeholder="One per line">${esc(d.cons.join("\n"))}</textarea>`, "One per line")}
        </fieldset>

        ${
          ui.draftNew
            ? ""
            : ui.confirmDelete
              ? `<div class="ed-danger" role="alert">
                  <p><b>Delete ${esc(d.name || "this trip")}?</b> Its plans, price changes and any hearts on it go too.</p>
                  <div class="sheet-actions">
                    <button type="button" class="btn btn-glass btn-sm" data-action="trip-del-cancel">Keep it</button>
                    <button type="button" class="btn btn-danger btn-sm" data-action="trip-del-do">${icon("trash", "xs")}Delete it</button>
                  </div>
                </div>`
              : state.trips.length > 1
                ? `<button type="button" class="text-btn danger-link" data-action="trip-del-ask">${icon("trash", "xs")}Delete this trip</button>`
                : ""
        }
      </form>
      <div class="sheet-foot">
        <button type="button" class="btn btn-glass" data-action="trip-close">Cancel</button>
        <button type="button" class="btn btn-primary" data-action="trip-save">${icon("check", "xs")}${ui.draftNew ? "Add trip" : "Save changes"}</button>
      </div>
    </div>`;
}

function renderLayer() {
  const layer = document.getElementById("layer");
  if (!layer) return;
  const body = layer.querySelector(".sheet-body");
  const top = body ? body.scrollTop : 0;
  const fresh = !layer.querySelector(".sheet") && ui.draft;
  layer.innerHTML = editorSheet();
  const nb = layer.querySelector(".sheet-body");
  if (nb) nb.scrollTop = top;
  if (fresh && !REDUCED) layer.querySelector(".sheet")?.classList.add("enter");
}

function saveDraft() {
  const form = document.querySelector('[data-form="trip"]');
  readDraft(form);
  const d = ui.draft;
  if (!d.name.trim()) {
    ui.draftError = "Give the trip a name first.";
    renderLayer();
    const el = document.getElementById("ed-name");
    el?.focus();
    el?.scrollIntoView({ block: "center", behavior: REDUCED ? "auto" : "smooth" });
    return;
  }
  const clean = sanitizeTrip(d);
  const items = { ...state.items };
  clean.timeline.forEach((it) => {
    if (items[it.id] && "cost" in items[it.id]) {
      const { cost, ...rest } = items[it.id];
      items[it.id] = rest;
    }
  });
  const isNew = ui.draftNew;
  const trips = isNew ? [...state.trips, clean] : state.trips.map((t) => (t.id === clean.id ? clean : t));
  closeEditor();
  set({ trips, items, ...(isNew ? { viewing: clean.id } : {}) });
  toast(isNew ? `${clean.name} added. It's at the end of the row.` : `${clean.name} saved. Every total updated.`, isNew ? "plus" : "check");
  if (isNew) {
    const row = document.getElementById("trip-row");
    const card = document.getElementById(`trip-${clean.id}`);
    if (row && card && row.scrollTo) row.scrollTo({ left: card.offsetLeft - row.offsetLeft, behavior: REDUCED ? "auto" : "smooth" });
    card?.scrollIntoView({ block: "nearest", behavior: REDUCED ? "auto" : "smooth" });
  }
}

function deleteDraftTrip() {
  const id = ui.draft.id;
  const name = ui.draft.name || "Trip";
  if (state.trips.length < 2) return;
  const gone = state.trips.find((t) => t.id === id);
  const trips = state.trips.filter((t) => t.id !== id);
  const items = { ...state.items };
  (gone ? gone.timeline : []).forEach((it) => delete items[it.id]);
  const keep = (v) => (v === id ? null : v);
  closeEditor();
  set({
    trips,
    items,
    votes: { Randy: keep(state.votes.Randy), Riley: keep(state.votes.Riley) },
    locked: keep(state.locked),
    viewing: state.viewing === id ? trips[0].id : state.viewing
  });
  toast(`${name} deleted`, "trash");
}

/* ------------------------------------------------------------------ */
/* Photos                                                              */
/* ------------------------------------------------------------------ */

function loadPhoto(file, who) {
  if (!file || !/^image\//.test(file.type)) {
    toast("That file isn't a photo. Try a JPG or PNG.", "watch");
    return;
  }
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    const size = 360;
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2.6, side, side, 0, 0, size, size);
    URL.revokeObjectURL(url);
    const data = canvas.toDataURL("image/jpeg", 0.86);
    set({ photos: { ...state.photos, [who]: data } });
    toast(`${who}'s photo is in`, "camera");
  };
  img.onerror = () => {
    URL.revokeObjectURL(url);
    toast("Couldn't open that photo. Try another one.", "watch");
  };
  img.src = url;
}

/* ------------------------------------------------------------------ */
/* Render                                                              */
/* ------------------------------------------------------------------ */

const VIEWS = { trip: viewTrip, crew: viewCrew, weekend: viewWeekend, money: viewMoney, todos: viewTodos };

function focusKey(el) {
  if (!el || !el.dataset) return null;
  const d = el.dataset;
  if (!d.action) return el.id ? `#${el.id}` : null;
  return [d.action, d.id, d.who, d.key, d.value, d.delta].join("|");
}

function restoreFocus(key) {
  if (!key) return;
  let el = null;
  if (key.startsWith("#")) el = document.getElementById(key.slice(1));
  else el = [...document.querySelectorAll("[data-action]")].find((x) => focusKey(x) === key);
  if (el && typeof el.focus === "function") el.focus({ preventScroll: true });
}

function render() {
  const fk = focusKey(document.activeElement);
  const row = document.getElementById("trip-row");
  const rowLeft = row ? row.scrollLeft : 0;
  const budgets = allBudgets();

  renderTop();
  renderTabs();
  const view = document.getElementById("view");
  view.setAttribute("aria-labelledby", `tab-${ui.tab}`);
  view.className = `view wrap v-${ui.tab} ${ui.enter && !REDUCED ? "enter" : ""}`;
  view.innerHTML = VIEWS[ui.tab](budgets);
  ui.enter = false;
  renderFoot();
  renderLayer();

  const newRow = document.getElementById("trip-row");
  if (newRow) {
    newRow.scrollLeft = rowLeft;
    newRow.addEventListener("scroll", onRowScroll, { passive: true });
    onRowScroll();
  }
  animateNumbers();
  restoreFocus(fk);
}

function onRowScroll() {
  const rowEl = document.getElementById("trip-row");
  const dots = document.querySelectorAll("#trip-dots i");
  if (!rowEl || !dots.length) return;
  const card = rowEl.firstElementChild;
  const w = card ? card.getBoundingClientRect().width + 14 : 1;
  const i = Math.max(0, Math.min(dots.length - 1, Math.round(rowEl.scrollLeft / w)));
  dots.forEach((d, n) => d.classList.toggle("on", n === i));
}

function animateNumbers() {
  document.querySelectorAll("[data-num]").forEach((el) => {
    const key = el.dataset.num;
    const to = Number(el.dataset.value);
    const fmt = el.dataset.fmt;
    const from = prevNums.get(key);
    prevNums.set(key, to);
    if (REDUCED || from === undefined || from === to || typeof requestAnimationFrame !== "function") return;
    const start = performance.now();
    const dur = 420;
    const show = (v) => (el.textContent = fmt === "money" ? money(v) : String(Math.round(v)));
    el.classList.add("ticking");
    const step = (now = performance.now()) => {
      const t = Math.min(1, (now - start) / dur);
      const e = 1 - Math.pow(1 - t, 3);
      show(from + (to - from) * e);
      if (t < 1) requestAnimationFrame(step);
      else el.classList.remove("ticking");
    };
    requestAnimationFrame(step);
  });
}

/* ------------------------------------------------------------------ */
/* Feedback                                                            */
/* ------------------------------------------------------------------ */

let toastTimer = null;
function toast(msg, ico = "check") {
  const el = document.getElementById("toast");
  el.innerHTML = `${icon(ico)}<span>${esc(msg)}</span>`;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 3000);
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
/* Share link                                                          */
/* ------------------------------------------------------------------ */

function encodePlan() {
  const { me, todoFilter, photos, trips, ...rest } = state;
  const plan = JSON.stringify(trips) === DEFAULT_TRIPS_JSON ? rest : { ...rest, trips };
  const bytes = new TextEncoder().encode(JSON.stringify(plan));
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  const b64 = btoa(bin);
  return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function decodePlan(str) {
  const b64 = str.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64 + "===".slice((b64.length + 3) % 4));
  return JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
}

function readPlanFromLink() {
  const m = location.hash.match(/^#plan=([A-Za-z0-9_-]+)$/);
  if (!m) return false;
  try {
    const keep = { me: state.me, todoFilter: state.todoFilter, photos: state.photos };
    state = { ...mergeState(defaultState(), decodePlan(m[1])), ...keep };
    save();
    setTimeout(() => toast("Loaded the latest plan from the link"), 300);
  } catch {
    setTimeout(() => toast("That link didn't work. Showing the plan saved on this phone.", "watch"), 300);
  }
  history.replaceState(null, "", `${location.pathname}${location.search}#/trip`);
  return true;
}

async function sharePlan() {
  const url = `${location.origin}${location.pathname}#plan=${encodePlan()}`;
  if (navigator.share) {
    try {
      await navigator.share({ title: "Randy & Riley · birthday plan", text: "Here's our birthday plan", url });
      return;
    } catch (e) {
      if (e && e.name === "AbortError") return;
    }
  }
  const ok = await copyText(url);
  toast(ok ? "Link copied. Text it to your twin." : "Couldn't copy. Try your browser's share menu.", ok ? "link" : "watch");
}

/* ------------------------------------------------------------------ */
/* Routing                                                             */
/* ------------------------------------------------------------------ */

function tabFromHash() {
  const m = location.hash.match(/^#\/?([\w-]+)/);
  const id = m ? TAB_ALIAS[m[1]] || m[1] : "trip";
  return TABS.some((t) => t.id === id) ? id : "trip";
}

function go(target) {
  const [tab, anchor] = target === "trip-pick" ? ["trip", "trip-pick"] : [target, null];
  if (tab === ui.tab) {
    const el = anchor && document.getElementById(anchor);
    if (el) el.scrollIntoView({ behavior: REDUCED ? "auto" : "smooth", block: "start" });
    else window.scrollTo({ top: 0, behavior: REDUCED ? "auto" : "smooth" });
    return;
  }
  ui.pendingAnchor = anchor;
  location.hash = `#/${tab}`;
}

window.addEventListener("hashchange", () => {
  if (readPlanFromLink()) {
    ui.tab = "trip";
  } else {
    const next = tabFromHash();
    if (next === ui.tab) return;
    ui.tab = next;
  }
  ui.enter = true;
  ui.editing = null;
  render();
  const anchor = ui.pendingAnchor && document.getElementById(ui.pendingAnchor);
  ui.pendingAnchor = null;
  if (anchor) anchor.scrollIntoView({ block: "start" });
  else window.scrollTo(0, 0);
  if (!anchor) document.getElementById("view").focus({ preventScroll: true });
});

window.addEventListener("resize", () => requestAnimationFrame(placeGlow));

/* ------------------------------------------------------------------ */
/* Events                                                              */
/* ------------------------------------------------------------------ */

function lockTrip(id) {
  set({ locked: id, viewing: id, done: { ...state.done, "task-1": true } });
  toast(`${trip(id).name} is locked in. "Lock destination" is ticked on your to-dos.`, "lock");
}

document.addEventListener("toggle", (e) => {
  const d = e.target;
  if (!d || !d.dataset || !d.dataset.fold) return;
  if (d.open) ui.open.add(d.dataset.fold);
  else ui.open.delete(d.dataset.fold);
}, true);

document.addEventListener("click", async (e) => {
  const btn = e.target.closest("[data-action]");
  if (!btn || btn.disabled) return;
  const { action, id, who, value } = btn.dataset;
  if (action === "trip-open") ui.lastTrip = id;

  switch (action) {
    case "go":
      go(value);
      break;
    case "me": {
      const same = state.me === value;
      set({ me: same ? null : value, todoFilter: same ? null : value });
      if (!same) toast(`Planning as ${value}. Your to-dos show first.`);
      break;
    }
    case "vote": {
      const already = state.votes[who] === id;
      const votes = { ...state.votes, [who]: already ? null : id };
      set({ votes });
      if (!already && votes.Randy && votes.Randy === votes.Riley && !state.locked) {
        toast(`It's a match on ${short(trip(id))}. Lock it in when you're ready.`, "heart");
      }
      break;
    }
    case "lock":
      lockTrip(id);
      document.getElementById("trip-pick")?.scrollIntoView({ behavior: REDUCED ? "auto" : "smooth", block: "start" });
      break;
    case "unlock":
      set({ locked: null });
      toast("Unlocked. Pick again whenever you're ready.", "unlock");
      break;
    case "see":
      state = { ...state, viewing: id };
      save();
      go("weekend");
      break;
    case "view":
      set({ viewing: value });
      break;
    case "nights":
      setSettings({ nights: Number(value) === 3 ? 3 : 2 });
      break;
    case "lodging":
      setSettings({ lodgingMode: value });
      break;
    case "cat":
      setSettings({ catMode: value });
      break;
    case "hilton":
      setSettings({ hiltonOn: !state.settings.hiltonOn });
      break;
    case "pct":
      setSettings({ hiltonPct: Number(value) === 25 ? 25 : 50 });
      break;
    case "guest": {
      const key = btn.dataset.key;
      const next = Math.max(0, Math.min(20, state.settings.guests[key] + Number(btn.dataset.delta)));
      setSettings({ guests: { ...state.settings.guests, [key]: next } });
      break;
    }
    case "item-toggle": {
      const cur = state.items[id] || {};
      set({ items: { ...state.items, [id]: { ...cur, off: !cur.off } } });
      break;
    }
    case "cost-edit":
      ui.editing = id;
      render();
      document.querySelector(`[data-form="cost"][data-id="${id}"] input`)?.select();
      break;
    case "cost-cancel":
      ui.editing = null;
      render();
      break;
    case "copy-invite": {
      const ta = document.querySelector("#view textarea");
      const ok = await copyText(ta ? ta.value : "");
      toast(ok ? "Invite copied" : "Couldn't copy. Press and hold the text to copy it.", ok ? "copy" : "watch");
      break;
    }
    case "filter":
      set({ todoFilter: value || null });
      break;
    case "task": {
      const nowDone = !activeTasks().find((t) => t.id === id)?.done;
      set({ done: { ...state.done, [id]: nowDone } });
      const tasks = activeTasks();
      if (nowDone) {
        const st = STAGES.find((g) => g.id === stageOf(tasks.find((t) => t.id === id) || { id }));
        const left = tasks.filter((t) => !t.done && stageOf(t) === (st && st.id)).length;
        toast(
          tasks.every((t) => t.done)
            ? "Every to-do is done. Happy birthday, you two."
            : left === 0 && st
              ? `"${st.title}" is all done`
              : "Ticked off"
        );
      }
      break;
    }
    case "task-del": {
      const done = { ...state.done };
      delete done[id];
      set({ custom: state.custom.filter((t) => t.id !== id), done });
      break;
    }
    case "share":
      sharePlan();
      break;
    case "trip-open":
      openEditor(id);
      break;
    case "trip-new":
      openEditor(null);
      break;
    case "trip-close":
      closeEditor();
      document.querySelector(`[data-action="trip-open"][data-id="${ui.lastTrip}"]`)?.focus({ preventScroll: true });
      break;
    case "trip-save":
      saveDraft();
      break;
    case "trip-del-ask":
      readDraft(document.querySelector('[data-form="trip"]'));
      ui.confirmDelete = true;
      renderLayer();
      document.querySelector(".ed-danger [data-action='trip-del-cancel']")?.focus();
      break;
    case "trip-del-cancel":
      readDraft(document.querySelector('[data-form="trip"]'));
      ui.confirmDelete = false;
      renderLayer();
      break;
    case "trip-del-do":
      deleteDraftTrip();
      break;
    case "plan-add": {
      readDraft(document.querySelector('[data-form="trip"]'));
      const d = ui.draft;
      const n = d.timeline.length;
      d.timeline.push({ id: `${d.id}-p${Date.now().toString(36)}`, day: "Dec 27 (BDAY)", timeSlot: "Evening", title: "", category: "food_drink", estimatedTotalCost: 0, splitBy: "all_guests" });
      renderLayer();
      const el = document.getElementById(`p-title-${n}`);
      el?.focus({ preventScroll: true });
      el?.scrollIntoView({ block: "center", behavior: REDUCED ? "auto" : "smooth" });
      break;
    }
    case "plan-del": {
      readDraft(document.querySelector('[data-form="trip"]'));
      ui.draft.timeline.splice(Number(btn.dataset.n), 1);
      renderLayer();
      break;
    }
    case "photo-del": {
      const photos = { ...state.photos };
      delete photos[who];
      set({ photos });
      toast(`${who}'s photo removed`, "x");
      break;
    }
    case "reset-ask":
      ui.confirmReset = true;
      render();
      document.querySelector(".sheet [data-action='reset-cancel']")?.focus();
      break;
    case "reset-cancel":
      ui.confirmReset = false;
      render();
      break;
    case "reset-do":
      ui.confirmReset = false;
      ui.open.clear();
      state = defaultState();
      save();
      if (ui.tab !== "trip") go("trip");
      else render();
      window.scrollTo(0, 0);
      toast("Fresh start", "reset");
      break;
    default:
      break;
  }
});

document.addEventListener("submit", (e) => {
  const form = e.target.closest("[data-form]");
  if (!form) return;
  e.preventDefault();
  const data = new FormData(form);

  if (form.dataset.form === "cost") {
    const id = form.dataset.id;
    const cost = Math.max(0, Math.round(Number(data.get("cost")) || 0));
    ui.editing = null;
    set({ items: { ...state.items, [id]: { ...(state.items[id] || {}), cost } } });
    toast("Price saved. Every total updated.");
  }

  if (form.dataset.form === "task") {
    const title = String(data.get("title") || "").trim().slice(0, 140);
    if (!title) return;
    const owner = ["Randy", "Riley", "Both"].includes(data.get("owner")) ? data.get("owner") : "Both";
    const stage = STAGES.some((g) => g.id === data.get("stage")) ? data.get("stage") : "book";
    set({ custom: [...state.custom, { id: `custom-${Date.now()}`, title, owner, stage }] });
    document.getElementById("new-task")?.focus();
  }
});

document.addEventListener("input", (e) => {
  const form = e.target.closest && e.target.closest('[data-form="trip"]');
  if (!form) return;
  readDraft(form);
  if (e.target.type === "range") {
    const out = document.getElementById(e.target.id === "ed-cozy" ? "o-cozy" : "o-novel");
    if (out) out.textContent = e.target.value;
  }
  if (e.target.name === "name" && ui.draftError && e.target.value.trim()) {
    ui.draftError = null;
    e.target.removeAttribute("aria-invalid");
    document.getElementById("ed-err")?.remove();
  }
});

document.addEventListener("change", (e) => {
  const t = e.target;
  if (t.dataset && t.dataset.photo) {
    loadPhoto(t.files && t.files[0], t.dataset.photo);
    t.value = "";
    return;
  }
  const form = t.closest && t.closest('[data-form="trip"]');
  if (!form) return;
  readDraft(form);
  if (t.name === "art") {
    const pv = document.getElementById("ed-preview");
    if (pv) pv.innerHTML = poster(t.value, "ed");
  }
  if (t.name === "accent") {
    const sh = form.closest(".sheet");
    if (sh) sh.className = sh.className.replace(/\ba-\w+/, `a-${t.value}`);
  }
});

/* A soft light follows the finger or cursor across glass panels. */
if (!REDUCED) {
  document.addEventListener("pointermove", (e) => {
    const el = e.target.closest && e.target.closest(".glass, .trip, .choice, .stat, .next");
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${(((e.clientX - r.left) / r.width) * 100).toFixed(1)}%`);
    el.style.setProperty("--my", `${(((e.clientY - r.top) / r.height) * 100).toFixed(1)}%`);
  }, { passive: true });
}

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (ui.draft) {
      closeEditor();
    } else if (ui.confirmReset) {
      ui.confirmReset = false;
      render();
    } else if (ui.editing) {
      ui.editing = null;
      render();
    }
  }
  const tab = e.target.closest && e.target.closest('[role="tab"]');
  if (tab && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
    const i = TABS.findIndex((t) => t.id === ui.tab);
    const n = (i + (e.key === "ArrowRight" ? 1 : -1) + TABS.length) % TABS.length;
    go(TABS[n].id);
    setTimeout(() => document.getElementById(`tab-${TABS[n].id}`)?.focus(), 0);
  }
});

/* ------------------------------------------------------------------ */
/* Start                                                               */
/* ------------------------------------------------------------------ */

if (!readPlanFromLink()) {
  ui.tab = tabFromHash();
  if (!/^#\//.test(location.hash)) history.replaceState(null, "", `${location.pathname}${location.search}#/${ui.tab}`);
}
render();
if (document.fonts && document.fonts.ready) document.fonts.ready.then(placeGlow);
