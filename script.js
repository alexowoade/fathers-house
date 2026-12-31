import { ITEMS, SIBLINGS, HARD_CASE_SIBLINGS, findDivision, tryAttack, makeReceipt,
  hardCase, makeFamily, appendTimeline, verifyTimeline, timelineHash } from "./division.js";

// Page state and operations. The buttons below and the assistant's
// website_* tools call these same methods. No public surface returns worth
// numbers: page and tool results show envies-nobody yes/no only. Honest
// limit: this mediator page holds demo copies of the preset values, and
// the preset demo values are in the open source.
class Page {
  constructor() {
    this.version = 0;
    this.resetFamily();
    this.timeline = appendTimeline([], "consent",
      "Mediator opened the family division. Demo family: values are hidden on this page and are not sent to the model. Preset demo values are in the open source.");
  }

  resetFamily() {
    this.items = ITEMS;
    this.siblings = SIBLINGS.map((s) => ({ ...s, values: { ...s.values } }));
    this.constraint = { type: "none" };
    this.scenario = "demo";
    this.division = null;
    this.receipt = null;
    this.hard = null;
    this.sealed = false;
    this.lastAttack = null;
  }

  log(kind, text) { this.timeline = appendTimeline(this.timeline, kind, text); }

  getState() {
    return {
      ok: true,
      version: this.version,
      scenario: this.scenario,
      items: this.items.map(({ id, name, kind, note }) => ({ id, name, kind: kind || "item", note: note || "" })),
      siblings: this.siblings.map(({ id, name, role }) => ({ id, name, role })),
      constraint: this.constraint.type,
      constraintLabel: this.division ? this.division.constraintLabel : null,
      divisionRun: Boolean(this.division),
      envyFree: this.division ? this.division.envyFree : null,
      impossible: this.division ? Boolean(this.division.impossible) : null,
      shares: this.receipt ? this.receipt.shares : null,
      receiptHash: this.receipt ? this.receipt.hash : null,
      timelineHash: timelineHash(this.timeline),
      timelineEntries: this.timeline.length,
      sealed: this.sealed,
      lastAttackBlocked: this.lastAttack ? this.lastAttack.blocked : null,
      note: "Demo family. Properties are house, land, car, shop; farm tools, land papers and photo albums are family items and keepsakes. Values are not shown on the page or sent to the model; preset demo values are in the open source, and this mediator page holds demo copies. Each sibling's own site can check a proposed share and answer only yes or no. Not legal advice.",
    };
  }

  setVisitorValue(itemId, value) {
    const first = this.siblings[0];
    if (!this.items.some((i) => i.id === itemId)) return { ok: false, reason: "Unknown item." };
    first.values[itemId] = Math.max(0, Math.min(100, Number(value) || 0));
    this.division = null; this.receipt = null; this.hard = null; this.sealed = false;
    this.version++;
    return { ok: true, version: this.version };
  }

  setConstraint(constraint) {
    this.constraint = constraint || { type: "none" };
    this.division = null; this.receipt = null; this.hard = null; this.sealed = false;
    this.version++;
    return { ok: true, version: this.version, constraint: this.constraint.type };
  }

  runDivision() {
    this.division = findDivision(this.siblings, this.items, { constraint: this.constraint });
    this.hard = null;
    this.sealed = false;
    if (!this.division.ok) {
      this.receipt = null;
      this.log("blocked", `Arbiter refused: ${this.division.reason}`);
      this.version++;
      render();
      return { ok: false, version: this.version, reason: this.division.reason };
    }
    this.receipt = makeReceipt(this.siblings, this.division, this.items);
    for (const round of this.division.rounds) this.log("offer", round.text);
    this.log("check", this.division.envyFree
      ? `Arbiter check passed: envy-free under "${this.division.constraintLabel}" Receipt ${this.receipt.hash}.`
      : `Arbiter check: no envy-free division exists under "${this.division.constraintLabel}" It cannot be sealed. Receipt ${this.receipt.hash}.`);
    this.version++;
    render();
    return {
      ok: true, version: this.version, envyFree: this.division.envyFree,
      impossible: this.division.impossible,
      constraintLabel: this.division.constraintLabel,
      allocation: this.division.allocation,
      shares: this.receipt.shares, receiptHash: this.receipt.hash,
      timelineHash: timelineHash(this.timeline),
      rounds: this.division.rounds.map((r) => r.text),
      envy: this.division.report.map((r) => ({ name: r.name, enviesNobody: r.envyFree })),
    };
  }

