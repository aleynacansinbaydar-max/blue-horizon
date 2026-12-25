import {
  Engine,
  Scene,
  Vector3,
  Color3,
  Color4,
  HemisphericLight,
  DirectionalLight,
  MeshBuilder,
  StandardMaterial,
  FreeCamera,
  Mesh,
  DynamicTexture
} from "@babylonjs/core";
import * as L from "leaflet";

type GameMode = "free" | "guest" | "training" | "practice" | "colreg";

const canvas = document.getElementById("renderCanvas") as HTMLCanvasElement;
if (!canvas) {
  throw new Error("renderCanvas bulunamadı.");
}

const engine = new Engine(canvas, true, {
  preserveDrawingBuffer: false,
  stencil: true,
  antialias: true,
  powerPreference: "high-performance"
});

const scene = new Scene(engine);
scene.clearColor = new Color4(0.45, 0.72, 0.88, 1);
scene.fogMode = Scene.FOGMODE_EXP2;
scene.fogDensity = 0.0014;
scene.fogColor = new Color3(0.55, 0.78, 0.9);

// Oyun durumu
let gameMode: GameMode = "free";
let speed = 0; // birim/sn
let throttle = 0; // -100 .. 100
let rudder = 0; // -1 .. 1
let bowThruster = 0; // -1 .. 1
let heading = 0; // radyan
let anchored = false;
let chainLength = 30;
let cameraMode = 0; // 0: Takip, 1: Yakın, 2: Üstten
let timeMode = 0; // 0: Gündüz, 1: Gün Batımı, 2: Gece
let hullIntegrity = 100;
let score = 0;
let missionTime = 0;
let missionCompleted = false;
let guestPickedUp = false;

let joystickX = 0;
let joystickY = 0;
let joystickActive = false;

let targetPosition: L.LatLng | null = null;
let map: L.Map | null = null;
let targetMarker: L.Marker | null = null;
let boatMarker: L.Marker | null = null;

// DOM yardımcıları
function el<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) {
    throw new Error(`Element eksik: ${id}`);
  }
  return node as T;
}

const speedEl = el("speed");
const gearEl = el("gear");
const depthEl = el("depth");
const windEl = el("wind");
const zoneEl = el("zone");
const compassEl = el("compass");
const alertBox = el("alertBox");
const throttleInput = el<HTMLInputElement>("throttle");
const throttleValue = el("throttleValue");
const anchorPanel = el("anchorPanel");
const chainSlider = el<HTMLInputElement>("chainSlider");
const chainValue = el("chainValue");
const anchorAdvice = el("anchorAdvice");
const minimap = el<HTMLCanvasElement>("minimap");
const minimapCtx = minimap.getContext("2d");
const mapModal = el("mapModal");
const modeModal = el("modeModal");

// Materyaller
function createMat(name: string, diffuse: Color3, roughness = 0.25): StandardMaterial {
  const mat = new StandardMaterial(name, scene);
  mat.diffuseColor = diffuse;
  mat.specularColor = new Color3(0.3, 0.3, 0.3);
  const r = Math.max(0.05, Math.min(1, roughness));
  mat.specularPower = Math.max(8, Math.round(128 * (1 - r)));
  return mat;
}

const seaMat = createMat("sea", new Color3(0.03, 0.26, 0.39), 0.15);
seaMat.alpha = 0.96;

const hullMat = createMat("hull", new Color3(0.94, 0.95, 0.92), 0.2);
const darkMat = createMat("dark", new Color3(0.07, 0.11, 0.15), 0.35);
const deckMat = createMat("deck", new Color3(0.72, 0.56, 0.36), 0.55);
const glassMat = createMat("glass", new Color3(0.12, 0.35, 0.46), 0.08);
const islandMat = createMat("island", new Color3(0.16, 0.36, 0.2), 0.75);
const foamMat = createMat("foam", new Color3(0.88, 0.96, 0.98), 0.5);
const buoyMat = createMat("buoy", new Color3(0.92, 0.24, 0.18), 0.3);

// Işıklar
const skyLight = new HemisphericLight("skyLight", new Vector3(0, 1, 0), scene);
skyLight.intensity = 0.95;

