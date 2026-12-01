import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ease, glowTexture, glowSprite, makeStarLayers, makeOrbits } from './parcSceneFx';

const LABEL_CLASS =
  'absolute left-0 top-0 pointer-events-auto whitespace-nowrap rounded-full px-2.5 py-1 font-display text-xs font-medium tracking-[0.04em] text-foreground [text-shadow:0_1px_8px_rgba(5,7,13,0.9)] transition-colors hover:bg-card/80 hover:backdrop-blur-md focus:outline-none focus-visible:ring-2 focus-visible:ring-primary';
const LABEL_SELECTED = ['!bg-card/80', 'backdrop-blur-md', '!font-semibold', '!text-[13px]'];
const ICON_CLASS = 'absolute left-0 top-0 pointer-events-none select-none rounded-full bg-foreground object-contain p-[8%]';
const ICON_BASE = 64; // taille de référence en px, mise à l'échelle selon la distance
const PLANET_RADIUS = 0.45;
const ICON_RATIO = 0.48; // pastille favicon : un peu moins de la moitié du diamètre de la planète
const ORBIT_COUNT = 7;
const BRAND = 0xf85a25;

// Spirale qui part du haut (vue initiale) et tourne dans le sens horaire :
// les sites, déjà triés par ordre alphabétique, se suivent à espacement constant.
function layout(count) {
  const pts = [];
  const step = 1.9; // distance entre deux sites consécutifs
  const turnGap = 2.4 / (Math.PI * 2); // écart entre deux tours de spirale
  let a = 0;
  for (let i = 0; i < count; i++) {
    const r = 3.4 + turnGap * a;
    pts.push(new THREE.Vector3(Math.sin(a) * r, Math.sin(i * 0.9) * 0.35, -Math.cos(a) * r));
    a += step / r;
  }
  return pts;
}

