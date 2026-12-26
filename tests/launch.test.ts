import { afterEach, expect, it, vi } from "vitest";
import { loadingStage, revealGame } from "../src/ui/launch";

function mount(search = "") {
  const destination = { textContent: "Tab 13 Garage" };
  const status = { textContent: "Ignition" };
  const panel = {
    dataset: { stage: "engine", failed: "" },
    querySelector: (selector: string) => (selector === "[data-destination]" ? destination : status),
    dispatchEvent: vi.fn(),
    remove: vi.fn(),
  };
  vi.stubGlobal("location", { search });
  vi.stubGlobal("document", { getElementById: (id: string) => (id === "loading" ? panel : null) });
  return { panel, destination, status };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

it("keeps the circuit visible while moving from grid setup to lighting", () => {
  const { panel, destination, status } = mount("?track=tilt&start=1");
  loadingStage("district", "Riptide Tilt");
  loadingStage("grid");
  expect(status.textContent).toBe("Building grid");
  loadingStage("shaders");
  expect(panel.dataset.stage).toBe("shaders");
  expect(destination.textContent).toBe("Riptide Tilt");
  expect(status.textContent).toBe("Lighting track");
});

it("preserves the garage destination on a workshop-only boot", () => {
  const { panel, destination, status } = mount("?track=tilt&garage=1");
  loadingStage("garage", "Riptide Tilt");
  expect(status.textContent).toBe("Loading workshop");
  loadingStage("preview");
  expect(panel.dataset.stage).toBe("preview");
  expect(destination.textContent).toBe("Tab 13 Garage");
  expect(status.textContent).toBe("Building preview");
});

it("gives a race start precedence over a stale garage parameter", () => {
  const { destination } = mount("?garage=1&start=1");
  loadingStage("district", "Midnight Tokyo");
  expect(destination.textContent).toBe("Midnight Tokyo");
});

it("keeps errors visible while parallel startup work finishes", () => {
  const { panel, status } = mount();
  panel.dataset.failed = "true";
  loadingStage("grid");
  expect(panel.dataset.stage).toBe("engine");
  expect(status.textContent).toBe("Ignition");
});

it("cleans up startup listeners and removes the cover once across rendered frames", () => {
  const { panel } = mount();
  revealGame();
  revealGame();
  expect(panel.dispatchEvent).toHaveBeenCalledTimes(1);
  expect(panel.dispatchEvent.mock.calls[0][0].type).toBe("ready");
  expect(panel.remove).toHaveBeenCalledTimes(1);
});
