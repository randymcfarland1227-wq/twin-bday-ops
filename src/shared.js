/**
 * The shared part of the plan: song, photos, crew and the photo reel.
 * Stored in a Firebase Realtime Database through its plain web address,
 * so every phone and computer that opens the page sees the same thing.
 * Leave DB empty and the page keeps these on each device instead.
 */
export const DB = (typeof window !== "undefined" && window.__BDAY_DB) || "https://birthday-planner-eb9a3-default-rtdb.firebaseio.com";
const ROOT = "plan";

export const enabled = () => /^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)*\.(firebaseio\.com|firebasedatabase\.app)\/?$/.test(DB);
const url = (path = "") => `${DB.replace(/\/$/, "")}/${ROOT}${path ? "/" + path : ""}.json`;
const enc = (k) => encodeURIComponent(String(k).replace(/[.#$\[\]\/]/g, "_"));

export async function pull() {
  const r = await fetch(url(), { cache: "no-store" });
  if (!r.ok) throw new Error(`pull ${r.status}`);
  return (await r.json()) || {};
}

let chain = Promise.resolve();
function queue(job) {
  chain = chain.then(job, job);
  return chain;
}

/** Write one key, or one entry inside a key (photos/Riley). null removes it. */
export function put(path, value) {
  return queue(async () => {
    const p = path.split("/").map(enc).join("/");
    const r = await fetch(url(p), value === null ? { method: "DELETE" } : { method: "PUT", body: JSON.stringify(value) });
    if (!r.ok) throw new Error(`put ${r.status}`);
  });
}

/** Live updates. Calls onChange after anyone writes; falls back to a slow poll. */
export function listen(onChange) {
  let timer = null;
  const ping = () => {
    clearTimeout(timer);
    timer = setTimeout(onChange, 250);
  };
  if (typeof EventSource === "function") {
    try {
      const es = new EventSource(url());
      es.addEventListener("put", ping);
      es.addEventListener("patch", ping);
      es.onerror = () => {};
    } catch {
      /* the poll below still runs */
    }
  }
  setInterval(() => {
    if (document.visibilityState === "visible") onChange();
  }, 45000);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") onChange();
  });
}
