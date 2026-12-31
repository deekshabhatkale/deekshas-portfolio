import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  PORTFOLIO_CONFIG,
  type BookItem,
  type DestinationAlbum,
  type GameCartridge,
  type ProjectItem,
} from '../data/portfolioData';
import type { InteractivePayload } from './roomScene';
import {
  createBookSpineTexture,
  createContactShadowTexture,
  createDustSpriteTexture,
  createFramedPhotoTexture,
  createLaptopScreenTexture,
  createLinenTextures,
  createOakFloorTextures,
  createPlasterWallTextures,
  createWalnutTextures,
  createWovenRugTextures,
} from './textures';
import {
  createBookCoverTexture,
  createCandleLabelTexture,
  createClockTexture,
  createGbaScreenTexture,
  createKeyboardTexture,
  createOpenJournalTexture,
  createPlannerTexture,
  createPothosLeafTextures,
  createShelfQuoteTexture,
  createStickyNoteTexture,
  createWarmWashTexture,
} from './deskTextures';

export type DeskFocusId = 'overview' | 'books' | 'laptop' | 'gba' | 'photos' | 'journal' | 'sims';

export interface DeskFocusPreset {
  id: DeskFocusId;
  label: string;
  pos: [number, number, number];
  target: [number, number, number];
}

export const DESK_PRESETS: DeskFocusPreset[] = [
  { id: 'overview', label: 'Full Desk', pos: [-0.14, 1.56, 2.34], target: [0.02, 1.24, -0.78] },
  { id: 'books', label: 'Books', pos: [-0.08, 2.16, 0.88], target: [-0.08, 2.1, -1.04] },
  { id: 'sims', label: 'Sims 4', pos: [1.06, 2.16, 0.14], target: [1.04, 2.04, -1.04] },
  { id: 'laptop', label: 'Laptop', pos: [-0.02, 1.24, 0.78], target: [0.0, 0.98, -0.58] },
  { id: 'gba', label: 'GBA', pos: [0.86, 1.22, 0.44], target: [0.84, 0.88, -0.34] },
  { id: 'photos', label: 'Photos', pos: [-0.82, 1.16, 0.48], target: [-0.78, 0.96, -0.58] },
  { id: 'journal', label: 'Journal', pos: [-1.24, 1.32, 0.42], target: [-1.32, 0.8, -0.34] },
];

export interface DeskSceneCallbacks {
  onSelect: (payload: InteractivePayload) => void;
  onHover: (payload: InteractivePayload | null) => void;
  onReady?: () => void;
}

export interface DeskSceneController {
  focusPreset: (id: DeskFocusId) => void;
  setModalOpen: (open: boolean) => void;
  setSunsetMood: (intensity: number) => void;
  retractBook: () => boolean;
  triggerActive: () => void;
  dispose: () => void;
}

interface InteractiveEntry {
  mesh: THREE.Object3D;
  payload: InteractivePayload;
  baseX: number;
  baseY: number;
  baseZ: number;
  popOnZ: boolean;
  emissiveTargets: THREE.MeshStandardMaterial[];
  baseEmissive: number[];
}

const _pointer = new THREE.Vector2();
const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _currentLook = new THREE.Vector3();

function detectSoftwareGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function formatCurrentTime(): string {
  const now = new Date();
  const h = String(now.getHours()).padStart(2, '0');
  const m = String(now.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

export function createDeskScene(
  container: HTMLElement,
  callbacks: DeskSceneCallbacks
): DeskSceneController {
  const isSoftwareGl = detectSoftwareGL();
  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
  });
  renderer.setSize(width, height);
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.96;
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  container.appendChild(renderer.domElement);

  const onContextLost = (e: Event) => e.preventDefault();
  renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);

  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#181110');
  scene.fog = new THREE.FogExp2('#1d1412', 0.045);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.06).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.28;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(42, width / height, 0.08, 30);
  const basePreset = DESK_PRESETS[0];
  camera.position.set(...basePreset.pos);
  _currentLook.set(...basePreset.target);
  camera.lookAt(_currentLook);

  // Resource tracking for clean unmount
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => { geos.push(g); return g; };
  const trackMat = <T extends THREE.Material>(m: T): T => { mats.push(m); return m; };
  const trackTex = <T extends THREE.Texture>(t: T): T => { texs.push(t); return t; };

  // --- Shared PBR Materials (Moody Sunset Espresso / Walnut / Amber Palette) ---
  const floorSet = createOakFloorTextures(maxAniso);
  const plasterSet = createPlasterWallTextures(maxAniso);
  const walnutSet = createWalnutTextures(maxAniso, false);
  const darkWalnutSet = createWalnutTextures(maxAniso, true);
  const rugSet = createWovenRugTextures(maxAniso);
  const linenRustSet = createLinenTextures('#7a3f33', maxAniso);
  const contactShadowTex = trackTex(createContactShadowTexture());
  const dustTex = trackTex(createDustSpriteTexture());

  [floorSet, plasterSet, walnutSet, darkWalnutSet, rugSet, linenRustSet].forEach((s) => {
    trackTex(s.map);
    trackTex(s.bumpMap);
    if (s.roughnessMap) trackTex(s.roughnessMap);
  });

  const matFloor = trackMat(new THREE.MeshStandardMaterial({
    map: floorSet.map,
    bumpMap: floorSet.bumpMap,
    bumpScale: 0.02,
    roughnessMap: floorSet.roughnessMap,
    roughness: 0.72,
    metalness: 0.05,
  }));

  const matWall = trackMat(new THREE.MeshStandardMaterial({
    map: plasterSet.map,
    bumpMap: plasterSet.bumpMap,
    bumpScale: 0.018,
    roughness: 0.9,
    metalness: 0.02,
  }));

  const matWalnut = trackMat(new THREE.MeshStandardMaterial({
    map: walnutSet.map,
    bumpMap: walnutSet.bumpMap,
    bumpScale: 0.014,
    roughness: 0.5,
    metalness: 0.05,
  }));

  const matDarkWood = trackMat(new THREE.MeshStandardMaterial({
    map: darkWalnutSet.map,
    bumpMap: darkWalnutSet.bumpMap,
    bumpScale: 0.014,
    roughness: 0.45,
    metalness: 0.06,
  }));

  const matBrass = trackMat(new THREE.MeshStandardMaterial({
    color: '#cca05e',
    roughness: 0.25,
    metalness: 0.9,
  }));

  const matMatteBlack = trackMat(new THREE.MeshStandardMaterial({
    color: '#191514',
    roughness: 0.42,
    metalness: 0.65,
  }));

  const matAluminum = trackMat(new THREE.MeshStandardMaterial({
    color: '#9e9791',
    roughness: 0.24,
    metalness: 0.9,
  }));

  const matLeatherMat = trackMat(new THREE.MeshStandardMaterial({
    color: '#3e2321', // Deep oxblood-espresso leather desk mat
    roughness: 0.78,
    metalness: 0.04,
  }));

  const matTerracotta = trackMat(new THREE.MeshStandardMaterial({
    color: '#9c5c42',
    roughness: 0.76,
    metalness: 0.02,
  }));

  const matCeramic = trackMat(new THREE.MeshStandardMaterial({
    color: '#d4c6b4',
    roughness: 0.48,
    metalness: 0.04,
  }));

  const matChairFabric = trackMat(new THREE.MeshStandardMaterial({
    map: linenRustSet.map,
    bumpMap: linenRustSet.bumpMap,
    bumpScale: 0.02,
    roughness: 0.9,
    metalness: 0.0,
  }));

  const matBulb = trackMat(new THREE.MeshStandardMaterial({
    color: '#ffe6bd',
    emissive: '#ffaa54',
    emissiveIntensity: 2.3,
    roughness: 0.2,
  }));

  // Interactive Registry
  const interactives: InteractiveEntry[] = [];
  const interactiveMeshes: THREE.Object3D[] = [];

  function registerInteractive(
    mesh: THREE.Object3D,
    payload: InteractivePayload,
    popOnZ = false
  ): void {
    const emissiveTargets: THREE.MeshStandardMaterial[] = [];
    const baseEmissive: number[] = [];

    mesh.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const m = child as THREE.Mesh;
        m.userData.interactiveIndex = interactives.length;
        interactiveMeshes.push(m);
        if (m.material instanceof THREE.MeshStandardMaterial && !emissiveTargets.includes(m.material)) {
          emissiveTargets.push(m.material);
          baseEmissive.push(m.material.emissiveIntensity);
        } else if (Array.isArray(m.material)) {
          m.material.forEach((sub) => {
            if (sub instanceof THREE.MeshStandardMaterial && !emissiveTargets.includes(sub)) {
              emissiveTargets.push(sub);
              baseEmissive.push(sub.emissiveIntensity);
            }
          });
        }
      }
    });

    interactives.push({
      mesh,
      payload,
      baseX: mesh.position.x,
      baseY: mesh.position.y,
      baseZ: mesh.position.z,
      popOnZ,
      emissiveTargets,
      baseEmissive,
    });
  }

  function addBox(
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    castShadow = true,
    receiveShadow = true
  ): THREE.Mesh {
    const m = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    m.castShadow = castShadow;
    m.receiveShadow = receiveShadow;
    return m;
  }

  function addContactShadow(parent: THREE.Object3D, x: number, y: number, z: number, w: number, d: number, opacity = 0.42) {
    const mat = trackMat(new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      opacity,
      depthWrite: false,
    }));
    const p = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w, d)), mat);
    p.rotation.x = -Math.PI / 2;
    p.position.set(x, y, z);
    parent.add(p);
  }

  // =========================================================================
  // 1. ARCHITECTURAL NOOK: BACK WALL, LEFT SUNLIT CURTAIN, FLOOR & RUG
  // =========================================================================
  const WALL_Z = -1.26;
  const DESK_Y = 0.78;

  // Main back plaster wall behind desk
  const backWall = addBox(10.0, 5.2, 0.2, matWall, false, true);
  backWall.position.set(0, 2.6, WALL_Z - 0.1);
  scene.add(backWall);

  // Subtle right enclosure wall for intimate framing
  const rightWall = addBox(0.2, 5.2, 6.0, matWall, false, true);
  rightWall.position.set(2.35, 2.6, 1.6);
  scene.add(rightWall);

  // Dark walnut baseboard along back wall
  const baseboard = addBox(6.8, 0.18, 0.04, matDarkWood, false, true);
  baseboard.position.set(0, 0.09, WALL_Z + 0.02);
  scene.add(baseboard);

  // Floor & cozy woven rug under desk
  const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(9.0, 7.0)), matFloor);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const rugMat = trackMat(new THREE.MeshStandardMaterial({
    map: rugSet.map,
    bumpMap: rugSet.bumpMap,
    bumpScale: 0.025,
    roughness: 0.96,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  }));
  const rug = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.6, 0.024, 2.5)), rugMat);
  rug.position.set(-0.25, 0.012, 0.55);
  rug.receiveShadow = true;
  scene.add(rug);

  // Glowing Left Sunset Window Curtain (casts warm rim light into the nook!)
  const curtainGeo = trackGeo(new THREE.PlaneGeometry(1.4, 4.4, 16, 16));
  const cPos = curtainGeo.attributes.position;
  for (let i = 0; i < cPos.count; i++) {
    const px = cPos.getX(i);
    cPos.setZ(i, Math.sin(px * 13) * 0.09 + Math.cos(px * 6) * 0.03);
  }
  curtainGeo.computeVertexNormals();

  const curtainMat = trackMat(new THREE.MeshStandardMaterial({
    color: '#c9a68a',
    emissive: '#e08642',
    emissiveIntensity: 0.42,
    roughness: 0.92,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
  }));
  const curtain = new THREE.Mesh(curtainGeo, curtainMat);
  curtain.rotation.y = Math.PI / 2 + 0.14;
  curtain.position.set(-2.02, 2.2, -0.58);
  scene.add(curtain);

  // Glowing sunset window wash behind curtain
  const winGlowMat = trackMat(new THREE.MeshBasicMaterial({
    color: '#ffbc70',
    transparent: true,
    opacity: 0.72,
  }));
  const winBackdrop = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.6, 4.2)), winGlowMat);
  winBackdrop.rotation.y = Math.PI / 2;
  winBackdrop.position.set(-2.35, 2.2, -0.4);
  scene.add(winBackdrop);

  // =========================================================================
  // 2. DESK FLUSH AGAINST BACK WALL + RIGHT DRAWER UNIT + LEATHER DESK MAT
  // =========================================================================
  const deskW = 3.45;
  const deskD = 1.2;
  const deskCenterZ = WALL_Z + deskD / 2; // Flush against WALL_Z! (-0.66)

  // Smoked walnut tabletop
  const tabletop = addBox(deskW, 0.068, deskD, matWalnut, true, true);
  tabletop.position.set(0.06, DESK_Y - 0.034, deskCenterZ);
  scene.add(tabletop);

  // Subtle brass front inlay accent edge
  const edgeTrim = addBox(deskW, 0.012, 0.01, matBrass, false, false);
  edgeTrim.position.set(0.06, DESK_Y - 0.008, deskCenterZ + deskD / 2 + 0.004);
  scene.add(edgeTrim);

  // Right-side 5-drawer storage pedestal (Alex-style silhouette from reference image!)
  const drawerUnitX = 1.46;
  const drawerW = 0.62;
  const drawerH = DESK_Y - 0.068;
  const drawerBody = addBox(drawerW, drawerH, deskD - 0.06, matDarkWood, true, true);
  drawerBody.position.set(drawerUnitX, drawerH / 2, deskCenterZ);
  scene.add(drawerBody);

  // 5 recessed drawers with slim brass finger-pulls
  for (let i = 0; i < 5; i++) {
    const dy = 0.095 + i * 0.132;
    const face = addBox(drawerW - 0.05, 0.114, 0.025, matWalnut, false, true);
    face.position.set(drawerUnitX, dy, deskCenterZ + (deskD - 0.06) / 2 + 0.012);
    scene.add(face);

    const pull = addBox(0.16, 0.018, 0.02, matBrass, false, false);
    pull.position.set(drawerUnitX, dy + 0.032, deskCenterZ + (deskD - 0.06) / 2 + 0.025);
    scene.add(pull);
  }

  // Left sleek matte-black steel leg frame
  [deskCenterZ - 0.48, deskCenterZ + 0.48].forEach((lz) => {
    const leg = addBox(0.055, drawerH, 0.055, matMatteBlack, true, true);
    leg.position.set(-1.54, drawerH / 2, lz);
    scene.add(leg);
  });
  const leftFoot = addBox(0.06, 0.04, 1.02, matMatteBlack, false, true);
  leftFoot.position.set(-1.54, 0.02, deskCenterZ);
  scene.add(leftFoot);

  // Rich oxblood/espresso leather desk mat
  const matDeskPad = addBox(1.96, 0.012, 0.72, matLeatherMat, false, true);
  matDeskPad.position.set(-0.08, DESK_Y + 0.006, deskCenterZ + 0.16);
  scene.add(matDeskPad);

  // =========================================================================
  // 3. FLOATING SINGLE WALL SHELF, UNDER-SHELF GLOW & 10 VERTICAL BOOKS
  // =========================================================================
  const SHELF_Y = 1.88;
  const SHELF_D = 0.4;
  const SHELF_Z = WALL_Z + SHELF_D / 2; // Flush against back wall! (-1.06)
  const shelfW = 2.95;

  const floatingShelf = addBox(shelfW, 0.065, SHELF_D, matWalnut, true, true);
  floatingShelf.position.set(0.04, SHELF_Y - 0.0325, SHELF_Z);
  scene.add(floatingShelf);

  // Concealed warm under-shelf LED light bar + soft wall wash plane
  const ledStrip = addBox(shelfW - 0.25, 0.014, 0.025, matBulb, false, false);
  ledStrip.position.set(0.04, SHELF_Y - 0.072, WALL_Z + 0.07);
  scene.add(ledStrip);

  const washTex = trackTex(createWarmWashTexture());
  const wallWash = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(shelfW + 0.4, 0.85)),
    trackMat(new THREE.MeshBasicMaterial({
      map: washTex,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }))
  );
  wallWash.position.set(0.04, SHELF_Y - 0.49, WALL_Z + 0.012);
  scene.add(wallWash);

  // All 10 portfolio books arranged VERTICALLY with golden sunshine beaming across their spines!
  let cursorX = -0.78;
  PORTFOLIO_CONFIG.books.forEach((book, i) => {
    const bW = 0.105 + (i % 3 === 0 ? 0.016 : 0);
    const bH = 0.365 + ((i * 7) % 4) * 0.026;
    const bD = 0.255 + (i % 2) * 0.02;

    const spineTex = trackTex(createBookSpineTexture(book, maxAniso));
    const frontCoverTex = trackTex(createBookCoverTexture(book, maxAniso));
    const frontCoverMat = trackMat(new THREE.MeshStandardMaterial({
      map: frontCoverTex,
      roughness: 0.52,
      metalness: 0.1,
      emissive: '#e6a259',
      emissiveIntensity: 0.0,
    }));
    const backCoverMat = trackMat(new THREE.MeshStandardMaterial({
      color: book.spineColor,
      roughness: 0.78,
      metalness: 0.04,
    }));
    const pageMat = trackMat(new THREE.MeshStandardMaterial({
      color: '#e5d9c3',
      roughness: 0.9,
    }));
    const spineMat = trackMat(new THREE.MeshStandardMaterial({
      map: spineTex,
      roughness: 0.62,
      metalness: 0.08,
      emissive: '#e6a259',
      emissiveIntensity: 0.0,
    }));

    // BoxGeometry face order: +X (front cover!), -X (back cover), +Y, -Y, +Z (spine!), -Z (fore-edge)
    const bookMesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(bW, bH, bD)),
      [frontCoverMat, backCoverMat, pageMat, pageMat, spineMat, pageMat]
    );
    bookMesh.castShadow = true;
    bookMesh.receiveShadow = true;
    bookMesh.position.set(
      cursorX + bW / 2,
      SHELF_Y + bH / 2,
      SHELF_Z + 0.03 + (i % 3 === 1 ? 0.012 : 0)
    );
    cursorX += bW + 0.014;
    scene.add(bookMesh);

    registerInteractive(
      bookMesh,
      {
        type: 'book',
        label: book.title,
        sublabel: `${book.category} · ${book.readTime}`,
        data: book,
      },
      true
    );
  });

  // Brass minimalist bookend at right edge of book row
  const bookendBase = addBox(0.08, 0.012, 0.18, matBrass, false, true);
  bookendBase.position.set(cursorX + 0.045, SHELF_Y + 0.006, SHELF_Z + 0.03);
  scene.add(bookendBase);
  const bookendUp = addBox(0.014, 0.24, 0.18, matBrass, true, true);
  bookendUp.position.set(cursorX + 0.01, SHELF_Y + 0.12, SHELF_Z + 0.03);
  scene.add(bookendUp);

  // Small framed quote art sitting right next to the books on the shelf left-center
  const quoteTex = trackTex(createShelfQuoteTexture(maxAniso));
  const shelfFrame = addBox(0.26, 0.34, 0.028, matDarkWood, true, true);
  shelfFrame.position.set(-0.98, SHELF_Y + 0.17, SHELF_Z + 0.03);
  shelfFrame.rotation.y = 0.08;
  scene.add(shelfFrame);
  const shelfArt = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.22, 0.3)),
    trackMat(new THREE.MeshStandardMaterial({ map: quoteTex, roughness: 0.5 }))
  );
  shelfArt.position.set(0, 0, 0.016);
  shelfFrame.add(shelfArt);

  // Right shelf accents: Small Ceramic Succulent + Interactive Miniature Sims 4 Building + Scented Candle
  const miniPot = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.082, 0.068, 0.135, 16)),
    matCeramic
  );
  miniPot.position.set(0.72, SHELF_Y + 0.068, SHELF_Z + 0.04);
  miniPot.castShadow = true;
  scene.add(miniPot);
  for (let i = 0; i < 9; i++) {
    const ang = (i / 9) * Math.PI * 2;
    const petal = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.032, 0.105, 5)),
      trackMat(new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? '#3a573d' : '#4a6b48', roughness: 0.72 }))
    );
    petal.position.set(0.72 + Math.cos(ang) * 0.034, SHELF_Y + 0.16, SHELF_Z + 0.04 + Math.sin(ang) * 0.034);
    petal.rotation.z = -Math.cos(ang) * 0.55;
    petal.rotation.x = Math.sin(ang) * 0.55;
    scene.add(petal);
  }

  // INTERACTIVE MINIATURE BUILDING MODEL (Sims 4 Builds!)
  const modelGroup = new THREE.Group();
  modelGroup.position.set(1.06, SHELF_Y, SHELF_Z + 0.04);
  scene.add(modelGroup);

  const plinth = addBox(0.36, 0.02, 0.28, matDarkWood, true, true);
  plinth.position.y = 0.01;
  modelGroup.add(plinth);

  const plasterMini = trackMat(new THREE.MeshStandardMaterial({ color: '#ddd1be', roughness: 0.85 }));
  const timberMini = trackMat(new THREE.MeshStandardMaterial({ color: '#785239', roughness: 0.65 }));
  const roofMini = trackMat(new THREE.MeshStandardMaterial({ color: '#3b3330', roughness: 0.72 }));
  const winGlowMini = trackMat(new THREE.MeshStandardMaterial({
    color: '#ffe0a8',
    emissive: '#f5a852',
    emissiveIntensity: 0.95,
    roughness: 0.25,
  }));

  // Ground floor main pavilion
  const floor1 = addBox(0.24, 0.11, 0.17, plasterMini, true, true);
  floor1.position.set(-0.02, 0.075, 0);
  modelGroup.add(floor1);

  // Glowing ground floor wrap windows
  const w1 = addBox(0.11, 0.06, 0.008, winGlowMini, false, false);
  w1.position.set(-0.06, 0.072, 0.086);
  modelGroup.add(w1);
  const wDoor = addBox(0.042, 0.075, 0.008, timberMini, false, false);
  wDoor.position.set(0.045, 0.058, 0.086);
  modelGroup.add(wDoor);

  // Cantilevered second-floor wood volume
  const floor2 = addBox(0.2, 0.095, 0.15, timberMini, true, true);
  floor2.position.set(0.04, 0.175, 0.012);
  modelGroup.add(floor2);

  const w2 = addBox(0.12, 0.05, 0.008, winGlowMini, false, false);
  w2.position.set(0.04, 0.175, 0.089);
  modelGroup.add(w2);

  // Architectural pitched roof overhang
  const roof = addBox(0.23, 0.018, 0.19, roofMini, true, true);
  roof.position.set(0.04, 0.232, 0.012);
  roof.rotation.z = -0.08;
  modelGroup.add(roof);

  // Tiny courtyard tree on plinth left corner
  const mTrunk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.006, 0.008, 0.07, 6)), timberMini);
  mTrunk.position.set(-0.135, 0.055, 0.08);
  modelGroup.add(mTrunk);
  const mCrown = new THREE.Mesh(
    trackGeo(new THREE.DodecahedronGeometry(0.036, 0)),
    trackMat(new THREE.MeshStandardMaterial({ color: '#476644', roughness: 0.8 }))
  );
  mCrown.position.set(-0.135, 0.105, 0.08);
  modelGroup.add(mCrown);

  registerInteractive(
    modelGroup,
    {
      type: 'sims',
      label: 'Sims 4 Builds',
      sublabel: '5 stacked architectural sheets',
    },
    true
  );

  // Realistic Scented Candle on far right of shelf with flickering flame!
  const candleGroup = new THREE.Group();
  candleGroup.position.set(1.38, SHELF_Y, SHELF_Z + 0.08);
  scene.add(candleGroup);

  const glassVessel = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.068, 0.064, 0.135, 24)),
    trackMat(new THREE.MeshStandardMaterial({
      color: '#6b381f',
      emissive: '#d67428',
      emissiveIntensity: 0.28,
      roughness: 0.18,
      metalness: 0.05,
      transparent: true,
      opacity: 0.82,
    }))
  );
  glassVessel.position.y = 0.068;
  glassVessel.castShadow = true;
  candleGroup.add(glassVessel);

  // Wrapped minimalist cream label
  const candleLabelTex = trackTex(createCandleLabelTexture(maxAniso));
  const labelWrap = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.0685, 0.066, 0.058, 24, 1, true, -1.0, 2.0)),
    trackMat(new THREE.MeshStandardMaterial({ map: candleLabelTex, roughness: 0.82 }))
  );
  labelWrap.position.y = 0.062;
  candleGroup.add(labelWrap);

  // Creamy wax interior pool + charred wick
  const waxTop = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 0.015, 20)),
    trackMat(new THREE.MeshStandardMaterial({ color: '#eadcc3', emissive: '#e69140', emissiveIntensity: 0.35, roughness: 0.45 }))
  );
  waxTop.position.y = 0.118;
  candleGroup.add(waxTop);

  const wick = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.003, 0.003, 0.022, 6)),
    matMatteBlack
  );
  wick.position.y = 0.132;
  candleGroup.add(wick);

  const flameMat = trackMat(new THREE.MeshBasicMaterial({ color: '#ffd085' }));
  const candleFlame = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.011, 0.036, 10)), flameMat);
  candleFlame.position.y = 0.156;
  candleGroup.add(candleFlame);

  const candleLight = new THREE.PointLight('#ff9d47', 0.9, 1.4, 2.0);
  candleLight.position.set(1.38, SHELF_Y + 0.2, SHELF_Z + 0.08);
  scene.add(candleLight);

  // =========================================================================
  // 4. REALISTIC TRAILING MONEY PLANT (GOLDEN POTHOS) ON LEFT SHELF EDGE!
  // =========================================================================
  const plantGroup = new THREE.Group();
  plantGroup.position.set(-1.26, SHELF_Y, SHELF_Z + 0.06);
  scene.add(plantGroup);

  // Textured ribbed matte terracotta planter pot
  const potBody = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.145, 0.112, 0.24, 24)),
    matTerracotta
  );
  potBody.position.y = 0.12;
  potBody.castShadow = true;
  potBody.receiveShadow = true;
  plantGroup.add(potBody);

  const potRim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.142, 0.016, 10, 24)),
    matTerracotta
  );
  potRim.rotation.x = Math.PI / 2;
  potRim.position.y = 0.238;
  plantGroup.add(potRim);

  const soil = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.128, 0.128, 0.03, 16)),
    trackMat(new THREE.MeshStandardMaterial({ color: '#1f1612', roughness: 1.0 }))
  );
  soil.position.y = 0.22;
  plantGroup.add(soil);

  // Custom curved 3D heart-shaped Pothos leaf geometry
  const leafGeo = trackGeo(new THREE.PlaneGeometry(0.14, 0.17, 4, 4));
  const lPos = leafGeo.attributes.position;
  for (let i = 0; i < lPos.count; i++) {
    const lx = lPos.getX(i);
    const ly = lPos.getY(i);
    // Natural cupped downward droop across leaf blade
    const curveZ = -Math.pow(ly * 2.2, 2) * 0.03 - Math.abs(lx) * 0.14;
    lPos.setZ(i, curveZ);
  }
  leafGeo.computeVertexNormals();

  const pothosTex = createPothosLeafTextures(maxAniso);
  trackTex(pothosTex.map);
  trackTex(pothosTex.alphaMap);

  const pothosLeafMat = trackMat(new THREE.MeshStandardMaterial({
    map: pothosTex.map,
    alphaMap: pothosTex.alphaMap,
    alphaTest: 0.45,
    side: THREE.DoubleSide,
    roughness: 0.48,
    metalness: 0.02,
  }));

  const vineStemMat = trackMat(new THREE.MeshStandardMaterial({
    color: '#344f2d',
    roughness: 0.72,
    metalness: 0.0,
  }));

  // 8 trailing cascading vines draping organically over the shelf edge!
  const vineConfigs: { pts: THREE.Vector3[]; leaves: number }[] = [
    // Long graceful front-left vine
    {
      pts: [
        new THREE.Vector3(-0.04, 0.24, 0.06),
        new THREE.Vector3(-0.14, 0.18, 0.18),
        new THREE.Vector3(-0.18, -0.14, 0.2),
        new THREE.Vector3(-0.12, -0.52, 0.15),
        new THREE.Vector3(-0.06, -0.82, 0.1),
      ],
      leaves: 10,
    },
    // Long sweeping outer-left vine
    {
      pts: [
        new THREE.Vector3(-0.08, 0.25, 0.02),
        new THREE.Vector3(-0.24, 0.14, 0.12),
        new THREE.Vector3(-0.29, -0.22, 0.16),
        new THREE.Vector3(-0.25, -0.62, 0.14),
        new THREE.Vector3(-0.22, -0.96, 0.12),
      ],
      leaves: 11,
    },
    // Mid-front cascading vine
    {
      pts: [
        new THREE.Vector3(0.03, 0.24, 0.08),
        new THREE.Vector3(0.05, 0.14, 0.19),
        new THREE.Vector3(0.02, -0.22, 0.2),
        new THREE.Vector3(0.08, -0.58, 0.15),
      ],
      leaves: 8,
    },
    // Shorter front-right vine framing the wall notes
    {
      pts: [
        new THREE.Vector3(0.08, 0.24, 0.04),
        new THREE.Vector3(0.16, 0.12, 0.16),
        new THREE.Vector3(0.19, -0.18, 0.19),
        new THREE.Vector3(0.16, -0.44, 0.16),
      ],
      leaves: 7,
    },
    // Secondary lush inner drape
    {
      pts: [
        new THREE.Vector3(-0.02, 0.25, 0.05),
        new THREE.Vector3(-0.08, 0.22, 0.2),
        new THREE.Vector3(-0.04, -0.06, 0.22),
        new THREE.Vector3(-0.08, -0.34, 0.19),
      ],
      leaves: 7,
    },
    // High arching crown stems (gives full rounded silhouette above pot!)
    {
      pts: [
        new THREE.Vector3(0, 0.23, 0),
        new THREE.Vector3(-0.1, 0.38, 0.06),
        new THREE.Vector3(-0.2, 0.36, 0.04),
      ],
      leaves: 6,
    },
    {
      pts: [
        new THREE.Vector3(0.02, 0.23, -0.02),
        new THREE.Vector3(0.08, 0.42, 0.02),
        new THREE.Vector3(0.16, 0.38, 0.06),
      ],
      leaves: 6,
    },
    {
      pts: [
        new THREE.Vector3(0, 0.24, -0.05),
        new THREE.Vector3(-0.02, 0.44, -0.08),
        new THREE.Vector3(-0.1, 0.48, -0.02),
      ],
      leaves: 5,
    },
  ];

  const animatedVines: THREE.Group[] = [];
  vineConfigs.forEach((cfg, vIdx) => {
    const vGroup = new THREE.Group();
    const curve = new THREE.CatmullRomCurve3(cfg.pts);
    const stemGeo = trackGeo(new THREE.TubeGeometry(curve, 20, 0.008, 6, false));
    const stem = new THREE.Mesh(stemGeo, vineStemMat);
    stem.castShadow = true;
    vGroup.add(stem);

    for (let i = 1; i <= cfg.leaves; i++) {
      const t = Math.min(0.99, (i / cfg.leaves) * 0.96 + 0.04);
      const pt = curve.getPointAt(t);
      const leaf = new THREE.Mesh(leafGeo, pothosLeafMat);
      const side = i % 2 === 0 ? 1 : -1;
      const scale = 0.68 + ((i * 13 + vIdx * 7) % 10) * 0.048;
      leaf.scale.set(scale, scale * 1.05, scale);
      leaf.position.set(pt.x + side * 0.032, pt.y, pt.z + 0.024);
      leaf.rotation.order = 'YXZ';
      leaf.rotation.y = side * (0.42 + (i % 3) * 0.14);
      leaf.rotation.x = 0.18 + (i % 3) * 0.14;
      leaf.rotation.z = side * 0.26;
      leaf.castShadow = true;
      vGroup.add(leaf);
    }

    plantGroup.add(vGroup);
    animatedVines.push(vGroup);
  });

  // Extra lush rosette leaves right out of the soil mound
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2;
    const leaf = new THREE.Mesh(leafGeo, pothosLeafMat);
    const sc = 0.78 + (i % 3) * 0.14;
    leaf.scale.set(sc, sc, sc);
    leaf.position.set(Math.cos(ang) * 0.1, 0.28 + (i % 3) * 0.04, Math.sin(ang) * 0.1);
    leaf.rotation.y = -ang + Math.PI / 2;
    leaf.rotation.x = -0.65 - (i % 2) * 0.2;
    leaf.castShadow = true;
    plantGroup.add(leaf);
  }

  // =========================================================================
  // 5. BACK WALL DECOR: WEEKLY PLANNER BOARD & PINNED NOTE CARDS
  // =========================================================================
  const plannerTex = trackTex(createPlannerTexture(maxAniso));
  const plannerFrame = addBox(0.96, 0.64, 0.028, matDarkWood, false, true);
  plannerFrame.position.set(0.42, 1.38, WALL_Z + 0.022);
  scene.add(plannerFrame);

  const plannerFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.9, 0.58)),
    trackMat(new THREE.MeshStandardMaterial({ map: plannerTex, roughness: 0.78 }))
  );
  plannerFace.position.z = 0.016;
  plannerFrame.add(plannerFace);

  // 4 muted warm note cards pinned to the left of the planner
  const noteData: [number, number, string, string, string, number][] = [
    [-0.64, 1.5, '#d1b594', 'Sketch', 'first', -0.05],
    [-0.36, 1.48, '#b57863', 'Build', 'slowly', 0.04],
    [-0.62, 1.24, '#c9b49a', 'Read at', 'sunset', 0.03],
    [-0.35, 1.22, '#9fa88e', 'Ship', 'small', -0.06],
  ];
  noteData.forEach(([nx, ny, hex, l1, l2, rz]) => {
    const tex = trackTex(createStickyNoteTexture(hex, l1, l2, maxAniso));
    const card = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(0.19, 0.19)),
      trackMat(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.88 }))
    );
    card.position.set(nx, ny, WALL_Z + 0.018);
    card.rotation.z = rz;
    scene.add(card);
  });

  // =========================================================================
  // 6. INTERACTIVE HERO OBJECTS ON DESK
  //    CENTER: Laptop · RIGHT: GBA Console · LEFT: Photoframe · FRONT-LEFT: Journal
  // =========================================================================

  // --- A. CENTER: COMPUTER / LAPTOP (Interactive Projects) ---
  const laptopGroup = new THREE.Group();
  laptopGroup.position.set(0.0, DESK_Y + 0.012, -0.52);
  scene.add(laptopGroup);
  addContactShadow(scene, 0.0, DESK_Y + 0.013, -0.52, 1.05, 0.72, 0.44);

  const lapW = 0.78;
  const lapD = 0.52;
  const lBase = addBox(lapW, 0.022, lapD, matAluminum, true, true);
  lBase.position.y = 0.011;
  laptopGroup.add(lBase);

  const kbTex = trackTex(createKeyboardTexture(maxAniso));
  const kbPlane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(lapW - 0.1, 0.25)),
    trackMat(new THREE.MeshStandardMaterial({ map: kbTex, emissiveMap: kbTex, emissive: '#ffbd75', emissiveIntensity: 0.2, roughness: 0.5 }))
  );
  kbPlane.rotation.x = -Math.PI / 2;
  kbPlane.position.set(0, 0.024, -0.05);
  laptopGroup.add(kbPlane);

  const trackpad = addBox(0.24, 0.004, 0.15, trackMat(new THREE.MeshStandardMaterial({ color: '#7c7570', roughness: 0.3, metalness: 0.7 })), false, false);
  trackpad.position.set(0, 0.023, 0.16);
  laptopGroup.add(trackpad);

  // Laptop lid hinged slightly back
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.02, -lapD / 2 + 0.01);
  lidPivot.rotation.x = -0.22;
  laptopGroup.add(lidPivot);

  const lLid = addBox(lapW, 0.49, 0.018, matAluminum, true, true);
  lLid.position.set(0, 0.245, 0);
  lidPivot.add(lLid);

  const bezel = addBox(lapW - 0.02, 0.47, 0.004, matMatteBlack, false, false);
  bezel.position.set(0, 0.245, 0.01);
  lidPivot.add(bezel);

  const lapScreenTex = trackTex(createLaptopScreenTexture(maxAniso));
  const lapScreen = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(lapW - 0.055, 0.43)),
    trackMat(new THREE.MeshBasicMaterial({
      map: lapScreenTex,
      color: '#e8dcd0',
    }))
  );
  lapScreen.position.set(0, 0.245, 0.013);
  lidPivot.add(lapScreen);

  registerInteractive(laptopGroup, {
    type: 'laptop',
    label: 'Studio Laptop',
    sublabel: '4 hardware & Edge AI projects',
    data: PORTFOLIO_CONFIG.projects as ProjectItem[],
  });

  // --- B. RIGHT OF LAPTOP: REALISTIC HORIZONTAL GBA CONSOLE (Interactive Cartridge Deck!) ---
  const gbaGroup = new THREE.Group();
  gbaGroup.position.set(0.84, DESK_Y + 0.015, -0.34);
  gbaGroup.rotation.y = -0.34;
  scene.add(gbaGroup);
  addContactShadow(scene, 0.84, DESK_Y + 0.014, -0.34, 0.62, 0.38, 0.44);

  // Subtle matte acrylic display cradle resting cleanly on desk
  const cradleBack = addBox(0.22, 0.095, 0.016, matMatteBlack, true, true);
  cradleBack.position.set(0, 0.048, -0.065);
  cradleBack.rotation.x = -0.32;
  gbaGroup.add(cradleBack);
  const cradleLip = addBox(0.22, 0.014, 0.085, matMatteBlack, true, true);
  cradleLip.position.set(0, 0.007, -0.025);
  gbaGroup.add(cradleLip);

  const gbaBodyGroup = new THREE.Group();
  gbaBodyGroup.position.set(0, 0.122, -0.008);
  gbaBodyGroup.rotation.x = -0.46;
  gbaGroup.add(gbaBodyGroup);

  const gbaShellMat = trackMat(new THREE.MeshPhysicalMaterial({
    color: '#514b6e', // Classic vintage twilight-indigo Game Boy Advance shell
    roughness: 0.34,
    metalness: 0.08,
    clearcoat: 0.28,
    clearcoatRoughness: 0.32,
  }));
  const gbaDarkMat = trackMat(new THREE.MeshStandardMaterial({
    color: '#252230',
    roughness: 0.46,
    metalness: 0.14,
  }));

  // Sculpted beveled rounded-grip horizontal GBA chassis via ExtrudeGeometry
  const gbaShape = new THREE.Shape();
  gbaShape.moveTo(-0.17, -0.115);
  gbaShape.quadraticCurveTo(0, -0.132, 0.17, -0.115);
  gbaShape.quadraticCurveTo(0.245, -0.09, 0.248, 0);
  gbaShape.quadraticCurveTo(0.242, 0.095, 0.17, 0.115);
  gbaShape.quadraticCurveTo(0, 0.128, -0.17, 0.115);
  gbaShape.quadraticCurveTo(-0.242, 0.095, -0.248, 0);
  gbaShape.quadraticCurveTo(-0.245, -0.09, -0.17, -0.115);

  const gbaExtrude = trackGeo(new THREE.ExtrudeGeometry(gbaShape, {
    depth: 0.042,
    bevelEnabled: true,
    bevelThickness: 0.011,
    bevelSize: 0.009,
    bevelSegments: 4,
  }));
  gbaExtrude.center();
  const gbaShell = new THREE.Mesh(gbaExtrude, gbaShellMat);
  gbaShell.castShadow = true;
  gbaShell.receiveShadow = true;
  gbaBodyGroup.add(gbaShell);

  // Subtle translucent L & R shoulder triggers recessed along top outer shoulders
  const shoulderMat = trackMat(new THREE.MeshStandardMaterial({ color: '#78728c', roughness: 0.38, metalness: 0.1 }));
  [-0.17, 0.17].forEach((sx) => {
    const trig = addBox(0.088, 0.022, 0.036, shoulderMat, false, false);
    trig.position.set(sx, 0.118, -0.006);
    gbaBodyGroup.add(trig);
  });

  // Recessed cartridge edge peeking slightly from top rear slot
  const cartPeek = addBox(0.14, 0.03, 0.016, trackMat(new THREE.MeshStandardMaterial({ color: '#8a9986', roughness: 0.48 })), false, false);
  cartPeek.position.set(0, 0.105, -0.028);
  gbaBodyGroup.add(cartPeek);

  // Dark matte screen lens bezel
  const gbaBezel = addBox(0.248, 0.172, 0.008, matMatteBlack, false, false);
  gbaBezel.position.set(0, 0.01, 0.031);
  gbaBodyGroup.add(gbaBezel);

  // Glowing retro sunset LCD screen with subtle clearcoat lens sheen
  const gbaScreenTex = trackTex(createGbaScreenTexture(maxAniso));
  const gbaScreen = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.198, 0.132)),
    trackMat(new THREE.MeshStandardMaterial({
      map: gbaScreenTex,
      emissiveMap: gbaScreenTex,
      emissive: '#ffd2a0',
      emissiveIntensity: 0.68,
      roughness: 0.1,
    }))
  );
  gbaScreen.position.set(0, 0.014, 0.0365);
  gbaBodyGroup.add(gbaScreen);

  // Tiny warm power LED indicator
  const gbaLed = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.0065, 8, 8)),
    trackMat(new THREE.MeshStandardMaterial({ color: '#8ef09c', emissive: '#58d46c', emissiveIntensity: 1.9 }))
  );
  gbaLed.position.set(0.112, 0.068, 0.036);
  gbaBodyGroup.add(gbaLed);

  // Sculpted Cross D-Pad (Left side)
  const dH = addBox(0.072, 0.021, 0.018, gbaDarkMat, false, false);
  dH.position.set(-0.175, 0.022, 0.034);
  gbaBodyGroup.add(dH);
  const dV = addBox(0.021, 0.072, 0.018, gbaDarkMat, false, false);
  dV.position.set(-0.175, 0.022, 0.034);
  gbaBodyGroup.add(dV);

  // Angled A / B buttons (Right side)
  const btnMat = trackMat(new THREE.MeshStandardMaterial({ color: '#9c96ad', roughness: 0.34, metalness: 0.12 }));
  const btnB = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.0175, 0.0185, 0.016, 16)), btnMat);
  btnB.rotation.x = Math.PI / 2;
  btnB.position.set(0.155, 0.006, 0.034);
  gbaBodyGroup.add(btnB);

  const btnA = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.0175, 0.0185, 0.016, 16)), btnMat);
  btnA.rotation.x = Math.PI / 2;
  btnA.position.set(0.196, 0.03, 0.034);
  gbaBodyGroup.add(btnA);

  // Angled rubber Start / Select pill buttons
  [-0.048, -0.072].forEach((by) => {
    const pill = addBox(0.032, 0.011, 0.012, gbaDarkMat, false, false);
    pill.position.set(-0.155, by, 0.034);
    pill.rotation.z = 0.25;
    gbaBodyGroup.add(pill);
  });

  // 5-slot speaker grille on lower right
  for (let s = 0; s < 5; s++) {
    const slot = addBox(0.005, 0.032 - Math.abs(s - 2) * 0.004, 0.006, matMatteBlack, false, false);
    slot.position.set(0.162 + s * 0.01, -0.056, 0.033);
    slot.rotation.z = -0.35;
    gbaBodyGroup.add(slot);
  }

  registerInteractive(gbaGroup, {
    type: 'r36s',
    label: 'GBA Console',
    sublabel: '5 horizontal game cartridges',
    data: PORTFOLIO_CONFIG.games as GameCartridge[],
  });

  // --- C. LEFT OF LAPTOP: FRAMED TRAVEL PHOTOFRAME (Interactive 9 Albums!) ---
  const photoGroup = new THREE.Group();
  photoGroup.position.set(-0.78, DESK_Y + 0.012, -0.58);
  photoGroup.rotation.y = 0.28;
  scene.add(photoGroup);
  addContactShadow(scene, -0.78, DESK_Y + 0.014, -0.58, 0.54, 0.34, 0.42);

  // Brass rear easel leg
  const easelLeg = addBox(0.036, 0.29, 0.018, matBrass, true, false);
  easelLeg.position.set(0, 0.135, -0.088);
  easelLeg.rotation.x = 0.42;
  photoGroup.add(easelLeg);

  const frameTilt = new THREE.Group();
  frameTilt.position.set(0, 0.205, 0);
  frameTilt.rotation.x = -0.2;
  photoGroup.add(frameTilt);

  const pfOuter = addBox(0.44, 0.34, 0.034, matDarkWood, true, true);
  frameTilt.add(pfOuter);

  const pfTrim = addBox(0.398, 0.298, 0.038, matBrass, false, false);
  frameTilt.add(pfTrim);

  const pfTex = trackTex(createFramedPhotoTexture(PORTFOLIO_CONFIG.destinations[0], maxAniso));
  const pfArt = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.376, 0.278)),
    trackMat(new THREE.MeshStandardMaterial({
      map: pfTex,
      roughness: 0.34,
      emissive: '#e09850',
      emissiveIntensity: 0.05,
    }))
  );
  pfArt.position.z = 0.021;
  frameTilt.add(pfArt);

  registerInteractive(photoGroup, {
    type: 'destination',
    label: 'Travel Photoframe',
    sublabel: '9 destinations · 27 twilight frames',
    data: PORTFOLIO_CONFIG.destinations[0] as DestinationAlbum,
  });

  // --- D. FAR-LEFT BELOW MONEY PLANT (NO CLIPPING!): OPEN HANDWRITTEN JOURNAL ---
  const journalGroup = new THREE.Group();
  journalGroup.position.set(-1.32, DESK_Y + 0.012, -0.34);
  journalGroup.rotation.y = 0.26;
  scene.add(journalGroup);
  addContactShadow(scene, -1.32, DESK_Y + 0.013, -0.34, 0.52, 0.38, 0.36);

  const openTex = trackTex(createOpenJournalTexture(maxAniso));
  const jMesh = addBox(0.44, 0.02, 0.3, matDarkWood, true, true);
  journalGroup.add(jMesh);
  const jTop = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.42, 0.285)),
    trackMat(new THREE.MeshStandardMaterial({
      map: openTex,
      roughness: 0.88,
      emissive: '#e6a259',
      emissiveIntensity: 0.0,
    }))
  );
  jTop.rotation.x = -Math.PI / 2;
  jTop.position.y = 0.011;
  journalGroup.add(jTop);

  // Brass fountain pen resting naturally on right margin
  const pen = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.007, 0.006, 0.22, 10)), matBrass);
  pen.rotation.z = Math.PI / 2;
  pen.rotation.y = 0.42;
  pen.position.set(0.09, 0.022, 0.05);
  journalGroup.add(pen);

  registerInteractive(journalGroup, {
    type: 'journal',
    label: 'Personal Journal',
    sublabel: 'Pick up & read handwritten notes',
    data: { file: PORTFOLIO_CONFIG.journalHtmlFile },
  });

  // =========================================================================
  // 7. REALISTIC ARTICULATED ARCHITECT LAMP, CLOCK, MUG + STEAM, FAIRY JAR
  //    (Chair removed per request!)
  // =========================================================================
  const lampGroup = new THREE.Group();
  lampGroup.position.set(1.3, DESK_Y, -0.82);
  scene.add(lampGroup);

  // Heavy beveled cast-iron circular base + tiny brass toggle switch
  const lBaseOuter = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.125, 0.145, 0.028, 28)), matMatteBlack);
  lBaseOuter.position.y = 0.014;
  lBaseOuter.castShadow = true;
  lampGroup.add(lBaseOuter);

  const lBaseCollar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.036, 0.048, 0.035, 20)), matBrass);
  lBaseCollar.position.y = 0.04;
  lampGroup.add(lBaseCollar);

  const lSwitch = addBox(0.022, 0.012, 0.014, matBrass, false, false);
  lSwitch.position.set(-0.075, 0.032, 0.05);
  lampGroup.add(lSwitch);

  // Hierarchical connected arm pivots so every joint meets perfectly!
  const lowerPivot = new THREE.Group();
  lowerPivot.position.set(0, 0.052, 0);
  lowerPivot.rotation.set(-0.04, 0.42, -0.24); // subtle lean right; +Y swings upper arm forward (+Z) over desk
  lampGroup.add(lowerPivot);

  // Twin parallel lower struts
  [-0.014, 0.014].forEach((offset) => {
    const strut = addBox(0.01, 0.38, 0.012, matMatteBlack, true, false);
    strut.position.set(offset, 0.19, 0);
    lowerPivot.add(strut);
  });

  // Middle brass elbow knuckle
  const elbowJoint = new THREE.Group();
  elbowJoint.position.set(0, 0.38, 0);
  elbowJoint.rotation.z = 1.24; // bends forward-left over desk!
  lowerPivot.add(elbowJoint);

  const knucklePin = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.048, 16)), matBrass);
  knucklePin.rotation.x = Math.PI / 2;
  elbowJoint.add(knucklePin);

  const upperArm = addBox(0.014, 0.38, 0.014, matMatteBlack, true, false);
  upperArm.position.set(0, 0.19, 0);
  elbowJoint.add(upperArm);

  // Head swivel collar & realistic spun-metal bell dome shade
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.38, 0);
  elbowJoint.add(headPivot);

  // Aim the shade's local -Y opening steeply downward and slightly forward-left onto the desk/GBA
  const lampShadeDir = new THREE.Vector3(-0.22, -0.9, 0.38).normalize();
  const desiredShadeQuat = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, -1, 0),
    lampShadeDir
  );
  lampGroup.updateMatrixWorld(true);
  const elbowWorldQuat = elbowJoint.getWorldQuaternion(new THREE.Quaternion());
  headPivot.quaternion.copy(elbowWorldQuat.invert().multiply(desiredShadeQuat));

  const headPin = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.042, 14)), matBrass);
  headPin.rotation.x = Math.PI / 2;
  headPivot.add(headPin);

  const neckCollar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.028, 0.036, 0.068, 18)), matBrass);
  neckCollar.position.set(0, 0.01, 0);
  headPivot.add(neckCollar);

  // Lathe-turned flared bell shade with warm cream interior lining
  const shadeProfile = [
    new THREE.Vector2(0.034, 0),
    new THREE.Vector2(0.062, -0.025),
    new THREE.Vector2(0.115, -0.088),
    new THREE.Vector2(0.132, -0.145),
  ];
  const shadeOuter = new THREE.Mesh(
    trackGeo(new THREE.LatheGeometry(shadeProfile, 28)),
    trackMat(new THREE.MeshStandardMaterial({ color: '#1e1917', roughness: 0.38, metalness: 0.62, side: THREE.FrontSide }))
  );
  shadeOuter.position.y = -0.015;
  shadeOuter.castShadow = true;
  headPivot.add(shadeOuter);

  const shadeInner = new THREE.Mesh(
    trackGeo(new THREE.LatheGeometry(shadeProfile, 24)),
    trackMat(new THREE.MeshStandardMaterial({ color: '#e8d4b5', emissive: '#e89b4f', emissiveIntensity: 0.35, roughness: 0.55, side: THREE.BackSide }))
  );
  shadeInner.scale.set(0.985, 0.99, 0.985);
  shadeInner.position.y = -0.016;
  headPivot.add(shadeInner);

  // Soft recessed warm bulb tucked neatly inside the bell shade (no blinding glare)
  const recessedBulb = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.034, 12, 10)),
    trackMat(new THREE.MeshStandardMaterial({ color: '#ffdfa8', emissive: '#ffaa50', emissiveIntensity: 1.5, roughness: 0.25 }))
  );
  recessedBulb.position.y = -0.085;
  headPivot.add(recessedBulb);

  // Digital Warm-Amber LED Desk Clock (live local time!)
  const clockGroup = new THREE.Group();
  clockGroup.position.set(-0.62, DESK_Y + 0.056, -0.96);
  clockGroup.rotation.y = 0.16;
  scene.add(clockGroup);

  const clockBody = addBox(0.24, 0.11, 0.085, matMatteBlack, true, true);
  clockGroup.add(clockBody);

  let currentTimeStr = formatCurrentTime();
  let clockTex = trackTex(createClockTexture(currentTimeStr, maxAniso));
  const clockFaceMat = trackMat(new THREE.MeshStandardMaterial({
    map: clockTex,
    emissiveMap: clockTex,
    emissive: '#ffbc72',
    emissiveIntensity: 0.72,
    roughness: 0.2,
  }));
  const clockFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.215, 0.088)), clockFaceMat);
  clockFace.position.z = 0.044;
  clockGroup.add(clockFace);

  // Minimalist walnut pen holder near back-right center
  const penHolder = addBox(0.24, 0.12, 0.13, matWalnut, true, true);
  penHolder.position.set(0.46, DESK_Y + 0.06, -0.98);
  scene.add(penHolder);
  [-0.06, -0.02, 0.02, 0.07].forEach((px, i) => {
    const pStick = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.19 + (i % 2) * 0.04, 6)),
      i % 2 === 0 ? matBrass : matTerracotta
    );
    pStick.position.set(0.46 + px, DESK_Y + 0.12, -0.98 + (i % 2 === 0 ? 0.01 : -0.02));
    pStick.rotation.z = (i - 1.5) * 0.14;
    scene.add(pStick);
  });

  // Glass Vase with small green cutting & subtle warm fairy-light core near back-left corner
  const jarGroup = new THREE.Group();
  jarGroup.position.set(-1.14, DESK_Y, -0.96);
  scene.add(jarGroup);
  const jarGlass = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.085, 0.095, 0.19, 18)),
    trackMat(new THREE.MeshStandardMaterial({
      color: '#ffd6a1',
      emissive: '#ffaa54',
      emissiveIntensity: 0.28,
      roughness: 0.18,
      transparent: true,
      opacity: 0.5,
    }))
  );
  jarGlass.position.y = 0.095;
  jarGroup.add(jarGlass);
  const jarGlow = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.04, 10, 10)), matBulb);
  jarGlow.position.y = 0.072;
  jarGroup.add(jarGlow);
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2 + 0.4;
    const leaf = new THREE.Mesh(leafGeo, pothosLeafMat);
    leaf.scale.set(0.58, 0.58, 0.58);
    leaf.position.set(Math.cos(ang) * 0.06, 0.28 + (i % 2) * 0.05, Math.sin(ang) * 0.05);
    leaf.rotation.y = -ang;
    leaf.rotation.x = -0.65;
    jarGroup.add(leaf);
  }

  // Ceramic espresso mug on coaster + delicate rising steam sprites
  const coaster = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.072, 0.072, 0.01, 18)), matWalnut);
  coaster.position.set(0.84, DESK_Y + 0.005, -0.78);
  scene.add(coaster);

  const mugBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.056, 0.048, 0.115, 20)), matTerracotta);
  mugBody.position.set(0.84, DESK_Y + 0.066, -0.78);
  mugBody.castShadow = true;
  scene.add(mugBody);

  const mugHandle = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.036, 0.009, 8, 14, Math.PI)), matTerracotta);
  mugHandle.rotation.z = -Math.PI / 2;
  mugHandle.position.set(0.892, DESK_Y + 0.068, -0.78);
  scene.add(mugHandle);

  const steamCount = 14;
  const steamPositions = new Float32Array(steamCount * 3);
  const steamOffsets = new Float32Array(steamCount);
  for (let i = 0; i < steamCount; i++) {
    steamOffsets[i] = i / steamCount;
    steamPositions[i * 3] = 0.84;
    steamPositions[i * 3 + 1] = DESK_Y + 0.14;
    steamPositions[i * 3 + 2] = -0.78;
  }
  const steamGeo = trackGeo(new THREE.BufferGeometry());
  steamGeo.setAttribute('position', new THREE.BufferAttribute(steamPositions, 3));
  const steamMat = trackMat(new THREE.PointsMaterial({
    map: dustTex,
    color: '#e8d8c8',
    size: 0.07,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  }));
  const steamPoints = new THREE.Points(steamGeo, steamMat);
  scene.add(steamPoints);

  // =========================================================================
  // 8. COZY LOW SUNSET LIGHTING, SOFT LAMP CONE & DUST MOTES
  // =========================================================================
  const hemiLight = new THREE.HemisphereLight('#5c698c', '#2d1c15', 0.36);
  scene.add(hemiLight);

  // Soft golden sunset key streaming gently from left window across the vertical book spines
  const sunLight = new THREE.DirectionalLight('#ff9c50', 2.05);
  sunLight.position.set(-5.2, 3.15, 1.35);
  sunLight.target.position.set(0.35, 1.65, -0.95);
  sunLight.castShadow = !isSoftwareGl;
  sunLight.shadow.mapSize.width = 2048;
  sunLight.shadow.mapSize.height = 2048;
  sunLight.shadow.camera.near = 0.8;
  sunLight.shadow.camera.far = 14;
  sunLight.shadow.camera.left = -3.8;
  sunLight.shadow.camera.right = 3.8;
  sunLight.shadow.camera.top = 3.2;
  sunLight.shadow.camera.bottom = -2.2;
  sunLight.shadow.bias = -0.0004;
  sunLight.shadow.normalBias = 0.02;
  scene.add(sunLight);
  scene.add(sunLight.target);

  // Warm curtain spill light wrapping the money plant, journal & photoframe softly
  const windowBounce = new THREE.PointLight('#ff9b52', 4.1, 7.8, 1.7);
  windowBounce.position.set(-1.75, 1.72, -0.18);
  scene.add(windowBounce);

  // Cozy warm under-shelf cove glow
  const shelfGlow = new THREE.PointLight('#ffb066', 1.85, 3.1, 2.0);
  shelfGlow.position.set(0.05, 1.76, -0.95);
  scene.add(shelfGlow);

  // Tight cozy SpotLight pool anchored inside the bell shade, aimed away from the laptop screen
  lampGroup.updateMatrixWorld(true);
  const bulbWorldPos = recessedBulb.getWorldPosition(new THREE.Vector3());
  const lampSpot = new THREE.SpotLight('#ffbe78', 2.8, 1.75, 0.44, 0.85, 2.0);
  lampSpot.position.copy(bulbWorldPos);
  lampSpot.target.position.set(
    bulbWorldPos.x + lampShadeDir.x * 0.68,
    DESK_Y,
    bulbWorldPos.z + lampShadeDir.z * 0.68
  );
  scene.add(lampSpot);
  scene.add(lampSpot.target);

  // Fairy-light glass jar accent glow
  const jarLight = new THREE.PointLight('#ffaa58', 1.15, 2.0, 2.0);
  jarLight.position.set(-1.14, 0.95, -0.92);
  scene.add(jarLight);

  // Gentle Volumetric Sunset Light Shafts beaming across the vertical book spines
  const beamUniforms = { uOpacity: { value: 0.09 }, uTime: { value: 0 } };
  const beamMat = trackMat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: beamUniforms,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uOpacity;
      uniform float uTime;
      void main() {
        float along = smoothstep(0.0, 0.35, vUv.x) * smoothstep(1.0, 0.78, vUv.x);
        float across = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.72, vUv.y);
        float streak = 0.72 + 0.28 * sin(vUv.y * 22.0 + uTime * 0.18);
        vec3 col = mix(vec3(0.95, 0.48, 0.22), vec3(1.0, 0.82, 0.50), vUv.x);
        gl_FragColor = vec4(col, along * across * streak * uOpacity);
      }
    `,
  }));

  // Upper beam sweeping across the book spines & money plant
  const shelfBeam = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.5, 0.95)), beamMat);
  shelfBeam.position.set(-0.32, 2.18, -0.68);
  shelfBeam.rotation.z = -0.22;
  shelfBeam.rotation.y = 0.16;
  scene.add(shelfBeam);

  // Lower gentle beam falling diagonally across photoframe & laptop corner
  const deskBeam = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.1, 0.85)), beamMat);
  deskBeam.position.set(-0.62, 1.38, -0.28);
  deskBeam.rotation.z = -0.34;
  deskBeam.rotation.y = 0.22;
  scene.add(deskBeam);

  // Floating Golden Dust Motes drifting through the sunlit shelf beam
  const dustCount = 95;
  const dustPos = new Float32Array(dustCount * 3);
  const dustSeeds = new Float32Array(dustCount);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = -1.9 + Math.random() * 3.2;
    dustPos[i * 3 + 1] = 0.9 + Math.random() * 1.75;
    dustPos[i * 3 + 2] = -1.05 + Math.random() * 1.35;
    dustSeeds[i] = Math.random() * Math.PI * 2;
  }
  const dustGeo = trackGeo(new THREE.BufferGeometry());
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = trackMat(new THREE.PointsMaterial({
    map: dustTex,
    color: '#ffd29a',
    size: 0.028,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  }));
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  scene.add(dustPoints);

  // =========================================================================
  // 9. SINGLE-FRAME SUBTLE PARALLAX, FOCUS TRANSITIONS & HOVER RAYCAST
  // =========================================================================
  let activePreset = DESK_PRESETS[0];
  let modalOpen = false;
  let hoveredEntry: InteractiveEntry | null = null;
  let expandedBook: InteractiveEntry | null = null;
  let mouseNormX = 0;
  let mouseNormY = 0;
  let lastRaycast = 0;

  const raycaster = new THREE.Raycaster();

  const onPointerMove = (e: PointerEvent) => {
    const rect = renderer.domElement.getBoundingClientRect();
    _pointer.set(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );
    mouseNormX = _pointer.x;
    mouseNormY = _pointer.y;

    if (modalOpen) return;
    const now = performance.now();
    if (now - lastRaycast > 36) {
      lastRaycast = now;
      raycaster.setFromCamera(_pointer, camera);
      const hits = raycaster.intersectObjects(interactiveMeshes, false);
      const idx = hits.length > 0 ? (hits[0].object.userData.interactiveIndex as number) : -1;
      const next = idx >= 0 ? interactives[idx] : null;
      if (next !== hoveredEntry) {
        hoveredEntry = next;
        renderer.domElement.style.cursor = next ? 'pointer' : 'default';
        if (next && next === expandedBook) {
          callbacks.onHover({
            ...next.payload,
            sublabel: 'Click cover to read · Esc to shelve',
          });
        } else {
          callbacks.onHover(next ? next.payload : null);
        }
      }
    }
  };

  const onClick = (e: MouseEvent) => {
    if (modalOpen) return;
    const rect = renderer.domElement.getBoundingClientRect();
    _pointer.set(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );
    raycaster.setFromCamera(_pointer, camera);
    const hits = raycaster.intersectObjects(interactiveMeshes, false);
    if (hits.length > 0) {
      const idx = hits[0].object.userData.interactiveIndex as number;
      const entry = interactives[idx];
      if (!entry) return;

      // First click on a shelf book pulls it out & expands its 3D front cover in place!
      if (entry.payload.type === 'book') {
        if (expandedBook === entry) {
          // Second click on the expanded cover opens the actual open book to read
          callbacks.onSelect(entry.payload);
        } else {
          expandedBook = entry;
          callbacks.onHover({
            ...entry.payload,
            sublabel: 'Click cover to read · Esc to shelve',
          });
        }
        return;
      }

      // Clicking any non-book object first returns any expanded book to its shelf slot
      expandedBook = null;
      callbacks.onSelect(entry.payload);
    } else if (expandedBook) {
      // Clicking empty wall/desk slides the expanded book back onto the shelf
      expandedBook = null;
      callbacks.onHover(null);
    }
  };

  const onResize = () => {
    const nw = container.clientWidth || window.innerWidth;
    const nh = container.clientHeight || window.innerHeight;
    camera.aspect = nw / nh;
    camera.updateProjectionMatrix();
    renderer.setSize(nw, nh);
  };

  window.addEventListener('pointermove', onPointerMove);
  renderer.domElement.addEventListener('click', onClick);
  window.addEventListener('resize', onResize);

  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }
  callbacks.onReady?.();

  // Live clock refresh every 15s
  const clockInterval = window.setInterval(() => {
    const next = formatCurrentTime();
    if (next !== currentTimeStr) {
      currentTimeStr = next;
      const fresh = createClockTexture(next, maxAniso);
      clockFaceMat.map = fresh;
      clockFaceMat.emissiveMap = fresh;
      clockFaceMat.needsUpdate = true;
      clockTex.dispose();
      clockTex = fresh;
    }
  }, 15000);

  // =========================================================================
  // 10. ANIMATION LOOP (Software-WebGL safe pacing)
  // =========================================================================
  const threeClock = new THREE.Clock();
  let frameId = 0;
  let disposed = false;

  function afterDraw(cb: () => void) {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (!gl || !gl.fenceSync) {
      frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        frameId = window.setTimeout(cb, 80);
      }
    };
    frameId = window.setTimeout(poll, 5);
  }

  function step(dt: number, elapsed: number) {
    beamUniforms.uTime.value = elapsed;

    // Gentle breeze on sheer curtain, candle flame flicker & trailing money plant vines
    curtain.rotation.z = Math.sin(elapsed * 0.5) * 0.01;
    candleFlame.scale.y = 0.9 + Math.sin(elapsed * 9.2) * 0.14 + Math.cos(elapsed * 14.5) * 0.06;
    candleFlame.scale.x = 0.95 + Math.cos(elapsed * 8.1) * 0.08;
    candleFlame.rotation.z = Math.sin(elapsed * 6.4) * 0.1;
    candleLight.intensity = 0.8 + Math.sin(elapsed * 8.5) * 0.12;
    animatedVines.forEach((vg, idx) => {
      vg.rotation.z = Math.sin(elapsed * 0.65 + idx * 0.8) * 0.018;
      vg.rotation.x = Math.cos(elapsed * 0.45 + idx) * 0.008;
    });

    // Floating golden dust motes
    const dAttr = dustGeo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < dustCount; i++) {
      const seed = dustSeeds[i];
      let px = dAttr.getX(i) + Math.sin(elapsed * 0.25 + seed) * 0.0012;
      let py = dAttr.getY(i) + Math.sin(elapsed * 0.35 + seed * 1.4) * 0.0009;
      if (px > 1.5) px = -1.9;
      if (py > 2.65) py = 0.9;
      dAttr.setXYZ(i, px, py, dAttr.getZ(i));
    }
    dAttr.needsUpdate = true;

    // Delicate rising steam above ceramic mug
    const sAttr = steamGeo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < steamCount; i++) {
      const phase = (elapsed * 0.24 + steamOffsets[i]) % 1;
      sAttr.setXYZ(
        i,
        0.84 + Math.sin(phase * 6 + i) * 0.025,
        DESK_Y + 0.13 + phase * 0.28,
        -0.78 + Math.cos(phase * 5 + i) * 0.018
      );
    }
    sAttr.needsUpdate = true;

    // Smooth single-frame parallax camera drift (gently focuses on expanded shelf book cover!)
    if (expandedBook) {
      const bx = THREE.MathUtils.clamp(expandedBook.baseX, -0.35, 0.25);
      _targetPos.set(
        bx + mouseNormX * 0.04,
        SHELF_Y + 0.24 - mouseNormY * 0.02,
        0.58
      );
      _targetLook.set(bx, SHELF_Y + 0.22, SHELF_Z + 0.56);
    } else {
      const parallaxAmp = activePreset.id === 'overview' ? 0.18 : 0.06;
      _targetPos.set(
        activePreset.pos[0] + mouseNormX * parallaxAmp,
        activePreset.pos[1] - mouseNormY * (parallaxAmp * 0.45),
        activePreset.pos[2]
      );
      _targetLook.set(
        activePreset.target[0] + mouseNormX * 0.04,
        activePreset.target[1] - mouseNormY * 0.025,
        activePreset.target[2]
      );
    }

    camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetPos.x, 4.2, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetPos.y, 4.2, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetPos.z, 4.2, dt);

    _currentLook.x = THREE.MathUtils.damp(_currentLook.x, _targetLook.x, 4.5, dt);
    _currentLook.y = THREE.MathUtils.damp(_currentLook.y, _targetLook.y, 4.5, dt);
    _currentLook.z = THREE.MathUtils.damp(_currentLook.z, _targetLook.z, 4.5, dt);
    camera.lookAt(_currentLook);

    // Subtle tactile hover + IN-PLACE 3D BOOK EXPAND facing the viewer!
    for (const item of interactives) {
      const isHovered = item === hoveredEntry;
      const isExpanded = item === expandedBook;

      if (item.payload.type === 'book') {
        const tx = isExpanded ? THREE.MathUtils.clamp(item.baseX, -0.35, 0.25) : item.baseX;
        const ty = isExpanded ? SHELF_Y + 0.22 : item.baseY;
        const tz = isExpanded ? SHELF_Z + 0.56 : item.baseZ + (isHovered ? 0.045 : 0);
        const ry = isExpanded ? -Math.PI / 2 : 0;
        const rx = isExpanded ? -0.04 : 0;
        const sc = isExpanded ? 1.56 : isHovered ? 1.03 : 1.0;

        item.mesh.position.x = THREE.MathUtils.damp(item.mesh.position.x, tx, 7.5, dt);
        item.mesh.position.y = THREE.MathUtils.damp(item.mesh.position.y, ty, 7.5, dt);
        item.mesh.position.z = THREE.MathUtils.damp(item.mesh.position.z, tz, 7.5, dt);
        item.mesh.rotation.y = THREE.MathUtils.damp(item.mesh.rotation.y, ry, 7.5, dt);
        item.mesh.rotation.x = THREE.MathUtils.damp(item.mesh.rotation.x, rx, 7.5, dt);
        const ns = THREE.MathUtils.damp(item.mesh.scale.x, sc, 7.5, dt);
        item.mesh.scale.set(ns, ns, ns);

        const boost = isExpanded ? (isHovered ? 0.14 : 0.06) : isHovered ? 0.34 : 0;
        item.emissiveTargets.forEach((m, i) => {
          m.emissiveIntensity = THREE.MathUtils.damp(m.emissiveIntensity, item.baseEmissive[i] + boost, 11, dt);
        });
      } else {
        if (item.popOnZ) {
          const tz = item.baseZ + (isHovered ? 0.045 : 0);
          item.mesh.position.z = THREE.MathUtils.damp(item.mesh.position.z, tz, 11, dt);
        } else {
          const ty = item.baseY + (isHovered ? 0.022 : 0);
          item.mesh.position.y = THREE.MathUtils.damp(item.mesh.position.y, ty, 11, dt);
        }
        const boost = isHovered ? 0.34 : 0;
        item.emissiveTargets.forEach((m, i) => {
          m.emissiveIntensity = THREE.MathUtils.damp(m.emissiveIntensity, item.baseEmissive[i] + boost, 11, dt);
        });
      }
    }
  }

  function tick() {
    if (disposed) return;
    const dt = Math.min(threeClock.getDelta(), 0.05);
    step(dt, threeClock.elapsedTime);
    renderer.render(scene, camera);
    if (isSoftwareGl) afterDraw(tick);
    else frameId = requestAnimationFrame(tick);
  }

  tick();

  return {
    focusPreset(id: DeskFocusId) {
      expandedBook = null;
      const found = DESK_PRESETS.find((p) => p.id === id);
      if (found) activePreset = found;
    },
    setModalOpen(open: boolean) {
      modalOpen = open;
      if (open) {
        hoveredEntry = null;
        renderer.domElement.style.cursor = 'default';
      }
    },
    retractBook(): boolean {
      if (expandedBook) {
        expandedBook = null;
        callbacks.onHover(null);
        return true;
      }
      return false;
    },
    setSunsetMood(intensity: number) {
      const v = THREE.MathUtils.clamp(intensity, 0.2, 1.15);
      sunLight.intensity = 1.4 + v * 1.4;
      windowBounce.intensity = 2.8 + v * 2.8;
      beamUniforms.uOpacity.value = 0.05 + v * 0.09;
      dustMat.opacity = 0.2 + v * 0.35;
      curtainMat.emissiveIntensity = 0.14 + v * 0.22;
      winGlowMat.opacity = 0.24 + v * 0.32;
      renderer.toneMappingExposure = 0.92 + v * 0.08;
    },
    triggerActive() {
      if (hoveredEntry && !modalOpen) {
        if (hoveredEntry.payload.type === 'book') {
          if (expandedBook === hoveredEntry) {
            callbacks.onSelect(hoveredEntry.payload);
          } else {
            expandedBook = hoveredEntry;
          }
        } else {
          callbacks.onSelect(hoveredEntry.payload);
        }
      }
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      clearInterval(clockInterval);
      window.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('click', onClick);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
