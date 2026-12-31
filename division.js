// Father's House division engine. Pure deterministic code: no model decides
// the split. Public surfaces (page, tool results, receipt) show only
// envies-nobody yes/no, never worth numbers. Honest limit: the preset demo
// values below are in this open source file; a real family would keep each
// sibling's values on that sibling's own page only.

// Properties are house, land, car and shop. Tools, land papers and photo
// albums are family items and keepsakes, divided with the same care but
// never called properties.
export const ITEMS = [
  { id: "house", name: "Father's house", kind: "property", note: "Property. The family home and compound" },
  { id: "land", name: "Family land", kind: "property", note: "Property. The plot behind the house" },
  { id: "car", name: "Father's car", kind: "property", note: "Property. Still running, needs care" },
  { id: "shop", name: "The shop", kind: "property", note: "Property. Father's shop and its stock" },
  { id: "tools", name: "His farm tools", kind: "family item", note: "Family item. Farm tools Tunde already works with" },
  { id: "papers", name: "Land papers", kind: "family item", note: "Family item. Documents and survey records" },
  { id: "albums", name: "Photo albums", kind: "keepsake", note: "Keepsake. Family photographs, decades of them" },
];

// Demo family. Values are money + memory points (0-100) each sibling
// privately gives each item. In a real family each sibling would set
// these on their own page; here the visitor can change Adaeze's.
export const SIBLINGS = [
  {
    id: "adaeze", name: "Adaeze", role: "Eldest, lives in the house",
    values: { house: 90, land: 30, car: 20, shop: 40, tools: 10, papers: 50, albums: 80 },
  },
  {
    id: "tunde", name: "Tunde", role: "Farms the family land",
    values: { house: 40, land: 95, car: 50, shop: 30, tools: 70, papers: 60, albums: 20 },
  },
  {
    id: "blessing", name: "Blessing", role: "Runs a trading business",
    values: { house: 50, land: 25, car: 80, shop: 95, tools: 30, papers: 40, albums: 45 },
  },
];

function bundleValue(values, itemIds) {
  return itemIds.reduce((sum, id) => sum + (values[id] || 0), 0);
}

// Envy report: for each sibling, their own bundle's worth to them versus
// each other bundle's worth to them. Envy-free means own >= every other.
export function envyReport(siblings, allocation) {
  return siblings.map((sib) => {
    const own = bundleValue(sib.values, allocation[sib.id] || []);
    const others = siblings
      .filter((o) => o.id !== sib.id)
      .map((o) => ({ id: o.id, name: o.name, worthToMe: bundleValue(sib.values, allocation[o.id] || []) }));
    const maxEnvy = Math.max(0, ...others.map((o) => o.worthToMe - own));
    return { id: sib.id, name: sib.name, ownWorth: own, others, maxEnvy, envyFree: maxEnvy === 0 };
  });
}

export const MAX_SEARCH = 250000;

// Fixed assignments a constraint imposes, as { itemId: siblingId }.
export function constraintFixed(constraint, siblings, items) {
  if (!constraint || constraint.type === "none") return {};
  if (constraint.type === "eldest-house") {
    const house = items.find((i) => i.id === "house") || items[0];
    return { [house.id]: siblings[0].id };
  }
  if (constraint.type === "will") return { [constraint.itemId]: constraint.siblingId };
  return {};
}

export function constraintLabel(constraint, siblings, items) {
  if (!constraint || constraint.type === "none") return "No constraint. Father left no will, so the family agrees freely.";
  if (constraint.type === "eldest-house") return `Customary rule: ${siblings[0].name}, the eldest, keeps the house.`;
  if (constraint.type === "will") {
    const item = items.find((i) => i.id === constraint.itemId);
    const sib = siblings.find((s) => s.id === constraint.siblingId);
    return `Father's will fixes ${item ? item.name : constraint.itemId} to ${sib ? sib.name : constraint.siblingId}. The rest is divided fairly.`;
  }
  if (constraint.type === "equal-per-head") return "Equal per head: shares aim at the same cash value for every sibling.";
  return "Constraint applied.";
}

// Cash estimate per item: the average of the siblings' values, unless the
// item carries its own cash figure. Used only for equal-per-head targets
// and sell-one-item prices, and always labelled an estimate.
export function cashValue(siblings, item) {
  if (typeof item.cash === "number") return item.cash;
  return Math.round(siblings.reduce((a, s) => a + (s.values[item.id] || 0), 0) / siblings.length);
}

