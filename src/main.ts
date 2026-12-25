import * as THREE from "three";
import * as CANNON from "cannon-es";

import {
  DEFAULT_ARCADE_KART_CONFIG,
  createArcadeKartState,
  stepArcadeKart,
  type ArcadeKartState,
} from "./game/arcadeKart";
import { createRaceState } from "./game/raceState";
import { getSpeedGaugeState } from "./game/speedGauge";
import { applyAiPowerupSpeedMultiplier } from "./game/aiPowerupSpeed";

import { createFinishLineGroup } from "./game/finishLine";

import {
  DEFAULT_ARCADE_PHYSICS_TUNING,
  applyArcadeBodyVelocity,
  createAiKartBody,
  createKartChassisBody,
  resetBodyPose,
} from "./game/kartPhysics";

import type { InputState } from "./game/types";
import { createScreenManager, type GamePhase } from "./ui/screens/screenManager";
import { createStartScreen } from "./ui/screens/startScreen";
import { createResultsScreen, computeCoinsEarned, type ResultsData } from "./ui/screens/resultsScreen";
import { createBetweenRacesScreen, type StandingRow } from "./ui/screens/betweenRacesScreen";
import { createStoreScreen } from "./ui/screens/storeScreen";
import { addCoins } from "./game/economy/currency";
import {
  createCoinPlacements,
  createCoinStates,
  resetCoinStates,
  type CoinState,
  MAX_COINS_PER_RACE,
} from "./game/coinPickups";
import { addPowerup, getPowerupStock, loadInventory } from "./game/economy/inventory";
import {
  createPowerupRunner,
  type PowerupContext,
  type PowerupRuntimeDelta,
} from "./game/powerups/powerupRunner";
import { POWERUP_IDS, type PowerupId } from "./game/powerups/powerupCatalog";
import { createPowerupHud, type PowerupHud } from "./ui/hud/powerupHud";
import { createPauseScreen, type PauseScreen } from "./ui/screens/pauseScreen";
import { createTrackSelectScreen } from "./ui/screens/trackSelectScreen";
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
import { createRacer, animateRacer, equipRacer } from "./render/karts";
import { createWorld } from "./render/world";
import {
  bank as tiltAt,
  hazards,
  padDistances,
  padLanes,
  curve as trackCurve,
  centerline,
  width as roadWidth,
  routeLength,
  cutIn,
  cutOut,
  cutLength,
  shortcutPoint,
} from "./render/course";
import { installRoad, paintPickup } from "./render/underpass";
import { locate, chooseDeck, heightAt, pitchAt, trackSamples, serviceSamples } from "./game/simulation/deck";
import { gridLane } from "./game/simulation/grandPrix";
import { createFx } from "./render/fx";
import { driveAudio } from "./game/sound";
import { installControls } from "./ui/controls";
import { formatPlacement, formatRaceTime } from "./ui/screens/resultsScreen";
import {
  courses,
  raceLimit,
  laps as totalRaceLaps,
  rivals,
  place,
  order,
  Drift,
  stepShot,
  recordFor,
  gridDistance,
  startOffset,
  unwrap,
  type Competitor,
  type Shot,
} from "./game/simulation/grandPrix";
import "@fontsource/barlow/latin-700.css";
import "@fontsource/barlow-condensed/latin-900-italic.css";
import "./overdrive.css";

const query = new URLSearchParams(location.search);
let course = courses.find((c) => c.id === query.get("course")) ?? courses[0];
let shortcut = false;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const drift = new Drift();
const player: Competitor = { distance: gridDistance, finish: null };
const shots: { serviceLap: number | null; state: Shot; mesh: THREE.Object3D }[] = [];
let shift = false,
  impact = 0,
  skidSound = 0,
  freeze = 0,
  simTime = 0;
let driftVisual = 0,
  chargeCue = 0,
  countdown = 2.45,
  lastLapAt = 0,
  lapCue = 0;
let bestLap = Infinity;
const drive = driveAudio();
const kit = (await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync("/assets/karts/roadster.glb"))
  .scene;

type SfxKind = "coin" | "mysteryBox" | "powerup" | "tap" | "rubber" | "thud" | "turbo";

interface GameSfx {
  start: () => Promise<void>;
  play: (kind: SfxKind, pan?: number) => void;
  setMuted: (muted: boolean) => void;
}

interface AiRacer extends Competitor {
  group: THREE.Group;
  body: CANNON.Body;
  stun: number;
  baseSpeed: number;
  speed: number;
  laneOffset: number;
}

interface BoostPad {
  position: THREE.Vector3;
  cooldown: number;
}

interface MysteryBox {
  mesh: THREE.Object3D;
  cooldown: number;
}

const app = document.querySelector<HTMLDivElement>("#app");

if (!app) {
  throw new Error("Missing #app root.");
}

const scene = new THREE.Scene();

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio, renderer.shadowMap.enabled ? 1.5 : 1));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
app.appendChild(renderer.domElement);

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

const fixedPhysicsStep = 1 / 60;

const SFX_SOURCES: Record<SfxKind, string> = {
  tap: "/assets/tap.mp3",
  rubber: "/assets/rubber.mp3",
  turbo: "/assets/turbo.mp3",
  thud: "/assets/thud.mp3",
  coin: "/audio/coin.ogg",
  mysteryBox: "/audio/mystery-box.ogg",
  powerup: "/audio/powerup.ogg",
};
const SFX_GAIN: Record<SfxKind, number> = {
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
const mysteryBoxRespawnSeconds = 9;

interface CoinMesh {
  mesh: THREE.Object3D;
}
const coinStates: CoinState[] = createCoinStates(createCoinPlacements());
const coinMeshes: CoinMesh[] = [];
let coinsCollectedThisRace = 0;

const sunLight = new THREE.DirectionalLight(0xffdeae, 2.25);
sunLight.position.set(-32, 54, -28);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1536, 1536);
Object.assign(sunLight.shadow.camera, { left: -23, right: 23, top: 23, bottom: -23, near: 2, far: 134 });
sunLight.shadow.camera.updateProjectionMatrix();
sunLight.shadow.bias = -0.00028;
sunLight.shadow.normalBias = 0.025;
scene.add(sunLight, sunLight.target);

