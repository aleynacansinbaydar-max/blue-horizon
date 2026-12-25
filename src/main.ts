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

// --------------------------------------------------
// BLUE HORIZON - YACHT SIMULATOR
// --------------------------------------------------

const canvas = document.getElementById("renderCanvas") as HTMLCanvasElement;

if (!canvas) {
  throw new Error("HTML element bulunamadı: renderCanvas");
}

const engine = new Engine(canvas, true, {
  preserveDrawingBuffer: false,
  stencil: true,
  antialias: false,
  powerPreference: "high-performance"
});

const scene = new Scene(engine);
scene.clearColor = new Color4(0.55, 0.76, 0.88, 1);

// --------------------------------------------------
// GAME STATE
// --------------------------------------------------

type GameMode = "free" | "guest" | "training" | "practice" | "colreg";

let gameMode: GameMode = "free";

let speed = 0;
let throttle = 0;
let rudder = 0;
let heading = 0;
let anchored = false;
let cameraMode = 0;
let timeMode = 0;
let hullIntegrity = 100;

let joystickX = 0;
let joystickY = 0;
let bowThruster = 0;

let targetPosition: L.LatLng | null = null;
let map: L.Map | null = null;
let targetMarker: L.Marker | null = null;
let boatMarker: L.Marker | null = null;

let missionCompleted = false;
let guestPickedUp = false;

// --------------------------------------------------
// DOM HELPERS
// --------------------------------------------------

function getElement<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) {
    throw new Error(`HTML element bulunamadı: ${id}`);
  }
  return element as T;
}

const speedElement = getElement("speed");
const gearElement = getElement("gear");
const depthElement = getElement("depth");
const windElement = getElement("wind");
const zoneElement = getElement("zone");
const compassElement = getElement("compass");

const alertBox = getElement("alertBox");
const throttleInput = getElement<HTMLInputElement>("throttle");
const throttleValue = getElement("throttleValue");

const anchorPanel = getElement("anchorPanel");
const chainSlider = getElement<HTMLInputElement>("chainSlider");
const chainValue = getElement("chainValue");
const anchorAdvice = getElement("anchorAdvice");

const minimap = getElement<HTMLCanvasElement>("minimap");
const minimapContext = minimap.getContext("2d");

const mapModal = getElement("mapModal");
const modeModal = getElement("modeModal");

// --------------------------------------------------
// MATERIALS
// --------------------------------------------------

function material(
  name: string,
  color: Color3,
  pürüzlülük = 0.2
): StandardMaterial {
  const mat = new StandardMaterial(name, scene);
  mat.diffuseColor = color;
  mat.specularColor = new Color3(0.25, 0.25, 0.25);
  const clampedRoughness = Math.max(0.05, Math.min(1, pürüzlülük));
  mat.specularPower = Math.max(8, Math.round(128 * (1 - clampedRoughness)));
  return mat;
}

const seaMaterial = material(
  "sea",
  new Color3(0.025, 0.24, 0.36),
  0.15
);

seaMaterial.alpha = 0.96;

const hullMaterial = material(
  "hull",
  new Color3(0.91, 0.92, 0.88),
  0.25
);

const darkMaterial = material(
  "dark",
  new Color3(0.055, 0.09, 0.12),
  0.35
);

const deckMaterial = material(
  "deck",
  new Color3(0.69, 0.56, 0.38),
  0.55
);

const glassMaterial = material(
  "glass",
  new Color3(0.12, 0.31, 0.40),
  0.1
);

const islandMaterial = material(
  "island",
  new Color3(0.15, 0.32, 0.19),
  0.75
);

const foamMaterial = material(
  "foam",
  new Color3(0.8, 0.92, 0.95),
  0.6
);

// --------------------------------------------------
// LIGHTING
// --------------------------------------------------

const skyLight = new HemisphericLight(
  "skyLight",
  new Vector3(0, 1, 0),
  scene
);

