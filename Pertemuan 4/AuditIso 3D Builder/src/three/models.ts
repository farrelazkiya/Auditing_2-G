import * as THREE from 'three';
import { BuilderModuleType, StationId } from '../types/audit';
import { ProceduralTextureSet } from './textures';

export interface MaterialLibrary {
  architecturalSlate: THREE.MeshStandardMaterial;
  matteConcrete: THREE.MeshStandardMaterial;
  brushedSteel: THREE.MeshPhysicalMaterial;
  warmBrass: THREE.MeshPhysicalMaterial;
  copperBusbar: THREE.MeshStandardMaterial;
  opticalGlass: THREE.MeshPhysicalMaterial;
  emeraldAccent: THREE.MeshStandardMaterial;
  amberAccent: THREE.MeshStandardMaterial;
  crimsonAccent: THREE.MeshStandardMaterial;
  cyanAccent: THREE.MeshStandardMaterial;
  indigoAccent: THREE.MeshStandardMaterial;
  dialTop: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export function createMaterialLibrary(
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean
): MaterialLibrary {
  const architecturalSlate = new THREE.MeshStandardMaterial({
    color: 0x263142,
    roughness: 0.78,
    metalness: 0.12,
  });

  const matteConcrete = new THREE.MeshStandardMaterial({
    color: 0xdbe2ea,
    roughness: 0.86,
    metalness: 0.04,
  });

  const brushedSteel = new THREE.MeshPhysicalMaterial({
    color: 0x94a3b8,
    roughness: 0.24,
    metalness: 0.88,
    roughnessMap: textures.brushedRoughness,
    anisotropy: 0.75,
    clearcoat: 0.2,
  });

  const warmBrass = new THREE.MeshPhysicalMaterial({
    color: 0xd99b38,
    roughness: 0.22,
    metalness: 0.92,
    roughnessMap: textures.brushedRoughness,
    anisotropy: 0.8,
  });

  const copperBusbar = new THREE.MeshStandardMaterial({
    color: 0xc26d3a,
    roughness: 0.3,
    metalness: 0.85,
  });

  const opticalGlass = new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe,
    roughness: 0.08,
    metalness: 0.0,
    transmission: isSoftwareGl ? 0 : 0.88,
    transparent: true,
    opacity: isSoftwareGl ? 0.36 : 1,
    ior: 1.52,
    thickness: 0.8,
    clearcoat: 1.0,
    depthWrite: false,
  });

  const emeraldAccent = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x059669,
    emissiveIntensity: 0.45,
    roughness: 0.35,
    metalness: 0.2,
  });

  const amberAccent = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.45,
    roughness: 0.35,
    metalness: 0.2,
  });

  const crimsonAccent = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.5,
    roughness: 0.32,
    metalness: 0.2,
  });

  const cyanAccent = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: 0x0284c7,
    emissiveIntensity: 0.45,
    roughness: 0.32,
    metalness: 0.25,
  });

  const indigoAccent = new THREE.MeshStandardMaterial({
    color: 0x6366f1,
    emissive: 0x4f46e5,
    emissiveIntensity: 0.4,
    roughness: 0.35,
    metalness: 0.22,
  });

  const dialTop = new THREE.MeshStandardMaterial({
    map: textures.dialFace,
    roughness: 0.32,
    metalness: 0.45,
  });

  const allMats = [
    architecturalSlate,
    matteConcrete,
    brushedSteel,
    warmBrass,
    copperBusbar,
    opticalGlass,
    emeraldAccent,
    amberAccent,
    crimsonAccent,
    cyanAccent,
    indigoAccent,
    dialTop,
  ];

  return {
    architecturalSlate,
    matteConcrete,
    brushedSteel,
    warmBrass,
    copperBusbar,
    opticalGlass,
    emeraldAccent,
    amberAccent,
    crimsonAccent,
    cyanAccent,
    indigoAccent,
    dialTop,
    dispose: () => {
      allMats.forEach((m) => m.dispose());
    },
  };
}

function addContactShadow(
  group: THREE.Group,
  textures: ProceduralTextureSet,
  radius: number
) {
  const shadowGeo = new THREE.PlaneGeometry(radius * 2, radius * 2);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    depthWrite: false,
    opacity: 0.55,
  });
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.position.y = 0.008;
  shadowMesh.renderOrder = 1;
  group.add(shadowMesh);
}

