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

// --- Mod, Kariyer, Hasar & Mesafe Çubuğu ---
const modeBar = document.createElement("div");
modeBar.style.cssText =
  "position:fixed;top:56px;left:50%;transform:translateX(-50%);z-index:20;display:flex;flex-wrap:wrap;justify-content:center;gap:6px;align-items:center;background:rgba(8,22,38,0.82);backdrop-filter:blur(10px);padding:6px 12px;border-radius:14px;border:1px solid rgba(255,255,255,0.18);color:#fff;font:600 11px system-ui;max-width:94vw;";
const modeBtn = document.createElement("button");
modeBtn.textContent = "🧭 Mod: Serbest";
modeBtn.style.cssText =
  "background:#0ea5e9;color:#fff;border:none;border-radius:999px;padding:4px 10px;font:700 11px system-ui;cursor:pointer;";
const missionText = document.createElement("span");
missionText.textContent = "Hedef: Bedri Rahmi Koyu";
const distanceBadge = document.createElement("span");
distanceBadge.style.cssText =
  "background:rgba(56,189,248,0.2);color:#7dd3fc;padding:3px 8px;border-radius:999px;font:700 11px system-ui;";
distanceBadge.textContent = "0.00 NM";
const hullBadge = document.createElement("span");
hullBadge.style.cssText =
  "background:rgba(74,222,128,0.2);color:#4ade80;padding:3px 8px;border-radius:999px;font:700 11px system-ui;";
hullBadge.textContent = "Gövde: %100";
modeBar.appendChild(modeBtn);
modeBar.appendChild(missionText);
modeBar.appendChild(distanceBadge);
modeBar.appendChild(hullBadge);
document.body.appendChild(modeBar);

// --- Baş Pervane (Bow Thruster) Manevra Butonları ---
const thrusterBar = document.createElement("div");
thrusterBar.style.cssText =
  "position:fixed;bottom:38px;left:50%;transform:translateX(-50%);z-index:20;display:flex;gap:10px;align-items:center;";
const thrusterLeftBtn = document.createElement("button");
thrusterLeftBtn.textContent = "◀ İskele İtiş (Q)";
thrusterLeftBtn.style.cssText =
  "background:rgba(14,165,233,0.85);color:#fff;border:1px solid rgba(255,255,255,0.25);border-radius:999px;padding:7px 14px;font:700 11px system-ui;cursor:pointer;backdrop-filter:blur(6px);user-select:none;";
const thrusterRightBtn = document.createElement("button");
thrusterRightBtn.textContent = "Sancak İtiş (E) ▶";
thrusterRightBtn.style.cssText =
  "background:rgba(14,165,233,0.85);color:#fff;border:1px solid rgba(255,255,255,0.25);border-radius:999px;padding:7px 14px;font:700 11px system-ui;cursor:pointer;backdrop-filter:blur(6px);user-select:none;";
thrusterBar.appendChild(thrusterLeftBtn);
thrusterBar.appendChild(thrusterRightBtn);
document.body.appendChild(thrusterBar);

let thrusterInput = 0;
const bindThruster = (btn: HTMLButtonElement, val: number) => {
  btn.addEventListener("pointerdown", () => {
    thrusterInput = val;
  });
  btn.addEventListener("pointerup", () => {
    thrusterInput = 0;
  });
  btn.addEventListener("pointerleave", () => {
    thrusterInput = 0;
  });
  btn.addEventListener("pointercancel", () => {
    thrusterInput = 0;
  });
};
bindThruster(thrusterLeftBtn, -1);
bindThruster(thrusterRightBtn, 1);

// --- Kaloma & Denizcilik Kuralları Bandı ---
const kalomaHint = document.createElement("div");
kalomaHint.style.cssText = "margin-top:6px;font:600 11px system-ui;color:#38bdf8;text-align:center;";
anchorPanel.appendChild(kalomaHint);

const rulesBadge = document.createElement("div");
rulesBadge.style.cssText =
  "position:fixed;bottom:10px;left:50%;transform:translateX(-50%);z-index:18;background:rgba(8,22,38,0.74);backdrop-filter:blur(8px);padding:4px 12px;border-radius:999px;border:1px solid rgba(255,255,255,0.15);color:#cbd5e1;font:600 10px system-ui;pointer-events:none;";
rulesBadge.textContent = "Marina Sınırı: 5 KT | Sığ Su: < 5m | Kaloma: 3x/5x | Sarı Alan: Kıçtan Kara";
document.body.appendChild(rulesBadge);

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
hemiLight.intensity = 1.15;
hemiLight.diffuse = new Color3(0.98, 0.99, 1.0);
hemiLight.groundColor = new Color3(0.18, 0.44, 0.6);

