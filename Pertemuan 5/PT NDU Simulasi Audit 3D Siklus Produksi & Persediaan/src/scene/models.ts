import * as THREE from 'three';
import { createDocIconTexture } from './textures';

export interface AnimatedWorkerRef {
  group: THREE.Group;
  armL: THREE.Mesh;
  armR: THREE.Mesh;
  head: THREE.Mesh;
  phaseOffset: number;
}

/**
 * Composite multi-part Worker Figure (7 parts, bottom-center pivot at y=0)
 */
export function createWorkerModel(
  uniformHex: number,
  helmetHex: number,
  phaseOffset = 0
): AnimatedWorkerRef {
  const group = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c29b, roughness: 0.65, metalness: 0.0 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: uniformHex, roughness: 0.72, metalness: 0.04 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85, metalness: 0.05 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45, metalness: 0.15 });
  const hatMat = new THREE.MeshStandardMaterial({ color: helmetHex, roughness: 0.35, metalness: 0.12 });

  const bootL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.22), bootMat);
  bootL.position.set(-0.09, 0.04, 0.03);
  bootL.castShadow = true;
  group.add(bootL);

  const bootR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.22), bootMat);
  bootR.position.set(0.09, 0.04, 0.03);
  bootR.castShadow = true;
  group.add(bootR);

  const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.06, 0.42, 10), pantsMat);
  legL.position.set(-0.09, 0.29, 0);
  legL.castShadow = true;
  group.add(legL);

  const legR = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.06, 0.42, 10), pantsMat);
  legR.position.set(0.09, 0.29, 0);
  legR.castShadow = true;
  group.add(legR);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.46, 0.22), shirtMat);
  torso.position.set(0, 0.72, 0);
  torso.castShadow = true;
  group.add(torso);

  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.38, 0.11), shirtMat);
  armL.position.set(-0.24, 0.72, 0.04);
  armL.castShadow = true;
  group.add(armL);

  const armR = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.38, 0.11), shirtMat);
  armR.position.set(0.24, 0.72, 0.04);
  armR.castShadow = true;
  group.add(armR);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), skinMat);
  head.position.set(0, 1.09, 0);
  head.castShadow = true;
  group.add(head);

  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.155, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), hatMat);
  helmet.position.set(0, 1.11, 0);
  helmet.castShadow = true;
  group.add(helmet);

  return { group, armL, armR, head, phaseOffset };
}

export type SofaStage = 'frame' | 'upholstered' | 'finished';

/**
 * Composite multi-part Wooden Upholstered Sofa (8-12 parts, bottom-center pivot at y=0)
 * Represents PT. NDU's core product across WIP Zona A, WIP Zona B, and Finished Goods!
 */