const trackTemplateId = course.track;
const seed = course.seed;
const lapLengthMeters = routeLength();
const checkpointPoints = makeCheckpointPoints(trackCurve, 12);
const input: InputState = {
  forward: false,
  backward: false,
  left: false,
  right: false,
};
const vehicleConfig = DEFAULT_ARCADE_KART_CONFIG;
const raceState = createRaceState();

let circuitKey = [course.id, trackTemplateId, seed].join("-");

function lanePose(distance: number, lane = 0) {
  const t = THREE.MathUtils.euclideanModulo(distance / lapLengthMeters, 1);
  const pose = getAiRacerPose(t, lane);
  pose.position.y = heightAt(t, lane);
  return pose;
}
const startPose = lanePose(gridDistance);
const danger = hazards(lapLengthMeters).map((h) => lanePose(h.distance, h.lane).position);
const fx = createFx(scene);
const [tickWorld, road] = await Promise.all([
  createWorld(scene, centerline(), roadWidth, seed, false),
  new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync("/assets/maps/tokyo.glb"),
]);
await installRoad(scene, road.scene);
const points = trackSamples;
scene.add(createFinishLineGroup(points[0], points[1], roadWidth));
const checkpoints = makeCheckpoints(checkpointPoints);
const aiRacers = makeAiRacers();
makeTrackPickups();
const kart = createRacer(kit);
equipRacer(kart, loadInventory().equippedCosmetic);
kart.position.copy(startPose.position);
let playerHeading = startPose.heading;
kart.rotation.order = "YXZ";
kart.rotation.y = playerHeading;
scene.add(kart);

const playerBody = createKartChassisBody(startPose.position, playerHeading, kartPhysicsMaterial);
physicsWorld.addBody(playerBody);
let kartDriveState: ArcadeKartState = createArcadeKartState({
  heading: playerHeading,
});
let boostTimer = 0;

const hud = createHud();
const minimap = createMiniMap();
const speedGauge = createSpeedGauge();

const coinHud = createCoinHud();

const sfxAudio = createGameSfx();

// The runner is the single source of truth for active effects and per-frame
// multipliers. The HUD shows the player's selected powerup slot + active-effect
// timers. Both are only shown during the "race" phase. The runner NEVER touches
// kart physics — it communicates via PowerupContext + PowerupRuntimeDelta.
const powerupRunner = createPowerupRunner();
const powerupHud = createPowerupHud();
document.body.appendChild(powerupHud.element);
// Purely-visual shield bubble (NO Cannon-es body, NO effect on kart motion).
const shieldBubble = new THREE.Mesh(
  new THREE.SphereGeometry(1.6, 20, 14),
  new THREE.MeshBasicMaterial({
    color: 0x5dfdff,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    side: THREE.DoubleSide,
  }),
);
shieldBubble.visible = false;
shieldBubble.name = "player-shield-bubble";
kart.add(shieldBubble);
let shieldActive = false,
  magnet = false;
// The currently selected powerup id (null when nothing stocked). Q cycles, SPACE uses.
let selectedPowerupId: PowerupId | null = pickDefaultSelectedPowerup();

function pickDefaultSelectedPowerup(): PowerupId | null {
  const stock = getPowerupStock();
  for (const id of POWERUP_IDS) {
    if ((stock[id] ?? 0) > 0) {
      return id;
    }
  }
  return null;
}

