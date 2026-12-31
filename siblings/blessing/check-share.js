// Blessing's own share check. This origin holds Blessing's demo values and
// checks a proposed split against them, returning only yes/no and a hash.
// Values never leave this origin in any result. Honest limit: preset demo
// values are in the open source, and the mediator page holds demo copies.
const VALUES = {"house": 50, "land": 25, "car": 80, "shop": 95, "tools": 30, "papers": 40, "albums": 45};
const ITEM_IDS = ["house", "land", "car", "shop", "tools", "papers", "albums"];

function hashText(text) {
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

// Pure check, also used by tests. allocation: {adaeze:[itemIds], tunde:[...],
// blessing:[...]}. Returns yes/no and a hash of the allocation only.
export function checkShare(allocation) {
  const alloc = allocation || {};
  const seen = [];
  for (const id of ["adaeze", "tunde", "blessing"]) {
    if (!Array.isArray(alloc[id])) return { sibling: "Blessing", enviesNobody: false, answer: "no", allocationHash: null, reason: "Allocation must list item ids for adaeze, tunde and blessing." };
    for (const item of alloc[id]) {
      if (!ITEM_IDS.includes(item) || seen.includes(item)) return { sibling: "Blessing", enviesNobody: false, answer: "no", allocationHash: null, reason: "Unknown or repeated item id." };
      seen.push(item);
    }
  }
  if (seen.length !== ITEM_IDS.length) return { sibling: "Blessing", enviesNobody: false, answer: "no", allocationHash: null, reason: "Every item must be placed exactly once." };
  const worth = (ids) => ids.reduce((sum, id) => sum + (VALUES[id] || 0), 0);
  const own = worth(alloc["blessing"]);
  const enviesNobody = ["adaeze", "tunde", "blessing"]
    .filter((id) => id !== "blessing")
    .every((id) => own >= worth(alloc[id]));
  const sorted = Object.fromEntries(Object.entries(alloc).map(([id, items]) => [id, [...items].sort()]));
  return { sibling: "Blessing", enviesNobody, answer: enviesNobody ? "yes" : "no",
    allocationHash: hashText(JSON.stringify(sorted)) };
}

export const checkShareAction = {
  name: "check_share",
  description: "Check a proposed split against Blessing's own values on Blessing's own site. Input allocation lists item ids (house, land, car, shop, tools, papers, albums) for adaeze, tunde and blessing. Returns only enviesNobody yes/no and an allocation hash. Never returns values. Call this when the mediator sends a proposed split to check.",
  effect: "read",
  availability: "bridge",
  callerOrigins: ["https://alexowoade.github.io"],
  inputSchema: {
    type: "object", additionalProperties: false, required: ["allocation"],
    properties: {
      allocation: {
        type: "object", additionalProperties: false,
        required: ["adaeze", "tunde", "blessing"],
        properties: {
          adaeze: { type: "array", items: { type: "string", enum: ITEM_IDS }, maxItems: 7 },
          tunde: { type: "array", items: { type: "string", enum: ITEM_IDS }, maxItems: 7 },
          blessing: { type: "array", items: { type: "string", enum: ITEM_IDS }, maxItems: 7 },
        },
      },
    },
  },
  execute: (args) => checkShare(args.allocation),
};

export const registerCheckShare = (actions) => actions.register(checkShareAction);
