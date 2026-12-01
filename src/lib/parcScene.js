import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

const LABEL_CLASS =
  'absolute left-0 top-0 pointer-events-auto whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-medium bg-black/45 text-white/90 backdrop-blur border border-white/10 hover:bg-primary hover:text-primary-foreground transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary';
const LABEL_SELECTED = ['!bg-primary', '!text-primary-foreground'];
const ICON_CLASS = 'absolute left-0 top-0 pointer-events-none select-none rounded-full bg-white object-contain p-[12%] shadow-lg';
const ICON_BASE = 64; // taille de référence en px, mise à l'échelle selon la distance
const PLANET_RADIUS = 0.45;
const ICON_RATIO = 0.78; // part du diamètre de la planète couverte par le favicon (le bord garde la couleur d'état)

// Répartition en spirale dorée : lisible quel que soit le nombre de sites.
function layout(count) {
  const pts = [];
  for (let i = 0; i < count; i++) {
    const r = 3.2 + Math.sqrt(i + 1) * 1.7;
    const a = i * 2.39996;
    pts.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(i * 0.9) * 0.9, Math.sin(a) * r));
  }
  return pts;
}

function makeStars() {
  const pos = new Float32Array(900 * 3);
  for (let i = 0; i < pos.length; i++) pos[i] = (Math.random() - 0.5) * 140;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  return new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.08, transparent: true, opacity: 0.5 }));
}

