import "./style.css";
import {
  Engine,
  Scene,
  Vector3,
  HemisphericLight,
  DirectionalLight,
  MeshBuilder,
  StandardMaterial,
  Color3,
  Color4,
  TransformNode,
  ArcRotateCamera,
  VertexBuffer,
  Mesh,
} from "@babylonjs/core";

// --- HTML Elemanları ---
const canvas = document.getElementById("renderCanvas") as HTMLCanvasElement;
const speedEl = document.getElementById("speed-val")!;
const gearEl = document.getElementById("gear-val")!;
const depthEl = document.getElementById("depth-val")!;
const windEl = document.getElementById("wind-val")!;
const zoneLabelEl = document.getElementById("zone-label")!;
const compassEl = document.getElementById("compass-val")!;
const timeBtn = document.getElementById("btn-time") as HTMLButtonElement;
const mapBtn = document.getElementById("btn-map") as HTMLButtonElement;
const closeMapBtn = document.getElementById("btn-close-map") as HTMLButtonElement;
const anchorBtn = document.getElementById("btn-anchor") as HTMLButtonElement;
const cameraBtn = document.getElementById("btn-camera") as HTMLButtonElement;
const alertBox = document.getElementById("alert-box")!;

const anchorPanel = document.getElementById("anchor-panel")!;
const chainSlider = document.getElementById("chain-slider") as HTMLInputElement;
const chainValEl = document.getElementById("chain-val")!;

const mapModal = document.getElementById("map-modal")!;
const minimapCanvas = document.getElementById("minimap") as HTMLCanvasElement;
const minimapCtx = minimapCanvas.getContext("2d")!;
const fullMapCanvas = document.getElementById("full-map") as HTMLCanvasElement;
const fullMapCtx = fullMapCanvas.getContext("2d")!;

const joystickBase = document.getElementById("joystick-base")!;
const joystickKnob = document.getElementById("joystick-knob")!;
const throttleSlider = document.getElementById("throttle-slider") as HTMLInputElement;

// --- Babylon.js Motor & Sahne ---
const engine = new Engine(canvas, true, { preserveDrawingBuffer: false, stencil: false });
const scene = new Scene(engine);
scene.clearColor = new Color4(0.38, 0.72, 0.96, 1.0);
scene.fogMode = Scene.FOGMODE_EXP2;
scene.fogColor = new Color3(0.55, 0.8, 0.96);
scene.fogDensity = 0.0018;

// --- Işıklar ---
const hemiLight = new HemisphericLight("hemi", new Vector3(0, 1, 0), scene);
hemiLight.intensity = 0.9;
hemiLight.groundColor = new Color3(0.12, 0.35, 0.55);

const sunLight = new DirectionalLight("sun", new Vector3(-0.5, -1, 0.4), scene);
sunLight.intensity = 1.15;
sunLight.position = new Vector3(100, 140, -60);

// --- Deniz Yüzeyi ---
const oceanSize = 1400;
const oceanSubdiv = 52;
const ocean = MeshBuilder.CreateGround(
  "ocean",
  { width: oceanSize, height: oceanSize, subdivisions: oceanSubdiv, updatable: true },
  scene
);
const oceanMat = new StandardMaterial("oceanMat", scene);
oceanMat.diffuseColor = new Color3(0.02, 0.42, 0.62); // Akdeniz turkuaz-lacivert
oceanMat.specularColor = new Color3(0.4, 0.65, 0.8);
oceanMat.specularPower = 36;
ocean.material = oceanMat;

const oceanPositions = ocean.getVerticesData(VertexBuffer.PositionKind)!;

// Rüzgâr & Dalga
let windAngle = Math.PI * 0.25; // Kuzeydoğu
let windKnots = 6;

function getWaveHeight(x: number, z: number, t: number): number {
  const amp = 0.75 + windKnots * 0.04;
  return (
    (Math.sin(x * 0.065 + t * 1.35) * 0.28 +
      Math.cos(z * 0.06 + t * 1.05) * 0.22 +
      Math.sin((x + z) * 0.045 + t * 0.8) * 0.14) *
    amp
  );
}

