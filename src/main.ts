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

// --- Babylon.js Motor & Sahne ---
const engine = new Engine(canvas, true, {
  preserveDrawingBuffer: false,
  stencil: false,
  powerPreference: "high-performance",
});
const scene = new Scene(engine);
scene.clearColor = new Color4(0.45, 0.72, 0.94, 1.0);
scene.fogMode = Scene.FOGMODE_EXP2;
scene.fogColor = new Color3(0.62, 0.82, 0.96);
scene.fogDensity = 0.0014;
scene.ambientColor = new Color3(0.22, 0.34, 0.45);

// --- Işıklandırma ---
const hemiLight = new HemisphericLight("hemi", new Vector3(0, 1, 0), scene);
hemiLight.intensity = 1.0;
hemiLight.diffuse = new Color3(0.95, 0.97, 1.0);
hemiLight.groundColor = new Color3(0.14, 0.36, 0.52);

const sunLight = new DirectionalLight("sun", new Vector3(-0.6, -0.75, 0.45), scene);
sunLight.intensity = 2.2;
sunLight.diffuse = new Color3(1.0, 0.96, 0.88);
sunLight.position = new Vector3(140, 180, -100);

// --- Prosedürel Dokular (Dış dosya indirmeden gerçekçi görünüm) ---
function createSkyTexture(): DynamicTexture {
  const tex = new DynamicTexture("skyTex", { width: 512, height: 256 }, scene, false);
  const ctx = tex.getContext() as CanvasRenderingContext2D;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, "#1565c0");
  grad.addColorStop(0.35, "#42a5f5");
  grad.addColorStop(0.7, "#b3e5fc");
  grad.addColorStop(1.0, "#fff8e1");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Hafif Akdeniz bulutları
  ctx.fillStyle = "rgba(255,255,255,0.28)";
  for (let i = 0; i < 24; i++) {
    const cx = Math.random() * 512;
    const cy = 40 + Math.random() * 110;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 24 + Math.random() * 44, 6 + Math.random() * 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  tex.update();
  return tex;
}

function createWaterTexture(): DynamicTexture {
  const tex = new DynamicTexture("waterTex", { width: 256, height: 256 }, scene, true);
  const ctx = tex.getContext() as CanvasRenderingContext2D;
  ctx.fillStyle = "#0b5c7d";
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 160; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const w = 14 + Math.random() * 34;
    const h = 3 + Math.random() * 6;
    ctx.fillStyle = i % 2 === 0 ? "rgba(56, 189, 248, 0.22)" : "rgba(6, 52, 78, 0.28)";
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  tex.update();
  tex.wrapU = Texture.WRAP_ADDRESSMODE;
  tex.wrapV = Texture.WRAP_ADDRESSMODE;
  tex.uScale = 22;
  tex.vScale = 22;
  return tex;
}

function createTeakTexture(): DynamicTexture {
  const tex = new DynamicTexture("teakTex", { width: 256, height: 256 }, scene, true);
  const ctx = tex.getContext() as CanvasRenderingContext2D;
  ctx.fillStyle = "#b07d4f";
  ctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 16) {
    ctx.fillStyle = x % 32 === 0 ? "#a37042" : "#be8b5b";
    ctx.fillRect(x, 0, 14, 256);
    ctx.fillStyle = "#2b1d12";
    ctx.fillRect(x + 14, 0, 2, 256);
  }
  tex.update();
  return tex;
}