export function createParcScene(container, labelLayer, nodes, onPick) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(container.clientWidth, container.clientHeight);
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x071a1e, 30, 80);
  const camera = new THREE.PerspectiveCamera(50, container.clientWidth / container.clientHeight, 0.1, 300);
  camera.position.set(0, 15, 26);

  const controls = new OrbitControls(camera, renderer.domElement);
  Object.assign(controls, { enableDamping: true, autoRotate: true, autoRotateSpeed: 0.35, minDistance: 6, maxDistance: 70, maxPolarAngle: Math.PI * 0.49 });

  scene.add(new THREE.AmbientLight(0xffffff, 0.55));
  const glow = new THREE.PointLight(0xf85a25, 60, 30);
  scene.add(glow);
  const sun = new THREE.DirectionalLight(0xffffff, 0.9);
  sun.position.set(6, 12, 8);
  scene.add(sun, makeStars());

  const hub = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.25, 1),
    new THREE.MeshStandardMaterial({ color: 0xf85a25, emissive: 0xf85a25, emissiveIntensity: 0.7, flatShading: true })
  );
  scene.add(hub);

  const positions = layout(nodes.length);
  const maxR = positions.reduce((m, p) => Math.max(m, Math.hypot(p.x, p.z)), 6) + 2;
  const grid = new THREE.PolarGridHelper(maxR, 16, 8, 96, 0x2c5157, 0x17353a);
  grid.position.y = -1.8;
  grid.material.transparent = true;
  grid.material.opacity = 0.45;
  scene.add(grid);

  const sphere = new THREE.SphereGeometry(PLANET_RADIUS, 32, 32);
  const meshes = [];
  const labels = [];
  const icons = [];
  nodes.forEach((n, i) => {
    const color = new THREE.Color(n.color);
    const mesh = new THREE.Mesh(
      sphere,
      new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: n.dim ? 0.08 : 0.55, roughness: 0.35, transparent: true, opacity: n.dim ? 0.6 : 1 })
    );
    mesh.position.copy(positions[i]);
    mesh.userData.id = n.id;
    scene.add(mesh);
    meshes.push(mesh);

    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), positions[i]]),
      new THREE.LineBasicMaterial({ color, transparent: true, opacity: n.dim ? 0.08 : 0.25 })
    );
    scene.add(line);

    const el = document.createElement('button');
    el.type = 'button';
    el.className = LABEL_CLASS;
    el.textContent = n.name;
    el.setAttribute('aria-label', `${n.name} : ${n.stateLabel}`);
    el.addEventListener('click', () => onPick(n.id));
    labelLayer.appendChild(el);
    labels.push(el);

    // Favicon posé sur la planète (image HTML : les logos des sites ne sont pas exploitables en texture WebGL)
    let icon = null;
    if (n.logo) {
      icon = document.createElement('img');
      icon.src = n.logo;
      icon.alt = '';
      icon.draggable = false;
      icon.className = ICON_CLASS;
      icon.style.width = `${ICON_BASE}px`;
      icon.style.height = `${ICON_BASE}px`;
      icon.onerror = () => { icon.remove(); icons[i] = null; };
      labelLayer.appendChild(icon);
    }
    icons.push(icon);
  });

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.045, 8, 64), new THREE.MeshBasicMaterial({ color: 0xf85a25 }));
  ring.visible = false;
  scene.add(ring);

  let selected = null;
  let selectedMesh = null;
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
    const hit = raycaster.intersectObjects(meshes)[0];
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

  const tmp = new THREE.Vector3();
  let raf;
  const tick = (t) => {
    raf = requestAnimationFrame(tick);
    const time = t / 1000;
    hub.rotation.set(time * 0.15, time * 0.3, 0);
    meshes.forEach((m, i) => {
      const pulse = nodes[i].pulse ? 1 + Math.sin(time * 4 + i) * 0.2 : 1;
      m.scale.setScalar(pulse * (m === selectedMesh ? 1.45 : 1));
      m.position.y = positions[i].y + Math.sin(time * 0.8 + i) * 0.15;
    });
    if (selectedMesh) {
      ring.position.copy(selectedMesh.position);
      ring.rotation.set(Math.PI / 2, 0, time);
      goal.copy(selectedMesh.position);
    }
    controls.target.lerp(goal, 0.05);
    controls.update();
    renderer.render(scene, camera);

    const w = container.clientWidth;
    const h = container.clientHeight;
    const focal = h / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    meshes.forEach((m, i) => {
      const icon = icons[i];
      if (icon) {
        tmp.copy(m.position).project(camera);
        if (tmp.z > 1) {
          icon.style.opacity = '0';
        } else {
          const d = camera.position.distanceTo(m.position);
          const size = (2 * PLANET_RADIUS * m.scale.x * ICON_RATIO * focal) / d;
          icon.style.transform = `translate(${(tmp.x * 0.5 + 0.5) * w}px, ${(-tmp.y * 0.5 + 0.5) * h}px) translate(-50%, -50%) scale(${size / ICON_BASE})`;
          icon.style.opacity = nodes[i].dim ? '0.55' : '1';
          icon.style.zIndex = String(Math.max(0, Math.round(1000 - d * 10)));
        }
      }
    });
    meshes.forEach((m, i) => {
      const el = labels[i];
      tmp.copy(m.position);
      tmp.y += 0.8;
      tmp.project(camera);
      if (tmp.z > 1) { el.style.opacity = '0'; return; }
      el.style.transform = `translate(${(tmp.x * 0.5 + 0.5) * w}px, ${(-tmp.y * 0.5 + 0.5) * h}px) translate(-50%, -100%)`;
      const d = camera.position.distanceTo(m.position);
      el.style.opacity = m === selectedMesh ? '1' : String(Math.max(0.2, Math.min(1, 1.7 - d / 32)));
      el.style.zIndex = m === selectedMesh ? '3000' : '2000';
    });
  };
  raf = requestAnimationFrame(tick);

  return {
    setSelected(id) {
      selected = id;
      selectedMesh = meshes.find((m) => m.userData.id === selected) || null;
      ring.visible = !!selectedMesh;
      controls.autoRotate = !selectedMesh;
      if (!selectedMesh) goal.set(0, 0, 0);
      labels.forEach((el, i) => LABEL_SELECTED.forEach((c) => el.classList.toggle(c, meshes[i] === selectedMesh)));
    },
    dispose() {
      cancelAnimationFrame(raf);
      resize.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onDown);
      renderer.domElement.removeEventListener('pointerup', onUp);
      controls.dispose();
      scene.traverse((o) => {
        o.geometry?.dispose();
        o.material?.dispose();
      });
      renderer.dispose();
      renderer.domElement.remove();
      labels.forEach((el) => el.remove());
      icons.forEach((el) => el?.remove());
    },
  };
}