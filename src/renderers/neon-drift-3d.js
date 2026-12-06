// Neon Drift: Apex Circuit — Cinematic 3D Arcade Racing Engine (Three.js) V2
// High-Visibility Lighting, Tokyo Midnight Highway, Procedural PBR Supercar, Streetlights, Tunnels & Volumetric FX

import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

export class NeonDrift3DRenderer {
  constructor() {
    this.container = null;
    this.canvas2d = null;
    this.canvas3d = null;
    this.scene = null;
    this.camera = null;
    this.renderer = null;

    // Quality profiles
    this.quality = 'ULTRA';
    const defaultDpr = typeof window !== 'undefined' && window.devicePixelRatio ? window.devicePixelRatio : 2;
    this.qualitySettings = {
      ULTRA: { dpr: Math.min(defaultDpr, 2), shadows: true, particles: 140, reflections: true, buildingCount: 52 },
      HIGH:  { dpr: Math.min(defaultDpr, 1.5), shadows: true, particles: 90, reflections: true, buildingCount: 40 },
      MED:   { dpr: 1.0, shadows: false, particles: 50, reflections: false, buildingCount: 26 },
      LOW:   { dpr: 1.0, shadows: false, particles: 25, reflections: false, buildingCount: 16 }
    };

    // Brightness / Exposure (Crisp Midnight Highway)
    this.exposure = 1.35;

    // Subsystems
    this.car = null;
    this.carWheels = [];
    this.headlights = [];
    this.brakeLights = [];
    this.underglowLight = null;
    this.exhaustGlows = [];
    this.roadMesh = null;
    this.curbLeftMesh = null;
    this.curbRightMesh = null;
    this.barrierLeftMesh = null;
    this.barrierRightMesh = null;
    this.gantryMesh = null;
    this.buildings = [];
    this.streetlights = [];
    this.tunnelRings = [];
    this.overheadGantries = [];
    this.trafficMeshPool = [];
    this.obstacleMeshPool = [];
    this.apexMeshPool = [];
    this.hemiLight = null;
    this.ambientLight = null;
    this.moonLight = null;
    this.sodiumLight = null;
    this.smokePoints = null;
    this.smokePool = [];
    this.skidMesh = null;
    this.skidPoints = [];

    // Camera chase state
    this.cameraTarget = new THREE.Vector3();
    this.cameraPos = new THREE.Vector3();
    this.cameraFov = 56;
    this.currentFov = 56;

    // Animation & State tracking
    this.wheelRotation = 0;
    this.active = false;
  }

  // =========================================================================
  // INITIALIZATION & SCENE SETUP
  // =========================================================================

