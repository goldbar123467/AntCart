import { kit as metroKit } from "../kit/worlds/metro";
import { kit as roofKit } from "../kit/worlds/roof";
import { kit as tokyoKit } from "../kit/worlds/tokyo";
import type { RoadArt } from "../roadArt";

// Print only the grit as a repeating screen. Patches, cracks, puddles and
// light streaks are separate full-length layers so they never tile with it.
function asphaltGrain(c: CanvasRenderingContext2D, rand: () => number) {
  const tile = document.createElement("canvas");
  tile.width = 384;
  tile.height = 768;
  const grit = tile.getContext("2d")!;
  for (let i = 0; i < 4563; i++) {
    grit.fillStyle = rand() < 0.5 ? "#10102440" : "#ece4ff25";
    grit.fillRect(rand() * 384, rand() * 768, 1 + rand() * 4, rand() * 2.7);
  }
  c.fillStyle = c.createPattern(tile, "repeat")!;
  c.fillRect(0, 0, 1536, 3072);
}

// Marks in the rain gutter echo the local crew. Each is interrupted by a
// dark drain, so the track edge has a readable rhythm at drift speed.
function gutter(c: CanvasRenderingContext2D, crew: "roof" | "metro" | "tokyo", tint: string) {
  for (let y = 0; y < 3072; y += 512) {
    c.fillStyle = "#121430";
    c.fillRect(7, y + 7, 60, 488);
    c.fillStyle = "#55506d";
    for (let slot = 0; slot < 8; slot++) c.fillRect(12, y + slot * 11 + 10, 48, 4);
    c.fillStyle = tint;
    if (crew === "roof") {
      // The air-mail seam continues around the flood tank.
      for (let i = 0; i < 6; i++) {
        const h = y + 115 + i * 61;
        c.beginPath();
        c.moveTo(12, h);
        c.lineTo(60, h + 28);
        c.lineTo(60, h + 63);
        c.lineTo(12, h + 35);
        c.closePath();
        c.fillStyle = i % 2 ? "#cbc8de" : tint;
        c.fill();
      }
    } else if (crew === "metro") {
      for (let i = 0; i < 5; i++) {
        const h = y + 112 + i * 76;
        c.fillRect(13, h, 48, 51);
        c.fillStyle = "#191933";
        c.fillRect(25, h + 6, 24, 38);
        c.fillStyle = tint;
      }
    } else {
      for (let i = 0; i < 16; i++) {
        const width = [48, 30, 38, 16, 26, 44, 22, 12][i % 8];
        c.fillRect(61 - width, y + 108 + 24 * i, width, 15);
      }
    }
  }
}

