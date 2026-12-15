import test from "node:test";
import assert from "node:assert/strict";

import { INITIAL_DATA } from "../src/data.js";
import {
  getNightCount,
  getGuestTotals,
  calculateLodging,
  getVisibleTimeline,
  calculateScenarioBudget,
  getActiveOpsTasks
} from "../src/calculator.js";

test("getNightCount computes 2 nights for Dec 26-28 and 3 nights for Dec 26-29", () => {
  assert.equal(getNightCount({ start: "2026-12-26", end: "2026-12-28" }), 2);
  assert.equal(getNightCount({ start: "2026-12-26", end: "2026-12-29" }), 3);
  assert.equal(getNightCount({ start: "2026-12-27", end: "2026-12-27" }), 1);
});

test("calculateLodging handles hilton_discount, cabin_rental, and hybrid_split with 50% Hilton savings", () => {
  const richmond = INITIAL_DATA.scenarios.find((s) => s.id === "richmond-hilton");
  const baseConstraints = structuredClone(INITIAL_DATA.defaultConstraints);
  // 7 overnight guests (2 twins + 2 bmore + 3 motown) => 3 Hilton rooms
  assert.equal(getGuestTotals(baseConstraints.guestCounts).overnightGuests, 7);

  // 1) hybrid_split (2 nights = 1 Hilton + 1 Cabin)
  const hybrid = calculateLodging(richmond, { ...baseConstraints, lodgingMode: "hybrid_split" });
  assert.equal(hybrid.hiltonRooms, 3);
  assert.equal(hybrid.hiltonNights, 1);
  assert.equal(hybrid.cabinNights, 1);
  // Hilton: 1 * 3 * 105 = 315; Cabin: 1 * 340 = 340 => 655
  assert.equal(hybrid.totalLodging, 655);
  assert.equal(hybrid.hiltonSavings, 315);

  // 2) hilton_discount (2 nights = 2 Hilton + 0 Cabin)
  const hiltonOnly = calculateLodging(richmond, { ...baseConstraints, lodgingMode: "hilton_discount" });
  assert.equal(hiltonOnly.hiltonNights, 2);
  assert.equal(hiltonOnly.cabinNights, 0);
  assert.equal(hiltonOnly.totalLodging, 630);
  assert.equal(hiltonOnly.hiltonSavings, 630);

  // 3) cabin_rental (3 nights = 0 Hilton + 3 Cabin)
  const cabinOnly = calculateLodging(richmond, {
    ...baseConstraints,
    lodgingMode: "cabin_rental",
    dates: { start: "2026-12-26", end: "2026-12-29" }
  });
  assert.equal(cabinOnly.nights, 3);
  assert.equal(cabinOnly.hiltonNights, 0);
  assert.equal(cabinOnly.cabinNights, 3);
  assert.equal(cabinOnly.totalLodging, 1020);
  assert.equal(cabinOnly.hiltonSavings, 0);
});

test("getVisibleTimeline hides Dec 29 Bonus Day on 2-night trip and includes it on 3-night trip", () => {
  const cville = INITIAL_DATA.scenarios.find((s) => s.id === "cville-hybrid");
  const twoNightItems = getVisibleTimeline(cville, INITIAL_DATA.defaultConstraints);
  assert.equal(twoNightItems.some((i) => i.day === "Dec 29"), false);
  assert.equal(twoNightItems.length, 6);

  const threeNightItems = getVisibleTimeline(cville, {
    ...INITIAL_DATA.defaultConstraints,
    dates: { start: "2026-12-26", end: "2026-12-29" }
  });
  assert.equal(threeNightItems.some((i) => i.day === "Dec 29"), true);
  assert.equal(threeNightItems.length, 7);
});

test("calculateScenarioBudget splits twins-only, overnight, and local friends accurately", () => {
  const richmond = INITIAL_DATA.scenarios.find((s) => s.id === "richmond-hilton");
  const budget = calculateScenarioBudget(richmond, INITIAL_DATA.defaultConstraints);
  // Lodging = 655 (7 overnight guests => 93.5714)
  // Cat sitter = 95, rva-1 = 65 => twinsOnlyTotal = 160 (80 per twin)
  // Shared items (rva-2: 240 + rva-3: 130 + rva-4: 0 + rva-5: 420 + rva-6: 75) = 865 (9 all guests => 96.1111)
  assert.equal(budget.twinsOnlyTotal, 160);
  assert.equal(budget.sharedActivitiesTotal, 865);
  assert.equal(budget.grandTotal, 655 + 160 + 865);
  assert.ok(Math.abs(budget.perLocalFriendCost - 865 / 9) < 0.001);
  assert.ok(Math.abs(budget.perOvernightFriendCost - (655 / 7 + 865 / 9)) < 0.001);
  assert.ok(Math.abs(budget.perTwinCost - (655 / 7 + 80 + 865 / 9)) < 0.001);
});

test("getActiveOpsTasks toggles all 5 conditional triggers dynamically", () => {
  const base = structuredClone(INITIAL_DATA.defaultConstraints);
  // Default: hybrid_split + morgantown_sitter + morgantownFriends(3)
  // Should trigger: cond-hilton, cond-cat-sitter, cond-morgantown-friends, cond-cabin (4 conditional + 5 core = 9)
  const defaultTasks = getActiveOpsTasks(INITIAL_DATA.opsTaskTemplates, base);
  const defaultIds = defaultTasks.map((t) => t.id);
  assert.ok(defaultIds.includes("cond-hilton"));
  assert.ok(defaultIds.includes("cond-cat-sitter"));
  assert.ok(!defaultIds.includes("cond-cat-travel"));
  assert.ok(defaultIds.includes("cond-morgantown-friends"));
  assert.ok(defaultIds.includes("cond-cabin"));
  assert.equal(defaultTasks.length, 9);

  // Switch to hilton_discount + travels_to_bmore + 0 morgantownFriends
  const switched = getActiveOpsTasks(INITIAL_DATA.opsTaskTemplates, {
    ...base,
    lodgingMode: "hilton_discount",
    catMode: "travels_to_bmore",
    guestCounts: { ...base.guestCounts, morgantownFriends: 0 }
  });
  const switchedIds = switched.map((t) => t.id);
  assert.ok(switchedIds.includes("cond-hilton"));
  assert.ok(!switchedIds.includes("cond-cat-sitter"));
  assert.ok(switchedIds.includes("cond-cat-travel"));
  assert.ok(!switchedIds.includes("cond-morgantown-friends"));
  assert.ok(!switchedIds.includes("cond-cabin"));
  assert.equal(switched.length, 7);
});