const sunLight = new DirectionalLight("sun", new Vector3(-0.55, -0.78, 0.48), scene);
sunLight.intensity = 2.15;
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

  ctx.fillStyle = "rgba(255, 255, 255, 0.3)";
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
let hullIntegrity = 100;

function updateHullUI() {
  hullBadge.textContent = `Gövde: %${Math.max(0, Math.round(hullIntegrity))}`;
  if (hullIntegrity > 65) {
    hullBadge.style.color = "#4ade80";
    hullBadge.style.background = "rgba(74,222,128,0.2)";
  } else if (hullIntegrity > 35) {
    hullBadge.style.color = "#fbbf24";
    hullBadge.style.background = "rgba(251,191,36,0.2)";
  } else {
    hullBadge.style.color = "#f87171";
    hullBadge.style.background = "rgba(248,113,113,0.2)";
  }
}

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

// Kıçtan Kara / Bağlama Alanı (Göcek Marina önü)
const dockingZone = { x: 16, z: -5, w: 12, d: 18 };
let sternToAwarded = false;

type GameMode = "free" | "guest" | "career";
let gameMode: GameMode = "free";
let selectedTarget: BayPoint | null = bays[1];
let missionStage: "pickup" | "dropoff" = "pickup";
let careerXP = 0;

function getCareerRank(xp: number): string {
  if (xp < 100) return "Acemi Denizci";
  if (xp < 300) return "İkinci Kaptan";
  if (xp < 600) return "Baş Kaptan";
  return "Uzak Yol Kaptanı";
}

function pickNextMission() {
  const candidates = bays.filter((b) => b.name !== selectedTarget?.name);
  selectedTarget = candidates[Math.floor(Math.random() * candidates.length)];
  if (gameMode === "guest") {
    missionText.textContent =
      missionStage === "pickup"
        ? `Misafir Al: ${selectedTarget.name}`
        : `Misafir Bırak: ${selectedTarget.name}`;
  } else if (gameMode === "career") {
    missionText.textContent = `[${getCareerRank(careerXP)} • ${careerXP} XP] → ${selectedTarget.name}`;
  }
}