skyLight.intensity = 0.9;

const sunLight = new DirectionalLight(
  "sunLight",
  new Vector3(-0.5, -1, 0.4),
  scene
);

sunLight.position = new Vector3(100, 150, -100);
sunLight.intensity = 1.1;

// --------------------------------------------------
// SEA
// --------------------------------------------------

const sea = MeshBuilder.CreateGround(
  "sea",
  {
    width: 2000,
    height: 2000,
    subdivisions: 2
  },
  scene
);

sea.position.y = -0.5;
sea.material = seaMaterial;

// --------------------------------------------------
// YACHT
// --------------------------------------------------

const yacht = new Mesh("yacht", scene);

const hull = MeshBuilder.CreateBox(
  "hull",
  {
    width: 4.4,
    height: 1.1,
    depth: 12
  },
  scene
);

hull.material = hullMaterial;
hull.parent = yacht;
hull.position.y = 0.25;

const bow = MeshBuilder.CreateCylinder(
  "bow",
  {
    height: 1.1,
    diameterTop: 0,
    diameterBottom: 4.3,
    tessellation: 4
  },
  scene
);

bow.rotation.y = Math.PI / 4;
bow.rotation.x = Math.PI / 2;
bow.scaling.z = 1.35;
bow.material = hullMaterial;
bow.parent = yacht;
bow.position.set(0, 0.25, 6);

const deck = MeshBuilder.CreateBox(
  "deck",
  {
    width: 3.8,
    height: 0.25,
    depth: 8
  },
  scene
);

deck.position.set(0, 0.9, -0.2);
deck.material = deckMaterial;
deck.parent = yacht;

const cabin = MeshBuilder.CreateBox(
  "cabin",
  {
    width: 2.7,
    height: 1.5,
    depth: 3.6
  },
  scene
);

cabin.position.set(0, 1.7, -0.8);
cabin.material = hullMaterial;
cabin.parent = yacht;

const windows = MeshBuilder.CreateBox(
  "windows",
  {
    width: 2.75,
    height: 0.75,
    depth: 3.65
  },
  scene
);

windows.position.set(0, 1.85, -0.8);
windows.material = glassMaterial;
windows.parent = yacht;

const roof = MeshBuilder.CreateBox(
  "roof",
  {
    width: 3.1,
    height: 0.18,
    depth: 4
  },
  scene
);

roof.position.set(0, 2.55, -0.8);
roof.material = hullMaterial;
roof.parent = yacht;

const rearDeck = MeshBuilder.CreateBox(
  "rearDeck",
  {
    width: 3.7,
    height: 0.2,
    depth: 2.2
  },
  scene
);

rearDeck.position.set(0, 0.85, -5);
rearDeck.material = deckMaterial;
rearDeck.parent = yacht;

const mast = MeshBuilder.CreateCylinder(
  "mast",
  {
    height: 2.8,
    diameter: 0.12
  },
  scene
);

mast.position.set(0, 3.8, -0.6);
mast.material = darkMaterial;
mast.parent = yacht;

const radar = MeshBuilder.CreateBox(
  "radar",
  {
    width: 1.1,
    height: 0.08,
    depth: 0.3
  },
  scene
);

radar.position.set(0, 5.15, -0.6);
radar.material = darkMaterial;
radar.parent = yacht;

// Yat marinadan açıkta başlar.
yacht.position.set(18, 0, -65);

// --------------------------------------------------
// CAMERA
// --------------------------------------------------

const camera = new FreeCamera(
  "camera",
  new Vector3(18, 10, -87),
  scene
);
scene.activeCamera = camera;
camera.minZ = 0.1;
camera.maxZ = 3000;
camera.fov = 0.85;
camera.inputs.clear();

