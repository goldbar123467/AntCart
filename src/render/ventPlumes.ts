import * as T from "three";

export function ventPlumes(scene: T.Scene, vents: T.Vector3[]) {
  // Each vent has four billowing lobes and tiny sodium-lit droplets.
  const data: number[] = [],
    phase: number[] = [];
  for (const p of vents) {
    for (let k = 0; k < 16; k++) {
      data.push(p.x, p.y, p.z);
      phase.push(k);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(data, 3));
  geo.setAttribute("phase", new T.Float32BufferAttribute(phase, 1));
  const material = new T.ShaderMaterial({
    uniforms: { clock: { value: 0 } },
    vertexShader: `
    attribute float phase;
    uniform float clock;
    varying float alpha;
    varying float vapor;
    void main(){
      vapor=1.-step(3.5,phase);
      float t=fract(.25*phase + .043*position.z + clock*(.23 + .011*phase));
      vec3 p=position;
      p.y+=.16+6.*t;
      p.x+=t*(1.9*sin(clock*.92+phase*5.)+.93);
      p.z+=1.72*t*sin(4.*phase+clock);
      vec4 view=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*view;
      gl_PointSize=clamp((1.+2.8*t)*mix(33.,1250.,vapor)/max(1.,-view.z),1.,230.);
      alpha=(1.-t)*(1.-smoothstep(32.,92.,-view.z))*mix(.85,.31,vapor)*smoothstep(0.,.08,t);
    }`,
    fragmentShader: `
    varying float alpha;
    varying float vapor;
    void main(){
     float r=length(gl_PointCoord-.5);
     gl_FragColor=vec4(mix(vec3(1.,.45,.16),vec3(.54,.64,.79),vapor),alpha*(1.-smoothstep(.07,.5,r)));
    }`,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  scene.add(new T.Points(geo, material));
  return (time: number) => {
    material.uniforms.clock.value = time;
  };
}