const sunLight = new DirectionalLight("sunLight", new Vector3(-0.5, -1, 0.4), scene);
sunLight.position = new Vector3(120, 160, -120);
sunLight.intensity = 1.2;

// Deniz
const sea = MeshBuilder.CreateGround("sea", { width: 2400, height: 2400, subdivisions: 32 }, scene);
sea.position.y = -0.5;
sea.material = seaMat;

// Yat modeli
const yacht = new Mesh("yacht", scene);

const hull = MeshBuilder.CreateBox("hull", { width: 4.4, height: 1.1, depth: 12 }, scene);
hull.material = hullMat;
hull.parent = yacht;
hull.position.y = 0.25;

const bow = MeshBuilder.CreateCylinder(
  "bow",
  { height: 1.1, diameterTop: 0, diameterBottom: 4.3, tessellation: 4 },
  scene
);
bow.rotation.y = Math.PI / 4;
bow.rotation.x = Math.PI / 2;
bow.scaling.z = 1.35;
bow.material = hullMat;
bow.parent = yacht;
bow.position.set(0, 0.25, 6);

const deck = MeshBuilder.CreateBox("deck", { width: 3.8, height: 0.25, depth: 8 }, scene);
deck.position.set(0, 0.9, -0.2);
deck.material = deckMat;
deck.parent = yacht;

const cabin = MeshBuilder.CreateBox("cabin", { width: 2.7, height: 1.5, depth: 3.6 }, scene);
cabin.position.set(0, 1.7, -0.8);
cabin.material = hullMat;
cabin.parent = yacht;

const windows = MeshBuilder.CreateBox("windows", { width: 2.75, height: 0.75, depth: 3.65 }, scene);
windows.position.set(0, 1.85, -0.8);
windows.material = glassMat;
windows.parent = yacht;

const roof = MeshBuilder.CreateBox("roof", { width: 3.1, height: 0.18, depth: 4 }, scene);
roof.position.set(0, 2.55, -0.8);
roof.material = hullMat;
roof.parent = yacht;

const rearDeck = MeshBuilder.CreateBox("rearDeck", { width: 3.7, height: 0.2, depth: 2.2 }, scene);
rearDeck.position.set(0, 0.85, -5);
rearDeck.material = deckMat;
rearDeck.parent = yacht;

const mast = MeshBuilder.CreateCylinder("mast", { height: 2.8, diameter: 0.12 }, scene);
mast.position.set(0, 3.8, -0.6);
mast.material = darkMat;
mast.parent = yacht;

const radar = MeshBuilder.CreateBox("radar", { width: 1.1, height: 0.08, depth: 0.3 }, scene);
radar.position.set(0, 5.15, -0.6);
radar.material = darkMat;
radar.parent = yacht;

yacht.position.set(18, 0, -65);

// Kamera
const camera = new FreeCamera("camera", new Vector3(18, 10, -87), scene);
scene.activeCamera = camera;
camera.minZ = 0.1;
camera.maxZ = 3500;
camera.fov = 0.85;
camera.inputs.clear();

function updateCamera(): void {
  let offset: Vector3;
  if (cameraMode === 0) {
    offset = new Vector3(Math.sin(heading) * -22, 10, -Math.cos(heading) * 22);
  } else if (cameraMode === 1) {
    offset = new Vector3(Math.sin(heading) * -8, 4.5, -Math.cos(heading) * -8);
  } else {
    offset = new Vector3(0, 52, -0.01);
  }

  camera.position = Vector3.Lerp(camera.position, yacht.position.add(offset), 0.1);
  camera.setTarget(yacht.position.add(new Vector3(0, 1.2, 0)));
}

// Koylar ve adalar
interface Bay {
  name: string;
  x: number;
  z: number;
  lat: number;
  lng: number;
}

