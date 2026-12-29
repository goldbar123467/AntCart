import { PrintRun } from "./game/simulation/printRun";
import { ShaveRun } from "./game/simulation/shaveRun";
import { SailRun } from "./game/simulation/sailRun";
import { BankShot, prize } from "./game/simulation/bankShot";
import { Express, duration as expressDuration } from "./game/simulation/sushiRun";
import { loadingStage, revealGame } from "./ui/launch";
import { mulberry32 } from "./game/random";
import {
  currentCup, cupURL, enterCup, cupBrief, cupCruise, cupGrid, cupOrder, liveCupRank, loadTrophies, settleCup, wearsGold,
} from "./game/simulation/cups";
import { currentStory } from "./game/campaign/state";
import { peekStory } from "./game/campaign/save";
import { applyTune, paintFor } from "./game/campaign/workshop";
import { storySession } from "./ui/storySession";
import { setCupGear } from "./render/karts";
import { TrailRun } from "./game/simulation/trailRun";
import { loadTrails, settleTrail, trails } from "./game/economy/trails";
import { KoiCurrent } from "./game/simulation/koiCurrent";
import { LapTape, tapeKey, hasTape } from "./game/lapTape";
import { Racecraft } from "./game/simulation/racecraft";
import { tapeHud, draftCue } from "./ui/hud/tapeHud";
import { createTapeGhost } from "./render/tapeGhost";
import * as THREE from "three";
import {
  readSurfaces,
  newTraversal,
  chooseSurface,
  moveOnSurface,
  upperHeight,
  landingBounds,
  mergeRivalLane,
  ease,
  type Traversal,
} from "./game/simulation/surfaces";
import { animateFlightRig, setFlightTrail } from "./render/flightRig";
import { installImmersion } from "./render/immersion";
import { surfaceHud } from "./ui/hud/surfaceHud";
import * as CANNON from "cannon-es";

import {
  approach,
  createArcadeKartState,
  launchBoost,
  launchShove,
  launchTiming,
  launchWindow,
  wallBerth,
  wallBounce,
  wallCrawl,
  wallForce,
  wallSlide,
  wallWay,
  stepArcadeKart,
  type ArcadeKartState,
} from "./game/arcadeKart";
import { createRaceState } from "./game/raceState";
import { bowlLands, breath, countSeconds, setCount, startClock, strikesAt } from "./game/startClock";
import { SPEED_GAUGE_MAX_MPS } from "./game/speedGauge";
import { raceMeters } from "./ui/hud/raceMeters";
import { grid, tune, loadBuild, circuits } from "./game/simulation/roster";

import {
  DEFAULT_ARCADE_PHYSICS_TUNING,
  applyArcadeBodyVelocity,
  createAiKartBody,
  createKartChassisBody,
  resetBodyPose,
} from "./game/kartPhysics";

import type { InputState } from "./game/types";
import { createScreenManager, type GamePhase } from "./ui/screens/screenManager";
import { createStartScreen, warnSoftwareDrawing } from "./ui/screens/startScreen";
import { createResultsScreen, computeCoinsEarned, type ResultsData } from "./ui/screens/resultsScreen";
import { createBetweenRacesScreen, type StandingRow } from "./ui/screens/betweenRacesScreen";
import { createStoreScreen } from "./ui/screens/storeScreen";
import { addCoins } from "./game/economy/currency";
import { awardFinishPaint, restoreFinishPaint } from "./game/economy/districtPaint";
import {
  createCoinPlacements,
  createCoinStates,
  resetCoinStates,
  type CoinState,
  MAX_COINS_PER_RACE,
} from "./game/coinPickups";
import {
  addPowerup,
  getPowerupStock,
  loadInventory,
  upgradeArmory,
  consumePowerup,
} from "./game/economy/inventory";
import {
  items,
  hopClears,
  hopRest,
  recovery,
  Battle,
  spinAngle,
  respawnSeconds,
  type Event as CombatEvent,
} from "./game/simulation/battle";
import { battleHud } from "./ui/hud/battleHud";
import { createBattleFx } from "./render/battleFx";
import { createPauseScreen, type PauseScreen } from "./ui/screens/pauseScreen";
import { createGarage } from "./ui/screens/garage";
import { createAchievementToaster, tryUnlockAndToast, type AchievementToaster } from "./ui/hud/achievements";
import { loadSettings, updateSettings, type GameSettings } from "./game/settings";
import "./style.css";

interface Checkpoint {
  position: THREE.Vector3;
  index: number;
  passed: boolean;
}

import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { releaseGraph, capPrintedTextures } from "./render/dispose";
import { disposeRacer, loadKit, createRacer, animateRacer, equipRacer, luggage, setRacerTier, type Waiting } from "./render/karts";
import { loadWorld } from "./render/world";
import { yieldAtBoot } from "./render/yieldAtBoot";
import {
  bank as tiltAt,
  trackId,
  itemRows,
  trainAt,
  jumpAt,
  laneTilt,
  tunnel,
  cones,
  pads,
  present,
  curvature,
  itemLanes,
  islands,
  gaps,
  forks,
  forkNear,
  edges,
  mouthAt,
  kickers,
  currents,
  movers,
  story as beats,
  start as dawn,
  chase,
  curve as trackCurve,
  centerline,
  width as roadWidth,
  routeLength,
} from "./render/course";
import { installSectors } from "./render/sectors";
import { orderDraws } from "./render/drawOrder";
import { splitInstancing } from "./render/warmup";
import { installRoad, loadRoadArt, paintPickup } from "./render/underpass";
import {
  projection,
  locate,
  bendAt,
  chooseDeck,
  heightAt,
  pitchAt,
  trackSamples,
  along,
  berth,
  medianAt,
  pavedLimits,
  branchLimits,
  rampFlank,
  rampStep,
  throughMouth,
  roadLimits,
  rough,
  splits,
  servicePose,
} from "./game/simulation/deck";
import { awake, moverAt, Movers } from "./game/simulation/movers";
import { Storyline } from "./game/simulation/storyline";
import { narrator } from "./ui/hud/narrator";
import { gridLane } from "./game/simulation/grandPrix";
import { gateLets } from "./game/simulation/gate";
import { nose as gateNose } from "./game/simulation/express";
import { createFx } from "./render/fx";
import { createSkids } from "./render/skids";
import { driveAudio } from "./game/sound";
import { installControls } from "./ui/controls";
import { formatPlacement, formatRaceTime } from "./ui/screens/resultsScreen";
import {
  courses,
  raceLimitFor,
  laps as totalRaceLaps,
  rivals,
  place,
  order,
  Drift,
  recordFor,
  gridDistance,
  startOffset,
  unwrap,
  type Competitor,
} from "./game/simulation/grandPrix";
import "@fontsource/barlow/latin-700.css";
import "@fontsource/barlow-condensed/latin-900-italic.css";
import { comicPanels } from "./render/comicPanels";
import "./overdrive.css";
import "./ui/touch.css";
import { graphics, renderRatio } from "./render/quality";
import { createMysteryBoxes, type BoxSpot } from "./render/mysteryBoxes";
import { instancePickups, groundShadows } from "./render/trackBatches";
import { ember, flash, letSleep, nightfall, wake } from "./render/alleyGeometry";
import { createFire, createSmoke, fireInks } from "./render/fire";
import { Crew } from "./game/simulation/crew";
import { SoupWave, soakPace } from "./game/simulation/soup";
import { soupWave } from "./render/tokyoSoup";
import { standingCoins } from "./render/coins";
import { createBowl, soupInk } from "./render/tokyoBowl";
import { Smoothing, tick as fixedPhysicsStep } from "./render/smoothing";

const query = new URLSearchParams(location.search);
const story = query.has("story") ? currentStory(new URL(location.href), peekStory(), trackId) : undefined;
// Stale, incomplete or edited links can only open the deck. Never silently
// fall through to a normal race, cup settlement or personal-best attempt.
const deckOnly = query.has("story") && !story;
const storyKit = story?.active.loadout;
const micaIndex = rivals.indexOf("Mica");
const storyGoal = story && {
  pirate: "Finish all three",
  fold: "Top 3 overall",
  rip: "Win the cup",
}[story.run.id];
// A direct visit (including a return from a championship) only needs the
// workshop. In-race garage visits can still reuse their current district.
const workshopOnly = deckOnly || (query.has("garage") && !shouldAutoStartRace());
const timeAttack = !deckOnly && query.get("trial") === "1";
const singleKart = timeAttack || workshopOnly;
let course = courses.find((c) => c.id === query.get("course")) ?? courses[0];
let shortcut = false,
  pullUp = false;
const heldKeys = new Set<string>();
const traversal = newTraversal();
const build = loadBuild(query),
  cup = story ? { run: story.run, saved: true } :
    deckOnly ? undefined : currentCup(new URL(location.href), build, trackId, course.id),
  brief = cup && cupBrief(cup.run, storyGoal),
  projected = cup && liveCupRank(cup.run),
  entries = singleKart ? [] : cup ? cupGrid(cup.run) : grid(build);
// Rendering (including Three.js UUID creation) consumes the global RNG.
// Race items have their own stream, restartable for this field and stage.
const itemSeed = cup
  ? cup.run.seed ^ Math.imul(cup.run.finishes.length + 1, 0x9e3779b1)
  : Math.floor(Math.random() * 2 ** 32);
let rollItem = mulberry32(itemSeed);
let cupFinish: ReturnType<typeof settleCup>;
let trophies = loadTrophies();
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const vehicleConfig = applyTune(tune(build), storyKit);
const drift = new Drift(vehicleConfig.grace);
const trailRun = new TrailRun(trackId);
const trail = trails.find((entry) => entry.track === trackId);
let locker = loadTrails();
const player: Competitor = { distance: gridDistance, finish: null };

let shift = false,
  impact = 0,
  skidSound = 0,
  freeze = 0,
  simTime = 0;
let surge = 0,
  jolt = 0,
  dust = 0,
  rubbed = 0;
// Count when the throttle went down, or -1 while it is up.
let revvedAt = -1,
  throttle = 0;
/** How often a rival misjudges a gate that opens and shuts. */
const blunders: Record<string, number> = { rookie: 0.25, pro: 0.14, elite: 0.06 };
let choked = false;
/** Seconds since the kart last touched a wall. */
let offWall = 1;
/** Which way along the wall the kart slides, as long as it touches it. */
let slideWay = 0;
/** How well the start was timed, for the first moments of the race. */
let launched = -1;
/** The same for two of the rivals, so that everybody sees it can be done. */
const quick = [itemSeed % 7, (itemSeed % 7 + 1 + ((itemSeed >>> 5) % 6)) % 7];
let driftVisual = 0,
  chargeCue = 0,
  countdown = countSeconds + breath,
  lastLapAt = 0,
  lapCue = 0;
let bestLap = Infinity;
const lapTimes: number[] = [];
const drive = driveAudio();
if (!story && !deckOnly) {
  upgradeArmory();
  restoreFinishPaint();
}

type SfxKind =
  | "winglock"
  | "submerge"
  | "updraft"
  | "arc"
  | "spill"
  | "pulse"
  | "shell"
  | "flux"
  | "railrush"
  | "coin"
  | "mysteryBox"
  | "powerup"
  | "tap"
  | "rubber"
  | "thud"
  | "turbo";

interface GameSfx {
  start: () => Promise<void>;
  /** `rate` above 1 plays it higher and shorter. */
  play: (kind: SfxKind, pan?: number, rate?: number) => void;
  setMuted: (muted: boolean) => void;
}

interface AiRacer extends Competitor {
  /** Share of its pace, see `Crew`. */
  pull?: number;
  service: boolean;
  heading: number;
  surface: Traversal;
  group: THREE.Group;
  body: CANNON.Body;
  stun: number;
  offset: number;
  nitro: number;
  baseSpeed: number;
  speed: number;
  laneOffset: number;
}

interface BoostPad {
  position: THREE.Vector3;
  service: boolean;
  cooldown: number;
}

interface MysteryBox extends BoxSpot {
  cooldown: number;
}

const app = document.querySelector<HTMLDivElement>("#app");

if (!app) {
  throw new Error("Missing #app root.");
}

const circuit = circuits.find((c) => c.id === trackId)!;
loadingStage(workshopOnly ? "garage" : "district", circuit.name);
const worldReady = workshopOnly ? undefined : loadWorld(trackId);
const roadArtReady = workshopOnly ? undefined : loadRoadArt(trackId);
const scene = new THREE.Scene();

const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
renderer.info.autoReset = false;
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
app.appendChild(renderer.domElement);
const touchDevice = matchMedia("(pointer: coarse)").matches;
// WebKit can retain a blank composited layer when its backing store changes
// after the first draw. Size it for landscape once. CSS and the camera handle
// rotation, while the scene buffers follow the viewport and graphics setting.
const fixedCanvas =
  touchDevice &&
  /AppleWebKit/.test(navigator.userAgent) &&
  !/Chrome\/|Chromium\/|Android/.test(navigator.userAgent);
let canvasPrepared = false;
const kitReady = loadKit(renderer, touchDevice);

const camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.1, 1000);

const physicsWorld = new CANNON.World({
  gravity: new CANNON.Vec3(0, 0, 0),
});
physicsWorld.allowSleep = true;
physicsWorld.broadphase = new CANNON.SAPBroadphase(physicsWorld);

const kartPhysicsMaterial = new CANNON.Material("ant-kart");
physicsWorld.addContactMaterial(
  new CANNON.ContactMaterial(kartPhysicsMaterial, kartPhysicsMaterial, {
    friction: 0.08,
    restitution: 0.3,
    contactEquationStiffness: 1.8e6,
    contactEquationRelaxation: 5,
  }),
);

const SFX_SOURCES: Record<SfxKind, string> = {
  winglock: "/assets/winglock.mp3",
  submerge: "/assets/submerge.mp3",
  updraft: "/assets/updraft.mp3",
  arc: "/assets/arc.mp3",
  spill: "/assets/spill.mp3",
  pulse: "/assets/pulse.mp3",
  shell: "/assets/shell.mp3",
  flux: "/assets/flux.mp3",
  railrush: "/assets/railrush.mp3",
  tap: "/assets/tap.mp3",
  rubber: "/assets/rubber.mp3",
  turbo: "/assets/turbo.mp3",
  thud: "/assets/thud.mp3",
  coin: "/audio/coin.ogg",
  mysteryBox: "/audio/mystery-box.ogg",
  powerup: "/audio/powerup.ogg",
};
const SFX_GAIN: Record<SfxKind, number> = {
  winglock: 0.52,
  submerge: 0.59,
  updraft: 0.46,
  arc: 0.46,
  spill: 0.4,
  pulse: 0.69,
  shell: 0.44,
  flux: 0.41,
  railrush: 0.46,
  tap: 0.31,
  rubber: 0.23,
  turbo: 0.35,
  thud: 0.46,
  coin: 0.46,
  mysteryBox: 0.64,
  powerup: 0.72,
};
const boostPads: BoostPad[] = [];
const mysteryBoxes: MysteryBox[] = [];

interface CoinMesh {
  mesh: THREE.Object3D;
  base: THREE.Vector3;
  pull: number;
}
/** Lines of standing coins, where a course has them. Elsewhere there are 15
 * single ones painted on the road. */
const coinLines = singleKart || story ? null : standingCoins(scene);
/** Coins that reach the wallet in one race. The rest are for joy and points. */
const paidCoins = 75;
const coinStates: CoinState[] = singleKart || story || coinLines ? [] : createCoinStates(createCoinPlacements());
const coinMeshes: CoinMesh[] = [];
let coinsCollectedThisRace = 0;

const daylight = trackId === "yuzu" || trackId === "press" || trackId === "ice" || trackId === "loom" || trackId === "tilt" || trackId === "maki";
const sunset = trackId === "onsen";
scene.add(new THREE.HemisphereLight(daylight ? 0xbfefff : sunset ? 0xffdec0 : 0xb7ccff, sunset ? 0x895691 : 0x612a89, daylight || sunset ? 0.78 : 0.55));
const sunLight = new THREE.DirectionalLight(daylight ? 0xfff0ca : sunset ? 0xffb66b : 0xffdeae, 2.25);
sunLight.position.set(-32, 54, -28);
sunLight.castShadow = true;
sunLight.shadow.mapSize.setScalar(touchDevice ? 1024 : 1536);
Object.assign(sunLight.shadow.camera, { left: -23, right: 23, top: 23, bottom: -23, near: 2, far: 134 });
sunLight.shadow.camera.updateProjectionMatrix();
sunLight.shadow.bias = -0.00028;
sunLight.shadow.normalBias = 0.025;
scene.add(sunLight, sunLight.target);

const trackTemplateId = trackId;
const seed = course.seed;
const lapLengthMeters = routeLength();
let raceLimit = raceLimitFor(lapLengthMeters, course.id);
/** The clock on the screen. On Rookie nobody is cut off, so it only counts up. */
const shownTime = () => (course.id === "rookie" ? Math.floor(simTime) : raceTimeSeconds);
const checkpointPoints = makeCheckpointPoints(trackCurve, 12);
const input: InputState = {
  forward: false,
  backward: false,
  left: false,
  right: false,
};
const aiConfigs = entries.map(tune);
const raceState = createRaceState();
/** Keeps the rivals with the player, honestly. */
const crew = new Crew(aiConfigs.length, course.id, course.ease, aiConfigs.map((_, i) => rivalSpeed(i)), itemSeed);

let circuitKey = [course.id, trackTemplateId, seed].join("-");

const kartProjection = projection(),
  cameraProjection = projection();
const vec = () => new THREE.Vector3();
const aiPose = { position: vec(), heading: 0 },
  expressPose = { position: vec(), heading: 0, pitch: 0 },
  tangentScratch = vec(),
  direction = vec(),
  bodyPoint = vec(),
  cameraRight = vec(),
  cameraDesired = vec(),
  cameraAim = vec(),
  sunOffset = new THREE.Vector3(-32, 54, -28),
  trainState = { head: 0, tail: 0, lane: 0 };
function lanePose(distance: number, lane = 0, out = aiPose) {
  const t = THREE.MathUtils.euclideanModulo(distance / lapLengthMeters, 1);
  const pose = getAiRacerPose(t, lane, out);
  pose.position.y = heightAt(t, lane);
  return pose;
}
const startPose = lanePose(gridDistance, 0, { position: vec(), heading: 0 });
const danger = cones.map((c) => ({ at: lanePose(c.distance, c.lane).position.clone(), laps: c.laps }));
const fx = createFx(scene);
const skids = createSkids(scene);
const fire = createFire(scene, 8),
  smoke = createSmoke(scene);