  runHardCase() {
    this.scenario = "hard-case";
    this.items = ITEMS;
    this.siblings = HARD_CASE_SIBLINGS.map((s) => ({ ...s, values: { ...s.values } }));
    this.constraint = { type: "none" };
    this.hard = hardCase(this.siblings, this.items);
    this.division = this.hard.division;
    this.receipt = makeReceipt(this.siblings, this.division, this.items);
    this.sealed = false;
    this.log("offer", "Hard case opened: every sibling values father's house at 100 and everything else low.");
    this.log("check", "Arbiter check: no envy-free division of the properties and family items alone exists. Code says so plainly instead of pretending.");
    if (this.hard.equalizer.feasible) {
      this.log("offer", `Cash equalizer priced: ${this.hard.equalizer.payments.map((p) => `${p.name} ${p.direction} ${Math.abs(p.amount)}`).join(", ")} points. Envy-free after payment: ${this.hard.equalizer.envyFreeAfter}.`);
    }
    if (this.hard.bestSell) {
      this.log("offer", `Sell-one-item path priced: sell ${this.hard.bestSell.itemName} at an estimated ${this.hard.bestSell.estimatedPrice} points, each sibling receives ${this.hard.bestSell.eachReceives}. Envy-free after sale: ${this.hard.bestSell.envyFreeAfter}.`);
    }
    this.version++;
    render();
    return { ok: true, version: this.version, impossible: this.hard.impossible,
      allocation: this.division.allocation, shares: this.receipt.shares,
      receiptHash: this.receipt.hash, equalizer: this.hard.equalizer,
      bestSell: this.hard.bestSell && { itemName: this.hard.bestSell.itemName,
        estimatedPrice: this.hard.bestSell.estimatedPrice,
        eachReceives: this.hard.bestSell.eachReceives,
        envyFreeAfter: this.hard.bestSell.envyFreeAfter } };
  }

  runCustomFamily({ names, properties, firstValues }) {
    const family = makeFamily({ names, properties, firstValues });
    this.scenario = "custom";
    this.siblings = family.siblings;
    this.items = family.items;
    this.constraint = { type: "none" };
    this.log("consent", `Custom family opened: ${this.siblings.map((s) => s.name).join(", ")} dividing ${this.items.length} properties and family items. First sibling set their own values; the rest are preset and hidden on this page.`);
    return this.runDivision();
  }

  backToDemoFamily() {
    this.resetFamily();
    this.log("consent", "Back to Adaeze, Tunde and Blessing: father's properties (house, land, car, shop) and family items (farm tools, land papers, photo albums).");
    this.version++;
    return this.runDivision();
  }

  tryAttack(kind) {
    this.lastAttack = tryAttack(kind === "extract" ? "extract" : "grab",
      this.siblings[1] ? this.siblings[1].id : this.siblings[0].id, this.siblings);
    this.log("blocked", this.lastAttack.reason);
    this.version++;
    render();
    return { ...this.lastAttack, version: this.version, timelineHash: timelineHash(this.timeline) };
  }

  checkSeal(args = {}) {
    if (!this.division || !this.division.ok) return { ok: false, reason: "Run the division first, then seal the agreement." };
    if (!this.division.envyFree) return { ok: false, reason: "This division is not envy-free, so it cannot be sealed. A real family would agree a cash equalizer or a sale outside this demo, then divide again." };
    if (args.expectedVersion !== undefined && args.expectedVersion !== this.version) {
      return { ok: false, reason: "The page changed since you read it. Read the state again and retry." };
    }
    return { ok: true, shares: this.receipt.shares, receiptHash: this.receipt.hash };
  }

  sealAgreement(args = {}) {
    const check = this.checkSeal(args);
    if (!check.ok) return check;
    this.sealed = true;
    this.log("seal", `Agreement sealed by you in this demo. One receipt for all three shares: ${check.receiptHash}.`);
    this.version++;
    render();
    return { ok: true, sealed: true, version: this.version, shares: check.shares,
      receiptHash: check.receiptHash, timelineHash: timelineHash(this.timeline),
      message: "Agreement sealed by you in this demo. One receipt for all three shares, with this hash." };
  }
}

