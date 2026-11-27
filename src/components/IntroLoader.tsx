import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const LOADING_DURATION = 2600;

class HelixCurve extends THREE.Curve<THREE.Vector3> {
  constructor() {
    super();
  }

  getPoint(t: number, optionalTarget = new THREE.Vector3()): THREE.Vector3 {
    const angle = t * Math.PI * 7.5;
    const x = Math.cos(angle) * 0.24 + t * 0.35;
    const y = (0.5 - t) * 1.75;
    const z = Math.sin(angle) * 0.24;
    return optionalTarget.set(x, y, z);
  }
}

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

export function IntroLoader() {
  const prefersReducedMotion = useReducedMotion();
  const [fadeOut, setFadeOut] = useState(false);
  const [unmounted, setUnmounted] = useState(() => Boolean(prefersReducedMotion));

  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const progressFillRef = useRef<HTMLDivElement>(null);
  const progressPercentRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (prefersReducedMotion) {
      setUnmounted(true);
      return;
    }

    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const isSoftwareGl = detectSoftwareWebGL();
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    // 1. Setup Scene, Camera & Renderer
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / Math.max(height, 1), 0.1, 100);
    camera.position.set(0, -0.35, 8.8);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    renderer.setSize(width, height, false);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.45;
    pmremGenerator.dispose();

    // 2. Pencahayaan 3D
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.0);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    keyLight.position.set(3, 5, 7);
    scene.add(keyLight);

    const cyanRimLight = new THREE.PointLight(0x2ce8f5, 8, 18);
    cyanRimLight.position.set(-2, -1, 4);
    scene.add(cyanRimLight);

    const rightCyanLight = new THREE.PointLight(0x00f0ff, 6, 15);
    rightCyanLight.position.set(4, 1, 3);
    scene.add(rightCyanLight);

    // 3. Grup Utama Logo 3D dengan Layout Responsif Multi-Device
    const logoGroup = new THREE.Group();
    scene.add(logoGroup);

    const streaksGroup = new THREE.Group();
    scene.add(streaksGroup);

    const layoutState = { baseX: -0.2, baseY: 0.65, scale: 1 };

    const applyResponsiveLayout = (w: number, h: number) => {
      const safeW = Math.max(w, 1);
      const safeH = Math.max(h, 1);
      const aspect = safeW / safeH;
      const fovRad = THREE.MathUtils.degToRad(camera.fov);
      const dist = camera.position.z - 0.5;
      const visH = 2 * dist * Math.tan(fovRad / 2);
      const visW = visH * aspect;

      // Dimensi batas logo (x: -2.1 .. +2.5, y: -1.1 .. +1.85) + margin parallax
      const logoBoundsW = 5.0;
      const logoBoundsH = 3.5;

      const isShortScreen = safeH < 520;
      const maxHeightFraction = isShortScreen ? 0.4 : safeW < 640 ? 0.46 : 0.54;

      const maxScaleW = (visW * 0.84) / logoBoundsW;
      const maxScaleH = (visH * maxHeightFraction) / logoBoundsH;
      const nextScale = THREE.MathUtils.clamp(
        Math.min(maxScaleW, maxScaleH),
        0.34,
        1.02
      );

      // Geser sedikit ke kiri (-0.18 * scale) agar visual logo seimbang di tengah layar
      const nextX = -0.18 * nextScale;

      // Pastikan logo berada di atas area STUDIO + progress bar pada semua layar
      const bottomUiReserve = isShortScreen ? 0.45 : safeW < 640 ? 0.39 : 0.36;
      const minBottomWorld = -visH * (0.5 - bottomUiReserve) + 1.15 * nextScale;
      const maxTopWorld = visH * 0.44 - 1.85 * nextScale;
      const preferredY = safeW < 640 ? 0.92 : 0.82;
      const nextY = THREE.MathUtils.clamp(
        preferredY,
        Math.min(minBottomWorld, maxTopWorld),
        maxTopWorld
      );

      layoutState.baseX = nextX;
      layoutState.baseY = nextY;
      layoutState.scale = nextScale;

      logoGroup.position.set(nextX, nextY, 0);
      logoGroup.scale.setScalar(nextScale);
      streaksGroup.position.set(0, nextY - 0.15, 0);
    };

    applyResponsiveLayout(width, height);

    // Material Dasar
    const cyanNeonMat = new THREE.MeshStandardMaterial({
      color: 0x3ef3ff,
      emissive: 0x16b8c9,
      emissiveIntensity: 0.75,
      roughness: 0.25,
      metalness: 0.2,
    });

    const silverMat = new THREE.MeshStandardMaterial({
      color: 0xd9e2e6,
      roughness: 0.35,
      metalness: 0.6,
    });

    const darkShadowMat = new THREE.MeshStandardMaterial({
      color: 0x454d52,
      roughness: 0.6,
      metalness: 0.3,
      transparent: true,
      opacity: 0.7,
    });

    // --- ELEMEN A: SEPASANG MATA 3D ---
    function createEye(xPos: number) {
      const eyeWrapper = new THREE.Group();
      eyeWrapper.position.set(xPos, 1.38, 0.35);

      const scleraGeo = new THREE.SphereGeometry(0.46, 32, 32);
      const scleraMat = new THREE.MeshPhysicalMaterial({
        color: 0xf7fafc,
        roughness: 0.15,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
      });
      const sclera = new THREE.Mesh(scleraGeo, scleraMat);

      const pupilGeo = new THREE.SphereGeometry(0.21, 24, 24);
      const pupilMat = new THREE.MeshPhysicalMaterial({
        color: 0x090c0e,
        roughness: 0.05,
        clearcoat: 1.0,
      });
      const pupil = new THREE.Mesh(pupilGeo, pupilMat);
      pupil.position.set(-0.08, 0.05, 0.37);

      const glintGeo = new THREE.SphereGeometry(0.055, 16, 16);
      const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const glint = new THREE.Mesh(glintGeo, glintMat);
      glint.position.set(-0.14, 0.12, 0.54);

      eyeWrapper.add(sclera, pupil, glint);
      return eyeWrapper;
    }

    const leftEye = createEye(-1.58);
    const rightEye = createEye(-0.56);
    logoGroup.add(leftEye, rightEye);

    // --- ELEMEN B: SEGITIGA TERBALIK GANDA & GARIS ATAS ---
    const barGeo = new THREE.BoxGeometry(1.9, 0.11, 0.14);
    const topBar = new THREE.Mesh(barGeo, darkShadowMat);
    topBar.position.set(-1.07, 0.72, 0.1);
    logoGroup.add(topBar);

    function createHollowTriangle(
      scale: number,
      thickness: number,
      zPos: number,
      material: THREE.Material
    ) {
      const group = new THREE.Group();
      const topW = 1.9 * scale;
      const h = 1.65 * scale;

      const topEdge = new THREE.Mesh(
        new THREE.BoxGeometry(topW, thickness, 0.14),
        material
      );
      topEdge.position.set(0, h / 2, 0);

      const sideLen = Math.hypot(topW / 2, h);
      const angle = Math.atan2(h, topW / 2);

      const leftEdge = new THREE.Mesh(
        new THREE.BoxGeometry(sideLen, thickness, 0.14),
        material
      );
      leftEdge.position.set(-topW / 4, 0, 0);
      leftEdge.rotation.z = -angle;

      const rightEdge = new THREE.Mesh(
        new THREE.BoxGeometry(sideLen, thickness, 0.14),
        material
      );
      rightEdge.position.set(topW / 4, 0, 0);
      rightEdge.rotation.z = angle;

      group.add(topEdge, leftEdge, rightEdge);
      group.position.set(-1.07, -0.22, zPos);
      return group;
    }

    const innerTriangle = createHollowTriangle(0.95, 0.08, 0.15, silverMat);
    const outerTriangle = createHollowTriangle(1.06, 0.085, 0.0, cyanNeonMat);
    logoGroup.add(innerTriangle, outerTriangle);

    // --- ELEMEN C: TETESAN 3D GLOSSY (DROPLET) ---
    const dropletPoints: THREE.Vector2[] = [];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const y = (t - 0.5) * 1.15;
      const r = Math.sin(t * Math.PI) * (1 - t * 0.45) * 0.42;
      dropletPoints.push(new THREE.Vector2(Math.max(0.001, r), y));
    }
    const dropletGeo = new THREE.LatheGeometry(dropletPoints, 32);
    const dropletMat = new THREE.MeshPhysicalMaterial({
      color: 0x3ef3ff,
      emissive: 0x0b6e7a,
      emissiveIntensity: 0.45,
      roughness: 0.1,
      metalness: 0.1,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
    });
    const droplet = new THREE.Mesh(dropletGeo, dropletMat);
    droplet.position.set(-1.07, 0.35, 0.38);
    droplet.rotation.z = 0.18;
    logoGroup.add(droplet);

    // --- ELEMEN D: BERLIAN PIKSEL ---
    const diamondGroup = new THREE.Group();
    diamondGroup.position.set(-0.18, -0.68, 0.25);
    diamondGroup.rotation.z = Math.PI / 4;

    const pixelPositions: [number, number][] = [
      [-1, 1],
      [0, 1],
      [1, 1],
      [-1, 0],
      [1, 0],
      [-1, -1],
      [0, -1],
      [1, -1],
    ];
    pixelPositions.forEach(([px, py], idx) => {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.16, 0.12),
        idx % 2 === 0 ? cyanNeonMat : silverMat
      );
      box.position.set(px * 0.21, py * 0.21, 0);
      diamondGroup.add(box);
    });
    logoGroup.add(diamondGroup);

    // --- ELEMEN E: HURUF "W" 3D BERLAPIS ---
    function createWMesh(
      material: THREE.Material,
      zOffset: number,
      xOffset = 0,
      yOffset = 0
    ) {
      const wShape = new THREE.Shape();
      wShape.moveTo(-0.85, 0.72);
      wShape.lineTo(-0.58, 0.72);
      wShape.lineTo(-0.32, -0.45);
      wShape.lineTo(-0.04, 0.48);
      wShape.lineTo(0.18, 0.48);
      wShape.lineTo(0.46, -0.45);
      wShape.lineTo(0.72, 0.72);
      wShape.lineTo(0.98, 0.72);
      wShape.lineTo(0.62, -0.75);
      wShape.lineTo(0.36, -0.75);
      wShape.lineTo(0.07, 0.18);
      wShape.lineTo(-0.22, -0.75);
      wShape.lineTo(-0.48, -0.75);
      wShape.closePath();

      const extrudeSettings: THREE.ExtrudeGeometryOptions = {
        depth: 0.16,
        bevelEnabled: true,
        bevelSegments: 3,
        steps: 1,
        bevelSize: 0.03,
        bevelThickness: 0.03,
      };

      const geo = new THREE.ExtrudeGeometry(wShape, extrudeSettings);
      const mesh = new THREE.Mesh(geo, material);
      mesh.position.set(1.05 + xOffset, -0.05 + yOffset, zOffset);
      return mesh;
    }

    const wBackShadow = createWMesh(darkShadowMat, -0.18, -0.22, -0.06);
    const wMidLayer = createWMesh(silverMat, -0.04, -0.1, -0.03);
    const wFrontCyan = createWMesh(cyanNeonMat, 0.12, 0, 0);
    logoGroup.add(wBackShadow, wMidLayer, wFrontCyan);

    // --- ELEMEN F: SPIRAL NEON CYAN ---
    const spiralGeo = new THREE.TubeGeometry(new HelixCurve(), 90, 0.024, 10, false);
    const spiralMesh = new THREE.Mesh(spiralGeo, cyanNeonMat);
    spiralMesh.position.set(1.88, 0.08, 0.25);
    logoGroup.add(spiralMesh);

    // --- ELEMEN G: PARTIKEL & GARIS KECEPATAN ---
    const particleCount = 130;
    const particleGeo = new THREE.BufferGeometry();
    const particlePositions = new Float32Array(particleCount * 3);

    for (let i = 0; i < particleCount; i++) {
      particlePositions[i * 3] = (Math.random() - 0.5) * 9;
      particlePositions[i * 3 + 1] = (Math.random() - 0.5) * 5.5 + 0.5;
      particlePositions[i * 3 + 2] = (Math.random() - 0.5) * 4;
    }
    particleGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(particlePositions, 3)
    );

    const particleMat = new THREE.PointsMaterial({
      color: 0x5cf6ff,
      size: 0.065,
      transparent: true,
      opacity: 0.85,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    for (let i = 0; i < 14; i++) {
      const angle = (i / 14) * Math.PI * 2;
      const dist = 2.4 + Math.random() * 1.2;
      const len = 0.5 + Math.random() * 0.9;
      const streakGeo = new THREE.BoxGeometry(len, 0.018, 0.018);
      const streak = new THREE.Mesh(
        streakGeo,
        i % 2 === 0 ? cyanNeonMat : silverMat
      );
      streak.position.set(
        Math.cos(angle) * dist,
        Math.sin(angle) * dist,
        -0.5
      );
      streak.rotation.z = angle;
      streaksGroup.add(streak);
    }

    // 4. Interaksi Kursor & Sentuhan
    const targetMouse = { x: 0, y: 0 };
    const currentMouse = { x: 0, y: 0 };

    const handleMouseMove = (e: MouseEvent) => {
      targetMouse.x = (e.clientX / window.innerWidth) * 2 - 1;
      targetMouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        targetMouse.x = (e.touches[0].clientX / window.innerWidth) * 2 - 1;
        targetMouse.y = -(e.touches[0].clientY / window.innerHeight) * 2 + 1;
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('touchmove', handleTouchMove, { passive: true });

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / Math.max(h, 1);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      renderer.setPixelRatio(
        isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
      );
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

    // 5. Loop Animasi & Progress Bar (0% -> 100%)
    const clock = new THREE.Clock();
    const startTime = performance.now();
    let frameId = 0;
    let fadeTimer = 0;
    let unmountTimer = 0;
    let isDisposed = false;
    let isCompleted = false;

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

    const tick = () => {
      if (isDisposed) return;

      const elapsed = clock.getElapsedTime();
      const now = performance.now();

      // Update Progress Bar
      if (!isCompleted) {
        const rawProgress = Math.min((now - startTime) / LOADING_DURATION, 1);
        const easedProgress = 1 - Math.pow(1 - rawProgress, 1.8);
        const percent = Math.min(100, Math.floor(easedProgress * 100));

        if (progressFillRef.current) {
          progressFillRef.current.style.width = `${percent}%`;
        }
        if (progressPercentRef.current) {
          progressPercentRef.current.textContent = `${percent}%`;
        }

        if (rawProgress >= 1) {
          isCompleted = true;
          fadeTimer = window.setTimeout(() => {
            setFadeOut(true);
            document.body.style.overflow = previousOverflow;
            unmountTimer = window.setTimeout(() => {
              setUnmounted(true);
            }, 900);
          }, 350);
        }
      }

      // Interpolasi gerakan mouse yang halus
      currentMouse.x += (targetMouse.x - currentMouse.x) * 0.08;
      currentMouse.y += (targetMouse.y - currentMouse.y) * 0.08;

      // Gerakan melayang & miring 3D logo mengikuti skala perangkat
      logoGroup.position.x = layoutState.baseX;
      logoGroup.position.y =
        layoutState.baseY + Math.sin(elapsed * 2.2) * (0.12 * layoutState.scale);
      logoGroup.rotation.y = currentMouse.x * 0.28 + Math.sin(elapsed * 1.1) * 0.06;
      logoGroup.rotation.x = -currentMouse.y * 0.2 + Math.cos(elapsed * 1.3) * 0.04;

      // Mata mengikuti kursor & berkedip otomatis
      const blinkCycle = elapsed % 3.6;
      const eyeScaleY = blinkCycle > 3.45 ? 0.08 : 1;

      [leftEye, rightEye].forEach((eye) => {
        eye.rotation.y = currentMouse.x * 0.45;
        eye.rotation.x = -currentMouse.y * 0.35;
        eye.scale.y += (eyeScaleY - eye.scale.y) * 0.35;
      });

      // Animasi elemen individual
      droplet.position.y = 0.35 + Math.sin(elapsed * 3.2) * 0.06;
      diamondGroup.rotation.z = Math.PI / 4 + elapsed * 0.6;
      spiralMesh.rotation.y = elapsed * 1.8;
      particles.rotation.z = elapsed * 0.06;
      streaksGroup.scale.setScalar(
        layoutState.scale * (1 + Math.sin(elapsed * 3) * 0.04)
      );

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    frameId = window.requestAnimationFrame(tick);

    return () => {
      isDisposed = true;
      document.body.style.overflow = previousOverflow;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.clearTimeout(fadeTimer);
      window.clearTimeout(unmountTimer);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('touchmove', handleTouchMove);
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
      renderer.dispose();
    };
  }, [prefersReducedMotion]);

  if (unmounted) {
    return null;
  }

  return (
    <div
      id="loading-screen"
      ref={containerRef}
      aria-label="3D Studio Loading Screen"
      className={fadeOut ? 'fade-out' : ''}
    >
      <canvas id="loader-canvas" ref={canvasRef} />

      <div className="loader-ui">
        <h1 className="studio-title">STUDIO</h1>
        <div className="progress-meta">
          <span>LOADING...</span>
          <span id="progress-percent" ref={progressPercentRef}>
            0%
          </span>
        </div>
        <div className="progress-track">
          <div
            className="progress-fill"
            id="progress-fill"
            ref={progressFillRef}
          />
        </div>
      </div>
    </div>
  );
}