// --- Göcek & Fethiye Koyları, Adaları ve Harita Noktaları ---
interface CircleCollider {
  x: number;
  z: number;
  r: number;
}
interface BayPoint {
  name: string;
  x: number;
  z: number;
  kind: "bay" | "marina";
}

const colliders: CircleCollider[] = [];
const bays: BayPoint[] = [
  { name: "Göcek Marina", x: 18, z: -15, kind: "marina" },
  { name: "Bedri Rahmi Koyu", x: -115, z: 120, kind: "bay" },
  { name: "Sarsala Koyu", x: -185, z: 245, kind: "bay" },
  { name: "Yassıca Adaları", x: -35, z: 155, kind: "bay" },
  { name: "Fethiye Körfezi", x: 205, z: 135, kind: "bay" },
  { name: "Ece Saray Marina", x: 240, z: 190, kind: "marina" },
  { name: "Ölüdeniz", x: 280, z: -110, kind: "bay" },
];

let selectedTarget: BayPoint | null = bays[1]; // Varsayılan rota: Bedri Rahmi Koyu

function buildGocekFethiye() {
  const sandMat = new StandardMaterial("sandMat", scene);
  sandMat.diffuseColor = new Color3(0.88, 0.78, 0.56);

  const grassMat = new StandardMaterial("grassMat", scene);
  grassMat.diffuseColor = new Color3(0.22, 0.48, 0.24);

  const pineMat = new StandardMaterial("pineMat", scene);
  pineMat.diffuseColor = new Color3(0.14, 0.34, 0.16);

  const rockMat = new StandardMaterial("rockMat", scene);
  rockMat.diffuseColor = new Color3(0.52, 0.5, 0.47);

  const woodMat = new StandardMaterial("woodMat", scene);
  woodMat.diffuseColor = new Color3(0.48, 0.31, 0.18);

  const roofMat = new StandardMaterial("roofMat", scene);
  roofMat.diffuseColor = new Color3(0.76, 0.28, 0.22);

  const wallMat = new StandardMaterial("wallMat", scene);
  wallMat.diffuseColor = new Color3(0.95, 0.94, 0.9);

  function addIsland(name: string, x: number, z: number, radius: number, height: number, rocky = false) {
    const base = MeshBuilder.CreateCylinder(
      name + "_base",
      { diameterTop: radius * 1.55, diameterBottom: radius * 2, height: 3.5, tessellation: 18 },
      scene
    );
    base.position = new Vector3(x, 0.3, z);
    base.material = rocky ? rockMat : sandMat;

    const top = MeshBuilder.CreateCylinder(
      name + "_top",
      { diameterTop: radius * 0.55, diameterBottom: radius * 1.45, height, tessellation: 12 },
      scene
    );
    top.position = new Vector3(x, height / 2 + 1.2, z);
    top.material = rocky ? rockMat : grassMat;

    if (!rocky && radius > 14) {
      for (let i = 0; i < 4; i++) {
        const angle = (i / 4) * Math.PI * 2;
        const tree = MeshBuilder.CreateCylinder(
          name + "_tree" + i,
          { diameterTop: 0.4, diameterBottom: 4.5, height: 8, tessellation: 6 },
          scene
        );
        tree.position = new Vector3(
          x + Math.cos(angle) * (radius * 0.45),
          height * 0.5 + 4,
          z + Math.sin(angle) * (radius * 0.45)
        );
        tree.material = pineMat;
      }
    }
    colliders.push({ x, z, r: radius + 1.5 });
  }

  // Göcek Adası & Yassıca Adaları
  addIsland("GocekAdasi", 30, 110, 28, 16);
  addIsland("Yassica1", -45, 165, 15, 9);
  addIsland("Yassica2", -18, 178, 12, 7, true);
  addIsland("Yassica3", -62, 195, 10, 6);

  // Bedri Rahmi Koyu Çevresi
  addIsland("BedriRahmi1", -145, 110, 24, 18);
  addIsland("BedriRahmi2", -105, 165, 18, 14, true);

  // Sarsala Koyu Çevresi
  addIsland("SarsalaBati", -235, 250, 34, 24);
  addIsland("SarsalaDogu", -140, 275, 26, 18);

  // Fethiye Körfezi & Şövalye Adası
  addIsland("SovalyeAdasi", 185, 105, 22, 12);
  addIsland("FethiyeTepe", 290, 180, 42, 28);

  // Ölüdeniz Lagün Burnu
  addIsland("OludenizKiyi", 320, -135, 36, 22);
  addIsland("OludenizKayalik", 230, -85, 14, 11, true);

  // Göcek Marina İskelesi
  const dockMain = MeshBuilder.CreateBox("gocekDock", { width: 6, height: 1.2, depth: 44 }, scene);
  dockMain.position = new Vector3(32, 0.8, -12);
  dockMain.material = woodMat;

  const dockFinger1 = MeshBuilder.CreateBox("gocekFinger1", { width: 16, height: 1.1, depth: 3 }, scene);
  dockFinger1.position = new Vector3(22, 0.8, 4);
  dockFinger1.material = woodMat;

  const dockFinger2 = MeshBuilder.CreateBox("gocekFinger2", { width: 16, height: 1.1, depth: 3 }, scene);
  dockFinger2.position = new Vector3(22, 0.8, -14);
  dockFinger2.material = woodMat;

  // Marina Ofis Binası
  const office = MeshBuilder.CreateBox("marinaOffice", { width: 12, height: 6, depth: 10 }, scene);
  office.position = new Vector3(44, 3.2, -12);
  office.material = wallMat;

  const officeRoof = MeshBuilder.CreateCylinder("officeRoof", { diameterTop: 0, diameterBottom: 17, height: 4.5, tessellation: 4 }, scene);
  officeRoof.position = new Vector3(44, 8.2, -12);
  officeRoof.rotation.y = Math.PI / 4;
  officeRoof.material = roofMat;

  colliders.push({ x: 32, z: -26, r: 6 });
  colliders.push({ x: 32, z: -12, r: 6 });
  colliders.push({ x: 32, z: 2, r: 6 });
  colliders.push({ x: 44, z: -12, r: 9 });

  // Şamandıralar (Kanal girişi)
  const buoyGreenMat = new StandardMaterial("buoyGreen", scene);
  buoyGreenMat.diffuseColor = new Color3(0.1, 0.85, 0.35);
  const buoyRedMat = new StandardMaterial("buoyRed", scene);
  buoyRedMat.diffuseColor = new Color3(0.95, 0.2, 0.2);

  const buoyPositions = [
    { x: -12, z: 25, green: true },
    { x: 16, z: 25, green: false },
    { x: -24, z: 70, green: true },
    { x: 8, z: 70, green: false },
  ];
  buoyPositions.forEach((b, idx) => {
    const buoy = MeshBuilder.CreateCylinder("buoy" + idx, { diameterTop: 0.6, diameterBottom: 1.8, height: 3.2, tessellation: 8 }, scene);
    buoy.position = new Vector3(b.x, 1.2, b.z);
    buoy.material = b.green ? buoyGreenMat : buoyRedMat;
  });
}
buildGocekFethiye();

