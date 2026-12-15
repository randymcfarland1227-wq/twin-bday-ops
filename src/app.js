/**
 * Randy & Riley turn 26 — birthday planner.
 * Plain ES modules, no build step. Everything saves in this browser (localStorage),
 * and "Share this plan" packs the plan into a link so the other twin can open it.
 */

import { INITIAL_DATA } from "./data.js";
import { calculateScenarioBudget, getActiveOpsTasks, formatCurrency } from "./calculator.js";

const STORAGE_KEY = "twin-bday:v2";
const TWINS = ["Randy", "Riley"];
const BIRTHDAY = new Date(2026, 11, 27); // Dec 27, 2026 (local time)

/* ------------------------------------------------------------------ */
/* Static copy                                                         */
/* ------------------------------------------------------------------ */

const TRIP_LOOK = {
  "richmond-hilton": { short: "Richmond", theme: "dusk", art: "city" },
  "cville-hybrid": { short: "C'ville", theme: "forest", art: "cabin" },
  "raleigh-full-send": { short: "Raleigh", theme: "sunset", art: "sun" }
};

const CATEGORY = {
  travel: { icon: "🚗", label: "On the road", cls: "cat-travel" },
  novelty_you: { icon: "✨", label: "Randy's vibe", cls: "cat-randy" },
  sentimental_riley: { icon: "🔥", label: "Riley's vibe", cls: "cat-riley" },
  food_drink: { icon: "🥂", label: "Food & drinks", cls: "cat-food" }
};

const DAYS = [
  { key: "Dec 26", name: "Saturday, Dec 26", sub: "Get there & kick things off" },
  { key: "Dec 27 (BDAY)", name: "Sunday, Dec 27", sub: "The big day 🎂", bday: true },
  { key: "Dec 28", name: "Monday, Dec 28", sub: "Slow morning & head home" },
  { key: "Dec 29", name: "Tuesday, Dec 29", sub: "Bonus day", bonus: true }
];

const LODGING = [
  { id: "hilton_discount", icon: "🏨", title: "Hotel", body: "Every night at a Hilton. About 3 people to a room." },
  { id: "hybrid_split", icon: "🏨🏡", title: "Mix it up", body: "Half the nights at a Hilton, half in a cabin." },
  { id: "cabin_rental", icon: "🏡", title: "Cabin", body: "Everyone in one rented cabin the whole time." }
];

const CAT = [
  { id: "morgantown_sitter", icon: "🐱🏠", title: "Cat stays home", body: "A sitter in Morgantown, about $95. You two split it." },
  { id: "travels_to_bmore", icon: "🐱🚗", title: "Cat comes along", body: "No sitter, but the place has to allow pets." }
];