export function nightArt(trackId: "tokyo" | "roof" | "metro"): RoadArt {
  const pave: RoadArt["pave"] = (c, narrow, rand) => {
    const metro = trackId === "metro",
      roof = trackId === "roof";
    // Tokyo's street is lit from both sides, so its asphalt is a violet of its
    // own and no longer a hole in the picture. Only its gutters stay dark.
    const lit = trackId === "tokyo";
    c.fillStyle = metro ? "#383859" : roof ? "#181735" : lit ? "#625e84" : narrow ? "#393344" : "#282747";
    c.fillRect(0, 0, 1536, 3072);
    for (let i = 0; i < 34; i++) {
      c.fillStyle = lit ? (i % 3 ? "#58547a" : "#6f6a90") : i % 3 ? "#27293d" : "#38364c";
      c.globalAlpha = 0.39;
      const x = rand() * 1600 - 130,
        y = rand() * 3072;
      c.fillRect(x, y, rand() * 440 + 30, rand() * 190);
      c.fillStyle = lit ? "#4a4569" : "#11172a";
      c.fillRect(x, y, 110, 3);
    }
    c.globalAlpha = 1;
    asphaltGrain(c, rand);
    for (let s = 0; s < 2; s++) {
      c.save();
      if (s) {
        c.translate(1536, 0);
        c.scale(-1, 1);
      }
      c.fillStyle = "#131530";
      c.fillRect(0, 0, 78, 3072);
      const neon = metro ? (s ? "#ff9b21" : "#00d8ac") : s ? "#ff357f" : "#17dbed";
      gutter(c, trackId, neon);
      // Broken runs of reflected light in flat ink bands. Keep the racing
      // line and the paint for actual boosts clear of these reflections.
      for (let y = 0; y < 3072; y += 256) {
        const width = 110 + rand() * 260;
        c.fillStyle = neon + "1a";
        c.fillRect(78, y, width, 248);
        c.fillStyle = neon + "2c";
        c.fillRect(78, y, width * 0.42, 224);
        for (let j = 0; j < 19; j++) {
          c.fillStyle = j % 4 ? neon + "26" : "#f4f4ff43";
          c.fillRect(87 + rand() * width, y + j * 13, 12 + rand() * 84, 2 + rand() * 5);
        }
      }
      for (let i = 0; i < 860; i++) {
        c.fillStyle = rand() < 0.55 ? neon + "22" : "#16132a47";
        c.fillRect(65 + rand() ** 3 * 302, rand() * 3072, rand() * 135 + 12, rand() * 5 + 1);
      }
      c.fillStyle = "#e7dce4";
      c.fillRect(103, 0, 7, 3072);
      for (let y = 0; y < 3072; y += 256) {
        c.fillStyle = y % 512 === 0 ? "#c9c7c4" : "#b6b9cb";
        if (!narrow) c.fillRect(407, y, 9, 117);
        c.fillStyle = neon;
        c.fillRect(74, y, 16, 224);
      }
      for (let i = 0; i < 6; i++) {
        const x = 270 + rand() * 465,
          y = rand() * 3072;
        c.beginPath();
        c.moveTo(x, y);
        for (let k = 0; k < 10; k++) c.lineTo(x + rand() * 43 - 20 + k * 7, y + k * 14);
        c.lineWidth = 2;
        c.strokeStyle = "#111327";
        c.stroke();
      }
      c.restore();
    }
    if (roof) {
      for (let i = 0; i < 36; i++) {
        const x = rand() * 1460,
          y = rand() * 3072,
          tint = ["#3afaff", "#fe399f", "#877eff", "#a9cbdf"][i % 4];
        const w = 45 + rand() * 150;
        for (let k = 0; k < 85; k++) {
          c.fillStyle = tint + (k < 15 ? "34" : "17");
          c.fillRect(x + rand() * w * 0.4, y + k * 3.9, w * (1 - k / 95) * rand(), 1 + rand() * 3.5);
        }
      }
      if (narrow) {
        c.fillStyle = "#38384b";
        c.fillRect(224, 0, 1090, 3072);
        for (let y = 0; y < 3072; y += 23) {
          c.fillStyle = "#15152d";
          c.fillRect(226, y, 1084, 8);
        }
      }
    }
    if (metro) {
      for (let y = 0; y < 3072; y += 192) {
        c.fillStyle = "#14172c60";
        c.fillRect(0, y, 1536, 4);
        c.fillStyle = "#9e93a550";
        c.fillRect(0, y + 4, 1536, 3);
      }
    }
    c.fillStyle = "#cf9b54";
    if (!narrow) for (const x of [754, 775]) c.fillRect(x, 0, 6, 3072);
    c.fillStyle = "#22213555";
    for (let i = 0; i < (lit ? 0 : 5200); i++) {
      c.fillRect(rand() * 1536, rand() * 3072, rand() * 16, rand() * 5);
    }
  };
  if (trackId === "roof")
    return {
      pave,
      kit: roofKit,
      launch: "SKY GLIDE",
      jump: ["↑    SKY JUMP    ↑", "#18eeff"],
      title: "SKYLINE  //  02",
      palette: {},
    };
  if (trackId === "metro")
    return {
      pave,
      kit: metroKit,
      launch: "VENT LAUNCH",
      title: "METRO  //  03",
      palette: {
        Fluoro: 0xdcfffd,
        Tunnel: 0x19162a,
        Platform: 0x726875,
        Rose: 0xff9715,
        Cyan: 0x1be6aa,
        Concrete: 0x413c4f,
        Edge: 0x696075,
        Girders: 0x0e0e1f,
      },
    };
  return {
    pave,
    kit: tokyoKit,
    launch: "WING OUT",
    title: "MIDNIGHT TOKYO",
    palette: {},
  };
}