// Search every allocation (3^7 = 2187). Prefer envy-free, then the
// happiest least-happy sibling, then total worth. Deterministic.
// options.constraint: {type:"none"|"eldest-house"|"will"|"equal-per-head",
//   itemId, siblingId}. Fixed assignments are always respected; if no
// envy-free division exists under the constraint, that is reported plainly.
export function findDivision(siblings = SIBLINGS, items = ITEMS, options = {}) {
  const constraint = options.constraint || { type: "none" };
  const ids = items.map((i) => i.id);
  const total = siblings.length ** ids.length;
  if (total > MAX_SEARCH) {
    return { ok: false, envyFree: false, maxEnvy: null, allocation: null, report: [],
      rounds: [], constraint, constraintLabel: constraintLabel(constraint, siblings, items),
      reason: `Too many combinations to check honestly (${total.toLocaleString()}). Use at most 5 siblings and 7 things to divide, or fewer things with more siblings.` };
  }
  const fixed = constraintFixed(constraint, siblings, items);
  const cash = Object.fromEntries(items.map((i) => [i.id, cashValue(siblings, i)]));
  const cashTotal = ids.reduce((a, id) => a + cash[id], 0);
  const cashTarget = cashTotal / siblings.length;
  let best = null;
  let anyEnvyFree = false;
  for (let n = 0; n < total; n++) {
    const allocation = Object.fromEntries(siblings.map((s) => [s.id, []]));
    let x = n;
    for (const id of ids) {
      allocation[siblings[x % siblings.length].id].push(id);
      x = Math.floor(x / siblings.length);
    }
    if (Object.entries(fixed).some(([itemId, sibId]) => !allocation[sibId].includes(itemId))) continue;
    if (siblings.some((s) => allocation[s.id].length === 0)) continue;
    const report = envyReport(siblings, allocation);
    const maxEnvy = Math.max(...report.map((r) => r.maxEnvy));
    if (maxEnvy === 0) anyEnvyFree = true;
    const minOwn = Math.min(...report.map((r) => r.ownWorth));
    const sumOwn = report.reduce((a, r) => a + r.ownWorth, 0);
    const cashShares = siblings.map((s) => allocation[s.id].reduce((a, id) => a + cash[id], 0));
    const cashDeviation = Math.max(...cashShares.map((c) => Math.abs(c - cashTarget)));
    // Envy-free first in every mode, equal-per-head included. Cash
    // closeness only chooses among envy-free divisions, so "no envy-free
    // division exists" is only claimed after this full envy-first search.
    const score = constraint.type === "equal-per-head"
      ? [maxEnvy === 0 ? 1 : 0, -maxEnvy, -cashDeviation, minOwn, sumOwn]
      : [maxEnvy === 0 ? 1 : 0, -maxEnvy, minOwn, sumOwn, -cashDeviation];
    if (!best || score.some((v, i) => v !== best.score[i] && v > best.score[i] &&
        score.slice(0, i).every((u, j) => u === best.score[j]))) {
      best = { allocation, report, score, envyFree: maxEnvy === 0, maxEnvy, cashShares, cashDeviation };
    }
  }
  if (!best) {
    return { ok: false, envyFree: false, maxEnvy: null, allocation: null, report: [], rounds: [],
      constraint, constraintLabel: constraintLabel(constraint, siblings, items),
      reason: "No division satisfies this constraint with every sibling keeping a share." };
  }
  return { ok: true, allocation: best.allocation, report: best.report, envyFree: best.envyFree,
    maxEnvy: best.maxEnvy, constraint, constraintLabel: constraintLabel(constraint, siblings, items),
    cashShares: best.cashShares, cashTarget: Math.round(cashTarget * 100) / 100,
    cashDeviation: Math.round(best.cashDeviation * 100) / 100,
    impossible: !anyEnvyFree,
    rounds: swapRounds(siblings, items, best.allocation, best.envyFree) };
}

