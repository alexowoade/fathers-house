// Blessing shares public status and a yes/no share check. Values never
// leave this origin in any result.
import { registerCheckShare } from "./check-share.js";
export const registerActions = (actions) => {
  actions.register({
    name: "get_status",
    description: "Read Blessing public status: who Blessing is, what Blessing already uses, and that values are hidden. Never returns values. Call before answering about Blessing.",
    effect: "read",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    execute: () => ({ sibling: "Blessing", already_uses: "trades from the shop and uses the car for shop deliveries", values: "hidden on this page, never returned; preset demo values are in the open source", mediator: "https://alexowoade.github.io/fathers-house/" }),
  });
  registerCheckShare(actions);
};