function tagInteractive(
  group: THREE.Group,
  stationId?: StationId,
  moduleId?: string,
  proxySize: [number, number, number] = [2.6, 2.4, 2.6]
) {
  const proxyGeo = new THREE.BoxGeometry(proxySize[0], proxySize[1], proxySize[2]);
  const proxyMat = new THREE.MeshBasicMaterial({ visible: false });
  const proxy = new THREE.Mesh(proxyGeo, proxyMat);
  proxy.position.y = proxySize[1] / 2;
  proxy.layers.set(1);
  if (stationId) proxy.userData.stationId = stationId;
  if (moduleId) proxy.userData.moduleId = moduleId;
  group.add(proxy);
}

function createRoundedPlinthGeometry(w: number, d: number, h: number, r = 0.14) {
  const shape = new THREE.Shape();
  const hw = w / 2 - r;
  const hd = d / 2 - r;
  shape.moveTo(-hw, -d / 2);
  shape.lineTo(hw, -d / 2);
  shape.quadraticCurveTo(w / 2, -d / 2, w / 2, -hd);
  shape.lineTo(w / 2, hd);
  shape.quadraticCurveTo(w / 2, d / 2, hw, d / 2);
  shape.lineTo(-hw, d / 2);
  shape.quadraticCurveTo(-w / 2, d / 2, -w / 2, hd);
  shape.lineTo(-w / 2, -hd);
  shape.quadraticCurveTo(-w / 2, -d / 2, -hw, -d / 2);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: h,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

function enableShadows(group: THREE.Group) {
  group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      if (m.material && (m.material as THREE.MeshBasicMaterial).visible !== false) {
        if (!Array.isArray(m.material) && m.material.depthWrite !== false) {
          m.castShadow = true;
          m.receiveShadow = true;
        }
      }
    }
  });
}

/**
 * 1. RISK CORE STATION (Fase I: Steps 1-3, 7-8)
 * 8-part octagonal calibration tower with rotating concentric IR/CR/ARIA rings.
 */
export function createRiskCoreStation(
  mats: MaterialLibrary,
  textures: ProceduralTextureSet
) {
  const group = new THREE.Group();
  addContactShadow(group, textures, 1.9);

  // Part 1: Chamfered octagonal slate base
  const baseGeo = new THREE.CylinderGeometry(1.45, 1.58, 0.28, 8);
  const base = new THREE.Mesh(baseGeo, mats.architecturalSlate);
  base.position.y = 0.14;
  group.add(base);

  // Part 2: Brass step collar
  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(1.18, 1.25, 0.16, 8),
    mats.warmBrass
  );
  collar.position.y = 0.36;
  group.add(collar);

  // Part 3: Concrete pedestal core
  const coreBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.88, 0.96, 1.05, 8),
    mats.matteConcrete
  );
  coreBody.position.y = 0.96;
  group.add(coreBody);

  // Part 4: Dial face top plate
  const dialPlate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.86, 0.86, 0.06, 32),
    mats.dialTop
  );
  dialPlate.position.y = 1.51;
  dialPlate.userData.explodeOffset = 0.5;
  group.add(dialPlate);

  // Part 5 & 6: Rotating Risk Rings (IR & CR/ARIA)
  const outerRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.08, 0.065, 12, 40),
    mats.cyanAccent.clone()
  );
  outerRing.rotation.x = Math.PI / 2;
  outerRing.position.y = 1.15;
  outerRing.userData.explodeOffset = 0.95;
  group.add(outerRing);

  const innerRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.74, 0.055, 12, 32),
    mats.warmBrass
  );
  innerRing.rotation.x = Math.PI / 2;
  innerRing.position.y = 1.78;
  innerRing.userData.explodeOffset = 1.35;
  group.add(innerRing);

  // Part 7: Lathe optical prism core
  const lathePts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.36, 0.12),
    new THREE.Vector2(0.42, 0.55),
    new THREE.Vector2(0.18, 0.9),
    new THREE.Vector2(0, 0.98),
  ];
  const glassCore = new THREE.Mesh(
    new THREE.LatheGeometry(lathePts, 20),
    mats.opticalGlass
  );
  glassCore.position.y = 1.54;
  glassCore.renderOrder = 3;
  glassCore.userData.explodeOffset = 1.6;
  group.add(glassCore);

  // Part 8: Copper corner conduits (4 vertical ribs)
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2 + Math.PI / 4;
    const rib = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 1.15, 8),
      mats.copperBusbar
    );
    rib.position.set(Math.cos(angle) * 1.02, 0.95, Math.sin(angle) * 1.02);
    group.add(rib);
  }

  enableShadows(group);
  tagInteractive(group, 'risk-core', undefined, [2.8, 2.8, 2.8]);

  return { group, outerRing, innerRing, glassCore };
}