  init(container, canvas2d) {
    if (!container || typeof document === 'undefined') return false;
    this.container = container;
    this.canvas2d = canvas2d;

    try {
      // 1. Create WebGL canvas beneath 2D canvas
      this.canvas3d = document.createElement('canvas');
      this.canvas3d.id = 'neon3dCanvas';
      this.canvas3d.style.position = 'absolute';
      this.canvas3d.style.top = '0';
      this.canvas3d.style.left = '0';
      this.canvas3d.style.width = '100%';
      this.canvas3d.style.height = '100%';
      this.canvas3d.style.zIndex = '1';
      this.canvas3d.style.pointerEvents = 'none';

      // Ensure 2D canvas sits cleanly above 3D viewport for crisp HUD
      if (this.canvas2d) {
        this.canvas2d.style.position = 'relative';
        this.canvas2d.style.zIndex = '2';
        this.canvas2d.style.background = 'transparent';
      }

      this.container.insertBefore(this.canvas3d, this.canvas2d);

      // 2. Initialize Three.js Renderer
      const width = this.container.clientWidth || 960;
      const height = this.container.clientHeight || 540;

      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas3d,
        antialias: true,
        powerPreference: 'high-performance',
        alpha: false
      });
      this.renderer.setSize(width, height);
      this.renderer.setPixelRatio(this.qualitySettings[this.quality].dpr);
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = this.exposure;
      this.renderer.shadowMap.enabled = this.qualitySettings[this.quality].shadows;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      // 3. Scene & Bright Atmospheric Night Sky + PMREM Environment Reflections
      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x091326); // Rich midnight navy
      this.scene.fog = new THREE.FogExp2(0x0c1933, 0.0032); // Atmospheric blue mist

      try {
        this.pmrem = new THREE.PMREMGenerator(this.renderer);
        const roomEnv = new RoomEnvironment();
        this.envRT = this.pmrem.fromScene(roomEnv, 0.04);
        this.scene.environment = this.envRT.texture;
        if ('environmentIntensity' in this.scene) this.scene.environmentIntensity = 0.22;
        roomEnv.dispose();
      } catch (_) {}

      // 4. Perspective Camera
      this.camera = new THREE.PerspectiveCamera(56, width / height, 0.1, 450);
      this.camera.position.set(0, 2.85, -7.2);
      this.camera.lookAt(0, 1.25, 18.0);

      // 5. Build Scene Layers
      this.setupLighting();
      this.buildSportsCar();
      this.buildRoadNetwork();
      this.buildTokyoEnvironment();
      this.buildDriftFX();
      this.buildTrafficCars();

      // Window resize listener
      this.handleResize = this.handleResize.bind(this);
      window.addEventListener('resize', this.handleResize);

      this.active = true;
      return true;
    } catch (err) {
      console.warn('NeonDrift3D: WebGL initialization failed, falling back to 2D canvas.', err);
      this.active = false;
      return false;
    }
  }

  handleResize() {
    if (!this.renderer || !this.camera || !this.container) return;
    const width = this.container.clientWidth || 960;
    const height = this.container.clientHeight || 540;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    if (this.composer) this.composer.setSize(width, height);
  }

  setQuality(qualityKey) {
    if (!this.qualitySettings[qualityKey]) return;
    this.quality = qualityKey;
    const cfg = this.qualitySettings[qualityKey];
    if (this.renderer) {
      this.renderer.setPixelRatio(cfg.dpr);
      this.renderer.shadowMap.enabled = cfg.shadows;
    }
  }

  setExposure(val) {
    this.exposure = Math.max(0.8, Math.min(3.0, val));
    if (this.renderer) {
      this.renderer.toneMappingExposure = this.exposure;
    }
  }

  // =========================================================================
  // HIGH-VISIBILITY LIGHTING & ATMOSPHERE
  // =========================================================================

  setupLighting() {
    // 1. Hemisphere Light: Bright cyan-blue sky top + warm slate-asphalt ground bounce
    // Ensures road, vehicle underside, barriers, and buildings are permanently visible
    this.hemiLight = new THREE.HemisphereLight(0x7dd3fc, 0x1e293b, 1.65);
    this.hemiLight.position.set(0, 50, 0);
    this.scene.add(this.hemiLight);

    // 2. Ambient Fill Light (Rich indigo-navy fill)
    this.ambientLight = new THREE.AmbientLight(0x223654, 1.45);
    this.scene.add(this.ambientLight);

    // 3. Directional Key Light (Distant Tokyo city skyline / moonlight key)
    this.moonLight = new THREE.DirectionalLight(0xa5c9ff, 2.1);
    this.moonLight.position.set(30, 50, -25);
    if (this.qualitySettings[this.quality].shadows) {
      this.moonLight.castShadow = true;
      this.moonLight.shadow.mapSize.width = 1024;
      this.moonLight.shadow.mapSize.height = 1024;
      this.moonLight.shadow.camera.near = 0.5;
      this.moonLight.shadow.camera.far = 140;
      this.moonLight.shadow.camera.left = -30;
      this.moonLight.shadow.camera.right = 30;
      this.moonLight.shadow.camera.top = 30;
      this.moonLight.shadow.camera.bottom = -30;
      this.moonLight.shadow.bias = -0.0008;
    }
    this.scene.add(this.moonLight);

    // 4. Highway Sodium Lighting Fill (Warm amber road wash)
    this.sodiumLight = new THREE.DirectionalLight(0xffbe6b, 0.9);
    this.sodiumLight.position.set(-25, 25, 40);
    this.scene.add(this.sodiumLight);
  }

  // =========================================================================
  // 3D PROCEDURAL SPORTS CAR (Apex GT-R Spec V2)
  // =========================================================================

  buildSportsCar() {
    this.car = new THREE.Group();
    this.car.name = 'PlayerCar';

    // Premium PBR Materials
    const paintMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xee1638, // Vivid Crimson Apex Red
      emissive: 0x330008,
      emissiveIntensity: 0.35,
      metalness: 0.92,
      roughness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      reflectivity: 1.0
    });

    const carbonMaterial = new THREE.MeshStandardMaterial({
      color: 0x181a20,
      metalness: 0.55,
      roughness: 0.55
    });

    const glassMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x09101d,
      metalness: 0.2,
      roughness: 0.04,
      transmission: 0.7,
      transparent: true,
      opacity: 0.92
    });

    const chromeMaterial = new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      metalness: 0.98,
      roughness: 0.1
    });

    const rubberMaterial = new THREE.MeshStandardMaterial({
      color: 0x1c1e24,
      metalness: 0.05,
      roughness: 0.78
    });

    const headlightGlass = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xd6f4ff,
      emissiveIntensity: 4.5,
      roughness: 0.1
    });

    const taillightGlass = new THREE.MeshStandardMaterial({
      color: 0xff1122,
      emissive: 0xff0018,
      emissiveIntensity: 3.5,
      roughness: 0.1
    });
    this.taillightMaterial = taillightGlass;

    // 1. Lower Chassis & Aerodynamic Carbon Side Skirts
    const chassisGeo = new THREE.BoxGeometry(1.92, 0.32, 4.3);
    const chassis = new THREE.Mesh(chassisGeo, carbonMaterial);
    chassis.position.y = 0.34;
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    this.car.add(chassis);

    // 2. Main Sculpted Body Shell
    const bodyGeo = new THREE.BoxGeometry(1.84, 0.46, 4.15);
    const body = new THREE.Mesh(bodyGeo, paintMaterial);
    body.position.y = 0.59;
    body.castShadow = true;
    this.car.add(body);

    // Muscular Rear Haunches / Flared Wheel Arches (Wide-body Stance)
    for (const fx of [-0.96, 0.96]) {
      const archGeo = new THREE.BoxGeometry(0.18, 0.42, 1.4);
      const arch = new THREE.Mesh(archGeo, paintMaterial);
      arch.position.set(fx, 0.62, -1.15);
      arch.castShadow = true;
      this.car.add(arch);
    }

    // Front Sloped Nose / Sculpted Hood with Scoop
    const hoodGeo = new THREE.BoxGeometry(1.76, 0.22, 1.42);
    const hood = new THREE.Mesh(hoodGeo, paintMaterial);
    hood.position.set(0, 0.65, 1.25);
    hood.rotation.x = -0.12;
    hood.castShadow = true;
    this.car.add(hood);

    // Hood Air Scoop
    const scoopGeo = new THREE.BoxGeometry(0.48, 0.08, 0.38);
    const scoop = new THREE.Mesh(scoopGeo, carbonMaterial);
    scoop.position.set(0, 0.77, 1.1);
    this.car.add(scoop);

    // 3. Cabin & Greenhouse (Tapered sports car roof)
    const cabinGeo = new THREE.BoxGeometry(1.44, 0.45, 2.08);
    const cabin = new THREE.Mesh(cabinGeo, paintMaterial);
    cabin.position.set(0, 0.96, -0.2);
    cabin.castShadow = true;
    this.car.add(cabin);

    // Front Windshield
    const windshieldGeo = new THREE.PlaneGeometry(1.38, 0.64);
    const windshield = new THREE.Mesh(windshieldGeo, glassMaterial);
    windshield.position.set(0, 0.97, 0.83);
    windshield.rotation.x = -0.55;
    this.car.add(windshield);

    // Rear Windshield
    const rearGlassGeo = new THREE.PlaneGeometry(1.34, 0.66);
    const rearGlass = new THREE.Mesh(rearGlassGeo, glassMaterial);
    rearGlass.position.set(0, 0.95, -1.23);
    rearGlass.rotation.x = 0.52;
    rearGlass.rotation.y = Math.PI;
    this.car.add(rearGlass);

    // Side Windows
    const sideGlassGeo = new THREE.PlaneGeometry(1.88, 0.37);
    const leftGlass = new THREE.Mesh(sideGlassGeo, glassMaterial);
    leftGlass.position.set(-0.73, 0.95, -0.2);
    leftGlass.rotation.y = -Math.PI / 2;
    this.car.add(leftGlass);

    const rightGlass = new THREE.Mesh(sideGlassGeo, glassMaterial);
    rightGlass.position.set(0.73, 0.95, -0.2);
    rightGlass.rotation.y = Math.PI / 2;
    this.car.add(rightGlass);

    // Aerodynamic Side Mirrors
    for (const mx of [-0.94, 0.94]) {
      const mirrorGroup = new THREE.Group();
      mirrorGroup.position.set(mx, 0.88, 0.56);

      const stalkGeo = new THREE.BoxGeometry(0.12, 0.04, 0.06);
      const stalk = new THREE.Mesh(stalkGeo, carbonMaterial);
      mirrorGroup.add(stalk);

      const mirrorHousingGeo = new THREE.BoxGeometry(0.16, 0.12, 0.18);
      const housing = new THREE.Mesh(mirrorHousingGeo, paintMaterial);
      housing.position.set(mx > 0 ? 0.08 : -0.08, 0.03, 0);
      mirrorGroup.add(housing);

      const mirrorFaceGeo = new THREE.PlaneGeometry(0.14, 0.1);
      const mirrorFace = new THREE.Mesh(mirrorFaceGeo, chromeMaterial);
      mirrorFace.position.set(mx > 0 ? 0.08 : -0.08, 0.03, -0.095);
      mirrorFace.rotation.y = Math.PI;
      mirrorGroup.add(mirrorFace);

      this.car.add(mirrorGroup);
    }

    // 4. Front Aero Splitter & Carbon Air Dam
    const splitterGeo = new THREE.BoxGeometry(1.92, 0.08, 0.48);
    const splitter = new THREE.Mesh(splitterGeo, carbonMaterial);
    splitter.position.set(0, 0.22, 2.18);
    this.car.add(splitter);

    // 5. Rear Carbon Diffuser with 4 Vertical Aerodynamic Vortex Fins
    const diffuserGeo = new THREE.BoxGeometry(1.88, 0.2, 0.44);
    const diffuser = new THREE.Mesh(diffuserGeo, carbonMaterial);
    diffuser.position.set(0, 0.28, -2.14);
    this.car.add(diffuser);

    for (const dx of [-0.65, -0.22, 0.22, 0.65]) {
      const finGeo = new THREE.BoxGeometry(0.04, 0.18, 0.38);
      const fin = new THREE.Mesh(finGeo, carbonMaterial);
      fin.position.set(dx, 0.26, -2.15);
      this.car.add(fin);
    }

    // Quad Stainless Steel Exhaust Tips with Glowing Heat Rings
    this.exhaustGlows = [];
    for (let i = -1; i <= 1; i += 2) {
      for (let j = 0; j < 2; j++) {
        const exhaustGeo = new THREE.CylinderGeometry(0.068, 0.068, 0.26, 12);
        const exhaust = new THREE.Mesh(exhaustGeo, chromeMaterial);
        exhaust.rotation.x = Math.PI / 2;
        exhaust.position.set(i * (0.44 + j * 0.18), 0.26, -2.26);
        this.car.add(exhaust);

        // Glowing Interior Exhaust Ring
        const ringGeo = new THREE.RingGeometry(0.025, 0.062, 12);
        const ringMat = new THREE.MeshBasicMaterial({ color: 0xff5500, side: THREE.DoubleSide });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.position.set(i * (0.44 + j * 0.18), 0.26, -2.39);
        this.car.add(ring);
        this.exhaustGlows.push(ring);
      }
    }

    // 6. GT High-Downforce Rear Wing with Carbon Endplates
    const wingGeo = new THREE.BoxGeometry(1.98, 0.06, 0.4);
    const wing = new THREE.Mesh(wingGeo, carbonMaterial);
    wing.position.set(0, 1.2, -1.94);
    wing.rotation.x = -0.06;
    wing.castShadow = true;
    this.car.add(wing);

    // Wing Endplates
    for (const ex of [-1.0, 1.0]) {
      const epGeo = new THREE.BoxGeometry(0.04, 0.22, 0.44);
      const ep = new THREE.Mesh(epGeo, carbonMaterial);
      ep.position.set(ex, 1.22, -1.94);
      this.car.add(ep);
    }

    // Wing Mount Struts
    for (const sx of [-0.55, 0.55]) {
      const strutGeo = new THREE.BoxGeometry(0.04, 0.38, 0.14);
      const strut = new THREE.Mesh(strutGeo, chromeMaterial);
      strut.position.set(sx, 1.0, -1.92);
      this.car.add(strut);
    }

    // 7. Headlight Projectors & Spotlights
    for (const hx of [-0.68, 0.68]) {
      const lampGeo = new THREE.BoxGeometry(0.34, 0.13, 0.14);
      const lamp = new THREE.Mesh(lampGeo, headlightGlass);
      lamp.position.set(hx, 0.58, 2.06);
      this.car.add(lamp);

      // Forward Street Illumination SpotLight
      const spot = new THREE.SpotLight(0xdcf8ff, 6.5, 75, Math.PI / 5.5, 0.4, 1.2);
      spot.position.set(hx, 0.6, 2.12);
      const spotTarget = new THREE.Object3D();
      spotTarget.position.set(hx, 0, 40);
      this.car.add(spotTarget);
      spot.target = spotTarget;
      this.car.add(spot);
      this.headlights.push(spot);
    }

    // 8. Continuous Rear LED Taillight Blade (Horizontal Light Bar)
    const tailBarGeo = new THREE.BoxGeometry(1.72, 0.12, 0.08);
    const tailBar = new THREE.Mesh(tailBarGeo, taillightGlass);
    tailBar.position.set(0, 0.69, -2.08);
    this.car.add(tailBar);

    // Rear "VORTEX APEX" Plate
    const plateGeo = new THREE.BoxGeometry(0.65, 0.18, 0.04);
    const plateMat = new THREE.MeshBasicMaterial({ color: 0x05070a });
    const plate = new THREE.Mesh(plateGeo, plateMat);
    plate.position.set(0, 0.48, -2.1);
    this.car.add(plate);

    // Rear Brake Spotlights / Point Lights (Intensifies on Braking)
    const brakeLight = new THREE.PointLight(0xff0022, 2.6, 14);
    brakeLight.position.set(0, 0.69, -2.35);
    this.car.add(brakeLight);
    this.brakeLights.push(brakeLight);

    // Underglow Neon Tube (Cyber Cyan glow onto road surface)
    this.underglowLight = new THREE.PointLight(0x00f0ff, 2.2, 5.2);
    this.underglowLight.position.set(0, 0.14, 0);
    this.car.add(this.underglowLight);

    // 9. 4 Wheels & Performance 5-Spoke Alloy Rims
    const wheelPositions = [
      { x: -0.94, y: 0.35, z: 1.36, isFront: true },  // Front Left
      { x: 0.94, y: 0.35, z: 1.36, isFront: true },   // Front Right
      { x: -0.96, y: 0.37, z: -1.36, isFront: false }, // Rear Left (wider stance)
      { x: 0.96, y: 0.37, z: -1.36, isFront: false }  // Rear Right (wider stance)
    ];

    this.carWheels = [];
    wheelPositions.forEach((wp) => {
      const wheelGroup = new THREE.Group();
      wheelGroup.position.set(wp.x, wp.y, wp.z);

      const spinGroup = new THREE.Group();

      // Performance Low-Profile Tire
      const tireGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.29, 24);
      const tire = new THREE.Mesh(tireGeo, rubberMaterial);
      tire.rotation.z = Math.PI / 2;
      tire.castShadow = true;
      spinGroup.add(tire);

      // 5-Spoke Chrome Alloy Rim
      const rimGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.3, 16);
      const rim = new THREE.Mesh(rimGeo, chromeMaterial);
      rim.rotation.z = Math.PI / 2;
      spinGroup.add(rim);

      // Ventilated Brake Rotor & Brembo Red Caliper
      const rotorGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.05, 16);
      const rotor = new THREE.Mesh(rotorGeo, carbonMaterial);
      rotor.rotation.z = Math.PI / 2;
      wheelGroup.add(rotor);

      const caliperGeo = new THREE.BoxGeometry(0.12, 0.14, 0.16);
      const caliperMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
      const caliper = new THREE.Mesh(caliperGeo, caliperMat);
      caliper.position.set(wp.x > 0 ? -0.06 : 0.06, 0.12, 0);
      wheelGroup.add(caliper);

      wheelGroup.add(spinGroup);
      this.car.add(wheelGroup);

      this.carWheels.push({
        group: wheelGroup,
        spinGroup: spinGroup,
        isFront: wp.isFront,
        baseX: wp.x,
        baseY: wp.y,
        baseZ: wp.z
      });
    });

    this.car.position.set(0, 0, 0);
    this.scene.add(this.car);
  }

  // =========================================================================
  // 3D HIGH-VISIBILITY ROAD & TRACK NETWORK
  // =========================================================================

  buildRoadNetwork() {
    this.roadSegments = 85;
    this.roadStep = 3.6; // Meters per slice (spanning ~300m ahead)
    this.trackWidth = 14.5; // Units width (matches 440px 2D lane proportions)

    // Generate High-Visibility Asphalt Texture with Bright Lane Markings
    const canvasTex = document.createElement('canvas');
    canvasTex.width = 512;
    canvasTex.height = 512;
    const ctx = canvasTex.getContext('2d');

    // Rich slate asphalt base with visible aggregate texture
    ctx.fillStyle = '#20293a';
    ctx.fillRect(0, 0, 512, 512);

    // Visible road stone grain & specular flecks
    for (let i = 0; i < 5000; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)';
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }

    // High-contrast luminous white outer road border lines
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(16, 0, 10, 512);
    ctx.fillRect(512 - 26, 0, 10, 512);

    // High-contrast Golden Amber dashed central lane markings
    ctx.fillStyle = '#fbbf24';
    for (let y = 0; y < 512; y += 64) {
      ctx.fillRect(251, y + 10, 10, 42);
    }

    const roadTexture = new THREE.CanvasTexture(canvasTex);
    roadTexture.wrapS = THREE.RepeatWrapping;
    roadTexture.wrapT = THREE.RepeatWrapping;
    roadTexture.repeat.set(1, 14);

    const roadMaterial = new THREE.MeshStandardMaterial({
      map: roadTexture,
      roughness: 0.52,
      metalness: 0.12,
      emissive: 0x0a1426, // Subtle ambient road luminescence so road is never black
      emissiveIntensity: 0.4
    });

    // Dynamic Road Ribbon Geometry
    const roadGeo = new THREE.PlaneGeometry(this.trackWidth, this.roadSegments * this.roadStep, 1, this.roadSegments);
    roadGeo.rotateX(-Math.PI / 2);
    this.roadMesh = new THREE.Mesh(roadGeo, roadMaterial);
    this.roadMesh.receiveShadow = true;
    this.scene.add(this.roadMesh);

    // Raised Red/White High-Gloss Curbs (Segmented Plane Ribbons that deform in exact lockstep with road)
    const curbMatLeft = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35, metalness: 0.1, side: THREE.DoubleSide });
    const curbMatRight = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.1, side: THREE.DoubleSide });

    const curbLeftGeo = new THREE.PlaneGeometry(0.85, this.roadSegments * this.roadStep, 1, this.roadSegments);
    curbLeftGeo.rotateX(-Math.PI / 2);
    this.curbLeftMesh = new THREE.Mesh(curbLeftGeo, curbMatLeft);
    this.curbLeftMesh.receiveShadow = true;
    this.curbLeftMesh.userData = { collisionCategory: 'solid' };
    this.scene.add(this.curbLeftMesh);

    const curbRightGeo = new THREE.PlaneGeometry(0.85, this.roadSegments * this.roadStep, 1, this.roadSegments);
    curbRightGeo.rotateX(-Math.PI / 2);
    this.curbRightMesh = new THREE.Mesh(curbRightGeo, curbMatRight);
    this.curbRightMesh.receiveShadow = true;
    this.curbRightMesh.userData = { collisionCategory: 'solid' };
    this.scene.add(this.curbRightMesh);

    // Armco Metallic Trackside Safety Barriers (Segmented Vertical Ribbons synchronized with curves)
    const barrierMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      metalness: 0.9,
      roughness: 0.2,
      side: THREE.DoubleSide
    });

    const barrierLeftGeo = new THREE.PlaneGeometry(0.25, this.roadSegments * this.roadStep, 1, this.roadSegments);
    this.barrierLeftMesh = new THREE.Mesh(barrierLeftGeo, barrierMat);
    this.barrierLeftMesh.receiveShadow = true;
    this.barrierLeftMesh.userData = { collisionCategory: 'solid' };
    this.scene.add(this.barrierLeftMesh);

    const barrierRightGeo = new THREE.PlaneGeometry(0.25, this.roadSegments * this.roadStep, 1, this.roadSegments);
    this.barrierRightMesh = new THREE.Mesh(barrierRightGeo, barrierMat);
    this.barrierRightMesh.receiveShadow = true;
    this.barrierRightMesh.userData = { collisionCategory: 'solid' };
    this.scene.add(this.barrierRightMesh);

    // Finish Line Gantry & Interactive Track Pools
    this.buildFinishGantry();
    this.buildObstacles();
    this.buildApexMarkers();
  }

  buildFinishGantry() {
    this.gantryMesh = new THREE.Group();
    this.gantryMesh.name = 'FinishGantry';

    const metalMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.85, roughness: 0.25 });
    const ledMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });

    // Archway Columns
    const colGeo = new THREE.CylinderGeometry(0.42, 0.42, 8.0, 12);
    const leftCol = new THREE.Mesh(colGeo, metalMat);
    leftCol.position.set(-this.trackWidth / 2 - 1.25, 4.0, 0);
    this.gantryMesh.add(leftCol);

    const rightCol = new THREE.Mesh(colGeo, metalMat);
    rightCol.position.set(this.trackWidth / 2 + 1.25, 4.0, 0);
    this.gantryMesh.add(rightCol);

    // Overhead Truss
    const trussGeo = new THREE.BoxGeometry(this.trackWidth + 3.4, 1.5, 1.3);
    const truss = new THREE.Mesh(trussGeo, metalMat);
    truss.position.set(0, 7.5, 0);
    this.gantryMesh.add(truss);

    // Checkered LED Sign
    const signGeo = new THREE.BoxGeometry(this.trackWidth, 0.95, 0.25);
    const sign = new THREE.Mesh(signGeo, ledMat);
    sign.position.set(0, 7.5, 0.7);
    this.gantryMesh.add(sign);

    this.gantryMesh.position.set(0, 0, 1400);
    this.scene.add(this.gantryMesh);
  }

  // Build stylized 3D traffic vehicles
  buildTrafficCars() {
    this.trafficMeshPool = [];
    const carColors = [0x06b6d4, 0xf59e0b, 0xec4899, 0x10b981, 0xa855f7, 0x3b82f6];

    for (let i = 0; i < 6; i++) {
      const group = new THREE.Group();
      group.name = `TrafficCar_${i}`;

      // Vehicle body
      const bodyMat = new THREE.MeshStandardMaterial({
        color: carColors[i % carColors.length],
        metalness: 0.7,
        roughness: 0.3
      });
      const bodyGeo = new THREE.BoxGeometry(1.85, 0.65, 3.8);
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      body.position.y = 0.45;
      body.castShadow = true;
      group.add(body);

      // Cabin & Tinted Windows
      const cabinMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1 });
      const cabinGeo = new THREE.BoxGeometry(1.5, 0.52, 2.0);
      const cabin = new THREE.Mesh(cabinGeo, cabinMat);
      cabin.position.set(0, 0.95, -0.2);
      group.add(cabin);

      // Glowing Taillights
      const tailMat = new THREE.MeshBasicMaterial({ color: 0xff0033 });
      const tailGeo = new THREE.BoxGeometry(0.4, 0.12, 0.08);
      const leftTail = new THREE.Mesh(tailGeo, tailMat);
      leftTail.position.set(-0.65, 0.55, -1.9);
      group.add(leftTail);

      const rightTail = new THREE.Mesh(tailGeo, tailMat);
      rightTail.position.set(0.65, 0.55, -1.9);
      group.add(rightTail);

      // Headlights
      const headMat = new THREE.MeshBasicMaterial({ color: 0xfffbeb });
      const leftHead = new THREE.Mesh(tailGeo, headMat);
      leftHead.position.set(-0.65, 0.45, 1.9);
      group.add(leftHead);

      const rightHead = new THREE.Mesh(tailGeo, headMat);
      rightHead.position.set(0.65, 0.45, 1.9);
      group.add(rightHead);

      group.visible = false;
      this.scene.add(group);
      this.trafficMeshPool.push(group);
    }
  }

  // Build Concrete Chicane Barrier Pool (Solid Category)
  buildObstacles() {
    this.obstacleMeshPool = [];
    const concreteMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.8, metalness: 0.1 });
    const stripeMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });

    for (let i = 0; i < 6; i++) {
      const group = new THREE.Group();
      group.name = `ConcreteBarrier_${i}`;
      group.userData = { collisionCategory: 'solid' };

      const baseGeo = new THREE.BoxGeometry(2.2, 0.95, 1.4);
      const base = new THREE.Mesh(baseGeo, concreteMat);
      base.position.y = 0.475;
      base.castShadow = true;
      base.receiveShadow = true;
      group.add(base);

      const stripeGeo = new THREE.BoxGeometry(2.24, 0.22, 1.44);
      const stripe = new THREE.Mesh(stripeGeo, stripeMat);
      stripe.position.y = 0.72;
      group.add(stripe);

      group.visible = false;
      this.scene.add(group);
      this.obstacleMeshPool.push(group);
    }
  }

  // Build 3D Apex Zone Clipping Markers (Interactive Category)
  buildApexMarkers() {
    this.apexMeshPool = [];
    for (let i = 0; i < 8; i++) {
      const group = new THREE.Group();
      group.name = `ApexZone_${i}`;
      group.userData = { collisionCategory: 'interactive' };

      const padMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.78, side: THREE.DoubleSide });
      const padGeo = new THREE.PlaneGeometry(2.8, 12.0);
      padGeo.rotateX(-Math.PI / 2);
      const pad = new THREE.Mesh(padGeo, padMat);
      pad.position.y = 0.04;
      group.add(pad);

      const beaconMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
      const beaconGeo = new THREE.ConeGeometry(0.45, 1.2, 4);
      const beacon = new THREE.Mesh(beaconGeo, beaconMat);
      beacon.position.y = 1.1;
      beacon.rotation.x = Math.PI;
      group.add(beacon);

      group.visible = false;
      this.scene.add(group);
      this.apexMeshPool.push({ group, padMat, beaconMat });
    }
  }

  // Dynamic 6-World Environment Setup (Swaps lighting, fog, and theme accents)
  setStage(stageConfig, worldConfig) {
    this.currentStageConfig = stageConfig;
    this.currentWorldConfig = worldConfig;

    // Rescale track width dynamically to match stage configuration
    if (stageConfig && stageConfig.roadWidth) {
      this.trackWidth = stageConfig.roadWidth;
    }

    if (!worldConfig || !this.scene) return;

    // 1. Atmosphere & Fog
    if (this.scene.fog) {
      this.scene.fog.color.set(worldConfig.fogColor || '#0c172d');
      this.scene.fog.density = worldConfig.fogDensity || 0.0035;
    }
    if (this.scene.background) {
      this.scene.background.set(worldConfig.skyColor || worldConfig.skyTop || '#040711');
    }

    // 2. Ambient & Key Lighting
    if (this.hemiLight) {
      this.hemiLight.color.set(worldConfig.sunColor || '#a5c9ff');
      this.hemiLight.groundColor.set(worldConfig.ambientColor || '#1e293b');
    }
    if (this.moonLight) {
      this.moonLight.color.set(worldConfig.sunColor || '#ffffff');
      this.moonLight.intensity = worldConfig.sunIntensity || 2.1;
    }

    // 3. Road Surface Luminescence
    if (this.roadMesh && this.roadMesh.material) {
      this.roadMesh.material.emissive.set(worldConfig.roadColor ? worldConfig.roadColor : '#0a1426');
    }

    // 4. Curbs & Barriers
    if (this.curbLeftMesh && this.curbLeftMesh.material) {
      this.curbLeftMesh.material.color.set(worldConfig.curbColor1 || '#dc2626');
    }
    if (this.curbRightMesh && this.curbRightMesh.material) {
      this.curbRightMesh.material.color.set(worldConfig.curbColor2 || '#f8fafc');
    }
    if (this.barrierLeftMesh && this.barrierLeftMesh.material) {
      this.barrierLeftMesh.material.color.set(worldConfig.barrierColor || '#64748b');
    }
    if (this.barrierRightMesh && this.barrierRightMesh.material) {
      this.barrierRightMesh.material.color.set(worldConfig.barrierColor || '#64748b');
    }

    // 5. Chassis Underglow Neon
    if (this.underglowLight) {
      this.underglowLight.color.set(worldConfig.neonPalette ? worldConfig.neonPalette[0] : (worldConfig.neonColor || '#00f0ff'));
    }

    // 6. Reposition Roadside Fixtures & Buildings for Guaranteed Clearance
    this.repositionRoadsideFixtures(worldConfig);
  }

  // Repositions buildings, streetlights and tunnel elements according to track width & safeClearance
  repositionRoadsideFixtures(worldConfig = this.currentWorldConfig) {
    const safeClearance = this.currentStageConfig?.safeClearance || 10.0;
    const barrierOffset = 1.0;
    const minInnerEdge = (this.trackWidth / 2) + barrierOffset + safeClearance;

    // Reposition solid buildings strictly outside playable corridor
    if (this.buildings && this.buildings.length > 0) {
      this.buildings.forEach((b, idx) => {
        const innerEdge = minInnerEdge + (idx % 6) * 5 + (idx % 3) * 2;
        const xCenter = innerEdge + b.w / 2;
        b.baseX = (b.isLeft ? -1 : 1) * xCenter;
        b.innerEdgeOffset = innerEdge;
      });
    }

    // Reposition decorative streetlights to match new trackWidth
    if (this.streetlights && this.streetlights.length > 0) {
      const showLights = worldConfig ? worldConfig.hasStreetlights !== false : true;
      this.streetlights.forEach(sl => {
        sl.group.visible = showLights;
        if (sl.pole) sl.pole.position.x = sl.side * (this.trackWidth / 2 + 1.8);
        if (sl.arm) sl.arm.position.x = sl.side * (this.trackWidth / 2 + 1.1);
        if (sl.lantern) sl.lantern.position.x = sl.side * (this.trackWidth / 2 + 0.4);
      });
    }

    // Reposition decorative tunnel rings to match world & road width
    if (this.tunnelRings && this.tunnelRings.length > 0) {
      const showTunnels = worldConfig ? worldConfig.hasTunnels !== false : true;
      this.tunnelRings.forEach(tr => {
        tr.group.visible = showTunnels;
        if (tr.leftMesh) tr.leftMesh.position.x = -this.trackWidth / 2 - 1.2;
        if (tr.rightMesh) tr.rightMesh.position.x = this.trackWidth / 2 + 1.2;
      });
    }

    // Reposition finish line gantry columns
    if (this.gantryMesh && this.gantryMesh.children.length >= 2) {
      const leftCol = this.gantryMesh.children[0];
      const rightCol = this.gantryMesh.children[1];
      if (leftCol && leftCol.position) leftCol.position.x = -this.trackWidth / 2 - 1.25;
      if (rightCol && rightCol.position) rightCol.position.x = this.trackWidth / 2 + 1.25;
    }
  }

  // Solid Collision Detection against road boundaries, barriers, buildings & obstacles
  // Respects environment object classification: only 'solid' objects trigger containment
  checkSolidCollision(car3DX, car3DZ = 0, carWidth = 1.9, carLength = 4.3, stageObstacles = null, worldDistance = 0) {
    const halfWidth = this.trackWidth / 2;
    const barrierInnerEdge = halfWidth + 0.65;
    const carHalfW = carWidth / 2;

    // 1. Solid Armco Barrier & Wall Collision
    if (Math.abs(car3DX) + carHalfW >= barrierInnerEdge) {
      const normalX = car3DX > 0 ? -1 : 1;
      const penetration = (Math.abs(car3DX) + carHalfW) - barrierInnerEdge;
      const clampedX = normalX < 0 ? (barrierInnerEdge - carHalfW) : -(barrierInnerEdge - carHalfW);
      return {
        collided: true,
        type: 'barrier',
        category: 'solid',
        normalX,
        penetration: Math.max(0, penetration),
        clampedX
      };
    }

    // 2. Solid Track Concrete Obstacles
    if (Array.isArray(stageObstacles) && stageObstacles.length > 0) {
      for (let i = 0; i < stageObstacles.length; i++) {
        const obs = stageObstacles[i];
        const relZ = obs.distance - worldDistance;
        const obsHalfW = (obs.width || 2.2) / 2;
        const obsHalfD = 1.0;
        const obsX = -obs.laneU * halfWidth;

        if (Math.abs(relZ - car3DZ) < (carLength / 2 + obsHalfD) && Math.abs(car3DX - obsX) < (carHalfW + obsHalfW)) {
          const normalX = car3DX >= obsX ? 1 : -1;
          const clampedX = obsX + normalX * (obsHalfW + carHalfW + 0.15);
          return {
            collided: true,
            type: obs.type || 'concrete_barrier',
            category: 'solid',
            normalX,
            penetration: (carHalfW + obsHalfW) - Math.abs(car3DX - obsX),
            clampedX
          };
        }
      }
    }

    // 3. Solid Building Bounding Box Collision
    if (this.buildings) {
      for (let i = 0; i < this.buildings.length; i++) {
        const b = this.buildings[i];
        if (b.collisionCategory && b.collisionCategory !== 'solid') continue;
        const bx = b.mesh.position.x;
        const bz = b.mesh.position.z;
        const bw = b.w;
        const bd = b.d;

        const overlapX = Math.abs(car3DX - bx) < (carHalfW + bw / 2);
        const overlapZ = Math.abs(car3DZ - bz) < (carLength / 2 + bd / 2);

        if (overlapX && overlapZ) {
          const normalX = car3DX > bx ? 1 : -1;
          const penetration = (carHalfW + bw / 2) - Math.abs(car3DX - bx);
          const clampedX = bx + normalX * (bw / 2 + carHalfW + 0.1);
          return {
            collided: true,
            type: 'building',
            category: 'solid',
            normalX,
            penetration: Math.max(0, penetration),
            clampedX
          };
        }
      }
    }

    return { collided: false, type: 'none', category: 'none', normalX: 0, penetration: 0, clampedX: car3DX };
  }

  // =========================================================================
  // TOKYO MIDNIGHT APEX: ILLUMINATED BUILDINGS, STREETLIGHTS & TUNNEL
  // =========================================================================

  buildTokyoEnvironment() {
    const cfg = this.qualitySettings[this.quality];
    const buildingCount = cfg.buildingCount;

    // Procedural Illuminated Skyscraper Window Texture
    const winCanvas = document.createElement('canvas');
    winCanvas.width = 128;
    winCanvas.height = 256;
    const wCtx = winCanvas.getContext('2d');
    wCtx.fillStyle = '#0f172a';
    wCtx.fillRect(0, 0, 128, 256);

    // Windows grid
    for (let wy = 8; wy < 250; wy += 14) {
      for (let wx = 6; wx < 122; wx += 12) {
        if (Math.random() > 0.3) {
          const randCol = Math.random();
          if (randCol > 0.6) wCtx.fillStyle = '#fef08a'; // Warm amber light
          else if (randCol > 0.3) wCtx.fillStyle = '#7dd3fc'; // Cyan office light
          else wCtx.fillStyle = '#f8fafc'; // Crisp white light
          wCtx.fillRect(wx, wy, 7, 8);
        }
      }
    }

    const windowTexture = new THREE.CanvasTexture(winCanvas);
    windowTexture.wrapS = THREE.RepeatWrapping;
    windowTexture.wrapT = THREE.RepeatWrapping;
    windowTexture.repeat.set(2, 6);

    const facadeColors = [0x1e293b, 0x1e2433, 0x172554, 0x0f172a];
    const neonColors = [0x00f0ff, 0xff0055, 0x38bdf8, 0xf59e0b, 0xa855f7];

    this.buildings = [];
    const minSafeClearance = (this.currentStageConfig && this.currentStageConfig.safeClearance) ? this.currentStageConfig.safeClearance : 10.0;
    const barrierOffset = 1.0;

    for (let i = 0; i < buildingCount; i++) {
      const isLeft = i % 2 === 0;
      const w = 15 + Math.random() * 24;
      const d = 15 + Math.random() * 26;
      const h = 40 + Math.random() * 95;

      // Mathematical guarantee: building inner edge >= trackWidth / 2 + barrierOffset + minSafeClearance
      const minInnerEdge = (this.trackWidth / 2) + barrierOffset + minSafeClearance;
      const innerEdge = minInnerEdge + Math.random() * 32;
      const xDist = (isLeft ? -1 : 1) * (innerEdge + w / 2);
      const zPos = (i / buildingCount) * (this.roadSegments * this.roadStep * 1.5) - 30;

      const bldgMat = new THREE.MeshStandardMaterial({
        color: facadeColors[i % facadeColors.length],
        map: windowTexture,
        roughness: 0.3,
        metalness: 0.65,
        emissive: 0x1e293b,
        emissiveIntensity: 0.35
      });

      const bldgGeo = new THREE.BoxGeometry(w, h, d);
      const bldg = new THREE.Mesh(bldgGeo, bldgMat);
      bldg.position.set(xDist, h / 2, zPos);
      bldg.castShadow = cfg.shadows;
      bldg.receiveShadow = true;
      bldg.userData = { collisionCategory: 'solid' };
      this.scene.add(bldg);

      // Glowing Japanese Vertical Neon Signs (attached to building so they transform together)
      if (Math.random() > 0.35) {
        const signMat = new THREE.MeshBasicMaterial({
          color: neonColors[i % neonColors.length]
        });
        const signGeo = new THREE.BoxGeometry(1.4, h * 0.48, 1.4);
        const sign = new THREE.Mesh(signGeo, signMat);
        sign.userData = { collisionCategory: 'decorative' };
        sign.position.set(isLeft ? (w / 2 + 0.8) : (-w / 2 - 0.8), h * 0.1, 0);
        bldg.add(sign);
      }

      this.buildings.push({
        mesh: bldg,
        baseX: xDist,
        baseZ: zPos,
        w: w,
        d: d,
        h: h,
        isLeft: isLeft,
        innerEdgeOffset: innerEdge,
        collisionCategory: 'solid'
      });
    }

    // Highway Streetlight Network (Decorative clearance outside barriers)
    this.streetlights = [];
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.85, roughness: 0.25 });
    const lampGlowMat = new THREE.MeshBasicMaterial({ color: 0xffbe6b });

    for (let z = 15; z < this.roadSegments * this.roadStep; z += 32) {
      for (const side of [-1, 1]) {
        const lightGroup = new THREE.Group();
        lightGroup.userData = { collisionCategory: 'decorative' };

        // Curved steel pole
        const poleGeo = new THREE.CylinderGeometry(0.12, 0.16, 6.5, 8);
        const pole = new THREE.Mesh(poleGeo, poleMat);
        pole.position.set(side * (this.trackWidth / 2 + 1.8), 3.25, 0);
        lightGroup.add(pole);

        // Overhanging arm
        const armGeo = new THREE.BoxGeometry(1.6, 0.1, 0.1);
        const arm = new THREE.Mesh(armGeo, poleMat);
        arm.position.set(side * (this.trackWidth / 2 + 1.1), 6.5, 0);
        lightGroup.add(arm);

        // Glowing sodium lantern
        const lanternGeo = new THREE.BoxGeometry(0.4, 0.12, 0.25);
        const lantern = new THREE.Mesh(lanternGeo, lampGlowMat);
        lantern.position.set(side * (this.trackWidth / 2 + 0.4), 6.42, 0);
        lightGroup.add(lantern);

        lightGroup.position.set(0, 0, z);
        this.scene.add(lightGroup);
        this.streetlights.push({ group: lightGroup, pole, arm, lantern, side, baseZ: z, collisionCategory: 'decorative' });
      }
    }

    // Overhead Japanese Highway Directional Gantries (Decorative)
    this.overheadGantries = [];
    for (let z = 70; z < this.roadSegments * this.roadStep; z += 95) {
      const gantryGroup = new THREE.Group();
      gantryGroup.userData = { collisionCategory: 'decorative' };
      const metalMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.85, roughness: 0.25 });
      const signMat = new THREE.MeshBasicMaterial({ color: 0x059669 }); // Shuto Expressway Green

      const gantryArchGeo = new THREE.BoxGeometry(this.trackWidth + 4.2, 0.45, 0.65);
      const gantryArch = new THREE.Mesh(gantryArchGeo, metalMat);
      gantryArch.position.set(0, 6.4, 0);
      gantryGroup.add(gantryArch);

      const signBoardGeo = new THREE.BoxGeometry(6.8, 1.9, 0.18);
      const signBoard = new THREE.Mesh(signBoardGeo, signMat);
      signBoard.position.set(-2.0, 6.4, 0.38);
      gantryGroup.add(signBoard);

      gantryGroup.position.set(0, 0, z);
      this.scene.add(gantryGroup);
      this.overheadGantries.push({ group: gantryGroup, baseZ: z, collisionCategory: 'decorative' });
    }

    // Illuminated Cyber Highway Tunnel Section (Decorative Neon Arch Rings)
    this.tunnelRings = [];
    const tunnelMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff });
    for (let tz = 180; tz <= 235; tz += 7) {
      const ringGroup = new THREE.Group();
      ringGroup.userData = { collisionCategory: 'decorative' };

      // Top arch
      const topGeo = new THREE.BoxGeometry(this.trackWidth + 2.5, 0.22, 0.4);
      const topMesh = new THREE.Mesh(topGeo, tunnelMat);
      topMesh.position.set(0, 6.8, 0);
      ringGroup.add(topMesh);

      // Left & right neon pillars
      const sideGeo = new THREE.BoxGeometry(0.22, 6.8, 0.4);
      const leftMesh = new THREE.Mesh(sideGeo, tunnelMat);
      leftMesh.position.set(-this.trackWidth / 2 - 1.2, 3.4, 0);
      ringGroup.add(leftMesh);

      const rightMesh = new THREE.Mesh(sideGeo, tunnelMat);
      rightMesh.position.set(this.trackWidth / 2 + 1.2, 3.4, 0);
      ringGroup.add(rightMesh);

      ringGroup.position.set(0, 0, tz);
      this.scene.add(ringGroup);
      this.tunnelRings.push({ group: ringGroup, topMesh, leftMesh, rightMesh, baseZ: tz, collisionCategory: 'decorative' });
    }
  }

  // =========================================================================
  // VOLUMETRIC DRIFT PARTICLES, TIRE SMOKE & RUBBER SKID MARKS
  // =========================================================================

  buildDriftFX() {
    const cfg = this.qualitySettings[this.quality];

    // Volumetric Tire Smoke Particle Pool
    const maxParticles = cfg.particles;
    const smokeGeo = new THREE.BufferGeometry();
    const positions = new Float32Array(maxParticles * 3);
    const scales = new Float32Array(maxParticles);
    const alphas = new Float32Array(maxParticles);

    smokeGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    smokeGeo.setAttribute('scale', new THREE.BufferAttribute(scales, 1));
    smokeGeo.setAttribute('alpha', new THREE.BufferAttribute(alphas, 1));

    // Procedural soft radial smoke texture
    const smokeCanvas = document.createElement('canvas');
    smokeCanvas.width = 64;
    smokeCanvas.height = 64;
    const sCtx = smokeCanvas.getContext('2d');
    const grad = sCtx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(240, 248, 255, 0.9)');
    grad.addColorStop(0.35, 'rgba(190, 215, 245, 0.5)');
    grad.addColorStop(1, 'rgba(100, 130, 180, 0.0)');
    sCtx.fillStyle = grad;
    sCtx.fillRect(0, 0, 64, 64);

    const smokeTex = new THREE.CanvasTexture(smokeCanvas);

    const smokeMat = new THREE.PointsMaterial({
      size: 2.0,
      map: smokeTex,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
      blending: THREE.NormalBlending
    });

    this.smokePoints = new THREE.Points(smokeGeo, smokeMat);
    this.scene.add(this.smokePoints);

    this.smokePool = [];
    for (let i = 0; i < maxParticles; i++) {
      this.smokePool.push({
        x: 0, y: -999, z: 0,
        vx: 0, vy: 0, vz: 0,
        scale: 0.45,
        alpha: 0,
        maxScale: 2.4 + Math.random() * 1.6,
        alive: false
      });
    }

    // Persistent Rubber Skid Marks System (Continuous quad strip)
    this.maxSkidPoints = 140;
    this.skidGeometry = new THREE.BufferGeometry();
    const skidPos = new Float32Array(this.maxSkidPoints * 3 * 2);
    this.skidGeometry.setAttribute('position', new THREE.BufferAttribute(skidPos, 3));

    const skidMat = new THREE.MeshBasicMaterial({
      color: 0x05070a,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      side: THREE.DoubleSide
    });

    this.skidMesh = new THREE.Mesh(this.skidGeometry, skidMat);
    this.skidMesh.position.y = 0.025;
    this.scene.add(this.skidMesh);

    this.skidPoints = [];
  }

  emitDriftSmoke(carPos, carAngle, isDrifting) {
    // Only emit smoke during genuine handbrake drift
    if (!isDrifting) return;

    for (let side = -1; side <= 1; side += 2) {
      const freeP = this.smokePool.find(p => !p.alive);
      if (freeP) {
        freeP.alive = true;
        const rearDist = -1.4;
        const latDist = side * 0.92;
        const cos = Math.cos(carAngle);
        const sin = Math.sin(carAngle);

        freeP.x = carPos.x + latDist * cos - rearDist * sin + (Math.random() - 0.5) * 0.15;
        freeP.y = 0.24;
        freeP.z = carPos.z + latDist * sin + rearDist * cos;
        freeP.vx = -sin * 1.8 + (Math.random() - 0.5) * 1.2;
        freeP.vy = 0.9 + Math.random() * 1.4;
        freeP.vz = -cos * 1.8 + (Math.random() - 0.5) * 1.0;
        freeP.scale = 0.5;
        freeP.alpha = 0.8;
      }
    }
  }

  recordSkidMark(carPos, carAngle, isDrifting) {
    if (!isDrifting) return;

    const cos = Math.cos(carAngle);
    const sin = Math.sin(carAngle);
    const rearZ = -1.4;

    const leftX = carPos.x - 0.92 * cos - rearZ * sin;
    const leftZ = carPos.z - 0.92 * sin + rearZ * cos;

    const rightX = carPos.x + 0.92 * cos - rearZ * sin;
    const rightZ = carPos.z + 0.92 * sin + rearZ * cos;

    this.skidPoints.push({ lx: leftX, lz: leftZ, rx: rightX, rz: rightZ });
    if (this.skidPoints.length > this.maxSkidPoints) {
      this.skidPoints.shift();
    }

    const posAttr = this.skidGeometry.attributes.position;
    for (let i = 0; i < this.skidPoints.length; i++) {
      const p = this.skidPoints[i];
      posAttr.setXYZ(i * 2, p.lx, 0.025, p.lz);
      posAttr.setXYZ(i * 2 + 1, p.rx, 0.025, p.rz);
    }
    posAttr.needsUpdate = true;
  }

  // =========================================================================
  // ADAPTER: SYNCHRONIZE 3D GRAPHICS WITH AUTHORITATIVE GAMEPLAY STATE
  // =========================================================================

  update(gameState, dt) {
    if (!this.active || !this.car || !gameState) return;

    // 1. Vehicle Position & Exact Screen-Aligned Lateral Mapping (+X = Screen Left, -X = Screen Right when cam faces +Z)
    const halfW2D = gameState.trackWidth ? gameState.trackWidth / 2 : 220;
    const normalizedX = (gameState.carX - 480) / halfW2D;
    const target3DX = -normalizedX * (this.trackWidth * 0.5);

    this.car.position.x = target3DX;
    this.car.position.z = 0;

    // 2. Vehicle Heading & Body Yaw Angle (matches lateral movement direction cleanly)
    const steerVisualYaw = -gameState.steerAngle * 0.35;
    const driftVisualYaw = -gameState.driftAngle * 0.9;
    this.car.rotation.y = steerVisualYaw + driftVisualYaw;

    // Dynamic Suspension Roll & Pitch
    const lateralG = (Math.abs(gameState.speed) / 130) * (gameState.steerAngle + gameState.driftAngle * 0.4);
    this.car.rotation.z = -lateralG * 0.07;

    const isBraking = gameState.speed > 0 && (gameState.activeKeys?.has('KeyS') || gameState.activeKeys?.has('ArrowDown') || gameState.touchControls?.brake);
    const pitchFactor = isBraking ? -0.05 : (gameState.speed > 0 ? 0.02 : 0);
    this.car.rotation.x = pitchFactor;

    // 3. Wheel Steering & Axle Rotation
    this.wheelRotation += (gameState.speed / 3.6) * dt / 0.35;
    this.carWheels.forEach(w => {
      w.spinGroup.rotation.x = this.wheelRotation;
      if (w.isFront) {
        w.group.rotation.y = -gameState.steerAngle * 1.25;
      }
    });

    // 4. Brake Lights & Dynamic Tail Glow
    if (this.taillightMaterial) {
      this.taillightMaterial.emissiveIntensity = isBraking ? 6.5 : 2.5;
    }
    this.brakeLights.forEach(bl => {
      bl.intensity = isBraking ? 6.0 : 2.0;
    });

    const hasGas = gameState.activeKeys?.has('KeyW') || gameState.activeKeys?.has('ArrowUp') || gameState.touchControls?.gas;
    this.exhaustGlows.forEach(eg => {
      eg.scale.setScalar(hasGas ? 1.0 + Math.random() * 0.25 : 0.85);
    });

    // 5. Dynamic 3D Track Curvature Deformation (Road, Curbs, Barriers & Buildings in lockstep)
    this.updateCurvedRoad(gameState, dt);

    // 6. Drift Smoke & Skid Marks Feedback
    this.emitDriftSmoke(this.car.position, this.car.rotation.y, gameState.isDrifting);
    this.recordSkidMark(this.car.position, this.car.rotation.y, gameState.isDrifting);
    this.updateParticles(dt, gameState);

    // 7. Finish Line Gantry Position (aligned with curved track centerline)
    if (this.gantryMesh) {
      const distToFinish = gameState.stageDistance - gameState.worldDistance;
      this.gantryMesh.position.z = distToFinish;
      if (distToFinish > -30 && distToFinish < 320) {
        this.gantryMesh.visible = true;
        const curveAtFinish = gameState.getCurvatureAt ? gameState.getCurvatureAt(gameState.worldDistance + Math.max(0, distToFinish)) : 0;
        this.gantryMesh.position.x = -Math.pow(Math.max(0, distToFinish) / 30, 2) * curveAtFinish * 1.8;
      } else {
        this.gantryMesh.visible = false;
      }
    }

    // 7b. Update 3D Traffic Cars (Interactive)
    if (this.trafficMeshPool && this.trafficMeshPool.length > 0) {
      const trafficList = gameState.trafficCars || [];
      for (let i = 0; i < this.trafficMeshPool.length; i++) {
        const mesh = this.trafficMeshPool[i];
        if (i < trafficList.length) {
          const tc = trafficList[i];
          const relZ = tc.distance - gameState.worldDistance;
          if (relZ > -25 && relZ < 280) {
            mesh.visible = true;
            const curveAtZ = gameState.getCurvatureAt ? gameState.getCurvatureAt(tc.distance) : 0;
            const curveOffset = -Math.pow(Math.max(0, relZ) / 30, 2) * curveAtZ * 1.8;
            const laneU = tc.laneU !== undefined ? tc.laneU : (tc.laneX / halfW2D);
            const lane3DX = -laneU * (this.trackWidth * 0.5);
            mesh.position.set(lane3DX + curveOffset, 0, relZ);
          } else {
            mesh.visible = false;
          }
        } else {
          mesh.visible = false;
        }
      }
    }

    // 7c. Update 3D Concrete Obstacles (Solid)
    if (this.obstacleMeshPool && this.obstacleMeshPool.length > 0) {
      const obsList = (gameState.stageConfig && gameState.stageConfig.obstacles) ? gameState.stageConfig.obstacles : [];
      for (let i = 0; i < this.obstacleMeshPool.length; i++) {
        const mesh = this.obstacleMeshPool[i];
        if (i < obsList.length) {
          const obs = obsList[i];
          const relZ = obs.distance - gameState.worldDistance;
          if (relZ > -20 && relZ < 260) {
            mesh.visible = true;
            const curveAtZ = gameState.getCurvatureAt ? gameState.getCurvatureAt(obs.distance) : 0;
            const curveOffset = -Math.pow(Math.max(0, relZ) / 30, 2) * curveAtZ * 1.8;
            const obs3DX = -obs.laneU * (this.trackWidth * 0.5);
            mesh.position.set(obs3DX + curveOffset, 0, relZ);
          } else {
            mesh.visible = false;
          }
        } else {
          mesh.visible = false;
        }
      }
    }

    // 7d. Update 3D Apex Clipping Markers (Interactive)
    if (this.apexMeshPool && this.apexMeshPool.length > 0) {
      const apexList = gameState.apexZones || [];
      for (let i = 0; i < this.apexMeshPool.length; i++) {
        const item = this.apexMeshPool[i];
        if (i < apexList.length) {
          const az = apexList[i];
          const relZ = az.distance - gameState.worldDistance;
          if (relZ > -15 && relZ < 220) {
            item.group.visible = true;
            const curveAtZ = gameState.getCurvatureAt ? gameState.getCurvatureAt(az.distance) : 0;
            const curveOffset = -Math.pow(Math.max(0, relZ) / 30, 2) * curveAtZ * 1.8;
            const apex3DX = -az.side * (this.trackWidth * 0.38);
            item.group.position.set(apex3DX + curveOffset, 0, relZ);
            const colHex = az.hit ? 0x10b981 : 0xf59e0b;
            item.padMat.color.setHex(colHex);
            item.beaconMat.color.setHex(az.hit ? 0x34d399 : 0xfacc15);
          } else {
            item.group.visible = false;
          }
        } else {
          item.group.visible = false;
        }
      }
    }

    // 8. Third-Person Dynamic Chase Camera
    this.updateCamera(gameState, dt);
  }

  // Deforms road, curbs, barriers & roadside structures in lockstep along stage curves
  updateCurvedRoad(gameState, dt) {
    if (!this.roadMesh) return;

    const roadPos = this.roadMesh.geometry.attributes.position;
    const curbLPos = this.curbLeftMesh ? this.curbLeftMesh.geometry.attributes.position : null;
    const curbRPos = this.curbRightMesh ? this.curbRightMesh.geometry.attributes.position : null;
    const barLPos = this.barrierLeftMesh ? this.barrierLeftMesh.geometry.attributes.position : null;
    const barRPos = this.barrierRightMesh ? this.barrierRightMesh.geometry.attributes.position : null;

    const roadArr = roadPos.array;
    const curbLArr = curbLPos ? curbLPos.array : null;
    const curbRArr = curbRPos ? curbRPos.array : null;
    const barLArr = barLPos ? barLPos.array : null;
    const barRArr = barRPos ? barRPos.array : null;

    const segs = this.roadSegments;
    const step = this.roadStep;
    const roadLength = segs * step;
    const halfW = this.trackWidth * 0.5;
    const worldDist = gameState.worldDistance;

    if (!this._sliceOffsets || this._sliceOffsets.length !== segs + 1) {
      this._sliceOffsets = new Float32Array(segs + 1);
    }
    const sliceOffsets = this._sliceOffsets;

    // Scrolling texture offset matching real world distance
    if (this.roadMesh.material.map) {
      this.roadMesh.material.map.offset.y = -(worldDist % 100) * 0.14;
    }

    // Curvature displacement function along Z — ALL track components deform in exact lockstep
    const getCurve = gameState.getCurvatureAt ? gameState.getCurvatureAt.bind(gameState) : null;
    for (let i = 0; i <= segs; i++) {
      const zAhead = i * step;
      const curve = getCurve ? getCurve(worldDist + zAhead) : 0;
      const curvatureOffset = -(zAhead * zAhead) * 0.002 * curve;
      sliceOffsets[i] = curvatureOffset;

      const idx0 = i * 6;
      const idx1 = idx0 + 3;

      // Road Surface
      roadArr[idx0] = -halfW + curvatureOffset;
      roadArr[idx0 + 1] = 0;
      roadArr[idx0 + 2] = zAhead;
      roadArr[idx1] = halfW + curvatureOffset;
      roadArr[idx1 + 1] = 0;
      roadArr[idx1 + 2] = zAhead;

      // Left Raised Curb
      if (curbLArr) {
        curbLArr[idx0] = -halfW - 0.85 + curvatureOffset;
        curbLArr[idx0 + 1] = 0.08;
        curbLArr[idx0 + 2] = zAhead;
        curbLArr[idx1] = -halfW + curvatureOffset;
        curbLArr[idx1 + 1] = 0.08;
        curbLArr[idx1 + 2] = zAhead;
      }

      // Right Raised Curb
      if (curbRArr) {
        curbRArr[idx0] = halfW + curvatureOffset;
        curbRArr[idx0 + 1] = 0.08;
        curbRArr[idx0 + 2] = zAhead;
        curbRArr[idx1] = halfW + 0.85 + curvatureOffset;
        curbRArr[idx1 + 1] = 0.08;
        curbRArr[idx1 + 2] = zAhead;
      }

      // Left Armco Safety Barrier
      if (barLArr) {
        barLArr[idx0] = -halfW - 0.95 + curvatureOffset;
        barLArr[idx0 + 1] = 0.05;
        barLArr[idx0 + 2] = zAhead;
        barLArr[idx1] = -halfW - 0.95 + curvatureOffset;
        barLArr[idx1 + 1] = 0.95;
        barLArr[idx1 + 2] = zAhead;
      }

      // Right Armco Safety Barrier
      if (barRArr) {
        barRArr[idx0] = halfW + 0.95 + curvatureOffset;
        barRArr[idx0 + 1] = 0.05;
        barRArr[idx0 + 2] = zAhead;
        barRArr[idx1] = halfW + 0.95 + curvatureOffset;
        barRArr[idx1 + 1] = 0.95;
        barRArr[idx1 + 2] = zAhead;
      }
    }

    roadPos.needsUpdate = true;
    if (curbLPos) curbLPos.needsUpdate = true;
    if (curbRPos) curbRPos.needsUpdate = true;
    if (barLPos) barLPos.needsUpdate = true;
    if (barRPos) barRPos.needsUpdate = true;

    const invStep = 1 / step;
    const offsetAt = (z) => {
      if (z <= 0) return 0;
      const fIdx = z * invStep;
      const lo = fIdx >= segs ? segs : (fIdx | 0);
      return sliceOffsets[lo];
    };

    // Synchronize roadside buildings & highway fixtures in O(1) using sampled spline offsets
    const bldgWrap = roadLength * 1.2;
    const distModB = worldDist % bldgWrap;
    for (let i = 0; i < this.buildings.length; i++) {
      const b = this.buildings[i];
      const relZ = ((b.baseZ - distModB + bldgWrap) % bldgWrap) - 25;
      b.mesh.position.z = relZ;
      b.mesh.position.x = b.baseX + offsetAt(relZ);
    }

    const distModR = worldDist % roadLength;
    for (let i = 0; i < this.streetlights.length; i++) {
      const sl = this.streetlights[i];
      const relZ = (sl.baseZ - distModR + roadLength) % roadLength;
      sl.group.position.z = relZ;
      sl.group.position.x = offsetAt(relZ);
    }

    for (let i = 0; i < this.overheadGantries.length; i++) {
      const g = this.overheadGantries[i];
      const relZ = (g.baseZ - distModR + roadLength) % roadLength;
      g.group.position.z = relZ;
      g.group.position.x = offsetAt(relZ);
    }

    for (let i = 0; i < this.tunnelRings.length; i++) {
      const tr = this.tunnelRings[i];
      const relZ = (tr.baseZ - distModR + roadLength) % roadLength;
      tr.group.position.z = relZ;
      tr.group.position.x = offsetAt(relZ);
    }
  }

  updateParticles(dt, gameState) {
    const posAttr = this.smokePoints.geometry.attributes.position;
    const scaleAttr = this.smokePoints.geometry.attributes.scale;
    const alphaAttr = this.smokePoints.geometry.attributes.alpha;

    const roadSpeedMps = (gameState.speed / 3.6);

    for (let i = 0; i < this.smokePool.length; i++) {
      const p = this.smokePool[i];
      if (p.alive) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += (p.vz - roadSpeedMps) * dt;
        p.scale += (p.maxScale - p.scale) * 3.5 * dt;
        p.alpha -= 1.15 * dt;

        if (p.alpha <= 0 || p.z < -25) {
          p.alive = false;
          p.y = -999;
        }

        posAttr.setXYZ(i, p.x, p.y, p.z);
        scaleAttr.setX(i, p.scale);
        alphaAttr.setX(i, Math.max(0, p.alpha));
      } else {
        posAttr.setXYZ(i, 0, -999, 0);
        alphaAttr.setX(i, 0);
      }
    }

    posAttr.needsUpdate = true;
    scaleAttr.needsUpdate = true;
    alphaAttr.needsUpdate = true;
  }

  // Third-Person Dynamic Chase Camera: Smooth, Grounded & Stable
  updateCamera(gameState, dt) {
    if (!this.camera || !this.car) return;

    const speedRatio = Math.min(1, Math.max(0, gameState.speed / 190));
    const chaseDistance = 6.4 + speedRatio * 1.5;
    const chaseHeight = 2.45 + speedRatio * 0.35;

    // Normal steering sway vs Drift swing: synchronized with screen-aligned X axis
    const driftLag = gameState.isDrifting ? -gameState.driftAngle * 0.6 : -gameState.steerAngle * 0.18;

    const targetCamX = this.car.position.x * 0.7 + driftLag;
    const targetCamY = chaseHeight;
    const targetCamZ = -chaseDistance;

    // Smooth lerp camera position
    this.camera.position.x += (targetCamX - this.camera.position.x) * 6.0 * dt;
    this.camera.position.y += (targetCamY - this.camera.position.y) * 5.5 * dt;
    this.camera.position.z += (targetCamZ - this.camera.position.z) * 5.5 * dt;

    // Dynamic FOV expansion at high speed
    const targetFov = 55 + speedRatio * 13; // 55° up to 68°
    this.currentFov += (targetFov - this.currentFov) * 3.0 * dt;
    this.camera.fov = this.currentFov;
    this.camera.updateProjectionMatrix();

    // Sample upcoming road curvature so camera tracks turns smoothly without losing road alignment
    const lookAheadDistance = 18.0 + speedRatio * 10.0;
    const upcomingCurve = gameState.getCurvatureAt ? gameState.getCurvatureAt(gameState.worldDistance + lookAheadDistance) : 0;
    const roadCurveOffsetAhead = -Math.pow(lookAheadDistance / 30, 2) * upcomingCurve * 1.8;

    const lookTargetX = roadCurveOffsetAhead * 0.55 + this.car.position.x * 0.45;
    const lookTargetY = 1.25;
    const lookTargetZ = lookAheadDistance;

    this.cameraTarget.set(lookTargetX, lookTargetY, lookTargetZ);

    // Apply screen shake on barrier collisions
    if (gameState.screenShake > 0) {
      const shakeAmp = gameState.screenShake * 0.015;
      this.camera.position.x += (Math.random() - 0.5) * shakeAmp;
      this.camera.position.y += (Math.random() - 0.5) * shakeAmp;
    }

    this.camera.lookAt(this.cameraTarget);
  }

  // =========================================================================
  // RENDER & DESTROY
  // =========================================================================

  render() {
    if (!this.active || !this.renderer || !this.scene || !this.camera) return;
    this.renderer.render(this.scene, this.camera);
  }

  destroy() {
    this.active = false;
    if (typeof window !== 'undefined') {
      window.removeEventListener('resize', this.handleResize);
    }

    if (this.canvas3d && this.canvas3d.parentElement) {
      this.canvas3d.parentElement.removeChild(this.canvas3d);
      this.canvas3d = null;
    }

    if (this.composer) {
      this.composer.dispose();
      this.composer = null;
    }
    if (this.envRT) {
      this.envRT.dispose();
      this.envRT = null;
    }
    if (this.pmrem) {
      this.pmrem.dispose();
      this.pmrem = null;
    }
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer = null;
    }

    // Clean up scene geometries & materials
    if (this.scene) {
      this.scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) {
            obj.material.forEach(m => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
      this.scene = null;
    }
  }
}
