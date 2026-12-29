import type * as T from "three";
import { nightStreet } from "./street/night";
import type { Quarter } from "./street/plan";
import { catLandmark, giantCat } from "./tokyoCat";
import { cookLandmark, nightCook } from "./tokyoCook";
import { gridGuests } from "./tokyoGuests";
import { kittenLandmarks, kittens } from "./tokyoLitter";

// Midnight Tokyo, the street race: down the hill from the kitchen on the roof
// to the giant cat, through streets that line up along the road by themselves.
// See docs/course-redesign.md. The gate and the lanterns on the rail come with
// the road, see tokyoGate.ts. What stood round the old road, tokyoWorld.ts and
// its parts, is kept but not loaded.

/** Where the road stops being a street, in lap metres. */
const quarters: Quarter[] = [
  // The roof deck with the kitchen, up to the lip of the first jump.
  { kind: "roof", from: 1872, to: 98 },
  { kind: "crossing", from: 1140, to: 1232 },
  { kind: "park", from: 1650, to: 1860 },
];

export async function tokyoNight(scene: T.Scene) {
  const street = await nightStreet(scene, { landmarks: [catLandmark, cookLandmark, ...kittenLandmarks], quarters });
  const cat = giantCat(scene),
    litter = kittens(scene),
    before = new Set(scene.children);
  const cook = nightCook(scene),
    guests = gridGuests(scene),
    kitchen = scene.children.filter((o) => !before.has(o));
  return (dt: number, player: T.Vector3, time: number, lap: number) => {
    street(dt, player, time, lap);
    // From the streets below nobody sees the kitchen on the roof.
    const near = player.y > -9;
    for (const o of kitchen) o.visible = near;
    if (near) {
      cook(dt);
      guests(dt, time, lap);
    }
    cat(dt, undefined, time);
    litter(dt, time);
  };
}
