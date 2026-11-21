import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

interface FooterLogo3DProps {
  className?: string;
  isActive?: boolean;
}

interface PieceMeta {
  mesh: THREE.Mesh;
  mat: THREE.MeshPhysicalMaterial;
  explodeOffset: THREE.Vector3;
  explodeRot: THREE.Euler;
  pos: THREE.Vector3;
  posVel: THREE.Vector3;
  rot: THREE.Vector3;
  rotVel: THREE.Vector3;
  hoverAmount: number;
}

const SCALE = 0.042;
const tx = (x: number) => (x - 50) * SCALE;
const ty = (y: number) => (50 - y) * SCALE;

const EXTRUDE_SETTINGS: THREE.ExtrudeGeometryOptions = {
  depth: 0.42,
  bevelEnabled: true,
  bevelThickness: 0.08,
  bevelSize: 0.065,
  bevelOffset: 0,
  bevelSegments: 10,
  curveSegments: 48,
};

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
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

// Piece 1 — Top-Left Curved Fin
function buildPiece1Shape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(tx(45.0), ty(9.0));
  s.quadraticCurveTo(tx(41.5), ty(9.1), tx(39.5), ty(13.0));
  s.lineTo(tx(30.5), ty(30.5));
  s.quadraticCurveTo(tx(29.7), ty(32.0), tx(31.5), ty(32.0));
  s.bezierCurveTo(tx(48.0), ty(31.5), tx(58.0), ty(22.0), tx(65.5), ty(10.5));
  s.quadraticCurveTo(tx(66.2), ty(9.0), tx(64.5), ty(9.0));
  s.lineTo(tx(45.0), ty(9.0));
  s.closePath();
  return s;
}

// Piece 2 — Top-Right Rounded Triangle
function buildPiece2Shape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(tx(71.5), ty(13.8));
  s.lineTo(tx(80.6), ty(30.4));
  s.quadraticCurveTo(tx(81.4), ty(32.0), tx(79.5), ty(32.0));
  s.lineTo(tx(61.5), ty(32.0));
  s.quadraticCurveTo(tx(59.6), ty(32.0), tx(60.4), ty(30.4));
  s.lineTo(tx(69.5), ty(13.8));
  s.quadraticCurveTo(tx(70.5), ty(11.6), tx(71.5), ty(13.8));
  s.closePath();
  return s;
}

// Piece 3 — Bottom-Left Rounded Wedge / Hook
function buildPiece3Shape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(tx(16.5), ty(58.5));
  s.lineTo(tx(34.0), ty(58.5));
  s.quadraticCurveTo(tx(37.4), ty(59.6), tx(36.0), ty(63.5));
  s.lineTo(tx(25.2), ty(83.2));
  s.quadraticCurveTo(tx(23.7), ty(85.6), tx(21.6), ty(84.2));
  s.bezierCurveTo(tx(13.0), ty(80.0), tx(11.5), ty(67.0), tx(14.2), ty(60.0));
  s.quadraticCurveTo(tx(14.8), ty(58.5), tx(16.5), ty(58.5));
  s.closePath();
  return s;
}

// Piece 4 — Main Bottom-Right Sweeping Leaf / Spine
function buildPiece4Shape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(tx(80.2), ty(35.8));
  s.bezierCurveTo(tx(62.0), ty(36.2), tx(51.0), ty(45.5), tx(44.5), ty(56.5));
  s.lineTo(tx(30.0), ty(85.2));
  s.quadraticCurveTo(tx(29.1), ty(86.8), tx(31.2), ty(86.8));
  s.bezierCurveTo(tx(50.5), ty(86.5), tx(62.5), ty(73.5), tx(71.5), ty(56.0));
  s.quadraticCurveTo(tx(76.4), ty(46.2), tx(80.8), ty(37.2));
  s.quadraticCurveTo(tx(81.5), ty(35.8), tx(80.2), ty(35.8));
  s.closePath();
  return s;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 120);
    grad.addColorStop(0.0, 'rgba(15, 23, 42, 0.20)');
    grad.addColorStop(0.45, 'rgba(15, 23, 42, 0.08)');
    grad.addColorStop(0.8, 'rgba(15, 23, 42, 0.02)');
    grad.addColorStop(1.0, 'rgba(15, 23, 42, 0.00)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  return new THREE.CanvasTexture(c);
}