// --- Motoryat ---
const yachtRoot = new TransformNode("yachtRoot", scene);
yachtRoot.position = new Vector3(0, 0, -25);

const hullMat = new StandardMaterial("hullMat", scene);
hullMat.diffuseColor = new Color3(0.96, 0.97, 0.99);

const stripeMat = new StandardMaterial("stripeMat", scene);
stripeMat.diffuseColor = new Color3(0.04, 0.24, 0.56);

const glassMat = new StandardMaterial("glassMat", scene);
glassMat.diffuseColor = new Color3(0.08, 0.2, 0.32);
glassMat.alpha = 0.88;

const hull = MeshBuilder.CreateBox("hull", { width: 3.6, height: 1.5, depth: 9.2 }, scene);
hull.position = new Vector3(0, 0.45, 0);
hull.material = hullMat;
hull.parent = yachtRoot;

const bow = MeshBuilder.CreateCylinder("bow", { diameterTop: 0.4, diameterBottom: 3.6, height: 3.4, tessellation: 4 }, scene);
bow.rotation.x = Math.PI / 2;
bow.rotation.y = Math.PI / 4;
bow.scaling.y = 0.42;
bow.position = new Vector3(0, 0.48, 6.0);
bow.material = hullMat;
bow.parent = yachtRoot;

