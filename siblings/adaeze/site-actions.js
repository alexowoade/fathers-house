// Adaeze shares public status and a yes/no share check. Values never
// leave this origin in any result.
import { registerCheckShare } from "./check-share.js";
export const registerActions = (actions) => {
  actions.register({
    name: "get_status",
    description: "Read Adaeze public status: who Adaeze is, what Adaeze already uses, and that values are hidden. Never returns values. Call before answering about Adaeze.",
    effect: "read",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    execute: () => ({ sibling: "Adaeze", already_uses: "eldest, lives in the house", values: "hidden on this page, never returned; preset demo values are in the open source", mediator: "https://alexowoade.github.io/fathers-house/" }),
  });
  registerCheckShare(actions);
};