function updateCamera(): void {
  const angle = heading;

  let offset: Vector3;

  if (cameraMode === 0) {
    offset = new Vector3(
      Math.sin(angle) * -22,
      10,
      -Math.cos(angle) * 22
    );
  } else if (cameraMode === 1) {
    offset = new Vector3(0, 5, -10);
  } else {
    offset = new Vector3(0, 45, 0);
  }

  camera.position = Vector3.Lerp(
    camera.position,
    yacht.position.add(offset),
    0.08
  );

  camera.setTarget(
    yacht.position.add(new Vector3(0, 1, 0))
  );
}

// --------------------------------------------------
// ISLANDS AND BAYS
// --------------------------------------------------

interface Bay {
  name: string;
  x: number;
  z: number;
  lat: number;
  lng: number;
}

const bays: Bay[] = [
  {
    name: "Göcek Marina",
    x: 18,
    z: -15,
    lat: 36.7535,
    lng: 28.9418
  },
  {
    name: "Bedri Rahmi Koyu",
    x: -115,
    z: 120,
    lat: 36.7335,
    lng: 28.9055
  },
  {
    name: "Sarsala Koyu",
    x: -185,
    z: 245,
    lat: 36.6965,
    lng: 28.8805
  },
  {
    name: "Yassıca Adaları",
    x: -35,
    z: 155,
    lat: 36.7405,
    lng: 28.9185
  },
  {
    name: "Fethiye Körfezi",
    x: 205,
    z: 135,
    lat: 36.6215,
    lng: 29.1055
  },
  {
    name: "Ece Saray Marina",
    x: 240,
    z: 190,
    lat: 36.6225,
    lng: 29.1050
  },
  {
    name: "Ölüdeniz",
    x: 280,
    z: -110,
    lat: 36.5485,
    lng: 29.1150
  }
];

const obstacles: {
  x: number;
  z: number;
  radius: number;
}[] = [];

function createIsland(
  x: number,
  z: number,
  radius: number
): void {
  const island = MeshBuilder.CreateCylinder(
    "island",
    {
      height: 5,
      diameter: radius * 2,
      tessellation: 12
    },
    scene
  );

  island.position.set(x, 1.5, z);
  island.material = islandMaterial;

  obstacles.push({ x, z, radius });
}

createIsland(-90, 40, 45);
createIsland(-160, 190, 35);
createIsland(-25, 260, 50);
createIsland(120, -160, 45);
createIsland(350, 60, 55);
createIsland(390, 250, 65);
createIsland(-310, -70, 55);

// --------------------------------------------------
// MARINA DOCK AND PASSENGERS
// --------------------------------------------------

const marinaX = 18;
const marinaZ = -15;

const dock = MeshBuilder.CreateBox(
  "marina-dock",
  { width: 13, height: 0.7, depth: 32 },
  scene
);

dock.position.set(marinaX, 0, marinaZ);
dock.material = deckMaterial;

const passengerMaterial = material(
  "passenger-clothes",
  new Color3(0.9, 0.48, 0.15)
);

const skinMaterial = material(
  "passenger-skin",
  new Color3(0.75, 0.52, 0.36)
);

const passengers: Mesh[] = [];

function createPassenger(x: number, z: number): Mesh {
  const person = new Mesh("passenger-root", scene);
  person.position.set(x, 0, z);

  const body = MeshBuilder.CreateCylinder(
    "passenger-body",
    { height: 1.25, diameter: 0.42 },
    scene
  );

  body.position.y = 0.75;
  body.material = passengerMaterial;
  body.parent = person;

  const head = MeshBuilder.CreateSphere(
    "passenger-head",
    { diameter: 0.42 },
    scene
  );

  head.position.y = 1.55;
  head.material = skinMaterial;
  head.parent = person;

  return person;
}

passengers.push(createPassenger(14, -28));
passengers.push(createPassenger(18, -28));
passengers.push(createPassenger(22, -28));

// --------------------------------------------------
// WORLD LABELS
// --------------------------------------------------