/**
 * 2. POPULATION VAULT (Hillsburg Hardware Co. $207,295 · 3 Strata)
 * 10-part stepped architectural vault with dynamically scalable Stratum 1, 2, 3 columns.
 */
export function createPopulationVault(
  mats: MaterialLibrary,
  textures: ProceduralTextureSet
) {
  const group = new THREE.Group();
  addContactShadow(group, textures, 2.1);

  // Part 1: Rounded heavy architectural slab
  const plinth = new THREE.Mesh(
    createRoundedPlinthGeometry(3.2, 2.4, 0.24, 0.18),
    mats.architecturalSlate
  );
  plinth.position.y = 0.04;
  group.add(plinth);

  // Part 2: Brass floor trim plate
  const trim = new THREE.Mesh(
    createRoundedPlinthGeometry(2.85, 2.05, 0.08, 0.12),
    mats.warmBrass
  );
  trim.position.y = 0.28;
  group.add(trim);

  // Parts 3-5: Three Stratum Ledger Columns (bottom-pivoted via wrapper groups)
  const stratumPositions = [-0.85, 0, 0.85];
  const stratumMaterials = [
    mats.emeraldAccent.clone(),
    mats.cyanAccent.clone(),
    mats.amberAccent.clone(),
  ];
  const stratumMeshes: THREE.Mesh[] = [];

  stratumPositions.forEach((x, idx) => {
    const colGeo = new THREE.BoxGeometry(0.62, 1.0, 1.18);
    colGeo.translate(0, 0.5, 0); // Pivot at bottom!
    const col = new THREE.Mesh(colGeo, stratumMaterials[idx]);
    col.position.set(x, 0.36, 0);
    col.scale.y = idx === 0 ? 1.75 : idx === 1 ? 1.35 : 0.95;
    group.add(col);
    stratumMeshes.push(col);

    // Steel cap frame on each stratum
    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.08, 1.24),
      mats.brushedSteel
    );
    cap.position.set(x, 0.4, 0);
    cap.userData.baseX = x;
    group.add(cap);
  });

  // Parts 6-9: Four structural steel corner pillars supporting skylight roof
  const pillarCoords: [number, number][] = [
    [-1.32, -0.88],
    [1.32, -0.88],
    [-1.32, 0.88],
    [1.32, 0.88],
  ];
  pillarCoords.forEach(([px, pz]) => {
    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.075, 2.15, 10),
      mats.brushedSteel
    );
    pillar.position.set(px, 1.4, pz);
    group.add(pillar);
  });

  // Part 10: Floating glass & steel skylight canopy (moves up on Exploded View!)
  const canopyGroup = new THREE.Group();
  canopyGroup.position.y = 2.48;
  canopyGroup.userData.explodeOffset = 1.45;

  const frame = new THREE.Mesh(
    createRoundedPlinthGeometry(2.95, 2.1, 0.1, 0.14),
    mats.architecturalSlate
  );
  canopyGroup.add(frame);

  const glassSkylight = new THREE.Mesh(
    new THREE.BoxGeometry(2.45, 0.08, 1.6),
    mats.opticalGlass
  );
  glassSkylight.position.y = 0.06;
  glassSkylight.renderOrder = 3;
  canopyGroup.add(glassSkylight);

  group.add(canopyGroup);

  enableShadows(group);
  tagInteractive(group, 'population-vault', undefined, [3.3, 2.7, 2.5]);

  return { group, stratumMeshes, canopyGroup };
}