const bays: Bay[] = [
  { name: "Göcek Marina", x: 18, z: -15, lat: 36.7535, lng: 28.9418 },
  { name: "Bedri Rahmi Koyu", x: -115, z: 120, lat: 36.7335, lng: 28.9055 },
  { name: "Sarsala Koyu", x: -185, z: 245, lat: 36.6965, lng: 28.8805 },
  { name: "Yassıca Adaları", x: -35, z: 155, lat: 36.7405, lng: 28.9185 },
  { name: "Fethiye Körfezi", x: 205, z: 135, lat: 36.6215, lng: 29.1055 },
  { name: "Ece Saray Marina", x: 240, z: 190, lat: 36.6225, lng: 29.105 },
  { name: "Ölüdeniz", x: 280, z: -110, lat: 36.5485, lng: 29.115 }
];

const obstacles: { x: number; z: number; radius: number }[] = [];

function createIsland(x: number, z: number, radius: number): void {
  const island = MeshBuilder.CreateCylinder(
    "island",
    { height: 6, diameter: radius * 2, tessellation: 16 },
    scene
  );
  island.position.set(x, 1.8, z);
  island.material = islandMat;
  obstacles.push({ x, z, radius });
}

[
  [-90, 40, 45],
  [-160, 190, 35],
  [-25, 260, 50],
  [120, -160, 45],
  [350, 60, 55],
  [390, 250, 65],
  [-310, -70, 55]
].forEach(([x, z, r]) => createIsland(x, z, r));

// Hedef şamandırası
const targetBuoy = MeshBuilder.CreateCylinder(
  "targetBuoy",
  { height: 2.2, diameterTop: 0.6, diameterBottom: 1.8, tessellation: 12 },
  scene
);
targetBuoy.material = buoyMat;
targetBuoy.position.set(18, 0.8, -15);

function syncTargetBuoy(): void {
  if (!targetPosition) {
    targetBuoy.setEnabled(false);
    return;
  }
  const latScale = 111320 / 5;
  const lngScale = (111320 * Math.cos((36.7535 * Math.PI) / 180)) / 5;
  const x = (targetPosition.lng - 28.9418) * lngScale;
  const z = (targetPosition.lat - 36.7535) * latScale;
  targetBuoy.setEnabled(true);
  targetBuoy.position.set(x, 0.8 + Math.sin(performance.now() * 0.004) * 0.2, z);
}

// İskele ve yolcular
const dock = MeshBuilder.CreateBox("marina-dock", { width: 13, height: 0.7, depth: 32 }, scene);
dock.position.set(18, 0, -15);
dock.material = deckMat;

const passengerMat = createMat("passenger-clothes", new Color3(0.95, 0.5, 0.15), 0.5);
const skinMat = createMat("passenger-skin", new Color3(0.78, 0.54, 0.38), 0.5);
const passengers: Mesh[] = [];

function createPassenger(x: number, z: number): Mesh {
  const person = new Mesh("passenger-root", scene);
  person.position.set(x, 0, z);

  const body = MeshBuilder.CreateCylinder("passenger-body", { height: 1.25, diameter: 0.42 }, scene);
  body.position.y = 0.75;
  body.material = passengerMat;
  body.parent = person;

  const head = MeshBuilder.CreateSphere("passenger-head", { diameter: 0.42 }, scene);
  head.position.y = 1.55;
  head.material = skinMat;
  head.parent = person;

  return person;
}

passengers.push(createPassenger(14, -28), createPassenger(18, -28), createPassenger(22, -28));

// Dünya etiketleri
function createLabel(name: string, x: number, z: number): void {
  const texture = new DynamicTexture(`label-${name}`, { width: 512, height: 128 }, scene, false);
  texture.hasAlpha = true;

  const ctx = texture.getContext() as unknown as CanvasRenderingContext2D;
  ctx.font = "bold 42px Arial";
  ctx.fillStyle = "white";
  ctx.textAlign = "center";
  ctx.fillText(name, 256, 75);
  texture.update();

  const label = MeshBuilder.CreatePlane(`label-${name}`, { width: 32, height: 8 }, scene);
  const labelMat = new StandardMaterial(`labelMat-${name}`, scene);
  labelMat.diffuseTexture = texture;
  labelMat.opacityTexture = texture;
  labelMat.emissiveColor = Color3.White();
  labelMat.disableLighting = true;

  label.material = labelMat;
  label.position.set(x, 12, z);
  label.billboardMode = Mesh.BILLBOARDMODE_ALL;
}

bays.forEach((bay) => createLabel(bay.name, bay.x, bay.z));