function createIslandTexture(baseHex: string, spotHex: string): DynamicTexture {
  const tex = new DynamicTexture("islandTex_" + baseHex, { width: 256, height: 256 }, scene, true);
  const ctx = tex.getContext();
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 220; i++) {
    ctx.fillStyle = spotHex;
    ctx.globalAlpha = 0.2 + Math.random() * 0.25;
    ctx.beginPath();
    ctx.arc(Math.random() * 256, Math.random() * 256, 4 + Math.random() * 14, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  tex.update();
  return tex;
}

// --- Gökyüzü Kubbesi (Skybox) ve Güneş Diski ---
const skyDome = MeshBuilder.CreateSphere("skyDome", { diameter: 1800, segments: 24, sideOrientation: Mesh.BACKSIDE }, scene);
const skyMat = new StandardMaterial("skyMat", scene);
skyMat.emissiveTexture = createSkyTexture();
skyMat.disableLighting = true;
skyDome.material = skyMat;

const sunDisc = MeshBuilder.CreateSphere("sunDisc", { diameter: 42, segments: 12 }, scene);
sunDisc.position = new Vector3(360, 240, 480);
const sunDiscMat = new StandardMaterial("sunDiscMat", scene);
sunDiscMat.emissiveColor = new Color3(1.0, 0.94, 0.72);
sunDiscMat.disableLighting = true;
sunDisc.material = sunDiscMat;

// --- Gerçekçi Turkuaz Akdeniz Denizi ---
const oceanSize = 1400;
const oceanSubdiv = 56;
const ocean = MeshBuilder.CreateGround(
  "ocean",
  { width: oceanSize, height: oceanSize, subdivisions: oceanSubdiv, updatable: true },
  scene
);
const waterTex = createWaterTexture();
const oceanMat = new PBRMaterial("oceanMat", scene);
oceanMat.albedoColor = new Color3(0.03, 0.45, 0.65);
oceanMat.albedoTexture = waterTex;
oceanMat.metallic = 0.25;
oceanMat.roughness = 0.14;
oceanMat.environmentIntensity = 1.2;
ocean.material = oceanMat;

const oceanPositions = ocean.getVerticesData(VertexBuffer.PositionKind)!;

// Rüzgâr & Dalga
let windAngle = Math.PI * 0.25;
let windKnots = 6;

function getWaveHeight(x: number, z: number, t: number): number {
  const amp = 0.68 + windKnots * 0.04;
  return (
    (Math.sin(x * 0.065 + t * 1.35) * 0.28 +
      Math.cos(z * 0.06 + t * 1.05) * 0.22 +
      Math.sin((x + z) * 0.045 + t * 0.8) * 0.14) *
    amp
  );
}

// --- Göcek & Fethiye Koyları, Adaları ve Harita ---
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

function buildGocekFethiye() {
  const sandMat = new PBRMaterial("sandMat", scene);
  sandMat.albedoTexture = createIslandTexture("#d9c298", "#c4a878");
  sandMat.roughness = 0.92;
  sandMat.metallic = 0;

  const grassMat = new PBRMaterial("grassMat", scene);
  grassMat.albedoTexture = createIslandTexture("#3b6b38", "#2d522a");
  grassMat.roughness = 0.9;
  grassMat.metallic = 0;

  const rockMat = new PBRMaterial("rockMat", scene);
  rockMat.albedoTexture = createIslandTexture("#7a736b", "#59534d");
  rockMat.roughness = 0.88;
  rockMat.metallic = 0.05;

  const pineMat = new PBRMaterial("pineMat", scene);
  pineMat.albedoColor = new Color3(0.11, 0.28, 0.14);
  pineMat.roughness = 0.9;

  const trunkMat = new PBRMaterial("trunkMat", scene);
  trunkMat.albedoColor = new Color3(0.32, 0.22, 0.14);
  trunkMat.roughness = 0.95;

  const woodMat = new PBRMaterial("woodMat", scene);
  woodMat.albedoTexture = createTeakTexture();
  woodMat.roughness = 0.72;

  const roofMat = new PBRMaterial("roofMat", scene);
  roofMat.albedoColor = new Color3(0.72, 0.27, 0.21);
  roofMat.roughness = 0.8;

  const wallMat = new PBRMaterial("wallMat", scene);
  wallMat.albedoColor = new Color3(0.95, 0.93, 0.88);
  wallMat.roughness = 0.82;

  function addPineTree(x: number, y: number, z: number, scale: number) {
    const trunk = MeshBuilder.CreateCylinder("trunk", { diameter: 0.7 * scale, height: 3.5 * scale, tessellation: 6 }, scene);
    trunk.position = new Vector3(x, y + 1.5 * scale, z);
    trunk.material = trunkMat;

    const c1 = MeshBuilder.CreateCylinder("c1", { diameterTop: 0.3, diameterBottom: 4.6 * scale, height: 4.5 * scale, tessellation: 7 }, scene);
    c1.position = new Vector3(x, y + 4.5 * scale, z);
    c1.material = pineMat;

    const c2 = MeshBuilder.CreateCylinder("c2", { diameterTop: 0.2, diameterBottom: 3.2 * scale, height: 3.8 * scale, tessellation: 7 }, scene);
    c2.position = new Vector3(x, y + 7.2 * scale, z);
    c2.material = pineMat;
  }

  function addIsland(name: string, x: number, z: number, radius: number, height: number, rocky = false) {
    // Sığ turkuaz halka
    const shallow = MeshBuilder.CreateDisc(name + "_shallow", { radius: radius * 1.42, tessellation: 22 }, scene);
    shallow.rotation.x = Math.PI / 2;
    shallow.position = new Vector3(x, 0.04, z);
    const shMat = new StandardMaterial(name + "_shMat", scene);
    shMat.diffuseColor = new Color3(0.14, 0.78, 0.78);
    shMat.emissiveColor = new Color3(0.06, 0.32, 0.36);
    shMat.alpha = 0.42;
    shallow.material = shMat;

    // Kum / kaya kıyı
    const base = MeshBuilder.CreateCylinder(
      name + "_base",
      { diameterTop: radius * 1.55, diameterBottom: radius * 2.05, height: 3.2, tessellation: 20 },
      scene
    );
    base.position = new Vector3(x, 0.2, z);
    base.material = rocky ? rockMat : sandMat;

    // Tepe / yeşil örtü
    const top = MeshBuilder.CreateSphere(name + "_hill", { diameterX: radius * 1.55, diameterY: height * 1.45, diameterZ: radius * 1.45, segments: 12 }, scene);
    top.position = new Vector3(x, 1.0, z);
    top.material = rocky ? rockMat : grassMat;

    if (!rocky && radius > 12) {
      const count = Math.min(7, Math.floor(radius / 5));
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + 0.4;
        const dist = radius * (0.28 + (i % 2) * 0.22);
        addPineTree(
          x + Math.cos(angle) * dist,
          height * 0.38,
          z + Math.sin(angle) * dist,
          0.9 + (i % 3) * 0.2
        );
      }
    }
    colliders.push({ x, z, r: radius + 1.5 });
  }

  // Göcek Adası & Yassıca Adaları
  addIsland("GocekAdasi", 30, 110, 28, 18);
  addIsland("Yassica1", -45, 165, 15, 10);
  addIsland("Yassica2", -18, 178, 12, 8, true);
  addIsland("Yassica3", -62, 195, 11, 7);

  // Bedri Rahmi Koyu Çevresi
  addIsland("BedriRahmi1", -145, 110, 26, 22);
  addIsland("BedriRahmi2", -105, 165, 19, 15, true);

  // Sarsala Koyu Çevresi
  addIsland("SarsalaBati", -235, 250, 36, 26);
  addIsland("SarsalaDogu", -140, 275, 28, 20);

  // Fethiye Körfezi & Şövalye Adası
  addIsland("SovalyeAdasi", 185, 105, 23, 13);
  addIsland("FethiyeTepe", 290, 180, 44, 30);

  // Ölüdeniz Lagün Burnu
  addIsland("OludenizKiyi", 320, -135, 38, 24);
  addIsland("OludenizKayalik", 230, -85, 15, 12, true);

  // Göcek Marina İskelesi
  const dockMain = MeshBuilder.CreateBox("gocekDock", { width: 6, height: 1.2, depth: 46 }, scene);
  dockMain.position = new Vector3(32, 0.8, -12);
  dockMain.material = woodMat;

  const dockFinger1 = MeshBuilder.CreateBox("gocekFinger1", { width: 16, height: 1.0, depth: 3 }, scene);
  dockFinger1.position = new Vector3(22, 0.8, 4);
  dockFinger1.material = woodMat;

  const dockFinger2 = MeshBuilder.CreateBox("gocekFinger2", { width: 16, height: 1.0, depth: 3 }, scene);
  dockFinger2.position = new Vector3(22, 0.8, -14);
  dockFinger2.material = woodMat;

  // Marina Ofis Binası
  const office = MeshBuilder.CreateBox("marinaOffice", { width: 12, height: 6.5, depth: 10 }, scene);
  office.position = new Vector3(44, 3.4, -12);
  office.material = wallMat;

  const officeRoof = MeshBuilder.CreateCylinder("officeRoof", { diameterTop: 0, diameterBottom: 17, height: 4.5, tessellation: 4 }, scene);
  officeRoof.position = new Vector3(44, 8.8, -12);
  officeRoof.rotation.y = Math.PI / 4;
  officeRoof.material = roofMat;

  colliders.push({ x: 32, z: -26, r: 6 });
  colliders.push({ x: 32, z: -12, r: 6 });
  colliders.push({ x: 32, z: 2, r: 6 });
  colliders.push({ x: 44, z: -12, r: 9 });

  // Şamandıralar
  const buoyGreenMat = new PBRMaterial("buoyGreen", scene);
  buoyGreenMat.albedoColor = new Color3(0.08, 0.85, 0.35);
  buoyGreenMat.roughness = 0.35;
  const buoyRedMat = new PBRMaterial("buoyRed", scene);
  buoyRedMat.albedoColor = new Color3(0.92, 0.18, 0.18);
  buoyRedMat.roughness = 0.35;

  [
    { x: -12, z: 25, green: true },
    { x: 16, z: 25, green: false },
    { x: -24, z: 70, green: true },
    { x: 8, z: 70, green: false },
  ].forEach((b, idx) => {
    const buoy = MeshBuilder.CreateCylinder("buoy" + idx, { diameterTop: 0.6, diameterBottom: 1.8, height: 3.2, tessellation: 10 }, scene);
    buoy.position = new Vector3(b.x, 1.2, b.z);
    buoy.material = b.green ? buoyGreenMat : buoyRedMat;
  });
}
buildGocekFethiye();

