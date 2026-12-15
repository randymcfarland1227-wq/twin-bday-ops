/**
 * Event wiring and bootstrap for Twin Bday Ops: Dec 27.
 */

import { INITIAL_DATA } from "./data.js";
import { createStore } from "./state.js";
import { renderApp } from "./render.js";
import {
  calculateScenarioBudget,
  getActiveOpsTasks,
  buildPitchText
} from "./calculator.js";

const store = createStore();
const root = document.getElementById("app");

const uiState = {
  copiedPitch: false,
  copiedChecklist: false,
  showNewScenarioModal: false
};

let draggedItemId = null;

function paint() {
  root.innerHTML = renderApp(store.getState(), uiState);
}

store.subscribe(paint);
paint();

async function copyText(text, flagKey) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    uiState[flagKey] = true;
    paint();
    setTimeout(() => {
      uiState[flagKey] = false;
      paint();
    }, 1800);
  } catch {
    window.prompt("Copy text:", text);
  }
}

root.addEventListener("click", (event) => {
  const target = event.target.closest("[data-action]");
  if (!target) return;

  const action = target.dataset.action;
  const state = store.getState();
  const activeScenario =
    state.scenarios.find((s) => s.id === state.activeScenarioId) || state.scenarios[0];

  switch (action) {
    case "select-scenario":
      store.selectScenario(target.dataset.scenarioId);
      break;

    case "set-nights": {
      const nights = Number(target.dataset.nights);
      store.updateConstraints({
        dates: {
          start: "2026-12-26",
          end: nights === 3 ? "2026-12-29" : "2026-12-28"
        }
      });
      break;
    }

    case "set-lodging":
      store.updateConstraints({ lodgingMode: target.dataset.lodging });
      break;

    case "set-cat":
      store.updateConstraints({ catMode: target.dataset.cat });
      break;

    case "step-guest": {
      const key = target.dataset.key;
      const delta = Number(target.dataset.delta);
      const current = Number(state.constraints.guestCounts[key]) || 0;
      store.updateGuestCount(key, current + delta);
      break;
    }

    case "delete-item":
      store.deleteTimelineItem(activeScenario.id, target.dataset.itemId);
      break;

    case "toggle-task": {
      if (event.target.closest('[data-action="delete-custom-task"]')) return;
      store.toggleTask(target.dataset.taskId);
      break;
    }

    case "delete-custom-task":
      event.stopPropagation();
      store.deleteCustomTask(target.dataset.taskId);
      break;

    case "filter-owner":
      store.setOwnerFilter(target.dataset.owner);
      break;

    case "copy-pitch": {
      const budget = calculateScenarioBudget(activeScenario, state.constraints);
      const tasks = getActiveOpsTasks(
        INITIAL_DATA.opsTaskTemplates,
        state.constraints,
        state.customTasks,
        state.taskDone
      );
      copyText(buildPitchText(activeScenario, state.constraints, budget, tasks), "copiedPitch");
      break;
    }

    case "copy-checklist": {
      const tasks = getActiveOpsTasks(
        INITIAL_DATA.opsTaskTemplates,
        state.constraints,
        state.customTasks,
        state.taskDone
      );
      const text = tasks
        .map((t) => `${t.done ? "[x]" : "[ ]"} ${t.title} (${t.owner})`)
        .join("\n");
      copyText(text, "copiedChecklist");
      break;
    }

    case "export-json": {
      const json = store.exportStateJSON();
      const blob = new Blob([json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "twin-bday-ops-backup.json";
      a.click();
      URL.revokeObjectURL(url);
      break;
    }

    case "import-json": {
      const raw = window.prompt("Paste exported Twin Bday Ops JSON:");
      if (!raw) return;
      try {
        store.importStateJSON(raw);
      } catch (err) {
        window.alert(err.message || "Invalid JSON");
      }
      break;
    }

    case "reset-all":
      if (window.confirm("Reset all scenarios, constraints, and checklist progress to defaults?")) {
        store.resetAll();
      }
      break;

    case "open-new-scenario":
      uiState.showNewScenarioModal = true;
      paint();
      break;

    case "close-new-scenario":
      uiState.showNewScenarioModal = false;
      paint();
      break;

    case "close-modal-backdrop":
      if (event.target === target) {
        uiState.showNewScenarioModal = false;
        paint();
      }
      break;
  }
});

root.addEventListener("change", (event) => {
  const target = event.target;
  const action = target.dataset.action;
  if (!action) return;

  const state = store.getState();
  const activeScenario =
    state.scenarios.find((s) => s.id === state.activeScenarioId) || state.scenarios[0];

  if (action === "set-hilton-pct") {
    const pct = Math.min(90, Math.max(0, Number(target.value) || 0));
    store.updateConstraints({ hiltonDiscountPercent: pct });
  } else if (action === "toggle-item") {
    store.toggleTimelineItem(activeScenario.id, target.dataset.itemId);
  } else if (action === "edit-item-cost") {
    store.updateTimelineCost(activeScenario.id, target.dataset.itemId, target.value);
  }
});

root.addEventListener("input", (event) => {
  const target = event.target;
  if (target.dataset.action === "scenario-notes") {
    // Persist notes quietly without re-rendering DOM mid-typing
    const scenarioId = target.dataset.scenarioId;
    const state = store.getState();
    state.notes[scenarioId] = target.value;
    try {
      localStorage.setItem("twin-bday-ops:v1", JSON.stringify(state));
    } catch {
      // ignore
    }
  }
});

root.addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.target;
  const action = form.dataset.action;
  const state = store.getState();
  const activeScenario =
    state.scenarios.find((s) => s.id === state.activeScenarioId) || state.scenarios[0];

  if (action === "add-timeline-item") {
    const fd = new FormData(form);
    const title = String(fd.get("title") || "").trim();
    if (!title) return;
    store.addTimelineItem(activeScenario.id, {
      day: fd.get("day"),
      timeSlot: fd.get("timeSlot"),
      title,
      category: fd.get("category"),
      estimatedTotalCost: Number(fd.get("estimatedTotalCost")) || 0,
      splitBy: fd.get("splitBy")
    });
  } else if (action === "add-custom-task") {
    const fd = new FormData(form);
    const title = String(fd.get("title") || "").trim();
    if (!title) return;
    store.addCustomTask(title, String(fd.get("owner") || "Both"));
  } else if (action === "submit-new-scenario") {
    const fd = new FormData(form);
    uiState.showNewScenarioModal = false;
    store.addCustomScenario({
      name: fd.get("name"),
      city: fd.get("city"),
      tagline: fd.get("tagline"),
      driveHoursFromBaltimore: fd.get("driveHoursFromBaltimore"),
      driveHoursFromMorgantown: fd.get("driveHoursFromMorgantown"),
      hiltonRate: fd.get("hiltonRate"),
      cabinRate: fd.get("cabinRate"),
      sentimental: fd.get("sentimental"),
      novelty: fd.get("novelty")
    });
  }
});