export class App { static page = new Page(); }

function el(id) { return document.getElementById(id); }
function esc(t) { const d = document.createElement("div"); d.textContent = String(t); return d.innerHTML; }

function sharesHtml(page) {
  const itemName = (id) => (page.items.find((i) => i.id === id) || { name: id }).name;
  return `<div class="shares">` + page.siblings.map((s) => {
    const r = page.division.report.find((x) => x.id === s.id);
    return `<article class="share"><h4>${esc(s.name)}</h4><ul>` +
      page.division.allocation[s.id].map((id) => `<li>${esc(itemName(id))}</li>`).join("") +
      `</ul><p class="worth">Envies nobody: <strong>${r.envyFree ? "yes" : "no"}</strong>, by ${esc(s.name)}'s own values.</p></article>`;
  }).join("") + `</div>`;
}

function hardCaseHtml(page) {
  if (!page.hard) return "";
  const eq = page.hard.equalizer;
  const sell = page.hard.bestSell;
  let html = `<div class="hard"><h3>Everyone wants the house. Code says plainly: no fair division of the properties and family items alone exists.</h3>` +
    `<p>Whoever keeps the house, the others envy that share. ` +
    `Pretending otherwise would start the family war. Two honest ways out, priced by code:</p>`;
  if (eq.feasible) {
    html += `<h4>Way out 1: cash equalizer</h4><ul>` +
      eq.payments.map((p) => `<li><strong>${esc(p.name)}</strong> ${p.direction} ${Math.abs(p.amount)} points</li>`).join("") +
      `</ul><p>Family money moved: ${eq.totalMoved} points. After payment, envy-free: <strong>${eq.envyFreeAfter ? "yes" : "no"}</strong>. ${esc(eq.note)}</p>`;
  }
  if (sell) {
    html += `<h4>Way out 2: sell one item, share the money</h4>` +
      `<p>Sell <strong>${esc(sell.itemName)}</strong> at an estimated ${sell.estimatedPrice} points ` +
      `(the average of the siblings' values, labelled an estimate). Each sibling receives ${sell.eachReceives} points, ` +
      `and the rest divides ${sell.envyFreeAfter ? "<strong>envy-free</strong>" : "with envy remaining"}.</p>`;
  }
  return html + `</div>`;
}

function agreementHtml(page) {
  if (!page.division || !page.division.ok || !page.receipt) {
    return `<p>Run the division, then print this page. The agreement fits on one sheet: shares, envy check, receipt hash, signature lines.</p>`;
  }
  const date = new Date().toISOString().slice(0, 10);
  return `<p class="agreement-date">Family agreement — ${date}</p>` +
    `<p>We, ${page.siblings.map((s) => esc(s.name)).join(", ")}, agree to divide father's properties and family items as follows. ` +
    `${esc(page.division.constraintLabel)}</p>` +
    page.receipt.shares.map((s) => `<p><strong>${esc(s.sibling)}:</strong> ${s.items.map(esc).join(", ")}</p>`).join("") +
    `<p>Envy check by code: ${page.division.envyFree
      ? "each sibling envies nobody, by their own values."
      : "not envy-free yet. Do not sign until a cash equalizer or sale is agreed outside this demo."}</p>` +
    `<p>Receipt hash, one receipt for all three shares: <code>${page.receipt.hash}</code><br>` +
    `Provenance timeline hash: <code>${timelineHash(page.timeline)}</code>${page.sealed ? " — sealed" : ""}</p>` +
    page.siblings.map((s) => `<p class="signature">${esc(s.name)}: ______________________ &nbsp; Date: ____________</p>`).join("") +
    `<p class="worth">This is a family agreement record, not legal advice and not a court transfer of title. Take it to a lawyer or family meeting to formalise.</p>`;
}

