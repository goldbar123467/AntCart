import type { RoadArt } from "../roadArt";

export function nightArt(trackId: "tokyo" | "roof" | "metro"): RoadArt {
  const pave: RoadArt["pave"] = (c, narrow, rand) => {
    const metro = trackId === "metro",
      roof = trackId === "roof";
    c.fillStyle = metro ? "#48465a" : roof ? "#181735" : narrow ? "#393344" : "#302e47";
    c.fillRect(0, 0, 1536, 3072);
    for (let i = 0; i < 34; i++) {
      c.fillStyle = i % 3 ? "#27293d" : "#38364c";
      c.globalAlpha = 0.39;
      const x = rand() * 1600 - 130,
        y = rand() * 3072;
      c.fillRect(x, y, rand() * 440 + 30, rand() * 190);
      c.fillStyle = "#11172a";
      c.fillRect(x, y, 110, 3);
    }
    c.globalAlpha = 1;
    for (let i = 0; i < 73000; i++) {
      c.fillStyle = rand() < 0.5 ? "#10102440" : "#ece4ff25";
      c.fillRect(rand() * 1536, rand() * 3072, 1 + rand() * 4, rand() * 2.7);
    }
    for (let s = 0; s < 2; s++) {
      c.save();
      if (s) {
        c.translate(1536, 0);
        c.scale(-1, 1);
      }
      c.fillStyle = "#131530";
      c.fillRect(0, 0, 78, 3072);
      c.fillStyle = "#6b6a7c";
      c.fillRect(12, 0, 45, 3072);
      for (let y = 0; y < 3072; y += 12) {
        c.fillStyle = y % 768 < 124 ? "#14152e" : "#53526b";
        c.fillRect(15, y, 40, y % 768 < 124 ? 7 : 1);
      }
      const neon = metro ? (s ? "#ff9b21" : "#00d8ac") : s ? "#ff357f" : "#17dbed";
      const wet = c.createLinearGradient(69, 0, 488, 0);
      wet.addColorStop(0, neon + "5a");
      wet.addColorStop(1, neon + "00");
      c.fillStyle = wet;
      c.fillRect(69, 0, 430, 3072);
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
    for (let i = 0; i < 5200; i++) {
      c.fillStyle = "#22213555";
      c.fillRect(rand() * 1536, rand() * 3072, rand() * 16, rand() * 5);
    }
  };
  if (trackId === "roof")
    return {
      pave,
      launch: "SKY GLIDE",
      jump: ["↑    SKY JUMP    ↑", "#18eeff"],
      title: "SKYLINE  //  02",
      palette: {},
      bends: [0.19, 0.255, 0.794],
      turns: [
        [0.16, -1, 14],
        [0.387, 1, 5],
        [0.713, -1, 14],
      ],
    };
  if (trackId === "metro")
    return {
      pave,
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
      bends: [0.23, 0.295, 0.749],
      turns: [
        [0.153, 1, 21],
        [0.665, 1, 12],
        [0.84, -1, 9],
      ],
    };
  return {
    pave,
    launch: "WING OUT",
    title: "ANTCARTS  //  07",
    palette: {},
    bends: [0.226, 0.252, 0.402, 0.625, 0.853],
    turns: [
      [0.176, 1, 15],
      [0.377, 1, 7],
      [0.566, -1, 11],
      [0.804, -1, 14],
    ],
  };
}