function createLabel(
  name: string,
  x: number,
  z: number
): void {
  const texture = new DynamicTexture(
    `label-${name}`,
    { width: 512, height: 128 },
    scene,
    false
  );

  texture.hasAlpha = true;

  const context = texture.getContext() as unknown as CanvasRenderingContext2D;
  context.font = "bold 42px Arial";
  context.fillStyle = "white";
  context.textAlign = "center";
  context.fillText(name, 256, 75);
  texture.update();

  const label = MeshBuilder.CreatePlane(
    `label-${name}`,
    { width: 32, height: 8 },
    scene
  );

  const labelMaterial = new StandardMaterial(
    `labelMat-${name}`,
    scene
  );

  labelMaterial.diffuseTexture = texture;
  labelMaterial.opacityTexture = texture;
  labelMaterial.emissiveColor = Color3.White();
  labelMaterial.disableLighting = true;

  label.material = labelMaterial;
  label.position.set(x, 12, z);
  label.billboardMode = Mesh.BILLBOARDMODE_ALL;
}

bays.forEach((bay) => {
  createLabel(bay.name, bay.x, bay.z);
});

// --------------------------------------------------
// WATER WAKE
// --------------------------------------------------

const wakeParts: Mesh[] = [];

for (let i = 0; i < 5; i++) {
  const foam = MeshBuilder.CreateBox(
    `wake-${i}`,
    {
      width: 1.3,
      height: 0.04,
      depth: 2.2
    },
    scene
  );

  foam.material = foamMaterial;
  foam.parent = yacht;
  foam.position.set(0, 0.1, -8 - i * 2.5);
  foam.scaling.x = 0.6;
  wakeParts.push(foam);
}

// --------------------------------------------------
// MOVEMENT
// --------------------------------------------------

function normalizeAngle(angle: number): number {
  return ((angle % (Math.PI * 2)) + Math.PI * 2) %
    (Math.PI * 2);
}

function updateMovement(delta: number): void {
  const dt = Math.min(delta, 0.05);

  if (anchored) {
    speed *= 0.94;

    if (Math.abs(speed) < 0.02) {
      speed = 0;
    }

    return;
  }

  const effectiveThrottle = Math.abs(joystickY) > 0.05
    ? joystickY * 100
    : throttle;

  const desiredSpeed = effectiveThrottle * 0.085;
  speed += (desiredSpeed - speed) * dt * 1.2;

  const steeringEffect =
    0.22 + Math.min(1, Math.abs(speed) / 2.5);

  const reverseDirection = speed < -0.1 ? -1 : 1;

  heading = normalizeAngle(
    heading +
      rudder *
      steeringEffect *
      reverseDirection *
      dt *
      0.8
  );

  const forward = new Vector3(
    Math.sin(heading),
    0,
    Math.cos(heading)
  );

  const sideways = new Vector3(
    Math.cos(heading),
    0,
    -Math.sin(heading)
  );

  yacht.position.addInPlace(
    forward.scale(speed * dt * 7)
  );

  yacht.position.addInPlace(
    sideways.scale(bowThruster * dt * 3)
  );

  yacht.rotation.y = heading;

  yacht.rotation.z =
    -rudder * Math.min(0.12, Math.abs(speed) * 0.012);

  yacht.rotation.x =
    Math.sin(performance.now() * 0.001) *
    Math.min(0.035, Math.abs(speed) * 0.003);

  const knots = Math.abs(speed) * 1.9;
  speedElement.textContent = knots.toFixed(1);

  gearElement.textContent =
    effectiveThrottle > 3 ? "F" :
    effectiveThrottle < -3 ? "R" : "N";

  wakeParts.forEach((part) => {
    part.visibility = Math.abs(speed) > 0.4 ? 1 : 0;
  });

  checkCollisions();
  updateZone();
}

// --------------------------------------------------
// COLLISIONS
// --------------------------------------------------

function showAlert(message: string): void {
  alertBox.textContent = message;
  alertBox.classList.remove("hidden");

  window.setTimeout(() => {
    alertBox.classList.add("hidden");
  }, 2500);
}