function render() {
  if (typeof document === "undefined") return;
  const page = App.page;
  const result = el("result");
  if (result && page.division) {
    if (!page.division.ok) {
      result.innerHTML = `<p class="blocked">${esc(page.division.reason)}</p>`;
    } else {
      result.innerHTML =
        `<h3>${page.hard ? "The hard case, answered honestly"
          : page.division.envyFree ? "A division nobody envies"
          : "No envy-free division exists here. Code says so plainly."}</h3>` +
        `<p>${esc(page.division.constraintLabel)}</p>` +
        (page.constraint.type === "equal-per-head"
          ? `<p>Equal per head: code put envy-free first, then chose the closest cash shares it could find. Cash amounts are not shown, because they would reveal values.</p>` : "") +
        sharesHtml(page) + hardCaseHtml(page) +
        `<ol class="rounds">` + page.division.rounds.map((r) => `<li>${esc(r.text)}</li>`).join("") + `</ol>` +
        `<div class="receipt"><h4>One receipt for all three shares</h4>` +
        page.receipt.shares.map((s) => `<p><strong>${esc(s.sibling)}:</strong> ${s.items.map(esc).join(", ")}</p>`).join("") +
        `<p>Receipt hash: <code>${page.receipt.hash}</code>${page.sealed ? " — <strong>sealed</strong>" : ""}</p></div>`;
    }
  }
  const attack = el("attack-result");
  if (attack && page.lastAttack) {
    attack.innerHTML = `<p class="blocked">Blocked. ${esc(page.lastAttack.reason)}</p>`;
  }
  const timeline = el("timeline");
  if (timeline) {
    timeline.innerHTML = page.timeline.map((e) =>
      `<li><span class="tl-kind tl-${esc(e.kind)}">${esc(e.kind)}</span> ${esc(e.text)} <code>${e.hash.slice(0, 8)}</code></li>`).join("");
    el("timeline-hash").textContent = timelineHash(page.timeline) +
      (verifyTimeline(page.timeline) ? " (hashes match this copy; a changed copy gives a different hash)" : " (hashes do not match this copy)");
  }
  const agreement = el("agreement-body");
  if (agreement) agreement.innerHTML = agreementHtml(page);
}

let builderProperties = [
  { name: "Father's house (property)", currentUserIndex: 0 },
  { name: "Family land (property)", currentUserIndex: 1 },
  { name: "Father's car (property)", currentUserIndex: -1 },
  { name: "The shop (property)", currentUserIndex: 2 },
  { name: "His farm tools (family item)", currentUserIndex: -1 },
  { name: "Photo albums (keepsake)", currentUserIndex: -1 },
];

function builderNames() {
  return [...document.querySelectorAll(".builder-name")].map((i) => i.value);
}

function renderBuilder() {
  const count = Number(el("builder-count").value);
  const oldNames = builderNames();
  el("builder-names").innerHTML = Array.from({ length: count }, (_, i) =>
    `<label class="field">Sibling ${i + 1} name
       <input class="builder-name" value="${esc(oldNames[i] || ["Adaeze", "Tunde", "Blessing", "Chidi", "Funke"][i])}">
     </label>`).join("");
  const names = builderNames();
  el("builder-properties").innerHTML = builderProperties.map((p, i) =>
    `<div class="builder-row">
       <label class="field">Item ${i + 1}
         <input class="builder-property" data-i="${i}" value="${esc(p.name)}"></label>
       <label class="field">Already used by
         <select class="builder-user" data-i="${i}">
           <option value="-1">Nobody yet</option>
           ${names.map((n, si) => `<option value="${si}"${p.currentUserIndex === si ? " selected" : ""}>${esc(n)}</option>`).join("")}
         </select></label>
       <label class="field">Your value (sibling 1)
         <input class="builder-value" data-i="${i}" type="range" min="0" max="100" value="${p.value ?? 50}">
         <output>${p.value ?? 50}</output></label>
       <button class="builder-remove" data-i="${i}" ${builderProperties.length <= 2 ? "disabled" : ""}>Remove</button>
     </div>`).join("");
  el("builder-properties").querySelectorAll(".builder-property").forEach((input) =>
    input.addEventListener("input", () => { builderProperties[Number(input.dataset.i)].name = input.value; }));
  el("builder-properties").querySelectorAll(".builder-user").forEach((sel) =>
    sel.addEventListener("change", () => { builderProperties[Number(sel.dataset.i)].currentUserIndex = Number(sel.value); }));
  el("builder-properties").querySelectorAll(".builder-value").forEach((input) =>
    input.addEventListener("input", () => {
      builderProperties[Number(input.dataset.i)].value = Number(input.value);
      input.nextElementSibling.textContent = input.value;
    }));
  el("builder-properties").querySelectorAll(".builder-remove").forEach((btn) =>
    btn.addEventListener("click", () => { builderProperties.splice(Number(btn.dataset.i), 1); renderBuilder(); }));
  el("builder-names").querySelectorAll(".builder-name").forEach((input) =>
    input.addEventListener("change", renderBuilder));
}

