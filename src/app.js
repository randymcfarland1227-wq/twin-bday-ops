/**
 * Randy & Riley — 26th birthday planner.
 * Plain ES modules, no build step. Five tabs (Trip, Crew, Weekend, Money, To-dos).
 * Everything saves in this browser (localStorage). "Share" packs the plan into a link
 * so the other twin opens the same plan.
 */

import { INITIAL_DATA } from "./data.js";
import { calculateScenarioBudget, getActiveOpsTasks, formatCurrency } from "./calculator.js";
import { icon, mark } from "./icons.js";
import { poster } from "./art.js";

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
  const ids = INITIAL_DATA.scenarios.map((s) => s.id);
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
    viewing: pickId(saved.viewing) || base.viewing,
    items: saved.items && typeof saved.items === "object" ? saved.items : {},
    done: saved.done && typeof saved.done === "object" ? saved.done : {},
    custom: Array.isArray(saved.custom)
      ? saved.custom
          .filter((t) => t && t.id && t.title)
          .map((t) => ({
            id: String(t.id),
            title: String(t.title).slice(0, 140),
            owner: ["Randy", "Riley", "Both"].includes(t.owner) ? t.owner : "Both"
          }))
      : [],
    todoFilter: [null, "Randy", "Riley"].includes(saved.todoFilter) ? saved.todoFilter : null
  };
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
const ui = { tab: "trip", enter: true, editing: null, open: new Set(), confirmReset: false };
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
  return INITIAL_DATA.scenarios.map((sc) => {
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

const trip = (id) => INITIAL_DATA.scenarios.find((s) => s.id === id);
const other = (who) => (who === "Randy" ? "Riley" : "Randy");

function avatar(who, cls = "") {
  return `<span class="ava ava-${who.toLowerCase()} ${cls}" aria-hidden="true">${icon(who === "Randy" ? "skyline" : "cabin")}</span>`;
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
    INITIAL_DATA.scenarios.map((sc) => ({
      value: sc.id,
      html: `${state.locked === sc.id ? icon("lock", "xs") : ""}${esc(TRIP_LOOK[sc.id].short)}`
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

  const invite = `
    <section class="invite card">
      <div class="invite-glow" aria-hidden="true"></div>
      <div class="invite-top">
        <p class="eyebrow">Sun · Dec 27 · 2026</p>
        <h1 class="invite-title"><span class="chrome">Randy &amp; Riley</span></h1>
        <p class="invite-sub">Twin birthday weekend. Pick a city, bring the crew.</p>
      </div>
      <div class="hosts">
        <div class="host host-randy">${avatar("Randy")}<span><b>Randy</b><small>Baltimore · new city, big night out</small></span></div>
        <div class="host host-riley">${avatar("Riley")}<span><b>Riley</b><small>Morgantown · cozy cabin, mimosas &amp; manhunt</small></span></div>
      </div>
      <div class="stat-row">
        <button type="button" class="stat ${lockedSc ? "is-done" : ""}" data-action="go" data-value="trip-pick">
          <small>Trip</small><b>${lockedSc ? esc(TRIP_LOOK[lockedSc.id].short) : "Not picked"}</b>
        </button>
        <button type="button" class="stat" data-action="go" data-value="crew">
          <small>Crew</small><b>${people} · ${s.nights} nights</b>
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
    </section>`;

  const pickLine = (who) => {
    const id = state.votes[who];
    return `<div class="pick pick-${who.toLowerCase()} ${id ? "has" : ""}">
      ${avatar(who, "sm")}
      <span class="pick-name">${who}</span>
      <span class="pick-val">${id ? `${icon("heart", "fill xs")}${esc(TRIP_LOOK[id].short)}` : "hasn't picked"}</span>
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
      const look = TRIP_LOOK[sc.id];
      const isLocked = state.locked === sc.id;
      const dim = state.locked && !isLocked;
      const b = badges(sc.id);
      return `
      <article class="trip a-${look.accent} ${isLocked ? "is-locked" : ""} ${dim ? "is-dim" : ""}" aria-labelledby="t-${sc.id}">
        <div class="trip-art">
          ${poster(look.art, sc.id)}
          <div class="price-tag" aria-label="About ${money(budget.perOvernightFriendCost)} for each friend who stays over">
            <b>${num(`card-${sc.id}`, budget.perOvernightFriendCost)}</b><small>per friend</small>
          </div>
          ${isLocked ? `<div class="stamp">${icon("lock", "xs")}Locked in</div>` : ""}
        </div>
        <div class="trip-body">
          <p class="eyebrow">${icon("pin", "xs")}${esc(sc.city)}</p>
          <h3 id="t-${sc.id}" class="trip-name">${esc(sc.name)}</h3>
          <p class="trip-tag">${esc(sc.tagline)}</p>
          ${b.length ? `<ul class="tags">${b.map((x) => `<li>${icon(x.icon, "xs")}${x.text}</li>`).join("")}</ul>` : ""}

          <div class="drives">
            <div class="drive d-randy"><small>Randy's drive</small><b>${hrs(sc.driveHoursFromBaltimore)}</b></div>
            <div class="drive d-riley"><small>Riley's drive</small><b>${hrs(sc.driveHoursFromMorgantown)}</b></div>
          </div>

          <div class="meters">
            ${meter("Riley's cozy", sc.vibeScores.sentimental, "riley")}
            ${meter("Randy's new-city", sc.vibeScores.novelty, "randy")}
          </div>

          ${details(
            `pc-${sc.id}`,
            "Why it's great, what to watch",
            `<ul class="pros">${sc.pros.map((p) => `<li>${icon("check", "xs")}${esc(p)}</li>`).join("")}</ul>
             <ul class="cons">${sc.cons.map((c) => `<li>${icon("watch", "xs")}${esc(c)}</li>`).join("")}</ul>`
          )}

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
    .join("");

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
        .map(({ sc }) => `<th scope="col">${esc(TRIP_LOOK[sc.id].short)}</th>`)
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
    <div class="section-title" id="trip-pick"><h2>Pick the trip</h2><span class="hint-swipe">Swipe for all three</span></div>
    ${status}
    <div class="trip-row" id="trip-row">${cards}</div>
    <div class="dots" id="trip-dots" aria-hidden="true">${budgets.map((_, i) => `<i class="${i === 0 ? "on" : ""}"></i>`).join("")}</div>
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
    return `<span class="choice-price">${money(b.perOvernightFriendCost)} per friend in ${esc(TRIP_LOOK[viewSc.id].short)}</span>`;
  };

  return `
    <header class="page-head">
      <p class="eyebrow">02 · Crew</p>
      <h1>Who's coming</h1>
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
      <p class="eyebrow">03 · Weekend</p>
      <h1>The weekend</h1>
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
      <p class="eyebrow">04 · Money</p>
      <h1>Who pays what</h1>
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

function viewTodos() {
  const tasks = activeTasks();
  const filter = state.todoFilter;
  const mine = filter ? tasks.filter((t) => t.owner === filter || t.owner === "Both") : tasks;
  const open = mine.filter((t) => !t.done);
  const done = mine.filter((t) => t.done);
  const doneAll = tasks.filter((t) => t.done).length;
  const ratio = tasks.length ? doneAll / tasks.length : 0;

  const row = (t) => `<li class="todo ${t.done ? "is-done" : ""}">
      <button type="button" class="check" role="checkbox" aria-checked="${t.done}" data-action="task" data-id="${esc(t.id)}">
        <span class="box" aria-hidden="true">${icon("check")}</span>
        <span class="todo-text"><b>${esc(t.title)}</b>${TASK_REASON[t.id] ? `<small>${TASK_REASON[t.id]}</small>` : ""}</span>
      </button>
      ${ownerChip(t.owner)}
      ${t.isCustom ? `<button type="button" class="icon-btn sm" data-action="task-del" data-id="${esc(t.id)}" aria-label="Remove ${esc(t.title)}">${icon("x")}</button>` : ""}
    </li>`;

  return `
    <header class="page-head">
      <p class="eyebrow">05 · To-dos</p>
      <h1>To-do list</h1>
      <p>${
        tasks.length && doneAll === tasks.length
          ? "Everything's handled. Enjoy the weekend."
          : `${tasks.length - doneAll} left before the weekend. This list changes with your choices on Crew.`
      }</p>
    </header>

    <section class="card pad progress-card">
      <div class="progress-top"><b>${num("done", doneAll, "n")} <span>of ${tasks.length} done</span></b></div>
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

    ${
      open.length
        ? `<ul class="todos">${open.map(row).join("")}</ul>`
        : `<div class="empty card-flat">${icon("check")}<span>Nothing open${filter ? ` for ${filter}` : ""}.</span></div>`
    }

    <form class="add card-flat" data-form="task">
      <label class="sr" for="new-task">New to-do</label>
      <input id="new-task" name="title" type="text" maxlength="140" placeholder="Add a to-do" autocomplete="off" />
      <label class="sr" for="new-owner">Who does it</label>
      <select id="new-owner" name="owner">
        <option value="Both">Both</option>
        <option value="Randy" ${state.me === "Randy" ? "selected" : ""}>Randy</option>
        <option value="Riley" ${state.me === "Riley" ? "selected" : ""}>Riley</option>
      </select>
      <button type="submit" class="btn btn-primary btn-sm" aria-label="Add to-do">${icon("plus", "xs")}Add</button>
    </form>

    ${done.length ? details("done-group", `Done <small>${done.length}</small>`, `<ul class="todos">${done.map(row).join("")}</ul>`, "fold-done") : ""}
  `;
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
  const { me, todoFilter, ...plan } = state;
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
    const keep = { me: state.me, todoFilter: state.todoFilter };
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
        toast(`It's a match on ${TRIP_LOOK[id].short}. Lock it in when you're ready.`, "heart");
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
      if (nowDone) toast(tasks.every((t) => t.done) ? "Every to-do is done. Happy birthday, you two." : "Done. It moved to the Done list.");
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
    set({ custom: [...state.custom, { id: `custom-${Date.now()}`, title, owner }] });
    document.getElementById("new-task")?.focus();
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (ui.confirmReset) {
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
