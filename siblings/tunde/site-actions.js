// Tunde shares only public status. Rankings stay sealed on this origin.
export const registerActions = (actions) => {
  actions.register({
    name: "get_status",
    description: "Read Tunde public status: who Tunde is, what Tunde already uses, and that rankings are sealed. Never returns rankings or values. Call before answering about Tunde.",
    effect: "read",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    execute: () => ({ sibling: "Tunde", already_uses: "farms the land and works with father farm tools", rankings: "sealed on this page, never revealed", mediator: "https://alexowoade.github.io/fathers-house/" }),
  });
};