const beforeWorld = new Set(scene.children);
const [tickWorld, road, plan, roadArt] = await Promise.all([
  worldReady?.then(async (createWorld) => {
    await yieldAtBoot();
    return createWorld(scene, centerline(), roadWidth);
  }),
  workshopOnly ? undefined : new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`/assets/maps/${trackId}.glb`),
  fetch(`/assets/maps/${trackId}/track_data.json`).then(async (res) =>
    ({ ...readSurfaces(await res.json(), trackId, lapLengthMeters, roadWidth), voids: missingRoad(), kickers }),
  ),
  roadArtReady,
]);
if (!workshopOnly) {
  loadingStage("grid");
  await yieldAtBoot();
}
const koi = trackId === "onsen" ? new KoiCurrent(plan.water) : undefined;
const press = trackId === "press" ? new PrintRun() : undefined;
const shave = trackId === "ice" ? new ShaveRun() : undefined;
const sailRun = trackId === "loom" ? new SailRun(plan.flight) : undefined;
const pinball = trackId === "tilt" ? new BankShot() : undefined;
const sushi = trackId === "maki" ? new Express() : undefined;
const tickExpress = road && sushi && (await import("./render/sushiRail")).expressRail(scene, sushi);
const tickRoad = road && await installRoad(scene, road.scene, koi, press, shave, sailRun, pinball, roadArt);
if (!workshopOnly) installSectors(scene);
const worldParts = new Set(scene.children.filter((o) => !beforeWorld.has(o)));
// Only Tokyo has somebody who rings its street awake.
const sleepy = trackId === "tokyo" && !workshopOnly;
if (sleepy) {
  for (const part of worldParts) letSleep(part);
  // The cook counts everybody in, so the numbers stand beside him.
  document.body.style.setProperty("--count-x", "max(20vw, 50vw - 34vh)");
}
const lensEffects = installImmersion(scene, plan, reduced);
const sky = scene.background instanceof THREE.Color ? scene.background : undefined,
  daylit = sky?.clone();
const kit = await kitReady;
if (workshopOnly) loadingStage("preview");
await yieldAtBoot();
const points = trackSamples;
const checkpoints = makeCheckpoints(checkpointPoints);
const aiRacers = singleKart ? [] : makeAiRacers();
if (!workshopOnly) makeTrackPickups();
const boxView = singleKart ? null : createMysteryBoxes(scene, mysteryBoxes, lanePose, respawnSeconds, reduced);
const coinBatch = singleKart || story || coinLines ? null : instancePickups(scene, coinMeshes);
const kart = createRacer(kit, undefined, build.driver, build.kart);
const sailTails = sailRun ? roadArt?.attachSpoils?.(kart, sailRun) : undefined;
const storyPaint = paintFor(storyKit?.paint ?? null);
equipRacer(kart, storyPaint ? null : loadInventory().equippedCosmetic, storyPaint?.inks);
setCupGear(kart, trophies.equipped, wearsGold(trophies));
let removeStoryGear: (() => void) | undefined;
if (story && storyKit && (storyKit.motor || storyKit.patch || storyKit.spring || story.champion)) {
  try {
    const { attachStoryGear } = await import("./render/storyGear");
    removeStoryGear = await attachStoryGear(kart, {
      ...storyKit, kart: build.kart, champion: story.champion,
      color: storyPaint && parseInt(storyPaint.inks[0].slice(1), 16),
    });
  } catch (e) {
    console.warn("Workshop models unavailable. Keeping fitted stats.", e);
  }
}
setFlightTrail(kart, locker.equipped);
kart.position.copy(startPose.position);
let playerHeading = startPose.heading;
kart.rotation.order = "YXZ";
kart.rotation.y = playerHeading;
scene.add(kart);
/** The soup that boils over and chases the player on the last lap. */
const soup = chase ? new SoupWave(chase, lapLengthMeters, aiConfigs.length + 1) : undefined;
const soupPicture = chase && !workshopOnly ? soupWave(scene, reduced) : undefined;
// Tokyo's order rides on the back of the player's kart.
const bowl = sleepy ? createBowl(luggage(kart)!) : undefined;

const playerBody = createKartChassisBody(startPose.position, playerHeading, kartPhysicsMaterial);
playerBody.mass = vehicleConfig.mass;
playerBody.updateMassProperties();
physicsWorld.addBody(playerBody);
let kartDriveState: ArcadeKartState = createArcadeKartState({
  heading: playerHeading,
});
let boostTimer = 0;

const hud = createHud();
const minimap = createMiniMap();
const speedGauge = createSpeedGauge();
const meters = raceMeters(hud, speedGauge, totalRaceLaps);

const coinHud = createCoinHud();

const sfxAudio = createGameSfx();
const panels = comicPanels(scene, reduced, camera, kart);
let finalKick = false;

const cars = [kart, ...aiRacers.map((r) => r.group)];
startClock.karts = cars.map(() => ({ x: 0, z: 0, speed: 0 }));
const battle = new Battle(
  [vehicleConfig.mass, ...aiConfigs.map((c) => c.mass)],
  lapLengthMeters,
  combatEvent,
  splits,
);
const pilot = battle.riders[0];
const tactics = new Racecraft(
  entries,
  lapLengthMeters,
  {
    paved: pavedLimits,
    islands,
    forks: splits,
    trouble: movers.length
      ? (distance, speed, lap) => {
          const d = THREE.MathUtils.euclideanModulo(distance, lapLengthMeters);
          return movers.flatMap((m) => {
            const ahead = moverAt(m, simTime).d - d;
            if (!awake(m, lap) || ahead < -3 || ahead > 46) return [];
            const there = moverAt(m, simTime + ahead / Math.max(8, speed));
            return there.up > 5 ? [] : [{ lane: there.lane, room: m.radius + 1.9 }];
          });
        }
      : undefined,
  },
  centerline(),
  cones,
);
const drawWake = draftCue();
const lapTape = timeAttack ? new LapTape(tapeKey(trackId, course.id), lapLengthMeters, build) : null;
let trialBestAtStart = lapTape?.best ? lapTape.best.ticks / 60 : undefined;
const ghost = lapTape ? createTapeGhost(scene, kit, lapTape, reduced) : null;
const trialHud = lapTape ? tapeHud(hud, lapTape) : null;
const battleFrame = createBattleFx(scene, kit, cars, lanePose);
const powerupHud = battleHud(reduced);
const wild = new Movers(movers);
const storyline = new Storyline(beats, lapLengthMeters);
const radio = narrator();
// Story pickups last one leg. Neither restarting nor using an item can
// farm the ordinary Pit Shop or spend the player's persistent stock.
let loaners: Record<string, number> = {};
function raceStock() {
  return story ? loaners : getPowerupStock();
}
function spendItem(id: string) {
  if (!story) return consumePowerup(id);
  if (!loaners[id]) return false;
  loaners[id]--;
  return true;
}
let selectedPowerupId = pickDefaultSelectedPowerup();
let trainSound = 0,
  trainHits = 0,
  boxesTaken = 0;
function pickDefaultSelectedPowerup() {
  if (timeAttack) return -1;
  const stock = raceStock();
  return items.findIndex((item) => stock[item.id] > 0);
}
function refreshPowerupHud() {
  const id = selectedPowerupId;
  powerupHud.select(id, id < 0 ? 0 : (raceStock()[items[id].id] ?? 0));
}
refreshPowerupHud();

// Settings are read once at startup and re-applied whenever a toggle changes
// in the pause/options panel. engineAudio mutes the engine loop; showHud
let gameSettings: GameSettings = loadSettings();
const achievementToaster: AchievementToaster = createAchievementToaster();
document.body.appendChild(achievementToaster.element);

function applyGameSettings(): void {
  drive.mute(!gameSettings.engineAudio);
  sfxAudio.setMuted(!gameSettings.engineAudio);
  document.body.classList.toggle("no-hud", !gameSettings.showHud);
  const hudVisible = gameSettings.showHud;
  hud.style.display = hudVisible ? "" : "none";
  minimap.style.display = hudVisible ? "" : "none";
  speedGauge.style.display = hudVisible ? "" : "none";
  // The powerup HUD is also phase-gated; only suppress when the setting is off.
  if (!hudVisible) {
    powerupHud.hide();
  }
}
applyGameSettings();

let score = 0;
let raceTimeSeconds = raceLimit;
let raceFinished = false;
let lastTime = performance.now();

// --- Screen system: phase state machine + start/landing overlay ---
// The race loop (physics, AI, timer) is gated on phase === "race" below, but
// the renderer keeps drawing so the scene is visible behind the menu.
const screenManager = createScreenManager();
// Leaving a series must not leak its starting grid or points into Quick Race.
function exitCup(garage: boolean) {
  const url = new URL(location.href);
  url.hash = "";
  url.search = new URLSearchParams({
    track: trackId, course: course.id, driver: String(build.driver), kart: String(build.kart),
  }).toString();
  if (garage) url.searchParams.set("garage", "1");
  return url;
}
let phaseBeforePause: GamePhase = "menu";
const pauseScreen: PauseScreen = createPauseScreen({
  onResume: () => {
    screenManager.goto(phaseBeforePause);
  },
  onRestart: () => {
    resetRaceForNextRace();
    screenManager.goto("race");
  },
  onQuit: () => {
    if (cup) return location.replace(exitCup(false));
    resetRaceForNextRace();
    screenManager.goto("menu");
  },
  options: () => gameSettings,
  setOptions: (patch) => {
    gameSettings = updateSettings(patch);
    applyGameSettings();
  },
});
document.body.appendChild(pauseScreen);
screenManager.register("paused", pauseScreen);

const shadowPass = groundShadows(scene, cars, [traversal, ...aiRacers.map((a) => a.surface)]);
const graphicsManager = graphics(renderer.getContext(), touchDevice, (tier, scale) => {
  for (const ai of aiRacers) setRacerTier(ai.group, tier);
  renderer.shadowMap.enabled = tier === "high";
  if (!renderer.shadowMap.enabled && sunLight.shadow.map) {
    sunLight.shadow.map.dispose();
    sunLight.shadow.map = null;
  }
  resize(tier, scale);
});
let crestTrick = false;
let trickArmed = false,
  trickDone = false,
  trickAt = -1,
  rollAt = -9,
  trickTotal = 0;
function hop() {
  if (screenManager.current !== "race" || countdown > 0 || pilot.spin > 0) return;
  if (traversal.mode === "air") {
    // Late in the glide, or after the flip, a roll still gets out of the way.
    if (simTime - rollAt < 0.6 + hopRest) return;
    if (alarm) rollAt = simTime;
    if (!trickDone && traversal.progress < 0.48) {
      rollAt = trickAt = simTime;
      trickDone = true;
      panels.punch("FLIP!!", kart.position, 0x26ffec);
      sfxAudio.play("updraft");
    }
  } else if (traversal.approach) trickArmed = true;
  else traversal.hopQueued = true;
}
let hopFresh = false,
  hopEnd = -9,
  alarm = 0,
  dodges = 0;
/** Tell the combat rules whether the kart is above whatever rolls by. */
function readHop() {
  const m = traversal.motion;
  if (m.jumping) {
    if (hopEnd >= 0) hopFresh = simTime - hopEnd >= hopRest;
    hopEnd = -1;
  } else if (hopEnd < 0) hopEnd = simTime;
  pilot.hopping =
    traversal.mode === "air"
      ? simTime - rollAt < 0.5
      : m.jumping && hopFresh && hopClears(traversal.mode, m.lift);
}
// A hop is up after a tenth of a second and stays up for another four. Asked
// for this early, everything from an instant to a slow reaction makes it.
const hopLead = 0.55;
function warnOfVolt() {
  const eta = pilot.spin > 0 ? Infinity : battle.threat(0, raceState.speed);
  const next = eta === Infinity ? 0 : eta < hopLead || alarm === 2 ? 2 : 1;
  if (next === alarm) return;
  if (next > alarm) {
    sfxAudio.play("tap", 0, next === 2 ? 2.1 : 1.5);
    raceUI.pulse(next === 2 ? 18 : 8);
  }
  alarm = next;
  powerupHud.alert(alarm, traversal.mode === "air");
}
const raceUI = installControls({
  series: brief,
  graphics: graphicsManager,
  hop,
  pause: togglePause,
  use: activateSelectedPowerup,
  cycle: cycleSelectedPowerup,

  music: (value) => {
    drive.music(value);
  },
  hint: () => {
    if (!drive.isRunning()) void startEngineAudio();
  },
});
const request = story && trail ? { ...trail, award: "Stamp" } : trail;
const paintDial = surfaceHud(plan, koi, request, press, shave, sailRun, pinball, sushi);
const garage = createGarage(
  kit,
  { ...build, track: trackId, mode: course.id, ghost: timeAttack },
  (choice) => {
    if (choice.cup) {
      const series = enterCup(choice.cup, choice, choice.mode, choice.resume);
      location.assign(cupURL(location.href, series));
      return;
    }
    const url = new URL(location.href);
    url.hash = "";
    url.search = new URLSearchParams({
      track: choice.track,
      course: choice.mode,
      driver: String(choice.driver),
      kart: String(choice.kart),
      start: "1",
    }).toString();
    if (choice.ghost) url.searchParams.set("trial", "1");
    if (
      workshopOnly ||
      choice.track !== trackId ||
      choice.kart !== build.kart ||
      choice.driver !== build.driver ||
      !!choice.ghost !== timeAttack ||
      (timeAttack && choice.mode !== course.id)
    ) {
      location.assign(url);
      return;
    }
    course = courses.find((c) => c.id === choice.mode)!;
    raceLimit = raceLimitFor(lapLengthMeters, course.id);
    circuitKey = [course.id, trackTemplateId, seed].join("-");
    history.replaceState(null, "", url);
    resetRaceForNextRace();
    screenManager.goto("race");
  },
  () => workshopOnly ? location.replace(exitCup(false)) : screenManager.goto("menu"),
  () => {
    void startEngineAudio().then(() => sfxAudio.play("powerup"));
  },
  (choice) => hasTape(choice.track, choice.mode),
);
document.body.appendChild(garage.el);
screenManager.register("trackSelect", garage.el);

const startScreen = createStartScreen({
  name: circuit.name,
  onStory: () => void campaign.show(),
  onCourse: () => {
    garage.update();
    screenManager.goto("trackSelect");
  },
  onStart: () => {
    if (timeAttack) {
      const url = new URL(location.href);
      url.searchParams.delete("trial");
      url.searchParams.delete("garage");
      url.searchParams.set("start", "1");
      location.assign(url);
      return;
    }
    screenManager.goto("race");
  },
  onStore: () => {
    storeScreen.refresh();
    checkInventoryAchievements();
    screenManager.goto("store");
  },
  onOptions: () => {
    phaseBeforePause = screenManager.current;
    pauseScreen.refresh();
    screenManager.goto("paused");
  },
});
document.body.appendChild(startScreen);
if (graphicsManager.software && !touchDevice) warnSoftwareDrawing(startScreen);
screenManager.register("menu", startScreen);
const campaign = storySession(screenManager, startScreen, build, () => {
  if (story || deckOnly) return location.replace(exitCup(false));
  screenManager.goto("menu");
  startScreen.querySelector<HTMLButtonElement>("[data-action=story]")?.focus();
}, kit);

const resultsScreen = createResultsScreen({
  onContinue: () => {
    if (cup) {
      location.replace(cupFinish?.next
        ? cupURL(location.href, cupFinish.next, cupFinish.result.saved)
        : exitCup(true));
      return;
    }
    if (timeAttack) {
      resetRaceForNextRace();
      garage.update();
      screenManager.goto("trackSelect");
      return;
    }
    betweenRacesScreen.setStandings(buildStandings());
    screenManager.goto("betweenRaces");
  },
  onRetry: () => {
    resetRaceForNextRace();
    screenManager.goto("race");
  },
  onStore: () => {
    storeScreen.refresh();
    checkInventoryAchievements();
    screenManager.goto("store");
  },
});
document.body.appendChild(resultsScreen);
screenManager.register("results", resultsScreen);

const betweenRacesScreen = createBetweenRacesScreen({
  onContinue: () => {
    resetRaceForNextRace();
    garage.update();
    screenManager.goto("trackSelect");
  },

  onStore: () => {
    storeScreen.refresh();
    checkInventoryAchievements();
    screenManager.goto("store");
  },
});
document.body.appendChild(betweenRacesScreen);
screenManager.register("betweenRaces", betweenRacesScreen);
betweenRacesScreen.querySelector(".ac-between__eyebrow")!.textContent = circuit.name;
pauseScreen.querySelector(".ac-pause__eyebrow")!.textContent = cup
  ? "Cup " + (cup.run.finishes.length + 1) + "/3 · " + circuit.name
  : circuit.name;

const storeScreen = createStoreScreen({
  onBack: () => {
    if (cup) return location.replace(exitCup(false));
    resetRaceForNextRace();
    screenManager.goto("menu");
  },
});
document.body.appendChild(storeScreen);
screenManager.register("store", storeScreen);

screenManager.setOnChange((phase, previous) => {
  if (previous === "story" && phase !== "story") campaign.release();
  if (phase === "story") drive.update(0, false, false, raceState.lap, traversal.mode);
  if (previous === "trackSelect" && phase !== "trackSelect") {
    garage.release();
    renderer.renderLists.dispose();
  }
  if (phase === "trackSelect" && previous !== "trackSelect") {
    // Keep race state and the shared atlas, release track GPU storage until reused.
    lensEffects.dispose();
    releaseGraph(scene, kit.userData.racerAtlas);
    renderer.renderLists.dispose();
  }
  document.body.dataset.phase = phase;
  document.body.dataset.from = phaseBeforePause;
  if (phase === "menu") {
    campaign.refreshLabel();
    checkInventoryAchievements();
    equipRacer(kart, loadInventory().equippedCosmetic);
    trophies = loadTrophies();
    setCupGear(kart, trophies.equipped, wearsGold(trophies));
    locker = loadTrails();
    setFlightTrail(kart, locker.equipped);
    startScreen.querySelector(".race-tag span")!.textContent = course.name.toUpperCase() + "   //   03 LAPS";
    const best = recordFor(circuitKey, undefined, lapLengthMeters);
    startScreen.querySelector(".record")!.textContent = best
      ? formatPlacement(best.place) + "  ·  PB " + formatRaceTime(best.time)
      : "";
  }
  if (phase === "paused") {
    const menu = phaseBeforePause === "menu";
    pauseScreen.querySelector(".ac-pause__title")!.textContent = menu ? "SETTINGS" : "PAUSED";
    pauseScreen.querySelector("[data-action=resume]")!.textContent = menu ? "Back" : "Resume";
  }
  if (phase === "race") {
    phaseBeforePause = "race";
    if (previous !== "paused") selectedPowerupId = pickDefaultSelectedPowerup();
    refreshPowerupHud();
    updateCoinHud();
    if (gameSettings.showHud) {
      powerupHud.show();
      coinHud.hidden = !!story;
    } else {
      powerupHud.hide();
      coinHud.hidden = true;
    }
  } else {
    clearDrivingInput();
    shift = false;
    powerupHud.hide();
    coinHud.hidden = true;
  }
});

// Deployed parts normally sit outside the scene graph. Link their shader variants
// while the loading cover is still up, before the first opponent reaches a ramp.
const printLimit = capPrintedTextures(scene, touchDevice ? 1024 : 2048);
if (!workshopOnly) {
  const deployed = { ...traversal.motion, wing: 1, prop: 1 };
  for (const body of cars) animateFlightRig(body, deployed, 0, 31);
  loadingStage("shaders");
  await yieldAtBoot();
  splitInstancing(scene);
  orderDraws(scene, cars, road?.scene);
  await panels.warm(renderer, trackId);
  await lensEffects.prepare(renderer, camera);
  for (const body of cars) animateFlightRig(body, traversal.motion, 0, 0);
}
lastTime = performance.now();

