// Tunde shares public status and a yes/no share check. Values never
// leave this origin in any result.
import { registerCheckShare } from "./check-share.js";
export const registerActions = (actions) => {
  actions.register({
    name: "get_status",
    description: "Read Tunde public status: who Tunde is, what Tunde already uses, and that values are hidden. Never returns values. Call before answering about Tunde.",
    effect: "read",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    execute: () => ({ sibling: "Tunde", already_uses: "farms the land and works with father farm tools", values: "hidden on this page, never returned; preset demo values are in the open source", mediator: "https://alexowoade.github.io/fathers-house/" }),
  });
  registerCheckShare(actions);
};
