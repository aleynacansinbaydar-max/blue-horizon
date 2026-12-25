import "./style.css";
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

const canvas = document.getElementById("renderCanvas") as HTMLCanvasElement;

const engine = new Engine(canvas, true, {
  preserveDrawingBuffer: false,
  stencil: true,
  antialias: true,
  powerPreference: "high-performance"
});

engine.setHardwareScalingLevel(1 / (window.devicePixelRatio || 1));