if (deckOnly) await campaign.show();
else screenManager.goto(shouldAutoStartRace() ? "race" : workshopOnly ? "trackSelect" : "menu");

addEventListener(
  "pagehide",
  () => {
    renderer.setAnimationLoop(null);
    drive.dispose();
    void sharedAudioContext?.close();
    garage.release();
    campaign.release();
    removeStoryGear?.();
    lensEffects.dispose();
    ghost?.dispose();
    for (const racer of cars) disposeRacer(racer);
    releaseGraph(scene);
    releaseGraph(kit);
    kit.userData.racerAtlas.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  },
  { once: true },
);
addEventListener("pageshow", (event) => {
  if (event.persisted) location.reload();
});
window.addEventListener("keydown", handleKeyDown);
window.addEventListener("keyup", (event) => setKey(event.code, false));
window.addEventListener("resize", () => {
  // A portrait touch screen is covered by the orientation prompt.
  // Avoid reallocating the WebGL backing store while play is suspended.
  if (!touchDevice || screenManager.current !== "race" || innerWidth >= innerHeight) resize();
});

let accumulator = 0,
  firstFrame = true;
const view = new Smoothing(cars, camera);
const drawn = { kart: vec(), camera: vec(), lag: 0 };
let mapAge = 0;
let cameraPhase = "";
let resumeFrame = true;
document.addEventListener("visibilitychange", () => {
  resumeFrame = true;
});
renderer.setAnimationLoop((time) => {
  // Clamp only the simulation clock. A slow real frame must remain visible
  // to the profiling overlay even when physics skips the elapsed time.
  const frameDuration = resumeFrame ? 0 : Math.max(0, (time - lastTime) / 1000);
  const dt = Math.min(0.09, frameDuration);
  lastTime = time;
  if (document.hidden) return;
  resumeFrame = false;
  raceUI.poll();
  if (screenManager.current === "race" && raceUI.portrait()) {
    revealGame();
    return;
  }
  renderer.info.reset();
  if (screenManager.current === "story") {
    revealGame();
    return;
  }
  if (screenManager.current === "trackSelect") {
    garage.render(renderer, dt);
    graphicsManager.frame(frameDuration, true, renderer.info.render.calls, renderer.info.render.triangles);
    revealGame();
    return;
  }
  const racing = screenManager.current === "race";
  const paused = screenManager.current === "paused";
  if (racing && freeze > 0) freeze -= dt;
  else if (racing && countdown > 0) countOff(dt);
  else if (racing) {
    accumulator = Math.min(accumulator + dt, 0.1);
    while (accumulator + 1e-8 >= fixedPhysicsStep && screenManager.current === "race") {
      accumulator -= fixedPhysicsStep;
      stepRace(fixedPhysicsStep);
      updateCamera(fixedPhysicsStep);
      view.capture();
    }
  }
  // Once the lights go out, draw between the last two steps. A hit stop or a
  // pause holds the same in-between picture instead of twitching forward.
  const live = simTime > 0 && countdown <= 0 && (racing || (paused && phaseBeforePause === "race"));
  const lag = live ? Math.max(0, fixedPhysicsStep - accumulator) : 0;
  const viewTime = Math.max(0, simTime - lag);
  if (live) view.show(1 - lag / fixedPhysicsStep);
  else {
    if (!paused) updateCamera(dt);
    view.snap();
  }
  if (live) bob(viewTime);
  showSoup(viewTime);
  drive.rumble(racing ? startClock.soup.dread : 0);
  tellTime(racing || (paused && phaseBeforePause === "race"), viewTime);
  aimSun();
  drawn.kart.copy(kart.position);
  drawn.camera.copy(camera.position);
  drawn.lag = lag;
  if (!paused) {
    if (shave) shave.wave.lag = lag;
    tickWorld?.(dt, kart.position, viewTime, raceState.lap + 1, score);
    tickRoad?.(viewTime, raceState.lap + 1, traversal.d);
    tickExpress?.(viewTime);
    battleFrame(battle, viewTime, lag);
    coinLines?.frame(viewTime - countdown, raceState.lap);
    boxView?.frame(viewTime - countdown, viewTime, kart.position, camera);
    const display = screenManager.current === "menu" || screenManager.current === "store";
    fire.begin();
    animateRacer(
      kart,
      dt,
      raceState.speed,
      kartDriveState.steer,
      boostTimer,
      impact,
      raceFinished && player.finish !== null && place(player, aiRacers) === 1,
      trickDone && traversal.mode === "air" && simTime - trickAt < 0.6,
      atTheLine(-1, dt, viewTime),
    );
    carryBowl(dt, viewTime);
    animateFlightRig(kart, traversal.motion, dt, raceState.speed);
    sailTails?.(traversal.motion, viewTime);
    lensEffects.update(traversal, dt, viewTime, boostTimer);
    // The haze belongs to the lights in it. The lens resets its colour each time.
    if (sleepy && sky && daylit) {
      const awake = nightfall(startClock.wake);
      sky.copy(daylit).multiplyScalar(awake);
      if (scene.fog) scene.fog.color.multiplyScalar(awake);
    }
    const stamped = (story?.stamps ?? locker.owned).includes(trackId);
    paintDial(traversal, simTime, stamped ? undefined : trailRun, drift.charge);
    ghost?.update(dt, kart, racing && !raceFinished, lag / fixedPhysicsStep);
    for (let index = 0; index < aiRacers.length; index++) {
      const ai = aiRacers[index];
      const dx = camera.position.x - ai.group.position.x,
        dz = camera.position.z - ai.group.position.z;
      ai.group.visible =
        dx * dx + dz * dz > 13 &&
        !display &&
        ai.finish === null &&
        ai.group.position.distanceToSquared(kart.position) < 125 * 125;
      if (ai.group.visible) animateFlightRig(ai.group, ai.surface.motion, dt, ai.speed);
      if (ai.group.visible)
        animateRacer(
          ai.group,
          dt,
          racing && countdown <= 0 ? ai.speed : 0,
          tactics.commands[index].steer,
          Math.max(ai.nitro, crew.turbo[index]),
          ai.stun,
          false,
          false,
          atTheLine(index, dt, viewTime),
        );
    }
    // Rivals on a boost have real flames, so nobody wonders how they got there.
    aiRacers.forEach((ai, i) => {
      const left = Math.max(crew.turbo[i], Math.min(1, ai.nitro));
      if (left > 0 && ai.group.visible && countdown <= 0 && viewTime > 1.2)
        fire.burn(ai.group, 0.45 + 0.5 * Math.min(1, left * 2), ai.nitro > 0 ? fireInks.orange : left > 0.5 ? fireInks.magenta : fireInks.lime, viewTime + i);
    });
    fire.end();
    smoke.frame(dt);
    fx.frame(
      dt,
      kart,
      boostTimer,
      drift.charge,
      display,
      reduced,
      // On a pad and on touch the drift button hops as well, and the hop used to
      // hide the sparks until after the first stage.
      traversal.mode !== "air" &&
        (drift.charge > 0 ||
          ((traversal.mode === "water" || traversal.motion.lift < 0.08) &&
            jumpAt(traversal.d / lapLengthMeters) < 0.05)),
    );
  }
  if (!paused)
    skids.frame(
      kart,
      Math.abs(driftVisual) > 0.09 && traversal.mode === "road" && traversal.motion.lift < 0.08,
      skidGround,
    );
  panels.frame(kartDriveState.steer, raceState.speed, boostTimer, impact, dt);
  if (racing || firstFrame) {
    updateHud();
    // The dots move about a pixel in 30 ms. Save the canvas upload in between.
    mapAge += dt;
    if (mapAge >= 0.03 || firstFrame) {
      mapAge = 0;
      updateMiniMap();
    }
    updateSpeedGauge();
    raceUI.frame(countdown, drift.charge, boostTimer, simTime, lapCue, raceState.lap, chargeCue);
  }
  drive.update(
    Math.min(1, Math.abs(raceState.speed) / SPEED_GAUGE_MAX_MPS),
    racing,
    paused,
    raceState.lap,
    traversal.mode,
    countdown > 0 && racing ? throttle : 0,
    countdown > 0 && (racing || (paused && phaseBeforePause === "race")),
  );
  coinBatch?.(kart.position);
  shadowPass(renderer.shadowMap.enabled);
  lensEffects.render(renderer, camera);
  view.restore();
  graphicsManager.frame(
    frameDuration,
    racing && countdown <= 0,
    renderer.info.render.calls,
    renderer.info.render.triangles,
  );
  if (firstFrame) {
    revealGame();
    firstFrame = false;
  }
});

/** Lets everybody at the start know what time it is. */
function tellTime(started: boolean, time: number) {
  setCount(!started ? countSeconds + breath : countdown > 0 ? countdown : -time, sleepy && started, startClock, dawn?.light);
  wake.value = Math.max(-1e5, startClock.wake);
  // On GO a wave of light runs ahead of the field, out of the start and away.
  flash.value = sleepy && startClock.strikes === 4 && startClock.since < 2.2 && !reduced ? -118 + 120 * startClock.since : -1e5;
  startClock.lap = Math.min(totalRaceLaps, raceState.lap + 1);
  startClock.lapSince = raceState.lap ? Math.max(0, time - lastLapAt) : Math.max(0, time);
  startClock.over = player.finish === null ? -1 : Math.max(0, time - player.finish);
  startClock.kart.copy(kart.position);
  startClock.speed = raceState.speed;
  startClock.karts.forEach((k, i) => {
    k.x = cars[i].position.x;
    k.z = cars[i].position.z;
    k.speed = i ? (countdown > 0 ? 0 : aiRacers[i - 1].speed) : raceState.speed;
  });
}

const stances: Waiting[] = Array.from({ length: 8 }, () => ({ rev: 0, look: 0, nod: 0, lift: 0 }));
const exhaust = Array.from({ length: 8 }, () => 0);
const pipe = vec(),
  roll = vec();
/** Smoke from both exhausts of a kart, rolling away to the sides. */
function cough(car: THREE.Object3D, metres: number, tint: number, haste: number, wheels = false) {
  for (const side of [-1, 1]) {
    // Out of the exhaust it wears. Karts that do not say where that is get a guess.
    const mouth = wheels ? undefined : (car.userData.pipes as THREE.Vector3[] | undefined)?.[side < 0 ? 0 : 1];
    car.localToWorld(mouth ? pipe.copy(mouth) : pipe.set(side * (wheels ? 0.86 : 0.4), wheels ? 0.14 : 0.42, wheels ? 0.95 : 1.12));
    roll
      .set(side * (0.8 + haste * (1 + Math.random())), 0.35 + haste * 0.45 * Math.random(), 0.5 + haste * 0.7)
      .applyQuaternion(car.quaternion);
    smoke.puff(pipe, roll, metres * (0.75 + 0.5 * Math.random()), tint, 0.45 + 0.3 * Math.random());
  }
}
/** What a kart does while the field waits, and in the moment it jumps away.
 * -1 is the player. Nobody waits any more a second after GO. */
function atTheLine(i: number, dt: number, time: number): Waiting | undefined {
  const started = screenManager.current === "race" || (screenManager.current === "paused" && phaseBeforePause === "race");
  if (!started || time > 1.2) return undefined;
  const s = stances[i + 1],
    car = cars[i + 1],
    mine = i < 0,
    left = countdown,
    timing = mine ? (left > 0 ? launchTiming(revvedAt) : launched) : quick.includes(i) ? 0.75 : -1;
  if (left <= 0) {
    // The jump. A good one lifts the front wheels.
    s.rev = s.look = s.nod = 0;
    s.lift = timing < 0 || reduced ? 0 : (0.07 + 0.06 * timing) * Math.sin(Math.PI * Math.min(1, time / 0.38));
    if (timing >= 0) {
      const blast = THREE.MathUtils.smoothstep(time, 0, 0.05) * (1 - THREE.MathUtils.smoothstep(time, 0.26, 0.5));
      const burning = Math.min(1, 6 * Math.max(0, 0.4 + 0.9 * timing - time));
      fire.burn(car, burning * (0.55 + blast * (0.5 + 1.1 * timing)), inkFor(timing), time);
    }
    return s;
  }
  // Too early on the throttle: it floods, sputters and hangs its head.
  const flooded = mine && throttle > 0.4 && revvedAt > 0 && timing < 0;
  const wild = Math.max(0, Math.sin(left * 2.6 + i * 1.9)) ** 4;
  const rev = mine ? throttle * (flooded ? 0.22 + 0.2 * Math.sin(left * 31) : 1) : left < 0.9 ? 1 : 0.2 + 0.8 * wild;
  s.rev = reduced ? 0 : rev;
  s.lift = 0;
  // Each of them looks back once, when the bowl lands on the player's kart.
  const glance = mine ? 0 : THREE.MathUtils.smoothstep(2.05 - i * 0.07 - left, 0, 0.18) * THREE.MathUtils.smoothstep(left, 0.95, 1.15);
  s.look = glance * (gridLane(i) <= 0 ? -2.05 : 2.05);
  s.nod = mine ? (flooded ? -0.3 : 0) : 0;
  if (timing >= 0) fire.burn(car, 0.42 * throttle * (0.8 + 0.4 * timing), inkFor(timing), left);
  if ((exhaust[i + 1] -= dt) <= 0) {
    exhaust[i + 1] = flooded ? 0.13 : 0.36 - 0.24 * rev;
    cough(car, flooded ? 0.34 : 0.2 + 0.1 * rev, flooded ? 0x3a3348 : 0xcfc8dd, 0.5 + rev);
    if (rev > 0.6) cough(car, 0.3, 0xe9e4f0, 1.2, true);
  }
  return s;
}
/** The bowl on the back. It sways by itself, this only tells it about the ride. */
const spoon = vec();
const ride = { count: Infinity, kart: kart as THREE.Object3D, heading: 0, speed: 0, hit: 0 };
function carryBowl(dt: number, time: number) {
  if (!bowl) return;
  const phase = screenManager.current === "paused" ? phaseBeforePause : screenManager.current;
  ride.count = phase === "race" || raceFinished ? (countdown > 0 ? countdown : -Math.max(0, time)) : Infinity;
  ride.heading = kart.rotation.y;
  ride.speed = raceState.speed;
  ride.hit = impact;
  const { landed, slop, flown } = bowl.frame(dt, performance.now() / 1000, ride);
  // A string of steam shows the way it came.
  if (flown && dt > 0) smoke.puff(flown, roll.set(0, 1.5, 0), 0.5 + 2.6 * Math.max(0, countdown - bowlLands), 0xfff1dc, 0.5);
  if (landed) {
    sfxAudio.play("thud", 0, 0.7);
    raceUI.pulse(14);
    jolt = Math.max(jolt, 0.3);
  }
  if (!slop) return;
  // Soup that jumps over the rim keeps the speed of the kart.
  bowl.root.localToWorld(spoon.set(0, 0.5, 0));
  const ahead = getKartForwardVector();
  for (let i = 0; i < 4 + 8 * slop; i++) {
    const a = Math.random() * Math.PI * 2,
      out = 0.8 + 2.2 * Math.random();
    roll.set(Math.cos(a) * out, 1.6 + 2 * Math.random(), Math.sin(a) * out).addScaledVector(ahead, raceState.speed * 0.9);
    smoke.puff(spoon, roll, 0.12 + 0.14 * Math.random(), i % 4 ? soupInk : 0xffe28a, 0.35 + 0.3 * Math.random());
  }
}
const inkFor = (timing: number) => (timing > 0.7 ? fireInks.magenta : timing > 0.35 ? fireInks.lime : fireInks.orange);

/** Lets the soup run, and swim whoever it caught. It never touches the wheel. */
function chaseOn(dt: number) {
  if (!soup || raceFinished) return;
  soup.tick(dt, battle.riders, (i) => {
    const p = cars[i].position;
    if (p.distanceToSquared(kart.position) > 70 ** 2) return;
    fx.burst(p, 0xffa733, 26);
    sfxAudio.play("submerge", THREE.MathUtils.clamp((p.x - kart.position.x) / 20, -1, 1));
    if (i) return;
    panels.punch("SLURP!!", p, 0xffa733);
    raceUI.pulse(30);
    drift.charge = 0;
    jolt = 0.6;
  });
  if (soup.soaked[0] > 0) {
    boostTimer = surge = 0;
    raceState.speed = Math.max(soakPace, raceState.speed - 46 * dt);
  }
  jolt = Math.max(jolt, 0.16 * soup.dread ** 3);
}
/** Whoever swims bobs up and down. Only the picture does. */
function bob(time: number) {
  if (!soup) return;
  soup.soaked.forEach((left, i) => {
    if (left <= 0) return;
    const deep = Math.min(1, left * 2.4, (2.2 - left) * 6);
    cars[i].position.y += deep * (0.62 + 0.2 * Math.sin(time * 7 + i));
    if (reduced) return;
    cars[i].rotateZ(deep * 0.16 * Math.sin(time * 5.3 + i * 2));
    cars[i].rotateX(deep * 0.1 * Math.sin(time * 6.1 + i));
  });
}
const crest = { position: vec(), heading: 0 };
function showSoup(time: number) {
  if (!soup) return;
  const s = startClock.soup;
  s.on = soup.state === "running";
  s.front = soup.front % lapLengthMeters;
  s.speed = soup.speed;
  s.gap = soup.gap;
  s.dread = soup.dread;
  s.held = soup.soaked[0];
  if (s.on) lanePose(soup.front, 0, crest);
  ember.value.set(crest.position.x, crest.position.z, 46, s.on ? 1.15 + (reduced ? 0 : 0.2 * Math.sin(time * 9)) : 0);
  soupPicture?.(s, time);
}

function countOff(dt: number) {
  const pad = raceUI.held;
  const gas = either("KeyW", "ArrowUp") || pad.gas || pad.drift;
  throttle = THREE.MathUtils.damp(throttle, gas ? 1 : 0, gas ? 9 : 6, dt);
  if (!gas) revvedAt = -1;
  else if (revvedAt < 0) revvedAt = countdown;
  // One clonk when the engine drowns, so the smoke has a sound.
  const drowned = gas && revvedAt > launchWindow && countdown < countSeconds;
  if (drowned && !choked) sfxAudio.play("tap", 0, 0.5);
  choked = drowned;
  const rung = strikesAt(countdown);
  countdown = Math.max(0, countdown - dt);
  if (strikesAt(countdown) > rung) {
    const go = countdown <= 0;
    drive.strike(go);
    if (go) {
      drive.startSong();
      launched = launchTiming(revvedAt);
      for (const car of cars) cough(car, 0.5, 0xe9e4f0, 1.8, true);
    }
    raceUI.pulse(go ? 24 : 12);
    // Every number lands with a little weight.
    jolt = go ? 0.45 : 0.22;
  }
  jolt = Math.max(0, jolt - dt * 3.4);
  const launch = countdown > 0 ? 0 : launchBoost(revvedAt);
  if (!launch) return;
  boostTimer = Math.max(boostTimer, launch);
  panels.punch("LAUNCH!!", kart.position, 0xccff00);
  fx.burst(kart.position, inkFor(launched), 24);
  sfxAudio.play("turbo");
  raceUI.pulse(16);
}

