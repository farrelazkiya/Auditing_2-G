import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  AUDIT_HOTSPOTS,
  FLOATING_DOCS,
  ZONES,
  type DocBeaconId,
  type HotspotId,
  type ZoneId,
} from '../data/auditCaseData';
import {
  createCuttingMachine,
  createFloatingDocBeacon,
  createForklift,
  createRackUnit,
  createSewingStation,
  createSofaModel,
  createSprayBooth,
  createTrolley,
  createTruck,
  createWorkerModel,
  type AnimatedWorkerRef,
} from './models';
import {
  createFabricWeaveTexture,
  createIndustrialFloorTexture,
  createSignBannerTexture,
  createWoodPlankTexture,
} from './textures';

export interface HoverPayload {
  kind: 'hotspot' | 'doc' | 'zone';
  id: string;
  code: string;
  title: string;
  screenX: number;
  screenY: number;
}

export interface FactorySceneCallbacks {
  onSelectHotspot: (id: HotspotId) => void;
  onSelectFloatingDoc: (id: DocBeaconId) => void;
  onSelectZone: (id: ZoneId) => void;
  onHoverChange: (hover: HoverPayload | null) => void;
  onWebglError?: (msg: string) => void;
}

interface ClickableItem {
  kind: 'hotspot' | 'doc' | 'zone';
  id: string;
  code: string;
  title: string;
  anchorObj: THREE.Object3D;
  baseY: number;
}

