import "./style.css";
import {
  Engine,
  Scene,
  Vector3,
  HemisphericLight,
  DirectionalLight,
  MeshBuilder,
  PBRMaterial,
  StandardMaterial,
  Color3,
  Color4,
  TransformNode,
  ArcRotateCamera,
  VertexBuffer,
  Mesh,
  DynamicTexture,
  Texture,
  PointLight,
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

// --- Üst Görev & Mod Çubuğu (HTML'e dokunmadan dinamik eklenir) ---
const modeBar = document.createElement("div");
modeBar.style.cssText =
  "position:fixed;top:58px;left:50%;transform:translateX(-50%);z-index:20;display:flex;gap:8px;align-items:center;background:rgba(10,25,41,0.72);backdrop-filter:blur(8px);padding:6px 12px;border-radius:999px;border:1px solid rgba(255,255,255,0.18);color:#fff;font:600 12px system-ui;";
const modeBtn = document.createElement("button");
modeBtn.textContent = "🧭 Mod: Serbest";
modeBtn.style.cssText =
  "background:#0ea5e9;color:#fff;border:none;border-radius:999px;padding:4px 10px;font:700 11px system-ui;cursor:pointer;";
const missionText = document.createElement("span");
missionText.textContent = "İstediğin koya yelken aç";
modeBar.appendChild(modeBtn);
modeBar.appendChild(missionText);
document.body.appendChild(modeBar);

// --- Kaloma (Önerilen Zincir) Göstergesi ---
const kalomaHint = document.createElement("div");
kalomaHint.style.cssText = "margin-top:6px;font:600 11px system-ui;color:#38bdf8;text-align:center;";
anchorPanel.appendChild(kalomaHint);

// --- Babylon.js Motor & Sahne ---
const engine = new Engine(canvas, true, {
  preserveDrawingBuffer: false,
  stencil: false,
  powerPreference: "high-performance",
});
const scene = new Scene(engine);
scene.clearColor = new Color4(0.52, 0.78, 0.95, 1.0);
scene.fogMode = Scene.FOGMODE_EXP2;
scene.fogColor = new Color3(0.68, 0.85, 0.96);
scene.fogDensity = 0.0012;
scene.ambientColor = new Color3(0.3, 0.4, 0.5);

// --- Işıklandırma ---
const hemiLight = new HemisphericLight("hemi", new Vector3(0, 1, 0), scene);
hemiLight.intensity = 1.1;
hemiLight.diffuse = new Color3(0.98, 0.99, 1.0);
hemiLight.groundColor = new Color3(0.18, 0.44, 0.6);

const sunLight = new DirectionalLight("sun", new Vector3(-0.55, -0.78, 0.48), scene);
sunLight.intensity = 2.1;
sunLight.diffuse = new Color3(1.0, 0.96, 0.9);
sunLight.position = new Vector3(140, 200, -110);

// --- Prosedürel Dokular ---
function createSkyTexture(): DynamicTexture {
  const tex = new DynamicTexture("skyTex", { width: 512, height: 256 }, scene, false);
  const ctx = tex.getContext() as CanvasRenderingContext2D;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, "#1565c0");
  grad.addColorStop(0.4, "#4fa8f0");
  grad.addColorStop(0.74, "#c5e8fa");
  grad.addColorStop(1.0, "#fef7e6");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  ctx.fillStyle = "rgba(255, 255, 255, 0.32)";
  for (let i = 0; i < 20; i++) {
    ctx.beginPath();
    ctx.ellipse(
      Math.random() * 512,
      46 + Math.random() * 90,
      28 + Math.random() * 48,
      5 + Math.random() * 8,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
  tex.update();
  return tex;
}

function createWaterTexture(): DynamicTexture {
  const tex = new DynamicTexture("waterTex", { width: 256, height: 256 }, scene, true);
  const ctx = tex.getContext() as CanvasRenderingContext2D;
  ctx.fillStyle = "#0a6f94";
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = i % 2 === 0 ? "rgba(125, 211, 252, 0.2)" : "rgba(6, 68, 102, 0.24)";
    ctx.beginPath();
    ctx.ellipse(
      Math.random() * 256,
      Math.random() * 256,
      16 + Math.random() * 34,
      2.5 + Math.random() * 4.5,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
  tex.update();
  tex.wrapU = Texture.WRAP_ADDRESSMODE;
  tex.wrapV = Texture.WRAP_ADDRESSMODE;
  tex.uScale = 24;
  tex.vScale = 24;
  return tex;
}

function createTeakTexture(): DynamicTexture {
  const tex = new DynamicTexture("teakTex", { width: 256, height: 256 }, scene, true);
  const ctx = tex.getContext() as CanvasRenderingContext2D;
  ctx.fillStyle = "#b88454";
  ctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 16) {
    ctx.fillStyle = x % 32 === 0 ? "#a97647" : "#c59363";
    ctx.fillRect(x, 0, 14, 256);
    ctx.fillStyle = "#2d1d12";
    ctx.fillRect(x + 14, 0, 2, 256);
  }
  tex.update();
  return tex;
}

function createIslandTexture(baseHex: string, spotHex: string): DynamicTexture {
  const tex = new DynamicTexture("islandTex_" + baseHex, { width: 256, height: 256 }, scene, true);
  const ctx = tex.getContext() as CanvasRenderingContext2D;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 180; i++) {
    ctx.fillStyle = spotHex;
    ctx.globalAlpha = 0.18 + Math.random() * 0.22;
    ctx.beginPath();
    ctx.arc(Math.random() * 256, Math.random() * 256, 5 + Math.random() * 14, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  tex.update();
  return tex;
}

// --- Gökyüzü Kubbesi ve Güneş ---
const skyDome = MeshBuilder.CreateSphere(
  "skyDome",
  { diameter: 1800, segments: 24, sideOrientation: Mesh.BACKSIDE },
  scene
);
const skyMat = new StandardMaterial("skyMat", scene);
skyMat.emissiveTexture = createSkyTexture();
skyMat.disableLighting = true;
skyDome.material = skyMat;

const sunDisc = MeshBuilder.CreateSphere("sunDisc", { diameter: 38, segments: 12 }, scene);
sunDisc.position = new Vector3(360, 250, 480);
const sunDiscMat = new StandardMaterial("sunDiscMat", scene);
sunDiscMat.emissiveColor = new Color3(1.0, 0.96, 0.8);
sunDiscMat.disableLighting = true;
sunDisc.material = sunDiscMat;

// --- Deniz ---
const oceanSize = 1400;
const oceanSubdiv = 56;
const ocean = MeshBuilder.CreateGround(
  "ocean",
  { width: oceanSize, height: oceanSize, subdivisions: oceanSubdiv, updatable: true },
  scene
);
const waterTex = createWaterTexture();
const oceanMat = new PBRMaterial("oceanMat", scene);
oceanMat.albedoColor = new Color3(0.04, 0.5, 0.68);
oceanMat.albedoTexture = waterTex;
oceanMat.metallic = 0.22;
oceanMat.roughness = 0.15;
oceanMat.environmentIntensity = 1.2;
ocean.material = oceanMat;

const oceanPositions = ocean.getVerticesData(VertexBuffer.PositionKind)!;

// Rüzgâr & Dalga
let windAngle = Math.PI * 0.25;
let windKnots = 6;
let currentDepth = 12;

function getWaveHeight(x: number, z: number, t: number): number {
  const amp = 0.52 + windKnots * 0.032;
  return (
    (Math.sin(x * 0.065 + t * 1.35) * 0.26 +
      Math.cos(z * 0.06 + t * 1.05) * 0.2 +
      Math.sin((x + z) * 0.045 + t * 0.8) * 0.12) *
    amp
  );
}

// --- Göcek & Fethiye Koyları ---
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

let selectedTarget: BayPoint | null = bays[1];
let guestMode = false;
let missionStage: "pickup" | "dropoff" = "pickup";
let missionScore = 0;

function pickNextMission() {
  const target = bays[Math.floor(Math.random() * bays.length)];
  selectedTarget = target;
  if (missionStage === "pickup") {
    missionText.textContent = `Misafir al: ${target.name} (${missionScore} puan)`;
  } else {
    missionText.textContent = `Misafir bırak: ${target.name} (${missionScore} puan)`;
  }
}

modeBtn.addEventListener("click", () => {
  guestMode = !guestMode;
  if (guestMode) {
    modeBtn.textContent = "👥 Mod: Misafir";
    modeBtn.style.background = "#10b981";
    missionStage = "pickup";
    pickNextMission();
    showAlert("Misafir Alma Modu başladı!");
  } else {
    modeBtn.textContent = "🧭 Mod: Serbest";
    modeBtn.style.background = "#0ea5e9";
    missionText.textContent = "İstediğin koya yelken aç";
    showAlert("Serbest Mod aktif.");
  }
});

function buildGocekFethiye() {
  const sandMat = new PBRMaterial("sandMat", scene);
  sandMat.albedoTexture = createIslandTexture("#e6d5b8", "#d4be98");
  sandMat.roughness = 0.9;

  const grassMat = new PBRMaterial("grassMat", scene);
  grassMat.albedoTexture = createIslandTexture("#4e8a4a", "#3c6f39");
  grassMat.roughness = 0.88;

  const rockMat = new PBRMaterial("rockMat", scene);
  rockMat.albedoTexture = createIslandTexture("#8b8379", "#69625a");
  rockMat.roughness = 0.86;

  const pineMat = new PBRMaterial("pineMat", scene);
  pineMat.albedoColor = new Color3(0.14, 0.36, 0.17);
  pineMat.roughness = 0.86;

  const trunkMat = new PBRMaterial("trunkMat", scene);
  trunkMat.albedoColor = new Color3(0.38, 0.25, 0.16);
  trunkMat.roughness = 0.92;

  const woodMat = new PBRMaterial("woodMat", scene);
  woodMat.albedoTexture = createTeakTexture();
  woodMat.roughness = 0.65;

  const roofMat = new PBRMaterial("roofMat", scene);
  roofMat.albedoColor = new Color3(0.8, 0.32, 0.24);
  roofMat.roughness = 0.78;

  const wallMat = new PBRMaterial("wallMat", scene);
  wallMat.albedoColor = new Color3(0.96, 0.95, 0.91);
  wallMat.roughness = 0.76;

  function addPineTree(x: number, y: number, z: number, scale: number) {
    const trunk = MeshBuilder.CreateCylinder(
      "trunk",
      { diameter: 0.65 * scale, height: 3.4 * scale, tessellation: 8 },
      scene
    );
    trunk.position = new Vector3(x, y + 1.4 * scale, z);
    trunk.material = trunkMat;

    const c1 = MeshBuilder.CreateCylinder(
      "c1",
      { diameterTop: 0.35, diameterBottom: 4.5 * scale, height: 4.4 * scale, tessellation: 8 },
      scene
    );
    c1.position = new Vector3(x, y + 4.3 * scale, z);
    c1.material = pineMat;

    const c2 = MeshBuilder.CreateCylinder(
      "c2",
      { diameterTop: 0.25, diameterBottom: 3.1 * scale, height: 3.6 * scale, tessellation: 8 },
      scene
    );
    c2.position = new Vector3(x, y + 6.9 * scale, z);
    c2.material = pineMat;
  }

  function addIsland(name: string, x: number, z: number, radius: number, height: number, rocky = false) {
    const shallow = MeshBuilder.CreateDisc(name + "_shallow", { radius: radius * 1.46, tessellation: 24 }, scene);
    shallow.rotation.x = Math.PI / 2;
    shallow.position = new Vector3(x, 0.05, z);
    const shMat = new StandardMaterial(name + "_shMat", scene);
    shMat.diffuseColor = new Color3(0.18, 0.84, 0.82);
    shMat.emissiveColor = new Color3(0.08, 0.34, 0.38);
    shMat.alpha = 0.44;
    shallow.material = shMat;

    const base = MeshBuilder.CreateCylinder(
      name + "_base",
      { diameterTop: radius * 1.6, diameterBottom: radius * 2.1, height: 3.0, tessellation: 24 },
      scene
    );
    base.position = new Vector3(x, 0.15, z);
    base.material = rocky ? rockMat : sandMat;

    const top = MeshBuilder.CreateSphere(
      name + "_hill",
      { diameterX: radius * 1.56, diameterY: height * 1.4, diameterZ: radius * 1.56, segments: 14 },
      scene
    );
    top.position = new Vector3(x, 1.0, z);
    top.material = rocky ? rockMat : grassMat;

    if (!rocky && radius > 12) {
      const count = Math.min(7, Math.floor(radius / 5));
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + 0.4;
        const dist = radius * (0.28 + (i % 2) * 0.22);
        addPineTree(
          x + Math.cos(angle) * dist,
          height * 0.36,
          z + Math.sin(angle) * dist,
          0.9 + (i % 3) * 0.18
        );
      }
    }
    colliders.push({ x, z, r: radius + 1.5 });
  }

  addIsland("GocekAdasi", 30, 110, 28, 18);
  addIsland("Yassica1", -45, 165, 15, 10);
  addIsland("Yassica2", -18, 178, 12, 8, true);
  addIsland("Yassica3", -62, 195, 11, 7);

  addIsland("BedriRahmi1", -145, 110, 26, 22);
  addIsland("BedriRahmi2", -105, 165, 19, 15, true);

  addIsland("SarsalaBati", -235, 250, 36, 26);
  addIsland("SarsalaDogu", -140, 275, 28, 20);

  addIsland("SovalyeAdasi", 185, 105, 23, 13);
  addIsland("FethiyeTepe", 290, 180, 44, 30);

  addIsland("OludenizKiyi", 320, -135, 38, 24);
  addIsland("OludenizKayalik", 230, -85, 15, 12, true);

  const dockMain = MeshBuilder.CreateBox("gocekDock", { width: 6, height: 1.2, depth: 46 }, scene);
  dockMain.position = new Vector3(32, 0.8, -12);
  dockMain.material = woodMat;

  const dockFinger1 = MeshBuilder.CreateBox("gocekFinger1", { width: 16, height: 1.0, depth: 3 }, scene);
  dockFinger1.position = new Vector3(22, 0.8, 4);
  dockFinger1.material = woodMat;

  const dockFinger2 = MeshBuilder.CreateBox("gocekFinger2", { width: 16, height: 1.0, depth: 3 }, scene);
  dockFinger2.position = new Vector3(22, 0.8, -14);
  dockFinger2.material = woodMat;

  const office = MeshBuilder.CreateBox("marinaOffice", { width: 12, height: 6.5, depth: 10 }, scene);
  office.position = new Vector3(44, 3.4, -12);
  office.material = wallMat;

  const officeRoof = MeshBuilder.CreateCylinder(
    "officeRoof",
    { diameterTop: 0, diameterBottom: 17, height: 4.5, tessellation: 4 },
    scene
  );
  officeRoof.position = new Vector3(44, 8.8, -12);
  officeRoof.rotation.y = Math.PI / 4;
  officeRoof.material = roofMat;

  colliders.push({ x: 32, z: -26, r: 6 });
  colliders.push({ x: 32, z: -12, r: 6 });
  colliders.push({ x: 32, z: 2, r: 6 });
  colliders.push({ x: 44, z: -12, r: 9 });
}
buildGocekFethiye();

// --- Keskin & Şık Hatlı Lüks Motoryat (PBR) ---
const yachtRoot = new TransformNode("yachtRoot", scene);
yachtRoot.position = new Vector3(0, 0, -25);

const hullMat = new PBRMaterial("hullMat", scene);
hullMat.albedoColor = new Color3(0.97, 0.98, 1.0);
hullMat.metallic = 0.08;
hullMat.roughness = 0.16;

const stripeMat = new PBRMaterial("stripeMat", scene);
stripeMat.albedoColor = new Color3(0.04, 0.19, 0.44);
stripeMat.metallic = 0.25;
stripeMat.roughness = 0.2;

const teakMat = new PBRMaterial("teakMat", scene);
teakMat.albedoTexture = createTeakTexture();
teakMat.roughness = 0.54;

const chromeMat = new PBRMaterial("chromeMat", scene);
chromeMat.albedoColor = new Color3(0.9, 0.92, 0.96);
chromeMat.metallic = 0.95;
chromeMat.roughness = 0.1;

const glassMat = new PBRMaterial("glassMat", scene);
glassMat.albedoColor = new Color3(0.05, 0.18, 0.28);
glassMat.metallic = 0.4;
glassMat.roughness = 0.06;
glassMat.alpha = 0.85;

const cushionMat = new PBRMaterial("cushionMat", scene);
cushionMat.albedoColor = new Color3(0.94, 0.91, 0.85);
cushionMat.roughness = 0.84;

// Yüzme platformu
const platform = MeshBuilder.CreateBox("platform", { width: 3.9, height: 0.26, depth: 1.9 }, scene);
platform.position = new Vector3(0, 0.18, -5.2);
platform.material = teakMat;
platform.parent = yachtRoot;

// Ana gövde
const hull = MeshBuilder.CreateBox("hull", { width: 3.9, height: 1.45, depth: 9.2 }, scene);
hull.position = new Vector3(0, 0.55, 0);
hull.material = hullMat;
hull.parent = yachtRoot;

// Lacivert gövde şeridi
const hullStripe = MeshBuilder.CreateBox("hullStripe", { width: 3.98, height: 0.24, depth: 9.1 }, scene);
hullStripe.position = new Vector3(0, 0.86, 0);
hullStripe.material = stripeMat;
hullStripe.parent = yachtRoot;

// Sivri burun (pruva)
const bow = MeshBuilder.CreateCylinder(
  "bow",
  { diameterTop: 0.25, diameterBottom: 3.9, height: 4.2, tessellation: 6 },
  scene
);
bow.rotation.x = Math.PI / 2;
bow.scaling.y = 0.37;
bow.position = new Vector3(0, 0.56, 6.6);
bow.material = hullMat;
bow.parent = yachtRoot;

// Ön güverte tik kaplama
const foreDeck = MeshBuilder.CreateBox("foreDeck", { width: 3.2, height: 0.12, depth: 3.8 }, scene);
foreDeck.position = new Vector3(0, 1.3, 3.6);
foreDeck.material = teakMat;
foreDeck.parent = yachtRoot;

// Ön güneşlenme minderleri
const sunPad = MeshBuilder.CreateBox("sunPad", { width: 2.2, height: 0.22, depth: 2.4 }, scene);
sunPad.position = new Vector3(0, 1.4, 3.8);
sunPad.material = cushionMat;
sunPad.parent = yachtRoot;

// Alt salon kamara
const cabin = MeshBuilder.CreateBox("cabin", { width: 3.05, height: 1.35, depth: 5.1 }, scene);
cabin.position = new Vector3(0, 1.85, -0.5);
cabin.material = hullMat;
cabin.parent = yachtRoot;

// Yan salon camları
const sideWin = MeshBuilder.CreateBox("sideWin", { width: 3.12, height: 0.58, depth: 3.5 }, scene);
sideWin.position = new Vector3(0, 1.98, -0.45);
sideWin.material = glassMat;
sideWin.parent = yachtRoot;

// Eğimli ön cam
const windshield = MeshBuilder.CreateBox("windshield", { width: 2.8, height: 0.8, depth: 1.1 }, scene);
windshield.position = new Vector3(0, 1.98, 2.22);
windshield.rotation.x = -0.45;
windshield.material = glassMat;
windshield.parent = yachtRoot;

// Flybridge tavan & radar kemeri
const flybridge = MeshBuilder.CreateBox("flybridge", { width: 2.65, height: 0.2, depth: 3.9 }, scene);
flybridge.position = new Vector3(0, 2.62, -1.0);
flybridge.material = hullMat;
flybridge.parent = yachtRoot;

const arch = MeshBuilder.CreateBox("arch", { width: 2.68, height: 0.9, depth: 0.55 }, scene);
arch.position = new Vector3(0, 3.08, -2.2);
arch.material = stripeMat;
arch.parent = yachtRoot;

// Paslanmaz korkuluklar
const railL = MeshBuilder.CreateCylinder("railL", { diameter: 0.08, height: 5.6, tessellation: 6 }, scene);
railL.rotation.x = Math.PI / 2;
railL.position = new Vector3(-1.75, 1.65, 2.8);
railL.material = chromeMat;
railL.parent = yachtRoot;

const railR = MeshBuilder.CreateCylinder("railR", { diameter: 0.08, height: 5.6, tessellation: 6 }, scene);
railR.rotation.x = Math.PI / 2;
railR.position = new Vector3(1.75, 1.65, 2.8);
railR.material = chromeMat;
railR.parent = yachtRoot;

const navLight = new PointLight("navLight", new Vector3(0, 3.6, -2.2), scene);
navLight.intensity = 0;
navLight.range = 30;
navLight.diffuse = new Color3(1, 0.92, 0.72);
navLight.parent = yachtRoot;

// --- Tekne Arkası Beyaz Su İzi (Wake) ---
const wakePool: { mesh: Mesh; age: number; maxAge: number }[] = [];
const wakeMat = new StandardMaterial("wakeMat", scene);
wakeMat.diffuseColor = new Color3(0.98, 1.0, 1.0);
wakeMat.emissiveColor = new Color3(0.62, 0.84, 0.94);
wakeMat.alpha = 0.6;

let wakeTimer = 0;
function spawnWake(x: number, z: number, headingRad: number, spd: number) {
  const size = 1.45 + Math.min(Math.abs(spd) * 0.14, 2.0);
  const foam = MeshBuilder.CreateDisc("wake", { radius: size, tessellation: 10 }, scene);
  foam.rotation.x = Math.PI / 2;
  foam.position = new Vector3(x - Math.sin(headingRad) * 5.8, 0.12, z - Math.cos(headingRad) * 5.8);
  foam.material = wakeMat;
  wakePool.push({ mesh: foam, age: 0, maxAge: 1.9 });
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
    camera.beta = 0.62;
  } else {
    camera.radius = 12;
    camera.beta = 1.3;
  }
});

