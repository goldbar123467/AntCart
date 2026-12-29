// The sign of the night freight, printed on every item box: an ant's face with
// elbowed feelers. She keeps both eyes on you and winks when you come close.
// Drawn from paths in a 256 square, so that it never waits for a font.
//
// A white face with dark eyes was tried first. From ten metres it was a skull.
// White eyes in a dark face stay friendly down to the size of a thumbnail.
const feelers = "M104 106L84 62L46 46M152 106L172 62L210 46";
const tips = "M46 46m-17 0a17 17 0 1 0 34 0a17 17 0 1 0-34 0M210 46m-17 0a17 17 0 1 0 34 0a17 17 0 1 0-34 0";
const head = "M128 82C186 82 218 114 218 154C218 200 178 228 128 228C78 228 38 200 38 154C38 114 70 82 128 82Z";
const ink = "#120a26",
  skin = "#3a2170",
  white = "#ffffff";

export function antMark(c: CanvasRenderingContext2D, winking: boolean) {
  const lines = new Path2D(feelers),
    solids = [new Path2D(tips), new Path2D(head)];
  /** The whole outline, `grow` wider than the face on every side. */
  const shape = (color: string, grow: number) => {
    c.strokeStyle = c.fillStyle = color;
    c.lineWidth = 13 + grow * 2;
    c.stroke(lines);
    c.lineWidth = grow * 2;
    for (const s of solids) {
      if (grow) c.stroke(s);
      c.fill(s);
    }
  };
  const eye = (x: number) => {
    for (const [dx, dy, rx, ry, color] of [
      [0, 0, 29, 33, white],
      [6, 4, 14, 18, ink],
      [11, -4, 6, 6, white],
    ] as const) {
      c.fillStyle = color;
      c.beginPath();
      c.ellipse(x + dx, 144 + dy, rx, ry, 0, 0, 2 * Math.PI);
      c.fill();
    }
  };
  const stroke = (d: string, width: number) => {
    c.strokeStyle = white;
    c.lineWidth = width;
    c.stroke(new Path2D(d));
  };
  c.save();
  c.lineJoin = c.lineCap = "round";
  // Ink that leans to the lower right, a white lip, then the face: a sticker.
  for (let i = 10; i >= 0; i -= 2) {
    c.save();
    c.translate(i, i);
    shape(ink, 15);
    c.restore();
  }
  shape(white, 6);
  shape(skin, 0);
  eye(91);
  if (winking) {
    stroke("M140 152C148 128 182 128 190 152", 14);
    stroke("M100 194C114 212 146 210 158 190", 11);
  } else {
    eye(165);
    stroke("M104 196C116 208 140 208 152 196", 11);
  }
  c.restore();
}
