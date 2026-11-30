import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { STATION_META } from '../data/auditData';
import {
  BuilderModuleType,
  CameraPreset,
  ComputedAuditResults,
  PlacedModule,
  SamplingMethodology,
  StationId,
  StratumRow,
} from '../types/audit';
import {
  createActionAnnex,
  createBuilderModuleMesh,
  createConfirmationHub,
  createDecisionMonument,
  createMaterialLibrary,
  createMethodologyGantry,
  createPopulationVault,
  createRiskCoreStation,
  MaterialLibrary,
} from './models';
import { createProceduralTextures, ProceduralTextureSet } from './textures';

export interface SceneCallbacks {
  onSelectStation: (stationId: StationId | null) => void;
  onSelectModule: (moduleId: string | null) => void;
  onPlaceModuleAtGrid: (gridX: number, gridZ: number) => void;
  onContextStatusChange?: (lost: boolean) => void;
}

export interface SceneSyncPayload {
  methodology: SamplingMethodology;
  strata: StratumRow[];
  results: ComputedAuditResults;
  activeActions: number[];
  placedModules: PlacedModule[];
  explodeAmount: number;
  flowSpeed: number;
  isFlowActive: boolean;
  isDark: boolean;
  selectedStationId: StationId | null;
  selectedModuleId: string | null;
  buildToolType: BuilderModuleType | null;
  buildRotationStep: number;
}

const GRID_STEP = 1.5;
const GRID_MIN_X = -5;
const GRID_MAX_X = 5;
const GRID_MIN_Z = -4;
const GRID_MAX_Z = 4;

// Pre-allocated scratch math objects (Zero GC inside render loop)
const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scaleVec = new THREE.Vector3();
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

// Reserved core station zones in world coordinates to avoid overlapping builds
const CORE_OCCUPIED_RADIUS = 2.05;

export class AuditIsoScene {
  private container: HTMLElement;
  private callbacks: SceneCallbacks;

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.OrthographicCamera;
  private controls!: OrbitControls;
  private isSoftwareGl = false;

  private textures!: ProceduralTextureSet;
  private materials!: MaterialLibrary;
  private envRT: THREE.WebGLRenderTarget | null = null;

  private keyLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private rimLight!: THREE.DirectionalLight;
  private floorMesh!: THREE.Mesh;
  private floorMat!: THREE.MeshStandardMaterial;

  // Core stations
  private riskCore!: ReturnType<typeof createRiskCoreStation>;
  private popVault!: ReturnType<typeof createPopulationVault>;
  private methodGantry!: ReturnType<typeof createMethodologyGantry>;
  private confirmHub!: ReturnType<typeof createConfirmationHub>;
  private decisionMonument!: ReturnType<typeof createDecisionMonument>;
  private actionAnnex!: ReturnType<typeof createActionAnnex>;

  // Placed builder modules map
  private moduleGroups = new Map<string, { group: THREE.Group; data: PlacedModule; dropAnim: number }>();

  // Ghost preview for Builder mode
  private ghostGroup: THREE.Group | null = null;
  private ghostType: BuilderModuleType | null = null;
  private ghostValid = true;
  private hoveredGrid: { x: number; z: number } | null = null;

  // Selection indicator ring
  private selectionRing!: THREE.Mesh;
  private selectionRingMat!: THREE.MeshBasicMaterial;

  // Conduits & animated instanced data packets
  private packetInstanced!: THREE.InstancedMesh;
  private mainPipelineCurve!: THREE.CatmullRomCurve3;
  private packetOffsets: number[] = [];
  private packetCount = 32;

  // Camera transition state
  private camTransitionActive = false;
  private camTargetPos = new THREE.Vector3(16, 15, 16);
  private camTargetLook = new THREE.Vector3(-1.2, 0.5, -0.5);
  private camTargetZoom = 1.05;
  private frustumSize = 16;

  // Current live simulation state
  private syncState: SceneSyncPayload | null = null;
  private currentExplode = 0;
  private explodeParts: Array<{ obj: THREE.Object3D; baseY: number; offset: number }> = [];

  // Raycaster & interaction
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private pointerDownPos = { x: 0, y: 0 };
  private lastHoverCheck = 0;

  // Loop management
  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;

