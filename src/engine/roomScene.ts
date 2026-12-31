import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  PORTFOLIO_CONFIG,
  ROOM_STATIONS,
  type BookItem,
  type DestinationAlbum,
  type GameCartridge,
  type InteractiveType,
  type ProjectItem,
  type SimsBuild,
} from '../data/portfolioData';
import {
  createBookSpineTexture,
  createContactShadowTexture,
  createDustSpriteTexture,
  createFramedPhotoTexture,
  createLaptopScreenTexture,
  createLinenTextures,
  createOakFloorTextures,
  createPlasterWallTextures,
  createTvScreenTexture,
  createWalnutTextures,
  createWovenRugTextures,
} from './textures';

export interface InteractivePayload {
  type: InteractiveType;
  label: string;
  sublabel?: string;
  data?: BookItem | DestinationAlbum | ProjectItem[] | GameCartridge[] | SimsBuild[] | { file: string } | { videoId: string; title: string };
}

export interface RoomSceneCallbacks {
  onSelect: (payload: InteractivePayload) => void;
  onHover: (payload: InteractivePayload | null) => void;
  onPlayerMove: (x: number, z: number, yaw: number) => void;
  onReady?: () => void;
}

export interface RoomSceneController {
  goToStation: (stationId: string) => void;
  goToCoords: (x: number, z: number) => void;
  setModalOpen: (open: boolean) => void;
  triggerActive: () => void;
  setSunsetMood: (intensity: number) => void; // 0 = deep twilight, 1 = blazing golden hour
  dispose: () => void;
}

interface InteractiveEntry {
  mesh: THREE.Object3D;
  payload: InteractivePayload;
  worldPos: THREE.Vector3;
  baseY: number;
  baseScale: THREE.Vector3;
  radius: number;
  emissiveTargets: THREE.MeshStandardMaterial[];
  baseEmissive: number[];
}

interface ColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

// Pre-allocated math helpers (zero GC inside animation loop)
const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _pointer = new THREE.Vector2();
const _centerNDC = new THREE.Vector2(0, 0);

const ROOM_HALF = 6.4;
const WALL_H = 4.6;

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