/**
 * 3. METHODOLOGY GANTRY (Nonstatistical · MUS · Variables)
 * 9-part 3-lane architectural switchboard with articulated brass selector arm.
 */
export function createMethodologyGantry(
  mats: MaterialLibrary,
  textures: ProceduralTextureSet
) {
  const group = new THREE.Group();
  addContactShadow(group, textures, 2.0);

  // Part 1: Main plinth
  const plinth = new THREE.Mesh(
    createRoundedPlinthGeometry(2.9, 2.6, 0.24, 0.16),
    mats.architecturalSlate
  );
  plinth.position.y = 0.04;
  group.add(plinth);

  // Part 2: Central brass turntable hub
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.65, 0.52, 24),
    mats.brushedSteel
  );
  hub.position.y = 0.5;
  group.add(hub);

  // Parts 3-5: Three Methodology Lane Nodes (Nonstat, MUS, Variables)
  const laneAngles = [-0.65, 0, 0.65];
  const laneColors = [
    mats.emeraldAccent.clone(),
    mats.cyanAccent.clone(),
    mats.indigoAccent.clone(),
  ];
  const lanePylons: THREE.Mesh[] = [];

  laneAngles.forEach((ang, idx) => {
    const dist = 1.05;
    const lx = Math.sin(ang) * dist;
    const lz = Math.cos(ang) * dist * 0.72;
    const pylon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.24, 0.95, 12),
      mats.matteConcrete
    );
    pylon.position.set(lx, 0.72, lz);
    group.add(pylon);

    const beacon = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.18, 0.28),
      laneColors[idx]
    );
    beacon.position.set(lx, 1.28, lz);
    group.add(beacon);
    lanePylons.push(beacon);
  });

  // Part 6: Articulated Brass Selector Arm Pivot
  const armPivot = new THREE.Group();
  armPivot.position.set(0, 0.85, 0);

  const armShaft = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.14, 1.05),
    mats.warmBrass
  );
  armShaft.position.set(0, 0, 0.48);
  armPivot.add(armShaft);

  const armPrism = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.16, 0),
    mats.cyanAccent
  );
  armPrism.position.set(0, 0.12, 0.95);
  armPivot.add(armPrism);

  group.add(armPivot);

  // Part 7-9: Overhead gantry arch
  const archCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.2, 0.28, -0.7),
    new THREE.Vector3(-1.05, 1.95, -0.35),
    new THREE.Vector3(0, 2.35, 0),
    new THREE.Vector3(1.05, 1.95, -0.35),
    new THREE.Vector3(1.2, 0.28, -0.7),
  ]);
  const arch = new THREE.Mesh(
    new THREE.TubeGeometry(archCurve, 28, 0.085, 10, false),
    mats.brushedSteel
  );
  arch.userData.explodeOffset = 1.2;
  group.add(arch);

  const archCrown = new THREE.Mesh(
    new THREE.BoxGeometry(0.75, 0.22, 0.42),
    mats.warmBrass
  );
  archCrown.position.set(0, 2.35, 0);
  archCrown.userData.explodeOffset = 1.2;
  group.add(archCrown);

  enableShadows(group);
  tagInteractive(group, 'methodology-gantry', undefined, [3.0, 2.6, 2.8]);

  return { group, armPivot, lanePylons };
}

/**
 * 4. CONFIRMATION & BANK CLEARING HUB (Fase II: Step 11, Debitur #5111 PT Mega Perkasa)
 * 8-part twin structure with clearing bridge between Client Ledger & Bank Node.
 */
