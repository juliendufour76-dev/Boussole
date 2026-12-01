import * as THREE from 'three';

// Éléments visuels de la carte « galaxie » : halos, étoiles, nébuleuses, orbites.

export const ease = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);

export function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.3, 'rgba(255,255,255,0.35)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function glowSprite(tex, color, opacity, scale, fog = true) {
  const s = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog })
  );
  s.scale.setScalar(scale);
  return s;
}

// Trois couches d'étoiles à des profondeurs différentes (parallaxe naturelle à la rotation).
export function makeStarLayers() {
  const white = new THREE.Color(0xffffff);
  const blue = new THREE.Color(0xbfd0ff);
  const c = new THREE.Color();
  const v = new THREE.Vector3();
  return [
    [700, 150, 1.1, 0.3],
    [500, 110, 1.5, 0.5],
    [200, 75, 2.1, 0.7],
  ].map(([count, spread, size, opacity]) => {
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      v.randomDirection().multiplyScalar(spread * (0.6 + Math.random() * 0.4));
      pos.set([v.x, v.y, v.z], i * 3);
      c.copy(white).lerp(blue, Math.random());
      col.set([c.r, c.g, c.b], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return new THREE.Points(
      geo,
      new THREE.PointsMaterial({ size, sizeAttenuation: false, vertexColors: true, transparent: true, opacity, depthWrite: false, fog: false })
    );
  });
}

// Orbites circulaires fines (sans rayons), plus discrètes vers l'extérieur.
export function makeOrbits(maxR, count, y) {
  const orbits = [];
  for (let k = 1; k <= count; k++) {
    const r = (maxR * k) / count;
    const pts = new THREE.EllipseCurve(0, 0, r, r).getPoints(180).map((p) => new THREE.Vector3(p.x, 0, p.y));
    const base = 0.11 - (k / count) * 0.07;
    const line = new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({ color: 0x8fa3d9, transparent: true, opacity: base, depthWrite: false })
    );
    line.position.y = y;
    line.userData = { base, radius: r };
    orbits.push(line);
  }
  return orbits;
}