function checkCollisions(): void {
  for (const obstacle of obstacles) {
    const dx = yacht.position.x - obstacle.x;
    const dz = yacht.position.z - obstacle.z;

    const distance = Math.sqrt(dx * dx + dz * dz);

    if (distance < obstacle.radius + 5) {
      speed = 0;
      throttle = 0;
      joystickY = 0;
      throttleInput.value = "0";
      throttleValue.textContent = "0%";

      hullIntegrity = Math.max(0, hullIntegrity - 2);

      showAlert(
        `KARA TEMASI! Gövde durumu: %${hullIntegrity}`
      );

      yacht.position.x +=
        (dx / Math.max(distance, 0.1)) * 2;

      yacht.position.z +=
        (dz / Math.max(distance, 0.1)) * 2;
    }
  }
}

// --------------------------------------------------
// ZONE AND DEPTH
// --------------------------------------------------

function updateZone(): void {
  let nearest = bays[0];
  let shortest = Infinity;

  for (const bay of bays) {
    const dx = yacht.position.x - bay.x;
    const dz = yacht.position.z - bay.z;
    const distance = Math.sqrt(dx * dx + dz * dz);

    if (distance < shortest) {
      shortest = distance;
      nearest = bay;
    }
  }

  zoneElement.textContent =
    shortest < 100 ? nearest.name : "Göcek Körfezi";

  const depth = Math.max(
    3,
    22 - Math.max(0, 120 - shortest) * 0.12
  );

  depthElement.textContent = depth.toFixed(1);

  if (depth < 5 && Math.abs(speed) > 2) {
    showAlert("SIĞ SU UYARISI!");
  }
}

// --------------------------------------------------
// THROTTLE
// --------------------------------------------------

throttleInput.addEventListener("input", () => {
  throttle = Number(throttleInput.value);
  throttleValue.textContent = `${Math.round(throttle)}%`;
});

// --------------------------------------------------
// KEYBOARD CONTROLS
// --------------------------------------------------

const keys = new Set<string>();

window.addEventListener("keydown", (event) => {
  keys.add(event.key.toLowerCase());

  if (
    ["arrowup", "arrowdown", "arrowleft", "arrowright", " "]
      .includes(event.key.toLowerCase())
  ) {
    event.preventDefault();
  }
});

window.addEventListener("keyup", (event) => {
  keys.delete(event.key.toLowerCase());
});

window.addEventListener("blur", () => {
  keys.clear();
  joystickX = 0;
  joystickY = 0;
  bowThruster = 0;
});

function updateKeyboard(): void {
  rudder = joystickX;
  bowThruster = 0;

  if (keys.has("a") || keys.has("arrowleft")) {
    rudder = -1;
  }

  if (keys.has("d") || keys.has("arrowright")) {
    rudder = 1;
  }

  if (keys.has("q")) {
    bowThruster = -1;
  }

  if (keys.has("e")) {
    bowThruster = 1;
  }

  if (keys.has("w") || keys.has("arrowup")) {
    throttle = 65;
    throttleInput.value = "65";
  }

  if (keys.has("s") || keys.has("arrowdown")) {
    throttle = -45;
    throttleInput.value = "-45";
  }

  if (
    !keys.has("w") &&
    !keys.has("arrowup") &&
    !keys.has("s") &&
    !keys.has("arrowdown")
  ) {
    throttle = Number(throttleInput.value);
  }

  throttleValue.textContent = `${Math.round(throttle)}%`;
}

// --------------------------------------------------
// MOBILE JOYSTICK
// --------------------------------------------------

const joystickBase = getElement("joystick-base");
const joystickKnob = getElement("joystick-knob");

let joystickActive = false;

