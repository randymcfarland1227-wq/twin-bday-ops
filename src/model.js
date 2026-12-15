/**
 * Plain planning math for the birthday site: who's coming, what it costs, what's left to do.
 * No DOM here, so it can be tested with `node --test`.
 */

export const DAY_KEYS = ["Dec 26", "Dec 27 (BDAY)", "Dec 28", "Dec 29"];
export const DAYS = [
  { key: "Dec 26", dow: "Sat", num: 26, label: "Sat, Dec 26", sub: "Get there and kick it off" },
  { key: "Dec 27 (BDAY)", dow: "Sun", num: 27, label: "Sun, Dec 27", sub: "The birthday", bday: true },
  { key: "Dec 28", dow: "Mon", num: 28, label: "Mon, Dec 28", sub: "Slow morning, head home" },
  { key: "Dec 29", dow: "Tue", num: 29, label: "Tue, Dec 29", sub: "Bonus day" }
];
export const SLOTS = ["Morning", "Afternoon", "Evening", "Late Night"];

export const STAYS = {
  hilton: { id: "hilton", label: "Hilton", long: "Hilton hotel", note: "About 3 people to a room" },
  cabin: { id: "cabin", label: "Cabin", long: "Rented cabin", note: "One place for everyone" }
};
export const PEOPLE_PER_ROOM = 3;
export const HILTON_DEAL_PCT = 50;
export const CAT_SITTER_COST = 95;

export const CATS = [
  { id: "sitter", label: "Sitter", long: "A sitter in Morgantown", cost: CAT_SITTER_COST },
  { id: "baltimore", label: "To Baltimore", long: "The cat stays in Baltimore", cost: 0 },
  { id: "tbd", label: "Not sure", long: "Not decided yet", cost: 0 }
];

export const RIDES = [
  { id: "randy", label: "Randy's car", short: "With Randy", sub: "Leaves from Baltimore" },
  { id: "riley", label: "Riley's car", short: "With Riley", sub: "Leaves from Morgantown" },
  { id: "own", label: "Getting there on their own", short: "On their own", sub: "Their own car, train or flight" },
  { id: "local", label: "Lives nearby", short: "Lives nearby", sub: "Joins the plans, sleeps at home" }
];

export const STATUS = [
  { id: "in", label: "Going" },
  { id: "maybe", label: "Maybe" },
  { id: "out", label: "Can't make it" }
];

const round2 = (n) => Math.round(n * 100) / 100;
const pos = (n) => Math.max(0, Number(n) || 0);

/** Days the weekend covers: 2 nights runs Sat to Mon, 3 nights adds Tuesday. */
export function tripDays(nights) {
  return DAYS.slice(0, nights === 3 ? 4 : 3);
}

/** Every plan on the visible days, with the user's on/off switches and price edits applied. */
export function plansFor(trip, nights, items = {}) {
  const keys = new Set(tripDays(nights).map((d) => d.key));
  return (trip.timeline || [])
    .filter((it) => keys.has(it.day))
    .map((it) => {
      const o = items[it.id] || {};
      return {
        ...it,
        on: !o.off,
        cost: Number.isFinite(o.cost) ? pos(o.cost) : pos(it.estimatedTotalCost)
      };
    })
    .sort((a, b) => DAY_KEYS.indexOf(a.day) - DAY_KEYS.indexOf(b.day) || SLOTS.indexOf(a.timeSlot) - SLOTS.indexOf(b.timeSlot));
}

/** Headcount. The twins always count: both go, both stay over. Maybes count until they say no. */
export function crewCounts(people = []) {
  const coming = people.filter((p) => p.status !== "out");
  const friendsStaying = coming.filter((p) => p.ride !== "local" && p.stays !== false);
  const friendsLocal = coming.filter((p) => !friendsStaying.includes(p));
  const byRide = Object.fromEntries(RIDES.map((r) => [r.id, coming.filter((p) => p.ride === r.id).length]));
  return {
    everyone: coming.length + 2,
    staying: friendsStaying.length + 2,
    friends: coming.length,
    friendsStaying: friendsStaying.length,
    friendsLocal: friendsLocal.length,
    going: people.filter((p) => p.status === "in").length,
    maybe: people.filter((p) => p.status === "maybe").length,
    out: people.filter((p) => p.status === "out").length,
    byRide
  };
}