modeBtn.addEventListener("click", () => {
  if (gameMode === "free") {
    gameMode = "guest";
    modeBtn.textContent = "👥 Mod: Misafir";
    modeBtn.style.background = "#10b981";
    missionStage = "pickup";
    pickNextMission();
    showAlert("Misafir Alma Modu başladı! Rotaya ilerle.");
  } else if (gameMode === "guest") {
    gameMode = "career";
    modeBtn.textContent = "🎖️ Mod: Kariyer";
    modeBtn.style.background = "#8b5cf6";
    missionStage = "pickup";
    pickNextMission();
    showAlert("Kariyer Modu! Kurallara uy, güvenli yanaş ve XP kazan.");
  } else {
    gameMode = "free";
    modeBtn.textContent = "🧭 Mod: Serbest";
    modeBtn.style.background = "#0ea5e9";
    missionText.textContent = `Hedef: ${selectedTarget?.name ?? "Seçilmedi"}`;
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

  // Sarı Kıçtan Kara / Manevra Bağlama Alanı
  const slip = MeshBuilder.CreateGround("dockingSlip", { width: dockingZone.w, height: dockingZone.d }, scene);
  slip.position = new Vector3(dockingZone.x, 0.08, dockingZone.z);
  const slipMat = new StandardMaterial("slipMat", scene);
  slipMat.diffuseColor = new Color3(0.98, 0.8, 0.14);
  slipMat.emissiveColor = new Color3(0.65, 0.5, 0.05);
  slipMat.alpha = 0.34;
  slip.material = slipMat;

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

// --- Yat Modeli ---
const yachtRoot = new TransformNode("yachtRoot", scene);
yachtRoot.position = new Vector3(0, 0, -25);

const hullMat = new PBRMaterial("hullMat", scene);
hullMat.albedoColor = new Color3(0.97, 0.98, 1.0);
hullMat.metallic = 0.08;
hullMat.roughness = 0.14;

const stripeMat = new PBRMaterial("stripeMat", scene);
stripeMat.albedoColor = new Color3(0.03, 0.16, 0.38);
stripeMat.metallic = 0.3;
stripeMat.roughness = 0.18;

const teakMat = new PBRMaterial("teakMat", scene);
teakMat.albedoTexture = createTeakTexture();
teakMat.roughness = 0.52;

const chromeMat = new PBRMaterial("chromeMat", scene);
chromeMat.albedoColor = new Color3(0.92, 0.94, 0.97);
chromeMat.metallic = 0.95;
chromeMat.roughness = 0.08;

const glassMat = new PBRMaterial("glassMat", scene);
glassMat.albedoColor = new Color3(0.04, 0.15, 0.25);
glassMat.metallic = 0.45;
glassMat.roughness = 0.05;
glassMat.alpha = 0.88;

const cushionMat = new PBRMaterial("cushionMat", scene);
cushionMat.albedoColor = new Color3(0.95, 0.92, 0.86);
cushionMat.roughness = 0.84;

const platform = MeshBuilder.CreateBox("platform", { width: 3.7, height: 0.22, depth: 2.0 }, scene);
platform.position = new Vector3(0, 0.18, -5.8);
platform.material = teakMat;
platform.parent = yachtRoot;

const hullAft = MeshBuilder.CreateCylinder(
  "hullAft",
  { diameterTop: 4.1, diameterBottom: 3.6, height: 1.45, tessellation: 12 },
  scene
);
hullAft.scaling = new Vector3(1, 1, 2.1);
hullAft.position = new Vector3(0, 0.58, -1.5);
hullAft.material = hullMat;
hullAft.parent = yachtRoot;

const hullMid = MeshBuilder.CreateCylinder(
  "hullMid",
  { diameterTop: 3.8, diameterBottom: 3.2, height: 1.45, tessellation: 12 },
  scene
);
hullMid.scaling = new Vector3(1, 1, 1.8);
hullMid.position = new Vector3(0, 0.62, 1.8);
hullMid.material = hullMat;
hullMid.parent = yachtRoot;

const bow = MeshBuilder.CreateCylinder(
  "bow",
  { diameterTop: 0.22, diameterBottom: 3.6, height: 4.6, tessellation: 8 },
  scene
);
bow.rotation.x = Math.PI / 2;
bow.scaling.y = 0.38;
bow.position = new Vector3(0, 0.68, 5.8);
bow.material = hullMat;
bow.parent = yachtRoot;

const stripe = MeshBuilder.CreateCylinder(
  "stripe",
  { diameterTop: 4.16, diameterBottom: 4.05, height: 0.24, tessellation: 12 },
  scene
);
stripe.scaling = new Vector3(1, 1, 2.05);
stripe.position = new Vector3(0, 0.92, -1.3);
stripe.material = stripeMat;
stripe.parent = yachtRoot;

const deckMain = MeshBuilder.CreateCylinder(
  "deckMain",
  { diameter: 3.8, height: 0.14, tessellation: 12 },
  scene
);
deckMain.scaling = new Vector3(1, 1, 2.75);
deckMain.position = new Vector3(0, 1.32, 0.2);
deckMain.material = teakMat;
deckMain.parent = yachtRoot;

const sunPad = MeshBuilder.CreateBox("sunPad", { width: 2.1, height: 0.2, depth: 2.4 }, scene);
sunPad.position = new Vector3(0, 1.44, 3.3);
sunPad.material = cushionMat;
sunPad.parent = yachtRoot;

const cabin = MeshBuilder.CreateCylinder(
  "cabin",
  { diameterTop: 2.85, diameterBottom: 3.25, height: 1.28, tessellation: 12 },
  scene
);
cabin.scaling = new Vector3(1, 1, 1.85);
cabin.position = new Vector3(0, 1.92, -0.8);
cabin.material = hullMat;
cabin.parent = yachtRoot;

const cabinGlass = MeshBuilder.CreateCylinder(
  "cabinGlass",
  { diameterTop: 2.95, diameterBottom: 3.18, height: 0.54, tessellation: 12 },
  scene
);
cabinGlass.scaling = new Vector3(1, 1, 1.72);
cabinGlass.position = new Vector3(0, 1.98, -0.55);
cabinGlass.material = glassMat;
cabinGlass.parent = yachtRoot;

const flyFloor = MeshBuilder.CreateCylinder(
  "flyFloor",
  { diameter: 2.7, height: 0.16, tessellation: 12 },
  scene
);
flyFloor.scaling = new Vector3(1, 1, 1.65);
flyFloor.position = new Vector3(0, 2.58, -1.05);
flyFloor.material = hullMat;
flyFloor.parent = yachtRoot;

const helm = MeshBuilder.CreateBox("helm", { width: 1.4, height: 0.45, depth: 0.9 }, scene);
helm.position = new Vector3(0, 2.85, -0.2);
helm.material = stripeMat;
helm.parent = yachtRoot;

const arch = MeshBuilder.CreateTorus("arch", { diameter: 2.25, thickness: 0.28, tessellation: 18 }, scene);
arch.scaling = new Vector3(1.05, 0.8, 0.7);
arch.rotation.x = 0.25;
arch.position = new Vector3(0, 2.98, -2.15);
arch.material = hullMat;
arch.parent = yachtRoot;

const railL = MeshBuilder.CreateCylinder("railL", { diameter: 0.06, height: 5.2, tessellation: 6 }, scene);
railL.rotation.x = Math.PI / 2;
railL.position = new Vector3(-1.55, 1.65, 2.6);
railL.material = chromeMat;
railL.parent = yachtRoot;

const railR = MeshBuilder.CreateCylinder("railR", { diameter: 0.06, height: 5.2, tessellation: 6 }, scene);
railR.rotation.x = Math.PI / 2;
railR.position = new Vector3(1.55, 1.65, 2.6);
railR.material = chromeMat;
railR.parent = yachtRoot;

const navLight = new PointLight("navLight", new Vector3(0, 3.6, -2.1), scene);
navLight.intensity = 0;
navLight.range = 32;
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
  foam.position = new Vector3(x - Math.sin(headingRad) * 6.2, 0.12, z - Math.cos(headingRad) * 6.2);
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
    hemiLight.intensity = 1.15;
    sunLight.intensity = 2.15;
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
    if (gameMode === "free") {
      missionText.textContent = `Hedef: ${closest.name}`;
    }
    showAlert(`Rota: ${closest.name}`);
    drawFullMap();
  }
});

