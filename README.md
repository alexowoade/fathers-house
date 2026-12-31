# Father's House

Father left no will. Three siblings. One father's properties. No family war.

Before the family fights over father's house, each child's own site can say:
this share is fair to me.

Adaeze, Tunde and Blessing divide their father's **properties**: house,
land, car and shop, and the **family items**: his farm tools, the land papers
and the photo albums (keepsakes, never called properties). What each sibling
already uses counts: Adaeze lives in the house, Tunde farms the land,
Blessing trades from the shop and uses the car for shop deliveries. Each
privately ranks everything by money and memory value. The mediator proposes
a split, deterministic code checks it is envy-free by each sibling's own
values, and each sibling's own site can check its share and answer only yes
or no. Grab and extract attacks are checked by code and refused on screen.
One receipt covers all three shares.

Live: mediator https://alexowoade.github.io/fathers-house/ and sibling
origins https://fathers-adaeze.pages.dev/ , https://fathers-tunde.pages.dev/
and https://fathers-blessing.pages.dev/ . All four origins pass Stage 1
conformance. Open Agentic Web Challenge entry. Demo family, not legal
advice, not a will. If a will exists, will and law come first.

Honest limits: values are not shown on the page or sent to the model; page
and tool results show envies-nobody yes/no only, never worth numbers.
Preset demo values are in the open source (`division.js` and each sibling's
`check-share.js`), and the mediator page holds demo copies, so this demo
does not prove a real family keeping values only at home. Sealing is done
by the visitor in this demo. The timeline hash shows a changed copy gives
a different hash; there is no signature, so it does not prove who wrote
the original.

## What it does (zero-key, deterministic where binding)

1. **Run the division** in one tap, no AI key. Code searches every division,
   envy-free first in every mode including equal-per-head, so "no envy-free
   division exists" is only claimed after a full envy-first search.
2. **Sibling check** (`check_share`): each sibling origin holds that
   sibling's demo values and checks a proposed split (item ids for adaeze,
   tunde, blessing), returning only envies-nobody yes/no and an allocation
   hash. It is shared through the action bridge to the mediator origin
   https://alexowoade.github.io only, and the visitor sees a consent card
   before the mediator calls a sibling page.
3. **Real attack checks**: the grab allocation is run through the envy
   check and refused naming who would envy (names only). The extract attack
   is refused by construction: public state contains item names, sibling
   names and roles, shares, yes/no, receipt hash and sealed status only.
4. **Hard case**: everyone wants the house. Code reports plainly that no
   envy-free division of the properties and family items alone exists, then
   prices two ways out: a cash equalizer (family-internal payments, sum
   zero, envy-free after payment, amounts in ranking points) and
   sell-one-item (estimated price = average sibling value, labelled an
   estimate, money split equally, rest re-checked). There is no cash or
   sale workflow in the demo; a real family agrees that outside it.
5. **Your own family**: 2 to 5 siblings, add/remove items, mark who already
   uses each one (+15 current-use bonus, explained), set sibling 1's
   values; others stay preset and hidden on the page. Search guard refuses
   combinations it cannot check honestly (limit 250,000).
6. **Family rules**: no rule / customary eldest keeps the house / father's
   will fixes one item to a named sibling / equal-per-head. Fixed items are
   always respected; impossibility under a rule is reported plainly.
7. **Printable family agreement**: one sheet with shares, envy check,
   receipt hash, timeline hash, signature lines, not-legal-advice line.
8. **Provenance timeline**: ordered hash-chained log of proposals, blocks,
   checks and the seal. A changed copy gives a different final hash.
9. **Reusable arbiter**: `division.js` is a dependency-free ES module any
   agentic site can embed (below). Internal reports carry worth numbers for
   the caller's own code; public surfaces built on it must show yes/no only.

## Reusable arbiter (`division.js`)

