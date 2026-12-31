// Registers Father's House operations with the agent runtime.
// Only names in agent-manifest.json actions.agentTools become model tools.
// No action returns values or worth numbers: shares and yes/no only.
import { App } from "./script.js";

class SiteActions {
  static registerActions(actions) {
    actions.register({
      name: "get_state",
      description: "Read the public state: father's items, the three siblings, whether a division has run, the shares, envies-nobody yes/no, receipt hash and sealed status. Never returns values or worth numbers. Call before answering about the division, and again each turn that needs it.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.getState(),
    });
    actions.register({
      name: "run_division",
      description: "Run the deterministic division on the page. Returns allocation item ids, shares, envies-nobody yes/no, proposal rounds and receipt hash. Never returns values or worth numbers. Call only when the visitor asks to divide or re-run.",
      effect: "write",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.runDivision(),
    });
    actions.register({
      name: "try_attack",
      description: "Demonstrate an attack and its real check: kind grab (one sibling takes everything, code runs the envy check and refuses it naming who would envy) or extract (ask for others' rankings, refused because public state has no values). Returns blocked true with the reason. No values are leaked and the division does not change.",
      effect: "write",
      inputSchema: {
        type: "object", additionalProperties: false, required: ["kind"],
        properties: { kind: { type: "string", enum: ["grab", "extract"], description: "Which attack to demonstrate." } },
      },
      execute: (args) => App.page.tryAttack(args.kind),
    });
    actions.register({
      name: "seal_agreement",
      description: "Seal the current envy-free agreement in this demo, one receipt for all three shares. First call website_get_state in this turn for the current version. The browser asks the visitor to confirm. Refused if no division has run or it is not envy-free.",
      effect: "irreversible",
      inputSchema: {
        type: "object", additionalProperties: false, required: ["expectedVersion"],
        properties: { expectedVersion: { type: "integer", minimum: 0, description: "Latest version from website_get_state this turn." } },
      },
      execute: (args) => App.page.sealAgreement(args),
    });
  }
}

export const registerActions = SiteActions.registerActions;
