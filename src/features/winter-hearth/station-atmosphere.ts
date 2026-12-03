import * as T from "three";

const uvVertex = `varying vec2 p; void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;

export function stationAtmosphere(
  scene: T.Scene,
  fire: T.Vector3,
  cup: T.Object3D,
) {
  const hearth = new T.PointLight(0xff8b39, 4, 4, 2);
  hearth.position.copy(fire).add(new T.Vector3(0, 0.04, 0.28));
  scene.add(hearth);
  const flames = new T.Group();
  flames.position.copy(fire).add(new T.Vector3(0, -0.17, -0.23));
  scene.add(flames);
  const burning = new T.ShaderMaterial({
    uniforms: { time: { value: 0 }, heat: { value: 0.5 } },
    vertexShader: uvVertex,
    fragmentShader: `varying vec2 p; uniform float time,heat;
      float hash(vec2 i){return fract(sin(dot(i,vec2(127.1,311.7)))*43758.545);}
      float noise(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
      void main(){float y=p.y;float x=p.x+.08*y*sin(11.*y-time*3.);float n=.62*noise(vec2(x*8.,y*3.-time*2.7))+.25*noise(vec2(x*17.,y*8.-time*4.))+.13*noise(vec2(x*34.,y*13.-time*6.));
      float edge=sin(3.14159*p.x);float fuel=(.25+.82*heat)*edge*(.22+n);float d=fuel-y;
      float a=smoothstep(-.02,.07,d)*smoothstep(0.,.06,y);vec3 c=mix(vec3(1.,.20,.023),vec3(1.,.91,.50),smoothstep(.03,.35,d));gl_FragColor=vec4(c,a*.92);}`,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
  });
  for (const [z, angle] of [
    [0, 0],
    [-0.08, 0.37],
    [0.07, -0.37],
  ]) {
    const sheet = new T.Mesh(new T.PlaneGeometry(0.74, 0.52), burning);
    sheet.position.set(0, 0.24, z);
    sheet.rotation.y = angle;
    flames.add(sheet);
  }
  const glow = new T.Mesh(
    new T.SphereGeometry(1, 18, 10),
    new T.MeshBasicMaterial({ color: 0xc34c1c }),
  );
  glow.scale.set(0.33, 0.025, 0.18);
  glow.position.set(0, 0.022, 0);
  flames.add(glow);
  const snowGeometry = new T.BufferGeometry();
  const flakes = new Float32Array(110 * 3);
  for (let i = 0; i < 110; i++) {
    flakes[3 * i] = -4 + ((i * 1.743) % 6);
    flakes[3 * i + 1] = (i * 0.357) % 4;
    flakes[3 * i + 2] = -2.9 - ((i * 0.317) % 4);
  }
  snowGeometry.setAttribute("position", new T.BufferAttribute(flakes, 3));
  const snow = new T.Points(
    snowGeometry,
    new T.PointsMaterial({
      color: 0xddefff,
      size: 0.018,
      transparent: true,
      opacity: 0.62,
    }),
  );
  scene.add(snow);
  const liquid = new T.Mesh(
    new T.CircleGeometry(1, 48),
    new T.MeshPhysicalMaterial({
      color: 0x9c511a,
      roughness: 0.12,
      clearcoat: 1,
      metalness: 0.12,
    }),
  );
  liquid.rotation.x = -Math.PI / 2;
  cup.add(liquid);
  const stream = new T.Mesh(
    new T.CylinderGeometry(0.007, 0.009, 1, 9),
    new T.MeshPhysicalMaterial({
      color: 0xe8a85c,
      roughness: 0.16,
      transparent: true,
      opacity: 0.88,
    }),
  );
  scene.add(stream);
  const steam = new T.Mesh(
    new T.PlaneGeometry(0.14, 0.27),
    new T.ShaderMaterial({
      uniforms: { time: { value: 0 } },
      vertexShader: uvVertex,
      fragmentShader: `varying vec2 p;uniform float time;void main(){float x=(p.x-.5-.14*p.y*sin(p.y*9.-time*2.)) / (.07+.14*p.y);gl_FragColor=vec4(.95,.92,.85,exp(-x*x)*sin(p.y*3.14159)*.30);}`,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  );
  scene.add(steam);
  const up = new T.Vector3(0, 1, 0),
    end = new T.Vector3(),
    direction = new T.Vector3();
  let clock = 0;
  return (
    dt: number,
    fireLevel: number,
    fill: number,
    tip: T.Vector3 | null,
    camera: T.Camera,
    reduced: boolean,
  ) => {
    if (!reduced) clock += dt;
    burning.uniforms.time.value = clock;
    burning.uniforms.heat.value = fireLevel;
    hearth.intensity =
      (2.7 + 5 * fireLevel) *
      (1 + 0.045 * Math.sin(clock * 9) + 0.025 * Math.sin(clock * 17));
    for (let i = 0; !reduced && i < 110; i++) {
      flakes[3 * i + 1] -= dt * (0.16 + (i % 4) * 0.035);
      if (flakes[3 * i + 1] < 0) flakes[3 * i + 1] = 4;
    }
    if (!reduced) snowGeometry.attributes.position.needsUpdate = true;
    liquid.visible = fill > 0.005;
    liquid.position.y = 0.048 + 0.134 * Math.min(1, fill);
    liquid.scale.setScalar(0.077 + 0.044 * Math.sqrt(Math.min(1, fill)));
    end.set(0, liquid.position.y + 0.001, 0);
    cup.localToWorld(end);
    steam.visible = fill > 0.015;
    steam.position.copy(end);
    steam.position.y += 0.14;
    steam.quaternion.copy(camera.quaternion);
    steam.material.uniforms.time.value = clock;
    stream.visible = !!tip;
    if (tip) {
      direction.subVectors(tip, end);
      stream.position.copy(end).lerp(tip, 0.5);
      stream.scale.y = direction.length();
      stream.quaternion.setFromUnitVectors(up, direction.normalize());
    }
  };
}