// Dümen suyu izi
const wakeParts: Mesh[] = [];
for (let i = 0; i < 6; i++) {
  const foam = MeshBuilder.CreateBox(`wake-${i}`, { width: 1.4, height: 0.05, depth: 2.4 }, scene);
  foam.material = foamMat;
  foam.parent = yacht;
  foam.position.set(0, 0.12, -8 - i * 2.6);
  foam.scaling.x = 0.65;
  wakeParts.push(foam);
}

// Yardımcı fonksiyonlar
function normalizeAngle(angle: number): number {
  return ((angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
}

let alertTimer: number | undefined;
function showAlert(message: string): void {
  alertBox.textContent = message;
  alertBox.classList.remove("hidden");
  window.clearTimeout(alertTimer);
  alertTimer = window.setTimeout(() => {
    alertBox.classList.add("hidden");
  }, 2600);
}

function checkCollisions(): void {
  for (const obs of obstacles) {
    const dx = yacht.position.x - obs.x;
    const dz = yacht.position.z - obs.z;
    const dist = Math.hypot(dx, dz);

    if (dist < obs.radius + 5) {
      speed = 0;
      throttle = 0;
      joystickY = 0;
      throttleInput.value = "0";
      throttleValue.textContent = "0%";
      hullIntegrity = Math.max(0, hullIntegrity - 5);
      score = Math.max(0, score - 25);

      const nx = dx / Math.max(dist, 0.1);
      const nz = dz / Math.max(dist, 0.1);
      yacht.position.x += nx * 2.5;
      yacht.position.z += nz * 2.5;

      showAlert(`KARA TEMASI! Gövde: %${hullIntegrity} | Skor: ${score}`);
    }
  }
}

function updateZone(): void {
  let nearest = bays[0];
  let shortest = Infinity;

  for (const bay of bays) {
    const dist = Math.hypot(yacht.position.x - bay.x, yacht.position.z - bay.z);
    if (dist < shortest) {
      shortest = dist;
      nearest = bay;
    }
  }

  zoneEl.textContent = shortest < 100 ? nearest.name : "Göcek Körfezi";
  const depth = Math.max(3, 22 - Math.max(0, 120 - shortest) * 0.12);
  depthEl.textContent = depth.toFixed(1);

  if (depth < 5 && Math.abs(speed) > 2) {
    showAlert("SIĞ SU UYARISI! Hızını düşür.");
  }
}

function updateMovement(delta: number): void {
  const dt = Math.min(delta, 0.05);
  missionTime += dt;

  // Hafif dalga yalpası
  yacht.position.y = Math.sin(performance.now() * 0.0025) * 0.08;
  yacht.rotation.x = Math.sin(performance.now() * 0.002) * 0.015;

  if (anchored) {
    speed *= 0.92;
    if (Math.abs(speed) < 0.02) speed = 0;
    speedEl.textContent = (Math.abs(speed) * 1.9).toFixed(1);
    gearEl.textContent = "N";
    wakeParts.forEach((p) => (p.visibility = 0));
    updateZone();
    return;
  }

  const activeThrottle = Math.abs(joystickY) > 0.05 ? joystickY * 100 : throttle;
  const desiredSpeed = activeThrottle * 0.1;
  speed += (desiredSpeed - speed) * dt * 1.4;

  const steerFactor = 0.28 + Math.min(1, Math.abs(speed) / 2.2);
  const rev = speed < -0.1 ? -1 : 1;
  heading = normalizeAngle(heading + rudder * steerFactor * rev * dt * 0.9);

  const forward = new Vector3(Math.sin(heading), 0, Math.cos(heading));
  const sideways = new Vector3(Math.cos(heading), 0, -Math.sin(heading));

  yacht.position.addInPlace(forward.scale(speed * dt * 7.5));
  yacht.position.addInPlace(sideways.scale(bowThruster * dt * 3.5));

  yacht.rotation.y = heading;
  yacht.rotation.z = -rudder * Math.min(0.14, Math.abs(speed) * 0.014);

  const knots = Math.abs(speed) * 1.9;
  speedEl.textContent = knots.toFixed(1);
  gearEl.textContent = activeThrottle > 3 ? "F" : activeThrottle < -3 ? "R" : "N";

  wakeParts.forEach((part, idx) => {
    part.visibility = Math.abs(speed) > 0.35 ? Math.max(0.15, 1 - idx * 0.14) : 0;
  });

  checkCollisions();
  updateZone();
}

// Kontroller
throttleInput.addEventListener("input", () => {
  throttle = Number(throttleInput.value);
  throttleValue.textContent = `${Math.round(throttle)}%`;
});

const keys = new Set<string>();
window.addEventListener("keydown", (e) => {
  keys.add(e.key.toLowerCase());
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(e.key.toLowerCase())) {
    e.preventDefault();
  }
});
window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
window.addEventListener("blur", () => {
  keys.clear();
  joystickX = 0;
  joystickY = 0;
  bowThruster = 0;
});

function updateKeyboard(): void {
  rudder = joystickX;
  bowThruster = 0;

  if (keys.has("a") || keys.has("arrowleft")) rudder = -1;
  if (keys.has("d") || keys.has("arrowright")) rudder = 1;
  if (keys.has("q")) bowThruster = -1;
  if (keys.has("e")) bowThruster = 1;

  if (keys.has("w") || keys.has("arrowup")) {
    throttle = 70;
    throttleInput.value = "70";
  } else if (keys.has("s") || keys.has("arrowdown")) {
    throttle = -50;
    throttleInput.value = "-50";
  } else {
    throttle = Number(throttleInput.value);
  }

  throttleValue.textContent = `${Math.round(throttle)}%`;
}

const joystickBase = el("joystick-base");
const joystickKnob = el("joystick-knob");

function moveJoystick(e: PointerEvent): void {
  if (!joystickActive) return;
  const rect = joystickBase.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const maxDist = rect.width * 0.32;

  let dx = e.clientX - cx;
  let dy = e.clientY - cy;
  const dist = Math.hypot(dx, dy);

  if (dist > maxDist) {
    dx = (dx / dist) * maxDist;
    dy = (dy / dist) * maxDist;
  }

  joystickX = Math.max(-1, Math.min(1, dx / maxDist));
  joystickY = Math.max(-1, Math.min(1, -dy / maxDist));
  joystickKnob.style.transform = `translate(${dx}px, ${dy}px)`;
}

function releaseJoystick(): void {
  joystickActive = false;
  joystickX = 0;
  joystickY = 0;
  joystickKnob.style.transform = "translate(0, 0)";
}

joystickBase.addEventListener("pointerdown", (e) => {
  joystickActive = true;
  joystickBase.setPointerCapture(e.pointerId);
  moveJoystick(e);
});
joystickBase.addEventListener("pointermove", moveJoystick);
joystickBase.addEventListener("pointerup", releaseJoystick);
joystickBase.addEventListener("pointercancel", releaseJoystick);

// Demir, kamera ve saat
function toggleAnchor(): void {
  if (!anchored) {
    if (Math.abs(speed) > 1.5) {
      showAlert("Demir atmadan önce hızını düşür!");
      return;
    }
    anchored = true;
    throttle = 0;
    joystickY = 0;
    throttleInput.value = "0";
    throttleValue.textContent = "0%";
    el("anchorBtn").textContent = "⚓ DEMİR AL";
    showAlert(`Demir atıldı (${chainLength}m zincir).`);
  } else {
    anchored = false;
    el("anchorBtn").textContent = "⚓ DEMİR";
    showAlert("Demir alındı, seyir hazır.");
  }
}

el("anchorBtn").addEventListener("click", () => anchorPanel.classList.toggle("hidden"));
el("closeAnchor").addEventListener("click", () => anchorPanel.classList.add("hidden"));
el("anchorBtn").addEventListener("dblclick", toggleAnchor);

chainSlider.addEventListener("input", () => {
  chainLength = Number(chainSlider.value);
  chainValue.textContent = String(chainLength);
});

chainSlider.addEventListener("change", () => {
  const depth = Number(depthEl.textContent);
  anchorAdvice.textContent =
    chainLength < depth * 3
      ? "Zincir kısa olabilir. Daha fazla zincir ver."
      : "Zincir uzunluğu uygun görünüyor.";
});

el("cameraBtn").addEventListener("click", () => {
  cameraMode = (cameraMode + 1) % 3;
  const labels = ["Takip", "Yakın", "Üstten"];
  showAlert(`Kamera: ${labels[cameraMode]}`);
});

function updateTimeMode(): void {
  timeMode = (timeMode + 1) % 3;
  if (timeMode === 0) {
    scene.clearColor = new Color4(0.45, 0.72, 0.88, 1);
    scene.fogColor = new Color3(0.55, 0.78, 0.9);
    sunLight.intensity = 1.2;
    skyLight.intensity = 0.95;
    el("timeBtn").textContent = "☀️";
  } else if (timeMode === 1) {
    scene.clearColor = new Color4(0.9, 0.45, 0.25, 1);
    scene.fogColor = new Color3(0.88, 0.5, 0.32);
    sunLight.intensity = 0.6;
    skyLight.intensity = 0.65;
    el("timeBtn").textContent = "🌅";
  } else {
    scene.clearColor = new Color4(0.02, 0.04, 0.11, 1);
    scene.fogColor = new Color3(0.03, 0.06, 0.14);
    sunLight.intensity = 0.15;
    skyLight.intensity = 0.25;
    el("timeBtn").textContent = "🌙";
  }
}
el("timeBtn").addEventListener("click", updateTimeMode);

// Harita ve minimap
const originLat = 36.7535;
const originLng = 28.9418;

function worldToLatLng(x: number, z: number): L.LatLng {
  const latPerDeg = 111320;
  const lngPerDeg = 111320 * Math.cos((originLat * Math.PI) / 180);
  const metersPerUnit = 5;
  return L.latLng(
    originLat + (z * metersPerUnit) / latPerDeg,
    originLng + (x * metersPerUnit) / lngPerDeg
  );
}

function distanceNm(a: L.LatLng, b: L.LatLng): number {
  const R = 6371000;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return (2 * R * Math.asin(Math.sqrt(h))) / 1852;
}

function updateTargetInfo(): void {
  if (!targetPosition) return;
  const current = worldToLatLng(yacht.position.x, yacht.position.z);
  const nm = distanceNm(current, targetPosition);
  el("targetInfo").textContent = `Hedefe kalan mesafe: ${nm.toFixed(2)} deniz mili`;
  el("map-distance").textContent = `Hedef: ${nm.toFixed(2)} NM`;
}

function initializeMap(): void {
  if (map) return;
  map = L.map("full-map").setView([originLat, originLng], 13);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "&copy; OpenStreetMap contributors",
    maxZoom: 19
  }).addTo(map);

  bays.forEach((bay) => {
    L.marker([bay.lat, bay.lng]).addTo(map!).bindPopup(`<strong>${bay.name}</strong>`);
  });

  boatMarker = L.marker([originLat, originLng], { title: "Yat" }).addTo(map).bindPopup("Yat");

  map.on("click", (ev: L.LeafletMouseEvent) => {
    targetPosition = ev.latlng;
    if (targetMarker) targetMarker.remove();
    targetMarker = L.marker(ev.latlng).addTo(map!).bindPopup("Hedef").openPopup();
    updateTargetInfo();
  });
}