export function createSofaModel(
  stage: SofaStage,
  fabricTex?: THREE.Texture,
  woodTex?: THREE.Texture,
  seats: 1 | 2 | 3 = 3,
  isSoftwareGl = false
): THREE.Group {
  const group = new THREE.Group();
  const width = seats === 1 ? 0.92 : seats === 2 ? 1.45 : 1.95;

  const woodMat = new THREE.MeshStandardMaterial({
    color: stage === 'finished' ? 0x7c2d12 : 0xb45309,
    map: woodTex || null,
    roughness: stage === 'finished' ? 0.25 : 0.78,
    metalness: 0.05,
  });

  const metalSpringMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.28,
    metalness: 0.85,
  });

  // 4 wooden legs (bottom at y=0)
  const legGeom = new THREE.CylinderGeometry(0.045, 0.032, 0.18, 10);
  const legPositions: [number, number][] = [
    [-width / 2 + 0.1, -0.32],
    [width / 2 - 0.1, -0.32],
    [-width / 2 + 0.1, 0.32],
    [width / 2 - 0.1, 0.32],
  ];
  legPositions.forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeom, woodMat);
    leg.position.set(lx, 0.09, lz);
    leg.castShadow = true;
    group.add(leg);
  });

  // Base wooden chassis rails
  const baseFrame = new THREE.Mesh(new THREE.BoxGeometry(width, 0.14, 0.78), woodMat);
  baseFrame.position.set(0, 0.25, 0);
  baseFrame.castShadow = true;
  baseFrame.receiveShadow = true;
  group.add(baseFrame);

  // Backrest wooden skeleton struts
  const backFrame = new THREE.Mesh(new THREE.BoxGeometry(width - 0.12, 0.56, 0.09), woodMat);
  backFrame.position.set(0, 0.58, -0.34);
  backFrame.castShadow = true;
  group.add(backFrame);

  // Left & Right wooden armrests
  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.38, 0.76), woodMat);
  armL.position.set(-width / 2 + 0.055, 0.44, 0);
  armL.castShadow = true;
  group.add(armL);

  const armR = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.38, 0.76), woodMat);
  armR.position.set(width / 2 - 0.055, 0.44, 0);
  armR.castShadow = true;
  group.add(armR);

  if (stage === 'frame') {
    // Exposed wooden cross slats & spring indicators
    for (let i = -1; i <= 1; i++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 0.66), woodMat);
      slat.position.set(i * (width * 0.26), 0.33, 0);
      group.add(slat);
    }
    return group;
  }

  // Upholstered & Finished stages add springs + high-density foam + fabric cushions
  const springCoil = new THREE.Mesh(new THREE.BoxGeometry(width - 0.28, 0.05, 0.58), metalSpringMat);
  springCoil.position.set(0, 0.34, 0.02);
  group.add(springCoil);

  const fabricMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: fabricTex || null,
    roughness: 0.88,
    metalness: 0.02,
  });
  if (!fabricTex) {
    fabricMat.color.setHex(0x1d4ed8);
  }

  const cushionW = (width - 0.26) / seats - 0.03;
  for (let s = 0; s < seats; s++) {
    const cx = -((seats - 1) * (cushionW + 0.03)) / 2 + s * (cushionW + 0.03);
    const seatCushion = new THREE.Mesh(new THREE.BoxGeometry(cushionW, 0.16, 0.62), fabricMat);
    seatCushion.position.set(cx, 0.44, 0.04);
    seatCushion.castShadow = true;
    group.add(seatCushion);

    const backCushion = new THREE.Mesh(new THREE.BoxGeometry(cushionW, 0.36, 0.16), fabricMat);
    backCushion.position.set(cx, 0.68, -0.22);
    backCushion.castShadow = true;
    group.add(backCushion);
  }

  // Padded arm caps
  const armPadL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.72), fabricMat);
  armPadL.position.set(-width / 2 + 0.06, 0.63, 0);
  group.add(armPadL);
  const armPadR = armPadL.clone();
  armPadR.position.x = width / 2 - 0.06;
  group.add(armPadR);

  // Finished stage adds clear dust-protective plastic wrap & corner cardboard protectors
  if (stage === 'finished') {
    const wrapMat = new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: isSoftwareGl ? 0.26 : 0.28,
      roughness: 0.15,
      metalness: 0.0,
      depthWrite: false,
    });
    const wrapShell = new THREE.Mesh(new THREE.BoxGeometry(width + 0.08, 0.82, 0.86), wrapMat);
    wrapShell.position.set(0, 0.52, -0.02);
    wrapShell.renderOrder = 4;
    group.add(wrapShell);

    const cornerMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.8 });
    const cornerL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), cornerMat);
    cornerL.position.set(-width / 2 - 0.02, 0.85, -0.4);
    group.add(cornerL);
    const cornerR = cornerL.clone();
    cornerR.position.x = width / 2 + 0.02;
    group.add(cornerR);
  }

  return group;
}

/**
 * Composite Multi-part Industrial Racking Unit (Raw Material Warehouse)
 */