const stripe = MeshBuilder.CreateBox("stripe", { width: 3.7, height: 0.3, depth: 8.9 }, scene);
stripe.position = new Vector3(0, 0.72, 0);
stripe.material = stripeMat;
stripe.parent = yachtRoot;

const cabin = MeshBuilder.CreateBox("cabin", { width: 2.6, height: 1.35, depth: 4.5 }, scene);
cabin.position = new Vector3(0, 1.8, -0.4);
cabin.material = hullMat;
cabin.parent = yachtRoot;

const windshield = MeshBuilder.CreateBox("windshield", { width: 2.4, height: 0.75, depth: 1.1 }, scene);
windshield.position = new Vector3(0, 1.95, 2.05);
windshield.rotation.x = -0.35;
windshield.material = glassMat;
windshield.parent = yachtRoot;

const arch = MeshBuilder.CreateBox("arch", { width: 2.5, height: 0.85, depth: 0.45 }, scene);
arch.position = new Vector3(0, 2.75, -1.7);
arch.material = stripeMat;
arch.parent = yachtRoot;

// --- Tekne Arkası Beyaz Su İzi (Wake) ---
const wakePool: { mesh: Mesh; age: number; maxAge: number }[] = [];
const wakeMat = new StandardMaterial("wakeMat", scene);
wakeMat.diffuseColor = new Color3(0.95, 0.98, 1);
wakeMat.emissiveColor = new Color3(0.45, 0.65, 0.75);
wakeMat.alpha = 0.65;

let wakeTimer = 0;
function spawnWake(x: number, z: number, headingRad: number, spd: number) {
  const size = 1.4 + Math.min(Math.abs(spd) * 0.14, 2.0);
  const foam = MeshBuilder.CreateDisc("wake", { radius: size, tessellation: 10 }, scene);
  foam.rotation.x = Math.PI / 2;
  foam.position = new Vector3(x - Math.sin(headingRad) * 5.2, 0.12, z - Math.cos(headingRad) * 5.2);
  foam.material = wakeMat;
  wakePool.push({ mesh: foam, age: 0, maxAge: 1.8 });
}

// --- Kameralar ---
const camera = new ArcRotateCamera("followCam", -Math.PI / 2, 1.18, 22, yachtRoot.position.clone(), scene);
camera.lowerRadiusLimit = 8;
camera.upperRadiusLimit = 65;
camera.lowerBetaLimit = 0.35;
camera.upperBetaLimit = 1.48;
camera.attachControl(canvas, true);

let cameraMode = 0;
cameraBtn.addEventListener("click", () => {
  cameraMode = (cameraMode + 1) % 3;
  if (cameraMode === 0) {
    camera.radius = 22;
    camera.beta = 1.18;
  } else if (cameraMode === 1) {
    camera.radius = 44;
    camera.beta = 0.6;
  } else {
    camera.radius = 11;
    camera.beta = 1.32;
  }
});

// --- Gündüz / Gün Batımı / Gece ---
let timeMode = 0; // 0: Gündüz, 1: Gün Batımı, 2: Gece
timeBtn.addEventListener("click", () => {
  timeMode = (timeMode + 1) % 3;
  if (timeMode === 0) {
    timeBtn.textContent = "☀️ GÜNDÜZ";
    scene.clearColor = new Color4(0.38, 0.72, 0.96, 1.0);
    scene.fogColor = new Color3(0.55, 0.8, 0.96);
    hemiLight.intensity = 0.9;
    sunLight.intensity = 1.15;
    sunLight.diffuse = new Color3(1, 0.98, 0.92);
    oceanMat.diffuseColor = new Color3(0.02, 0.42, 0.62);
    windKnots = 6;
  } else if (timeMode === 1) {
    timeBtn.textContent = "🌅 GÜN BATIMI";
    scene.clearColor = new Color4(0.86, 0.45, 0.28, 1.0);
    scene.fogColor = new Color3(0.82, 0.48, 0.32);
    hemiLight.intensity = 0.55;
    sunLight.intensity = 0.95;
    sunLight.diffuse = new Color3(1, 0.6, 0.35);
    oceanMat.diffuseColor = new Color3(0.08, 0.26, 0.42);
    windKnots = 10;
  } else {
    timeBtn.textContent = "🌙 GECE";
    scene.clearColor = new Color4(0.04, 0.08, 0.16, 1.0);
    scene.fogColor = new Color3(0.05, 0.1, 0.2);
    hemiLight.intensity = 0.28;
    sunLight.intensity = 0.3;
    sunLight.diffuse = new Color3(0.65, 0.75, 1.0);
    oceanMat.diffuseColor = new Color3(0.01, 0.14, 0.26);
    windKnots = 14;
  }
  windEl.innerHTML = `${windKnots} <small>KT KD</small>`;
});

