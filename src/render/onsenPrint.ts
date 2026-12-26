type Brush = CanvasRenderingContext2D;
const ink = "#191f42",
  sakura = "#ff5837",
  pith = "#fff2bd",
  glint = "#ffd033";

// Overlaid offset courses of ceramic fish scales. The arc spacing is
// chosen so the shoulders match at the texture seam.
function scales(c: Brush, x: number, y: number, w: number, h: number, r: number, bg: string, line: string) {
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  for (let i = -2; i < h / r + 2; i++) {
    for (let j = -1; j < w / (2 * r) + 2; j++) {
      const cx = x + (2 * j + (i & 1)) * r,
        cy = y + i * r;
      c.fillStyle = bg;
      c.beginPath();
      c.arc(cx, cy, r, Math.PI, 2 * Math.PI);
      c.fill();
      c.strokeStyle = line;
      c.lineWidth = r * 0.095;
      for (let d = 0.19; d < 0.99; d += 0.25) {
        c.beginPath();
        c.arc(cx, cy, d * r, Math.PI, 2 * Math.PI);
        c.stroke();
      }
    }
  }
  c.restore();
}

export function springRoad(c: Brush, narrow: boolean, rand: () => number) {
  const w = 1536,
    h = 3072;
  if (narrow) {
    // The shortcut uses the split and lashed interior of the same bamboo
    // pipes that run up the main bathing terrace.
    for (let x = 0; x < w; x += 96) {
      c.fillStyle = rand() > 0.45 ? "#738c61" : "#607856";
      c.fillRect(x, 0, 96, h);
      c.fillStyle = "#b2ba6e";
      c.fillRect(x, 0, 13, h);
      c.fillStyle = "#1d3040";
      c.fillRect(x + 89, 0, 7, h);
      for (let i = 0; i < 4; i++) {
        const y = i * 768 + rand() * 600;
        c.fillStyle = "#374b3c";
        c.fillRect(x, y, 96, 23);
        c.fillStyle = "#cebd76";
        c.fillRect(x, y + 9, 96, 9);
      }
    }
  } else {
    c.fillStyle = "#454565";
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 24; i++) {
      const y = i * 128;
      c.fillStyle = i % 4 === 0 ? "#312d50" : "#343658";
      c.fillRect(0, y, w, 5);
      c.fillStyle = "#a09aa737";
      c.fillRect(0, y + 5, w, 4);
      for (let j = -1; j <= 4; j++) {
        const x = j * 384 + 192 * (i % 2);
        c.fillStyle = "#29294d";
        c.fillRect(x, y, 4, 128);
      }
    }
    for (let j = 0; j < 5500; j++) {
      c.fillStyle = j % 3 ? "#100f2c23" : "#ffd7ab1c";
      c.fillRect(rand() * w, rand() * h, 5 + rand() * 35, 2 + rand() * 4);
    }
    for (let y = 0; y < h; y += 512) {
      c.fillStyle = "#ffe5b9aa";
      c.fillRect(761, y + 47, 14, 218);
      c.fillStyle = "#cc8e6c";
      c.fillRect(761, y + 282, 14, 21);
    }
  }
  for (let s = 0; s < 2; s++) {
    c.save();
    if (s) {
      c.translate(w, 0);
      c.scale(-1, 1);
    }
    c.fillStyle = ink;
    c.fillRect(0, 0, 154, h);
    scales(c, 0, 0, 140, h, 64, "#bd342c", "#ff9162");
    c.fillStyle = pith;
    c.fillRect(133, 0, 14, h);
    c.fillStyle = glint;
    c.fillRect(168, 0, 6, h);
    for (let y = 0; y < h; y += 192) {
      c.fillStyle = ink;
      c.fillRect(34, y + 17, 43, 29);
      c.fillStyle = glint;
      c.fillRect(42, y + 24, 27, 14);
    }
    c.restore();
  }
}

export function bathTiles(c: Brush) {
  scales(c, 0, 0, 1024, 2048, 128, "#225777", "#28718c");
  for (let x = 0; x <= 1024; x += 128) {
    c.fillStyle = "#0b395964";
    c.fillRect(x, 0, 3, 2048);
    for (let y = 0; y < 2048; y += 128) c.fillRect(x, y, 128, 4);
  }
  for (const x of [0, 947]) {
    c.fillStyle = "#0c2449";
    c.fillRect(x, 0, 77, 2048);
    c.fillStyle = "#e3f7ce";
    c.fillRect(x + 25, 0, 24, 2048);
    for (let y = 0; y < 2048; y += 128) {
      c.fillStyle = "#ff522a";
      c.fillRect(x + 12, y + 4, 49, 63);
      c.fillStyle = pith;
      c.fillRect(x + 23, y + 25, 27, 18);
    }
  }
}

function crest(c: Brush, x: number) {
  c.save();
  c.translate(x, 127);
  for (const [r, tint] of [
    [110, ink],
    [101, pith],
    [93, sakura],
  ] as const) {
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    c.fillStyle = tint;
    c.fill();
  }
  // Hand-drawn steam over a split bowl.
  c.lineWidth = 12;
  c.lineCap = "round";
  c.strokeStyle = pith;
  for (const i of [-1, 0, 1]) {
    const u = i * 36;
    c.beginPath();
    c.moveTo(u + 3, 11);
    c.bezierCurveTo(u + 25, -14, u - 21, -27, u + 1, -65 + 14 * Math.abs(i));
    c.stroke();
  }
  c.beginPath();
  c.ellipse(0, 22, 69, 37, 0, -0.18, Math.PI + 0.18);
  c.stroke();
  c.beginPath();
  c.ellipse(0, 22, 38, 14, 0, 0, Math.PI);
  c.stroke();
  c.restore();
}
export function springsBanner(c: Brush, cut = false) {
  scales(c, 0, 0, 1536, 256, 64, "#113566", "#3584a8");
  c.fillStyle = ink;
  c.fillRect(235, 0, 1066, 256);
  for (const j of [0, 238]) {
    c.fillStyle = sakura;
    c.fillRect(0, j, 1536, 18);
    c.fillStyle = glint;
    c.fillRect(0, j + 7, 1536, 5);
  }
  c.textAlign = "center";
  c.font = 'italic 900 209px "Barlow Condensed",sans-serif';
  const title = cut ? "REED CUT     /     MAIN" : "KOI   KILN    05";
  c.fillStyle = sakura;
  c.fillText(title, 778, 210, 968);
  c.fillStyle = pith;
  c.fillText(title, 768, 198, 968);
  if (!cut) {
    crest(c, 135);
    crest(c, 1401);
    return;
  }
  for (const s of [-1, 1]) {
    c.save();
    c.translate(768 + s * 631, 128);
    c.scale(s, 1);
    c.fillStyle = s < 0 ? "#28feff" : glint;
    c.beginPath();
    c.moveTo(-84, 45);
    c.lineTo(16, -30);
    c.lineTo(-33, -76);
    c.lineTo(91, -76);
    c.lineTo(91, 49);
    c.lineTo(52, 3);
    c.lineTo(-52, 80);
    c.fill();
    c.restore();
  }
}