export function createRackUnit(
  woodTex: THREE.Texture,
  fabricTextures: THREE.Texture[]
): THREE.Group {
  const group = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.42, metalness: 0.75 });
  const beamMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.45, metalness: 0.35 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0xc28538, map: woodTex, roughness: 0.78 });
  const foamMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.92, metalness: 0.0 });

  // 4 upright steel posts
  for (const px of [-1.25, 1.25]) {
    for (const pz of [-0.5, 0.5]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 2.35, 0.09), steelMat);
      post.position.set(px, 1.175, pz);
      post.castShadow = true;
      group.add(post);
    }
  }

  // 3 shelves
  [0.25, 1.05, 1.85].forEach((sy, idx) => {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.62, 0.07, 1.1), beamMat);
    shelf.position.set(0, sy, 0);
    shelf.castShadow = true;
    shelf.receiveShadow = true;
    group.add(shelf);

    if (idx === 0) {
      // Stacked teak & mahogany planks
      for (let p = 0; p < 3; p++) {
        const plank = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 0.86), woodMat);
        plank.position.set(0, sy + 0.11 + p * 0.15, 0);
        plank.castShadow = true;
        group.add(plank);
      }
    } else if (idx === 1) {
      // Colorful fabric rolls
      const rollGeom = new THREE.CylinderGeometry(0.14, 0.14, 0.88, 14);
      rollGeom.rotateX(Math.PI / 2);
      for (let r = 0; r < 5; r++) {
        const fTex = fabricTextures[r % fabricTextures.length];
        const fMat = new THREE.MeshStandardMaterial({ map: fTex, roughness: 0.85, metalness: 0.02 });
        const roll = new THREE.Mesh(rollGeom, fMat);
        roll.position.set(-0.88 + r * 0.44, sy + 0.18, 0);
        roll.castShadow = true;
        group.add(roll);
      }
    } else {
      // High-density foam blocks
      const foam1 = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.36, 0.82), foamMat);
      foam1.position.set(-0.58, sy + 0.22, 0);
      foam1.castShadow = true;
      group.add(foam1);
      const foam2 = foam1.clone();
      foam2.position.x = 0.58;
      group.add(foam2);
    }
  });

  return group;
}

/**
 * Composite Forklift Model (8+ parts, grounded at y=0, faces +X)
 */
export function createForklift(): THREE.Group {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.38, metalness: 0.3 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.65 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9, metalness: 0.05 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.44, 0.76), bodyMat);
  chassis.position.set(-0.1, 0.36, 0);
  chassis.castShadow = true;
  group.add(chassis);

  const counterweight = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.52, 0.74), darkMat);
  counterweight.position.set(-0.56, 0.44, 0);
  counterweight.castShadow = true;
  group.add(counterweight);

  // Overhead roll cage
  const roof = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.06, 0.68), darkMat);
  roof.position.set(-0.1, 1.24, 0);
  group.add(roof);

  for (const px of [-0.42, 0.22]) {
    for (const pz of [-0.3, 0.3]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.68, 0.05), darkMat);
      pillar.position.set(px, 0.9, pz);
      group.add(pillar);
    }
  }

  // Mast & forks
  const mastL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.3, 0.08), darkMat);
  mastL.position.set(0.54, 0.72, -0.22);
  group.add(mastL);
  const mastR = mastL.clone();
  mastR.position.z = 0.22;
  group.add(mastR);

  const forkL = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.04, 0.09), darkMat);
  forkL.position.set(0.88, 0.16, -0.18);
  group.add(forkL);
  const forkR = forkL.clone();
  forkR.position.z = 0.18;
  group.add(forkR);

  // Carried wooden pallet + crate
  const pallet = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 0.64), new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.85 }));
  pallet.position.set(0.88, 0.22, 0);
  group.add(pallet);
  const cargo = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.42, 0.52), new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.6 }));
  cargo.position.set(0.88, 0.47, 0);
  cargo.castShadow = true;
  group.add(cargo);

  // 4 Wheels
  const wheelGeom = new THREE.CylinderGeometry(0.16, 0.16, 0.12, 14);
  wheelGeom.rotateX(Math.PI / 2);
  [
    [-0.48, 0.16, -0.38],
    [-0.48, 0.16, 0.38],
    [0.32, 0.16, -0.38],
    [0.32, 0.16, 0.38],
  ].forEach(([wx, wy, wz]) => {
    const wheel = new THREE.Mesh(wheelGeom, tireMat);
    wheel.position.set(wx, wy, wz);
    wheel.castShadow = true;
    group.add(wheel);
  });

  return group;
}

