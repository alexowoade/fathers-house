# Father's House

Father left no will. Three siblings. One father's properties. No family war.

Adaeze, Tunde and Blessing divide their father's **properties** — house,
land, car and shop — and the **family items**: his farm tools, the land papers
and the photo albums (keepsakes, never called properties). What each sibling
already uses counts: Adaeze lives in the house, Tunde farms the land,
Blessing trades from the shop and uses the car for shop deliveries. Each privately ranks everything by money +
memory value; rankings stay sealed in the browser and are never shown to
other siblings or sent to the model. Agents negotiate swaps, deterministic
code checks the division is envy-free by each sibling's own values,
grab/extract attacks are blocked on screen, and every sibling holds the
same receipt hash.

Open Agentic Web Challenge entry. Registered solo 25 Dec 2026. Demo family,
not legal advice, not a will.

## Depth pack (all zero-key, deterministic where binding)

1. **Hard case** — everyone wants the house. Code reports plainly that no
   envy-free division of the properties and family items alone exists, then
   prices two ways out: a cash equalizer (family-internal payments, sum
   zero, envy-free after payment, amounts in ranking points) and
   sell-one-item (estimated price = average sibling value, labelled an
   estimate, money split equally, rest re-checked).
2. **Your own family** — 2–5 siblings, add/remove items, mark who already
   uses each one (+15 current-use bonus, explained), set sibling 1's
   values; others stay preset and sealed. Search guard refuses combinations
   it cannot check honestly (limit 250,000; 5 siblings × 7 items passes).
3. **Family rules** — no rule / customary eldest keeps the house / father's
   will fixes one item to a named sibling / equal-per-head cash target.
   Fixed items are always respected; impossibility under a rule is reported
   plainly, never hidden.
4. **Printable family agreement** — one sheet: shares, envy check, receipt
   hash, timeline hash, signature lines, not-legal-advice line.
5. **Provenance timeline** — ordered hash-chained log of consents, offers,
   checks, blocked attacks and the seal. Tampering breaks the chain;
   `verifyTimeline` catches it.
6. **Sibling origins** — `siblings/adaeze/`, `siblings/tunde/`,
   `siblings/blessing/` are each a standalone origin root: own page,
   `style.css`, `site.js` assistant mount, copied `runtime/`, manifest,
   built network JSON, bridge (shares no actions) and `.well-known/`.
   Rankings stay on that page. Planned live origins (Cloudflare Pages):
   https://fathers-adaeze.pages.dev , https://fathers-tunde.pages.dev ,
   https://fathers-blessing.pages.dev . The mediator
   (https://alexowoade.github.io/fathers-house/) lists the three sibling
   network URLs as partner tools with `link_labels`, lists their origins in
   `allowed_peers`, and asks only after the visitor agrees on a consent
   card; only request text crosses. Each sibling manifest allows the
   mediator origin https://alexowoade.github.io . **Deploy step, honestly
   pending:** until the three Pages projects are deployed, no live
   cross-origin call is claimed.
7. **Reusable arbiter** — `division.js` is a dependency-free ES module any
   agentic site can embed (below).

## Reusable arbiter (`division.js`)

```js
import { findDivision, hardCase, cashEqualizer, sellOneItemOptions,
  makeFamily, applyCurrentUse, appendTimeline, verifyTimeline,
  makeReceipt, tryAttack } from "./division.js";

const division = findDivision(siblings, items, { constraint: { type: "eldest-house" } });
// division.envyFree, division.impossible, division.allocation, division.report
const hard = hardCase();           // honest impossibility + priced ways out
const family = makeFamily({ names, properties, firstValues });
```

Siblings are `{id, name, values: {itemId: 0..100}}`; items are
`{id, name, kind, currentUserId?}`. No model decides any split. Raw values
never need to leave the caller's browser.

## Run locally

```shell
node ~/workspace/agentic-web/skills/agentify-website/scripts/serve_site.mjs ~/workspace/fathers-house --port 8080
```

Open http://127.0.0.1:8080/ — the whole depth pack works with no AI key.
The assistant needs the visitor's own key (Connect with Otari, default model
`alibaba/qwen3.8-flash`, or another provider in AI model settings).

## Build and check

```shell
cd ~/workspace/fathers-house
node ~/workspace/agentic-web/skills/agentify-website/scripts/build_network.mjs fathers_house.hocon --manifest agent-manifest.json
node ~/workspace/agentic-web/skills/agentify-website/scripts/build_network.mjs fathers_house.hocon --manifest agent-manifest.json --check
for s in adaeze tunde blessing; do
  (cd siblings/$s && node ~/workspace/agentic-web/skills/agentify-website/scripts/build_network.mjs $s.hocon --manifest agent-manifest.json --check)
done
node --test "tests/*.test.mjs"
node ~/workspace/agentic-web/conformance/check_site.mjs https://YOUR-SITE.example/
```

## Network and actions

Agents: `mediator` (front), `adaeze_agent`, `tunde_agent`, `blessing_agent`,
`arbiter_agent`. Plain delegation, no demo mode.

Actions: `get_state` (read, no rankings), `run_division` (write),
`try_attack` (write, returns blocked), `seal_agreement` (irreversible,
confirmation dialog, refused unless envy-free).

Network URL: `https://alexowoade.github.io/fathers-house/fathers_house`
Sibling network URLs once deployed: `https://fathers-adaeze.pages.dev/adaeze`,
`https://fathers-tunde.pages.dev/tunde`, `https://fathers-blessing.pages.dev/blessing`

## Hosting

Any static HTTPS host. Serve `agent-manifest.json`, `fathers_house.network.json`,
`agent-mcp.json`, `.well-known/*` and `bridge/*` with
`Access-Control-Allow-Origin: *` so other agent sites can call the network.
Keep third-party scripts off the page: the visitor's key lives in their browser.
Sibling origins on Cloudflare Pages, one project each, connected to the
same GitHub repo `alexowoade/fathers-house`, branch `main`, **no build
command**, output directory = root directory:

| Project | Root directory | Live URL |
|---|---|---|
| `fathers-adaeze` | `siblings/adaeze` | https://fathers-adaeze.pages.dev |
| `fathers-tunde` | `siblings/tunde` | https://fathers-tunde.pages.dev |
| `fathers-blessing` | `siblings/blessing` | https://fathers-blessing.pages.dev |

Mediator stays on GitHub Pages: https://alexowoade.github.io/fathers-house/
After deploy, run the conformance check on each sibling URL and one live
consent-card call from the mediator chat.

## Gates

Done: idea locked, v1 + depth pack built, tests 17/17, registered solo
on Devpost (25 Dec 2026), page checked on Alex's PC, GitHub repo
alexowoade/fathers-house pushed, mediator live on GitHub Pages,
conformance PASS on the mediator URL, sibling folders standalone
origin roots wired as partner networks.

Still to do:

- Deploy the three sibling Cloudflare Pages projects (above), then
  conformance + live consent-card check per sibling.
- Otari credit check / real-model request.
- Devpost draft with GitHub + live links, screenshots.
- Video under 2 minutes with Alex explaining on camera.
- Submit 10 Jan 2027, then freeze.