export function createParcScene(container, labelLayer, nodes, onPick) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.domElement.style.opacity = '0';
  renderer.domElement.style.transition = 'opacity 700ms ease-out';
  container.appendChild(renderer.domElement);
  requestAnimationFrame(() => { renderer.domElement.style.opacity = '1'; });

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x05070d, 35, 95);
  const camera = new THREE.PerspectiveCamera(50, container.clientWidth / container.clientHeight, 0.1, 400);
  camera.position.set(0, 15, 26);

  const controls = new OrbitControls(camera, renderer.domElement);
  Object.assign(controls, { enableDamping: true, autoRotate: true, autoRotateSpeed: 0.15, minDistance: 6, maxDistance: 70, maxPolarAngle: Math.PI * 0.49 });
  // La dérive automatique s'arrête pendant l'interaction et reprend après 6 s d'inactivité.
  let idle;
  let selectedMesh = null;
  let insetRight = 0;
  let viewOffset = 0;
  const onStart = () => { clearTimeout(idle); controls.autoRotate = false; };
  const onEnd = () => { clearTimeout(idle); idle = setTimeout(() => { controls.autoRotate = !selectedMesh; }, 6000); };
  controls.addEventListener('start', onStart);
  controls.addEventListener('end', onEnd);

  scene.add(new THREE.AmbientLight(0xbfd0ff, 0.35));
  scene.add(new THREE.PointLight(0xff8a4c, 70, 40));
  const fill = new THREE.DirectionalLight(0xffffff, 0.45);
  fill.position.set(6, 12, 8);
  scene.add(fill);

  const glowTex = glowTexture();
  const stars = makeStarLayers();
  scene.add(...stars);
  const nebula = glowSprite(glowTex, 0x3a2a6b, 0.12, 110, false);
  nebula.position.set(-50, 25, -70);
  const ember = glowSprite(glowTex, 0x7a3a1e, 0.06, 34, false);
  ember.position.set(0, -1, 0);
  scene.add(nebula, ember);

  const hub = new THREE.Mesh(
    new THREE.SphereGeometry(1.15, 64, 64),
    new THREE.MeshStandardMaterial({ color: BRAND, emissive: BRAND, emissiveIntensity: 0.9, roughness: 0.4 })
  );
  hub.add(glowSprite(glowTex, BRAND, 0.35, 1.15 * 6));
  scene.add(hub);

  const positions = layout(nodes.length);
  const maxR = positions.reduce((m, p) => Math.max(m, Math.hypot(p.x, p.z)), 6) + 2;
  const orbits = makeOrbits(maxR, ORBIT_COUNT, -1.8);
  scene.add(...orbits);

  const sphere = new THREE.SphereGeometry(PLANET_RADIUS, 48, 48);
  const atmo = new THREE.SphereGeometry(PLANET_RADIUS * 1.18, 48, 48);
  const meshes = [];
  const labels = [];
  const icons = [];
  nodes.forEach((n, i) => {
    const color = new THREE.Color(n.color);
    const mesh = new THREE.Mesh(
      sphere,
      new THREE.MeshStandardMaterial({ color: 0x151a2b, emissive: color, emissiveIntensity: n.dim ? 0.05 : 0.15, roughness: 0.55, metalness: 0.1 })
    );
    // Liseré lumineux de la couleur d'état + halo doux
    mesh.add(new THREE.Mesh(atmo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: n.dim ? 0.12 : 0.32, side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false })));
    const halo = glowSprite(glowTex, color, n.dim ? 0.08 : 0.25, PLANET_RADIUS * 5);
    mesh.add(halo);
    const pulse = n.pulse ? glowSprite(glowTex, color, 0, PLANET_RADIUS * 5) : null;
    if (pulse) mesh.add(pulse);
    mesh.position.copy(positions[i]);
    mesh.userData = { id: n.id, halo, pulse, haloBase: halo.material.opacity, s: 1, orbit: Math.min(ORBIT_COUNT - 1, Math.max(0, Math.round((Math.hypot(positions[i].x, positions[i].z) * ORBIT_COUNT) / maxR) - 1)) };
    scene.add(mesh);
    meshes.push(mesh);

    const el = document.createElement('button');
    el.type = 'button';
    el.className = LABEL_CLASS;
    el.textContent = n.name;
    el.setAttribute('aria-label', `${n.name} : ${n.stateLabel}`);
    el.addEventListener('click', () => onPick(n.id));
    labelLayer.appendChild(el);
    labels.push(el);

    // Favicon en pastille sur la planète (image HTML : les logos des sites ne sont pas exploitables en texture WebGL)
    let icon = null;
    if (n.logo) {
      icon = document.createElement('img');
      icon.src = n.logo;
      icon.alt = '';
      icon.draggable = false;
      icon.className = ICON_CLASS;
      icon.style.width = `${ICON_BASE}px`;
      icon.style.height = `${ICON_BASE}px`;
      icon.style.boxShadow = `0 0 0 3px ${n.color}99, 0 4px 14px rgba(0,0,0,0.5)`;
      icon.onerror = () => { icon.remove(); icons[i] = null; };
      labelLayer.appendChild(icon);
    }
    icons.push(icon);
  });

  const ring = new THREE.Mesh(new THREE.TorusGeometry(PLANET_RADIUS * 1.35 * 1.12, 0.014, 8, 96), new THREE.MeshBasicMaterial({ color: BRAND }));
  const selHalo = glowSprite(glowTex, BRAND, 0.5, PLANET_RADIUS * 6);
  ring.visible = selHalo.visible = false;
  scene.add(ring, selHalo);

  const goal = new THREE.Vector3();

  // Clic / tap (on ignore les glisser-déposer de rotation)
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let down = null;
  const onDown = (e) => { down = { x: e.clientX, y: e.clientY }; };
  const onUp = (e) => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) return;
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(meshes, false)[0];
    onPick(hit ? hit.object.userData.id : null);
  };
  renderer.domElement.addEventListener('pointerdown', onDown);
  renderer.domElement.addEventListener('pointerup', onUp);

  const resize = new ResizeObserver(() => {
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  });
  resize.observe(container);

  const widths = new Array(nodes.length).fill(0);
  const dist = new Array(nodes.length).fill(0);
  const order = nodes.map((_, i) => i);
  const placed = [];
  const tmp = new THREE.Vector3();
  const start = performance.now();
  let raf;
  const tick = (t) => {
    raf = requestAnimationFrame(tick);
    const time = t / 1000;
    const elapsed = (t - start) / 1000;

    // Entrée : le hub, puis les orbites depuis le centre, puis les planètes
    const breathe = 1 + 0.015 * (1 + Math.sin((time * Math.PI * 2) / 6));
    hub.scale.setScalar(Math.max(0.001, ease(elapsed / 0.6)) * breathe);
    orbits.forEach((o, k) => {
      const p = ease((elapsed - 0.3 - k * 0.08) / 0.6);
      o.scale.setScalar(Math.max(0.001, p));
      const lit = selectedMesh && selectedMesh.userData.orbit === k;
      o.material.opacity = (lit ? 0.22 : o.userData.base) * p;
    });
    stars[2].material.opacity = 0.6 + Math.sin(time * 1.3) * 0.12;

    const appear = meshes.map((m, i) => ease((elapsed - 0.8 - i * 0.014) / 0.6));
    meshes.forEach((m, i) => {
      const u = m.userData;
      u.s += ((m === selectedMesh ? 1.12 : 1) - u.s) * 0.15;
      m.scale.setScalar(Math.max(0.001, u.s * appear[i]));
      m.position.y = positions[i].y + Math.sin(time * 0.6 + i) * 0.12 - (1 - appear[i]) * 1.5;
      u.halo.material.opacity = u.haloBase * (selectedMesh && m !== selectedMesh ? 0.7 : 1);
      if (u.pulse) {
        const p = ease((time % 2.2) / 2.2);
        u.pulse.scale.setScalar(PLANET_RADIUS * 5 * (1 + 0.8 * p));
        u.pulse.material.opacity = 0.4 * (1 - p);
      }
    });
    if (selectedMesh) {
      ring.position.copy(selectedMesh.position);
      selHalo.position.copy(selectedMesh.position);
      ring.quaternion.copy(camera.quaternion);
      goal.copy(selectedMesh.position);
    }
    controls.target.lerp(goal, 0.05);
    controls.update();

    const w = container.clientWidth;
    const h = container.clientHeight;
    // Décale le centre de la vue pour que le site sélectionné reste visible à côté de la fiche.
    const goalOffset = selectedMesh ? insetRight / 2 : 0;
    if (Math.abs(goalOffset - viewOffset) > 0.5) viewOffset += (goalOffset - viewOffset) * 0.12;
    else viewOffset = goalOffset;
    if (viewOffset) camera.setViewOffset(w, h, viewOffset, 0, w, h);
    else if (camera.view) camera.clearViewOffset();
    renderer.render(scene, camera);

    const focal = h / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    let dMin = Infinity;
    let dMax = 0;
    meshes.forEach((m, i) => {
      dist[i] = camera.position.distanceTo(m.position);
      dMin = Math.min(dMin, dist[i]);
      dMax = Math.max(dMax, dist[i]);
    });
    // Les étiquettes proches passent en priorité ; une étiquette lointaine qui chevauche est masquée.
    order.sort((a, b) => (meshes[a] === selectedMesh ? -1 : meshes[b] === selectedMesh ? 1 : dist[a] - dist[b]));
    placed.length = 0;
    order.forEach((i) => {
      const m = meshes[i];
      const el = labels[i];
      const icon = icons[i];
      const isSel = m === selectedMesh;
      const dimmed = selectedMesh && !isSel ? 0.7 : 1;
      tmp.copy(m.position).project(camera);
      if (tmp.z > 1) {
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
        if (icon) icon.style.opacity = '0';
        return;
      }
      const x = (tmp.x * 0.5 + 0.5) * w;
      const y = (-tmp.y * 0.5 + 0.5) * h;
      const size = (2 * PLANET_RADIUS * m.scale.x * focal) / dist[i];
      if (icon) {
        const iconSize = size * ICON_RATIO;
        icon.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${iconSize / ICON_BASE})`;
        icon.style.opacity = String((nodes[i].dim ? 0.6 : 1) * appear[i] * dimmed);
        icon.style.zIndex = String(Math.max(0, Math.round(1000 - dist[i] * 10)));
      }

      const depth = dMax > dMin ? (dist[i] - dMin) / (dMax - dMin) : 0;
      const s = isSel ? 1 : 1 - depth * 0.15;
      if (!widths[i]) widths[i] = el.offsetWidth;
      const rect = { x: x - (widths[i] * s) / 2, y: y + size / 2 + 6, w: widths[i] * s, h: 24 * s };
      const overlaps = !isSel && placed.some((r) => rect.x < r.x + r.w + 4 && rect.x + rect.w + 4 > r.x && rect.y < r.y + r.h && rect.y + rect.h > r.y);
      if (overlaps) {
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
        return;
      }
      placed.push(rect);
      el.style.transform = `translate(${x}px, ${rect.y}px) translate(-50%, 0) scale(${s})`;
      el.style.opacity = String((isSel ? 1 : 1 - depth * 0.72) * appear[i] * dimmed);
      el.style.pointerEvents = 'auto';
      el.style.zIndex = isSel ? '3000' : '2000';
    });
  };
  raf = requestAnimationFrame(tick);

  return {
    setInsetRight(px) {
      insetRight = px;
    },
    setSelected(id) {
      selectedMesh = meshes.find((m) => m.userData.id === id) || null;
      ring.visible = selHalo.visible = !!selectedMesh;
      controls.autoRotate = !selectedMesh;
      if (!selectedMesh) goal.set(0, 0, 0);
      labels.forEach((el, i) => LABEL_SELECTED.forEach((c) => el.classList.toggle(c, meshes[i] === selectedMesh)));
      widths.fill(0);
    },
    dispose() {
      cancelAnimationFrame(raf);
      clearTimeout(idle);
      resize.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onDown);
      renderer.domElement.removeEventListener('pointerup', onUp);
      controls.removeEventListener('start', onStart);
      controls.removeEventListener('end', onEnd);
      controls.dispose();
      scene.traverse((o) => {
        o.geometry?.dispose();
        o.material?.dispose();
      });
      glowTex.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      labels.forEach((el) => el.remove());
      icons.forEach((el) => el?.remove());
    },
  };
}