import * as T from "three";

/** Shows a small scene with four samples a pixel.
 *
 * The canvas itself has none, because a race smooths its own picture on the way
 * to the screen. A kart on a turntable has no such pass, and slow, flat paint
 * against ink shows every stair. Drawing offscreen also means the garage uses
 * the same shader variants as a race. */
export function smoothStage() {
  const target = new T.WebGLRenderTarget(1, 1, {
    colorSpace: T.SRGBColorSpace,
    samples: 4,
    resolveDepthBuffer: false,
  });
  const copy = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    uniforms: { picture: { value: target.texture } },
    vertexShader: "varying vec2 at;void main(){at=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader:
      "uniform sampler2D picture;varying vec2 at;void main(){gl_FragColor=vec4(texture2D(picture,at).rgb,1.);\n#include <colorspace_fragment>\n}",
  });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), copy);
  quad.frustumCulled = false;
  const flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const size = new T.Vector2();
  return {
    render(renderer: T.WebGLRenderer, scene: T.Scene, lens: T.Camera) {
      renderer.getDrawingBufferSize(size);
      target.setSize(size.x, size.y);
      renderer.setRenderTarget(target);
      renderer.render(scene, lens);
      renderer.setRenderTarget(null);
      renderer.render(quad, flat);
    },
    /** Hand back the memory. The next render allocates it again. */
    dispose() {
      target.dispose();
      copy.dispose();
      quad.geometry.dispose();
    },
  };
}