export function createRoomScene(
  container: HTMLElement,
  callbacks: RoomSceneCallbacks
): RoomSceneController {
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
  renderer.toneMappingExposure = 1.06;
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  container.appendChild(renderer.domElement);

  const onContextLost = (e: Event) => {
    e.preventDefault();
  };
  renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);

  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#1d171c');
  scene.fog = new THREE.FogExp2('#241a1d', 0.028);

  // Subtle studio PMREM reflections so brushed brass, glass, & wood sheen read realistically
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.05).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.28;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(58, width / height, 0.1, 80);

  // Tracked disposables
  const geometriesToDispose: THREE.BufferGeometry[] = [];
  const materialsToDispose: THREE.Material[] = [];
  const texturesToDispose: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometriesToDispose.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materialsToDispose.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    texturesToDispose.push(t);
    return t;
  };

  // --- Shared PBR Textures ---
  const floorTex = createOakFloorTextures(maxAniso);
  const plasterTex = createPlasterWallTextures(maxAniso);
  const walnutTex = createWalnutTextures(maxAniso, false);
  const darkWalnutTex = createWalnutTextures(maxAniso, true);
  const rugTex = createWovenRugTextures(maxAniso);
  const linenCream = createLinenTextures('#cfc2b0', maxAniso);
  const linenRust = createLinenTextures('#7d4633', maxAniso);
  const linenSlate = createLinenTextures('#3e4652', maxAniso);
  const contactShadowTex = trackTex(createContactShadowTexture());
  const dustTex = trackTex(createDustSpriteTexture());

  [floorTex, plasterTex, walnutTex, darkWalnutTex, rugTex, linenCream, linenRust, linenSlate].forEach((set) => {
    trackTex(set.map);
    trackTex(set.bumpMap);
    if (set.roughnessMap) trackTex(set.roughnessMap);
  });

  // --- Shared PBR Materials ---
  const matFloor = trackMat(
    new THREE.MeshStandardMaterial({
      map: floorTex.map,
      bumpMap: floorTex.bumpMap,
      bumpScale: 0.025,
      roughnessMap: floorTex.roughnessMap,
      roughness: 0.72,
      metalness: 0.06,
    })
  );

  const matWall = trackMat(
    new THREE.MeshStandardMaterial({
      map: plasterTex.map,
      bumpMap: plasterTex.bumpMap,
      bumpScale: 0.018,
      roughness: 0.92,
      metalness: 0.02,
    })
  );

  const matCeiling = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#2c2321',
      bumpMap: plasterTex.bumpMap,
      bumpScale: 0.012,
      roughness: 0.95,
      metalness: 0.0,
    })
  );

  const matWalnut = trackMat(
    new THREE.MeshStandardMaterial({
      map: walnutTex.map,
      bumpMap: walnutTex.bumpMap,
      bumpScale: 0.014,
      roughness: 0.56,
      metalness: 0.04,
    })
  );

  const matDarkWood = trackMat(
    new THREE.MeshStandardMaterial({
      map: darkWalnutTex.map,
      bumpMap: darkWalnutTex.bumpMap,
      bumpScale: 0.014,
      roughness: 0.48,
      metalness: 0.05,
    })
  );

  const matBrass = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#c99c5b',
      roughness: 0.28,
      metalness: 0.88,
    })
  );

  const matMatteBlack = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#1b1716',
      roughness: 0.45,
      metalness: 0.65,
    })
  );

  const matAluminum = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#a8a29c',
      roughness: 0.26,
      metalness: 0.9,
    })
  );

  const matLinenCream = trackMat(
    new THREE.MeshStandardMaterial({
      map: linenCream.map,
      bumpMap: linenCream.bumpMap,
      bumpScale: 0.015,
      roughness: 0.9,
      metalness: 0.0,
    })
  );

  const matLinenRust = trackMat(
    new THREE.MeshStandardMaterial({
      map: linenRust.map,
      bumpMap: linenRust.bumpMap,
      bumpScale: 0.018,
      roughness: 0.88,
      metalness: 0.0,
    })
  );

  const matLinenSlate = trackMat(
    new THREE.MeshStandardMaterial({
      map: linenSlate.map,
      bumpMap: linenSlate.bumpMap,
      bumpScale: 0.015,
      roughness: 0.92,
      metalness: 0.0,
    })
  );

  const matCeramicCream = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#cab9a3',
      roughness: 0.62,
      metalness: 0.04,
    })
  );

  const matCeramicClay = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#8f4f3c',
      roughness: 0.72,
      metalness: 0.02,
    })
  );

  const matBulbGlow = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#ffe0b2',
      emissive: '#ffab5c',
      emissiveIntensity: 2.1,
      roughness: 0.25,
    })
  );

  const matCurtain = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#a68d7a',
      emissive: '#6e3d24',
      emissiveIntensity: 0.16,
      roughness: 0.94,
      transparent: true,
      opacity: 0.82,
      side: THREE.DoubleSide,
    })
  );

  // Interactive registry & collisions
  const interactives: InteractiveEntry[] = [];
  const colliders: ColliderBox[] = [];
  const interactiveMeshes: THREE.Object3D[] = [];

  function registerInteractive(
    mesh: THREE.Object3D,
    payload: InteractivePayload,
    radius = 4.2
  ): void {
    mesh.updateMatrixWorld(true);
    const worldPos = new THREE.Vector3();
    mesh.getWorldPosition(worldPos);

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
        }
      }
    });

    interactives.push({
      mesh,
      payload,
      worldPos,
      baseY: mesh.position.y,
      baseScale: mesh.scale.clone(),
      radius,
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
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    return mesh;
  }

  function addContactShadow(x: number, z: number, w: number, d: number, opacity = 0.45): void {
    const mat = trackMat(
      new THREE.MeshBasicMaterial({
        map: contactShadowTex,
        transparent: true,
        opacity,
        depthWrite: false,
      })
    );
    const plane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w, d)), mat);
    plane.rotation.x = -Math.PI / 2;
    plane.position.set(x, 0.012, z);
    scene.add(plane);
  }

  // Reusable potted plant builder (varied leaf cluster angles & roughness)
  function buildPottedPlant(scale = 1, potMat: THREE.Material = matCeramicClay): THREE.Group {
    const g = new THREE.Group();
    const pot = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.24 * scale, 0.16 * scale, 0.36 * scale, 16)),
      potMat
    );
    pot.position.y = 0.18 * scale;
    pot.castShadow = true;
    pot.receiveShadow = true;
    g.add(pot);

    const rim = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.235 * scale, 0.022 * scale, 8, 20)),
      potMat
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.355 * scale;
    g.add(rim);

    const soil = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.21 * scale, 0.21 * scale, 0.04 * scale, 12)),
      trackMat(new THREE.MeshStandardMaterial({ color: '#241a14', roughness: 1 }))
    );
    soil.position.y = 0.34 * scale;
    g.add(soil);

    const leafColors = ['#2d3f2c', '#3c5238', '#485d3d', '#283629'];
    const leafGeo = trackGeo(new THREE.SphereGeometry(0.14 * scale, 10, 8));
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const dist = (0.08 + (i % 3) * 0.065) * scale;
      const h = (0.48 + (i % 4) * 0.11) * scale;
      const stem = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.012 * scale, 0.018 * scale, h - 0.3 * scale, 6)),
        trackMat(new THREE.MeshStandardMaterial({ color: '#2b3a26', roughness: 0.9 }))
      );
      stem.position.set(Math.cos(ang) * dist * 0.55, 0.32 * scale + (h - 0.3 * scale) * 0.45, Math.sin(ang) * dist * 0.55);
      stem.rotation.z = -Math.cos(ang) * 0.28;
      stem.rotation.x = Math.sin(ang) * 0.28;
      g.add(stem);

      const leafMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: leafColors[i % leafColors.length],
          roughness: 0.65,
          metalness: 0.02,
        })
      );
      const leaf = new THREE.Mesh(leafGeo, leafMat);
      leaf.scale.set(1.45, 0.2, 0.95);
      leaf.position.set(Math.cos(ang) * dist * 1.15, h, Math.sin(ang) * dist * 1.15);
      leaf.rotation.y = -ang;
      leaf.rotation.z = 0.25 - (i % 2) * 0.35;
      leaf.castShadow = true;
      g.add(leaf);
    }
    return g;
  }

  // =========================================================================
  // 1. ARCHITECTURAL ROOM SHELL, WAINSCOTING & CEILING BEAMS
  // =========================================================================
  // Floor
  const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(ROOM_HALF * 2, ROOM_HALF * 2)), matFloor);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // Ceiling
  const ceiling = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(ROOM_HALF * 2, ROOM_HALF * 2)), matCeiling);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = WALL_H;
  scene.add(ceiling);

  // Exposed Walnut Ceiling Timber Beams (architectural depth)
  for (let bx = -4.8; bx <= 4.8; bx += 2.4) {
    const beam = addBox(0.22, 0.26, ROOM_HALF * 2, matDarkWood, false, true);
    beam.position.set(bx, WALL_H - 0.13, 0);
    scene.add(beam);
  }

  // Solid Walls (North, South, East)
  const northWall = addBox(ROOM_HALF * 2 + 0.4, WALL_H, 0.2, matWall, true, true);
  northWall.position.set(0, WALL_H / 2, -ROOM_HALF - 0.1);
  scene.add(northWall);

  const southWall = addBox(ROOM_HALF * 2 + 0.4, WALL_H, 0.2, matWall, true, true);
  southWall.position.set(0, WALL_H / 2, ROOM_HALF + 0.1);
  scene.add(southWall);

  const eastWall = addBox(0.2, WALL_H, ROOM_HALF * 2 + 0.4, matWall, true, true);
  eastWall.position.set(ROOM_HALF + 0.1, WALL_H / 2, 0);
  scene.add(eastWall);

  // West Wall (X = -6.4) WITH REAL WINDOW OPENING: Z in [-3.4, +1.0], Y in [0.72, 3.92]
  const winZMin = -3.4;
  const winZMax = 1.0;
  const winYMin = 0.72;
  const winYMax = 3.92;
  const winWidth = winZMax - winZMin; // 4.4
  const winHeight = winYMax - winYMin; // 3.2
  const winCenterZ = (winZMin + winZMax) / 2; // -1.2
  const winCenterY = (winYMin + winYMax) / 2; // 2.32
  const wallThick = 0.34;

  // North jamb segment (Z: -6.5 to -3.4)
  const jambNorthLen = winZMin - (-ROOM_HALF - 0.1);
  const wJambN = addBox(wallThick, WALL_H, jambNorthLen, matWall, true, true);
  wJambN.position.set(-ROOM_HALF - wallThick / 2, WALL_H / 2, -ROOM_HALF - 0.1 + jambNorthLen / 2);
  scene.add(wJambN);

  // South jamb segment (Z: 1.0 to 6.5)
  const jambSouthLen = ROOM_HALF + 0.1 - winZMax;
  const wJambS = addBox(wallThick, WALL_H, jambSouthLen, matWall, true, true);
  wJambS.position.set(-ROOM_HALF - wallThick / 2, WALL_H / 2, winZMax + jambSouthLen / 2);
  scene.add(wJambS);

  // Apron wall under window (Y: 0 to 0.72)
  const wApron = addBox(wallThick, winYMin, winWidth, matWall, true, true);
  wApron.position.set(-ROOM_HALF - wallThick / 2, winYMin / 2, winCenterZ);
  scene.add(wApron);

  // Header wall above window (Y: 3.92 to 4.6)
  const headH = WALL_H - winYMax;
  const wHeader = addBox(wallThick, headH, winWidth, matWall, true, true);
  wHeader.position.set(-ROOM_HALF - wallThick / 2, winYMax + headH / 2, winCenterZ);
  scene.add(wHeader);

  // Architectural Walnut Window Sill & Slim Steel Mullions (casts real golden shadows!)
  const sill = addBox(0.56, 0.09, winWidth + 0.36, matDarkWood, true, true);
  sill.position.set(-ROOM_HALF - 0.04, winYMin - 0.02, winCenterZ);
  scene.add(sill);

  const frameTop = addBox(0.14, 0.1, winWidth + 0.12, matMatteBlack, true, false);
  frameTop.position.set(-ROOM_HALF - 0.14, winYMax - 0.03, winCenterZ);
  scene.add(frameTop);

  // Vertical mullions (divide window into 3 generous architectural panes)
  [-1.2 - 2.2, -1.2 - 0.73, -1.2 + 0.73, -1.2 + 2.2].forEach((mz) => {
    const mullion = addBox(0.08, winHeight, 0.075, matMatteBlack, true, false);
    mullion.position.set(-ROOM_HALF - 0.14, winCenterY, mz);
    scene.add(mullion);
  });

  // Horizontal transom bar
  const transom = addBox(0.07, 0.075, winWidth, matMatteBlack, true, false);
  transom.position.set(-ROOM_HALF - 0.14, winYMin + winHeight * 0.62, winCenterZ);
  scene.add(transom);

  // Flowing sheer linen curtains framing the window
  const curtainGeo = trackGeo(new THREE.PlaneGeometry(1.05, 4.05, 8, 12));
  const cPos = curtainGeo.attributes.position;
  for (let i = 0; i < cPos.count; i++) {
    const px = cPos.getX(i);
    cPos.setZ(i, Math.sin(px * 9) * 0.08);
  }
  curtainGeo.computeVertexNormals();

  const curtainN = new THREE.Mesh(curtainGeo, matCurtain);
  curtainN.rotation.y = Math.PI / 2;
  curtainN.position.set(-ROOM_HALF + 0.22, 2.04, winZMin - 0.15);
  scene.add(curtainN);

  const curtainS = new THREE.Mesh(curtainGeo, matCurtain);
  curtainS.rotation.y = Math.PI / 2;
  curtainS.position.set(-ROOM_HALF + 0.22, 2.04, winZMax + 0.15);
  scene.add(curtainS);

  // Brass Curtain Rod
  const rod = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.025, 0.025, winWidth + 1.5, 10)),
    matBrass
  );
  rod.rotation.x = Math.PI / 2;
  rod.position.set(-ROOM_HALF + 0.22, 4.12, winCenterZ);
  scene.add(rod);

  // Lower dark walnut baseboard molding along North, South & East walls
  const baseN = addBox(ROOM_HALF * 2, 0.24, 0.08, matDarkWood, false, true);
  baseN.position.set(0, 0.12, -ROOM_HALF + 0.04);
  scene.add(baseN);

  const baseS = addBox(ROOM_HALF * 2, 0.24, 0.08, matDarkWood, false, true);
  baseS.position.set(0, 0.12, ROOM_HALF - 0.04);
  scene.add(baseS);

  const baseE = addBox(0.08, 0.24, ROOM_HALF * 2, matDarkWood, false, true);
  baseE.position.set(ROOM_HALF - 0.04, 0.12, 0);
  scene.add(baseE);

  // Wainscoting chair rail along North, South, East walls
  const railN = addBox(ROOM_HALF * 2, 0.07, 0.07, matDarkWood, false, true);
  railN.position.set(0, 1.02, -ROOM_HALF + 0.035);
  scene.add(railN);

  const railE = addBox(0.07, 0.07, ROOM_HALF * 2, matDarkWood, false, true);
  railE.position.set(ROOM_HALF - 0.035, 1.02, 0);
  scene.add(railE);

  // Window interactive anchor (subtle view-horizon trigger on sill)
  const winHit = addBox(0.3, 2.2, 2.4, trackMat(new THREE.MeshBasicMaterial({ visible: false })), false, false);
  winHit.position.set(-ROOM_HALF + 0.05, 2.1, winCenterZ);
  scene.add(winHit);

  // =========================================================================
  // 2. EXTERIOR SUNSET SKY DOME, SUN DISC & DISTANT RIDGELINE
  // =========================================================================
  const skyUniforms = {
    uIntensity: { value: 1.0 },
    uTime: { value: 0.0 },
  };
  const skyMat = trackMat(
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: skyUniforms,
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        varying vec3 vWorldPos;
        uniform float uIntensity;
        uniform float uTime;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }

        void main() {
          vec3 dir = normalize(vWorldPos);
          float elev = clamp(dir.y, -0.25, 1.0);

          vec3 zenith = vec3(0.08, 0.09, 0.19);
          vec3 midSky = mix(vec3(0.24, 0.14, 0.24), vec3(0.39, 0.20, 0.27), uIntensity);
          vec3 horizon = mix(vec3(0.45, 0.22, 0.18), vec3(0.92, 0.44, 0.22), uIntensity);
          vec3 glowLow = mix(vec3(0.65, 0.36, 0.20), vec3(1.0, 0.74, 0.40), uIntensity);

          vec3 col = mix(horizon, midSky, smoothstep(0.0, 0.28, elev));
          col = mix(col, zenith, smoothstep(0.2, 0.78, elev));
          col = mix(col, glowLow, smoothstep(0.18, -0.02, elev) * 0.85);

          // Low sunset sun aligned outside the West window (-X)
          vec3 sunDir = normalize(vec3(-0.96, 0.14, -0.08));
          float sunDot = max(dot(dir, sunDir), 0.0);
          float halo = pow(sunDot, 12.0) * 0.55 * uIntensity;
          float disc = smoothstep(0.9965, 0.9985, sunDot) * 2.4 * uIntensity;
          col += vec3(1.0, 0.58, 0.26) * halo;
          col += vec3(1.0, 0.88, 0.66) * disc;

          // Subtle soft cloud bands near horizon
          float band = sin(dir.z * 9.0 + uTime * 0.05) * sin(dir.y * 28.0);
          float cloudMask = smoothstep(0.02, 0.14, elev) * smoothstep(0.45, 0.16, elev);
          col += vec3(1.0, 0.62, 0.36) * max(band, 0.0) * cloudMask * 0.14 * uIntensity;

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    })
  );
  const skyDome = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(52, 32, 20)), skyMat);
  scene.add(skyDome);

  // Exterior distant layered hills visible through the sunset window
  const hillMatFar = trackMat(new THREE.MeshBasicMaterial({ color: '#3b242a' }));
  const hillMatNear = trackMat(new THREE.MeshBasicMaterial({ color: '#1b1416' }));

  const hillFarShape = new THREE.Shape();
  hillFarShape.moveTo(-26, -8);
  hillFarShape.lineTo(-26, 2.2);
  hillFarShape.quadraticCurveTo(-15, 6.2, -6, 2.6);
  hillFarShape.quadraticCurveTo(3, 5.6, 13, 2.0);
  hillFarShape.quadraticCurveTo(21, 5.2, 26, 1.8);
  hillFarShape.lineTo(26, -8);
  hillFarShape.closePath();
  const hillFar = new THREE.Mesh(trackGeo(new THREE.ShapeGeometry(hillFarShape)), hillMatFar);
  hillFar.rotation.y = Math.PI / 2;
  hillFar.position.set(-28, 0.2, -2);
  scene.add(hillFar);

  const hillNearShape = new THREE.Shape();
  hillNearShape.moveTo(-20, -8);
  hillNearShape.lineTo(-20, 0.8);
  hillNearShape.quadraticCurveTo(-10, 3.0, -2, 0.6);
  hillNearShape.quadraticCurveTo(6, 2.8, 16, 0.4);
  hillNearShape.lineTo(20, 0.9);
  hillNearShape.lineTo(20, -8);
  hillNearShape.closePath();
  const hillNear = new THREE.Mesh(trackGeo(new THREE.ShapeGeometry(hillNearShape)), hillMatNear);
  hillNear.rotation.y = Math.PI / 2;
  hillNear.position.set(-16, -0.2, -1);
  scene.add(hillNear);

  // Exterior subtle balcony tree silhouettes outside window
  const extTreeMat = trackMat(new THREE.MeshBasicMaterial({ color: '#141010' }));
  [[-10.5, -3.5, 2.8], [-11.5, 1.2, 3.3], [-9.2, 2.8, 2.1]].forEach(([tx, tz, th]) => {
    const trunk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.16, th, 6)), extTreeMat);
    trunk.position.set(tx, th / 2 - 0.8, tz);
    scene.add(trunk);
    const crown = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1.15, 10, 8)), extTreeMat);
    crown.scale.set(1.2, 0.9, 1.4);
    crown.position.set(tx, th - 0.2, tz);
    scene.add(crown);
  });

  // =========================================================================
  // 3. VOLUMETRIC GOLDEN SUNBEAMS & DRIFTING DUST MOTES
  // =========================================================================
  const rayUniforms = {
    uOpacity: { value: 0.17 },
    uTime: { value: 0 },
  };
  const rayMat = trackMat(
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: rayUniforms,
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
          // Top edge (window) = vUv.y = 1.0, floor fade = 0.0
          float along = smoothstep(0.0, 0.42, vUv.y) * smoothstep(1.0, 0.85, vUv.y);
          float across = smoothstep(0.0, 0.25, vUv.x) * smoothstep(1.0, 0.75, vUv.x);
          float streak = 0.72 + 0.28 * sin(vUv.x * 18.0 + uTime * 0.22);
          float a = along * across * streak * uOpacity;
          vec3 col = mix(vec3(0.95, 0.48, 0.22), vec3(1.0, 0.80, 0.48), vUv.y);
          gl_FragColor = vec4(col, a);
        }
      `,
    })
  );

  // 3 parallel sun shafts angling from the 3 window panes across the oak floor
  const shaftZs = [-2.55, -1.2, 0.15];
  shaftZs.forEach((sz, idx) => {
    const beamGeo = trackGeo(new THREE.PlaneGeometry(1.25, 7.6));
    const beam = new THREE.Mesh(beamGeo, rayMat);
    beam.position.set(-2.95, 1.82, sz + 0.38);
    // Tilt diagonally down toward East-South floor
    beam.rotation.order = 'YXZ';
    beam.rotation.y = Math.PI / 2 - 0.16;
    beam.rotation.x = -1.08;
    // Slight varied spread
    beam.rotation.z = (idx - 1) * 0.04;
    scene.add(beam);
  });

  // Floating Golden Dust Motes inside the sunlit volume
  const dustCount = 180;
  const dustPositions = new Float32Array(dustCount * 3);
  const dustSeeds = new Float32Array(dustCount);
  for (let i = 0; i < dustCount; i++) {
    dustPositions[i * 3] = -5.8 + Math.random() * 8.4;
    dustPositions[i * 3 + 1] = 0.35 + Math.random() * 3.55;
    dustPositions[i * 3 + 2] = -3.8 + Math.random() * 6.2;
    dustSeeds[i] = Math.random() * Math.PI * 2;
  }
  const dustGeo = trackGeo(new THREE.BufferGeometry());
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
  const dustMat = trackMat(
    new THREE.PointsMaterial({
      map: dustTex,
      color: '#ffd29a',
      size: 0.065,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  scene.add(dustPoints);

  // =========================================================================
  // 4. LIGHTING RIG: GOLDEN SUNSET KEY + TWILIGHT FILL + PRACTICAL LAMPS
  // =========================================================================
  const hemiLight = new THREE.HemisphereLight('#6f7ea8', '#3c2519', 0.62);
  scene.add(hemiLight);

  // Low-angle blazing sunset sun streaming straight through the West window
  const sunLight = new THREE.DirectionalLight('#ff9d52', 3.4);
  sunLight.position.set(-14, 4.9, -2.0);
  sunLight.target.position.set(2.4, 0.2, 0.2);
  sunLight.castShadow = !isSoftwareGl;
  sunLight.shadow.mapSize.width = 2048;
  sunLight.shadow.mapSize.height = 2048;
  sunLight.shadow.camera.near = 1.5;
  sunLight.shadow.camera.far = 28;
  sunLight.shadow.camera.left = -7.5;
  sunLight.shadow.camera.right = 7.5;
  sunLight.shadow.camera.top = 6.5;
  sunLight.shadow.camera.bottom = -6.5;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.025;
  scene.add(sunLight);
  scene.add(sunLight.target);

  // Warm sunset window bounce spilling softly into the room
  const windowBounce = new THREE.PointLight('#ff9f5a', 14.5, 16, 1.5);
  windowBounce.position.set(-4.8, 2.35, -1.2);
  scene.add(windowBounce);

  // Subtle practical warm lights
  const bedLampLight = new THREE.PointLight('#ffb770', 5.2, 6.5, 1.8);
  bedLampLight.position.set(-5.6, 1.38, -2.8);
  scene.add(bedLampLight);

  const deskLampLight = new THREE.PointLight('#ffc884', 6.4, 6.8, 1.7);
  deskLampLight.position.set(-5.15, 1.58, 2.05);
  scene.add(deskLampLight);

  const floorLampLight = new THREE.PointLight('#ffba73', 6.2, 8.0, 1.7);
  floorLampLight.position.set(1.5, 2.25, 4.25);
  scene.add(floorLampLight);

  const galleryLight = new THREE.PointLight('#ffd096', 5.8, 8.5, 1.7);
  galleryLight.position.set(5.1, 3.05, -1.8);
  scene.add(galleryLight);

  // =========================================================================
  // 5. CENTER WOVEN WOOL RUG
  // =========================================================================
  const rugMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: rugTex.map,
      bumpMap: rugTex.bumpMap,
      bumpScale: 0.025,
      roughness: 0.96,
      metalness: 0.0,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const rug = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.6, 0.03, 4.4)), rugMat);
  rug.position.set(0.35, 0.016, 0.55);
  rug.receiveShadow = true;
  scene.add(rug);

  // =========================================================================
  // 6. BED, NIGHTSTAND, GLOBE LAMP & INTERACTIVE JOURNAL (NW Corner)
  // =========================================================================
  const bedGroup = new THREE.Group();
  bedGroup.position.set(-4.3, 0, -4.85);
  scene.add(bedGroup);
  colliders.push({ minX: -6.2, maxX: -2.4, minZ: -6.25, maxZ: -3.2 });
  addContactShadow(-4.3, -4.85, 3.8, 3.0, 0.55);

  // Walnut slatted bed frame & tapered legs
  const bedFrame = addBox(3.1, 0.24, 2.4, matWalnut);
  bedFrame.position.set(0, 0.34, 0);
  bedGroup.add(bedFrame);

  [[-1.4, -1.05], [1.4, -1.05], [-1.4, 1.05], [1.4, 1.05]].forEach(([lx, lz]) => {
    const leg = addBox(0.11, 0.26, 0.11, matDarkWood);
    leg.position.set(lx, 0.13, lz);
    bedGroup.add(leg);
  });

  // Upholstered headboard resting against West wall
  const headboardFrame = addBox(0.16, 1.25, 2.48, matWalnut);
  headboardFrame.position.set(-1.54, 0.92, 0);
  bedGroup.add(headboardFrame);
  const headboardPad = addBox(0.12, 0.98, 2.28, matLinenSlate);
  headboardPad.position.set(-1.42, 0.92, 0);
  bedGroup.add(headboardPad);

  // Mattress & crisp cream linen duvet + rust throw blanket
  const mattress = addBox(2.9, 0.28, 2.22, matLinenCream);
  mattress.position.set(0, 0.58, 0);
  bedGroup.add(mattress);

  const duvet = addBox(2.12, 0.14, 2.28, matLinenCream);
  duvet.position.set(0.38, 0.72, 0);
  bedGroup.add(duvet);

  const rustThrow = addBox(0.86, 0.16, 2.31, matLinenRust);
  rustThrow.position.set(0.95, 0.74, 0);
  bedGroup.add(rustThrow);

  // Twin plump pillows
  [-0.58, 0.58].forEach((pz, i) => {
    const p = addBox(0.58, 0.18, 0.88, i === 0 ? matLinenSlate : matLinenCream);
    p.position.set(-1.05, 0.8, pz);
    p.rotation.z = -0.22;
    bedGroup.add(p);
  });

  // Walnut Nightstand beside bed + glowing frosted globe lamp
  const ns = addBox(0.68, 0.62, 0.62, matWalnut);
  ns.position.set(-1.26, 0.31, 1.72);
  bedGroup.add(ns);
  const nsDrawer = addBox(0.04, 0.22, 0.52, matDarkWood);
  nsDrawer.position.set(-0.91, 0.44, 1.72);
  bedGroup.add(nsDrawer);
  const nsPull = addBox(0.05, 0.03, 0.12, matBrass);
  nsPull.position.set(-0.88, 0.44, 1.72);
  bedGroup.add(nsPull);

  // Brass & frosted globe lamp on nightstand
  const lampBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 0.06, 16)), matBrass);
  lampBase.position.set(-1.32, 0.65, 1.72);
  bedGroup.add(lampBase);
  const lampStem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.28, 10)), matBrass);
  lampStem.position.set(-1.32, 0.79, 1.72);
  bedGroup.add(lampStem);
  const lampGlobe = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.15, 16, 14)), matBulbGlow);
  lampGlobe.position.set(-1.32, 1.0, 1.72);
  bedGroup.add(lampGlobe);

  // INTERACTIVE JOURNAL resting on the bed linen
  const journalGroup = new THREE.Group();
  journalGroup.position.set(0.32, 0.82, 0.35);
  journalGroup.rotation.y = 0.28;
  bedGroup.add(journalGroup);

  const jLeather = trackMat(new THREE.MeshStandardMaterial({ color: '#4d2a23', roughness: 0.58, metalness: 0.05 }));
  const jCover = addBox(0.54, 0.055, 0.72, jLeather);
  journalGroup.add(jCover);
  const jPages = addBox(0.49, 0.045, 0.68, matLinenCream);
  jPages.position.set(0.025, 0.0, 0);
  journalGroup.add(jPages);
  const jStrap = addBox(0.04, 0.062, 0.72, matBrass);
  jStrap.position.set(0.18, 0, 0);
  journalGroup.add(jStrap);
  const jBookmark = addBox(0.025, 0.012, 0.24, matLinenRust);
  jBookmark.position.set(0.06, -0.022, 0.44);
  journalGroup.add(jBookmark);

  registerInteractive(
    journalGroup,
    {
      type: 'journal',
      label: 'Personal Journal',
      sublabel: 'Evening notes & reflections',
      data: { file: PORTFOLIO_CONFIG.journalHtmlFile },
    },
    4.6
  );

  // =========================================================================
  // 7. 3-TIER WALNUT BOOKSHELF & 10 INTERACTIVE CLOTH-BOUND BOOKS (North Wall)
  // =========================================================================
  const shelfGroup = new THREE.Group();
  shelfGroup.position.set(0.25, 0, -5.85);
  scene.add(shelfGroup);
  colliders.push({ minX: -1.45, maxX: 1.95, minZ: -6.38, maxZ: -5.3 });
  addContactShadow(0.25, -5.85, 3.6, 1.2, 0.52);

  const sW = 3.1;
  const sH = 3.25;
  const sD = 0.58;

  // Solid backboard & vertical sides
  const sBack = addBox(sW, sH, 0.05, matDarkWood);
  sBack.position.set(0, sH / 2, -sD / 2 + 0.025);
  shelfGroup.add(sBack);

  [-sW / 2 + 0.045, sW / 2 - 0.045].forEach((sx) => {
    const side = addBox(0.09, sH, sD, matWalnut);
    side.position.set(sx, sH / 2, 0);
    shelfGroup.add(side);
  });

  // 4 horizontal shelves creating 3 tiers
  const tierHeights = [0.22, 1.12, 2.02, 2.94];
  tierHeights.forEach((ty) => {
    const board = addBox(sW, 0.075, sD, matWalnut);
    board.position.set(0, ty, 0);
    shelfGroup.add(board);
  });

  // Top decorative ceramics & potted plant on bookshelf crown
  const topPlant = buildPottedPlant(0.75, matCeramicClay);
  topPlant.position.set(-1.12, 2.98, 0.04);
  shelfGroup.add(topPlant);

  const ceramicVase = new THREE.Mesh(
    trackGeo(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.08, 0),
          new THREE.Vector2(0.14, 0.14),
          new THREE.Vector2(0.12, 0.28),
          new THREE.Vector2(0.055, 0.42),
          new THREE.Vector2(0.07, 0.48),
        ],
        18
      )
    ),
    matCeramicCream
  );
  ceramicVase.position.set(0.95, 2.98, 0.02);
  ceramicVase.castShadow = true;
  shelfGroup.add(ceramicVase);

  const brassOrb = new THREE.Mesh(trackGeo(new THREE.TorusKnotGeometry(0.11, 0.025, 48, 8)), matBrass);
  brassOrb.position.set(0.15, 3.16, 0.02);
  shelfGroup.add(brassOrb);

  // Brass bookends & small accents inside shelves
  const bookShelfYs = [2.06, 1.16, 0.26];
  const shelfCursors = [-1.25, -1.25, -1.25];
  const shelfPlantSmall = buildPottedPlant(0.55, matCeramicCream);
  shelfPlantSmall.position.set(1.12, 1.16, 0.06);
  shelfGroup.add(shelfPlantSmall);

  // Subtle stacked monographs on right end of bottom tier
  ['#4e3e33', '#363b42', '#6a3d33'].forEach((col, i) => {
    const flatBook = addBox(0.68, 0.075, 0.42, trackMat(new THREE.MeshStandardMaterial({ color: col, roughness: 0.8 })));
    flatBook.position.set(0.98, 0.295 + i * 0.078, 0.02);
    flatBook.rotation.y = (i - 1) * 0.08;
    shelfGroup.add(flatBook);
  });

  // Render all 10 interactive cloth-bound books
  PORTFOLIO_CONFIG.books.forEach((book, idx) => {
    const sIdx = book.shelf;
    const bW = 0.21;
    const bH = 0.64 + (idx % 3) * 0.045;
    const bD = 0.39;

    const spineTex = trackTex(createBookSpineTexture(book, maxAniso));
    const coverMat = trackMat(new THREE.MeshStandardMaterial({ color: book.spineColor, roughness: 0.82 }));
    const pageMat = trackMat(new THREE.MeshStandardMaterial({ color: '#ddd1bc', roughness: 0.92 }));
    const spineMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: spineTex,
        roughness: 0.72,
        emissive: '#e09850',
        emissiveIntensity: 0.0,
      })
    );

    const mesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(bW, bH, bD)),
      [coverMat, coverMat, pageMat, pageMat, spineMat, pageMat]
    );
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.position.set(shelfCursors[sIdx] + bW / 2, bookShelfYs[sIdx] + bH / 2, 0.06);
    shelfCursors[sIdx] += bW + 0.065;
    shelfGroup.add(mesh);

    registerInteractive(
      mesh,
      {
        type: 'book',
        label: book.title,
        sublabel: `${book.category} · ${book.readTime}`,
        data: book,
      },
      4.4
    );
  });

  // Small brass picture frame on top tier right
  const miniFrame = addBox(0.32, 0.42, 0.04, matBrass);
  miniFrame.position.set(1.12, 2.27, 0.05);
  miniFrame.rotation.y = -0.32;
  shelfGroup.add(miniFrame);

  // =========================================================================
  // 8. WORKDESK, CHAIR, ARCHITECT LAMP, LAPTOP & R36S CONSOLE (SW Corner)
  // =========================================================================
  const deskGroup = new THREE.Group();
  deskGroup.position.set(-5.05, 0, 2.95);
  deskGroup.rotation.y = Math.PI / 2; // Facing East (+X) into the room
  scene.add(deskGroup);
  colliders.push({ minX: -6.15, maxX: -4.05, minZ: 1.0, maxZ: 4.9 });
  addContactShadow(-5.05, 2.95, 2.2, 3.8, 0.52);

  // Walnut tabletop with chamfered feel
  const deskTop = addBox(3.1, 0.09, 1.38, matWalnut);
  deskTop.position.set(0, 0.92, 0);
  deskGroup.add(deskTop);

  // Dark leather desk mat
  const deskMat = addBox(1.85, 0.015, 0.82, trackMat(new THREE.MeshStandardMaterial({ color: '#211917', roughness: 0.78 })));
  deskMat.position.set(-0.1, 0.972, 0.06);
  deskGroup.add(deskMat);

  // Steel hairline A-frame legs
  [[-1.36, -0.54], [1.36, -0.54], [-1.36, 0.54], [1.36, 0.54]].forEach(([lx, lz]) => {
    const leg = addBox(0.075, 0.9, 0.075, matMatteBlack);
    leg.position.set(lx, 0.45, lz);
    deskGroup.add(leg);
  });

  // Modesty crossbar
  const crossbar = addBox(2.72, 0.06, 0.06, matMatteBlack);
  crossbar.position.set(0, 0.34, -0.46);
  deskGroup.add(crossbar);

  // Sculpted Mid-Century Desk Chair
  const chair = new THREE.Group();
  chair.position.set(-0.08, 0, 0.96);
  deskGroup.add(chair);
  const cSeat = addBox(0.68, 0.08, 0.64, matLinenRust);
  cSeat.position.y = 0.56;
  chair.add(cSeat);
  const cBack = addBox(0.68, 0.56, 0.08, matLinenRust);
  cBack.position.set(0, 0.86, 0.28);
  cBack.rotation.x = 0.14;
  chair.add(cBack);
  const cPost = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 0.44, 12)), matMatteBlack);
  cPost.position.y = 0.3;
  chair.add(cPost);
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const leg = addBox(0.36, 0.035, 0.045, matMatteBlack);
    leg.position.set(Math.cos(ang) * 0.18, 0.08, Math.sin(ang) * 0.18);
    leg.rotation.y = -ang;
    chair.add(leg);
  }

  // Brass Architect Desk Lamp (right corner of desk)
  const dlBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.16, 0.045, 16)), matBrass);
  dlBase.position.set(-1.12, 0.99, -0.34);
  deskGroup.add(dlBase);
  const dlArm1 = addBox(0.035, 0.52, 0.035, matBrass);
  dlArm1.position.set(-1.05, 1.24, -0.32);
  dlArm1.rotation.z = -0.22;
  deskGroup.add(dlArm1);
  const dlArm2 = addBox(0.03, 0.44, 0.03, matBrass);
  dlArm2.position.set(-0.84, 1.56, -0.22);
  dlArm2.rotation.z = -0.95;
  deskGroup.add(dlArm2);
  const dlShade = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.16, 0.18, 16, 1, true)), matMatteBlack);
  dlShade.position.set(-0.68, 1.58, -0.14);
  dlShade.rotation.z = 0.35;
  deskGroup.add(dlShade);
  const dlBulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.055, 10, 10)), matBulbGlow);
  dlBulb.position.set(-0.69, 1.53, -0.14);
  deskGroup.add(dlBulb);

  // Ceramic espresso mug on desk
  const mug = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.05, 0.12, 14)), matCeramicCream);
  mug.position.set(-0.88, 1.03, 0.25);
  mug.castShadow = true;
  deskGroup.add(mug);

  // Small stacked notebooks on right edge
  ['#363e4a', '#7c4e38'].forEach((c, i) => {
    const nb = addBox(0.42, 0.045, 0.56, trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 })));
    nb.position.set(1.06, 0.99 + i * 0.046, -0.22);
    nb.rotation.y = i * 0.18 - 0.12;
    deskGroup.add(nb);
  });

  // INTERACTIVE BRUSHED ALUMINUM LAPTOP (Windows 11 Projects)
  const laptopGroup = new THREE.Group();
  laptopGroup.position.set(-0.18, 0.98, -0.02);
  deskGroup.add(laptopGroup);

  const lBase = addBox(0.86, 0.032, 0.58, matAluminum);
  lBase.position.y = 0.016;
  laptopGroup.add(lBase);

  const lKeys = addBox(0.74, 0.012, 0.32, matMatteBlack);
  lKeys.position.set(0, 0.034, -0.04);
  laptopGroup.add(lKeys);

  const lLid = addBox(0.86, 0.54, 0.026, matAluminum);
  lLid.position.set(0, 0.29, -0.29);
  lLid.rotation.x = -0.2;
  laptopGroup.add(lLid);

  const laptopTex = trackTex(createLaptopScreenTexture(maxAniso));
  const lScreen = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.79, 0.48)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: laptopTex,
        emissiveMap: laptopTex,
        emissive: '#ffffff',
        emissiveIntensity: 0.65,
        roughness: 0.18,
      })
    )
  );
  lScreen.position.set(0, 0.29, -0.273);
  lScreen.rotation.x = -0.2;
  laptopGroup.add(lScreen);

  registerInteractive(
    laptopGroup,
    {
      type: 'laptop',
      label: 'Studio Laptop',
      sublabel: 'Hardware & Edge AI projects',
      data: PORTFOLIO_CONFIG.projects,
    },
    4.6
  );

  // INTERACTIVE R36S HANDHELD CONSOLE (Phaser 3 Retro Games)
  const r36sGroup = new THREE.Group();
  r36sGroup.position.set(0.62, 1.0, 0.14);
  r36sGroup.rotation.y = -0.26;
  deskGroup.add(r36sGroup);

  const rBodyMat = trackMat(new THREE.MeshStandardMaterial({ color: '#39323f', roughness: 0.44, metalness: 0.12 }));
  const rBody = addBox(0.28, 0.055, 0.42, rBodyMat);
  r36sGroup.add(rBody);

  const rScreen = addBox(
    0.22,
    0.058,
    0.19,
    trackMat(
      new THREE.MeshStandardMaterial({
        color: '#17141f',
        emissive: '#c4864b',
        emissiveIntensity: 0.25,
        roughness: 0.16,
      })
    )
  );
  rScreen.position.set(0, 0.004, -0.09);
  r36sGroup.add(rScreen);

  const rDpad = addBox(0.065, 0.062, 0.065, matMatteBlack);
  rDpad.position.set(-0.072, 0.006, 0.095);
  r36sGroup.add(rDpad);

  const rBtns = addBox(0.065, 0.062, 0.065, matLinenRust);
  rBtns.position.set(0.072, 0.006, 0.095);
  r36sGroup.add(rBtns);

  registerInteractive(
    r36sGroup,
    {
      type: 'r36s',
      label: 'R36S Game Console',
      sublabel: '5 playable Phaser cartridges',
      data: PORTFOLIO_CONFIG.games,
    },
    4.6
  );

  // =========================================================================
  // 9. CURATED TRAVEL GALLERY WALL (East Wall — 9 Framed Works + Brass Sconces)
  // =========================================================================
  const galleryGroup = new THREE.Group();
  galleryGroup.position.set(ROOM_HALF - 0.06, 0, -1.8);
  galleryGroup.rotation.y = -Math.PI / 2;
  scene.add(galleryGroup);

  // 3x3 salon layout
  const gCols = [-2.05, 0, 2.05];
  const gRows = [3.12, 2.08, 1.06];

  PORTFOLIO_CONFIG.destinations.forEach((dest, i) => {
    const col = gCols[i % 3];
    const row = gRows[Math.floor(i / 3)];
    const frameGroup = new THREE.Group();
    frameGroup.position.set(col, row, 0);
    galleryGroup.add(frameGroup);

    // Outer walnut gallery frame
    const fOuter = addBox(1.56, 0.96, 0.075, matDarkWood);
    frameGroup.add(fOuter);

    // Framed museum-matted artwork
    const artTex = trackTex(createFramedPhotoTexture(dest, maxAniso));
    const artPlane = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(1.42, 0.84)),
      trackMat(
        new THREE.MeshStandardMaterial({
          map: artTex,
          roughness: 0.42,
          metalness: 0.04,
          emissive: '#e09850',
          emissiveIntensity: 0.0,
        })
      )
    );
    artPlane.position.z = 0.042;
    frameGroup.add(artPlane);

    registerInteractive(
      frameGroup,
      {
        type: 'destination',
        label: dest.name,
        sublabel: `${dest.region} · ${dest.year}`,
        data: dest,
      },
      5.2
    );
  });

  // 3 slim brass gallery picture-light sconces mounted above top row
  gCols.forEach((cx) => {
    const bar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.62, 10)), matBrass);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(cx, 3.82, 0.24);
    galleryGroup.add(bar);

    const arm = addBox(0.03, 0.03, 0.24, matBrass, false, false);
    arm.position.set(cx, 3.82, 0.12);
    galleryGroup.add(arm);

    const glowStrip = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.56, 0.04)), matBulbGlow);
    glowStrip.rotation.x = Math.PI / 2;
    glowStrip.position.set(cx, 3.79, 0.24);
    galleryGroup.add(glowStrip);
  });

  // =========================================================================
  // 10. LOUNGE: WALNUT CREDENZA + TV, MID-CENTURY SOFA, COFFEE TABLE & LAMP
  // =========================================================================
  const tvGroupWrap = new THREE.Group();
  tvGroupWrap.position.set(5.78, 0, 2.95);
  tvGroupWrap.rotation.y = -Math.PI / 2;
  scene.add(tvGroupWrap);
  colliders.push({ minX: 5.2, maxX: 6.3, minZ: 1.45, maxZ: 4.45 });
  addContactShadow(5.78, 2.95, 1.2, 3.0, 0.5);

  const credenza = addBox(2.6, 0.62, 0.58, matWalnut);
  credenza.position.y = 0.44;
  tvGroupWrap.add(credenza);
  [[-1.12, -0.2], [1.12, -0.2], [-1.12, 0.2], [1.12, 0.2]].forEach(([lx, lz]) => {
    const leg = addBox(0.06, 0.14, 0.06, matMatteBlack);
    leg.position.set(lx, 0.07, lz);
    tvGroupWrap.add(leg);
  });
  // Slatted door fronts
  [-0.86, 0, 0.86].forEach((dx) => {
    const door = addBox(0.76, 0.48, 0.03, matDarkWood);
    door.position.set(dx, 0.44, 0.295);
    tvGroupWrap.add(door);
  });

  // INTERACTIVE TV
  const tvGroup = new THREE.Group();
  tvGroup.position.set(0, 1.62, -0.05);
  tvGroupWrap.add(tvGroup);

  const tvBezel = addBox(2.24, 1.28, 0.08, matMatteBlack);
  tvGroup.add(tvBezel);

  const tvTex = trackTex(createTvScreenTexture(maxAniso));
  const tvScreen = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(2.14, 1.18)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: tvTex,
        emissiveMap: tvTex,
        emissive: '#ffd8ae',
        emissiveIntensity: 0.45,
        roughness: 0.2,
      })
    )
  );
  tvScreen.position.z = 0.044;
  tvGroup.add(tvScreen);

  registerInteractive(
    tvGroup,
    {
      type: 'tv',
      label: 'Studio Intro Film',
      sublabel: 'Play introduction video',
      data: { videoId: PORTFOLIO_CONFIG.tvYoutubeVideoId, title: PORTFOLIO_CONFIG.tvIntroTitle },
    },
    5.4
  );

  // Mid-Century Sofa facing the TV
  const sofaGroup = new THREE.Group();
  sofaGroup.position.set(1.95, 0, 2.95);
  sofaGroup.rotation.y = Math.PI / 2;
  scene.add(sofaGroup);
  colliders.push({ minX: 1.2, maxX: 2.7, minZ: 1.65, maxZ: 4.25 });
  addContactShadow(1.95, 2.95, 1.6, 2.9, 0.55);

  const sBase = addBox(2.45, 0.14, 0.96, matWalnut);
  sBase.position.y = 0.26;
  sofaGroup.add(sBase);
  [[-1.08, -0.36], [1.08, -0.36], [-1.08, 0.36], [1.08, 0.36]].forEach(([lx, lz]) => {
    const leg = addBox(0.08, 0.22, 0.08, matDarkWood);
    leg.position.set(lx, 0.11, lz);
    sofaGroup.add(leg);
  });

  // Cushions
  [-0.74, 0, 0.74].forEach((cx) => {
    const seat = addBox(0.72, 0.22, 0.84, matLinenRust);
    seat.position.set(cx, 0.44, 0.04);
    sofaGroup.add(seat);
    const back = addBox(0.72, 0.58, 0.22, matLinenRust);
    back.position.set(cx, 0.76, -0.34);
    back.rotation.x = -0.14;
    sofaGroup.add(back);
  });
  [-1.14, 1.14].forEach((ax) => {
    const arm = addBox(0.16, 0.42, 0.92, matWalnut);
    arm.position.set(ax, 0.5, 0);
    sofaGroup.add(arm);
  });
  // Accent slate throw cushion
  const throwP = addBox(0.46, 0.38, 0.16, matLinenSlate);
  throwP.position.set(-0.78, 0.7, -0.12);
  throwP.rotation.set(-0.18, 0.22, 0.14);
  sofaGroup.add(throwP);

  // Low Travertine/Oak Coffee Table
  const coffeeGroup = new THREE.Group();
  coffeeGroup.position.set(3.55, 0, 2.95);
  scene.add(coffeeGroup);
  colliders.push({ minX: 2.95, maxX: 4.15, minZ: 2.15, maxZ: 3.75 });
  addContactShadow(3.55, 2.95, 1.4, 2.0, 0.42);

  const ctTop = addBox(0.82, 0.065, 1.42, matLinenCream);
  ctTop.position.y = 0.4;
  coffeeGroup.add(ctTop);
  [[-0.3, -0.55], [0.3, -0.55], [-0.3, 0.55], [0.3, 0.55]].forEach(([lx, lz]) => {
    const leg = addBox(0.055, 0.38, 0.055, matDarkWood);
    leg.position.set(lx, 0.19, lz);
    coffeeGroup.add(leg);
  });
  // Ceramic teapot + cups + open art book
  const teapot = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.1, 14, 12)), matCeramicClay);
  teapot.scale.set(1, 0.85, 1);
  teapot.position.set(0.05, 0.51, -0.25);
  teapot.castShadow = true;
  coffeeGroup.add(teapot);
  const cup1 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.036, 0.075, 12)), matCeramicCream);
  cup1.position.set(-0.12, 0.47, -0.05);
  coffeeGroup.add(cup1);
  const mag = addBox(0.42, 0.032, 0.54, matLinenSlate);
  mag.position.set(0.02, 0.448, 0.32);
  mag.rotation.y = 0.18;
  coffeeGroup.add(mag);

  // Tall Arched Brass Floor Lamp behind Sofa
  const flBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.26, 0.06, 20)), matMatteBlack);
  flBase.position.set(1.12, 0.03, 4.35);
  scene.add(flBase);
  const flCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.12, 0.06, 4.35),
    new THREE.Vector3(1.12, 2.25, 4.35),
    new THREE.Vector3(1.38, 2.66, 4.18),
    new THREE.Vector3(1.72, 2.48, 3.85),
  ]);
  const flArch = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(flCurve, 24, 0.022, 8, false)), matBrass);
  scene.add(flArch);
  const flShade = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.22, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62)), matBrass);
  flShade.position.set(1.72, 2.38, 3.85);
  scene.add(flShade);
  const flBulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.07, 10, 10)), matBulbGlow);
  flBulb.position.set(1.72, 2.32, 3.85);
  scene.add(flBulb);

  // Corner Fiddle-Leaf Fig Plant catching sunset backlight near window
  const cornerPlant = buildPottedPlant(1.65, matCeramicClay);
  cornerPlant.position.set(-5.35, 0, 0.92);
  scene.add(cornerPlant);
  addContactShadow(-5.35, 0.92, 1.1, 1.1, 0.48);

  // Second subtle fern near East gallery corner
  const eastPlant = buildPottedPlant(1.25, matCeramicCream);
  eastPlant.position.set(5.45, 0, -5.25);
  scene.add(eastPlant);
  addContactShadow(5.45, -5.25, 1.0, 1.0, 0.45);

  // =========================================================================
  // 11. PLAYER STATE, SMOOTH GLIDE, CONTROLS & COLLISIONS
  // =========================================================================
  const startStation = ROOM_STATIONS[0];
  const player = {
    x: startStation.x,
    y: 1.72, // Natural standing eye height
    z: startStation.z,
    yaw: startStation.yaw,
    pitch: startStation.pitch,
    speed: 4.1,
    rotSpeed: 1.75,
  };

  let glideTarget: { x: number; z: number; yaw?: number; pitch?: number } | null = null;
  let modalOpen = false;
  let hoveredEntry: InteractiveEntry | null = null;
  let activePromptEntry: InteractiveEntry | null = null;
  let lastNotifiedMove = 0;
  let lastRaycastTime = 0;
  let pointerMovedSinceDown = false;
  let isDragging = false;
  let lastPointerX = 0;
  let lastPointerY = 0;

  const keys = new Set<string>();
  const raycaster = new THREE.Raycaster();

  function cancelGlide() {
    glideTarget = null;
  }

  function canStandAt(nx: number, nz: number): boolean {
    const margin = 0.72;
    if (nx < -ROOM_HALF + margin || nx > ROOM_HALF - margin) return false;
    if (nz < -ROOM_HALF + margin || nz > ROOM_HALF - margin) return false;
    for (const c of colliders) {
      if (nx > c.minX - 0.25 && nx < c.maxX + 0.25 && nz > c.minZ - 0.25 && nz < c.maxZ + 0.25) {
        return false;
      }
    }
    return true;
  }

  function shortestAngleDiff(current: number, target: number): number {
    let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (diff < -Math.PI) diff += Math.PI * 2;
    return diff;
  }

  const onKeyDown = (e: KeyboardEvent) => {
    if (modalOpen) return;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    keys.add(e.code);
    if (e.code === 'Enter' && activePromptEntry) {
      e.preventDefault();
      callbacks.onSelect(activePromptEntry.payload);
    }
  };
  const onKeyUp = (e: KeyboardEvent) => keys.delete(e.code);

  const onPointerDown = (e: PointerEvent) => {
    if (modalOpen) return;
    isDragging = true;
    pointerMovedSinceDown = false;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
  };

  const onPointerMove = (e: PointerEvent) => {
    if (modalOpen) return;
    const rect = renderer.domElement.getBoundingClientRect();
    _pointer.set(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );

    if (isDragging) {
      const dx = e.clientX - lastPointerX;
      const dy = e.clientY - lastPointerY;
      if (Math.hypot(dx, dy) > 2) {
        pointerMovedSinceDown = true;
        cancelGlide();
      }
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      player.yaw -= dx * 0.0042;
      player.pitch = THREE.MathUtils.clamp(player.pitch - dy * 0.0032, -0.58, 0.52);
      return;
    }

    // Throttled hover raycasting (~22Hz)
    const now = performance.now();
    if (now - lastRaycastTime > 45) {
      lastRaycastTime = now;
      raycaster.setFromCamera(_pointer, camera);
      const hits = raycaster.intersectObjects(interactiveMeshes, false);
      const hitIdx = hits.length > 0 ? (hits[0].object.userData.interactiveIndex as number) : -1;
      const next = hitIdx >= 0 ? interactives[hitIdx] : null;
      if (next !== hoveredEntry) {
        hoveredEntry = next;
        renderer.domElement.style.cursor = next ? 'pointer' : 'grab';
        callbacks.onHover(next ? next.payload : null);
      }
    }
  };

  const onPointerUp = (e: PointerEvent) => {
    const wasClick = !pointerMovedSinceDown;
    isDragging = false;
    if (!wasClick || modalOpen) return;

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
      if (entry) {
        callbacks.onSelect(entry.payload);
      }
    }
  };

  const onResize = () => {
    const nw = container.clientWidth || window.innerWidth;
    const nh = container.clientHeight || window.innerHeight;
    camera.aspect = nw / nh;
    camera.updateProjectionMatrix();
    renderer.setSize(nw, nh);
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('resize', onResize);

  // Pre-compile shaders on hardware GPU
  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }

  // Initial pose sync
  camera.rotation.order = 'YXZ';
  camera.position.set(player.x, player.y, player.z);
  camera.rotation.y = player.yaw;
  camera.rotation.x = player.pitch;
  renderer.domElement.style.cursor = 'grab';
  callbacks.onPlayerMove(player.x, player.z, player.yaw);
  callbacks.onReady?.();

  // =========================================================================
  // 12. ANIMATION LOOP (Software-WebGL safe pacing)
  // =========================================================================
  const clock = new THREE.Clock();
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
    // Update subtle atmospheric shaders
    skyUniforms.uTime.value = elapsed;
    rayUniforms.uTime.value = elapsed;

    // Gentle floating golden dust drift
    const posAttr = dustGeo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < dustCount; i++) {
      const seed = dustSeeds[i];
      let px = posAttr.getX(i) + Math.sin(elapsed * 0.25 + seed) * 0.0022;
      let py = posAttr.getY(i) + Math.sin(elapsed * 0.32 + seed * 1.7) * 0.0018;
      if (px > 3.2) px = -5.8;
      if (py > 4.0) py = 0.4;
      posAttr.setXYZ(i, px, py, posAttr.getZ(i));
    }
    posAttr.needsUpdate = true;

    // Subtle organic curtain breeze
    curtainN.rotation.z = Math.sin(elapsed * 0.55) * 0.012;
    curtainS.rotation.z = Math.cos(elapsed * 0.48) * 0.01;

    if (!modalOpen) {
      const spaceHeld = keys.has('Space');
      const fwd = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
      const strafe = !spaceHeld
        ? (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0)
        : 0;
      const turn =
        (keys.has('KeyQ') || (spaceHeld && keys.has('ArrowLeft')) ? 1 : 0) -
        (keys.has('KeyE') || (spaceHeld && keys.has('ArrowRight')) ? 1 : 0);

      if (fwd !== 0 || strafe !== 0 || turn !== 0) {
        cancelGlide();
        if (turn !== 0) {
          player.yaw += turn * player.rotSpeed * dt;
        }
        if (fwd !== 0 || strafe !== 0) {
          const len = Math.hypot(fwd, strafe);
          const nf = fwd / len;
          const ns = strafe / len;
          const s = Math.sin(player.yaw);
          const c = Math.cos(player.yaw);
          const vx = (-s * nf + c * ns) * player.speed * dt;
          const vz = (-c * nf - s * ns) * player.speed * dt;
          if (canStandAt(player.x + vx, player.z)) player.x += vx;
          if (canStandAt(player.x, player.z + vz)) player.z += vz;
          camera.position.y = player.y + Math.sin(elapsed * 8.5) * 0.022;
        }
      } else if (glideTarget) {
        const dx = glideTarget.x - player.x;
        const dz = glideTarget.z - player.z;
        const dist = Math.hypot(dx, dz);

        if (canStandAt(glideTarget.x, glideTarget.z)) {
          player.x = THREE.MathUtils.damp(player.x, glideTarget.x, 5.2, dt);
          player.z = THREE.MathUtils.damp(player.z, glideTarget.z, 5.2, dt);
        }
        if (glideTarget.yaw !== undefined) {
          player.yaw += shortestAngleDiff(player.yaw, glideTarget.yaw) * (1 - Math.exp(-5.0 * dt));
        }
        if (glideTarget.pitch !== undefined) {
          player.pitch = THREE.MathUtils.damp(player.pitch, glideTarget.pitch, 5.0, dt);
        }

        const yawDone =
          glideTarget.yaw === undefined || Math.abs(shortestAngleDiff(player.yaw, glideTarget.yaw)) < 0.02;
        if (dist < 0.06 && yawDone) {
          glideTarget = null;
        }
        camera.position.y = THREE.MathUtils.damp(camera.position.y, player.y, 7, dt);
      } else {
        camera.position.y = THREE.MathUtils.damp(camera.position.y, player.y, 7, dt);
      }

      camera.position.x = player.x;
      camera.position.z = player.z;
      camera.rotation.y = player.yaw;
      camera.rotation.x = player.pitch;

      // Throttle telemetry pushed to Phaser minimap
      const now = performance.now();
      if (now - lastNotifiedMove > 50) {
        lastNotifiedMove = now;
        callbacks.onPlayerMove(player.x, player.z, player.yaw);
      }

      // Check gaze/proximity target
      raycaster.setFromCamera(_centerNDC, camera);
      const centerHits = raycaster.intersectObjects(interactiveMeshes, false);
      let candidate: InteractiveEntry | null = null;
      if (centerHits.length > 0 && centerHits[0].distance < 5.6) {
        const idx = centerHits[0].object.userData.interactiveIndex as number;
        if (idx >= 0) candidate = interactives[idx];
      }
      if (!candidate) {
        let bestScore = Infinity;
        camera.getWorldDirection(_vec3A);
        for (const item of interactives) {
          _vec3B.subVectors(item.worldPos, camera.position);
          const d = _vec3B.length();
          if (d <= item.radius) {
            _vec3B.normalize();
            const dot = _vec3A.dot(_vec3B);
            if (dot > 0.72) {
              const score = d * (1.2 - dot);
              if (score < bestScore) {
                bestScore = score;
                candidate = item;
              }
            }
          }
        }
      }

      if (hoveredEntry) {
        activePromptEntry = hoveredEntry;
      } else if (candidate !== activePromptEntry) {
        activePromptEntry = candidate;
        callbacks.onHover(candidate ? candidate.payload : null);
      }
    }

    // Subtle warm lift & amber emissive highlight on hovered/focused object
    for (const item of interactives) {
      const isFocused = item === hoveredEntry || item === activePromptEntry;
      const targetY = item.baseY + (isFocused && item.payload.type !== 'destination' ? 0.032 : 0);
      item.mesh.position.y = THREE.MathUtils.damp(item.mesh.position.y, targetY, 10, dt);

      const targetBoost = isFocused ? 0.28 : 0;
      item.emissiveTargets.forEach((mat, i) => {
        const desired = item.baseEmissive[i] + targetBoost;
        mat.emissiveIntensity = THREE.MathUtils.damp(mat.emissiveIntensity, desired, 10, dt);
      });
    }
  }

  function tick() {
    if (disposed) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.elapsedTime;
    step(dt, elapsed);
    renderer.render(scene, camera);
    if (isSoftwareGl) afterDraw(tick);
    else frameId = requestAnimationFrame(tick);
  }

  tick();

  return {
    goToStation(stationId: string) {
      const st = ROOM_STATIONS.find((s) => s.id === stationId);
      if (!st) return;
      glideTarget = { x: st.x, z: st.z, yaw: st.yaw, pitch: st.pitch };
    },
    goToCoords(x: number, z: number) {
      const clampedX = THREE.MathUtils.clamp(x, -ROOM_HALF + 0.9, ROOM_HALF - 0.9);
      const clampedZ = THREE.MathUtils.clamp(z, -ROOM_HALF + 0.9, ROOM_HALF - 0.9);
      if (canStandAt(clampedX, clampedZ)) {
        const targetYaw = Math.atan2(-(clampedX - player.x), -(clampedZ - player.z));
        glideTarget = { x: clampedX, z: clampedZ, yaw: targetYaw };
      }
    },
    setModalOpen(open: boolean) {
      modalOpen = open;
      if (open) {
        keys.clear();
        isDragging = false;
      }
    },
    triggerActive() {
      if (activePromptEntry && !modalOpen) {
        callbacks.onSelect(activePromptEntry.payload);
      }
    },
    setSunsetMood(intensity: number) {
      const v = THREE.MathUtils.clamp(intensity, 0.15, 1.15);
      skyUniforms.uIntensity.value = v;
      sunLight.intensity = 1.4 + v * 2.2;
      windowBounce.intensity = 5.5 + v * 9.5;
      rayUniforms.uOpacity.value = 0.06 + v * 0.14;
      dustMat.opacity = 0.25 + v * 0.45;
      hemiLight.intensity = 0.52 + (1 - Math.min(v, 1)) * 0.22;
      renderer.toneMappingExposure = 0.96 + v * 0.12;
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);

      geometriesToDispose.forEach((g) => g.dispose());
      materialsToDispose.forEach((m) => m.dispose());
      texturesToDispose.forEach((t) => t.dispose());
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