  constructor(container: HTMLElement, callbacks: SceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.init();
  }

  private detectSoftwareGl(): boolean {
    try {
      const probeCanvas = document.createElement('canvas');
      const gl = probeCanvas.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      return true;
    }
  }

  private init() {
    this.isSoftwareGl = this.detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';

    this.container.appendChild(this.renderer.domElement);

    // Scene + Fog
    this.scene = new THREE.Scene();
    const bgHex = 0x0d131d;
    this.scene.background = new THREE.Color(bgHex);
    this.scene.fog = new THREE.FogExp2(bgHex, 0.014);

    // Studio Environment Reflection (mandatory on all devices)
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    pmremGenerator.dispose();

    // Isometric Orthographic Camera
    const aspect = width / height;
    this.camera = new THREE.OrthographicCamera(
      (-this.frustumSize * aspect) / 2,
      (this.frustumSize * aspect) / 2,
      this.frustumSize / 2,
      -this.frustumSize / 2,
      0.1,
      120
    );
    this.camera.position.set(16, 15, 16);
    this.camera.zoom = 1.05;
    this.camera.updateProjectionMatrix();

    // OrbitControls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.07;
    this.controls.target.set(-1.2, 0.5, -0.5);
    this.controls.minZoom = 0.48;
    this.controls.maxZoom = 2.6;
    this.controls.maxPolarAngle = Math.PI / 2.2;
    this.controls.minPolarAngle = 0.12;
    this.controls.addEventListener('start', () => {
      this.camTransitionActive = false;
    });

    // Procedural Textures & Materials
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso);
    this.materials = createMaterialLibrary(this.textures, this.isSoftwareGl);

