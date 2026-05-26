let scene, camera, renderer, particles, material;
let geometry;
let currentTargets = null;
let lerpSpeed = 3.5;
const PARTICLE_COUNT = 8000;

// Color themes per mode
const COLORS = {
  expand:  { r1: 0.15, g1: 0.3, b1: 0.6, r2: 0.85, g2: 0.4, b2: 1.0 },  // blue→purple
  text_1:  { r1: 0.9,  g1: 0.5, b1: 0.1, r2: 1.0, g2: 0.85, b2: 0.3 },  // gold→amber
  text_2:  { r1: 0.1,  g1: 0.55, b1: 0.85, r2: 0.3, g2: 0.85, b2: 1.0 }, // cyan→sky
};

export function createParticleSystem(containerId, count = PARTICLE_COUNT) {
  const container = document.getElementById(containerId);

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x060612);

  camera = new THREE.PerspectiveCamera(
    55,
    container.clientWidth / container.clientHeight,
    0.1,
    100
  );
  camera.position.set(0, 0, 13);

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.appendChild(renderer.domElement);

  // Create particle geometry
  geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);

  // Initialize positions in a random sphere
  for (let i = 0; i < count; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const r = Math.cbrt(Math.random()) * 5;
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    positions[i * 3 + 2] = r * Math.cos(phi);
  }

  // Gradient colors from cyan-blue to purple
  for (let i = 0; i < count; i++) {
    const t = i / count;
    colors[i * 3] = 0.15 + t * 0.7;       // R: dark blue → purple
    colors[i * 3 + 1] = 0.3 + t * 0.3;     // G
    colors[i * 3 + 2] = 0.6 + t * 0.4;     // B: blue → magenta
  }

  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  // Particle material
  material = new THREE.PointsMaterial({
    size: 0.06,
    vertexColors: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true,
    opacity: 0.85,
    sizeAttenuation: true,
  });

  particles = new THREE.Points(geometry, material);
  scene.add(particles);

  // Subtle ambient point lights for atmosphere
  const ambientLight = new THREE.AmbientLight(0x222244, 0.5);
  scene.add(ambientLight);

  // Initialize targets to expand state
  currentTargets = generateExpandTargets(count);

  return {
    scene,
    camera,
    renderer,
    particles,
    updateTargets,
    animate,
    resize,
    getCurrentMode: () => currentTargets,
  };
}

export function updateTargets(newTargets) {
  currentTargets = new Float32Array(newTargets);
}

function animateParticles(dt) {
  if (!currentTargets) return;

  const pos = geometry.attributes.position.array;
  const tgt = currentTargets;
  const factor = 1 - Math.exp(-lerpSpeed * dt);

  const len = Math.min(pos.length, tgt.length);
  for (let i = 0; i < len; i++) {
    pos[i] += (tgt[i] - pos[i]) * factor;
  }
  geometry.attributes.position.needsUpdate = true;
}

let lastTime = performance.now();

export function animate() {
  const now = performance.now();
  const dt = Math.min(0.1, (now - lastTime) / 1000); // cap at 100ms
  lastTime = now;

  animateParticles(dt);
  renderer.render(scene, camera);
}

export function resize(width, height) {
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
}

export function generateExpandTargets(count = PARTICLE_COUNT) {
  const targets = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const r = Math.cbrt(Math.random()) * 5.5;
    targets[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    targets[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    targets[i * 3 + 2] = r * Math.cos(phi);
  }
  return targets;
}

export function generateContractTargets(count = PARTICLE_COUNT) {
  const targets = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const r = Math.cbrt(Math.random()) * 0.35;
    targets[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    targets[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    targets[i * 3 + 2] = r * Math.cos(phi);
  }
  return targets;
}

export function setParticleColors(mode) {
  if (!geometry) return;
  const c = COLORS[mode] || COLORS.expand;
  const colors = geometry.attributes.color.array;
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const t = i / PARTICLE_COUNT;
    colors[i * 3]     = c.r1 + t * (c.r2 - c.r1);
    colors[i * 3 + 1] = c.g1 + t * (c.g2 - c.g1);
    colors[i * 3 + 2] = c.b1 + t * (c.b2 - c.b1);
  }
  geometry.attributes.color.needsUpdate = true;
}

export function setParticleSize(size) {
  if (material) material.size = size;
}

export function getParticleCount() {
  return PARTICLE_COUNT;
}