export function createConfirmationHub(
  mats: MaterialLibrary,
  textures: ProceduralTextureSet
) {
  const group = new THREE.Group();
  addContactShadow(group, textures, 2.0);

  // Part 1: Foundation slab
  const plinth = new THREE.Mesh(
    createRoundedPlinthGeometry(3.1, 2.3, 0.22, 0.16),
    mats.architecturalSlate
  );
  plinth.position.y = 0.04;
  group.add(plinth);

  // Part 2: Client Ledger Wing (left)
  const clientWing = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 1.35, 1.35),
    mats.matteConcrete
  );
  clientWing.position.set(-0.88, 0.92, 0);
  group.add(clientWing);

  // Part 3: Bank Clearing Tower (right)
  const bankTower = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 1.65, 1.35),
    mats.brushedSteel
  );
  bankTower.position.set(0.88, 1.08, 0);
  group.add(bankTower);

  // Part 4: Optical Clearing Bridge (Deposit in Transit conduit)
  const bridge = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.26, 0.48),
    mats.opticalGlass
  );
  bridge.position.set(0, 1.25, 0);
  bridge.renderOrder = 3;
  bridge.userData.explodeOffset = 0.7;
  group.add(bridge);

  // Part 5: Rotating scanner ring over bridge
  const scannerRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.44, 0.045, 10, 28),
    mats.cyanAccent
  );
  scannerRing.position.set(0, 1.25, 0);
  scannerRing.userData.explodeOffset = 1.05;
  group.add(scannerRing);

  // Part 6 & 7: Brass roof parapets
  const roofLeft = new THREE.Mesh(
    new THREE.BoxGeometry(1.06, 0.1, 1.45),
    mats.warmBrass
  );
  roofLeft.position.set(-0.88, 1.64, 0);
  roofLeft.userData.explodeOffset = 1.1;
  group.add(roofLeft);

  const roofRight = new THREE.Mesh(
    new THREE.BoxGeometry(1.06, 0.1, 1.45),
    mats.emeraldAccent.clone()
  );
  roofRight.position.set(0.88, 1.94, 0);
  roofRight.userData.explodeOffset = 1.25;
  group.add(roofRight);

  // Part 8: Copper signal antenna
  const antenna = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.05, 0.55, 8),
    mats.copperBusbar
  );
  antenna.position.set(0.88, 2.24, 0);
  antenna.userData.explodeOffset = 1.25;
  group.add(antenna);

  enableShadows(group);
  tagInteractive(group, 'confirmation-hub', undefined, [3.2, 2.6, 2.4]);

  return { group, scannerRing };
}

/**
 * 5. DECISION MONUMENT (Fase III: Steps 12 & 14 · Projected vs Tolerable Misstatement)
 * 9-part volumetric TM threshold gauge & precision balance beam.
 */
export function createDecisionMonument(
  mats: MaterialLibrary,
  textures: ProceduralTextureSet
) {
  const group = new THREE.Group();
  addContactShadow(group, textures, 1.9);

  // Part 1: Octagonal stepped base
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(1.42, 1.56, 0.28, 8),
    mats.architecturalSlate
  );
  base.position.y = 0.14;
  group.add(base);

  // Part 2: Central brass pedestal
  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.45, 1.55, 16),
    mats.brushedSteel
  );
  pedestal.position.y = 1.05;
  group.add(pedestal);

  // Part 3: Volumetric Projected Misstatement Cylinder (bottom-pivoted!)
  const projGeo = new THREE.CylinderGeometry(0.62, 0.62, 1.0, 24);
  projGeo.translate(0, 0.5, 0);
  const projMat = mats.emeraldAccent.clone();
  const projectedColumn = new THREE.Mesh(projGeo, projMat);
  projectedColumn.position.y = 0.28;
  projectedColumn.scale.y = 0.8;
  group.add(projectedColumn);

  // Part 4: Tolerable Misstatement (TM) Threshold Ring (slides vertically with TM)
  const tmRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.84, 0.055, 12, 36),
    mats.warmBrass
  );
  tmRing.rotation.x = Math.PI / 2;
  tmRing.position.y = 1.45;
  group.add(tmRing);

  // Part 5: Outer glass containment cylinder
  const glassCyl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.76, 0.76, 1.95, 24, 1, true),
    mats.opticalGlass
  );
  glassCyl.position.y = 1.25;
  glassCyl.renderOrder = 3;
  glassCyl.userData.explodeOffset = 1.3;
  group.add(glassCyl);

  // Part 6: Balance Beam Assembly (tilts left/right based on margin to TM)
  const beamGroup = new THREE.Group();
  beamGroup.position.y = 2.32;
  beamGroup.userData.explodeOffset = 1.55;

  const beamBar = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.1, 0.16),
    mats.warmBrass
  );
  beamGroup.add(beamBar);

  const leftPan = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.18, 0.12, 16),
    mats.cyanAccent
  );
  leftPan.position.set(-1.02, -0.14, 0);
  beamGroup.add(leftPan);

  const rightPan = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.18, 0.12, 16),
    mats.amberAccent
  );
  rightPan.position.set(1.02, -0.14, 0);
  beamGroup.add(rightPan);

  group.add(beamGroup);

  enableShadows(group);
  tagInteractive(group, 'decision-monument', undefined, [2.8, 2.8, 2.8]);

  return { group, projectedColumn, projMat, tmRing, beamGroup };
}