    this.setupLighting();
    this.buildArchitecturalPlinth();
    this.buildCoreStations();
    this.buildConduitsAndPackets();
    this.buildSelectionRing();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.tick();
  }

  private setupLighting() {
    this.hemiLight = new THREE.HemisphereLight(0xcfe2ff, 0x1e293b, 0.72);
    this.hemiLight.position.set(0, 30, 0);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff1dc, 1.85);
    this.keyLight.position.set(14, 22, 10);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 55;
    const d = 15;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0x7dd3fc, 0.65);
    this.rimLight.position.set(-14, 12, -14);
    this.scene.add(this.rimLight);
  }

  private buildArchitecturalPlinth() {
    // Extended horizon ground
    const horizonGeo = new THREE.PlaneGeometry(180, 180);
    horizonGeo.rotateX(-Math.PI / 2);
    const horizonMat = new THREE.MeshStandardMaterial({
      color: 0x0d131d,
      roughness: 0.95,
      metalness: 0.02,
    });
    const horizonFloor = new THREE.Mesh(horizonGeo, horizonMat);
    horizonFloor.position.y = -0.26;
    horizonFloor.receiveShadow = true;
    this.scene.add(horizonFloor);

    // Main architectural campus plinth
    const plinthGeo = new THREE.BoxGeometry(22, 0.28, 17);
    this.floorMat = new THREE.MeshStandardMaterial({
      map: this.textures.plinthColorDark,
      roughness: 0.84,
      metalness: 0.08,
    });
    this.floorMesh = new THREE.Mesh(plinthGeo, this.floorMat);
    this.floorMesh.position.set(-1.2, -0.14, -0.5);
    this.floorMesh.receiveShadow = true;
    this.scene.add(this.floorMesh);

    // Brass border trim around plinth
    const trimGeo = new THREE.BoxGeometry(22.18, 0.1, 17.18);
    const trimMesh = new THREE.Mesh(trimGeo, this.materials.warmBrass);
    trimMesh.position.set(-1.2, -0.22, -0.5);
    this.scene.add(trimMesh);

    // Instanced grid node markers (> 20 repeated items -> InstancedMesh!)
    const cols = GRID_MAX_X - GRID_MIN_X + 1;
    const rows = GRID_MAX_Z - GRID_MIN_Z + 1;
    const count = cols * rows;
    const markerGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.02, 8);
    const markerMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.4,
      metalness: 0.7,
    });
    const inst = new THREE.InstancedMesh(markerGeo, markerMat, count);
    let idx = 0;
    for (let gx = GRID_MIN_X; gx <= GRID_MAX_X; gx++) {
      for (let gz = GRID_MIN_Z; gz <= GRID_MAX_Z; gz++) {
        _vec3A.set(gx * GRID_STEP, 0.008, gz * GRID_STEP);
        _quat.identity();
        _scaleVec.set(1, 1, 1);
        _mat4.compose(_vec3A, _quat, _scaleVec);
        inst.setMatrixAt(idx++, _mat4);
      }
    }
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    this.scene.add(inst);
  }

  private collectExplodeParts(group: THREE.Object3D) {
    group.traverse((child) => {
      if (typeof child.userData.explodeOffset === 'number') {
        this.explodeParts.push({
          obj: child,
          baseY: child.position.y,
          offset: child.userData.explodeOffset,
        });
      }
    });
  }

  private buildCoreStations() {
    this.riskCore = createRiskCoreStation(this.materials, this.textures);
    this.riskCore.group.position.set(...STATION_META['risk-core'].worldPos);
    this.scene.add(this.riskCore.group);
    this.collectExplodeParts(this.riskCore.group);

    this.popVault = createPopulationVault(this.materials, this.textures);
    this.popVault.group.position.set(...STATION_META['population-vault'].worldPos);
    this.scene.add(this.popVault.group);
    this.collectExplodeParts(this.popVault.group);

    this.methodGantry = createMethodologyGantry(this.materials, this.textures);
    this.methodGantry.group.position.set(...STATION_META['methodology-gantry'].worldPos);
    this.scene.add(this.methodGantry.group);
    this.collectExplodeParts(this.methodGantry.group);

    this.confirmHub = createConfirmationHub(this.materials, this.textures);
    this.confirmHub.group.position.set(...STATION_META['confirmation-hub'].worldPos);
    this.scene.add(this.confirmHub.group);
    this.collectExplodeParts(this.confirmHub.group);

    this.decisionMonument = createDecisionMonument(this.materials, this.textures);
    this.decisionMonument.group.position.set(...STATION_META['decision-monument'].worldPos);
    this.scene.add(this.decisionMonument.group);
    this.collectExplodeParts(this.decisionMonument.group);

    this.actionAnnex = createActionAnnex(this.materials, this.textures);
    this.actionAnnex.group.position.set(...STATION_META['action-annex'].worldPos);
    this.scene.add(this.actionAnnex.group);
    this.collectExplodeParts(this.actionAnnex.group);
  }

  private buildConduitsAndPackets() {
    const pts = [
      new THREE.Vector3(-6, 0.32, -4),
      new THREE.Vector3(-3.8, 0.32, -4),
      new THREE.Vector3(-1.5, 0.32, -4),
      new THREE.Vector3(0.8, 0.32, -4),
      new THREE.Vector3(3, 0.32, -4),
      new THREE.Vector3(3.4, 0.32, -1.2),
      new THREE.Vector3(3, 0.32, 1.5),
      new THREE.Vector3(0.8, 0.32, 2.2),
      new THREE.Vector3(-1.5, 0.32, 2.5),
      new THREE.Vector3(-3.8, 0.32, 2.5),
      new THREE.Vector3(-6, 0.32, 2.5),
    ];

    this.mainPipelineCurve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.25);

    const conduitGeo = new THREE.TubeGeometry(this.mainPipelineCurve, 96, 0.085, 8, false);
    const conduitMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.35,
      roughness: 0.28,
      metalness: 0.65,
    });
    const conduitMesh = new THREE.Mesh(conduitGeo, conduitMat);
    conduitMesh.receiveShadow = true;
    this.scene.add(conduitMesh);

    // Instanced data packets flowing along the audit pipeline
    const packetGeo = new THREE.OctahedronGeometry(0.14, 0);
    const packetMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.85,
      roughness: 0.2,
      metalness: 0.4,
    });
    this.packetInstanced = new THREE.InstancedMesh(
      packetGeo,
      packetMat,
      this.packetCount
    );
    this.packetInstanced.frustumCulled = false;

    for (let i = 0; i < this.packetCount; i++) {
      this.packetOffsets.push(i / this.packetCount);
    }
    this.scene.add(this.packetInstanced);
  }

  private buildSelectionRing() {
    const ringGeo = new THREE.RingGeometry(1.65, 1.85, 32);
    ringGeo.rotateX(-Math.PI / 2);
    this.selectionRingMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    this.selectionRing = new THREE.Mesh(ringGeo, this.selectionRingMat);
    this.selectionRing.position.y = 0.03;
    this.selectionRing.visible = false;
    this.scene.add(this.selectionRing);
  }

  private isGridCellOccupied(gx: number, gz: number): boolean {
    const wx = gx * GRID_STEP;
    const wz = gz * GRID_STEP;

    // Check core stations
    for (const key of Object.keys(STATION_META) as StationId[]) {
      const [sx, , sz] = STATION_META[key].worldPos;
      const dist = Math.hypot(wx - sx, wz - sz);
      if (dist < CORE_OCCUPIED_RADIUS) return true;
    }

    // Check existing placed modules
    for (const entry of this.moduleGroups.values()) {
      if (entry.data.gridX === gx && entry.data.gridZ === gz) return true;
    }
    return false;
  }

  public syncStateFromReact(payload: SceneSyncPayload) {
    this.syncState = payload;

    // Theme update (light / dark studio)
    const bgHex = payload.isDark ? 0x0d131d : 0xdce4ee;
    (this.scene.background as THREE.Color).setHex(bgHex);
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.setHex(bgHex);
    }
    this.floorMat.map = payload.isDark
      ? this.textures.plinthColorDark
      : this.textures.plinthColorLight;
    this.floorMat.needsUpdate = true;
    this.hemiLight.intensity = payload.isDark ? 0.72 : 1.05;

    // Sync placed builder modules
    const incomingIds = new Set(payload.placedModules.map((m) => m.id));
    for (const [id, entry] of this.moduleGroups.entries()) {
      if (!incomingIds.has(id)) {
        this.scene.remove(entry.group);
        this.explodeParts = this.explodeParts.filter(
          (p) => !entry.group.children.includes(p.obj)
        );
        this.moduleGroups.delete(id);
      }
    }

    payload.placedModules.forEach((mod) => {
      const existing = this.moduleGroups.get(mod.id);
      if (!existing) {
        const group = createBuilderModuleMesh(
          mod.type,
          mod.id,
          this.materials,
          this.textures,
          false
        );
        group.position.set(mod.gridX * GRID_STEP, 0.85, mod.gridZ * GRID_STEP);
        group.rotation.y = (mod.rotationStep * Math.PI) / 2;
        this.scene.add(group);
        this.collectExplodeParts(group);
        this.moduleGroups.set(mod.id, { group, data: mod, dropAnim: 1 });
      } else {
        existing.data = mod;
        existing.group.position.x = mod.gridX * GRID_STEP;
        existing.group.position.z = mod.gridZ * GRID_STEP;
        existing.group.rotation.y = (mod.rotationStep * Math.PI) / 2;
      }
    });

    // Update ghost tool mesh if active
    if (payload.buildToolType !== this.ghostType) {
      if (this.ghostGroup) {
        this.scene.remove(this.ghostGroup);
        this.ghostGroup = null;
      }
      this.ghostType = payload.buildToolType;
      if (this.ghostType) {
        this.ghostGroup = createBuilderModuleMesh(
          this.ghostType,
          'ghost',
          this.materials,
          this.textures,
          true
        );
        this.ghostGroup.visible = false;
        this.scene.add(this.ghostGroup);
      }
    }
    if (this.ghostGroup && payload.buildToolType) {
      this.ghostGroup.rotation.y = (payload.buildRotationStep * Math.PI) / 2;
    }

    // Selection ring positioning
    if (payload.selectedStationId) {
      const [sx, , sz] = STATION_META[payload.selectedStationId].worldPos;
      this.selectionRing.position.set(sx, 0.03, sz);
      this.selectionRing.scale.setScalar(1.05);
      this.selectionRing.visible = true;
    } else if (payload.selectedModuleId) {
      const modEntry = this.moduleGroups.get(payload.selectedModuleId);
      if (modEntry) {
        this.selectionRing.position.set(
          modEntry.group.position.x,
          0.03,
          modEntry.group.position.z
        );
        this.selectionRing.scale.setScalar(0.55);
        this.selectionRing.visible = true;
      } else {
        this.selectionRing.visible = false;
      }
    } else {
      this.selectionRing.visible = false;
    }
  }

  public setCameraPreset(preset: CameraPreset) {
    this.camTargetLook.set(-1.2, 0.5, -0.5);
    if (preset === 'iso-ne') {
      this.camTargetPos.set(16, 15, 16);
      this.camTargetZoom = 1.05;
    } else if (preset === 'iso-nw') {
      this.camTargetPos.set(-17, 15, 16);
      this.camTargetZoom = 1.05;
    } else if (preset === 'top') {
      this.camTargetPos.set(-1.2, 24, 0.5);
      this.camTargetZoom = 0.92;
    } else if (preset === 'side') {
      this.camTargetPos.set(-1.2, 5.5, 22);
      this.camTargetZoom = 1.15;
    }
    this.camTransitionActive = true;
  }

  public focusStation(stationId: StationId) {
    const [sx, , sz] = STATION_META[stationId].worldPos;
    this.camTargetLook.set(sx, 0.75, sz);
    this.camTargetPos.set(sx + 11.5, 11.5, sz + 11.5);
    this.camTargetZoom = 1.48;
    this.camTransitionActive = true;
  }

  private bindEvents() {
    window.addEventListener('resize', this.handleResize);
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.handlePointerDown);
    dom.addEventListener('pointermove', this.handlePointerMove);
    dom.addEventListener('pointerup', this.handlePointerUp);
    dom.addEventListener('webglcontextlost', this.handleContextLost);
    dom.addEventListener('webglcontextrestored', this.handleContextRestored);
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.callbacks.onContextStatusChange?.(true);
  };

  private handleContextRestored = () => {
    this.callbacks.onContextStatusChange?.(false);
  };

  private handleResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const aspect = w / h;
    this.camera.left = (-this.frustumSize * aspect) / 2;
    this.camera.right = (this.frustumSize * aspect) / 2;
    this.camera.top = this.frustumSize / 2;
    this.camera.bottom = -this.frustumSize / 2;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private updatePointer(e: PointerEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private handlePointerDown = (e: PointerEvent) => {
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  private handlePointerMove = (e: PointerEvent) => {
    const now = performance.now();
    if (now - this.lastHoverCheck < 35) return;
    this.lastHoverCheck = now;

    this.updatePointer(e);

    // If Builder placement tool is active, project ray onto ground plane
    if (this.syncState?.buildToolType && this.ghostGroup) {
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const hit = this.raycaster.ray.intersectPlane(_groundPlane, _vec3A);
      if (hit) {
        const gx = Math.round(hit.x / GRID_STEP);
        const gz = Math.round(hit.z / GRID_STEP);
        if (
          gx >= GRID_MIN_X &&
          gx <= GRID_MAX_X &&
          gz >= GRID_MIN_Z &&
          gz <= GRID_MAX_Z
        ) {
          this.hoveredGrid = { x: gx, z: gz };
          this.ghostValid = !this.isGridCellOccupied(gx, gz);
          this.ghostGroup.position.set(gx * GRID_STEP, 0.02, gz * GRID_STEP);
          this.ghostGroup.visible = true;

          const tint = this.ghostValid ? 0x10b981 : 0xef4444;
          this.ghostGroup.traverse((child) => {
            if ((child as THREE.Mesh).isMesh) {
              const m = (child as THREE.Mesh).material as THREE.MeshStandardMaterial;
              if (m && m.color) m.color.setHex(tint);
            }
          });
          this.renderer.domElement.style.cursor = this.ghostValid
            ? 'crosshair'
            : 'not-allowed';
          return;
        }
      }
      this.ghostGroup.visible = false;
      this.hoveredGrid = null;
      this.renderer.domElement.style.cursor = 'grab';
      return;
    }

    // Raycast interactive layer 1 for hover cursor
    this.raycaster.layers.set(1);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.scene.children, true);
    this.renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
  };

  private handlePointerUp = (e: PointerEvent) => {
    const moved = Math.hypot(
      e.clientX - this.pointerDownPos.x,
      e.clientY - this.pointerDownPos.y
    );
    if (moved > 6) return; // Was an orbit/pan drag, not a click

    this.updatePointer(e);

    // Builder placement mode
    if (this.syncState?.buildToolType) {
      if (this.hoveredGrid && this.ghostValid) {
        this.callbacks.onPlaceModuleAtGrid(this.hoveredGrid.x, this.hoveredGrid.z);
      }
      return;
    }

    // Selection raycast on layer 1
    this.raycaster.layers.set(1);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.scene.children, true);
    if (hits.length > 0) {
      const obj = hits[0].object;
      if (obj.userData.stationId) {
        this.callbacks.onSelectModule(null);
        this.callbacks.onSelectStation(obj.userData.stationId as StationId);
        return;
      }
      if (obj.userData.moduleId) {
        this.callbacks.onSelectStation(null);
        this.callbacks.onSelectModule(obj.userData.moduleId as string);
        return;
      }
    } else {
      this.callbacks.onSelectStation(null);
      this.callbacks.onSelectModule(null);
    }
  };

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;

    const dt = Math.min(0.05, this.clock.getDelta());
    const elapsed = this.clock.getElapsedTime();

    // 1. Smooth damped camera preset transitions
    if (this.camTransitionActive) {
      const k = 5.5;
      const alpha = 1 - Math.exp(-k * dt);
      this.camera.position.lerp(this.camTargetPos, alpha);
      this.controls.target.lerp(this.camTargetLook, alpha);
      this.camera.zoom = THREE.MathUtils.damp(
        this.camera.zoom,
        this.camTargetZoom,
        k,
        dt
      );
      this.camera.updateProjectionMatrix();

      if (
        this.camera.position.distanceTo(this.camTargetPos) < 0.04 &&
        Math.abs(this.camera.zoom - this.camTargetZoom) < 0.005
      ) {
        this.camTransitionActive = false;
      }
    }

    this.controls.update();

    // 2. Exploded view smooth interpolation
    const targetExplode = this.syncState?.explodeAmount ?? 0;
    this.currentExplode = THREE.MathUtils.damp(
      this.currentExplode,
      targetExplode,
      6.5,
      dt
    );
    for (let i = 0; i < this.explodeParts.length; i++) {
      const p = this.explodeParts[i];
      p.obj.position.y = p.baseY + p.offset * this.currentExplode;
    }

    // 3. Dynamic mechanical animations reflecting live Audit Simulation State!
    if (this.syncState) {
      const { methodology, strata, results, activeActions, isFlowActive, flowSpeed } =
        this.syncState;

      // Risk Core rings spin speed linked to confidence level
      const ringSpeed = 0.45 + results.confidenceLevel * 0.9;
      this.riskCore.outerRing.rotation.z = elapsed * ringSpeed;
      this.riskCore.innerRing.rotation.z = -elapsed * ringSpeed * 1.35;
      this.riskCore.glassCore.rotation.y = elapsed * 0.4;

      // Population Vault strata heights smoothly reflect live population values
      strata.forEach((s, idx) => {
        const mesh = this.popVault.stratumMeshes[idx];
        if (mesh) {
          const targetH = Math.max(
            0.35,
            Math.min(2.1, (s.populationBookValue / 90000) * 1.65)
          );
          mesh.scale.y = THREE.MathUtils.damp(mesh.scale.y, targetH, 5, dt);
        }
      });

      // Methodology Gantry selector arm rotates toward active methodology lane
      const targetArmYaw =
        methodology === 'nonstatistical'
          ? -0.65
          : methodology === 'mus'
          ? 0
          : 0.65;
      this.methodGantry.armPivot.rotation.y = THREE.MathUtils.damp(
        this.methodGantry.armPivot.rotation.y,
        targetArmYaw,
        7,
        dt
      );
      this.methodGantry.lanePylons.forEach((beacon, idx) => {
        const isActive =
          (idx === 0 && methodology === 'nonstatistical') ||
          (idx === 1 && methodology === 'mus') ||
          (idx === 2 && methodology === 'variables');
        const mat = beacon.material as THREE.MeshStandardMaterial;
        mat.emissiveIntensity = THREE.MathUtils.damp(
          mat.emissiveIntensity,
          isActive ? 1.25 : 0.15,
          6,
          dt
        );
      });

      // Confirmation hub scanner ring rotation
      this.confirmHub.scannerRing.rotation.z = elapsed * 1.1;

      // Decision Monument volumetric gauge & balance beam
      const tm = Math.max(1000, results.activeMarginToTM + results.activePrimaryMetricValue);
      const ratio = Math.min(1.6, results.activePrimaryMetricValue / tm);
      const targetGaugeH = Math.max(0.2, ratio * 1.25);
      this.decisionMonument.projectedColumn.scale.y = THREE.MathUtils.damp(
        this.decisionMonument.projectedColumn.scale.y,
        targetGaugeH,
        5,
        dt
      );
      this.decisionMonument.tmRing.position.y = THREE.MathUtils.damp(
        this.decisionMonument.tmRing.position.y,
        0.28 + 1.25,
        5,
        dt
      );

      // Color shift Emerald (Accepted) vs Crimson (Rejected)
      const targetColor = results.isAccepted ? 0x10b981 : 0xef4444;
      const targetEmissive = results.isAccepted ? 0x059669 : 0xdc2626;
      this.decisionMonument.projMat.color.setHex(targetColor);
      this.decisionMonument.projMat.emissive.setHex(targetEmissive);

      // Balance beam tilt
      const targetTilt = results.isAccepted
        ? 0.14
        : Math.max(-0.32, (1 - ratio) * 0.45);
      this.decisionMonument.beamGroup.rotation.z = THREE.MathUtils.damp(
        this.decisionMonument.beamGroup.rotation.z,
        targetTilt,
        5,
        dt
      );

      // Action Annex 6 bays activation
      this.actionAnnex.bayMeshes.forEach((bay, idx) => {
        const actionId = idx + 1;
        const active = activeActions.includes(actionId);
        const mat = this.actionAnnex.bayMats[idx];
        const targetBayH = active ? 1.45 : 0.72;
        bay.scale.y = THREE.MathUtils.damp(bay.scale.y, targetBayH, 6, dt);
        if (active) {
          mat.color.setHex(0xf59e0b);
          mat.emissive.setHex(0xd97706);
          mat.emissiveIntensity = 0.85;
        } else {
          mat.color.setHex(0x475569);
          mat.emissive.setHex(0x0f172a);
          mat.emissiveIntensity = 0.2;
        }
      });

      // Drop-in animation for newly placed builder modules
      for (const entry of this.moduleGroups.values()) {
        if (entry.dropAnim > 0.001) {
          entry.dropAnim = THREE.MathUtils.damp(entry.dropAnim, 0, 9, dt);
          entry.group.position.y = entry.dropAnim;
        } else {
          entry.group.position.y = 0;
        }
      }

      // Animated data packets along pipeline spline
      const speed = isFlowActive ? 0.08 * flowSpeed : 0;
      for (let i = 0; i < this.packetCount; i++) {
        this.packetOffsets[i] = (this.packetOffsets[i] + dt * speed) % 1;
        const u = this.packetOffsets[i];
        this.mainPipelineCurve.getPointAt(u, _vec3A);
        _vec3A.y += 0.12 + Math.sin(elapsed * 4 + i) * 0.04;
        _quat.setFromEuler(
          new THREE.Euler(elapsed * 1.5 + i, elapsed * 2 + i, 0)
        );
        const s = isFlowActive ? 1.0 : 0.45;
        _scaleVec.set(s, s, s);
        _mat4.compose(_vec3A, _quat, _scaleVec);
        this.packetInstanced.setMatrixAt(i, _mat4);
      }
      this.packetInstanced.instanceMatrix.needsUpdate = true;
    }

    // Subtle rotation on selection ring
    if (this.selectionRing.visible) {
      this.selectionRing.rotation.y = elapsed * 0.7;
    }

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.handleResize);
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.handlePointerDown);
    dom.removeEventListener('pointermove', this.handlePointerMove);
    dom.removeEventListener('pointerup', this.handlePointerUp);
    dom.removeEventListener('webglcontextlost', this.handleContextLost);
    dom.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.controls.dispose();
    this.textures.dispose();
    this.materials.dispose();
    this.envRT?.dispose();
    this.renderer.dispose();

    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}