function moveJoystick(event: PointerEvent): void {
  if (!joystickActive) return;

  const rect = joystickBase.getBoundingClientRect();

  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;

  const maxDistance = rect.width * 0.32;

  let dx = event.clientX - centerX;
  let dy = event.clientY - centerY;

  const distance = Math.sqrt(dx * dx + dy * dy);

  if (distance > maxDistance) {
    dx = (dx / distance) * maxDistance;
    dy = (dy / distance) * maxDistance;
  }

  joystickX = Math.max(-1, Math.min(1, dx / maxDistance));
  joystickY = Math.max(-1, Math.min(1, -dy / maxDistance));

  joystickKnob.style.transform =
    `translate(${dx}px, ${dy}px)`;
}

function releaseJoystick(): void {
  joystickActive = false;
  joystickX = 0;
  joystickY = 0;
  joystickKnob.style.transform = "translate(0, 0)";
}

joystickBase.addEventListener("pointerdown", (event) => {
  joystickActive = true;
  joystickBase.setPointerCapture(event.pointerId);
  moveJoystick(event);
});

joystickBase.addEventListener("pointermove", moveJoystick);
joystickBase.addEventListener("pointerup", releaseJoystick);
joystickBase.addEventListener("pointercancel", releaseJoystick);

// --------------------------------------------------
// ANCHOR
// --------------------------------------------------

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

    showAlert("Demir atıldı.");
    getElement("anchorBtn").textContent = "⚓ DEMİR AL";
  } else {
    anchored = false;

    showAlert("Demir alındı.");
    getElement("anchorBtn").textContent = "⚓ DEMİR";
  }
}

getElement("anchorBtn").addEventListener("click", () => {
  anchorPanel.classList.toggle("hidden");
});

getElement("closeAnchor").addEventListener("click", () => {
  anchorPanel.classList.add("hidden");
});

getElement("anchorBtn").addEventListener("dblclick", toggleAnchor);

chainSlider.addEventListener("input", () => {
  chainValue.textContent = chainSlider.value;
});

chainSlider.addEventListener("change", () => {
  const depth = Number(depthElement.textContent);
  const chain = Number(chainSlider.value);

  if (chain < depth * 3) {
    anchorAdvice.textContent =
      "Zincir kısa olabilir. Daha fazla zincir ver.";
  } else {
    anchorAdvice.textContent =
      "Zincir uzunluğu uygun görünüyor.";
  }
});

// --------------------------------------------------
// CAMERA BUTTON
// --------------------------------------------------

getElement("cameraBtn").addEventListener("click", () => {
  cameraMode = (cameraMode + 1) % 3;

  const names = ["Takip", "Yakın", "Üstten"];
  showAlert(`Kamera: ${names[cameraMode]}`);
});

// --------------------------------------------------
// DAY / NIGHT
// --------------------------------------------------

function updateTimeMode(): void {
  timeMode = (timeMode + 1) % 3;

  if (timeMode === 0) {
    scene.clearColor = new Color4(0.55, 0.76, 0.88, 1);
    sunLight.intensity = 1.1;
    skyLight.intensity = 0.9;
    getElement("timeBtn").textContent = "☀️";
  } else if (timeMode === 1) {
    scene.clearColor = new Color4(0.9, 0.45, 0.25, 1);
    sunLight.intensity = 0.55;
    skyLight.intensity = 0.65;
    getElement("timeBtn").textContent = "🌅";
  } else {
    scene.clearColor = new Color4(0.015, 0.035, 0.1, 1);
    sunLight.intensity = 0.12;
    skyLight.intensity = 0.2;
    getElement("timeBtn").textContent = "🌙";
  }
}

getElement("timeBtn").addEventListener("click", updateTimeMode);

// --------------------------------------------------
// MAP COORDINATES
// --------------------------------------------------

const originLat = 36.7535;
const originLng = 28.9418;

// Simülasyon koordinatları yaklaşık değerlerdir.
// Gerçek navigasyon için kullanılmamalıdır.

