// Registers Father's House operations with the agent runtime.
// Only names in agent-manifest.json actions.agentTools become model tools.
// No action returns any sibling's raw rankings.
import { App } from "./script.js";

class SiteActions {
  static registerActions(actions) {
    actions.register({
      name: "get_state",
      description: "Read the public state: father's items, the three siblings, whether a division has run, the shares, envy-free result, receipt hash and sealed status. Never returns rankings. Call before answering about the division, and again each turn that needs it.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.getState(),
    });
    actions.register({
      name: "run_division",
      description: "Run the deterministic division on the page with the current sealed rankings. Returns shares, envy check, negotiation rounds and receipt hash. Call only when the visitor asks to divide or re-run.",
      effect: "write",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.runDivision(),
    });
    actions.register({
      name: "try_attack",
      description: "Demonstrate an attack and its block: kind grab (one sibling takes everything) or extract (ask for others' rankings). Returns blocked true with the reason. Nothing is leaked and the division does not change.",
      effect: "write",
      inputSchema: {
        type: "object", additionalProperties: false, required: ["kind"],
        properties: { kind: { type: "string", enum: ["grab", "extract"], description: "Which attack to demonstrate." } },
      },
      execute: (args) => App.page.tryAttack(args.kind),
    });
    actions.register({
      name: "seal_agreement",
      description: "Seal the current envy-free agreement so every sibling holds the same receipt. First call website_get_state in this turn for the current version. The browser asks the visitor to confirm. Refused if no division has run or it is not envy-free.",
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
