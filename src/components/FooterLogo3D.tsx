import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

interface FooterLogo3DProps {
  className?: string;
  isActive?: boolean;
  isWhite?: boolean;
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
const tx = (x: number) => ((x / 5.12) - 50) * SCALE;
const ty = (y: number) => (50 - (y / 5.12)) * SCALE;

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

// Piece 1 — Top-Left Curved Fin (exact user SVG path 1)
function buildPiece1Shape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(tx(254), ty(124));
  s.lineTo(tx(320), ty(124));
  s.bezierCurveTo(tx(324.5), ty(124), tx(326.8), ty(128.8), tx(324), ty(132.4));
  s.bezierCurveTo(tx(295), ty(174), tx(252), ty(202), tx(200), ty(202));
  s.bezierCurveTo(tx(195.2), ty(202), tx(192.4), ty(196.6), tx(195), ty(192.6));
  s.lineTo(tx(230), ty(138));
  s.bezierCurveTo(tx(235.5), ty(129.4), tx(244), ty(124), tx(254), ty(124));
  s.closePath();
  return s;
}

// Piece 2 — Top-Right Rounded Triangle (exact user SVG path 2)
function buildPiece2Shape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(tx(337.2), ty(137.4));
  s.bezierCurveTo(tx(339.6), ty(133.4), tx(345.4), ty(133.4), tx(347.8), ty(137.4));
  s.lineTo(tx(377.4), ty(192.8));
  s.bezierCurveTo(tx(379.6), ty(196.8), tx(376.7), ty(202), tx(372.1), ty(202));
  s.lineTo(tx(309.9), ty(202));
  s.bezierCurveTo(tx(305.3), ty(202), tx(302.4), ty(196.8), tx(304.6), ty(192.8));
  s.lineTo(tx(337.2), ty(137.4));
  s.closePath();
  return s;
}

// Piece 3 — Bottom-Left Rounded Wedge / Hook (exact user SVG path 4)
function buildPiece3Shape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(tx(148), ty(292));
  s.lineTo(tx(206), ty(292));
  s.bezierCurveTo(tx(215.5), ty(292), tx(221), ty(302), tx(216), ty(310.2));
  s.lineTo(tx(179), ty(374.5));
  s.bezierCurveTo(tx(175.5), ty(380.5), tx(167.4), ty(382.2), tx(161.6), ty(378.4));
  s.bezierCurveTo(tx(135.5), ty(361.2), tx(127.5), ty(330.5), tx(137.5), ty(301.2));
  s.bezierCurveTo(tx(139.2), ty(295.7), tx(142.8), ty(292), tx(148), ty(292));
  s.closePath();
  return s;
}

// Piece 4 — Main Bottom-Right Sweeping Leaf / Spine (exact user SVG path 3)
function buildPiece4Shape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(tx(373.5), ty(214));
  s.bezierCurveTo(tx(378.1), ty(214), tx(380.8), ty(219), tx(378.4), ty(223));
  s.lineTo(tx(328), ty(310));
  s.bezierCurveTo(tx(300), ty(359), tx(258), ty(388), tx(198), ty(388));
  s.bezierCurveTo(tx(193.3), ty(388), tx(190.4), ty(382.9), tx(192.8), ty(378.8));
  s.lineTo(tx(236), ty(304));
  s.bezierCurveTo(tx(265), ty(251), tx(310), ty(214), tx(373.5), ty(214));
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
  isWhite = false,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const isActiveRef = useRef(isActive);
  isActiveRef.current = isActive;
  const piecesRef = useRef<PieceMeta[]>([]);
  const shadowMatRef = useRef<THREE.MeshBasicMaterial | null>(null);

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
      opacity: isWhite ? 0.25 : 0.78,
    });
    shadowMatRef.current = shadowMat;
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

      const mat = new THREE.MeshPhysicalMaterial({
        color: isWhite ? 0xfafafa : 0x0b0b0e,
        metalness: isWhite ? 0.14 : 0.35,
        roughness: isWhite ? 0.12 : 0.14,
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
    piecesRef.current = pieces;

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
      piecesRef.current = [];
      shadowGeo.dispose();
      shadowMat.dispose();
      shadowMatRef.current = null;
      shadowTex.dispose();
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  useEffect(() => {
    piecesRef.current.forEach((piece) => {
      piece.mat.color.setHex(isWhite ? 0xfafafa : 0x0b0b0e);
      piece.mat.metalness = isWhite ? 0.14 : 0.35;
      piece.mat.roughness = isWhite ? 0.12 : 0.14;
      piece.mat.needsUpdate = true;
    });
    if (shadowMatRef.current) {
      shadowMatRef.current.opacity = isWhite ? 0.25 : 0.78;
    }
  }, [isWhite]);

  return (
    <div
      ref={containerRef}
      role="img"
      data-no-scroll-blur="true"
      aria-label="Interactive 3D Monogram J Logo"
      title="Click to burst"
      className={`relative select-none cursor-pointer ${className}`}
    />
  );
};