// --- Harita Aç/Kapat ve Rota Seçimi ---
function openMap() {
  mapModal.classList.remove("hidden");
  drawFullMap();
}
function closeMap() {
  mapModal.classList.add("hidden");
}
mapBtn.addEventListener("click", openMap);
minimapCanvas.addEventListener("click", openMap);
closeMapBtn.addEventListener("click", closeMap);

const worldMinX = -280;
const worldMaxX = 360;
const worldMinZ = -180;
const worldMaxZ = 320;

function toMapCoord(x: number, z: number, w: number, h: number) {
  const mx = ((x - worldMinX) / (worldMaxX - worldMinX)) * w;
  const my = h - ((z - worldMinZ) / (worldMaxZ - worldMinZ)) * h;
  return { mx, my };
}

function drawFullMap() {
  const w = fullMapCanvas.width;
  const h = fullMapCanvas.height;
  fullMapCtx.clearRect(0, 0, w, h);
  fullMapCtx.fillStyle = "#0b3354";
  fullMapCtx.fillRect(0, 0, w, h);

  // Adalar / engeller
  fullMapCtx.fillStyle = "#3f6a46";
  for (const c of colliders) {
    const p = toMapCoord(c.x, c.z, w, h);
    fullMapCtx.beginPath();
    fullMapCtx.arc(p.mx, p.my, Math.max(4, (c.r / (worldMaxX - worldMinX)) * w), 0, Math.PI * 2);
    fullMapCtx.fill();
  }

  // Rota çizgisi
  const yp = toMapCoord(yachtRoot.position.x, yachtRoot.position.z, w, h);
  if (selectedTarget) {
    const tp = toMapCoord(selectedTarget.x, selectedTarget.z, w, h);
    fullMapCtx.strokeStyle = "#4ade80";
    fullMapCtx.lineWidth = 2;
    fullMapCtx.setLineDash([6, 5]);
    fullMapCtx.beginPath();
    fullMapCtx.moveTo(yp.mx, yp.my);
    fullMapCtx.lineTo(tp.mx, tp.my);
    fullMapCtx.stroke();
    fullMapCtx.setLineDash([]);
  }

  // Koylar
  fullMapCtx.font = "bold 11px system-ui";
  for (const b of bays) {
    const p = toMapCoord(b.x, b.z, w, h);
    fullMapCtx.fillStyle = selectedTarget?.name === b.name ? "#4ade80" : "#fbbf24";
    fullMapCtx.beginPath();
    fullMapCtx.arc(p.mx, p.my, 5, 0, Math.PI * 2);
    fullMapCtx.fill();
    fullMapCtx.fillStyle = "#e0f2fe";
    fullMapCtx.fillText(b.name, p.mx + 8, p.my + 4);
  }

  // Yat
  fullMapCtx.fillStyle = "#38bdf8";
  fullMapCtx.beginPath();
  fullMapCtx.arc(yp.mx, yp.my, 6, 0, Math.PI * 2);
  fullMapCtx.fill();
}

fullMapCanvas.addEventListener("click", (e) => {
  const rect = fullMapCanvas.getBoundingClientRect();
  const cx = ((e.clientX - rect.left) / rect.width) * fullMapCanvas.width;
  const cy = ((e.clientY - rect.top) / rect.height) * fullMapCanvas.height;

  let closest: BayPoint | null = null;
  let bestDist = 45;
  for (const b of bays) {
    const p = toMapCoord(b.x, b.z, fullMapCanvas.width, fullMapCanvas.height);
    const d = Math.hypot(p.mx - cx, p.my - cy);
    if (d < bestDist) {
      bestDist = d;
      closest = b;
    }
  }
  if (closest) {
    selectedTarget = closest;
    showAlert(`Rota: ${closest.name}`);
    drawFullMap();
  }
});

