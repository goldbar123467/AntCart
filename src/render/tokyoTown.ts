import { townPlan, type Town } from "./street/district";
import type { Wishes } from "./street/plan";

/** Midnight Tokyo's parts of town, in lap metres. */
export const town: Town & Pick<Wishes, "railway"> = {
  // The last train leaves when the race does, on the right of the roof deck.
  railway: { z: 58, y: 8, seen: [-190, 60] },
  quarters: [
    // The roof deck with the kitchen, up to the lip of the first jump.
    { kind: "roof", from: 1872, to: 98 },
    { kind: "crossing", from: 1140, to: 1232 },
    { kind: "park", from: 1650, to: 1860 },
  ],
  // Karaoke Street sings all the way, with a game of pachinko in between.
  streets: [{ from: 1330, to: 1535, names: ["karaoke", "pachinko", "karaoke"] }],
};
export const tokyoTown = townPlan(town);