// --- Gündüz / Gün Batımı / Gece ---
let timeMode = 0;
timeBtn.addEventListener("click", () => {
  timeMode = (timeMode + 1) % 3;
  if (timeMode === 0) {
    timeBtn.textContent = "☀️ GÜNDÜZ";
    scene.fogColor = new Color3(0.68, 0.85, 0.96);
    hemiLight.intensity = 1.1;
    sunLight.intensity = 2.1;
    sunLight.diffuse = new Color3(1.0, 0.96, 0.9);
    oceanMat.albedoColor = new Color3(0.04, 0.5, 0.68);
    skyMat.emissiveColor = new Color3(1, 1, 1);
    sunDisc.isVisible = true;
    navLight.intensity = 0;
    windKnots = 6;
  } else if (timeMode === 1) {
    timeBtn.textContent = "🌅 GÜN BATIMI";
    scene.fogColor = new Color3(0.9, 0.56, 0.4);
    hemiLight.intensity = 0.65;
    sunLight.intensity = 1.65;
    sunLight.diffuse = new Color3(1.0, 0.65, 0.36);
    oceanMat.albedoColor = new Color3(0.1, 0.28, 0.46);
    skyMat.emissiveColor = new Color3(1.0, 0.62, 0.42);
    sunDisc.isVisible = true;
    navLight.intensity = 1.0;
    windKnots = 10;
  } else {
    timeBtn.textContent = "🌙 GECE";
    scene.fogColor = new Color3(0.06, 0.1, 0.2);
    hemiLight.intensity = 0.28;
    sunLight.intensity = 0.4;
    sunLight.diffuse = new Color3(0.7, 0.82, 1.0);
    oceanMat.albedoColor = new Color3(0.02, 0.14, 0.28);
    skyMat.emissiveColor = new Color3(0.1, 0.14, 0.24);
    sunDisc.isVisible = false;
    navLight.intensity = 2.6;
    windKnots = 14;
  }
  windEl.innerHTML = `${windKnots} <small>KT KD</small>`;
});

