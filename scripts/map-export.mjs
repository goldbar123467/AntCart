/**
 * Bake the racing ribbon and the same collision primitives used by Cannon.
 * Run from the repo root with node scripts/map-export.mjs.
 */
import { mkdir, writeFile } from "node:fs/promises";
import { createServer } from "vite";
import { Document, NodeIO } from "@gltf-transform/core";
import * as T from "three";

const out = "public/assets/maps";

function mesh(doc, name, verts, indices, normals) {
  const buffer = doc.getRoot().listBuffers()[0];
  const accessor = (array, type) => doc.createAccessor().setBuffer(buffer).setType(type).setArray(array);
  const prim = doc
    .createPrimitive()
    .setIndices(accessor(new Uint16Array(indices), "SCALAR"))
    .setAttribute("POSITION", accessor(new Float32Array(verts), "VEC3"))
    .setAttribute("NORMAL", accessor(new Float32Array(normals), "VEC3"));
  return doc.createMesh(name).addPrimitive(prim);
}

function buildGeometry(points, layout, boxes, transform) {
  const doc = new Document();
  doc.createBuffer();
  const scene = doc.createScene("Race surface");
  doc.getRoot().setDefaultScene(scene);
  const physics = doc.createScene("Planar physics");
  const verts = [],
    indices = [];
  for (let i = 0; i < points.length; i++) {
    const at = transform(i / points.length);
    for (const lane of [-layout.roadWidth / 2, layout.roadWidth / 2]) {
      const [x, y, z] = at.position;
      verts.push(
        x + lane * Math.cos(at.heading),
        y + lane * Math.tan(at.bank),
        z - lane * Math.sin(at.heading),
      );
    }
    const a = 2 * i,
      b = (a + 2) % (points.length * 2);
    indices.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const surface = new T.BufferGeometry();
  surface.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
  surface.setIndex(indices);
  surface.computeVertexNormals();
  const ribbon = mesh(doc, "Banked ribbon", verts, indices, surface.attributes.normal.array);
  ribbon
    .listPrimitives()[0]
    .setMaterial(
      doc
        .createMaterial("Asphalt")
        .setBaseColorFactor([0.12, 0.11, 0.19, 1])
        .setMetallicFactor(0)
        .setRoughnessFactor(1),
    );
  scene.addChild(doc.createNode("Track").setMesh(ribbon));
  // Unit hulls are collision proxies only, in a separate glTF scene.
  const geo = new T.BoxGeometry(1, 1, 1);
  const hull = mesh(doc, "Hull", geo.attributes.position.array, geo.index.array, geo.attributes.normal.array);
  for (const [i, b] of boxes.entries()) {
    physics.addChild(
      doc
        .createNode("Rail" + i)
        .setMesh(hull)
        .setScale(b.size.toArray())
        .setTranslation(b.position.toArray())
        .setRotation([0, Math.sin(b.rotationY / 2), 0, Math.cos(b.rotationY / 2)]),
    );
  }
  return doc;
}

await mkdir(out, { recursive: true });
const vite = await createServer({
  server: { middlewareMode: true, hmr: false, watch: null },
  appType: "custom",
});
try {
  const { buildTrackLayout, validateTrackLayout } = await vite.ssrLoadModule("/src/game/trackTemplates.ts");
  const { buildRailColliderSpecs } = await vite.ssrLoadModule("/src/game/kartPhysics.ts");
  const { padDistances, hazards, bank, elevation } = await vite.ssrLoadModule("/src/render/course.ts");
  const { courses } = await vite.ssrLoadModule("/src/game/simulation/grandPrix.ts");
  for (const { id: key, track: template, seed } of courses) {
    const layout = buildTrackLayout(template, seed);
    const verdict = validateTrackLayout(layout);
    if (!verdict.valid) throw new Error(key + " " + verdict.reasons.join(", "));
    const path = new T.CatmullRomCurve3(layout.points, true, "catmullrom", layout.tension);
    const points = path.getSpacedPoints(360).slice(0, -1);
    const boxes = buildRailColliderSpecs(points, layout.roadWidth);
    const length = layout.lapLengthMeters;
    const transform = (t, lane = 0) => {
      const p = path.getPointAt(t),
        d = path.getTangentAt(t);
      const roll = bank(t);
      const position = [p.x - lane * d.z, 0.055 + elevation(t) + lane * Math.tan(roll), p.z + lane * d.x];
      const pitch = Math.atan2(elevation(t + 0.003) - elevation(t - 0.003), length * 0.006);
      return { t, position, heading: Math.atan2(-d.x, -d.z), pitch, bank: roll };
    };
    const data = {
      key,
      template,
      seed,
      length,
      width: layout.roadWidth,
      units: "metres",
      rotation: "YXZ radians, -Z forward",
      waypoints: points.map((_, i) => transform(i / points.length)),
      checkpoints: Array.from({ length: layout.checkpointCount }, (_, i) =>
        transform(i / layout.checkpointCount),
      ),
      pads: padDistances(length).map((d) => ({ ...transform(d / length), size: [5.8, 4.6] })),
      hazards: hazards(length).map((h) => ({ ...transform(h.distance / length, h.lane), radius: 0.66 })),
      colliders: boxes.map((b) => [...b.position.toArray(), ...b.size.toArray(), b.rotationY]),
    };
    const serialized = JSON.stringify(data, (_, v) => (typeof v === "number" ? Number(v.toFixed(6)) : v));
    await writeFile(out + "/" + key + ".json", serialized + "\n");
    const file = out + "/" + key + ".glb";
    const io = new NodeIO();
    await io.write(file, buildGeometry(points, layout, boxes, transform));
    const restored = await io.read(file);
    if (restored.getRoot().listScenes()[1].listChildren().length !== boxes.length)
      throw Error("Collision export mismatch");
    console.log(key, layout.variantId, data.waypoints.length, "waypoints,", boxes.length, "rail hulls");
  }
} finally {
  await vite.close();
}