/** Pull all the way to the limiter instead of a plain boost's 35 m/s. */
function overdrive() {
  surge = vehicleConfig.boostSpeed;
}

function stepRace(dt: number) {
  simTime += dt;
  jolt = Math.max(0, jolt - dt * 3.4);
  rubbed -= dt;
  dust -= dt;
  raceTimeSeconds = Math.max(0, raceLimit - simTime);
  impact = Math.max(0, impact - dt * 2.6);
  skidSound = Math.max(0, skidSound - dt);
  lapCue = Math.max(0, lapCue - dt);
  chargeCue = Math.max(0, chargeCue - dt);
  updatePowerups(dt);
  if (!timeAttack) {
    const branch = shortcut ? splits[forks.indexOf(forkNear(player.distance / lapLengthMeters))] : undefined;
    tactics.gates = {
      clock: simTime, blunder: blunders[course.id] ?? 0.2, seed: itemSeed,
      lead: branch ? { start: Math.floor(player.distance / lapLengthMeters) * lapLengthMeters + branch.start, distance: player.distance } : null,
    };
    const rush = tactics.tick(
      dt,
      battle.riders,
      aiRacers,
      raceState.speed,
      kartDriveState.steer,
      impact > 0 || boostTimer > 0 || traversal.mode !== "road",
    );
    if (rush > 0) {
      boostTimer = Math.max(boostTimer, rush);
      chargeCue = 0;
      panels.punch("SLING!!", kart.position, 0x36f7fc);
      fx.burst(kart.position, 0x75fffd, 12);
      sfxAudio.play("turbo");
      raceUI.pulse(11);
    }
  }
  chaseOn(dt);
  updateKart(dt);
  updateAiRacers(dt);
  physicsWorld.step(dt);
  syncKartFromPhysics(dt);
  handleBoostPads();
  if (koi) catchGoldFins(koi);
  if (press) inkSheet(press);
  updateBoostPads(dt);
  if (!timeAttack && !raceFinished) {
    handleMysteryBoxes(dt);
    handleCoins();
  }

  if (
    traversal.mode !== "air" &&
    impact <= 0 &&
    pilot.grace <= 0 &&
    danger.some((c) => present(c, raceState.lap + 1) && pickupDistance(c.at, kart.position) < 1.38)
  ) {
    if (pilot.shield > 0) battle.hit(0, -1, 7);
    else bump(0.53);
  }
  updateCheckpoints();
  const line = raceFinished ? undefined : storyline.tick(raceState.lap, player.distance);
  if (line) radio.say(line);
  const { tangent } = getNearestTrackSample(kart.position);
  const against = Math.cos(angleTo(Math.atan2(-tangent.x, -tangent.z), playerHeading)) < -0.35;
  radio.frame(dt, against && raceState.speed > 2 && !raceFinished);
  if (!raceFinished && raceTimeSeconds <= 0) finishRace();
  if (cardIn > 0 && (cardIn -= dt) <= 0) showCard();
}

/** `force` runs from 0 for a brush to 1. Only a real hit stops the picture and
 * throws away a drift. */
function bump(factor: number, pan = 0, force = 1, wall = false) {
  if (impact > 0 || pilot.grace > 0 || Math.abs(raceState.speed) < 7) return;
  // Streets have walls everywhere. A shield is for what the others throw.
  if (pilot.shield > 0 && !wall) {
    battle.hit(0, -1, 7);
    return;
  }
  impact = 0.45 + 0.55 * force;
  if (force > 0.35) {
    freeze = 0.044 * force;
    drift.charge = 0;
  }
  raceState.speed *= factor;
  fx.burst(kart.position, 0xff662a, Math.round(6 + 13 * force));
  raceUI.pulse(Math.round(8 + 18 * force));
  sfxAudio.play("thud", pan);
}
function combatEvent(e: CombatEvent) {
  const p = cars[e.who].position;
  const audible = p.distanceToSquared(kart.position) < 35 ** 2;
  if (e.type === "rub") {
    // Contact used to shove both karts sideways in silence.
    if (e.by === 0 && rubbed <= 0) touch(p, (e.at.lane - battle.riders[0].lane) / 2);
    return;
  }
  if (e.type === "fire") {
    if (audible) sfxAudio.play(items[e.kind].sfx, e.at.lane / 14);
    if (!e.who && e.kind === 0) {
      overdrive();
      boostTimer = 2.5;
      panels.punch("FUSE!!", kart.position, 0xffa217);
    }
    return;
  }
  if (e.type === "dodge") {
    if (e.who) return;
    dodges++;
    score += 150;
    boostTimer = Math.max(boostTimer, 0.4);
    panels.punch("DODGE!!", kart.position, 0x34eaff);
    fx.burst(kart.position, 0x34eaff, 16);
    sfxAudio.play("updraft");
    raceUI.pulse(14);
    return;
  }
  if (e.type === "hit") {
    if (!e.who || !e.by) raceUI.pulse(22);
    if (e.who === 0) {
      impact = 1;
      freeze = 0.045;
      boostTimer = 0;
      raceState.speed *= 0.21;
      drift.charge = 0;
    } else if (e.by === 0) score += 350;
    if (e.who === 0 || e.by === 0)
      panels.punch(e.kind === 6 ? "KLANG!!" : e.kind === 8 ? "SLUSH!!" : e.kind === 9 ? "TILT!!" : e.kind === 10 ? "BONK!!" : "CRUSH!!", p, e.kind === 8 ? 0x7dfbff : 0xff3056);
  }
  if (audible) {
    fx.burst(
      e.type === "break"
        ? (e.at.service
            ? servicePose(e.at.distance, e.at.lane, expressPose)
            : lanePose(e.at.distance, e.at.lane)
          ).position
        : p,
      e.type === "hit" ? 0xff6740 : 0x2dfbff,
      25,
    );
    sfxAudio.play(e.type === "hit" ? "thud" : "shell", e.at.lane / 14);
  }
}

function updatePowerups(dt: number) {
  const train = trainAt(simTime, raceState.lap + 1, trainState);
  trainSound -= dt;
  battle.riders.forEach((r, i) => {
    const ai = aiRacers[i - 1];
    r.distance = i ? ai.distance : player.distance;
    r.lane = i ? ai.laneOffset : getNearestTrackSample(kart.position).lateral;
    r.service = i ? ai.service : shortcut;
    const ride = i ? ai.surface : traversal;
    r.airborne = ride.mode === "air";
    r.deck = upperHeight(ride, plan, ride.d);
    r.lift = ride.motion.lift + r.deck;
    r.finished = i ? ai.finish !== null : raceFinished;
    const d = THREE.MathUtils.euclideanModulo(r.distance, lapLengthMeters);
    if (
      train &&
      !r.service &&
      Math.abs(r.lane - train.lane) < 3.5 &&
      d >= train.head - 1 &&
      d < train.tail + 1 &&
      battle.hit(i, -1, 6, r.lane < train.lane ? -1 : 1)
    ) {
      trainHits++;
    }
  });
  const pos = THREE.MathUtils.euclideanModulo(player.distance, lapLengthMeters);
  const warn = !!(
    train &&
    !shortcut &&
    pos > tunnel[0] * lapLengthMeters - 80 &&
    train.head - pos < 145 &&
    train.tail > pos
  );
  if (warn && trainSound <= 0) {
    sfxAudio.play("railrush");
    trainSound = 4;
  }
  shave?.advance(dt, battle);
  if (sushi) {
    const ride = sushi.tick(dt, battle);
    if (ride) {
      const pair = ride === 2;
      const color = pair ? 0xc2f439 : 0xff5035;
      trailRun.express(sushi.local.mask);
      score += pair ? 900 : 200;
      boostTimer = Math.max(boostTimer, expressDuration(pair, sushi.local.lap));
      if (pair && sushi.local.lap === 2) finalKick = true;
      panels.punch(pair ? "EXPRESS!!" : "ROLL!!", kart.position, color);
      fx.burst(kart.position, color, pair ? 28 : 12);
      sfxAudio.play(pair ? "mysteryBox" : "coin");
      raceUI.pulse(pair ? 26 : 10);
    }
  }
  if (pinball) {
    const grazed = pinball.tick(simTime, raceState.lap, dt, battle);
    if (grazed > 0) {
      trailRun.graze(grazed);
      const jackpot = grazed === 3;
      const color = jackpot ? 0xffcf1a : 0x4fffd6;
      if (jackpot && !timeAttack && !story) {
        const coins = prize(pinball.lap);
        pinball.paid += coins;
        addCoins(coins);
        updateCoinHud();
      }
      score += jackpot ? 1200 : 300 * grazed;
      boostTimer = Math.max(boostTimer, jackpot ? 2.6 : grazed === 2 ? 1.18 : 0.54);
      if (jackpot && pinball.lap === 2) finalKick = true;
      panels.punch(jackpot ? "JACKPOT!!" : grazed === 2 ? "DOUBLE!!" : "GRAZE!!", kart.position, color);
      fx.burst(kart.position, color, jackpot ? 32 : 16);
      sfxAudio.play(jackpot ? "mysteryBox" : "coin");
      raceUI.pulse(jackpot ? 28 : 12);
    }
  }
  if (movers.length) wild.tick(simTime, battle);
  readHop();
  battle.tick(dt);
  warnOfVolt();
  if (pilot.nitro > 0) boostTimer = Math.max(boostTimer, pilot.nitro);
  powerupHud.frame(pilot, warn, raceState.lap >= 2);
}

(
  window as Window & {
    antcartsDebug?: () => {
      phase: GamePhase;
      speedMps: number;
      heading: number;
      lapLengthMeters: number;
      variantId: string;
      lap: number;
      nextCheckpointIndex: number;
      boostTimer: number;
      sectionKind: string;
      position: { x: number; z: number };
      aiSpeeds: { speed: number; baseSpeed: number }[];
    };
  }
).antcartsDebug = () => ({
  trackId,
  wake: tactics.wake,
  slings: tactics.passes,
  tactics: tactics.commands,
  cuts: battle.splits,
  tape: lapTape
    ? {
        elapsed: lapTape.elapsed,
        ticks: lapTape.ticks,
        times: lapTape.times,
        pb: lapTape.best?.ticks,
        ghost: ghost?.active,
        visible: ghost?.visible,
        position: ghost?.position.toArray(),
        persisted: lapTape.persisted,
      }
    : null,
  surfaces: plan,
  surface: traversal.mode,
  routeMeters: traversal.d,
  flight: { ...traversal.motion },
  onHighLine: traversal.upper,
  upperCount: traversal.upperCount,
  rings: traversal.rings,
  depth: traversal.depth,
  flights: traversal.flights,
  dips: traversal.dips,
  exits: traversal.exits,
  landings: traversal.landings,
  lastLanding: traversal.landed,
  clean: traversal.clean,
  camClearance,
  /** Roll of the picture and turn of the kart, in radians. */
  roll: Math.asin(new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion).y),
  kartRoll: [kart.rotation.x, kart.rotation.y, kart.rotation.z],
  deckClearance: traversal.clearance,
  camera: camera.position.toArray(),
  // What the last picture showed, between two simulation steps.
  view: { kart: drawn.kart.toArray(), camera: drawn.camera.toArray(), lag: drawn.lag },
  botSurfaces: aiRacers.map((r) => r.surface.mode),
  build,
  entries,
  gear: trophies.equipped,
  story: story && { event: story.active.id, kit: storyKit, tune: vehicleConfig },
  foil: wearsGold(trophies),
  cup: cup && {
    id: cup.run.id,
    round: cup.run.finishes.length + 1,
    projected: projected?.(player, aiRacers, place(player, aiRacers)),
    result: cupFinish?.result,
  },
  finalKick,
  koi,
  press,
  shave,
  sailRun,
  pinball,
  sushi,
  trail: { ready: trailRun.ready, boosts: trailRun.boosts, equipped: locker.equipped },
  boxesDown: mysteryBoxes.filter((b) => b.cooldown > 0).length,
  train: trainAt(simTime, raceState.lap + 1),
  trainHits,
  dodges,
  alarm,
  boxesTaken,
  air: jumpAt(player.distance / lapLengthMeters),
  item: selectedPowerupId,
  combat: battle.riders.map((r) => ({ ...r })),
  projectiles: battle.shots.map((s) => s.kind),
  phase: screenManager.current,
  simTime,
  drift: drift.charge,
  slide: driftVisual,
  bend: bendAt(player.distance, Math.sign(kartDriveState.steer), raceState.speed, shortcut),
  lean: kartDriveState.drift,
  course: Math.atan2(-playerBody.velocity.x, -playerBody.velocity.z),
  pace: Math.hypot(playerBody.velocity.x, playerBody.velocity.z),
  yaw: playerHeading,
  impact,
  offWall,
  gate: splits.find((s) => s.gate)?.gate,
  mouth: { ...mouthAt(simTime) },
  gatePassed,
  lost,
  crew: aiRacers.map((r, i) => ({ slot: crew.slot(i), gap: r.distance - player.distance, turbo: crew.turbo[i], pull: r.pull })),
  soup: soup && { state: soup.state, front: soup.front % lapLengthMeters, speed: soup.speed, gap: soup.gap, soaked: [...soup.soaked] },
  /** What the next metres of an alley allow, for scripted drivers. */
  alleyPace: shortcut ? alleyPace() : undefined,
  rank: place(player, aiRacers),
  countdown,
  distance: player.distance,
  quality: {
    tier: graphicsManager.tier(),
    scale: graphicsManager.scaler.scale,
    dpr: renderer.getPixelRatio(),
    shadows: renderer.shadowMap.enabled,
  },
  resources: { printLimit, ...renderer.info.memory, programs: renderer.info.programs?.length },
  pad: {
    touches: raceUI.pad.contacts.size,
    axis: raceUI.held.steer,
    pitch: raceUI.held.pitch,
    auto: raceUI.auto(),
    braking: raceUI.held.brake,
    drifting: raceUI.held.drift,
    portrait: raceUI.portrait(),
    tricks: trickTotal,
  },
  calls: renderer.info.render.calls,
  triangles: renderer.info.render.triangles,
  lateral: getNearestTrackSample(kart.position).lateral,
  speedMps: Number(raceState.speed.toFixed(3)),
  heading: Number(playerHeading.toFixed(3)),
  lapLengthMeters: Number(lapLengthMeters.toFixed(1)),
  variantId: circuitKey,
  shortcut,
  height: kart.position.y,
  bank: shortcut ? 0 : THREE.MathUtils.radToDeg(tiltAt(player.distance / lapLengthMeters)),
  steer: kartDriveState.steer,
  lap: raceState.lap,
  nextCheckpointIndex: raceState.nextCheckpointIndex,
  boostTimer: Number(boostTimer.toFixed(2)),
  sectionKind: getCurrentTrackSection().kind,
  position: {
    x: Number(kart.position.x.toFixed(2)),
    z: Number(kart.position.z.toFixed(2)),
  },
  aiSpeeds: aiRacers.map((racer) => ({
    position: racer.group.position.toArray(),
    service: racer.service,
    heading: racer.heading,
    lane: racer.laneOffset,
    distance: racer.distance,
    speed: Number(racer.speed.toFixed(3)),
    baseSpeed: Number(racer.baseSpeed.toFixed(3)),
  })),
});

/** The road `ahead` metres from the kart, for scripted drivers in the browser
 * checks. `turn` is the heading change that points at `lane` there. */
(window as Window & { antcartsAhead?: unknown }).antcartsAhead = (ahead: number, lane = 0) => {
  const d = player.distance + ahead,
    t = THREE.MathUtils.euclideanModulo(d / lapLengthMeters, 1);
  const onBranch = shortcut && along(forkNear(player.distance / lapLengthMeters), t) < 1;
  const pose = onBranch ? servicePose(d, lane, { position: vec(), heading: 0, pitch: 0 }) : lanePose(d, lane, { position: vec(), heading: 0 });
  const to = pose.position.sub(kart.position);
  const { min, max } = pavedLimits(d);
  return {
    turn: angleTo(playerHeading, Math.atan2(-to.x, -to.z)),
    curvature: curvature(t),
    min,
    max,
    guide: tactics.guide(d),
    islands: islands.filter((o) => present(o, raceState.lap + 1)),
    forks: forks.map((f) => ({ name: f.name, side: f.side, mouth: f.mouth, run: f.run, start: f.cutIn * lapLengthMeters, end: f.cutOut * lapLengthMeters, open: present(f, raceState.lap + 1) })),
  };
};

function alleyPace() {
  const s = splits[forks.indexOf(forkNear(player.distance / lapLengthMeters))];
  if (!s.pace) return 17;
  const u = (((player.distance % lapLengthMeters) + 5 - s.start) / (s.end - s.start)) * (s.pace.length - 1);
  return s.pace[THREE.MathUtils.clamp(Math.round(u), 0, s.pace.length - 1)];
}
/** Heading change that points at a spot this many metres into a branch. */
(window as Window & { antcartsInto?: unknown }).antcartsInto = (i: number, metres: number) => {
  const to = forks[i].point(metres / forks[i].length).sub(kart.position);
  return angleTo(playerHeading, Math.atan2(-to.x, -to.z));
};

/** Lists scenery that stands in the way of a kart on a given lap (1 to 3). */
(window as Window & { antcartsCorridor?: unknown }).antcartsCorridor = async (lap = 1, from = 0, to = Infinity) => {
  const { probeCorridor } = await import("./render/corridorProbe");
  tickWorld?.(0.016, kart.position, simTime, lap, 0);
  tickRoad?.(simTime, lap, traversal.d);
  // The surface of a pool and the glider hoops are there to be driven through.
  const open = /^(Waterline|Updraft|FinishLine|Collision)/i;
  return probeCorridor(
    scene,
    (o) => (o.parent === scene && !worldParts.has(o)) || open.test(o.name) || open.test(String(o.userData.channel ?? "")) || !!o.userData.passable,
    lap, from, to,
  );
};

/** Checks the camera: which parts of the kart are hidden and by what, and how
 * many metres of the road ahead can be seen before a wall takes it away. */