// --- Harita ---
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
  fullMapCtx.fillStyle = "#0b3b5e";
  fullMapCtx.fillRect(0, 0, w, h);

  fullMapCtx.fillStyle = "#4c8052";
  for (const c of colliders) {
    const p = toMapCoord(c.x, c.z, w, h);
    fullMapCtx.beginPath();
    fullMapCtx.arc(p.mx, p.my, Math.max(4, (c.r / (worldMaxX - worldMinX)) * w), 0, Math.PI * 2);
    fullMapCtx.fill();
  }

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
  minimapCtx.fillStyle = "rgba(8, 42, 70, 0.9)";
  minimapCtx.fillRect(0, 0, w, h);

  minimapCtx.fillStyle = "#528a58";
  for (const c of colliders) {
    const dx = (c.x - yachtRoot.position.x) * 0.28;
    const dz = (c.z - yachtRoot.position.z) * 0.28;
    minimapCtx.beginPath();
    minimapCtx.arc(w / 2 + dx, h / 2 - dz, Math.max(2, c.r * 0.28), 0, Math.PI * 2);
    minimapCtx.fill();
  }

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

  minimapCtx.fillStyle = "#38bdf8";
  minimapCtx.beginPath();
  minimapCtx.arc(w / 2, h / 2, 4, 0, Math.PI * 2);
  minimapCtx.fill();
}