root.addEventListener("keydown", (event) => {
  const row = event.target.closest('[data-action="toggle-task"]');
  if (row && (event.key === "Enter" || event.key === " ")) {
    event.preventDefault();
    store.toggleTask(row.dataset.taskId);
  }
});

/* HTML5 Drag-to-Reorder Timeline Items */
root.addEventListener("dragstart", (event) => {
  const row = event.target.closest(".timeline-row[data-item-id]");
  if (!row) return;
  draggedItemId = row.dataset.itemId;
  event.dataTransfer.effectAllowed = "move";
  event.dataTransfer.setData("text/plain", draggedItemId);
});

root.addEventListener("dragover", (event) => {
  const row = event.target.closest(".timeline-row[data-item-id]");
  if (!row || !draggedItemId || row.dataset.itemId === draggedItemId) return;
  event.preventDefault();
  row.classList.add("is-drag-over");
});

root.addEventListener("dragleave", (event) => {
  const row = event.target.closest(".timeline-row[data-item-id]");
  if (row) row.classList.remove("is-drag-over");
});

root.addEventListener("drop", (event) => {
  const row = event.target.closest(".timeline-row[data-item-id]");
  if (!row) return;
  event.preventDefault();
  row.classList.remove("is-drag-over");
  const targetId = row.dataset.itemId;
  const state = store.getState();
  if (draggedItemId && targetId && draggedItemId !== targetId) {
    store.reorderTimelineItem(state.activeScenarioId, draggedItemId, targetId);
  }
  draggedItemId = null;
});

root.addEventListener("dragend", () => {
  draggedItemId = null;
  root.querySelectorAll(".is-drag-over").forEach((el) => el.classList.remove("is-drag-over"));
});