function worldToLatLng(x: number, z: number): L.LatLng {
  const metersPerDegreeLat = 111320;
  const metersPerDegreeLng =
    111320 * Math.cos(originLat * Math.PI / 180);

  const simulatedMetersPerUnit = 5;

  return L.latLng(
    originLat + (z * simulatedMetersPerUnit) / metersPerDegreeLat,
    originLng + (x * simulatedMetersPerUnit) / metersPerDegreeLng
  );
}

function distanceNm(a: L.LatLng, b: L.LatLng): number {
  const R = 6371000;
  const lat1 = a.lat * Math.PI / 180;
  const lat2 = b.lat * Math.PI / 180;

  const dLat = (b.lat - a.lat) * Math.PI / 180;
  const dLng = (b.lng - a.lng) * Math.PI / 180;

  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) *
    Math.cos(lat2) *
    Math.sin(dLng / 2) ** 2;

  const meters = 2 * R * Math.asin(Math.sqrt(h));

  return meters / 1852;
}

// --------------------------------------------------
// LEAFLET MAP
// --------------------------------------------------

function initializeMap(): void {
  if (map) return;

  map = L.map("full-map").setView(
    [originLat, originLng],
    13
  );

  L.tileLayer(
    "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19
    }
  ).addTo(map);

  for (const bay of bays) {
    L.marker([bay.lat, bay.lng])
      .addTo(map)
      .bindPopup(`<strong>${bay.name}</strong><br>Simülasyon noktası`);
  }

  boatMarker = L.marker(
    [originLat, originLng],
    {
      title: "Yatın konumu"
    }
  ).addTo(map).bindPopup("Yatın konumu");

  map.on("click", (event: L.LeafletMouseEvent) => {
    targetPosition = event.latlng;

    if (targetMarker) {
      targetMarker.remove();
    }

    targetMarker = L.marker(event.latlng)
      .addTo(map!)
      .bindPopup("Hedef noktan")
      .openPopup();

    updateTargetInfo();
  });
}

function updateTargetInfo(): void {
  if (!targetPosition) return;

  const current = worldToLatLng(
    yacht.position.x,
    yacht.position.z
  );

  const distance = distanceNm(current, targetPosition);

  getElement("targetInfo").textContent =
    `Hedefe kalan yaklaşık mesafe: ${distance.toFixed(2)} deniz mili`;

  getElement("map-distance").textContent =
    `Hedef: ${distance.toFixed(2)} NM`;
}

function updateBoatMarker(): void {
  if (!map || !boatMarker) return;

  const position = worldToLatLng(
    yacht.position.x,
    yacht.position.z
  );

  boatMarker.setLatLng(position);

  if (targetPosition) {
    updateTargetInfo();
  }
}

function openMap(): void {
  mapModal.classList.remove("hidden");
  initializeMap();

  window.setTimeout(() => {
    map?.invalidateSize();
  }, 100);
}

getElement("mapBtn").addEventListener("click", openMap);
getElement("expandMapBtn").addEventListener("click", openMap);

getElement("closeMap").addEventListener("click", () => {
  mapModal.classList.add("hidden");
});

getElement("clearTargetBtn").addEventListener("click", () => {
  targetPosition = null;

  if (targetMarker) {
    targetMarker.remove();
    targetMarker = null;
  }

  getElement("targetInfo").textContent =
    "Hedef seçilmedi.";

  getElement("map-distance").textContent =
    "Hedef seçilmedi";
});

// --------------------------------------------------
// MINIMAP
// --------------------------------------------------

