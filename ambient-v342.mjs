import * as T from 'three';

export function addAmbientLife342(parent, Z = 2.25) {
  const group = new T.Group();
  group.name = 'Ambient Fireflies + Snow V3.4.2';
  parent.add(group);

  let seed = 342;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;

  const clamp = T.MathUtils.clamp;
  const TAU = Math.PI * 2;

  // ---------- shared particle texture ----------
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');

  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.16, 'rgba(255,255,255,.98)');
  g.addColorStop(0.38, 'rgba(255,255,255,.52)');
  g.addColorStop(0.72, 'rgba(255,255,255,.10)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);

  const particleTexture = new T.CanvasTexture(canvas);

  // ---------- fireflies ----------
  const fireflyCount = 140;
  const fireflyBase = new Array(fireflyCount).fill(0).map(() => ({
    angle: rand() * TAU,
    radius: 1.4 + rand() * 10.8,
    height: 0.35 + rand() * 1.85,
    phase: rand() * TAU,
    speed: 0.18 + rand() * 0.55,
    drift: 0.08 + rand() * 0.22
  }));

  const fireflyPos = new Float32Array(fireflyCount * 3);
  const fireflyGlowPos = new Float32Array(fireflyCount * 3);
  const fireflyCol = new Float32Array(fireflyCount * 3);
  const fireflyBaseCol = new Float32Array(fireflyCount * 3);

  for (let i = 0; i < fireflyCount; i++) {
    const c = new T.Color(rand() > 0.5 ? 0xffe97a : 0xbfff88);
    fireflyCol[i * 3 + 0] = fireflyBaseCol[i * 3 + 0] = c.r;
    fireflyCol[i * 3 + 1] = fireflyBaseCol[i * 3 + 1] = c.g;
    fireflyCol[i * 3 + 2] = fireflyBaseCol[i * 3 + 2] = c.b;
  }

  const fireflyGeo = new T.BufferGeometry();
  fireflyGeo.setAttribute('position', new T.BufferAttribute(fireflyPos, 3));
  fireflyGeo.setAttribute('color', new T.BufferAttribute(fireflyCol, 3));

  const fireflyGlowGeo = new T.BufferGeometry();
  fireflyGlowGeo.setAttribute('position', new T.BufferAttribute(fireflyGlowPos, 3));
  fireflyGlowGeo.setAttribute('color', new T.BufferAttribute(fireflyCol, 3));

  const fireflyCoreMat = new T.PointsMaterial({
    size: 0.075,
    map: particleTexture,
    alphaTest: 0.005,
    toneMapped: false,
    transparent: true,
    opacity: 0,
    vertexColors: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    sizeAttenuation: true
  });

  const fireflyGlowMat = new T.PointsMaterial({
    size: 0.24,
    map: particleTexture,
    alphaTest: 0.005,
    toneMapped: false,
    transparent: true,
    opacity: 0,
    vertexColors: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    sizeAttenuation: true
  });

  const fireflyCore = new T.Points(fireflyGeo, fireflyCoreMat);
  const fireflyGlow = new T.Points(fireflyGlowGeo, fireflyGlowMat);
  fireflyCore.frustumCulled = false;
  fireflyGlow.frustumCulled = false;
  fireflyCore.name = 'Firefly Core';
  fireflyGlow.name = 'Firefly Glow';

  group.add(fireflyGlow);
  group.add(fireflyCore);

  // ---------- snowflakes ----------
  const snowCount = 260;
  const snowBase = new Array(snowCount).fill(0).map(() => ({
    angle: rand() * TAU,
    ring: 1.8 + rand() * 16.5,
    y: 0.4 + rand() * 5.8,
    fall: 0.16 + rand() * 0.42,
    swirl: 0.12 + rand() * 0.45,
    drift: 0.04 + rand() * 0.20,
    phase: rand() * TAU,
    size: 0.55 + rand() * 1.25
  }));

  const snowPos = new Float32Array(snowCount * 3);
  const snowCol = new Float32Array(snowCount * 3);
  const snowSize = new Float32Array(snowCount);

  for (let i = 0; i < snowCount; i++) {
    const bright = 0.82 + rand() * 0.18;
    const c = new T.Color(
      0.86 + rand() * 0.14,
      0.90 + rand() * 0.10,
      1.00
    );
    snowCol[i * 3 + 0] = c.r * bright;
    snowCol[i * 3 + 1] = c.g * bright;
    snowCol[i * 3 + 2] = c.b * bright;
    snowSize[i] = snowBase[i].size;
  }

  const snowGeo = new T.BufferGeometry();
  snowGeo.setAttribute('position', new T.BufferAttribute(snowPos, 3));
  snowGeo.setAttribute('color', new T.BufferAttribute(snowCol, 3));
  snowGeo.setAttribute('aSize', new T.BufferAttribute(snowSize, 1));

  const snowMat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: {
      uMap: { value: particleTexture },
      uOpacity: { value: 0.72 }
    },
    vertexShader: `
      attribute float aSize;
      varying vec3 vColor;
      void main() {
        vColor = color;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = clamp(aSize * (120.0 / max(.5,-mvPosition.z)),1.0,28.0);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      uniform float uOpacity;
      varying vec3 vColor;
      void main() {
        vec4 tex = texture2D(uMap, gl_PointCoord);
        gl_FragColor = vec4(vColor, tex.a * uOpacity);
      }
    `,
    vertexColors: true
  });

  const snow = new T.Points(snowGeo, snowMat);
  snow.frustumCulled = false;
  snow.name = 'Snowfall Particles';
  group.add(snow);

  function update(time, nightFactor, snowFactor=1, tier=0) {
    const t = time;
    const night = clamp(nightFactor, 0, 1);

    // fireflies mostly night
    const fireflyVisible = night;
    fireflyCore.visible = fireflyGlow.visible = fireflyVisible > 0.02;
    fireflyCoreMat.opacity = 0.03 + fireflyVisible * 0.92;
    fireflyGlowMat.opacity = fireflyVisible * 0.34;

    for (let i = 0; i < fireflyCount; i++) {
      const b = fireflyBase[i];

      const a = b.angle
        + Math.sin(t * b.speed + b.phase) * 0.55
        + t * b.speed * 0.17;

      const r = b.radius + Math.sin(t * 0.75 + b.phase) * 0.65;
      const x = Math.cos(a) * r + Math.sin(t * 0.9 + i) * b.drift;
      const z = Z + Math.sin(a) * r + Math.cos(t * 1.1 + i * 0.37) * b.drift;
      const y = b.height
        + Math.sin(t * (1.2 + b.speed) + b.phase) * 0.16
        + Math.cos(t * 0.7 + b.phase) * 0.08;

      const pulse = 0.14 + 0.86 * Math.pow(
        0.5 + 0.5 * Math.sin(t * (1.2 + b.speed) + b.phase),
        2.5
      );

      fireflyCol[i * 3 + 0] = fireflyBaseCol[i * 3 + 0] * pulse;
      fireflyCol[i * 3 + 1] = fireflyBaseCol[i * 3 + 1] * pulse;
      fireflyCol[i * 3 + 2] = fireflyBaseCol[i * 3 + 2] * pulse;

      fireflyPos[i * 3 + 0] = x;
      fireflyPos[i * 3 + 1] = y;
      fireflyPos[i * 3 + 2] = z;

      fireflyGlowPos[i * 3 + 0] = x;
      fireflyGlowPos[i * 3 + 1] = y;
      fireflyGlowPos[i * 3 + 2] = z;
    }

    fireflyGeo.attributes.position.needsUpdate = true;
    fireflyGeo.attributes.color.needsUpdate = true;
    fireflyGlowGeo.attributes.position.needsUpdate = true;
    fireflyGlowGeo.attributes.color.needsUpdate = true;

    // snow all around Changli, visible day and night.
    snow.visible=snowFactor>.02;
 snowMat.uniforms.uOpacity.value=
  (.42+night*.16)*snowFactor;

 const detail=[1,1,.8,.6,.4][tier]||.4;

 const snowLimit=Math.floor(snowCount*detail);

 snowGeo.setDrawRange(0,snowLimit);

 const flyLimit=Math.floor(fireflyCount*detail);

 fireflyGeo.setDrawRange(0,flyLimit);
 fireflyGlowGeo.setDrawRange(0,flyLimit);

 if(!snow.visible)return;

    for (let i = 0; i < snowLimit; i++) {
      const b = snowBase[i];

      let y = b.y - (t * b.fall + Math.sin(t * 0.8 + b.phase) * 0.08) % 6.6;
      if (y < -0.25) y += 6.6;

      const spin = b.angle + t * b.swirl * 0.32;
      const wobble = Math.sin(t * (0.9 + b.swirl) + b.phase) * (0.35 + b.drift);
      const wobble2 = Math.cos(t * (0.65 + b.swirl * 0.8) + b.phase * 1.4) * (0.18 + b.drift * 0.6);

      const ring = b.ring + Math.sin(t * 0.42 + b.phase) * 0.35;
      const x = Math.cos(spin) * ring + wobble;
      const z = Z + Math.sin(spin) * ring + wobble2;

      snowPos[i * 3 + 0] = x;
      snowPos[i * 3 + 1] = y;
      snowPos[i * 3 + 2] = z;
    }

    snowGeo.attributes.position.needsUpdate = true;
  }

  return { group, update };
}
