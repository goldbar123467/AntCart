// The shave shop's handbill, stencilled lane guides and blue soda tank.
type Brush = CanvasRenderingContext2D;
const navy = "#17143b",
  snow = "#fff9dd",
  jam = "#f2256b",
  polar = "#63edff";

function facet(c: Brush, color: string, ...xy: number[]) {
  c.fillStyle = color;
  c.beginPath();
  for (let i = 0; i < xy.length; i += 2) c.lineTo(xy[i], xy[i + 1]);
  c.closePath();
  c.fill();
}

function crystal(c: Brush, x: number, y: number, r: number) {
  c.save();
  c.translate(x, y);
  c.scale(r / 80, r / 80);
  facet(c, navy, -75, -10, -12, -79, 49, -62, 77, 19, 21, 78, -46, 61);
  facet(c, "#1975c6", -65, -8, -9, -70, 44, -55, 66, 17, 19, 70, -41, 54);
  facet(c, polar, -65, -8, -9, -70, 44, -55, 12, -4, -41, 54);
  facet(c, snow, -65, -8, -9, -70, 44, -55, -10, -49, -42, -7, -41, 54);
  facet(c, jam, -42, -7, -10, -49, 44, -55, 36, -41, 7, -33, -8, -16, -6, 1, -19, -6, -32, 18);
  facet(c, snow, 12, -4, 44, -55, 58, 6, 38, -25);
  facet(c, navy, 12, -4, 19, 70, 6, 12, -41, 54);
  c.restore();
}

export function iceBanner(c: Brush, cut = false) {
  c.fillStyle = navy;
  c.fillRect(0, 0, 1536, 256);
  c.fillStyle = jam;
  c.fillRect(0, 8, 1536, 16);
  c.fillStyle = polar;
  c.fillRect(0, 231, 1536, 16);
  for (const side of [-1, 1]) {
    c.save();
    c.translate(side < 0 ? 0 : 1536, 0);
    c.scale(-side, 1);
    facet(c, "#3671d4", 0, 24, 283, 24, 196, 231, 0, 231);
    for (let j = 0; j < 3; j++)
      facet(c, polar, 154 + 45 * j, 18, 172 + 45 * j, 18, 85 + 45 * j, 231, 67 + 45 * j, 231);
    crystal(c, 111, 125, 95);
    c.restore();
  }
  c.textAlign = "center";
  c.font = 'italic 900 166px "Barlow Condensed", sans-serif';
  const name = cut ? "↖ CHISEL    /    MAIN ↗" : "SYRUP AVALANCHE";
  c.fillStyle = jam;
  c.fillText(name, 774, 193, 996);
  c.fillStyle = snow;
  c.fillText(name, 766, 183, 996);
}

export function iceRoad(c: Brush, narrow: boolean, rand: () => number, glaze = false) {
  c.fillStyle = narrow ? "#354380" : glaze ? "#427abb" : "#394977";
  c.fillRect(0, 0, 1536, 3072);
  // The ice is cut in long, broken facets, with a clear driving line.
  for (let i = 0; i < 138; i++) {
    const x = rand() * 1630 - 90,
      y = rand() * 3360 - 80;
    const w = 16 + rand() * 215,
      h = 20 + rand() * 449;
    const dark = i % 3 !== 1;
    facet(
      c,
      dark ? "#14226816" : glaze ? "#a7f9ff24" : "#859ff221",
      x,
      y,
      x + w,
      y - h * 0.62,
      x + w * 0.64,
      y - h,
      x + w * 0.18,
      y - h * 0.65,
    );
  }
  for (let i = 0; i < 480; i++) {
    const x = rand() * 1520,
      y = rand() * 3072;
    facet(
      c,
      i % 3 ? "#eaffff30" : "#0e124b40",
      x,
      y,
      x + rand() * 6 + 1,
      y + 2,
      x + rand() * 16,
      y + 10 + rand() * 70,
    );
  }
  for (const side of [-1, 1]) {
    c.save();
    c.translate(side < 0 ? 0 : 1536, 0);
    c.scale(-side, 1);
    c.fillStyle = navy;
    c.fillRect(0, 0, 94, 3072);
    c.fillStyle = jam;
    c.fillRect(0, 0, 41, 3072);
    c.fillStyle = snow;
    c.fillRect(46, 0, 6, 3072);
    c.fillStyle = glaze ? polar : "#ffc340";
    c.fillRect(65, 0, 14, 3072);
    for (let y = 0; y < 3072; y += 192) {
      facet(c, glaze ? "#8cfbffde" : "#bbbdea77", 94, y + 19, 155, y, 96, y + 133);
      if (glaze) {
        facet(c, polar, 122, y + 163, 166, y + 15, 239, y - 35);
        facet(c, "#f3ffff", 166, y + 15, 239, y - 35, 169, y + 47);
      }
      c.fillStyle = glaze ? polar : "#c4e9ff7f";
      c.fillRect(358, y + 24, 10, 62);
    }
    c.restore();
  }
  if (glaze) {
    for (const y of [658, 2194]) {
      for (const x of [220, 1316]) {
        c.save();
        c.translate(x, y);
        c.scale(0.9, 1.84);
        crystal(c, 0, 0, 75);
        c.restore();
      }
    }
  } else {
    c.fillStyle = narrow ? "#ffc340" : "#c5e8ff8c";
    for (let i = 0; i < 24; i++) c.fillRect(763, i * 128, 10, 70);
  }
}

// Glints in a metal ice tray viewed through berry soda.
export function slushTray(c: Brush) {
  c.fillStyle = "#243969";
  c.fillRect(0, 0, 1024, 2048);
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 16; j++) {
      const x = i * 128,
        y = j * 128;
      c.fillStyle = i === 0 || i === 7 ? (j % 2 ? jam : snow) : (i + j) % 2 ? "#326594" : "#376e9c";
      c.fillRect(x + 3, y + 3, 122, 122);
      facet(c, "#baffff99", x + 6, y + 121, x + 6, y + 6, x + 120, y + 6, x + 22, y + 22);
      if ((i === 1 || i === 6) && j % 3 === 1) crystal(c, x + 64, y + 64, 47);
    }
}
