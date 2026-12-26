import * as T from "three";
import { bakeStatic } from "./alleyBatches";
import { type Frame, at, tau } from "./iceCarvers";
const ink = "#121643",
  white = "#fffbee",
  gold = "#ffba17",
  blue = "#2144d4",
  teal = "#02b4b8",
  orange = "#ff5e11",
  mint = "#43f0bf",
  red = "#ec2748",
  ivory = "#fff2c9";
export const enum Mark {
  Shark,
  Pins,
  Team,
  Spring,
  Tiles,
  People,
}

function enamel(kind: Mark) {
  const el = document.createElement("canvas");
  el.width = 640;
  el.height = 640;
  const c = el.getContext("2d")!;
  function path(fill: string, p: string) {
    const g = new Path2D(p);
    c.fillStyle = fill;
    c.fill(g);
  }
  function rect(x: number, y: number, w: number, h: number, col: string) {
    c.fillStyle = col;
    c.fillRect(x, y, w, h);
  }
  function dot(x: number, y: number, r: number, col: string, ry = r) {
    c.fillStyle = col;
    c.beginPath();
    c.ellipse(x, y, r, ry, 0, 0, tau);
    c.fill();
  }
  function title(txt: string, y: number, size: number, col: string) {
    c.fillStyle = col;
    c.font = "italic 900 " + size + "px Impact, 'Arial Black', sans-serif";
    c.textAlign = "center";
    c.fillText(txt, 320, y, 536);
  }
  if (kind === Mark.Tiles) {
    // The corner has lost several ceramic squares. Exposed cobalt grout,
    // hammer cracks and the waterline remain visible from a distance.
    rect(0, 0, 640, 640, "#2571a5");
    for (let y = 0; y < 8; y++)
      for (let x = 0; x < 8; x++) {
        const base = y > 5 ? blue : y === 3 ? teal : y === 0 ? ivory : "#85e3df";
        const u = x * 80 + 3,
          v = y * 80 + 3;
        rect(u, v, 74, 74, base);
        rect(u, v, 73, 6, "#c7ffeb");
        rect(u, v, 6, 75, "#a4e2fb");
        if (y < 3 && (y * 19 + x * 7) % 5 === 3) rect(u + 7, v + 7, 67, 68, "#ffeca8");
      }
    path(
      ink,
      "M164 84L236 84L231 147L240 145L240 158L304 159L280 206L280 227L235 240L161 231L188 213L179 178L161 158Z",
    );
    path("#2571a5", "M178 91L231 86L229 146L191 118Z M183 198L227 167L231 219L191 221Z");
    path(
      ink,
      "M258 204L315 247L324 276L383 306L321 289L297 255L260 231Z M313 258L264 296L312 269Z M571 396L548 410L518 468L503 470L547 400Z",
    );
    path("#fff8cd", "M501 86L594 86L567 119L479 161Z");
    path(ink, "M459 12L473 61L458 74L471 79L418 142L438 95L422 82L443 66L412 21Z");
    rect(0, 399, 640, 10, white);
    rect(0, 428, 640, 21, orange);
  } else if (kind === Mark.People) {
    rect(0, 0, 640, 640, ink);
    // Team-colour terraces. Each spectator has a head, two feelers and a
    // striped bath towel. The crowd is deliberately a single halftone print.
    for (let j = 0; j < 8; j++)
      for (let i = 0; i < 8; i++) {
        c.save();
        c.translate(i * 80 + 40, j * 80 + 40);
        const dye = [ivory, teal, orange, mint, red, blue, gold, white][(7 * i + j * 13 + i * j) % 8];
        rect(-37, 12, 74, 31, dye);
        rect(-17, 11, 7, 32, white);
        rect(15, 11, 7, 32, white);
        if ((j * 7 + i * 13) % 7 !== 3) {
          dot(0, -4, 28, "#2f286b", 24);
          for (const k of [-1, 1]) {
            dot(k * 10, -6, 7, ivory, 9);
            dot(k * 12, -5, 4, ink, 7);
            dot(k * 17, -31, 5, dye);
            rect(k * 15, -30, 3, 13, dye);
          }
          rect(-24, -23, 48, 8, dye);
        }
        c.restore();
      }
  } else {
    const base = [blue, orange, mint, ink][kind],
      accent = [teal, gold, white, blue][kind];
    rect(0, 0, 640, 640, ink);
    rect(12, 12, 616, 616, ivory);
    rect(25, 25, 590, 590, base);
    for (let j = 0; j < 26; j++) {
      c.save();
      c.translate(320, 284);
      c.rotate((j * tau) / 26);
      path(accent, "M0 0L-11 -255L21 -219Z");
      c.restore();
    }
    dot(320, 258, 212, ink);
    dot(320, 258, 200, gold);
    dot(320, 258, 187, ivory);
    if (kind === Mark.Shark) {
      path(
        ink,
        "M27 317L127 277L80 152L234 219L294 199L227 87L377 154L409 197L571 203L613 258L476 385L356 371L257 418L286 348L172 327L141 392Z",
      );
      path(
        blue,
        "M104 178L221 233L322 206L267 115L366 167L400 207L559 215L596 252L493 282L328 257L224 297L136 278Z",
      );
      path(mint, "M240 261L340 208L271 128L364 194L394 220L530 221L468 242L344 236Z");
      path(
        white,
        "M171 312L302 271L319 315L436 361L371 355L283 395L309 335Z M392 280L434 291L416 325Z M435 288L495 285L463 330Z M501 283L558 262L510 313Z",
      );
      path(ink, "M350 198L385 223L466 218L421 256L379 249Z");
      path(white, "M383 231L430 228L407 247Z");
      dot(403, 236, 6, red);
    } else if (kind === Mark.Pins) {
      for (const [x, y, r] of [
        [217, 314, 105],
        [395, 266, 133],
        [261, 137, 71],
      ]) {
        const m = r / 100;
        c.save();
        c.translate(x, y);
        c.scale(m, m);
        dot(0, 0, 100, ink);
        dot(0, 0, 91, blue);
        dot(0, -5, 84, mint);
        dot(-2, -20, 68, "#b3fbff");
        path(
          ink,
          "M-91 1L-69 4L-56 -13L-37 -2L-13 -21L14 3L32 2L58 -19L73 -1L89 -4L89 21L73 52L-4 78L-79 43Z",
        );
        dot(-35, -44, 28, white, 17);
        dot(-68, -26, 8, white);
        dot(48, 46, 16, orange);
        c.restore();
      }
      path(red, "M84 376L263 282L204 388L398 317L264 443L273 382Z");
    } else if (kind === Mark.Team) {
      path(ink, "M151 173L215 69L282 152L364 159L427 74L497 172L478 269L411 381L322 419L214 362L168 299Z");
      for (const k of [-1, 1]) {
        c.save();
        c.translate(320, 0);
        c.scale(k, 1);
        path(orange, "M-12 191L49 176L108 112L144 187L127 267L24 252Z");
        path(white, "M10 272L117 248L98 312L52 338L18 319Z");
        dot(48, 302, 19, ink, 27);
        dot(39, 291, 8, white);
        path(blue, "M12 212L80 201L118 225L41 234Z");
        c.restore();
      }
      path(gold, "M260 353L321 367L379 349L324 396Z");
    } else {
      path(ink, "M109 366L249 263L301 95L427 53L340 205L532 122L373 295L433 314L194 432L252 340Z");
      path(orange, "M151 347L272 259L313 106L392 77L302 239L472 163L346 299L392 315L223 405L280 314Z");
      path(white, "M254 303L340 202L306 292L382 247L275 365L301 298Z");
    }
    path(ink, "M11 414L629 391L629 574L11 596Z");
    path(orange, "M10 415L621 393L621 406L10 432Z");
    c.save();
    c.translate(322, 480);
    c.rotate(-0.041);
    c.translate(-322, -480);
    const word = ["RIPTIDE", "TRIPLE", "STING", "POWER"][kind];
    title(word, 545, 137, blue);
    title(word, 535, 137, ivory);
    c.restore();
    for (let j = 0; j < 12; j++) rect(35 + j * 48, 599, 37, 12, j % 2 ? orange : ink);
  }
  const map = new T.CanvasTexture(el);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return new T.MeshBasicMaterial({ map, toneMapped: false });
}
export class Signs {
  private designs = Array.from({ length: 6 }, (_, i) => enamel(i));
  private faces: T.Mesh<T.PlaneGeometry, T.MeshBasicMaterial>[] = [];
  panel(m: Frame, id: Mark, x: number, y: number, z: number, w: number, h = w) {
    const q = new T.Mesh(new T.PlaneGeometry(w, h), this.designs[id]);
    q.applyMatrix4(at(m, x, y, z));
    q.updateMatrixWorld(true);
    this.faces.push(q);
  }
  install(scene: T.Scene) {
    bakeStatic(scene, this.faces, "Hand-inked club insignia");
  }
}