function drawMinimap() {
  const w = minimapCanvas.width;
  const h = minimapCanvas.height;
  minimapCtx.clearRect(0, 0, w, h);
  minimapCtx.fillStyle = "rgba(8, 36, 62, 0.9)";
  minimapCtx.fillRect(0, 0, w, h);

  // Yakın adalar
  minimapCtx.fillStyle = "#4d7c54";
  for (const c of colliders) {
    const dx = (c.x - yachtRoot.position.x) * 0.28;
    const dz = (c.z - yachtRoot.position.z) * 0.28;
    minimapCtx.beginPath();
    minimapCtx.arc(w / 2 + dx, h / 2 - dz, Math.max(2, c.r * 0.28), 0, Math.PI * 2);
    minimapCtx.fill();
  }

  // Hedef yönü
  if (selectedTarget) {
    const dx = (selectedTarget.x - yachtRoot.position.x) * 0.28;
    const dz = (selectedTarget.z - yachtRoot.position.z) * 0.28;
    minimapCtx.strokeStyle = "#4ade80";
    minimapCtx.lineWidth = 1.5;
    minimapCtx.beginPath();
    minimapCtx.moveTo(w / 2, h / 2);
    minimapCtx.lineTo(w / 2 + dx, h / 2 - dz);
    minimapCtx.stroke();
  }

  // Yat merkezi
  minimapCtx.fillStyle = "#38bdf8";
  minimapCtx.beginPath();
  minimapCtx.arc(w / 2, h / 2, 4, 0, Math.PI * 2);
  minimapCtx.fill();
}

// --- Fizik ve Kontrol Değişkenleri ---
let speed = 0;
let heading = 0;
let throttleInput = 0;
let steerInput = 0;
let anchored = false;
let anchorPos = new Vector3();
let chainLength = 30;

const maxForwardSpeed = 17;
const maxReverseSpeed = -6.5;
const acceleration = 5.4;
const drag = 0.82;
const yachtRadius = 3.4;

let alertTimer = 0;
function showAlert(msg: string) {
  alertBox.textContent = msg;
  alertBox.classList.remove("hidden");
  alertTimer = 1.8;
}

chainSlider.addEventListener("input", () => {
  chainLength = parseInt(chainSlider.value, 10);
  chainValEl.textContent = `${chainLength}m`;
});

anchorBtn.addEventListener("click", () => {
  anchored = !anchored;
  if (anchored) {
    anchorPos.copyFrom(yachtRoot.position);
    anchorBtn.textContent = "⚓ DEMİR KALDIR";
    anchorBtn.classList.add("active");
    anchorPanel.classList.remove("hidden");
    throttleInput = 0;
    throttleSlider.value = "0";
    showAlert("Demir atıldı!");
  } else {
    anchorBtn.textContent = "⚓ DEMİR AT";
    anchorBtn.classList.remove("active");
    anchorPanel.classList.add("hidden");
    showAlert("Demir kaldırıldı.");
  }
});

throttleSlider.addEventListener("input", () => {
  if (anchored) {
    throttleSlider.value = "0";
    throttleInput = 0;
    showAlert("Önce demiri kaldır!");
    return;
  }
  throttleInput = parseFloat(throttleSlider.value) / 100;
});

// --- Dümen Joystick ---
let joyActive = false;
let joyPointerId: number | null = null;
const maxJoyDist = 36;

function updateJoystick(clientX: number, clientY: number) {
  const rect = joystickBase.getBoundingClientRect();
  let dx = clientX - (rect.left + rect.width / 2);
  const dy = clientY - (rect.top + rect.height / 2);
  const dist = Math.hypot(dx, dy);
  if (dist > maxJoyDist) dx = (dx / dist) * maxJoyDist;
  const clampedY = Math.max(-14, Math.min(14, dy));
  joystickKnob.style.transform = `translate(${dx}px, ${clampedY}px)`;
  steerInput = dx / maxJoyDist;
}

