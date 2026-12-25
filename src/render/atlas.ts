import { SRGBColorSpace, type WebGLRenderer } from "three";
import { KTX2Loader } from "three/examples/jsm/loaders/KTX2Loader.js";

// One shared compressed atlas per context. The worker can be released as soon as
// its single Basis decode is complete. Upload occurs lazily on the first draw.
export async function loadAtlas(renderer: WebGLRenderer, mobile: boolean) {
  const loader = new KTX2Loader().setTranscoderPath("/assets/basis/").setWorkerLimit(1);
  loader.detectSupport(renderer);
  try {
    const atlas = await loader.loadAsync("/assets/karts/livery-" + (mobile ? "mobile" : "desktop") + ".ktx2");
    atlas.colorSpace = SRGBColorSpace;
    atlas.flipY = false;
    return atlas;
  } finally {
    loader.dispose();
  }
}
