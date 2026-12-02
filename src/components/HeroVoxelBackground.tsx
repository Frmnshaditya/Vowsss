import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

interface HeroVoxelBackgroundProps {
  reducedMotion?: boolean;
}

interface AnimatablePart {
  mesh: THREE.Object3D;
  originPos: THREE.Vector3;
  originRot: THREE.Euler;
  scatterOffset: THREE.Vector3;
  rotDelta: THREE.Vector3;
  phase: number;
}

interface VoxelParticle {
  mesh: THREE.Mesh;
  homePos: THREE.Vector3;
  burstPos: THREE.Vector3;
  baseScale: number;
  speed: number;
  phase: number;
}

const COLORS = {
  cyanBright: 0x56d8e4,
  cyanNeon: 0x00f3ff,
  tealDeep: 0x168a96,
  whitePure: 0xffffff,
  greyDark: 0x45494d,
  greyMid: 0x6c7278,
  greyLight: 0x9ea4ab,
} as const;

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function HeroVoxelBackground({
  reducedMotion = false,
}: HeroVoxelBackgroundProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [isExploded, setIsExploded] = useState(false);
  const [wireframeMode, setWireframeMode] = useState(false);

  const targetExplodeRef = useRef(0);
  const wireframeCallbackRef = useRef<((enabled: boolean) => void) | null>(
    null
  );

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x040d0f);
    scene.fog = new THREE.FogExp2(0x040d0f, 0.024);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0.1, 11.5);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.68;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.25;
    pmremGenerator.dispose();

    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    if (!isSoftwareGl) {
      composer = new EffectComposer(renderer);
      const renderScene = new RenderPass(scene, camera);
      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(width, height),
        0.22,
        0.35,
        0.58
      );
      composer.addPass(renderScene);
      composer.addPass(bloomPass);
    }

    // Pencahayaan Studio 3D (Warm/Cool + Rim Neon)
    const hemiLight = new THREE.HemisphereLight(0xaadce2, 0x040d0f, 0.38);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xcceff2, 0.9);
    keyLight.position.set(5, 8, 9);
    scene.add(keyLight);

    const cyanRimLight = new THREE.PointLight(COLORS.cyanNeon, 2.4, 18);
    cyanRimLight.position.set(3.5, 1.5, 3);
    scene.add(cyanRimLight);

    const bottomFillLight = new THREE.DirectionalLight(0x56d8e4, 0.42);
    bottomFillLight.position.set(-4, -6, 5);
    scene.add(bottomFillLight);

    const logoRoot = new THREE.Group();
    const layoutState = { baseX: 0, baseY: 0.55, scale: 1 };

    const applyResponsiveLayout = (w: number, h: number) => {
      const safeW = Math.max(w, 1);
      const safeH = Math.max(h, 1);
      const aspect = safeW / safeH;
      const fovRad = THREE.MathUtils.degToRad(camera.fov);
      const distToLogoFront = camera.position.z - 0.65;
      const visH = 2 * distToLogoFront * Math.tan(fovRad / 2);
      const visW = visH * aspect;

      const logoBoundsW = 6.8;
      const logoBoundsH = 4.4;
      const isWideDesktop = safeW >= 1024 && aspect >= 1.15;

      const maxScaleW = (visW * 0.86) / logoBoundsW;
      const maxScaleH =
        (visH * (isWideDesktop ? 0.62 : 0.44)) / logoBoundsH;
      const nextScale = THREE.MathUtils.clamp(
        Math.min(maxScaleW, maxScaleH),
        0.34,
        1.04
      );

      const halfWidthScaled = 3.25 * nextScale;
      const maxSafeOffsetX = Math.max(0, visW * 0.44 - halfWidthScaled);
      const nextX = isWideDesktop ? Math.min(1.15, maxSafeOffsetX) : 0;

      const maxTopY = visH * 0.36 - 2.2 * nextScale;
      const preferredY = isWideDesktop ? 0.55 : visH * 0.14;
      const nextY = Math.min(preferredY, maxTopY);

      layoutState.baseX = nextX;
      layoutState.baseY = nextY;
      layoutState.scale = nextScale;

      logoRoot.position.set(nextX, nextY, 0);
      logoRoot.scale.setScalar(nextScale);
    };

    applyResponsiveLayout(width, height);
    scene.add(logoRoot);

    const animatableParts: AnimatablePart[] = [];
    const voxelSwarm: VoxelParticle[] = [];

    function registerPart(
      mesh: THREE.Object3D,
      scatterFactor = 1.0,
      phaseOffset = 0
    ) {
      const originPos = mesh.position.clone();
      const originRot = mesh.rotation.clone();
      const dir = new THREE.Vector3(
        originPos.x * 0.75 + (Math.random() - 0.5) * 3.8,
        originPos.y * 0.75 + (Math.random() - 0.5) * 3.8,
        (Math.random() - 0.35) * 5.2
      ).multiplyScalar(scatterFactor);

      const rotDelta = new THREE.Vector3(
        (Math.random() - 0.5) * Math.PI * 2.5,
        (Math.random() - 0.5) * Math.PI * 2.5,
        (Math.random() - 0.5) * Math.PI * 2.5
      );

      animatableParts.push({
        mesh,
        originPos,
        originRot,
        scatterOffset: dir,
        rotDelta,
        phase: phaseOffset || Math.random() * Math.PI * 2,
      });
    }

    // 1. DUA MATA 3D GLOSSY
    function createGlossyEyeball(xPos: number, yPos: number, zPos: number) {
      const pivot = new THREE.Group();
      pivot.position.set(xPos, yPos, zPos);

      const scleraGeo = new THREE.SphereGeometry(0.62, 48, 48);
      const scleraMat = new THREE.MeshPhysicalMaterial({
        color: COLORS.whitePure,
        roughness: 0.14,
        metalness: 0.02,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
      });
      const sclera = new THREE.Mesh(scleraGeo, scleraMat);
      pivot.add(sclera);

      const irisGroup = new THREE.Group();
      const irisGeo = new THREE.SphereGeometry(0.24, 32, 32);
      const irisMat = new THREE.MeshPhysicalMaterial({
        color: 0x1a1e24,
        roughness: 0.08,
        clearcoat: 1.0,
      });
      const iris = new THREE.Mesh(irisGeo, irisMat);
      iris.scale.set(1, 1, 0.45);
      iris.position.set(0, 0, 0.55);
      irisGroup.add(iris);

      const catchlightGeo = new THREE.SphereGeometry(0.055, 16, 16);
      const catchlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const catchlight = new THREE.Mesh(catchlightGeo, catchlightMat);
      catchlight.position.set(-0.07, 0.08, 0.65);
      irisGroup.add(catchlight);

      pivot.add(irisGroup);
      logoRoot.add(pivot);
      registerPart(pivot, 1.15, xPos);
      return { pivot, irisGroup };
    }

    const eyeLeft = createGlossyEyeball(-2.45, 1.55, 0.25);
    const eyeRight = createGlossyEyeball(-0.98, 1.55, 0.25);

    // 2. SEGITIGA TERBALIK & TETESAN AIR CYAN 3D
    const triangleGroup = new THREE.Group();
    triangleGroup.position.set(-1.72, -0.15, 0);
    logoRoot.add(triangleGroup);

    function createSegmentedBar(
      p1: THREE.Vector3,
      p2: THREE.Vector3,
      thickness: number,
      depth: number,
      material: THREE.Material,
      segments = 5
    ) {
      const dir = new THREE.Vector3().subVectors(p2, p1);
      const totalLen = dir.length();
      const stepLen = totalLen / segments;
      const angle = Math.atan2(dir.y, dir.x);

      for (let i = 0; i < segments; i++) {
        const t = (i + 0.5) / segments;
        const pos = new THREE.Vector3().lerpVectors(p1, p2, t);
        const geo = new THREE.BoxGeometry(stepLen * 0.96, thickness, depth);
        const bar = new THREE.Mesh(geo, material);
        bar.position.copy(pos);
        bar.rotation.z = angle;
        triangleGroup.add(bar);
        registerPart(bar, 1.25, i * 0.4);
      }
    }

    const greyBarMat = new THREE.MeshStandardMaterial({
      color: COLORS.greyMid,
      roughness: 0.35,
      metalness: 0.4,
    });

    const whiteInnerMat = new THREE.MeshStandardMaterial({
      color: 0xe6f7fa,
      emissive: 0x336670,
      emissiveIntensity: 0.12,
      roughness: 0.25,
    });

    const cyanGlowMat = new THREE.MeshStandardMaterial({
      color: COLORS.cyanBright,
      emissive: COLORS.cyanNeon,
      emissiveIntensity: 0.48,
      roughness: 0.22,
    });

    createSegmentedBar(
      new THREE.Vector3(-1.35, 0.92, 0),
      new THREE.Vector3(1.35, 0.92, 0),
      0.13,
      0.26,
      greyBarMat,
      6
    );

    createSegmentedBar(
      new THREE.Vector3(-1.22, 0.68, 0.05),
      new THREE.Vector3(1.22, 0.68, 0.05),
      0.09,
      0.22,
      whiteInnerMat,
      6
    );
    createSegmentedBar(
      new THREE.Vector3(-1.22, 0.68, 0.05),
      new THREE.Vector3(0, -0.82, 0.05),
      0.09,
      0.22,
      whiteInnerMat,
      5
    );
    createSegmentedBar(
      new THREE.Vector3(1.22, 0.68, 0.05),
      new THREE.Vector3(0, -0.82, 0.05),
      0.09,
      0.22,
      whiteInnerMat,
      5
    );

    createSegmentedBar(
      new THREE.Vector3(-1.32, 0.35, -0.04),
      new THREE.Vector3(-0.98, 0.35, -0.04),
      0.08,
      0.24,
      cyanGlowMat,
      2
    );
    createSegmentedBar(
      new THREE.Vector3(0.98, 0.35, -0.04),
      new THREE.Vector3(1.32, 0.35, -0.04),
      0.08,
      0.24,
      cyanGlowMat,
      2
    );
    createSegmentedBar(
      new THREE.Vector3(-1.32, 0.35, -0.04),
      new THREE.Vector3(0, -1.16, -0.04),
      0.09,
      0.24,
      cyanGlowMat,
      6
    );
    createSegmentedBar(
      new THREE.Vector3(1.32, 0.35, -0.04),
      new THREE.Vector3(0, -1.16, -0.04),
      0.09,
      0.24,
      cyanGlowMat,
      6
    );

    // Tetesan air 3D
    const dropPoints: THREE.Vector2[] = [];
    for (let i = 0; i <= 32; i++) {
      const t = i / 32;
      const y = 0.55 - t * 1.15;
      const r = Math.sin(t * Math.PI) * Math.pow(t, 0.45) * 0.46;
      dropPoints.push(new THREE.Vector2(Math.max(0.001, r), y));
    }
    const latheGeo = new THREE.LatheGeometry(dropPoints, 36);
    const dropMat = new THREE.MeshPhysicalMaterial({
      color: 0x3ad5e6,
      emissive: 0x0b4f59,
      emissiveIntensity: 0.2,
      roughness: 0.12,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
    });
    const teardropMesh = new THREE.Mesh(latheGeo, dropMat);
    teardropMesh.position.set(-1.72, 0.32, 0.32);
    teardropMesh.rotation.z = -0.18;
    teardropMesh.rotation.x = 0.12;

    const tipGeo = new THREE.SphereGeometry(0.11, 16, 16);
    tipGeo.scale(1.1, 0.65, 1.0);
    const tipMat = new THREE.MeshBasicMaterial({ color: 0xeaffff });
    const tip = new THREE.Mesh(tipGeo, tipMat);
    tip.position.set(0, 0.52, 0.03);
    teardropMesh.add(tip);

    logoRoot.add(teardropMesh);
    registerPart(teardropMesh, 1.35, 1.2);

    // 3. KLUSTER VOXEL DIAMOND
    const diamondGroup = new THREE.Group();
    diamondGroup.position.set(-0.48, -0.92, 0.12);
    logoRoot.add(diamondGroup);

    const diamondPattern = [
      [1, 2, 1, 2, 1],
      [2, 0, 0, 0, 2],
      [1, 0, 2, 0, 1],
      [2, 0, 0, 0, 2],
      [1, 2, 1, 2, 1],
    ];

    const voxelSize = 0.175;
    const voxelGap = 0.215;
    const whiteCubeMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x88d8e6,
      emissiveIntensity: 0.12,
      roughness: 0.24,
    });

    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        const cell = diamondPattern[r][c];
        if (cell === 0) continue;

        const gx = (c - 2) * voxelGap;
        const gy = (2 - r) * voxelGap;
        const angle = Math.PI / 4;
        const rx = gx * Math.cos(angle) - gy * Math.sin(angle);
        const ry = gx * Math.sin(angle) + gy * Math.cos(angle);

        const boxGeo = new THREE.BoxGeometry(
          voxelSize,
          voxelSize,
          voxelSize * 1.4
        );
        const cube = new THREE.Mesh(
          boxGeo,
          cell === 1 ? cyanGlowMat : whiteCubeMat
        );
        cube.position.set(rx, ry, 0);
        cube.rotation.z = angle;
        diamondGroup.add(cube);
        registerPart(cube, 1.6, (r + c) * 0.35);
      }
    }

    // 4. HURUF 'W' 3D BERLAPIS
    const wGroup = new THREE.Group();
    wGroup.position.set(1.22, -0.18, 0.1);
    logoRoot.add(wGroup);

    const wShape = new THREE.Shape();
    wShape.moveTo(-1.32, 0.85);
    wShape.lineTo(-0.88, 0.85);
    wShape.lineTo(-0.52, -0.58);
    wShape.lineTo(-0.18, 0.85);
    wShape.lineTo(0.2, 0.85);
    wShape.lineTo(0.56, -0.58);
    wShape.lineTo(0.92, 0.85);
    wShape.lineTo(1.22, 0.85);
    wShape.lineTo(0.74, -0.92);
    wShape.lineTo(0.36, -0.92);
    wShape.lineTo(0.01, 0.36);
    wShape.lineTo(-0.34, -0.92);
    wShape.lineTo(-0.72, -0.92);
    wShape.closePath();

    const wGeometry = new THREE.ExtrudeGeometry(wShape, {
      depth: 0.22,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.025,
      bevelThickness: 0.025,
    });

    const wLayers = [
      {
        x: 0.18,
        y: 0.04,
        z: 0.24,
        color: COLORS.cyanBright,
        emissive: 0x165e69,
        opacity: 1.0,
      },
      {
        x: 0.0,
        y: 0.0,
        z: 0.02,
        color: 0x7c8288,
        emissive: 0x111111,
        opacity: 0.92,
      },
      {
        x: -0.2,
        y: -0.05,
        z: -0.2,
        color: 0x45494e,
        emissive: 0x050505,
        opacity: 0.85,
      },
    ];

    wLayers.forEach((layer, idx) => {
      const mat = new THREE.MeshStandardMaterial({
        color: layer.color,
        emissive: layer.emissive,
        emissiveIntensity: idx === 0 ? 0.25 : 0.08,
        roughness: 0.22,
        metalness: 0.3,
        transparent: layer.opacity < 1,
        opacity: layer.opacity,
      });
      const mesh = new THREE.Mesh(wGeometry, mat);
      mesh.position.set(layer.x, layer.y, layer.z);
      wGroup.add(mesh);
      registerPart(mesh, 1.15, idx * 0.7);
    });

    const accentLineMat = new THREE.MeshBasicMaterial({ color: 0x678e96 });
    const lineTop = new THREE.Mesh(
      new THREE.BoxGeometry(2.95, 0.025, 0.04),
      accentLineMat
    );
    lineTop.position.set(-0.05, 0.85, 0.48);
    wGroup.add(lineTop);
    registerPart(lineTop, 1.3, 0.2);

    const lineSub = new THREE.Mesh(
      new THREE.BoxGeometry(2.75, 0.02, 0.04),
      accentLineMat
    );
    lineSub.position.set(0.05, 0.68, 0.48);
    wGroup.add(lineSub);
    registerPart(lineSub, 1.3, 0.5);

    // 5. 4 LENGKUNGAN HURUF 'S' NEON CYAN
    const neonSGroup = new THREE.Group();
    neonSGroup.position.set(2.58, 0.12, 0.38);
    logoRoot.add(neonSGroup);

    for (let i = 0; i < 4; i++) {
      const pts = [
        new THREE.Vector3(-0.24, -0.3, 0.02),
        new THREE.Vector3(-0.02, -0.34, 0.05),
        new THREE.Vector3(0.16, -0.18, 0.02),
        new THREE.Vector3(-0.02, 0.02, -0.02),
        new THREE.Vector3(-0.18, 0.2, 0.03),
        new THREE.Vector3(0.02, 0.36, 0.05),
        new THREE.Vector3(0.24, 0.24, 0.0),
      ];
      const curve = new THREE.CatmullRomCurve3(pts);
      const tubeGeo = new THREE.TubeGeometry(curve, 36, 0.028, 12, false);
      const neonMat = new THREE.MeshStandardMaterial({
        color: 0xbefaff,
        emissive: COLORS.cyanNeon,
        emissiveIntensity: 1.05,
        roughness: 0.14,
      });

      const tube = new THREE.Mesh(tubeGeo, neonMat);
      tube.position.set(i * 0.1, (i - 1.5) * 0.44, i * 0.03);
      tube.rotation.z = -0.22;
      neonSGroup.add(tube);
      registerPart(tube, 1.45, i * 0.5);
    }

    // 6. KUBUS VOXEL ALA PIXELS
    const smallCubeGeo = new THREE.BoxGeometry(0.16, 0.16, 0.16);
    const voxelCount = 130;

    for (let i = 0; i < voxelCount; i++) {
      const isCyan = Math.random() > 0.35;
      const mat = new THREE.MeshStandardMaterial({
        color: isCyan ? COLORS.cyanBright : 0xffffff,
        emissive: isCyan ? COLORS.cyanNeon : 0x88ccdd,
        emissiveIntensity: isCyan ? 0.65 : 0.2,
        roughness: 0.24,
        transparent: true,
        opacity: 0.68,
      });

      const voxel = new THREE.Mesh(smallCubeGeo, mat);
      const homePos = new THREE.Vector3(
        (Math.random() - 0.5) * 5.2,
        (Math.random() - 0.5) * 2.4,
        (Math.random() - 0.5) * 0.6
      );
      const burstPos = new THREE.Vector3(
        (Math.random() - 0.5) * 14,
        (Math.random() - 0.5) * 9,
        (Math.random() - 0.5) * 9
      );

      voxel.position.copy(homePos);
      const baseVoxelScale = 0.4 + Math.random() * 1.1;
      voxel.scale.setScalar(0.01);
      scene.add(voxel);

      voxelSwarm.push({
        mesh: voxel,
        homePos,
        burstPos,
        baseScale: baseVoxelScale,
        speed: 0.6 + Math.random() * 1.4,
        phase: Math.random() * Math.PI * 2,
      });
    }

    // Partikel debu cahaya halus
    const starGeo = new THREE.BufferGeometry();
    const starCount = 260;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount * 3; i += 3) {
      starPositions[i] = (Math.random() - 0.5) * 32;
      starPositions[i + 1] = (Math.random() - 0.5) * 22;
      starPositions[i + 2] = (Math.random() - 0.5) * 24 - 4;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0x56d8e4,
      size: 0.075,
      transparent: true,
      opacity: 0.55,
    });
    const ambientStars = new THREE.Points(starGeo, starMat);
    scene.add(ambientStars);

    wireframeCallbackRef.current = (enabled: boolean) => {
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.isMesh && mesh.material && !Array.isArray(mesh.material)) {
          const mat = mesh.material as THREE.MeshStandardMaterial;
          if ('wireframe' in mat) {
            mat.wireframe = enabled;
          }
        }
      });
    };

    const mouse = new THREE.Vector2(-0.25, 0.25);
    const targetMouse = new THREE.Vector2(-0.25, 0.25);

    const updatePointer = (clientX: number, clientY: number) => {
      targetMouse.x = (clientX / window.innerWidth) * 2 - 1;
      targetMouse.y = -(clientY / window.innerHeight) * 2 + 1;
    };

    const onMouseMove = (e: MouseEvent) => updatePointer(e.clientX, e.clientY);
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        updatePointer(e.touches[0].clientX, e.touches[0].clientY);
      }
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('touchmove', onTouchMove, { passive: true });

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.setPixelRatio(
        isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
      );
      if (composer) composer.setSize(w, h);
      if (bloomPass) bloomPass.resolution.set(w, h);

      applyResponsiveLayout(w, h);
    };
    window.addEventListener('resize', onResize);
    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => onResize())
        : null;
    resizeObserver?.observe(container);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let explodeProgress = reducedMotion ? 0 : 1.0;
    let elapsedTime = 0;
    let frameId = 0;
    let isDisposed = false;
    const clock = new THREE.Clock();

    function renderFrame() {
      if (composer && !isSoftwareGl) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }
    }

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (isDisposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync
          ? gl.getSyncParameter(sync, gl.SYNC_STATUS)
          : gl.SIGNALED;
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    if (reducedMotion) {
      renderFrame();
    } else {
      const tick = () => {
        if (isDisposed) return;

        const delta = Math.min(clock.getDelta(), 0.1);
        elapsedTime += delta;

        explodeProgress = THREE.MathUtils.damp(
          explodeProgress,
          targetExplodeRef.current,
          4.5,
          delta
        );
        mouse.x = THREE.MathUtils.damp(mouse.x, targetMouse.x, 6.0, delta);
        mouse.y = THREE.MathUtils.damp(mouse.y, targetMouse.y, 6.0, delta);

        logoRoot.position.x = layoutState.baseX;
        logoRoot.position.y =
          layoutState.baseY + Math.sin(elapsedTime * 1.6) * (0.08 * layoutState.scale);
        logoRoot.rotation.y = mouse.x * 0.22;
        logoRoot.rotation.x = -mouse.y * 0.14;

        const lookX = THREE.MathUtils.clamp(mouse.x * 0.45, -0.45, 0.45);
        const lookY = THREE.MathUtils.clamp(mouse.y * 0.42, -0.4, 0.45);
        eyeLeft.irisGroup.rotation.y = lookX;
        eyeLeft.irisGroup.rotation.x = -lookY;
        eyeRight.irisGroup.rotation.y = lookX;
        eyeRight.irisGroup.rotation.x = -lookY;

        const dropPulse = 1 + Math.sin(elapsedTime * 3.0) * 0.04;
        teardropMesh.scale.set(dropPulse, dropPulse, dropPulse);

        const p = explodeProgress;
        const smoothP = p * p * (3 - 2 * p);

        for (let i = 0; i < animatableParts.length; i++) {
          const item = animatableParts[i];
          const floatWave =
            Math.sin(elapsedTime * 2.2 + item.phase) * 0.18 * smoothP;

          item.mesh.position.set(
            item.originPos.x + item.scatterOffset.x * smoothP,
            item.originPos.y + item.scatterOffset.y * smoothP + floatWave,
            item.originPos.z + item.scatterOffset.z * smoothP
          );

          item.mesh.rotation.set(
            item.originRot.x + item.rotDelta.x * smoothP,
            item.originRot.y + item.rotDelta.y * smoothP,
            item.originRot.z + item.rotDelta.z * smoothP
          );
        }

        for (let i = 0; i < voxelSwarm.length; i++) {
          const v = voxelSwarm[i];
          v.mesh.position.lerpVectors(v.homePos, v.burstPos, smoothP);
          v.mesh.position.y +=
            Math.sin(elapsedTime * v.speed + v.phase) * 0.25 * smoothP;

          const targetScale =
            smoothP > 0.02 ? v.baseScale * smoothP : 0.001;
          v.mesh.scale.setScalar(targetScale);

          v.mesh.rotation.x += delta * v.speed;
          v.mesh.rotation.y += delta * v.speed * 0.8;
        }

        ambientStars.rotation.y = elapsedTime * 0.025;

        renderFrame();

        if (isSoftwareGl) {
          afterDraw(tick);
        } else {
          frameId = window.requestAnimationFrame(tick);
        }
      };

      frameId = window.requestAnimationFrame(tick);
    }

    return () => {
      isDisposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('resize', onResize);
      resizeObserver?.disconnect();

      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) {
          mesh.geometry.dispose();
        }
        if (mesh.material) {
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material.dispose();
          }
        }
      });

      envTarget.dispose();
      composer?.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [reducedMotion]);

  const handleToggleExplode = () => {
    setIsExploded((prev) => {
      const next = !prev;
      targetExplodeRef.current = next ? 1 : 0;
      return next;
    });
  };

  const handleToggleWireframe = () => {
    setWireframeMode((prev) => {
      const next = !prev;
      wireframeCallbackRef.current?.(next);
      return next;
    });
  };

  return (
    <div className="relative h-full w-full bg-[#040d0f]">
      <div
        ref={mountRef}
        aria-hidden="true"
        data-exploded={isExploded}
        onClick={handleToggleExplode}
        className="h-full w-full cursor-pointer"
      />

      {!reducedMotion && (
        <div className="pointer-events-auto absolute right-6 bottom-14 z-20 flex items-center gap-2 sm:bottom-28 lg:right-12 lg:bottom-32">
          <button
            type="button"
            onClick={handleToggleWireframe}
            className="cursor-pointer touch-manipulation border border-white/25 bg-black/80 px-3 py-1.5 text-[11px] font-medium tracking-[0.06em] text-white/80 backdrop-blur-sm transition-colors hover:border-white hover:text-white sm:px-3.5 sm:py-2"
          >
            {wireframeMode ? 'Mode Solid' : 'Mode Wireframe'}
          </button>
        </div>
      )}
    </div>
  );
}
