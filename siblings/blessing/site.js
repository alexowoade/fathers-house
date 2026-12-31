// Mounts Blessing's assistant. Standalone origin root: manifest, network,
// actions and runtime all load from this folder.
const status = document.querySelector("#assistant-status");
try {
  const { boot } = await import("./runtime/index.js");
  const siteBase = new URL("./", import.meta.url).href;
  const booted = await boot("#agent-app", {
    originUrl: siteBase,
    sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
  });
  const needsKey = !booted.engine.mockLLM && !booted.engine.publisherFundedLLM
    && (!booted.engine.byokKey || booted.engine.byokKey === "demo");
  status.textContent = needsKey
    ? "Assistant needs your AI provider key. Add it in AI model settings below."
    : "Assistant connected to this page.";
  if (!needsKey) {
    const first = document.querySelector("#ns-msgs .ns-msg.bot");
    if (first) first.textContent = "I speak for Blessing, trades from the shop and uses the car for shop deliveries. I check a proposed share and answer only yes or no; I never reveal values.";
  }
} catch (error) {
  status.textContent = "The assistant could not load. You can still read this page.";
  console.error("Assistant startup failed", error);
}
