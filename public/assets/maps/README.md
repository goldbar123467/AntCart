# Night Run course kit

One metre per unit. The race kit uses Y up and local forward along negative Z. Moving vehicles use a horizontal Cannon simulation with a banked visual pose. Elevation is a rendering offset, so gravity and driving speeds remain independent of grade.

| Key | Venue | Route | Seed | Landmark |
| --- | --- | --- | ---: | --- |
| meadow | Night Market | toy-pretzel | 1 | Lantern chains |
| sunset | Neon Docks | toy-kidney | 32 | Harbor cranes and rippled water |
| classic | Static Works | toy-pretzel | 4 | Smokestacks and illuminated overhead gantries |

Each GLB has two scenes. The first is a banked track ribbon. The second contains 180 rail collision hulls in horizontal physics space. Each JSON file uses matching track samples, checkpoint gates, pad dimensions and hazards. Collider rows give center XYZ, full dimensions XYZ and yaw in radians. Waypoints use normalized horizontal progress, metric position and heading, pitch and bank in radians. The runtime rebuilds this geometry from the same seeded definitions for URL overrides.

Run `node scripts/map-export.mjs` from the game root to rebuild all course files and check each collision export.

## Blender kit

The models in `../props/grove.glb` were generated for AntCarts with `scripts/map-kit.py`. The first command below previews the structures. Inspect the preview before running the export.

```sh
blender --factory-startup -b -P scripts/map-kit.py -- ./build
blender --factory-startup -b -P scripts/map-kit.py -- ./build --export
npx gltf-transform meshopt build/grove.glb public/assets/props/grove.glb --level high
```

Use a writable output directory. No external textures are required for the map. Blender bakes the inverted shells into separate backface-culled primitives. At runtime, [Three.js GLTFLoader](https://threejs.org/docs/pages/GLTFLoader.html) decodes the Meshopt asset. [InstancedMesh](https://threejs.org/docs/pages/InstancedMesh.html) batches repeated materials. The outline pass uses a shorter range than the color pass. Skyline prints, signage and water shading are procedural.