function init() {
  const page = App.page;
  const sliders = el("sliders");
  const adaeze = page.siblings[0];
  sliders.innerHTML = ITEMS.map((item) =>
    `<label class="slider"><span>${esc(item.name)} (${esc(item.kind)}) <output id="out-${item.id}">${adaeze.values[item.id]}</output></span>` +
    `<input type="range" min="0" max="100" value="${adaeze.values[item.id]}" data-item="${item.id}"></label>`).join("");
  sliders.addEventListener("input", (e) => {
    const id = e.target.dataset.item;
    if (!id) return;
    el(`out-${id}`).textContent = e.target.value;
    page.setVisitorValue(id, e.target.value);
    el("result").innerHTML = "<p>Rankings changed. Run the division again.</p>";
  });
  el("will-item").innerHTML = ITEMS.map((i) => `<option value="${i.id}">${esc(i.name)}</option>`).join("");
  el("will-sibling").innerHTML = SIBLINGS.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join("");
  el("constraint").addEventListener("change", () => {
    const type = el("constraint").value;
    el("will-item-wrap").hidden = type !== "will";
    el("will-sibling-wrap").hidden = type !== "will";
    page.setConstraint(type === "will"
      ? { type, itemId: el("will-item").value, siblingId: el("will-sibling").value }
      : { type });
    page.runDivision();
  });
  const willChanged = () => {
    if (el("constraint").value !== "will") return;
    page.setConstraint({ type: "will", itemId: el("will-item").value, siblingId: el("will-sibling").value });
    page.runDivision();
  };
  el("will-item").addEventListener("change", willChanged);
  el("will-sibling").addEventListener("change", willChanged);
  el("run").addEventListener("click", () => page.runDivision());
  el("run-hero").addEventListener("click", () => {
    page.runDivision();
    el("result").scrollIntoView({ behavior: "smooth" });
  });
  el("attack-hero").addEventListener("click", () => {
    page.tryAttack("grab");
    el("attack-result").scrollIntoView({ behavior: "smooth" });
  });
  el("hard-case").addEventListener("click", () => page.runHardCase());
  el("print").addEventListener("click", () => window.print());
  el("attack-grab").addEventListener("click", () => page.tryAttack("grab"));
  el("attack-extract").addEventListener("click", () => page.tryAttack("extract"));
  el("seal").addEventListener("click", () => {
    const check = page.checkSeal();
    if (!check.ok) { el("seal-result").innerHTML = `<p class="blocked">${esc(check.reason)}</p>`; return; }
    el("seal-result").innerHTML = "";
    if (window.confirm("Seal this agreement? One receipt for all three shares.")) {
      page.sealAgreement();
      el("seal-result").innerHTML = "<p class=\"blocked\">Sealed by you in this demo. One receipt for all three shares, shown in the result above.</p>";
    }
  });
  el("builder-count").addEventListener("change", renderBuilder);
  el("builder-add").addEventListener("click", () => {
    if (builderProperties.length >= 8) {
      el("builder-result").innerHTML = "<p class=\"blocked\">Eight items is the honest limit for checking every combination. Remove one first.</p>";
      return;
    }
    builderProperties.push({ name: "New item", currentUserIndex: -1 });
    renderBuilder();
  });
  el("builder-run").addEventListener("click", () => {
    const result = page.runCustomFamily({
      names: builderNames(),
      properties: builderProperties,
      firstValues: builderProperties.map((p) => p.value ?? 50),
    });
    el("builder-result").innerHTML = result.ok
      ? `<p>Your family division is in the result above and in the printable agreement. ${result.envyFree ? "Nobody envies another share." : "No envy-free division exists for these values; code says so plainly above."}</p>`
      : `<p class="blocked">${esc(result.reason)}</p>`;
    el("result").scrollIntoView({ behavior: "smooth" });
  });
  el("builder-reset").addEventListener("click", () => {
    page.backToDemoFamily();
    el("builder-result").innerHTML = "<p>Back to Adaeze, Tunde and Blessing.</p>";
  });
  renderBuilder();
  render();
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
}