/**
 * 6. ACTION ANNEX (Protokol 6 Tindakan Alternatif Saat Populasi Ditolak)
 * 7-part 6-bay modular hangar whose bays illuminate/rise when activated.
 */
export function createActionAnnex(
  mats: MaterialLibrary,
  textures: ProceduralTextureSet
) {
  const group = new THREE.Group();
  addContactShadow(group, textures, 2.0);

  // Part 1: Architectural base
  const plinth = new THREE.Mesh(
    createRoundedPlinthGeometry(3.1, 2.3, 0.22, 0.16),
    mats.architecturalSlate
  );
  plinth.position.y = 0.04;
  group.add(plinth);

  // Part 2: Main spine housing
  const spine = new THREE.Mesh(
    new THREE.BoxGeometry(2.65, 0.85, 0.55),
    mats.matteConcrete
  );
  spine.position.set(0, 0.68, 0);
  group.add(spine);

  // Parts 3-8: Six Interactive Action Bays (2 rows x 3 columns)
  const bayMeshes: THREE.Mesh[] = [];
  const bayMats: THREE.MeshStandardMaterial[] = [];

  for (let i = 0; i < 6; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const bx = (col - 1) * 0.86;
    const bz = row === 0 ? -0.56 : 0.56;

    const bayMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      emissive: 0x0f172a,
      emissiveIntensity: 0.2,
      roughness: 0.42,
      metalness: 0.45,
    });
    bayMats.push(bayMat);

    const bayGeo = new THREE.BoxGeometry(0.68, 0.65, 0.52);
    bayGeo.translate(0, 0.325, 0);
    const bay = new THREE.Mesh(bayGeo, bayMat);
    bay.position.set(bx, 0.26, bz);
    group.add(bay);
    bayMeshes.push(bay);
  }

  // Roof canopy
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(2.75, 0.12, 1.75),
    mats.brushedSteel
  );
  roof.position.y = 1.28;
  roof.userData.explodeOffset = 1.3;
  group.add(roof);

  enableShadows(group);
  tagInteractive(group, 'action-annex', undefined, [3.2, 2.2, 2.4]);

  return { group, bayMeshes, bayMats };
}

/**
 * PLACEABLE ISOMETRIC BUILDER MODULES (User-built 3D Architecture!)
 * Each module is a 4-7 part composite bottom-pivoted THREE.Group.
 */
