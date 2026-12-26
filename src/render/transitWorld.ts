import { roofPost } from "./roofPost";
import type * as T from "three";
import { expressCoach } from "./metroExpress";
import { clockworkStation } from "./metroClock";
import { skyPoster } from "./alleyMoths";
import { buildRoute } from "./alleyRoutes";
import { installLandmark } from "./alleySalvage";
import { installRouteScenery } from "./alleyFlights";
import { Signs } from "./alleySigns";
import { trackId } from "./course";
import { ventPlumes } from "./ventPlumes";
import { yieldAtBoot } from "./yieldAtBoot";

// Both elevated lines share the commuter train, viaduct and tunnel kit.
export async function transitWorld(scene: T.Scene, points: T.Vector3[]) {
  const landmark = await installLandmark(scene);
  await yieldAtBoot();
  const signs = new Signs(trackId !== "roof");
  if (trackId === "roof") {
    for (let i = 0; i < 12; i++) signs.signs.push(skyPoster(i % 6, i >= 6));
  }
  const post = trackId === "roof" ? roofPost(scene) : null;
  const coach = trackId === "metro" ? expressCoach() : null;
  const animateLegs = installRouteScenery(scene, coach, signs, () => {});
  await yieldAtBoot();
  const station = trackId === "metro" ? clockworkStation(scene, signs) : null;
  if (station) await yieldAtBoot();
  const animate = buildRoute(scene, points, coach, signs, ventPlumes);
  return (dt: number, p: T.Vector3, seconds?: number, lap = 1) => {
    animate(dt, p, seconds, lap);
    post?.(dt);
    animateLegs(dt, seconds);
    landmark(dt, seconds ?? 0, lap);
    station?.(dt, seconds);
  };
}