function resetJoystick() {
  joyActive = false;
  joyPointerId = null;
  steerInput = 0;
  joystickKnob.style.transform = "translate(0px, 0px)";
}

joystickBase.addEventListener("pointerdown", (e) => {
  joyActive = true;
  joyPointerId = e.pointerId;
  joystickBase.setPointerCapture(e.pointerId);
  updateJoystick(e.clientX, e.clientY);
});
joystickBase.addEventListener("pointermove", (e) => {
  if (!joyActive || e.pointerId !== joyPointerId) return;
  updateJoystick(e.clientX, e.clientY);
});
joystickBase.addEventListener("pointerup", (e) => {
  if (e.pointerId === joyPointerId) resetJoystick();
});
joystickBase.addEventListener("pointercancel", resetJoystick);

// --- Klavye Kontrolleri ---
const keys: Record<string, boolean> = {};
window.addEventListener("keydown", (e) => {
  keys[e.code] = true;
});
window.addEventListener("keyup", (e) => {
  keys[e.code] = false;
});

function getDirectionLabel(deg: number): string {
  const dirs = ["K", "KD", "D", "GD", "G", "GB", "B", "KB"];
  return dirs[Math.round(deg / 45) % 8];
}

// --- Ana Oyun Döngüsü ---
let elapsed = 0;