let sightOf: ReturnType<typeof import("./render/corridorProbe").sight> | undefined;
(window as Window & { antcartsSight?: unknown }).antcartsSight = async () => {
  const open = /^(Waterline|Updraft|FinishLine|Collision|Tank|Culvert)/i;
  sightOf ??= (await import("./render/corridorProbe")).sight(
    scene,
    (o) => (o.parent === scene && !worldParts.has(o)) || open.test(o.name) || open.test(String(o.userData.channel ?? "")) || !!o.userData.passable,
  );
  camera.updateMatrixWorld();
  const eye = camera.position,
    hidden: string[] = [];
  const parts = { head: [0, 1.75, 0.1], body: [0, 0.75, 0], bowl: [0, 1.3, 1.3], left: [-0.95, 0.4, 0.9], right: [0.95, 0.4, 0.9], nose: [0, 0.4, -1.2] };
  const by: Record<string, number> = {};
  for (const [name, at] of Object.entries(parts)) {
    const hit = sightOf.block(eye, kart.localToWorld(vec().fromArray(at)));
    if (!hit) continue;
    hidden.push(name);
    const place = locate(hit.at, player.distance, shortcut, projection());
    const what = `${hit.by} lane ${place.lateral.toFixed(1)} up ${(hit.at.y - place.height).toFixed(1)}`;
    by[what] = (by[what] ?? 0) + 1;
  }
  const near = sightOf.clutter(camera, eye.distanceTo(kart.position) + 1, (p) => {
    const place = locate(p, player.distance, shortcut, projection());
    return p.y - place.height > 0.3;
  });
  let ahead = 0;
  for (let s = 6; s <= 60; s += 2) {
    const pose = shortcut ? servicePose(player.distance + (s * (splitsAt().end - splitsAt().start)) / splitsAt().length, 0, { position: vec(), heading: 0, pitch: 0 }) : lanePose(player.distance + s, 0, { position: vec(), heading: 0 });
    const p = pose.position.clone().add(new THREE.Vector3(0, 0.6, 0)),
      screen = p.clone().project(camera);
    if (Math.abs(screen.x) > 0.98 || Math.abs(screen.y) > 0.98 || screen.z > 1 || sightOf.block(eye, p)) break;
    ahead = s;
  }
  const box = new THREE.Vector3(0, 0, 0).applyMatrix4(kart.matrixWorld).project(camera),
    top = new THREE.Vector3(0, 1.95, 0).applyMatrix4(kart.matrixWorld).project(camera);
  const inside = locate(eye, player.distance, shortcut, projection()),
    rail = shortcut ? branchLimits(player.distance) : roadLimits(inside.progress * lapLengthMeters, raceState.lap);
  return { hidden, by, near, ahead, tall: (top.y - box.y) / 2, foot: (1 - box.y) / 2, x: box.x, wall: Math.min(inside.lateral - rail.min, rail.max - inside.lateral) };
};
const splitsAt = () => battle.splits.find((s) => Math.abs(player.distance % lapLengthMeters - (s.start + s.end) / 2) < (s.end - s.start) / 2 + 9) ?? battle.splits[0];

function shouldAutoStartRace(): boolean {
  return new URLSearchParams(window.location.search).get("start") === "1";
}

function makeCheckpointPoints(curve: THREE.CatmullRomCurve3, checkpointCount: number): THREE.Vector3[] {
  const points: THREE.Vector3[] = [];

  for (let i = 0; i < checkpointCount; i += 1) {
    const point = curve.getPointAt(i / checkpointCount);
    point.y = 0.05;
    points.push(point);
  }

  return points;
}

function makeTrackPickups() {
  const coin = paintPickup();
  if (!timeAttack)
    for (const t of itemRows)
      for (const lane of itemLanes(t)) {
        const distance = t * lapLengthMeters;
        const position = lanePose(distance, lane).position.clone();
        position.y += 1.06;
        mysteryBoxes.push({ position, distance, lane, cooldown: 0 });
      }
  for (const { placement } of coinStates) {
    const d = placement.progress * lapLengthMeters;
    // Move airborne floor stencils to the approach and landing runouts.
    if (d > plan.flight.start - 4 && d < plan.flight.end + 6) {
      placement.progress =
        (d < plan.flight.start + (plan.flight.end - plan.flight.start) / 2
          ? plan.flight.ramp - 12
          : plan.flight.end + 17) / lapLengthMeters;
      placement.lateralOffset = -3.3;
    }
    // Never leave a coin on a median. Move it to the narrower side.
    const at = placement.progress * lapLengthMeters;
    for (const o of islands)
      if (at > o.start - 3 && at < o.end + 3) placement.lateralOffset = o.lane + (o.lane > 0 ? 1 : -1) * (o.half + 2.4);
    const mesh = coin(placement.progress, placement.lateralOffset);
    coinMeshes.push({ mesh, base: mesh.position.clone(), pull: 0 });
  }
  for (const pad of pads)
    boostPads.push({ position: lanePose(pad.distance, pad.lane).position.clone(), service: false, cooldown: 0 });
  for (const f of forks)
    for (const pad of f.pads) {
      const d = (f.cutIn + pad.u * (f.cutOut - f.cutIn)) * lapLengthMeters;
      boostPads.push({ position: servicePose(d, pad.lane, expressPose).position.clone(), service: true, cooldown: 0 });
    }
}
function handleMysteryBoxes(deltaSeconds: number): void {
  for (let b = 0; b < mysteryBoxes.length; b++) {
    const box = mysteryBoxes[b],
      p = box.position;
    box.cooldown = Math.max(0, box.cooldown - deltaSeconds);
    if (box.cooldown < 1e-7) box.cooldown = 0;
    if (box.cooldown > 0) continue;
    for (let i = 0; i < cars.length; i++) {
      const r = battle.riders[i];
      if (
        r.service ||
        r.finished ||
        r.held >= 0 ||
        r.spin > 0 ||
        p.distanceToSquared(cars[i].position) > 2.02 ** 2
      )
        continue;
      box.cooldown = respawnSeconds;
      r.collected++;
      boxesTaken++;
      // The first box of a race is always a kind one: speed, a shield or a magnet.
      const roll = rollItem();
      const kind = !i && r.collected === 1 ? [0, 4, 5][Math.floor(roll * 3)] : Math.floor(roll * items.length);
      if (!i) grantMysteryBoxPowerup(kind);
      else {
        r.held = kind;
        r.delay = 0.76 + rollItem() * 1.9;
      }
      boxView?.take(b, cars[i], simTime, i ? -1 : kind);
      if (p.distanceToSquared(kart.position) < 145 ** 2) {
        fx.burst(p, 0x36ebff, 15);
        fx.burst(p, 0xff3377, 7);
      }
      break;
    }
  }
}

function grantMysteryBoxPowerup(kind: number) {
  selectedPowerupId = kind;
  const id = items[kind].id;
  if (story) loaners[id] = (loaners[id] ?? 0) + 1;
  else addPowerup(id, 1);
  sfxAudio.play("mysteryBox");
  score += 150;
  refreshPowerupHud();
  powerupHud.reveal();
}
function handleCoins(): void {
  if (coinLines) {
    // They hang at the height of the driver, on the road or on the way of a jump.
    const { count, note, at } = coinLines.take(kart.position, pilot.phase > 0 ? 8 : 1.85, raceState.lap, simTime);
    if (!count) return;
    addCoins(2 * Math.max(0, Math.min(count, paidCoins - coinsCollectedThisRace)));
    coinsCollectedThisRace += count;
    score += 40 * count;
    fx.burst(at, 0xffec2e, 7);
    updateCoinHud();
    // One line, one tune: a semitone higher with every coin.
    sfxAudio.play("coin", 0, 2 ** (Math.min(note, 14) / 12));
    return;
  }
  for (let i = 0; i < coinStates.length; i += 1) {
    const state = coinStates[i];
    const coinMesh = coinMeshes[i];
    if (coinMesh.pull > 0) {
      coinMesh.pull = Math.max(0, coinMesh.pull - fixedPhysicsStep);
      const f = 1 - coinMesh.pull / 0.22;
      coinMesh.mesh.position.lerpVectors(coinMesh.base, kart.position, f);
      coinMesh.mesh.position.y += Math.sin(Math.PI * f) * 1.8 + f * 0.75;
      if (!coinMesh.pull) {
        coinMesh.mesh.visible = false;
        fx.burst(coinMesh.mesh.position, 0xe8bbff, 10);
      }
    }
    if (state.collected) continue;
    if (pickupDistance(kart.position, coinMesh.mesh.position) < (pilot.phase > 0 ? 9 : 1.85)) {
      state.collected = true;
      if (pilot.phase > 0) coinMesh.pull = 0.22;
      else coinMesh.mesh.visible = false;
      coinsCollectedThisRace += 1;
      fx.burst(coinMesh.mesh.position, 0xffec2e, 12);
      // Award Crumb Coins to the persistent wallet + a score bonus.
      addCoins(10);
      score += 200;
      updateCoinHud();
      sfxAudio.play("coin");
    }
  }
}

function makeCheckpoints(points: readonly THREE.Vector3[]): Checkpoint[] {
  return points.map((point, index) => {
    return {
      position: point.clone(),
      index,
      passed: false,
    };
  });
}

function handleKeyDown(event: KeyboardEvent) {
  // Remember what is physically down in every phase. A key held through a pause
  // or a restart sends no second keydown once another key has been pressed.
  if (isDrivingKey(event.code) || /^Shift/.test(event.code)) heldKeys.add(event.code);
  if (event.repeat && ["Escape", "Space", "KeyQ", "KeyR", "KeyE", "Enter"].includes(event.code)) return;
  if (event.code === "Escape") {
    event.preventDefault();
    if (screenManager.current === "story") return campaign.back();
    if (screenManager.current === "trackSelect" || screenManager.current === "store") {
      if (cup || workshopOnly) return location.replace(exitCup(false));
      resetRaceForNextRace();
      screenManager.goto("menu");
    } else togglePause();
    return;
  }
  if (
    screenManager.current === "menu" &&
    event.code === "Enter" &&
    !(event.target instanceof HTMLButtonElement)
  ) {
    startScreen.querySelector<HTMLButtonElement>("[data-action=start]")!.click();
    return;
  }
  if (screenManager.current !== "race") return;
  event.preventDefault();
  if (event.code === "KeyR") {
    if (!skipRollOut()) resetRaceForNextRace();
    return;
  }
  setKey(event.code, true);
  if (isDrivingKey(event.code) && !drive.isRunning()) void startEngineAudio();
  if (event.code === "Space") activateSelectedPowerup();
  if (event.code === "KeyQ") cycleSelectedPowerup();
}

function togglePause(): void {
  if (skipRollOut()) return;
  if (screenManager.current === "paused") {
    screenManager.goto(phaseBeforePause);
    return;
  }

  if (screenManager.current === "race" || screenManager.current === "menu") {
    phaseBeforePause = screenManager.current;
    pauseScreen.refresh();
    screenManager.goto("paused");
  }
}

function activateSelectedPowerup() {
  const kind = selectedPowerupId;
  if (kind < 0 || countdown > 0 || screenManager.current !== "race" || pilot.spin > 0 || raceFinished) return;
  if (kind === 2 && pilot.airborne) return;
  if (spendItem(items[kind].id)) {
    battle.fire(0, kind);
    if (!story && kind === 0) unlockAchievement("sugar-rush");
    if (!story && kind === 4) unlockAchievement("formic-defender");
  }
  if (!raceStock()[items[kind].id]) selectedPowerupId = pickDefaultSelectedPowerup();
  refreshPowerupHud();
}
function cycleSelectedPowerup() {
  if (timeAttack) return;
  const stock = raceStock();
  for (let i = 1; i <= items.length; i++) {
    const k = (selectedPowerupId + i) % items.length;
    if (stock[items[k].id]) {
      selectedPowerupId = k;
      break;
    }
  }
  refreshPowerupHud();
}
function unlockAchievement(id: string): void {
  tryUnlockAndToast(achievementToaster, id);
}

function checkInventoryAchievements(): void {
  const inventory = loadInventory();

  if (inventory.ownedCosmetics.length >= 5) {
    unlockAchievement("hoarder");
  }
}

function isDrivingKey(code: string): boolean {
  return (
    code === "KeyW" ||
    code === "ArrowUp" ||
    code === "KeyS" ||
    code === "ArrowDown" ||
    code === "KeyA" ||
    code === "ArrowLeft" ||
    code === "KeyD" ||
    code === "ArrowRight"
  );
}

// W and Up are interchangeable on pavement. While airborne Up also controls
// pitch, so releasing it must not cancel a separately held accelerator.

function setKey(code: string, pressed: boolean) {
  if (code === "KeyE" && pressed) hop();
  if (pressed) heldKeys.add(code);
  else heldKeys.delete(code);
  syncInput();
}
function either(a: string, b: string) {
  return heldKeys.has(a) || heldKeys.has(b);
}
function syncInput() {
  const pad = raceUI.held;
  pullUp = heldKeys.has("ArrowUp");
  input.backward = either("KeyS", "ArrowDown") || pad.brake;
  input.forward = !input.backward && (either("KeyW", "ArrowUp") || pad.gas || raceUI.auto());
  const digital = Number(either("KeyA", "ArrowLeft")) - Number(either("KeyD", "ArrowRight"));
  input.steerAxis = digital || pad.steer;
  input.left = input.steerAxis > 0;
  input.right = input.steerAxis < 0;
  shift = either("ShiftLeft", "ShiftRight") || (traversal.mode !== "air" && pad.drift);
}
function clearDrivingInput() {
  raceUI.clear();
  input.steerAxis = 0;
  input.forward = input.backward = input.left = input.right = shift = pullUp = traversal.hopQueued = false;
}

function getKartForwardVector(): THREE.Vector3 {
  return direction.set(-Math.sin(playerHeading), 0, -Math.cos(playerHeading));
}

function getPlayerBodyPosition(): THREE.Vector3 {
  return bodyPoint.set(playerBody.position.x, playerBody.position.y, playerBody.position.z);
}

function updateKart(deltaSeconds: number): void {
  syncInput();
  boostTimer = Math.max(0, boostTimer - deltaSeconds);
  const m = traversal.motion,
    flying = m.mode === "air";
  const previousCharge = drift.charge;
  const bend = bendAt(player.distance, Math.sign(kartDriveState.steer), raceState.speed, shortcut);
  const bonus = drift.tick(deltaSeconds, !flying && shift, kartDriveState.steer, raceState.speed, bend);
  if (previousCharge < 0.46 && drift.charge >= 0.46) {
    raceUI.pulse(9);
    fx.stage(1);
  }
  if (previousCharge < 1 && drift.charge >= 1) {
    raceUI.pulse(16);
    fx.stage(2);
  }
  const scoop = shave?.carve(
    raceState.lap, player.distance, lapLengthMeters, traversal.lane,
    bonus > 0 && !shift && m.mode === "road" && !shortcut && pilot.spin <= 0 && raceState.speed > 10,
  );
  const carving = shave?.glazed && !shortcut;
  const boostedConfig = {
    ...vehicleConfig,
    maxSpeed: vehicleConfig.maxSpeed + m.speedCapDelta,
    turnRate: vehicleConfig.turnRate * m.turnScale,
    steeringResponse: vehicleConfig.steeringResponse * m.gripScale * (carving ? 0.86 : 1),
    driftReleaseSpeed: vehicleConfig.driftReleaseSpeed * m.gripScale * (carving ? 0.71 : 1),
    driftTurnBonus: vehicleConfig.driftTurnBonus * m.driftScale,
  };
  if (bonus) {
    if (pilot.spin <= 0) trailRun.release(m.mode);
    if (scoop) {
      if (scoop === 2) {
        trailRun.serve();
        boostTimer = Math.max(boostTimer, raceState.lap === 2 ? 3.1 : 2.05);
        if (raceState.lap === 2) finalKick = true;
        score += 640;
        raceUI.pulse(22);
      }
      panels.punch(scoop === 1 ? "SHAVE!!" : "AVALANCHE!!", kart.position, scoop === 1 ? 0x68f9ff : 0xff2870);
    } else if (bonus > 1) panels.punch("SKRR!!", kart.position, 0xccff00);
    boostTimer = Math.max(boostTimer, bonus);
    score += 180;
    chargeCue = 0.65;
    sfxAudio.play("turbo");
    fx.burst(kart.position, 0x33faff, 20);
  }
  if (m.mode === "road" && drift.charge > 0.09 && skidSound <= 0) {
    sfxAudio.play("rubber");
    skidSound = 1.4;
  }
  kartDriveState = stepArcadeKart(
    {
      ...kartDriveState,
      speed: raceState.speed,
      heading: playerHeading,
    },
    {
      controls: flying ? { ...input, backward: false, forward: true } : input,
      // Turning on grip alone scrubs a little speed. Sliding keeps all of it.
      speedLimit: boostedConfig.maxSpeed - (flying || shift ? 0 : 3.4 * kartDriveState.steer ** 2),
      boostTimer,
      surge: surge || undefined,
      shove: launched >= 0 && simTime < 1.4 ? launchShove : undefined,
      drifting: !flying && shift,
      finished: raceFinished,
      recover: pilot.grace > 0 && pilot.spin <= 0 ? recovery : 0,
      deltaSeconds,
    },
    boostedConfig,
  );
  // Maintain forward airspeed on a hit. A stalled glider cannot reverse into
  // the lip. Dive and flare affect trim without applying ground brakes.
  raceState.speed = flying
    ? Math.max(
        21,
        Math.min(
          vehicleConfig.boostSpeed,
          raceState.speed +
            (pilot.spin > 0
              ? -5
              : boostTimer > 0
                ? 9
                : (vehicleConfig.maxSpeed + m.speedCapDelta - raceState.speed) * 0.38) *
              deltaSeconds,
        ),
      )
    : pilot.spin > 0
      ? Math.min(6, kartDriveState.speed)
      : kartDriveState.speed;
  playerHeading = kartDriveState.heading;
  if (boostTimer <= 0 || raceState.speed >= surge) surge = 0;
  // Nothing to push against in the air on the way down from a gate.
  if (lost && traversal.motion.lift > 0.3) raceState.speed = Math.min(raceState.speed, 6);

  dragOffRoad(deltaSeconds);
  driftVisual = THREE.MathUtils.damp(
    driftVisual,
    shift ? kartDriveState.drift * 0.32 * m.driftScale : 0,
    14 * m.gripScale,
    deltaSeconds,
  );
  applyArcadeBodyVelocity(playerBody, playerHeading - driftVisual * 0.48, raceState.speed, deltaSeconds);
  const kick = getNearestTrackSample(kart.position).normal;
  thrown.multiplyScalar(Math.exp(-2.6 * deltaSeconds));
  playerBody.velocity.x += kick.x * pilot.push + thrown.x;
  playerBody.velocity.z += kick.z * pilot.push + thrown.z;
  const flow = shortcut || flying ? null : currentAt(player.distance, traversal.lane, raceState.lap);
  if (flow && traversal.motion.lift < 0.5) {
    const { tangent } = getNearestTrackSample(kart.position);
    const across = flow.across ?? 0;
    playerBody.velocity.x += tangent.x * flow.along + kick.x * across;
    playerBody.velocity.z += tangent.z * flow.along + kick.z * across;
  }
  playerBody.position.y = kart.position.y + DEFAULT_ARCADE_PHYSICS_TUNING.chassisCenterY;
  playerBody.aabbNeedsUpdate = true;
}