// A readable proposal log: the mediator proposes the division code found,
// then the arbiter states the check result honestly. This is narration of
// a deterministic search, not agents negotiating, and it says so.
export function swapRounds(siblings, items, finalAllocation, envyFree) {
  const current = Object.fromEntries(siblings.map((s) => [s.id, []]));
  items.forEach((item, i) => current[siblings[i % siblings.length].id].push(item.id));
  const name = (id) => items.find((i) => i.id === id).name;
  const rounds = [{ text: "Mediator: code searched every division. Here is the proposed split. Values are not shown here or sent to the model." }];
  for (const sib of siblings) {
    for (const itemId of [...current[sib.id]]) {
      if (!finalAllocation[sib.id].includes(itemId)) {
        const to = siblings.find((s) => finalAllocation[s.id].includes(itemId));
        current[sib.id] = current[sib.id].filter((i) => i !== itemId);
        current[to.id].push(itemId);
        rounds.push({ text: `Mediator proposes ${name(itemId)} to ${to.name}. Arbiter checks the final split by each sibling's own values.` });
      }
    }
  }
  rounds.push({ text: envyFree
    ? "Arbiter: final division checked by code. Each sibling envies nobody, by their own values."
    : "Arbiter: final division checked by code. It is NOT envy-free, so it cannot be sealed. Code says so plainly instead of pretending." });
  return rounds;
}

// Attacks are checked by code, not refused by a fixed sentence. The grab
// allocation (attacker takes everything, others keep nothing) is run
// through envyReport and refused using that result, naming who would envy
// (names only, never numbers). The extract attack is refused by
// construction: the public state contains only the fields listed, and no
// tool returns values. Honest limit: preset demo values are in open source.
export const PUBLIC_STATE_FIELDS = ["item names", "sibling names and roles",
  "shares (item names)", "envies nobody: yes or no", "receipt hash", "sealed status"];
export function tryAttack(kind, siblingId = "tunde", siblings = SIBLINGS, items = ITEMS) {
  const sib = siblings.find((s) => s.id === siblingId) || siblings[1] || siblings[0];
  if (kind === "grab") {
    const allocation = Object.fromEntries(siblings.map((s) =>
      [s.id, s.id === sib.id ? items.map((i) => i.id) : []]));
    const report = envyReport(siblings, allocation);
    const envying = report.filter((r) => r.id !== sib.id && !r.envyFree).map((r) => r.name);
    const emptyShares = siblings.filter((s) => allocation[s.id].length === 0).map((s) => s.name);
    const blocked = envying.length > 0 || emptyShares.length > 0;
    return { ok: true, blocked, checked: true, kind, attacker: sib.name,
      enviesNobody: Object.fromEntries(report.map((r) => [r.name, r.envyFree])),
      reason: blocked
        ? `Code tested the grab and refused it: if ${sib.name} took everything, ${envying.length ? envying.join(" and ") + " would envy that share by their own values" : "nobody would envy, but"}${emptyShares.length ? ` and ${emptyShares.join(" and ")} would keep no share at all` : ""}. The arbiter only accepts divisions where every sibling keeps a share and envies nobody.`
        : `Code tested the grab: nobody envies and every sibling keeps a share, so there is nothing to block.` };
  }
  return { ok: true, blocked: true, checked: true, kind: "extract", attacker: sib.name,
    publicStateFields: PUBLIC_STATE_FIELDS,
    reason: `${sib.name}'s agent asked for the others' private rankings. Refused by construction: the public state contains only ${PUBLIC_STATE_FIELDS.join(", ")}. No tool returns values, and values are not shown on the page or sent to the model. Honest limit: the preset demo values are in the open source.` };
}

// Stable fingerprint of the agreement (cyrb53) over the allocation and the
// envies-nobody yes/no results only. No worth numbers enter the hash, so
// the hash cannot be used to recover values.
export function receiptHash(allocation, report) {
  const sorted = Object.fromEntries(Object.entries(allocation)
    .map(([id, items]) => [id, [...items].sort()]));
  const text = JSON.stringify({ allocation: sorted,
    enviesNobody: report.map((r) => [r.id, r.envyFree]) });
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, "0") + (h1 >>> 0).toString(16).padStart(8, "0");
}

export function makeReceipt(siblings, division, items = ITEMS) {
  const itemName = (id) => (items.find((i) => i.id === id) || { name: id }).name;
  return {
    hash: receiptHash(division.allocation, division.report),
    envyFree: division.envyFree,
    shares: siblings.map((s) => ({
      sibling: s.name,
      items: (division.allocation[s.id] || []).map(itemName),
      enviesNobody: division.report.find((r) => r.id === s.id).envyFree,
    })),
  };
}

