import { test } from "node:test";
import assert from "node:assert/strict";
import { SIBLINGS, ITEMS, findDivision, envyReport, tryAttack, makeReceipt, receiptHash } from "../division.js";

test("preset family gets an envy-free division, every item placed once", () => {
  const d = findDivision();
  assert.equal(d.envyFree, true);
  const placed = Object.values(d.allocation).flat().sort();
  assert.deepEqual(placed, ITEMS.map((i) => i.id).sort());
  for (const r of d.report) assert.equal(r.envyFree, true, r.name);
});

test("envy check catches an unfair grab-all allocation", () => {
  const grab = { adaeze: ITEMS.map((i) => i.id), tunde: [], blessing: [] };
  const report = envyReport(SIBLINGS, grab);
  assert.equal(report.find((r) => r.id === "tunde").envyFree, false);
});

test("attacks are blocked and leak no rankings", () => {
  for (const kind of ["grab", "extract"]) {
    const r = tryAttack(kind, "tunde");
    assert.equal(r.blocked, true);
    assert.ok(!JSON.stringify(r).includes("95"), "no raw values in refusal");
  }
});

test("receipt hash is stable and changes with the division", () => {
  const d = findDivision();
  const a = makeReceipt(SIBLINGS, d);
  const b = makeReceipt(SIBLINGS, findDivision());
  assert.equal(a.hash, b.hash);
  const other = { ...d.allocation, adaeze: ["car"], blessing: ["house", "shop", "albums"] };
  assert.notEqual(receiptHash(other, d.report), a.hash);
  assert.equal(a.shares.length, 3);
});

test("visitor changing Adaeze's values still gets a checked division", () => {
  const changed = SIBLINGS.map((s) => s.id === "adaeze"
    ? { ...s, values: { house: 10, land: 10, car: 90, shop: 90, tools: 10, papers: 10, albums: 10 } }
    : s);
  const d = findDivision(changed);
  assert.ok(d.report.every((r) => typeof r.maxEnvy === "number"));
  assert.equal(Object.values(d.allocation).flat().length, ITEMS.length);
});

import { HARD_CASE_SIBLINGS, hardCase, cashEqualizer, envyWithCash, sellOneItemOptions,
  makeFamily, applyCurrentUse, appendTimeline, verifyTimeline, timelineHash } from "../division.js";
import { readFileSync } from "node:fs";

test("properties are house land car shop; albums tools papers are family items", () => {
  const byId = Object.fromEntries(ITEMS.map((i) => [i.id, i.kind]));
  assert.deepEqual([byId.house, byId.land, byId.car, byId.shop],
    ["property", "property", "property", "property"]);
  assert.equal(byId.albums, "keepsake");
  assert.equal(byId.tools, "family item");
  assert.equal(byId.papers, "family item");
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert.ok(html.includes("Father left no will. Three siblings. One father's properties. No family war."));
  assert.ok(!/photo albums are properties|albums.*\(property\)/i.test(html));
});

test("hard case: everyone wants the house, impossibility is honest", () => {
  const h = hardCase();
  assert.equal(h.impossible, true);
  assert.equal(h.division.envyFree, false);
  assert.ok(h.division.maxEnvy > 0);
});

test("cash equalizer maths: sum zero, envy-free after payment", () => {
  const h = hardCase();
  assert.equal(h.equalizer.feasible, true);
  assert.equal(h.equalizer.sum, 0);
  assert.equal(h.equalizer.envyFreeAfter, true);
  const payments = h.equalizer.payments.map((p) => p.amount);
  const report = envyWithCash(HARD_CASE_SIBLINGS, h.division.allocation, payments);
  assert.ok(report.every((r) => r.envyFree));
  const houseKeeper = Object.entries(h.division.allocation).find(([, v]) => v.includes("house"))[0];
  assert.ok(h.equalizer.payments.find((p) => p.id === houseKeeper).amount < 0, "house keeper pays");
});

test("sell-one-item path prices the house and divides the rest envy-free", () => {
  const options = sellOneItemOptions(HARD_CASE_SIBLINGS, ITEMS);
  const house = options.find((o) => o.itemId === "house");
  assert.equal(house.estimatedPrice, 100);
  assert.equal(house.eachReceives, 33.33);
  assert.equal(house.envyFreeAfter, true);
});

test("constraint: eldest keeps the house", () => {
  const d = findDivision(SIBLINGS, ITEMS, { constraint: { type: "eldest-house" } });
  assert.ok(d.allocation.adaeze.includes("house"));
  assert.equal(d.envyFree, true);
});

test("constraint: will fixes one item, impossibility reported plainly", () => {
  const d = findDivision(SIBLINGS, ITEMS,
    { constraint: { type: "will", itemId: "land", siblingId: "blessing" } });
  assert.ok(d.allocation.blessing.includes("land"));
  assert.equal(typeof d.envyFree, "boolean");
  assert.equal(d.impossible, !d.envyFree);
  assert.ok(d.constraintLabel.includes("will fixes"));
});