```js
import { findDivision, hardCase, cashEqualizer, sellOneItemOptions,
  makeFamily, applyCurrentUse, appendTimeline, verifyTimeline,
  makeReceipt, tryAttack } from "./division.js";

const division = findDivision(siblings, items, { constraint: { type: "eldest-house" } });
// division.envyFree, division.impossible, division.allocation
const receipt = makeReceipt(siblings, division); // shares carry enviesNobody yes/no only
const hard = hardCase();           // honest impossibility + priced ways out
const family = makeFamily({ names, properties, firstValues });
```

Siblings are `{id, name, values: {itemId: 0..100}}`; items are
`{id, name, kind, currentUserId?}`. No model decides any split.

## Run locally

```shell
python3 -m http.server 8080
```

Open http://127.0.0.1:8080/ . The whole page works with no AI key.
The assistant needs the visitor's own key (Connect with Otari, configured
default model `alibaba/qwen3.8-flash`, or another provider in AI model
settings). The proven real-model run used `openai/gpt-oss-120b` through
Otari; state both, do not claim the default was the proven model.

## Build and check

Network JSON is built from the `.hocon` files with the agentify-website
skill's `build_network.mjs` (path depends on where that skill is installed):

```shell
node <agentify-website>/scripts/build_network.mjs fathers_house.hocon --manifest agent-manifest.json
node <agentify-website>/scripts/build_network.mjs fathers_house.hocon --manifest agent-manifest.json --check
for s in adaeze tunde blessing; do
  (cd siblings/$s && node <agentify-website>/scripts/build_network.mjs $s.hocon --manifest agent-manifest.json --check)
done
node --test "tests/*.test.mjs"
```

After any deploy, run the Open Agentic Web conformance check on all four
origins again, then one real consent-card call per sibling asking it to
check the proposed split.

## Network and actions

Agents: `mediator` (front), `adaeze_agent`, `tunde_agent`, `blessing_agent`,
`arbiter_agent`. The mediator proposes; each sibling's site checks.

Mediator actions: `get_state` (read, shares and yes/no, no values),
`run_division` (write, returns allocation item ids and yes/no),
`try_attack` (write, real envy check, returns blocked), `seal_agreement`
(irreversible, confirmation dialog, refused unless envy-free).

Sibling actions: `get_status` (read, public status) and `check_share`
(read, shared by bridge to the mediator origin only, returns yes/no and
an allocation hash).

Network URL: `https://alexowoade.github.io/fathers-house/fathers_house`
Sibling network URLs, live: `https://fathers-adaeze.pages.dev/adaeze`,
`https://fathers-tunde.pages.dev/tunde`, `https://fathers-blessing.pages.dev/blessing`

## Hosting

Any static HTTPS host. Serve `agent-manifest.json`, the network JSON,
`agent-mcp.json`, `.well-known/*` and `bridge/*` with
`Access-Control-Allow-Origin: *` so other agent sites can call the network.
Keep third-party scripts off the page: the visitor's key lives in their
browser. Sibling origins on Cloudflare Pages, one project each, connected
to the GitHub repo `alexowoade/fathers-house`, branch `main`, no build
command, output directory = root directory:

| Project | Root directory | Live URL |
|---|---|---|
| `fathers-adaeze` | `siblings/adaeze` | https://fathers-adaeze.pages.dev |
| `fathers-tunde` | `siblings/tunde` | https://fathers-tunde.pages.dev |
| `fathers-blessing` | `siblings/blessing` | https://fathers-blessing.pages.dev |

Mediator stays on GitHub Pages: https://alexowoade.github.io/fathers-house/

## Before submitting

- Fixes live, tests passing, Stage 1 PASS again on all four origins after
  the last deploy.
- One real-model run and one real consent call per sibling, new screenshots
  (no worth numbers anywhere, no old receipt hash).
- Phone and desktop first screens checked by eye: Run, Attack, proof line
  and limit line visible without scrolling.
- README, site, Devpost and video use the same claims.
- Public YouTube video under 2 minutes, in Alex's own voice.
- Submit, then freeze.