function refreshPowerupHud(): void {
  const id = selectedPowerupId;
  powerupHud.setSelected(id);
  const stock = getPowerupStock();
  powerupHud.setCount(id ? (stock[id] ?? 0) : 0);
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

const raceUI = installControls({
  key: setKey,
  pause: togglePause,
  use: activateSelectedPowerup,
  cycle: cycleSelectedPowerup,
  quality: (high) => {
    renderer.shadowMap.enabled = high;
    resize();
  },
  music: (value) => {
    drive.music(value);
  },
  hint: () => {
    void startEngineAudio();
  },
});
resize();
const courseRoutes = courses.map((c, i) => ({
  ...c,
  kind: (["loop", "kidney", "dogleg"] as const)[i],
}));
function setCourseCards() {
  trackSelectScreen.setVariants(
    courseRoutes.map((c) => {
      const record = recordFor([c.id, c.track, c.seed].join("-"));
      return {
        id: c.id,
        kind: c.kind,
        name: c.name + (record ? "  /  " + formatPlacement(record.place) : ""),
      };
    }),
  );
  for (const route of courseRoutes) {
    const card = trackSelectScreen.querySelector<HTMLElement>(
      '.ac-track-card[data-variant-id="' + route.id + '"]',
    )!;
    const path = trackSamples;
    const d = "M" + path.map((p) => p.x.toFixed(1) + " " + p.z.toFixed(1)).join(" L") + " Z";
    const split = "M" + serviceSamples.map((p) => p.x.toFixed(1) + " " + p.z.toFixed(1)).join(" L");
    const accent = ["#c1ff0e", "#15efff", "#ff3165"][courseRoutes.indexOf(route)];
    card.querySelector(".ac-track-preview")!.innerHTML =
      '<svg viewBox="-260 -210 470 360" width="100%" height="100%"><path d="' +
      d +
      '" stroke="' +
      accent +
      '" fill="none" stroke-width="14" stroke-linejoin="round"/><path d="' +
      split +
      '" stroke="#fff" fill="none" stroke-width="6"/></svg>';
    const record = recordFor([route.id, route.track, route.seed].join("-"));
    card.querySelector(".ac-track-card__kind")!.textContent =
      "1.28 KM  /  3 LAPS" + (record ? "  /  " + formatRaceTime(record.time) : "");
  }
}
const trackSelectScreen = createTrackSelectScreen({
  onSelect: (id) => {
    course = courses.find((c) => c.id === id)!;
    circuitKey = [course.id, trackTemplateId, seed].join("-");
    history.replaceState(null, "", "?course=" + course.id);
    resetRaceForNextRace();
    screenManager.goto("race");
  },
  onBack: () => screenManager.goto("menu"),
});
document.body.appendChild(trackSelectScreen);
screenManager.register("trackSelect", trackSelectScreen);

const startScreen = createStartScreen({
  name: "Midnight Tokyo",
  onCourse: () => {
    setCourseCards();
    screenManager.goto("trackSelect");
  },
  onStart: () => {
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
screenManager.register("menu", startScreen);

const resultsScreen = createResultsScreen({
  onContinue: () => {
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
    setCourseCards();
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

const storeScreen = createStoreScreen({
  onBack: () => {
    resetRaceForNextRace();
    screenManager.goto("menu");
  },
});
document.body.appendChild(storeScreen);
screenManager.register("store", storeScreen);

screenManager.setOnChange((phase, previous) => {
  document.body.dataset.phase = phase;
  document.body.dataset.from = phaseBeforePause;
  if (phase === "menu") {
    checkInventoryAchievements();
    equipRacer(kart, loadInventory().equippedCosmetic);
    startScreen.querySelector(".race-tag span")!.textContent = course.name.toUpperCase() + "   //   03 LAPS";
    const best = recordFor(circuitKey);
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
      coinHud.hidden = false;
    } else {
      powerupHud.hide();
      coinHud.hidden = true;
    }
  } else {
    clearDrivingInput();
    shift = false;
    powerupHud.hide();
    coinHud.hidden = true;
    // Clear visual shield when leaving the race (effects stop ticking anyway).
    shieldBubble.visible = false;
    shieldActive = false;
  }
});

screenManager.goto(shouldAutoStartRace() ? "race" : "menu");

window.addEventListener("keydown", handleKeyDown);
window.addEventListener("keyup", (event) => setKey(event.code, false));
window.addEventListener("resize", resize);

let accumulator = 0,
  firstFrame = true;
let lastHUD = "",
  cameraPhase = "";
renderer.setAnimationLoop((time) => {
  const dt = Math.max(0, Math.min(0.09, (time - lastTime) / 1000));
  lastTime = time;
  const racing = screenManager.current === "race";
  const paused = screenManager.current === "paused";
  if (racing && freeze > 0) freeze -= dt;
  else if (racing && countdown > 0) countdown = Math.max(0, countdown - dt);
  else if (racing) {
    accumulator = Math.min(accumulator + dt, 0.1);
    while (accumulator + 1e-8 >= fixedPhysicsStep && screenManager.current === "race") {
      accumulator -= fixedPhysicsStep;
      stepRace(fixedPhysicsStep);
    }
  }
  if (!paused) {
    tickWorld?.(dt, kart.position);
    const display =
      screenManager.current === "menu" ||
      screenManager.current === "store" ||
      screenManager.current === "trackSelect";
    animateRacer(
      kart,
      dt,
      raceState.speed,
      kartDriveState.steer,
      boostTimer,
      impact,
      raceFinished && player.finish !== null && place(player, aiRacers) === 1,
    );
    updateCamera(dt);
    for (const ai of aiRacers) {
      const dx = camera.position.x - ai.group.position.x,
        dz = camera.position.z - ai.group.position.z;
      ai.group.visible =
        dx * dx + dz * dz > 13 &&
        !display &&
        ai.finish === null &&
        ai.group.position.distanceToSquared(kart.position) < 125 * 125;
      if (ai.group.visible)
        animateRacer(ai.group, dt, racing && countdown <= 0 ? ai.speed : 0, 0, 0, ai.stun, false);
    }
    fx.frame(dt, kart, boostTimer, drift.charge, display, reduced);
  }
  if (racing || firstFrame) {
    updateHud();
    updateMiniMap();
    updateSpeedGauge();
    raceUI.frame(countdown, drift.charge, boostTimer, simTime, lapCue, raceState.lap, chargeCue);
  }
  drive.update(getSpeedGaugeState(raceState.speed).ratio, racing, paused, raceState.lap, false);
  renderer.render(scene, camera);
  if (firstFrame) {
    document.querySelector("#loading")?.remove();
    firstFrame = false;
  }
});

function stepRace(dt: number) {
  simTime += dt;
  raceTimeSeconds = Math.max(0, raceLimit - simTime);
  impact = Math.max(0, impact - dt * 2.6);
  skidSound = Math.max(0, skidSound - dt);
  lapCue = Math.max(0, lapCue - dt);
  chargeCue = Math.max(0, chargeCue - dt);
  updatePowerups(simTime * 1000, dt);
  updateKart(dt);
  updateAiRacers(dt);
  physicsWorld.step(dt);
  syncKartFromPhysics(dt);
  handleBoostPads();
  updateBoostPads(dt);
  handleMysteryBoxes(dt);
  handleCoins();

  updateShots(dt);
  if (!shieldActive && impact <= 0 && danger.some((p) => pickupDistance(p, kart.position) < 1.38)) {
    bump(0.53);
  }
  updateCheckpoints();
  if (!raceFinished && raceTimeSeconds <= 0) finishRace();
}

function bump(factor: number, pan = 0) {
  if (impact > 0 || shieldActive || Math.abs(raceState.speed) < 7) return;
  impact = 1;
  freeze = 0.044;
  raceState.speed *= factor;
  drift.charge = 0;
  fx.burst(kart.position, 0xff662a, 19);
  sfxAudio.play("thud", pan);
}
function fire(id: string) {
  const kind = id.includes("aphid")
    ? "aphid"
    : id.includes("dart")
      ? "dart"
      : id.includes("marble")
        ? "marble"
        : "mine";
  const lane = getNearestTrackSample(kart.position).lateral;
  const trap = kind === "mine" || kind === "marble";
  const lap = Math.floor(player.distance / lapLengthMeters);
  const s = shortcut
    ? (cutLength * (player.distance / lapLengthMeters - lap - cutIn)) / (cutOut - cutIn)
    : player.distance;
  shots.push({
    serviceLap: shortcut ? lap : null,
    state: { kind, lane, distance: s + (trap ? -1.7 : 1.7), life: trap ? 22 : 6 },
    mesh: fx.shot(kind),
  });
}
function updateShots(dt: number) {
  for (let i = shots.length - 1; i >= 0; i--) {
    const { state, mesh } = shots[i];
    const serviceLap = shots[i].serviceLap;
    if (serviceLap !== null) {
      stepShot(state, dt, cutLength, []);
      const u = state.distance / cutLength;
      if (u >= 0 && u < 1 && state.life > 0) {
        const f = shortcutPoint(u + 0.003)
          .sub(shortcutPoint(u - 0.003))
          .setY(0)
          .normalize();
        mesh.position.copy(shortcutPoint(u)).addScaledVector(new THREE.Vector3(-f.z, 0, f.x), state.lane);
        mesh.position.y += 0.55;
        mesh.rotation.y = Math.atan2(-f.x, -f.z);
        continue;
      }
      if (state.life > 0) {
        state.distance = (serviceLap + (u < 0 ? cutIn : cutOut)) * lapLengthMeters;
        state.lane -= 7.6;
        shots[i].serviceLap = null;
      }
    }
    const hit = state.life <= 0 ? -1 : stepShot(state, dt, lapLengthMeters, aiRacers);
    const pose = lanePose(state.distance, state.lane);
    mesh.position.copy(pose.position);
    mesh.position.y += state.kind === "mine" ? 0.14 : state.kind === "marble" ? 0.32 : 0.85;
    mesh.rotation.y = pose.heading;
    if (hit >= 0 || state.life <= 0) {
      if (hit >= 0) {
        aiRacers[hit].stun = state.kind === "mine" ? 2.4 : 1.6;
        score += 350;
        fx.burst(mesh.position, 0xffdc36, 24);
        sfxAudio.play("thud", state.lane / (roadWidth * 0.5));
      }
      mesh.removeFromParent();
      shots.splice(i, 1);
    }
  }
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
  phase: screenManager.current,
  simTime,
  drift: drift.charge,
  rank: place(player, aiRacers),
  countdown,
  distance: player.distance,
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
    speed: Number(racer.speed.toFixed(3)),
    baseSpeed: Number(racer.baseSpeed.toFixed(3)),
  })),
});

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
  const prize = paintPickup(true),
    coin = paintPickup(false);
  for (const t of [0.125, 0.385, 0.626, 0.869]) {
    for (const lane of [-6, 0, 6]) {
      const item = prize(t, lane);
      scene.add(item);
      mysteryBoxes.push({ mesh: item, cooldown: 0 });
    }
  }
  for (const { placement } of coinStates) {
    const mesh = coin(placement.progress, placement.lateralOffset);
    scene.add(mesh);
    coinMeshes.push({ mesh });
  }
  padDistances(lapLengthMeters).forEach((d, i) =>
    boostPads.push({ position: lanePose(d, padLanes[i]).position, cooldown: 0 }),
  );
}
function handleMysteryBoxes(deltaSeconds: number): void {
  for (const box of mysteryBoxes) {
    if (box.cooldown > 0) {
      box.cooldown = Math.max(0, box.cooldown - deltaSeconds);

      if (box.cooldown === 0) {
        box.mesh.visible = true;
      }
    }

    if (!box.mesh.visible) {
      continue;
    }

    if (pickupDistance(kart.position, box.mesh.position) < 2.35) {
      box.mesh.visible = false;
      box.cooldown = mysteryBoxRespawnSeconds;
      grantMysteryBoxPowerup();
      fx.burst(box.mesh.position, 0x31efff, 17);
      sfxAudio.play("mysteryBox");
      score += 150;
    }
  }
}

function grantMysteryBoxPowerup(): void {
  const powerupId = POWERUP_IDS[Math.floor(Math.random() * POWERUP_IDS.length)];
  addPowerup(powerupId, 1);
  const selectedStock = selectedPowerupId ? (getPowerupStock()[selectedPowerupId] ?? 0) : 0;

  if (selectedPowerupId === null || selectedStock <= 0) {
    selectedPowerupId = powerupId;
  }

  refreshPowerupHud();
}

function handleCoins(): void {
  for (let i = 0; i < coinStates.length; i += 1) {
    const state = coinStates[i];
    if (state.collected) continue;
    const coinMesh = coinMeshes[i];
    if (pickupDistance(kart.position, coinMesh.mesh.position) < (magnet ? 7 : 1.85)) {
      state.collected = true;
      coinMesh.mesh.visible = false;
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
  if (event.repeat && ["Escape", "Space", "KeyQ", "KeyR", "Enter"].includes(event.code)) return;
  if (event.code === "Escape") {
    event.preventDefault();
    if (screenManager.current === "trackSelect" || screenManager.current === "store") {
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
    resetRaceForNextRace();
    return;
  }
  setKey(event.code, true);
  if (isDrivingKey(event.code) && !drive.isRunning()) void startEngineAudio();
  if (event.code === "Space") activateSelectedPowerup();
  if (event.code === "KeyQ") cycleSelectedPowerup();
}

function togglePause(): void {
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

/** Activate the currently selected powerup via the runtime runner. */
function activateSelectedPowerup(): void {
  if (selectedPowerupId === null) {
    return;
  }
  if (countdown > 0) return;

  const now = simTime * 1000;
  const activatedPowerupId = selectedPowerupId;
  const ctx = makePowerupContext();
  const result = powerupRunner.activate(activatedPowerupId, now, ctx);
  if (!result.ok) {
    // Out of stock — drop selection and re-pick the next available item.
    selectedPowerupId = pickDefaultSelectedPowerup();
  } else {
    sfxAudio.play("powerup");

    if (activatedPowerupId === "powerup-sugar-cube-boost") {
      unlockAchievement("sugar-rush");
    } else if (activatedPowerupId === "powerup-leaf-shield") {
      unlockAchievement("formic-defender");
    }
  }
  if (result.spawnRequest) fire(activatedPowerupId);
  if ((getPowerupStock()[activatedPowerupId] ?? 0) <= 0) selectedPowerupId = pickDefaultSelectedPowerup();
  refreshPowerupHud();
}

/** Cycle the selected powerup to the next stocked item (Q). */
function cycleSelectedPowerup(): void {
  const stock = getPowerupStock();
  const haveStock = POWERUP_IDS.filter((id) => (stock[id] ?? 0) > 0);
  if (haveStock.length === 0) {
    selectedPowerupId = null;
    refreshPowerupHud();
    return;
  }
  if (selectedPowerupId === null) {
    selectedPowerupId = haveStock[0];
  } else {
    const idx = haveStock.indexOf(selectedPowerupId);
    selectedPowerupId = haveStock[(idx + 1) % haveStock.length];
  }
  refreshPowerupHud();
}

/** Build the PowerupContext from current race state (no kart physics access). */
function makePowerupContext(): PowerupContext {
  return {
    playerSpeed: raceState.speed,
    playerMaxSpeed: vehicleConfig.boostSpeed,
    aiRacers,
    score,
    // Hook the runner to the EXISTING boost pathway: when a boost effect is
    // active, nudge boostTimer so stepArcadeKart clamps to boostSpeed. This
    // does NOT add a physics body or modify arcadeKart.ts.
    applyPlayerBoost: (multiplier: number) => {
      if (multiplier > 1) {
        boostTimer = Math.max(boostTimer, 0.1);
      }
    },
  };
}

/**
 * Wave 4 per-frame powerup tick. Reads runner deltas and applies them to
 * EXISTING race state (boost pathway, AI speeds, score, shield flag). The
 * shield bubble is a purely visual Three.js mesh — NO Cannon-es body.
 */
function updatePowerups(now: number, deltaSeconds: number): void {
  const ctx = makePowerupContext();
  const delta: PowerupRuntimeDelta = powerupRunner.update(now, ctx);

  // Player boost: re-nudge boostTimer each frame while a boost effect is active
  // so the existing boost clamp in stepArcadeKart keeps the kart at boostSpeed.
  if (delta.playerSpeedMultiplier > 1) {
    boostTimer = Math.max(boostTimer, 0.12);
  }

  // AI slow/freeze: derive current speed from immutable base speed each frame
  // so timed effects cannot compound and leave racers permanently stopped.
  applyAiPowerupSpeedMultiplier(aiRacers, delta.aiSpeedMultiplier);

  // Score bonus (magnet accrual).
  if (delta.scoreBonus > 0) {
    score += delta.scoreBonus * deltaSeconds;
  }

  // Shield flag + visual bubble.
  shieldActive = delta.shieldActive;
  shieldBubble.visible = shieldActive;

  // Refresh HUD active-effect chips.
  const active = powerupRunner.getActive();
  magnet = active.some((e) => e.id === "powerup-pheromone-magnet");
  if (Math.floor(now / 100) !== Math.floor((now - deltaSeconds * 1000) / 100))
    powerupHud.setActiveEffects(active, now);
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

function setKey(code: string, pressed: boolean): void {
  switch (code) {
    case "ShiftLeft":
    case "ShiftRight":
      shift = pressed;
      break;
    case "KeyW":
    case "ArrowUp":
      input.forward = pressed;
      break;
    case "KeyS":
    case "ArrowDown":
      input.backward = pressed;
      break;
    case "KeyA":
    case "ArrowLeft":
      input.left = pressed;
      break;
    case "KeyD":
    case "ArrowRight":
      input.right = pressed;
      break;
  }
}

function clearDrivingInput(): void {
  input.forward = false;
  input.backward = false;
  input.left = false;
  input.right = false;
}

function getKartForwardVector(): THREE.Vector3 {
  return new THREE.Vector3(-Math.sin(playerHeading), 0, -Math.cos(playerHeading));
}

function getPlayerBodyPosition(): THREE.Vector3 {
  return new THREE.Vector3(playerBody.position.x, playerBody.position.y, playerBody.position.z);
}

function updateKart(deltaSeconds: number): void {
  const currentSection = getCurrentTrackSection();
  boostTimer = Math.max(0, boostTimer - deltaSeconds);
  const bonus = drift.tick(deltaSeconds, shift, kartDriveState.steer, raceState.speed);
  if (bonus) {
    boostTimer = Math.max(boostTimer, bonus);
    score += 180;
    chargeCue = 0.65;
    sfxAudio.play("turbo");
    fx.burst(kart.position, 0x33faff, 20);
  }
  if (drift.charge > 0.09 && skidSound <= 0) {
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
      controls: input,
      speedLimit: currentSection.speedLimit,
      boostTimer,
      finished: raceFinished,
      deltaSeconds,
    },
    vehicleConfig,
  );
  raceState.speed = kartDriveState.speed;
  playerHeading = kartDriveState.heading;

  // The line assist will get a novice home. Carrying speed through a banking
  // transition requires actively steering into it or using a boost.
  if (!boostTimer && currentSection.kind === "hairpin" && !input.left && !input.right) {
    raceState.speed = Math.min(raceState.speed, Math.max(19, raceState.speed - 23 * deltaSeconds));
  }
  constrainKartToRoad(deltaSeconds);
  driftVisual = THREE.MathUtils.damp(driftVisual, shift ? kartDriveState.drift * 0.32 : 0, 9, deltaSeconds);
  applyArcadeBodyVelocity(playerBody, playerHeading - driftVisual * 0.48, raceState.speed, deltaSeconds);
  playerBody.position.y = kart.position.y + DEFAULT_ARCADE_PHYSICS_TUNING.chassisCenterY;
  playerBody.aabbNeedsUpdate = true;
}

function syncKartFromPhysics(deltaSeconds: number): void {
  playerBody.velocity.y = 0;
  const p = getPlayerBodyPosition();
  let n = getNearestTrackSample(p);
  const service = chooseDeck(player.distance, n, shortcut);
  if (service !== shortcut) {
    shortcut = service;
    n = locate(p, n.progress * lapLengthMeters, shortcut);
  }
  const edge = shortcut ? 3.09 : roadWidth * 0.5 - 1.08;
  if (Math.abs(n.lateral) > edge) {
    const sign = Math.sign(n.lateral);
    const out = sign * (playerBody.velocity.x * n.normal.x + playerBody.velocity.z * n.normal.z);
    if (out > 2.4) bump(shortcut ? 0.44 : 0.68, sign * 0.8);
    p.addScaledVector(n.normal, sign * edge - n.lateral);
    playerBody.position.x = p.x;
    playerBody.position.z = p.z;
    if (out > 0) {
      playerBody.velocity.x -= n.normal.x * sign * out * 1.3;
      playerBody.velocity.z -= n.normal.z * sign * out * 1.3;
    }
    n = locate(p, n.progress * lapLengthMeters, shortcut);
  }
  player.distance = unwrap(player.distance, n.progress, lapLengthMeters);
  kart.position.set(p.x, n.height + 0.012, p.z);
  kart.rotation.set(n.pitch, playerHeading + driftVisual, n.tilt + kartDriveState.steer * 0.031, "YXZ");
  playerBody.position.y = kart.position.y + DEFAULT_ARCADE_PHYSICS_TUNING.chassisCenterY;
  playerBody.aabbNeedsUpdate = true;

  const forward = getKartForwardVector();
  const actualForwardSpeed = playerBody.velocity.x * forward.x + playerBody.velocity.z * forward.z;
  const actualHorizontalSpeed = Math.hypot(playerBody.velocity.x, playerBody.velocity.z);
  const targetSpeed =
    Math.sign(raceState.speed || actualForwardSpeed || 1) *
    Math.max(actualHorizontalSpeed, Math.abs(raceState.speed) * 0.45);

  if (Math.abs(raceState.speed) > 8 && actualHorizontalSpeed < Math.abs(raceState.speed) * 0.52) {
    raceState.speed = THREE.MathUtils.lerp(raceState.speed, targetSpeed, 1 - Math.exp(-7 * deltaSeconds));
  }
}

function handleBoostPads(): void {
  for (const pad of boostPads) {
    if (pad.cooldown <= 0 && pickupDistance(kart.position, pad.position) < 3.16) {
      boostTimer = 1.15;
      sfxAudio.play("turbo");
      fx.burst(kart.position, 0x21f6ef, 20);
      pad.cooldown = 2.4;
      score += 150;
    }
  }
}

function constrainKartToRoad(dt: number) {
  const { lateral, tangent } = getNearestTrackSample(getPlayerBodyPosition());
  const steering = input.left || input.right;
  const edge = Math.abs(lateral);
  const heading = Math.atan2(-tangent.x, -tangent.z);
  const target = heading + THREE.MathUtils.clamp(lateral * (shortcut ? 0.21 : 0.063), -0.62, 0.62);
  const force = edge > (shortcut ? 2.54 : 9.72) ? 10 : shortcut ? 4.1 : steering ? 1.26 : 2.52;
  if (raceState.speed >= 0) playerHeading = lerpAngle(playerHeading, target, 1 - Math.exp(-force * dt));
  if (raceState.speed > 15 && !boostTimer) {
    const scrub = THREE.MathUtils.clamp((edge - (shortcut ? 2.4 : 5.5)) * 0.39, 0, 1);
    const slip = Math.min(1, Math.abs(Math.sin(heading - playerHeading)) * 3);
    raceState.speed = Math.max(15, raceState.speed - dt * (scrub * 21 + (steering ? 1 : 18) * slip));
  }
}
function getCurrentTrackSection() {
  const t = player.distance / lapLengthMeters;
  if (shortcut) return { kind: "express", speedLimit: 24 };
  if (Math.abs(tiltAt(t)) > 0.25) return { kind: "hairpin", speedLimit: 24 };
  if (Math.abs(pitchAt(t)) > 0.08) return { kind: "ramp", speedLimit: 27 };
  return { kind: "straight", speedLimit: 28 };
}
function getNearestTrackSample(position: THREE.Vector3) {
  return locate(position, player.distance, shortcut);
}

function lerpAngle(current: number, target: number, alpha: number): number {
  const delta = Math.atan2(Math.sin(target - current), Math.cos(target - current));
  return current + delta * alpha;
}

function updateCheckpoints(): void {
  const target = checkpoints[raceState.nextCheckpointIndex];
  const gate = (raceState.lap + (target.index || checkpoints.length) / checkpoints.length) * lapLengthMeters;
  if (!raceFinished && player.distance >= gate) {
    target.passed = true;
    score += 500;
    const passedIndex = raceState.nextCheckpointIndex;
    raceState.nextCheckpointIndex = (raceState.nextCheckpointIndex + 1) % checkpoints.length;

    if (passedIndex === 0) {
      raceState.lap += 1;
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
  return 25.15 + course.pace - i * 0.62;
}
function makeAiRacers(): AiRacer[] {
  return [0x32d774, 0xffc522, 0x297cff, 0xad4aff, 0x00e5ff, 0xff7821, 0xff54a1].map((color, i) => {
    const group = createRacer(kit, color);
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
    return { body, group, laneOffset, distance, finish: null, baseSpeed, speed: baseSpeed, stun: 0 };
  });
}

function updateAiRacers(dt: number) {
  const passStoppedDriver = Math.abs(raceState.speed) < 6 && !shortcut && simTime > 2;
  const parkedLane = passStoppedDriver ? getNearestTrackSample(kart.position).lateral : 0;
  aiRacers.forEach((r, i) => {
    if (r.finish !== null) {
      r.body.velocity.setZero();
      return;
    }
    r.stun = Math.max(0, r.stun - dt);
    const pace = 1 + Math.min(2, Math.floor(Math.max(0, r.distance) / lapLengthMeters)) * 0.035;
    const band = THREE.MathUtils.clamp((player.distance - r.distance) / 950, -0.046, 0.064);
    const speed = r.speed * (pace + band) * Math.min(1, simTime * 0.59) * (r.stun > 0 ? 0.25 : 1);
    r.distance += dt * speed;
    if (r.distance >= lapLengthMeters * totalRaceLaps) {
      r.finish = simTime;
      r.body.collisionFilterMask = 0;
    }
    r.laneOffset = THREE.MathUtils.lerp(
      gridLane(i),
      gridLane(i) * 0.77 + 1.42 * Math.sin(r.distance * 0.035 + i * 2),
      Math.min(1, simTime * 0.4),
    );
    // Kinematic rivals cannot be stopped by contact. Give a parked driver
    // a wide berth before lapping them, avoiding an indefinite push.
    if (passStoppedDriver) {
      const delta = r.distance - player.distance;
      const gap = delta - Math.round(delta / lapLengthMeters) * lapLengthMeters;
      if (gap > -32 && gap < 18) {
        const clearance =
          THREE.MathUtils.smootherstep(gap, -32, -7) * (1 - THREE.MathUtils.smootherstep(gap, 5, 18));
        const sign = gridLane(i) < parkedLane ? -1 : 1;
        const offset = r.laneOffset - parkedLane;
        const outside = parkedLane + sign * Math.max(3.4, offset * sign);
        r.laneOffset = THREE.MathUtils.lerp(
          r.laneOffset,
          THREE.MathUtils.clamp(outside, -9.5, 9.5),
          clearance,
        );
      }
    }
    positionRival(r, dt);
  });
}

function positionRival(r: AiRacer, dt: number) {
  const pose = lanePose(r.distance, r.laneOffset);
  const t = r.distance / lapLengthMeters;
  r.group.position.copy(pose.position);
  r.group.rotation.set(
    pitchAt(t, r.laneOffset),
    pose.heading + Math.sin(r.stun * 8) * Math.min(r.stun, 1),
    tiltAt(t),
    "YXZ",
  );
  const b = r.body;
  b.position.y = pose.position.y + DEFAULT_ARCADE_PHYSICS_TUNING.chassisCenterY;
  b.aabbNeedsUpdate = true;
  if (dt > 0) {
    b.velocity.set((pose.position.x - b.position.x) / dt, 0, (pose.position.z - b.position.z) / dt);
    b.quaternion.setFromEuler(0, pose.heading, 0);
  } else {
    resetBodyPose(b, pose.position, pose.heading);
    b.collisionFilterMask = -1;
  }
}

function resetRivals() {
  aiRacers.forEach((r, i) => {
    Object.assign(r, {
      distance: startOffset(i),
      finish: null,
      stun: 0,
      baseSpeed: rivalSpeed(i),
      speed: rivalSpeed(i),
      laneOffset: gridLane(i),
    });
    positionRival(r, 0);
  });
}

function getAiRacerPose(progress: number, laneOffset: number): { position: THREE.Vector3; heading: number } {
  const point = trackCurve.getPointAt(progress);
  const tangent = trackCurve.getTangentAt(progress).normalize();
  const normal = new THREE.Vector3(-tangent.z, 0, tangent.x);
  const position = point.clone().addScaledVector(normal, laneOffset);
  position.y = DEFAULT_ARCADE_PHYSICS_TUNING.chassisCenterY;

  return {
    position,
    heading: Math.atan2(-tangent.x, -tangent.z),
  };
}

function updateBoostPads(deltaSeconds: number): void {
  for (const pad of boostPads) {
    pad.cooldown = Math.max(0, pad.cooldown - deltaSeconds);
  }
}

function updateCamera(dt: number) {
  const menu =
    screenManager.current === "menu" ||
    screenManager.current === "store" ||
    screenManager.current === "trackSelect";
  const phase = menu ? "menu" : "race";
  const snap = cameraPhase !== phase;
  cameraPhase = phase;
  const forward = getKartForwardVector();
  const right = new THREE.Vector3(-forward.z, 0, forward.x);
  const desired = kart.position.clone();
  const aim = kart.position.clone();
  const tall = camera.aspect < 0.91;
  const speed = Math.min(1, Math.abs(raceState.speed) / 38);
  const boost = boostTimer > 0 && !reduced;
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
    camera.fov = THREE.MathUtils.lerp(camera.fov, (tall ? 75 : 61) + speed * 7 + (boost ? 7 : 0), damp);
    const dist = tall ? 8.7 : 7.1 - speed * 1.1;
    desired.addScaledVector(forward, -dist);
    desired.y += 3.38 + speed * 0.21 + Math.max(0, 1 - simTime * 0.64) * 0.85;
    const u = (THREE.MathUtils.euclideanModulo(t, 1) - cutIn) / (cutOut - cutIn);
    const lane = getNearestTrackSample(kart.position).lateral;
    const grade = (d: number) =>
      shortcut ? shortcutPoint(u + d / cutLength).y : heightAt(t + d / lapLengthMeters, lane);
    desired.y = Math.max(desired.y, grade(-dist) + 2.28);
    aim.addScaledVector(forward, 7 + speed * 4);
    aim.y += 0.92 + 0.58 * (grade(15) - grade(0));
    if (!reduced && gameSettings.cameraShake) {
      const amp = impact * 0.14 + (boost ? 0.027 : 0);
      desired.addScaledVector(right, amp * Math.sin(lastTime * 0.105));
      desired.y += amp * Math.cos(lastTime * 0.136);
    }
  }
  camera.position.lerp(desired, snap || menu ? 1 : 1 - Math.exp(-17 * dt));
  camera.lookAt(aim);
  if (!menu && !reduced)
    camera.rotateZ(-0.022 * kartDriveState.steer * speed + (shortcut ? 0 : 0.24 * tiltAt(t)));
  camera.updateProjectionMatrix();
  const lightTarget = kart.position.clone().addScaledVector(forward, menu ? 0 : 10);
  sunLight.target.position.copy(lightTarget);
  sunLight.position.copy(lightTarget).add(new THREE.Vector3(-32, 54, -28));
}
function updateHud() {
  const rank = place(player, aiRacers);
  const html =
    "<b>" +
    formatPlacement(rank) +
    "</b><div><strong>LAP " +
    Math.min(totalRaceLaps, raceState.lap + 1) +
    " / " +
    totalRaceLaps +
    "</strong><span>" +
    formatRaceTime(Math.ceil(raceTimeSeconds)) +
    " &nbsp; · &nbsp; " +
    Math.floor(score) +
    " PTS</span></div>";
  if (html !== lastHUD) {
    hud.innerHTML = html;
    lastHUD = html;
  }
}

function updateMiniMap(): void {
  const ctx = minimap.getContext("2d");
  if (!ctx) {
    return;
  }

  ctx.clearRect(0, 0, minimap.width, minimap.height);
  ctx.strokeStyle = "rgba(255,255,255,0.82)";
  ctx.lineWidth = 2;
  ctx.beginPath();

  for (let i = 0; i < trackSamples.length; i += 1) {
    const mapped = mapToMini(trackSamples[i]);
    if (i === 0) {
      ctx.moveTo(mapped.x, mapped.y);
    } else {
      ctx.lineTo(mapped.x, mapped.y);
    }
  }

  ctx.closePath();
  ctx.stroke();
  ctx.strokeStyle = "#3fefff";
  ctx.beginPath();
  for (const v of serviceSamples) {
    const p = mapToMini(v);
    ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();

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
  const kartPoint = mapToMini(kart.position);
  ctx.fillStyle = "#4effff";
  ctx.beginPath();
  ctx.arc(kartPoint.x, kartPoint.y, 4.5, 0, Math.PI * 2);
  ctx.fill();
}

function updateSpeedGauge(): void {
  const gauge = getSpeedGaugeState(raceState.speed);
  speedGauge.style.setProperty("--speed", `${gauge.ratio}`);
  speedGauge.querySelector(".speed-value")!.textContent = gauge.valueText;
  speedGauge.querySelector(".speed-unit")!.textContent = gauge.unitText;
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
    '<span class="coin-hud__icon">◆</span>' + `<span class="coin-hud__count">0/${MAX_COINS_PER_RACE}</span>`;
  document.body.appendChild(element);
  return element;
}

function updateCoinHud(): void {
  const countEl = coinHud.querySelector(".coin-hud__count");
  if (countEl) {
    countEl.textContent = `${coinsCollectedThisRace}/${MAX_COINS_PER_RACE}`;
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
    play: (kind, pan = 0) => {
      void start().then(() => {
        if (!context || !master || muted) {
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
  await Promise.all([drive.start(), sfxAudio.start()]);
}
document.addEventListener(
  "click",
  (e) => {
    if ((e.target as HTMLElement)?.closest("button")) sfxAudio.play("tap");
    if (!drive.isRunning()) void startEngineAudio();
  },
  true,
);
addEventListener("blur", () => {
  if (screenManager.current === "race") togglePause();
});

function mapToMini(point: THREE.Vector3): { x: number; y: number } {
  return {
    x: THREE.MathUtils.mapLinear(point.x, -251, 199, 16, minimap.width - 16),
    y: THREE.MathUtils.mapLinear(point.z, -192, 129, 16, minimap.height - 16),
  };
}

function resize(): void {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio, renderer.shadowMap.enabled ? 1.5 : 1));
  renderer.setSize(window.innerWidth, window.innerHeight);
}

/**
 * Light race reset for "Next Race" / "Retry": restarts the timer, clears the
 * finish flag, zeroes score/lap/checkpoint state, and moves the kart back to
 * the start grid pose. Does NOT touch arcadeKart physics constants or the kart
 * mesh — it only resets gameplay state + transform.
 */
function resetRaceForNextRace(): void {
  raceFinished = false;
  shortcut = false;
  raceTimeSeconds = raceLimit;
  player.distance = gridDistance;
  player.finish = null;
  simTime = impact = skidSound = freeze = driftVisual = lapCue = lastLapAt = chargeCue = 0;
  accumulator = 0;
  countdown = 2.45;
  bestLap = Infinity;
  shift = magnet = false;
  drift.tick(0, false, 0, 0);
  cameraPhase = "";
  resetRivals();
  fx.clear();
  for (const item of shots) item.mesh.removeFromParent();
  shots.length = 0;
  powerupHud.setActiveEffects([], 0);
  selectedPowerupId = pickDefaultSelectedPowerup();
  refreshPowerupHud();
  score = 0;
  raceState.speed = 0;
  raceState.lap = 0;
  raceState.nextCheckpointIndex = 1;
  boostTimer = 0;
  powerupRunner.clear();
  shieldActive = false;
  shieldBubble.visible = false;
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
  for (const box of mysteryBoxes) {
    box.cooldown = 0;
    box.mesh.visible = true;
  }
  resetCoinStates(coinStates);
  coinsCollectedThisRace = 0;
  updateCoinHud();
  for (const coinMesh of coinMeshes) {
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

function finishRace() {
  if (raceFinished) return;
  raceFinished = true;
  const data: ResultsData = {
    time: Math.min(raceLimit, simTime),
    score,
    placement: place(player, aiRacers),
    laps: raceState.lap,
    retired: player.finish === null,
  };
  try {
    const completed = Number(localStorage.getItem("antcarts:races") || 0) + 1;
    localStorage.setItem("antcarts:races", String(completed));
    if (completed >= 3) unlockAchievement("pheromone-trail");
  } catch {
    /* In a storage-restricted browser the race still finishes. */
  }
  if (!data.retired) {
    recordFor(circuitKey, { place: data.placement, time: data.time });
    addCoins(computeCoinsEarned(data));
    unlockAchievement("first-crumb");
    if (data.placement === 1) unlockAchievement("mandible");
  }
  checkInventoryAchievements();
  resultsScreen.setResults(data);
  resultsScreen.querySelector(".ac-results__title")!.textContent = data.retired
    ? "TIME OUT"
    : data.placement === 1
      ? "VICTORY"
      : data.placement <= 3
        ? "PODIUM"
        : "FINISH";
  resultsScreen.querySelector(".ac-results__eyebrow")!.textContent =
    course.name + (isFinite(bestLap) ? "  /  BEST LAP " + bestLap.toFixed(2) + " S" : "");
  resultsScreen.querySelector("[data-action=continue]")!.textContent = "Standings";
  screenManager.goto("results");
}
