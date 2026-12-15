/**
 * Reactive localStorage-backed state store for Twin Bday Ops: Dec 27.
 */

import { INITIAL_DATA } from "./data.js";

const STORAGE_KEY = "twin-bday-ops:v1";

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function buildDefaultState() {
  const scenarios = clone(INITIAL_DATA.scenarios).map((scenario) => ({
    ...scenario,
    timeline: scenario.timeline.map((item) => ({ ...item, enabled: true }))
  }));

  return {
    activeScenarioId: scenarios[0].id,
    constraints: clone(INITIAL_DATA.defaultConstraints),
    scenarios,
    taskDone: {},
    customTasks: [],
    ownerFilter: "All",
    notes: {}
  };
}

function loadState() {
  try {
    if (typeof localStorage === "undefined") return buildDefaultState();
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return buildDefaultState();
    const parsed = JSON.parse(raw);
    const base = buildDefaultState();
    return {
      ...base,
      ...parsed,
      constraints: {
        ...base.constraints,
        ...(parsed.constraints || {}),
        guestCounts: {
          ...base.constraints.guestCounts,
          ...(parsed.constraints?.guestCounts || {})
        },
        dates: {
          ...base.constraints.dates,
          ...(parsed.constraints?.dates || {})
        }
      },
      scenarios: Array.isArray(parsed.scenarios) && parsed.scenarios.length > 0 ? parsed.scenarios : base.scenarios,
      taskDone: parsed.taskDone && typeof parsed.taskDone === "object" ? parsed.taskDone : {},
      customTasks: Array.isArray(parsed.customTasks) ? parsed.customTasks : [],
      notes: parsed.notes && typeof parsed.notes === "object" ? parsed.notes : {}
    };
  } catch {
    return buildDefaultState();
  }
}

