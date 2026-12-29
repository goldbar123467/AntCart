import type { CourseDef } from "./types";
import { tokyo } from "./tokyo.ts";
import { roof } from "./roof.ts";
import { metro } from "./metro.ts";
import { yuzu } from "./yuzu.ts";
import { onsen } from "./onsen.ts";
import { press } from "./press.ts";
import { ice } from "./ice.ts";
import { loom } from "./loom.ts";
import { tilt } from "./tilt.ts";
import { maki } from "./maki.ts";

export const layouts = { tokyo, roof, metro, yuzu, onsen, press, ice, loom, tilt, maki } satisfies Record<string, CourseDef>;
export type TrackId = keyof typeof layouts;