// --- Detaylı Lüks Motoryat (PBR Malzemeli) ---
const yachtRoot = new TransformNode("yachtRoot", scene);
yachtRoot.position = new Vector3(0, 0, -25);

const hullMat = new PBRMaterial("hullMat", scene);
hullMat.albedoColor = new Color3(0.97, 0.98, 0.99);
hullMat.metallic = 0.08;
hullMat.roughness = 0.18;

const stripeMat = new PBRMaterial("stripeMat", scene);
stripeMat.albedoColor = new Color3(0.04, 0.18, 0.42);
stripeMat.metallic = 0.25;
stripeMat.roughness = 0.22;

const teakMat = new PBRMaterial("teakMat", scene);
teakMat.albedoTexture = createTeakTexture();
teakMat.roughness = 0.55;

const chromeMat = new PBRMaterial("chromeMat", scene);
chromeMat.albedoColor = new Color3(0.88, 0.9, 0.94);
chromeMat.metallic = 0.95;
chromeMat.roughness = 0.12;

const glassMat = new PBRMaterial("glassMat", scene);
glassMat.albedoColor = new Color3(0.05, 0.16, 0.26);
glassMat.metallic = 0.4;
glassMat.roughness = 0.08;
glassMat.alpha = 0.82;

const cushionMat = new PBRMaterial("cushionMat", scene);
cushionMat.albedoColor = new Color3(0.93, 0.9, 0.84);
cushionMat.roughness = 0.85;