// Pre-allocated math helpers outside render loop (zero per-frame GC)
const _vec3 = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export class FactoryAuditScene {
  private container: HTMLElement;
  private callbacks: FactorySceneCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private envRT: THREE.WebGLRenderTarget | null = null;

  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();
  private clickables: THREE.Object3D[] = [];
  private clickableMeta = new Map<string, ClickableItem>();
  private hotspotDiamonds = new Map<HotspotId, THREE.Mesh>();

  private cutawayGroup = new THREE.Group();
  private workers: AnimatedWorkerRef[] = [];
  private forklift!: THREE.Group;
  private trolley1!: THREE.Group;
  private trolley2!: THREE.Group;
  private flowChevrons: { mesh: THREE.Mesh; tOffset: number }[] = [];
  private flowCurve!: THREE.CatmullRomCurve3;

  // Camera orbit state (spherical around target)
  private target = new THREE.Vector3(0, 0.8, 0);
  private desiredTarget = new THREE.Vector3(0, 0.8, 0);
  private azimuth = Math.PI * 0.25; // 45 deg isometric
  private desiredAzimuth = Math.PI * 0.25;
  private elevation = 0.62;
  private desiredElevation = 0.62;
  private distance = 31.5;
  private desiredDistance = 31.5;

  private titleOrbit = true;
  private flowPlaying = true;
  private flowSpeed = 1.0;
  private flowClock = 0;
  private cutawayVisible = true;
  private disposed = false;
  private frameId = 0;
  private lastNow = performance.now();
  private lastHoverCheck = 0;
  private currentHoverId: string | null = null;

  // Input tracking
  private heldKeys = new Set<string>();
  private activePointers = new Map<number, { x: number; y: number }>();
  private dragging = false;
  private dragMoved = false;
  private dragButton = 0;
  private downX = 0;
  private downY = 0;
  private lastX = 0;
  private lastY = 0;
  private lastPinchDist = 0;

  private reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(container: HTMLElement, callbacks: FactorySceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0b111b);
    this.scene.fog = new THREE.FogExp2(0x0b111b, 0.0115);

    const width = Math.max(320, container.clientWidth);
    const height = Math.max(240, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(26, width / height, 0.5, 160);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);

    // Studio Environment Reflection (mandatory on every device)
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    pmremGenerator.dispose();

    this.setupLights();
    this.buildFactoryWorld();
    this.syncCameraImmediate();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.startLoop();
  }

  private setupLights(): void {
    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x1e293b, 0.85);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 2.1);
    keyLight.position.set(18, 28, 16);
    keyLight.castShadow = !this.isSoftwareGl;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 4;
    keyLight.shadow.camera.far = 75;
    keyLight.shadow.camera.left = -24;
    keyLight.shadow.camera.right = 24;
    keyLight.shadow.camera.top = 18;
    keyLight.shadow.camera.bottom = -18;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.68);
    rimLight.position.set(-20, 14, -18);
    this.scene.add(rimLight);
  }

  private buildFactoryWorld(): void {
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();

    // Extended industrial apron & perimeter ground (never floating in an empty void)
    const apronMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.92, metalness: 0.05 });
    const apron = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), apronMat);
    apron.rotation.x = -Math.PI / 2;
    apron.position.y = -0.32;
    apron.receiveShadow = true;
    this.scene.add(apron);

    // Asphalt driveway / perimeter road
    const roadMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.88 });
    const road = new THREE.Mesh(new THREE.BoxGeometry(48, 0.08, 18), roadMat);
    road.position.set(0, -0.26, 0);
    road.receiveShadow = true;
    this.scene.add(road);

    // Concrete factory plinth
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(34.6, 0.28, 12.6),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 })
    );
    plinth.position.set(0, -0.14, 0);
    plinth.receiveShadow = true;
    this.scene.add(plinth);

    // Shared procedural textures
    const woodTex = createWoodPlankTexture(maxAniso);
    const fabricTextures = [
      createFabricWeaveTexture('#2563eb', maxAniso),
      createFabricWeaveTexture('#0d9488', maxAniso),
      createFabricWeaveTexture('#dc2626', maxAniso),
      createFabricWeaveTexture('#d97706', maxAniso),
      createFabricWeaveTexture('#4f46e5', maxAniso),
    ];

    // Zone Floor Slabs (y=0.01 with polygonOffset to avoid Z-fighting)
    const addZoneFloor = (
      zoneId: ZoneId,
      x: number,
      z: number,
      w: number,
      d: number,
      baseHex: string,
      stripeHex: string,
      label: string
    ) => {
      const tex = createIndustrialFloorTexture(baseHex, stripeHex, label, maxAniso);
      const mat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.82,
        metalness: 0.05,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, d), mat);
      mesh.position.set(x, 0.03, z);
      mesh.receiveShadow = true;
      this.scene.add(mesh);
      this.registerClickable(mesh, {
        kind: 'zone',
        id: zoneId,
        code: ZONES[zoneId].code,
        title: ZONES[zoneId].name,
        anchorObj: mesh,
        baseY: 0.06,
      });
    };

    // West: Gudang Bahan Baku (Yellow)
    addZoneFloor('rm', -14.0, 0, 6.0, 11.4, '#fef9c3', '#eab308', 'GUDANG BAHAN BAKU');
    // Dept 1: Cutting & Framing (Industrial Grey)
    addZoneFloor('dept1', -7.6, 0, 5.8, 11.4, '#e2e8f0', '#0d9488', 'DEPT. 1 CUTTING & FRAMING');
    // Middle: Gudang WIP (Orange)
    addZoneFloor('wip', -1.3, 0, 5.8, 11.4, '#ffedd5', '#f97316', 'GUDANG WIP (ZONA A & B)');
    // Dept 2: Upholstery (Top/North-East side of center)
    addZoneFloor('dept2', 3.4, -2.85, 3.2, 5.7, '#e2e8f0', '#2563eb', 'DEPT. 2 UPHOLSTERY');
    // Dept 3: Finishing & Packing
    addZoneFloor('dept3', 8.0, 0, 5.4, 11.4, '#e2e8f0', '#7c3aed', 'DEPT. 3 FINISHING & QC');
    // East: Gudang Barang Jadi (Green)
    addZoneFloor('fg', 14.0, 0, 6.0, 11.4, '#dcfce7', '#16a34a', 'GUDANG BARANG JADI');

    // Restricted Security Partition Walls & Doors between Warehouses and Production
    this.buildPartitionsAndCutawayRoof(maxAniso);

    // ------------------------------------------------------------------
    // 1. WEST LOADING DOCK & GUDANG BAHAN BAKU
    // ------------------------------------------------------------------
    const westDock = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.28, 5.2),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.78 })
    );
    westDock.position.set(-18.2, 0.0, 0);
    westDock.receiveShadow = true;
    this.scene.add(westDock);

    const receivingTruck = createTruck(0xd97706, 0xf8fafc);
    receivingTruck.position.set(-21.2, -0.22, 0.2);
    this.scene.add(receivingTruck);

    // Racking system inside Gudang Bahan Baku
    const rack1 = createRackUnit(woodTex, fabricTextures);
    rack1.position.set(-15.0, 0.06, -3.4);
    this.scene.add(rack1);

    const rack2 = createRackUnit(woodTex, fabricTextures);
    rack2.position.set(-15.0, 0.06, 3.4);
    this.scene.add(rack2);

    // Humidity-controlled Fabric Chamber Enclosure in RM Warehouse
    const fabricRoomGlass = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 2.2, 3.2),
      new THREE.MeshPhysicalMaterial({
        color: 0xbae6fd,
        transparent: true,
        opacity: 0.22,
        roughness: 0.15,
        depthWrite: false,
      })
    );
    fabricRoomGlass.position.set(-12.6, 1.16, -3.6);
    this.scene.add(fabricRoomGlass);

    // Kepala Gudang RM (Yellow helmet)
    const rmKeeper = createWorkerModel(0xeab308, 0xfacc15, 0.2);
    rmKeeper.group.position.set(-13.2, 0.06, 1.6);
    rmKeeper.group.rotation.y = Math.PI * 0.35;
    this.scene.add(rmKeeper.group);
    this.workers.push(rmKeeper);

    // ------------------------------------------------------------------
    // 2. DEPT. 1: CUTTING & FRAMING
    // ------------------------------------------------------------------
    const saw1 = createCuttingMachine(woodTex);
    saw1.position.set(-8.6, 0.06, -3.2);
    this.scene.add(saw1);

    const saw2 = createCuttingMachine(woodTex);
    saw2.position.set(-6.4, 0.06, -3.2);
    this.scene.add(saw2);

    // Framing assembly bench + unfinished wooden frame on top
    const frameBench = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 0.72, 1.5),
      new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.65 })
    );
    frameBench.position.set(-7.6, 0.42, 2.8);
    frameBench.castShadow = true;
    this.scene.add(frameBench);

    const benchSofaFrame = createSofaModel('frame', undefined, woodTex, 3, this.isSoftwareGl);
    benchSofaFrame.position.set(-7.6, 0.78, 2.8);
    this.scene.add(benchSofaFrame);

    const d1WorkerA = createWorkerModel(0x0d9488, 0x14b8a6, 1.1);
    d1WorkerA.group.position.set(-8.6, 0.06, -1.8);
    d1WorkerA.group.rotation.y = Math.PI;
    this.scene.add(d1WorkerA.group);
    this.workers.push(d1WorkerA);

    const d1WorkerB = createWorkerModel(0x0d9488, 0x14b8a6, 2.3);
    d1WorkerB.group.position.set(-7.6, 0.06, 4.0);
    d1WorkerB.group.rotation.y = Math.PI;
    this.scene.add(d1WorkerB.group);
    this.workers.push(d1WorkerB);

    // ------------------------------------------------------------------
    // 3. GUDANG WIP (ZONA A & ZONA B)
    // ------------------------------------------------------------------
    const palletMat = new THREE.MeshStandardMaterial({ color: 0xb45309, map: woodTex, roughness: 0.85 });

    // Zona A: Raw wooden sofa frames on numbered pallets
    [-2.4, -0.2].forEach((px) => {
      const palletA = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 1.3), palletMat);
      palletA.position.set(px, 0.13, -3.2);
      palletA.castShadow = true;
      this.scene.add(palletA);

      const frameUnit = createSofaModel('frame', undefined, woodTex, 2, this.isSoftwareGl);
      frameUnit.position.set(px, 0.2, -3.2);
      this.scene.add(frameUnit);
    });

    // Zona B: Upholstered sofas awaiting wood finishing
    [-2.4, -0.2].forEach((px, idx) => {
      const palletB = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 1.3), palletMat);
      palletB.position.set(px, 0.13, 3.1);
      palletB.castShadow = true;
      this.scene.add(palletB);

      const uphUnit = createSofaModel('upholstered', fabricTextures[idx], woodTex, 2, this.isSoftwareGl);
      uphUnit.position.set(px, 0.2, 3.1);
      this.scene.add(uphUnit);
    });

    const wipKeeper = createWorkerModel(0xf97316, 0xfb923c, 0.7);
    wipKeeper.group.position.set(-1.3, 0.06, 0.9);
    this.scene.add(wipKeeper.group);
    this.workers.push(wipKeeper);

    // ------------------------------------------------------------------
    // 4. DEPT. 2: UPHOLSTERY (PELAPISAN & JOK)
    // ------------------------------------------------------------------
    const sew1 = createSewingStation(fabricTextures[0]);
    sew1.position.set(3.4, 0.06, -3.8);
    this.scene.add(sew1);

    const foamStack = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.72, 1.0),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.92 })
    );
    foamStack.position.set(3.4, 0.42, -1.3);
    foamStack.castShadow = true;
    this.scene.add(foamStack);

    const d2Worker = createWorkerModel(0x2563eb, 0x3b82f6, 1.7);
    d2Worker.group.position.set(3.4, 0.06, -2.5);
    d2Worker.group.rotation.y = Math.PI;
    this.scene.add(d2Worker.group);
    this.workers.push(d2Worker);

    // ------------------------------------------------------------------
    // 5. DEPT. 3: FINISHING, QC, PACKING & KARANTINA
    // ------------------------------------------------------------------
    const booth = createSprayBooth();
    booth.position.set(7.6, 0.06, -3.5);
    this.scene.add(booth);

    const boothSofa = createSofaModel('upholstered', fabricTextures[1], woodTex, 2, this.isSoftwareGl);
    boothSofa.position.set(7.6, 0.18, -3.4);
    this.scene.add(boothSofa);

    // Packing & QC Table
    const packTable = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.7, 1.3),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.65 })
    );
    packTable.position.set(8.2, 0.41, 1.6);
    packTable.castShadow = true;
    this.scene.add(packTable);

    const packingSofa = createSofaModel('finished', fabricTextures[0], woodTex, 2, this.isSoftwareGl);
    packingSofa.position.set(8.2, 0.76, 1.6);
    this.scene.add(packingSofa);

    // Area Karantina Barang Cacat (Defective Goods)
    const quarantinePad = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.08, 1.8),
      new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.85 })
    );
    quarantinePad.position.set(8.2, 0.08, 4.3);
    this.scene.add(quarantinePad);

    const defectiveSofa = createSofaModel('upholstered', fabricTextures[2], woodTex, 1, this.isSoftwareGl);
    defectiveSofa.position.set(8.2, 0.12, 4.3);
    defectiveSofa.rotation.y = 0.25;
    this.scene.add(defectiveSofa);

    const d3Worker = createWorkerModel(0x7c3aed, 0x8b5cf6, 2.9);
    d3Worker.group.position.set(6.7, 0.06, 1.6);
    d3Worker.group.rotation.y = Math.PI * 0.5;
    this.scene.add(d3Worker.group);
    this.workers.push(d3Worker);

    // ------------------------------------------------------------------
    // 6. GUDANG BARANG JADI & EAST DISPATCH DOCK
    // ------------------------------------------------------------------
    const fgConfigs: { x: number; z: number; seats: 1 | 2 | 3; texIdx: number }[] = [
      { x: 13.0, z: -3.4, seats: 3, texIdx: 0 },
      { x: 15.2, z: -3.4, seats: 2, texIdx: 1 },
      { x: 13.0, z: 3.4, seats: 1, texIdx: 3 },
      { x: 15.2, z: 3.4, seats: 3, texIdx: 4 },
    ];
    fgConfigs.forEach((cfg) => {
      const pal = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 1.3), palletMat);
      pal.position.set(cfg.x, 0.13, cfg.z);
      pal.castShadow = true;
      this.scene.add(pal);

      const fgSofa = createSofaModel('finished', fabricTextures[cfg.texIdx], woodTex, cfg.seats, this.isSoftwareGl);
      fgSofa.position.set(cfg.x, 0.2, cfg.z);
      this.scene.add(fgSofa);
    });

    const fgKeeper = createWorkerModel(0x16a34a, 0x22c55e, 0.5);
    fgKeeper.group.position.set(14.0, 0.06, 1.2);
    fgKeeper.group.rotation.y = -Math.PI * 0.35;
    this.scene.add(fgKeeper.group);
    this.workers.push(fgKeeper);

    const eastDock = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.28, 5.2),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.78 })
    );
    eastDock.position.set(18.2, 0.0, 0);
    eastDock.receiveShadow = true;
    this.scene.add(eastDock);

    const dispatchTruck = createTruck(0x16a34a, 0xffffff);
    dispatchTruck.position.set(21.4, -0.22, 0.2);
    this.scene.add(dispatchTruck);

    // ------------------------------------------------------------------
    // 7. FLOW PATH ARROWS, FORKLIFT & PRODUCTION TROLLEYS
    // ------------------------------------------------------------------
    this.flowCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-15.5, 0.07, 0),
      new THREE.Vector3(-10.5, 0.07, 0),
      new THREE.Vector3(-4.5, 0.07, 0),
      new THREE.Vector3(0.8, 0.07, -0.4),
      new THREE.Vector3(5.4, 0.07, -0.4),
      new THREE.Vector3(10.6, 0.07, 0),
      new THREE.Vector3(15.5, 0.07, 0),
    ]);

    const chevronGeom = new THREE.ConeGeometry(0.22, 0.44, 3);
    chevronGeom.rotateX(Math.PI / 2);
    chevronGeom.rotateY(Math.PI / 2);
    const chevronMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.45,
      roughness: 0.3,
    });
    for (let i = 0; i < 12; i++) {
      const m = new THREE.Mesh(chevronGeom, chevronMat);
      m.position.y = 0.09;
      this.scene.add(m);
      this.flowChevrons.push({ mesh: m, tOffset: i / 12 });
    }

    this.forklift = createForklift();
    this.scene.add(this.forklift);

    this.trolley1 = createTrolley(0xb45309);
    this.scene.add(this.trolley1);

    this.trolley2 = createTrolley(0x2563eb);
    this.scene.add(this.trolley2);

    // ------------------------------------------------------------------
    // 8. FLOATING DOCUMENT ICONS & 4 AUDIT HOTSPOTS
    // ------------------------------------------------------------------
    FLOATING_DOCS.forEach((doc) => {
      const beacon = createFloatingDocBeacon(doc.code, doc.colorHex, false, maxAniso);
      beacon.position.set(doc.worldPos[0], doc.worldPos[1], doc.worldPos[2]);
      this.scene.add(beacon);
      this.registerClickable(beacon, {
        kind: 'doc',
        id: doc.id,
        code: doc.code,
        title: doc.title,
        anchorObj: beacon,
        baseY: doc.worldPos[1],
      });
    });

    AUDIT_HOTSPOTS.forEach((hs) => {
      const hsBeacon = createFloatingDocBeacon(`AUDIT #${hs.number}`, '#f43f5e', true, maxAniso);
      hsBeacon.position.set(hs.worldPos[0], hs.worldPos[1], hs.worldPos[2]);
      hsBeacon.scale.setScalar(1.22);
      this.scene.add(hsBeacon);
      this.registerClickable(hsBeacon, {
        kind: 'hotspot',
        id: hs.id,
        code: `TITIK AUDIT ${hs.number}`,
        title: hs.title,
        anchorObj: hsBeacon,
        baseY: hs.worldPos[1],
      });
      // Track diamond mesh for completion tint
      const diamond = hsBeacon.children[1] as THREE.Mesh | undefined;
      if (diamond) {
        this.hotspotDiamonds.set(hs.id, diamond);
      }
    });
  }

  private buildPartitionsAndCutawayRoof(maxAniso: number): void {
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.72,
      metalness: 0.18,
    });
    const gateFrameMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.4,
      metalness: 0.45,
    });

    // Restricted access partition walls separating RM & FG warehouses from production floor
    [-10.9, 10.9].forEach((wx) => {
      [-3.7, 3.7].forEach((wz) => {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.5, 4.0), wallMat);
        wall.position.set(wx, 1.25, wz);
        wall.castShadow = true;
        this.scene.add(wall);
      });
      // Overhead security archway lintel above central aisle
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.45, 3.4), gateFrameMat);
      lintel.position.set(wx, 2.35, 0);
      this.scene.add(lintel);
    });

    // Back north structural wall (low cutaway height so interior stays open)
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(34.2, 2.6, 0.2), wallMat);
    backWall.position.set(0, 1.3, -5.8);
    backWall.receiveShadow = true;
    this.scene.add(backWall);

    // Overhead zone signboards along north wall
    const signZones: ZoneId[] = ['rm', 'dept1', 'wip', 'dept2', 'dept3', 'fg'];
    signZones.forEach((zid) => {
      const zSpec = ZONES[zid];
      const tex = createSignBannerTexture(zSpec.shortName, zSpec.code, zSpec.accentHex, maxAniso);
      const sign = new THREE.Mesh(
        new THREE.BoxGeometry(4.2, 0.95, 0.1),
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45 })
      );
      sign.position.set(zSpec.cameraTarget[0], 3.15, -5.65);
      this.scene.add(sign);
    });

    // Cutaway Transparent Roof & Truss Shell (toggleable)
    const roofGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0x93c5fd,
      transparent: true,
      opacity: this.isSoftwareGl ? 0.14 : 0.16,
      roughness: 0.18,
      metalness: 0.05,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const roofPane = new THREE.Mesh(new THREE.BoxGeometry(34.4, 0.08, 12.2), roofGlassMat);
    roofPane.position.set(0, 4.2, 0);
    roofPane.renderOrder = 3;
    this.cutawayGroup.add(roofPane);

    const trussMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.4, metalness: 0.75 });
    for (let tx = -16; tx <= 16; tx += 6.4) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 12.2), trussMat);
      beam.position.set(tx, 4.08, 0);
      this.cutawayGroup.add(beam);

      const colNorth = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.1, 0.18), trussMat);
      colNorth.position.set(tx, 2.05, -5.75);
      this.cutawayGroup.add(colNorth);
    }

    this.scene.add(this.cutawayGroup);
  }

  private registerClickable(obj: THREE.Object3D, meta: ClickableItem): void {
    obj.traverse((child) => {
      child.layers.enable(1);
      child.userData.clickMetaId = meta.id;
    });
    this.clickables.push(obj);
    this.clickableMeta.set(meta.id, meta);
  }

  public setTitleOrbit(active: boolean): void {
    this.titleOrbit = active;
  }

  public setFlowPlaying(playing: boolean): void {
    this.flowPlaying = playing;
  }

  public setFlowSpeed(speed: number): void {
    this.flowSpeed = speed;
  }

  public setCutaway(visible: boolean): void {
    this.cutawayVisible = visible;
    this.cutawayGroup.visible = visible;
  }

  public markHotspotCompleted(id: HotspotId, completed: boolean): void {
    const diamond = this.hotspotDiamonds.get(id);
    if (!diamond) return;
    const mat = diamond.material as THREE.MeshStandardMaterial;
    if (completed) {
      mat.color.setHex(0x22c55e);
      mat.emissive.setHex(0x16a34a);
    } else {
      mat.color.setHex(0xf43f5e);
      mat.emissive.setHex(0xf43f5e);
    }
  }

  public focusZone(zoneId: ZoneId): void {
    const z = ZONES[zoneId];
    if (!z) return;
    this.titleOrbit = false;
    this.desiredTarget.set(z.cameraTarget[0], z.cameraTarget[1], z.cameraTarget[2]);
    const offset = _vec3.set(z.cameraOffset[0], z.cameraOffset[1], z.cameraOffset[2]);
    this.desiredDistance = offset.length();
    this.desiredAzimuth = Math.atan2(offset.x, offset.z);
    this.desiredElevation = Math.asin(THREE.MathUtils.clamp(offset.y / this.desiredDistance, 0.25, 1.35));
  }

  public focusHotspot(hotspotId: HotspotId): void {
    const hs = AUDIT_HOTSPOTS.find((h) => h.id === hotspotId);
    if (!hs) return;
    this.titleOrbit = false;
    this.desiredTarget.set(hs.cameraTarget[0], hs.cameraTarget[1], hs.cameraTarget[2]);
    const offset = _vec3.set(hs.cameraOffset[0], hs.cameraOffset[1], hs.cameraOffset[2]);
    this.desiredDistance = offset.length();
    this.desiredAzimuth = Math.atan2(offset.x, offset.z);
    this.desiredElevation = Math.asin(THREE.MathUtils.clamp(offset.y / this.desiredDistance, 0.25, 1.35));
  }

  private syncCameraImmediate(): void {
    const cosE = Math.cos(this.elevation);
    this.camera.position.set(
      this.target.x + this.distance * cosE * Math.sin(this.azimuth),
      this.target.y + this.distance * Math.sin(this.elevation),
      this.target.z + this.distance * cosE * Math.cos(this.azimuth)
    );
    this.camera.lookAt(this.target);
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;

    dom.addEventListener('contextmenu', this.onContextMenu);
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerCancel);
    dom.addEventListener('wheel', this.onWheel, { passive: false });
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
    dom.addEventListener('webglcontextlost', this.onContextLost);
  }

  private onContextMenu = (e: MouseEvent) => e.preventDefault();

  private onContextLost = (e: Event) => {
    e.preventDefault();
    this.callbacks.onWebglError?.('Konteks grafis 3D terputus sementara.');
  };

  private onPointerDown = (e: PointerEvent) => {
    this.titleOrbit = false;
    this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.activePointers.size === 1) {
      this.dragging = true;
      this.dragMoved = false;
      this.dragButton = e.button;
      this.downX = e.clientX;
      this.downY = e.clientY;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
    } else if (this.activePointers.size === 2) {
      this.dragging = false;
      this.dragMoved = true;
      const pts = Array.from(this.activePointers.values());
      this.lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    }
  };

  private onPointerMove = (e: PointerEvent) => {
    if (this.activePointers.has(e.pointerId)) {
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    if (this.activePointers.size === 2) {
      const pts = Array.from(this.activePointers.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const delta = this.lastPinchDist - dist;
      this.desiredDistance = THREE.MathUtils.clamp(this.desiredDistance + delta * 0.06, 9, 44);
      this.lastPinchDist = dist;
      return;
    }

    if (this.dragging) {
      const dx = e.clientX - this.lastX;
      const dy = e.clientY - this.lastY;
      if (Math.hypot(e.clientX - this.downX, e.clientY - this.downY) > 5) {
        this.dragMoved = true;
      }

      if (this.dragButton === 2 || e.shiftKey) {
        const panScale = this.desiredDistance * 0.0014;
        this.camera.getWorldDirection(_forward);
        _forward.y = 0;
        _forward.normalize();
        _right.crossVectors(_forward, _up).normalize();
        this.desiredTarget.addScaledVector(_right, -dx * panScale);
        this.desiredTarget.addScaledVector(_forward, dy * panScale);
        this.desiredTarget.x = THREE.MathUtils.clamp(this.desiredTarget.x, -18, 18);
        this.desiredTarget.z = THREE.MathUtils.clamp(this.desiredTarget.z, -8, 8);
      } else {
        this.desiredAzimuth -= dx * 0.007;
        this.desiredElevation = THREE.MathUtils.clamp(this.desiredElevation + dy * 0.006, 0.24, 1.32);
      }
      this.lastX = e.clientX;
      this.lastY = e.clientY;
      return;
    }

    // Throttled hover raycast (only over canvas)
    if (e.target === this.renderer.domElement) {
      const now = performance.now();
      if (now - this.lastHoverCheck >= 45) {
        this.lastHoverCheck = now;
        this.evaluateHover(e.clientX, e.clientY);
      }
    } else if (this.currentHoverId) {
      this.currentHoverId = null;
      this.callbacks.onHoverChange(null);
      this.renderer.domElement.style.cursor = 'grab';
    }
  };

  private onPointerUp = (e: PointerEvent) => {
    this.activePointers.delete(e.pointerId);
    if (this.dragging && !this.dragMoved && this.dragButton === 0 && e.target === this.renderer.domElement) {
      this.handleClickPick(e.clientX, e.clientY);
    }
    this.dragging = false;
  };

  private onPointerCancel = (e: PointerEvent) => {
    this.activePointers.delete(e.pointerId);
    this.dragging = false;
  };

  private onWheel = (e: WheelEvent) => {
    e.preventDefault();
    this.titleOrbit = false;
    this.desiredDistance = THREE.MathUtils.clamp(this.desiredDistance + e.deltaY * 0.018, 9, 44);
  };

  private onKeyDown = (e: KeyboardEvent) => {
    const tag = (document.activeElement?.tagName || '').toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    this.heldKeys.add(e.code);
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.heldKeys.delete(e.code);
  };

  private onWindowBlur = () => {
    this.heldKeys.clear();
  };

  private onResize = () => {
    if (this.disposed) return;
    const width = Math.max(320, this.container.clientWidth);
    const height = Math.max(240, this.container.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  private pickItemAt(clientX: number, clientY: number): ClickableItem | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.layers.set(1);
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.clickables, true);
    if (!hits.length) return null;

    // Prioritize beacons/hotspots over zone floor if overlapping closely
    for (let i = 0; i < hits.length; i++) {
      const id = hits[i].object.userData.clickMetaId as string | undefined;
      if (id) {
        const meta = this.clickableMeta.get(id);
        if (meta && meta.kind !== 'zone') return meta;
      }
    }
    const firstId = hits[0].object.userData.clickMetaId as string | undefined;
    return firstId ? this.clickableMeta.get(firstId) || null : null;
  }

  private evaluateHover(clientX: number, clientY: number): void {
    const item = this.pickItemAt(clientX, clientY);
    if (!item || item.kind === 'zone') {
      if (this.currentHoverId !== null) {
        this.currentHoverId = null;
        this.callbacks.onHoverChange(null);
      }
      this.renderer.domElement.style.cursor = this.dragging ? 'grabbing' : 'grab';
      return;
    }

    this.renderer.domElement.style.cursor = 'pointer';
    this.currentHoverId = item.id;
    item.anchorObj.getWorldPosition(_projVec);
    _projVec.y += 0.95;
    _projVec.project(this.camera);

    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    const sx = (_projVec.x * 0.5 + 0.5) * w;
    const sy = (-_projVec.y * 0.5 + 0.5) * h;

    this.callbacks.onHoverChange({
      kind: item.kind,
      id: item.id,
      code: item.code,
      title: item.title,
      screenX: sx,
      screenY: sy,
    });
  }

  private handleClickPick(clientX: number, clientY: number): void {
    const item = this.pickItemAt(clientX, clientY);
    if (!item) return;

    if (item.kind === 'hotspot') {
      this.callbacks.onSelectHotspot(item.id as HotspotId);
    } else if (item.kind === 'doc') {
      this.callbacks.onSelectFloatingDoc(item.id as DocBeaconId);
    } else if (item.kind === 'zone') {
      this.callbacks.onSelectZone(item.id as ZoneId);
    }
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;

      const now = performance.now();
      const rawDt = (now - this.lastNow) / 1000;
      this.lastNow = now;
      const dt = Math.min(rawDt, 0.05);

      this.updateSimulation(dt, now);
      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.afterDraw(tick);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private updateSimulation(dt: number, nowMs: number): void {
    // 1. Keyboard WASD / Arrow camera pan & orbit
    const panSpeed = 9.0 * dt;
    if (this.heldKeys.size > 0) {
      this.camera.getWorldDirection(_forward);
      _forward.y = 0;
      _forward.normalize();
      _right.crossVectors(_forward, _up).normalize();

      if (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp')) {
        this.desiredTarget.addScaledVector(_forward, panSpeed);
      }
      if (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown')) {
        this.desiredTarget.addScaledVector(_forward, -panSpeed);
      }
      if (this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft')) {
        this.desiredTarget.addScaledVector(_right, -panScaleOr(panSpeed));
      }
      if (this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight')) {
        this.desiredTarget.addScaledVector(_right, panScaleOr(panSpeed));
      }
      this.desiredTarget.x = THREE.MathUtils.clamp(this.desiredTarget.x, -18, 18);
      this.desiredTarget.z = THREE.MathUtils.clamp(this.desiredTarget.z, -8, 8);
    }

    // 2. Title screen subtle camera pan
    if (this.titleOrbit && !this.reducedMotion) {
      this.desiredAzimuth += dt * 0.08;
    }

    // 3. Exponential damping for camera smoothness
    const dampLambda = this.reducedMotion ? 60 : 7.5;
    this.target.x = THREE.MathUtils.damp(this.target.x, this.desiredTarget.x, dampLambda, dt);
    this.target.y = THREE.MathUtils.damp(this.target.y, this.desiredTarget.y, dampLambda, dt);
    this.target.z = THREE.MathUtils.damp(this.target.z, this.desiredTarget.z, dampLambda, dt);
    this.azimuth = THREE.MathUtils.damp(this.azimuth, this.desiredAzimuth, dampLambda, dt);
    this.elevation = THREE.MathUtils.damp(this.elevation, this.desiredElevation, dampLambda, dt);
    this.distance = THREE.MathUtils.damp(this.distance, this.desiredDistance, dampLambda, dt);
    this.syncCameraImmediate();

    // 4. Factory physical flow simulation (forklift, trolleys, chevrons, workers, floating beacons)
    if (this.flowPlaying && !this.reducedMotion) {
      this.flowClock += dt * 0.075 * this.flowSpeed;
    }

    const tFork = ((this.flowClock % 1) + 1) % 1;
    this.flowCurve.getPointAt(tFork, _vec3);
    this.forklift.position.copy(_vec3);
    this.flowCurve.getTangentAt(tFork, _forward);
    this.forklift.rotation.y = Math.atan2(-_forward.z, _forward.x);

    const tTrol1 = (((this.flowClock + 0.34) % 1) + 1) % 1;
    this.flowCurve.getPointAt(tTrol1, _vec3);
    this.trolley1.position.copy(_vec3);
    this.flowCurve.getTangentAt(tTrol1, _forward);
    this.trolley1.rotation.y = Math.atan2(-_forward.z, _forward.x);

    const tTrol2 = (((this.flowClock + 0.67) % 1) + 1) % 1;
    this.flowCurve.getPointAt(tTrol2, _vec3);
    this.trolley2.position.copy(_vec3);
    this.flowCurve.getTangentAt(tTrol2, _forward);
    this.trolley2.rotation.y = Math.atan2(-_forward.z, _forward.x);

    // Flow chevrons gliding along curve
    for (let i = 0; i < this.flowChevrons.length; i++) {
      const ch = this.flowChevrons[i];
      const u = (((ch.tOffset + this.flowClock * 1.4) % 1) + 1) % 1;
      this.flowCurve.getPointAt(u, _vec3);
      ch.mesh.position.set(_vec3.x, 0.09, _vec3.z);
      this.flowCurve.getTangentAt(u, _forward);
      ch.mesh.rotation.y = Math.atan2(_forward.x, _forward.z);
    }

    // Workers gentle assembly motion
    const sec = nowMs * 0.001;
    if (!this.reducedMotion) {
      for (let i = 0; i < this.workers.length; i++) {
        const w = this.workers[i];
        const ph = sec * 2.4 + w.phaseOffset;
        w.armR.rotation.x = -0.35 + Math.sin(ph) * 0.25;
        w.armL.rotation.x = -0.25 + Math.cos(ph) * 0.18;
        w.head.rotation.y = Math.sin(ph * 0.5) * 0.18;
      }
    }

    // Floating document icons & hotspots gentle bobbing + facing camera
    this.clickableMeta.forEach((meta) => {
      if (meta.kind === 'zone') return;
      const bob = this.reducedMotion ? 0 : Math.sin(sec * 2.1 + meta.anchorObj.position.x) * 0.12;
      meta.anchorObj.position.y = meta.baseY + bob;
      meta.anchorObj.lookAt(this.camera.position.x, meta.anchorObj.position.y, this.camera.position.z);
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    const dom = this.renderer.domElement;
    dom.removeEventListener('contextmenu', this.onContextMenu);
    dom.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerCancel);
    dom.removeEventListener('wheel', this.onWheel);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);
    dom.removeEventListener('webglcontextlost', this.onContextLost);

    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else if (obj.material) {
          obj.material.dispose();
        }
      }
    });

    if (this.envRT) this.envRT.dispose();
    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}

function panScaleOr(val: number): number {
  return val;
}