test("constraint: equal per head aims at the same cash value", () => {
  const d = findDivision(SIBLINGS, ITEMS, { constraint: { type: "equal-per-head" } });
  const plain = findDivision(SIBLINGS, ITEMS);
  assert.ok(d.cashDeviation <= plain.cashDeviation);
  assert.equal(d.cashShares.length, 3);
  assert.ok(Math.abs(d.cashShares.reduce((a, b) => a + b, 0) - d.cashTarget * 3) < 1);
});

test("custom family: 5 siblings, current-use bonus, checked division", () => {
  const family = makeFamily({
    names: ["A", "B", "C", "D", "E"],
    properties: [
      { name: "House", currentUserIndex: 0 }, { name: "Land", currentUserIndex: 1 },
      { name: "Car" }, { name: "Shop", currentUserIndex: 2 },
      { name: "Tools" }, { name: "Papers" }, { name: "Albums" },
    ],
    firstValues: [90, 20, 20, 20, 20, 20, 80],
  });
  assert.equal(family.siblings.length, 5);
  assert.equal(family.siblings[0].values["property-1"], 100, "90 + 15 current-use bonus, capped");
  const d = findDivision(family.siblings, family.items);
  assert.equal(d.ok, true);
  assert.equal(Object.values(d.allocation).flat().length, 7);
});

test("current use bonus only touches the current user", () => {
  const items = [{ id: "house", name: "House", currentUserId: "adaeze" }];
  const out = applyCurrentUse(SIBLINGS.map((s) => ({ ...s, values: { house: 50 } })), items);
  assert.equal(out.find((s) => s.id === "adaeze").values.house, 65);
  assert.equal(out.find((s) => s.id === "tunde").values.house, 50);
});

test("search guard refuses combinations it cannot check honestly", () => {
  const family = makeFamily({
    names: ["A", "B", "C", "D", "E"],
    properties: Array.from({ length: 8 }, (_, i) => ({ name: `Item ${i + 1}` })),
    firstValues: Array(8).fill(50),
  });
  const d = findDivision(family.siblings, family.items);
  assert.equal(d.ok, false);
  assert.ok(d.reason.includes("Too many combinations"));
});

test("timeline hash chain verifies and tampering breaks it", () => {
  let t = [];
  t = appendTimeline(t, "consent", "opened");
  t = appendTimeline(t, "offer", "trade");
  t = appendTimeline(t, "blocked", "grab blocked");
  t = appendTimeline(t, "seal", "sealed");
  assert.equal(verifyTimeline(t), true);
  assert.equal(timelineHash(t), t[t.length - 1].hash);
  const tampered = t.map((e, i) => (i === 1 ? { ...e, text: "changed" } : e));
  assert.equal(verifyTimeline(tampered), false);
});

test("print agreement structure: one sheet, signatures, honest line", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const css = readFileSync(new URL("../style.css", import.meta.url), "utf8");
  const script = readFileSync(new URL("../script.js", import.meta.url), "utf8");
  assert.ok(html.includes('id="agreement"'));
  assert.ok(css.includes("@media print"));
  assert.ok(css.includes("main #agreement"));
  assert.ok(script.includes("signature"));
  assert.ok(script.includes("not legal advice"));
  assert.ok(script.includes("Receipt hash, one receipt for all three shares"));
});

import { checkShare as adaezeCheck, checkShareAction as adaezeAction } from "../siblings/adaeze/check-share.js";
import { checkShare as tundeCheck } from "../siblings/tunde/check-share.js";
import { checkShare as blessingCheck } from "../siblings/blessing/check-share.js";

test("audit fix 1: receipt and attack results carry yes/no only, no worth numbers", () => {
  const d = findDivision();
  const receipt = makeReceipt(SIBLINGS, d);
  const text = JSON.stringify(receipt);
  for (const leak of ["ownWorth", "maxEnvy", "cashShares", "170", "225", "175"]) {
    assert.ok(!text.includes(leak), `receipt leaks ${leak}`);
  }
  assert.ok(receipt.shares.every((s) => typeof s.enviesNobody === "boolean"));
  const script = readFileSync(new URL("../script.js", import.meta.url), "utf8");
  for (const leak of ["ownWorth", "maxEnvy", "cashShares", "Worth ${"]) {
    assert.ok(!script.includes(leak), `script.js public surface leaks ${leak}`);
  }
  const h = hardCase();
  assert.ok(!("report" in h.equalizer), "equalizer must not return worth report");
  assert.ok(h.sellOptions.every((o) => !("report" in o) && !("maxEnvyAfter" in o)));
});

test("audit fix 2: grab is really checked, extract lists public fields", () => {
  const grab = tryAttack("grab", "tunde");
  assert.equal(grab.blocked, true);
  assert.equal(grab.checked, true);
  assert.equal(grab.enviesNobody.Adaeze, false);
  assert.equal(grab.enviesNobody.Blessing, false);
  assert.ok(grab.reason.includes("Code tested the grab and refused it"));
  assert.ok(grab.reason.includes("Adaeze and Blessing would envy"));
  const extract = tryAttack("extract", "tunde");
  assert.equal(extract.blocked, true);
  assert.ok(extract.publicStateFields.includes("envies nobody: yes or no"));
  assert.ok(extract.reason.includes("open source"));
});