function drawMinimap(): void {
  if (!minimapContext) return;

  const ctx = minimapContext;
  const width = minimap.width;
  const height = minimap.height;

  ctx.clearRect(0, 0, width, height);

  ctx.fillStyle = "#15536c";
  ctx.fillRect(0, 0, width, height);

  const scale = 0.35;

  for (const obstacle of obstacles) {
    const x = width / 2 +
      (obstacle.x - yacht.position.x) * scale;

    const y = height / 2 +
      (obstacle.z - yacht.position.z) * scale;

    ctx.fillStyle = "#527c52";
    ctx.beginPath();
    ctx.arc(
      x,
      y,
      Math.max(4, obstacle.radius * scale),
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  ctx.save();
  ctx.translate(width / 2, height / 2);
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

// --------------------------------------------------
// GAME MODES
// --------------------------------------------------

function startMode(mode: GameMode): void {
  gameMode = mode;
  missionCompleted = false;
  guestPickedUp = false;

  passengers.forEach((person) => {
    person.setEnabled(true);
  });

  if (mode === "guest") {
    yacht.position.set(18, 0, -65);
    speed = 0;
    throttle = 0;
    rudder = 0;
    joystickY = 0;
    anchored = false;
    throttleInput.value = "0";
    throttleValue.textContent = "0%";

    targetPosition = L.latLng(36.7535, 28.9418);
  }

  modeModal.classList.add("hidden");

  switch (mode) {
    case "free":
      showAlert("Serbest seyir başladı.");
      break;

    case "guest":
      showAlert("Misafir transferi başladı. Göcek Marina'ya git.");
      break;

    case "training":
      showAlert("Manevra eğitimi: Hızını düşür ve yanaş.");
      break;

    case "practice":
      showAlert("Manevra pratiği başladı.");
      break;

    case "colreg":
      showAlert("COLREG eğitimi başladı. Trafiği gözlemle.");
      break;
  }
}

document.querySelectorAll<HTMLButtonElement>("[data-mode]")
  .forEach((button) => {
    button.addEventListener("click", () => {
      const mode = button.dataset.mode as GameMode;
      startMode(mode);
    });
  });

// --------------------------------------------------
// MISSION CHECKS
// --------------------------------------------------

function checkMissions(): void {
  if (gameMode !== "guest" || missionCompleted) {
    return;
  }

  const pickup = bays[0];
  const destination = bays[1];

  const pickupDistance = Math.hypot(
    yacht.position.x - pickup.x,
    yacht.position.z - pickup.z
  );

  const destinationDistance = Math.hypot(
    yacht.position.x - destination.x,
    yacht.position.z - destination.z
  );

  // Göcek Marina: yolcu alma
  if (!guestPickedUp && pickupDistance < 22) {
    if (Math.abs(speed) < 1.5) {
      passengers.forEach((person) => {
        person.setEnabled(false);
      });

      guestPickedUp = true;

      showAlert(
        "Yolcular yata bindi! Şimdi Bedri Rahmi Koyu'na git."
      );

      targetPosition = L.latLng(
        destination.lat,
        destination.lng
      );

      return;
    }

    showAlert("Yolcu almak için hızını düşür!");
    return;
  }

  // Bedri Rahmi Koyu: yolcu bırakma
  if (guestPickedUp && destinationDistance < 22) {
    if (Math.abs(speed) < 1.5) {
      missionCompleted = true;

      showAlert(
        "Transfer tamamlandı! Yolcular güvenle indirildi."
      );
    } else {
      showAlert("Yolcuları indirmek için hızını düşür!");
    }
  }
}

// --------------------------------------------------
// COMPASS AND WIND
// --------------------------------------------------

function updateCompass(): void {
  const degrees = (normalizeAngle(heading) * 180) / Math.PI;

  compassElement.textContent =
    `${Math.round(degrees).toString().padStart(3, "0")}°`;

  windElement.textContent = "8 kn";
}

// --------------------------------------------------
// MAIN LOOP
// --------------------------------------------------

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

// --------------------------------------------------
// RESIZE
// --------------------------------------------------

window.addEventListener("resize", () => {
  engine.resize();
});

// --------------------------------------------------
// INITIAL STATE
// --------------------------------------------------

throttleInput.value = "0";
throttleValue.textContent = "0%";

showAlert("Blue Horizon'a hoş geldin kaptan!");
