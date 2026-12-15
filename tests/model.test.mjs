import test from "node:test";
import assert from "node:assert/strict";
import { crewCounts, stayCost, costSheet, owedBy, buildTodos } from "../src/model.js";

const trip = {
  name: "Test City",
  baseLodgingPerNight: { hilton: 200, cabin: 450 },
  timeline: [
    { id: "a", day: "Dec 26", timeSlot: "Evening", title: "Dinner", estimatedTotalCost: 300, splitBy: "everyone" },
    { id: "b", day: "Dec 27 (BDAY)", timeSlot: "Morning", title: "Gas", estimatedTotalCost: 60, splitBy: "twins_only" },
    { id: "c", day: "Dec 29", timeSlot: "Morning", title: "Bonus brunch", estimatedTotalCost: 100, splitBy: "everyone" }
  ]
};
const people = [
  { id: "p1", name: "A", ride: "randy", status: "in" },
  { id: "p2", name: "B", ride: "riley", status: "maybe" },
  { id: "p3", name: "C", ride: "own", status: "in" },
  { id: "p4", name: "D", ride: "local", status: "in" },
  { id: "p5", name: "E", ride: "own", status: "out" }
];

test("crew counts the twins and leaves out people who can't make it", () => {
  const c = crewCounts(people);
  assert.equal(c.everyone, 6);
  assert.equal(c.staying, 5);
  assert.equal(c.friendsLocal, 1);
  assert.equal(c.maybe, 1);
});

test("Hilton rooms fit three people each and the deal halves the rate", () => {
  const h = stayCost(trip, "hilton", 2, 5, true);
  assert.equal(h.rooms, 2);
  assert.equal(h.rate, 100);
  assert.equal(h.total, 400);
  assert.equal(stayCost(trip, "cabin", 2, 5, true).total, 900);
});

test("the cost sheet itemizes everything and the pots add up", () => {
  const s = costSheet(trip, { people, nights: 2, stay: "hilton", hiltonDeal: false, cat: "sitter" });
  assert.deepEqual(s.lines.map((l) => l.key), ["stay", "a", "b", "cat"]);
  assert.equal(s.pots.stay, 800);
  assert.equal(s.pots.everyone, 300);
  assert.equal(s.pots.twins, 155);
  assert.equal(s.total, 1255);
  assert.equal(s.perStayingFriend, 160 + 50);
  assert.equal(owedBy(s, people[3]), 50);
  assert.equal(owedBy(s, people[4]), 0);
  const added = s.lines.reduce((a, l) => a + l.amount, 0);
  assert.equal(added, s.total);
});

test("a third night adds Tuesday's plans", () => {
  const s = costSheet(trip, { people, nights: 3, stay: "cabin" });
  assert.ok(s.lines.some((l) => l.key === "c"));
  assert.equal(s.pots.stay, 1350);
});

test("to-dos follow the decisions", () => {
  const base = { trip, locked: false, stay: "cabin", nights: 2, cat: "baltimore", people, decided: { stay: true } };
  const ids = buildTodos(base).map((t) => t.id);
  assert.ok(ids.includes("cond-cabin"));
  assert.ok(!ids.includes("cond-hilton"));
  assert.ok(ids.includes("cond-cat-travel"));
  const h = buildTodos({ ...base, stay: "hilton", cat: "sitter" }).map((t) => t.id);
  assert.ok(h.includes("cond-hilton") && h.includes("cond-cat-sitter") && !h.includes("cond-cabin"));
});