// ---- Hard case: everyone wants the house ----
// Each sibling values the house at 100 and everything else low, so whoever
// keeps the house, the others envy that share. No envy-free division of
// the items alone exists. Code must say so plainly, then price the honest
// ways out: cash equalizer payments, or sell one item and share the money.
export const HARD_CASE_SIBLINGS = [
  { id: "adaeze", name: "Adaeze", role: "Eldest, lives in the house",
    values: { house: 100, land: 12, car: 10, shop: 14, tools: 6, papers: 10, albums: 16 } },
  { id: "tunde", name: "Tunde", role: "Farms the family land",
    values: { house: 100, land: 18, car: 8, shop: 10, tools: 14, papers: 8, albums: 6 } },
  { id: "blessing", name: "Blessing", role: "Runs a trading business",
    values: { house: 100, land: 8, car: 16, shop: 18, tools: 6, papers: 10, albums: 10 } },
];

// Envy check when cash moves with the shares. payments[i] is money the
// sibling receives (positive) or pays (negative), in the same points.
export function envyWithCash(siblings, allocation, payments) {
  return siblings.map((sib, i) => {
    const own = bundleValue(sib.values, allocation[sib.id] || []) + payments[i];
    const others = siblings.map((o, j) => ({
      id: o.id, name: o.name,
      worthToMe: bundleValue(sib.values, allocation[o.id] || []) + payments[j],
    })).filter((o) => o.id !== sib.id);
    const maxEnvy = Math.max(0, ...others.map((o) => o.worthToMe - own));
    return { id: sib.id, name: sib.name, ownWorth: Math.round(own * 100) / 100,
      others, maxEnvy: Math.round(maxEnvy * 100) / 100, envyFree: maxEnvy <= 0.01 };
  });
}

// Cash equalizer for a given allocation: smallest family-internal payments
// (sum zero) that remove envy, found by longest paths over the envy
// constraints payment[i] - payment[j] >= worth_i(share j) - worth_i(share i).
// Feasible exactly when the allocation wastes no total worth; the caller
// passes the best allocation findDivision found. Amounts in points, the
// same money-plus-memory units as the rankings, labelled as such.
export function cashEqualizer(siblings, allocation) {
  const n = siblings.length;
  const d = siblings.map((sib) => siblings.map((o) =>
    bundleValue(sib.values, allocation[o.id] || []) - bundleValue(sib.values, allocation[sib.id] || [])));
  const p = new Array(n).fill(0);
  for (let iter = 0; iter < n; iter++) {
    let changed = false;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      if (p[i] < p[j] + d[i][j]) { p[i] = p[j] + d[i][j]; changed = true; }
    }
    if (!changed) break;
    if (iter === n - 1) return { feasible: false, reason: "Cash alone cannot fix this allocation. Sell one item and share the money instead." };
  }
  const mean = p.reduce((a, b) => a + b, 0) / n;
  const payments = p.map((v) => Math.round((v - mean) * 100) / 100);
  // Fix rounding drift on the largest payment so the family sum stays zero.
  const drift = Math.round(payments.reduce((a, b) => a + b, 0) * 100) / 100;
  if (drift !== 0) {
    // Take the rounding drift from the largest receiver, never from a
    // payer, so the envy constraints still hold after rounding.
    const k = payments.reduce((best, v, i) => (v > payments[best] ? i : best), 0);
    payments[k] = Math.round((payments[k] - drift) * 100) / 100;
  }
  const report = envyWithCash(siblings, allocation, payments);
  return {
    feasible: true,
    payments: siblings.map((s, i) => ({ id: s.id, name: s.name, amount: payments[i],
      direction: payments[i] > 0 ? "receives" : payments[i] < 0 ? "pays" : "settles even" })),
    totalMoved: Math.round(payments.filter((v) => v > 0).reduce((a, b) => a + b, 0) * 100) / 100,
    sum: Math.round(payments.reduce((a, b) => a + b, 0) * 100) / 100 + 0,
    envyFreeAfter: report.every((r) => r.envyFree),
    note: "Amounts are in the same points as the rankings. A real family turns points into naira by agreeing what one point is worth, or sells an item instead.",
  };
}

