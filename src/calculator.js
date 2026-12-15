/**
 * Pure calculation engine for Twin Bday Ops: Dec 27.
 * All functions are side-effect free and safe for Node tests and browser ES modules.
 */

const CONDITIONAL_TAGS = {
  "cond-hilton": "Hilton",
  "cond-cat-sitter": "Cat",
  "cond-cat-travel": "Cat",
  "cond-morgantown-friends": "MoTown",
  "cond-cabin": "Cabin"
};

/**
 * Computes integer nights between dates.start and dates.end (clamped >= 1).
 * @param {{ start: string, end: string }} dates
 * @returns {number}
 */
export function getNightCount(dates) {
  if (!dates?.start || !dates?.end) return 2;
  const startMs = Date.parse(`${dates.start}T00:00:00Z`);
  const endMs = Date.parse(`${dates.end}T00:00:00Z`);
  if (Number.isNaN(startMs) || Number.isNaN(endMs)) return 2;
  const diffDays = Math.round((endMs - startMs) / 86400000);
  return Math.max(1, diffDays);
}

/**
 * Computes guest totals from guestCounts.
 * @param {{ twins: number, baltimoreFriends: number, morgantownFriends: number, localDestinationFriends: number }} guestCounts
 */
export function getGuestTotals(guestCounts) {
  const twins = Math.max(1, Number(guestCounts?.twins) || 0);
  const baltimoreFriends = Math.max(0, Number(guestCounts?.baltimoreFriends) || 0);
  const morgantownFriends = Math.max(0, Number(guestCounts?.morgantownFriends) || 0);
  const localDestinationFriends = Math.max(0, Number(guestCounts?.localDestinationFriends) || 0);
  const overnightGuests = twins + baltimoreFriends + morgantownFriends;
  const allGuests = overnightGuests + localDestinationFriends;

  return {
    twins,
    baltimoreFriends,
    morgantownFriends,
    localDestinationFriends,
    overnightGuests,
    allGuests
  };
}

/**
 * Calculates lodging breakdown, Hilton discount savings, and per-overnight-guest cost.
 */
export function calculateLodging(scenario, constraints) {
  const nights = getNightCount(constraints.dates);
  const { overnightGuests } = getGuestTotals(constraints.guestCounts);
  const hiltonRooms = Math.max(1, Math.ceil(overnightGuests / 3));
  const discountPct = Math.min(100, Math.max(0, Number(constraints.hiltonDiscountPercent) || 0));
  const baseHilton = Number(scenario.baseLodgingPerNight?.hilton) || 0;
  const cabinPerNightTotal = Number(scenario.baseLodgingPerNight?.cabin) || 0;

  const discountedHiltonRate = baseHilton * (1 - discountPct / 100);
  const hiltonPerNightTotal = discountedHiltonRate * hiltonRooms;

  let hiltonNights = 0;
  let cabinNights = 0;

  if (constraints.lodgingMode === "hilton_discount") {
    hiltonNights = nights;
  } else if (constraints.lodgingMode === "cabin_rental") {
    cabinNights = nights;
  } else {
    // hybrid_split: 2 nights -> 1 Hilton + 1 Cabin; 3 nights -> 1 Hilton + 2 Cabin; 1 night -> 1 Hilton
    hiltonNights = nights === 1 ? 1 : Math.floor(nights / 2);
    cabinNights = nights === 1 ? 0 : Math.ceil(nights / 2);
  }

  const totalLodging = hiltonNights * hiltonPerNightTotal + cabinNights * cabinPerNightTotal;
  const hiltonSavings = hiltonNights * hiltonRooms * (baseHilton - discountedHiltonRate);
  const perOvernightGuest = overnightGuests > 0 ? totalLodging / overnightGuests : 0;

  return {
    nights,
    hiltonRooms,
    hiltonNights,
    cabinNights,
    discountedHiltonRate,
    totalLodging,
    hiltonSavings,
    perOvernightGuest
  };
}

/**
 * Filters timeline items based on trip dates (hides Dec 29 Bonus Day on 2-night trips).
 */
export function getVisibleTimeline(scenario, constraints) {
  const timeline = Array.isArray(scenario?.timeline) ? scenario.timeline : [];
  const endDate = constraints?.dates?.end || "2026-12-28";
  const includeDec29 = endDate >= "2026-12-29";
  return timeline.filter((item) => includeDec29 || item.day !== "Dec 29");
}

/**
 * Calculates complete scenario budget, per-person splits, and vibe balance.
 */
