type Pen = CanvasRenderingContext2D;
const ink = "#170f37",
  silk = "#fff4c2",
  saffron = "#ffca23",
  red = "#ff3d23";
function shape(c: Pen, color: string, points: number[]) {
  c.beginPath();
  for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  c.closePath();
  c.fillStyle = color;
  c.fill();
}

// Pattern block from a storm pirate's eyepatch. One tooth is broken.
export function stormFace(c: Pen, x: number, y: number, size: number) {
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  for (const s of [-1, 1]) {
    c.save();
    c.scale(s, 1);
    shape(c, ink, [0, -77, 58, -58, 123, -118, 102, -40, 135, -34, 83, 34, 31, 84, 0, 72]);
    shape(c, saffron, [44, -31, 107, -96, 88, -28, 66, -7]);
    shape(c, red, [0, -64, 48, -48, 80, -34, 119, -26, 75, 19, 36, 66, -1, 54]);
    shape(c, ink, [4, 2, 86, -27, 64, 16, 19, 34]);
    if (s < 0) {
      shape(c, silk, [16, 7, 72, -14, 57, 10, 27, 20]);
      shape(c, ink, [36, 0, 47, -2, 40, 20]);
    } else {
      shape(c, red, [29, 14, 43, 1, 35, -2, 53, -19, 48, -3, 57, -1]);
    }
    shape(c, silk, [43, 46, 72, 25, 56, s < 0 ? 77 : 53]);
    shape(c, amber, [0, -45, 22, -29, 0, -6]);
    c.restore();
  }
  shape(c, ink, [-39, 38, 0, 21, 39, 38, 0, 91]);
  shape(c, saffron, [-26, 41, 0, 29, 26, 41, 0, 62]);
  c.restore();
}
const amber = "#ff9023";

export function silkBanner(c: Pen, split = false) {
  c.fillStyle = ink;
  c.fillRect(0, 0, 1536, 256);
  for (let i = 0; i < 24; ++i) {
    c.fillStyle = i % 2 ? saffron : red;
    c.fillRect(i * 64, 0, 65, 18);
    c.fillRect(i * 64, 234, 65, 22);
  }
  for (let i = 0; i < 3; i++) {
    const x = 24 + i * 79;
    shape(c, red, [x, 228, x + 61, 22, x + 125, 22, x + 65, 228]);
    shape(c, red, [1536 - x, 228, 1475 - x, 22, 1411 - x, 22, 1471 - x, 228]);
  }
  c.font = 'italic 900 197px "Barlow Condensed",sans-serif';
  c.textAlign = "center";
  if (split) {
    c.fillStyle = saffron;
    c.fillText("↖ BOBBIN", 373, 191, 560);
    c.fillStyle = silk;
    c.fillText("MAIN ↗", 1163, 191, 530);
    stormFace(c, 768, 140, 1);
  } else {
    stormFace(c, 183, 148, 1.1);
    stormFace(c, 1353, 148, 1.1);
    c.fillStyle = red;
    c.fillText("SPINDLE RIOT", 777, 199, 938);
    c.fillStyle = silk;
    c.fillText("SPINDLE RIOT", 768, 186, 938);
  }
}

function seam(c: Pen, x: number, height: number) {
  c.fillStyle = ink;
  c.fillRect(x - 11, 0, 22, height);
  c.fillStyle = silk;
  for (let i = 0; i < height; i += 64) c.fillRect(x - 4, i + 6, 8, 32);
}

// Indigo sailcloth rolled over metal. Keep the weave at the edge of
// the racing line so it doesn't break up the wheels or pad markings.
export function silkRoad(c: Pen, cut: boolean, rand: () => number) {
  c.fillStyle = cut ? "#723456" : "#42497a";
  c.fillRect(0, 0, 1536, 3072);
  for (let i = 0; i < 16; i++) {
    const x = i * 96;
    c.fillStyle = i % 2 ? "#1c154518" : "#9386ff0b";
    c.fillRect(x, 0, 96, 3072);
    c.fillStyle = "#1a14472c";
    c.fillRect(x, 0, 4, 3072);
    for (let j = 0; j < 48; j++) {
      const y = j * 64;
      if (i > 1 && i < 14 && rand() < 0.87) continue;
      shape(c, "#edeeff13", [x, y, x + 94, y + 45, x + 94, y + 57, x, y + 12]);
    }
  }
  for (let i = 0; i < 3400; i++) {
    c.fillStyle = "#10113235";
    c.fillRect(1536 * rand(), 3072 * rand(), rand() * 6, rand() * 41);
  }
  for (const side of [0, 1]) {
    c.save();
    if (side) {
      c.translate(1536, 0);
      c.scale(-1, 1);
    }
    c.fillStyle = ink;
    c.fillRect(0, 0, 122, 3072);
    for (let i = -1; i < 32; i++) {
      const y = i * 96;
      shape(c, i % 2 ? red : saffron, [0, y - 53, 112, y, 58, y + 60, 0, y + 29]);
      shape(c, ink, [0, y - 12, 61, y + 9, 52, y + 25, 0, y + 12]);
    }
    seam(c, 136, 3072);
    c.fillStyle = cut ? saffron : "#f9ecbb9c";
    for (let y = 0; y < 3072; y += 384) c.fillRect(cut ? 214 : 534, y + 72, cut ? 29 : 10, 165);
    c.restore();
  }
}

// Immersed batik. A pale resist outlines each fold on the vat floor.
export function dyeVat(c: Pen) {
  c.fillStyle = "#2b3286";
  c.fillRect(0, 0, 1024, 2048);
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 16; j++) {
      const x = i * 128,
        y = j * 128;
      c.strokeStyle = i === 0 || i === 7 ? "#74f1ff" : "#4859ac";
      c.lineWidth = 4;
      for (let k = 0; k < 4; k++) {
        c.beginPath();
        c.arc(x + (j % 2 ? 128 : 0), y, 18 + k * 30, j % 2 ? Math.PI / 2 : 0, j % 2 ? Math.PI : Math.PI / 2);
        c.stroke();
      }
      if ((i === 0 || i === 7) && j % 3 === 1)
        shape(c, saffron, [x + 64, y + 9, x + 98, y + 64, x + 64, y + 113, x + 30, y + 64]);
    }
  seam(c, 144, 2048);
  seam(c, 880, 2048);
}
