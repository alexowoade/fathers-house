// Blessing shares only public status. Rankings stay sealed on this origin.
export const registerActions = (actions) => {
  actions.register({
    name: "get_status",
    description: "Read Blessing public status: who Blessing is, what Blessing already uses, and that rankings are sealed. Never returns rankings or values. Call before answering about Blessing.",
    effect: "read",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    execute: () => ({ sibling: "Blessing", already_uses: "trades from the shop and uses the car for shop deliveries", rankings: "sealed on this page, never revealed", mediator: "https://alexowoade.github.io/fathers-house/" }),
  });
};
