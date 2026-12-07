import * as T from 'three';

export function addAmbientLife340(parent, Z = 2.25) {
  const group = new T.Group();
  group.name = 'Ambient Fireflies V3.4';
  parent.add(group);

  let seed = 340;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;

  const count = 140;
  const base = new Array(count).fill(0).map(() => ({
    angle: rand() * Math.PI * 2,
    radius: 1.4 + rand() * 10.8,
    height: 0.35 + rand() * 1.85,
    phase: rand() * Math.PI * 2,
    speed: 0.18 + rand() * 0.55,
    drift: 0.08 + rand() * 0.22
  }));

  const pos = new Float32Array(count * 3);
  const glowPos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    const warm = rand();
    const c = new T.Color(
      warm > 0.5 ? 0xffe97a : 0xbfff88
    );
    col[i * 3 + 0] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
  }

  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(pos, 3));
  geo.setAttribute('color', new T.BufferAttribute(col, 3));

  const glowGeo = new T.BufferGeometry();
  glowGeo.setAttribute('position', new T.BufferAttribute(glowPos, 3));
  glowGeo.setAttribute('color', new T.BufferAttribute(col, 3));

  const coreMat = new T.PointsMaterial({
    size: 0.085,
    transparent: true,
    opacity: 0,
    vertexColors: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    sizeAttenuation: true
  });

  const glowMat = new T.PointsMaterial({
    size: 0.22,
    transparent: true,
    opacity: 0,
    vertexColors: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    sizeAttenuation: true
  });

  const core = new T.Points(geo, coreMat);
  const glow = new T.Points(glowGeo, glowMat);

  core.name = 'Firefly Core';
  glow.name = 'Firefly Glow';
  core.frustumCulled = false;
  glow.frustumCulled = false;

  group.add(glow);
  group.add(core);

  function update(time, nightFactor) {
    const t = time * 0.0015;
    const visible = Math.max(0, Math.min(1, nightFactor));

    for (let i = 0; i < count; i++) {
      const b = base[i];

      const a = b.angle
        + Math.sin(t * b.speed + b.phase) * 0.55
        + t * b.speed * 0.26;

      const r = b.radius + Math.sin(t * 0.75 + b.phase) * 0.42;
      const x = Math.cos(a) * r + Math.sin(t * 0.9 + i) * b.drift;
      const z = Z + Math.sin(a) * r + Math.cos(t * 1.1 + i * 0.37) * b.drift;
      const y = b.height
        + Math.sin(t * (1.2 + b.speed) + b.phase) * 0.16
        + Math.cos(t * 0.7 + b.phase) * 0.08;

      pos[i * 3 + 0] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;

      glowPos[i * 3 + 0] = x;
      glowPos[i * 3 + 1] = y;
      glowPos[i * 3 + 2] = z;
    }

    geo.attributes.position.needsUpdate = true;
    glowGeo.attributes.position.needsUpdate = true;

    core.visible = glow.visible = visible > 0.02;
    coreMat.opacity = 0.03 + visible * 0.92;
    glowMat.opacity = visible * 0.34;
  }

  return { group, update };
}