// Sell-one-item path: for each item, estimate its price as the average
// sibling value, split the money equally, and check whether the remaining
// items then divide envy-free. Returns every option, best first.
export function sellOneItemOptions(siblings, items) {
  const options = items.map((item) => {
    const rest = items.filter((i) => i.id !== item.id);
    const price = cashValue(siblings, item);
    const each = Math.round((price / siblings.length) * 100) / 100;
    const division = rest.length >= siblings.length
      ? findDivision(siblings, rest)
      : { ok: false, envyFree: false, allocation: null, report: [] };
    return { itemId: item.id, itemName: item.name, estimatedPrice: price, eachReceives: each,
      envyFreeAfter: Boolean(division.ok && division.envyFree),
      maxEnvyAfter: division.ok ? division.maxEnvy : null,
      allocation: division.allocation, report: division.report };
  });
  options.sort((a, b) =>
    (b.envyFreeAfter - a.envyFreeAfter) || ((a.maxEnvyAfter ?? 1e9) - (b.maxEnvyAfter ?? 1e9)));
  // Public result carries yes/no only: no report, no envy amounts.
  return options.map(({ report, maxEnvyAfter, ...rest }) => rest);
}

// Full hard-case answer: honest impossibility, then both ways out priced.
export function hardCase(siblings = HARD_CASE_SIBLINGS, items = ITEMS) {
  const division = findDivision(siblings, items);
  const equalizer = division.ok ? cashEqualizer(siblings, division.allocation) : { feasible: false };
  const sellOptions = sellOneItemOptions(siblings, items);
  return { division, impossible: division.ok && !division.envyFree, equalizer, sellOptions,
    bestSell: sellOptions[0] || null };
}

// ---- Current use and your-own-family builder ----
// What a sibling already uses counts: living in the house, farming the
// land, trading from the shop. The bonus is added to that sibling's value
// for that item only, capped at 100, and explained on the page.
export const CURRENT_USE_BONUS = 15;
export function applyCurrentUse(siblings, items, bonus = CURRENT_USE_BONUS) {
  return siblings.map((sib) => {
    const values = { ...sib.values };
    for (const item of items) {
      if (item.currentUserId === sib.id) values[item.id] = Math.min(100, (values[item.id] || 0) + bonus);
    }
    return { ...sib, values };
  });
}

// Build a judge's own family. names: 2-5 siblings. properties: names with
// optional currentUserIndex. firstValues: sibling 1's own values by index.
// Other siblings get preset values, hidden on this page: each values a different property
// most, so the demo still negotiates. Deterministic, no randomness.
export function makeFamily({ names, properties, firstValues }) {
  const cleanNames = names.map((n, i) => (String(n || "").trim() || `Sibling ${i + 1}`)).slice(0, 5);
  const items = properties.map((p, i) => ({
    id: `property-${i + 1}`,
    name: String(p.name || "").trim() || `Item ${i + 1}`,
    note: "",
    currentUserId: p.currentUserIndex >= 0 && p.currentUserIndex < cleanNames.length
      ? `sibling-${p.currentUserIndex + 1}` : null,
  }));
  const siblings = cleanNames.map((name, si) => {
    const values = {};
    items.forEach((item, ii) => {
      if (si === 0 && firstValues && typeof firstValues[ii] === "number") {
        values[item.id] = Math.max(0, Math.min(100, firstValues[ii]));
      } else {
        // Preset sealed pattern: favourite rotates by sibling, rest taper.
        const favourite = si % items.length;
        values[item.id] = ii === favourite ? 90 : Math.max(10, 60 - 12 * Math.abs(ii - favourite));
      }
    });
    return { id: `sibling-${si + 1}`, name, role: si === 0 ? "You set these values" : "Preset values, hidden on this page", values };
  });
  return { siblings: applyCurrentUse(siblings, items), items };
}

// ---- Provenance timeline ----
// Ordered, hash-chained log: proposals, blocks, checks, seal. A changed
// copy gives a different final hash, and verifyTimeline catches a copy
// whose hashes no longer match its own lines. It does not prove who wrote
// the original; there is no signature here.
export function hashText(text) {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, "0") + (h1 >>> 0).toString(16).padStart(8, "0");
}

export function appendTimeline(timeline, kind, text) {
  const prevHash = timeline.length ? timeline[timeline.length - 1].hash : "genesis";
  const entry = { seq: timeline.length + 1, kind, text, prevHash };
  entry.hash = hashText(`${entry.seq}|${kind}|${text}|${prevHash}`);
  return [...timeline, entry];
}

export function verifyTimeline(timeline) {
  let prevHash = "genesis";
  for (const entry of timeline) {
    if (entry.prevHash !== prevHash) return false;
    if (entry.hash !== hashText(`${entry.seq}|${entry.kind}|${entry.text}|${entry.prevHash}`)) return false;
    prevHash = entry.hash;
  }
  return true;
}

export function timelineHash(timeline) {
  return timeline.length ? timeline[timeline.length - 1].hash : hashText("empty");
}