// Yüzme platformu (kıç)
const platform = MeshBuilder.CreateBox("platform", { width: 3.8, height: 0.28, depth: 1.8 }, scene);
platform.position = new Vector3(0, 0.18, -5.2);
platform.material = teakMat;
platform.parent = yachtRoot;

// Ana gövde
const hull = MeshBuilder.CreateBox("hull", { width: 3.9, height: 1.45, depth: 9.2 }, scene);
hull.position = new Vector3(0, 0.55, 0);
hull.material = hullMat;
hull.parent = yachtRoot;

// Alt lacivert şerit
const hullStripe = MeshBuilder.CreateBox("hullStripe", { width: 3.98, height: 0.26, depth: 9.0 }, scene);
hullStripe.position = new Vector3(0, 0.82, 0);
hullStripe.material = stripeMat;
hullStripe.parent = yachtRoot;

// Aerodinamik burun (pruva)
const bow = MeshBuilder.CreateCylinder("bow", { diameterTop: 0.35, diameterBottom: 3.9, height: 4.0, tessellation: 12 }, scene);
bow.rotation.x = Math.PI / 2;
bow.scaling.y = 0.38;
bow.position = new Vector3(0, 0.62, 6.4);
bow.material = hullMat;
bow.parent = yachtRoot;

// Ön güverte tik kaplama
const foreDeck = MeshBuilder.CreateBox("foreDeck", { width: 3.2, height: 0.12, depth: 3.6 }, scene);
foreDeck.position = new Vector3(0, 1.28, 3.6);
foreDeck.material = teakMat;
foreDeck.parent = yachtRoot;