function syncKartFromPhysics(deltaSeconds: number): void {
  playerBody.velocity.y = 0;
  const p = getPlayerBodyPosition();
  let n = getNearestTrackSample(p);
  let service = chooseDeck(player.distance, n, shortcut, raceState.speed < 0, raceState.lap);
  // Pointing away from the fork is a choice as well.
  if (service && !shortcut && angleTo(playerHeading, Math.atan2(-n.tangent.x, -n.tangent.z)) > 0.14) service = false;
  if (service !== shortcut) {
    if (!service && n.raw >= 1) lastBranchExit = unwrap(player.distance, n.progress, lapLengthMeters);
    shortcut = service;
    n = locate(p, n.progress * lapLengthMeters, shortcut, kartProjection);
  }
  let d = n.progress * lapLengthMeters;
  offWall += deltaSeconds;
  if (meetGate(n, p)) {
    n = locate(p, splits.find((s) => s.gate)!.gate!.distance, false, kartProjection, 28);
    d = n.progress * lapLengthMeters;
    player.distance = unwrap(player.distance, n.progress, lapLengthMeters);
    playerBody.position.x = p.x;
    playerBody.position.z = p.z;
    playerBody.velocity.set(thrown.x, 0, thrown.z);
  }
  if (shortcut) branchLimits(d, rails);
  else roadLimits(d, raceState.lap, rails);
  // The nose needs more room than the flank, so it does not poke into a house.
  const into = intoWall(n.tangent, Math.sign(n.lateral) || 1);
  let nose = wallBerth(into) - wallBerth(0);
  // Past the rail lies a wall, or the other road of an alley's mouth.
  // Where rough ground lies beside the road, an alley crosses it on its own
  // paving, and that begins at the paint.
  const past = Math.max(rails.min - n.lateral, n.lateral - rails.max);
  const paint = edges(n.progress),
    ground = kart.position.y - traversal.motion.lift;
  let other = !shortcut || past > -nose ? throughMouth(p, d, ground, shortcut, raceState.lap) : null;
  // Inside the street both roads are one. Only a ramp takes a kart up with it.
  if (other && !shortcut && past <= -nose && n.lateral >= -paint.left && n.lateral <= paint.right && other.height - n.height < rampStep) other = null;
  if (other && (!shortcut || past > 0)) {
    if (shortcut) lastBranchExit = unwrap(player.distance, other.progress, lapLengthMeters);
    shortcut = !shortcut;
    n = locate(p, other.progress * lapLengthMeters, shortcut, kartProjection, 40);
    d = n.progress * lapLengthMeters;
    player.distance = unwrap(player.distance, n.progress, lapLengthMeters);
    if (shortcut) branchLimits(d, rails);
    else roadLimits(d, raceState.lap, rails);
  }
  traversal.lap = raceState.lap;
  chooseSurface(traversal, plan, d, n.lateral, shortcut, raceState.speed >= 0);
  const air = traversal.mode === "air";
  if (air) nose = 0;
  const bounds = landingBounds(traversal, plan, rails.min + nose, rails.max - nose);
  if (!other && (n.lateral < bounds.min || n.lateral > bounds.max)) {
    const sign = n.lateral < bounds.min ? -1 : 1;
    againstWall(n, sign, (sign < 0 ? bounds.min : bounds.max) - n.lateral, air, deltaSeconds);
    n = locate(p, d, shortcut, kartProjection);
  }
  const flank = shortcut || air ? null : rampFlank(p, d, ground, raceState.lap);
  if (flank) {
    const side = Math.sign(flank.p.lateral) || 1;
    againstWall(flank.p, -side, side * Math.min(flank.depth, 24 * deltaSeconds), false, deltaSeconds);
    n = locate(p, d, false, kartProjection);
  }
  const median = shortcut || air || traversal.motion.lift > 1.1 ? null : medianAt(d, n.lateral, raceState.lap);
  if (median) {
    // Straight into the nose is a crash. The flank is a wall like any other.
    if (median.nose && median.depth > 0.6) bump(0.5, median.side * -0.8, 1, true);
    againstWall(n, -median.side, median.side * Math.min(median.depth, 24 * deltaSeconds), false, deltaSeconds);
    n = locate(p, d, false, kartProjection);
  }
  player.distance = unwrap(player.distance, n.progress, lapLengthMeters);
  const m = traversal.motion;
  if (traversal.launch) raceState.speed = Math.max(31, raceState.speed);
  // Moving uses up the hop. Remember that it was asked for: in the air behind a
  // ramp it is a trick.
  const flick = traversal.hopQueued;
  moveOnSurface(
    traversal,
    plan,
    deltaSeconds,
    n.height + 0.012,
    raceState.speed,
    kartDriveState.steer,
    THREE.MathUtils.clamp(
      // Shift also drifts. Held for the bend behind the landing, it used to
      // raise the nose at touchdown and turn a clean landing into a hard one.
      Number(input.backward) -
        Number(pullUp || (either("ShiftLeft", "ShiftRight") && traversal.progress < 0.78)) +
        raceUI.held.pitch,
      -1,
      1,
    ),
    shift,
  );
  kart.position.set(p.x, m.height, p.z);
  const climb = Math.atan2(upperHeight(traversal, plan, d + 1) - upperHeight(traversal, plan, d - 1), 2);
  kart.rotation.set(
    n.pitch * (1 - 0.47 * m.wing) + climb * 0.7 + m.pitch,
    playerHeading + driftVisual + spinAngle(pilot.spin),
    n.tilt + kartDriveState.steer * 0.031 + m.bank,
    "YXZ",
  );
  if (traversal.launch) {
    sfxAudio.play("winglock");
    trickDone = false;
    if (trickArmed) hop();
    trickArmed = false;
  }
  if (!traversal.approach) trickArmed = false;
  // Off a crest the hop button is a trick, as it is off a glider ramp.
  if (traversal.hang > 0 && flick && !crestTrick) {
    crestTrick = true;
    rollAt = simTime;
    panels.punch("FLIP!!", kart.position, 0x26ffec);
    sfxAudio.play("updraft");
  }
  if (traversal.touch > 0.28) {
    sfxAudio.play("thud");
    jolt = Math.max(jolt, 0.5);
    if (crestTrick) {
      boostTimer = Math.max(boostTimer, 0.95 + vehicleConfig.trick);
      score += 150;
      sfxAudio.play("turbo");
      fx.burst(kart.position, 0xcaff1b, 16);
      raceUI.pulse(18);
    }
  }
  if (traversal.hang <= 0) crestTrick = false;
  if (simTime - rollAt < 0.6 && (traversal.mode === "air" || traversal.hang > 0) && !reduced) {
    const t = THREE.MathUtils.smoothstep(simTime - rollAt, 0, 0.6);
    kart.rotation.z += 2 * Math.PI * t;
  }
  if (m.landed) trailRun.land(m.landing === "clean", traversal.upper, trickDone);
  if (sailRun) {
    const snag = sailRun.update(raceState.lap, traversal, raceState.speed > 0);
    if (snag === 3) {
      boostTimer = Math.max(boostTimer, sailRun.boost);
      if (!timeAttack) pilot.shield = Math.max(pilot.shield, sailRun.guard);
      score += 450;
      panels.punch("MUTINY!!", kart.position, 0xffbf1d);
      raceUI.pulse(26);
      if (raceState.lap === 2) finalKick = true;
    } else if (snag) {
      trailRun.snag(snag);
      score += 175;
      sfxAudio.play("updraft");
      raceUI.pulse(12);
      fx.burst(kart.position, snag === 1 ? 0xff4027 : 0xffdd29, 20);
      panels.punch(snag === 1 ? "SNIP!" : "SAIL!!", kart.position, 0xffd235);
    }
  }
  if (m.landed && trickDone && m.landing === "clean") {
    trickTotal++;
    raceUI.pulse(24);
    score += 275;
    boostTimer = Math.max(boostTimer, 1.25 + vehicleConfig.trick);
    panels.punch("STUCK!!", kart.position, 0xcaff1b);
  }
  if (traversal.splash) sfxAudio.play("submerge");
  if (traversal.tookRing) {
    sfxAudio.play("updraft");
    score += 125;
    fx.burst(kart.position, 0x95ffff, 12);
  }
  if (traversal.exit || m.landed) {
    const extra = traversal.exit ? vehicleConfig.resurface :
      m.landing !== "clean" ? 0 : trickDone ? vehicleConfig.trick : vehicleConfig.landing;
    boostTimer = Math.max(boostTimer, traversal.boost + extra);
    if (m.landed) sfxAudio.play("winglock");
    if (traversal.exit || m.boost > 0) {
      sfxAudio.play("turbo");
      score += traversal.upper ? 400 : 180;
      fx.burst(kart.position, traversal.exit ? 0x62eaff : 0xdaff43, 26);
    } else {
      sfxAudio.play("thud");
      impact = Math.max(0.4, impact);
    }
  }
  raceState.speed += m.speedDelta;
  playerBody.position.y = kart.position.y + DEFAULT_ARCADE_PHYSICS_TUNING.chassisCenterY;
  playerBody.aabbNeedsUpdate = true;

  const forward = getKartForwardVector();
  const actualForwardSpeed = playerBody.velocity.x * forward.x + playerBody.velocity.z * forward.z;
  const actualHorizontalSpeed = Math.hypot(playerBody.velocity.x, playerBody.velocity.z);
  const targetSpeed =
    Math.sign(raceState.speed || actualForwardSpeed || 1) *
    Math.max(actualHorizontalSpeed, Math.abs(raceState.speed) * 0.45);

  if (!air && offWall > 0 && Math.abs(raceState.speed) > 8 && actualHorizontalSpeed < Math.abs(raceState.speed) * 0.52) {
    raceState.speed = THREE.MathUtils.lerp(
      raceState.speed,
      Math.max(targetSpeed, nudgeAhead()),
      1 - Math.exp(-7 * deltaSeconds),
    );
  }
}

// Rivals are kinematic, so running into a tail was like hitting a moving wall
// and cost up to half the speed. Shove that kart along and settle at its pace.
function nudgeAhead() {
  const me = battle.riders[0];
  for (let i = 0; i < aiRacers.length; i++) {
    const other = battle.riders[i + 1],
      rival = aiRacers[i];
    if (rival.finish !== null || rival.stun > 0 || rival.service !== shortcut) continue;
    if (Math.abs(other.lane - me.lane) > 1.9 || Math.abs(other.lift - me.lift) > 1.2) continue;
    const ahead = battle.gap(other, me);
    if (ahead < 0.8 || ahead > 3.4) continue;
    if (rubbed <= 0) {
      rival.speed += Math.min(5, Math.max(0, raceState.speed - rival.speed) * 0.4);
      touch(rival.group.position, 0);
    }
    return rival.speed;
  }
  return 0;
}
const rubPoint = vec();
/** Sparks, a tap and a small shake where two karts meet. */
function touch(other: THREE.Vector3, pan: number) {
  rubbed = 0.3;
  jolt = Math.max(jolt, 0.4);
  fx.burst(rubPoint.copy(other).add(kart.position).multiplyScalar(0.5), 0xffb13d, 10);
  sfxAudio.play("tap", pan);
  raceUI.pulse(10);
}

function inkSheet(run: PrintRun) {
  const stamp = run.tick(
    raceState.lap,
    player.distance - raceState.lap * lapLengthMeters,
    traversal.lane,
    raceState.speed > 0 && pilot.spin <= 0 && traversal.mode === "road",
  );
  if (!stamp) return;
  const tint = stamp === 1 ? 0x05e3ff : stamp === 2 ? 0xff237d : 0xffda18;
  fx.burst(kart.position, tint, 18);
  score += 125;
  raceUI.pulse(stamp === 4 ? 17 : 9);
  if (run.mask === 7) {
    trailRun.overprint(run.mask);
    score += 625;
    boostTimer = Math.max(boostTimer, run.lap === 2 ? 3.5 : 2.45);
    overdrive();
    if (run.lap === 2) finalKick = true;
    panels.punch("PRINT!!", kart.position, 0xffda18);
    sfxAudio.play("turbo");
  } else {
    sfxAudio.play("updraft");
    boostTimer = Math.max(boostTimer, 0.42);
  }
}

function catchGoldFins(current: KoiCurrent) {
  const hit = current.tick(
    raceState.lap,
    traversal.d,
    getNearestTrackSample(kart.position).lateral,
    traversal.mode === "water" && pilot.spin <= 0 && raceState.speed > 0,
  );
  if (!hit) return;
  trailRun.goldGate(hit);
  score += hit * 100;
  fx.burst(kart.position, 0xffca28, hit === 1 ? 9 : 18);
  raceUI.pulse(hit === 1 ? 7 : 15);
  if (hit === 2) {
    boostTimer = Math.max(boostTimer, raceState.lap === 2 ? 2.8 : 1.9);
    overdrive();
    panels.punch("KOI!!", kart.position, 0xffcd25);
    sfxAudio.play("turbo");
    if (raceState.lap === 2) finalKick = true;
  } else if (hit === 3) {
    boostTimer += 0.75;
  }
}

function handleBoostPads(): void {
  if (pilot.spin > 0 || traversal.mode === "air") return;
  const d = player.distance - 2 * lapLengthMeters;
  if (
    !finalKick &&
    !shortcut &&
    raceState.lap === 2 &&
    ((trackId === "yuzu" && d > 38 && d < 50 && Math.abs(pilot.lane) <= 6) ||
      (trackId === "tokyo" && d > 155 && d < 174 && Math.abs(pilot.lane + 5) < 2.6) ||
      (trackId === "roof" && d > 75 && d < 90 && Math.abs(pilot.lane) < 3))
  ) {
    finalKick = true;
    boostTimer = 2.8;
    overdrive();
    if (trackId === "yuzu") {
      panels.punch("POP!!", kart.position, 0xff8417);
      fx.burst(kart.position, 0xffff56, 30);
    } else panels.punch(trackId === "roof" ? "SPLASH!!" : "SIDE B!!", kart.position, 0x00eaff);
    sfxAudio.play("turbo");
  }
  for (const pad of boostPads) {
    if (
      pad.cooldown <= 0 &&
      pad.service === shortcut &&
      kart.position.distanceTo(pad.position) < (pilot.phase > 0 ? 9 : 3.16)
    ) {
      boostTimer = Math.max(boostTimer, 1.15);
      sfxAudio.play("turbo");
      fx.burst(kart.position, 0x21f6ef, 20);
      pad.cooldown = 2.4;
      score += 150;
    }
  }
}

/** Nothing here turns the kart. Leaving the paint costs speed, and that is all
 * the road does about it. A boost carries straight across. */
function dragOffRoad(dt: number) {
  if (shortcut || traversal.mode !== "road" || traversal.upper || traversal.motion.lift > 0.3) return;
  const depth = rough(player.distance, getNearestTrackSample(getPlayerBodyPosition()).lateral);
  if (depth < 0.3) lost = false;
  if (depth < 0.4 || raceState.speed < 5) return;
  // It rattles and throws grit, so the lost speed has a visible cause.
  jolt = Math.max(jolt, 0.42 * depth);
  if (dust <= 0) {
    dust = 0.06;
    fx.burst(kart.position, 0xb9a6dd, 3);
    raceUI.pulse(6);
  }
  const crawl = lost ? 9 : 13;
  if (boostTimer <= 0 && pilot.phase <= 0 && raceState.speed > crawl)
    raceState.speed = Math.max(crawl, raceState.speed - 27 * depth * dt);
}
/** The moving stretch of road under a kart, if any. */
function currentAt(distance: number, lane: number, lap: number) {
  const d = THREE.MathUtils.euclideanModulo(distance, lapLengthMeters);
  return currents.find(
    (c) => present(c, lap + 1) && d >= c.start && d < c.end && lane >= (c.from ?? -Infinity) && lane <= (c.to ?? Infinity),
  );
}
const rails = { min: 0, max: 0 };
const thrown = vec();
/** Lets a kart fall from `drop` metres above the ground it now belongs to, after
 * a small hop. */
function tumble(s: typeof traversal, drop: number) {
  const m = s.motion;
  m.lift = Math.max(0, drop) + 0.05;
  m.jumping = true;
  m.velocityY = s.rise = 4.2;
  s.floor = NaN;
  s.climb = s.loose = 0;
  s.hang = 0.01;
}
function boing(at: THREE.Vector3) {
  const pan = THREE.MathUtils.clamp((at.x - kart.position.x) / 20, -1, 1);
  sfxAudio.play("thud", pan, 0.7);
  sfxAudio.play("rubber", pan, 1.5);
  fx.burst(at, 0xff9ec4, 14);
}
/** Whether the kart is past the gate of the alley it is in. */
let gatePassed = false;
/** From being thrown back by a gate until the wheels are on the road again. */
let lost = false;
/** A gate that is shut works like a big soft wall. It throws the kart back and
 * down to the ground in front of it, and from there on the player drives. */
function meetGate(n: ReturnType<typeof projection>, p: THREE.Vector3) {
  if (!shortcut) {
    gatePassed = false;
    return false;
  }
  const fork = forkNear(n.progress),
    gate = splits[forks.indexOf(fork)].gate;
  if (!gate || gatePassed || raceState.speed <= 0) return false;
  const along = n.raw * fork.length;
  if (along < gate.at - gateNose || along > gate.at + 2) return false;
  if (gateLets(gate, simTime)) {
    gatePassed = true;
    return false;
  }
  thrown.copy(n.tangent).multiplyScalar(-7.5);
  p.addScaledVector(n.tangent, gate.at - gateNose - 0.2 - along);
  shortcut = false;
  lost = true;
  tumble(traversal, kart.position.y - locate(p, gate.distance, false, kartProjection, 28).height);
  boing(kart.position);
  bump(0.18, 0, 0.8, true);
  raceState.speed = Math.max(4, Math.min(6, raceState.speed));
  panels.punch("BOING!!", kart.position, 0xff9ec4);
  return true;
}
/** Angle at which the kart drives into the wall on that side, 0 to a quarter
 * turn. Negative sides are left. */
function intoWall(tangent: THREE.Vector3, side: number) {
  const heading = playerHeading + (raceState.speed < 0 ? Math.PI : 0);
  const yaw = angleTo(Math.atan2(-tangent.x, -tangent.z), heading);
  return Math.asin(THREE.MathUtils.clamp(-side * Math.sin(yaw), 0, 1));
}
/** A wall, a rail or the flank of a median. It costs speed and throws the kart a
 * little way back. It never turns it: the nose stays where the player points it,
 * and the kart slides along like that. `side` points into the wall and `shift` is
 * how far the kart has to go sideways to be out of it. */