export function createBuilderModuleMesh(
  type: BuilderModuleType,
  moduleId: string,
  mats: MaterialLibrary,
  textures: ProceduralTextureSet,
  isGhost = false
): THREE.Group {
  const group = new THREE.Group();
  if (!isGhost) {
    addContactShadow(group, textures, 0.95);
  }

  const baseMat = isGhost
    ? new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.48,
        roughness: 0.4,
      })
    : mats.architecturalSlate;

  const bodyMat = isGhost ? baseMat : mats.matteConcrete;
  const metalMat = isGhost ? baseMat : mats.brushedSteel;
  const brassMat = isGhost ? baseMat : mats.warmBrass;

  const accentColorMap: Record<BuilderModuleType, THREE.Material> = {
    confirmation_node: mats.cyanAccent,
    analytical_array: mats.emeraldAccent,
    sample_booster: mats.amberAccent,
    cutoff_gate: mats.indigoAccent,
    adjustment_terminal: mats.emeraldAccent,
    strata_pillar: mats.crimsonAccent,
  };
  const accentMat = isGhost ? baseMat : accentColorMap[type];

  // Shared plinth pad (1.4 x 1.4 grid cell footprint)
  const pad = new THREE.Mesh(
    createRoundedPlinthGeometry(1.36, 1.36, 0.14, 0.1),
    baseMat
  );
  pad.position.y = 0.03;
  group.add(pad);

  if (type === 'confirmation_node') {
    const housing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.48, 0.65, 8),
      bodyMat
    );
    housing.position.y = 0.5;
    group.add(housing);

    const dish = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.08, 0.22, 16),
      metalMat
    );
    dish.position.set(0, 1.02, 0.08);
    dish.rotation.x = Math.PI / 5;
    dish.userData.explodeOffset = 0.7;
    group.add(dish);

    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 14, 14),
      accentMat
    );
    beacon.position.set(0, 1.18, 0.16);
    beacon.userData.explodeOffset = 0.9;
    group.add(beacon);
  } else if (type === 'analytical_array') {
    for (let i = -1; i <= 1; i++) {
      const h = 0.65 + (i + 1) * 0.24;
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, h, 0.72),
        i === 1 ? accentMat : bodyMat
      );
      bar.position.set(i * 0.32, 0.17 + h / 2, 0);
      group.add(bar);
    }
    const scanner = new THREE.Mesh(
      new THREE.TorusGeometry(0.46, 0.04, 8, 24),
      brassMat
    );
    scanner.rotation.x = Math.PI / 2;
    scanner.position.y = 1.28;
    scanner.userData.explodeOffset = 0.8;
    group.add(scanner);
  } else if (type === 'sample_booster') {
    const drum = new THREE.Mesh(
      new THREE.CylinderGeometry(0.44, 0.44, 0.58, 16),
      metalMat
    );
    drum.position.y = 0.46;
    group.add(drum);

    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const fin = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.55, 0.22),
        brassMat
      );
      fin.position.set(Math.cos(a) * 0.45, 0.48, Math.sin(a) * 0.45);
      fin.rotation.y = -a;
      group.add(fin);
    }

    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.24, 0),
      accentMat
    );
    core.position.y = 1.05;
    core.userData.explodeOffset = 0.85;
    group.add(core);
  } else if (type === 'cutoff_gate') {
    const postL = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 1.1, 0.24),
      metalMat
    );
    postL.position.set(-0.42, 0.72, 0);
    group.add(postL);

    const postR = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 1.1, 0.24),
      metalMat
    );
    postR.position.set(0.42, 0.72, 0);
    group.add(postR);

    const lintel = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.2, 0.34),
      brassMat
    );
    lintel.position.set(0, 1.32, 0);
    lintel.userData.explodeOffset = 0.85;
    group.add(lintel);

    const laserPlane = new THREE.Mesh(
      new THREE.BoxGeometry(0.66, 0.92, 0.05),
      accentMat
    );
    laserPlane.position.set(0, 0.7, 0);
    group.add(laserPlane);
  } else if (type === 'adjustment_terminal') {
    const desk = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.62, 0.78),
      bodyMat
    );
    desk.position.y = 0.48;
    group.add(desk);

    const screen = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.44, 0.08),
      accentMat
    );
    screen.position.set(0, 1.02, -0.15);
    screen.rotation.x = -0.25;
    screen.userData.explodeOffset = 0.7;
    group.add(screen);

    const key = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.08, 0.28),
      brassMat
    );
    key.position.set(0, 0.82, 0.18);
    group.add(key);
  } else {
    // strata_pillar
    const tier1 = new THREE.Mesh(
      new THREE.BoxGeometry(0.96, 0.36, 0.96),
      bodyMat
    );
    tier1.position.y = 0.35;
    group.add(tier1);

    const tier2 = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.45, 0.68),
      metalMat
    );
    tier2.position.y = 0.76;
    tier2.userData.explodeOffset = 0.4;
    group.add(tier2);

    const tier3 = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.55, 0.42),
      accentMat
    );
    tier3.position.y = 1.26;
    tier3.userData.explodeOffset = 0.85;
    group.add(tier3);
  }

  if (!isGhost) {
    enableShadows(group);
    tagInteractive(group, undefined, moduleId, [1.45, 1.6, 1.45]);
  }
  return group;
}