// Ön güneşlenme minderleri
const sunPad = MeshBuilder.CreateBox("sunPad", { width: 2.2, height: 0.22, depth: 2.4 }, scene);
sunPad.position = new Vector3(0, 1.38, 3.8);
sunPad.material = cushionMat;
sunPad.parent = yachtRoot;

// Ana kamara / salon
const cabin = MeshBuilder.CreateBox("cabin", { width: 3.0, height: 1.35, depth: 5.0 }, scene);
cabin.position = new Vector3(0, 1.85, -0.5);
cabin.material = hullMat;
cabin.parent = yachtRoot;

// Yan salon camları
const sideWinL = MeshBuilder.CreateBox("sideWinL", { width: 3.06, height: 0.58, depth: 3.4 }, scene);
sideWinL.position = new Vector3(0, 1.98, -0.5);
sideWinL.material = glassMat;
sideWinL.parent = yachtRoot;

// Ön eğimli cam
const windshield = MeshBuilder.CreateBox("windshield", { width: 2.75, height: 0.78, depth: 1.1 }, scene);
windshield.position = new Vector3(0, 1.98, 2.18);
windshield.rotation.x = -0.42;
windshield.material = glassMat;
windshield.parent = yachtRoot;

// Flybridge tavan & korkuluk
const flybridge = MeshBuilder.CreateBox("flybridge", { width: 2.6, height: 0.18, depth: 3.8 }, scene);
flybridge.position = new Vector3(0, 2.6, -1.0);
flybridge.material = hullMat;
flybridge.parent = yachtRoot;

const arch = MeshBuilder.CreateBox("arch", { width: 2.65, height: 0.9, depth: 0.5 }, scene);
arch.position = new Vector3(0, 3.05, -2.2);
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

// Seyir feneri (Gece modu için)
const navLight = new PointLight("navLight", new Vector3(0, 3.6, -2.2), scene);
navLight.intensity = 0;
navLight.range = 28;
navLight.diffuse = new Color3(1, 0.9, 0.7);
navLight.parent = yachtRoot;

// --- Tekne Arkası Beyaz Su İzi (Wake) ---
const wakePool: { mesh: Mesh; age: number; maxAge: number }[] = [];
const wakeMat = new StandardMaterial("wakeMat", scene);
wakeMat.diffuseColor = new Color3(0.95, 0.99, 1);
wakeMat.emissiveColor = new Color3(0.55, 0.78, 0.88);
wakeMat.alpha = 0.62;