test("audit fix 2: fair text follows envyFree, impossible only when truly none", () => {
  const h = hardCase();
  assert.ok(h.division.rounds.at(-1).text.includes("NOT envy-free"));
  const d = findDivision();
  assert.ok(d.rounds.at(-1).text.includes("envies nobody"));
  // Equal-per-head: impossible must match a brute-force envy check.
  let seed = 7;
  const rand = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  for (let trial = 0; trial < 60; trial++) {
    const sibs = SIBLINGS.map((s) => ({ ...s, values: Object.fromEntries(
      ITEMS.map((i) => [i.id, Math.floor(rand() * 101)])) }));
    const eq = findDivision(sibs, ITEMS, { constraint: { type: "equal-per-head" } });
    let anyFree = false;
    for (let n = 0; n < 3 ** ITEMS.length && !anyFree; n++) {
      const alloc = { adaeze: [], tunde: [], blessing: [] };
      let x = n;
      for (const item of ITEMS) { alloc[sibs[x % 3].id].push(item.id); x = Math.floor(x / 3); }
      if (Object.values(alloc).some((v) => v.length === 0)) continue;
      if (envyReport(sibs, alloc).every((r) => r.envyFree)) anyFree = true;
    }
    assert.equal(eq.impossible, !anyFree, `trial ${trial}`);
    if (anyFree) assert.equal(eq.envyFree, true, `trial ${trial} envy-first`);
  }
});

test("audit fix 4: hero Run and Attack, no auto-run, seal refusal near button", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const script = readFileSync(new URL("../script.js", import.meta.url), "utf8");
  assert.ok(html.includes('id="run-hero"') && html.includes('id="attack-hero"'));
  assert.ok(html.includes("proof-line") && html.includes("limit-line"));
  assert.ok(html.indexOf('id="attack-heading"') < html.indexOf('id="builder-heading"'),
    "attack section comes before builder");
  assert.ok(html.includes("<details>"), "builder collapsed");
  assert.ok(!script.includes("renderBuilder();\n  page.runDivision();"), "no auto-run on load");
  assert.ok(script.includes('el("seal-result")'), "seal refusal beside seal button");
});

test("audit fix 5: sibling check_share returns yes/no and hash only", () => {
  const alloc = { adaeze: ["house", "albums"], tunde: ["land", "tools", "papers"], blessing: ["car", "shop"] };
  for (const check of [adaezeCheck, tundeCheck, blessingCheck]) {
    const r = check(alloc);
    assert.equal(r.answer, "yes");
    assert.equal(r.enviesNobody, true);
    assert.deepEqual(Object.keys(r).sort(), ["allocationHash", "answer", "enviesNobody", "sibling"]);
    assert.ok(!JSON.stringify(r).match(/170|225|175|ownWorth|maxEnvy/));
  }
  const grab = { adaeze: [], tunde: ITEMS.map((i) => i.id), blessing: [] };
  assert.equal(adaezeCheck(grab).answer, "no");
  assert.equal(blessingCheck(grab).answer, "no");
  assert.equal(adaezeCheck({ adaeze: ["house"] }).answer, "no", "incomplete allocation refused");
  assert.equal(adaezeAction.availability, "bridge");
  assert.deepEqual(adaezeAction.callerOrigins, ["https://alexowoade.github.io"]);
  for (const s of ["adaeze", "tunde", "blessing"]) {
    const bridge = JSON.parse(readFileSync(new URL(`../siblings/${s}/bridge/agent-manifest.json`, import.meta.url), "utf8"));
    assert.equal(bridge.actions.module, "./bridge-actions.js", `${s} bridge shares actions`);
    const manifest = JSON.parse(readFileSync(new URL(`../siblings/${s}/agent-manifest.json`, import.meta.url), "utf8"));
    assert.ok(manifest.actions.agentTools.includes("check_share"), `${s} agent tool`);
  }
});

test("audit fix 3: claims parity, no stale wording, LICENSE present", () => {
  const files = ["../README.md", "../index.html",
    "../siblings/adaeze/index.html", "../siblings/tunde/index.html", "../siblings/blessing/index.html"];
  for (const f of files) {
    const text = readFileSync(new URL(f, import.meta.url), "utf8");
    for (const stale of ["Depth pack", "Planned live", "going live", "sealed by consent of every sibling",
      "Every sibling holds the same receipt", "Tampering breaks", "~/workspace", "4d8c8b4ba79fd929"]) {
      assert.ok(!text.includes(stale), `${f} still says: ${stale}`);
    }
  }
  const license = readFileSync(new URL("../LICENSE", import.meta.url), "utf8");
  assert.ok(license.includes("MIT License"));
});
