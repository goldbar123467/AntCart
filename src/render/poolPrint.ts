type Pen = CanvasRenderingContext2D;
const ink = "#100d35",
  navy = "#173cad",
  orange = "#ff5720",
  foam = "#fff9dc",
  mint = "#47ffe1";

function polygon(c: Pen, color: string, path: string) {
  c.fillStyle = color;
  c.fill(new Path2D(path));
}

// Racing pennant cut in the shape of a shark fin and a bent plunger.
export function sharkClub(c: Pen, x: number, y: number, scale: number) {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  polygon(c, ink, "M-114 67L-66 17L-89 -9L-23 2L3 -89Q48 -69 67 2L108 -32L91 28L123 64Z");
  polygon(c, mint, "M-90 57L-40 15L-64 0L-11 18L9 -73Q46 -45 56 24L96 -14L77 30L101 55Z");
  polygon(c, navy, "M-56 48L-1 23L10 -54L28 34L91 54Z");
  polygon(c, ink, "M-38 41L-21 12L5 31L31 11L49 41L0 80Z");
  polygon(c, foam, "M-31 37L-15 37L-24 51ZM-12 38L9 37L-2 64ZM13 36L34 34L25 49Z");
  polygon(c, orange, "M-38 -9L-9 16L-34 10ZM17 15L50 -11L34 11Z");
  c.restore();
}
export function poolBanner(c: Pen, fork = false) {
  c.fillStyle = ink;
  c.fillRect(0, 0, 1536, 256);
  for (let i = 0; i < 36; i++) {
    const x = i * 48;
    c.fillStyle = i % 2 ? mint : navy;
    c.fillRect(x, 0, 48, 15);
    c.fillRect(x, 241, 48, 15);
  }
  for (const side of [-1, 1]) {
    c.save();
    c.translate(side < 0 ? 0 : 1536, 0);
    c.scale(-side, 1);
    polygon(c, orange, "M0 18L290 18L242 238H0Z");
    polygon(c, foam, "M236 238L285 18H309L267 238Z");
    if (!fork) sharkClub(c, 139, 137, 1.08);
    else polygon(c, ink, "M180 206L87 109V183H41V44H194V89H122L215 172Z");
    c.restore();
  }
  c.font = 'italic 900 189px "Barlow Condensed",sans-serif';
  c.textAlign = "center";
  c.fillStyle = navy;
  c.fillText(fork ? "DRAIN    /    MAIN" : "RIPTIDE TILT", 773, 204, 950);
  c.fillStyle = foam;
  c.fillText(fork ? "DRAIN    /    MAIN" : "RIPTIDE TILT", 765, 190, 950);
}

export function enamel(c: Pen, cut: boolean, rand: () => number) {
  c.fillStyle = cut ? "#652f55" : "#394486";
  c.fillRect(0, 0, 1536, 3072);
  for (let y = 0; y < 3072; y += 384) {
    c.fillStyle = "#111436";
    c.fillRect(0, y, 1536, 7);
    c.fillStyle = "#ffffff36";
    c.fillRect(0, y + 7, 1536, 4);
    for (const x of [177, 210, 1320, 1352]) {
      c.fillStyle = ink;
      c.fillRect(x, y + 12, 12, 12);
      c.fillStyle = "#b2cbed";
      c.fillRect(x, y + 12, 9, 5);
    }
  }
  for (let i = 0; i < 4300; i++) {
    c.fillStyle = i % 4 ? "#2220494e" : "#a0ffee20";
    c.fillRect(rand() * 1536, rand() * 3072, 1 + rand() * 6, rand() * 36);
  }
  for (const side of [-1, 1]) {
    c.save();
    if (side > 0) {
      c.translate(1536, 0);
      c.scale(-1, 1);
    }
    c.fillStyle = ink;
    c.fillRect(0, 0, 143, 3072);
    for (let i = 0; i < 32; i++) {
      const y = i * 96;
      c.fillStyle = i % 4 === 1 ? foam : i % 4 === 0 ? orange : navy;
      c.fillRect(0, y + 3, 115, 90);
      c.fillStyle = i % 4 === 0 ? foam : mint;
      c.fillRect(118, y, 10, 96);
      if (i % 4 === 2) {
        c.fillStyle = cut ? "#ff922b" : "#abbde7";
        c.fillRect(cut ? 184 : 525, y, 11, 153);
      }
    }
    if (!cut)
      for (let i = 0; i < 3; i++) {
        c.save();
        c.translate(195, 302 + i * 1024);
        polygon(c, "#b2fcf269", "M0 0H82V318H38V68H0Z");
        c.restore();
      }
    c.restore();
  }
  if (cut)
    for (let y = 0; y < 3072; y += 128)
      for (let i = 0; i < 6; i++) {
        const x = 350 + i * 143;
        c.fillStyle = ink;
        c.fillRect(x, y, 100, 58);
        c.fillStyle = "#ff8c47";
        c.fillRect(x, y + 58, 100, 9);
      }
}

export function coinPool(c: Pen) {
  for (let y = 0; y < 32; y++)
    for (let x = 0; x < 16; x++) {
      c.fillStyle =
        x === 1 || x === 14
          ? y % 2
            ? orange
            : foam
          : ["#1742a2", "#1751a9", "#1956b4"][(x * 7 + y * 11) % 3];
      c.fillRect(x * 64 + 1, y * 64 + 1, 61, 61);
    }
  for (const x of [256, 512, 768]) {
    c.fillStyle = ink;
    c.fillRect(x - 17, 0, 34, 2048);
    for (const y of [230, 1254]) {
      c.fillRect(x - 69, y, 138, 29);
      c.strokeStyle = mint;
      c.lineWidth = 10;
      c.beginPath();
      c.arc(x, y + 426, 62, 0, Math.PI * 2);
      c.stroke();
      c.fillStyle = foam;
      c.fillRect(x - 9, y + 388, 18, 71);
    }
  }
}