function againstWall(n: ReturnType<typeof projection>, side: number, shift: number, air: boolean, dt: number) {
  const v = playerBody.velocity,
    p = playerBody.position;
  p.x += n.normal.x * shift;
  p.z += n.normal.z * shift;
  bodyPoint.set(p.x, p.y, p.z);
  const out = side * (v.x * n.normal.x + v.z * n.normal.z);
  if (out <= 0) return;
  v.x -= n.normal.x * side * out;
  v.z -= n.normal.z * side * out;
  if (air) return;
  const into = intoWall(n.tangent, side),
    speed = Math.abs(raceState.speed),
    sign = Math.sign(raceState.speed) || 1;
  // Pressed against it for a while is one touch, not sixty a second.
  const fresh = offWall > 0.25;
  offWall = 0;
  const hit = speed * Math.sin(into);
  if (fresh) {
    pilot.push -= side * wallBounce(hit);
    const force = wallForce(into, speed);
    if (force > 0.12) bump(1, side * 0.8, force, true);
    else if (hit > 1.5) {
      // A brush: sparks and a scrape, and on it goes.
      fx.burst(rubPoint.set(p.x, kart.position.y + 0.3, p.z).addScaledVector(n.normal, side * 0.9), 0xffc46b, 7);
      sfxAudio.play("tap", side * 0.8, 0.9);
      raceUI.pulse(6);
    }
  }
  raceState.speed = sign * wallSlide(speed, into, fresh, dt);
  // Head on, the throttle still pushes it along, whichever way it leans.
  const lean = Math.cos(angleTo(Math.atan2(-n.tangent.x, -n.tangent.z), playerHeading)) * sign;
  const way = (slideWay = wallWay(lean, fresh ? 0 : slideWay));
  const along = v.x * n.tangent.x + v.z * n.tangent.z,
    least = Math.min(speed, wallCrawl);
  if (input.forward && along * way < least) {
    v.x += n.tangent.x * (way * least - along);
    v.z += n.tangent.z * (way * least - along);
  }
}
function missingRoad() {
  return [
    ...gaps.map((g) => ({ start: g.start, end: g.end, service: false })),
    ...forks.flatMap((f) => {
      const at = (u: number) => (f.cutIn + u * (f.cutOut - f.cutIn)) * lapLengthMeters;
      return f.gap ? [{ start: at(f.gap.start), end: at(f.gap.end), service: true }] : [];
    }),
  ];
}
function getCurrentTrackSection() {
  if (traversal.mode !== "road") return { kind: traversal.mode };
  if (shortcut) return { kind: "express" };
  return { kind: Math.abs(tiltAt(player.distance / lapLengthMeters)) > 0.25 ? "bank" : "straight" };
}
function getNearestTrackSample(position: THREE.Vector3) {
  return locate(position, player.distance, shortcut, kartProjection);
}

function angleTo(current: number, target: number): number {
  return Math.atan2(Math.sin(target - current), Math.cos(target - current));
}
function lerpAngle(current: number, target: number, alpha: number): number {
  return current + angleTo(current, target) * alpha;
}

function updateCheckpoints(): void {
  const target = checkpoints[raceState.nextCheckpointIndex];
  const gate = (raceState.lap + (target.index || checkpoints.length) / checkpoints.length) * lapLengthMeters;
  if (lapTape && !raceFinished) {
    const crosses = target.index === 0 && player.distance >= gate;
    lapTape.step(
      player.distance - raceState.lap * lapLengthMeters,
      kart.position,
      kart.quaternion,
      raceState.speed,
      kartDriveState.steer,
      traversal.motion.wing,
      traversal.motion.prop,
      crosses,
    );
  }
  if (!raceFinished && player.distance >= gate) {
    target.passed = true;
    score += 500;
    const passedIndex = raceState.nextCheckpointIndex;
    raceState.nextCheckpointIndex = (raceState.nextCheckpointIndex + 1) % checkpoints.length;

    if (passedIndex === 0) {
      raceState.lap += 1;
      lapTimes.push(simTime - lastLapAt);
      bestLap = Math.min(bestLap, simTime - lastLapAt);
      lastLapAt = simTime;
      lapCue = 1.25;
      score += 2000;

      if (raceState.lap >= totalRaceLaps) {
        player.finish = simTime;
        raceState.speed = Math.min(raceState.speed, vehicleConfig.maxSpeed);
        finishRace();
      }

      for (const checkpoint of checkpoints) {
        checkpoint.passed = false;
      }
    }
  }
}

function pickupDistance(a: THREE.Vector3, b: THREE.Vector3) {
  return shortcut ? Infinity : a.distanceTo(b);
}

function rivalSpeed(i: number) {
  if (cup) return cupCruise(cup.run, entries[i]) + course.pace;
  return 25.15 + course.pace - i * 0.62 + (aiConfigs[i].maxSpeed - 28) * 0.44;
}
function makeAiRacers(): AiRacer[] {
  return [0x32d774, 0xffc522, 0x297cff, 0xad4aff, 0x00e5ff, 0xff7821, 0xff54a1].map((color, i) => {
    const group = createRacer(kit, color, entries[i].driver, entries[i].kart);
    // Keep Mica recognizable across random vehicle pairings and all three cups.
    if (story && i === micaIndex) equipRacer(group, null, ["#6634ff", "#17eff8", "#ffbc25"]);
    const distance = startOffset(i);
    const laneOffset = gridLane(i);
    const pose = lanePose(distance, laneOffset);
    group.position.copy(pose.position);
    group.rotation.order = "YXZ";
    group.rotation.y = pose.heading;
    const body = createAiKartBody(pose.position, pose.heading, kartPhysicsMaterial);
    resetBodyPose(body, pose.position, pose.heading);
    physicsWorld.addBody(body);
    scene.add(group);
    const baseSpeed = rivalSpeed(i);
    return {
      surface: newTraversal(),
      service: false,
      heading: pose.heading,
      body,
      group,
      laneOffset,
      distance,
      finish: null,
      baseSpeed,
      speed: baseSpeed,
      stun: 0,
      offset: 0,
      nitro: 0,
    };
  });
}

/** A rival's boost looks and sounds like one of the player's, only further away. */
function boast(i: number, slide: boolean) {
  const { position } = aiRacers[i].group;
  if (position.distanceToSquared(kart.position) > 34 ** 2) return;
  fx.burst(position, slide ? 0x33faff : 0x21f6ef, 14);
  sfxAudio.play("turbo", THREE.MathUtils.clamp((position.x - kart.position.x) / 20, -1, 1), slide ? 1.12 : 0.94);
}
function updateAiRacers(dt: number) {
  aiRacers.forEach((r, i) => {
    if (r.finish !== null) {
      r.body.velocity.setZero();
      return;
    }
    const state = battle.riders[i + 1],
      spec = aiConfigs[i];
    r.stun = state.spin;
    r.nitro = state.nitro;
    r.offset = THREE.MathUtils.clamp((r.offset + state.push * dt) * Math.exp(-dt * 1.32), -4.5, 4.5);
    const cmd = tactics.commands[i];
    const s = r.surface;
    // Boosts, tows and hits set a target. Reaching it takes a moment, as it
    // does for the player, so a rival no longer teleports between speeds.
    const gap = r.distance - player.distance,
      left = lapLengthMeters * totalRaceLaps - player.distance;
    r.pull = raceFinished ? 1 : crew.pull(i, gap, left);
    if (crew.tick(dt, i, gap, left, simTime, cmd.exit, s.mode === "road" && r.stun <= 0 && !r.service && !raceFinished)) boast(i, true);
    if (s.mode !== "air" && r.stun <= 0)
      for (const pad of boostPads)
        if (pad.service === r.service && r.group.position.distanceToSquared(pad.position) < 2.6 ** 2 && crew.pad(i, gap)) boast(i, false);
    const swims = !!soup && soup.soaked[i + 1] > 0;
    // In front of the soup they hurry, behind it nobody drives into its back.
    const wake = soup && !swims && !r.service && s.mode !== "air" ? soup.advice(r.distance) : undefined;
    if (wake) r.pull = Math.max(r.pull ?? 1, 1 + 0.16 * wake.hurry);
    const bend = swims ? soakPace : r.service || s.mode === "air" ? Infinity : Math.min(cmd.corner, cmd.hold, wake?.limit ?? Infinity);
    const goal =
      s.mode === "air"
        ? Math.max(
            21,
            (r.nitro > 0 ? spec.boostSpeed : 29 + (i % 4)) + s.motion.speedCapDelta - (r.stun > 0 ? 8 : 0),
          )
        : r.stun > 0
          ? 4
          : r.nitro > 0 || s.boost > 0
            ? Math.min(spec.boostSpeed, bend)
            : cmd.sling > 0 || crew.turbo[i] > 0
              ? Math.min(spec.boostSpeed, bend, Math.max(35, r.speed + dt * spec.acceleration))
              : Math.min(
                  bend,
                  cmd.limit,
                  (cmd.cruise + (state.phase > 0 ? 2 : 0)) *
                    Math.min(1, ((quick.includes(i) ? 1.6 : 1) * simTime * spec.acceleration) / 23),
                );
    const braking = r.stun > 0 ? 120 : swims || goal >= cmd.limit || goal >= cmd.hold ? 60 : 18;
    const speed = (r.speed = approach(r.speed, goal, (state.grace > 0 ? recovery : 40) * dt, braking * dt));
    const flow = r.service || s.mode === "air" ? undefined : currentAt(r.distance, r.laneOffset, s.lap);
    r.distance = tactics.advance(i, r.distance, dt * (speed + (flow?.along ?? 0)), r.offset);
    r.service = cmd.service;
    if (cmd.thrown) {
      cmd.thrown = false;
      r.speed = 5;
      r.offset = 0;
      tumble(s, splits.find((f) => f.gate)!.gate!.drop);
      if (r.group.position.distanceToSquared(kart.position) < 60 ** 2) boing(r.group.position);
    }
    r.body.collisionFilterMask = shortcut === r.service ? -1 : 0;
    if (r.distance >= lapLengthMeters * totalRaceLaps) {
      r.finish = simTime;
      r.body.collisionFilterMask = 0;
    }
    const previousLane = r.laneOffset;
    r.laneOffset = cmd.lane + r.offset;
    const d = THREE.MathUtils.euclideanModulo(r.distance, lapLengthMeters);
    const raised = plan.highLanding.raised !== false;
    if (raised && !r.service && d >= plan.flight.ramp && d < plan.highLanding.end && gridLane(i) > 1) {
      const mix =
        ease(plan.flight.ramp, plan.rings[1].distance, d) *
        (1 - ease(plan.highLanding.end - 12, plan.highLanding.end, d));
      r.laneOffset = THREE.MathUtils.lerp(r.laneOffset, plan.highLanding.lane + ((i % 3) - 1) * 1.55, mix);
    }
    s.lap = THREE.MathUtils.clamp(Math.floor(r.distance / lapLengthMeters), 0, 2);
    chooseSurface(s, plan, d, r.laneOffset, r.service, true);
    const rails = r.service ? branchLimits(d) : roadLimits(d, s.lap);
    const bounds = landingBounds(s, plan, rails.min, rails.max);
    if (raised && !r.service && d >= plan.highLanding.end - 12 && d < plan.highLanding.end + 52)
      r.laneOffset = mergeRivalLane(previousLane, r.laneOffset, dt);
    r.laneOffset = THREE.MathUtils.clamp(r.laneOffset, bounds.min, bounds.max);
    positionRival(r, dt);
  });
}

function positionRival(r: AiRacer, dt: number) {
  const pose = r.service
    ? servicePose(r.distance, r.laneOffset, expressPose)
    : lanePose(r.distance, r.laneOffset);
  // Ease orientation across junctions. The Metro merge changes tangent by 64 degrees.
  r.heading = dt > 0 ? lerpAngle(r.heading, pose.heading, 1 - Math.exp(-19 * dt)) : pose.heading;
  const t = THREE.MathUtils.euclideanModulo(r.distance / lapLengthMeters, 1);
  const s = r.surface,
    m = s.motion;
  if (dt > 0) {
    moveOnSurface(
      s,
      plan,
      dt,
      pose.position.y + 0.012,
      r.speed,
      0.39 * Math.sin(r.distance * 0.047 + r.laneOffset),
      s.progress < 0.67 && r.laneOffset > 3 ? -0.45 : 0,
      false,
    );
    pose.position.y = m.height;
  }
  const slope = Math.atan2(upperHeight(s, plan, s.d + 1) - upperHeight(s, plan, s.d - 1), 2);
  r.group.position.copy(pose.position);
  r.group.rotation.set(
    (r.service ? expressPose.pitch : pitchAt(t, r.laneOffset)) * (1 - 0.47 * m.wing) +
      slope * 0.7 +
      m.pitch,
    r.heading + spinAngle(r.stun),
    (r.service ? 0 : laneTilt(t, r.laneOffset)) + m.bank,
    "YXZ",
  );
  const b = r.body;
  b.position.y = pose.position.y + DEFAULT_ARCADE_PHYSICS_TUNING.chassisCenterY;
  b.aabbNeedsUpdate = true;
  if (dt > 0) {
    b.velocity.set((pose.position.x - b.position.x) / dt, 0, (pose.position.z - b.position.z) / dt);
    b.quaternion.setFromEuler(0, r.heading, 0);
  } else {
    resetBodyPose(b, pose.position, pose.heading);
    b.collisionFilterMask = -1;
  }
}

function resetRivals() {
  crew.reset();
  tactics.reset();
  aiRacers.forEach((r, i) => {
    Object.assign(r, {
      surface: Object.assign(r.surface, newTraversal()),
      service: false,
      distance: startOffset(i),
      finish: null,
      stun: 0,
      offset: 0,
      nitro: 0,
      baseSpeed: rivalSpeed(i),
      speed: rivalSpeed(i),
      laneOffset: gridLane(i),
    });
    positionRival(r, 0);
  });
}

function getAiRacerPose(progress: number, laneOffset: number, pose: typeof aiPose) {
  const pos = trackCurve.getPointAt(progress, pose.position);
  const tan = trackCurve.getTangentAt(progress, tangentScratch).normalize();
  pos.x -= tan.z * laneOffset;
  pos.z += tan.x * laneOffset;
  pose.heading = Math.atan2(-tan.x, -tan.z);
  return pose;
}

function updateBoostPads(deltaSeconds: number): void {
  for (const pad of boostPads) {
    pad.cooldown = Math.max(0, pad.cooldown - deltaSeconds);
  }
}

const skidProjection = projection();
const skidGround = (p: THREE.Vector3) =>
  locate(p, player.distance, shortcut, skidProjection).height + upperHeight(traversal, plan, traversal.d);
// What the camera looks at eases. Ramps, landings, forks and hits step it.
/** Where the camera hangs, in metres behind and above the kart. Between houses
 * it comes closer: half as much wall and barrier stands in front of the lens,
 * and just as much road can be seen. `tall` and `wide` are for upright phones. */
const roomy = { dist: 7.1, pull: 1.1, up: 3.38, rise: 0.21, fov: 61, look: 0.92, tall: 8.7, wide: 75 };
const close = { dist: 5.85, pull: 1.6, up: 2.82, rise: 0.24, fov: 56, look: 0.66, tall: 7.4, wide: 71 };
const cam = new URLSearchParams(location.search).get("cam") === "far" || trackId !== "tokyo" ? roomy : close;
let camAhead = 7,
  camLook = 0;
let camClearance = 0,
  lastBranchExit = -Infinity;