// --- Fizik ve Kontrol ---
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
const yachtRadius = 3.6;

let alertTimer = 0;
function showAlert(msg: string) {
  alertBox.textContent = msg;
  alertBox.classList.remove("hidden");
  alertTimer = 2.0;
}

function getRecommendedChain(): number {
  const factor = windKnots >= 10 ? 5 : 3;
  return Math.max(10, Math.round(currentDepth * factor));
}

function updateKalomaUI() {
  const rec = getRecommendedChain();
  if (chainLength >= rec) {
    kalomaHint.textContent = `✅ Güvenli Demir (Önerilen: ${rec}m | ${windKnots >= 10 ? "5x Rüzgârlı" : "3x Sakin"})`;
    kalomaHint.style.color = "#4ade80";
  } else {
    kalomaHint.textContent = `⚠️ Zincir Kısa! Önerilen: ${rec}m (${windKnots >= 10 ? "5x Rüzgârlı" : "3x Sakin"})`;
    kalomaHint.style.color = "#fbbf24";
  }
}

chainSlider.addEventListener("input", () => {
  chainLength = parseInt(chainSlider.value, 10);
  chainValEl.textContent = `${chainLength}m`;
  updateKalomaUI();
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
    updateKalomaUI();

    const rec = getRecommendedChain();
    showAlert(`Demir atıldı! Önerilen kaloma: ${rec}m`);

    // Misafir Alma Modu kontrolü
    if (guestMode && selectedTarget) {
      const dist = Math.hypot(yachtRoot.position.x - selectedTarget.x, yachtRoot.position.z - selectedTarget.z);
      if (dist < 42 && chainLength >= rec) {
        missionScore += 100;
        missionStage = missionStage === "pickup" ? "dropoff" : "pickup";
        showAlert(`Harika! +100 puan (${selectedTarget.name})`);
        pickNextMission();
      } else if (dist < 42 && chainLength < rec) {
        showAlert(`Zinciri en az ${rec}m yap!`);
      }
    }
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

// --- Klavye ---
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

// --- Ana Döngü ---
let elapsed = 0;

scene.onBeforeRenderObservable.add(() => {
  const dt = Math.min(engine.getDeltaTime() / 1000, 0.05);
  elapsed += dt;

  waterTex.uOffset += dt * 0.014;
  waterTex.vOffset += dt * 0.009;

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
  const windPush = (windKnots / 30) * 0.4;

  if (anchored) {
    speed *= Math.max(0, 1 - 2.5 * dt);
    const maxDrift = (chainLength / 60) * 2.2;
    yachtRoot.position.x = anchorPos.x + Math.sin(elapsed * 0.55) * maxDrift;
    yachtRoot.position.z = anchorPos.z + Math.cos(elapsed * 0.42) * maxDrift;
    updateKalomaUI();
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
    const highSpeedDamp = 1 - Math.min(Math.abs(speed) / 28, 0.35);
    heading += activeSteer * (1.05 * speedFactor * reverseFlip * highSpeedDamp) * dt;

    const prevX = yachtRoot.position.x;
    const prevZ = yachtRoot.position.z;
    yachtRoot.position.x += (Math.sin(heading) * speed + Math.sin(windAngle) * windPush) * dt;
    yachtRoot.position.z += (Math.cos(heading) * speed + Math.cos(windAngle) * windPush) * dt;

    for (const c of colliders) {
      if (Math.hypot(yachtRoot.position.x - c.x, yachtRoot.position.z - c.z) < c.r + yachtRadius) {
        yachtRoot.position.x = prevX;
        yachtRoot.position.z = prevZ;
        speed *= -0.35;
        showAlert("Karaya / iskeleye temas!");
        break;
      }
    }
  }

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
    w.mesh.scaling.setAll(1 + ratio * 1.45);
    if (ratio >= 1) {
      w.mesh.dispose();
      wakePool.splice(i, 1);
    }
  }

  const waveY = getWaveHeight(yachtRoot.position.x, yachtRoot.position.z, elapsed);
  const waveFront = getWaveHeight(
    yachtRoot.position.x + Math.sin(heading) * 3.4,
    yachtRoot.position.z + Math.cos(heading) * 3.4,
    elapsed
  );
  const waveRight = getWaveHeight(
    yachtRoot.position.x + Math.cos(heading) * 1.9,
    yachtRoot.position.z - Math.sin(heading) * 1.9,
    elapsed
  );

  yachtRoot.position.y = waveY - 0.16;
  yachtRoot.rotation.y = heading;
  yachtRoot.rotation.x = (waveY - waveFront) * 0.14;
  yachtRoot.rotation.z = (waveRight - waveY) * 0.2 - activeSteer * Math.min(Math.abs(speed) / 16, 1) * 0.11;

  for (let i = 0; i < oceanPositions.length; i += 3) {
    oceanPositions[i + 1] = getWaveHeight(oceanPositions[i], oceanPositions[i + 2], elapsed);
  }
  ocean.updateVerticesData(VertexBuffer.PositionKind, oceanPositions);

  camera.target.copyFrom(yachtRoot.position);
  if (cameraMode === 0) {
    const desiredAlpha = -heading - Math.PI / 2;
    camera.alpha += (desiredAlpha - camera.alpha) * Math.min(1, dt * 3.5);
  }

  let minEdgeDist = 120;
  for (const c of colliders) {
    const d = Math.hypot(yachtRoot.position.x - c.x, yachtRoot.position.z - c.z) - c.r;
    if (d < minEdgeDist) minEdgeDist = d;
  }
  currentDepth = Math.max(2.2, Math.min(48, minEdgeDist * 0.48 + 3.2));
  depthEl.innerHTML = `${currentDepth.toFixed(1)} <small>m</small>`;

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

  speedEl.innerHTML = `${(Math.abs(speed) * 1.1).toFixed(1)} <small>KT</small>`;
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