export function calculateScenarioBudget(scenario, constraints) {
  const guests = getGuestTotals(constraints.guestCounts);
  const lodging = calculateLodging(scenario, constraints);
  const visibleTimeline = getVisibleTimeline(scenario, constraints);

  const catCost =
    constraints.catMode === "morgantown_sitter"
      ? Math.max(0, Number(constraints.catSitterFlatCost) || 0)
      : 0;

  let twinsTimelineCost = 0;
  let sharedActivitiesTotal = 0;
  let sentimentalCount = 0;
  let noveltyCount = 0;

  for (const item of visibleTimeline) {
    if (item.enabled === false) continue;
    const cost = Math.max(0, Number(item.estimatedTotalCost) || 0);
    if (item.splitBy === "twins_only") {
      twinsTimelineCost += cost;
    } else {
      sharedActivitiesTotal += cost;
    }

    if (item.category === "sentimental_riley") sentimentalCount += 1;
    if (item.category === "novelty_you") noveltyCount += 1;
  }

  const twinsOnlyTotal = catCost + twinsTimelineCost;
  const grandTotal = lodging.totalLodging + twinsOnlyTotal + sharedActivitiesTotal;

  const sharedPerGuest = guests.allGuests > 0 ? sharedActivitiesTotal / guests.allGuests : 0;
  const twinsOnlyPerTwin = twinsOnlyTotal / guests.twins;

  const perTwinCost = lodging.perOvernightGuest + twinsOnlyPerTwin + sharedPerGuest;
  const perOvernightFriendCost = lodging.perOvernightGuest + sharedPerGuest;
  const perLocalFriendCost = sharedPerGuest;

  const totalVibeItems = sentimentalCount + noveltyCount;
  const sentimentalPct = totalVibeItems > 0 ? Math.round((sentimentalCount / totalVibeItems) * 100) : 50;
  const noveltyPct = totalVibeItems > 0 ? 100 - sentimentalPct : 50;

  return {
    guests,
    lodging,
    catCost,
    twinsTimelineCost,
    twinsOnlyTotal,
    sharedActivitiesTotal,
    grandTotal,
    perTwinCost,
    perOvernightFriendCost,
    perLocalFriendCost,
    visibleCount: visibleTimeline.length,
    enabledCount: visibleTimeline.filter((item) => item.enabled !== false).length,
    vibeBalance: {
      sentimentalCount,
      noveltyCount,
      sentimentalPct,
      noveltyPct,
      scores: scenario.vibeScores || { sentimental: 5, novelty: 5 }
    }
  };
}

/**
 * Evaluates a conditional task trigger safely without eval().
 */
function matchesConditionalTrigger(taskId, constraints) {
  const { lodgingMode, catMode, guestCounts } = constraints;
  switch (taskId) {
    case "cond-hilton":
      return lodgingMode === "hilton_discount" || lodgingMode === "hybrid_split";
    case "cond-cat-sitter":
      return catMode === "morgantown_sitter";
    case "cond-cat-travel":
      return catMode === "travels_to_bmore";
    case "cond-morgantown-friends":
      return (Number(guestCounts?.morgantownFriends) || 0) > 0;
    case "cond-cabin":
      return lodgingMode === "cabin_rental" || lodgingMode === "hybrid_split";
    default:
      return false;
  }
}

/**
 * Builds the active ops checklist from core templates, matching conditional templates, and custom tasks.
 */
export function getActiveOpsTasks(opsTemplates, constraints, customTasks = [], taskDoneMap = {}) {
  const core = (opsTemplates?.core || []).map((task) => ({
    ...task,
    isConditional: false,
    isCustom: false,
    tag: null,
    done: taskDoneMap[task.id] !== undefined ? Boolean(taskDoneMap[task.id]) : Boolean(task.done)
  }));

  const conditional = (opsTemplates?.conditional || [])
    .filter((task) => matchesConditionalTrigger(task.id, constraints))
    .map((task) => ({
      ...task,
      isConditional: true,
      isCustom: false,
      tag: CONDITIONAL_TAGS[task.id] || "Auto",
      done: taskDoneMap[task.id] !== undefined ? Boolean(taskDoneMap[task.id]) : Boolean(task.done)
    }));

  const custom = (customTasks || []).map((task) => ({
    ...task,
    isConditional: false,
    isCustom: true,
    tag: "Custom",
    done: taskDoneMap[task.id] !== undefined ? Boolean(taskDoneMap[task.id]) : Boolean(task.done)
  }));

  return [...core, ...conditional, ...custom];
}

/**
 * Formats currency cleanly without unnecessary decimals.
 * @param {number} amount
 * @returns {string}
 */
export function formatCurrency(amount) {
  const rounded = Math.round(Number(amount) || 0);
  return `$${rounded.toLocaleString("en-US")}`;
}

/**
 * Generates a ready-to-paste pitch message for Riley or Partiful.
 */
export function buildPitchText(scenario, constraints, budget, activeTasks = []) {
  const { dates } = constraints;
  const { lodging, guests } = budget;
  const highlights = getVisibleTimeline(scenario, constraints)
    .filter((item) => item.enabled !== false)
    .slice(0, 4)
    .map((item) => `• ${item.day}: ${item.title}`)
    .join("\n");

  const lodgingLine = [
    lodging.hiltonNights > 0 ? `${lodging.hiltonNights}n Hilton (${lodging.hiltonRooms} rm)` : null,
    lodging.cabinNights > 0 ? `${lodging.cabinNights}n Cabin` : null
  ]
    .filter(Boolean)
    .join(" + ");

  const savingsLine =
    lodging.hiltonSavings > 0
      ? `\nHilton F&F Savings: ${formatCurrency(lodging.hiltonSavings)} saved`
      : "";

  const openOpsCount = activeTasks.filter((t) => !t.done).length;

  return [
    `Twin 26th Bday Idea: ${scenario.name} (${scenario.city})`,
    `Dates: ${dates.start} to ${dates.end} (${lodging.nights} nights)`,
    `Drive: ${scenario.driveHoursFromBaltimore}h from Baltimore · ${scenario.driveHoursFromMorgantown}h from Morgantown`,
    `Lodging: ${lodgingLine}${savingsLine}`,
    `Headcount: ${guests.allGuests} total (${guests.overnightGuests} overnight, ${guests.localDestinationFriends} local)`,
    `Est. Split: ${formatCurrency(budget.perOvernightFriendCost)}/overnight friend · ${formatCurrency(budget.perTwinCost)}/twin · ${formatCurrency(budget.perLocalFriendCost)}/local`,
    ``,
    `Highlights:`,
    highlights,
    ``,
    `Open Ops Tasks: ${openOpsCount} left`
  ].join("\n");
}