/**
 * Composite Hand Trolley for Production Lines (6 parts, grounded at y=0)
 */
export function createTrolley(cargoColor: number): THREE.Group {
  const group = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.4, metalness: 0.7 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 });

  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.06, 0.62), metalMat);
  deck.position.set(0, 0.18, 0);
  deck.castShadow = true;
  group.add(deck);

  const handleL = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.72, 8), metalMat);
  handleL.position.set(-0.44, 0.54, -0.26);
  group.add(handleL);
  const handleR = handleL.clone();
  handleR.position.z = 0.26;
  group.add(handleR);

  const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.56, 8), metalMat);
  crossbar.rotation.x = Math.PI / 2;
  crossbar.position.set(-0.44, 0.88, 0);
  group.add(crossbar);

  const load = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.34, 0.48),
    new THREE.MeshStandardMaterial({ color: cargoColor, roughness: 0.72 })
  );
  load.position.set(0.05, 0.38, 0);
  load.castShadow = true;
  group.add(load);

  const wGeom = new THREE.CylinderGeometry(0.07, 0.07, 0.06, 12);
  wGeom.rotateX(Math.PI / 2);
  [
    [-0.35, 0.07, -0.24],
    [-0.35, 0.07, 0.24],
    [0.35, 0.07, -0.24],
    [0.35, 0.07, 0.24],
  ].forEach(([wx, wy, wz]) => {
    const w = new THREE.Mesh(wGeom, wheelMat);
    w.position.set(wx, wy, wz);
    group.add(w);
  });

  return group;
}

/**
 * Dept 1 Wood Saw Machine (Cutting & Framing)
 */
export function createCuttingMachine(woodTex: THREE.Texture): THREE.Group {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.45, metalness: 0.45 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.85 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.78, 1.15), bodyMat);
  base.position.set(0, 0.39, 0);
  base.castShadow = true;
  group.add(base);

  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.08, 1.35), steelMat);
  tableTop.position.set(0, 0.82, 0);
  tableTop.castShadow = true;
  group.add(tableTop);

  const sawBlade = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.03, 20), steelMat);
  sawBlade.rotation.x = Math.PI / 2;
  sawBlade.position.set(0.1, 0.9, 0);
  group.add(sawBlade);

  const fence = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.14, 0.08), new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 }));
  fence.position.set(0, 0.93, -0.32);
  group.add(fence);

  const woodPiece = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.24), new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.78 }));
  woodPiece.position.set(-0.15, 0.9, 0.18);
  group.add(woodPiece);

  return group;
}

/**
 * Dept 2 Upholstery Sewing & Foam Station
 */
export function createSewingStation(fabricTex: THREE.Texture): THREE.Group {
  const group = new THREE.Group();
  const tableMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.55 });
  const legMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.6 });
  const machineMat = new THREE.MeshStandardMaterial({ color: 0x1e40af, roughness: 0.35, metalness: 0.4 });

  const top = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.08, 1.1), tableMat);
  top.position.set(0, 0.76, 0);
  top.castShadow = true;
  group.add(top);

  [
    [-0.82, -0.45],
    [0.82, -0.45],
    [-0.82, 0.45],
    [0.82, 0.45],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.74, 0.08), legMat);
    leg.position.set(lx, 0.37, lz);
    group.add(leg);
  });

  const sewBody = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.26, 0.2), machineMat);
  sewBody.position.set(-0.45, 0.93, -0.2);
  sewBody.castShadow = true;
  group.add(sewBody);

  const fabricDrape = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.06, 0.72),
    new THREE.MeshStandardMaterial({ map: fabricTex, roughness: 0.88 })
  );
  fabricDrape.position.set(0.28, 0.83, 0.08);
  group.add(fabricDrape);

  return group;
}