export function createStore() {
  let state = loadState();
  const listeners = new Set();

  function persist() {
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      }
    } catch {
      // Ignore quota / privacy mode storage errors
    }
  }

  function notify() {
    persist();
    for (const fn of listeners) fn(state);
  }

  function updateScenario(scenarioId, updater) {
    state = {
      ...state,
      scenarios: state.scenarios.map((sc) => (sc.id === scenarioId ? updater(sc) : sc))
    };
    notify();
  }

  return {
    getState: () => state,
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    selectScenario(id) {
      if (!state.scenarios.some((s) => s.id === id)) return;
      state = { ...state, activeScenarioId: id };
      notify();
    },
    updateConstraints(patch) {
      state = {
        ...state,
        constraints: { ...state.constraints, ...patch }
      };
      notify();
    },
    updateGuestCount(key, value) {
      const min = key === "twins" ? 1 : 0;
      const clamped = Math.max(min, Math.min(20, Math.round(Number(value) || 0)));
      state = {
        ...state,
        constraints: {
          ...state.constraints,
          guestCounts: {
            ...state.constraints.guestCounts,
            [key]: clamped
          }
        }
      };
      notify();
    },
    toggleTimelineItem(scenarioId, itemId) {
      updateScenario(scenarioId, (sc) => ({
        ...sc,
        timeline: sc.timeline.map((item) =>
          item.id === itemId ? { ...item, enabled: item.enabled === false } : item
        )
      }));
    },
    updateTimelineCost(scenarioId, itemId, cost) {
      const safeCost = Math.max(0, Math.round(Number(cost) || 0));
      updateScenario(scenarioId, (sc) => ({
        ...sc,
        timeline: sc.timeline.map((item) =>
          item.id === itemId ? { ...item, estimatedTotalCost: safeCost } : item
        )
      }));
    },
    addTimelineItem(scenarioId, item) {
      const id = `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      updateScenario(scenarioId, (sc) => ({
        ...sc,
        timeline: [
          ...sc.timeline,
          {
            id,
            day: item.day || "Dec 27 (BDAY)",
            timeSlot: item.timeSlot || "Afternoon",
            title: String(item.title || "").trim(),
            category: item.category || "novelty_you",
            estimatedTotalCost: Math.max(0, Math.round(Number(item.estimatedTotalCost) || 0)),
            splitBy: item.splitBy === "twins_only" ? "twins_only" : "all_guests",
            enabled: true
          }
        ]
      }));
    },
    deleteTimelineItem(scenarioId, itemId) {
      updateScenario(scenarioId, (sc) => ({
        ...sc,
        timeline: sc.timeline.filter((item) => item.id !== itemId)
      }));
    },
    reorderTimelineItem(scenarioId, draggedId, targetId) {
      if (!draggedId || !targetId || draggedId === targetId) return;
      updateScenario(scenarioId, (sc) => {
        const list = [...sc.timeline];
        const fromIndex = list.findIndex((i) => i.id === draggedId);
        const toIndex = list.findIndex((i) => i.id === targetId);
        if (fromIndex === -1 || toIndex === -1) return sc;
        const [moved] = list.splice(fromIndex, 1);
        // Align dragged item's day to target's day when dropped across day groups
        moved.day = list[Math.min(toIndex, list.length - 1)]?.day || moved.day;
        list.splice(toIndex, 0, moved);
        return { ...sc, timeline: list };
      });
    },
    addCustomScenario({
      name,
      city,
      tagline,
      driveHoursFromBaltimore,
      driveHoursFromMorgantown,
      hiltonRate,
      cabinRate,
      sentimental,
      novelty
    }) {
      const id = `custom-${Date.now()}`;
      const newScenario = {
        id,
        name: String(name || "New Idea").trim(),
        city: String(city || "TBD").trim(),
        tagline: String(tagline || "Custom twin birthday scenario").trim(),
        driveHoursFromBaltimore: Math.max(0, Number(driveHoursFromBaltimore) || 2),
        driveHoursFromMorgantown: Math.max(0, Number(driveHoursFromMorgantown) || 3),
        vibeScores: {
          sentimental: Math.min(10, Math.max(1, Number(sentimental) || 7)),
          novelty: Math.min(10, Math.max(1, Number(novelty) || 8))
        },
        baseLodgingPerNight: {
          hilton: Math.max(0, Number(hiltonRate) || 190),
          cabin: Math.max(0, Number(cabinRate) || 350)
        },
        pros: ["Custom scenario tailored in ideation session"],
        cons: ["Check travel & lodging availability early"],
        timeline: [
          {
            id: `${id}-1`,
            day: "Dec 26",
            timeSlot: "Afternoon",
            title: "Arrival + Check-in & Stock Up",
            category: "travel",
            estimatedTotalCost: 80,
            splitBy: "twins_only",
            enabled: true
          },
          {
            id: `${id}-2`,
            day: "Dec 27 (BDAY)",
            timeSlot: "Morning",
            title: "Birthday Mimosa Morning & Twin Toasts",
            category: "sentimental_riley",
            estimatedTotalCost: 95,
            splitBy: "all_guests",
            enabled: true
          },
          {
            id: `${id}-3`,
            day: "Dec 27 (BDAY)",
            timeSlot: "Evening",
            title: "26th Birthday Dinner & Night Out",
            category: "novelty_you",
            estimatedTotalCost: 360,
            splitBy: "all_guests",
            enabled: true
          },
          {
            id: `${id}-4`,
            day: "Dec 28",
            timeSlot: "Morning",
            title: "Coffee & Departure",
            category: "food_drink",
            estimatedTotalCost: 60,
            splitBy: "all_guests",
            enabled: true
          }
        ]
      };

      state = {
        ...state,
        scenarios: [...state.scenarios, newScenario],
        activeScenarioId: id
      };
      notify();
    },
    toggleTask(taskId) {
      const current = Boolean(state.taskDone[taskId]);
      state = {
        ...state,
        taskDone: {
          ...state.taskDone,
          [taskId]: !current
        }
      };
      notify();
    },
    addCustomTask(title, owner = "Both") {
      const cleanTitle = String(title || "").trim();
      if (!cleanTitle) return;
      const id = `custom-task-${Date.now()}`;
      state = {
        ...state,
        customTasks: [
          ...state.customTasks,
          { id, title: cleanTitle, owner, done: false }
        ]
      };
      notify();
    },
    deleteCustomTask(taskId) {
      const nextDone = { ...state.taskDone };
      delete nextDone[taskId];
      state = {
        ...state,
        customTasks: state.customTasks.filter((t) => t.id !== taskId),
        taskDone: nextDone
      };
      notify();
    },
    setOwnerFilter(owner) {
      state = { ...state, ownerFilter: owner };
      notify();
    },
    updateScenarioNotes(scenarioId, text) {
      state = {
        ...state,
        notes: {
          ...state.notes,
          [scenarioId]: text
        }
      };
      notify();
    },
    resetAll() {
      state = buildDefaultState();
      notify();
    },
    exportStateJSON() {
      return JSON.stringify(state, null, 2);
    },
    importStateJSON(raw) {
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.scenarios) || !parsed.constraints) {
        throw new Error("Invalid Twin Bday Ops JSON backup");
      }
      state = {
        ...buildDefaultState(),
        ...parsed
      };
      notify();
    }
  };
}