function drawMinimap() {
  const w = minimapCanvas.width;
  const h = minimapCanvas.height;
  minimapCtx.clearRect(0, 0, w, h);
  minimapCtx.fillStyle = "rgba(8, 42, 70, 0.92)";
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
  alertTimer = 2.4;
}

function getRecommendedChain(): number {
  const factor = windKnots >= 10 ? 5 : 3;
  return Math.max(10, Math.round(currentDepth * factor));
}

function updateKalomaUI() {
  const rec = getRecommendedChain();
  if (chainLength >= rec) {
    kalomaHint.textContent = `✅ Güvenli Demir (Derinlik ${currentDepth.toFixed(1)}m → Önerilen ${rec}m)`;
    kalomaHint.style.color = "#4ade80";
  } else {
    kalomaHint.textContent = `⚠️ Tarama Riski! Derinlik ${currentDepth.toFixed(1)}m için en az ${rec}m zincir ver`;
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
    if (chainLength >= rec) {
      showAlert(`Güvenli demir! (${currentDepth.toFixed(1)}m derinlik / ${chainLength}m zincir)`);
    } else {
      showAlert(`Uyarı: Zincir kısa! Önerilen kaloma: ${rec}m`);
    }

    if ((gameMode === "guest" || gameMode === "career") && selectedTarget) {
      const dist = Math.hypot(yachtRoot.position.x - selectedTarget.x, yachtRoot.position.z - selectedTarget.z);
      if (dist < 46 && chainLength >= rec) {
        const reward = gameMode === "career" ? 100 : 50;
        careerXP += reward;
        missionStage = missionStage === "pickup" ? "dropoff" : "pickup";
        showAlert(`Görev Tamam! +${reward} XP (${selectedTarget.name})`);
        pickNextMission();
      } else if (dist < 46 && chainLength < rec) {
        showAlert(`Önce zinciri en az ${rec}m yap!`);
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
let warningCooldown = 0;

scene.onBeforeRenderObservable.add(() => {
  const dt = Math.min(engine.getDeltaTime() / 1000, 0.05);
  elapsed += dt;
  if (warningCooldown > 0) warningCooldown -= dt;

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

  let keyThruster = 0;
  if (keys["KeyQ"]) keyThruster -= 1;
  if (keys["KeyE"]) keyThruster += 1;

  const activeThrottle = keyThrottle !== 0 ? keyThrottle : throttleInput;
  const activeSteer = keySteer !== 0 ? keySteer : steerInput;
  const activeThruster = keyThruster !== 0 ? keyThruster : thrusterInput;
  const windPush = (windKnots / 30) * 0.4;

  if (anchored) {
    speed *= Math.max(0, 1 - 2.5 * dt);
    const rec = getRecommendedChain();
    if (chainLength < rec) {
      yachtRoot.position.x += Math.sin(windAngle) * windPush * 0.45 * dt;
      yachtRoot.position.z += Math.cos(windAngle) * windPush * 0.45 * dt;
    } else {
      const maxDrift = (chainLength / 60) * 2.0;
      yachtRoot.position.x = anchorPos.x + Math.sin(elapsed * 0.55) * maxDrift;
      yachtRoot.position.z = anchorPos.z + Math.cos(elapsed * 0.42) * maxDrift;
    }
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

    // Normal dümen + Baş Pervane (yerinde dönüş)
    heading += activeSteer * (1.05 * speedFactor * reverseFlip * highSpeedDamp) * dt;
    heading += activeThruster * 0.85 * dt;

    const prevX = yachtRoot.position.x;
    const prevZ = yachtRoot.position.z;
    yachtRoot.position.x += (Math.sin(heading) * speed + Math.sin(windAngle) * windPush) * dt;
    yachtRoot.position.z += (Math.cos(heading) * speed + Math.cos(windAngle) * windPush) * dt;

    for (const c of colliders) {
      if (Math.hypot(yachtRoot.position.x - c.x, yachtRoot.position.z - c.z) < c.r + yachtRadius) {
        const impact = Math.abs(speed);
        yachtRoot.position.x = prevX;
        yachtRoot.position.z = prevZ;
        speed *= -0.35;
        if (impact > 1.2) {
          hullIntegrity = Math.max(0, hullIntegrity - Math.min(25, impact * 2.2));
          updateHullUI();
          showAlert(`🚨 ÇARPMA! Gövde hasarı: -%${Math.round(Math.min(25, impact * 2.2))}`);
        } else {
          showAlert("İskeleye / kayaya hafif temas.");
        }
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

  const knots = Math.abs(speed) * 1.1;

  // Sığ Su / Karaya Oturma Uyarısı
  if (currentDepth < 3.0 && warningCooldown <= 0 && !anchored) {
    showAlert(`🚨 KARAYA OTURMA RİSKİ (${currentDepth.toFixed(1)}m)! Hemen geri çık!`);
    warningCooldown = 3.0;
  } else if (currentDepth < 5.0 && warningCooldown <= 0 && !anchored) {
    showAlert(`⚠️ SIĞ SU UYARISI (${currentDepth.toFixed(1)}m)!`);
    warningCooldown = 3.5;
  }

  // Kıçtan Kara Bağlama Alanı Kontrolü
  const inDockZone =
    Math.abs(yachtRoot.position.x - dockingZone.x) < dockingZone.w / 2 &&
    Math.abs(yachtRoot.position.z - dockingZone.z) < dockingZone.d / 2;

  if (inDockZone) {
    if (knots > 4.0 && warningCooldown <= 0) {
      showAlert("⚠️ Bağlama alanına çok hızlı giriyorsun! (< 4 KT)");
      warningCooldown = 2.8;
    } else if (knots < 0.8 && !sternToAwarded) {
      sternToAwarded = true;
      careerXP += 150;
      showAlert("✅ Kıçtan Kara / Bağlama Başarılı! (+150 XP)");
      if (gameMode === "career") {
        missionText.textContent = `[${getCareerRank(careerXP)} • ${careerXP} XP]`;
      }
    }
  } else {
    sternToAwarded = false;
  }

  let nearestBay: BayPoint = bays[0];
  let bestBayDist = 9999;
  for (const b of bays) {
    const d = Math.hypot(yachtRoot.position.x - b.x, yachtRoot.position.z - b.z);
    if (d < bestBayDist) {
      bestBayDist = d;
      nearestBay = b;
    }
  }
  zoneLabelEl.textContent = nearestBay.name.toUpperCase();

  if (nearestBay.kind === "marina" && bestBayDist < 65 && knots > 5.0 && warningCooldown <= 0) {
    showAlert(`⚠️ MARİNA HIZ SINIRI (5 KT)! Şu an: ${knots.toFixed(1)} KT`);
    warningCooldown = 3.5;
  }

  // Küçük Ekranda Hedefe Kalan Deniz Mili (NM)
  if (selectedTarget) {
    const distMeters = Math.hypot(yachtRoot.position.x - selectedTarget.x, yachtRoot.position.z - selectedTarget.z);
    const distNM = distMeters / 185.2;
    distanceBadge.textContent = `${distNM.toFixed(2)} NM`;
  } else {
    distanceBadge.textContent = "—";
  }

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