/**
 * Dept 3 Varnish Spray Booth
 */
export function createSprayBooth(): THREE.Group {
  const group = new THREE.Group();
  const shellMat = new THREE.MeshStandardMaterial({ color: 0x6d28d9, roughness: 0.45, metalness: 0.25 });
  const innerMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.65 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.3, metalness: 0.8 });

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.85, 0.14), shellMat);
  backWall.position.set(0, 0.925, -0.95);
  backWall.castShadow = true;
  group.add(backWall);

  const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.85, 1.9), shellMat);
  sideL.position.set(-0.98, 0.925, 0);
  sideL.castShadow = true;
  group.add(sideL);

  const sideR = sideL.clone();
  sideR.position.x = 0.98;
  group.add(sideR);

  const hood = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.22, 1.9), innerMat);
  hood.position.set(0, 1.92, 0);
  group.add(hood);

  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.75, 14), metalMat);
  exhaust.position.set(0, 2.38, -0.3);
  group.add(exhaust);

  const turntable = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.68, 0.12, 18), metalMat);
  turntable.position.set(0, 0.06, 0.1);
  group.add(turntable);

  return group;
}

/**
 * Delivery / Receiving Truck at West & East Docks
 */
export function createTruck(cabColor: number, trailerColor: number): THREE.Group {
  const group = new THREE.Group();
  const cabMat = new THREE.MeshStandardMaterial({ color: cabColor, roughness: 0.38, metalness: 0.3 });
  const boxMat = new THREE.MeshStandardMaterial({ color: trailerColor, roughness: 0.62, metalness: 0.1 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.15, metalness: 0.4 });

  const trailer = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.55, 1.55), boxMat);
  trailer.position.set(-0.6, 1.08, 0);
  trailer.castShadow = true;
  group.add(trailer);

  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.25, 1.48), cabMat);
  cab.position.set(1.38, 0.9, 0);
  cab.castShadow = true;
  group.add(cab);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.48, 1.26), glassMat);
  windshield.position.set(1.9, 1.12, 0);
  group.add(windshield);

  const wheelGeom = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 16);
  wheelGeom.rotateX(Math.PI / 2);
  [
    [-1.4, 0.32, -0.76],
    [-1.4, 0.32, 0.76],
    [0.2, 0.32, -0.76],
    [0.2, 0.32, 0.76],
    [1.45, 0.32, -0.76],
    [1.45, 0.32, 0.76],
  ].forEach(([wx, wy, wz]) => {
    const w = new THREE.Mesh(wheelGeom, tireMat);
    w.position.set(wx, wy, wz);
    w.castShadow = true;
    group.add(w);
  });

  return group;
}

/**
 * Interactive Floating Document / Hotspot Beacon
 */
export function createFloatingDocBeacon(
  code: string,
  colorHex: string,
  isHotspot: boolean,
  maxAnisotropy: number
): THREE.Group {
  const group = new THREE.Group();
  const tex = createDocIconTexture(code, colorHex, isHotspot, maxAnisotropy);
  const accentNum = new THREE.Color(colorHex).getHex();

  const cardMat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.35,
    metalness: 0.08,
    emissive: accentNum,
    emissiveIntensity: isHotspot ? 0.25 : 0.08,
  });

  const card = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.1), cardMat);
  card.castShadow = true;
  group.add(card);

  if (isHotspot) {
    const diamond = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.28, 0),
      new THREE.MeshStandardMaterial({
        color: accentNum,
        emissive: accentNum,
        emissiveIntensity: 0.45,
        roughness: 0.25,
        metalness: 0.4,
      })
    );
    diamond.position.set(0, -0.82, 0);
    group.add(diamond);
  }

  return group;
}
