import type { RoadArt } from "../roadArt";

type Pen = CanvasRenderingContext2D;
const navy = "#121337",
  red = "#ff422f",
  cream = "#fff9d9",
  blue = "#1a48b9",
  lime = "#c6f643";

function fan(c: Pen, x: number, y: number, r: number) {
  for (let i = 4; i >= 0; i--) {
    c.fillStyle = i % 2 ? cream : blue;
    c.beginPath();
    c.arc(x, y, (r * (i + 1)) / 5, Math.PI, 2 * Math.PI);
    c.fill();
  }
}

function banner(c: Pen, split = false) {
  c.fillStyle = navy;
  c.fillRect(0, 0, 1536, 256);
  for (let i = 0; i < 24; i++) {
    c.fillStyle = i % 2 ? lime : red;
    c.fillRect(i * 64, 0, 64, 11);
    c.fillRect(i * 64, 245, 64, 11);
  }
  for (const side of [-1, 1]) {
    c.save();
    c.translate(side < 0 ? 0 : 1536, 0);
    c.scale(-side, 1);
    c.fillStyle = red;
    c.fill(new Path2D("M0 11H307L258 245H0Z"));
    c.fillStyle = cream;
    c.fill(
      new Path2D("M0 125L84 106L62 41L115 85L181 65L243 92L262 130L229 167L149 183L85 151L39 197L67 137Z"),
    );
    for (let i = 0; i < 3; i++) fan(c, 136 + 29 * i, 146, 14);
    c.fillStyle = navy;
    c.fill(new Path2D("M204 94L233 110L213 123Z M198 165L185 117L178 170Z"));
    c.restore();
  }
  c.font = 'italic 900 188px "Barlow Condensed", sans-serif';
  c.textAlign = "center";
  for (let i = 1; i >= 0; i--) {
    c.fillStyle = i ? red : cream;
    c.fillText(split ? "WASABI    /    MAIN" : "MAKI SWITCH", 768 + i * 6, 192 + i * 9, 911);
  }
}

function belt(c: Pen, narrow: boolean, rng: () => number) {
  c.fillStyle = narrow ? "#823048" : "#34456d";
  c.fillRect(0, 0, 1536, 3072);
  for (let y = 0; y < 3072; y += 192) {
    c.fillStyle = "#232343";
    c.fillRect(0, y, 1536, 6);
    c.fillStyle = "#ffffff30";
    c.fillRect(0, y + 6, 1536, 4);
    for (const x of [162, 1370]) {
      c.fillStyle = navy;
      c.fillRect(x, y + 81, 19, 31);
      c.fillStyle = "#ffe8cc";
      c.fillRect(x + 2, y + 83, 12, 14);
    }
  }
  for (let i = 0; i < 5600; i++) {
    c.fillStyle = i % 3 ? "#11073430" : "#ffecd71a";
    c.fillRect(rng() * 1536, rng() * 3072, rng() * 5, rng() * 38);
  }
  for (const side of [-1, 1]) {
    c.save();
    c.translate(side < 0 ? 0 : 1536, 0);
    c.scale(-side, 1);
    c.fillStyle = navy;
    c.fillRect(0, 0, 144, 3072);
    for (let j = 0; j < 32; j++) {
      const y = j * 96;
      c.fillStyle = [red, cream, blue, blue][j % 4];
      c.fillRect(0, y + 2, 122, 92);
      if (j % 4 >= 2) fan(c, 55, y + 71, 49);
      c.fillStyle = narrow ? lime : cream;
      c.fillRect(130, y, 9, 96);
      if (j % 4 === 0) {
        c.fillStyle = "#fff6d586";
        c.fillRect(narrow ? 240 : 514, y, 10, 180);
      }
    }
    if (!narrow) {
      c.fillStyle = "#ffcc923d";
      for (let i = 0; i < 6; i++) c.fillRect(222, i * 512, 49, 348);
    }
    c.restore();
  }
}

function rinse(c: Pen) {
  c.fillStyle = blue;
  c.fillRect(0, 0, 1024, 2048);
  for (let j = 0; j < 32; j++)
    for (let i = 0; i < 16; i++) {
      c.fillStyle = (j + 3 * i) % 4 ? "#0875b9" : "#1463be";
      c.fillRect(64 * i + 1, 64 * j + 1, 61, 61);
      if (i < 2 || i > 13) fan(c, 64 * i + 32, 64 * j + 51, 31);
    }
  for (const x of [184, 832]) {
    c.fillStyle = cream;
    c.fillRect(x, 0, 17, 2048);
  }
}
export const art: RoadArt = {
  launch: "SALMON TAIL",
  pave: belt,
  tiles: rinse,
  banner,
  palette: {
    MakiLime: 0xc2f439,
    MakiRed: 0xff5035,
    MakiRice: 0xfff5cd,
    MakiBlue: 0x1742ad,
    Gold: 0xffc738,
    Cyan: 0x45ffe0,
    Rose: 0xfb352f,
    Concrete: 0x4364bc,
    Edge: 0xfff6da,
    Apron: 0x142d73,
    Girders: 0x11132e,
  },
  bends: [0.191, 0.248, 0.5, 0.558, 0.676, 0.787, 0.922],
  turns: [
    [0.171, -1, 13],
    [0.478, -1, 11],
    [0.646, -1, 10],
    [0.773, -1, 13],
    [0.894, 1, 12],
  ],
};