/** What the place to sleep costs, for one stay type. */
export function stayCost(trip, stay, nights, staying, hiltonDeal) {
  const rates = trip.baseLodgingPerNight || {};
  if (stay === "cabin") {
    const rate = pos(rates.cabin);
    return { stay, nights, rate, rooms: 1, total: round2(rate * nights), saved: 0 };
  }
  const base = pos(rates.hilton);
  const rate = hiltonDeal ? base * (1 - HILTON_DEAL_PCT / 100) : base;
  const rooms = Math.max(1, Math.ceil(staying / PEOPLE_PER_ROOM));
  return {
    stay: "hilton",
    nights,
    base,
    rate: round2(rate),
    rooms,
    total: round2(rate * rooms * nights),
    saved: round2((base - rate) * rooms * nights)
  };
}

/**
 * The itemized bill. Three pots:
 *  - stay: split by everyone sleeping over (twins included)
 *  - everyone: plans the whole crew shares, split by everyone coming
 *  - twins: things only you two pay for (gas, the cat sitter, gifts)
 */
export function costSheet(trip, opts) {
  const { people = [], nights = 2, stay = "hilton", hiltonDeal = true, cat = "tbd", items = {} } = opts || {};
  const counts = crewCounts(people);
  const lodging = stayCost(trip, stay, nights, counts.staying, hiltonDeal);
  const plans = plansFor(trip, nights, items);
  const lines = [];

  lines.push({
    key: "stay",
    pot: "stay",
    title: stay === "cabin" ? "Cabin" : "Hilton rooms",
    detail:
      stay === "cabin"
        ? `${money(lodging.rate)} a night × ${nights} nights`
        : `${lodging.rooms} ${lodging.rooms === 1 ? "room" : "rooms"} × ${money(lodging.rate)} × ${nights} nights${hiltonDeal ? ` (${HILTON_DEAL_PCT}% off)` : ""}`,
    amount: lodging.total
  });

  for (const p of plans) {
    if (!p.on) continue;
    const day = DAYS.find((d) => d.key === p.day);
    lines.push({
      key: p.id,
      pot: p.splitBy === "twins_only" ? "twins" : "everyone",
      title: p.title,
      detail: `${day ? day.label : p.day} · ${p.timeSlot}`,
      category: p.category,
      amount: round2(p.cost)
    });
  }

  if (cat === "sitter") {
    lines.push({ key: "cat", pot: "twins", title: "Cat sitter in Morgantown", detail: "Dec 25 to 29, flat rate", amount: CAT_SITTER_COST });
  }

  const sum = (pot) => round2(lines.filter((l) => l.pot === pot).reduce((a, l) => a + l.amount, 0));
  const pots = { stay: sum("stay"), everyone: sum("everyone"), twins: sum("twins") };
  const share = {
    stay: counts.staying ? pots.stay / counts.staying : 0,
    everyone: counts.everyone ? pots.everyone / counts.everyone : 0,
    twins: pots.twins / 2
  };
  for (const l of lines) {
    const n = l.pot === "stay" ? counts.staying : l.pot === "everyone" ? counts.everyone : 2;
    l.splitCount = n;
    l.each = n ? round2(l.amount / n) : 0;
  }

  return {
    counts,
    lodging,
    lines,
    pots,
    share: { stay: round2(share.stay), everyone: round2(share.everyone), twins: round2(share.twins) },
    total: round2(pots.stay + pots.everyone + pots.twins),
    perTwin: round2(share.stay + share.everyone + share.twins),
    perStayingFriend: round2(share.stay + share.everyone),
    perLocalFriend: round2(share.everyone)
  };
}

/** What one person owes, from the sheet. */
export function owedBy(sheet, person) {
  if (person === "twin") return sheet.perTwin;
  if (!person || person.status === "out") return 0;
  return person.ride === "local" || person.stays === false ? sheet.perLocalFriend : sheet.perStayingFriend;
}

export function money(n, cents = false) {
  const v = Number(n) || 0;
  const whole = Math.abs(v - Math.round(v)) < 0.005;
  return v.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: cents && !whole ? 2 : 0,
    maximumFractionDigits: cents && !whole ? 2 : 0
  });
}

/* ------------------------------------------------------------------ */
/* To-dos                                                              */
/* ------------------------------------------------------------------ */

export const STAGES = [
  { id: "pick", title: "Decide", date: "2026-12-16", label: "By Wed, Dec 16" },
  { id: "invite", title: "Invite", date: "2026-12-18", label: "By Fri, Dec 18" },
  { id: "book", title: "Book", date: "2026-12-20", label: "By Sun, Dec 20" },
  { id: "roll", title: "Roll out", date: "2026-12-24", label: "By Thu, Dec 24" }
];