let wakeTimer = 0;
function spawnWake(x: number, z: number, headingRad: number, spd: number) {
  const size = 1.45 + Math.min(Math.abs(spd) * 0.15, 2.1);
  const foam = MeshBuilder.CreateDisc("wake", { radius: size, tessellation: 10 }, scene);
  foam.rotation.x = Math.PI / 2;
  foam.position = new Vector3(x - Math.sin(headingRad) * 5.8, 0.12, z - Math.cos(headingRad) * 5.8);
  foam.material = wakeMat;
  wakePool.push({ mesh: foam, age: 0, maxAge: 1.9 });
}

// --- Kameralar ---
const camera = new ArcRotateCamera("followCam", -Math.PI / 2, 1.2, 22, yachtRoot.position.clone(), scene);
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
    camera.beta = 1.2;
  } else if (cameraMode === 1) {
    camera.radius = 44;
    camera.beta = 0.62;
  } else {
    camera.radius = 11.5;
    camera.beta = 1.32;
  }
});

// --- Gündüz / Gün Batımı / Gece ---
let timeMode = 0;
timeBtn.addEventListener("click", () => {
  timeMode = (timeMode + 1) % 3;
  if (timeMode === 0) {
    timeBtn.textContent = "☀️ GÜNDÜZ";
    scene.fogColor = new Color3(0.62, 0.82, 0.96);
    hemiLight.intensity = 1.0;
    sunLight.intensity = 2.2;
    sunLight.diffuse = new Color3(1.0, 0.96, 0.88);
    oceanMat.albedoColor = new Color3(0.03, 0.45, 0.65);
    skyMat.emissiveColor = new Color3(1, 1, 1);
    sunDisc.isVisible = true;
    navLight.intensity = 0;
    windKnots = 6;
  } else if (timeMode === 1) {
    timeBtn.textContent = "🌅 GÜN BATIMI";
    scene.fogColor = new Color3(0.86, 0.52, 0.36);
    hemiLight.intensity = 0.6;
    sunLight.intensity = 1.6;
    sunLight.diffuse = new Color3(1.0, 0.62, 0.34);
    oceanMat.albedoColor = new Color3(0.08, 0.25, 0.42);
    skyMat.emissiveColor = new Color3(1.0, 0.58, 0.38);
    sunDisc.isVisible = true;
    navLight.intensity = 0.8;
    windKnots = 10;
  } else {
    timeBtn.textContent = "🌙 GECE";
    scene.fogColor = new Color3(0.05, 0.09, 0.18);
    hemiLight.intensity = 0.24;
    sunLight.intensity = 0.35;
    sunLight.diffuse = new Color3(0.65, 0.78, 1.0);
    oceanMat.albedoColor = new Color3(0.01, 0.12, 0.24);
    skyMat.emissiveColor = new Color3(0.08, 0.12, 0.22);
    sunDisc.isVisible = false;
    navLight.intensity = 2.4;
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
  fullMapCtx.fillStyle = "#0b3354";
  fullMapCtx.fillRect(0, 0, w, h);

  fullMapCtx.fillStyle = "#3f6a46";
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
  minimapCtx.fillStyle = "rgba(8, 36, 62, 0.9)";
  minimapCtx.fillRect(0, 0, w, h);

  minimapCtx.fillStyle = "#4d7c54";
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

  // Deniz dokusunu akışkan hareket ettir
  waterTex.uOffset += dt * 0.015;
  waterTex.vOffset += dt * 0.01;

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

  // Su izi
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

  // Dalga salınımı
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

  yachtRoot.position.y = waveY - 0.18;
  yachtRoot.rotation.y = heading;
  yachtRoot.rotation.x = (waveY - waveFront) * 0.15;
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

  // Derinlik
  let minEdgeDist = 120;
  for (const c of colliders) {
    const d = Math.hypot(yachtRoot.position.x - c.x, yachtRoot.position.z - c.z) - c.r;
    if (d < minEdgeDist) minEdgeDist = d;
  }
  depthEl.innerHTML = `${Math.max(2.2, Math.min(48, minEdgeDist * 0.48 + 3.2)).toFixed(1)} <small>m</small>`;

  // En yakın koy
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



