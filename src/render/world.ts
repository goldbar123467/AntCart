import type { Scene, Vector3 } from "three";
import type { trackId } from "./course";

type Tick = (dt: number, player: Vector3, time: number, lap: number, score: number) => void;
type Setup = (scene: Scene, points: Vector3[], width: number) => Tick | Promise<Tick>;

// Start fetching the selected district alongside the kart kit. Keep literal
// imports so Vite can preload the shared modules of just that district.
export async function loadWorld(id: typeof trackId): Promise<Setup> {
  // ?grey=1 puts plain houses along the road of any layout, and nothing else.
  // ?street=1 does the same in full colour.
  const query = new URLSearchParams(window.location.search);
  if (query.has("grey")) return (await import("./street/grey")).greyCity;
  if (query.has("street") && id !== "tokyo") {
    const { nightStreet } = await import("./street/night");
    return (scene) => nightStreet(scene);
  }
  switch (id) {
    case "tokyo":
      return (await import("./tokyoNight")).tokyoNight;
    case "metro":
    case "roof":
      return (await import("./transitWorld")).transitWorld;
    case "yuzu":
      return (await import("./yuzuHarbor")).yuzuHarbor;
    case "onsen":
      return (await import("./onsenValley")).kilnValley;
    case "press":
      return (await import("./misprintWorld")).printWorks;
    case "ice":
      return (await import("./iceColony")).syrupColony;
    case "loom":
      return (await import("./loomFestival")).canyonFestival;
    case "maki":
      return (await import("./makiMarket")).makiMarket;
    case "tilt":
      return (await import("./tiltClub")).riptideClub;
  }
}