scene.onBeforeRenderObservable.add(() => {
  const dt = Math.min(engine.getDeltaTime() / 1000, 0.05);
  elapsed += dt;

  if (alertTimer > 0) {
    alertTimer -= dt;
    if (alertTimer <= 0) alertBox.classList.add("hidden");
  }

  let keyThrottle = 0;
  if (keys["KeyW"] || keys["ArrowUp"]) keyThrottle += 1;
  if (keys["KeyS"] || keys["ArrowDown"]) keyThrottle -= 1;

  let keySteer = 0;
  if (keys["KeyA"] || keys["ArrowLeft"]) keySteer -= 1;
  if (keys["KeyD"] || keys["ArrowRight"]) keySteer += 1;

  const activeThrottle = keyThrottle !== 0 ? keyThrottle : throttleInput;
  const activeSteer = keySteer !== 0 ? keySteer : steerInput;

  // Rüzgâr etkisi
  const windPush = (windKnots / 30) * 0.4;

  if (anchored) {
    speed *= Math.max(0, 1 - 2.5 * dt);
    const maxDrift = (chainLength / 60) * 2.2;
    yachtRoot.position.x = anchorPos.x + Math.sin(elapsed * 0.55) * maxDrift;
    yachtRoot.position.z = anchorPos.z + Math.cos(elapsed * 0.42) * maxDrift;
  } else {
    if (activeThrottle > 0) {
      speed += activeThrottle * acceleration * dt;
    } else if (activeThrottle < 0) {
      speed += activeThrottle * acceleration * 0.72 * dt;
    } else {
      speed *= Math.max(0, 1 - drag * dt);
      if (Math.abs(speed) < 0.04) speed = 0;
    }

    speed = Math.max(maxReverseSpeed, Math.min(maxForwardSpeed, speed));

    const speedFactor = Math.min(Math.abs(speed) / 4.8, 1);
    const reverseFlip = speed >= 0 ? 1 : -1;
    // Yüksek hızda daha geniş dönüş hissi
    const highSpeedDamp = 1 - Math.min(Math.abs(speed) / 28, 0.35);
    const turnRate = 1.05 * speedFactor * reverseFlip * highSpeedDamp;
    heading += activeSteer * turnRate * dt;

    const prevX = yachtRoot.position.x;
    const prevZ = yachtRoot.position.z;
    yachtRoot.position.x += (Math.sin(heading) * speed + Math.sin(windAngle) * windPush) * dt;
    yachtRoot.position.z += (Math.cos(heading) * speed + Math.cos(windAngle) * windPush) * dt;

    // Çarpışma kontrolü
    for (const c of colliders) {
      const dist = Math.hypot(yachtRoot.position.x - c.x, yachtRoot.position.z - c.z);
      if (dist < c.r + yachtRadius) {
        yachtRoot.position.x = prevX;
        yachtRoot.position.z = prevZ;
        speed *= -0.35;
        showAlert("Karaya / iskeleye temas!");
        break;
      }
    }
  }

  // Su izi üretimi
  if (Math.abs(speed) > 1.2) {
    wakeTimer += dt;
    if (wakeTimer > 0.14) {
      wakeTimer = 0;
      spawnWake(yachtRoot.position.x, yachtRoot.position.z, heading, speed);
    }
  }
  for (let i = wakePool.length - 1; i >= 0; i--) {
    const w = wakePool[i];
    w.age += dt;
    const ratio = w.age / w.maxAge;
    w.mesh.scaling.setAll(1 + ratio * 1.4);
    if (ratio >= 1) {
      w.mesh.dispose();
      wakePool.splice(i, 1);
    }
  }

  // Dalga hareketi
  const waveY = getWaveHeight(yachtRoot.position.x, yachtRoot.position.z, elapsed);
  const waveFront = getWaveHeight(
    yachtRoot.position.x + Math.sin(heading) * 3.2,
    yachtRoot.position.z + Math.cos(heading) * 3.2,
    elapsed
  );
  const waveRight = getWaveHeight(
    yachtRoot.position.x + Math.cos(heading) * 1.8,
    yachtRoot.position.z - Math.sin(heading) * 1.8,
    elapsed
  );

  yachtRoot.position.y = waveY - 0.15;
  yachtRoot.rotation.y = heading;
  yachtRoot.rotation.x = (waveY - waveFront) * 0.16;
  yachtRoot.rotation.z = (waveRight - waveY) * 0.22 - activeSteer * Math.min(Math.abs(speed) / 16, 1) * 0.12;

  for (let i = 0; i < oceanPositions.length; i += 3) {
    oceanPositions[i + 1] = getWaveHeight(oceanPositions[i], oceanPositions[i + 2], elapsed);
  }
  ocean.updateVerticesData(VertexBuffer.PositionKind, oceanPositions);

  // Kamera
  camera.target.copyFrom(yachtRoot.position);
  if (cameraMode === 0) {
    const desiredAlpha = -heading - Math.PI / 2;
    camera.alpha += (desiredAlpha - camera.alpha) * Math.min(1, dt * 3.5);
  }

  // Derinlik hesabı (en yakın adaya mesafeye göre)
  let minEdgeDist = 120;
  for (const c of colliders) {
    const d = Math.hypot(yachtRoot.position.x - c.x, yachtRoot.position.z - c.z) - c.r;
    if (d < minEdgeDist) minEdgeDist = d;
  }
  const depth = Math.max(2.2, Math.min(48, minEdgeDist * 0.48 + 3.2));
  depthEl.innerHTML = `${depth.toFixed(1)} <small>m</small>`;

  // En yakın koy adı
  let nearestBay = "GÖCEK KÖRFEZİ";
  let bestBayDist = 9999;
  for (const b of bays) {
    const d = Math.hypot(yachtRoot.position.x - b.x, yachtRoot.position.z - b.z);
    if (d < bestBayDist) {
      bestBayDist = d;
      nearestBay = b.name.toUpperCase();
    }
  }
  zoneLabelEl.textContent = nearestBay;

  // HUD
  const knots = Math.abs(speed) * 1.1;
  speedEl.innerHTML = `${knots.toFixed(1)} <small>KT</small>`;

  if (anchored) {
    gearEl.textContent = "P";
    gearEl.className = "value gear-n";
  } else if (speed > 0.2) {
    gearEl.textContent = "F";
    gearEl.className = "value gear-f";
  } else if (speed < -0.2) {
    gearEl.textContent = "R";
    gearEl.className = "value gear-r";
  } else {
    gearEl.textContent = "N";
    gearEl.className = "value gear-n";
  }

  const deg = ((heading * 180) / Math.PI + 360) % 360;
  compassEl.textContent = `${deg.toFixed(0).padStart(3, "0")}° ${getDirectionLabel(deg)}`;

  drawMinimap();
});

engine.runRenderLoop(() => {
  scene.render();
});

window.addEventListener("resize", () => {
  engine.resize();
});