const TASK_REASON = {
  "cond-hilton": "Shows because you're staying at a Hilton",
  "cond-cat-sitter": "Shows because the cat is staying home",
  "cond-cat-travel": "Shows because the cat is coming along",
  "cond-morgantown-friends": "Shows because Morgantown friends are coming",
  "cond-cabin": "Shows because you're renting a cabin"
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

function mergeState(base, saved) {
  if (!saved || typeof saved !== "object") return base;
  const ids = INITIAL_DATA.scenarios.map((s) => s.id);
  const pickId = (v) => (ids.includes(v) ? v : null);
  const s = saved.settings || {};
  return {
    ...base,
    me: TWINS.includes(saved.me) ? saved.me : base.me,
    settings: {
      ...base.settings,
      ...s,
      nights: s.nights === 3 ? 3 : 2,
      guests: { ...base.settings.guests, ...(s.guests || {}) }
    },
    votes: {
      Randy: pickId(saved.votes?.Randy),
      Riley: pickId(saved.votes?.Riley)
    },
    locked: pickId(saved.locked),
    viewing: pickId(saved.viewing) || base.viewing,
    items: saved.items && typeof saved.items === "object" ? saved.items : {},
    done: saved.done && typeof saved.done === "object" ? saved.done : {},
    custom: Array.isArray(saved.custom)
      ? saved.custom.filter((t) => t && t.id && t.title).map((t) => ({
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
const ui = { editing: null };

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* storage can be off in private mode; the page still works */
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
/* Derived numbers                                                     */
/* ------------------------------------------------------------------ */

function constraints() {
  const s = state.settings;
  return {
    catMode: s.catMode,
    lodgingMode: s.lodgingMode,
    hiltonDiscountPercent: s.hiltonOn ? s.hiltonPct : 0,
    catSitterFlatCost: INITIAL_DATA.defaultConstraints.catSitterFlatCost,
    guestCounts: { twins: 2, ...s.guests },
    dates: { start: "2026-12-26", end: s.nights === 3 ? "2026-12-29" : "2026-12-28" }
  };
}

function scenarioWithEdits(sc) {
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
    const edited = scenarioWithEdits(sc);
    return { sc: edited, budget: calculateScenarioBudget(edited, c) };
  });
}

function badgesFor(list) {
  const best = (fn, dir = "min", tol = 0.5) => {
    const vals = list.map(fn);
    const target = dir === "min" ? Math.min(...vals) : Math.max(...vals);
    return list.filter((_, i) => Math.abs(vals[i] - target) < tol).map((x) => x.sc.id);
  };
  const cheapest = best((x) => x.budget.perOvernightFriendCost);
  const shortest = best((x) => x.sc.driveHoursFromBaltimore + x.sc.driveHoursFromMorgantown, "min", 0.01);
  const vibes = best((x) => x.sc.vibeScores.sentimental + x.sc.vibeScores.novelty, "max", 0.01);
  const newest = best((x) => x.sc.vibeScores.novelty, "max", 0.01);
  return (id) => [
    vibes.includes(id) && { icon: "💞", text: "Best for both of you" },
    shortest.includes(id) && { icon: "🚗", text: "Shortest drives" },
    cheapest.includes(id) && { icon: "💸", text: "Easiest on wallets" },
    newest.includes(id) && { icon: "🌃", text: "Most new-city energy" }
  ].filter(Boolean);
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

function hours(h) {
  const whole = Math.floor(h);
  const mins = Math.round((h - whole) * 60);
  if (!mins) return `${whole} hr`;
  return `${whole} hr ${mins} min`;
}

function plural(n, one, many = `${one}s`) {
  return `${n} ${n === 1 ? one : many}`;
}

function daysToGo() {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((BIRTHDAY - today) / 86400000);
}

function tripById(id) {
  return INITIAL_DATA.scenarios.find((s) => s.id === id);
}

function lodgingSentence(l, sc) {
  const parts = [];
  if (l.hiltonNights > 0) {
    parts.push(
      `${plural(l.hiltonNights, "night")} at a Hilton (${plural(l.hiltonRooms, "room")} at ${money(l.discountedHiltonRate)} a night)`
    );
  }
  if (l.cabinNights > 0) {
    parts.push(`${plural(l.cabinNights, "night")} in a cabin (${money(sc.baseLodgingPerNight.cabin)} a night for the whole place)`);
  }
  return parts.join(" + ");
}

/* ------------------------------------------------------------------ */
/* Art                                                                 */
/* ------------------------------------------------------------------ */

function tripArt(kind) {
  const city = `
    <g fill="currentColor" opacity=".9">
      <rect x="18" y="58" width="22" height="62"/><rect x="44" y="40" width="18" height="80"/>
      <rect x="66" y="66" width="26" height="54"/><rect x="96" y="30" width="16" height="90"/>
      <rect x="116" y="52" width="24" height="68"/><rect x="144" y="72" width="20" height="48"/>
      <rect x="168" y="46" width="18" height="74"/><rect x="190" y="62" width="30" height="58"/>
      <rect x="224" y="38" width="16" height="82"/><rect x="244" y="70" width="40" height="50"/>
    </g>
    <g fill="#fff6d8" opacity=".85">
      <rect x="49" y="50" width="4" height="5"/><rect x="49" y="64" width="4" height="5"/><rect x="101" y="42" width="4" height="5"/>
      <rect x="101" y="58" width="4" height="5"/><rect x="172" y="58" width="4" height="5"/><rect x="229" y="52" width="4" height="5"/>
      <rect x="122" y="62" width="4" height="5"/><rect x="72" y="76" width="4" height="5"/><rect x="229" y="70" width="4" height="5"/>
    </g>`;
  const pines = (x, s = 1) =>
    `<path d="M${x} ${120 - 70 * s} l${18 * s} ${30 * s} h-${8 * s} l${14 * s} ${22 * s} h-${9 * s} l${13 * s} ${18 * s} h-${56 * s} l${13 * s} -${18 * s} h-${9 * s} l${14 * s} -${22 * s} h-${8 * s}z" />`;
  const art = {
    city: `<circle cx="250" cy="28" r="12" fill="#fff6d8" opacity=".9"/>${city}`,
    cabin: `
      <path d="M0 120 L70 46 L120 92 L170 40 L250 110 L300 70 V120Z" fill="currentColor" opacity=".35"/>
      <g fill="currentColor">${pines(30)}${pines(78, 0.8)}${pines(240, 0.9)}${pines(282, 0.7)}</g>
      <g transform="translate(140 74)"><path d="M0 22 L28 0 L56 22 V46 H0Z" fill="currentColor"/><rect x="22" y="28" width="12" height="18" fill="#ffd27a"/><rect x="6" y="26" width="10" height="9" fill="#ffd27a"/><rect x="40" y="26" width="10" height="9" fill="#ffd27a"/></g>
      <g fill="#fff6d8"><circle cx="40" cy="20" r="1.6"/><circle cx="110" cy="14" r="1.2"/><circle cx="210" cy="22" r="1.6"/><circle cx="268" cy="12" r="1.2"/></g>`,
    sun: `
      <circle cx="150" cy="96" r="44" fill="#ffe08a" opacity=".85"/>
      <g fill="currentColor" opacity=".9">
        <rect x="10" y="70" width="26" height="50"/><rect x="40" y="52" width="20" height="68"/><rect x="64" y="80" width="30" height="40"/>
        <rect x="200" y="60" width="22" height="60"/><rect x="226" y="44" width="18" height="76"/><rect x="248" y="74" width="40" height="46"/>
        <rect x="100" y="94" width="100" height="26"/>
      </g>`
  };
  return `<svg viewBox="0 0 300 120" preserveAspectRatio="xMidYMax slice" class="trip-art" aria-hidden="true">${art[kind] || art.city}</svg>`;
}

function meter(score, cls) {
  let dots = "";
  for (let i = 1; i <= 10; i += 1) dots += `<i class="${i <= score ? "on" : ""}"></i>`;
  return `<span class="meter ${cls}" aria-hidden="true">${dots}</span>`;
}

/* ------------------------------------------------------------------ */
/* Sections                                                            */
/* ------------------------------------------------------------------ */

function renderHero(budgets) {
  const d = daysToGo();
  const count =
    d > 1 ? `<strong>${d}</strong> days to go` : d === 1 ? "<strong>Tomorrow!</strong>" : d === 0 ? "<strong>It's today!</strong> 🎉" : "Hope it was amazing 💛";
  const tasks = activeTasks();
  const doneN = tasks.filter((t) => t.done).length;
  const locked = state.locked ? tripById(state.locked) : null;
  const people = 2 + Object.values(state.settings.guests).reduce((a, b) => a + b, 0);

  document.getElementById("hero").innerHTML = `
    <p class="eyebrow">Sunday, December 27, 2026</p>
    <h1 class="hero-title">Randy <span class="amp">&amp;</span> Riley<br /><span class="turn">turn <em>26</em></span></h1>
    <p class="countdown">${count}</p>

    <div class="twins">
      <div class="twin twin-randy">
        <span class="twin-face" aria-hidden="true">🌃</span>
        <div><strong>Randy</strong><span>Baltimore · new city, big night out</span></div>
      </div>
      <div class="twin twin-riley">
        <span class="twin-face" aria-hidden="true">🏕️</span>
        <div><strong>Riley</strong><span>Morgantown · cozy cabin, mimosas &amp; manhunt</span></div>
      </div>
    </div>

    <div class="whoami" role="group" aria-label="Who's using this phone?">
      <span>Who's planning right now?</span>
      ${TWINS.map(
        (n) => `<button type="button" class="pill ${state.me === n ? "is-on" : ""}" data-action="me" data-who="${n}" aria-pressed="${state.me === n}">I'm ${n}</button>`
      ).join("")}
    </div>

    <ol class="progress" aria-label="Where the plan stands">
      <li class="${locked ? "is-done" : ""}">
        <a href="#trips"><span class="num">1</span><span><b>Trip</b>${locked ? esc(TRIP_LOOK[locked.id].short) + " ✓" : "Not picked yet"}</span></a>
      </li>
      <li class="is-done">
        <a href="#details"><span class="num">2</span><span><b>Crew</b>${people} people · ${state.settings.nights} nights</span></a>
      </li>
      <li class="${doneN === tasks.length && tasks.length ? "is-done" : ""}">
        <a href="#todos"><span class="num">3</span><span><b>To-dos</b>${doneN} of ${tasks.length} done</span></a>
      </li>
    </ol>
  `;
}

function renderTrips(budgets) {
  const badges = badgesFor(budgets);
  const { Randy, Riley } = state.votes;
  const match = Randy && Randy === Riley && !state.locked ? tripById(Randy) : null;
  const s = state.settings;
  const people = 2 + Object.values(s.guests).reduce((a, b) => a + b, 0);

  const intro = state.locked
    ? `<div class="banner banner-locked"><span>🎉</span><div><b>${esc(tripById(state.locked).name)} is locked in.</b> Scroll down for the weekend, the money and the to-dos.</div><button type="button" class="btn btn-ghost" data-action="unlock">Change our minds</button></div>`
    : match
      ? `<div class="banner banner-match"><span>💞</span><div><b>You both picked ${esc(match.name)}!</b> Ready to make it official?</div><button type="button" class="btn btn-primary" data-action="lock" data-id="${match.id}">Lock it in</button></div>`
      : `<p class="lede">Each of you taps the heart on your favorite. When you both pick the same one, you can lock it in.</p>`;

  const cards = budgets
    .map(({ sc, budget }) => {
      const look = TRIP_LOOK[sc.id];
      const isLocked = state.locked === sc.id;
      const dim = state.locked && !isLocked;
      return `
      <article class="trip trip-${look.theme} ${isLocked ? "is-locked" : ""} ${dim ? "is-dim" : ""}" aria-labelledby="t-${sc.id}">
        <div class="trip-top">
          ${tripArt(look.art)}
          <div class="stamp" aria-label="About ${money(budget.perOvernightFriendCost)} for each friend who stays over">
            <span>about</span><b>${money(budget.perOvernightFriendCost)}</b><span>per friend</span>
          </div>
          ${isLocked ? `<div class="ribbon">Locked in ✓</div>` : ""}
        </div>
        <div class="trip-body">
          <p class="trip-city">${esc(sc.city)}</p>
          <h3 id="t-${sc.id}" class="trip-name">${esc(sc.name)}</h3>
          <p class="trip-tag">${esc(sc.tagline)}</p>

          <ul class="badges">${badges(sc.id).map((b) => `<li><span aria-hidden="true">${b.icon}</span>${b.text}</li>`).join("")}</ul>

          <div class="drives">
            <div><span class="who randy">Randy drives</span><b>${hours(sc.driveHoursFromBaltimore)}</b></div>
            <div><span class="who riley">Riley drives</span><b>${hours(sc.driveHoursFromMorgantown)}</b></div>
          </div>

          <div class="vibes">
            <div class="vibe"><span>Riley's cozy meter</span>${meter(sc.vibeScores.sentimental, "riley")}<b>${sc.vibeScores.sentimental}/10</b></div>
            <div class="vibe"><span>Randy's new-city meter</span>${meter(sc.vibeScores.novelty, "randy")}<b>${sc.vibeScores.novelty}/10</b></div>
          </div>

          <details class="proscons">
            <summary>Why it's great &amp; what to watch for</summary>
            <ul class="pros">${sc.pros.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>
            <ul class="cons">${sc.cons.map((c) => `<li>${esc(c)}</li>`).join("")}</ul>
          </details>

          <div class="votes" role="group" aria-label="Votes for ${esc(sc.name)}">
            ${TWINS.map((n) => {
              const on = state.votes[n] === sc.id;
              return `<button type="button" class="vote vote-${n.toLowerCase()} ${on ? "is-on" : ""}" data-action="vote" data-who="${n}" data-id="${sc.id}" aria-pressed="${on}">
                <span aria-hidden="true">${on ? "♥" : "♡"}</span> ${on ? `${n}'s pick` : `${n} likes this`}
              </button>`;
            }).join("")}
          </div>

          <div class="trip-actions">
            <button type="button" class="btn btn-soft" data-action="view" data-id="${sc.id}">See the weekend →</button>
            ${!state.locked ? `<button type="button" class="btn btn-ghost" data-action="lock" data-id="${sc.id}">Lock in</button>` : ""}
          </div>
        </div>
      </article>`;
    })
    .join("");

  const rows = [
    { label: "Each friend staying over", fn: (x) => x.budget.perOvernightFriendCost, fmt: money, dir: "min" },
    { label: "Each of you two", fn: (x) => x.budget.perTwinCost, fmt: money, dir: "min" },
    { label: "Riley's drive", fn: (x) => x.sc.driveHoursFromMorgantown, fmt: hours, dir: "min" },
    { label: "Randy's drive", fn: (x) => x.sc.driveHoursFromBaltimore, fmt: hours, dir: "min" },
    { label: "Riley's cozy meter", fn: (x) => x.sc.vibeScores.sentimental, fmt: (v) => `${v}/10`, dir: "max" },
    { label: "Randy's new-city meter", fn: (x) => x.sc.vibeScores.novelty, fmt: (v) => `${v}/10`, dir: "max" }
  ];

  const table = `
    <div class="glance">
      <h3 class="h3">At a glance</h3>
      <p class="small">With ${people} people and ${s.nights} nights. Gold marks the best in each row.</p>
      <div class="glance-scroll">
        <table>
          <thead><tr><th scope="col"><span class="sr">Compare</span></th>${budgets
            .map(({ sc }) => `<th scope="col">${esc(TRIP_LOOK[sc.id].short)}${state.locked === sc.id ? " ✓" : ""}</th>`)
            .join("")}</tr></thead>
          <tbody>
            ${rows
              .map((r) => {
                const vals = budgets.map(r.fn);
                const target = r.dir === "min" ? Math.min(...vals) : Math.max(...vals);
                return `<tr><th scope="row">${r.label}</th>${vals
                  .map((v) => `<td class="${Math.abs(v - target) < 0.5 ? "best" : ""}">${r.fmt(v)}</td>`)
                  .join("")}</tr>`;
              })
              .join("")}
          </tbody>
        </table>
      </div>
    </div>`;

  document.getElementById("trips").innerHTML = `
    <div class="section-head">
      <span class="step">Step 1</span>
      <h2 id="trips-title">Pick the trip</h2>
    </div>
    ${intro}
    <div class="trip-row" id="trip-row">${cards}</div>
    <div class="swipe-hint" aria-hidden="true">Swipe to see all three →</div>
    ${table}
  `;
}

function optionCards(name, options, current) {
  return `<div class="options" role="radiogroup" aria-label="${esc(name)}">
    ${options
      .map(
        (o) => `<button type="button" role="radio" aria-checked="${o.id === current}" class="option ${o.id === current ? "is-on" : ""}" data-action="${name}" data-value="${o.id}">
          <span class="option-ico" aria-hidden="true">${o.icon}</span>
          <b>${o.title}</b><span>${o.body}</span>
        </button>`
      )
      .join("")}
  </div>`;
}

function stepper(key, label, help) {
  const v = state.settings.guests[key];
  return `<div class="stepper">
    <div class="stepper-text"><b>${label}</b><span>${help}</span></div>
    <div class="stepper-ctl">
      <button type="button" data-action="guest" data-key="${key}" data-delta="-1" aria-label="One fewer: ${label}" ${v <= 0 ? "disabled" : ""}>−</button>
      <output aria-live="polite">${v}</output>
      <button type="button" data-action="guest" data-key="${key}" data-delta="1" aria-label="One more: ${label}" ${v >= 20 ? "disabled" : ""}>+</button>
    </div>
  </div>`;
}

function renderDetails() {
  const s = state.settings;
  const g = s.guests;
  const overnight = 2 + g.baltimoreFriends + g.morgantownFriends;
  const all = overnight + g.localDestinationFriends;
  const hotelMatters = s.lodgingMode !== "cabin_rental";

  document.getElementById("details").innerHTML = `
    <div class="section-head">
      <span class="step">Step 2</span>
      <h2 id="details-title">Who's coming &amp; how</h2>
    </div>
    <p class="lede">Change anything here and every price on the page updates.</p>

    <div class="details-grid">
      <div class="panel">
        <h3 class="h3">How many nights?</h3>
        ${optionCards("nights", [
          { id: "2", icon: "🌙🌙", title: "2 nights", body: "Sat Dec 26 to Mon Dec 28" },
          { id: "3", icon: "🌙🌙🌙", title: "3 nights", body: "Adds a bonus day on Tue Dec 29" }
        ], String(s.nights))}
      </div>

      <div class="panel">
        <h3 class="h3">Who's coming?</h3>
        <div class="stepper fixed">
          <div class="stepper-text"><b>You two</b><span>Randy &amp; Riley, of course</span></div>
          <div class="stepper-ctl"><output>2</output></div>
        </div>
        ${stepper("baltimoreFriends", "Friends from Baltimore", "Ride down with Randy and stay over")}
        ${stepper("morgantownFriends", "Friends from Morgantown", "Ride with Riley and stay over")}
        ${stepper("localDestinationFriends", "Friends who live there", "Join the fun, sleep at their own place")}
        <p class="total-line">${all} people in all · <b>${overnight} sleeping over</b></p>
      </div>

      <div class="panel">
        <h3 class="h3">Where do we sleep?</h3>
        ${optionCards("lodging", LODGING, s.lodgingMode)}
        <div class="switch-row ${hotelMatters ? "" : "is-muted"}">
          <div>
            <b>Hilton Friends &amp; Family rate</b>
            <span>${hotelMatters ? "If the family discount comes through, hotel nights get cheaper." : "Only matters if some nights are at a hotel."}</span>
          </div>
          <button type="button" class="switch ${s.hiltonOn ? "is-on" : ""}" role="switch" aria-checked="${s.hiltonOn}" data-action="hilton" aria-label="Use the Hilton Friends and Family rate"><i></i></button>
        </div>
        ${s.hiltonOn ? `<div class="chips" role="group" aria-label="Discount size">${[25, 50]
          .map((p) => `<button type="button" class="pill ${s.hiltonPct === p ? "is-on" : ""}" data-action="pct" data-value="${p}" aria-pressed="${s.hiltonPct === p}">${p}% off</button>`)
          .join("")}</div>` : ""}
      </div>

      <div class="panel">
        <h3 class="h3">What about the cat?</h3>
        ${optionCards("cat", CAT, s.catMode)}
      </div>
    </div>
  `;
}

function tripTabs(label) {
  return `<div class="tabs" role="tablist" aria-label="${label}">
    ${INITIAL_DATA.scenarios
      .map((sc) => {
        const on = state.viewing === sc.id;
        return `<button type="button" role="tab" aria-selected="${on}" class="tab ${on ? "is-on" : ""}" data-action="view-tab" data-id="${sc.id}">
          ${esc(TRIP_LOOK[sc.id].short)}${state.locked === sc.id ? " ✓" : ""}
        </button>`;
      })
      .join("")}
  </div>`;
}

function renderWeekend(budgets) {
  const { sc, budget } = budgets.find((x) => x.sc.id === state.viewing) || budgets[0];
  const allPeople = budget.guests.allGuests;
  const threeNights = state.settings.nights === 3;

  const days = DAYS.map((day) => {
    const items = sc.timeline.filter((i) => i.day === day.key);
    if (!items.length) return "";
    if (day.bonus && !threeNights) {
      return `<div class="day day-bonus-off">
        <div class="day-head"><h3>${day.name}</h3><span>${day.sub}</span></div>
        <p class="bonus-note">Only if you stay a 3rd night: ${items.map((i) => esc(i.title)).join(", ")}.</p>
        <button type="button" class="btn btn-soft" data-action="nights" data-value="3">Add the 3rd night</button>
      </div>`;
    }
    const dayTotal = items.filter((i) => i.enabled).reduce((a, i) => a + i.estimatedTotalCost, 0);
    return `<div class="day ${day.bday ? "is-bday" : ""}">
      <div class="day-head"><h3>${day.name}</h3><span>${day.sub}</span><em>${money(dayTotal)}</em></div>
      <ol class="items">
        ${items
          .map((item) => {
            const cat = CATEGORY[item.category] || CATEGORY.food_drink;
            const twinsOnly = item.splitBy === "twins_only";
            const each = twinsOnly ? item.estimatedTotalCost / 2 : item.estimatedTotalCost / allPeople;
            const costText =
              item.estimatedTotalCost === 0
                ? "Free"
                : twinsOnly
                  ? `${money(item.estimatedTotalCost)} · you two split it`
                  : `${money(item.estimatedTotalCost)} for the group · about ${money(each)} each`;
            const editing = ui.editing === item.id;
            return `<li class="item ${cat.cls} ${item.enabled ? "" : "is-off"}">
              <span class="item-ico" aria-hidden="true">${cat.icon}</span>
              <div class="item-main">
                <span class="item-when">${esc(item.timeSlot)} · <span class="item-cat">${cat.label}</span></span>
                <b class="item-title">${esc(item.title)}</b>
                ${
                  editing
                    ? `<form class="cost-edit" data-form="cost" data-id="${item.id}">
                        <label>Total cost $<input type="number" inputmode="numeric" min="0" step="5" name="cost" value="${item.estimatedTotalCost}" aria-label="Total cost for ${esc(item.title)}" /></label>
                        <button type="submit" class="btn btn-primary btn-sm">Save</button>
                        <button type="button" class="btn btn-ghost btn-sm" data-action="cost-cancel">Cancel</button>
                      </form>`
                    : `<span class="item-cost">${costText} <button type="button" class="link" data-action="cost-edit" data-id="${item.id}" aria-label="Change the price of ${esc(item.title)}">change</button></span>`
                }
              </div>
              <button type="button" class="switch ${item.enabled ? "is-on" : ""}" role="switch" aria-checked="${item.enabled}" data-action="item-toggle" data-id="${item.id}" aria-label="Include ${esc(item.title)}"><i></i></button>
            </li>`;
          })
          .join("")}
      </ol>
    </div>`;
  }).join("");

  document.getElementById("weekend").innerHTML = `
    <div class="section-head">
      <span class="step">Step 3</span>
      <h2 id="weekend-title">The weekend, hour by hour</h2>
    </div>
    ${tripTabs("Which trip's weekend")}
    <div class="sleep">
      <span aria-hidden="true">🛏️</span>
      <div><b>Where you'd sleep:</b> ${lodgingSentence(budget.lodging, sc)}.</div>
    </div>
    <p class="small">Turn off anything you'd skip. Tap “change” when you get a real price. Prices are for everyone together.</p>
    <div class="days">${days}</div>
  `;
}

function inviteText(sc, budget) {
  const s = state.settings;
  const dates = s.nights === 3 ? "Sat Dec 26 to Tue Dec 29" : "Sat Dec 26 to Mon Dec 28";
  const highlights = sc.timeline
    .filter((i) => i.enabled && i.splitBy !== "twins_only" && (s.nights === 3 || i.day !== "Dec 29"))
    .slice(0, 4)
    .map((i) => `• ${i.title}`)
    .join("\n");
  const lead = state.locked === sc.id ? "We're doing" : "We're thinking about";
  return [
    `🎂 Randy & Riley turn 26 on Dec 27!`,
    ``,
    `${lead} ${sc.city} (${sc.name}), ${dates}.`,
    ``,
    highlights,
    ``,
    `Staying over with us? Plan on about ${money(budget.perOvernightFriendCost)} each for the room and the group stuff.`,
    budget.guests.localDestinationFriends > 0 ? `Live nearby and just joining for the fun? About ${money(budget.perLocalFriendCost)} each.` : null,
    ``,
    `Are you in? 🥂`
  ]
    .filter((l) => l !== null)
    .join("\n");
}

function renderMoney(budgets) {
  const { sc, budget } = budgets.find((x) => x.sc.id === state.viewing) || budgets[0];
  const l = budget.lodging;
  const g = budget.guests;
  const twinsItems = sc.timeline.filter(
    (i) => i.enabled && i.splitBy === "twins_only" && (state.settings.nights === 3 || i.day !== "Dec 29")
  );
  const twinsBits = [
    budget.catCost > 0 ? `cat sitter ${money(budget.catCost)}` : null,
    ...twinsItems.map((i) => `${i.title.toLowerCase()} ${money(i.estimatedTotalCost)}`)
  ].filter(Boolean);

  const total = budget.grandTotal || 1;
  const seg = (v) => `${Math.max(0, (v / total) * 100).toFixed(1)}%`;

  document.getElementById("money").innerHTML = `
    <div class="section-head">
      <span class="step">Step 4</span>
      <h2 id="money-title">What it costs each person</h2>
    </div>
    ${tripTabs("Which trip's costs")}

    <div class="tiles">
      <div class="tile tile-twin"><span>Each of you two</span><b>${money(budget.perTwinCost)}</b><small>Room, group stuff and your own extras</small></div>
      <div class="tile tile-friend"><span>Each friend staying over</span><b>${money(budget.perOvernightFriendCost)}</b><small>Their share of the room and group stuff</small></div>
      <div class="tile tile-local"><span>Each friend who lives there</span>${
        g.localDestinationFriends > 0
          ? `<b>${money(budget.perLocalFriendCost)}</b><small>Just the group stuff, no room</small>`
          : `<b>—</b><small>Nobody local added yet (step 2)</small>`
      }</div>
    </div>

    <div class="panel how">
      <h3 class="h3">How we got these numbers</h3>
      <div class="bar" aria-hidden="true">
        <i class="b-sleep" style="width:${seg(l.totalLodging)}"></i>
        <i class="b-fun" style="width:${seg(budget.sharedActivitiesTotal)}"></i>
        <i class="b-twins" style="width:${seg(budget.twinsOnlyTotal)}"></i>
      </div>
      <ul class="how-list">
        <li><span class="dot b-sleep"></span><div><b>Places to sleep: ${money(l.totalLodging)}</b><span>${lodgingSentence(l, sc)}. Split by the ${g.overnightGuests} people sleeping over, about ${money(l.perOvernightGuest)} each.</span></div></li>
        <li><span class="dot b-fun"></span><div><b>Group plans: ${money(budget.sharedActivitiesTotal)}</b><span>Food, drinks and outings. Split by all ${g.allGuests} people, about ${money(budget.sharedActivitiesTotal / g.allGuests)} each.</span></div></li>
        <li><span class="dot b-twins"></span><div><b>Just you two: ${money(budget.twinsOnlyTotal)}</b><span>${twinsBits.length ? esc(twinsBits.join(", ")) + "." : "Nothing extra right now."} Split between you, ${money(budget.twinsOnlyTotal / 2)} each.</span></div></li>
      </ul>
      <p class="total-line">Whole trip, everyone together: <b>${money(budget.grandTotal)}</b>${
        l.hiltonSavings > 0 ? ` · the family Hilton rate saves the group <b class="save">${money(l.hiltonSavings)}</b>` : ""
      }</p>
    </div>

    <div class="panel invite">
      <h3 class="h3">Invite text, ready to send</h3>
      <p class="small">Copy this into the group chat or Partiful. It updates with the numbers above.</p>
      <textarea readonly rows="11" aria-label="Invite text">${esc(inviteText(sc, budget))}</textarea>
      <button type="button" class="btn btn-primary" data-action="copy-invite">Copy invite text</button>
    </div>
  `;
}

function activeTasks() {
  return getActiveOpsTasks(INITIAL_DATA.opsTaskTemplates, constraints(), state.custom, state.done);
}

function renderTodos() {
  const tasks = activeTasks();
  const filter = state.todoFilter;
  const shown = (filter ? tasks.filter((t) => t.owner === filter || t.owner === "Both") : tasks)
    .slice()
    .sort((a, b) => Number(a.done) - Number(b.done));
  const doneN = tasks.filter((t) => t.done).length;
  const pct = tasks.length ? Math.round((doneN / tasks.length) * 100) : 0;
  const ownerCls = (o) => (o === "Randy" ? "randy" : o === "Riley" ? "riley" : "both");

  document.getElementById("todos").innerHTML = `
    <div class="section-head">
      <span class="step">Step 5</span>
      <h2 id="todos-title">To-do list</h2>
    </div>

    <div class="todo-top">
      <div class="ring" style="--p:${pct}" role="img" aria-label="${doneN} of ${tasks.length} done"><span>${doneN}<small>/${tasks.length}</small></span></div>
      <div>
        <p class="todo-status">${
          doneN === tasks.length && tasks.length ? "Everything's done. Time to celebrate! 🥳" : `${tasks.length - doneN} left to do`
        }</p>
        <div class="chips" role="group" aria-label="Whose to-dos">
          ${[null, "Randy", "Riley"]
            .map((f) => `<button type="button" class="pill ${filter === f ? "is-on" : ""}" data-action="filter" data-value="${f || ""}" aria-pressed="${filter === f}">${f ? `${f}'s` : "Everyone's"}</button>`)
            .join("")}
        </div>
      </div>
    </div>

    <ul class="todos">
      ${shown
        .map(
          (t) => `<li class="todo ${t.done ? "is-done" : ""}">
            <button type="button" class="check" role="checkbox" aria-checked="${t.done}" data-action="task" data-id="${esc(t.id)}">
              <span class="box" aria-hidden="true">${t.done ? "✓" : ""}</span>
              <span class="todo-text"><b>${esc(t.title)}</b>${TASK_REASON[t.id] ? `<small>${TASK_REASON[t.id]}</small>` : ""}</span>
            </button>
            <span class="owner ${ownerCls(t.owner)}">${t.owner === "Both" ? "Both of you" : esc(t.owner)}</span>
            ${t.isCustom ? `<button type="button" class="x" data-action="task-del" data-id="${esc(t.id)}" aria-label="Remove ${esc(t.title)}">×</button>` : ""}
          </li>`
        )
        .join("")}
    </ul>

    <form class="add-task" data-form="task">
      <label class="sr" for="new-task">New to-do</label>
      <input id="new-task" name="title" type="text" maxlength="140" placeholder="Add a to-do…" autocomplete="off" />
      <label class="sr" for="new-owner">Who does it</label>
      <select id="new-owner" name="owner">
        <option value="Both">Both</option>
        <option value="Randy" ${state.me === "Randy" ? "selected" : ""}>Randy</option>
        <option value="Riley" ${state.me === "Riley" ? "selected" : ""}>Riley</option>
      </select>
      <button type="submit" class="btn btn-primary">Add</button>
    </form>
  `;
}

function renderFooter() {
  document.getElementById("footer").innerHTML = `
    <div class="share-card">
      <h2>Send this plan to ${state.me === "Riley" ? "Randy" : state.me === "Randy" ? "Riley" : "your twin"}</h2>
      <p>Your hearts, settings and ticks are saved on this phone. Tap below to send a link with your latest plan, so you both see the same thing.</p>
      <button type="button" class="btn btn-primary btn-lg" data-action="share">Share this plan</button>
    </div>
    <p class="fine">Prices are estimates from the trip ideas. Tap “change” on any plan when you get a real quote.
      <button type="button" class="link" data-action="reset">Start over</button></p>
  `;
}

function render() {
  const row = document.getElementById("trip-row");
  const scrollLeft = row ? row.scrollLeft : 0;
  const budgets = allBudgets();
  renderHero(budgets);
  renderTrips(budgets);
  renderDetails();
  renderWeekend(budgets);
  renderMoney(budgets);
  renderTodos();
  renderFooter();
  const newRow = document.getElementById("trip-row");
  if (newRow) newRow.scrollLeft = scrollLeft;
}

/* ------------------------------------------------------------------ */
/* Feedback                                                            */
/* ------------------------------------------------------------------ */

let toastTimer;
function toast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("is-on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("is-on"), 3200);
}

function confetti() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const host = document.getElementById("confetti");
  const colors = ["#e8467c", "#2e6b50", "#f6c453", "#6a4cf0", "#f0a23b", "#ffffff"];
  const bits = [];
  for (let i = 0; i < 90; i += 1) {
    const b = document.createElement("i");
    b.style.left = `${Math.random() * 100}%`;
    b.style.background = colors[i % colors.length];
    b.style.animationDelay = `${Math.random() * 0.5}s`;
    b.style.animationDuration = `${2.2 + Math.random() * 1.6}s`;
    b.style.setProperty("--drift", `${(Math.random() - 0.5) * 220}px`);
    b.style.setProperty("--spin", `${Math.random() * 900}deg`);
    bits.push(b);
  }
  host.append(...bits);
  setTimeout(() => bits.forEach((b) => b.remove()), 4500);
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
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }
}

/* ------------------------------------------------------------------ */
/* Share link                                                          */
/* ------------------------------------------------------------------ */

function encodePlan() {
  const { me, todoFilter, ...plan } = state;
  const json = JSON.stringify(plan);
  const b64 = btoa(unescape(encodeURIComponent(json)));
  return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function decodePlan(str) {
  const b64 = str.replace(/-/g, "+").replace(/_/g, "/");
  return JSON.parse(decodeURIComponent(escape(atob(b64))));
}

function readPlanFromLink() {
  const m = location.hash.match(/^#plan=([A-Za-z0-9_-]+)$/);
  if (!m) return;
  try {
    const plan = decodePlan(m[1]);
    const keep = { me: state.me, todoFilter: state.todoFilter };
    state = { ...mergeState(defaultState(), plan), ...keep };
    save();
    setTimeout(() => toast("Loaded the latest plan from the link ✨"), 300);
  } catch {
    setTimeout(() => toast("That link didn't work. Showing the plan saved on this phone."), 300);
  }
  history.replaceState(null, "", location.pathname + location.search);
}

async function sharePlan() {
  const url = `${location.origin}${location.pathname}#plan=${encodePlan()}`;
  const text = "Here's our birthday plan 🎂";
  if (navigator.share) {
    try {
      await navigator.share({ title: "Randy & Riley turn 26", text, url });
      return;
    } catch (e) {
      if (e && e.name === "AbortError") return;
    }
  }
  const ok = await copyText(url);
  toast(ok ? "Link copied. Paste it in a text to your twin." : "Couldn't copy. Try again from your browser's share menu.");
}

/* ------------------------------------------------------------------ */
/* Events                                                              */
/* ------------------------------------------------------------------ */

function scrollToId(id) {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
}

function lockTrip(id) {
  set({ locked: id, viewing: id, done: { ...state.done, "task-1": true } });
  confetti();
  toast(`${tripById(id).name} is locked in! I ticked “lock destination” for you.`);
}

document.addEventListener("click", async (e) => {
  const btn = e.target.closest("[data-action]");
  if (!btn) return;
  const { action, id, who, value } = btn.dataset;

  switch (action) {
    case "me":
      set({ me: state.me === who ? null : who, todoFilter: state.me === who ? null : who });
      break;
    case "vote": {
      const already = state.votes[who] === id;
      const votes = { ...state.votes, [who]: already ? null : id };
      set({ votes });
      if (!already && votes.Randy && votes.Randy === votes.Riley && !state.locked) {
        confetti();
        toast("It's a match! 💞");
      }
      break;
    }
    case "lock":
      lockTrip(id);
      break;
    case "unlock":
      set({ locked: null });
      toast("Unlocked. Pick again whenever you're ready.");
      break;
    case "view":
      set({ viewing: id });
      scrollToId("weekend");
      break;
    case "view-tab":
      set({ viewing: id });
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
      setSettings({ hiltonPct: Number(value) });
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
      document.querySelector(`[data-form="cost"][data-id="${CSS.escape(id)}"] input`)?.focus();
      break;
    case "cost-cancel":
      ui.editing = null;
      render();
      break;
    case "copy-invite": {
      const ta = document.querySelector("#money textarea");
      const ok = await copyText(ta ? ta.value : "");
      toast(ok ? "Invite text copied 📋" : "Couldn't copy. Press and hold the text to copy it.");
      break;
    }
    case "filter":
      set({ todoFilter: value || null });
      break;
    case "task": {
      const nowDone = !activeTasks().find((t) => t.id === id)?.done;
      set({ done: { ...state.done, [id]: nowDone } });
      const tasks = activeTasks();
      if (nowDone && tasks.length && tasks.every((t) => t.done)) {
        confetti();
        toast("Every to-do is done. Happy birthday, you two! 🎂");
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
    case "reset":
      if (confirm("Start over? This clears hearts, settings, price changes and ticks on this phone.")) {
        state = defaultState();
        save();
        render();
        window.scrollTo({ top: 0, behavior: "smooth" });
        toast("Fresh start.");
      }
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
    toast("Price updated. Every total on the page changed too.");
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
  if (e.key === "Escape" && ui.editing) {
    ui.editing = null;
    render();
  }
});

/* Highlight the section in view in the nav */
function watchSections() {
  const links = [...document.querySelectorAll("[data-nav]")];
  const obs = new IntersectionObserver(
    (entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          links.forEach((a) => a.classList.toggle("is-on", a.dataset.nav === en.target.id));
        }
      });
    },
    { rootMargin: "-40% 0px -55% 0px" }
  );
  document.querySelectorAll("main .section").forEach((s) => obs.observe(s));
}

readPlanFromLink();
render();
watchSections();
