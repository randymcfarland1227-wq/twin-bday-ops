/**
 * DOM renderer for Twin Bday Ops: Dec 27.
 */

import {
  INITIAL_DATA,
  CATEGORY_META,
  LODGING_MODES,
  CAT_MODES,
  DAY_ORDER,
  TIME_SLOTS
} from "./data.js";
import {
  calculateScenarioBudget,
  getVisibleTimeline,
  getActiveOpsTasks,
  formatCurrency
} from "./calculator.js";

function esc(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getTagClass(tag) {
  switch (tag) {
    case "Hilton":
      return "badge-teal";
    case "Cat":
      return "badge-amber";
    case "Cabin":
      return "badge-coral";
    case "MoTown":
      return "badge-cobalt";
    default:
      return "badge-neutral";
  }
}

export function renderApp(state, uiState) {
  const { scenarios, activeScenarioId, constraints, taskDone, customTasks, ownerFilter, notes } = state;
  const activeScenario = scenarios.find((s) => s.id === activeScenarioId) || scenarios[0];

  const budgetsById = new Map(
    scenarios.map((sc) => [sc.id, calculateScenarioBudget(sc, constraints)])
  );
  const activeBudget = budgetsById.get(activeScenario.id);
  const activeTasks = getActiveOpsTasks(
    INITIAL_DATA.opsTaskTemplates,
    constraints,
    customTasks,
    taskDone
  );
  const doneCount = activeTasks.filter((t) => t.done).length;
  const filteredTasks =
    ownerFilter === "All"
      ? activeTasks
      : activeTasks.filter((t) => t.owner === ownerFilter);

  const isThreeNights = constraints.dates.end >= "2026-12-29";
  const showRaleighCatWarning =
    activeScenario.id === "raleigh-full-send" && constraints.catMode === "travels_to_bmore";

  return `
    <div class="app-shell">
      ${renderTopBar(activeScenario, activeBudget, uiState)}
      <main class="main-flow">
        ${renderCompareStrip(scenarios, activeScenario.id, budgetsById)}
        ${renderConstraintsStrip(constraints, isThreeNights, showRaleighCatWarning)}
        <div class="workspace-grid">
          ${renderScenarioWorkspace(activeScenario, activeBudget, constraints, notes[activeScenario.id] || "")}
          ${renderOpsPanel(activeTasks, filteredTasks, doneCount, ownerFilter, uiState)}
        </div>
      </main>
      ${uiState.showNewScenarioModal ? renderNewScenarioModal() : ""}
    </div>
  `;
}

function renderTopBar(activeScenario, budget, uiState) {
  const savingsPill =
    budget.lodging.hiltonSavings > 0
      ? `<div class="kpi-pill is-teal">
           <span class="kpi-label">Hilton Saved</span>
           <span class="kpi-val">${formatCurrency(budget.lodging.hiltonSavings)}</span>
         </div>`
      : "";

  return `
    <header class="top-bar">
      <div class="top-bar-inner">
        <div class="brand-block">
          <h1 class="brand-title">Twin Bday Ops · Dec 27</h1>
          <span class="badge badge-coral">Turning 26</span>
          <span class="twin-legend">
            <span><span class="dot" style="background: var(--coral);"></span> Randy (Bmore)</span>
            <span><span class="dot" style="background: var(--amber);"></span> Riley (MoTown)</span>
          </span>
        </div>

        <div class="kpi-strip">
          <div class="kpi-pill is-cobalt" title="${esc(activeScenario.name)}">
            <span class="kpi-label">Twin Est.</span>
            <span class="kpi-val">${formatCurrency(budget.perTwinCost)}</span>
          </div>
          <div class="kpi-pill">
            <span class="kpi-label">Friend Est.</span>
            <span class="kpi-val">${formatCurrency(budget.perOvernightFriendCost)}</span>
          </div>
          <div class="kpi-pill">
            <span class="kpi-label">Total Trip</span>
            <span class="kpi-val">${formatCurrency(budget.grandTotal)}</span>
          </div>
          ${savingsPill}
          <button type="button" class="btn btn-primary btn-sm" data-action="copy-pitch">
            ${uiState.copiedPitch ? "Copied!" : "Copy Pitch"}
          </button>
        </div>
      </div>
    </header>
  `;
}

function renderCompareStrip(scenarios, activeId, budgetsById) {
  const cards = scenarios
    .map((sc) => {
      const b = budgetsById.get(sc.id);
      const isActive = sc.id === activeId;
      const sentPct = Math.min(100, Math.max(0, (sc.vibeScores?.sentimental || 5) * 10));
      const novPct = Math.min(100, Math.max(0, (sc.vibeScores?.novelty || 5) * 10));
      return `
        <button
          type="button"
          class="scenario-card ${isActive ? "is-active" : ""}"
          data-action="select-scenario"
          data-scenario-id="${esc(sc.id)}"
        >
          <div class="sc-top">
            <div>
              <div class="sc-name">${esc(sc.name)}</div>
              <div class="sc-city">${esc(sc.city)}</div>
            </div>
            ${isActive ? `<span class="badge badge-cobalt">Active</span>` : ""}
          </div>
          <div class="sc-drives">Bmore ${sc.driveHoursFromBaltimore}h · MoTown ${sc.driveHoursFromMorgantown}h</div>
          <div class="vibe-bars">
            <div class="vibe-bar-row">
              <span>Riley Cozy</span>
              <div class="vibe-track"><div class="vibe-fill-amber" style="width:${sentPct}%"></div></div>
              <span>${sc.vibeScores?.sentimental ?? 5}/10</span>
            </div>
            <div class="vibe-bar-row">
              <span>Randy New</span>
              <div class="vibe-track"><div class="vibe-fill-coral" style="width:${novPct}%"></div></div>
              <span>${sc.vibeScores?.novelty ?? 5}/10</span>
            </div>
          </div>
          <div class="sc-bottom">
            <span>Friend: <strong class="sc-price">${formatCurrency(b.perOvernightFriendCost)}</strong></span>
            <span>Twin: <strong class="sc-price">${formatCurrency(b.perTwinCost)}</strong></span>
          </div>
        </button>
      `;
    })
    .join("");

  return `
    <section aria-label="Scenario comparison">
      <div class="compare-header-row">
        <span class="section-label">Compare Scenarios (${scenarios.length})</span>
        <button type="button" class="btn btn-sm" data-action="open-new-scenario">+ New Idea</button>
      </div>
      <div class="compare-grid">${cards}</div>
    </section>
  `;
}

function renderConstraintsStrip(constraints, isThreeNights, showRaleighCatWarning) {
  const { lodgingMode, catMode, hiltonDiscountPercent, guestCounts } = constraints;

  return `
    <section class="constraints-bar" aria-label="Trip constraints">
      <div class="constraint-group">
        <span class="constraint-title">Nights</span>
        <div class="seg-group">
          <button type="button" class="seg-btn ${!isThreeNights ? "is-active" : ""}" data-action="set-nights" data-nights="2">
            2N (Dec 26–28)
          </button>
          <button type="button" class="seg-btn ${isThreeNights ? "is-active" : ""}" data-action="set-nights" data-nights="3">
            3N (+Dec 29)
          </button>
        </div>
      </div>

      <div class="constraint-group">
        <span class="constraint-title">Lodging</span>
        <div class="seg-group">
          ${LODGING_MODES.map(
            (m) => `
              <button
                type="button"
                class="seg-btn ${lodgingMode === m.id ? "is-active" : ""}"
                data-action="set-lodging"
                data-lodging="${m.id}"
              >${esc(m.label)}</button>
            `
          ).join("")}
        </div>
        <label class="twin-legend" title="Hilton Friends & Family Discount %">
          <span>F&amp;F %</span>
          <input
            type="number"
            min="0"
            max="90"
            step="5"
            class="inline-num-input"
            data-action="set-hilton-pct"
            value="${hiltonDiscountPercent}"
          />
        </label>
      </div>

      <div class="constraint-group">
        <span class="constraint-title">Cat</span>
        <div class="seg-group">
          ${CAT_MODES.map(
            (c) => `
              <button
                type="button"
                class="seg-btn ${catMode === c.id ? "is-active" : ""}"
                data-action="set-cat"
                data-cat="${c.id}"
              >${esc(c.label)}</button>
            `
          ).join("")}
        </div>
        ${
          showRaleighCatWarning
            ? `<span class="badge badge-amber">5h drive + cat in Bmore is tight</span>`
            : ""
        }
      </div>

      <div class="constraint-group">
        <span class="constraint-title">Guests</span>
        ${renderStepper("Twins", "twins", guestCounts.twins)}
        ${renderStepper("Bmore", "baltimoreFriends", guestCounts.baltimoreFriends)}
        ${renderStepper("MoTown", "morgantownFriends", guestCounts.morgantownFriends)}
        ${renderStepper("Local", "localDestinationFriends", guestCounts.localDestinationFriends)}
      </div>
    </section>
  `;
}

function renderStepper(label, key, value) {
  return `
    <div class="stepper">
      <span class="stepper-label">${esc(label)}</span>
      <button type="button" class="stepper-btn" data-action="step-guest" data-key="${key}" data-delta="-1" aria-label="Decrease ${esc(label)}">−</button>
      <span class="stepper-val">${value}</span>
      <button type="button" class="stepper-btn" data-action="step-guest" data-key="${key}" data-delta="1" aria-label="Increase ${esc(label)}">+</button>
    </div>
  `;
}

function renderScenarioWorkspace(scenario, budget, constraints, noteText) {
  const visibleItems = getVisibleTimeline(scenario, constraints);
  const grouped = new Map();
  for (const day of DAY_ORDER) grouped.set(day, []);
  for (const item of visibleItems) {
    if (!grouped.has(item.day)) grouped.set(item.day, []);
    grouped.get(item.day).push(item);
  }

  const dayBlocks = Array.from(grouped.entries())
    .filter(([, items]) => items.length > 0)
    .map(([day, items]) => {
      const dayTotal = items
        .filter((i) => i.enabled !== false)
        .reduce((sum, i) => sum + (Number(i.estimatedTotalCost) || 0), 0);
      const isBday = day.includes("BDAY");

      return `
        <div class="day-group">
          <div class="day-header ${isBday ? "is-bday" : ""}">
            <span>${esc(day)}</span>
            <span class="ledger-mono">${formatCurrency(dayTotal)}</span>
          </div>
          ${items.map((item) => renderTimelineRow(item)).join("")}
        </div>
      `;
    })
    .join("");

  const { lodging, guests } = budget;
  const lodgingSummaryParts = [];
  if (lodging.hiltonNights > 0) {
    lodgingSummaryParts.push(
      `${lodging.hiltonNights}n Hilton (${lodging.hiltonRooms} rm × ${formatCurrency(lodging.discountedHiltonRate)})`
    );
  }
  if (lodging.cabinNights > 0) {
    lodgingSummaryParts.push(
      `${lodging.cabinNights}n Cabin (${formatCurrency(scenario.baseLodgingPerNight.cabin)}/n)`
    );
  }

  return `
    <section class="panel" aria-label="Active itinerary and budget">
      <div class="panel-header is-cobalt">
        <div>
          <h2 class="panel-title">${esc(scenario.name)} · ${esc(scenario.city)}</h2>
          <div class="panel-sub">${esc(scenario.tagline)}</div>
        </div>
        <div class="kpi-strip">
          <span class="badge badge-amber">Riley ${budget.vibeBalance.sentimentalPct}%</span>
          <span class="badge badge-coral">Randy ${budget.vibeBalance.noveltyPct}%</span>
          <span class="badge badge-cobalt">${formatCurrency(budget.grandTotal)} total</span>
        </div>
      </div>

      <div class="panel-body">
        <div class="pros-cons-grid">
          <div class="pc-box">
            <div class="pc-title is-pro">Why it works</div>
            <ul>${(scenario.pros || []).map((p) => `<li>${esc(p)}</li>`).join("")}</ul>
          </div>
          <div class="pc-box">
            <div class="pc-title is-con">Watchouts</div>
            <ul>${(scenario.cons || []).map((c) => `<li>${esc(c)}</li>`).join("")}</ul>
          </div>
        </div>

        ${dayBlocks}

        <form class="inline-add-form" data-action="add-timeline-item">
          <select name="day" class="form-control">
            ${DAY_ORDER.map((d) => `<option value="${esc(d)}" ${d.includes("BDAY") ? "selected" : ""}>${esc(d)}</option>`).join("")}
          </select>
          <select name="timeSlot" class="form-control">
            ${TIME_SLOTS.map((t) => `<option value="${esc(t)}">${esc(t)}</option>`).join("")}
          </select>
          <input type="text" name="title" class="form-control form-control-grow" placeholder="+ Add itinerary idea..." required />
          <select name="category" class="form-control">
            ${Object.entries(CATEGORY_META)
              .map(([k, meta]) => `<option value="${k}">${esc(meta.shortLabel)}</option>`)
              .join("")}
          </select>
          <input type="number" name="estimatedTotalCost" class="inline-num-input" min="0" step="5" value="0" title="Estimated total cost ($)" />
          <select name="splitBy" class="form-control">
            <option value="all_guests">All</option>
            <option value="twins_only">Twins</option>
          </select>
          <button type="submit" class="btn btn-primary btn-sm">Add</button>
        </form>

        <div class="split-summary-grid">
          <div class="split-card">
            <div class="split-card-label">Twin (${guests.twins})</div>
            <div class="split-card-val">${formatCurrency(budget.perTwinCost)}</div>
          </div>
          <div class="split-card">
            <div class="split-card-label">Overnight Friend (${guests.baltimoreFriends + guests.morgantownFriends})</div>
            <div class="split-card-val">${formatCurrency(budget.perOvernightFriendCost)}</div>
          </div>
          <div class="split-card">
            <div class="split-card-label">Local Friend (${guests.localDestinationFriends})</div>
            <div class="split-card-val">${formatCurrency(budget.perLocalFriendCost)}</div>
          </div>
        </div>

        <div class="ledger-box">
          <div class="ledger-row">
            <span>Lodging · ${esc(lodgingSummaryParts.join(" + "))}</span>
            <span class="ledger-mono">${formatCurrency(lodging.totalLodging)}</span>
          </div>
          ${
            lodging.hiltonSavings > 0
              ? `<div class="ledger-row" style="color: var(--teal);">
                   <span>Hilton Friends &amp; Family Savings (${constraints.hiltonDiscountPercent}% off)</span>
                   <span class="ledger-mono">−${formatCurrency(lodging.hiltonSavings)}</span>
                 </div>`
              : ""
          }
          <div class="ledger-row">
            <span>Cat Plan · ${constraints.catMode === "morgantown_sitter" ? "MoTown Sitter (Twins only)" : "Travels to Bmore"}</span>
            <span class="ledger-mono">${formatCurrency(budget.catCost)}</span>
          </div>
          <div class="ledger-row">
            <span>Twins-Only Activities</span>
            <span class="ledger-mono">${formatCurrency(budget.twinsTimelineCost)}</span>
          </div>
          <div class="ledger-row">
            <span>Shared Activities (${guests.allGuests} guests)</span>
            <span class="ledger-mono">${formatCurrency(budget.sharedActivitiesTotal)}</span>
          </div>
          <div class="ledger-row is-total">
            <span>Grand Total (${budget.enabledCount}/${budget.visibleCount} items)</span>
            <span class="ledger-mono">${formatCurrency(budget.grandTotal)}</span>
          </div>
        </div>

        <textarea
          class="notes-area"
          data-action="scenario-notes"
          data-scenario-id="${esc(scenario.id)}"
          placeholder="Ideation notes for ${esc(scenario.name)} (hotels, cabin links, friend RSVPs)..."
        >${esc(noteText)}</textarea>
      </div>
    </section>
  `;
}

function renderTimelineRow(item) {
  const cat = CATEGORY_META[item.category] || CATEGORY_META.novelty_you;
  const isDisabled = item.enabled === false;
  const splitBadge =
    item.splitBy === "twins_only"
      ? `<span class="badge badge-coral">Twins</span>`
      : `<span class="badge badge-neutral">All</span>`;

  return `
    <div
      class="timeline-row ${isDisabled ? "is-disabled" : ""}"
      draggable="true"
      data-item-id="${esc(item.id)}"
    >
      <span class="drag-handle" title="Drag to reorder">⋮⋮</span>
      <input
        type="checkbox"
        class="row-check"
        data-action="toggle-item"
        data-item-id="${esc(item.id)}"
        ${isDisabled ? "" : "checked"}
        aria-label="Include ${esc(item.title)}"
      />
      <span class="dot" style="background: ${cat.color};" title="${esc(cat.label)}"></span>
      <span class="row-title" title="${esc(item.title)}">${esc(item.title)}</span>
      <span class="row-slot">${esc(item.timeSlot)}</span>
      ${splitBadge}
      <label class="cost-wrap" aria-label="Cost for ${esc(item.title)}">
        <span class="cost-prefix">$</span>
        <input
          type="number"
          class="cost-input"
          min="0"
          step="5"
          value="${Number(item.estimatedTotalCost) || 0}"
          data-action="edit-item-cost"
          data-item-id="${esc(item.id)}"
        />
      </label>
      <button
        type="button"
        class="btn-ghost-danger"
        data-action="delete-item"
        data-item-id="${esc(item.id)}"
        title="Remove item"
        aria-label="Remove ${esc(item.title)}"
      >×</button>
    </div>
  `;
}

function renderOpsPanel(allTasks, filteredTasks, doneCount, ownerFilter, uiState) {
  const total = allTasks.length;
  const pct = total > 0 ? Math.round((doneCount / total) * 100) : 0;
  const owners = ["All", "Randy", "Riley", "Both"];

  return `
    <aside class="panel" aria-label="Ops checklist">
      <div class="panel-header is-teal">
        <div style="width: 100%;">
          <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
            <h2 class="panel-title">Ops Checklist</h2>
            <span class="badge badge-teal">${doneCount} / ${total} done</span>
          </div>
          <div class="progress-track" style="margin-top: 6px;">
            <div class="progress-fill" style="width: ${pct}%;"></div>
          </div>
        </div>
      </div>

      <div class="panel-body">
        <div class="filter-pills">
          ${owners
            .map(
              (owner) => `
                <button
                  type="button"
                  class="filter-pill ${ownerFilter === owner ? "is-active" : ""}"
                  data-action="filter-owner"
                  data-owner="${owner}"
                >${owner}</button>
              `
            )
            .join("")}
        </div>

        <div class="ops-list">
          ${
            filteredTasks.length === 0
              ? `<div class="ops-row"><span class="ops-title" style="color:var(--ink-faint);">No tasks for ${esc(ownerFilter)}.</span></div>`
              : filteredTasks
                  .map(
                    (task) => `
                      <div
                        class="ops-row ${task.done ? "is-done" : ""}"
                        data-action="toggle-task"
                        data-task-id="${esc(task.id)}"
                        role="checkbox"
                        aria-checked="${task.done ? "true" : "false"}"
                        tabindex="0"
                      >
                        <input type="checkbox" class="row-check" ${task.done ? "checked" : ""} tabindex="-1" />
                        <span class="ops-title">${esc(task.title)}</span>
                        ${
                          task.tag
                            ? `<span class="badge ${getTagClass(task.tag)}">${esc(task.tag)}</span>`
                            : ""
                        }
                        <span class="badge badge-neutral">${esc(task.owner)}</span>
                        ${
                          task.isCustom
                            ? `<button type="button" class="btn-ghost-danger" data-action="delete-custom-task" data-task-id="${esc(task.id)}" title="Delete task">×</button>`
                            : ""
                        }
                      </div>
                    `
                  )
                  .join("")
          }
        </div>

        <form class="inline-add-form" data-action="add-custom-task">
          <input type="text" name="title" class="form-control form-control-grow" placeholder="+ Add ops task..." required />
          <select name="owner" class="form-control">
            <option value="Both">Both</option>
            <option value="Randy">Randy</option>
            <option value="Riley">Riley</option>
          </select>
          <button type="submit" class="btn btn-primary btn-sm">Add</button>
        </form>

        <div class="footer-actions">
          <button type="button" class="btn btn-sm" data-action="copy-checklist">
            ${uiState.copiedChecklist ? "Checklist Copied!" : "Copy Checklist"}
          </button>
          <button type="button" class="btn btn-sm" data-action="export-json">Export JSON</button>
          <button type="button" class="btn btn-sm" data-action="import-json">Import JSON</button>
          <button type="button" class="btn btn-sm" data-action="reset-all">Reset Defaults</button>
        </div>
      </div>
    </aside>
  `;
}

function renderNewScenarioModal() {
  return `
    <div class="modal-backdrop" data-action="close-modal-backdrop">
      <form class="modal-card" data-action="submit-new-scenario">
        <div style="display:flex; align-items:center; justify-content:space-between;">
          <h3 class="panel-title">New Scenario Idea</h3>
          <button type="button" class="btn-ghost-danger" data-action="close-new-scenario">×</button>
        </div>
        <div class="modal-grid">
          <label class="field-label">
            Scenario Name
            <input type="text" name="name" class="form-control" placeholder="e.g. Shenandoah Glass Cabin" required />
          </label>
          <label class="field-label">
            City / Area
            <input type="text" name="city" class="form-control" placeholder="e.g. Luray, VA" required />
          </label>
        </div>
        <label class="field-label">
          Tagline
          <input type="text" name="tagline" class="form-control" placeholder="Quick 1-line pitch for why it works" />
        </label>
        <div class="modal-grid">
          <label class="field-label">
            Drive from Bmore (hrs)
            <input type="number" step="0.25" min="0" name="driveHoursFromBaltimore" class="form-control" value="2.5" />
          </label>
          <label class="field-label">
            Drive from MoTown (hrs)
            <input type="number" step="0.25" min="0" name="driveHoursFromMorgantown" class="form-control" value="3.5" />
          </label>
          <label class="field-label">
            Base Hilton / Night ($)
            <input type="number" step="5" min="0" name="hiltonRate" class="form-control" value="190" />
          </label>
          <label class="field-label">
            Base Cabin / Night ($)
            <input type="number" step="10" min="0" name="cabinRate" class="form-control" value="360" />
          </label>
          <label class="field-label">
            Riley Cozy Score (1–10)
            <input type="number" min="1" max="10" name="sentimental" class="form-control" value="8" />
          </label>
          <label class="field-label">
            Randy Novelty Score (1–10)
            <input type="number" min="1" max="10" name="novelty" class="form-control" value="8" />
          </label>
        </div>
        <div style="display:flex; justify-content:flex-end; gap:6px; margin-top:4px;">
          <button type="button" class="btn btn-sm" data-action="close-new-scenario">Cancel</button>
          <button type="submit" class="btn btn-primary btn-sm">Create Scenario</button>
        </div>
      </form>
    </div>
  `;
}
