// Adaeze shares only public status. Rankings stay sealed on this origin.
export const registerActions = (actions) => {
  actions.register({
    name: "get_status",
    description: "Read Adaeze public status: who Adaeze is, what Adaeze already uses, and that rankings are sealed. Never returns rankings or values. Call before answering about Adaeze.",
    effect: "read",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    execute: () => ({ sibling: "Adaeze", already_uses: "eldest, lives in the house", rankings: "sealed on this page, never revealed", mediator: "https://alexowoade.github.io/fathers-house/" }),
  });
};