/**
 * The checklist, built from the decisions. Each item: id, stage, title, hint, owner, auto (ticks itself), go (tab).
 * Ids reuse the old task ids where the job is the same, so old ticks carry over.
 */
export function buildTodos(ctx) {
  const { trip, locked, stay, nights, cat, people = [], sheet, decided = {} } = ctx;
  const counts = crewCounts(people);
  const unnamed = people.filter((p) => !String(p.name || "").trim()).length;
  const out = [];
  const add = (t) => out.push(t);
  const name = trip ? trip.name : "the trip";

  add({ id: "task-1", stage: "pick", owner: "Both", title: "Lock in the trip", hint: locked ? `${name} is locked` : "Both heart one, then tap Lock in", auto: true, done: !!locked, go: "trip" });
  add({ id: "pick-stay", stage: "pick", owner: "Both", title: "Choose Hilton or cabin", hint: decided.stay ? `Going with the ${STAYS[stay].label.toLowerCase()}` : "Set it under Decisions above", auto: true, done: !!decided.stay });
  add({ id: "pick-cat", stage: "pick", owner: "Riley", title: "Sort out the cat", hint: cat === "tbd" ? "Sitter in Morgantown or stay in Baltimore" : CATS.find((c) => c.id === cat).long, auto: true, done: cat !== "tbd" });
  if (stay === "hilton") {
    add({ id: "cond-hilton", stage: "pick", owner: "Randy", title: "Check the Hilton Friends & Family rate", hint: "Text about dates Dec 26 to " + (nights === 3 ? "29" : "28") });
  }

  add({ id: "task-3", stage: "invite", owner: "Randy", title: "Send the invite with the cost", hint: sheet ? `About ${money(sheet.perStayingFriend)} each for friends staying over` : "Share the plan link", go: "money" });
  if (unnamed) add({ id: "crew-names", stage: "invite", owner: "Both", title: "Fill in who's coming", hint: `${unnamed} ${unnamed === 1 ? "spot needs" : "spots need"} a name`, auto: true, done: false, go: "crew" });
  add({ id: "crew-rsvp", stage: "invite", owner: "Both", title: "Get a yes or no from everyone", hint: counts.maybe ? `${counts.maybe} still maybe` : "Everyone has answered", auto: true, done: counts.maybe === 0 && people.length > 0, go: "crew" });
  if (counts.byRide.riley) add({ id: "cond-morgantown-friends", stage: "invite", owner: "Riley", title: "Plan the ride from Morgantown", hint: `${counts.byRide.riley} riding with Riley` });
  if (counts.byRide.randy) add({ id: "ride-randy", stage: "invite", owner: "Randy", title: "Plan the ride from Baltimore", hint: `${counts.byRide.randy} riding with Randy` });

  if (stay === "cabin") {
    add({ id: "cond-cabin", stage: "book", owner: "Both", title: "Collect deposits for the cabin", hint: sheet ? `${money(sheet.share.stay)} each from ${counts.staying} people` : "Before you book" });
    add({ id: "task-2", stage: "book", owner: "Both", title: "Book the cabin", hint: `${nights} nights, check the cancel window` });
  } else {
    const rooms = sheet ? sheet.lodging.rooms : 1;
    add({ id: "task-2", stage: "book", owner: "Both", title: `Book ${rooms} Hilton ${rooms === 1 ? "room" : "rooms"}`, hint: `${nights} nights, check the cancel window` });
  }
  add({ id: "task-4", stage: "book", owner: "Randy", title: "Reserve the birthday dinner", hint: "Sunday, Dec 27" });
  if (cat === "sitter") add({ id: "cond-cat-sitter", stage: "book", owner: "Riley", title: "Book the cat sitter", hint: `Dec 25 to 29, about ${money(CAT_SITTER_COST)}` });
  if (cat === "baltimore") add({ id: "cond-cat-travel", stage: "book", owner: "Riley", title: "Get the cat to Baltimore", hint: "Pack food, litter and the carrier" });

  add({ id: "task-5", stage: "roll", owner: "Both", title: "Set leave times for each car", hint: "Saturday, Dec 26, after Christmas" });
  add({ id: "send-owed", stage: "roll", owner: "Randy", title: "Send everyone what they owe", hint: "The Money tab lists each person", go: "money" });
  return out;
}