export const FooterLogo3D: React.FC<FooterLogo3DProps> = ({
  className = '',
  isActive = true,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const isActiveRef = useRef(isActive);
  isActiveRef.current = isActive;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let destroyed = false;
    let frameId = 0;
    const isSoftwareGl = detectSoftwareWebGL();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    const initW = Math.max(container.clientWidth, 96);
    const initH = Math.max(container.clientHeight, 96);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(initW, initH);
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.outline = 'none';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, initW / initH, 0.1, 100);
    camera.position.set(0, -0.02, 7.2);
    camera.lookAt(0, -0.05, 0);

    // Studio IBL Environment Reflections via PMREMGenerator + RoomEnvironment
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmremGenerator.fromScene(roomEnv, 0.035);
    scene.environment = envRT.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // Studio Lighting
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xe2e8f0, 0.85);
    hemiLight.position.set(0, 10, 0);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.3);
    keyLight.position.set(4.5, 6.8, 7.5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xdbeafe, 1.45);
    rimLight.position.set(-5.8, 3.2, -4.5);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0xf1f5f9, 0.85);
    fillLight.position.set(-4.2, -3.5, 5.5);
    scene.add(fillLight);

    const cursorSpecLight = new THREE.PointLight(0xffffff, 4.5, 18, 1.6);
    cursorSpecLight.position.set(1.5, 2.2, 4.8);
    scene.add(cursorSpecLight);

    // Soft Ground Contact Shadow
    const shadowTex = createContactShadowTexture();
    const shadowGeo = new THREE.PlaneGeometry(3.8, 1.8);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.78,
    });
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.set(0, -1.96, 0);
    scene.add(shadowPlane);

    // 4-Piece Modular Monogram "J" Assembly
    const logoPivot = new THREE.Group();
    scene.add(logoPivot);

    const pieceDefinitions = [
      {
        name: 'TopLeftFin',
        shape: buildPiece1Shape(),
        explodeOffset: new THREE.Vector3(-0.36, 0.42, 0.28),
        explodeRot: new THREE.Euler(0.14, -0.18, 0.12),
      },
      {
        name: 'TopRightTriangle',
        shape: buildPiece2Shape(),
        explodeOffset: new THREE.Vector3(0.46, 0.38, -0.22),
        explodeRot: new THREE.Euler(-0.12, 0.22, -0.16),
      },
      {
        name: 'BottomLeftWedge',
        shape: buildPiece3Shape(),
        explodeOffset: new THREE.Vector3(-0.48, -0.34, 0.34),
        explodeRot: new THREE.Euler(0.16, -0.20, -0.14),
      },
      {
        name: 'BottomRightLeaf',
        shape: buildPiece4Shape(),
        explodeOffset: new THREE.Vector3(0.30, -0.28, -0.18),
        explodeRot: new THREE.Euler(-0.10, 0.14, 0.08),
      },
    ];

    const builtGeos = pieceDefinitions.map((def) => {
      const geo = new THREE.ExtrudeGeometry(def.shape, EXTRUDE_SETTINGS);
      geo.translate(0, 0, -(EXTRUDE_SETTINGS.depth ?? 0.42) / 2);
      geo.computeBoundingBox();
      return geo;
    });

    const combinedBox = new THREE.Box3();
    builtGeos.forEach((g) => {
      if (g.boundingBox) combinedBox.union(g.boundingBox);
    });
    const centerOffset = new THREE.Vector3();
    combinedBox.getCenter(centerOffset);

    const BASE_ENV_INTENSITY = 1.25;
    const pieces: PieceMeta[] = [];
    const pieceMeshes: THREE.Mesh[] = [];

    pieceDefinitions.forEach((def, index) => {
      const geo = builtGeos[index];
      geo.translate(-centerOffset.x, -centerOffset.y, 0);
      geo.computeVertexNormals();

      // Obsidian Jet-Black Lacquer material (individual instance per piece for hover specular lift)
      const mat = new THREE.MeshPhysicalMaterial({
        color: 0x0b0b0e,
        metalness: 0.35,
        roughness: 0.14,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        transmission: 0.0,
        ior: 1.5,
        thickness: 0.0,
        envMapIntensity: BASE_ENV_INTENSITY,
      });

      const mesh = new THREE.Mesh(geo, mat);
      mesh.name = def.name;

      const meta: PieceMeta = {
        mesh,
        mat,
        explodeOffset: def.explodeOffset,
        explodeRot: def.explodeRot,
        pos: new THREE.Vector3(0, 0, 0),
        posVel: new THREE.Vector3(0, 0, 0),
        rot: new THREE.Vector3(0, 0, 0),
        rotVel: new THREE.Vector3(0, 0, 0),
        hoverAmount: 0,
      };

      mesh.userData.pieceMeta = meta;
      pieces.push(meta);
      pieceMeshes.push(mesh);
      logoPivot.add(mesh);
    });

    // Interaction State
    const mouseGlobal = new THREE.Vector2(0, 0);
    const smoothMouse = new THREE.Vector2(0, 0);
    const localPointer = new THREE.Vector2(99, 99);
    const raycaster = new THREE.Raycaster();

    let rotX = 0.04;
    let rotY = -0.1;
    let rotXVel = 0;
    let rotYVel = 0;
    let clickBurstTimer = 0;
    let hoveredPiece: PieceMeta | null = null;
    let isPointerInside = false;

    const updateGlobalMouse = (clientX: number, clientY: number) => {
      const rect = container.getBoundingClientRect();
      const centerX = rect.left + rect.width * 0.5;
      const centerY = rect.top + rect.height * 0.5;
      const normX = THREE.MathUtils.clamp((clientX - centerX) / (window.innerWidth * 0.55), -1, 1);
      const normY = THREE.MathUtils.clamp(-(clientY - centerY) / (window.innerHeight * 0.55), -1, 1);
      mouseGlobal.set(normX, normY);
    };

    const checkLocalHover = (clientX: number, clientY: number) => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const inside =
        clientX >= rect.left &&
        clientX <= rect.right &&
        clientY >= rect.top &&
        clientY <= rect.bottom;
      isPointerInside = inside;
      if (!inside) {
        hoveredPiece = null;
        container.style.cursor = 'pointer';
        return;
      }
      localPointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      localPointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(localPointer, camera);
      const hits = raycaster.intersectObjects(pieceMeshes, false);
      hoveredPiece = hits.length > 0 ? (hits[0].object.userData.pieceMeta as PieceMeta) : null;
      container.style.cursor = 'pointer';
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (!isActiveRef.current) return;
      updateGlobalMouse(e.clientX, e.clientY);
      checkLocalHover(e.clientX, e.clientY);
    };

    const handlePointerLeave = () => {
      mouseGlobal.set(0, 0);
      hoveredPiece = null;
      isPointerInside = false;
    };

    const handleClick = (e: MouseEvent) => {
      updateGlobalMouse(e.clientX, e.clientY);
      clickBurstTimer = 0.9;
      rotYVel += (mouseGlobal.x >= 0 ? -1 : 1) * 1.45;
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('mouseleave', handlePointerLeave);
    container.addEventListener('click', handleClick);

    const handleResize = () => {
      if (destroyed) return;
      const w = Math.max(container.clientWidth, 64);
      const h = Math.max(container.clientHeight, 64);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(handleResize);
      resizeObserver.observe(container);
    }
    window.addEventListener('resize', handleResize, { passive: true });

    let isInView = true;
    let io: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        (entries) => {
          isInView = entries[0]?.isIntersecting ?? true;
        },
        { threshold: 0.01 }
      );
      io.observe(container);
    }

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (destroyed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (sync && status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    let lastTime = performance.now();
    let elapsed = 0;

    const renderStep = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsed += dt;

      const mouseEase = 1 - Math.exp(-9.0 * dt);
      smoothMouse.x = THREE.MathUtils.lerp(smoothMouse.x, mouseGlobal.x, mouseEase);
      smoothMouse.y = THREE.MathUtils.lerp(smoothMouse.y, mouseGlobal.y, mouseEase);

      if (clickBurstTimer > 0) {
        clickBurstTimer = Math.max(0, clickBurstTimer - dt);
      }
      const explodeFactor = clickBurstTimer > 0 ? 1.0 : 0.0;

      const targetRotY = smoothMouse.x * 0.48;
      const targetRotX = -smoothMouse.y * 0.34;

      const tiltStiff = 68;
      const tiltDamp = 11.5;

      rotYVel += ((targetRotY - rotY) * tiltStiff - rotYVel * tiltDamp) * dt;
      rotY += rotYVel * dt;

      rotXVel += ((targetRotX - rotX) * tiltStiff - rotXVel * tiltDamp) * dt;
      rotX += rotXVel * dt;

      const floatY = Math.sin(elapsed * 1.55) * 0.085;
      const microRoll = Math.sin(elapsed * 0.92) * 0.016 - smoothMouse.x * 0.025;

      logoPivot.position.y = floatY;
      logoPivot.rotation.order = 'YXZ';
      logoPivot.rotation.y = rotY;
      logoPivot.rotation.x = rotX;
      logoPivot.rotation.z = microRoll;

      shadowPlane.position.x = -rotY * 0.3;
      shadowPlane.position.z = rotX * 0.22;
      const shadowScale = (1.0 - floatY * 0.32) * (1.0 + explodeFactor * 0.14);
      shadowPlane.scale.set(shadowScale, shadowScale, 1);

      cursorSpecLight.position.x = 1.6 + smoothMouse.x * 4.2;
      cursorSpecLight.position.y = 2.0 + smoothMouse.y * 3.0;

      const pStiff = 125;
      const pDamp = 13.5;

      for (let i = 0; i < pieces.length; i++) {
        const meta = pieces[i];
        const isHovered = isPointerInside && hoveredPiece === meta;

        meta.hoverAmount = THREE.MathUtils.lerp(
          meta.hoverAmount,
          isHovered ? 1.0 : 0.0,
          1 - Math.exp(-12 * dt)
        );
        meta.mat.envMapIntensity = BASE_ENV_INTENSITY + meta.hoverAmount * 0.45;

        const targetX = meta.explodeOffset.x * explodeFactor;
        const targetY = meta.explodeOffset.y * explodeFactor;
        const targetZ = meta.explodeOffset.z * explodeFactor + (isHovered ? 0.12 : 0.0);

        const targetRx = meta.explodeRot.x * explodeFactor;
        const targetRy = meta.explodeRot.y * explodeFactor;
        const targetRz = meta.explodeRot.z * explodeFactor;

        meta.posVel.x += ((targetX - meta.pos.x) * pStiff - meta.posVel.x * pDamp) * dt;
        meta.posVel.y += ((targetY - meta.pos.y) * pStiff - meta.posVel.y * pDamp) * dt;
        meta.posVel.z += ((targetZ - meta.pos.z) * pStiff - meta.posVel.z * pDamp) * dt;
        meta.pos.addScaledVector(meta.posVel, dt);

        meta.rotVel.x += ((targetRx - meta.rot.x) * pStiff - meta.rotVel.x * pDamp) * dt;
        meta.rotVel.y += ((targetRy - meta.rot.y) * pStiff - meta.rotVel.y * pDamp) * dt;
        meta.rotVel.z += ((targetRz - meta.rot.z) * pStiff - meta.rotVel.z * pDamp) * dt;
        meta.rot.addScaledVector(meta.rotVel, dt);

        meta.mesh.position.copy(meta.pos);
        meta.mesh.rotation.set(meta.rot.x, meta.rot.y, meta.rot.z);
      }

      renderer.render(scene, camera);
    };

    const tick = () => {
      if (destroyed) return;
      if (isActiveRef.current && isInView && document.visibilityState !== 'hidden') {
        renderStep(performance.now());
        if (isSoftwareGl) {
          afterDraw(tick);
        } else {
          frameId = window.requestAnimationFrame(tick);
        }
      } else {
        lastTime = performance.now();
        frameId = window.setTimeout(tick, 180);
      }
    };

    renderStep(performance.now());
    frameId = window.requestAnimationFrame(tick);

    return () => {
      destroyed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      io?.disconnect();
      resizeObserver?.disconnect();
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('mouseleave', handlePointerLeave);
      container.removeEventListener('click', handleClick);

      pieces.forEach((p) => {
        p.mesh.geometry.dispose();
        p.mat.dispose();
      });
      shadowGeo.dispose();
      shadowMat.dispose();
      shadowTex.dispose();
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      data-no-scroll-blur="true"
      aria-label="Interactive 3D Monogram J Logo"
      title="Click to burst"
      className={`relative select-none cursor-pointer ${className}`}
    />
  );
};