function updateCamera(dt: number) {
  const menu =
    screenManager.current === "menu" ||
    screenManager.current === "store" ||
    screenManager.current === "trackSelect";
  const phase = menu ? "menu" : "race";
  const snap = cameraPhase !== phase;
  cameraPhase = phase;
  const forward = getKartForwardVector();
  const right = cameraRight.set(-forward.z, 0, forward.x);
  const desired = cameraDesired.copy(kart.position);
  const aim = cameraAim.copy(kart.position);
  const tall = camera.aspect < 0.91;
  const speed = Math.min(1, Math.abs(raceState.speed) / 38);
  const boost = boostTimer > 0 && !reduced;
  const gliding = traversal.motion.wing,
    diving = traversal.motion.prop;
  const t = player.distance / lapLengthMeters;
  if (menu) {
    const sway = reduced ? 0 : Math.sin(lastTime * 0.00056);
    camera.fov = tall ? 49 : 41;
    const d = tall ? Math.max(5, 3.55 / camera.aspect) : Math.max(4.34, 5.93 / camera.aspect);
    desired.addScaledVector(forward, d * 0.823 + sway * 0.17).addScaledVector(right, -d * 0.58 + sway * 0.23);
    desired.y += 1.01 + sway * 0.05;
    aim.y += tall ? 0.89 : 0.85;
    camera.setViewOffset(
      innerWidth,
      innerHeight,
      tall ? 0 : -innerWidth * 0.208,
      tall ? innerHeight * 0.008 : 0,
      innerWidth,
      innerHeight,
    );
  } else {
    if (camera.view?.enabled) camera.clearViewOffset();
    const damp = snap ? 1 : 1 - Math.exp(-9 * dt);
    camera.fov = THREE.MathUtils.lerp(
      camera.fov,
      (tall ? cam.wide : cam.fov) +
        speed * 7 +
        gliding * (tall ? 7 : -6) -
        diving * 3 +
        (boost ? (pilot.nitro > 2.15 ? 16 : 7) : 0) +
        // It draws breath on the last number and lets go with the bell.
        (reduced ? 0 : countdown > 0 && countdown <= 1 ? -5 : countdown <= 0 && launched >= 0 && simTime < 0.5 ? 5 : 0),
      damp,
    );
    const dist = (tall ? cam.tall : cam.dist - speed * cam.pull) + (tall ? 2.5 : 0.14) * gliding - 0.45 * diving;
    desired.addScaledVector(forward, -dist);
    desired.y +=
      cam.up + speed * cam.rise + gliding * 1.12 - diving * 0.56 + Math.max(0, 1 - simTime * 0.64) * 0.85;
    const fork = forkNear(t),
      u = along(fork, t);
    const lane = getNearestTrackSample(kart.position).lateral;
    const grade = (d: number) =>
      shortcut ? fork.height(u + d / fork.length) : heightAt(t + d / lapLengthMeters, lane);
    desired.y = Math.max(desired.y, grade(-dist) + 2.28);
    camAhead = snap ? 7 + speed * 4 : THREE.MathUtils.damp(camAhead, 7 + speed * 4, 9, dt);
    aim.addScaledVector(forward, camAhead);
    const offset = upperHeight(traversal, plan, traversal.d + 15) - upperHeight(traversal, plan, traversal.d);
    const rise = grade(15) - grade(0) + offset;
    const look =
      cam.look +
      // In the air look ahead to the landing, not down at the street below. A
      // wide lens that points down makes every house fall outwards.
      (traversal.hang > 0 && !traversal.motion.wing ? 0.2 : 0.54) * rise -
      gliding * ((trackId === "metro" ? 4.2 : 2.58) + 0.19 * traversal.motion.lift) -
      diving * 0.35;
    camLook = snap ? look : THREE.MathUtils.damp(camLook, look, 8, dt);
    aim.y += camLook;
    if (!reduced && gameSettings.cameraShake) {
      const amp = Math.max(impact, jolt) * 0.14 + (boost ? 0.027 : 0);
      const beat = simTime - countdown;
      desired.addScaledVector(right, amp * Math.sin(beat * 105));
      desired.y += amp * Math.cos(beat * 136);
    }
  }
  camera.position.lerp(desired, snap || menu ? 1 : 1 - Math.exp(-17 * dt));
  if (!menu) {
    // Keep the boom inside the walls even when the pilot is facing across
    // the lane, and lift it off the actual deck behind the kart on descents.
    const behind = locate(camera.position, player.distance, shortcut, cameraProjection);
    const at = behind.progress * lapLengthMeters;
    const rails = shortcut ? branchLimits(at) : roadLimits(at, raceState.lap);
    const bounds = landingBounds(traversal, plan, rails.min + 0.2, rails.max - 0.2);
    const lateral = THREE.MathUtils.clamp(behind.lateral, bounds.min, bounds.max);
    // The camera trails the axle by almost a full kart grid. Give it room
    // to cross the old deck before applying the new deck's rail constraint.
    const branch = forkNear(t);
    const travelled = shortcut ? along(branch, t) * branch.length : player.distance - lastBranchExit;
    const blend = THREE.MathUtils.smoothstep(Math.abs(travelled), 0, 10);
    camera.position.addScaledVector(behind.normal, (lateral - behind.lateral) * blend);
    const ground =
      (shortcut ? behind.height : heightAt(behind.progress, lateral)) +
      upperHeight(traversal, plan, behind.progress * lapLengthMeters);
    camera.position.y = Math.max(camera.position.y, ground + 1.68);
    camClearance = camera.position.y - ground;
  }
  camera.lookAt(aim);
  if (!menu) {
    // Uphill the lens looks up the road. The wheels stay in the picture.
    camera.updateMatrixWorld();
    const foot = camera.worldToLocal(kart.localToWorld(cameraAim.set(0, 0.1, 1.5)));
    const below = Math.atan2(-foot.y, -foot.z) - Math.atan(0.86 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    if (foot.z < 0 && below > 0) camera.rotateX(-below);
  }
  if (!menu && !reduced)
    camera.rotateZ(
      -0.022 * kartDriveState.steer * speed +
        traversal.motion.bank * 0.21 +
        (shortcut ? 0 : 0.24 * tiltAt(t)),
    );
  camera.updateProjectionMatrix();
}
// Move the shadow box in whole texels. Sliding it freely makes every shadow
// edge crawl at speed, even though neither the caster nor the road has moved.
const sunZ = sunOffset.clone().normalize(),
  sunX = new THREE.Vector3(0, 1, 0).cross(sunZ).normalize(),
  sunY = sunZ.clone().cross(sunX);
function aimSun() {
  const phase = screenManager.current;
  const ahead = phase === "menu" || phase === "store" ? 0 : 10;
  const target = sunLight.target.position.copy(kart.position).addScaledVector(getKartForwardVector(), ahead);
  const shadowCamera = sunLight.shadow.camera;
  const texel = (shadowCamera.right - shadowCamera.left) / sunLight.shadow.mapSize.x;
  for (const axis of [sunX, sunY]) {
    const at = target.dot(axis);
    target.addScaledVector(axis, Math.round(at / texel) * texel - at);
  }
  sunLight.position.copy(target).add(sunOffset);
}
function updateHud() {
  if (trialHud) {
    trialHud.frame(player.distance - raceState.lap * lapLengthMeters, raceState.lap, raceTimeSeconds);
    return;
  }
  drawWake(tactics.wake);
  const rank = place(player, aiRacers);
  // The last grid slot is not the player's standing. Show banked points
  // until green, then project the result from the live running order.
  if (brief && countdown > 0) meters.updateHud(rank, raceState.lap, shownTime(), brief.bank);
  else meters.updateHud(rank, raceState.lap, shownTime(), score, projected?.(player, aiRacers, rank));
}

function updateMiniMap(): void {
  const ctx = minimap.getContext("2d");
  if (!ctx) {
    return;
  }

  ctx.clearRect(0, 0, minimap.width, minimap.height);
  ctx.strokeStyle = "rgba(255,255,255,0.82)";
  ctx.lineWidth = 2;
  ctx.stroke(mainPath);
  ctx.strokeStyle = "#3fefff";
  branchPaths.forEach((path, i) => {
    // A cut that is shut on this lap stays visible as a hint.
    ctx.globalAlpha = present(forks[i], raceState.lap + 1) ? 1 : 0.28;
    ctx.stroke(path);
  });
  ctx.globalAlpha = 1;
  for (const checkpoint of checkpoints) {
    const mapped = mapToMini(checkpoint.position);
    ctx.fillStyle = checkpoint.index === raceState.nextCheckpointIndex ? "#ffdf43" : "#ff72be";
    ctx.beginPath();
    ctx.arc(mapped.x, mapped.y, checkpoint.index === raceState.nextCheckpointIndex ? 4 : 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const ai of aiRacers) {
    const p = mapToMini(ai.group.position);
    ctx.fillStyle = "#ff4c96";
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2.7, 0, Math.PI * 2);
    ctx.fill();
  }
  if (story && aiRacers[micaIndex]) {
    const p = mapToMini(aiRacers[micaIndex].group.position);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 7);
    ctx.lineTo(p.x + 7, p.y);
    ctx.lineTo(p.x, p.y + 7);
    ctx.lineTo(p.x - 7, p.y);
    ctx.closePath();
    ctx.strokeStyle = "#180e38";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = "#ffbc25";
    ctx.fill();
  }
  if (ghost?.active) {
    const point = mapToMini(ghost.position);
    ctx.strokeStyle = "#ff40a7";
    ctx.lineWidth = 2.2;
    ctx.strokeRect(point.x - 4, point.y - 4, 8, 8);
  }
  const kartPoint = mapToMini(kart.position);
  ctx.fillStyle = "#4effff";
  ctx.beginPath();
  ctx.arc(kartPoint.x, kartPoint.y, 4.5, 0, Math.PI * 2);
  ctx.fill();
}

function updateSpeedGauge(): void {
  meters.updateSpeed(raceState.speed);
}

function createHud(): HTMLDivElement {
  const element = document.createElement("div");
  element.className = "arcade-hud";
  document.body.appendChild(element);
  return element;
}

function createMiniMap(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 160;
  canvas.height = 160;
  canvas.className = "mini-map";
  document.body.appendChild(canvas);
  return canvas;
}

function createSpeedGauge(): HTMLDivElement {
  const element = document.createElement("div");
  element.className = "speed-gauge";
  element.innerHTML =
    '<div class="needle"></div><span class="speed-value">0</span><span class="speed-unit">MPH</span>';
  document.body.appendChild(element);
  return element;
}

function createCoinHud(): HTMLDivElement {
  const element = document.createElement("div");
  element.className = "coin-hud";
  element.innerHTML =
    '<span class="coin-hud__icon">◆</span>' + `<span class="coin-hud__count">${coinLines ? 0 : "0/" + MAX_COINS_PER_RACE}</span>`;
  document.body.appendChild(element);
  return element;
}

function updateCoinHud(): void {
  const countEl = coinHud.querySelector(".coin-hud__count");
  if (countEl) {
    countEl.textContent = coinLines ? String(coinsCollectedThisRace) : `${coinsCollectedThisRace}/${MAX_COINS_PER_RACE}`;
  }
}

let sharedAudioContext: AudioContext | undefined;

function getSharedAudioContext(): AudioContext {
  sharedAudioContext ??= new AudioContext();
  return sharedAudioContext;
}

function createGameSfx(): GameSfx {
  let context: AudioContext | undefined;
  let master: GainNode | undefined;
  let loading: Promise<void> | undefined;
  const buffers = new Map<SfxKind, AudioBuffer>();
  let muted = false;

  function ensureContext(): AudioContext {
    if (!context) {
      context = getSharedAudioContext();
      master = context.createGain();
      master.gain.value = muted ? 0 : 1;
      master.connect(context.destination);
    }

    return context;
  }

  async function loadBuffers(): Promise<void> {
    const audioContext = ensureContext();
    const entries = await Promise.all(
      (Object.entries(SFX_SOURCES) as Array<[SfxKind, string]>).map(async ([kind, url]) => {
        const response = await fetch(url);

        if (!response.ok) {
          throw new Error(`Could not load ${url}: ${response.status}`);
        }

        const data = await response.arrayBuffer();
        return [kind, await audioContext.decodeAudioData(data)] as const;
      }),
    );

    for (const [kind, buffer] of entries) {
      buffers.set(kind, buffer);
    }
  }

  async function start(): Promise<void> {
    if (typeof AudioContext === "undefined") return;
    const audioContext = ensureContext();

    if (!loading) {
      loading = loadBuffers().catch((error) => {
        console.warn("AntCarts SFX failed to load.", error);
      });
    }

    await audioContext.resume();
    await loading;
  }

  return {
    start,
    play: (kind, pan = 0, rate = 1) => {
      const asked = performance.now();
      void start().then(() => {
        // A gamepad does not unlock audio. Without this the first click or key
        // plays every sound that was asked for until then, all at once.
        if (!context || !master || muted || performance.now() - asked > 1000) {
          return;
        }

        const buffer = buffers.get(kind);
        if (!buffer) {
          return;
        }

        const source = context.createBufferSource();
        const gain = context.createGain();
        gain.gain.value = SFX_GAIN[kind];
        source.buffer = buffer;
        source.playbackRate.value = rate;
        const stereo = context.createStereoPanner();
        stereo.pan.value = THREE.MathUtils.clamp(pan, -1, 1);
        source.connect(gain).connect(stereo).connect(master);
        source.start();
      });
    },
    setMuted: (value) => {
      muted = value;

      if (context && master) {
        master.gain.setTargetAtTime(muted ? 0 : 1, context.currentTime, 0.025);
      }
    },
  };
}

async function startEngineAudio() {
  if (typeof AudioContext === "undefined") return;
  await Promise.all([drive.start(), sfxAudio.start()]);
}
document.addEventListener(
  "click",
  (e) => {
    // A direct resume can leave this document on its very first gesture.
    // Avoid kicking off an audio download just before the district load.
    if (screenManager.current === "story" &&
        (e.target as HTMLElement)?.closest("[data-do=race], [data-do=rewind]")) return;
    if ((e.target as HTMLElement)?.closest("button")) sfxAudio.play("tap");
    if (!drive.isRunning()) void startEngineAudio();
  },
  true,
);
addEventListener("blur", () => {
  // Key releases are not reported while another window has the focus.
  heldKeys.clear();
  if (screenManager.current === "race") togglePause();
});
const branchTraces = forks.map((f) => Array.from({ length: 49 }, (_, i) => f.point(i / 48)));
const miniBounds = new THREE.Box3().setFromPoints([...trackSamples, ...branchTraces.flat()]);
function mapToMini(point: THREE.Vector3) {
  const { min, max } = miniBounds;
  const scale = Math.min((minimap.width - 32) / (max.x - min.x), (minimap.height - 32) / (max.z - min.z));
  miniPoint.x = (point.x - (max.x + min.x) / 2) * scale + minimap.width / 2;
  miniPoint.y = (point.z - (max.z + min.z) / 2) * scale + minimap.height / 2;
  return miniPoint;
}
const miniPoint = { x: 0, y: 0 };
function traceMini(samples: THREE.Vector3[], closed: boolean) {
  const path = new Path2D();
  for (let i = 0; i < samples.length; i++) {
    const pt = mapToMini(samples[i]);
    if (i === 0) path.moveTo(pt.x, pt.y);
    else path.lineTo(pt.x, pt.y);
  }
  if (closed) path.closePath();
  return path;
}
const mainPath = traceMini(trackSamples, true),
  branchPaths = branchTraces.map((samples) => traceMini(samples, false));

function resize(tier = graphicsManager.tier(), scale = graphicsManager.scaler.scale): void {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  // Keep the presentation surface stable. Only the 3D and bloom buffers
  // shrink under pressure. WebKit can lose its composited canvas after a resize.
  const dpr = renderRatio(devicePixelRatio, touchDevice, tier, 1);
  const surface = renderer.domElement;
  if (!fixedCanvas || !canvasPrepared) {
    const w = fixedCanvas ? Math.max(innerWidth, innerHeight) : innerWidth;
    const h = fixedCanvas ? Math.min(innerWidth, innerHeight) : innerHeight;
    if (renderer.getPixelRatio() !== dpr) renderer.setPixelRatio(dpr);
    if (surface.width !== Math.floor(w * dpr) || surface.height !== Math.floor(h * dpr))
      renderer.setSize(w, h);
    if (fixedCanvas) {
      surface.style.width = "100%";
      surface.style.height = "100%";
    }
    canvasPrepared = true;
  }
  lensEffects.resize(
    Math.max(1, Math.floor(innerWidth * dpr)),
    Math.max(1, Math.floor(innerHeight * dpr)),
    scale,
    tier,
  );
}

/**
 * Light race reset for "Next Race" / "Retry": restarts the timer, clears the
 * finish flag, zeroes score/lap/checkpoint state, and moves the kart back to
 * the start grid pose. Does NOT touch arcadeKart physics constants or the kart
 * mesh — it only resets gameplay state + transform.
 */
function resetRaceForNextRace(): void {
  cupFinish = undefined;
  rollItem = mulberry32(itemSeed);
  trophies = loadTrophies();
  setCupGear(kart, trophies.equipped, wearsGold(trophies));
  lapTape?.reset();
  lapTimes.length = 0;
  trialBestAtStart = lapTape?.best ? lapTape.best.ticks / 60 : undefined;
  trickArmed = trickDone = false;
  trickAt = -1;
  rollAt = -9;
  trickTotal = 0;
  raceFinished = false;
  storyline.reset();
  wild.reset();
  radio.clear();
  cardIn = 0;
  shortcut = false;
  lastBranchExit = -Infinity;
  clearDrivingInput();
  Object.assign(traversal, newTraversal());
  raceTimeSeconds = raceLimit;
  player.distance = gridDistance;
  player.finish = null;
  surge = jolt = dust = rubbed = 0;
  revvedAt = -1;
  throttle = 0;
  launched = -1;
  thrown.setScalar(0);
  gatePassed = lost = false;
  slideWay = 0;
  soup?.reset();
  offWall = 1;
  smoke.clear();
  simTime = impact = skidSound = freeze = driftVisual = lapCue = lastLapAt = chargeCue = 0;
  accumulator = 0;
  countdown = countSeconds + breath;
  bestLap = Infinity;
  shift = false;
  drift.tick(0, false, 0, 0);
  cameraPhase = "";
  resetRivals();
  fx.clear();
  skids.clear();
  battle.reset();
  panels.clear();
  trainSound = trainHits = boxesTaken = dodges = 0;
  hopEnd = -9;
  alarm = 0;
  powerupHud.alert(0);
  finalKick = false;
  koi?.reset();
  press?.reset();
  shave?.reset();
  sailRun?.reset();
  pinball?.reset();
  sushi?.reset();
  trailRun.reset();
  loaners = {};
  locker = loadTrails();
  selectedPowerupId = pickDefaultSelectedPowerup();
  refreshPowerupHud();
  score = 0;
  raceState.speed = 0;
  raceState.lap = 0;
  raceState.nextCheckpointIndex = 1;
  boostTimer = 0;

  input.forward = false;
  input.backward = false;
  input.left = false;
  input.right = false;
  for (const checkpoint of checkpoints) {
    checkpoint.passed = false;
  }
  for (const pad of boostPads) {
    pad.cooldown = 0;
  }
  for (const box of mysteryBoxes) box.cooldown = 0;
  boxView?.reset();
  resetCoinStates(coinStates);
  coinLines?.reset();
  coinsCollectedThisRace = 0;
  updateCoinHud();
  for (const coinMesh of coinMeshes) {
    coinMesh.mesh.position.copy(coinMesh.base);
    coinMesh.pull = 0;
    coinMesh.mesh.visible = true;
  }
  const pose = startPose;
  kart.position.copy(pose.position);
  playerHeading = pose.heading;
  kart.rotation.y = playerHeading;
  kart.rotation.z = 0;
  kart.rotation.x = 0;
  resetBodyPose(playerBody, pose.position, playerHeading);
  kartDriveState = createArcadeKartState({ heading: playerHeading });
}

function buildStandings(): StandingRow[] {
  const list = [...aiRacers.map((ai, i) => ({ ...ai, name: rivals[i] })), { ...player, name: "You" }].sort(
    order,
  );
  return list.map((r, i) => ({
    name: r.name,
    placement: i + 1,
    time: r.finish ?? -1,
    gap:
      r.finish === null && player.finish !== null
        ? Math.ceil(totalRaceLaps * lapLengthMeters - r.distance)
        : undefined,
  }));
}

let cardIn = 0,
  showCard = () => {};
/** Cross the line at speed first. The card used to cut the picture off at 28 m/s. */
function rollOut(show: () => void) {
  if (player.finish === null) return show();
  showCard = show;
  cardIn = 1.1;
}
/** Pausing or restarting behind the line goes straight to the card. */
function skipRollOut() {
  if (cardIn <= 0) return false;
  cardIn = 0;
  showCard();
  return true;
}
function finishRace() {
  if (raceFinished) return;
  raceFinished = true;
  if (story) {
    const told = story,
      finish = {
        id: story.active.id, time: player.finish, line: cupOrder(player, aiRacers), mastery: trailRun.ready,
      };
    rollOut(() => {
      screenManager.goto("story");
      void campaign.show(told, finish);
    });
    return;
  }
  const data: ResultsData = {
    time: Math.min(raceLimit, simTime),
    score,
    placement: place(player, aiRacers),
    laps: raceState.lap,
    circuit: circuit.name,
    mode: course.name,
    previousBest: trialHud ? trialBestAtStart : recordFor(circuitKey, undefined, lapLengthMeters)?.time,
    trialTimes: lapTape?.times,
    tapeBest: lapTape?.best ? lapTape.best.ticks / 60 : undefined,
    lapTimes,
    retired: player.finish === null,
    ...settleTrail(trackId, player.finish === null ? 0 : raceState.lap, trailRun.ready),
  };
  if (trialHud) {
    resultsScreen.setResults(data);
    trialHud.results(resultsScreen, !!data.retired);
    rollOut(() => screenManager.goto("results"));
    return;
  }
  try {
    const completed = Number(localStorage.getItem("antcarts:races") || 0) + 1;
    localStorage.setItem("antcarts:races", String(completed));
    if (completed >= 3) unlockAchievement("pheromone-trail");
  } catch {
    /* In a storage-restricted browser the race still finishes. */
  }
  if (!data.retired) {
    recordFor(circuitKey, { place: data.placement, time: data.time }, lapLengthMeters);
    data.paintPrize = awardFinishPaint(trackId);
    addCoins(computeCoinsEarned(data));
    unlockAchievement("first-crumb");
    if (data.placement === 1) unlockAchievement("mandible");
  }
  checkInventoryAchievements();
  if (cup) {
    cupFinish = settleCup(cup, player, aiRacers);
    if (cupFinish) {
      data.cup = cupFinish.result;
      // A reload at results should resume the next race, never re-score this finish.
      history.replaceState(null, "", cupFinish.next
        ? cupURL(location.href, cupFinish.next, cupFinish.result.saved)
        : exitCup(true));
    }
  }
  resultsScreen.setResults(data);
  if (cupFinish) {
    rollOut(() => screenManager.goto("results"));
    return;
  }
  resultsScreen.querySelector(".ac-results__title")!.textContent = data.retired
    ? "TIME OUT"
    : data.placement === 1
      ? "VICTORY"
      : data.placement <= 3
        ? "PODIUM"
        : "FINISH";
  resultsScreen.querySelector(".ac-results__eyebrow")!.textContent =
    course.name + (isFinite(bestLap) ? "  /  BEST LAP " + bestLap.toFixed(2) + " S" : "");
  resultsScreen.querySelector("[data-action=continue]")!.textContent = cup ? "Garage" : "Standings";
  rollOut(() => screenManager.goto("results"));
}