function updateBoatMarker(): void {
  syncTargetBuoy();
  if (!map || !boatMarker) return;
  boatMarker.setLatLng(worldToLatLng(yacht.position.x, yacht.position.z));
  if (targetPosition) updateTargetInfo();
}

function openMap(): void {
  mapModal.classList.remove("hidden");
  initializeMap();
  window.setTimeout(() => map?.invalidateSize(), 100);
}

el("mapBtn").addEventListener("click", openMap);
el("expandMapBtn").addEventListener("click", openMap);
el("closeMap").addEventListener("click", () => mapModal.classList.add("hidden"));
el("clearTargetBtn").addEventListener("click", () => {
  targetPosition = null;
  if (targetMarker) {
    targetMarker.remove();
    targetMarker = null;
  }
  el("targetInfo").textContent = "Hedef seçilmedi.";
  el("map-distance").textContent = "Hedef seçilmedi";
});

function drawMinimap(): void {
  if (!minimapCtx) return;
  const ctx = minimapCtx;
  const w = minimap.width;
  const h = minimap.height;

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#15536c";
  ctx.fillRect(0, 0, w, h);

  const scale = 0.35;
  for (const obs of obstacles) {
    const x = w / 2 + (obs.x - yacht.position.x) * scale;
    const y = h / 2 + (obs.z - yacht.position.z) * scale;
    ctx.fillStyle = "#527c52";
    ctx.beginPath();
    ctx.arc(x, y, Math.max(4, obs.radius * scale), 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.rotate(-heading);
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.moveTo(0, -9);
  ctx.lineTo(6, 8);
  ctx.lineTo(0, 5);
  ctx.lineTo(-6, 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// Modlar ve görevler
function startMode(mode: GameMode): void {
  gameMode = mode;
  missionCompleted = false;
  guestPickedUp = false;
  missionTime = 0;

  passengers.forEach((p) => p.setEnabled(true));
  yacht.position.set(18, 0, -65);
  heading = 0;
  speed = 0;
  throttle = 0;
  rudder = 0;
  joystickY = 0;
  anchored = false;
  throttleInput.value = "0";
  throttleValue.textContent = "0%";

  if (mode === "guest") {
    targetPosition = L.latLng(bays[0].lat, bays[0].lng);
    showAlert("Görev: Göcek Marina'ya yaklaş ve yolcuları al!");
  } else if (mode === "training") {
    targetPosition = L.latLng(bays[3].lat, bays[3].lng);
    showAlert("Eğitim: Yassıca Adaları civarında manevra yap.");
  } else if (mode === "practice") {
    showAlert("Manevra pratiği: Gaz, dümen ve baş pervaneyi dene.");
  } else if (mode === "colreg") {
    targetPosition = L.latLng(bays[4].lat, bays[4].lng);
    showAlert("COLREG: Fethiye Körfezi'ne güvenli seyir yap.");
  } else {
    showAlert("Serbest seyir başladı!");
  }

  modeModal.classList.add("hidden");
}

document.querySelectorAll<HTMLButtonElement>("[data-mode]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const mode = btn.dataset.mode as GameMode;
    startMode(mode);
  });
});

function checkMissions(): void {
  if (missionCompleted) return;

  if (gameMode === "guest") {
    const pickup = bays[0];
    const dest = bays[1];
    const pickupDist = Math.hypot(yacht.position.x - pickup.x, yacht.position.z - pickup.z);
    const destDist = Math.hypot(yacht.position.x - dest.x, yacht.position.z - dest.z);

    if (!guestPickedUp && pickupDist < 24) {
      if (Math.abs(speed) < 1.5) {
        passengers.forEach((p) => p.setEnabled(false));
        guestPickedUp = true;
        score += 100;
        targetPosition = L.latLng(dest.lat, dest.lng);
        showAlert(`Yolcular alındı (+100 puan)! Bedri Rahmi Koyu'na git (${missionTime.toFixed(0)}s).`);
      } else {
        showAlert("Yolcu almak için hızını düşür!");
      }
      return;
    }

    if (guestPickedUp && destDist < 24) {
      if (Math.abs(speed) < 1.5) {
        missionCompleted = true;
        score += 200;
        showAlert(`Transfer tamamlandı! Toplam Skor: ${score}`);
      } else {
        showAlert("Yolcuları indirmek için hızını düşür!");
      }
    }
  }
}

function updateCompass(): void {
  const deg = (normalizeAngle(heading) * 180) / Math.PI;
  compassEl.textContent = `${Math.round(deg).toString().padStart(3, "0")}°`;
  windEl.textContent = "8 kn";
}

let lastTime = performance.now();
engine.runRenderLoop(() => {
  const now = performance.now();
  const delta = (now - lastTime) / 1000;
  lastTime = now;

  updateKeyboard();
  updateMovement(delta);
  updateCamera();
  updateCompass();
  updateBoatMarker();
  drawMinimap();
  checkMissions();

  scene.render();
});

window.addEventListener("resize", () => engine.resize());

throttleInput.value = "0";
throttleValue.textContent = "0%";
